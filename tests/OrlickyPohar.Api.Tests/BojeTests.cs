using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Boje;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Stavění a přenastavování bójí proti reálnému PostgreSQL.
/// <para>
/// Jádro věci: <b>přenastavení nesmí přepsat, kde bóje stála</b>. Trasa lodi
/// se k trati vztahuje tak, jak stála tehdy — bez historie by se po posunu
/// bóje přepsala i minulost.
/// </para>
/// <para>Nic se neuklízí mazáním tabulek, databázi sdílí celá kolekce.</para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class BojeTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(2026, 10, 5, 8, 0, 0, TimeSpan.Zero);

    /// <summary>Úložiště, které nic neukládá, ale zná veřejnou adresu.</summary>
    private sealed class VerejneUloziste : OrlickyPohar.Api.Features.Fotky.IUloziste
    {
        public bool Pripraveno => true;
        public string? VerejnaAdresa => "https://foto.example";
        /// <summary>Čtení tenhle test nepotřebuje; čte se jen u oponentury.</summary>
        public Task<Stream?> CtiAsync(string klic, CancellationToken ct) =>
            Task.FromResult<Stream?>(null);


        public Task UlozAsync(
            string klic, byte[] data, string typ, CancellationToken ct, string? cache = null) =>
            Task.CompletedTask;

        public Task SmazAsync(string klic, CancellationToken ct) => Task.CompletedTask;
    }

    private (AppDbContext Db, BojeSprava Boje) Sluzby()
    {
        var (db, boje, _) = SluzbyITrat();
        return (db, boje);
    }

    /// <summary>
    /// Služby i s tratí. Potřeba tam, kde se měří, jestli na záznamu bóje
    /// něco visí: přijetí trati je právě ta věc, která ho udělá důležitým.
    /// </summary>
    private (AppDbContext Db, BojeSprava Boje, TratSprava Trat) SluzbyITrat()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        // Úložiště vlastní, ne ze služeb: v CI není nastavené a `Nahravani.Dto`
        // by bez veřejné adresy vydal null. Test má měřit projekci, ne to,
        // jestli má běh nakonfigurované R2.
        var uloziste = new VerejneUloziste();
        var trate = new TratSprava(db, TimeProvider.System, new VerejneUloziste());
        return (db, new BojeSprava(
            db, TimeProvider.System, uloziste, trate,
            new OrlickyPohar.Api.Features.Fotky.FotkySprava(
                db, uloziste, TimeProvider.System,
                NullLogger<OrlickyPohar.Api.Features.Fotky.FotkySprava>.Instance),
            NullLogger<BojeSprava>.Instance), trate);
    }

    /// <summary>
    /// Udělá z bóje „důležitou": rozhodčí trať přijme, takže šla ven ve
    /// veřejné trati. Pak se zase odemkne, aby se dalo pípat a sbírat.
    /// </summary>
    private static async Task DulezitaAsync(TratSprava trate, Zavod zavod, Uzivatel kdo)
    {
        await trate.HotovoAsync(zavod.Id, true, default);
        await trate.PrijmiAsync(zavod.Id, kdo.Id, default);
        await trate.PrestavbaAsync(zavod.Id, true, default);
    }

    private static async Task<(Zavod Zavod, Uzivatel Kdo)> RegataAsync(AppDbContext db)
    {
        var klic = Guid.NewGuid().ToString("N")[..8];
        var serie = new Serie { Slug = $"boje-{klic}", Nazev = "Bójová série", Rok = 2027 };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();

        var zavod = new Zavod
        {
            SerieId = serie.Id,
            Slug = $"regata-{klic}",
            Nazev = "Bójová regata",
            Datum = new DateOnly(2027, 5, 15),
        };
        db.Zavody.Add(zavod);

        var kdo = new Uzivatel
        {
            Id = Guid.CreateVersion7(),
            Zobrazovane = "Pořadatel",
            Email = $"boje-{klic}@example.test",
            ZalozenV = Ted,
        };
        db.Uzivatele.Add(kdo);
        await db.SaveChangesAsync();
        return (zavod, kdo);
    }

    private static PipnutiVstup Bod(string nazev, double sirka = 49.516, int? nahrazuje = null) =>
        new(nazev, 0, sirka, 14.165, 5, nahrazuje);

    /// <summary>Bod odečtený z mapy: bez přesnosti, protože mapa neměří.</summary>
    private static PipnutiVstup ZMapy(string nazev, ZdrojPolohy zdroj = ZdrojPolohy.Mapa) =>
        new(nazev, 0, 49.4957254, 14.1841419, null, null, zdroj);

    /// <summary>
    /// <b>Značení se přepisuje, měření ne</b> (rozhodnutí 7 druhého
    /// konzilia, 22. 11. 2026). Barva a tvar popisují tentýž kus plastu —
    /// pípnutí si je po staré bóji schválně přebírá —, takže špatně
    /// zapsanou barvu musí jít opravit bez toho, aby vznikl nový záznam
    /// o poloze.
    /// </summary>
    [Fact]
    public async Task Znaceni_jde_prepsat_a_polohy_se_to_nedotkne()
    {
        var (db, boje) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        var (postavena, _) = await boje.PipniAsync(
            zavod.Id,
            new PipnutiVstup("Otočná 1", 0, 49.516, 14.165, 5, null, null, BarvaBoje.Zluta),
            kdo.Id,
            default);

        // <b>Porovnává se načtené proti načtenému.</b> Postgres ukládá
        // `timestamptz` s mikrosekundovou přesností, kdežto .NET tiká po
        // 100 ns — hodnota z paměti se tedy téže hodnotě ze zápisu nikdy
        // nerovná a test by padal na dvou ticích, ne na chybě v kódu.
        var pred = await db.Boje.AsNoTracking().SingleAsync(b => b.Id == postavena!.Id);

        Assert.Null(await boje.ZnaceniAsync(
            zavod.Id,
            postavena!.Id,
            new ZnaceniBojeVstup(BarvaBoje.Oranzova, TvarBoje.Kuzelova, DruhZnaceni.NaseBoje,
                "  kotva se trhá  "),
            default));

        var po = await db.Boje.AsNoTracking().SingleAsync(b => b.Id == postavena.Id);
        Assert.Equal(BarvaBoje.Oranzova, po.Barva);
        Assert.Equal(TvarBoje.Kuzelova, po.Tvar);
        Assert.Equal(DruhZnaceni.NaseBoje, po.Znaceni);
        // Poznámka se ořízne a prázdná je `null`, ne mezera.
        Assert.Equal("kotva se trhá", po.Popis);

        // A tohle je ta podstatná věc: měření se nehnulo a nevznikl druhý
        // záznam. Jinak by z opravy barvy bylo pípnutí, které se nestalo.
        Assert.Equal(pred.Sirka, po.Sirka);
        Assert.Equal(pred.Delka, po.Delka);
        Assert.Equal(pred.PresnostM, po.PresnostM);
        Assert.Equal(pred.Zdroj, po.Zdroj);
        Assert.Equal(pred.PostavenaV, po.PostavenaV);
        Assert.Equal(1, await db.Boje.CountAsync(b => b.ZavodId == zavod.Id));
    }

    /// <summary>
    /// <b>`null` znamená „neuvedeno" a musí jít nastavit.</b> Proto se
    /// posílá celá čtveřice: částečná úprava by prázdno neuměla odlišit
    /// od „nech, jak bylo".
    /// </summary>
    [Fact]
    public async Task Znaceni_jde_i_vymazat()
    {
        var (db, boje) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        var (postavena, _) = await boje.PipniAsync(
            zavod.Id,
            new PipnutiVstup("Bóje", 0, 49.516, 14.165, 5, null, null, BarvaBoje.Zluta,
                TvarBoje.Kulova),
            kdo.Id,
            default);

        Assert.Null(await boje.ZnaceniAsync(
            zavod.Id, postavena!.Id, new ZnaceniBojeVstup(), default));

        var po = await db.Boje.AsNoTracking().SingleAsync(b => b.Id == postavena.Id);
        Assert.Null(po.Barva);
        Assert.Null(po.Tvar);
        Assert.Null(po.Popis);
    }

    /// <summary>
    /// Do přijaté trati se nesahá. Veřejně vydaná trať nese i barvu, takže
    /// tiché přebarvení by změnilo, co už někdo viděl.
    /// </summary>
    [Fact]
    public async Task Znaceni_do_prijate_trati_nejde()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        var (postavena, _) = await boje.PipniAsync(zavod.Id, Bod("Otočná"), kdo.Id, default);
        await trate.HotovoAsync(zavod.Id, true, default);
        await trate.PrijmiAsync(zavod.Id, kdo.Id, default);

        Assert.NotNull(await boje.ZnaceniAsync(
            zavod.Id, postavena!.Id, new ZnaceniBojeVstup(BarvaBoje.Modra), default));

        var po = await db.Boje.AsNoTracking().SingleAsync(b => b.Id == postavena.Id);
        Assert.Null(po.Barva);
    }

    /// <summary>
    /// Přenastavený záznam platí jen pro dobu, kdy platil — čím ta značka
    /// je, řekne dnes její nástupce. <b>Sebraná se přebarvit smí</b>:
    /// špatně zapsanou barvu musí jít opravit i večer na břehu.
    ///
    /// <para>
    /// <b>Bóje musí být „důležitá", jinak ji sebrání rovnou zahodí.</b>
    /// <c>SeberAsync</c> volá <c>ZahodAsync</c> a záznam, na kterém nic
    /// nevisí, zmizí celý — překlep při pípnutí není historie. Případ
    /// „sebraná a přebarvená" tedy existuje jedině u záznamu, na kterém
    /// něco stojí; tady ho drží přijatá trať. Zjištěno z červeného CI
    /// 22. 11. 2026, protože integrační testy odsud nejdou spustit.
    /// </para>
    /// </summary>
    [Fact]
    public async Task Nahrazeny_zaznam_se_neprebarvuje_sebrany_ano()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        var (stara, _) = await boje.PipniAsync(zavod.Id, Bod("Otočná"), kdo.Id, default);
        var (nova, _) = await boje.PipniAsync(
            zavod.Id, Bod("Otočná", 49.517, stara!.Id), kdo.Id, default);

        // Trať se přijme a zase odemkne: obě bóje tím stály ve vodě, když
        // šla trať ven, takže je úklid nesmí zahodit.
        await DulezitaAsync(trate, zavod, kdo);

        Assert.NotNull(await boje.ZnaceniAsync(
            zavod.Id, stara!.Id, new ZnaceniBojeVstup(BarvaBoje.Modra), default));

        // Nástupce ano — a pak i po sebrání.
        Assert.Null(await boje.ZnaceniAsync(
            zavod.Id, nova!.Id, new ZnaceniBojeVstup(BarvaBoje.Modra), default));
        Assert.Null(await boje.SeberAsync(zavod.Id, nova.Id, default));
        Assert.True(await db.Boje.AnyAsync(b => b.Id == nova.Id));

        Assert.Null(await boje.ZnaceniAsync(
            zavod.Id, nova.Id, new ZnaceniBojeVstup(BarvaBoje.Zelena), default));

        var po = await db.Boje.AsNoTracking().SingleAsync(b => b.Id == nova.Id);
        Assert.Equal(BarvaBoje.Zelena, po.Barva);
    }

    [Fact]
    public async Task Postavena_boje_dostane_poradi_za_posledni()
    {
        var (db, boje) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        var (prvni, _) = await boje.PipniAsync(zavod.Id, Bod("Start levý"), kdo.Id, default);
        var (druha, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 1"), kdo.Id, default);

        Assert.Equal(1, prvni!.Poradi);
        Assert.Equal(2, druha!.Poradi);
        Assert.Equal("Pořadatel", druha.Postavil);
    }

    [Fact]
    public async Task Zdroj_polohy_se_ulozi_a_vrati()
    {
        var (db, boje) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        var (pipnuta, _) = await boje.PipniAsync(zavod.Id, Bod("Start levý"), kdo.Id, default);
        var (zmapy, _) = await boje.PipniAsync(zavod.Id, ZMapy("Bóje 1"), kdo.Id, default);
        var (zqr, _) = await boje.PipniAsync(zavod.Id, ZMapy("Cíl", ZdrojPolohy.Qr), kdo.Id, default);

        // Pípnutí měří a hlásí přesnost; odečtený bod ji nemá a nesmí mít.
        Assert.Equal(ZdrojPolohy.Telefon, pipnuta!.Zdroj);
        Assert.Equal(5, pipnuta.PresnostM);
        Assert.Equal(ZdrojPolohy.Mapa, zmapy!.Zdroj);
        Assert.Null(zmapy.PresnostM);
        Assert.Equal(ZdrojPolohy.Qr, zqr!.Zdroj);

        // A drží to i po novém načtení, ne jen v odpovědi na zápis.
        var vse = await boje.SeznamAsync(zavod.Id, iHistorie: true, default);
        Assert.Equal(ZdrojPolohy.Mapa, vse.Single(b => b.Id == zmapy.Id).Zdroj);
    }

    /// <summary>
    /// <b>Přenastavení při stavbě historii nevyrábí.</b> Dřív tenhle test
    /// tvrdil opak — že původní záznam zůstane vždycky. Filip to otočil
    /// (9. 10. 2026): <i>„Když se překlepnem, nebo rozhodneme to přendat
    /// při stavbě, před schválením, tak nám ten údaj k ničemu není a ani
    /// na něm nic nevisí."</i> Že záznam zůstane, když na něm něco visí,
    /// hlídají testy ve <c>TratSpravaTests</c>.
    /// </summary>
    [Fact]
    public async Task Prenastaveni_pri_stavbe_nevyrabi_historii()
    {
        var (db, boje) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);
        var (puvodni, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 1"), kdo.Id, default);

        var (nova, chyba) = await boje.PipniAsync(
            zavod.Id, Bod("Bóje 1", sirka: 49.52, nahrazuje: puvodni!.Id), kdo.Id, default);

        Assert.Null(chyba);
        // Trať vidí jen novou polohu…
        var platne = await boje.SeznamAsync(zavod.Id, iHistorie: false, default);
        Assert.Single(platne);
        Assert.Equal(nova!.Id, platne[0].Id);
        Assert.Equal(49.52, platne[0].Sirka, 5);
        // …a historie je prázdná: trať nikdo nepřijal a žádný prvek na
        // ten záznam neukazoval, takže na něm nic neviselo.
        var vse = await boje.SeznamAsync(zavod.Id, iHistorie: true, default);
        Assert.Single(vse);
        Assert.DoesNotContain(vse, b => b.Id == puvodni.Id);
        // Pořadí se po bóji, kterou nahrazuje, převezme.
        Assert.Equal(puvodni.Poradi, nova.Poradi);
    }

    [Fact]
    public async Task Tataz_boje_se_neprenastavi_dvakrat()
    {
        var (db, boje) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);
        var (puvodni, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 1"), kdo.Id, default);
        await boje.PipniAsync(zavod.Id, Bod("Bóje 1", nahrazuje: puvodni!.Id), kdo.Id, default);

        var (nic, chyba) = await boje.PipniAsync(
            zavod.Id, Bod("Bóje 1", nahrazuje: puvodni.Id), kdo.Id, default);

        Assert.Null(nic);
        Assert.NotNull(chyba);
    }

    /// <summary>
    /// <b>Sebraná bóje zůstane v záznamech jen tehdy, když na ní něco
    /// visí</b> (Filip, 9. 10. 2026). Dřív tenhle test tvrdil, že zůstane
    /// vždycky; bóje sebraná při stavbě ale nikomu nesloužila a v seznamu
    /// jen překážela tomu, co platí.
    /// </summary>
    [Fact]
    public async Task Sebrana_boje_zustane_v_zaznamech_jen_kdyz_na_ni_neco_visi()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        // Bóje sebraná při stavbě: nic na ní nevisí, takže nezůstane nic.
        var (pri_stavbe, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 1"), kdo.Id, default);
        Assert.Null(await boje.SeberAsync(zavod.Id, pri_stavbe!.Id, default));
        Assert.Empty(await boje.SeznamAsync(zavod.Id, iHistorie: true, default));

        // Bóje, která stála ve vodě při přijetí trati, šla ven veřejně —
        // a co bylo veřejné, se zpětně nepřepisuje.
        var (verejna, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 2"), kdo.Id, default);
        await DulezitaAsync(trate, zavod, kdo);
        Assert.Null(await boje.SeberAsync(zavod.Id, verejna!.Id, default));

        Assert.Empty(await boje.SeznamAsync(zavod.Id, iHistorie: false, default));
        var vse = await boje.SeznamAsync(zavod.Id, iHistorie: true, default);
        Assert.True(vse.Single().Sebrana);
    }

    [Fact]
    public async Task Cizi_boje_se_prenastavit_nebo_sebrat_neda()
    {
        var (db, boje) = Sluzby();
        var (prvni, kdo) = await RegataAsync(db);
        var (druha, _) = await RegataAsync(db);
        var (cizi, _) = await boje.PipniAsync(prvni.Id, Bod("Bóje 1"), kdo.Id, default);

        var (nic, chyba) = await boje.PipniAsync(
            druha.Id, Bod("Bóje 1", nahrazuje: cizi!.Id), kdo.Id, default);

        Assert.Null(nic);
        Assert.NotNull(chyba);
        Assert.NotNull(await boje.SeberAsync(druha.Id, cizi.Id, default));
    }

    [Fact]
    public async Task Nepresne_pipnuti_se_do_databaze_nedostane()
    {
        var (db, boje) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        var (nic, chyba) = await boje.PipniAsync(
            zavod.Id, new PipnutiVstup("Bóje 1", 0, 49.516, 14.165, 250, null), kdo.Id, default);

        Assert.Null(nic);
        Assert.NotNull(chyba);
        Assert.Empty(await db.Boje.Where(b => b.ZavodId == zavod.Id).ToListAsync());
    }

    /// <summary>
    /// Fotky jsou doklad k poloze, takže musí dojít až ke klientovi — a čerstvě
    /// pípnutá bóje žádnou nemá. Bez téhle kontroly by se projekce dala
    /// omylem zúžit zpátky na SQL a fotky by tiše vypadly.
    /// <para>
    /// <b>Víc než jedna</b>: jeden snímek zblízka neukáže zároveň bóji
    /// i břeh za ní, a teprve obojí dohromady říká, kde to je.
    /// </para>
    /// </summary>
    [Fact]
    public async Task Fotky_u_boje_dojdou_do_seznamu_v_poradi_nahrani()
    {
        var (db, boje) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        var (postavena, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 1"), kdo.Id, default);
        Assert.Empty(postavena!.Fotky);
        Assert.Empty((await boje.SeznamAsync(zavod.Id, false, default)).Single().Fotky);

        var zblizka = Snimek(kdo.Id, "Bóje zblízka", Ted);
        // Druhá je starší, ať je vidět, že se řadí podle nahrání a ne
        // podle toho, jak je vrátí databáze.
        var sbrehem = Snimek(kdo.Id, "Bóje a břeh za ní", Ted.AddMinutes(-5));
        db.Fotky.AddRange(sbrehem, zblizka);
        foreach (var f in new[] { zblizka, sbrehem }) f.UBojeId = postavena.Id;
        await db.SaveChangesAsync();

        var sFotkami = (await boje.SeznamAsync(zavod.Id, false, default)).Single();
        Assert.Equal(2, sFotkami.Fotky.Count);
        Assert.Equal(["Bóje a břeh za ní", "Bóje zblízka"], sFotkami.Fotky.Select(f => f.Popis));
        Assert.Equal("Miloš Zvonař", sFotkami.Fotky[0].Autor);
        Assert.Contains(sbrehem.Id.ToString("N"), sFotkami.Fotky[0].Nahled);
        // Id musí dojít ke klientovi, jinak nejde odebrat jedna z několika.
        Assert.Equal(sbrehem.Id, sFotkami.Fotky[0].Id);
    }

    /// <summary>
    /// <b>Fotka jde se záznamem.</b> Dřív tu stálo, že sebraná bóje si
    /// fotky nechává a úklid patří na konec ročníku — to bylo Filipovo
    /// ranní rozhodnutí z 9. 10. 2026. Večer téhož dne ho otočil:
    /// <i>„a ty fotky nemá taky cenu držet."</i> U polohy, kterou nikdo
    /// neviděl a na které nic nestojí, není co dokládat — a fotka na
    /// rozdíl od řádku stojí místo na disku.
    /// <para>
    /// Když na záznamu něco visí, zůstává i s fotkami.
    /// </para>
    /// </summary>
    [Fact]
    public async Task Fotka_jde_se_zaznamem()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        var (pri_stavbe, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 1"), kdo.Id, default);
        var zahozena = Snimek(kdo.Id, "Bóje zblízka", Ted);
        zahozena.UBojeId = pri_stavbe!.Id;
        db.Fotky.Add(zahozena);
        await db.SaveChangesAsync();

        Assert.Null(await boje.SeberAsync(zavod.Id, pri_stavbe.Id, default));
        Assert.Empty(await boje.SeznamAsync(zavod.Id, iHistorie: true, default));
        Assert.False(await db.Fotky.AnyAsync(f => f.Id == zahozena.Id));

        // A naopak: na čem něco visí, tomu fotka zůstane.
        var (verejna, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 2"), kdo.Id, default);
        var zustane = Snimek(kdo.Id, "Bóje a břeh", Ted);
        zustane.UBojeId = verejna!.Id;
        db.Fotky.Add(zustane);
        await db.SaveChangesAsync();
        await DulezitaAsync(trate, zavod, kdo);

        Assert.Null(await boje.SeberAsync(zavod.Id, verejna.Id, default));

        var sebrana = (await boje.SeznamAsync(zavod.Id, iHistorie: true, default))
            .Single(b => b.Id == verejna.Id);
        Assert.True(sebrana.Sebrana);
        Assert.Single(sebrana.Fotky);
    }

    /// <summary>
    /// Sebraná bóje ve vodě není, takže se nemá co přenastavovat. Dřív
    /// se hlídalo jen nahrazení, takže šla sebraná bóje přenastavením
    /// „oživit" — vznikl by platný záznam navazující na něco, co leží
    /// na břehu (oponentura, 9. 10. 2026).
    /// </summary>
    [Fact]
    public async Task Sebranou_boji_nejde_prenastavit()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);
        var (postavena, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 1"), kdo.Id, default);
        // Bóje musí po sebrání zůstat, jinak by se neměřila tahle ochrana,
        // ale jen to, že záznam zmizel.
        await DulezitaAsync(trate, zavod, kdo);
        Assert.Null(await boje.SeberAsync(zavod.Id, postavena!.Id, default));

        var (nic, chyba) = await boje.PipniAsync(
            zavod.Id, Bod("Bóje 1", nahrazuje: postavena.Id), kdo.Id, default);

        Assert.Null(nic);
        Assert.Contains("sebraná", chyba);
        // A trať tím nezískala druhý záznam.
        Assert.Empty(await boje.SeznamAsync(zavod.Id, iHistorie: false, default));
    }

    /// <summary>
    /// „Za poslední" znamená za poslední <b>na trati</b>. Dřív se počítalo
    /// přes všechny záznamy včetně sebraných, takže po sebrání poslední
    /// bóje dostala další číslo, které na trati nikomu nepatřilo
    /// (oponentura, 9. 10. 2026).
    /// </summary>
    [Fact]
    public async Task Poradi_za_posledni_pocita_jen_to_co_stoji()
    {
        var (db, boje) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        var (prvni, _) = await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        var (druha, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 1"), kdo.Id, default);
        Assert.Equal(2, druha!.Poradi);

        // Druhou sebereme: na trati zůstala jedna, takže další je druhá.
        Assert.Null(await boje.SeberAsync(zavod.Id, druha.Id, default));
        var (treti, _) = await boje.PipniAsync(zavod.Id, Bod("Cíl"), kdo.Id, default);
        Assert.Equal(2, treti!.Poradi);

        // Přenastavení pořadí nemění ani teď — bere ho po staré bóji.
        var (ctvrta, _) = await boje.PipniAsync(
            zavod.Id, Bod("Start", nahrazuje: prvni!.Id), kdo.Id, default);
        Assert.Equal(prvni.Poradi, ctvrta!.Poradi);
    }

    /// <summary>
    /// <b>Barva a tvar patří bóji, ne prvku</b> (Filip, 9. 10. 2026): je to
    /// vlastnost toho kusu plastu ve vodě. Přenastavená bóje si je proto
    /// přebírá — je to tentýž kus, jen jinde.
    /// </summary>
    [Fact]
    public async Task Prenastavena_boje_si_barvu_a_tvar_prebira()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        var (puvodni, _) = await boje.PipniAsync(
            zavod.Id,
            Bod("bóje 1") with { Barva = BarvaBoje.Zelena, Tvar = TvarBoje.Kuzelova },
            kdo.Id, default);
        Assert.Equal(BarvaBoje.Zelena, puvodni!.Barva);
        Assert.Equal(TvarBoje.Kuzelova, puvodni.Tvar);

        // Posunutí beze změny barvy: přebírá se.
        var (posunuta, _) = await boje.PipniAsync(
            zavod.Id, Bod("bóje 1", nahrazuje: puvodni.Id), kdo.Id, default);
        Assert.Equal(BarvaBoje.Zelena, posunuta!.Barva);
        Assert.Equal(TvarBoje.Kuzelova, posunuta.Tvar);

        // A když se vymění za jinou, platí nová.
        var (jina, _) = await boje.PipniAsync(
            zavod.Id,
            Bod("bóje 1", nahrazuje: posunuta.Id) with { Barva = BarvaBoje.Oranzova },
            kdo.Id, default);
        Assert.Equal(BarvaBoje.Oranzova, jina!.Barva);
        // Tvar se nezadal, takže se dál přebírá.
        Assert.Equal(TvarBoje.Kuzelova, jina.Tvar);
    }

    /// <summary>
    /// Barva jde ven i veřejně: podle ní závodník bóji pozná na vodě.
    /// Jméno stavitele a přesnost měření ven nejdou, protože to jsou
    /// údaje o tom, kdo a jak měřil — barva je údaj o bóji.
    /// </summary>
    [Fact]
    public async Task Verejna_trat_nese_barvu_boje()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        await boje.PipniAsync(
            zavod.Id,
            Bod("pravá strana dráhy") with { Barva = BarvaBoje.Cervena, Tvar = TvarBoje.Valcova },
            kdo.Id, default);
        await trate.HotovoAsync(zavod.Id, true, default);
        await trate.PrijmiAsync(zavod.Id, kdo.Id, default);

        var verejna = await trate.VerejnaAsync(zavod.Id, default);
        var venku = Assert.Single(verejna!.Boje);
        Assert.Equal(BarvaBoje.Cervena, venku.Barva);
        Assert.Equal(TvarBoje.Valcova, venku.Tvar);
    }

    /// <summary>
    /// <b>Fotky značky jdou ven s tratí</b> (Filip, 15. 10. 2026:
    /// *„náhledy bójí a fotky v trati na regatě"*). Ze souřadnic se
    /// nepozná, jestli je bóje nafouklá a co je za ní na břehu; dokud
    /// byla neveřejná celá trať, nevydávaly se ani fotky — ten důvod
    /// padl.
    /// </summary>
    [Fact]
    public async Task Verejna_trat_nese_fotky_znacky()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        var (znacka, _) = await boje.PipniAsync(zavod.Id, Bod("otočná 1"), kdo.Id, default);

        var prvky = new PrvkySprava(db, trate, TimeProvider.System);
        Assert.Null((await prvky.ZalozAsync(
            zavod.Id, new PrvekVstup(TypPrvku.OtocnaBoje, 1, znacka!.Id), kdo.Id, default)).Chyba);

        db.Fotky.Add(new OrlickyPohar.Api.Features.Fotky.Fotka
        {
            Id = Guid.NewGuid(),
            UBojeId = znacka.Id,
            NahralId = kdo.Id,
            NahranoV = DateTimeOffset.UnixEpoch,
            Autor = "Filip Burda",
            Sirka = 1200,
            Vyska = 900,
        });
        await db.SaveChangesAsync();

        await trate.HotovoAsync(zavod.Id, true, default);
        await trate.PrijmiAsync(zavod.Id, kdo.Id, default);

        var verejna = await trate.VerejnaAsync(zavod.Id, default);
        var prvek = Assert.Single(verejna!.Prvky);
        var fotka = Assert.Single(prvek.A.Fotky!);
        Assert.StartsWith("https://foto.example", fotka.Velky);
    }

    /// <summary>
    /// <b>Značení jde ven týmž důvodem jako barva:</b> závodník podle něj
    /// značku pozná. U plavidla a mola je to dokonce jediné, co ji popisuje,
    /// protože barvu ani tvar nemají — bez tohohle pole by na veřejné trati
    /// stál bezbarvý bod bez vysvětlení.
    /// </summary>
    [Fact]
    public async Task Verejna_trat_nese_znaceni()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        await boje.PipniAsync(
            zavod.Id,
            Bod("plavidlo komise") with { Znaceni = DruhZnaceni.Plavidlo },
            kdo.Id, default);
        await trate.HotovoAsync(zavod.Id, true, default);
        await trate.PrijmiAsync(zavod.Id, kdo.Id, default);

        var verejna = await trate.VerejnaAsync(zavod.Id, default);
        var venku = Assert.Single(verejna!.Boje);
        Assert.Equal(DruhZnaceni.Plavidlo, venku.Znaceni);
        // A protože to bóje není, barva ani tvar tam nejsou.
        Assert.Null(venku.Barva);
        Assert.Null(venku.Tvar);
    }

    /// <summary>
    /// Značení a poznámka se přenastavením <b>přebírají</b> — stejné
    /// pravidlo jako u barvy a tvaru, a ze stejného důvodu: je to tatáž
    /// věc, jen jinde.
    /// <para>
    /// U plavidla to platí nejvíc: loď komise se za dopoledne posune
    /// několikrát a vybírat pokaždé „plavidlo“ je práce, kterou stavitel
    /// na vodě nemá dělat.
    /// </para>
    /// </summary>
    [Fact]
    public async Task Prenastavena_znacka_si_znaceni_a_poznamku_prebira()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        var (puvodni, _) = await boje.PipniAsync(
            zavod.Id,
            Bod("plavidlo komise") with
            {
                Znaceni = DruhZnaceni.Plavidlo,
                Popis = "startovací loď, stojí na kotvě",
            },
            kdo.Id, default);
        Assert.Equal(DruhZnaceni.Plavidlo, puvodni!.Znaceni);
        Assert.Equal("startovací loď, stojí na kotvě", puvodni.Popis);

        // Posun beze změny: obojí se přebírá.
        var (posunuta, _) = await boje.PipniAsync(
            zavod.Id, Bod("plavidlo komise", nahrazuje: puvodni.Id), kdo.Id, default);
        Assert.Equal(DruhZnaceni.Plavidlo, posunuta!.Znaceni);
        Assert.Equal("startovací loď, stojí na kotvě", posunuta.Popis);

        // Nová poznámka přebije starou; značení se dál přebírá.
        var (jina, _) = await boje.PipniAsync(
            zavod.Id,
            Bod("plavidlo komise", nahrazuje: posunuta.Id) with { Popis = "už jede po linii" },
            kdo.Id, default);
        Assert.Equal("už jede po linii", jina!.Popis);
        Assert.Equal(DruhZnaceni.Plavidlo, jina.Znaceni);
    }

    /// <summary>
    /// Jednorázový úklid historie (Filip, 10. 10. 2026: <i>„vymaž tu
    /// historii bójí, ať tam nestraší"</i>). Pravidlo #186 platilo jen
    /// dopředu — záznamy, které vznikly dřív, zůstávaly.
    /// <para>
    /// Měří se obojí: že zmizí, co je k ničemu, <b>a že zůstane, na čem
    /// něco visí</b>. Úklid, který bere všechno, by byl snadný a špatný.
    /// </para>
    /// </summary>
    [Fact]
    public async Task Uklid_vezme_jen_to_na_cem_nic_nevisi()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        // Dva staré překlepy: pípnuto a hned přenastaveno. Aby je úklid
        // měl co najít, vyrobí se ručně — pípnutí je dnes zahodí samo.
        var zbytecna = new OrlickyPohar.Api.Features.Boje.Boje
        {
            ZavodId = zavod.Id, Nazev = "překlep", Poradi = 1, Sirka = 49.5, Delka = 14.1,
            PostavenaV = Ted, PostavilId = kdo.Id, NahrazenaV = Ted.AddMinutes(1),
        };
        var druha = new OrlickyPohar.Api.Features.Boje.Boje
        {
            ZavodId = zavod.Id, Nazev = "sebraná", Poradi = 2, Sirka = 49.5, Delka = 14.1,
            PostavenaV = Ted, PostavilId = kdo.Id, SebranaV = Ted.AddMinutes(2),
        };
        db.Boje.AddRange(zbytecna, druha);
        await db.SaveChangesAsync();

        // A jedna, která stála ve vodě, když rozhodčí trať přijal.
        var (verejna, _) = await boje.PipniAsync(zavod.Id, Bod("byla venku"), kdo.Id, default);
        await DulezitaAsync(trate, zavod, kdo);
        Assert.Null(await boje.SeberAsync(zavod.Id, verejna!.Id, default));

        Assert.Equal(2, await boje.KUklizeniAsync(zavod.Id, default));
        Assert.Equal(2, await boje.UklidAsync(zavod.Id, default));

        var zbylo = await boje.SeznamAsync(zavod.Id, iHistorie: true, default);
        Assert.Equal(verejna.Id, Assert.Single(zbylo).Id);

        // Druhý běh nemá co dělat — a nesmí sáhnout na to, co zůstalo.
        Assert.Equal(0, await boje.KUklizeniAsync(zavod.Id, default));
        Assert.Equal(0, await boje.UklidAsync(zavod.Id, default));
    }

    /// <summary>
    /// <b>Úklid po regatě dělá server</b> (ZADANI-ZJEDNODUSENI, Z6; Filip,
    /// 6. 12. 2026): 30 dní po uznání zmizí historie trati mimo doklad,
    /// doklad zůstane. Mazání nejde vzít zpátky, takže se měří hlavně
    /// hranice: den před lhůtou nic, uznání vzaté zpět nic, lhůta běží
    /// od posledního uznání a neuznaná regata se nezahazuje nikdy.
    /// <para>
    /// Uznání se nastavuje přímo na regatě: úloha čte jen
    /// <c>VysledkyUznanoV</c>, které <c>UznaniSprava</c> při uznání nastaví
    /// na „teď" a při vzetí zpět vynuluje. Termíny jsou daleko v budoucnu,
    /// aby lhůtu nepřekročila regata jiného testu dřív než tahle.
    /// </para>
    /// </summary>
    [Fact]
    public async Task Server_zahodi_historii_30_dni_po_uznani_a_doklad_necha()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);
        var (neuznana, _) = await RegataAsync(db);

        OrlickyPohar.Api.Features.Boje.Boje Preklep(Zavod z) => new()
        {
            ZavodId = z.Id, Nazev = "překlep", Poradi = 1, Sirka = 49.5, Delka = 14.1,
            PostavenaV = Ted, PostavilId = kdo.Id, NahrazenaV = Ted.AddMinutes(1),
        };
        var zbytecna = Preklep(zavod);
        var ciziZbytecna = Preklep(neuznana);
        db.Boje.AddRange(zbytecna, ciziZbytecna);
        await db.SaveChangesAsync();

        // Doklad: bóje stála ve vodě, když rozhodčí trať přijal.
        var (doklad, _) = await boje.PipniAsync(zavod.Id, Bod("byla venku"), kdo.Id, default);
        await DulezitaAsync(trate, zavod, kdo);
        Assert.Null(await boje.SeberAsync(zavod.Id, doklad!.Id, default));

        async Task<int[]> Zbylo(Zavod z) =>
            await db.Boje.AsNoTracking().Where(b => b.ZavodId == z.Id)
                .OrderBy(b => b.Id).Select(b => b.Id).ToArrayAsync();
        async Task Uznej(DateTimeOffset? kdy)
        {
            zavod.VysledkyUznanoV = kdy;
            neuznana.VysledkyUznanoV = null;
            await db.SaveChangesAsync();
        }
        Task Uklid(DateTimeOffset ted) => UklidHistorieTrati.UklidAsync(db, boje, ted, default);

        var obe = new[] { zbytecna.Id, doklad.Id }.Order().ToArray();
        var uznano = new DateTimeOffset(2090, 3, 29, 23, 30, 0, TimeSpan.Zero);
        await Uznej(uznano);

        // Den — a sekundu — před lhůtou se nesmí zahodit nic.
        await Uklid(uznano + UklidHistorieTrati.Lhuta - TimeSpan.FromSeconds(1));
        Assert.Equal(obe, await Zbylo(zavod));

        // Uznání vzaté zpět: lhůta neběží, ani dlouho po ní.
        await Uznej(null);
        await Uklid(uznano + TimeSpan.FromDays(90));
        Assert.Equal(obe, await Zbylo(zavod));

        // Znovu uznáno: počítá se od posledního uznání, ne od prvního.
        var znovu = uznano + TimeSpan.FromDays(40);
        await Uznej(znovu);
        await Uklid(uznano + TimeSpan.FromDays(60));
        Assert.Equal(obe, await Zbylo(zavod));

        // Lhůta uplynula: zahoditelné zmizí, doklad zůstane.
        await Uklid(znovu + UklidHistorieTrati.Lhuta);
        Assert.Equal([doklad.Id], await Zbylo(zavod));

        // Druhý běh na doklad nesáhne a neuznaná regata nepřijde o nic.
        await Uklid(znovu + TimeSpan.FromDays(400));
        Assert.Equal([doklad.Id], await Zbylo(zavod));
        Assert.Equal([ciziZbytecna.Id], await Zbylo(neuznana));
    }

    /// <summary>
    /// Zahození jednoho záznamu historie (Filip, 12. 10. 2026: <i>„Historie
    /// bude mít možnost záznam smazat"</i>). Platí tentýž rozsudek jako
    /// u hromadného úklidu — měří se proto obojí: že zmizí, co je k ničemu,
    /// a že se neuhne u toho, na čem něco visí.
    /// </summary>
    [Fact]
    public async Task Zahozeni_zaznamu_plati_tentyz_rozsudek_jako_uklid()
    {
        var (db, boje, trate) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        var zbytecna = new OrlickyPohar.Api.Features.Boje.Boje
        {
            ZavodId = zavod.Id, Nazev = "překlep", Poradi = 1, Sirka = 49.5, Delka = 14.1,
            PostavenaV = Ted, PostavilId = kdo.Id, NahrazenaV = Ted.AddMinutes(1),
        };
        db.Boje.Add(zbytecna);
        await db.SaveChangesAsync();

        // Ta, která stála ve vodě při přijetí trati, je doklad k poloze.
        var (verejna, _) = await boje.PipniAsync(zavod.Id, Bod("byla venku"), kdo.Id, default);
        await DulezitaAsync(trate, zavod, kdo);
        Assert.Null(await boje.SeberAsync(zavod.Id, verejna!.Id, default));

        Assert.Null(await boje.ZahodZaznamAsync(zavod.Id, zbytecna.Id, default));
        Assert.NotNull(await boje.ZahodZaznamAsync(zavod.Id, verejna.Id, default));

        var zbylo = await boje.SeznamAsync(zavod.Id, iHistorie: true, default);
        Assert.Equal(verejna.Id, Assert.Single(zbylo).Id);
    }

    /// <summary>
    /// <b>Bóje, která na trati stojí, není historie.</b> Mazátko je na
    /// záznamy, co už ve vodě nejsou; na stojící bóji je sebrání nebo
    /// přenastavení, a smazat ji by znamenalo zahodit měření, podle
    /// kterého se zrovna pluje.
    /// </summary>
    [Fact]
    public async Task Stojici_boje_se_jako_zaznam_nemaze()
    {
        var (db, boje, _) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        var (stoji, _) = await boje.PipniAsync(zavod.Id, Bod("stojí"), kdo.Id, default);

        Assert.NotNull(await boje.ZahodZaznamAsync(zavod.Id, stoji!.Id, default));
        Assert.NotNull(await boje.ZahodZaznamAsync(zavod.Id, 987_654, default));

        Assert.Single(await boje.SeznamAsync(zavod.Id, iHistorie: true, default));
    }

    /// <summary>
    /// <b>Past, kterou hromadný úklid nemá.</b> Úklid jde od nejnovějšího,
    /// takže nástupce zahazovaného záznamu je v tu chvíli obvykle sám pryč.
    /// Tady se ale maže libovolný záznam, klidně uprostřed řetězu
    /// přenastavení — a kdyby se nástupce nepřepojil na předchůdce,
    /// ukazovalo by jeho <c>NahrazujeId</c> do prázdna.
    /// </summary>
    [Fact]
    public async Task Zahozeni_uprostred_retezu_prepoji_nastupce()
    {
        var (db, boje, _) = SluzbyITrat();
        var (zavod, kdo) = await RegataAsync(db);

        // <b>Celý řetěz ručně, žádné pípání.</b> `PipniAsync` zbytečný
        // záznam samo zahodí, takže postavit řetěz pípnutími znamená
        // postavit ho do prázdna — předchůdce zmizí dřív, než se na něj
        // dá ukázat, a test spadne na přípravě dat místo na tom, co měří.
        OrlickyPohar.Api.Features.Boje.Boje Zaznam(string nazev, int poradi, bool nahrazena) =>
            new()
            {
                ZavodId = zavod.Id, Nazev = nazev, Poradi = poradi, Sirka = 49.5, Delka = 14.1,
                PostavenaV = Ted, PostavilId = kdo.Id,
                NahrazenaV = nahrazena ? Ted.AddMinutes(poradi) : null,
            };

        var prvni = Zaznam("první", 1, nahrazena: true);
        var prostredni = Zaznam("prostřední", 2, nahrazena: true);
        var posledni = Zaznam("poslední", 3, nahrazena: false);
        db.Boje.AddRange(prvni, prostredni, posledni);
        await db.SaveChangesAsync();

        prostredni.NahrazujeId = prvni.Id;
        posledni.NahrazujeId = prostredni.Id;
        await db.SaveChangesAsync();

        Assert.Null(await boje.ZahodZaznamAsync(zavod.Id, prostredni.Id, default));

        // <b>Jádro testu.</b> Bez přepojení by tu bylo `null`: mazání má
        // na cizím klíči `SetNull`, takže databáze řetěz utne a nástupce
        // přestane vědět, co nahradil.
        var po = await db.Boje.FirstAsync(b => b.Id == posledni.Id);
        Assert.Equal(prvni.Id, po.NahrazujeId);
        Assert.False(await db.Boje.AnyAsync(b => b.Id == prostredni.Id));
    }

    private static OrlickyPohar.Api.Features.Fotky.Fotka Snimek(
        Guid kdo, string popis, DateTimeOffset kdy) => new()
    {
        Id = Guid.NewGuid(),
        Autor = "Miloš Zvonař",
        Popis = popis,
        Sirka = 1600,
        Vyska = 1200,
        NahralId = kdo,
        NahranoV = kdy,
    };
}
