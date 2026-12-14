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
/// Stavy trati proti reálnému PostgreSQL.
/// <para>
/// Jádro věci: <b>zámek musí něco znamenat</b>. Přijatá trať je veřejná, takže
/// se do ní nesmí dát sáhnout bez toho, aby se o tom venku vědělo — a trať,
/// podle které se jelo, se nepřepisuje vůbec.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class TratSpravaTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(2026, 10, 9, 8, 0, 0, TimeSpan.Zero);

    private sealed class ZadneUloziste : OrlickyPohar.Api.Features.Fotky.IUloziste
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

    private (AppDbContext Db, BojeSprava Boje, TratSprava Trat) Sluzby()
    {
        var (db, boje, trat, _) = SluzbyIPrvky();
        return (db, boje, trat);
    }

    private (AppDbContext Db, BojeSprava Boje, TratSprava Trat, PrvkySprava Prvky) SluzbyIPrvky()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var trat = new TratSprava(db, TimeProvider.System, new ZadneUloziste());

        return (db,
            BojeSluzba(db, trat),
            trat,
            new PrvkySprava(db, trat, TimeProvider.System));
    }

    private static BojeSprava BojeSluzba(AppDbContext db, TratSprava trat)
    {
        var uloziste = new ZadneUloziste();
        return new BojeSprava(
            db, TimeProvider.System, uloziste, trat,
            new OrlickyPohar.Api.Features.Fotky.FotkySprava(
                db, uloziste, TimeProvider.System,
                NullLogger<OrlickyPohar.Api.Features.Fotky.FotkySprava>.Instance),
            NullLogger<BojeSprava>.Instance);
    }

    private static async Task<(Zavod Zavod, Uzivatel Kdo)> RegataAsync(AppDbContext db)
    {
        var klic = Guid.NewGuid().ToString("N")[..8];
        var serie = new Serie { Slug = $"trat-{klic}", Nazev = "Traťová série", Rok = 2027 };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();

        var zavod = new Zavod
        {
            SerieId = serie.Id,
            Slug = $"regata-{klic}",
            Nazev = "Traťová regata",
            Datum = new DateOnly(2027, 5, 15),
        };
        db.Zavody.Add(zavod);

        var kdo = new Uzivatel
        {
            Id = Guid.CreateVersion7(),
            Zobrazovane = "Rozhodčí",
            Email = $"trat-{klic}@example.test",
            ZalozenV = Ted,
        };
        db.Uzivatele.Add(kdo);
        await db.SaveChangesAsync();
        return (zavod, kdo);
    }

    private static PipnutiVstup Bod(string nazev) => new(nazev, 0, 49.516, 14.165, 5, null);

    [Fact]
    public async Task Stavba_zacina_prvni_boji()
    {
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        // Dokud regata nemá bóji, nemá ani trať — a nemá se co zakládat
        // naprázdno.
        Assert.Null(await trate.StavAsync(zavod.Id, true, true, default));

        Assert.Null((await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default)).Chyba);

        var stav = await trate.StavAsync(zavod.Id, true, true, default);
        Assert.Equal(StavTrati.Rozestaveno, stav!.Stav);
        Assert.False(stav.Odjeta);
    }

    [Fact]
    public async Task Prijata_trat_je_zamcena_pro_pipnuti_i_sebrani()
    {
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        var (prvni, _) = await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        Assert.Null((await trate.HotovoAsync(zavod.Id, true, default)).Chyba);
        Assert.Null((await trate.PrijmiAsync(zavod.Id, kdo.Id, default)).Chyba);

        // Tohle je ten zámek. Bez něj by byl stav jen nápis.
        Assert.NotNull((await boje.PipniAsync(zavod.Id, Bod("Bóje 1"), kdo.Id, default)).Chyba);
        Assert.NotNull(await boje.SeberAsync(zavod.Id, prvni!.Id, default));

        // A zapsat se nesmělo nic.
        Assert.Equal(1, await db.Boje.CountAsync(b => b.ZavodId == zavod.Id));
        Assert.Null(await db.Boje.Where(b => b.ZavodId == zavod.Id)
            .Select(b => b.SebranaV).FirstAsync());
    }

    [Fact]
    public async Task Prestavba_neodjete_trate_ji_jen_odemkne()
    {
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        await trate.HotovoAsync(zavod.Id, true, default);
        await trate.PrijmiAsync(zavod.Id, kdo.Id, default);

        var (po, chyba) = await trate.PrestavbaAsync(zavod.Id, true, default);

        Assert.Null(chyba);
        Assert.Equal(StavTrati.Prestavba, po!.Stav);
        // `PrijatoV` zůstává. Dřív se mazalo, „aby neukazovalo na stav,
        // který neplatí" — jenže co platí teď, říká `Stav`, a smazáním
        // času se ztrácel doklad, že trať chvíli byla veřejná. Na něm
        // stojí rozhodnutí, jestli se záznam bóje smí zahodit, nebo ho
        // někdo venku viděl (`BojeSprava.ZahodAsync`).
        Assert.NotNull(po.PrijatoV);
        // Historie se nevyrábí: tahle trať ještě nikomu nesloužila.
        Assert.Equal(1, await db.Trate.CountAsync(t => t.ZavodId == zavod.Id));
        // A stavět se zase smí.
        Assert.Null((await boje.PipniAsync(zavod.Id, Bod("Bóje 1"), kdo.Id, default)).Chyba);
    }

    [Fact]
    public async Task Podle_odjete_trate_se_jelo_takze_vznikne_nova()
    {
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        await trate.HotovoAsync(zavod.Id, true, default);
        var (prijata, _) = await trate.PrijmiAsync(zavod.Id, kdo.Id, default);

        // Rozjížďka odstartovala po přijetí, tedy se podle téhle trati jelo.
        // Nikam se to nezapisuje, dopočítá se ze startu.
        db.Rozjizdky.Add(new Rozjizdka
        {
            ZavodId = zavod.Id,
            Cislo = 1,
            StartV = prijata!.PrijatoV!.Value.AddMinutes(5),
        });
        await db.SaveChangesAsync();

        Assert.True((await trate.StavAsync(zavod.Id, true, true, default))!.Odjeta);

        // Krizová přestavba: vítr odfoukne bójku. Stará trať zůstane přijatá,
        // protože podle ní lodě jely, a navazuje na ni nová.
        var (nova, chyba) = await trate.PrestavbaAsync(zavod.Id, true, default);

        Assert.Null(chyba);
        Assert.Equal(StavTrati.Prestavba, nova!.Stav);
        Assert.NotEqual(prijata.Id, nova.Id);

        var stara = await db.Trate.FirstAsync(t => t.Id == prijata.Id);
        Assert.Equal(StavTrati.Prijato, stara.Stav);
        Assert.NotNull(stara.PrijatoV);

        var zalozena = await db.Trate.FirstAsync(t => t.Id == nova.Id);
        Assert.Equal(prijata.Id, zalozena.NahrazujeId);
    }

    [Fact]
    public async Task Verejne_se_vydava_jen_prijata_trat()
    {
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        var (nahrazena, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 1"), kdo.Id, default);
        var (sebrana, _) = await boje.PipniAsync(zavod.Id, Bod("Bóje 2"), kdo.Id, default);

        // Rozestavěná trať veřejně neexistuje — ani když bóje ve vodě stojí.
        Assert.Null(await trate.VerejnaAsync(zavod.Id, default));

        // Jedna se přenastaví, jedna sebere. Ani jedna nemá být venku:
        // nahrazená proto, že na jejím místě stojí novější záznam, sebraná
        // proto, že ve vodě není.
        await boje.PipniAsync(
            zavod.Id, new PipnutiVstup("Bóje 1", 0, 49.517, 14.166, 5, nahrazena!.Id), kdo.Id, default);
        Assert.Null(await boje.SeberAsync(zavod.Id, sebrana!.Id, default));

        await trate.HotovoAsync(zavod.Id, true, default);
        await trate.PrijmiAsync(zavod.Id, kdo.Id, default);

        var verejna = await trate.VerejnaAsync(zavod.Id, default);

        Assert.NotNull(verejna);
        Assert.False(verejna!.Prestavba);
        Assert.NotNull(verejna.PrijatoV);
        Assert.Equal(["Start", "Bóje 1"], verejna.Boje.Select(b => b.Nazev).ToArray());

        // Přestavba veřejně znamená „počkej", ne tiché zmizení a ne starý
        // obrázek: příznak ano, bóje ne.
        await trate.PrestavbaAsync(zavod.Id, true, default);

        var behem = await trate.VerejnaAsync(zavod.Id, default);
        Assert.True(behem!.Prestavba);
        Assert.Empty(behem.Boje);
        Assert.Empty(behem.Prvky);
        Assert.Null(behem.PrijatoV);
    }

    [Fact]
    public async Task Verejne_jde_ven_trat_jako_rada_prvku()
    {
        // Divák potřebuje vědět, co je čára a co značka. Kdyby dostal jen
        // bóje, složil by si z dvojice nohu trati — přesně tu chybu, kvůli
        // které prvky vznikly.
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);

        var (levy, _) = await boje.PipniAsync(zavod.Id, Bod("start levý"), kdo.Id, default);
        var (pravy, _) = await boje.PipniAsync(zavod.Id, Bod("start pravý"), kdo.Id, default);

        Assert.Null((await prvky.ZalozAsync(zavod.Id, new PrvekVstup(
            TypPrvku.Start, 1, levy!.Id, pravy!.Id,
            Poznamka: "projíždí se po proudu"), kdo.Id, default)).Chyba);

        await trate.HotovoAsync(zavod.Id, true, default);
        await trate.PrijmiAsync(zavod.Id, kdo.Id, default);

        var verejna = await trate.VerejnaAsync(zavod.Id, default);

        var prvek = Assert.Single(verejna!.Prvky);
        Assert.Equal(TypPrvku.Start, prvek.Typ);
        Assert.Equal("start levý", prvek.A.Nazev);
        Assert.Equal("start pravý", prvek.B!.Nazev);
        // Poznámka „jak to jet" je psaná pro závodníky, takže ven patří.
        Assert.Equal("projíždí se po proudu", prvek.Poznamka);

        // Bóje zůstávají vedle prvků: starší klient o prvcích neví a bez
        // nich by mu trať zmizela úplně.
        Assert.Equal(2, verejna.Boje.Count);
    }

    [Fact]
    public async Task Vraceni_stavitelum_nese_duvod()
    {
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        await trate.HotovoAsync(zavod.Id, true, default);

        Assert.NotNull((await trate.VratAsync(zavod.Id, "  ", default)).Chyba);

        var (po, chyba) = await trate.VratAsync(zavod.Id, " chybí cílová bóje ", default);

        Assert.Null(chyba);
        Assert.Equal(StavTrati.Rozestaveno, po!.Stav);
        Assert.Equal("chybí cílová bóje", po.DuvodVraceni);

        // Dalším hotovo důvod zmizí — už neplatí.
        Assert.Null((await trate.HotovoAsync(zavod.Id, true, default)).Trat!.DuvodVraceni);
    }

    [Fact]
    public async Task Preklep_pri_stavbe_se_nedrzi_jako_historie()
    {
        // Filip, 9. 10. 2026: „Když se překlepnem, nebo rozhodneme to
        // přendat při stavbě před schválením, tak nám ten údaj k ničemu
        // není a ani na něm nic nevisí."
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        var (prvni, _) = await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        var (druha, _) = await boje.PipniAsync(
            zavod.Id, Bod("Start") with { NahrazujeId = prvni!.Id }, kdo.Id, default);

        // Z překlepu nezůstal řádek, jen ta oprava.
        Assert.Null(await db.Boje.FindAsync([prvni.Id], default));
        Assert.Equal(1, await db.Boje.CountAsync(b => b.ZavodId == zavod.Id));
        // A řetěz nekončí v prázdnu.
        Assert.Null(await db.Boje.Where(b => b.Id == druha!.Id)
            .Select(b => b.NahrazujeId).FirstAsync());

        // Sebrání rozestavěné bóje taky nic nezanechá.
        Assert.Null(await boje.SeberAsync(zavod.Id, druha!.Id, default));
        Assert.Equal(0, await db.Boje.CountAsync(b => b.ZavodId == zavod.Id));
    }

    [Fact]
    public async Task Co_bylo_v_prijate_trati_zustane_i_kdyz_na_nej_neukazuje_prvek()
    {
        // Veřejná trať vydává i seznam stojících bójí, takže i bóje bez
        // prvku už byla venku — a co bylo veřejné, se zpětně nepřepisuje.
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);

        var (stojici, _) = await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        await trate.HotovoAsync(zavod.Id, true, default);
        await trate.PrijmiAsync(zavod.Id, kdo.Id, default);
        await trate.PrestavbaAsync(zavod.Id, true, default);

        Assert.Null(await boje.SeberAsync(zavod.Id, stojici!.Id, default));

        var zustala = await db.Boje.FindAsync([stojici.Id], default);
        Assert.NotNull(zustala);
        Assert.NotNull(zustala!.SebranaV);
    }

    [Fact]
    public async Task Boje_pouzita_prvkem_zustane()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);

        var (prvni, _) = await boje.PipniAsync(zavod.Id, Bod("Značka"), kdo.Id, default);
        Assert.Null((await prvky.ZalozAsync(
            zavod.Id, new PrvekVstup(TypPrvku.OtocnaBoje, 1, prvni!.Id), kdo.Id, default)).Chyba);

        // Prvek je rozhodnutí o trati; smazáním záznamu by se rozbil.
        var (druha, _) = await boje.PipniAsync(
            zavod.Id, Bod("Značka") with { NahrazujeId = prvni.Id }, kdo.Id, default);

        Assert.NotNull(await db.Boje.FindAsync([prvni.Id], default));
        Assert.Equal(prvni.Id, await db.Boje.Where(b => b.Id == druha!.Id)
            .Select(b => b.NahrazujeId).FirstAsync());
    }

    /// <summary>
    /// <b>Stav se mění na trati, kterou obrazovka ukazuje</b> — ne na
    /// nejnovější (Filip, 15. 10. 2026: *„odemknout na přestavbu přepíná
    /// selected trať na jinou"*).
    ///
    /// <para>
    /// Dokud měla regata jednu trať, byl v tom rozdíl nulový. Od chvíle,
    /// kdy má každá rozjížďka svou, to znamenalo, že rozhodčí mohl
    /// <b>přijmout a veřejně vydat trať, kterou vůbec nečetl</b>: koukal
    /// na trať druhé rozjížďky a server sáhl na nejnovější.
    /// </para>
    /// </summary>
    [Fact]
    public async Task Stav_se_meni_na_vybrane_trati_ne_na_nejnovejsi()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);

        // První trať s prvkem a rozjížďkou.
        var (a, _) = await boje.PipniAsync(zavod.Id, Bod("A"), kdo.Id, default);
        await prvky.ZalozAsync(zavod.Id, new PrvekVstup(TypPrvku.OtocnaBoje, 1, a!.Id), kdo.Id, default);
        var prvni = (await trate.AktualniAsync(zavod.Id, default))!;
        var r1 = await RozjizdkaAsync(db, zavod, 1);
        Assert.Null((await trate.PriradAsync(zavod.Id, prvni.Id, r1.Cislo, true, default)).Chyba);

        // Druhá, novější trať — ta je „aktuální".
        await RozjizdkaAsync(db, zavod, 2);
        await trate.DalsiAsync(zavod.Id, true, default);
        var druha = (await trate.AktualniAsync(zavod.Id, default))!;
        Assert.NotEqual(prvni.Id, druha.Id);

        // Hlásím hotovo na té první, vybrané. Novější se nesmí hnout.
        Assert.Null((await trate.HotovoAsync(zavod.Id, true, default, prvni.Id)).Chyba);
        await db.Entry(prvni).ReloadAsync();
        await db.Entry(druha).ReloadAsync();
        Assert.Equal(StavTrati.Hotovo, prvni.Stav);
        Assert.Equal(StavTrati.Rozestaveno, druha.Stav);

        // A přijmout taky tu vybranou.
        Assert.Null((await trate.PrijmiAsync(zavod.Id, kdo.Id, default, prvni.Id)).Chyba);
        await db.Entry(prvni).ReloadAsync();
        await db.Entry(druha).ReloadAsync();
        Assert.Equal(StavTrati.Prijato, prvni.Stav);
        Assert.Equal(StavTrati.Rozestaveno, druha.Stav);
    }

    /// <summary>
    /// TR7: trať rozjížďky, které už běží procedura, server nepřijme —
    /// a obrazovkám to řekne předem větou i zámkem v seznamu.
    /// </summary>
    [Fact]
    public async Task Po_vyzyvacim_znameni_server_trat_neprijme()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);
        var (a, _) = await boje.PipniAsync(zavod.Id, Bod("A"), kdo.Id, default);
        await prvky.ZalozAsync(zavod.Id, new PrvekVstup(TypPrvku.OtocnaBoje, 1, a!.Id), kdo.Id, default);
        var trat = (await trate.AktualniAsync(zavod.Id, default))!;
        // Start za dvě minuty, procedura pět: vyzývací znamení už bylo.
        var r = await RozjizdkaAsync(db, zavod, 2, DateTimeOffset.UtcNow.AddMinutes(2));
        Assert.Null((await trate.PriradAsync(zavod.Id, trat.Id, r.Cislo, true, default)).Chyba);
        Assert.Null((await trate.HotovoAsync(zavod.Id, true, default, trat.Id)).Chyba);

        var stav = await trate.StavAsync(zavod.Id, true, true, default, trat.Id);
        Assert.StartsWith("Po vyzývacím znamení (", stav!.ProcNejdePrijmout);
        Assert.EndsWith(") se trať pro 2. rozjížďku měnit nesmí.", stav.ProcNejdePrijmout);
        Assert.Equal(2, stav.ZamcenoJizdou);
        // Vrátit… zůstává: smiPrijmout se nemění.
        Assert.True(stav.SmiPrijmout);

        var radek = (await trate.SeznamAsync(zavod.Id, true, default)).Single(t => t.Id == trat.Id);
        Assert.Equal(stav.ProcNejdePrijmout, radek.ProcNejdePrijmout);
        Assert.Equal(2, radek.ZamcenoJizdou);

        var (prijata, chyba) = await trate.PrijmiAsync(zavod.Id, kdo.Id, default, trat.Id);
        Assert.Null(prijata);
        Assert.Equal(stav.ProcNejdePrijmout, chyba);
        await db.Entry(trat).ReloadAsync();
        Assert.Equal(StavTrati.Hotovo, trat.Stav);

        // Odložení start smaže a s ním i zámek: trať jde přijmout.
        r.StartV = null;
        await db.SaveChangesAsync();
        Assert.Null((await trate.PrijmiAsync(zavod.Id, kdo.Id, default, trat.Id)).Chyba);
    }

    /// <summary>Rozjížďka regaty, ať je čemu trať přiřadit.</summary>
    private static async Task<Rozjizdka> RozjizdkaAsync(
        AppDbContext db, Zavod zavod, int cislo, DateTimeOffset? start = null)
    {
        var r = new Rozjizdka { ZavodId = zavod.Id, Cislo = cislo, StartV = start };
        db.Rozjizdky.Add(r);
        await db.SaveChangesAsync();
        return r;
    }

    /// <summary>
    /// Zkrácení trati (Filip, 15. 10. 2026: *„za běhu do toho má jít
    /// sáhnout a trať zkrátit"*).
    ///
    /// <para>
    /// <b>U konkrétního prvku</b>, ne jen příznakem — jinak by se
    /// nedal dopočítat hendikep a odjeté regaty se už nedoplní. Na
    /// pořadí to nesahá: *„zkrácení počítá normální pořadí, jen cíl je
    /// u té bóje"*.
    /// </para>
    /// </summary>
    [Fact]
    public async Task Zkraceni_posune_cil_k_prvku_a_jde_i_na_zamcene_trati()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);

        var (a, _) = await boje.PipniAsync(zavod.Id, Bod("A"), kdo.Id, default);
        var (b, _) = await boje.PipniAsync(zavod.Id, Bod("B"), kdo.Id, default);
        await prvky.ZalozAsync(zavod.Id, new PrvekVstup(TypPrvku.OtocnaBoje, 1, a!.Id), kdo.Id, default);
        await prvky.ZalozAsync(zavod.Id, new PrvekVstup(TypPrvku.OtocnaBoje, 2, b!.Id), kdo.Id, default);

        var rozjizdka = await RozjizdkaAsync(db, zavod, 1);
        var trat = (await trate.AktualniAsync(zavod.Id, default))!;
        Assert.Null((await trate.PriradAsync(zavod.Id, trat.Id, rozjizdka.Cislo, true, default)).Chyba);

        var seznam = await db.PrvkyTrati.Where(x => x.TratId == trat.Id)
            .OrderBy(x => x.Poradi).ToListAsync();

        // Dokud se nejede, zkracovat nejde — to by bylo stavět kratší trať.
        Assert.NotNull(await trate.ZkratAsync(zavod.Id, trat.Id, seznam[0].Id, kdo.Id, default));

        // Zamčená a běžící: zkrátit jde, zámek tomu nebrání.
        trat.Stav = StavTrati.Prijato;
        trat.PrijatoV = DateTimeOffset.UnixEpoch;
        rozjizdka.Stav = StavRozjizdky.Probiha;
        await db.SaveChangesAsync();

        // U posledního prvku cíl už je.
        Assert.NotNull(await trate.ZkratAsync(zavod.Id, trat.Id, seznam[1].Id, kdo.Id, default));

        Assert.Null(await trate.ZkratAsync(zavod.Id, trat.Id, seznam[0].Id, kdo.Id, default));
        await db.Entry(trat).ReloadAsync();
        Assert.Equal(seznam[0].Id, trat.ZkracenoUPrvkuId);
        Assert.NotNull(trat.ZkracenoV);
        Assert.Equal(kdo.Id, trat.ZkratilId);

        // Prvky zůstávají: ve vodě se nic nezměnilo.
        Assert.Equal(2, await db.PrvkyTrati.CountAsync(x => x.TratId == trat.Id));

        // Zrušit jde, dokud se jede.
        Assert.Null(await trate.ZrusZkraceniAsync(zavod.Id, trat.Id, default));
        await db.Entry(trat).ReloadAsync();
        Assert.Null(trat.ZkracenoUPrvkuId);

        // Po dojetí už ne — to by přepsalo, podle čeho se jelo.
        Assert.Null(await trate.ZkratAsync(zavod.Id, trat.Id, seznam[0].Id, kdo.Id, default));
        rozjizdka.Stav = StavRozjizdky.Dokoncena;
        await db.SaveChangesAsync();
        Assert.NotNull(await trate.ZkratAsync(zavod.Id, trat.Id, seznam[0].Id, kdo.Id, default));
        Assert.NotNull(await trate.ZrusZkraceniAsync(zavod.Id, trat.Id, default));
    }

    [Fact]
    public async Task Klon_kopiruje_prvky_na_tytez_boje_a_nevyrabi_pipnuti()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);

        var (levy, _) = await boje.PipniAsync(zavod.Id, Bod("start levý"), kdo.Id, default);
        var (pravy, _) = await boje.PipniAsync(zavod.Id, Bod("start pravý"), kdo.Id, default);
        await prvky.ZalozAsync(zavod.Id, new PrvekVstup(
            TypPrvku.Start, 1, levy!.Id, pravy!.Id, Poznamka: "po proudu"), kdo.Id, default);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var puvodni = (await trate.AktualniAsync(zavod.Id, default))!;
        Assert.Null((await trate.PriradAsync(zavod.Id, puvodni.Id, prvni.Cislo, true, default)).Chyba);

        var vzor = await db.PrvkyTrati.SingleAsync(x => x.TratId == puvodni.Id);
        vzor.NazevA = "start u plavidla";
        await db.SaveChangesAsync();

        var druha = await RozjizdkaAsync(db, zavod, 2);
        var (klon, chyba) = await trate.KlonujAsync(
            zavod.Id, puvodni.Id, new KlonTratiVstup(druha.Cislo, null), kdo.Id, true, default);

        Assert.Null(chyba);
        // Výchozí stav je hotovo: klon je tvrzení stavitele, ne rozhodnutí
        // rozhodčího (Filip, 9. 10. 2026).
        Assert.Equal(StavTrati.Hotovo, klon!.Stav);
        Assert.Equal(druha.Id, klon.RozjizdkaId);
        Assert.Equal(2, klon.CisloRozjizdky);
        Assert.Null(klon.PrijatoV);
        // Klon starou trať nenahrazuje — obě platí dál.
        Assert.Null(klon.NahrazujeId);

        // Tohle je ta podstatná věc: žádná nová pípnutí. Prvky ukazují na
        // tytéž záznamy bójí, které pořád stojí ve vodě.
        Assert.Equal(2, await db.Boje.CountAsync(b => b.ZavodId == zavod.Id));

        var zkopirovane = await db.PrvkyTrati.Where(x => x.TratId == klon.Id).ToListAsync();
        var jeden = Assert.Single(zkopirovane);
        Assert.Equal(levy.Id, jeden.BojeAId);
        Assert.Equal(pravy.Id, jeden.BojeBId);
        Assert.Equal("po proudu", jeden.Poznamka);
        Assert.Equal(TypPrvku.Start, jeden.Typ);
        Assert.Equal("start u plavidla", jeden.NazevA);

        // Klon je kopie bez vazby na vzor (Filip, 11. 12. 2026): jméno konce
        // patří prvku, takže přejmenování v klonu vzor ani značku nezmění.
        var (prejmenovany, prejmenovani) = await prvky.UpravAsync(zavod.Id, jeden.Id, new PrvekVstup(
            TypPrvku.Cil, 1, levy.Id, pravy.Id, Smer: SvetovaStrana.S,
            NazevA: "cíl u plavidla", NazevB: "cíl u bóje"), kdo.Id, default, klon.Id);
        Assert.Null(prejmenovani);
        Assert.Equal("cíl u bóje", prejmenovany!.B!.Nazev);
        Assert.Equal("start u plavidla",
            (await db.PrvkyTrati.AsNoTracking().SingleAsync(x => x.TratId == puvodni.Id)).NazevA);
        Assert.Equal("start pravý", (await db.Boje.AsNoTracking().SingleAsync(b => b.Id == pravy.Id)).Nazev);
        Assert.Equal("start pravý",
            (await prvky.SeznamAsync(zavod.Id, default, puvodni.Id)).Single().B!.Nazev);

        // A originál zůstal, kde byl.
        Assert.Single(await db.PrvkyTrati.Where(x => x.TratId == puvodni.Id).ToListAsync());
    }

    /// <summary>
    /// <b>Přesun bóje při stavbě druhé rozjížďky nesmí sáhnout na první</b>
    /// (nález A druhého konzilia, 21. 11. 2026).
    ///
    /// <para>
    /// Klon kopíruje prvky na tytéž záznamy bójí, takže po něm ukazují na
    /// jednu bóji dvě tratě. Přenastavení přepojovalo prvky bez ohledu na
    /// trať, tedy i té přijaté a odjeté — a u okruhového závodu, kde se
    /// jede <i>co kolo, to rozjížďka</i>, se klonuje několikrát za den.
    /// </para>
    ///
    /// <para>
    /// Zámek sám nestačí: <c>PipniAsync</c> se ptá
    /// <c>ProcNejdeStavetAsync</c> na <b>vybranou</b> trať, a tou je po
    /// klonování klon. Odjetá trať je přitom o kus vedle a nikdo se jí
    /// neptá.
    /// </para>
    /// </summary>
    [Fact]
    public async Task Prenastaveni_boje_neprepise_prvky_prijate_trati()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);

        var (levy, _) = await boje.PipniAsync(zavod.Id, Bod("start levý"), kdo.Id, default);
        var (pravy, _) = await boje.PipniAsync(zavod.Id, Bod("start pravý"), kdo.Id, default);
        await prvky.ZalozAsync(zavod.Id, new PrvekVstup(
            TypPrvku.Start, 1, levy!.Id, pravy!.Id, Poznamka: "po proudu"), kdo.Id, default);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var puvodni = (await trate.AktualniAsync(zavod.Id, default))!;
        Assert.Null((await trate.PriradAsync(zavod.Id, puvodni.Id, prvni.Cislo, true, default)).Chyba);
        // Přijmout jde až hotovou trať, proto dvojice hotovo → přijmi.
        Assert.Null((await trate.HotovoAsync(zavod.Id, true, default)).Chyba);
        Assert.Null((await trate.PrijmiAsync(zavod.Id, kdo.Id, default)).Chyba);

        var druha = await RozjizdkaAsync(db, zavod, 2);
        var (klon, chyba) = await trate.KlonujAsync(
            zavod.Id, puvodni.Id, new KlonTratiVstup(druha.Cislo, null), kdo.Id, true, default);
        Assert.Null(chyba);

        // Vítr odfoukl levou bóji startu a stavitel ji pípl znovu. Stavět
        // jde, protože vybraná trať je klon — přijatá trať je vedle.
        //
        // <b>Přenastavení se pozná podle `NahrazujeId`</b>, ne podle jména
        // (`BojeSprava.cs:74`): bez něj by vznikla druhá bóje a přepojení
        // prvků by se nevolalo vůbec, takže by test měřil něco jiného.
        var (novy, chybaPipnuti) = await boje.PipniAsync(
            zavod.Id,
            new PipnutiVstup("start levý", 0, 49.5205, 14.1702, 4, levy.Id),
            kdo.Id,
            default);
        Assert.Null(chybaPipnuti);
        Assert.NotEqual(levy.Id, novy!.Id);

        var vPuvodni = await db.PrvkyTrati.SingleAsync(x => x.TratId == puvodni.Id);
        var vKlonu = await db.PrvkyTrati.SingleAsync(x => x.TratId == klon!.Id);

        // Odjetá trať ukazuje tam, kde ta bóje při té rozjížďce stála.
        Assert.Equal(levy.Id, vPuvodni.BojeAId);
        // Rozestavěná jde za novou polohou.
        Assert.Equal(novy.Id, vKlonu.BojeAId);
        // Druhý konec se nehýbal ani v jedné.
        Assert.Equal(pravy!.Id, vPuvodni.BojeBId);
        Assert.Equal(pravy.Id, vKlonu.BojeBId);

        // A starý záznam se nesmí uklidit — visí na něm prvek odjeté trati.
        var stary = await db.Boje.SingleOrDefaultAsync(b => b.Id == levy.Id);
        Assert.NotNull(stary);
        // Je označený jako nahrazený, takže v seznamu stojících bójí není;
        // prvek odjeté trati na něj přesto ukazuje dál.
        Assert.NotNull(stary!.NahrazenaV);
    }

    /// <summary>
    /// <b>Klon se při přenastavení bóje nepřepojí</b> (Filip, 11. 12. 2026:
    /// klon je kopie pro rozjížďku, bez aktivní vazby na vzor). Pípnutí
    /// nese trať, na které se staví, a přepojí se jen ta — oběma směry.
    /// </summary>
    [Fact]
    public async Task Prenastaveni_boje_prepoji_jen_trat_na_ktere_se_stavi()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);

        var (levy, _) = await boje.PipniAsync(zavod.Id, Bod("start levý"), kdo.Id, default);
        var (pravy, _) = await boje.PipniAsync(zavod.Id, Bod("start pravý"), kdo.Id, default);
        await prvky.ZalozAsync(zavod.Id, new PrvekVstup(
            TypPrvku.Start, 1, levy!.Id, pravy!.Id), kdo.Id, default);
        var vzor = (await trate.AktualniAsync(zavod.Id, default))!;
        var druha = await RozjizdkaAsync(db, zavod, 2);
        var (klon, chyba) = await trate.KlonujAsync(
            zavod.Id, vzor.Id, new KlonTratiVstup(druha.Cislo, null), kdo.Id, true, default);
        Assert.Null(chyba);

        // Přesun ve vzoru: klon zůstane na staré poloze.
        var (novy, e1) = await boje.PipniAsync(zavod.Id,
            new PipnutiVstup("start levý", 0, 49.5205, 14.1702, 4, levy.Id, TratId: vzor.Id),
            kdo.Id, default);
        Assert.Null(e1);
        Assert.Equal(novy!.Id, (await db.PrvkyTrati.SingleAsync(x => x.TratId == vzor.Id)).BojeAId);
        Assert.Equal(levy.Id, (await db.PrvkyTrati.SingleAsync(x => x.TratId == klon!.Id)).BojeAId);

        // Přesun v klonu: vzor zůstane na své (už nové) poloze.
        var (vKlonu, e2) = await boje.PipniAsync(zavod.Id,
            new PipnutiVstup("start pravý", 0, 49.5206, 14.1703, 4, pravy.Id, TratId: klon!.Id),
            kdo.Id, default);
        Assert.Null(e2);
        Assert.Equal(vKlonu!.Id, (await db.PrvkyTrati.SingleAsync(x => x.TratId == klon.Id)).BojeBId);
        Assert.Equal(pravy.Id, (await db.PrvkyTrati.SingleAsync(x => x.TratId == vzor.Id)).BojeBId);

        // Starý záznam drží prvek klonu, takže se neuklidí.
        Assert.NotNull(await db.Boje.SingleOrDefaultAsync(b => b.Id == levy.Id));

        // Cizí trať se odmítne, místo aby se tiše nepřepojilo nic.
        var (_, cizi) = await boje.PipniAsync(zavod.Id,
            new PipnutiVstup("start levý", 0, 49.5207, 14.1704, 4, novy.Id, TratId: 999999),
            kdo.Id, default);
        Assert.Equal("Trať, na které stavíš, u téhle regaty není.", cizi);
    }

    /// <summary>
    /// <b>Nabídka „přesunout i tam"</b> (Filip, 11. 12. 2026): po přesunu
    /// bóje ve třetí rozjížďce se vypíšou nejeté rozjížďky, jejichž klony
    /// stojí na staré poloze, a vybrané převezmou přesun. Přijatá trať se
    /// nenabízí ani nepřepojí.
    /// </summary>
    [Fact]
    public async Task Klony_na_stare_boji_se_vypisou_a_vybrane_prepoji()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);
        var (b, _) = await boje.PipniAsync(zavod.Id, Bod("bóje 1"), kdo.Id, default);
        await prvky.ZalozAsync(zavod.Id, new PrvekVstup(TypPrvku.OtocnaBoje, 1, b!.Id), kdo.Id, default);
        var vzor = (await trate.AktualniAsync(zavod.Id, default))!;

        var r3 = await RozjizdkaAsync(db, zavod, 3);
        Assert.Null((await trate.PriradAsync(zavod.Id, vzor.Id, r3.Cislo, true, default)).Chyba);
        var r4 = await RozjizdkaAsync(db, zavod, 4);
        var r5 = await RozjizdkaAsync(db, zavod, 5);
        var r2 = await RozjizdkaAsync(db, zavod, 2);
        var (k4, _) = await trate.KlonujAsync(zavod.Id, vzor.Id, new KlonTratiVstup(r4.Cislo, null), kdo.Id, true, default);
        var (k5, _) = await trate.KlonujAsync(zavod.Id, vzor.Id, new KlonTratiVstup(r5.Cislo, null), kdo.Id, true, default);
        var (k2, _) = await trate.KlonujAsync(zavod.Id, vzor.Id, new KlonTratiVstup(r2.Cislo, null), kdo.Id, true, default);
        var odjeta = await db.Trate.SingleAsync(t => t.Id == k2!.Id);
        odjeta.Stav = StavTrati.Prijato;
        odjeta.PrijatoV = DateTimeOffset.UnixEpoch;
        await db.SaveChangesAsync();

        var (nova, chyba) = await boje.PipniAsync(zavod.Id,
            new PipnutiVstup("bóje 1", 0, 49.5205, 14.1702, 4, b.Id, TratId: vzor.Id), kdo.Id, default);
        Assert.Null(chyba);

        var klony = await boje.KlonyNaStareAsync(zavod.Id, b.Id, default);
        Assert.Equal(nova!.Id, klony!.NovaId);
        Assert.Equal([4, 5], klony.Trate.Select(t => t.Rozjizdka));

        var (pocet, e) = await boje.PrepojKlonyAsync(zavod.Id, b.Id, [k4!.Id, odjeta.Id], default);
        Assert.Null(e);
        Assert.Equal(1, pocet);
        Assert.Equal(nova.Id, (await db.PrvkyTrati.SingleAsync(x => x.TratId == k4.Id)).BojeAId);
        Assert.Equal(b.Id, (await db.PrvkyTrati.SingleAsync(x => x.TratId == k5!.Id)).BojeAId);
        Assert.Equal(b.Id, (await db.PrvkyTrati.SingleAsync(x => x.TratId == odjeta.Id)).BojeAId);

        // Zbyla pátá; nepřenastavená bóje nabídku nemá.
        Assert.Equal([5], (await boje.KlonyNaStareAsync(zavod.Id, b.Id, default))!.Trate.Select(t => t.Rozjizdka));
        Assert.Null((await boje.KlonyNaStareAsync(zavod.Id, nova.Id, default))!.NovaId);
    }

    [Fact]
    public async Task Prijaty_klon_smi_jen_rozhodci()
    {
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);
        await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        var zdroj = (await trate.AktualniAsync(zavod.Id, default))!;

        var vstup = new KlonTratiVstup(null, StavTrati.Prijato);

        // Stavitel by si tím odemkl zámek: přijetí je to, co trať zveřejní.
        Assert.NotNull((await trate.KlonujAsync(
            zavod.Id, zdroj.Id, vstup, kdo.Id, false, default)).Chyba);

        var (klon, chyba) = await trate.KlonujAsync(
            zavod.Id, zdroj.Id, vstup, kdo.Id, true, default);
        Assert.Null(chyba);
        Assert.Equal(StavTrati.Prijato, klon!.Stav);
        Assert.NotNull(klon.PrijatoV);
    }

    [Fact]
    public async Task Obsazena_trat_se_neprirazuje_a_rozjizdka_nema_dve()
    {
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);
        await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        var zdroj = (await trate.AktualniAsync(zavod.Id, default))!;

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var druha = await RozjizdkaAsync(db, zavod, 2);
        Assert.Null((await trate.PriradAsync(zavod.Id, zdroj.Id, prvni.Cislo, true, default)).Chyba);

        // Odebrat trať rozjížďce by přepsalo, podle čeho se jelo.
        Assert.NotNull((await trate.PriradAsync(zavod.Id, zdroj.Id, druha.Cislo, true, default)).Chyba);

        // A druhá trať téže rozjížďky se taky nevyrobí — na to je přestavba.
        Assert.NotNull((await trate.KlonujAsync(
            zavod.Id, zdroj.Id, new KlonTratiVstup(prvni.Cislo, null), kdo.Id, true, default)).Chyba);
    }

    [Fact]
    public async Task Verejne_plati_nejnovejsi_prijata_ne_nejnovejsi()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);

        var (b, _) = await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        await prvky.ZalozAsync(
            zavod.Id, new PrvekVstup(TypPrvku.OtocnaBoje, 1, b!.Id), kdo.Id, default);
        await trate.HotovoAsync(zavod.Id, true, default);
        await trate.PrijmiAsync(zavod.Id, kdo.Id, default);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var odjeta = (await trate.AktualniAsync(zavod.Id, default))!;
        await trate.PriradAsync(zavod.Id, odjeta.Id, prvni.Cislo, true, default);

        var druha = await RozjizdkaAsync(db, zavod, 2);
        await trate.KlonujAsync(
            zavod.Id, odjeta.Id, new KlonTratiVstup(druha.Cislo, null), kdo.Id, true, default);

        // Čerstvý klon je nejnovější, ale nikdo ho nepřijal. Veřejně proto
        // dál platí trať, podle které se zrovna pluje — jinak by stránka
        // uprostřed závodu řekla „trať není vyvěšená".
        var verejna = await trate.VerejnaAsync(zavod.Id, default);
        Assert.NotNull(verejna);
        Assert.False(verejna!.Prestavba);
        Assert.Equal(1, verejna.CisloRozjizdky);
        Assert.Single(verejna.Prvky);
    }

    [Fact]
    public async Task Seznam_rekne_co_jde_priradit_a_co_se_musi_klonovat()
    {
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);
        await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        var zdroj = (await trate.AktualniAsync(zavod.Id, default))!;

        Assert.True(Assert.Single(await trate.SeznamAsync(zavod.Id, true, default)).JdePriradit);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        await trate.PriradAsync(zavod.Id, zdroj.Id, prvni.Cislo, true, default);

        var obsazena = Assert.Single(await trate.SeznamAsync(zavod.Id, true, default));
        Assert.False(obsazena.JdePriradit);
        Assert.Equal(1, obsazena.CisloRozjizdky);
        // Nespustila se, takže se podle ní ještě nejelo.
        Assert.False(obsazena.Odjeta);
    }

    [Fact]
    public async Task Rozjizdky_na_vyber_reknou_ktera_tra_ma_a_ktera_uz_jela()
    {
        var (db, boje, trate) = Sluzby();
        var (zavod, kdo) = await RegataAsync(db);
        await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        var zdroj = (await trate.AktualniAsync(zavod.Id, default))!;

        var prvni = await RozjizdkaAsync(db, zavod, 1, Ted);
        await RozjizdkaAsync(db, zavod, 2);
        await trate.PriradAsync(zavod.Id, zdroj.Id, prvni.Cislo, true, default);

        var nabidka = await trate.RozjizdkyAsync(zavod.Id, default);

        Assert.Equal([1, 2], nabidka.Select(r => r.Cislo));
        Assert.Equal(zdroj.Id, nabidka[0].TratId);
        Assert.True(nabidka[0].Odstartovana);
        // Druhá trať nemá, takže se na ni dá zaškrtnout.
        Assert.Null(nabidka[1].TratId);
        Assert.False(nabidka[1].Odstartovana);
    }

    [Fact]
    public async Task Otisk_drzi_klony_pohromade_a_po_uprave_je_rozdeli()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);
        var (b, _) = await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        await prvky.ZalozAsync(
            zavod.Id, new PrvekVstup(TypPrvku.OtocnaBoje, 1, b!.Id), kdo.Id, default);

        var zdroj = (await trate.AktualniAsync(zavod.Id, default))!;
        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var druha = await RozjizdkaAsync(db, zavod, 2);
        await trate.PriradAsync(zavod.Id, zdroj.Id, prvni.Cislo, true, default);
        var (klon, _) = await trate.KlonujAsync(
            zavod.Id, zdroj.Id, new KlonTratiVstup(druha.Cislo, null), kdo.Id, true, default);

        // Čerstvý klon jede totéž, takže se obě tratě tváří jako jedna.
        var spolu = await trate.SeznamAsync(zavod.Id, true, default);
        Assert.Equal(2, spolu.Count);
        Assert.NotNull(spolu[0].Otisk);
        Assert.Equal(spolu[0].Otisk, spolu[1].Otisk);

        // Klon je kopie, ne vazba: úprava jedné instance druhou nechá být
        // a pohled „jede se stejně“ se tím musí rozpadnout sám.
        var klonPrvek = await db.PrvkyTrati.SingleAsync(x => x.TratId == klon!.Id);
        Assert.Null((await prvky.UpravAsync(
            zavod.Id,
            klonPrvek.Id,
            new PrvekVstup(TypPrvku.OtocnaBoje, 1, b.Id, Poznamka: "cíl se mění"),
            kdo.Id,
            default)).Chyba);

        var zvlast = await trate.SeznamAsync(zavod.Id, true, default);
        Assert.NotEqual(zvlast[0].Otisk, zvlast[1].Otisk);
    }

    [Fact]
    public async Task Odskrtnuti_smaze_instanci_jen_kdyz_stejna_zbyde_jinde()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);
        var (b, _) = await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        await prvky.ZalozAsync(
            zavod.Id, new PrvekVstup(TypPrvku.OtocnaBoje, 1, b!.Id), kdo.Id, default);

        var zdroj = (await trate.AktualniAsync(zavod.Id, default))!;
        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var druha = await RozjizdkaAsync(db, zavod, 2);
        await trate.PriradAsync(zavod.Id, zdroj.Id, prvni.Cislo, true, default);
        var (klon, _) = await trate.KlonujAsync(
            zavod.Id, zdroj.Id, new KlonTratiVstup(druha.Cislo, null), kdo.Id, true, default);

        // Stejný předpis zbyde u první rozjížďky, takže klon je navíc.
        Assert.Null((await trate.OdvazAsync(zavod.Id, klon!.Id, false, default)).Chyba);
        var po = await trate.SeznamAsync(zavod.Id, true, default);
        Assert.Equal(zdroj.Id, Assert.Single(po).Id);

        // Teď je poslední svého druhu: odškrtnutí ji nesmí zahodit, jinak
        // by nebylo co upravit a změnit.
        Assert.Null((await trate.OdvazAsync(zavod.Id, zdroj.Id, false, default)).Chyba);
        var zbyla = Assert.Single(await trate.SeznamAsync(zavod.Id, true, default));
        Assert.Equal(zdroj.Id, zbyla.Id);
        Assert.Null(zbyla.CisloRozjizdky);
        Assert.True(zbyla.JdePriradit);
    }

    [Fact]
    public async Task Odjeta_trat_se_nezamyka_ale_chce_potvrdit()
    {
        var (db, boje, trate, prvky) = SluzbyIPrvky();
        var (zavod, kdo) = await RegataAsync(db);
        var (b, _) = await boje.PipniAsync(zavod.Id, Bod("Start"), kdo.Id, default);
        await prvky.ZalozAsync(
            zavod.Id, new PrvekVstup(TypPrvku.OtocnaBoje, 1, b!.Id), kdo.Id, default);
        await trate.HotovoAsync(zavod.Id, true, default);
        await trate.PrijmiAsync(zavod.Id, kdo.Id, default);

        var zdroj = (await trate.AktualniAsync(zavod.Id, default))!;
        var prvni = await RozjizdkaAsync(db, zavod, 1);
        await trate.PriradAsync(zavod.Id, zdroj.Id, prvni.Cislo, true, default);

        // Přijatá, ale ještě neodjetá: zámek rozhodčího platí a potvrzení
        // ho neobejde. Cesta ven je přestavba, ne knoflík na stavitelské
        // obrazovce.
        var zamcena = await trate.ZahodAsync(zavod.Id, zdroj.Id, true, default);
        Assert.NotNull(zamcena.Chyba);
        Assert.False(zamcena.ChcePotvrdit);

        // Odjetá je trať jedině s přijetím, takže tohle je zároveň
        // přijatá trať — a přesto se má jen zeptat. Přijetí razítkuje
        // `TimeProvider.System`, ne pevné `Ted`, takže start musí být po
        // „teď“, jinak trať jako odjetá nevyjde.
        prvni.StartV = DateTimeOffset.UtcNow.AddHours(1);
        await db.SaveChangesAsync();

        var ptaSe = await trate.ZahodAsync(zavod.Id, zdroj.Id, false, default);
        Assert.NotNull(ptaSe.Chyba);
        Assert.True(ptaSe.ChcePotvrdit);
        Assert.NotEmpty(await trate.SeznamAsync(zavod.Id, true, default));

        Assert.Null((await trate.ZahodAsync(zavod.Id, zdroj.Id, true, default)).Chyba);
        Assert.Empty(await trate.SeznamAsync(zavod.Id, true, default));
    }

    /// <summary>
    /// Vybraná trať se vydá i tehdy, když není nejnovější. Bez toho by
    /// taby rozjížděk ukazovaly pořád tutéž trať.
    /// </summary>
    [Fact]
    public async Task Vybrana_trat_se_vyda_i_kdyz_neni_nejnovejsi()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);
        var rozjizdka = await RozjizdkaAsync(db, zavod, 1);

        // První trať dostane rozjížďku — bez toho by `DalsiAsync` vrátila
        // tutéž prázdnou a druhá by nevznikla. (Na to je vlastní test níž;
        // tenhle by pak neměřil nic.)
        var starsi = await trat.DalsiAsync(zavod.Id, false, default);
        var ulozena = await db.Trate.FirstAsync(t => t.Id == starsi.Id);
        ulozena.RozjizdkaId = rozjizdka.Id;
        await db.SaveChangesAsync();

        var novejsi = await trat.DalsiAsync(zavod.Id, false, default);
        Assert.NotEqual(starsi.Id, novejsi.Id);

        var vybrana = await trat.VybranaAsync(zavod.Id, starsi.Id, default);
        Assert.Equal(starsi.Id, vybrana!.Id);
    }

    /// <summary>
    /// Trať cizí regaty se nevydá. Id je číslo, které jde uhodnout — bez
    /// téhle kontroly by stačilo zkoušet, a obrazovka by cizí trať ukázala
    /// jako vlastní.
    /// </summary>
    [Fact]
    public async Task Trat_jine_regaty_se_nevyda()
    {
        var (db, _, trat) = Sluzby();
        var (nase, _) = await RegataAsync(db);
        var (cizi, _) = await RegataAsync(db);

        var ciziTrat = await trat.DalsiAsync(cizi.Id, false, default);

        Assert.Null(await trat.VybranaAsync(nase.Id, ciziTrat.Id, default));
    }

    /// <summary>
    /// Plus zmáčknuté dvakrát nevyrobí dvě prázdné tratě — ty by v tabech
    /// zůstaly navždy a uklidit by se nedaly.
    /// </summary>
    [Fact]
    public async Task Dalsi_trat_se_nezaklada_dvakrat_naprazdno()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);

        var prvni = await trat.DalsiAsync(zavod.Id, false, default);
        var druha = await trat.DalsiAsync(zavod.Id, false, default);

        Assert.Equal(prvni.Id, druha.Id);
        Assert.Equal(1, await db.Trate.CountAsync(t => t.ZavodId == zavod.Id));
    }

    /// <summary>
    /// Jakmile prázdná trať dostane rozjížďku, plus založí další —
    /// to je ten případ, kdy se staví druhá trať pro druhou rozjížďku.
    /// </summary>
    [Fact]
    public async Task Po_prirazeni_rozjizdky_zalozi_plus_dalsi_trat()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);
        var rozjizdka = await RozjizdkaAsync(db, zavod, 1);

        var prvni = await trat.DalsiAsync(zavod.Id, false, default);
        var ulozena = await db.Trate.FirstAsync(t => t.Id == prvni.Id);
        ulozena.RozjizdkaId = rozjizdka.Id;
        await db.SaveChangesAsync();

        var druha = await trat.DalsiAsync(zavod.Id, false, default);

        Assert.NotEqual(prvni.Id, druha.Id);
    }

    /// <summary>
    /// Pomocník: přijatá trať přiřazená rozjížďce. Veřejná trať bere jen
    /// přijaté, takže bez přijetí by testy neměřily nic.
    /// </summary>
    private static async Task<Trat> PrijataTratAsync(
        AppDbContext db, Zavod zavod, Rozjizdka? rozjizdka)
    {
        var t = new Trat
        {
            ZavodId = zavod.Id,
            RozjizdkaId = rozjizdka?.Id,
            Stav = StavTrati.Prijato,
            ZalozenaV = Ted,
            PrijatoV = Ted,
        };
        db.Trate.Add(t);
        await db.SaveChangesAsync();
        return t;
    }

    /// <summary>
    /// Divák vidí trať rozjížďky, která se právě jede — ne tu nejnovější.
    /// Dřív rozhodovalo id, takže se dalo koukat na trať čtvrté rozjížďky,
    /// zatímco se jela druhá.
    /// </summary>
    [Fact]
    public async Task Verejna_trat_je_od_probihajici_rozjizdky()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var druha = await RozjizdkaAsync(db, zavod, 2);
        prvni.Stav = StavRozjizdky.Probiha;
        druha.Stav = StavRozjizdky.Planovana;
        await db.SaveChangesAsync();

        var tratPrvni = await PrijataTratAsync(db, zavod, prvni);
        // Novější trať patří druhé rozjížďce — podle id by vyhrála ona.
        await PrijataTratAsync(db, zavod, druha);

        var verejna = await trat.VerejnaAsync(zavod.Id, default);

        Assert.Equal(1, verejna!.CisloRozjizdky);
        Assert.NotNull(tratPrvni);
    }

    /// <summary>
    /// Když se nic nejede, bere se nejbližší plánovaná — ta, co se pojede.
    /// </summary>
    [Fact]
    public async Task Bez_probihajici_se_bere_nejblizsi_planovana()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);

        var druha = await RozjizdkaAsync(db, zavod, 2);
        var treti = await RozjizdkaAsync(db, zavod, 3);
        await PrijataTratAsync(db, zavod, treti);
        await PrijataTratAsync(db, zavod, druha);

        var verejna = await trat.VerejnaAsync(zavod.Id, default);

        Assert.Equal(2, verejna!.CisloRozjizdky);
    }

    /// <summary>
    /// Po závodě zůstane poslední dokončená, aby stránka nezmizela —
    /// trať, podle které se dojelo, diváka pořád zajímá.
    /// </summary>
    [Fact]
    public async Task Po_zavode_zustane_posledni_dokoncena()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var druha = await RozjizdkaAsync(db, zavod, 2);
        prvni.Stav = StavRozjizdky.Dokoncena;
        druha.Stav = StavRozjizdky.Dokoncena;
        await db.SaveChangesAsync();

        await PrijataTratAsync(db, zavod, druha);
        await PrijataTratAsync(db, zavod, prvni);

        var verejna = await trat.VerejnaAsync(zavod.Id, default);

        Assert.Equal(2, verejna!.CisloRozjizdky);
    }

    /// <summary>
    /// Rozjížďka na řadě trať mít nemusí — staví se, zatímco lodě čekají.
    /// Ukázat prázdno by bylo horší než ukázat tu poslední přijatou.
    /// </summary>
    [Fact]
    public async Task Bez_trati_u_rozjizdky_se_vyda_posledni_prijata()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var druha = await RozjizdkaAsync(db, zavod, 2);
        druha.Stav = StavRozjizdky.Probiha;
        await db.SaveChangesAsync();

        // Druhá se zrovna staví, přijatou trať má jen první.
        await PrijataTratAsync(db, zavod, prvni);

        var verejna = await trat.VerejnaAsync(zavod.Id, default);

        Assert.NotNull(verejna);
        Assert.Equal(1, verejna!.CisloRozjizdky);
    }

    /// <summary>
    /// <b>Divák se musí dozvědět, že veřejných tratí je víc</b> (Filip,
    /// 20. 10. 2026: *„tady se zobrazuje pouze jedna trať, i když je
    /// veřejná trať i ke druhé rozjížďce"*). Bez toho výčtu nemá web
    /// z čeho postavit záložky.
    /// </summary>
    [Fact]
    public async Task Verejne_rozjizdky_jdou_ven_vzestupne()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var druha = await RozjizdkaAsync(db, zavod, 2);
        await PrijataTratAsync(db, zavod, druha);
        await PrijataTratAsync(db, zavod, prvni);

        var verejna = await trat.VerejnaAsync(zavod.Id, default);

        Assert.Equal([1, 2], verejna!.Rozjizdky);
    }

    /// <summary>
    /// Do výčtu patří jen rozjížďky s <b>přijatou</b> tratí. Rozestavěná
    /// nebo přestavovaná trať veřejná není, takže záložka na ni by vedla
    /// na prázdno.
    /// </summary>
    [Fact]
    public async Task Ve_vyctu_jsou_jen_prijate_trate()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var druha = await RozjizdkaAsync(db, zavod, 2);
        await PrijataTratAsync(db, zavod, prvni);

        // Druhá má trať rozestavěnou, ne přijatou.
        db.Trate.Add(new Trat
        {
            ZavodId = zavod.Id, RozjizdkaId = druha.Id, Stav = StavTrati.Rozestaveno,
            ZalozenaV = Ted,
        });
        await db.SaveChangesAsync();

        var verejna = await trat.VerejnaAsync(zavod.Id, default);

        Assert.Equal([1], verejna!.Rozjizdky);
    }

    /// <summary>
    /// Výběr podle čísla vydá trať té rozjížďky, ne té na řadě.
    /// </summary>
    [Fact]
    public async Task Vybrana_rozjizdka_vyda_svou_trat()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var druha = await RozjizdkaAsync(db, zavod, 2);
        prvni.Stav = StavRozjizdky.Probiha;
        await db.SaveChangesAsync();

        await PrijataTratAsync(db, zavod, prvni);
        await PrijataTratAsync(db, zavod, druha);

        // Na řadě je první, ale divák si vybral druhou.
        var verejna = await trat.VerejnaAsync(zavod.Id, default, rozjizdka: 2);

        Assert.Equal(2, verejna!.CisloRozjizdky);
    }

    /// <summary>
    /// <b>Rozjížďka bez přijaté trati vrací null, ne náhradu.</b> Vydat
    /// místo ní trať jiné rozjížďky by diváka tiše poslalo na špatnou
    /// vodu — a to je horší než prázdná stránka.
    /// </summary>
    [Fact]
    public async Task Vybrana_rozjizdka_bez_trati_nevraci_nahradu()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        await RozjizdkaAsync(db, zavod, 2);
        await PrijataTratAsync(db, zavod, prvni);

        Assert.Null(await trat.VerejnaAsync(zavod.Id, default, rozjizdka: 2));
        Assert.Null(await trat.VerejnaAsync(zavod.Id, default, rozjizdka: 99));
    }

    /// <summary>
    /// <b>Přestavba zamlčí jen trať na řadě.</b> Kdo si vybral konkrétní
    /// rozjížďku, dostane její trať — ta se nepřestavuje a ve vodě
    /// spolehlivě stojí.
    /// </summary>
    [Fact]
    public async Task Prestavba_nezamlci_vybranou_rozjizdku()
    {
        var (db, _, trat) = Sluzby();
        var (zavod, _) = await RegataAsync(db);

        var prvni = await RozjizdkaAsync(db, zavod, 1);
        var druha = await RozjizdkaAsync(db, zavod, 2);
        await PrijataTratAsync(db, zavod, prvni);

        // Nejnovější trať je v přestavbě, takže bez výběru se zamlčí.
        db.Trate.Add(new Trat
        {
            ZavodId = zavod.Id, RozjizdkaId = druha.Id, Stav = StavTrati.Prestavba,
            ZalozenaV = Ted,
        });
        await db.SaveChangesAsync();

        var bezVyberu = await trat.VerejnaAsync(zavod.Id, default);
        Assert.True(bezVyberu!.Prestavba);
        Assert.Equal([1], bezVyberu.Rozjizdky);

        var prvniRozjizdka = await trat.VerejnaAsync(zavod.Id, default, rozjizdka: 1);
        Assert.False(prvniRozjizdka!.Prestavba);
        Assert.Equal(1, prvniRozjizdka.CisloRozjizdky);
    }
}
