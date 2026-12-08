using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Vzít zpět</b> (Z5, ZAVER P1) proti reálnému PostgreSQL: vzetí zpět je
/// záznam s časem klepnutí, ne smazání; jde i po ukončení rozjížďky, do
/// konce dne; a komise pozná omyl (vzat zpět) od nápravy (odčiněno).
/// <para>
/// Hodiny stojí v sobotu 15. 5. 2027 v 16:00 pražského času. Každý test
/// má vlastní ročník — databázi sdílí celá kolekce.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class VzetiZpetTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(2027, 5, 15, 14, 0, 0, TimeSpan.Zero);

    private (AppDbContext Db, TrestyZaJizdySprava Tresty, PredcasneStartySprava Ocs, ZastavenyCas Cas) Sluzby()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var cas = new ZastavenyCas(Ted);
        var zapis = scope.ServiceProvider.GetRequiredService<ZapisSprava>();
        return (db, new TrestyZaJizdySprava(db, cas), new PredcasneStartySprava(db, cas, zapis), cas);
    }

    /// <summary>Regata s jednou dojetou rozjížďkou a dvěma loděmi.</summary>
    private static async Task<(Zavod Zavod, Rozjizdka Rozjizdka, Guid Kdo, (int Prihlaska, int Ucast) A, (int Prihlaska, int Ucast) B)>
        RegataAsync(AppDbContext db, StavRozjizdky stav = StavRozjizdky.Dokoncena)
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var serie = new Serie { Slug = $"zpet-{znacka}", Nazev = "Vzít zpět", Rok = 2027 };
        db.Serie.Add(serie);
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Osoby.Add(osoba);
        var kdo = new Uzivatel { Id = Guid.CreateVersion7(), Zobrazovane = "Rozhodčí" };
        db.Uzivatele.Add(kdo);
        await db.SaveChangesAsync();

        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
        db.Kategorie.Add(kategorie);
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = $"regata-{znacka}", Nazev = "Regata", Datum = new DateOnly(2027, 5, 15),
            Stav = StavZavodu.Vypsany,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        async Task<(int, int)> LodAsync(string nazev)
        {
            var lod = new Lod { Nazev = $"{nazev} {znacka}", MajitelId = osoba.Id };
            db.Lode.Add(lod);
            await db.SaveChangesAsync();
            var p = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id };
            db.Prihlasky.Add(p);
            await db.SaveChangesAsync();
            var u = new Ucast { ZavodId = zavod.Id, PrihlaskaId = p.Id, Stav = StavUcasti.Potvrzena };
            db.Ucasti.Add(u);
            await db.SaveChangesAsync();
            return (p.Id, u.Id);
        }

        var a = await LodAsync("LUNA");
        var b = await LodAsync("FAR STAR");

        var r = new Rozjizdka
        {
            ZavodId = zavod.Id, Cislo = 1, Stav = stav, StartV = Ted.AddMinutes(-50),
            KonecV = stav == StavRozjizdky.Dokoncena ? Ted.AddMinutes(-5) : null,
        };
        db.Rozjizdky.Add(r);
        await db.SaveChangesAsync();
        return (zavod, r, kdo.Id, a, b);
    }

    private static Task<KodVysledku?> KodAsync(AppDbContext db, int rozjizdka, int prihlaska) =>
        db.Vysledky.AsNoTracking()
            .Where(v => v.RozjizdkaId == rozjizdka && v.Ucast!.PrihlaskaId == prihlaska)
            .Select(v => v.Kod).FirstOrDefaultAsync();

    [Fact]
    public async Task Trest_jde_vzit_zpet_i_po_ukonceni_rozjizdky_a_zustane_v_seznamu()
    {
        var (db, tresty, _, _) = Sluzby();
        var (zavod, r, kdo, a, _) = await RegataAsync(db);

        // Trest uložený za jízdy — rozjížďka je teď dojetá.
        db.TrestyZaJizdy.Add(new TrestZaJizdy
        {
            RozjizdkaId = r.Id, UcastId = a.Ucast, Druh = DruhTrestu.Otacka720,
            UlozenoV = Ted.AddMinutes(-20), UlozilId = kdo,
        });
        await db.SaveChangesAsync();
        var id = (await tresty.SeznamAsync(zavod.Id, 1, default)).Single().Id;

        // Klepnuto za jízdy bez signálu, doručeno po dojetí.
        var klepnuto = Ted.AddMinutes(-18);
        Assert.Null(await tresty.VezmiZpetAsync(zavod.Id, 1, id, klepnuto, kdo, default));

        var po = Assert.Single(await tresty.SeznamAsync(zavod.Id, 1, default));
        Assert.Equal(klepnuto, po.VzatoZpetV);
        Assert.Equal(Ted.AddMinutes(-20), po.UlozenoV);

        // Fronta pošle znovu: nic se nezmění, platí první čas.
        Assert.Null(await tresty.VezmiZpetAsync(zavod.Id, 1, id, Ted, kdo, default));
        Assert.Equal(klepnuto, (await tresty.SeznamAsync(zavod.Id, 1, default)).Single().VzatoZpetV);

        // Vzatý zpět trest už nejde zapsat jako vykonaný.
        Assert.NotNull(await tresty.VykonanAsync(zavod.Id, 1, id, null, default));
    }

    [Fact]
    public async Task Trest_z_fronty_se_prijme_podle_casu_klepnuti_a_klic_ho_nezdvoji()
    {
        var (db, tresty, _, _) = Sluzby();
        var (zavod, _, kdo, a, _) = await RegataAsync(db);
        var klic = Guid.NewGuid();

        // Klepnuto za jízdy bez signálu, doručeno po dojetí (ZAVER P1, P2).
        var vstup = new TrestVstup(a.Ucast, DruhTrestu.Otacka720, Ted.AddMinutes(-20), klic);
        var prvni = await tresty.UlozAsync(zavod.Id, 1, vstup, kdo, default);
        Assert.Null(prvni.Chyba);
        Assert.NotNull(prvni.Trest);
        Assert.Equal(klic, prvni.Trest!.Klic);
        Assert.Equal(Ted.AddMinutes(-20), prvni.Trest.UlozenoV);

        // Odpověď zapadla, fronta pošle totéž znovu: vrátí se týž trest.
        var znovu = await tresty.UlozAsync(zavod.Id, 1, vstup, kdo, default);
        Assert.Null(znovu.Chyba);
        Assert.Equal(prvni.Trest.Id, znovu.Trest!.Id);
        Assert.Single(await tresty.SeznamAsync(zavod.Id, 1, default));
    }

    [Fact]
    public async Task Trest_po_dojeti_neprojde_s_klepnutim_mimo_jizdu()
    {
        var (db, tresty, _, _) = Sluzby();
        var (zavod, _, kdo, a, _) = await RegataAsync(db);

        // Klepnuto po konci rozjížďky: to už je protest, ne zápis.
        var pozde = await tresty.UlozAsync(
            zavod.Id, 1, new TrestVstup(a.Ucast, DruhTrestu.Otacka360, Ted.AddMinutes(-1)), kdo, default);
        Assert.NotNull(pozde.Chyba);

        // Klepnuto před startem: nejelo se.
        var brzy = await tresty.UlozAsync(
            zavod.Id, 1, new TrestVstup(a.Ucast, DruhTrestu.Otacka360, Ted.AddMinutes(-60)), kdo, default);
        Assert.NotNull(brzy.Chyba);

        // Bez času (staré appky) platí okamžik požadavku, tedy po dojetí.
        var bezCasu = await tresty.UlozAsync(
            zavod.Id, 1, new TrestVstup(a.Ucast, DruhTrestu.Otacka360), kdo, default);
        Assert.NotNull(bezCasu.Chyba);
        Assert.Empty(await tresty.SeznamAsync(zavod.Id, 1, default));
    }

    [Fact]
    public async Task Trest_za_jizdy_projde_i_bez_klice()
    {
        var (db, tresty, _, _) = Sluzby();
        var (zavod, _, kdo, a, b) = await RegataAsync(db, StavRozjizdky.Probiha);

        var v = await tresty.UlozAsync(
            zavod.Id, 1, new TrestVstup(a.Ucast, DruhTrestu.Otacka360), kdo, default);
        Assert.Null(v.Chyba);
        Assert.Null(v.Trest!.Klic);
        Assert.Equal(a.Ucast, v.Trest.UcastId);

        // Appka zná přihlášku: trest musí dojít k té lodi, ne k účasti
        // se shodným číslem.
        var p = await tresty.UlozAsync(
            zavod.Id, 1, new TrestVstup(0, DruhTrestu.Otacka720, Prihlaska: b.Prihlaska), kdo, default);
        Assert.Null(p.Chyba);
        Assert.Equal(b.Ucast, p.Trest!.UcastId);
        Assert.Equal(2, (await tresty.SeznamAsync(zavod.Id, 1, default)).Count);
    }

    [Fact]
    public async Task Ocs_z_fronty_klic_nezdvoji()
    {
        var (db, _, ocs, _) = Sluzby();
        var (zavod, r, kdo, a, _) = await RegataAsync(db);
        var klic = Guid.NewGuid();
        var vstup = new PredcasnyStartVstup(a.Prihlaska, DruhPredcasnehoStartu.Ocs, Ted.AddMinutes(-49), klic);

        var prvni = await ocs.ZapisAsync(zavod.Id, 1, vstup, kdo, default);
        Assert.Null(prvni.Chyba);
        var znovu = await ocs.ZapisAsync(zavod.Id, 1, vstup, kdo, default);
        Assert.Null(znovu.Chyba);
        Assert.Equal(prvni.Ukon!.Id, znovu.Ukon!.Id);
        Assert.Equal(klic, znovu.Ukon.Klic);

        Assert.Single(await ocs.SeznamAsync(zavod.Id, 1, default));
        Assert.Equal(KodVysledku.Ocs, await KodAsync(db, r.Id, a.Prihlaska));
    }

    [Fact]
    public async Task Trest_nejde_vzit_zpet_druhy_den()
    {
        var (db, tresty, _, cas) = Sluzby();
        var (zavod, r, kdo, a, _) = await RegataAsync(db);
        db.TrestyZaJizdy.Add(new TrestZaJizdy
        {
            RozjizdkaId = r.Id, UcastId = a.Ucast, Druh = DruhTrestu.Otacka360,
            UlozenoV = Ted.AddMinutes(-20), UlozilId = kdo,
        });
        await db.SaveChangesAsync();
        var id = (await tresty.SeznamAsync(zavod.Id, 1, default)).Single().Id;

        // Neděle ráno: druhý den je to protest, ne oprava omylu.
        cas.Ted = Ted.AddHours(18);
        Assert.Contains("do konce dne", await tresty.VezmiZpetAsync(zavod.Id, 1, id, null, kdo, default));
        Assert.Null((await tresty.SeznamAsync(zavod.Id, 1, default)).Single().VzatoZpetV);
    }

    [Fact]
    public async Task Komise_odlisi_omyl_od_odcineni()
    {
        var (db, _, ocs, _) = Sluzby();
        var (zavod, r, kdo, luna, farStar) = await RegataAsync(db);

        var ocsLuna = await ocs.ZapisAsync(zavod.Id, 1,
            new PredcasnyStartVstup(luna.Prihlaska, DruhPredcasnehoStartu.Ocs, Ted.AddMinutes(-50)), kdo, default);
        var ocsFar = await ocs.ZapisAsync(zavod.Id, 1,
            new PredcasnyStartVstup(farStar.Prihlaska, DruhPredcasnehoStartu.Ocs, Ted.AddMinutes(-50)), kdo, default);
        Assert.Null(ocsLuna.Chyba);
        Assert.Null(ocsFar.Chyba);
        Assert.Equal(KodVysledku.Ocs, await KodAsync(db, r.Id, luna.Prihlaska));
        Assert.Equal(KodVysledku.Ocs, await KodAsync(db, r.Id, farStar.Prihlaska));

        // Luna se vrátila za čáru (náprava), FAR STAR dostala OCS omylem.
        // Obojí dorazí z fronty až po ukončení rozjížďky.
        var odcineni = await ocs.ZapisAsync(zavod.Id, 1,
            new PredcasnyStartVstup(luna.Prihlaska, DruhPredcasnehoStartu.Odcineni, Ted.AddMinutes(-49)), kdo, default);
        Assert.Null(odcineni.Chyba);
        var zpet = await ocs.VezmiZpetAsync(zavod.Id, 1, ocsFar.Ukon!.Id, Ted.AddMinutes(-48), kdo, default);
        Assert.Null(zpet.Chyba);

        // Kód je pryč u obou…
        Assert.Null(await KodAsync(db, r.Id, luna.Prihlaska));
        Assert.Null(await KodAsync(db, r.Id, farStar.Prihlaska));

        // …ale záznam je rozliší.
        var zaznam = await ocs.SeznamAsync(zavod.Id, 1, default);
        var lunin = zaznam.Where(u => u.PrihlaskaId == luna.Prihlaska).ToList();
        Assert.Equal([DruhPredcasnehoStartu.Ocs, DruhPredcasnehoStartu.Odcineni], lunin.Select(u => u.Druh));
        Assert.All(lunin, u => Assert.Null(u.VzatoZpetV));

        var farStarovy = Assert.Single(zaznam, u => u.PrihlaskaId == farStar.Prihlaska);
        Assert.Equal(DruhPredcasnehoStartu.Ocs, farStarovy.Druh);
        Assert.Equal(Ted.AddMinutes(-48), farStarovy.VzatoZpetV);
        Assert.Equal(Ted.AddMinutes(-50), farStarovy.KdyV);
    }

    [Fact]
    public async Task Vzate_zpet_odcineni_vrati_OCS()
    {
        var (db, _, ocs, _) = Sluzby();
        var (zavod, r, kdo, luna, _) = await RegataAsync(db, StavRozjizdky.Probiha);

        await ocs.ZapisAsync(zavod.Id, 1,
            new PredcasnyStartVstup(luna.Prihlaska, DruhPredcasnehoStartu.Ocs, Ted.AddMinutes(-50)), kdo, default);
        var odcineni = await ocs.ZapisAsync(zavod.Id, 1,
            new PredcasnyStartVstup(luna.Prihlaska, DruhPredcasnehoStartu.Odcineni, Ted.AddMinutes(-49)), kdo, default);
        Assert.Null(await KodAsync(db, r.Id, luna.Prihlaska));

        // Odčinila jiná loď: odčinění se bere zpět a OCS platí dál.
        Assert.Null((await ocs.VezmiZpetAsync(zavod.Id, 1, odcineni.Ukon!.Id, Ted.AddMinutes(-47), kdo, default)).Chyba);
        Assert.Equal(KodVysledku.Ocs, await KodAsync(db, r.Id, luna.Prihlaska));
    }

    [Fact]
    public async Task Odcinit_jde_jen_lod_s_OCS()
    {
        var (db, _, ocs, _) = Sluzby();
        var (zavod, _, kdo, luna, _) = await RegataAsync(db);

        var v = await ocs.ZapisAsync(zavod.Id, 1,
            new PredcasnyStartVstup(luna.Prihlaska, DruhPredcasnehoStartu.Odcineni, Ted), kdo, default);
        Assert.NotNull(v.Chyba);
        Assert.Empty(await ocs.SeznamAsync(zavod.Id, 1, default));
    }

    [Fact]
    public async Task Vykonani_jde_vratit_zustane_v_zaznamu_a_trest_zase_plati()
    {
        var (db, tresty, _, _) = Sluzby();
        var (zavod, r, kdo, a, _) = await RegataAsync(db, StavRozjizdky.Probiha);
        db.TrestyZaJizdy.Add(new TrestZaJizdy
        {
            RozjizdkaId = r.Id, UcastId = a.Ucast, Druh = DruhTrestu.Otacka360,
            UlozenoV = Ted.AddMinutes(-20), UlozilId = kdo,
        });
        await db.SaveChangesAsync();
        var id = (await tresty.SeznamAsync(zavod.Id, 1, default)).Single().Id;

        // Klepnutí na jinou loď: vykonáno v -10, Vrátit v -9.
        Assert.Null(await tresty.VykonanAsync(zavod.Id, 1, id, Ted.AddMinutes(-10), default));
        // Fronta pošle vykonání znovu: platí první čas.
        Assert.Null(await tresty.VykonanAsync(zavod.Id, 1, id, Ted.AddMinutes(-9.5), default));
        Assert.Equal(Ted.AddMinutes(-10), (await tresty.SeznamAsync(zavod.Id, 1, default)).Single().VykonanoV);

        Assert.Null(await tresty.VezmiVykonaniZpetAsync(zavod.Id, 1, id, Ted.AddMinutes(-9), kdo, default));
        var po = Assert.Single(await tresty.SeznamAsync(zavod.Id, 1, default));
        Assert.Null(po.VykonanoV);
        Assert.Null(po.VzatoZpetV);
        Assert.Equal(Ted.AddMinutes(-9), po.VykonaniVzatoZpetV);
        Assert.Equal(Ted.AddMinutes(-10), po.VzateVykonaniV);

        // Opožděná kopie prvního vykonání (čas před Vrátit) trest znovu nevykoná.
        Assert.Null(await tresty.VykonanAsync(zavod.Id, 1, id, Ted.AddMinutes(-10), default));
        Assert.Null((await tresty.SeznamAsync(zavod.Id, 1, default)).Single().VykonanoV);

        // Loď trest pak opravdu odkrouží.
        Assert.Null(await tresty.VykonanAsync(zavod.Id, 1, id, Ted.AddMinutes(-2), default));
        Assert.Equal(Ted.AddMinutes(-2), (await tresty.SeznamAsync(zavod.Id, 1, default)).Single().VykonanoV);
    }

    [Fact]
    public async Task Vykonani_nejde_vratit_druhy_den()
    {
        var (db, tresty, _, cas) = Sluzby();
        var (zavod, r, kdo, a, _) = await RegataAsync(db);
        db.TrestyZaJizdy.Add(new TrestZaJizdy
        {
            RozjizdkaId = r.Id, UcastId = a.Ucast, Druh = DruhTrestu.Otacka720,
            UlozenoV = Ted.AddMinutes(-20), VykonanoV = Ted.AddMinutes(-15), UlozilId = kdo,
        });
        await db.SaveChangesAsync();
        var id = (await tresty.SeznamAsync(zavod.Id, 1, default)).Single().Id;

        cas.Ted = Ted.AddHours(18);
        Assert.Contains("do konce dne", await tresty.VezmiVykonaniZpetAsync(zavod.Id, 1, id, null, kdo, default));
        Assert.Equal(Ted.AddMinutes(-15), (await tresty.SeznamAsync(zavod.Id, 1, default)).Single().VykonanoV);
    }
}
