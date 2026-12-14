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
    /// <b>PL15, krok 1: poznávací znak patří lodi</b> a přihláška ho zapíše
    /// do obou míst — k lodi i k účasti, ze které ho čte cíl. Přihláška bez
    /// pole (dnešní appka) znak lodi nesmaže a účast si ho z lodi opíše.
    /// </summary>
    [Fact]
    public async Task Znak_z_prihlasky_patri_lodi_i_regate()
    {
        var slug = await RocnikAsync();
        var (klient, _) = await UcetAsync("Bóra", slug);
        var bora = await LodAsync($"Bóra {slug}");

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/zahajeni/prihlaska",
            new PrihlaskaKapitanaVstup(bora, Souhlas: true, PoznavaciZnak: "  červený trup  "), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal("červený trup", await db.Lode.Where(l => l.Id == bora).Select(l => l.PoznavaciZnak).SingleAsync());
        Assert.Equal("červený trup", await db.Ucasti.Where(u => u.Prihlaska!.LodId == bora)
            .Select(u => u.PoznavaciZnak).SingleAsync());

        var lode = await klient.GetFromJsonAsync<List<LodKapitanaNaRegatuDto>>(
            $"/ja/serie/{slug}/zavody/zahajeni/prihlaska", Json);
        Assert.Equal("červený trup", Assert.Single(lode!).PoznavaciZnak);

        // Moc dlouhý znak se nevejde na tlačítko v cíli.
        var dlouhy = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/zahajeni/prihlaska",
            new PrihlaskaKapitanaVstup(bora, Souhlas: true, PoznavaciZnak: new string('x', Zapis.ZnakNejvic + 1)), Json);
        Assert.Equal(HttpStatusCode.BadRequest, dlouhy.StatusCode);
    }

    [Fact]
    public async Task Prihlaska_bez_znaku_si_ho_opise_z_lodi()
    {
        var slug = await RocnikAsync();
        var (klient, _) = await UcetAsync("Bóra", slug);
        var bora = await LodAsync($"Bóra {slug}");
        await using (var scope = fixture.Services.CreateAsyncScope())
            await scope.ServiceProvider.GetRequiredService<AppDbContext>().Lode.Where(l => l.Id == bora)
                .ExecuteUpdateAsync(s => s.SetProperty(l => l.PoznavaciZnak, "bílý trup"));

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/zahajeni/prihlaska",
            new PrihlaskaKapitanaVstup(bora, Souhlas: true), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);

        await using var cteni = fixture.Services.CreateAsyncScope();
        var db = cteni.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal("bílý trup", await db.Lode.Where(l => l.Id == bora).Select(l => l.PoznavaciZnak).SingleAsync());
        Assert.Equal("bílý trup", await db.Ucasti.Where(u => u.Prihlaska!.LodId == bora)
            .Select(u => u.PoznavaciZnak).SingleAsync());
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

    /// <summary>
    /// <b>Dva jmenovci jsou dvě osoby</b> (konzilium půjčovní loď, ZAVER
    /// bod 10). Kormidelník bez účtu se jménem neslévá: slitá osoba by
    /// nesla kontakty obou a párování e-mailem by jednomu Janu Novákovi
    /// dalo kapitána lodi toho druhého.
    /// </summary>
    [Fact]
    public async Task Jmenovci_kormidelnici_jsou_dve_osoby_a_parovani_je_nesleje()
    {
        // Vlastní ročník: obě lodě v něm, na regatě zatím žádná.
        var slug = $"jmenovci-{Guid.NewGuid():N}"[..20];
        var import = fixture.CreateClient();
        import.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await import.PostAsJsonAsync("/import/serie", new SerieVstup(
            Slug: slug, Nazev: $"Pohár {slug}", Rok: 2026,
            Kategorie: [new("Race", 1)],
            Osoby: [new("novak", "Jan", $"Novák {slug}"), new("svoboda", "Petr", $"Svoboda {slug}")],
            Lode:
            [
                new("anicka", $"Anička {slug}", "CZE 1", "Fireball", "novak"),
                new("bora", $"Bóra {slug}", "CZE 2", "Vaurien", "svoboda"),
            ],
            Prihlasky: [new("anicka", "Race"), new("bora", "Race")],
            Zavody: [new("zahajeni", "Zahájení", new DateOnly(2026, 4, 25), 1, [], [])]),
            Json);
        Assert.True(odpoved.StatusCode == HttpStatusCode.OK, await odpoved.Content.ReadAsStringAsync());

        var (prvni, _) = await UcetAsync("Anička", slug);
        var (druhy, _) = await UcetAsync("Bóra", slug);
        var anicka = await LodAsync($"Anička {slug}");
        var bora = await LodAsync($"Bóra {slug}");
        var prijmeni = $"Novák{Guid.NewGuid():N}"[..14];

        foreach (var (klient, lod) in new[] { (prvni, anicka), (druhy, bora) })
        {
            var r = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/zahajeni/prihlaska",
                new PrihlaskaKapitanaVstup(lod, Souhlas: true, Kormidelnik: $"Jan {prijmeni}"), Json);
            Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        }

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var kormidelnici = await db.Ucasti.Where(u => u.Zavod!.Serie!.Slug == slug)
            .Select(u => new { u.Prihlaska!.LodId, u.KormidelnikId }).ToListAsync();
        Assert.Equal(2, kormidelnici.Count);
        var zAnicky = kormidelnici.Single(k => k.LodId == anicka).KormidelnikId!.Value;
        var zBory = kormidelnici.Single(k => k.LodId == bora).KormidelnikId!.Value;
        Assert.NotEqual(zAnicky, zBory);
        Assert.Equal(2, await db.Osoby.CountAsync(o => o.Jmeno == "Jan" && o.Prijmeni == prijmeni && o.UserId == null));

        // Kormidelník Aničky dodá e-mail a založí si účet: kapitánem je
        // jen Aničky, ne Bóry, kterou kormidloval jeho jmenovec.
        var email = $"jmenovec-{Guid.NewGuid():N}@example.test";
        db.Add(new KontaktOsoby { OsobaId = zAnicky, Email = email, ZadanoV = DateTimeOffset.UtcNow });
        var ucet = new OrlickyPohar.Api.Features.Identita.Uzivatel
        {
            Id = Guid.CreateVersion7(), Zobrazovane = $"Jan {prijmeni}", Email = email, ZalozenV = DateTimeOffset.UtcNow,
        };
        db.Uzivatele.Add(ucet);
        await db.SaveChangesAsync();

        var parovani = new Parovani(db, TimeProvider.System,
            Microsoft.Extensions.Logging.Abstractions.NullLogger<Parovani>.Instance);
        Assert.Equal(1, await parovani.PodleEmailuAsync(ucet.Id, email, default));
        var vazby = await db.VazbyKLodim.Where(v => v.UzivatelId == ucet.Id).ToListAsync();
        var vazba = Assert.Single(vazby);
        Assert.Equal((anicka, RoleKLodi.Kapitan), (vazba.LodId, vazba.Role));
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
