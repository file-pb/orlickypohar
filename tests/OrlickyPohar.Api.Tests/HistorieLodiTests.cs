using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Historie podle ročníku</b> (konzilium vstup kapitána, ZAVER bod 9):
/// výsledky minulého roku uvádějí loď se jménem, plachtou a majitelem toho
/// roku, i když se loď mezitím přejmenovala nebo změnila majitele.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class HistorieLodiTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private static SerieVstup Rocnik(string slug, string lod, int rok, bool publikovano) => new(
        Slug: slug,
        Nazev: $"Pohár {slug}",
        Rok: rok,
        Kategorie: [new("Race", 1)],
        Osoby: [new("novak", "Jan", "Novák")],
        Lode: [new("lod", lod, "CZE 7", "Fireball", "novak")],
        Prihlasky: [new("lod", "Race")],
        Zavody:
        [
            new(
                Slug: "zahajeni",
                Nazev: "Zahájení",
                Datum: new DateOnly(rok, 4, 26),
                Poradi: 1,
                Ucasti: [new("lod", "novak", null)],
                Rozjizdky: [new(1, null, StavRozjizdky.Dokoncena, [new("lod", PoradiVCili: 1, CasSekundy: 3600)])]),
        ],
        Publikovano: publikovano);

    private async Task PosliAsync(SerieVstup vstup)
    {
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", vstup, Json);
        Assert.True(odpoved.StatusCode == HttpStatusCode.OK, await odpoved.Content.ReadAsStringAsync());
    }

    /// <summary>Loď se přejmenuje, dostane jinou plachtu a jiného majitele — jako po převodu.</summary>
    private async Task ZmenLodAsync(int lodId, string novyNazev)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await HistorieLodi.ZamrazAsync(db, lodId, default);
        var lod = await db.Lode.SingleAsync(l => l.Id == lodId);
        var nova = new Osoba { Jmeno = "Eva", Prijmeni = "Nová" };
        db.Osoby.Add(nova);
        lod.Nazev = novyNazev;
        lod.CisloPlachty = "CZE 99";
        lod.Majitel = nova;
        await db.SaveChangesAsync();
    }

    [Fact]
    public async Task Zmena_lodi_neprepise_minuly_rocnik()
    {
        var slug = $"hist-{Guid.NewGuid():N}"[..20];
        var puvodni = $"Stará {slug}";
        var nove = $"Nová {slug}";
        await PosliAsync(Rocnik(slug, puvodni, 2020, publikovano: true));

        int lodId;
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var p = await db.Prihlasky.Include(x => x.Lod).SingleAsync(x => x.Serie!.Slug == slug);
            lodId = p.LodId;

            // Soubor uzavřeného ročníku zapíše loď, jak tehdy jela.
            Assert.Equal(puvodni, p.NazevLodi);
            Assert.Equal("CZE 7", p.CisloPlachty);
            Assert.Equal("Jan Novák", p.MajitelJmeno);

            // Přihlášky z doby před bodem 9 nic zapsané nemají: zamrazit je
            // musí až změna lodi.
            await db.Prihlasky.Where(x => x.Id == p.Id).ExecuteUpdateAsync(s => s
                .SetProperty(x => x.NazevLodi, (string?)null)
                .SetProperty(x => x.CisloPlachty, (string?)null)
                .SetProperty(x => x.MajitelJmeno, (string?)null));
        }

        await ZmenLodAsync(lodId, nove);

        var klient = fixture.CreateClient();
        var detail = (await klient.GetFromJsonAsync<SerieDetailDto>($"/serie/{slug}", Json))!;
        var radek = Assert.Single(detail.Prihlasky);
        Assert.Equal(puvodni, radek.Lod);
        Assert.Equal("CZE 7", radek.CisloPlachty);
        Assert.Equal("Jan Novák", radek.Majitel);

        var lode = (await klient.GetFromJsonAsync<List<LodVRocnikuDto>>($"/serie/{slug}/lode", Json))!;
        Assert.Equal(puvodni, Assert.Single(lode).Nazev);

        var poradi = await klient.GetStringAsync($"/serie/{slug}/poradi");
        Assert.Contains(puvodni, poradi);
        Assert.DoesNotContain(nove, poradi);
        Assert.DoesNotContain("Eva Nová", poradi);

        var vysledky = await klient.GetStringAsync($"/serie/{slug}/zavody/zahajeni");
        Assert.Contains(puvodni, vysledky);
        Assert.DoesNotContain(nove, vysledky);
    }

    [Fact]
    public async Task Bezici_rocnik_se_nezamrazuje()
    {
        // Rok 9999 a nezveřejněný: je novější než hranice, takže běží.
        var slug = $"hist-{Guid.NewGuid():N}"[..20];
        var puvodni = $"Stará {slug}";
        await PosliAsync(Rocnik(slug, puvodni, 9999, publikovano: false));

        int lodId;
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var p = await db.Prihlasky.SingleAsync(x => x.Serie!.Slug == slug);
            Assert.Null(p.NazevLodi);
            lodId = p.LodId;
        }

        await ZmenLodAsync(lodId, $"Nová {slug}");

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var p = await db.Prihlasky.SingleAsync(x => x.Serie!.Slug == slug);
            Assert.Null(p.NazevLodi);
            Assert.Null(p.MajitelJmeno);
        }
    }
}
