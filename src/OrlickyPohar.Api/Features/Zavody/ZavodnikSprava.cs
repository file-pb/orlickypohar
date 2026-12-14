using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Spolecne;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Co komise vyhlásila, jak to vidí posádka.</summary>
public record PokynDto(string Druh, string Veta, DateTimeOffset VyhlasenoV)
{
    /// <summary>
    /// Vlajka, kterou se pokyn nese (C, M, Y), nebo <c>null</c> u pokynu
    /// bez znamení. Přibylo s R41 (12. 12. 2026); dřív si písmeno appka
    /// odvozovala z druhu.
    /// </summary>
    public string? Vlajka { get; init; }

    /// <summary>Platí pokyn pro celý den regaty, ne jen tuhle rozjížďku (R41).</summary>
    public bool NaCelyDen { get; init; }
}

/// <summary>Jak loď eviduje rozhodčí — jedna věta a čas.</summary>
public record StavLodiDto(string Veta, DateTimeOffset? Kdy)
{
    /// <summary>
    /// <b>Výstraha, ne stav</b> — přes čáru, hrozí OCS (ZA1-2, 14. 12. 2026).
    /// Appka ji obarví červeně; starší balíček ukáže větu bez barvy.
    /// </summary>
    public bool Vystraha { get; init; }
}

/// <summary>
/// Jeden telefon na lodi.
/// <para>
/// <b>Baterie cizího telefonu tu je schválně.</b> V appce se vlastní
/// nezobrazuje (*„to uživatel vidí na telefonu nativně"*, Filip,
/// 26. 10. 2026), ale o <b>kolegově</b> telefonu se jinak nedozví nikdo —
/// a otázka *„vydrží nám telefony do konce?"* se klade na břehu, kde se
/// s odpovědí dá něco udělat. Posádku drží pohromadě kapitán, který ty
/// klíče vydal.
/// </para>
/// </summary>
public record ClenPosadkyDto(
    string? Jmeno,
    /// <summary>Je to tenhle telefon? Návrh to značí slovem „tvůj".</summary>
    bool Ja,
    int? BaterieProcent,
    DateTimeOffset? OzvalSeV,
    /// <summary>
    /// Vysílá? Počítá server (<c>Klice.Hlaseni.Cerstve</c>), ne obrazovka —
    /// posádka i pořadatel to musí vidět stejně.
    /// </summary>
    bool Vysila,
    /// <summary>
    /// Čím ten člověk dnes na lodi je, jen když to server ví jistě: kormidelník
    /// dnešní přihlášky na regatu, jinak majitel nebo kapitán lodi. Ostatní
    /// posádka a telefon bez účtu mají <c>null</c> — štítek „posádka“ by na
    /// lodi plné posádky nic neřekl (odchylka 5 v <c>APPKA-NAVRH-ODCHYLKY.md</c>).
    /// </summary>
    RolePosadky? Role = null);

/// <summary>
/// Štítek u jména v kartě <i>Telefony na lodi</i>. Lidí bez účtu se netýká:
/// role stojí na účtu, ne na jménu, takže se nikdy nepáruje podle jména.
/// </summary>
public enum RolePosadky
{
    /// <summary>Kormidluje dnešní regatu (pole přihlášky na regatu, bod 10).</summary>
    Kormidelnik = 1,

    /// <summary>Majitel nebo kapitán lodi, který dnes nekormidluje.</summary>
    Kapitan = 2,
}

/// <summary>
/// Celá obrazovka posádky na jeden dotaz.
///
/// <para>
/// <b>Jeden dotaz, ne čtyři.</b> Na vodě je signál drahý a přerušovaný;
/// čtyři volání znamenají čtyři příležitosti, jak skončit s půlkou
/// obrazovky. Tohle je jediné místo, kde se posádka dozví, co o ní
/// zapsal někdo jiný, takže buď dorazí celé, nebo nic.
/// </para>
/// </summary>
public record ZavodnikDto(
    string Serie,
    string Zavod,
    string ZavodNazev,
    string Lod,
    /// <summary>
    /// <b>Jméno kategorie, ne její záznam.</b> Do 7. 11. 2026 tu stála celá
    /// <c>Serial.Kategorie</c>, a s ní i ročník, do kterého patří — tedy
    /// kus modelu navíc na telefon posádky, který z toho četl jediné slovo.
    /// Obrazovka ho navíc vykreslovala jako objekt. Nalezeno při generování
    /// klienta z nasazeného API, kde se ten tvar poprvé ukázal.
    /// </summary>
    string? Kategorie,
    /// <summary>
    /// <b>Plachetní číslo</b> (zbytek R34). Posádka na břehu kontroluje
    /// jedno: že telefon visí u správné lodi — a jméno lodi na to nestačí,
    /// protože dvě *Luny* na Orlíku nejsou nic divného. Číslo na plachtě je
    /// to, čím se loď na vodě pozná, a je to i to, čím se o ní mluví
    /// v zápisu.
    /// </summary>
    string? CisloPlachty,
    /// <summary>
    /// <b>Telefony na lodi</b> (zbytek R34, podle návrhu <c>Zavodnik.dc.html</c>)
    /// — jména, jak je zadal kapitán, protože víc o členech posádky nevíme
    /// a vědět nemáme.
    /// <para>
    /// Není to seznam posádky, je to seznam <b>telefonů</b>: kdo tu nevysílá,
    /// loď na palubě má, jen se jeho telefon nehlásí. Posádka to kontroluje
    /// na břehu, kde se s tím ještě dá něco udělat — na vodě už ne.
    /// </para>
    /// </summary>
    IReadOnlyList<ClenPosadkyDto> Posadka,
    int? Rozjizdka,
    StavRozjizdky? StavRozjizdky,
    DateTimeOffset? StartV,
    /// <summary>
    /// <b>Odkdy si telefon sám zapne nahrávání</b> — T−20, tedy patnáct
    /// minut před procedurou (R3, <c>Klice.Hlaseni</c>). Stojí tu proto, že
    /// to je tatáž rozjížďka a tentýž čas, který obrazovka ukazuje jako
    /// <see cref="StartV"/>; počítat to podruhé v appce by znamenalo druhý
    /// vzorec, který se může rozejít.
    /// </summary>
    DateTimeOffset? NahravatOd,
    StavLodiDto? StavLodi,
    IReadOnlyList<PokynDto> Pokyny,
    /// <summary>
    /// <b>Jedeme do přístavu</b>, pokud platí. Obrazovka posádky podle něj
    /// místo „Čeká se“ ukáže konec dne — odložená rozjížďka tu totiž dál
    /// visí jako plánovaná, protože se pojede další den. Aditivně.
    /// </summary>
    KonecDneVerejnyDto? KonecDne = null,
    /// <summary>
    /// <b>Orientační čas startu</b> (Filip, 10. 12. 2026): kdy zhruba se
    /// začne, dokud rozjížďka nemá skutečný start. Jen informace; start
    /// řídí appka rozhodčího. Aditivně.
    /// </summary>
    DateTimeOffset? OrientacniStartV = null);

/// <summary>
/// Stav lodi na nejbližší regatě, jak ho smí vidět posádka bez účtu (API-5).
/// Vrácená přihláška je <c>CekaNaRozhodciho</c>: opravuje ji kapitán a důvod
/// je jeho věc.
/// </summary>
public enum StavLodiNaRegate
{
    Jede,
    CekaNaRozhodciho,
    Neprihlasena,
}

/// <summary>Nejbližší regata lodi pro telefon s klíčem lodi (API-5).</summary>
public record NejblizsiRegataDto(
    string Serie,
    string Zavod,
    string Nazev,
    DateOnly Datum,
    DateOnly? DatumKonce,
    StavZavodu StavRegaty,
    string Lod,
    StavLodiNaRegate StavLodi);

public class ZavodnikSprava(AppDbContext db, TimeProvider cas)
{
    /// <summary>
    /// <b>Nejbližší regata lodi</b> (API-5, 14. 12. 2026): první veřejná
    /// regata poháru od dneška dál v ročnících, kde má loď přihlášku, a jestli
    /// na ni loď jede. Pro posádku bez účtu, proto bez důvodů a bez jmen.
    /// <para>
    /// <b>Klíč na regatu</b> (<see cref="KlicLodi.PlatiDo"/>) vidí jen svou
    /// regatu: příští přihláška půjčovní lodi patří jinému kapitánovi a jeho
    /// posádce. Smazaná regata nechá klíč bez <c>ZavodId</c>, a pak není nic.
    /// </para>
    /// </summary>
    public async Task<NejblizsiRegataDto?> NejblizsiAsync(KlicLodi klic, CancellationToken ct)
    {
        var dnes = Praha.Den(cas.GetUtcNow());
        var lod = await db.Lode.Where(l => l.Id == klic.LodId).Select(l => l.Nazev).FirstOrDefaultAsync(ct);
        if (lod is null) return null;

        var regaty = db.Zavody.Where(z =>
            z.Publikovano && z.Serie!.Publikovano
            && z.Druh == DruhZastavky.Pohar
            && z.Stav != StavZavodu.Zruseny
            && (z.DatumKonce ?? z.Datum) >= dnes);

        if (klic.PlatiDo is not null)
        {
            if (klic.ZavodId is not { } jen) return null;
            regaty = regaty.Where(z => z.Id == jen);
        }
        else
        {
            var rocniky = db.Prihlasky
                .Where(p => p.LodId == klic.LodId && p.Stav != StavPrihlasky.Deaktivovana)
                .Select(p => p.SerieId);
            regaty = regaty.Where(z => rocniky.Contains(z.SerieId));
        }

        var zavod = await regaty.Include(z => z.Serie)
            .OrderBy(z => z.Datum).ThenBy(z => z.Poradi)
            .FirstOrDefaultAsync(ct);
        if (zavod is null) return null;

        var ucast = await db.Ucasti
            .Where(u => u.ZavodId == zavod.Id && u.Prihlaska!.LodId == klic.LodId)
            .Select(u => (StavUcasti?)u.Stav)
            .FirstOrDefaultAsync(ct);

        return new NejblizsiRegataDto(
            zavod.Serie!.Slug, zavod.Slug, zavod.Nazev, zavod.Datum, zavod.DatumKonce, zavod.Stav,
            lod, ProPosadku(ucast));
    }

    /// <summary>Stav účasti, jak ho smí vidět posádka. Čistá funkce kvůli testu.</summary>
    public static StavLodiNaRegate ProPosadku(StavUcasti? stav) => stav switch
    {
        StavUcasti.Prihlasena or StavUcasti.Potvrzena => StavLodiNaRegate.Jede,
        StavUcasti.Pozadavek or StavUcasti.KDoplneni => StavLodiNaRegate.CekaNaRozhodciho,
        _ => StavLodiNaRegate.Neprihlasena,
    };

    /// <summary>
    /// <b>Která regata je dneska moje</b> — pro telefon spárovaný klíčem.
    ///
    /// <para>
    /// Bez tohohle by appka musela prohledávat ročníky a hádat, která
    /// regata se týká téhle lodi. Dnem se myslí den, ne okno: regata
    /// trvá od rána a posádka si obrazovku otevře dávno před rozpravou.
    /// </para>
    ///
    /// <para>
    /// <b>Vrací `null`, když dnes loď nikde nejede.</b> To není chyba —
    /// je to většina dnů v roce, a appka na to má vlastní obrazovku.
    /// </para>
    /// </summary>
    public async Task<ZavodnikDto?> DnesAsync(KlicLodi klic, CancellationToken ct)
    {
        if (await DnesniAsync(klic.LodId, ct) is not { } dnesek) return null;
        var (ucast, zavod, rozjizdka) = dnesek;

        return new ZavodnikDto(
            zavod.Serie!.Slug,
            zavod.Slug,
            zavod.Nazev,
            ucast.Prihlaska!.Lod!.Nazev,
            ucast.Prihlaska.Kategorie?.Nazev,
            ucast.Prihlaska.Lod.CisloPlachty,
            await PosadkaAsync(klic, ucast, ct),
            rozjizdka?.Cislo,
            rozjizdka?.Stav,
            rozjizdka?.StartV,
            Klice.Hlaseni.NahravatOd(rozjizdka?.StartV),
            rozjizdka is null ? null : await StavLodiAsync(rozjizdka.Id, ucast.Id, ct),
            await PokynyAsync(zavod.Id, rozjizdka, ct),
            zavod.KonecDneV is null
                ? null
                : KonecDne.Verejne(
                    zavod.KonecDneV, zavod.KonecDneDuvod, zavod.KonecDneRegataKonci,
                    await KonecDneSprava.PosledniRozpravaAsync(db, zavod.Id, ct), cas.GetUtcNow()),
            rozjizdka is { Stav: StavRozjizdky.Planovana, StartV: null } ? rozjizdka.OrientacniStartV : null);
    }

    /// <summary>
    /// <b>Dnešní regata téhle lodi a rozjížďka, která se jí zrovna týká.</b>
    /// <para>
    /// Odsud čte obrazovka posádky i hlášení telefonu (R3) — <b>jeden dotaz
    /// pro obojí schválně</b>: kdyby si každý hledal rozjížďku po svém,
    /// mohla by obrazovka ukazovat čas jedné a telefon se řídit časem jiné.
    /// </para>
    /// </summary>
    public async Task<(Ucast Ucast, Zavod Zavod, Rozjizdka? Rozjizdka)?> DnesniAsync(
        int lodId, CancellationToken ct)
    {
        // Pražský den, ne den v UTC: regata se koná podle místních hodin.
        // S UTC tu mezi pražskou půlnocí a jednou (v létě dvěma) ráno
        // regata v první den chyběla a den po ní ještě visela — doložil to
        // běh CI 48896019964 (12. 12. 2026, 00:15 v Praze).
        var dnes = Praha.Den(cas.GetUtcNow());

        var ucast = await db.Ucasti
            .Include(u => u.Zavod!).ThenInclude(z => z.Serie)
            .Include(u => u.Prihlaska!).ThenInclude(p => p.Lod)
            .Where(u => u.Prihlaska!.LodId == lodId
                        && u.Zavod!.Datum <= dnes
                        && (u.Zavod.DatumKonce ?? u.Zavod.Datum) >= dnes
                        && u.Zavod.Stav != StavZavodu.Zruseny)
            .OrderBy(u => u.Zavod!.Datum)
            .FirstOrDefaultAsync(ct);
        if (ucast?.Zavod is null) return null;

        var zavod = ucast.Zavod;

        // Rozjížďka, která se zrovna týká: běžící, jinak nejbližší
        // plánovaná. Dojeté nezajímají — posádka se ptá „co teď".
        var rozjizdka = await db.Rozjizdky
            .Where(r => r.ZavodId == zavod.Id
                        && (r.Stav == StavRozjizdky.Probiha || r.Stav == StavRozjizdky.Planovana))
            .OrderByDescending(r => r.Stav == StavRozjizdky.Probiha)
            .ThenBy(r => r.Cislo)
            .FirstOrDefaultAsync(ct);

        return (ucast, zavod, rozjizdka);
    }

    /// <summary>
    /// Telefony na lodi, v pořadí vydání klíče.
    /// <para>
    /// <b>Klíč bez jména zůstává</b>, jen bezejmenný: *„posádka jen QR,
    /// maximálně jméno, aby se vědělo"* (Filip) — a telefon, který vysílá,
    /// se v počtu musí objevit, i když mu kapitán jméno nenapsal. Vynechat
    /// ho by znamenalo, že *„2 ze 3 vysílají"* sedí jen někdy.
    /// </para>
    /// <para>
    /// <b>Odepnutý klíč tu není.</b> „Dneska nejedu" znamená, že ten telefon
    /// do pole nepatří — a kdyby zůstal, hlásil by se jako chybějící.
    /// </para>
    /// </summary>
    private async Task<IReadOnlyList<ClenPosadkyDto>> PosadkaAsync(
        KlicLodi muj, Ucast ucast, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();

        var role = await RoleTelefonuAsync(db, muj.LodId, ucast.KormidelnikId, ct);

        var klice = await db.Klice
            .Where(k => k.LodId == muj.LodId && k.OdebranV == null && k.Sleduje)
            .OrderBy(k => k.VydanV)
            .Select(k => new { k.Id, k.Jmeno, k.BaterieProcent, k.PosledniPouzitiV })
            .ToListAsync(ct);

        return klice.Select(k => new ClenPosadkyDto(
                k.Jmeno,
                k.Id == muj.Id,
                k.BaterieProcent,
                k.PosledniPouzitiV,
                k.PosledniPouzitiV != null
                && ted - k.PosledniPouzitiV.Value <= Klice.Hlaseni.JesteCerstve,
                role.GetValueOrDefault(k.Id)))
            .ToList();
    }

    /// <summary>
    /// Role každého připnutého telefonu lodi na dnešní regatě.
    /// <para>
    /// Jedno místo pro dva čtenáře: kartu závodníka (kdo je na palubě kdo)
    /// a výběr ukázané polohy (<c>Polohy.VyberPolohy</c>, pravidlo 2b
    /// „pravdu má kapitán“). Kdyby si každý počítal roli sám, tvrdila by
    /// karta „kapitán“ o telefonu, který mapa bere jako posádku.
    /// </para>
    /// </summary>
    public static async Task<Dictionary<int, RolePosadky?>> RoleTelefonuAsync(
        AppDbContext db, int lodId, int? kormidelnikOsobaId, CancellationToken ct)
    {
        var kormidelnik = kormidelnikOsobaId is null
            ? null
            : await db.Osoby.Where(o => o.Id == kormidelnikOsobaId)
                .Select(o => o.UserId).FirstOrDefaultAsync(ct);
        var kapitani = await db.VazbyKLodim
            .Where(v => v.LodId == lodId
                        && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan))
            .Select(v => v.UzivatelId)
            .ToListAsync(ct);
        // <b>Půjčovní loď kapitána nemá; jeho telefon je klíč kormidelníka</b>
        // (konzilium půjčovní lodi, bod 2): pravidlo 2b „pravdu má kapitán“
        // ho proto bere jako kapitánův, i bez účtu. U ostatních lodí jen
        // u dočasného kapitána od stolu (níž); jinak role stojí na účtu.
        var pujcovni = await db.Lode.AnyAsync(l => l.Id == lodId && l.Pujcovni, ct);

        var klice = await db.Klice
            .Where(k => k.LodId == lodId && k.OdebranV == null && k.Sleduje)
            .Select(k => new
            {
                k.Id, k.DrzitelUcetId,
                Kormidelnika = k.Kormidelnik && k.VydalKlicId == null,
                k.VydalUcetId, k.ZavodId,
            })
            .ToListAsync(ct);

        // <b>Dočasný kapitán lodi bez značky</b> (prezence, 12. 12. 2026):
        // klíč kormidelníka je kapitánův jen tehdy, když ho od stolu vydal
        // ten, kdo to pořád smí — stejná mez jako u vydávání posádce
        // (<see cref="Klice.KlicKormidelnika.VydalPoradatelAsync"/>).
        var docasni = new HashSet<int>();
        if (!pujcovni)
            foreach (var k in klice.Where(k => k.Kormidelnika && k.ZavodId != null))
                if (await Klice.KlicKormidelnika.VydalPoradatelAsync(db, k.VydalUcetId, k.ZavodId!.Value, ct))
                    docasni.Add(k.Id);

        return klice.ToDictionary(
            k => k.Id,
            k => k.DrzitelUcetId is { } ucet && ucet == kormidelnik ? RolePosadky.Kormidelnik
                : k.Kormidelnika && (pujcovni || docasni.Contains(k.Id)) ? (RolePosadky?)RolePosadky.Kapitan
                : k.DrzitelUcetId is { } u && kapitani.Contains(u) ? RolePosadky.Kapitan
                : null);
    }

    /// <summary>
    /// <b>Jak loď eviduje rozhodčí</b>, jednou větou.
    ///
    /// <para>
    /// Pořadí je nejsilnější: kdo dojel, o ničem jiném číst nepotřebuje.
    /// Pak kód (OCS, DNF), pak nevykonaný trest — ten je jediný, se
    /// kterým posádka ještě může něco udělat, takže musí být vidět dřív
    /// než vykonaný.
    /// </para>
    /// </summary>
    private async Task<StavLodiDto?> StavLodiAsync(int rozjizdkaId, int ucastId, CancellationToken ct)
    {
        var v = await db.Vysledky
            .Where(x => x.RozjizdkaId == rozjizdkaId && x.UcastId == ucastId)
            .Select(x => new { x.PoradiVCili, x.Kod, x.DojezdV })
            .FirstOrDefaultAsync(ct);

        if (v?.PoradiVCili is { } misto)
            return new StavLodiDto($"Dojela {misto}.", v.DojezdV);

        if (v?.Kod is { } kod)
            return new StavLodiDto(VetaKodu(kod), v.DojezdV);

        // <b>Přes čáru</b> (ZA1-2, Filip 14. 12. 2026): hned za kódem, před
        // trestem. Svítí, dokud se loď nevrátí a rozhodčí to neodklepne,
        // jako jakýkoli jiný trest — startem samo nezmizí; OCS z toho
        // udělá až velitel. „Vrátili jste se" zůstane do startu.
        var prihlaska = db.Ucasti.Where(x => x.Id == ucastId).Select(x => x.PrihlaskaId);
        var predcasny = await db.UkonyPredcasnehoStartu
            .Where(u => u.RozjizdkaId == rozjizdkaId && prihlaska.Contains(u.PrihlaskaId)
                        && u.VzatoZpetV == null)
            .OrderByDescending(u => u.KdyV).ThenByDescending(u => u.Id)
            .Select(u => new { u.Druh, u.KdyV, u.Rozjizdka!.StartV, u.Rozjizdka.Stav, u.Rozjizdka.Zavod!.DelkaProceduryMin })
            .Take(2)
            .ToListAsync(ct);
        if (predcasny.FirstOrDefault() is { } posledni)
        {
            if (posledni.Druh == DruhPredcasnehoStartu.PresCaru
                && PredcasneStarty.PresCaruPlati(posledni.KdyV, posledni.StartV, posledni.DelkaProceduryMin))
                return new StavLodiDto("Jste přes čáru — hrozí OCS. Vraťte se za startovní čáru.", posledni.KdyV)
                {
                    Vystraha = true,
                };
            if (posledni.Druh == DruhPredcasnehoStartu.Odcineni
                && posledni.Stav == StavRozjizdky.Planovana
                && predcasny.ElementAtOrDefault(1) is { Druh: DruhPredcasnehoStartu.PresCaru } pred
                && PredcasneStarty.PresCaruPlati(pred.KdyV, pred.StartV, pred.DelkaProceduryMin))
                return new StavLodiDto("Vrátili jste se za čáru. OCS nehrozí.", posledni.KdyV);
        }

        var trest = await db.TrestyZaJizdy
            // Vzatý zpět trest se posádce nepočítá (Z5): byl to omyl.
            .Where(t => t.RozjizdkaId == rozjizdkaId && t.UcastId == ucastId && t.VzatoZpetV == null)
            .OrderBy(t => t.VykonanoV != null).ThenByDescending(t => t.UlozenoV)
            .Select(t => new { t.Druh, t.UlozenoV, t.VykonanoV })
            .FirstOrDefaultAsync(ct);

        if (trest is not null)
        {
            var otacek = trest.Druh == DruhTrestu.Otacka360 ? "360°" : "720°";
            return new StavLodiDto(
                // <b>Věta řekne, co má posádka udělat</b> (Filip,
                // 11. 12. 2026: *„ta loď se musí dozvědět, že je v trestu
                // a že to odčinila"*). „Nevykonán" byl stav, ne pokyn:
                // kdo ho čte, pozná, že něco visí, ale ne že to má
                // odkroužit. Jediná posádka s tím může něco udělat.
                trest.VykonanoV is null
                    ? $"Trest {otacek} — odkružit, pak jet dál"
                    : $"Trest {otacek} — odčiněno",
                trest.VykonanoV ?? trest.UlozenoV);
        }

        var jede = await db.Rozjizdky
            .Where(r => r.Id == rozjizdkaId && r.Stav == StavRozjizdky.Probiha)
            .Select(r => r.StartV)
            .FirstOrDefaultAsync(ct);

        return jede is null ? null : new StavLodiDto("Odstartovala · na trati", jede);
    }

    /// <summary>Co kód znamená pro posádku — ne zkratka, věta.</summary>
    private static string VetaKodu(KodVysledku kod) => kod switch
    {
        KodVysledku.Ocs => "OCS — předčasný start",
        KodVysledku.Dnf => "DNF — nedokončila",
        KodVysledku.Dns => "DNS — nestartovala",
        KodVysledku.Dsq => "DSQ — diskvalifikace",
        KodVysledku.Ret => "Odstoupila",
        _ => kod.ToString().ToUpperInvariant(),
    };

    /// <summary>
    /// <b>Pokyny komise pro běžící rozjížďku.</b> Veřejně, protože
    /// posádka je musí vidět na vodě — dosud žily jen pod `/sprava`.
    /// <para>
    /// Pokyn s rozsahem <see cref="RozsahPokynu.Den"/> (R41) platí i pro
    /// další rozjížďky téže regaty: vesty a zákaz spinakrů komise vyhlašuje
    /// na den, ne na jednu rozjížďku. Bere se z rozjížděk s číslem nejvýš
    /// dnešním a vyhlášený téhož pražského dne.
    /// </para>
    /// </summary>
    /// <summary>
    /// Pokyny pro posádku: všechno vyhlášené k rozjížďce, která se týká,
    /// a pokyny na celý den. <b>Bez takové rozjížďky</b> (mezi rozjížďkami,
    /// když další ještě není ohlášená) zůstávají pokyny na den (DR10):
    /// vesty vyhlášené ráno platí do půlnoci.
    /// </summary>
    private async Task<IReadOnlyList<PokynDto>> PokynyAsync(
        int zavodId, Rozjizdka? rozjizdka, CancellationToken ct)
    {
        var dnes = Praha.Den(cas.GetUtcNow());
        var od = Praha.Pulnoc(dnes);
        var id = rozjizdka?.Id ?? 0;
        var cislo = rozjizdka?.Cislo ?? int.MaxValue;
        var radky = await db.UkonyZaJizdy
            .Where(u => u.RozjizdkaId == id
                        || (u.Druh == DruhUkonu.Pokyn && u.Rozsah == RozsahPokynu.Den
                            && u.Rozjizdka!.ZavodId == zavodId
                            && u.Rozjizdka.Cislo <= cislo
                            && u.VyhlasenoV >= od))
            .OrderBy(u => u.VyhlasenoV).ThenBy(u => u.Id)
            .Select(u => new { u.Druh, u.Poznamka, u.VlajkaY, u.VyhlasenoV, u.Rozsah })
            .ToListAsync(ct);
        var pokyny = radky
            .Where(u => Praha.Den(u.VyhlasenoV) == dnes || u.Rozsah == RozsahPokynu.Rozjizdka)
            .Select(u => new PokynDto(u.Druh.ToString(), VetaPokynu(u.Druh, u.Poznamka), u.VyhlasenoV)
            {
                Vlajka = u.Druh switch
                {
                    DruhUkonu.ZmenaUseku => "C",
                    DruhUkonu.ChybejiciZnacka => "M",
                    _ => u.VlajkaY ? "Y" : null,
                },
                NaCelyDen = u.Rozsah == RozsahPokynu.Den,
            })
            .ToList();

        // <b>Zkrácení dráhy jako další pokyn</b> (ZA1-4, Filip 14. 12. 2026).
        // Na kartě posádky stojí tam, kde C a M — posádka je zvyklá hledat
        // tam, co komise vyhlásila. Větu i vlajku skládá server, takže ho
        // uvidí i telefon se starším balíčkem. Zrušené zkrácení zmizí samo:
        // trať pak zkrácená není.
        // Před první rozjížďkou (pokyn komise jde vyhlásit už ráno, DR10)
        // rozjížďka není — a co není, zkrácené být nemůže.
        if (rozjizdka is null) return pokyny;
        var zkraceni = await db.Trate
            .Where(x => x.RozjizdkaId == rozjizdka.Id && x.ZkracenoUPrvkuId != null)
            .OrderByDescending(x => x.ZkracenoV)
            .Select(x => new
            {
                x.ZkracenoV,
                Nazev = x.ZkracenoUPrvku!.NazevA ?? x.ZkracenoUPrvku.BojeA!.Nazev,
            })
            .FirstOrDefaultAsync(ct);
        if (zkraceni?.ZkracenoV is { } kdy)
        {
            pokyny.Add(new PokynDto("Zkraceno", VetaZkraceni(zkraceni.Nazev), kdy) { Vlajka = "S" });
            pokyny.Sort((a, b) => a.VyhlasenoV.CompareTo(b.VyhlasenoV));
        }

        return pokyny;
    }

    /// <summary>
    /// Věta zkrácení dráhy (ZPJ 32.2), jak ji čte posádka. Jméno značky
    /// stojí za dvojtečkou v prvním pádě — „cíl u Návětrná 1" by se
    /// skloňovat muselo, a jména značek si píše rozhodčí sám.
    /// </summary>
    public static string VetaZkraceni(string? znacka) =>
        string.IsNullOrWhiteSpace(znacka) ? "Dráha zkrácena" : $"Dráha zkrácena · cíl: {znacka}";

    /// <summary>Věta pokynu pro posádku. U pokynu komise je to jeho text.</summary>
    public static string VetaPokynu(DruhUkonu druh, string? poznamka) => druh switch
    {
        DruhUkonu.ZmenaUseku => "Změna následujícího úseku dráhy",
        DruhUkonu.ChybejiciZnacka => "Chybějící nebo posunutá značka",
        _ => poznamka ?? "Pokyn komise",
    };
}
