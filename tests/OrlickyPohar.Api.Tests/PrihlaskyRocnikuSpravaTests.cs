using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Bodovani;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Upozorneni;
using OrlickyPohar.Api.Features.Zavody;
using Kdo = OrlickyPohar.Api.Features.Serial.PrihlaskyRocniku.Kdo;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Stav lodi v ročníku proti reálnému PostgreSQL: co dělá s pořadím,
/// s veřejnými výpisy a s přihláškami na regatu. Pravidla samotná jsou
/// v <see cref="PrihlaskyRocnikuTests"/>.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PrihlaskyRocnikuSpravaTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private async Task Nahraj(SerieVstup vstup)
    {
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", vstup, Json);
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
    }

    /// <summary>
    /// Tři lodě v RACE na jedné odjeté zastávce: Alfa první, Beta druhá,
    /// Cé třetí. Dé je v ročníku, ale nikdy nejela.
    /// </summary>
    private static SerieVstup Rocnik(string slug) => new(
        Slug: slug,
        Nazev: $"Pohár {slug}",
        Rok: 2026,
        Kategorie: [new("Race", 1)],
        Osoby: [new("novak", "Jan", "Novák")],
        Lode:
        [
            new("a", $"Alfa {slug}", null, null, "novak"),
            new("b", $"Beta {slug}", null, null, "novak"),
            new("c", $"Cé {slug}", null, null, "novak"),
            new("d", $"Dé {slug}", null, null, "novak"),
        ],
        Prihlasky: [new("a", "Race"), new("b", "Race"), new("c", "Race"), new("d", "Race")],
        Zavody:
        [
            new(
                Slug: "prvni",
                Nazev: "První",
                Datum: new DateOnly(2026, 4, 25),
                Poradi: 1,
                Ucasti: [new("a", null, null), new("b", null, null), new("c", null, null)],
                Rozjizdky:
                [
                    new(1, null, StavRozjizdky.Dokoncena,
                        [new("a", PoradiVCili: 1), new("b", PoradiVCili: 2), new("c", PoradiVCili: 3)]),
                ]),
        ]);

    private sealed record Kontext(
        AppDbContext Db, PrihlaskyRocnikuSprava Sprava, int SerieId, Guid Ucet, Dictionary<string, int> Lode);

    private static async Task<Kontext> KontextAsync(AsyncServiceScope scope, string slug)
    {
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var serieId = await db.Serie.Where(s => s.Slug == slug).Select(s => s.Id).SingleAsync();
        var lode = await db.Prihlasky
            .Where(p => p.SerieId == serieId)
            .Select(p => new { p.Id, p.Lod!.Nazev })
            .ToDictionaryAsync(p => p.Nazev.Split(' ')[0], p => p.Id);

        // Změna nese účet, a ten musí existovat (cizí klíč do Uzivatele).
        var ucet = new Uzivatel
        {
            Id = Guid.CreateVersion7(),
            Zobrazovane = "Miloš",
            Email = $"rocnik-{Guid.NewGuid():N}@example.test",
            ZalozenV = DateTimeOffset.UtcNow,
        };
        db.Uzivatele.Add(ucet);
        await db.SaveChangesAsync();

        return new Kontext(db, scope.ServiceProvider.GetRequiredService<PrihlaskyRocnikuSprava>(),
            serieId, ucet.Id, lode);
    }

    private async Task<IReadOnlyList<PoradiLodiDto>> RaceAsync(string slug) =>
        (await fixture.CreateClient().GetFromJsonAsync<PoradiSerieDto>($"/serie/{slug}/poradi", Json))!
        .Kategorie.Single(k => k.Kategorie == "Race").Lode;

    /// <summary>
    /// <b>Deaktivace loď vyřadí z pořadí a lodím za ní posune body</b>,
    /// aktivace vrátí všechno (Filip, 2. 12. 2026). Kontroluje se výsledek
    /// na veřejném pořadí, ne stav v tabulce: o tom, co se počítá, rozhoduje
    /// dotaz pořadí, a ten by mohl filtr minout.
    /// </summary>
    [Fact]
    public async Task Deaktivace_vyradi_lod_z_poradi_a_aktivace_ji_vrati()
    {
        var slug = "rocnik-deaktivace";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        var pred = await RaceAsync(slug);
        Assert.Equal(0, pred.Single(l => l.Lod.StartsWith("Alfa")).Zastavky[0]);
        Assert.Equal(1, pred.Single(l => l.Lod.StartsWith("Beta")).Zastavky[0]);

        var (lod, chyba) = await k.Sprava.PrepniAsync(
            k.SerieId, k.Lode["Alfa"], new(StavPrihlasky.Deaktivovana, null), Kdo.Rozhodci, k.Ucet, default);
        Assert.Null(chyba);
        Assert.Equal(StavPrihlasky.Deaktivovana, lod!.Stav);

        var po = await RaceAsync(slug);
        Assert.DoesNotContain(po, l => l.Lod.StartsWith("Alfa"));
        Assert.Equal(0, po.Single(l => l.Lod.StartsWith("Beta")).Zastavky[0]);

        // Veřejné výsledky regaty i seznam lodí ročníku ji nevidí taky.
        var zavod = await fixture.CreateClient().GetFromJsonAsync<ZavodDetailDto>($"/serie/{slug}/zavody/prvni", Json);
        Assert.DoesNotContain(zavod!.Rozjizdky.SelectMany(r => r.Vysledky), v => v.Lod.StartsWith("Alfa"));
        var rocnik = await fixture.CreateClient().GetFromJsonAsync<SerieDetailDto>($"/serie/{slug}", Json);
        Assert.DoesNotContain(rocnik!.Prihlasky, p => p.Lod.StartsWith("Alfa"));

        Assert.Null((await k.Sprava.PrepniAsync(
            k.SerieId, k.Lode["Alfa"], new(StavPrihlasky.Schvalena, null), Kdo.Rozhodci, k.Ucet, default)).Chyba);

        var zpet = await RaceAsync(slug);
        Assert.Equal(0, zpet.Single(l => l.Lod.StartsWith("Alfa")).Zastavky[0]);
        Assert.Equal(1, zpet.Single(l => l.Lod.StartsWith("Beta")).Zastavky[0]);
    }

    [Fact]
    public async Task Deaktivovanou_lod_nejde_prihlasit_na_regatu()
    {
        var slug = "rocnik-deaktivovana-na-regatu";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);
        var prihlasky = scope.ServiceProvider.GetRequiredService<PrihlaskySprava>();
        var zavodId = await k.Db.Zavody.Where(z => z.SerieId == k.SerieId).Select(z => z.Id).SingleAsync();

        Assert.Null((await k.Sprava.PrepniAsync(
            k.SerieId, k.Lode["Dé"], new(StavPrihlasky.Deaktivovana, null), Kdo.Rozhodci, k.Ucet, default)).Chyba);

        var (zapsana, _, chyba, _) = await prihlasky.PrihlasAsync(
            zavodId, new PrihlaseniVstup(PrihlaskaId: k.Lode["Dé"], Potvrzeno: true), default,
            role: Prihlasky.Kdo.Rozhodci);
        Assert.Null(zapsana);
        Assert.Equal(PrihlaskyRocniku.Deaktivovana, chyba);
    }

    /// <summary>
    /// Nová loď z registrace do poháru teprve žádá. Pořadatel ji zapsáním
    /// na regatu schválí i do poháru — jedním úkonem. (Do 5. 12. 2026
    /// přicházela z veřejného formuláře, ten zmizel.)
    /// </summary>
    [Fact]
    public async Task Nova_lod_z_registrace_ceka_a_zapis_na_regate_ji_schvali()
    {
        var slug = "rocnik-formular";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);
        var prihlasky = scope.ServiceProvider.GetRequiredService<PrihlaskySprava>();
        var zavod = await k.Db.Zavody.SingleAsync(z => z.SerieId == k.SerieId);

        // Import zakládá odjetou zastávku; formulář chce vypsanou.
        zavod.Stav = StavZavodu.Vypsany;
        // Pořadatel schvaluje zápisem jen se zapnutým přepínačem (PL8).
        zavod.PoradatelZapisujeVysledky = true;
        await k.Db.SaveChangesAsync();

        // Nová loď z registrace kapitána čeká (RegistraceLodi.cs).
        var nazev = $"Kachna {slug}";
        var kapitan = fixture.KlientJako($"kachna-{Guid.NewGuid():N}", "Eva Malá", "eva@priklad.cz");
        (await kapitan.GetAsync("/ja")).EnsureSuccessStatusCode();
        var registrace = await kapitan.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska",
            new RegistraceLodiVstup("Eva", "Malá", null, nazev, "Race"), Json);
        Assert.True(registrace.IsSuccessStatusCode, await registrace.Content.ReadAsStringAsync());
        var prihlaskaId = (await registrace.Content.ReadFromJsonAsync<RegistraceLodiDto>(Json))!.Prihlaska;

        var fronta = await k.Sprava.SeznamAsync(k.SerieId, Kdo.Poradatel, default);
        Assert.Equal(1, fronta.Ceka);
        Assert.Equal(StavPrihlasky.Ceka, fronta.Lode[0].Stav);
        Assert.Equal(nazev, fronta.Lode[0].Lod);

        // Čekající loď není ve veřejném seznamu ročníku. Pořadí se tu
        // ověřit nedá: zastávka je kvůli formuláři vypsaná, takže se do
        // něj nepočítá nic a kontrola by prošla naprázdno.
        var rocnik = await fixture.CreateClient().GetFromJsonAsync<SerieDetailDto>($"/serie/{slug}", Json);
        Assert.Contains(rocnik!.Prihlasky, p => p.Lod.StartsWith("Alfa"));
        Assert.DoesNotContain(rocnik.Prihlasky, p => p.Lod == nazev);

        // Pořadatel ji zapíše na regatu jako potvrzenou — tím ji schválí i do poháru.
        Assert.Null((await prihlasky.PrihlasAsync(
            zavod.Id, new(PrihlaskaId: prihlaskaId, Potvrzeno: true), default)).Chyba);

        var stav = await k.Db.Prihlasky.AsNoTracking()
            .Where(p => p.Id == prihlaskaId)
            .Select(p => new { p.Stav, Zmeny = p.Zmeny.OrderBy(z => z.Id).Select(z => z.Na).ToList() })
            .SingleAsync();
        Assert.Equal(StavPrihlasky.Schvalena, stav.Stav);
        Assert.Equal([StavPrihlasky.Ceka, StavPrihlasky.Schvalena], stav.Zmeny);
    }

    /// <summary>
    /// <b>Rozhodnutí o přihlášce do ročníku jde kapitánovi pushem
    /// i mailem</b> (FRONTA C2). Push na účet, který přihlášku podal
    /// (zařízení se k účtu najdou přes <c>Zarizeni.UzivatelId</c>), mail na
    /// adresu toho účtu; s vrácením jde důvod. Aktivace a deaktivace
    /// schválené lodi se neposílají.
    /// </summary>
    [Fact]
    public async Task Rozhodnuti_o_prihlasce_do_rocniku_jde_kapitanovi_pushem_i_mailem()
    {
        var slug = "rocnik-zprava";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        var adresa = $"zprava-{Guid.NewGuid():N}@priklad.cz";
        var kapitan = fixture.KlientJako($"zprava-{Guid.NewGuid():N}", "Eva Malá", adresa);
        (await kapitan.GetAsync("/ja")).EnsureSuccessStatusCode();
        var registrace = await kapitan.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska",
            new RegistraceLodiVstup("Eva", "Malá", null, $"Kachna {slug}", "Race"), Json);
        Assert.True(registrace.IsSuccessStatusCode, await registrace.Content.ReadAsStringAsync());
        var prihlaskaId = (await registrace.Content.ReadFromJsonAsync<RegistraceLodiDto>(Json))!.Prihlaska;
        var evaId = await k.Db.Set<ZmenaPrihlasky>()
            .Where(z => z.PrihlaskaId == prihlaskaId).Select(z => z.UzivatelId).SingleAsync();

        Task<List<Odeslani>> Zpravy() => k.Db.Odeslani.AsNoTracking()
            .Where(o => o.Odber == Odbery.Ucet(evaId!.Value) || o.Odber == adresa)
            .OrderBy(o => o.Id).ToListAsync();

        Assert.Null((await k.Sprava.PrepniAsync(k.SerieId, prihlaskaId,
            new ZmenaPrihlaskyVstup(StavPrihlasky.KDoplneni, "chybí číslo plachty"), Kdo.Rozhodci, k.Ucet,
            default)).Chyba);
        var vraceni = await Zpravy();
        Assert.Equal(2, vraceni.Count);
        Assert.Contains(vraceni, o => o.Druh == DruhOdeslani.Push && o.Text.Contains("doplnit: chybí číslo plachty"));
        Assert.Contains(vraceni, o => o.Druh == DruhOdeslani.Email && o.Cesta == "/lode");
        // API-3: push nese ročník a loď pro appku.
        Assert.Contains(vraceni, o => o.Druh == DruhOdeslani.Push
            && ExpoPush.Data(o.Cesta, o.Data) is { } d && d["serie"] == slug && d.ContainsKey("lod"));

        Assert.Null((await k.Sprava.PrepniAsync(k.SerieId, prihlaskaId,
            new ZmenaPrihlaskyVstup(StavPrihlasky.Schvalena, null), Kdo.Rozhodci, k.Ucet, default)).Chyba);
        var po = await Zpravy();
        Assert.Equal(4, po.Count);
        Assert.Contains(po, o => o.Druh == DruhOdeslani.Push && o.Text.Contains("je přijatá do poháru"));

        // Deaktivace schválené lodi kapitánovi nic neposílá.
        Assert.Null((await k.Sprava.PrepniAsync(k.SerieId, prihlaskaId,
            new ZmenaPrihlaskyVstup(StavPrihlasky.Deaktivovana, "nejezdí"), Kdo.Rozhodci, k.Ucet,
            default)).Chyba);
        Assert.Equal(4, (await Zpravy()).Count);
    }

    [Fact]
    public async Task Poradatel_neprepise_co_v_rocniku_rozhodl_rozhodci()
    {
        var slug = "rocnik-vyssi-moc";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        Assert.Null((await k.Sprava.PrepniAsync(
            k.SerieId, k.Lode["Dé"], new(StavPrihlasky.Deaktivovana, null), Kdo.Rozhodci, k.Ucet, default)).Chyba);

        Assert.Equal(Prihlasky.RozhodlRozhodci, (await k.Sprava.PrepniAsync(
            k.SerieId, k.Lode["Dé"], new(StavPrihlasky.Schvalena, null), Kdo.Poradatel, k.Ucet, default)).Chyba);
        Assert.Equal(Prihlasky.RozhodlRozhodci,
            (await k.Sprava.VyndejAsync(k.SerieId, k.Lode["Dé"], Kdo.Poradatel, k.Ucet, default)).Chyba);

        var pohledPoradatele = (await k.Sprava.SeznamAsync(k.SerieId, Kdo.Poradatel, default))
            .Lode.Single(l => l.Id == k.Lode["Dé"]);
        Assert.Empty(pohledPoradatele.Moznosti);
        Assert.False(pohledPoradatele.SmiVyndat);

        // Obráceně ano: co udělal pořadatel, rozhodčí vrátí.
        Assert.Null((await k.Sprava.PrepniAsync(
            k.SerieId, k.Lode["Cé"], new(StavPrihlasky.Deaktivovana, null), Kdo.Poradatel, k.Ucet, default)).Chyba);
        var (zpet, chyba) = await k.Sprava.PrepniAsync(
            k.SerieId, k.Lode["Cé"], new(StavPrihlasky.Schvalena, null), Kdo.Rozhodci, k.Ucet, default);
        Assert.Null(chyba);
        Assert.Equal(StavPrihlasky.Schvalena, zpet!.Stav);
    }

    [Fact]
    public async Task Vyndat_z_rocniku_jde_jen_lod_bez_vysledku()
    {
        var slug = "rocnik-vyndat";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        Assert.Equal(PrihlaskyRocniku.MaVysledky,
            (await k.Sprava.VyndejAsync(k.SerieId, k.Lode["Alfa"], Kdo.Rozhodci, k.Ucet, default)).Chyba);

        var (nenalezeno, chyba) = await k.Sprava.VyndejAsync(k.SerieId, k.Lode["Dé"], Kdo.Rozhodci, k.Ucet, default);
        Assert.False(nenalezeno);
        Assert.Null(chyba);

        Assert.False(await k.Db.Prihlasky.AnyAsync(p => p.Id == k.Lode["Dé"]));
        Assert.True(await k.Db.Prihlasky.AnyAsync(p => p.Id == k.Lode["Alfa"]));
        // Loď sama zůstává — patří i jiným ročníkům a visí na ní kapitán.
        Assert.True(await k.Db.Lode.AnyAsync(l => l.Nazev == $"Dé {slug}"));
    }

    /// <summary>
    /// <b>Odmítnutí nové lodi zruší připojení z čekání</b> (ZAVER bod 12);
    /// zůstane jen ten, kdo loď přihlásil.
    /// </summary>
    [Fact]
    public async Task Odmitnuti_nove_lodi_zrusi_pripojeni_z_cekani()
    {
        var slug = "rocnik-odmitnuti-posadky";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        var de = await k.Db.Prihlasky.SingleAsync(p => p.Id == k.Lode["Dé"]);
        de.Stav = StavPrihlasky.Ceka;
        var registrant = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Registrant" };
        var posadka = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Posádka" };
        k.Db.Uzivatele.AddRange(registrant, posadka);
        k.Db.VazbyKLodim.AddRange(
            new VazbaKLodi { LodId = de.LodId, UzivatelId = registrant.Id, Role = RoleKLodi.Majitel,
                             Puvod = PuvodVazby.Registrace, VzniklaV = DateTimeOffset.UtcNow },
            new VazbaKLodi { LodId = de.LodId, UzivatelId = posadka.Id, Role = RoleKLodi.Posadka,
                             Puvod = PuvodVazby.Kod, VzniklaV = DateTimeOffset.UtcNow });
        await k.Db.SaveChangesAsync();

        var (_, chyba) = await k.Sprava.PrepniAsync(
            k.SerieId, de.Id, new(StavPrihlasky.Odmitnuta, "Loď na Orlíku nejezdí."), Kdo.Rozhodci, k.Ucet, default);
        Assert.Null(chyba);

        k.Db.ChangeTracker.Clear();
        var zbyle = await k.Db.VazbyKLodim.Where(v => v.LodId == de.LodId).Select(v => v.UzivatelId).ToListAsync();
        Assert.Contains(registrant.Id, zbyle);
        Assert.DoesNotContain(posadka.Id, zbyle);
    }

    /// <summary>Odmítnutí se nevyndává — zůstává i s důvodem (ZAVER bod 14).</summary>
    [Fact]
    public async Task Odmitnutou_lod_vyndat_nejde()
    {
        var slug = "rocnik-vyndat-odmitnutou";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        var de = await k.Db.Prihlasky.SingleAsync(p => p.Id == k.Lode["Dé"]);
        de.Stav = StavPrihlasky.Odmitnuta;
        await k.Db.SaveChangesAsync();

        Assert.Equal(PrihlaskyRocniku.OdmitnutaZustava,
            (await k.Sprava.VyndejAsync(k.SerieId, de.Id, Kdo.Rozhodci, k.Ucet, default)).Chyba);
        Assert.True(await k.Db.Prihlasky.AnyAsync(p => p.Id == de.Id));
        // Správa vyndání odmítnuté ani nenabídne.
        Assert.False((await k.Sprava.JednaAsync(k.SerieId, de.Id, Kdo.Rozhodci, default))!.SmiVyndat);
    }
}
