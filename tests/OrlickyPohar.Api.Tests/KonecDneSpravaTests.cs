using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Okna;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Spolecne;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Tracker;
using OrlickyPohar.Api.Features.Trasy;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Jedeme do přístavu</b> proti reálnému PostgreSQL: co konec dne udělá
/// s rozjížďkami, oknem a stavem regaty, jak se vrací a kdo ho smí.
/// <para>
/// Databázi sdílí celá kolekce a nic se neuklízí — každý test má vlastní
/// ročník. Hodiny stojí v sobotu 15. 5. 2027 v 16:00 pražského času, kromě
/// testů přes HTTP a přes zápis, které jedou na skutečném čase.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class KonecDneSpravaTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(2027, 5, 15, 14, 0, 0, TimeSpan.Zero);
    private static readonly DateOnly Sobota = new(2027, 5, 15);

    private (AppDbContext Db, KonecDneSprava Konec, VysledkySprava Vysledky, ZastavenyCas Cas) Sluzby()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var cas = new ZastavenyCas(Ted);
        var vysledky = new VysledkySprava(db, cas);
        return (db, new KonecDneSprava(db, cas, vysledky, new OkolnostiSprava(db, cas)), vysledky, cas);
    }

    private static async Task<(Zavod Zavod, Guid Kdo, int Ucast)> RegataAsync(
        AppDbContext db, DateOnly? datum = null, DateOnly? datumKonce = null, bool verejna = false)
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];

        var serie = new Serie
        {
            Slug = $"konec-{znacka}", Nazev = "Konec dne", Rok = 2027, Publikovano = verejna,
        };
        db.Serie.Add(serie);
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Osoby.Add(osoba);
        var kdo = new Uzivatel { Id = Guid.CreateVersion7(), Zobrazovane = "Rozhodčí" };
        db.Uzivatele.Add(kdo);
        await db.SaveChangesAsync();

        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
        db.Kategorie.Add(kategorie);
        var lod = new Lod { Nazev = $"LUNA {znacka}", MajitelId = osoba.Id };
        db.Lode.Add(lod);
        var zavod = new Zavod
        {
            SerieId = serie.Id,
            Slug = $"regata-{znacka}",
            Nazev = "Regata konce dne",
            Datum = datum ?? Sobota,
            DatumKonce = datumKonce,
            Stav = StavZavodu.Vypsany,
            Publikovano = verejna,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        var prihlaska = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id };
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync();
        var ucast = new Ucast { ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id, Stav = StavUcasti.Potvrzena };
        db.Ucasti.Add(ucast);
        await db.SaveChangesAsync();

        return (zavod, kdo.Id, ucast.Id);
    }

    private static async Task<Rozjizdka> RozjizdkaAsync(
        AppDbContext db, Zavod zavod, int cislo, StavRozjizdky stav,
        DateTimeOffset? startV = null, int? dojela = null, bool verejna = false)
    {
        var r = new Rozjizdka
        {
            ZavodId = zavod.Id, Cislo = cislo, Stav = stav, StartV = startV, Publikovano = verejna,
        };
        db.Rozjizdky.Add(r);
        await db.SaveChangesAsync();

        if (dojela is { } ucast)
        {
            db.Vysledky.Add(new Vysledek { RozjizdkaId = r.Id, UcastId = ucast, PoradiVCili = 1 });
            await db.SaveChangesAsync();
        }
        return r;
    }

    private static async Task<OknoRegaty> OknoAsync(AppDbContext db, Zavod zavod, Guid kdo, DateTimeOffset tvrdyKonec)
    {
        var okno = new OknoRegaty
        {
            ZavodId = zavod.Id, Den = 1, OtevrenoV = Ted.AddHours(-6), OtevrelId = kdo, TvrdyKonec = tvrdyKonec,
        };
        db.Okna.Add(okno);
        await db.SaveChangesAsync();
        return okno;
    }

    private static Task<int> OkolnostiAsync(AppDbContext db, Zavod zavod, DruhRozhodnuti druh) =>
        db.OkolnostiRozhodnuti.CountAsync(o => o.ZavodId == zavod.Id && o.Druh == druh);

    // ---- záznam poloh skončí sám (Z3) -------------------------------------------

    /// <summary>
    /// <b>Konec dne je pro rozhodčího jeden úkon</b> (Z3, 6. 12. 2026): po
    /// <i>Jedeme do přístavu</i> skončí záznam poloh nejpozději za 90 minut
    /// bez dalšího klepnutí — nikdo nemusí na webu uzavírat den. Měří se
    /// celý řetěz: okno se zkrátí, telefon se to dozví s první dávkou,
    /// v 90. minutě okno neběží, nová trasa nevznikne a telefon slyší, že
    /// má skončit.
    /// </summary>
    [Fact]
    public async Task Po_konci_dne_zaznam_poloh_skonci_sam_do_devadesati_minut()
    {
        var (db, konec, _, cas) = Sluzby();
        var okna = new OknaSprava(db, cas, new NastaveniSprava(db, cas));
        var trasy = new TrasySprava(db, cas, okna);
        var (zavod, kdo, ucast) = await RegataAsync(db, datumKonce: Sobota.AddDays(1));
        await OknoAsync(db, zavod, kdo, Ted.AddHours(8));

        var lodId = await db.Ucasti.Where(u => u.Id == ucast).Select(u => u.Prihlaska!.LodId).SingleAsync();
        var klic = new KlicLodi
        {
            LodId = lodId, Otisk = Guid.NewGuid().ToString("N") + Guid.NewGuid().ToString("N"),
            Jmeno = "Posádka", VydalUcetId = kdo, VydanV = Ted.AddDays(-1),
        };
        db.Klice.Add(klic);
        await db.SaveChangesAsync();

        static List<BodVstup> Bod(long id, DateTimeOffset kdy) =>
            [new BodVstup(id, 49.5, 14.1, 6, null, null, null, kdy, kdy, false)];

        // Za jízdy: okno má tvrdý konec z rozpravy a telefon ho zná.
        var (trasa, chyba) = await trasy.ZalozAsync(
            klic, new ZalozTrasuVstup("z3", "LUNA", null, ZdrojTrasy.Gps, Ted.AddHours(-1)), default);
        Assert.Null(chyba);
        Assert.Equal((long)TimeSpan.FromHours(8).TotalMilliseconds, trasa!.OknoKonciZaMs);

        // Jedeme do přístavu — jediné klepnutí rozhodčího.
        var (_, chybaKonce) = await konec.UkonciAsync(
            zavod.Id, kdo, new KonecDneVstup(DuvodKonceDne.Pocasi), default);
        Assert.Null(chybaKonce);

        // První dávka po konci dne řekne telefonu nový konec: za 90 minut.
        var davka = await trasy.PridejAsync(klic, "z3", Bod(1, Ted), default);
        Assert.Equal((long)TimeSpan.FromMinutes(90).TotalMilliseconds, davka!.OknoKonciZaMs);

        cas.Ted = Ted.AddMinutes(89);
        Assert.NotNull(await okna.ProLodAsync(lodId, cas.Ted, default));

        // V 90. minutě je konec, aniž kdo cokoli uzavřel.
        cas.Ted = Ted.AddMinutes(90);
        Assert.Null(await okna.ProLodAsync(lodId, cas.Ted, default));
        Assert.Null(await okna.BeziciAsync(zavod.Id, cas.Ted, default));

        var (nova, mimo) = await trasy.ZalozAsync(
            klic, new ZalozTrasuVstup("z3-po", "LUNA", null, ZdrojTrasy.Gps, cas.Ted), default);
        Assert.Null(nova);
        Assert.Equal(TrasySprava.MimoOkno, mimo);

        // Doposlat ze dne jde dál, ale telefon slyší, že záznam má skončit.
        var pozde = await trasy.PridejAsync(klic, "z3", Bod(2, Ted.AddMinutes(30)), default);
        Assert.Equal(1, pozde!.Prijato);
        Assert.True(pozde.OknoKonciZaMs <= 0, $"okno mělo skončit, zbývá {pozde.OknoKonciZaMs} ms");
    }

    // ---- pro dnešek ----------------------------------------------------------

    [Fact]
    public async Task Pro_dnesek_cekajici_rozjizdku_odlozi_a_okno_zkrati()
    {
        var (db, konec, _, _) = Sluzby();
        var (zavod, kdo, ucast) = await RegataAsync(db, datumKonce: Sobota.AddDays(1));
        await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Dokoncena, Ted.AddHours(-3), dojela: ucast);
        var cekajici = await RozjizdkaAsync(db, zavod, 2, StavRozjizdky.Planovana, Ted.AddMinutes(30));
        var okno = await OknoAsync(db, zavod, kdo, Ted.AddHours(8));

        var (vysledek, chyba) = await konec.UkonciAsync(
            zavod.Id, kdo, new KonecDneVstup(DuvodKonceDne.NedostatekVetru), default);

        Assert.Null(chyba);
        Assert.Equal([2], vysledek!.Odlozene);
        Assert.Empty(vysledek.Vyrazene);
        Assert.False(vysledek.Konec.RegataKonci);
        Assert.Equal(Ted + KonecDne.RezervaNaNavrat, vysledek.OknoDo);

        await db.Entry(cekajici).ReloadAsync();
        await db.Entry(okno).ReloadAsync();
        await db.Entry(zavod).ReloadAsync();

        // Odložená, ne zrušená: zítra se pojede pod týmž číslem.
        Assert.Equal(StavRozjizdky.Planovana, cekajici.Stav);
        Assert.Null(cekajici.StartV);
        Assert.Equal(StavVysledku.Navrzeno, cekajici.StavVysledku);

        Assert.Equal(Ted + KonecDne.RezervaNaNavrat, okno.TvrdyKonec);
        Assert.Null(okno.ZavrenoV);

        Assert.Equal(Ted, zavod.KonecDneV);
        Assert.Equal(DuvodKonceDne.NedostatekVetru, zavod.KonecDneDuvod);
        Assert.Equal(okno.Id, zavod.KonecDneOknoId);
        Assert.Equal(Ted.AddHours(8), zavod.KonecDnePuvodniKonecOkna);
        Assert.Equal(StavZavodu.Vypsany, zavod.Stav);
        Assert.Equal(1, await OkolnostiAsync(db, zavod, DruhRozhodnuti.KonecDne));
    }

    [Fact]
    public async Task Bez_okna_konec_dne_projde()
    {
        var (db, konec, _, _) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db, datumKonce: Sobota.AddDays(1));

        var (vysledek, chyba) = await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);

        Assert.Null(chyba);
        Assert.Null(vysledek!.OknoDo);
        Assert.StartsWith("Pro dnešek konec.", vysledek.Veta);
    }

    [Fact]
    public async Task Druhe_klepnuti_nic_neprida()
    {
        var (db, konec, _, cas) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db, datumKonce: Sobota.AddDays(1));
        var okno = await OknoAsync(db, zavod, kdo, Ted.AddHours(8));

        var (prvni, _) = await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(DuvodKonceDne.Pocasi), default);
        cas.Ted = Ted.AddMinutes(2);
        var (druhy, chyba) = await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(DuvodKonceDne.Bezpecnost), default);

        Assert.Null(chyba);
        Assert.Equal(prvni!.Konec.V, druhy!.Konec.V);
        Assert.Equal(DuvodKonceDne.Pocasi, druhy.Konec.Duvod);
        await db.Entry(okno).ReloadAsync();
        Assert.Equal(Ted + KonecDne.RezervaNaNavrat, okno.TvrdyKonec);
        Assert.Equal(1, await OkolnostiAsync(db, zavod, DruhRozhodnuti.KonecDne));
    }

    [Fact]
    public async Task Dnesek_jde_povysit_na_konec_regaty()
    {
        var (db, konec, _, cas) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db, datumKonce: Sobota.AddDays(1));
        var cekajici = await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Planovana);

        await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);
        cas.Ted = Ted.AddMinutes(5);
        var (vysledek, chyba) = await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(RegataKonci: true), default);

        Assert.Null(chyba);
        Assert.True(vysledek!.Konec.RegataKonci);
        Assert.Equal(Ted, vysledek.Konec.V);
        Assert.Equal([1], vysledek.Vyrazene);
        await db.Entry(cekajici).ReloadAsync();
        Assert.Equal(StavRozjizdky.Zrusena, cekajici.Stav);
    }

    // ---- konec regaty ---------------------------------------------------------

    [Fact]
    public async Task Posledni_den_cekajici_vyradi_a_bez_verejnych_vysledku_neuzavre()
    {
        var (db, konec, _, _) = Sluzby();
        var (zavod, kdo, ucast) = await RegataAsync(db);
        await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Dokoncena, Ted.AddHours(-3), dojela: ucast);
        var cekajici = await RozjizdkaAsync(db, zavod, 2, StavRozjizdky.Planovana);

        var (vysledek, chyba) = await konec.UkonciAsync(
            zavod.Id, kdo, new KonecDneVstup(DuvodKonceDne.Pocasi), default);

        Assert.Null(chyba);
        Assert.True(vysledek!.Konec.RegataKonci);
        Assert.Equal([2], vysledek.Vyrazene);
        Assert.Contains("až budou venku výsledky", vysledek.Veta);

        await db.Entry(cekajici).ReloadAsync();
        await db.Entry(zavod).ReloadAsync();
        Assert.Equal(StavRozjizdky.Zrusena, cekajici.Stav);
        Assert.Equal(StavVysledku.Eliminovano, cekajici.StavVysledku);
        Assert.StartsWith("Nejela", cekajici.DuvodZruseni);

        // Odjetá ne: pořadí by do zveřejnění ukázalo všem DNC.
        Assert.Equal(StavZavodu.Vypsany, zavod.Stav);
        Assert.True(zavod.KonecDneRegataKonci);
        Assert.Null(zavod.UzavrenoKoncemDneV);
    }

    [Fact]
    public async Task Posledni_den_s_verejnou_dojetou_regatu_hned_uzavre()
    {
        var (db, konec, _, _) = Sluzby();
        var (zavod, kdo, ucast) = await RegataAsync(db);
        await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Dokoncena, Ted.AddHours(-3), dojela: ucast, verejna: true);

        var (vysledek, chyba) = await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);

        Assert.Null(chyba);
        Assert.Equal(StavZavodu.Odjety, vysledek!.Stav);
        await db.Entry(zavod).ReloadAsync();
        Assert.Equal(Ted, zavod.UzavrenoKoncemDneV);
    }

    [Fact]
    public async Task Rozjizdka_bez_lodi_v_cili_regatu_neuzavre()
    {
        var (db, konec, _, _) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db);
        // Nefoukalo, všichni DNF: dojetá, ale nikdo v cíli.
        await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Dokoncena, Ted.AddHours(-3), verejna: true);

        var (vysledek, _) = await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);

        Assert.Equal(StavZavodu.Vypsany, vysledek!.Stav);
        Assert.Contains("o zrušení nebo náhradním termínu", vysledek.Veta);
    }

    [Fact]
    public async Task Prvni_zverejnene_vysledky_ukoncenou_regatu_uzavrou()
    {
        var (db, konec, vysledky, _) = Sluzby();
        var (zavod, kdo, ucast) = await RegataAsync(db);
        var dojeta = await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Dokoncena, Ted.AddHours(-3), dojela: ucast);

        await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);
        await vysledky.PublikujAsync(dojeta, true, default);

        await db.Entry(zavod).ReloadAsync();
        Assert.Equal(StavZavodu.Odjety, zavod.Stav);
        Assert.Equal(Ted, zavod.UzavrenoKoncemDneV);
    }

    [Fact]
    public async Task Zverejneni_bez_konce_regaty_regatu_neuzavre()
    {
        // Sabotáž háčku v publikaci: bez konce regaty se nic nezavírá.
        var (db, _, vysledky, _) = Sluzby();
        var (zavod, _, ucast) = await RegataAsync(db);
        var dojeta = await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Dokoncena, Ted.AddHours(-3), dojela: ucast);

        await vysledky.PublikujAsync(dojeta, true, default);

        await db.Entry(zavod).ReloadAsync();
        Assert.Equal(StavZavodu.Vypsany, zavod.Stav);
    }

    // ---- co konec dne nepřejede --------------------------------------------------

    [Fact]
    public async Task Jedouci_rozjizdku_konec_dne_neprejede()
    {
        var (db, konec, _, _) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db);
        await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Probiha, Ted.AddMinutes(-20));
        var cekajici = await RozjizdkaAsync(db, zavod, 2, StavRozjizdky.Planovana);
        var okno = await OknoAsync(db, zavod, kdo, Ted.AddHours(8));

        var (vysledek, chyba) = await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);

        Assert.Null(vysledek);
        Assert.Contains("Rozjížďka 1", chyba);

        // Nic z toho se nesmí stát napůl.
        await db.Entry(zavod).ReloadAsync();
        await db.Entry(cekajici).ReloadAsync();
        await db.Entry(okno).ReloadAsync();
        Assert.Null(zavod.KonecDneV);
        Assert.Equal(StavRozjizdky.Planovana, cekajici.Stav);
        Assert.Equal(Ted.AddHours(8), okno.TvrdyKonec);
    }

    [Fact]
    public async Task Bezici_proceduru_konec_dne_neprejede()
    {
        var (db, konec, _, _) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db);
        await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Planovana, Ted.AddMinutes(3));

        var (_, chyba) = await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);

        Assert.Contains("procedura", chyba);
    }

    [Fact]
    public async Task Zapomenutou_jizdu_jen_vypise()
    {
        var (db, konec, _, _) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db);
        var zapomenuta = await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Planovana, Ted.AddHours(-2));

        var (vysledek, chyba) = await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);

        Assert.Null(chyba);
        Assert.Equal([1], vysledek!.Zbylo);
        await db.Entry(zapomenuta).ReloadAsync();
        Assert.Equal(Ted.AddHours(-2), zapomenuta.StartV);
        Assert.Equal(StavRozjizdky.Planovana, zapomenuta.Stav);
    }

    [Fact]
    public async Task Regata_ktera_se_dnes_nejede_se_neukoncuje()
    {
        var (db, konec, _, _) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db, datum: Sobota.AddDays(14));

        var (_, chyba) = await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);

        Assert.Equal("Regata se dnes nejede, takže není co ukončit.", chyba);
    }

    // ---- vrácení -------------------------------------------------------------

    [Fact]
    public async Task Vraceni_do_ctvrt_hodiny_vrati_vyrazene_i_okno()
    {
        var (db, konec, _, cas) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db);
        var cekajici = await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Planovana);
        var okno = await OknoAsync(db, zavod, kdo, Ted.AddHours(8));

        await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(DuvodKonceDne.Pocasi), default);
        cas.Ted = Ted.AddMinutes(10);
        var (vraceni, chyba) = await konec.VratAsync(zavod.Id, kdo, default);

        Assert.Null(chyba);
        Assert.True(vraceni!.Vraceno);

        await db.Entry(cekajici).ReloadAsync();
        await db.Entry(okno).ReloadAsync();
        await db.Entry(zavod).ReloadAsync();
        Assert.Equal(StavRozjizdky.Planovana, cekajici.Stav);
        Assert.Equal(StavVysledku.Navrzeno, cekajici.StavVysledku);
        Assert.Equal(Ted.AddHours(8), okno.TvrdyKonec);
        Assert.Null(zavod.KonecDneV);
        Assert.False(zavod.KonecDneRegataKonci);
        Assert.Null(zavod.KonecDneVyrazene);
        Assert.Equal(1, await OkolnostiAsync(db, zavod, DruhRozhodnuti.OdvolaniKonceDne));
    }

    [Fact]
    public async Task Po_ctvrt_hodine_se_konec_dne_nevraci()
    {
        var (db, konec, _, cas) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db);

        await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);
        cas.Ted = Ted.AddMinutes(16);
        var (vraceni, chyba) = await konec.VratAsync(zavod.Id, kdo, default);

        Assert.Null(vraceni);
        Assert.Contains("už vrátit nejde", chyba);
        await db.Entry(zavod).ReloadAsync();
        Assert.Equal(Ted, zavod.KonecDneV);
    }

    [Fact]
    public async Task Vratit_neplatny_konec_neni_chyba()
    {
        var (db, konec, _, _) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db);

        var (vraceni, chyba) = await konec.VratAsync(zavod.Id, kdo, default);

        Assert.Null(chyba);
        Assert.False(vraceni!.Vraceno);
    }

    // ---- opravy z kontroly 29. 11. 2026 --------------------------------------------

    [Fact]
    public async Task Pozdne_dorucene_pro_dnesek_po_pulnoci_nic_nezmeni()
    {
        // Sobota bez signálu, fronta doletí v neděli ráno.
        var (db, konec, _, cas) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db, datumKonce: Sobota.AddDays(1));
        var cekajici = await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Planovana);
        cas.Ted = new DateTimeOffset(2027, 5, 16, 6, 30, 0, TimeSpan.Zero); // ne 8:30 v Praze

        var (vysledek, chyba) = await konec.UkonciAsync(zavod.Id, kdo,
            new KonecDneVstup(DuvodKonceDne.NedostatekVetru,
                Okolnosti: new OkolnostiVstup(KdyRozhodl: Ted.AddMinutes(-20))), default);

        Assert.Null(vysledek);
        Assert.Contains("už neplatí", chyba);
        await db.Entry(zavod).ReloadAsync();
        await db.Entry(cekajici).ReloadAsync();
        Assert.Null(zavod.KonecDneV);
        Assert.Equal(StavRozjizdky.Planovana, cekajici.Stav);
    }

    [Fact]
    public async Task Konec_regaty_doruceny_druhy_den_plati_podle_chvile_rozhodnuti()
    {
        var (db, konec, _, cas) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db);
        cas.Ted = new DateTimeOffset(2027, 5, 16, 6, 0, 0, TimeSpan.Zero);

        var (vysledek, chyba) = await konec.UkonciAsync(zavod.Id, kdo,
            new KonecDneVstup(Okolnosti: new OkolnostiVstup(KdyRozhodl: Ted)), default);

        Assert.Null(chyba);
        Assert.True(vysledek!.Konec.RegataKonci);
        Assert.Equal(Ted, vysledek.Konec.V);
    }

    [Fact]
    public async Task Zitrejsi_planovany_start_konec_pro_dnesek_nesmaze()
    {
        var (db, konec, _, _) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db, datumKonce: Sobota.AddDays(1));
        var zitra = new DateTimeOffset(2027, 5, 16, 8, 0, 0, TimeSpan.Zero);
        var zitrejsi = await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Planovana, zitra);

        var (vysledek, chyba) = await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);

        Assert.Null(chyba);
        Assert.Empty(vysledek!.Odlozene);
        await db.Entry(zitrejsi).ReloadAsync();
        Assert.Equal(zitra, zitrejsi.StartV);
    }

    [Fact]
    public async Task Po_konci_dne_projde_jen_planovany_cas_na_dalsi_den()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var dnes = Praha.Den(DateTimeOffset.UtcNow);
        var (zavod, kdo, _) = await RegataAsync(db, datum: dnes, datumKonce: dnes.AddDays(1));
        await sp.GetRequiredService<KonecDneSprava>()
            .UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);

        var zapis = sp.GetRequiredService<ZapisSprava>();
        var (nova, _) = await zapis.PridejRozjizdkuAsync(zavod.Id, default);

        // Dnešní čas by appka sama rozjela procedurou s klaksonem. Půl cesty
        // k půlnoci, ne „za půl hodiny“: kolem půlnoci by test jinak lhal.
        var ted = DateTimeOffset.UtcNow;
        var dnesPozdeji = ted + (Praha.PulnocPo(ted) - ted) / 2;
        Assert.Contains("Pro dnešek je konec", await zapis.StartAsync(nova!, dnesPozdeji, default));
        // Zítřejší projde: konec „pro dnešek“ o půlnoci vyprší.
        Assert.Null(await zapis.StartAsync(nova!, Praha.PulnocPo(DateTimeOffset.UtcNow).AddHours(10), default));
    }

    [Fact]
    public async Task Zrusena_regata_konec_regaty_zapomene()
    {
        var (db, konec, _, cas) = Sluzby();
        var (zavod, kdo, _) = await RegataAsync(db);
        await konec.UkonciAsync(zavod.Id, kdo, new KonecDneVstup(), default);
        await db.Entry(zavod).ReloadAsync();
        Assert.True(zavod.KonecDneRegataKonci);

        Assert.Null(await new KalendarSprava(db, cas).PrepniStavAsync(zavod, StavZavodu.Zruseny, default));

        await db.Entry(zavod).ReloadAsync();
        Assert.Null(zavod.KonecDneV);
        Assert.False(zavod.KonecDneRegataKonci);
    }

    [Fact]
    public async Task Automat_regatu_bez_lodi_v_cili_nezavre()
    {
        var (db, _, _, _) = Sluzby();
        var (zavod, _, ucast) = await RegataAsync(db);
        var vsichniDnf = await RozjizdkaAsync(db, zavod, 1, StavRozjizdky.Dokoncena, Ted.AddHours(-3));
        db.Vysledky.Add(new Vysledek { RozjizdkaId = vsichniDnf.Id, UcastId = ucast, Kod = KodVysledku.Dnf });
        await db.SaveChangesAsync();

        var zavrene = await UzavreniRegat.UzavriAsync(db, Ted.AddDays(3), default);

        Assert.DoesNotContain(zavod.Slug, zavrene);
        await db.Entry(zavod).ReloadAsync();
        Assert.Equal(StavZavodu.Vypsany, zavod.Stav);
    }

    // ---- skutečný čas: start po konci, veřejný detail, práva ---------------------

    [Fact]
    public async Task Po_konci_dne_server_start_nevezme()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var dnes = Praha.Den(DateTimeOffset.UtcNow);
        var (zavod, kdo, _) = await RegataAsync(db, datum: dnes, datumKonce: dnes.AddDays(1));

        var (_, chyba) = await sp.GetRequiredService<KonecDneSprava>()
            .UkonciAsync(zavod.Id, kdo, new KonecDneVstup(DuvodKonceDne.NedostatekVetru), default);
        Assert.Null(chyba);

        // Starší appka o konci neví: ohlásí a spustí proceduru.
        var zapis = sp.GetRequiredService<ZapisSprava>();
        var (nova, _) = await zapis.PridejRozjizdkuAsync(zavod.Id, default);
        var odmitnuti = await zapis.ProceduraAsync(nova!, DruhProcedury.Spustit, DateTimeOffset.UtcNow, default);

        Assert.NotNull(odmitnuti);
        Assert.Contains("Pro dnešek je konec", odmitnuti);
    }

    [Fact]
    public async Task Verejny_detail_vyda_konec_dne()
    {
        string serie, slug;
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var sp = scope.ServiceProvider;
            var db = sp.GetRequiredService<AppDbContext>();
            var dnes = Praha.Den(DateTimeOffset.UtcNow);
            var (zavod, kdo, _) = await RegataAsync(db, datum: dnes, datumKonce: dnes.AddDays(1), verejna: true);
            await sp.GetRequiredService<KonecDneSprava>()
                .UkonciAsync(zavod.Id, kdo, new KonecDneVstup(DuvodKonceDne.NedostatekVetru), default);
            serie = await db.Serie.Where(s => s.Id == zavod.SerieId).Select(s => s.Slug).SingleAsync();
            slug = zavod.Slug;
        }

        var json = await fixture.CreateClient().GetFromJsonAsync<JsonElement>($"/serie/{serie}/zavody/{slug}");

        var konec = json.GetProperty("konecDne");
        Assert.Equal("NedostatekVetru", konec.GetProperty("duvod").GetString());
        Assert.False(konec.GetProperty("regataKonci").GetBoolean());
        Assert.Equal(JsonValueKind.String, konec.GetProperty("platiDo").ValueKind);
    }

    [Fact]
    public async Task Rozhodci_rocniku_bez_role_poradatele_ohlasi_i_zrusi_rozepsanou()
    {
        // Filip, 3. 12. 2026: Miloš startuje skoro celý pohár a roli
        // pořadatele u každé regaty nemá — do té doby dostal u první
        // rozjížďky 403.
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var subjekt = $"milos-{znacka}";
        var email = $"{subjekt}@priklad.cz";
        string serie, slug;

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var sp = scope.ServiceProvider;
            var db = sp.GetRequiredService<AppDbContext>();
            var dnes = Praha.Den(DateTimeOffset.UtcNow);
            var (zavod, _, _) = await RegataAsync(db, datum: dnes);
            await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", email, TimeProvider.System, default);
            await sp.GetRequiredService<OpravneniSprava>()
                .UdelAsync(zavod.SerieId, null, email, Role.Rozhodci, default);
            serie = await db.Serie.Where(x => x.Id == zavod.SerieId).Select(x => x.Slug).SingleAsync();
            slug = zavod.Slug;
        }

        var klient = fixture.KlientJako(subjekt, email: email);
        var ohlaseni = await klient.PostAsJsonAsync(
            $"/sprava/serie/{serie}/vysledky/{slug}/rozjizdky", new { doSerie = true });
        Assert.Equal(HttpStatusCode.Created, ohlaseni.StatusCode);
        var cislo = (await ohlaseni.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("cislo").GetInt32();

        var zruseni = await klient.PostAsJsonAsync(
            $"/sprava/serie/{serie}/vysledky/{slug}/rozjizdky/{cislo}/stav",
            new { stav = "Eliminovano", duvod = "Počasí" });
        Assert.Equal(HttpStatusCode.OK, zruseni.StatusCode);

        // Přehled to musí nabídnout taky, jinak web tlačítko schová.
        var prehled = await klient.GetFromJsonAsync<JsonElement>($"/sprava/serie/{serie}/vysledky/{slug}");
        Assert.True(prehled.GetProperty("smiPridatRozjizdku").GetBoolean());
    }

    [Fact]
    public async Task Rozhodci_rocniku_bez_role_poradatele_vrati_opraveny_zapis_z_revize()
    {
        // Konzilium nad uznáním výsledků, 4. 12. 2026: rozhodčí rozjížďku
        // k revizi vrátí a zápis opraví, jenže krok KRevizi → Navrzeno
        // patřil jen pořadateli — oprava po protestu uvízla v revizi.
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var subjekt = $"revize-{znacka}";
        var email = $"{subjekt}@priklad.cz";
        string serie, slug;
        int zavodId;

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var sp = scope.ServiceProvider;
            var db = sp.GetRequiredService<AppDbContext>();
            var dnes = Praha.Den(DateTimeOffset.UtcNow);
            var (zavod, _, _) = await RegataAsync(db, datum: dnes);
            await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", email, TimeProvider.System, default);
            await sp.GetRequiredService<OpravneniSprava>()
                .UdelAsync(zavod.SerieId, null, email, Role.Rozhodci, default);
            serie = await db.Serie.Where(x => x.Id == zavod.SerieId).Select(x => x.Slug).SingleAsync();
            slug = zavod.Slug;
            zavodId = zavod.Id;
        }

        var klient = fixture.KlientJako(subjekt, email: email);
        var ohlaseni = await klient.PostAsJsonAsync(
            $"/sprava/serie/{serie}/vysledky/{slug}/rozjizdky", new { doSerie = true });
        Assert.Equal(HttpStatusCode.Created, ohlaseni.StatusCode);
        var cislo = (await ohlaseni.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("cislo").GetInt32();

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var r = await db.Rozjizdky.SingleAsync(x => x.ZavodId == zavodId && x.Cislo == cislo);
            r.StavVysledku = StavVysledku.KRevizi;
            r.DuvodRevize = "Rozhodnutí protestu";
            await db.SaveChangesAsync();
        }

        // Přehled to musí nabídnout, jinak web tlačítko schová.
        var prehled = await klient.GetFromJsonAsync<JsonElement>($"/sprava/serie/{serie}/vysledky/{slug}");
        var radek = prehled.GetProperty("rozjizdky").EnumerateArray()
            .Single(x => x.GetProperty("cislo").GetInt32() == cislo);
        Assert.Contains(radek.GetProperty("mozneStavy").EnumerateArray(), x => x.GetString() == "Navrzeno");

        var navrat = await klient.PostAsJsonAsync(
            $"/sprava/serie/{serie}/vysledky/{slug}/rozjizdky/{cislo}/stav", new { stav = "Navrzeno" });
        Assert.Equal(HttpStatusCode.OK, navrat.StatusCode);
    }

    [Theory]
    [InlineData("rozhodci", HttpStatusCode.OK)]
    [InlineData("poradatel", HttpStatusCode.OK)]
    [InlineData("poradatel-jine", HttpStatusCode.Forbidden)]
    [InlineData("bez-role", HttpStatusCode.Forbidden)]
    public async Task Ukoncit_den_smi_poradatel_a_rozhodci(string kdo, HttpStatusCode cekam)
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var subjekt = $"konec-{kdo}-{znacka}";
        var email = $"{subjekt}@priklad.cz";
        string serie, slug;

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var sp = scope.ServiceProvider;
            var db = sp.GetRequiredService<AppDbContext>();
            var dnes = Praha.Den(DateTimeOffset.UtcNow);
            var (zavod, _, _) = await RegataAsync(db, datum: dnes, datumKonce: dnes.AddDays(1));
            var jina = new Zavod
            {
                SerieId = zavod.SerieId, Slug = $"jina-{znacka}", Nazev = "Jiná regata",
                Datum = dnes, Stav = StavZavodu.Vypsany,
            };
            db.Zavody.Add(jina);
            await db.SaveChangesAsync();

            await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", email, TimeProvider.System, default);

            var opravneni = sp.GetRequiredService<OpravneniSprava>();
            if (kdo == "rozhodci") await opravneni.UdelAsync(zavod.SerieId, null, email, Role.Rozhodci, default);
            if (kdo == "poradatel") await opravneni.UdelAsync(zavod.SerieId, zavod.Id, email, Role.Organizator, default);
            if (kdo == "poradatel-jine") await opravneni.UdelAsync(zavod.SerieId, jina.Id, email, Role.Organizator, default);

            serie = await db.Serie.Where(s => s.Id == zavod.SerieId).Select(s => s.Slug).SingleAsync();
            slug = zavod.Slug;
        }

        var klient = fixture.KlientJako(subjekt, email: email);
        var odpoved = await klient.PostAsJsonAsync(
            $"/sprava/serie/{serie}/vysledky/{slug}/konec-dne", new { duvod = "Pocasi" });

        Assert.Equal(cekam, odpoved.StatusCode);
    }
}
