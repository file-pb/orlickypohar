using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Boje;
using OrlickyPohar.Api.Features.Bodovani;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Loď v zápisu rozjížďky: všechny přihlášky ročníku, i ty bez výsledku.
/// <para>
/// <b>Nabízí se celý ročník, ne jen lodě s účastí.</b> Účast dnes přináší
/// jen import, takže na nové zastávce by formulář byl prázdný. Loď, která
/// dostane výsledek, tím přijela — účast se jí založí při uložení.
/// </para>
/// </summary>
public record ZapisLodDto(
    int PrihlaskaId,
    string Lod,
    string? CisloPlachty,
    string Kategorie,
    int? PoradiVCili,
    KodVysledku? Kod,
    int? CasSekundy,
    DateTimeOffset? DojezdV = null,
    // Cílová obrazovka, krok 2 (22. 9. 2026): lodě na regatě jsou tlačítka,
    // zbytek ročníku stranou; na tlačítku stojí domluvený poznávací znak.
    bool NaRegate = false,
    string? PoznavaciZnak = null,
    // Řádek změnilo rozhodnutí protestu (7. 12. 2026). Zápis u lodi ukáže
    // kladívko, aby oprava rukou nepřepsala rozhodnutí komise naslepo.
    // `null` místo `false`, ať starší klienti a ukázková data appky pole
    // nemusí nést.
    bool? PoProtestu = null);

/// <summary>
/// Zápis jedné rozjížďky. <c>ProcNelze</c> říká, proč je jen ke čtení —
/// obrazovka tu větu ukáže místo tlačítka, které by skončilo chybou.
/// </summary>
public record ZapisRozjizdkyDto(
    string Serie,
    string SerieNazev,
    string Zavod,
    string ZavodNazev,
    StavZavodu StavZavodu,
    int Cislo,
    StavVysledku StavVysledku,
    string? DuvodRevize,
    bool SmiZapisovat,
    string? ProcNelze,
    IReadOnlyList<ZapisLodDto> Lode,
    // Od 22. 9. 2026 pro cílovou obrazovku: kdy se odstartovalo a jestli
    // rozjížďka jde do poháru. Aditivně, starší klienti je nečtou.
    DateTimeOffset? StartV = null,
    bool DoSerie = true,
    // Fotka papírového zápisu (krok 3, 22. 9. 2026). Doklad k číslům,
    // veřejné čtení ji nevydává. `SmiPapir` je jen o roli: pořadatel ji
    // smí přiložit i k podepsanému zápisu, protože do čísel nesahá.
    Fotky.ObrazekDto? Papir = null,
    bool SmiPapir = false,
    // Kolik zapisovatelů už rozjížďku uložilo (krok 4). Víc než jeden
    // znamená, že je co porovnávat.
    int PocetNavrhu = 0,
    // Podoba sady, ze které klient vychází. Posílá ji zpátky při uložení
    // a server tím pozná, že mezitím někdo jiný uložil něco novějšího.
    int Revize = 0,
    // Kdy se zastavila časomíra (20. 10. 2026). `null` znamená, že běží —
    // obrazovka podle toho počítá čas, nebo ukazuje ten naměřený.
    DateTimeOffset? KonecV = null,
    // Stav rozjížďky. Cílová obrazovka ho potřebuje, aby mohla říct
    // „dojeto" a nenabízet zastavení tomu, co se nejede.
    StavRozjizdky Stav = StavRozjizdky.Planovana,
    // Startovní procedura (28. 10. 2026, nálezy R5 a R12). Délka je
    // parametr regaty — pětka v ZPJ 26 má hvězdičku — a obrazovka ji
    // potřebuje, aby řekla, za jak dlouho se bude startovat.
    int DelkaProceduryMin = Procedura.DelkaVychozi,
    // Kolikrát se start opakoval po všeobecném odvolání (ZPJ 29.2).
    // Dřív po předchozím pokusu nezbylo nic.
    int OpakovanychStartu = 0,
    // Velitelský čas (28. 10. 2026, nález R19). Kdo velí startu téhle
    // regaty a jestli to je ten, kdo se ptá — obrazovka podle toho
    // nabídne „přebírám velení", a telefon se na to ptá při každém
    // připojení, aby se o ztrátě velení dozvěděl.
    string? Velitel = null,
    bool VeliS = false,
    // Kdy byl vyvěšen první opakovač, pokud ještě visí (8. 11. 2026).
    // Dokud visí, nový čas startu neexistuje — běží od svěšení, ne od
    // odvolání. Aditivně, starší klienti ho nečtou.
    DateTimeOffset? OpakovacOd = null);

/// <summary>Jeden řádek snímku i s tím, co o lodi ví ročník.</summary>
public record NavrhRadekDto(
    int PrihlaskaId, string Lod, string Kategorie, int? PoradiVCili, KodVysledku? Kod);

/// <summary>
/// Snímek zápisu jednoho zapisovatele k porovnání. <c>Muj</c> říká, jestli
/// je ten, kdo se dívá, jeho autorem — na vodě jsou telefony dva a první
/// otázka je „který je můj".
/// </summary>
public record NavrhDto(
    Guid UzivatelId, string Kdo, DateTimeOffset ZapsanoV, bool Muj,
    IReadOnlyList<NavrhRadekDto> Radky,
    /// <summary>
    /// Přečetl ta čísla stroj z fotky papíru? Rozhodčí musí vědět, které
    /// verzi věřit míň: ruční zápis je svědectví, tohle je odhad.
    /// </summary>
    bool ZPapiru = false,
    /// <summary>Řádky z papíru, které se nepodařilo spárovat s lodí.</summary>
    IReadOnlyList<string>? Neprecteno = null);

/// <summary>
/// Co stroj přečetl z fotky papírového zápisu.
/// <para>
/// <c>Neprecteno</c> nese řádky, které se nepodařilo spárovat s lodí —
/// drží se u snímku, aby bylo při potvrzování vidět, že fotka nesla víc,
/// než co je v tabulce. Mlčet o nich by znamenalo tvrdit, že se přečetlo
/// všechno.
/// </para>
/// </summary>
public record SnimekZPapiruVstup(
    IReadOnlyList<ZapisRadekVstup> Radky, IReadOnlyList<string>? Neprecteno);

/// <summary>Snímky rozjížďky, od nejnovějšího.</summary>
public record NavrhyDto(
    string Zavod, string ZavodNazev, int Cislo, IReadOnlyList<NavrhDto> Navrhy,
    /// <summary>
    /// Návrhy pomocníků ze startu (ST10-4): blok Start v porovnání. Snímek,
    /// který nese jen start, mezi <c>Navrhy</c> není — prázdný zápis cíle
    /// by se dal „použít" a smazal by výsledky.
    /// </summary>
    IReadOnlyList<NavrhStartuDto>? Start = null);

/// <summary>
/// Celá sada výsledků rozjížďky. Loď, která v ní není, výsledek nemá.
/// <para>
/// <c>Revize</c> je podoba sady, ze které klient vycházel. <b>Bez ní se
/// neukládá</b>: uložení maže, co v sadě není, takže sada odeslaná naslepo
/// umí smazat opravu, o které klient nevěděl.
/// </para>
/// </summary>
/// <summary>Rozhodnutí komise u jedné lodi: kód a nepovinně pravidlo.</summary>
/// <summary>
/// Rozhodnutí u jedné lodi. <b>Kód prázdný = zproštěna viny</b> podle
/// ZPJ 43.1(a) (R13; Filip 11. 12. 2026): loď, kterou porušení jiné lodi
/// donutilo porušit pravidlo, se netrestá — trestný kód (DSQ, DNE, ZFP)
/// z rozjížďky zmizí a pořadí zůstane. Do 12. 12. 2026 byl kód povinný.
/// </summary>
public record ProtestLodVstup(int PrihlaskaId, KodVysledku? Kod, string? Pravidlo = null);

/// <summary>Rozhodnutí protestu pro jednu rozjížďku, jedna i víc lodí.</summary>
public record ProtestVstup(IReadOnlyList<ProtestLodVstup> Lode, int? Revize = null);

public record ZapisVstup(
    IReadOnlyList<ZapisRadekVstup> Radky,
    int? Revize = null,
    // Kde byl rozhodčí, když dojezd zapsal. Appka to nezobrazuje; doloží
    // to zápis, který někdo později zpochybní — a poloha lodi se k tomu
    // dohledá z její trasy podle času.
    Spolecne.OkolnostiVstup? Okolnosti = null);

/// <summary>
/// Jak dopadlo uložení sady. <c>Konflikt</c> znamená, že se mezitím uložilo
/// něco novějšího — klient si svou sadu musí nechat a nabídnout porovnání,
/// ne ji zahodit. Jestli to byl někdo jiný, nebo tentýž účet z druhého
/// telefonu, rozhoduje text chyby, ne tenhle příznak.
/// </summary>
public record VysledekUlozeni(string? Chyba, bool Konflikt = false)
{
    // Pojmenovaný argument schválně: `new(null)` se u recordu rozhodne pro
    // kopírovací konstruktor `VysledekUlozeni(VysledekUlozeni)` a spadne na
    // NullReferenceException při inicializaci typu. Překladač to nehlásí
    // a projeví se to až za běhu.
    public static readonly VysledekUlozeni Ulozeno = new(Chyba: null);
}

/// <summary>
/// Čtení a uložení výsledků rozjížďky a přidání další rozjížďky.
/// <para>
/// Pravidla leží v <see cref="Zapis"/>, kdo smí, v <c>Rozsahy</c>. Tady je
/// jen to, co potřebuje databázi: kdo je v ročníku přihlášený a co už je
/// zapsané.
/// </para>
/// <para>
/// <b>Rozjížďka předaná do zápisových metod musí pocházet z téhož
/// požadavku</b> — stejně jako u <see cref="VysledkySprava"/>.
/// </para>
/// </summary>
public class ZapisSprava(
    AppDbContext db, Fotky.IUloziste uloziste, TimeProvider cas,
    Upozorneni.UpozorneniSprava upozorneni, Upozorneni.Pobidka pobidka, VeleniSprava veleni)
{
    private const string NeniPoradatel =
        "Výsledky zapisuje pořadatel regaty a rozhodčí ročníku.";

    public async Task<ZapisRozjizdkyDto> NactiAsync(
        Rozjizdka rozjizdka, bool poradatel, CancellationToken ct,
        /// <summary>Kdo se dívá — kvůli tomu, jestli velí (nález R19).</summary>
        Guid? kdo = null,
        /// <summary>Rozhodčí ročníku — opraví i podepsanou rozjížďku (<see cref="Zapis.RozhodciOpravuje"/>).</summary>
        bool rozhodci = false)
    {
        var zavod = await db.Zavody
            .Where(z => z.Id == rozjizdka.ZavodId)
            .Select(z => new { z.Slug, z.Nazev, z.Stav, z.SerieId, Serie = z.Serie!.Slug,
                               SerieNazev = z.Serie.Nazev, z.DelkaProceduryMin })
            .FirstAsync(ct);

        var prihlasky = await db.Prihlasky
            .Where(p => p.SerieId == zavod.SerieId)
            .Select(p => new
            {
                p.Id, p.Lod!.Nazev, p.Lod.CisloPlachty,
                Kategorie = p.Kategorie!.Nazev, KategoriePoradi = p.Kategorie.Poradi,
            })
            .ToListAsync(ct);

        var vysledky = await db.Vysledky
            .Where(v => v.RozjizdkaId == rozjizdka.Id)
            .Select(v => new { v.Ucast!.PrihlaskaId, v.PoradiVCili, v.Kod, v.NamerenyCas, v.DojezdV, v.ProtestZapsanoV })
            .ToDictionaryAsync(v => v.PrihlaskaId, ct);

        var ucasti = await db.Ucasti
            .Where(u => u.ZavodId == rozjizdka.ZavodId)
            .Select(u => new { u.PrihlaskaId, u.Stav, u.PoznavaciZnak })
            .ToDictionaryAsync(u => u.PrihlaskaId, ct);

        var pocetNavrhu = await db.ZapisyNavrhu.CountAsync(n => n.RozjizdkaId == rozjizdka.Id, ct);

        var papir = rozjizdka.FotkaId is { } fotkaId
            ? await db.Fotky.FirstOrDefaultAsync(f => f.Id == fotkaId, ct)
            : null;

        var procNelze = poradatel
            ? Zapis.ProcNejdePrepsat(zavod.Stav, rozjizdka.StavVysledku, rozhodci)
            : NeniPoradatel;

        // Po kategoriích jako výsledková tabulka, uvnitř podle jména: zápis
        // se opisuje z papíru z cíle a loď se hledá očima podle názvu.
        var lode = prihlasky
            .OrderBy(p => p.KategoriePoradi)
            .ThenBy(p => p.Nazev, Jmena.Cesky)
            .Select(p =>
            {
                var v = vysledky.GetValueOrDefault(p.Id);
                var u = ucasti.GetValueOrDefault(p.Id);
                return new ZapisLodDto(
                    p.Id, p.Nazev, p.CisloPlachty, p.Kategorie,
                    v?.PoradiVCili, v?.Kod,
                    v?.NamerenyCas is { } cas ? (int)cas.TotalSeconds : null,
                    v?.DojezdV,
                    u is not null && Zapis.NaRegate(u.Stav),
                    u?.PoznavaciZnak,
                    PoProtestu: v?.ProtestZapsanoV is not null ? true : null);
            })
            .ToList();

        // Kdo velí startu téhle regaty (nález R19, 28. 10. 2026). Jedno
        // čtení navíc na obrazovku, která se otevírá jednou za rozjížďku.
        var velitel = await db.Velitele
            .Where(v => v.ZavodId == rozjizdka.ZavodId && v.DoV == null)
            .OrderByDescending(v => v.OdV)
            .Select(v => new
            {
                Id = v.UzivatelId,
                Jmeno = db.Uzivatele.Where(u => u.Id == v.UzivatelId)
                    .Select(u => u.Zobrazovane).FirstOrDefault(),
            })
            .FirstOrDefaultAsync(ct);

        return new ZapisRozjizdkyDto(
            zavod.Serie, zavod.SerieNazev, zavod.Slug, zavod.Nazev, zavod.Stav,
            rozjizdka.Cislo, rozjizdka.StavVysledku, rozjizdka.DuvodRevize,
            procNelze is null, procNelze, lode, rozjizdka.StartV, rozjizdka.DoSerie,
            Fotky.Nahravani.Dto(papir, uloziste.VerejnaAdresa), poradatel, pocetNavrhu,
            rozjizdka.Revize, rozjizdka.KonecV, rozjizdka.Stav,
            zavod.DelkaProceduryMin, rozjizdka.OpakovanychStartu,
            velitel?.Jmeno, velitel is not null && kdo is { } ja && velitel.Id == ja,
            rozjizdka.OpakovacOd);
    }

    /// <summary>
    /// Uloží celou sadu výsledků rozjížďky. Vrací text chyby, nebo <c>null</c>.
    /// <para>
    /// <b>Jedno uložení, celé, nebo nic.</b> Nové účasti i výsledky jdou
    /// jedním <c>SaveChanges</c>, takže se nestane, že loď přijela a výsledek
    /// jí chybí.
    /// </para>
    /// <para>
    /// <b>Čas se nepřepisuje, když ho zápis nenese.</b> Formulář z papíru ho
    /// nemá a výsledek z importu ho nést může — prázdná hodnota z obrazovky
    /// by ho tiše smazala. Cílová obrazovka ho posílá (<c>DojezdV</c>) a ten
    /// se uloží i s naměřeným časem od startu.
    /// </para>
    /// <para>
    /// <b>Účast se nemaže</b>, ani když loď v téhle rozjížďce výsledek
    /// ztratí: v jiné rozjížďce téže zastávky ho mít může a posádka
    /// z importu by se ztratila s ní.
    /// </para>
    /// </summary>
    public async Task<VysledekUlozeni> UlozAsync(
        Rozjizdka rozjizdka, IReadOnlyList<ZapisRadekVstup> radky, CancellationToken ct,
        Guid? kdo = null, int? revize = null, bool rozhodci = false,
        IReadOnlyDictionary<int, string?>? protest = null)
    {
        await using var transakce = await db.Database.BeginTransactionAsync(ct);

        // Zámek řádku rozjížďky, ne jen porovnání čísla: dvě uložení ve
        // stejnou chvíli by si obě přečetla tutéž revizi, obě by prošla
        // a druhé by přepsalo první, aniž by to kdo poznal. <b>Nejdřív
        // regata, potom rozjížďky</b> (ZamekRegaty) — uznání zamyká v témž
        // pořadí a obráceně by se ty dvě cesty zablokovaly.
        await ZamekRegaty.ZamkniAsync(db, rozjizdka.ZavodId, ct);
        await db.Entry(rozjizdka).ReloadAsync(ct);

        var zavod = await db.Zavody.FirstAsync(z => z.Id == rozjizdka.ZavodId, ct);
        await db.Entry(zavod).ReloadAsync(ct);

        // Uznaná regata je zmrazená (ZAVER, bod 4). Cílovka na 400 přestane
        // posílat, takže pozdní telefon nepřepíše uznanou sadu.
        if (Uznani.ProcNejdeUkon(UkonNadRegatou.ZapisSady, zavod.VysledkyUznanoV is not null) is { } uznana)
            return new VysledekUlozeni(uznana);

        if (Zapis.ProcNejdePrepsat(zavod.Stav, rozjizdka.StavVysledku, rozhodci) is { } zamceno)
            return new VysledekUlozeni(zamceno);

        // Oprava podepsané rozjížďky rozhodčím: podpis se níž zruší.
        var rusiPodpis = !Zapis.Otevreny(rozjizdka.StavVysledku);

        // Sada bez revize se neukládá. Není to „tak tedy bez kontroly":
        // uložení maže lodě, které v sadě nejsou, takže sada odeslaná
        // naslepo umí smazat opravu, o které klient nevěděl. Konfliktem je
        // jen nesoulad — chybějící revize je starý klient, ne souběh.
        if (Zapis.ProcNejdeUlozitRevizi(revize, rozjizdka.Revize) is { } stara)
        {
            // „Uložil někdo jiný" je tvrzení, které samo porovnání čísel
            // neunese: u vody bývá jeden účet na dvou telefonech (zkouška
            // ovládání C7). Autora poslední revize dohledáme ze snímků —
            // a jen při konfliktu, na každé uložení by to byl dotaz za nic.
            Guid? posledni = null;
            if (revize is not null && kdo is not null)
                posledni = await db.ZapisyNavrhu
                    .Where(n => n.RozjizdkaId == rozjizdka.Id)
                    .OrderByDescending(n => n.ZapsanoV)
                    .Select(n => (Guid?)n.UzivatelId)
                    .FirstOrDefaultAsync(ct);

            return new VysledekUlozeni(
                posledni == kdo && posledni is not null ? Zapis.RevizeNesediTentyzUcet : stara,
                Konflikt: revize is not null);
        }

        var prihlasky = await db.Prihlasky
            .Where(p => p.SerieId == zavod.SerieId)
            .Select(p => new { p.Id, p.Lod!.Nazev, Kategorie = p.Kategorie!.Nazev })
            .ToDictionaryAsync(p => p.Id, ct);

        var zapis = new List<ZapisRadek>();
        foreach (var r in radky)
        {
            // Přihláška z cizího ročníku by se jinak zapsala do téhle
            // zastávky — a rozsah by tím přestal cokoliv znamenat.
            if (!prihlasky.TryGetValue(r.PrihlaskaId, out var p))
                return new VysledekUlozeni($"Přihláška {r.PrihlaskaId} do ročníku nepatří.");

            zapis.Add(new ZapisRadek(r, p.Nazev, p.Kategorie));
        }

        if (Zapis.ProcNejdeUlozit(zapis) is { } chyba) return new VysledekUlozeni(chyba);

        var ucasti = await db.Ucasti
            .Where(u => u.ZavodId == zavod.Id)
            .ToDictionaryAsync(u => u.PrihlaskaId, ct);

        var existujici = await db.Vysledky
            .Where(v => v.RozjizdkaId == rozjizdka.Id)
            .Include(v => v.Ucast)
            .ToDictionaryAsync(v => v.Ucast!.PrihlaskaId, ct);

        var zmenyKodu = new List<(int PrihlaskaId, KodVysledku? Ze, KodVysledku? Na)>();
        foreach (var r in zapis.Where(r => r.MaVysledek))
        {
            if (!ucasti.TryGetValue(r.Vstup.PrihlaskaId, out var ucast))
            {
                ucast = new Ucast { ZavodId = zavod.Id, PrihlaskaId = r.Vstup.PrihlaskaId };
                db.Ucasti.Add(ucast);
                ucasti[r.Vstup.PrihlaskaId] = ucast;
            }

            // Loď s výsledkem přijela — i když ji pořadatel předtím jen
            // přihlásil, nebo omylem zrušil. Vyloučená zůstává vyloučená:
            // výsledky má, ale o jejím stavu rozhodl rozhodčí.
            if (ucast.Stav != StavUcasti.Vyloucena) ucast.Stav = StavUcasti.Potvrzena;

            if (!existujici.TryGetValue(r.Vstup.PrihlaskaId, out var vysledek))
            {
                vysledek = new Vysledek { RozjizdkaId = rozjizdka.Id, Ucast = ucast };
                db.Vysledky.Add(vysledek);
            }

            vysledek.PoradiVCili = r.Vstup.PoradiVCili;
            // Kdo loď vyloučil: změna kódu (DSQ, OCS…) jde do záznamu.
            if (vysledek.Kod != r.Vstup.Kod)
                zmenyKodu.Add((r.Vstup.PrihlaskaId, vysledek.Kod, r.Vstup.Kod));
            vysledek.Kod = r.Vstup.Kod;

            // Rozhodnutí protestu se zapisuje touž cestou jako oprava, jen
            // si řádek pamatuje, odkud změna přišla.
            if (protest is not null && protest.TryGetValue(r.Vstup.PrihlaskaId, out var pravidlo))
            {
                vysledek.ProtestZapsanoV = cas.GetUtcNow();
                vysledek.ProtestPravidlo = string.IsNullOrWhiteSpace(pravidlo) ? null : pravidlo.Trim();
            }

            if (r.Vstup.DojezdV is { } dojezd)
            {
                // Do UTC: Npgsql jiný posun do `timestamp with time zone`
                // nepřijme a padlo by to až při zápisu.
                vysledek.DojezdV = dojezd.ToUniversalTime();
                vysledek.NamerenyCas = Zapis.NamerenyCas(rozjizdka.StartV, dojezd);
            }
        }

        // Co v zápisu s výsledkem není, výsledek nemá. Bez toho by se omylem
        // zapsaný řádek nedal odstranit jinak než ručně v databázi.
        var sVysledkem = zapis.Where(r => r.MaVysledek).Select(r => r.Vstup.PrihlaskaId).ToHashSet();
        db.Vysledky.RemoveRange(existujici.Where(x => !sVysledkem.Contains(x.Key)).Select(x => x.Value));

        if (zmenyKodu.Count > 0)
        {
            var ids = zmenyKodu.Select(z => z.PrihlaskaId).ToList();
            var lode = await db.Prihlasky.Where(p => ids.Contains(p.Id))
                .Select(p => new { p.Id, p.Lod!.Nazev })
                .ToDictionaryAsync(p => p.Id, p => p.Nazev, ct);
            foreach (var (prihlaskaId, ze, na) in zmenyKodu)
                Sprava.Zaznamy.Pridej(db, cas, kdo, Sprava.PredmetZaznamu.Rozjizdka, rozjizdka.Id, "kod",
                    ze?.ToString(), na?.ToString(),
                    lode.GetValueOrDefault(prihlaskaId) + (protest is not null ? " (rozhodnutí protestu)" : ""));
        }

        if (kdo is { } zapisovatel) await SnimekAsync(rozjizdka.Id, zapisovatel, radky, ct);

        rozjizdka.Stav = Zapis.StavPoZapisu(
            rozjizdka.Stav,
            Zapis.Odstartovala(rozjizdka.StartV, cas.GetUtcNow()),
            ucasti.Values.Select(u => (u.Stav, sVysledkem.Contains(u.PrihlaskaId))),
            rozjizdka.KonecV is not null);

        // <b>Podpis neplatí pro změněná čísla</b> (Zapis.RozhodciOpravuje):
        // rozjížďka se vrací do návrhu a podepíše ji znovu uznání regaty.
        if (rusiPodpis) rozjizdka.StavVysledku = StavVysledku.Navrzeno;

        // Nová podoba sady. Klient, který vyšel ze staré, už neprojde.
        rozjizdka.Revize++;
        Uznani.Vyves(rozjizdka, cas.GetUtcNow());

        await db.SaveChangesAsync(ct);
        await transakce.CommitAsync(ct);
        return VysledekUlozeni.Ulozeno;
    }

    /// <summary>
    /// Zapíše rozhodnutí protestu u jedné nebo víc lodí (ZAVER uznání, bod 3).
    /// <para>
    /// Není to druhá cesta k výsledkům: ze současného zápisu se složí nová
    /// sada, u vybraných lodí s kódem místo pořadí, a uloží se přes
    /// <see cref="UlozAsync"/>. Platí tak stejné hlídání revize, uznání
    /// i podpisu jako u ruční opravy — a oprava podepsané rozjížďky ji
    /// vrátí do návrhu, ze kterého ji zamkne uznání.
    /// </para>
    /// </summary>
    public async Task<VysledekUlozeni> ProtestAsync(
        Rozjizdka rozjizdka, IReadOnlyList<ProtestLodVstup> lode, int? revize, Guid? kdo,
        CancellationToken ct)
    {
        if (Protesty.ProcNejdeRozhodnuti(rozjizdka.Stav, lode) is { } chyba)
            return new VysledekUlozeni(chyba);

        var zapis = await NactiAsync(rozjizdka, poradatel: true, ct, rozhodci: true);
        var rozhodnuti = lode.ToDictionary(l => l.PrihlaskaId);

        if (lode.FirstOrDefault(l => zapis.Lode.All(z => z.PrihlaskaId != l.PrihlaskaId)) is { } cizi)
            return new VysledekUlozeni($"Přihláška {cizi.PrihlaskaId} do ročníku nepatří.");

        // Zproštění (43.1(a)) bere jen trestný kód; pořadí, které kód
        // nahradil, se z ničeho nevrátí — to musí rozhodčí zapsat v zápisu.
        if (lode.Where(l => l.Kod is null)
                .Select(l => zapis.Lode.First(z => z.PrihlaskaId == l.PrihlaskaId))
                .FirstOrDefault(z => z.PoradiVCili is null && (z.Kod is null || Protesty.JeTrest(z.Kod.Value)))
            is { } bezPoradi)
            return new VysledekUlozeni(
                $"{bezPoradi.Lod} nemá pořadí v cíli — trest ho nahradil. Zapiš jí pořadí v zápisu výsledků, "
                + "pak ji zbav viny.");

        var radky = zapis.Lode
            .Where(z => z.PoradiVCili is not null || z.Kod is not null || rozhodnuti.ContainsKey(z.PrihlaskaId))
            .Select(z => rozhodnuti.TryGetValue(z.PrihlaskaId, out var r)
                ? r.Kod is { } kod
                    // ZFP se k pořadí přičítá (ZPJ 44.3(c)), ostatní kódy ho nahrazují.
                    ? new ZapisRadekVstup(z.PrihlaskaId, kod == KodVysledku.Zfp ? z.PoradiVCili : null, kod, z.DojezdV)
                    : new ZapisRadekVstup(z.PrihlaskaId, z.PoradiVCili,
                        z.Kod is { } stary && Protesty.JeTrest(stary) ? null : z.Kod, z.DojezdV)
                : new ZapisRadekVstup(z.PrihlaskaId, z.PoradiVCili, z.Kod, z.DojezdV))
            .ToList();

        return await UlozAsync(
            rozjizdka, radky, ct, kdo, revize, rozhodci: true,
            protest: lode.ToDictionary(l => l.PrihlaskaId,
                l => l.Pravidlo ?? (l.Kod is null ? Protesty.Zprosteni : null)));
    }

    /// <summary>
    /// Snímky zápisu k porovnání. Prázdné, dokud nikdo neuložil.
    /// </summary>
    public async Task<NavrhyDto> NavrhyAsync(Rozjizdka rozjizdka, Guid? kdo, CancellationToken ct)
    {
        var zavod = await db.Zavody
            .Where(z => z.Id == rozjizdka.ZavodId)
            .Select(z => new { z.Slug, z.Nazev, z.SerieId })
            .FirstAsync(ct);

        var lode = await db.Prihlasky
            .Where(p => p.SerieId == zavod.SerieId)
            .Select(p => new { p.Id, p.Lod!.Nazev, Kategorie = p.Kategorie!.Nazev })
            .ToDictionaryAsync(p => p.Id, ct);

        // Bez sledování: projekce bere řádky snímku (vlastněná kolekce)
        // bez jejich vlastníka a sledovaný dotaz to nedovolí.
        var navrhy = await db.ZapisyNavrhu
            .AsNoTracking()
            .Where(n => n.RozjizdkaId == rozjizdka.Id)
            .OrderByDescending(n => n.ZapsanoV)
            .Select(n => new {
                n.UzivatelId, Kdo = n.Uzivatel!.Zobrazovane, n.ZapsanoV, n.Radky,
                n.ZPapiru, n.Neprecteno, n.Start,
            })
            .ToListAsync(ct);

        // Snímek pomocníka, který zapisoval jen na startu (ST10), cíl nemá.
        navrhy = [.. navrhy.Where(n => n.Radky.Count > 0 || n.Start.Count == 0)];
        var start = await NavrhyStartuSprava.SeznamAsync(db, rozjizdka, kdo, ct);

        return new NavrhyDto(zavod.Slug, zavod.Nazev, rozjizdka.Cislo,
        [
            .. navrhy.Select(n => new NavrhDto(
                n.UzivatelId, n.Kdo, n.ZapsanoV,
                // Snímek z papíru patří tomu, kdo ho vložil, ale „můj"
                // v porovnání znamená „tohle jsem zapsal já" — a to o něm
                // neplatí ani pro vkladatele.
                !n.ZPapiru && n.UzivatelId == kdo,
                [
                    .. n.Radky
                        .OrderBy(r => r.PoradiVCili ?? int.MaxValue)
                        .Select(r => new NavrhRadekDto(
                            r.PrihlaskaId,
                            lode.GetValueOrDefault(r.PrihlaskaId)?.Nazev ?? "neznámá loď",
                            lode.GetValueOrDefault(r.PrihlaskaId)?.Kategorie ?? "",
                            r.PoradiVCili, r.Kod)),
                ],
                n.ZPapiru,
                n.Neprecteno)),
        ], start);
    }

    /// <summary>
    /// Přepíše výsledky rozjížďky snímkem jednoho zapisovatele. Vrací text
    /// chyby, <c>null</c> když se povedlo, a <c>NenalezenNavrh</c>, když
    /// takový snímek není.
    /// </summary>
    public async Task<(bool Nenalezen, string? Chyba)> PouzijNavrhAsync(
        Rozjizdka rozjizdka, Guid autor, Guid? kdo, CancellationToken ct)
    {
        // Snímek se bere z databáze, takže vychází z právě platné revize —
        // kontrola by tu neměla co hlídat a jen by úkon rozbila.
        var navrh = await db.ZapisyNavrhu
            .FirstOrDefaultAsync(n => n.RozjizdkaId == rozjizdka.Id && n.UzivatelId == autor, ct);

        if (navrh is null) return (true, null);

        // Snímek jen se startem (ST10) zápis cíle nenese; „použít" by smazal
        // výsledky. Porovnání ho nenabízí, tohle je pojistka.
        if (navrh.Radky.Count == 0 && navrh.Start.Count > 0) return (true, null);

        var radky = navrh.Radky
            .Select(r => new ZapisRadekVstup(r.PrihlaskaId, r.PoradiVCili, r.Kod, r.DojezdV))
            .ToList();

        return (false, (await UlozAsync(rozjizdka, radky, ct, kdo, rozjizdka.Revize)).Chyba);
    }

    /// <summary>
    /// Uloží snímek přečtený z fotky papíru. <b>Výsledky rozjížďky nemění.</b>
    /// <para>
    /// <b>Třetí zapisovatel vedle dvou lidských</b> (oponentura rozhodčího).
    /// Papír z cíle se stejně fotí; rozpoznaná čísla jsou druhý zdroj jako
    /// zápis z druhého telefonu — doklad o tom, co kdo viděl, ne výsledek.
    /// Proto se nikam nezapisují a projdou týmž porovnáním jako ostatní.
    /// </para>
    /// <para>
    /// <b>Rozpoznává člověk s modelem, ne server</b> (oponentura, a Filip
    /// 27. 10. 2026: <i>„prostě to někdo načmárá na papír, a vyfotí na
    /// mobil. Pak ti to nasype až se probereš."</i>). U věci, která se
    /// použije několikrát za sezónu, je to výrazně levnější než stavět OCR
    /// do serveru — a spolehlivější, protože ruční zápis na mokrém papíru
    /// je jiná úloha než tištěná listina.
    /// </para>
    /// <para>
    /// Snímek se drží k dvojici rozjížďka × vkladatel zvlášť od jeho
    /// vlastního ručního, takže si navzájem nepřepíšou — v klíči je
    /// i <c>ZPapiru</c>.
    /// </para>
    /// </summary>
    public async Task<string?> ZPapiruAsync(
        Rozjizdka rozjizdka, Guid kdo, IReadOnlyList<ZapisRadekVstup> radky,
        IReadOnlyList<string> neprecteno, CancellationToken ct)
    {
        // <b>Zamčený zápis snímek nepřijme.</b> Je to doklad k číslům, která
        // se ještě mění — u potvrzené rozjížďky by se z něj nedalo nic
        // převzít a zůstal by viset v porovnání jako nabídka, která nikam
        // nevede. Táž podmínka jako u `PouzijNavrhAsync`.
        var zavodProSnimek = await db.Zavody.FirstAsync(z => z.Id == rozjizdka.ZavodId, ct);
        if (Zapis.ProcNejdePrepsat(zavodProSnimek.Stav, rozjizdka.StavVysledku) is { } zamceno)
            return zamceno;

        // <b>Tvar se tu nehlídá a je to schválně.</b> Snímek je doklad
        // o tom, co stroj z fotky přečetl — i špatně přečtené číslo je
        // pravda o tom, co na papíře viděl. Rozsoudí se to při potvrzování
        // po řádcích proti fotce, kde u každé lodi rozhoduje člověk;
        // odmítnout celou dávku kvůli jednomu nečitelnému řádku by znamenalo
        // zahodit i ty ostatní.
        //
        // Hlídá se jediné: že ty lodě vůbec patří do tohohle ročníku.
        // Cizí přihláška by se jinak objevila v porovnání jako loď, která
        // na regatě nestartovala.
        var serieId = await db.Zavody
            .Where(z => z.Id == rozjizdka.ZavodId)
            .Select(z => z.SerieId)
            .FirstAsync(ct);

        var vRocniku = await db.Prihlasky
            .Where(p => p.SerieId == serieId)
            .Select(p => p.Id)
            .ToListAsync(ct);

        if (radky.Any(r => !vRocniku.Contains(r.PrihlaskaId)))
            return "Snímek nese loď, která v tomhle ročníku není přihlášená.";

        var navrh = await db.ZapisyNavrhu.FirstOrDefaultAsync(
            n => n.RozjizdkaId == rozjizdka.Id && n.UzivatelId == kdo && n.ZPapiru, ct);

        if (navrh is null)
        {
            navrh = new ZapisNavrh { RozjizdkaId = rozjizdka.Id, UzivatelId = kdo, ZPapiru = true };
            db.ZapisyNavrhu.Add(navrh);
        }

        navrh.ZapsanoV = cas.GetUtcNow();
        navrh.Neprecteno = [.. neprecteno];
        navrh.Radky =
        [
            .. radky
                .Where(r => r.PoradiVCili is not null || r.Kod is not null)
                .Select(r => new NavrhRadek
                {
                    PrihlaskaId = r.PrihlaskaId,
                    PoradiVCili = r.PoradiVCili,
                    Kod = r.Kod,
                    DojezdV = r.DojezdV?.ToUniversalTime(),
                }),
        ];

        await db.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>
    /// Snímek zápisu toho, kdo právě uložil (krok 4). Na vodě zapisují dva
    /// a druhé uložení přepíše první — bez snímku by starší verze zmizela
    /// dřív, než by si jí kdo všiml.
    /// </summary>
    private async Task SnimekAsync(
        int rozjizdkaId, Guid kdo, IReadOnlyList<ZapisRadekVstup> radky, CancellationToken ct)
    {
        var navrh = await db.ZapisyNavrhu
            .FirstOrDefaultAsync(n => n.RozjizdkaId == rozjizdkaId && n.UzivatelId == kdo, ct);

        if (navrh is null)
        {
            navrh = new ZapisNavrh { RozjizdkaId = rozjizdkaId, UzivatelId = kdo };
            db.ZapisyNavrhu.Add(navrh);
        }

        navrh.ZapsanoV = cas.GetUtcNow();
        navrh.Radky =
        [
            .. radky
                .Where(r => r.PoradiVCili is not null || r.Kod is not null)
                .Select(r => new NavrhRadek
                {
                    PrihlaskaId = r.PrihlaskaId,
                    PoradiVCili = r.PoradiVCili,
                    Kod = r.Kod,
                    DojezdV = r.DojezdV?.ToUniversalTime(),
                }),
        ];
    }

    /// <summary>
    /// Poznávací znak lodi na regatě (cílová obrazovka). Vrací text chyby,
    /// nebo <c>null</c>.
    /// <para>
    /// <b>Jen loď, která na regatě je.</b> Účast se kvůli znaku nezakládá:
    /// vznikla by loď „na startu" jen proto, že si ji někdo popsal. Pozdní
    /// loď se přihlásí, nebo jí rovnou zapíše dojezd.
    /// </para>
    /// </summary>
    public async Task<string?> ZnakAsync(int zavodId, int prihlaskaId, string? znak, CancellationToken ct)
    {
        var stav = await db.Zavody.Where(z => z.Id == zavodId).Select(z => z.Stav).FirstAsync(ct);
        if (Zapis.ProcNejdeNaZavod(stav) is { } zamceno) return zamceno;

        var (upraveny, chyba) = Zapis.UpravZnak(znak);
        if (chyba is not null) return chyba;

        var ucast = await db.Ucasti
            .Include(u => u.Prihlaska!).ThenInclude(p => p.Lod)
            .FirstOrDefaultAsync(u => u.ZavodId == zavodId && u.PrihlaskaId == prihlaskaId, ct);
        if (ucast is null || !Zapis.NaRegate(ucast.Stav))
            return "Loď na regatu přihlášená není. Přihlas ji, nebo jí rovnou zapiš dojezd.";

        // <b>Rozšiř a stáhni, krok 1</b> (PL15, `Lod.PoznavaciZnak`): znak se
        // zapisuje do účasti i do lodi. I prázdný — oprava v cíli říká, jak
        // loď vypadá, a až krok 2 přepne čtení na loď, smazaný znak by se
        // jinak z lodi vrátil.
        ucast.PoznavaciZnak = upraveny;
        if (ucast.Prihlaska?.Lod is { } lod) lod.PoznavaciZnak = upraveny;
        await db.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>
    /// Zapíše start rozjížďky (cílová obrazovka). Vrací text chyby, nebo
    /// <c>null</c>. Start jde přepsat, dokud je zápis otevřený — tlačítko
    /// se na vodě snadno zmáčkne o znamení dřív.
    ///
    /// <para>
    /// <b>Čas v budoucnu je plánovaný start a rozjížďku nerozjede</b>
    /// (nález K6 oponentury rozhodčího, 28. 10. 2026; totéž je nález 7
    /// v <c>docs/TABULE-DIVAK.md</c>). Do té doby zapsat čas startu
    /// znamenalo <b>odstartovat</b>, takže stav *plánovaná s časem* nešel
    /// vyrobit vůbec — a s ním byly mrtvé i věci, které už napsané jsou:
    /// odpočet na tabuli a panýlek <i>„procedura ve 10:25"</i>
    /// (<c>web/lib/rozjizdky-tabule.ts</c>), protože oba ten stav chtějí.
    /// Miloš Zvonař k tomu 27. 10. 2026: *„v rozpravě na konci setneme,
    /// kdy asi bude startovní procedura"* — plánovaný čas tedy vzniká na
    /// rozpravě tak jako tak, jen ho nebylo kam zapsat.
    /// </para>
    /// <para>
    /// <b>Platí to jen pro rozjížďku, která ještě nejede.</b> U běžící se
    /// čas přepíše a stav zůstane — oprava startu dopředu je u ní „klepl
    /// jsem pozdě", ne „dnes ještě nestartujeme", a vrátit ji mezi
    /// plánované by lišta i tabule hlásily jako konec jízdy.
    /// </para>
    /// </summary>
    public async Task<string?> StartAsync(
        Rozjizdka rozjizdka, DateTimeOffset kdy, CancellationToken ct,
        /// <summary>
        /// Kdo start zapisuje, a kdo velí. <c>null</c> znamená „neřeší se" —
        /// tak se chová regata bez velitele i starší klient.
        /// </summary>
        Guid? kdo = null, Guid? velitel = null,
        /// <summary>Kdy to telefon zapsal (ST3); bez něj okamžik doručení.</summary>
        DateTimeOffset? stiskV = null)
    {
        await using var transakce = await ZamekRegaty.ZacniAsync(db, ct);
        await ZamekRegaty.ZamkniAsync(db, rozjizdka.ZavodId, ct);
        await db.Entry(rozjizdka).ReloadAsync(ct);

        var chyba = await StartZamcenyAsync(rozjizdka, kdy, ct, kdo, velitel, stiskV);
        if (chyba is not null)
        {
            // Přebití zástupce platí jen s úkonem, který ho způsobil.
            await ZahodAsync(rozjizdka, ct);
            return chyba;
        }
        if (transakce is not null) await transakce.CommitAsync(ct);
        return null;
    }

    /// <summary>
    /// Odmítnutý úkon po sobě nesmí nechat rozjížďku vrácenou před zástupce:
    /// přebití by se jinak uložilo s příštím zápisem v témže požadavku.
    /// </summary>
    private async Task ZahodAsync(Rozjizdka rozjizdka, CancellationToken ct)
    {
        foreach (var r in db.ChangeTracker.Entries<RazitkoStartu>().ToList()) r.State = EntityState.Detached;
        await db.Entry(rozjizdka).ReloadAsync(ct);
    }

    /// <summary>Razítko úkonu s autorem (ST3-6). Úkon bez autora ho nemá.</summary>
    private void Orazitkuj(
        RazitkoStartu pred, Rozjizdka po, Guid? kdo, DruhRazitka druh, DateTimeOffset kdy)
    {
        if (kdo is not { } autor) return;
        pred.UzivatelId = autor;
        pred.Druh = druh;
        pred.KdyV = kdy.ToUniversalTime();
        pred.ZapsanoV = cas.GetUtcNow();
        pred.StartV = po.StartV;
        db.RazitkaStartu.Add(pred);
    }

    private async Task<string?> StartZamcenyAsync(
        Rozjizdka rozjizdka, DateTimeOffset kdy, CancellationToken ct,
        Guid? kdo, Guid? velitel, DateTimeOffset? stiskV)
    {
        var (stisk, _) = Spolecne.CasKlienta.Kdy(stiskV, cas.GetUtcNow());

        var zavod = await db.Zavody.FirstAsync(z => z.Id == rozjizdka.ZavodId, ct);
        await db.Entry(zavod).ReloadAsync(ct);
        if (Uznani.ProcNejdeUkon(UkonNadRegatou.StartRozjizdky, zavod.VysledkyUznanoV is not null) is { } uznana)
            return uznana;
        if (Zapis.ProcNejdePrepsat(zavod.Stav, rozjizdka.StavVysledku) is { } zamceno) return zamceno;

        // <b>Velitelský čas</b> (nález R19, rozhodnuto 28. 10. 2026): start,
        // který zapsal hlavní startér, nesmí přepsat nikdo jiný. Slave
        // u druhého bodu čáry zapisuje dojezdy dál; co nesmí, je sáhnout
        // na čas, kterým se měří celé pole.
        if (kdo is { } zapisuje
            && Veleni.ProcNesmiPrepsatStart(velitel, zapisuje, rozjizdka.StartOdVelitele) is { } cizi)
            return cizi;

        // <b>Start z velitelova výpadku přebíjí zástupce</b> (ST3-6): rozjížďka
        // se vrátí před jeho úkony a start se zapíše na ni.
        if (kdo is { } veli && stiskV is not null) await veleni.PrebijAsync(rozjizdka, veli, stisk, null, ct);
        var pred = RazitkoStartu.Pred(rozjizdka);

        // Plánovaný start: čas, kdy se jet **má**. Rozjížďka zůstane
        // plánovaná, dokud ten okamžik nepřijde — viz dokumentace metody.
        var planovany = rozjizdka.Stav == StavRozjizdky.Planovana && kdy > cas.GetUtcNow();

        // <b>Start po konci dne server nevezme</b> — padlý start stejně jako
        // spuštění procedury. <b>A plánovaný čas jen na další den</b>
        // (kontrola 29. 11. 2026): dnešní čas by appka sama rozjela
        // procedurou s klaksonem a telefony posádek by začaly nahrávat.
        // Za okamžik úkonu se u plánovaného času bere „teď“. Oprava času
        // jedoucí rozjížďky projde, ta se tu neptá.
        var poPlatnostiKonce = planovany && zavod.KonecDneV is { } konecV
            && KonecDne.PlatiDo(konecV, zavod.KonecDneRegataKonci) is { } platiDo && kdy >= platiDo;
        if (rozjizdka.Stav == StavRozjizdky.Planovana && !poPlatnostiKonce
            && await KonecDneSprava.ProcNejdeStartovatAsync(
                db, zavod, planovany ? cas.GetUtcNow() : kdy, cas.GetUtcNow(), ct) is { } poKonci)
            return poKonci;

        // <b>Bez přijaté trati se nestartuje</b> (Filip, 15. 10. 2026:
        // *„to, co nemá trať, nejde odstartovat"* — a na doptání: musí být
        // přijatá rozhodčím). Přijetí je to, čím rozhodčí říká „jede se
        // podle tohohle"; odstartovat dřív by znamenalo pustit lodě na
        // trať, kterou nikdo nepotvrdil a která se pod nimi ještě může
        // změnit.
        //
        // <b>Jen první start.</b> Přepsat čas běžící rozjížďky musí jít
        // pořád — tlačítko se na vodě snadno zmáčkne o znamení dřív a mezitím
        // mohla trať odejít do přestavby.
        //
        // <b>Plánovaný start trať nežádá</b> (28. 10. 2026, nález K6):
        // Filipovo pravidlo mluví o odstartování a plánovaný čas žádnou
        // loď na trať nepouští. Na rozpravě, kde ten čas vzniká, navíc
        // trať přijatá být nemusí — ZPJ 27.1 ji dávají až k vyzývacímu
        // znamení. Na skutečný start se kontrola uplatní nezměněná.
        if (rozjizdka.Stav == StavRozjizdky.Planovana && !planovany
            && !await db.Trate.AnyAsync(
                t => t.RozjizdkaId == rozjizdka.Id && t.Stav == StavTrati.Prijato, ct))
            return "Rozjížďka nemá přijatou trať. Přiřaď jí trať a nech ji rozhodčím přijmout.";

        rozjizdka.StartV = kdy.ToUniversalTime();
        // Čí čas to je. Bez velitele zůstává `false` — regata s jedním
        // startérem se chová jako dřív.
        rozjizdka.StartOdVelitele = kdo is { } k && velitel == k;

        // <b>Nový start pustí časomíru znovu</b> (Filip, 20. 10. 2026
        // jmenoval mezi stavy i *„opakování startu"*). Zastavený čas by
        // jinak zůstal viset u rozjížďky, která se zrovna rozjela znovu,
        // a ta by vypadala jako dojetá.
        rozjizdka.KonecV = null;

        if (!planovany && rozjizdka.Stav != StavRozjizdky.Zrusena)
            rozjizdka.Stav = StavRozjizdky.Probiha;

        // Časy už dojetých lodí se přepočítají k novému startu.
        var vysledky = await db.Vysledky.Where(v => v.RozjizdkaId == rozjizdka.Id && v.DojezdV != null).ToListAsync(ct);
        foreach (var v in vysledky) v.NamerenyCas = Zapis.NamerenyCas(rozjizdka.StartV, v.DojezdV!.Value);

        Orazitkuj(pred, rozjizdka, kdo, planovany ? DruhRazitka.Cas : DruhRazitka.Start, stisk);
        await db.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>Nový čas startu přišel s jiným úkonem než s odkladem.</summary>
    public const string NovyCasJenSOdkladem =
        "Nový čas startu jde s úkonem procedury poslat jen u odkladu.";

    /// <summary>Nový čas po odkladu leží před odkladem samým.</summary>
    public const string NovyCasPredOdkladem =
        "Nový čas startu musí být později než odklad. Zadej čas, který teprve přijde.";

    /// <summary>
    /// Proč se z vody nestartuje ani neohlašuje: regata se dnes nejede (8b).
    /// </summary>
    public const string MimoDenRegaty =
        "Regata se dnes nejede. Startovat a ohlašovat rozjížďky jde jen ve dnech regaty.";

    /// <summary>
    /// <b>Startovní procedura a její přerušení</b> (nálezy R5 a R12,
    /// 28. 10. 2026). Spustí odpočet, odloží start podle ZPJ 27.3, nebo
    /// všeobecně odvolá podle ZPJ 29.2. Vrací text chyby, nebo <c>null</c>.
    ///
    /// <para>
    /// <b>Jedna cesta pro tři úkony schválně</b>, na rozdíl od
    /// <c>/start</c> a <c>/konec</c>: patří k sobě pravidlově, sdílejí
    /// jednu kontrolu a hlavně se mezi nimi <b>vybírá podle toho, co se
    /// právě stalo</b>. Tři samostatné cesty by vypadaly jako tři
    /// nezávislé možnosti, a to je přesně ten omyl, kterému se tu brání:
    /// odložení platí před startem, odvolání po něm.
    /// </para>
    /// <para>
    /// Znamení pro pole z toho nevyjde — to dává člověk (R15). Aplikace
    /// drží čas a paměť.
    /// </para>
    /// </summary>
    /// <param name="zapsanoV">
    /// Kdy startér zmáčkl, podle hodin jeho telefonu. Bez něj platí
    /// serverový čas; mimo rozumné okno taky (<see cref="Spolecne.CasKlienta"/>).
    /// </param>
    public async Task<string?> ProceduraAsync(
        Rozjizdka rozjizdka, DruhProcedury druh, DateTimeOffset? zapsanoV, CancellationToken ct,
        /// <summary>
        /// Kdo úkon dělá, a kdo velí — stejně jako u <see cref="StartAsync"/>.
        /// <c>null</c> u <paramref name="kdo"/> znamená „neřeší se".
        /// </summary>
        Guid? kdo = null, Guid? velitel = null,
        /// <summary>
        /// <b>Jen u odkladu: nový čas startu</b> (ST5, 14. 12. 2026). Jde
        /// v témže požadavku, protože dvěma voláními se rozešlo pořadí: čas
        /// zapsaný zvlášť dorazil dřív a odklad ho pak smazal
        /// (<see cref="Procedura.NovyStart"/> u odkladu čas maže).
        /// </summary>
        DateTimeOffset? novyStart = null)
    {
        // Pod zámkem jako start (ST3): po návratu signálu posílají frontu dva
        // telefony naráz a o tom, čí úkon platí, rozhoduje stav rozjížďky.
        await using var transakce = await ZamekRegaty.ZacniAsync(db, ct);
        await ZamekRegaty.ZamkniAsync(db, rozjizdka.ZavodId, ct);
        await db.Entry(rozjizdka).ReloadAsync(ct);

        var chyba = await ProceduraZamcenaAsync(rozjizdka, druh, zapsanoV, ct, kdo, velitel, novyStart);
        if (chyba is not null)
        {
            await ZahodAsync(rozjizdka, ct);
            return chyba;
        }
        if (transakce is not null) await transakce.CommitAsync(ct);

        // <b>Až po potvrzení.</b> Zařazení zprávy je součást transakce a ta
        // může spadnout — probuzení nad nepotvrzenou frontou by úlohu poslalo
        // pro něco, co neexistuje.
        if (JeSpesna(druh)) pobidka.Vzbud();
        return null;
    }

    /// <summary>Odklad, odvolání a svěšení opakovače: zprávy, které minutu nesnesou (R18).</summary>
    private static bool JeSpesna(DruhProcedury druh) =>
        druh is DruhProcedury.Odlozit or DruhProcedury.Odvolat or DruhProcedury.OpakovacDolu;

    private async Task<string?> ProceduraZamcenaAsync(
        Rozjizdka rozjizdka, DruhProcedury druh, DateTimeOffset? zapsanoV, CancellationToken ct,
        Guid? kdo, Guid? velitel, DateTimeOffset? novyStart)
    {
        var zavod = await db.Zavody.FirstAsync(z => z.Id == rozjizdka.ZavodId, ct);
        if (Uznani.ProcNejdeUkon(UkonNadRegatou.StartRozjizdky, zavod.VysledkyUznanoV is not null) is { } uznana)
            return uznana;
        if (Zapis.ProcNejdePrepsat(zavod.Stav, rozjizdka.StavVysledku) is { } zamceno) return zamceno;

        // <b>„Teď" je chvíle stisku, ne chvíle doručení.</b> Odpočet běží
        // na telefonu startéra a ten úkon podrží, dokud nemá signál; se
        // serverovým časem by start padl o celý výpadek později, než ho
        // posádky slyšely. Pravidlo se tím neobchází — z téhle chvíle se
        // čas pořád počítá podle ZPJ 26, resp. 29.2.
        var (ted, _) = Spolecne.CasKlienta.Kdy(zapsanoV, cas.GetUtcNow());

        // <b>Úkon z velitelova výpadku přebíjí zástupce</b> (ST3-6), a to dřív,
        // než se posoudí pravidla: nad zástupcovým stavem by ho odmítla.
        if (kdo is { } autor && zapsanoV is not null) await veleni.PrebijAsync(rozjizdka, autor, ted, null, ct);
        var pred = RazitkoStartu.Pred(rozjizdka);

        // Druhé *Spustit* nad běžícím odpočtem se pozná podle téže chvíle
        // stisku: z fronty po výpadku dorazí pozdě, ale stisknuté bylo
        // během odpočtu (8a).
        if (Procedura.ProcNejde(druh, rozjizdka.Stav, rozjizdka.StartV, rozjizdka.OpakovacOd,
                ted, zavod.DelkaProceduryMin)
            is { } nejde) return nejde;

        // <b>Odložit a odvolat jen ten, kdo velí</b> (8c).
        if (druh is DruhProcedury.Odlozit or DruhProcedury.Odvolat or DruhProcedury.OpakovacDolu
            && kdo is { } dela
            && Veleni.ProcNesmiPrerusit(velitel, dela) is { } cizi)
            return cizi;

        // <b>A spustit taky</b> (9. 12. 2026). Appka tlačítko ukazuje jen
        // veliteli a spoléhá na to, že práva hlídá server — jenže ten
        // spuštění pouštěl komukoliv u vody. Spuštění dává čas, kterým se
        // měří pole, stejně jako ruční zápis startu (`ProcNesmiPrepsatStart`).
        // Bez velitele se chová jako dřív.
        if (druh == DruhProcedury.Spustit
            && kdo is { } spousti && velitel is { } veli && veli != spousti)
            return Veleni.NeniVelitel;

        // <b>Spustit jen ve dnech regaty</b> (8b): od prvního do posledního
        // vypsaného dne, stejně jako appka (`jeDenRegaty` v `konec-dne.ts`)
        // — tedy bez běžícího okna, které pouští konec dne po půlnoci.
        // Druhý telefon nebo zastaralá obrazovka jinak rozjedou odpočet
        // na regatě, která se dnes nejede, s pushem a nahráváním trasy.
        if (druh == DruhProcedury.Spustit
            && !KonecDne.JeDenRegaty(zavod.Datum, zavod.DatumKonce, ted, oknoBezi: false))
            return MimoDenRegaty;

        // <b>Po konci dne se nestartuje</b> (Jedeme do přístavu, AP nad A).
        // Starší appka nebo zastaralá obrazovka o konci neví a nabídne
        // „Pojede se další?“ — tady se to pozná. Odklad ani odvolání se
        // nehlídají: nic nerozjedou.
        if (druh is DruhProcedury.Spustit or DruhProcedury.OpakovacDolu
            && await KonecDneSprava.ProcNejdeStartovatAsync(db, zavod, ted, cas.GetUtcNow(), ct) is { } poKonci)
            return poKonci;

        // <b>Nový čas u odkladu hlídá totéž co plánovaný start</b>
        // (`StartAsync`): musí ležet za odkladem a po konci dne smí jen na
        // další den. Přijatou trať plánovaný čas nežádá.
        if (novyStart is { } novy)
        {
            if (druh != DruhProcedury.Odlozit) return NovyCasJenSOdkladem;
            if (novy <= ted) return NovyCasPredOdkladem;
            var poPlatnostiKonce = zavod.KonecDneV is { } konecV
                && KonecDne.PlatiDo(konecV, zavod.KonecDneRegataKonci) is { } platiDo && novy >= platiDo;
            if (!poPlatnostiKonce
                && await KonecDneSprava.ProcNejdeStartovatAsync(db, zavod, ted, cas.GetUtcNow(), ct) is { } poKonciNovy)
                return poKonciNovy;
        }

        // Stav před úkonem — `dohnaneOdvolani` níž se na něj ptá, a po
        // `StavPo` je rozjížďka vždycky plánovaná.
        var jelaPredUkonem = rozjizdka.Stav == StavRozjizdky.Probiha;

        rozjizdka.StartV = (novyStart ?? Procedura.NovyStart(druh, ted, zavod.DelkaProceduryMin))
            ?.ToUniversalTime();
        rozjizdka.Stav = Procedura.StavPo(druh);

        // Odvolaná rozjížďka se jede znovu, takže zastavený čas padá —
        // stejně jako u nového startu.
        rozjizdka.KonecV = null;

        // <b>Opakovaný start se počítá při odvolání</b> (ZPJ 36) — ale
        // taky při svěšení, které odvolání dohnalo: appka do 14. 12. 2026
        // držela jediný čekající úkon (`cekajici-start.ts`), takže ve výpadku
        // sítě se odvolání přepsalo svěšením a na server došlo jen to druhé.
        // Dnešní appka posílá obojí frontou (`fronta-startu.ts`); tohle drží
        // starší balíčky.
        // Rozjížďka pak pořád „probíhá", a kdyby se počítadlo nezvedlo,
        // o opakovaném startu by nebylo nikde ani slovo.
        // Ptá se na stav <b>před</b> úkonem: po `StavPo` výš je rozjížďka
        // plánovaná, a tak to dřív vycházelo vždycky „ne".
        var dohnaneOdvolani = druh == DruhProcedury.OpakovacDolu && jelaPredUkonem;
        if (Procedura.JeOpakovanyStart(druh) || dohnaneOdvolani) rozjizdka.OpakovanychStartu++;

        // Opakovač vyvěsí odvolání a svěsí ho kterýkoliv další úkon.
        rozjizdka.OpakovacOd = Procedura.VisiOpakovac(druh) ? ted.ToUniversalTime() : null;

        // <b>Odložení a odvolání jsou ty zprávy, které minutu nesnesou</b>
        // (nález R18, 28. 10. 2026 — `OdesilaniUloha` je jmenovala přesně
        // takhle, ještě než vznikly). Zařazuje se do **téže transakce**
        // jako změna, protože o to v outboxu jde; probouzí se až po
        // uložení, viz níž.
        //
        // <b>Na odběr regaty, ne ročníku</b> (`Odbery.Zavod`): odložený
        // start na Jarním větru nemá budit telefony lidí, kteří jedou
        // jinou regatu. Odběr byl připravený a nepoužitý — tohle je ta
        // chvíle, pro kterou čekal.
        //
        // <b>A push nenahrazuje signál.</b> Odložení se podle ZPJ 27.3
        // signalizuje vlajkou, ne telefonem; tohle je navíc — dosah tam,
        // kam megafon nedoletí, a doklad, co bylo oznámeno a kdy (R18).
        if (JeSpesna(druh))
        {
            await upozorneni.ZaradRegateAsync(zavod.Id, druh switch
            {
                DruhProcedury.Odlozit => Upozorneni.Zpravy.Odklad(rozjizdka.Cislo, rozjizdka.StartV),
                // U odvolání čas doopravdy ještě neexistuje: vznikne až
                // svěšením opakovače, a to je druhá zpráva.
                DruhProcedury.Odvolat => Upozorneni.Zpravy.Odvolani(rozjizdka.Cislo, rozjizdka.StartV),
                _ => Upozorneni.Zpravy.OpakovacDolu(rozjizdka.Cislo, rozjizdka.StartV),
            }, ct, spesne: true);
        }

        // Nový čas vzešel z pravidla, ne z ručně zapsaného velitelského
        // času — a starý přestal platit. Nechat příznak viset by znamenalo,
        // že čas spočítaný z pravidla by nešlo opravit nikomu než veliteli.
        // (Příznak hlídá přepsání ručně zapsaného startu, ne to, čí hodiny
        // daly ten okamžik; proto ho `zapsanoV` nerozsvěcí.)
        //
        // Výjimka je nový čas u odkladu: ten je ručně zapsaný, a když ho dal
        // velitel, je to velitelský čas stejně jako v `StartAsync`.
        rozjizdka.StartOdVelitele = novyStart is not null && kdo is { } k && velitel == k;

        // Naměřené časy se vážou ke startu, který právě přestal platit.
        // Nechat je spočítané ke starému času by u odvolané rozjížďky
        // znamenalo čísla, která nikdy nikdo neplul.
        var vysledky = await db.Vysledky
            .Where(v => v.RozjizdkaId == rozjizdka.Id && v.DojezdV != null)
            .ToListAsync(ct);
        foreach (var v in vysledky) v.NamerenyCas = Zapis.NamerenyCas(rozjizdka.StartV, v.DojezdV!.Value);

        Orazitkuj(pred, rozjizdka, kdo, (DruhRazitka)(int)druh, ted);
        await db.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>
    /// Zastaví časomíru, nebo ji pustí znovu (<paramref name="kdy"/> je
    /// <c>null</c>). Vrací text chyby, nebo <c>null</c>.
    ///
    /// <para>
    /// <b>Konec rozjížďky nečeká na dopsaný papír</b> (Filip, 20. 10. 2026:
    /// *„lodě bez cíle dopíšeme, ale čas už zastav"*). Dřív se stav počítal
    /// jen z toho, že každá loď na vodě má dojezd nebo kód — takže rozjížďka,
    /// kde dvě lodě nedojely a kódy se dopisovaly až na břehu, zůstávala
    /// „jede se". Zastavená časomíra ji uzavře hned a zápis zůstane otevřený.
    /// </para>
    /// <para>
    /// <b>Zastavit jde jen odstartovanou.</b> Zastavovat čas, který neběží,
    /// nedává smysl — a kdyby to šlo, vznikla by „dojetá" rozjížďka, co se
    /// nikdy nejela. Na to je zrušení.
    /// </para>
    /// </summary>
    public async Task<string?> KonecAsync(
        Rozjizdka rozjizdka, DateTimeOffset? kdy, CancellationToken ct)
    {
        var zavod = await db.Zavody.FirstAsync(z => z.Id == rozjizdka.ZavodId, ct);
        if (Uznani.ProcNejdeUkon(UkonNadRegatou.StartRozjizdky, zavod.VysledkyUznanoV is not null) is { } uznana)
            return uznana;
        if (Zapis.ProcNejdePrepsat(zavod.Stav, rozjizdka.StavVysledku) is { } zamceno) return zamceno;

        if (kdy is { } konec)
        {
            if (rozjizdka.StartV is not { } start)
                return "Rozjížďka není odstartovaná, takže není co zastavit.";
            if (konec < start)
                return "Konec vychází před startem. Oprav čas startu, nebo konce.";

            rozjizdka.KonecV = konec.ToUniversalTime();
            NavrhUkonceniSprava.Zahod(rozjizdka);
        }
        else
        {
            rozjizdka.KonecV = null;
        }

        var ucasti = await db.Ucasti
            .Where(u => u.ZavodId == rozjizdka.ZavodId)
            .Select(u => new { u.Id, u.Stav })
            .ToListAsync(ct);
        var sVysledkem = await db.Vysledky
            .Where(v => v.RozjizdkaId == rozjizdka.Id)
            .Select(v => v.UcastId)
            .ToListAsync(ct);

        rozjizdka.Stav = Zapis.StavPoZapisu(
            rozjizdka.Stav,
            Zapis.Odstartovala(rozjizdka.StartV, cas.GetUtcNow()),
            ucasti.Select(u => (u.Stav, sVysledkem.Contains(u.Id))),
            rozjizdka.KonecV is not null);
        Uznani.Vyves(rozjizdka, cas.GetUtcNow());

        await db.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>
    /// Přidá další rozjížďku zastávky. Vrací ji, nebo text chyby.
    /// <para>
    /// <b>Nová rozjížďka je návrh a venku není.</b> Stejně jako nový článek
    /// je koncept: čísla, která ještě nikdo nezapsal, nemají co dělat na webu.
    /// Číslo je o jedno vyšší než nejvyšší — ne počet, protože zrušená
    /// rozjížďka po sobě může nechat mezeru.
    /// </para>
    /// </summary>
    public async Task<(Rozjizdka? Rozjizdka, string? Chyba)> PridejRozjizdkuAsync(
        int zavodId, CancellationToken ct, bool doSerie = true,
        /// <summary>
        /// Ohlašuje se z vody (appka, *Pojede se další?*)? Pak jen ve dnech
        /// regaty (8b). Web přidává rozjížďku i po regatě, aby do ní
        /// přepsal papír, a tomu se okno nevnucuje.
        /// </summary>
        bool zVody = false,
        /// <summary>
        /// Orientační čas startu, který se rozjížďce řekne předem (web,
        /// *Připravit*). Jen informace; start řídí appka.
        /// </summary>
        DateTimeOffset? orientacniStartV = null,
        /// <summary>
        /// Jen když regata žádnou rozjížďku nemá; jinak se nic nestane.
        /// Ptá se pod zámkem, aby dvojí uložení vypsání nezaložilo dvě.
        /// </summary>
        bool jenPrvni = false)
    {
        await using var transakce = await ZamekRegaty.ZacniAsync(db, ct);
        await ZamekRegaty.ZamkniAsync(db, zavodId, ct);

        if (jenPrvni && await db.Rozjizdky.AnyAsync(r => r.ZavodId == zavodId, ct)) return (null, null);

        var zavod = await db.Zavody
            .Where(z => z.Id == zavodId)
            .Select(z => new { z.Stav, z.Druh, z.Datum, z.DatumKonce, Uznana = z.VysledkyUznanoV != null })
            .FirstAsync(ct);

        if ((Kalendar.ProcNejdePoharove(zavod.Druh) ?? Zapis.ProcNejdeNaZavod(zavod.Stav)
             ?? Uznani.ProcNejdeUkon(UkonNadRegatou.OhlaseniRozjizdky, zavod.Uznana)) is { } chyba)
            return (null, chyba);

        if (zVody && !KonecDne.JeDenRegaty(zavod.Datum, zavod.DatumKonce, cas.GetUtcNow(), oknoBezi: false))
            return (null, MimoDenRegaty);

        var cislo = (await db.Rozjizdky.Where(r => r.ZavodId == zavodId).MaxAsync(r => (int?)r.Cislo, ct) ?? 0) + 1;

        var rozjizdka = new Rozjizdka
        {
            ZavodId = zavodId,
            Cislo = cislo,
            StavVysledku = StavVysledku.Navrzeno,
            Publikovano = false,
            // Na vodě se rozhoduje, jestli rozjížďka jde do poháru — typicky
            // běh pro míčky na Izolepě ne (cílová obrazovka, 22. 9. 2026).
            DoSerie = doSerie,
            OrientacniStartV = orientacniStartV?.ToUniversalTime(),
        };

        db.Rozjizdky.Add(rozjizdka);
        await db.SaveChangesAsync(ct);
        if (transakce is not null) await transakce.CommitAsync(ct);
        return (rozjizdka, null);
    }

    /// <summary>
    /// <b>První rozjížďka z vypsání</b> (VR6, Filip 14. 12. 2026), aby k ní
    /// šla předem naplánovat trať. Další přidává rozhodčí, až jsou potřeba;
    /// víc by jich po zrušeném dni zbylo viset.
    /// <para>
    /// Jen u vypsané regaty, která ještě neskončila: dřív rozjížďka
    /// vzniknout nesmí (<see cref="Zapis.ProcNejdeNaZavod"/>) a do odjeté
    /// by oprava vypsání přidala rozjížďku, která nikdy nebyla.
    /// </para>
    /// </summary>
    public async Task ZalozPrvniAsync(Zavod zavod, CancellationToken ct)
    {
        if (zavod.Stav != StavZavodu.Vypsany || zavod.Druh != DruhZastavky.Pohar
            || (zavod.DatumKonce ?? zavod.Datum) < Spolecne.Praha.Den(cas.GetUtcNow()))
            return;

        await PridejRozjizdkuAsync(
            zavod.Id, ct,
            orientacniStartV: Vypsani.OrientacniStart(zavod.PrvniVyzyvaciZnameni, zavod.DelkaProceduryMin),
            jenPrvni: true);
    }
}
