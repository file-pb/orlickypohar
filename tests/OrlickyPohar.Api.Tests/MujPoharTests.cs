using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Serial;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <c>GET /ja/pohar</c>: kapitán vidí stav své lodi v poháru, od kdy, důvod
/// vrácení doslova a jméno rozhodčího (konzilium vstup kapitána, bod 1).
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class MujPoharTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private async Task<string> RocnikAsync(int rok)
    {
        var slug = $"mujpohar-{Guid.NewGuid():N}"[..24];
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", new SerieVstup(
            Slug: slug, Nazev: $"Pohár {slug}", Rok: rok,
            Kategorie: [new("Race", 1)], Osoby: [], Lode: [], Prihlasky: [], Zavody: []), Json);
        Assert.True(odpoved.StatusCode == HttpStatusCode.OK, await odpoved.Content.ReadAsStringAsync());

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Serie.Where(s => s.Slug == slug).ExecuteUpdateAsync(s => s.SetProperty(x => x.Publikovano, true));
        return slug;
    }

    [Fact]
    public async Task Kapitan_vidi_cekani_a_pak_vraceni_s_duvodem_a_jmenem_rozhodciho()
    {
        // Rok daleko v budoucnu, aby byl tenhle ročník nejnovější i vedle
        // ostatních testů ve sdílené databázi.
        var slug = await RocnikAsync(9000 + Random.Shared.Next(900));
        var subjekt = $"kapitan-{Guid.NewGuid():N}";
        var klient = fixture.KlientJako(subjekt, "Jan Novák", $"{subjekt}@example.test");
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
        var nazev = $"Moje {Guid.NewGuid():N}"[..20];

        var reg = await klient.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska",
            new RegistraceLodiVstup("Jan", "Novák", null, nazev, "Race"), Json);
        Assert.Equal(HttpStatusCode.Created, reg.StatusCode);
        var prihlaskaId = (await reg.Content.ReadFromJsonAsync<RegistraceLodiDto>(Json))!.Prihlaska;

        // Rozhodčího ročník zatím nemá: ozvat se jde správci ročníku.
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var spravce = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Eva Správcová", ZalozenV = DateTimeOffset.UtcNow };
            db.Uzivatele.Add(spravce);
            db.Opravneni.Add(new Opravneni
            {
                UzivatelId = spravce.Id, Role = Role.Spravce, UdelenoV = DateTimeOffset.UtcNow,
                SerieId = await db.Serie.Where(s => s.Slug == slug).Select(s => s.Id).SingleAsync(),
            });
            await db.SaveChangesAsync();
        }

        var pohar = await klient.GetFromJsonAsync<MujPoharDto>("/ja/pohar", Json);
        Assert.Empty(pohar!.Rozhodci);
        Assert.Equal(["Eva Správcová"], pohar.Spravci);
        Assert.Equal(slug, pohar!.Rocnik!.Slug);
        var lod = Assert.Single(pohar.Lode, l => l.Nazev == nazev);
        Assert.Equal(StavPrihlasky.Ceka, lod.Stav);
        Assert.NotNull(lod.OdKdy);
        Assert.Null(lod.Duvod);
        Assert.Equal("Race", lod.Kategorie);
        // Telefony až po schválení (ZAVER bod 12).
        Assert.True(lod.TelefonyAzPoSchvaleni);

        // Rozhodčí ročníku přihlášku vrátí s důvodem.
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var rozhodci = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Miloš Rozhodčí", ZalozenV = DateTimeOffset.UtcNow };
            db.Uzivatele.Add(rozhodci);
            var serieId = await db.Serie.Where(s => s.Slug == slug).Select(s => s.Id).SingleAsync();
            db.Opravneni.Add(new Opravneni
            {
                UzivatelId = rozhodci.Id, Role = Role.Rozhodci, SerieId = serieId, UdelenoV = DateTimeOffset.UtcNow,
            });
            var p = await db.Prihlasky.Include(x => x.Zmeny).SingleAsync(x => x.Id == prihlaskaId);
            PrihlaskyRocniku.Zmen(p, StavPrihlasky.KDoplneni, DateTimeOffset.UtcNow, rozhodci.Id, true, "Doplň číslo plachty.");
            await db.SaveChangesAsync();
        }

        pohar = await klient.GetFromJsonAsync<MujPoharDto>("/ja/pohar", Json);
        lod = Assert.Single(pohar!.Lode, l => l.Nazev == nazev);
        Assert.Equal(StavPrihlasky.KDoplneni, lod.Stav);
        Assert.Equal("Doplň číslo plachty.", lod.Duvod);
        Assert.Contains("Miloš Rozhodčí", pohar.Rozhodci);
        // S rozhodčím se správce neukazuje — rozhoduje rozhodčí.
        Assert.Empty(pohar.Spravci!);
    }

    [Fact]
    public async Task Bez_prihlaseni_401()
    {
        var odpoved = await fixture.CreateClient().GetAsync("/ja/pohar");
        Assert.Equal(HttpStatusCode.Unauthorized, odpoved.StatusCode);
    }
}
