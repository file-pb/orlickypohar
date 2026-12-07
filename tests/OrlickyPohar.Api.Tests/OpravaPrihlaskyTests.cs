using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Serial;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Oprava vrácené přihlášky</b> (konzilium vstup kapitána, ZAVER bod 3):
/// kapitán opraví, co rozhodčí vrátil, a přihláška jde zpátky mezi čekající.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class OpravaPrihlaskyTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    /// <summary>
    /// Ročník, který je po dobu testu nejnovější zveřejněný (oprava i
    /// `/ja/pohar` pracují s aktuálním ročníkem). Po testu se schová, ať
    /// nepřebije ročníky ostatních testů ve sdílené databázi.
    /// </summary>
    private async Task<(string Slug, int SerieId)> RocnikAsync()
    {
        var slug = $"oprava-{Guid.NewGuid():N}"[..24];
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", new SerieVstup(
            Slug: slug, Nazev: $"Pohár {slug}", Rok: 9999,
            Kategorie: [new("Race", 1), new("Pod7m", 2)], Osoby: [], Lode: [], Prihlasky: [], Zavody: []), Json);
        Assert.True(odpoved.StatusCode == HttpStatusCode.OK, await odpoved.Content.ReadAsStringAsync());

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Serie.Where(s => s.Slug == slug).ExecuteUpdateAsync(s => s.SetProperty(x => x.Publikovano, true));
        return (slug, await db.Serie.Where(s => s.Slug == slug).Select(s => s.Id).SingleAsync());
    }

    private async Task SchovejAsync(int serieId)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Serie.Where(s => s.Id == serieId).ExecuteUpdateAsync(s => s.SetProperty(x => x.Publikovano, false));
    }

    private async Task VratitAsync(int prihlaskaId, string duvod)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var p = await db.Prihlasky.Include(x => x.Zmeny).SingleAsync(x => x.Id == prihlaskaId);
        PrihlaskyRocniku.Zmen(p, StavPrihlasky.KDoplneni, DateTimeOffset.UtcNow, null, true, duvod);
        await db.SaveChangesAsync();
    }

    [Fact]
    public async Task Vracenou_prihlasku_kapitan_opravi_a_jde_zpet_rozhodcimu()
    {
        var (slug, serieId) = await RocnikAsync();
        try
        {
            var subjekt = $"oprava-{Guid.NewGuid():N}";
            var klient = fixture.KlientJako(subjekt, "Jan Novák", $"{subjekt}@example.test");
            (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
            var nazev = $"Oprav {Guid.NewGuid():N}"[..20];

            var reg = await klient.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska",
                new RegistraceLodiVstup("Jan", "Novák", null, nazev, "Race"), Json);
            Assert.Equal(HttpStatusCode.Created, reg.StatusCode);
            var prihlaskaId = (await reg.Content.ReadFromJsonAsync<RegistraceLodiDto>(Json))!.Prihlaska;
            var lodId = (await klient.GetFromJsonAsync<MujPoharDto>("/ja/pohar", Json))!
                .Lode.Single(l => l.Nazev == nazev).LodId;

            // Čekající přihláška se neopravuje — není co.
            Assert.Equal(HttpStatusCode.NotFound,
                (await klient.GetAsync($"/ja/pohar/lode/{lodId}/oprava")).StatusCode);

            await VratitAsync(prihlaskaId, "Doplň číslo plachty.");

            var oprava = await klient.GetFromJsonAsync<OpravaPrihlaskyDto>($"/ja/pohar/lode/{lodId}/oprava", Json);
            Assert.Equal("Doplň číslo plachty.", oprava!.Duvod);
            Assert.True(oprava.SmiNazevAPlachtu);
            Assert.Equal(["Race", "Pod7m"], oprava.MozneKategorie);

            var odeslano = await klient.PostAsJsonAsync($"/ja/pohar/lode/{lodId}/oprava",
                new OpravaPrihlaskyVstup(nazev, "CZE 77", "Fireball", "Pod7m", "777 123 456", "Plachtu jsem doplnil."),
                Json);
            Assert.Equal(HttpStatusCode.NoContent, odeslano.StatusCode);

            await using var scope = fixture.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var p = await db.Prihlasky.Include(x => x.Lod).Include(x => x.Kategorie).Include(x => x.Zmeny)
                .SingleAsync(x => x.Id == prihlaskaId);
            Assert.Equal(StavPrihlasky.Ceka, p.Stav);
            Assert.Equal(("CZE 77", "Fireball", "Pod7m"), (p.Lod!.CisloPlachty, p.Lod.Typ, p.Kategorie!.Nazev));
            // Rozhodčí vidí, co se změnilo, a vzkaz.
            var zmena = p.Zmeny.OrderByDescending(z => z.Id).First();
            Assert.False(zmena.Rozhodci);
            Assert.Contains("plachta – → CZE 77", zmena.Duvod);
            Assert.Contains("kategorie Race → Pod7m", zmena.Duvod);
            Assert.Contains("Vzkaz: Plachtu jsem doplnil.", zmena.Duvod);

            // Podruhé už není vrácená.
            var znovu = await klient.PostAsJsonAsync($"/ja/pohar/lode/{lodId}/oprava",
                new OpravaPrihlaskyVstup(null, null, null, null, null, null), Json);
            Assert.Equal(HttpStatusCode.BadRequest, znovu.StatusCode);
        }
        finally
        {
            await SchovejAsync(serieId);
        }
    }

    [Fact]
    public async Task Lod_s_historii_nazev_a_plachtu_nezmeni()
    {
        var (slug, serieId) = await RocnikAsync();
        try
        {
            var subjekt = $"oprava-hist-{Guid.NewGuid():N}";
            var klient = fixture.KlientJako(subjekt, "Eva Malá", $"{subjekt}@example.test");
            (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
            var nazev = $"Stará {Guid.NewGuid():N}"[..20];

            var reg = await klient.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska",
                new RegistraceLodiVstup("Eva", "Malá", null, nazev, "Race"), Json);
            Assert.True(reg.StatusCode == HttpStatusCode.Created, await reg.Content.ReadAsStringAsync());
            var prihlaskaId = (await reg.Content.ReadFromJsonAsync<RegistraceLodiDto>(Json))!.Prihlaska;

            int lodId;
            await using (var scope = fixture.Services.CreateAsyncScope())
            {
                // Loď jela v dřívějším ročníku.
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var p = await db.Prihlasky.SingleAsync(x => x.Id == prihlaskaId);
                lodId = p.LodId;
                var stary = new Serie { Slug = $"stary-{Guid.NewGuid():N}"[..20], Nazev = "Starý pohár", Rok = 2020 };
                db.Serie.Add(stary);
                await db.SaveChangesAsync();
                var kat = new Kategorie { SerieId = stary.Id, Nazev = "Race" };
                db.Kategorie.Add(kat);
                await db.SaveChangesAsync();
                db.Prihlasky.Add(new Prihlaska { SerieId = stary.Id, LodId = lodId, KategorieId = kat.Id });
                await db.SaveChangesAsync();
            }
            await VratitAsync(prihlaskaId, "Jaký je to typ?");

            var oprava = await klient.GetFromJsonAsync<OpravaPrihlaskyDto>($"/ja/pohar/lode/{lodId}/oprava", Json);
            Assert.False(oprava!.SmiNazevAPlachtu);

            var prejmenovat = await klient.PostAsJsonAsync($"/ja/pohar/lode/{lodId}/oprava",
                new OpravaPrihlaskyVstup("Nové jméno", null, "Fireball", null, null, null), Json);
            Assert.Equal(HttpStatusCode.BadRequest, prejmenovat.StatusCode);
            Assert.Contains(OpravaPrihlasky.NazevURozhodciho, await prejmenovat.Content.ReadAsStringAsync());

            var typ = await klient.PostAsJsonAsync($"/ja/pohar/lode/{lodId}/oprava",
                new OpravaPrihlaskyVstup(nazev, null, "Fireball", null, null, "Přejmenovali jsme ji na Bóru."), Json);
            Assert.Equal(HttpStatusCode.NoContent, typ.StatusCode);
        }
        finally
        {
            await SchovejAsync(serieId);
        }
    }

    [Fact]
    public async Task Cizi_lod_opravit_nejde()
    {
        var subjekt = $"oprava-cizi-{Guid.NewGuid():N}";
        var klient = fixture.KlientJako(subjekt, "Cizí Člověk", $"{subjekt}@example.test");
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var lodId = await db.Lode.Select(l => l.Id).FirstAsync();

        var odpoved = await klient.PostAsJsonAsync($"/ja/pohar/lode/{lodId}/oprava",
            new OpravaPrihlaskyVstup(null, null, null, null, null, null), Json);
        Assert.Equal(HttpStatusCode.NotFound, odpoved.StatusCode);
    }
}
