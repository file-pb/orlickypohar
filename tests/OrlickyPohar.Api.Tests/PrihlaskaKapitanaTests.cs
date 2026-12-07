using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Přihláška schváleného kapitána na regatu z účtu (`PrihlaskaKapitana.cs`)
/// proti reálnému PostgreSQL. Hlídá, kdo smí (majitel nebo kapitán, jen
/// schválená loď) a že ji správa pozná jako přihlášku z účtu.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PrihlaskaKapitanaTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    /// <summary>
    /// Ročník s Aničkou (na regatě už je) a Bórou (v ročníku, na regatě ne).
    /// Obě lodě patří osobám bez účtu.
    /// </summary>
    private async Task<string> RocnikAsync()
    {
        var slug = $"kapitan-{Guid.NewGuid():N}"[..20];
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", new SerieVstup(
            Slug: slug, Nazev: $"Pohár {slug}", Rok: 2026,
            Kategorie: [new("Race", 1)],
            // Příjmení se slugem: import páruje osoby jménem napříč ročníky
            // a testy by si jinak sdílely jednoho Petra Svobodu i s loděmi.
            Osoby: [new("novak", "Jan", $"Novák {slug}"), new("svoboda", "Petr", $"Svoboda {slug}")],
            Lode:
            [
                new("anicka", $"Anička {slug}", "CZE 1", "Fireball", "novak"),
                new("bora", $"Bóra {slug}", "CZE 2", "Vaurien", "svoboda"),
            ],
            Prihlasky: [new("anicka", "Race"), new("bora", "Race")],
            Zavody: [new("zahajeni", "Zahájení", new DateOnly(2026, 4, 25), 1, [new("anicka", "novak", null)], [])]),
            Json);
        Assert.True(odpoved.StatusCode == HttpStatusCode.OK, await odpoved.Content.ReadAsStringAsync());
        return slug;
    }

    /// <summary>Účet, kterému patří loď (majitel s jeho účtem), nebo žádná.</summary>
    private async Task<(HttpClient Klient, Guid Id)> UcetAsync(string? lodZacinaNa = null, string? slug = null)
    {
        var subjekt = $"kapitan-{Guid.NewGuid():N}";
        var klient = fixture.KlientJako(subjekt, "Petr Svoboda", $"{subjekt}@example.test");
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var id = await db.Vazby.Where(v => v.Subject == subjekt).Select(v => v.UzivatelId).SingleAsync();
        if (lodZacinaNa is not null)
        {
            var majitel = await db.Lode.Where(l => l.Nazev == $"{lodZacinaNa} {slug}").Select(l => l.MajitelId).SingleAsync();
            await db.Osoby.Where(o => o.Id == majitel).ExecuteUpdateAsync(s => s.SetProperty(o => o.UserId, id));
        }
        return (klient, id);
    }

    private async Task<int> LodAsync(string nazev)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<AppDbContext>()
            .Lode.Where(l => l.Nazev == nazev).Select(l => l.Id).SingleAsync();
    }

    private static async Task<string?> ChybaAsync(HttpResponseMessage odpoved) =>
        (await odpoved.Content.ReadFromJsonAsync<JsonElement>(Json)).GetProperty("error").GetString();

    [Fact]
    public async Task Schvaleny_kapitan_posle_pozadavek_ktery_sprava_pozna()
    {
        var slug = await RocnikAsync();
        var (klient, ja) = await UcetAsync("Bóra", slug);
        var bora = await LodAsync($"Bóra {slug}");

        var lode = await klient.GetFromJsonAsync<List<LodKapitanaNaRegatuDto>>(
            $"/ja/serie/{slug}/zavody/zahajeni/prihlaska", Json);
        var moje = Assert.Single(lode!);
        Assert.Equal((bora, StavPrihlasky.Schvalena, (StavUcasti?)null, (string?)null),
            (moje.LodId, moje.Rocnik!.Value, moje.Regata, moje.ProcNe));

        // Bez souhlasu ne.
        var bezSouhlasu = await klient.PostAsJsonAsync(
            $"/ja/serie/{slug}/zavody/zahajeni/prihlaska", new PrihlaskaKapitanaVstup(bora), Json);
        Assert.Equal(HttpStatusCode.BadRequest, bezSouhlasu.StatusCode);

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/zahajeni/prihlaska",
            new PrihlaskaKapitanaVstup(bora, "Petr a Jana", null, Souhlas: true), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var zavodId = await db.Zavody.Where(z => z.Serie!.Slug == slug).Select(z => z.Id).SingleAsync();
            var prehled = await scope.ServiceProvider.GetRequiredService<PrihlaskySprava>()
                .PrehledAsync(zavodId, poradatel: true, default);
            var radek = prehled.Lode.Single(l => l.LodId == bora);
            Assert.Equal(StavUcasti.Pozadavek, radek.Stav);
            Assert.True(radek.ZUctuKapitana);
            Assert.Equal("Petr a Jana", radek.Posadka);
            Assert.NotNull(radek.SouhlasV);
            Assert.EndsWith("@example.test", radek.Email);
            // Loď z importu, kterou zapsal pořadatel, z účtu není.
            Assert.False(prehled.Lode.Single(l => l.Lod.StartsWith("Anička")).ZUctuKapitana);
        }

        // Podruhé už čeká — požadavek se nepřepisuje.
        var znovu = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/zahajeni/prihlaska",
            new PrihlaskaKapitanaVstup(bora, Souhlas: true), Json);
        Assert.Equal(PrihlaskaKapitana.Ceka, await ChybaAsync(znovu));
    }

    /// <summary>
    /// <b>Kormidelník jako pole přihlášky</b> (konzilium vstup kapitána,
    /// ZAVER bod 10): kormidluje-li syn, zapíše se syn — jako osoba bez účtu,
    /// i když má jmenovec v poháru účet.
    /// </summary>
    [Fact]
    public async Task Kormidelnik_jinym_jmenem_je_osoba_bez_uctu()
    {
        var slug = await RocnikAsync();
        var (klient, _) = await UcetAsync("Bóra", slug);
        var bora = await LodAsync($"Bóra {slug}");
        var prijmeni = $"Syn{Guid.NewGuid():N}"[..12];

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.Osoby.Add(new Osoba { Jmeno = "Tomáš", Prijmeni = prijmeni, UserId = Guid.NewGuid() });
            await db.SaveChangesAsync();
        }

        var jednoSlovo = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/zahajeni/prihlaska",
            new PrihlaskaKapitanaVstup(bora, Souhlas: true, Kormidelnik: "Tomáš"), Json);
        Assert.Equal(HttpStatusCode.BadRequest, jednoSlovo.StatusCode);

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/zahajeni/prihlaska",
            new PrihlaskaKapitanaVstup(bora, Souhlas: true, Kormidelnik: $"Tomáš {prijmeni}"), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var kormidelnik = await db.Ucasti.Where(u => u.Prihlaska!.LodId == bora && u.Zavod!.Serie!.Slug == slug)
                .Select(u => u.Kormidelnik!).SingleAsync();
            Assert.Equal(("Tomáš", prijmeni), (kormidelnik.Jmeno, kormidelnik.Prijmeni));
            Assert.Null(kormidelnik.UserId);
        }
    }

    [Fact]
    public async Task Cizi_lod_prihlasit_nejde()
    {
        var slug = await RocnikAsync();
        var (cizi, _) = await UcetAsync();
        var bora = await LodAsync($"Bóra {slug}");

        Assert.Empty((await cizi.GetFromJsonAsync<List<LodKapitanaNaRegatuDto>>(
            $"/ja/serie/{slug}/zavody/zahajeni/prihlaska", Json))!);
        var odpoved = await cizi.PostAsJsonAsync($"/ja/serie/{slug}/zavody/zahajeni/prihlaska",
            new PrihlaskaKapitanaVstup(bora, Souhlas: true), Json);
        Assert.Equal(PrihlaskaKapitana.BezPrava, await ChybaAsync(odpoved));
    }

    [Fact]
    public async Task Lod_cekajici_na_schvaleni_prihlasit_nejde()
    {
        var slug = await RocnikAsync();
        var (klient, _) = await UcetAsync("Bóra", slug);
        var bora = await LodAsync($"Bóra {slug}");
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            await scope.ServiceProvider.GetRequiredService<AppDbContext>().Prihlasky
                .Where(p => p.LodId == bora)
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.Stav, StavPrihlasky.Ceka));
        }

        var moje = Assert.Single((await klient.GetFromJsonAsync<List<LodKapitanaNaRegatuDto>>(
            $"/ja/serie/{slug}/zavody/zahajeni/prihlaska", Json))!);
        Assert.Equal(PrihlaskaKapitana.ProcNeRocnik(StavPrihlasky.Ceka), moje.ProcNe);

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/zahajeni/prihlaska",
            new PrihlaskaKapitanaVstup(bora, Souhlas: true), Json);
        Assert.Equal(PrihlaskaKapitana.ProcNeRocnik(StavPrihlasky.Ceka), await ChybaAsync(odpoved));
    }
}
