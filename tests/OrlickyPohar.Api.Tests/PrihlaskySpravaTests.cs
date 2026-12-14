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
/// Přihlášky lodí na zastávku proti reálnému PostgreSQL.
/// <para>
/// Pravidla jsou čisté funkce v <see cref="PrihlaskyTests"/>. Tady jde o to,
/// co s nimi dělá databáze: zakládání lodí, soužití s importem a co z toho
/// vidí veřejnost.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PrihlaskySpravaTests(PostgresFixture fixture)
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
    /// Ročník se dvěma kategoriemi a dvěma loděmi. Na zastávku podle importu
    /// přijela jen Anička; Bóra je v ročníku, ale na zastávce ne.
    /// </summary>
    private static SerieVstup Rocnik(string slug) => new(
        Slug: slug,
        Nazev: $"Pohár {slug}",
        Rok: 2026,
        Kategorie: [new("Race", 1), new("Pod7m", 2)],
        Osoby: [new("novak", "Jan", "Novák"), new("svoboda", "Petr", "Svoboda")],
        Lode:
        [
            new("anicka", $"Anička {slug}", "CZE 1", "Fireball", "novak"),
            new("bora", $"Bóra {slug}", "CZE 2", "Vaurien", "svoboda"),
        ],
        Prihlasky: [new("anicka", "Race"), new("bora", "Race")],
        Zavody:
        [
            new(
                Slug: "zahajeni",
                Nazev: "Zahájení sezóny",
                Datum: new DateOnly(2026, 4, 25),
                Poradi: 1,
                Ucasti: [new("anicka", "novak", null)],
                Rozjizdky:
                [
                    new(1, null, StavRozjizdky.Dokoncena, [new("anicka", PoradiVCili: 1)],
                        StavVysledku: StavVysledku.Navrzeno),
                ]),
        ]);

    private sealed record Kontext(AppDbContext Db, PrihlaskySprava Sprava, int ZavodId, int Anicka, int Bora);

    private static async Task<Kontext> KontextAsync(AsyncServiceScope scope, string slug)
    {
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var sprava = scope.ServiceProvider.GetRequiredService<PrihlaskySprava>();

        var zavodId = await db.Zavody.Where(z => z.Serie!.Slug == slug).Select(z => z.Id).FirstAsync();

        // Tyhle testy zkoušejí listinu, jak ji vede pořadatel, kterému regata
        // zápis u stolu se schválením svěřila. Vypnutý přepínač (PL8) má
        // vlastní test.
        await db.Zavody.Where(z => z.Id == zavodId)
            .ExecuteUpdateAsync(s => s.SetProperty(z => z.PoradatelZapisujeVysledky, true));
        var prihlasky = await db.Prihlasky
            .Where(p => p.Serie!.Slug == slug)
            .Select(p => new { p.Id, p.Lod!.Nazev })
            .ToListAsync();

        return new Kontext(db, sprava, zavodId,
            prihlasky.Single(p => p.Nazev.StartsWith("Anička")).Id,
            prihlasky.Single(p => p.Nazev.StartsWith("Bóra")).Id);
    }

    private async Task<ZavodDetailDto> VerejneAsync(string slug)
    {
        var odpoved = await fixture.CreateClient().GetAsync($"/serie/{slug}/zavody/zahajeni");
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
        return (await odpoved.Content.ReadFromJsonAsync<ZavodDetailDto>(Json))!;
    }

    /// <summary>
    /// <b>Rozprava zavírá startovní listinu</b> (nálezy R38 a R39,
    /// rozhodnuto 7. 11. 2026). Rozprava nemá vlastní kolonku — je to
    /// okamžik, kdy první rozjížďka dostane čas startu (K6), takže se tu
    /// nastavuje právě ten.
    /// <para>
    /// Test jde oběma směry u každého kroku. Kdyby zkoušel jen to, že
    /// pořadatel narazí, prošel by i tehdy, kdyby zámek zavřel listinu
    /// úplně všem — a to je přesně ta chyba, která by se na place
    /// projevila tím, že loď, co dorazí na poslední chvíli, nezapíše
    /// nikdo.
    /// </para>
    /// </summary>
    [Fact]
    public async Task Rozprava_zavre_listinu_vsem_krome_rozhodciho()
    {
        var slug = "prihlasky-rozprava";
        await Nahraj(Rocnik(slug));

        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        // --- Do rozpravy: beze změny proti dřívějšku -------------------
        Assert.Null((await k.Sprava.PrihlasAsync(
            k.ZavodId, new(PrihlaskaId: k.Bora, Potvrzeno: true), default)).Chyba);

        // --- Rozprava = čas startu první rozjížďky ---------------------
        var rozjizdka = await k.Db.Rozjizdky.FirstAsync(r => r.ZavodId == k.ZavodId);
        rozjizdka.StartV = new DateTimeOffset(2026, 4, 25, 8, 55, 0, TimeSpan.Zero);
        await k.Db.SaveChangesAsync();

        // --- Přidat loď: pořadatel ne, rozhodčí ano --------------------
        var opozdilec = new PrihlaseniVstup(
            NovaLod: new("Opozdilec", "Race", "Karel", "Pozdní"), Potvrzeno: true);

        Assert.Equal(
            Prihlasky.PoRozprave,
            (await k.Sprava.PrihlasAsync(k.ZavodId, opozdilec, default)).Chyba);

        var (zapsana, _, chyba, _) = await k.Sprava.PrihlasAsync(
            k.ZavodId, opozdilec, default, role: Prihlasky.Kdo.Rozhodci);
        Assert.Null(chyba);
        Assert.NotNull(zapsana);

        // --- Přepnout stav: totéž --------------------------------------
        Assert.Equal(
            Prihlasky.PoRozprave,
            (await k.Sprava.PrepniAsync(k.ZavodId, k.Bora, StavUcasti.Potvrzena, default)).Chyba);

        Assert.Null((await k.Sprava.PrepniAsync(
            k.ZavodId, k.Bora, StavUcasti.Potvrzena, default,
            role: Prihlasky.Kdo.Rozhodci)).Chyba);
    }

    /// <summary>
    /// <b>Rozhodčí má vyšší moc</b> (Filip, 2. 12. 2026). Před rozpravou
    /// smí do listiny i rozhodčí, a co rozhodne, pořadatel nepřepíše —
    /// ani přepnutím stavu, ani smazáním. Proti databázi, protože příznak
    /// rozhodčího se zapisuje do historie změn a čte se zpátky z ní.
    /// </summary>
    [Fact]
    public async Task Co_rozhodl_rozhodci_poradatel_neprepise()
    {
        var slug = "prihlasky-vyssi-moc";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        // Před rozpravou rozhodčí Bóru přihlásí a potvrdí — dřív by narazil.
        // Bóra na zastávce není, takže bez přihlášení by `PrepniAsync`
        // vracel (null, null) a všechno níž by prošlo naprázdno. Proto se
        // u prvních kroků hlídá i vrácená loď, ne jen prázdná chyba.
        var (prihlasena, _, chybaPrihlaseni, _) = await k.Sprava.PrihlasAsync(
            k.ZavodId, new PrihlaseniVstup(PrihlaskaId: k.Bora, Potvrzeno: true), default,
            role: Prihlasky.Kdo.Rozhodci);
        Assert.Null(chybaPrihlaseni);
        Assert.NotNull(prihlasena);

        var (potvrzena, chybaPotvrzeni) = await k.Sprava.PrepniAsync(
            k.ZavodId, k.Bora, StavUcasti.Potvrzena, default, role: Prihlasky.Kdo.Rozhodci);
        Assert.Null(chybaPotvrzeni);
        Assert.Equal(StavUcasti.Potvrzena, potvrzena!.Stav);

        // Obrazovka to má říct u lodi, ne až chybou po klepnutí: příznak
        // jde ven v DTO i u poslední změny v historii.
        Assert.True(potvrzena.RozhodlRozhodci);
        Assert.True(potvrzena.Historie![^1].Rozhodci);

        // Pořadatel to nevezme zpátky.
        Assert.Equal(Prihlasky.RozhodlRozhodci, (await k.Sprava.PrepniAsync(
            k.ZavodId, k.Bora, StavUcasti.Zrusena, default)).Chyba);

        // Rozhodčí sám ano.
        Assert.Null((await k.Sprava.PrepniAsync(
            k.ZavodId, k.Bora, StavUcasti.Zrusena, default, role: Prihlasky.Kdo.Rozhodci)).Chyba);

        // Odhlášení od rozhodčího nejde obejít ani novým přihlášením.
        Assert.Equal(Prihlasky.RozhodlRozhodci, (await k.Sprava.PrihlasAsync(
            k.ZavodId, new PrihlaseniVstup(PrihlaskaId: k.Bora, Potvrzeno: true), default)).Chyba);

        // Obráceně to jde: co rozhodl pořadatel, rozhodčí přepíše. Anička
        // je z importu potvrzená, takže pořadatel ji nejdřív skutečně
        // přepne — jinak by jeho krok nic nezapsal a test by nic neověřil.
        var (vracena, chybaPoradatele) = await k.Sprava.PrepniAsync(
            k.ZavodId, k.Anicka, StavUcasti.Prihlasena, default);
        Assert.Null(chybaPoradatele);
        Assert.Equal(StavUcasti.Prihlasena, vracena!.Stav);
        Assert.False(vracena.RozhodlRozhodci);
        Assert.False(vracena.Historie![^1].Rozhodci);

        var (znovu, chybaRozhodciho) = await k.Sprava.PrepniAsync(
            k.ZavodId, k.Anicka, StavUcasti.Potvrzena, default, role: Prihlasky.Kdo.Rozhodci);
        Assert.Null(chybaRozhodciho);
        Assert.Equal(StavUcasti.Potvrzena, znovu!.Stav);
        Assert.True(znovu.RozhodlRozhodci);
    }

    [Fact]
    public async Task Prihlasena_lod_je_verejne_videt_jako_nepotvrzena_a_zrusena_zmizi()
    {
        var slug = "prihlasky-verejne";
        await Nahraj(Rocnik(slug));

        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        var (lod, nova, chyba, _) = await k.Sprava.PrihlasAsync(k.ZavodId, new(PrihlaskaId: k.Bora, Potvrzeno: true), default);

        Assert.Null(chyba);
        Assert.True(nova);
        Assert.Equal(StavUcasti.Prihlasena, lod!.Stav);

        var bora = (await VerejneAsync(slug)).Lode.Single(l => l.Lod.StartsWith("Bóra"));
        Assert.False(bora.Potvrzena);

        Assert.Null((await k.Sprava.PrepniAsync(k.ZavodId, k.Bora, StavUcasti.Zrusena, default)).Chyba);

        // Zrušená přihláška veřejně neexistuje; záznam pro pořadatele zůstává.
        Assert.DoesNotContain((await VerejneAsync(slug)).Lode, l => l.Lod.StartsWith("Bóra"));
        Assert.True(await k.Db.Ucasti.AnyAsync(u => u.ZavodId == k.ZavodId && u.PrihlaskaId == k.Bora));
    }

    [Fact]
    public async Task Nova_lod_se_zalozi_i_s_majitelem_a_druhe_prihlaseni_nic_nezduplikuje()
    {
        var slug = "prihlasky-nova";
        await Nahraj(Rocnik(slug));

        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        // Ročník z importu má publikované rozjížďky, takže i tahle loď je
        // pozdní přihláška do vyhlášené regaty. Test je o zakládání lodi,
        // potvrzení patří k jeho zadání.
        var vstup = new PrihlaseniVstup(
            NovaLod: new($"Cassiopeia {slug}", "Pod7m", "Eva", "Malá", "CZE 886"), Potvrzeno: true);

        var prvni = await k.Sprava.PrihlasAsync(k.ZavodId, vstup, default);
        var druhe = await k.Sprava.PrihlasAsync(k.ZavodId, vstup, default);

        Assert.Null(prvni.Chyba);
        Assert.True(prvni.Nova);
        Assert.Equal("Pod7m", prvni.Lod!.Kategorie);
        Assert.Equal("Eva Malá", prvni.Lod.Majitel);

        // Druhé přihlášení téže lodi není chyba, jen se nic nezmění.
        Assert.Null(druhe.Chyba);
        Assert.False(druhe.Nova);

        Assert.Equal(1, await k.Db.Lode.CountAsync(l => l.Nazev == $"Cassiopeia {slug}"));
        Assert.Equal(3, await k.Db.Prihlasky.CountAsync(p => p.Serie!.Slug == slug));
    }

    /// <summary>
    /// <b>Host se nepáruje jménem na osobu s účtem</b> (konzilium vstup
    /// kapitána, ZAVER bod 14). Jmenovec s účtem by se stal majitelem lodi
    /// hosta a směl ji přihlašovat i vydávat k ní klíče.
    /// </summary>
    [Fact]
    public async Task Host_se_neparuje_jmenem_na_osobu_s_uctem()
    {
        var slug = "prihlasky-jmenovec";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        var sUctem = new Osoba { Jmeno = "Petr", Prijmeni = $"Jmenovec{slug}", UserId = Guid.NewGuid() };
        k.Db.Osoby.Add(sUctem);
        await k.Db.SaveChangesAsync();

        var (_, chyba) = (await k.Sprava.PrihlasAsync(k.ZavodId, new PrihlaseniVstup(
            NovaLod: new($"Host {slug}", "Pod7m", "Petr", $"Jmenovec{slug}", null), Potvrzeno: true), default)) is var v
            ? (v.Lod, v.Chyba) : default;
        Assert.Null(chyba);

        var lod = await k.Db.Lode.SingleAsync(l => l.Nazev == $"Host {slug}");
        Assert.NotEqual(sUctem.Id, lod.MajitelId);
    }

    /// <summary>
    /// <b>Smazání požadavku nemaže odmítnutí s historií</b> (ZAVER bod 14):
    /// jinak se odmítnutý přihlásí znovu a nikdo neví, že už jednou ne.
    /// </summary>
    [Fact]
    public async Task Smazani_pozadavku_nesmaze_odmitnuti_s_historii()
    {
        var slug = "prihlasky-odmitnuti";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        Assert.Null((await k.Sprava.PrihlasAsync(k.ZavodId, new PrihlaseniVstup(
            NovaLod: new($"Odmítnutá {slug}", "Pod7m", "Ota", "Odmítnutý", null), Potvrzeno: true), default)).Chyba);

        var prihlaska = await k.Db.Prihlasky.SingleAsync(p => p.Lod!.Nazev == $"Odmítnutá {slug}");
        prihlaska.Stav = StavPrihlasky.Odmitnuta;
        k.Db.Add(new ZmenaPrihlasky
        {
            PrihlaskaId = prihlaska.Id, Ze = StavPrihlasky.Ceka, Na = StavPrihlasky.Odmitnuta,
            Kdy = DateTimeOffset.UtcNow, Rozhodci = true, Duvod = "Loď na Orlíku nejezdí.",
        });
        var ucast = await k.Db.Ucasti.SingleAsync(u => u.PrihlaskaId == prihlaska.Id);
        ucast.Stav = StavUcasti.Odmitnuta;
        await k.Db.SaveChangesAsync();

        Assert.Null((await k.Sprava.SmazAsync(k.ZavodId, prihlaska.Id, default)).Chyba);

        k.Db.ChangeTracker.Clear();
        Assert.False(await k.Db.Ucasti.AnyAsync(u => u.PrihlaskaId == prihlaska.Id));
        Assert.True(await k.Db.Prihlasky.AnyAsync(p => p.Id == prihlaska.Id && p.Stav == StavPrihlasky.Odmitnuta));
        Assert.True(await k.Db.Set<ZmenaPrihlasky>().AnyAsync(z => z.PrihlaskaId == prihlaska.Id));
    }

    [Fact]
    public async Task Lod_z_rocniku_v_jine_kategorii_neprojde()
    {
        var slug = "prihlasky-kategorie";
        await Nahraj(Rocnik(slug));

        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        // Anička jede Race. Změna kategorie je rozhodnutí správce, ne
        // vedlejší účinek přihlášky.
        var (_, _, chyba, _) = await k.Sprava.PrihlasAsync(
            k.ZavodId, new(NovaLod: new($"Anička {slug}", "Pod7m", "Jan", "Novák")), default);

        Assert.Contains("Race", chyba);
    }

    [Fact]
    public async Task Lod_s_vysledky_zrusit_nejde()
    {
        var slug = "prihlasky-vysledky";
        await Nahraj(Rocnik(slug));

        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        var (_, chyba) = await k.Sprava.PrepniAsync(k.ZavodId, k.Anicka, StavUcasti.Zrusena, default);

        Assert.NotNull(chyba);
    }

    [Fact]
    public async Task Nove_nahrani_rocniku_prihlasky_poradatele_nesmaze()
    {
        var slug = "prihlasky-import";
        await Nahraj(Rocnik(slug));

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var k = await KontextAsync(scope, slug);
            Assert.Null((await k.Sprava.PrihlasAsync(k.ZavodId, new(PrihlaskaId: k.Bora, Potvrzeno: true), default)).Chyba);
        }

        // Sešit rozhodčího o přihlášce neví. Je to úplná pravda o tom, kdo
        // jel, ne o tom, kdo se přihlásil.
        await Nahraj(Rocnik(slug));

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var k = await KontextAsync(scope, slug);
            var bora = await k.Db.Ucasti.SingleAsync(u => u.ZavodId == k.ZavodId && u.PrihlaskaId == k.Bora);

            Assert.Equal(StavUcasti.Prihlasena, bora.Stav);
        }
    }

    /// <summary>
    /// <b>Ptá se jen to, co počet přihlášených zvýší.</b> Otázka po
    /// publikaci stála na opsaném výčtu stavů a ten se hned rozešel se
    /// skutečností: „nedostavila se" i „vyloučená" se do počtu počítají
    /// (<see cref="OrlickyPohar.Api.Features.Bodovani.Bodovani.PrihlasenaDoZavodu"/>),
    /// takže návrat z nich nic nepřidává a ptát se nemá — stejně jako se
    /// neptá druhé přihlášení téže lodi (nalezeno 16. 10. 2026).
    /// </summary>
    [Theory]
    [InlineData(StavUcasti.Nedostavila)]
    [InlineData(StavUcasti.Vyloucena)]
    public async Task Navrat_do_poctu_prihlasenych_se_po_publikaci_nepta(StavUcasti ze)
    {
        var slug = $"prihlasky-navrat-{ze}".ToLowerInvariant();
        await Nahraj(Rocnik(slug));

        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        // Ročník z importu má publikované rozjížďky, takže zábrana platí.
        Assert.True(await k.Db.Rozjizdky.AnyAsync(r => r.ZavodId == k.ZavodId && r.Publikovano));

        var ucast = await k.Db.Ucasti.SingleAsync(u => u.ZavodId == k.ZavodId && u.PrihlaskaId == k.Anicka);
        ucast.Stav = ze;
        await k.Db.SaveChangesAsync();

        var (_, _, chyba, chcePotvrdit) = await k.Sprava.PrihlasAsync(
            k.ZavodId, new(PrihlaskaId: k.Anicka), default);

        Assert.Null(chyba);
        Assert.False(chcePotvrdit);
    }

    [Fact]
    public async Task Vysledek_prihlasenou_lod_potvrdi()
    {
        var slug = "prihlasky-zapis";
        await Nahraj(Rocnik(slug));

        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);
        var zapis = scope.ServiceProvider.GetRequiredService<ZapisSprava>();

        Assert.Null((await k.Sprava.PrihlasAsync(k.ZavodId, new(PrihlaskaId: k.Bora, Potvrzeno: true), default)).Chyba);

        await VysledkySpravaTests.NeuznanaAsync(k.Db, k.ZavodId);
        var rozjizdka = await k.Db.Rozjizdky.FirstAsync(r => r.ZavodId == k.ZavodId && r.Cislo == 1);
        Assert.Null((await zapis.UlozAsync(rozjizdka,
            [new(k.Anicka, PoradiVCili: 1), new(k.Bora, PoradiVCili: 2)], default, revize: rozjizdka.Revize)).Chyba);

        // Loď s výsledkem přijela, ať byla jen přihlášená, nebo ne.
        var bora = await k.Db.Ucasti.AsNoTracking()
            .SingleAsync(u => u.ZavodId == k.ZavodId && u.PrihlaskaId == k.Bora);
        Assert.Equal(StavUcasti.Potvrzena, bora.Stav);
    }

    [Fact]
    public async Task Zmeny_stavu_se_zapisuji_i_s_duvodem_a_nepotvrzeny_pozadavek_neni_videt()
    {
        var slug = "prihlasky-historie";
        await Nahraj(Rocnik(slug));

        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        await k.Sprava.PrihlasAsync(k.ZavodId, new(PrihlaskaId: k.Bora, Potvrzeno: true), default);

        // Vrácení k doplnění bez důvodu neprojde, s důvodem ano.
        Assert.NotNull((await k.Sprava.PrepniAsync(k.ZavodId, k.Bora, StavUcasti.KDoplneni, default)).Chyba);
        var (lod, chyba) = await k.Sprava.PrepniAsync(
            k.ZavodId, k.Bora, StavUcasti.KDoplneni, default, duvod: "Chybí telefon.");
        Assert.Null(chyba);
        Assert.Equal("Chybí telefon.", lod!.Duvod);

        Assert.DoesNotContain((await VerejneAsync(slug)).Lode, l => l.Lod.StartsWith("Bóra"));

        // Pořadatel nevylučuje.
        Assert.NotNull((await k.Sprava.PrepniAsync(
            k.ZavodId, k.Anicka, StavUcasti.Vyloucena, default, duvod: "Zkratka.")).Chyba);
        Assert.Null((await k.Sprava.PrepniAsync(
            k.ZavodId, k.Anicka, StavUcasti.Vyloucena, default, duvod: "Zkratka.",
            role: Prihlasky.Kdo.Rozhodci)).Chyba);

        var anicka = (await VerejneAsync(slug)).Lode.Single(l => l.Lod.StartsWith("Anička"));
        Assert.True(anicka.Vyloucena);

        var zmeny = await k.Db.Set<ZmenaUcasti>()
            .Where(z => z.Ucast!.ZavodId == k.ZavodId)
            .OrderBy(z => z.Id)
            .Select(z => new { z.Ze, z.Na, z.Duvod })
            .ToListAsync();

        Assert.Equal(
            [(null, StavUcasti.Prihlasena, null), (StavUcasti.Prihlasena, StavUcasti.KDoplneni, "Chybí telefon."),
             (StavUcasti.Potvrzena, StavUcasti.Vyloucena, "Zkratka.")],
            zmeny.Select(z => ((StavUcasti?)z.Ze, z.Na, z.Duvod)));
    }

    /// <summary>
    /// Kapitán Bóry s účtem pošle požadavek na zastávku (`PrihlaskaKapitana`).
    /// Vrací e-mail jeho účtu. Účet se k lodi váže vazbou kapitána, ne přes
    /// osobu: osoby se mezi ročníky téhle třídy sdílejí podle jména.
    /// </summary>
    private async Task<string> KapitanPodaAsync(string slug, string? poznamka = null)
    {
        var subjekt = $"kapitan-{Guid.NewGuid():N}";
        var email = $"{subjekt}@example.test";
        var klient = fixture.KlientJako(subjekt, "Petr Svoboda", email);
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();

        int lodId;
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var ja = await db.Vazby.Where(v => v.Subject == subjekt).Select(v => v.UzivatelId).SingleAsync();
            lodId = await db.Lode.Where(l => l.Nazev == $"Bóra {slug}").Select(l => l.Id).SingleAsync();
            db.VazbyKLodim.Add(new OrlickyPohar.Api.Features.Lode.VazbaKLodi
            {
                LodId = lodId, UzivatelId = ja, Role = OrlickyPohar.Api.Features.Lode.RoleKLodi.Kapitan,
                Puvod = OrlickyPohar.Api.Features.Lode.PuvodVazby.Rucne, VzniklaV = DateTimeOffset.UtcNow,
            });
            await db.SaveChangesAsync();
        }

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/zahajeni/prihlaska",
            new PrihlaskaKapitanaVstup(lodId, null, poznamka, Souhlas: true), Json);
        Assert.True(odpoved.StatusCode == HttpStatusCode.Created, await odpoved.Content.ReadAsStringAsync());
        return email;
    }

    [Fact]
    public async Task Poradatel_vidi_kontakt_a_historii_zapise_startovne_a_smaze_pozadavek()
    {
        var slug = "prihlasky-sprava-kontakty";
        await Nahraj(Rocnik(slug));
        var email = await KapitanPodaAsync(slug, "Přijedeme v pátek.");

        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        var prehled = await k.Sprava.PrehledAsync(k.ZavodId, poradatel: true, default);
        var bora = prehled.Lode.Single(l => l.PrihlaskaId == k.Bora);

        Assert.Equal((email, "Přijedeme v pátek."), (bora.Email, bora.Poznamka));
        Assert.True(bora.ZUctuKapitana);
        Assert.NotNull(bora.PodanoV);
        Assert.True(bora.SmiSmazat);
        var zmena = Assert.Single(bora.Historie!);
        Assert.Equal("Petr Svoboda", zmena.Kdo); // z účtu, ne „z webu"

        // Startovné u zapsané lodi.
        var (anicka, chyba) = await k.Sprava.StartovneAsync(k.ZavodId, k.Anicka, new(true, "hotově"), default);
        Assert.Null(chyba);
        Assert.Equal((true, "hotově"), (anicka!.Zaplaceno, anicka.StartovnePoznamka));

        // Zapsanou loď smazat nejde, požadavek ano — ale schválená přihláška
        // do ročníku i loď zůstanou, mizí jen přihláška na regatu.
        Assert.NotNull((await k.Sprava.SmazAsync(k.ZavodId, k.Anicka, default)).Chyba);
        Assert.Null((await k.Sprava.SmazAsync(k.ZavodId, k.Bora, default)).Chyba);

        k.Db.ChangeTracker.Clear();
        Assert.False(await k.Db.Ucasti.AnyAsync(u => u.ZavodId == k.ZavodId && u.PrihlaskaId == k.Bora));
        Assert.True(await k.Db.Prihlasky.AnyAsync(p => p.Id == k.Bora && p.Stav == StavPrihlasky.Schvalena));
        Assert.True(await k.Db.Lode.AnyAsync(l => l.Nazev == $"Bóra {slug}"));
    }

    [Fact]
    public async Task Uklid_smaze_kontakty_po_konci_nasledujici_sezony()
    {
        var slug = "prihlasky-uklid-kontaktu";
        await Nahraj(Rocnik(slug));
        var email = await KapitanPodaAsync(slug);

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        // Během následující sezóny (2027) kontakt ze zastávky 2026 zůstává.
        await OrlickyPohar.Api.Features.Lode.UklidKontaktu.UklidAsync(
            db, new DateTimeOffset(2027, 11, 1, 0, 0, 0, TimeSpan.Zero), default);
        Assert.True(await db.Ucasti.AnyAsync(u => u.KontaktEmail == email));

        // Po jejím konci zmizí z přihlášky.
        await OrlickyPohar.Api.Features.Lode.UklidKontaktu.UklidAsync(
            db, new DateTimeOffset(2028, 1, 2, 0, 0, 0, TimeSpan.Zero), default);
        Assert.False(await db.Ucasti.AnyAsync(u => u.KontaktEmail == email));

        // Přihláška sama zůstává — maže se kontakt, ne historie závodu.
        Assert.True(await db.Ucasti.AnyAsync(u => u.Prihlaska!.Lod!.Nazev == $"Bóra {slug}"));
    }

    /// <summary>
    /// <b>Po vyhlášení výsledků se na pozdní přihlášku ptáme</b>
    /// (testovací session, 16. 10. 2026).
    ///
    /// <para>
    /// Pozdní přihláška je podporovaná cesta — loď se domluví telefonem
    /// na startu. Divné bylo, že se u publikované regaty stala potichu,
    /// přestože počet přihlášených vstupuje do bodů za kódy (A5.2)
    /// i za neúčast v seriálu: lodi s DNF v už vyhlášené regatě se tím
    /// změní zisk, aniž by se kdokoliv dotkl zápisu.
    /// </para>
    /// </summary>
    [Fact]
    public async Task Pozdni_prihlaska_do_vyhlasene_regaty_se_pta()
    {
        var slug = "prihlasky-po-publikaci";
        await Nahraj(Rocnik(slug));

        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        var rozjizdka = await k.Db.Rozjizdky.FirstAsync(r => r.ZavodId == k.ZavodId);
        rozjizdka.Publikovano = true;
        await k.Db.SaveChangesAsync();

        var (_, _, chyba, ptaSe) = await k.Sprava.PrihlasAsync(
            k.ZavodId, new(PrihlaskaId: k.Bora), default);
        Assert.NotNull(chyba);
        Assert.True(ptaSe);
        Assert.False(await k.Db.Ucasti.AnyAsync(
            u => u.ZavodId == k.ZavodId && u.PrihlaskaId == k.Bora));

        // S potvrzením projde — zakázat ji by vzalo legitimní opravu.
        var (lod, nova, potiz, _) = await k.Sprava.PrihlasAsync(
            k.ZavodId, new(PrihlaskaId: k.Bora, Potvrzeno: true), default);
        Assert.Null(potiz);
        Assert.True(nova);
        Assert.NotNull(lod);
    }

    /// <summary>
    /// <b>Přihlášení na místě</b> (prezence, Filip 12. 12. 2026): loď u stolu
    /// se zapíše rovnou jako na místě, jedním voláním. Sabotáž: bez příznaku
    /// zůstane zapsaná — o stavu tedy rozhoduje příznak, ne náhoda.
    /// </summary>
    /// <summary>
    /// <b>PL8 (Filip, 14. 12. 2026): zápis u stolu schvaluje jen pořadatel,
    /// kterému to regata svěřila.</b> S vypnutým přepínačem <i>Pořadatelský
    /// tým to zvládne sám</i> loď zapsaná u stolu čeká na rozhodčího, a to
    /// i loď, která v poháru už je. Pořadatel ji nesmí schválit ani druhými
    /// dveřmi, přepnutím požadavku. Sabotáž: se zapnutým přepínačem projde
    /// tentýž úkon — test tak nepropadne jen proto, že pořadatel nesmí nic.
    /// </summary>
    [Fact]
    public async Task Zapis_u_stolu_bez_prepinace_ceka_na_rozhodciho()
    {
        var slug = "prihlasky-pl8";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);
        await k.Db.Zavody.Where(z => z.Id == k.ZavodId)
            .ExecuteUpdateAsync(s => s.SetProperty(z => z.PoradatelZapisujeVysledky, false));

        // Loď z poháru zapsaná u stolu čeká jako požadavek.
        var (bora, nova, chyba, _) = await k.Sprava.PrihlasAsync(
            k.ZavodId, new PrihlaseniVstup(PrihlaskaId: k.Bora, Potvrzeno: true, NaMiste: true), default);
        Assert.Null(chyba);
        Assert.True(nova);
        Assert.Equal(StavUcasti.Pozadavek, bora!.Stav);
        Assert.DoesNotContain(StavUcasti.Prihlasena, bora.MozneStavy);
        Assert.DoesNotContain((await VerejneAsync(slug)).Lode, l => l.Lod.StartsWith("Bóra"));

        // Druhé zapsání nic nezdvojí.
        var (znovu, novaZnovu, _, _) = await k.Sprava.PrihlasAsync(
            k.ZavodId, new PrihlaseniVstup(PrihlaskaId: k.Bora, Potvrzeno: true), default);
        Assert.False(novaZnovu);
        Assert.Single(znovu!.Historie!);

        // Přepnutím ho pořadatel neschválí.
        var (_, chybaPrepnuti) = await k.Sprava.PrepniAsync(k.ZavodId, k.Bora, StavUcasti.Prihlasena, default);
        Assert.Equal(Prihlasky.SchvalujeRozhodci, chybaPrepnuti);

        // Nová loď do ročníku čeká taky — v poháru ještě není.
        var (kachna, _, chybaNove, _) = await k.Sprava.PrihlasAsync(k.ZavodId, new PrihlaseniVstup(
            NovaLod: new NovaLodVstup($"Kachna {slug}", "Race", "Eva", "Malá"), Potvrzeno: true), default);
        Assert.Null(chybaNove);
        Assert.Equal(StavUcasti.Pozadavek, kachna!.Stav);
        Assert.Equal(StavPrihlasky.Ceka, await k.Db.Prihlasky.AsNoTracking()
            .Where(p => p.Id == kachna.PrihlaskaId).Select(p => p.Stav).SingleAsync());

        // Rozhodčí ji schválí týmž přechodem jako přihlášku z webu.
        var (schvalena, chybaRozhodciho) = await k.Sprava.PrepniAsync(
            k.ZavodId, kachna.PrihlaskaId, StavUcasti.Prihlasena, default, role: Prihlasky.Kdo.Rozhodci);
        Assert.Null(chybaRozhodciho);
        Assert.Equal(StavUcasti.Prihlasena, schvalena!.Stav);
        Assert.Equal(StavPrihlasky.Schvalena, await k.Db.Prihlasky.AsNoTracking()
            .Where(p => p.Id == kachna.PrihlaskaId).Select(p => p.Stav).SingleAsync());

        // Sabotáž: se zapnutým přepínačem pořadatel tentýž požadavek zapíše.
        await k.Db.Zavody.Where(z => z.Id == k.ZavodId)
            .ExecuteUpdateAsync(s => s.SetProperty(z => z.PoradatelZapisujeVysledky, true));
        // Nový scope: kontext výš drží regatu načtenou i se starým přepínačem.
        await using var dalsi = fixture.Services.CreateAsyncScope();
        var (pusteny, chybaPustene) = await dalsi.ServiceProvider.GetRequiredService<PrihlaskySprava>()
            .PrepniAsync(k.ZavodId, k.Bora, StavUcasti.Prihlasena, default);
        Assert.Null(chybaPustene);
        Assert.Equal(StavUcasti.Prihlasena, pusteny!.Stav);
    }

    [Fact]
    public async Task Prihlaseni_na_miste_zapise_lod_rovnou_jako_na_miste()
    {
        var slug = "prihlasky-na-miste";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        var (lod, nova, chyba, _) = await k.Sprava.PrihlasAsync(
            k.ZavodId, new PrihlaseniVstup(PrihlaskaId: k.Bora, Potvrzeno: true, Souhlas: true, NaMiste: true), default);
        Assert.Null(chyba);
        Assert.True(nova);
        Assert.Equal(StavUcasti.Potvrzena, lod!.Stav);
        Assert.NotNull(lod.SouhlasV);
        Assert.Equal([StavUcasti.Prihlasena, StavUcasti.Potvrzena], lod.Historie!.Select(z => z.Na));

        // Druhé odeslání nic nezdvojí: loď na místě zůstane, historie taky.
        var (znovu, _, chybaZnovu, _) = await k.Sprava.PrihlasAsync(
            k.ZavodId, new PrihlaseniVstup(PrihlaskaId: k.Bora, Potvrzeno: true, NaMiste: true), default);
        Assert.Null(chybaZnovu);
        Assert.Equal(StavUcasti.Potvrzena, znovu!.Stav);
        Assert.Equal(2, znovu.Historie!.Count);

        // Sabotáž: bez příznaku zůstane jen zapsaná.
        var slug2 = "prihlasky-na-miste-bez";
        await Nahraj(Rocnik(slug2));
        var k2 = await KontextAsync(scope, slug2);
        var (jen, _, _, _) = await k2.Sprava.PrihlasAsync(
            k2.ZavodId, new PrihlaseniVstup(PrihlaskaId: k2.Bora, Potvrzeno: true), default);
        Assert.Equal(StavUcasti.Prihlasena, jen!.Stav);
    }

    /// <summary>
    /// Když druhá část (na místě) neprojde, neuloží se ani první: žádný
    /// napůl stav, ani souhlas. Loď, o které naposledy rozhodl rozhodčí,
    /// pořadatel na místo nepřepne.
    /// </summary>
    [Fact]
    public async Task Prihlaseni_na_miste_bez_napul_stavu_kdyz_potvrzeni_nejde()
    {
        var slug = "prihlasky-na-miste-napul";
        await Nahraj(Rocnik(slug));
        await using var scope = fixture.Services.CreateAsyncScope();
        var k = await KontextAsync(scope, slug);

        Assert.Null((await k.Sprava.PrihlasAsync(
            k.ZavodId, new PrihlaseniVstup(PrihlaskaId: k.Bora, Potvrzeno: true), default,
            role: Prihlasky.Kdo.Rozhodci)).Chyba);

        var (lod, _, chyba, _) = await k.Sprava.PrihlasAsync(
            k.ZavodId, new PrihlaseniVstup(PrihlaskaId: k.Bora, Potvrzeno: true, Souhlas: true, NaMiste: true), default);
        Assert.Null(lod);
        Assert.Equal(Prihlasky.RozhodlRozhodci, chyba);

        await using var cerstvy = fixture.Services.CreateAsyncScope();
        var db = cerstvy.ServiceProvider.GetRequiredService<AppDbContext>();
        var ucast = await db.Ucasti.AsNoTracking().SingleAsync(u => u.ZavodId == k.ZavodId && u.PrihlaskaId == k.Bora);
        Assert.Equal(StavUcasti.Prihlasena, ucast.Stav);
        Assert.Null(ucast.SouhlasV);
        Assert.Single(await db.Set<ZmenaUcasti>().Where(z => z.UcastId == ucast.Id).ToListAsync());
    }
}
