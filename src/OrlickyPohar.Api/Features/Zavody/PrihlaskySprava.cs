using System.Globalization;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Bodovani;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using Vypocet = OrlickyPohar.Api.Features.Bodovani.Bodovani;
using Kontakty = OrlickyPohar.Api.Features.Lode.Kontakty;
using KontaktOsoby = OrlickyPohar.Api.Features.Lode.KontaktOsoby;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Loď ročníku a její vztah k zastávce. <c>Stav</c> prázdný znamená, že na
/// zastávku přihlášená není.
/// </summary>
public record LodNaZastavceDto(
    int PrihlaskaId,
    string Lod,
    string? CisloPlachty,
    string? TypLodi,
    string Majitel,
    string Kategorie,
    StavUcasti? Stav,
    bool MaVysledky,
    IReadOnlyList<StavUcasti> MozneStavy,
    // Důvod poslední změny, třeba co má kapitán doplnit. Aditivně.
    string? Duvod = null,
    // Co přišlo s přihláškou. Kontakty vidí jen pořadatel a rozhodčí —
    // tahle odpověď je jen pro ně (plán, Veřejné přihlášky lodí).
    string? Kapitan = null,
    string? Email = null,
    string? Telefon = null,
    string? Posadka = null,
    string? Poznamka = null,
    DateTimeOffset? PodanoV = null,
    bool Zaplaceno = false,
    string? StartovnePoznamka = null,
    IReadOnlyList<ZmenaUcastiDto>? Historie = null,
    // Požadavek nebo odmítnutou přihlášku bez výsledků jde smazat — nesmysl
    // z webu se nemá válet ve frontě ani jako odmítnutý.
    bool SmiSmazat = false,
    // Id lodi, ne přihlášky: připojovací kód se vystavuje lodi, která žije
    // napříč ročníky. Obrazovka přihlášek je jediné místo, kde má pořadatel
    // loď před sebou (Filip, 4. 10. 2026). Aditivně, na konci.
    int LodId = 0,
    /// <summary>
    /// Kdy kapitán potvrdil souhlas s pravidly a vlastním nebezpečím —
    /// <c>null</c>, když ho tahle loď <b>nemá</b> (nález R9, 28. 10. 2026).
    /// <para>
    /// Vydává se pořadateli a rozhodčímu, ne veřejně: u poháru, který
    /// pořadatelsky ofiko není, je to jediná vazba závodníka na pravidla,
    /// takže ten, kdo regatu vede, má vidět, které lodě ji nemají — a lodě
    /// z importu ji nemají skoro všechny.
    /// </para>
    /// </summary>
    DateTimeOffset? SouhlasV = null,
    /// <summary>
    /// Rozhodl o lodi na téhle regatě naposledy rozhodčí? Pak to pořadatel
    /// nepřepíše (<see cref="Prihlasky.RozhodlRozhodci"/>) a obrazovka to
    /// musí říct u lodi, ne až chybou po klepnutí. Aditivně, na konci.
    /// </summary>
    bool RozhodlRozhodci = false,
    /// <summary>
    /// Požadavek poslal schválený kapitán ze svého účtu
    /// (<see cref="PrihlaskaKapitana"/>), ne neznámý člověk z formuláře.
    /// Loď už je prověřená — stačí potvrdit, že na téhle regatě je.
    /// </summary>
    bool ZUctuKapitana = false,
    /// <summary>Počet osob na palubě z přihlášky (ZÁVĚR posádka na regatu, bod 5).</summary>
    int? PocetOsob = null,
    /// <summary>Posádka na regatu jménem — jen ti, kdo nejsou stálá posádka.</summary>
    IReadOnlyList<ClenPosadkyNaRegatuDto>? Clenove = null,
    /// <summary>
    /// <b>Konflikt rolí</b>: člen téhle posádky je na regatě kapitánem jiné
    /// lodi. Rozhoduje rozhodčí nebo pořadatel (Filip, 9. 12. 2026).
    /// </summary>
    IReadOnlyList<KonfliktRoleDto>? Konflikty = null,
    /// <summary>
    /// Loď nemá majitele ani kapitána s účtem. U stolu ji pořadatel nebo
    /// rozhodčí smí dát kapitánovi do appky (<see cref="Lode.KapitanUStoluSprava"/>).
    /// Aditivně, na konci.
    /// </summary>
    bool BezKapitana = false,
    /// <summary>
    /// Značka půjčovní lodi (konzilium půjčovní lodi, bod 3): řádek prezence
    /// pak místo kapitána nabízí QR na regatu a nese slovo „půjčovní“.
    /// </summary>
    bool Pujcovni = false,
    /// <summary>
    /// Kolik klíčů na regatu (telefonů) loď na téhle regatě má, neodebraných.
    /// U půjčovní lodi stojí v listině místo stavu kapitána.
    /// </summary>
    int QrNaRegatu = 0,
    /// <summary>
    /// <b>Loď bez značky, jejíž majitel není nikdo z přihlášky</b> (bod 4):
    /// bez kapitána s účtem a kormidelník regaty není majitel. Hlavní úkon
    /// řádku pak není „Do appky“ (to by z cizího člověka udělalo trvalého
    /// kapitána), ale QR na regatu.
    /// </summary>
    bool VypadaJakoPujcovni = false,
    /// <summary>
    /// Loď bez značky nese číslo plachty půjčovní lodi — název té půjčovní
    /// lodi, ať si toho stůl všimne (bod 6). Jinak <c>null</c>.
    /// </summary>
    string? PlachtaPujcovni = null,
    /// <summary>
    /// <b>Loď má na téhle regatě dočasného kapitána</b> (prezence, Filip
    /// 12. 12. 2026): klíč kormidelníka od stolu, nebo jeho QR, které ještě
    /// nikdo nenaskenoval a pořád platí. Krok „Kapitán“ prezence je pak
    /// hotový i u lodi bez kapitána s účtem. Aditivně, na konci.
    /// </summary>
    bool DocasnyKapitan = false,
    /// <summary>
    /// <b>Profil lodi pro schválení</b> (PL6, 14. 12. 2026): co rozhodčí
    /// potřebuje vidět, aby přihlášku z webu schválil bez odchodu jinam.
    /// Aditivně.
    /// </summary>
    ProfilLodiDto? Profil = null);

/// <summary>
/// Profil lodi v řádku přihlášky (PL6-2 až PL6-4).
/// </summary>
/// <param name="PoznavaciZnak">Znak z přihlášky, jinak znak lodi.</param>
/// <param name="NovaLod">Loď ještě žádnou regatu poháru nejela: nové je všechno.</param>
/// <param name="RegatVRocniku">Kolik regat ročníku loď jela před touhle.</param>
/// <param name="PrihlasujeJiny">Přihlášku poslal účet, který u lodi není majitel ani kapitán.</param>
/// <param name="Nove">
/// Co je proti minulé regatě lodi nové: <c>znak</c>, <c>kapitan</c>.
/// U nové lodi prázdné, tam je nové všechno.
/// </param>
/// <param name="ZmenaKapitana">
/// Proč loď přihlašuje někdo jiný než její kapitán (PL1-8). U koupě
/// schválení přihlášky loď předá a starou posádku i telefony odpojí.
/// </param>
/// <param name="Druh">Druh lodi z jednotné přihlášky (PL1-2).</param>
public record ProfilLodiDto(
    string? PoznavaciZnak, bool NovaLod, int RegatVRocniku, bool PrihlasujeJiny, IReadOnlyList<string> Nove,
    DuvodZmenyKapitana? ZmenaKapitana = null, DruhLodiNaRegatu? Druh = null);

/// <summary>Člen posádky, který je na téže regatě kapitánem jiné lodi.</summary>
public record KonfliktRoleDto(int ClenId, string Veta);

/// <summary>
/// Jedna změna stavu pro obrazovku. <c>Kdo</c> prázdný znamená „z webu".
/// <c>Rozhodci</c>: změnu udělal rozhodčí ze své role, ne pořadatel.
/// </summary>
public record ZmenaUcastiDto(
    StavUcasti? Ze, StavUcasti Na, DateTimeOffset Kdy, string? Kdo, string? Duvod, bool Rozhodci = false);

public record StartovneVstup(bool Zaplaceno, string? Poznamka = null);

/// <summary>
/// Přihlášky jedné zastávky. Vypisují se všechny lodě ročníku: z nich se
/// přihlašuje, a zastávka bez jediné přihlášky by jinak neměla co nabídnout.
/// </summary>
public record PrihlaskyZastavkyDto(
    string Serie,
    string SerieNazev,
    string Zavod,
    string ZavodNazev,
    StavZavodu StavZavodu,
    bool SmiSpravovat,
    string? ProcNelze,
    IReadOnlyList<string> Kategorie,
    IReadOnlyList<LodNaZastavceDto> Lode);

/// <summary>Přihlásit loď z ročníku (<c>PrihlaskaId</c>), nebo novou loď. Jedno z toho.</summary>
public record PrihlaseniVstup(
    int? PrihlaskaId = null,
    NovaLodVstup? NovaLod = null,
    /// <summary>
    /// Vím, že výsledky jsou venku, a chci loď přidat i tak.
    /// <para>
    /// <b>Není to formalita.</b> Počet přihlášených vstupuje do bodů za
    /// kódy (A5.2) i za neúčast v seriálu, takže přidáním lodi se změní
    /// zisk lodím, které mají v už vyhlášené regatě DNF nebo OCS — a to
    /// bez jediného zásahu do zápisu, který je přitom zamčený.
    /// </para>
    /// </summary>
    bool Potvrzeno = false,
    /// <summary>
    /// Kapitán pořadateli potvrdil souhlas s pravidly a vlastním nebezpečím
    /// (<see cref="Souhlas.ZaKapitana"/>).
    /// <para>
    /// <b>Nepovinné, a nevynucuje se</b> (nález R9, 28. 10. 2026). Veřejný
    /// formulář bez souhlasu neprojde, protože tam ho dává kapitán sám;
    /// tady ho zaznamenává pořadatel za něj, a loď, která se domluví
    /// telefonem na startu, se zapsat musí i tak. Co se nepotvrdí, zůstane
    /// nezaznamenané — prázdno je pravda, kdežto dosazený souhlas je
    /// doklad o něčem, co se nestalo.
    /// </para>
    /// </summary>
    bool Souhlas = false,
    /// <summary>
    /// <b>Přihlášení na místě</b> (prezence, Filip 12. 12. 2026): loď stojí
    /// u stolu, takže se zapíše rovnou jako na místě (<see cref="StavUcasti.Potvrzena"/>).
    /// Obojí v jedné transakci — napůl stav „zapsaná, ale nepotvrzená“
    /// nevznikne. Loď, která už na místě je, zůstane. Aditivně, na konci.
    /// </summary>
    bool NaMiste = false);

public record StavUcastiVstup(StavUcasti Stav, string? Duvod = null);

/// <summary>
/// Čtení a zápis přihlášek lodí na zastávku.
/// <para>
/// <b>Přihlášení na zastávku dělá z lodi účastníka ročníku.</b> Filip,
/// 10. 9. 2026: loď smí přijet i mimo ročník. Dostane celoroční přihlášku
/// s kategorií, jako by jela od začátku — model tím zůstává, jak je,
/// protože kategorii nese přihláška, ne účast.
/// </para>
/// <para>
/// <b>Neúčast na dřívějších zastávkách se dopočítává v průběžném pořadí.</b>
/// Rozhodčí odpověděl 22. 9. 2026: je to tolik bodů, kolik lodí kategorie
/// bylo do závodu <b>přihlášeno</b> — i těch, které se nedostavily
/// (<c>Bodovani.PrihlasenaDoZavodu</c>), ne kolik jich jelo. Plán, oddíl
/// <i>Pravidla seriálu od rozhodčího</i>.
/// Kdo neúčast dostane, plyne z přihlášky do ročníku, a ta žádné datum nemá
/// — loď přihlášená uprostřed ročníku má DNC i na dřívějších zastávkách.
/// Do odpovědi se schválně nic nezapisuje: pořadí je odvozené, ne uložené.
/// </para>
/// </summary>
public class PrihlaskySprava(AppDbContext db, TimeProvider cas)
{
    private const string NeniPoradatel = "Lodě na regatu přihlašuje její pořadatel.";

    public async Task<PrihlaskyZastavkyDto> PrehledAsync(
        int zavodId, bool poradatel, CancellationToken ct, bool rozhodci = false)
    {
        var zavod = await db.Zavody
            .Where(z => z.Id == zavodId)
            .Select(z => new
            {
                z.Slug, z.Nazev, z.Stav, z.Druh, z.SerieId,
                Serie = z.Serie!.Slug, SerieNazev = z.Serie.Nazev,
            })
            .FirstAsync(ct);

        var kategorie = await db.Kategorie
            .Where(k => k.SerieId == zavod.SerieId)
            .OrderBy(k => k.Poradi)
            .Select(k => k.Nazev)
            .ToListAsync(ct);

        var zamek = Kalendar.ProcNejdePoharove(zavod.Druh) ?? Prihlasky.ProcNejdeNaZavod(zavod.Stav);
        var poRozprave = await PoRozpraveAsync(zavodId, ct);
        var kdo = Kdo(poradatel, rozhodci, zamek is not null, poRozprave);

        // Obrazovka musí říct, **proč** nejde psát, a důvody jsou tři:
        // regata na to není ve stavu, rozprava už proběhla, nebo tu ten
        // člověk nemá co pohledávat. Pořadí je od nejobecnějšího.
        var procNelze = zamek ?? (poRozprave
            ? rozhodci ? null : Prihlasky.PoRozprave
            : poradatel ? null : NeniPoradatel);

        return new PrihlaskyZastavkyDto(
            zavod.Serie, zavod.SerieNazev, zavod.Slug, zavod.Nazev, zavod.Stav,
            procNelze is null, procNelze, kategorie,
            await LodeAsync(zavod.SerieId, zavodId, kdo, poRozprave, jenPrihlaska: null, ct));
    }

    /// <summary>
    /// Přihlásí loď na zastávku. <c>Nova</c> říká, jestli přihláška vznikla
    /// (nebo se obnovila zrušená) — druhé přihlášení téže lodi není chyba,
    /// jen se nic nezmění.
    /// </summary>
    public async Task<(LodNaZastavceDto? Lod, bool Nova, string? Chyba, bool ChcePotvrdit)> PrihlasAsync(
        int zavodId, PrihlaseniVstup vstup, CancellationToken ct, Guid? kdo = null,
        Prihlasky.Kdo role = Prihlasky.Kdo.Poradatel)
    {
        var zavod = await db.Zavody.FirstAsync(z => z.Id == zavodId, ct);

        if ((Kalendar.ProcNejdePoharove(zavod.Druh) ?? Prihlasky.ProcNejdeNaZavod(zavod.Stav)) is { } zamceno)
            return (null, false, zamceno, false);

        var poRozprave = await PoRozpraveAsync(zavodId, ct);
        if (Prihlasky.ProcNejdeDoListiny(poRozprave, role) is { } zamekListiny)
            return (null, false, zamekListiny, false);

        if ((vstup.PrihlaskaId is null) == (vstup.NovaLod is null))
            return (null, false, "Přihlas buď loď z ročníku, nebo novou loď — jedno z toho.", false);

        Prihlaska prihlaska;
        if (vstup.PrihlaskaId is { } id)
        {
            // Přihláška z cizího ročníku by přihlásila loď, která do něj nepatří.
            if (await db.Prihlasky.FirstOrDefaultAsync(p => p.Id == id && p.SerieId == zavod.SerieId, ct)
                is not { } nalezena)
                return (null, false, $"Přihláška {id} do ročníku nepatří.", false);

            prihlaska = nalezena;
        }
        else
        {
            var (nalezena, chyba) = await PrihlaskaNoveLodiAsync(zavod.SerieId, vstup.NovaLod!, ct);
            if (chyba is not null) return (null, false, chyba, false);
            prihlaska = nalezena!;
        }

        // <b>Zápis u stolu čeká na rozhodčího</b>, když regata pořadateli
        // schvalování nesvěřila (PL8, Filip 14. 12. 2026): loď se zapíše
        // jako požadavek a nová loď do ročníku jako čekající. Rozhodčí ji
        // pak zapíše týmž přechodem jako přihlášku z webu.
        var cekat = !Prihlasky.SmiSchvalit(role, zavod.PoradatelZapisujeVysledky);

        // <b>Zapsat neschválenou loď na regatu je schválit ji do poháru</b>
        // (Filip, 2. 12. 2026). Deaktivovanou ale ne — ta se vrací jen
        // vědomě, v přihláškách ročníku.
        var schvalit = prihlaska.Stav != StavPrihlasky.Schvalena;
        if (schvalit && PrihlaskyRocniku.ProcNejdeSchvalitPrihlasenim(
                prihlaska.Stav, KdoVRocniku(role),
                prihlaska.Id != 0 && await RozhodlORocnikuRozhodciAsync(prihlaska.Id, ct)) is { } zamekRocniku)
            return (null, false, zamekRocniku, false);

        var ucast = prihlaska.Id == 0
            ? null
            : await db.Ucasti.FirstOrDefaultAsync(u => u.ZavodId == zavodId && u.PrihlaskaId == prihlaska.Id, ct);

        // <b>Po publikaci se ptáme, nezakazujeme</b> (testovací session,
        // 16. 10. 2026). Pozdní přihláška je podporovaná cesta — loď se
        // domluví telefonem na startu a zapíše se dodatečně. Divné bylo,
        // že se u vyhlášené regaty stala potichu, přestože mění počet
        // přihlášených, ze kterého se počítají body za kódy i za neúčast.
        //
        // <b>Až tady, ne na začátku.</b> Zeptat se dřív znamenalo ptát se
        // i na požadavek, který stejně neprojde — a místo „loď patří do
        // jiné kategorie" by přišla otázka o publikaci.
        // <b>Přibude ten, kdo v počtu přihlášených ještě není.</b> Výčet
        // tu stál opsaný a hned se rozešel: „nedostavila se" do počtu
        // patří (<see cref="Vypocet.PrihlasenaDoZavodu"/>), takže
        // přepnutí zpátky na přihlášenou nic nepřidává a ptát se nemá —
        // přesně tak, jako se neptá druhé přihlášení téže lodi. Čte se
        // to proto z téhož seznamu, ze kterého se počítá.
        var pribude = ucast is null || !Vypocet.PrihlasenaDoZavodu.Contains(ucast.Stav);

        // Čekající zápis počet přihlášených nemění; zeptá se až schválení.
        if (pribude && !cekat && !vstup.Potvrzeno
            // Venku je i dojetá bez publikace, jako předběžná (Z2) —
            // rozepsané `Uznani.Venku`, aby se dotaz přeložil do SQL.
            && await db.Rozjizdky.AnyAsync(r => r.ZavodId == zavodId
                                                && (r.Publikovano
                                                    || (r.StavVysledku != StavVysledku.Eliminovano
                                                        && (r.Stav == StavRozjizdky.Dokoncena
                                                            || r.Zavod!.ProcesniDej))), ct))
            return (null, false,
                "Výsledky téhle regaty jsou venku. Přidáním lodi se změní počet přihlášených, "
                + "ze kterého se počítají body za kódy a za neúčast v seriálu — i lodím, "
                + "které už mají výsledek vyhlášený.", true);

        var rozhodci = role == Prihlasky.Kdo.Rozhodci;
        if (prihlaska.Id == 0)
            PrihlaskyRocniku.Zmen(prihlaska, cekat ? StavPrihlasky.Ceka : StavPrihlasky.Schvalena,
                cas.GetUtcNow(), kdo, rozhodci, vznik: true);
        else if (schvalit && !cekat)
            PrihlaskyRocniku.Zmen(prihlaska, StavPrihlasky.Schvalena, cas.GetUtcNow(), kdo, rozhodci);

        var zapsana = cekat ? StavUcasti.Pozadavek : StavUcasti.Prihlasena;
        var nova = true;
        if (ucast is null)
        {
            // PL15: nová účast si opíše znak lodi, cíl ho čte odtud.
            var znakLodi = prihlaska.Lod?.PoznavaciZnak
                           ?? await db.Lode.Where(l => l.Id == prihlaska.LodId)
                               .Select(l => l.PoznavaciZnak).FirstOrDefaultAsync(ct);
            ucast = new Ucast
            {
                ZavodId = zavodId, Prihlaska = prihlaska, Stav = zapsana, PoznavaciZnak = znakLodi,
            };
            db.Ucasti.Add(ucast);
            Zaznamenej(ucast, null, zapsana, kdo, null, rozhodci);
        }
        else if (ucast.Stav != zapsana
                 && ucast.Stav is StavUcasti.Zrusena or StavUcasti.Pozadavek or StavUcasti.KDoplneni
                     or StavUcasti.Odmitnuta or StavUcasti.Nedostavila)
        {
            // Odmítnutí nebo odhlášení od rozhodčího nesmí pořadatel obejít
            // tím, že loď přihlásí znovu — byla by to táž změna jinými dveřmi.
            if (!rozhodci && await RozhodlRozhodciAsync(ucast.Id, ct))
                return (null, false, Prihlasky.RozhodlRozhodci, false);

            // Loď, která na zastávce nebyla zapsaná, začíná znovu — pořadatel
            // ji má potvrdit, ne rovnou vrátit mezi jisté. Požadavek z webu
            // se přihlášením od pořadatele zapíše.
            Zaznamenej(ucast, ucast.Stav, zapsana, kdo, null, rozhodci);
            ucast.Stav = zapsana;
        }
        else
            nova = false;

        // Souhlas se jen <b>přidává</b>: jednou daný se odebráním
        // zaškrtávátka nemaže (nález R9, 28. 10. 2026). Je to doklad, a
        // doklad se nemaže úpravou formuláře — stejně jako se nemaže
        // vyvěšená směrnice, jen se stáhne.
        if (vstup.Souhlas && ucast.SouhlasV is null)
        {
            ucast.SouhlasV = cas.GetUtcNow();
            ucast.SouhlasVerze = Souhlas.Verze;
        }

        // <b>Na místě rovnou</b>: týž přechod a tatáž pravidla jako tlačítko
        // „Přijela“, jen v jednom uložení s přihlášením. Když přechod nejde,
        // neuloží se nic — ani přihlášení.
        if (vstup.NaMiste && ucast.Stav == StavUcasti.Prihlasena)
        {
            var maVysledky = ucast.Id != 0 && await db.Vysledky.AnyAsync(v => v.UcastId == ucast.Id, ct);
            var rozhodl = ucast.Id != 0 && await RozhodlRozhodciAsync(ucast.Id, ct);
            if (Prihlasky.ProcNejdePrepnout(StavUcasti.Prihlasena, StavUcasti.Potvrzena, maVysledky, role,
                    poRozprave, rozhodl) is { } nejdeNaMisto)
                return (null, false, nejdeNaMisto, false);
            Zaznamenej(ucast, StavUcasti.Prihlasena, StavUcasti.Potvrzena, kdo, null, rozhodci);
            ucast.Stav = StavUcasti.Potvrzena;
        }

        await db.SaveChangesAsync(ct);

        var lod = (await LodeAsync(zavod.SerieId, zavodId, role, poRozprave, jenPrihlaska: prihlaska.Id, ct)).Single();
        return (lod, nova, null, false);
    }

    /// <summary>
    /// Přepne loď na zastávce. Vrací (<c>null</c>, <c>null</c>), když loď na
    /// zastávku přihlášená není.
    /// </summary>
    public async Task<(LodNaZastavceDto? Lod, string? Chyba)> PrepniAsync(
        int zavodId, int prihlaskaId, StavUcasti na, CancellationToken ct,
        string? duvod = null, Prihlasky.Kdo role = Prihlasky.Kdo.Poradatel, Guid? kdo = null)
    {
        var zavod = await db.Zavody.FirstAsync(z => z.Id == zavodId, ct);

        if ((Kalendar.ProcNejdePoharove(zavod.Druh) ?? Prihlasky.ProcNejdeNaZavod(zavod.Stav)) is { } zamceno)
            return (null, zamceno);

        var ucast = await db.Ucasti
            .Include(u => u.Prihlaska)
            .FirstOrDefaultAsync(u => u.ZavodId == zavodId && u.PrihlaskaId == prihlaskaId, ct);
        if (ucast is null) return (null, null);

        var maVysledky = await db.Vysledky.AnyAsync(v => v.UcastId == ucast.Id, ct);
        var poRozprave = await PoRozpraveAsync(zavodId, ct);
        var rozhodl = await RozhodlRozhodciAsync(ucast.Id, ct);
        if (Prihlasky.ProcNejdePrepnout(ucast.Stav, na, maVysledky, role, poRozprave, rozhodl,
                zavod.PoradatelZapisujeVysledky) is { } chyba)
            return (null, chyba);
        if (ucast.Stav == na)
            return ((await LodeAsync(zavod.SerieId, zavodId, role, poRozprave, prihlaskaId, ct)).Single(), null);
        if (Prihlasky.ProcNejdeDuvod(na, duvod) is { } chybaDuvodu) return (null, chybaDuvodu);

        var prihlaska = ucast.Prihlaska!;
        var rozhodci = role == Prihlasky.Kdo.Rozhodci;
        var zapisuje = na is StavUcasti.Prihlasena or StavUcasti.Potvrzena;
        if (zapisuje && PrihlaskyRocniku.ProcNejdeSchvalitPrihlasenim(
                prihlaska.Stav, KdoVRocniku(role), await RozhodlORocnikuRozhodciAsync(prihlaska.Id, ct))
            is { } zamekRocniku)
            return (null, zamekRocniku);

        // PL8: neschválenou loď do poháru pořadatel bez přepínače neschválí
        // ani přepnutím. Čekající požadavek hlídá už ProcNejdePrepnout.
        if (zapisuje && prihlaska.Stav != StavPrihlasky.Schvalena
            && !Prihlasky.SmiSchvalit(role, zavod.PoradatelZapisujeVysledky))
            return (null, Prihlasky.SchvalujeRozhodci);

        // PL1-8, PL5-1: schválení koupě je zároveň předání lodi.
        if (zapisuje && ucast.ZmenaKapitana == DuvodZmenyKapitana.Koupe
            && await PredejKoupiAsync(ucast, prihlaska.LodId, rozhodci, kdo, ct) is { } chybaPredani)
            return (null, chybaPredani);

        var ze = ucast.Stav;
        Zaznamenej(ucast, ze, na, kdo, duvod, rozhodci);
        ucast.Stav = na;

        // Potvrzení neznámé lodi je zároveň schválení do poháru — loď
        // a kapitán jedním úkonem (Filip, 2. 12. 2026). Odmítnutí lodi,
        // která v poháru ještě nikdy nebyla, ji odmítá i z poháru: jinak by
        // visela ve frontě ročníku, na kterou už nikdo nečeká.
        if (zapisuje && prihlaska.Stav != StavPrihlasky.Schvalena)
            PrihlaskyRocniku.Zmen(prihlaska, StavPrihlasky.Schvalena, cas.GetUtcNow(), kdo, rozhodci);
        else if (na == StavUcasti.Odmitnuta && prihlaska.Stav == StavPrihlasky.Ceka
                 && !await db.Ucasti.AnyAsync(u => u.PrihlaskaId == prihlaska.Id && u.Id != ucast.Id
                                                   && u.Stav != StavUcasti.Odmitnuta, ct))
            PrihlaskyRocniku.Zmen(prihlaska, StavPrihlasky.Odmitnuta, cas.GetUtcNow(), kdo, rozhodci, duvod);

        if (ZpravaKapitanovi.Posila(ze, na))
            await ZaradZpravuKapitanoviAsync(zavod, ucast, ze, na, duvod, ct);

        // Změna i zpráva jedním uložením — outbox (Upozorneni/Odeslani.cs).
        await db.SaveChangesAsync(ct);

        return ((await LodeAsync(zavod.SerieId, zavodId, role, poRozprave, jenPrihlaska: prihlaskaId, ct)).Single(), null);
    }

    public const string KoupiPredavaRozhodci =
        "Koupenou loď předává jen rozhodčí ročníku. Schválí ji on.";

    /// <summary>
    /// <b>Předání koupené lodi schválením přihlášky</b> (PL1-8, Filip PL5-1).
    /// Převzetí jako v přihláškách ročníku (<see cref="PrevzetiLodi.RozhodniAsync"/>)
    /// a navíc se od lodi odpojí <b>i stará posádka a všechny telefony</b>,
    /// které nevydal kupec: s prodanou lodí odjíždí cizí lidé.
    /// </summary>
    private async Task<string?> PredejKoupiAsync(
        Ucast ucast, int lodId, bool rozhodci, Guid? kdo, CancellationToken ct)
    {
        var kupec = await db.Set<ZmenaUcasti>()
            .Where(z => z.UcastId == ucast.Id && z.Na == StavUcasti.Pozadavek && z.UzivatelId != null)
            .OrderByDescending(z => z.Id).Select(z => z.UzivatelId).FirstOrDefaultAsync(ct);
        if (kupec is not { } k) return null;
        var cekajici = await db.Naroky
            .Where(n => n.LodId == lodId && n.Prevzeti && n.RozhodnutoV == null)
            .OrderBy(n => n.Id).Select(n => (Guid?)n.UzivatelId).FirstOrDefaultAsync(ct);
        if (cekajici is null)
            // Předáno dřív (třeba v přihláškách ročníku), nebo žádost zmizela.
            return await db.Lode.AnyAsync(l => l.Id == lodId && l.Majitel!.UserId == k, ct)
                ? null
                : "Žádost o převzetí lodi už nečeká. Vrať přihlášku kapitánovi k doplnění.";
        if (cekajici != k)
            return "O tuhle loď žádá o převzetí ještě někdo jiný. Rozhodni to v přihláškách ročníku.";
        if (!rozhodci) return KoupiPredavaRozhodci;
        if (kdo is not { } rozhodl) return KoupiPredavaRozhodci;

        var ted = cas.GetUtcNow();
        if (await PrevzetiLodi.RozhodniAsync(db, ted, lodId, true, rozhodl, ct) is { } chyba) return chyba;

        await db.VazbyKLodim.Where(v => v.LodId == lodId && v.UzivatelId != k).ExecuteDeleteAsync(ct);
        await db.Klice.Where(x => x.LodId == lodId && x.OdebranV == null && x.VydalUcetId != k)
            .ExecuteUpdateAsync(x => x.SetProperty(y => y.OdebranV, ted), ct);
        await db.Pozvanky.Where(z => z.LodId == lodId && z.UplatnenaV == null && z.PlatiDo > ted && z.VydalUcetId != k)
            .ExecuteUpdateAsync(x => x.SetProperty(y => y.PlatiDo, ted), ct);
        return null;
    }

    /// <summary>
    /// Zařadí zprávu kapitánovi do outboxu. <b>Neukládá</b> — uloží ji
    /// <see cref="PrepniAsync"/> spolu se změnou stavu, takže buď obojí,
    /// nebo nic. Viz <see cref="ZpravaKapitanovi"/>.
    /// </summary>
    /// <summary>
    /// Řádek regaty v kalendáři ročníku (API-3, PL4): tam vede mail
    /// o rozhodnutí, protože tam kapitán vidí stav a smí přihlášku opravit.
    /// Kotva <c>regata-{slug}</c> je u řádku na stránce ročníku.
    /// </summary>
    public static string RadekKalendare(string serie, string zavod) => $"/serie/{serie}#regata-{zavod}";

    private async Task ZaradZpravuKapitanoviAsync(
        Zavod zavod, Ucast ucast, StavUcasti ze, StavUcasti na, string? duvod, CancellationToken ct)
    {
        var lodId = ucast.Prihlaska!.LodId;
        var lod = await db.Lode.Where(l => l.Id == lodId)
            .Select(l => new { l.Nazev, MajitelUcet = l.Majitel == null ? null : l.Majitel.UserId })
            .FirstAsync(ct);
        var serie = await db.Serie.Where(x => x.Id == zavod.SerieId).Select(x => x.Slug).FirstAsync(ct);

        // Push: majitel a kapitáni lodi z vazeb, a kdo požadavek poslal ze
        // svého účtu. Zařízení se hledají podle účtu (Zarizeni.UzivatelId),
        // nikdy podle veřejného odběru — důvod odmítnutí patří jen lodi.
        var ucty = await db.VazbyKLodim
            .Where(v => v.LodId == lodId && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan))
            .Select(v => v.UzivatelId)
            .ToListAsync(ct);
        var zadatel = await db.Set<ZmenaUcasti>()
            .Where(z => z.UcastId == ucast.Id && z.Na == StavUcasti.Pozadavek && z.UzivatelId != null)
            .OrderByDescending(z => z.Id).Select(z => z.UzivatelId).FirstOrDefaultAsync(ct);
        if (lod.MajitelUcet is { } m) ucty.Add(m);
        if (zadatel is { } z) ucty.Add(z);

        var upozorneni = new Upozorneni.UpozorneniSprava(db, cas);
        var text = ZpravaKapitanovi.Text(ze, na, lod.Nazev, duvod)!;
        var cesta = $"/serie/{serie}/zavody/{zavod.Slug}";
        // API-3 (14. 12. 2026): appka podle ročníku, regaty a lodi otevře
        // řádek regaty v kalendáři (PL4), stará jede dál po cestě.
        var data = new Dictionary<string, string>
        {
            ["serie"] = serie, ["zavod"] = zavod.Slug, ["lod"] = lodId.ToString(CultureInfo.InvariantCulture),
        };
        foreach (var ucet in ucty.Distinct())
            upozorneni.Zarad(Upozorneni.Odbery.Ucet(ucet), zavod.Nazev, text, cesta, data: data);

        // E-mail: kontakt z přihlášky, jinak poslední známý kontakt
        // kormidelníka — tentýž, který vidí pořadatel na kartě (LodeAsync).
        var email = ucast.KontaktEmail ?? await db.Set<KontaktOsoby>()
            .Where(k => k.OsobaId == ucast.KormidelnikId)
            .OrderByDescending(k => k.ZadanoV).Select(k => k.Email).FirstOrDefaultAsync(ct);
        if (ZpravaKapitanovi.Adresa(email) is { } adresa)
            upozorneni.ZaradEmail(adresa, $"{zavod.Nazev}: {lod.Nazev}", text, RadekKalendare(serie, zavod.Slug));
    }

    /// <summary>
    /// Lodě, kde je účet majitelem nebo kapitánem, a jak stojí vůči regatě.
    /// Viz <see cref="PrihlaskaKapitana"/>.
    /// </summary>
    public async Task<List<LodKapitanaNaRegatuDto>> LodeKapitanaAsync(
        int zavodId, Guid uzivatelId, CancellationToken ct)
    {
        var zavod = await db.Zavody.FirstAsync(z => z.Id == zavodId, ct);
        var zamceno = Kalendar.ProcNejdePoharove(zavod.Druh) ?? Prihlasky.ProcNejdeNaZavod(zavod.Stav);
        if (zamceno is null && await PoRozpraveAsync(zavodId, ct))
            zamceno = PoRozpraveZavreno;

        var lode = await db.Lode
            .Where(l => (l.Majitel != null && l.Majitel.UserId == uzivatelId)
                        || db.VazbyKLodim.Any(v => v.LodId == l.Id && v.UzivatelId == uzivatelId
                                                   && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan))
                        // PL1: loď, kterou přihlásil(a) jednotnou přihláškou (půjčená, koupená),
                        // ať jde přihlášku upravit, i když k lodi vazbu ještě nemá.
                        || db.Ucasti.Any(u => u.ZavodId == zavodId && u.Prihlaska!.LodId == l.Id && u.Druh != null
                                              && u.Zmeny.Any(z => z.Na == StavUcasti.Pozadavek && z.UzivatelId == uzivatelId)))
            .Select(l => new
            {
                l.Id, l.Nazev, l.CisloPlachty, l.PoznavaciZnak, l.Pujcovni,
                Vede = (l.Majitel != null && l.Majitel.UserId == uzivatelId)
                       || db.VazbyKLodim.Any(v => v.LodId == l.Id && v.UzivatelId == uzivatelId
                                                  && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan)),
                Rocnik = db.Prihlasky.Where(p => p.LodId == l.Id && p.SerieId == zavod.SerieId)
                    .Select(p => (StavPrihlasky?)p.Stav).FirstOrDefault(),
                Kategorie = db.Prihlasky.Where(p => p.LodId == l.Id && p.SerieId == zavod.SerieId)
                    .Select(p => p.Kategorie!.Nazev).FirstOrDefault(),
                // PL11-3: loňská kategorie, existuje-li letos.
                Lonska = db.Prihlasky.Where(p => p.LodId == l.Id && p.SerieId != zavod.SerieId)
                    .OrderByDescending(p => p.Serie!.Rok).Select(p => p.Kategorie!.Nazev)
                    .Where(n => db.Kategorie.Any(k => k.SerieId == zavod.SerieId && k.Nazev == n))
                    .FirstOrDefault(),
                Ucast = db.Ucasti.Where(u => u.ZavodId == zavodId && u.Prihlaska!.LodId == l.Id)
                    .Select(u => new
                    {
                        u.Stav, u.Druh, u.ZmenaKapitana, u.PocetOsob, u.Poznamka, u.PoznavaciZnak,
                        Kapitan = u.Kormidelnik == null ? null : u.Kormidelnik.UserId,
                    })
                    .FirstOrDefault(),
                PocetOsob = db.Ucasti.Where(u => u.Prihlaska!.LodId == l.Id && u.PocetOsob != null)
                    .OrderByDescending(u => u.PodanoV).Select(u => u.PocetOsob).FirstOrDefault(),
                // PL11-1: kdo kormidloval na poslední regatě lodi (i loni).
                KapitanZMinula = db.Ucasti
                    .Where(u => u.Prihlaska!.LodId == l.Id && u.ZavodId != zavodId
                                && u.Kormidelnik != null && u.Kormidelnik.UserId != null)
                    .OrderByDescending(u => u.Zavod!.Datum)
                    .Select(u => u.Kormidelnik!.UserId).FirstOrDefault(),
            })
            .ToListAsync(ct);

        return
        [
            .. lode.OrderBy(l => l.Nazev, Jmena.Cesky).Select(l =>
            {
                var regata = l.Ucast?.Stav;
                var smiUpravit = zamceno is null && regata is StavUcasti.Pozadavek or StavUcasti.KDoplneni
                    or StavUcasti.Prihlasena or StavUcasti.Potvrzena;
                var procNeJednotne = l.Ucast is not null
                    ? (smiUpravit ? null : zamceno ?? JednotnaPrihlaska.NejdeUpravit)
                    : l.Pujcovni ? "Loď z půjčovny se přihlašuje v Z půjčovny."
                    : l.Rocnik is null or StavPrihlasky.Ceka or StavPrihlasky.Schvalena ? zamceno
                    : PrihlaskaKapitana.ProcNeRocnik(l.Rocnik);
                return new LodKapitanaNaRegatuDto(
                    l.Id, l.Nazev, l.CisloPlachty, l.Rocnik, regata,
                    regata == StavUcasti.Pozadavek ? PrihlaskaKapitana.Ceka
                    : regata is { } r && Prihlasky.VerejneViditelna(r) ? "Loď už je na regatu přihlášená."
                    : PrihlaskaKapitana.ProcNeRocnik(l.Rocnik) ?? zamceno,
                    l.PocetOsob, l.PoznavaciZnak,
                    l.Kategorie ?? l.Lonska,
                    procNeJednotne,
                    l.Ucast is null
                        ? null
                        : new PodanaPrihlaskaDto(l.Ucast.Stav, l.Ucast.Druh, l.Ucast.ZmenaKapitana, l.Ucast.PocetOsob,
                            l.Ucast.Poznamka, l.Ucast.PoznavaciZnak,
                            l.Ucast.Kapitan is { } k ? PosadkaLodi.Ucet(k) : null, smiUpravit),
                    !l.Vede && !l.Pujcovni,
                    l.KapitanZMinula is { } kz ? PosadkaLodi.Ucet(kz) : null);
            }),
        ];
    }

    /// <summary>
    /// <b>Lodě z půjčovny</b>, jak stojí vůči regatě (konzilium půjčovní
    /// lodi, bod 6): výběr místo volného pole, aby překlep nezaložil druhou
    /// loď a nerozdělil body. Jen lodě se značkou, které v ročníku jsou.
    /// </summary>
    public async Task<List<LodKapitanaNaRegatuDto>> LodeZPujcovnyAsync(int zavodId, CancellationToken ct)
    {
        var zavod = await db.Zavody.FirstAsync(z => z.Id == zavodId, ct);
        var zamceno = Kalendar.ProcNejdePoharove(zavod.Druh) ?? Prihlasky.ProcNejdeNaZavod(zavod.Stav);
        if (zamceno is null && await PoRozpraveAsync(zavodId, ct))
            zamceno = PoRozpraveZavreno;

        var lode = await db.Prihlasky
            .Where(p => p.SerieId == zavod.SerieId && p.Lod!.Pujcovni && p.Stav == StavPrihlasky.Schvalena)
            .Select(p => new
            {
                p.LodId, Nazev = p.NazevLodi ?? p.Lod!.Nazev,
                CisloPlachty = p.NazevLodi != null ? p.CisloPlachty : p.Lod!.CisloPlachty,
                p.Stav, p.Lod!.PoznavaciZnak,
                Regata = db.Ucasti.Where(u => u.ZavodId == zavodId && u.PrihlaskaId == p.Id)
                    .Select(u => (StavUcasti?)u.Stav).FirstOrDefault(),
            })
            .ToListAsync(ct);

        return
        [
            .. lode.OrderBy(l => l.Nazev, Jmena.Cesky).Select(l => new LodKapitanaNaRegatuDto(
                l.LodId, l.Nazev, l.CisloPlachty, l.Stav, l.Regata,
                l.Regata == StavUcasti.Pozadavek ? PrihlaskaKapitana.Ceka
                : l.Regata is { } r && Prihlasky.VerejneViditelna(r) ? "Loď už je na regatu přihlášená."
                : zamceno, PoznavaciZnak: l.PoznavaciZnak)),
        ];
    }

    public const string PoRozpraveZavreno =
        "Rozprava už proběhla a přihlašování je zavřené. Ozvi se rozhodčímu přímo na place.";

    /// <summary>
    /// Přihláška schváleného kapitána na regatu (<see cref="PrihlaskaKapitana"/>).
    /// Vrací účast, nebo chybu k zobrazení.
    /// </summary>
    public async Task<(int? UcastId, string? Chyba)> ZUctuKapitanaAsync(
        int zavodId, Guid uzivatelId, PrihlaskaKapitanaVstup vstup, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        if (vstup.Posadka?.Trim().Length > PrihlaskaKapitana.PosadkaNejvic)
            return (null, $"Posádka má nejvýš {PrihlaskaKapitana.PosadkaNejvic} znaků.");
        if (vstup.Poznamka?.Trim().Length > PrihlaskaKapitana.PoznamkaNejvic)
            return (null, $"Poznámka má nejvýš {PrihlaskaKapitana.PoznamkaNejvic} znaků.");
        if (!vstup.Souhlas) return (null, Souhlas.Chybi);
        var (znak, chybaZnaku) = Zapis.UpravZnak(vstup.PoznavaciZnak);
        if (chybaZnaku is not null) return (null, chybaZnaku);

        var zavod = await db.Zavody.FirstAsync(z => z.Id == zavodId, ct);
        var lod = await db.Lode.Include(l => l.Majitel).FirstOrDefaultAsync(l => l.Id == vstup.LodId, ct);
        if (lod is null) return (null, "Taková loď tu není.");

        // <b>Půjčovní loď přihlásí kdokoli</b> (konzilium půjčovní lodi,
        // bod 6): kapitána nemá, takže přihlášku předem (ZPJ 75) by jinak
        // nepodal nikdo. Vazba k lodi tím nevznikne — jen požadavek na
        // tuhle regatu s kormidelníkem.
        var smi = lod.Pujcovni
                  || lod.Majitel?.UserId == uzivatelId
                  || await db.VazbyKLodim.AnyAsync(v => v.LodId == lod.Id && v.UzivatelId == uzivatelId
                                                        && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan), ct);
        if (!smi) return (null, PrihlaskaKapitana.BezPrava);
        if (lod.Pujcovni && Prazdne(vstup.Kormidelnik) is null)
            return (null, PrihlaskaKapitana.KormidelnikPujcovni);

        var prihlaska = await db.Prihlasky
            .FirstOrDefaultAsync(p => p.SerieId == zavod.SerieId && p.LodId == lod.Id, ct);
        if (PrihlaskaKapitana.ProcNeRocnik(prihlaska?.Stav) is { } neRocnik) return (null, neRocnik);

        if ((Kalendar.ProcNejdePoharove(zavod.Druh) ?? Prihlasky.ProcNejdeNaZavod(zavod.Stav)) is { } zamceno)
            return (null, zamceno);
        if (await PoRozpraveAsync(zavodId, ct)) return (null, PoRozpraveZavreno);

        var ucast = await db.Ucasti.FirstOrDefaultAsync(u => u.ZavodId == zavodId && u.PrihlaskaId == prihlaska!.Id, ct);
        if (ucast is not null && Prihlasky.VerejneViditelna(ucast.Stav))
            return (null, $"Loď {lod.Nazev} už je na regatu přihlášená. Se změnou se ozvi pořadateli.");
        // Čekající požadavek se nepřepisuje: mohl ho poslat někdo jiný
        // z posádky nebo veřejný formulář a pořadatel by o něm přišel.
        if (ucast?.Stav == StavUcasti.Pozadavek) return (null, PrihlaskaKapitana.Ceka);

        if (ucast is null)
        {
            ucast = new Ucast { ZavodId = zavodId, PrihlaskaId = prihlaska!.Id, Stav = StavUcasti.Pozadavek };
            db.Ucasti.Add(ucast);
            Zaznamenej(ucast, null, StavUcasti.Pozadavek, uzivatelId, null, rozhodci: false);
        }
        else
        {
            Zaznamenej(ucast, ucast.Stav, StavUcasti.Pozadavek, uzivatelId, null, rozhodci: false);
            ucast.Stav = StavUcasti.Pozadavek;
        }

        // Kontakt je kapitán sám — jeho osoba z účtu, jinak majitel lodi.
        // Kontakt z účtu a z posledního známého telefonu; nic se nevyplňuje znovu.
        // <b>U půjčovní lodi se majitel nedosazuje</b> (bod 6): ve výsledcích
        // by jela půjčovna a pořadatel by volal firmě místo posádce.
        var osoba = await db.Osoby.FirstOrDefaultAsync(o => o.UserId == uzivatelId, ct)
                    ?? (lod.Pujcovni ? null : lod.Majitel);
        var email = await db.Uzivatele.Where(u => u.Id == uzivatelId).Select(u => u.Email).FirstAsync(ct);

        // <b>Kormidelník</b> (konzilium vstup kapitána, ZAVER bod 10): bez
        // pole by se do výsledků zapsala nepravda, když kormidluje syn.
        // Jiné jméno je <b>nová osoba bez účtu</b>, vázaná na tuhle účast.
        // Jménem se nepáruje vůbec (konzilium půjčovní loď, ZAVER bod 10):
        // slitá osoba by nesla kontakty obou jmenovců a párování e-mailem
        // (Parovani.cs) by jednomu dalo kapitána lodi toho druhého.
        var kormidelnik = osoba;
        var jinyKormidelnik = Prazdne(vstup.Kormidelnik);
        if (jinyKormidelnik is not null
            && !string.Equals(jinyKormidelnik, osoba is null ? null : $"{osoba.Jmeno} {osoba.Prijmeni}",
                StringComparison.CurrentCultureIgnoreCase))
        {
            var mezera = jinyKormidelnik.LastIndexOf(' ');
            if (mezera <= 0) return (null, "Kormidelníka napiš jménem i příjmením.");
            var jmeno = jinyKormidelnik[..mezera].Trim();
            var prijmeni = jinyKormidelnik[(mezera + 1)..].Trim();
            if (jmeno.Length > 80 || prijmeni.Length > 80)
                return (null, "Jméno i příjmení kormidelníka mají nejvýš 80 znaků.");
            kormidelnik = db.Osoby.Add(new Osoba { Jmeno = jmeno, Prijmeni = prijmeni }).Entity;
        }
        ucast.Kormidelnik = kormidelnik;
        if (vstup.PocetOsob is { } pocet && pocet is < 1 or > PrihlaskaKapitana.PocetOsobNejvic)
            return (null, $"Počet osob na palubě je 1 až {PrihlaskaKapitana.PocetOsobNejvic}.");
        ucast.Posadka = Prazdne(vstup.Posadka);
        ucast.PocetOsob = vstup.PocetOsob;
        ucast.Poznamka = Prazdne(vstup.Poznamka);
        ucast.KontaktEmail = email;
        ucast.KontaktTelefon = osoba is null
            ? null
            : await db.Set<KontaktOsoby>().Where(k => k.OsobaId == osoba.Id)
                .OrderByDescending(k => k.ZadanoV).Select(k => k.Telefon).FirstOrDefaultAsync(ct);
        ucast.PodanoV = ted;
        ucast.SouhlasV = ted;
        ucast.SouhlasVerze = Souhlas.Verze;

        // PL15: znak z přihlášky patří lodi i regatě. Prázdný znak lodi
        // nesmaže — přihláška bez pole (dnešní appka) by ho jinak zahodila.
        if (znak is not null) lod.PoznavaciZnak = znak;
        ucast.PoznavaciZnak = znak ?? ucast.PoznavaciZnak ?? lod.PoznavaciZnak;

        await db.SaveChangesAsync(ct);

        // <b>Na regatě jedna role</b> (Filip, 9. 12. 2026): kdo přihlásil svou
        // loď a kormidluje ji, z posádek jiných lodí téže regaty vypadne.
        if (kormidelnik?.UserId is { } kapitan)
            await new PosadkaNaRegatu(db, cas).VyradZJinychAsync(kapitan, zavodId, ucast.Id, ct);

        return (ucast.Id, null);
    }

    /// <summary>Zapíše startovné. Nic neblokuje — kdo přijede pozdě, zaplatí později.</summary>
    public async Task<(LodNaZastavceDto? Lod, string? Chyba)> StartovneAsync(
        int zavodId, int prihlaskaId, StartovneVstup vstup, CancellationToken ct)
    {
        var ucast = await db.Ucasti.FirstOrDefaultAsync(
            u => u.ZavodId == zavodId && u.PrihlaskaId == prihlaskaId, ct);
        if (ucast is null) return (null, null);

        if (vstup.Poznamka?.Trim().Length > 200) return (null, "Poznámka ke startovnému má nejvýš 200 znaků.");

        ucast.Zaplaceno = vstup.Zaplaceno;
        ucast.StartovnePoznamka = Prazdne(vstup.Poznamka);
        await db.SaveChangesAsync(ct);

        var serieId = await db.Zavody.Where(z => z.Id == zavodId).Select(z => z.SerieId).FirstAsync(ct);
        // Startovné zámek rozpravy neřeší — kdo přijede pozdě, zaplatí
        // později. Role se do řádku posílá jen proto, aby obrazovka
        // nabídla tatáž tlačítka jako v přehledu.
        return ((await LodeAsync(
            serieId, zavodId, Prihlasky.Kdo.Poradatel, await PoRozpraveAsync(zavodId, ct),
            prihlaskaId, ct)).Single(), null);
    }

    /// <summary>
    /// Smaže nesmyslnou přihlášku z webu. Vrací chybu, nebo <c>null</c>;
    /// <c>Nenalezeno</c> říká, že přihláška na zastávce není.
    /// <para>
    /// <b>Uklidí i to, co vzniklo jen kvůli ní</b>: přihlášku lodi do
    /// ročníku, loď a kapitána, pokud je nic jiného nepoužívá, a kontakty,
    /// které přišly s ní. Spam se jinak usadí v našeptávači a v osobách.
    /// </para>
    /// <para>
    /// <b>Schválenou přihlášku do ročníku ani loď s účtem nemaže</b>
    /// (5. 12. 2026). Požadavek dnes posílá i schválený kapitán ze svého
    /// účtu (<see cref="PrihlaskaKapitana"/>); smazáním jeho požadavku by
    /// jinak zmizela celoroční přihláška a u lodi, která letos přišla
    /// poprvé, i loď. Z poháru loď vyndává rozhodčí v přihláškách ročníku.
    /// </para>
    /// </summary>
    public async Task<(bool Nenalezeno, string? Chyba)> SmazAsync(
        int zavodId, int prihlaskaId, CancellationToken ct,
        Prihlasky.Kdo role = Prihlasky.Kdo.Poradatel)
    {
        if (Prihlasky.ProcNejdeDoListiny(await PoRozpraveAsync(zavodId, ct), role) is { } zamek)
            return (false, zamek);

        var ucast = await db.Ucasti
            .Include(u => u.Prihlaska)
            .FirstOrDefaultAsync(u => u.ZavodId == zavodId && u.PrihlaskaId == prihlaskaId, ct);
        if (ucast is null) return (true, null);

        if (role == Prihlasky.Kdo.Poradatel && await RozhodlRozhodciAsync(ucast.Id, ct))
            return (false, Prihlasky.RozhodlRozhodci);

        // Předčasný start (Z5) je záznam rozhodčího; vzatý zpět výsledek
        // nemá, ale přihlášku pod sebou drží (cizí klíč Restrict).
        var maVysledky = await db.Vysledky.AnyAsync(v => v.UcastId == ucast.Id, ct)
                         || await db.UkonyPredcasnehoStartu.AnyAsync(
                             u => u.PrihlaskaId == prihlaskaId && u.Rozjizdka!.ZavodId == zavodId, ct);
        if (!Prihlasky.SmiSmazat(ucast.Stav, maVysledky))
            return (false, "Smazat jde jen požadavek, vrácenou nebo odmítnutou přihlášku bez výsledků. "
                           + "Zapsanou loď odhlas.");

        var kapitanId = ucast.KormidelnikId;
        var prihlaska = ucast.Prihlaska!;
        var lodId = prihlaska.LodId;

        await db.Set<KontaktOsoby>().Where(k => k.UcastId == ucast.Id).ExecuteDeleteAsync(ct);
        db.Ucasti.Remove(ucast);
        await db.SaveChangesAsync(ct);

        // <b>Přihláška s historií zůstává</b> (ZAVER bod 14): kdo a proč loď
        // odmítl nebo vrátil, se smazáním požadavku ztratit nesmí — jinak
        // se odmítnutý přihlásí znovu a nikdo neví, že už jednou ne.
        if (prihlaska.Stav is StavPrihlasky.Ceka or StavPrihlasky.KDoplneni
            && !await db.Ucasti.AnyAsync(u => u.PrihlaskaId == prihlaska.Id, ct)
            && !await db.Set<ZmenaPrihlasky>().AnyAsync(z => z.PrihlaskaId == prihlaska.Id, ct))
        {
            db.Prihlasky.Remove(prihlaska);
            await db.SaveChangesAsync(ct);
        }

        if (!await db.Prihlasky.AnyAsync(p => p.LodId == lodId, ct)
            && !await db.VazbyKLodim.AnyAsync(v => v.LodId == lodId, ct)
            && !await db.Naroky.AnyAsync(n => n.LodId == lodId, ct))
        {
            var majitelId = await db.Lode.Where(l => l.Id == lodId).Select(l => l.MajitelId).FirstAsync(ct);
            await db.Lode.Where(l => l.Id == lodId).ExecuteDeleteAsync(ct);
            await SmazOsobuBezVazebAsync(majitelId, ct);
        }

        if (kapitanId is { } k) await SmazOsobuBezVazebAsync(k, ct);
        return (false, null);
    }

    /// <summary>Osobu, na kterou nic neukazuje, smaže. Kontakty jdou s ní (cascade).</summary>
    private async Task SmazOsobuBezVazebAsync(int osobaId, CancellationToken ct)
    {
        var pouzita = await db.Lode.AnyAsync(l => l.MajitelId == osobaId, ct)
                      || await db.Ucasti.AnyAsync(u => u.KormidelnikId == osobaId, ct)
                      || await db.Osoby.AnyAsync(o => o.Id == osobaId && o.UserId != null, ct);

        if (!pouzita) await db.Osoby.Where(o => o.Id == osobaId).ExecuteDeleteAsync(ct);
    }

    public Task<bool> JeVyloucenaAsync(int zavodId, int prihlaskaId, CancellationToken ct) =>
        db.Ucasti.AnyAsync(u => u.ZavodId == zavodId && u.PrihlaskaId == prihlaskaId
                                && u.Stav == StavUcasti.Vyloucena, ct);

    /// <summary>
    /// Přihláška nové lodi do ročníku — založená, nebo nalezená.
    /// <para>
    /// <b>Loď se páruje podle názvu, majitel nové lodi je vždy nová osoba.</b>
    /// Import ročníku páruje osoby jménem kvůli idempotenci; tady by dva
    /// Jani Novákové splynuli i s kontakty a párování e-mailem by jednomu
    /// dalo lodě druhého (konzilium půjčovní loď, ZAVER bod 10).
    /// </para>
    /// <para>
    /// Loď, která už v ročníku je, se znovu nezakládá. <b>V jiné kategorii
    /// ji přihlásit nejde</b> — loď jede celý rok v jedné a změna kategorie
    /// je rozhodnutí správce, ne vedlejší účinek přihlášky.
    /// </para>
    /// </summary>
    private async Task<(Prihlaska? Prihlaska, string? Chyba)> PrihlaskaNoveLodiAsync(
        int serieId, NovaLodVstup v, CancellationToken ct)
    {
        if (Prihlasky.ProcNejdeNovaLod(v) is { } chyba) return (null, chyba);

        var nazev = v.Nazev.Trim();
        var nazevKategorie = v.Kategorie.Trim();

        var kategorie = await db.Kategorie.FirstOrDefaultAsync(
            k => k.SerieId == serieId && k.Nazev == nazevKategorie, ct);
        if (kategorie is null) return (null, $"Kategorie {nazevKategorie} v ročníku není.");

        var lod = await db.Lode.FirstOrDefaultAsync(l => l.Nazev == nazev, ct);

        if (lod is not null)
        {
            var stavajici = await db.Prihlasky
                .Include(p => p.Kategorie)
                .FirstOrDefaultAsync(p => p.SerieId == serieId && p.LodId == lod.Id, ct);

            if (stavajici is not null)
                return stavajici.KategorieId == kategorie.Id
                    ? (stavajici, null)
                    : (null, $"Loď {lod.Nazev} už v ročníku je, a to v kategorii {stavajici.Kategorie!.Nazev}. "
                             + "Přihlas ji ze seznamu lodí ročníku.");
        }
        else if (!string.IsNullOrWhiteSpace(v.Pujcovna))
        {
            // Z půjčovny (konzilium půjčovní lodi, body 4 a 8): majitelem je
            // půjčovna, nová loď nemá co uklízet.
            lod = db.Lode.Add(new Lod
            {
                Nazev = nazev,
                CisloPlachty = Prazdne(v.CisloPlachty),
                Typ = Prazdne(v.Typ),
                PoznavaciZnak = Zapis.UpravZnak(v.PoznavaciZnak).Item1,
                Majitel = await Pujcovny.NajdiNeboZalozAsync(db, v.Pujcovna, ct),
                Pujcovni = true,
                PujcovniZmenenoV = cas.GetUtcNow(),
            }).Entity;
        }
        else
        {
            var jmeno = v.MajitelJmeno.Trim();
            var prijmeni = v.MajitelPrijmeni.Trim();

            // <b>Majitel nové lodi je nová osoba</b>, jménem se nepáruje.
            // Jmenovec s účtem by se stal majitelem lodi hosta (konzilium
            // vstup kapitána, ZAVER bod 14) a jmenovec bez účtu by s ním
            // sdílel kontakty — párování e-mailem by pak jednomu dalo lodě
            // druhého (konzilium půjčovní loď, ZAVER bod 10). Podle jména
            // páruje jen import ročníku, kvůli idempotenci.
            var majitel = db.Osoby.Add(new Osoba { Jmeno = jmeno, Prijmeni = prijmeni }).Entity;

            lod = db.Lode.Add(new Lod
            {
                Nazev = nazev,
                CisloPlachty = Prazdne(v.CisloPlachty),
                Typ = Prazdne(v.Typ),
                PoznavaciZnak = Zapis.UpravZnak(v.PoznavaciZnak).Item1,
                Majitel = majitel,
            }).Entity;
        }

        var prihlaska = new Prihlaska { SerieId = serieId, Lod = lod, KategorieId = kategorie.Id };
        db.Prihlasky.Add(prihlaska);
        return (prihlaska, null);
    }

    /// <summary>
    /// V jaké roli se obrazovka kreslí — kdo na ní co přepíná. <c>null</c>
    /// znamená nic: zastávka je zamčená, nebo přihlášený nemá roli.
    /// <para>
    /// <b>Rozhodčí vystupuje jako rozhodčí vždycky</b> (2. 12. 2026). Kdo je
    /// obojí, jedná tou silnější rolí: kdyby před rozpravou vystupoval jako
    /// pořadatel, jeho potvrzení by nemělo váhu rozhodčího a sám by si
    /// zamkl to, co předtím rozhodl jako rozhodčí.
    /// </para>
    /// </summary>
    private static Prihlasky.Kdo? Kdo(bool poradatel, bool rozhodci, bool zamceno, bool poRozprave) =>
        zamceno ? null
        : rozhodci ? Prihlasky.Kdo.Rozhodci
        : poradatel && !poRozprave ? Prihlasky.Kdo.Poradatel
        : null;

    /// <summary>
    /// <b>Proběhla už rozprava?</b> Nemá vlastní kolonku: rozprava je
    /// v datech okamžik, kdy rozhodčí nastavil čas startu první rozjížďky
    /// (nález K6 — *„po rozpravě nastavit předpokládaný čas startu"*).
    /// <para>
    /// Zvláštní tlačítko *„rozprava skončila"* by znamenalo druhý úkon
    /// o tomtéž, který se dá zapomenout — a zapomenutý by listinu nechal
    /// otevřenou přesně v tu chvíli, kdy se tiskne. Takhle zavírá ta
    /// akce, kterou rozhodčí stejně dělá.
    /// </para>
    /// <para>
    /// <b>Nejpozději zavře start.</b> Když se čas předem nenastaví a
    /// rozhodčí spustí proceduru rovnou, <c>StartV</c> vznikne tam —
    /// pozdě, ale pořád dřív, než se vyjede.
    /// </para>
    /// </summary>
    /// <summary>
    /// <b>Proběhla rozprava?</b> Platí to dřívější ze dvou: buď ji někdo
    /// vyhlásil (otevřelo se okno závodního dne), nebo je zapsaný čas
    /// startu některé rozjížďky.
    ///
    /// <para>
    /// <b>Proč obojí</b> (Filip, 21. 11. 2026: *„řeknu to … je to podle
    /// situace v klubovně"*). Do té doby visel zámek jen na zapsaném času
    /// startu — a mezi vyhlášenou rozpravou a zapsáním toho času, což je
    /// klidně dvacet minut, směl pořadatel do listiny dál sahat, přestože
    /// *„po rozpravě mění listinu jen rozhodčí"* (R38, R39). Vyhlášení
    /// není nový úkon, který by šel zapomenout: je to totéž tlačítko,
    /// kterým se otvírá závodní den a bez kterého se nerozjede trasování.
    /// </para>
    /// <para>
    /// <b>Zapsaný čas startu zůstává jako druhá cesta</b>, ne jako
    /// náhrada. Kdo rozpravu odklikne a čas zapíše, zamkne listinu tím
    /// prvním; kdo tlačítko mine a rovnou startuje, zamkne ji tím druhým.
    /// Odemknout zpátky to nejde ani jednou cestou — a to je záměr.
    /// </para>
    /// </summary>
    public async Task<bool> PoRozpraveAsync(int zavodId, CancellationToken ct) =>
        await db.Okna.AnyAsync(o => o.ZavodId == zavodId, ct)
        || await db.Rozjizdky.AnyAsync(r => r.ZavodId == zavodId && r.StartV != null, ct);

    internal void Zaznamenej(
        Ucast ucast, StavUcasti? ze, StavUcasti na, Guid? kdo, string? duvod, bool rozhodci) =>
        ucast.Zmeny.Add(new ZmenaUcasti
        {
            Ze = ze,
            Na = na,
            Kdy = cas.GetUtcNow(),
            UzivatelId = kdo,
            Duvod = string.IsNullOrWhiteSpace(duvod) ? null : duvod.Trim(),
            Rozhodci = rozhodci,
        });

    /// <summary>Rozhodl o lodi v ročníku naposledy rozhodčí? Viz <see cref="PrihlaskyRocniku"/>.</summary>
    private Task<bool> RozhodlORocnikuRozhodciAsync(int prihlaskaId, CancellationToken ct) =>
        db.Set<ZmenaPrihlasky>()
            .Where(z => z.PrihlaskaId == prihlaskaId)
            .OrderByDescending(z => z.Id)
            .Select(z => z.Rozhodci)
            .FirstOrDefaultAsync(ct);

    private static PrihlaskyRocniku.Kdo KdoVRocniku(Prihlasky.Kdo role) =>
        role == Prihlasky.Kdo.Rozhodci ? PrihlaskyRocniku.Kdo.Rozhodci : PrihlaskyRocniku.Kdo.Poradatel;

    /// <summary>Rozhodl o lodi naposledy rozhodčí? Viz <see cref="Prihlasky.RozhodlRozhodci"/>.</summary>
    private Task<bool> RozhodlRozhodciAsync(int ucastId, CancellationToken ct) =>
        db.Set<ZmenaUcasti>()
            .Where(z => z.UcastId == ucastId)
            .OrderByDescending(z => z.Id)
            .Select(z => z.Rozhodci)
            .FirstOrDefaultAsync(ct);

    private static readonly IReadOnlyList<string> NicNoveho = [];

    private async Task<List<LodNaZastavceDto>> LodeAsync(
        int serieId, int zavodId, Prihlasky.Kdo? kdo, bool poRozprave, int? jenPrihlaska,
        CancellationToken ct)
    {
        var prihlasky = await db.Prihlasky
            .Where(p => p.SerieId == serieId && (jenPrihlaska == null || p.Id == jenPrihlaska))
            .Select(p => new
            {
                p.Id, p.LodId, p.Lod!.Nazev, p.Lod.CisloPlachty, p.Lod.Typ, p.Lod.Pujcovni, p.Lod.MajitelId,
                ZnakLodi = p.Lod.PoznavaciZnak,
                UctyLodi = db.VazbyKLodim.Where(v => v.LodId == p.LodId
                        && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan))
                    .Select(v => v.UzivatelId).ToList(),
                MajitelUcet = p.Lod.Majitel!.UserId,
                Majitel = p.Lod.Majitel!.Jmeno + " " + p.Lod.Majitel.Prijmeni,
                Kategorie = p.Kategorie!.Nazev, KategoriePoradi = p.Kategorie.Poradi,
                BezKapitana = !db.VazbyKLodim.Any(v => v.LodId == p.LodId
                    && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan)),
            })
            .ToListAsync(ct);

        var pustiPoradatele = await db.Zavody.Where(z => z.Id == zavodId)
            .Select(z => z.PoradatelZapisujeVysledky).FirstAsync(ct);

        var posadka = new PosadkaNaRegatu(db, cas);
        var clenove = await posadka.ClenoveAsync(zavodId, ct);
        var konflikty = await posadka.KonfliktyAsync(zavodId, ct);

        var ucasti = await db.Ucasti
            .Where(u => u.ZavodId == zavodId && (jenPrihlaska == null || u.PrihlaskaId == jenPrihlaska))
            .Select(u => new
            {
                u.Id, u.PocetOsob, u.PrihlaskaId, u.Stav, MaVysledky = db.Vysledky.Any(v => v.UcastId == u.Id),
                Duvod = u.Zmeny.OrderByDescending(z => z.Id).Select(z => z.Duvod).FirstOrDefault(),
                RozhodlRozhodci = u.Zmeny.OrderByDescending(z => z.Id).Select(z => z.Rozhodci).FirstOrDefault(),
                Kapitan = u.Kormidelnik == null ? null : u.Kormidelnik.Jmeno + " " + u.Kormidelnik.Prijmeni,
                u.KormidelnikId,
                // Kopie z přihlášky; když chybí (loď zapsal pořadatel), poslední
                // známý kontakt kapitána.
                Email = u.KontaktEmail ?? db.Set<KontaktOsoby>()
                    .Where(k => k.OsobaId == u.KormidelnikId)
                    .OrderByDescending(k => k.ZadanoV).Select(k => k.Email).FirstOrDefault(),
                Telefon = u.KontaktTelefon ?? db.Set<KontaktOsoby>()
                    .Where(k => k.OsobaId == u.KormidelnikId)
                    .OrderByDescending(k => k.ZadanoV).Select(k => k.Telefon).FirstOrDefault(),
                u.Posadka, u.Poznamka, u.PodanoV, u.Zaplaceno, u.StartovnePoznamka, u.SouhlasV,
                Znak = u.PoznavaciZnak,
                u.ZmenaKapitana,
                DruhLodi = u.Druh,
                Podatel = u.Zmeny.Where(z => z.Na == StavUcasti.Pozadavek)
                    .OrderByDescending(z => z.Id).Select(z => z.UzivatelId).FirstOrDefault(),
                ZUctu = u.Zmeny.Where(z => z.Na == StavUcasti.Pozadavek)
                    .OrderByDescending(z => z.Id).Select(z => z.UzivatelId != null).FirstOrDefault(),
                Historie = u.Zmeny.OrderBy(z => z.Id).Select(z => new
                {
                    z.Ze, z.Na, z.Kdy, z.Duvod, z.Rozhodci,
                    Kdo = db.Uzivatele.Where(x => x.Id == z.UzivatelId).Select(x => x.Zobrazovane).FirstOrDefault(),
                }).ToList(),
            })
            .ToDictionaryAsync(u => u.PrihlaskaId, ct);

        // Profil lodi (PL6): předchozí jeté regaty lodi, ať je vidět, co je nové.
        var datum = await db.Zavody.Where(z => z.Id == zavodId).Select(z => z.Datum).FirstAsync(ct);
        var idLodi = prihlasky.Select(p => p.LodId).ToList();
        var minule = (await db.Ucasti
                .Where(u => u.ZavodId != zavodId && idLodi.Contains(u.Prihlaska!.LodId)
                            && u.Zavod!.Datum < datum
                            && (u.Stav == StavUcasti.Prihlasena || u.Stav == StavUcasti.Potvrzena
                                || u.Stav == StavUcasti.Vyloucena || u.Stav == StavUcasti.Nedostavila))
                .Select(u => new
                {
                    u.Prihlaska!.LodId, u.Prihlaska.SerieId, u.Zavod!.Datum, u.KormidelnikId, u.PoznavaciZnak,
                })
                .ToListAsync(ct))
            .GroupBy(u => u.LodId)
            .ToDictionary(g => g.Key, g => g.OrderByDescending(u => u.Datum).ToList());

        // Klíče na regatu (telefony) podle lodi — fakt „QR na regatu: N“.
        var lodeId = prihlasky.Select(p => p.LodId).ToList();
        var qr = await db.Klice
            .Where(k => k.ZavodId == zavodId && k.OdebranV == null && lodeId.Contains(k.LodId))
            .GroupBy(k => k.LodId)
            .Select(g => new { LodId = g.Key, Pocet = g.Count() })
            .ToDictionaryAsync(x => x.LodId, x => x.Pocet, ct);

        // Dočasný kapitán: klíč kormidelníka od stolu na téhle regatě, nebo
        // jeho platné nenaskenované QR. Klíč vydaný kormidelníkem se nepočítá.
        var ted = cas.GetUtcNow();
        var docasni = (await db.Klice
                .Where(k => k.ZavodId == zavodId && k.OdebranV == null && k.Kormidelnik && k.VydalKlicId == null
                            && lodeId.Contains(k.LodId))
                .Select(k => k.LodId).ToListAsync(ct))
            .Concat(await db.Pozvanky
                .Where(p => p.ZavodId == zavodId && p.UplatnenaV == null && p.PlatiDo > ted && p.Kormidelnik
                            && p.VydalKlicId == null && lodeId.Contains(p.LodId))
                .Select(p => p.LodId).ToListAsync(ct))
            .ToHashSet();

        // Plachty půjčovních lodí: nová loď s takovou plachtou je nejspíš
        // překlep v přihlášce, ne jiná loď (konzilium půjčovní lodi, bod 6).
        var plachtyPujcovnich = (await db.Lode
                .Where(l => l.Pujcovni && l.CisloPlachty != null)
                .Select(l => new { l.Id, l.Nazev, l.CisloPlachty })
                .ToListAsync(ct))
            .GroupBy(l => Plachta(l.CisloPlachty))
            .ToDictionary(g => g.Key, g => g.First());

        // Profil lodi (PL6-2 až PL6-4). Nové se hlásí jen tam, kde je s čím
        // srovnat: znak i kapitán musí být známé na obou regatách.
        ProfilLodiDto Profil(
            int lodId, string? znakLodi, List<Guid> ucty, Guid? majitelUcet, string? znak, int? kormidelnikId,
            Guid? podatel, DuvodZmenyKapitana? zmenaKapitana, DruhLodiNaRegatu? druhLodi)
        {
            var drive = minule.GetValueOrDefault(lodId);
            var posledni = drive?.FirstOrDefault();
            var nove = new List<string>();
            if (posledni is not null)
            {
                if (!string.IsNullOrWhiteSpace(znak) && !string.IsNullOrWhiteSpace(posledni.PoznavaciZnak)
                    && !string.Equals(znak.Trim(), posledni.PoznavaciZnak.Trim(), StringComparison.OrdinalIgnoreCase))
                    nove.Add("znak");
                if (kormidelnikId is not null && posledni.KormidelnikId is not null
                    && kormidelnikId != posledni.KormidelnikId)
                    nove.Add("kapitan");
            }
            return new ProfilLodiDto(
                string.IsNullOrWhiteSpace(znak) ? znakLodi : znak,
                posledni is null,
                drive?.Count(d => d.SerieId == serieId) ?? 0,
                podatel is { } kdo && kdo != majitelUcet && !ucty.Contains(kdo),
                nove.Count == 0 ? NicNoveho : nove,
                zmenaKapitana, druhLodi);
        }

        // Po kategoriích, uvnitř podle jména — jako všude, kde se loď hledá očima.
        return prihlasky
            .OrderBy(p => p.KategoriePoradi)
            .ThenBy(p => p.Nazev, Jmena.Cesky)
            .Select(p =>
            {
                var u = ucasti.GetValueOrDefault(p.Id);

                IReadOnlyList<StavUcasti> mozne = u is null || kdo is null
                    ? []
                    : [.. Prihlasky.MozneZ(u.Stav, u.MaVysledky, kdo.Value, poRozprave, u.RozhodlRozhodci,
                        pustiPoradatele)];

                return new LodNaZastavceDto(
                    p.Id, p.Nazev, p.CisloPlachty, p.Typ, p.Majitel, p.Kategorie,
                    u?.Stav, u?.MaVysledky ?? false, mozne, u?.Duvod,
                    u?.Kapitan, u?.Email, u?.Telefon, u?.Posadka, u?.Poznamka, u?.PodanoV,
                    u?.Zaplaceno ?? false, u?.StartovnePoznamka,
                    u is null ? null : [.. u.Historie.Select(z => new ZmenaUcastiDto(z.Ze, z.Na, z.Kdy, z.Kdo, z.Duvod, z.Rozhodci))],
                    // Mazat smí ten, kdo zrovna vede listinu — do rozpravy
                    // pořadatel, po ní rozhodčí. Stejná funkce jako u zápisu,
                    // aby se tlačítko nenabídlo tomu, komu pak zápis nevyjde.
                    u is not null && kdo is not null
                        && Prihlasky.ProcNejdeDoListiny(poRozprave, kdo.Value) is null
                        && !(kdo == Prihlasky.Kdo.Poradatel && u.RozhodlRozhodci)
                        && Prihlasky.SmiSmazat(u.Stav, u.MaVysledky),
                    p.LodId,
                    u?.SouhlasV,
                    u?.RozhodlRozhodci ?? false,
                    u?.ZUctu ?? false,
                    u?.PocetOsob,
                    u is null ? null : clenove.GetValueOrDefault(u.Id),
                    u is null || !konflikty.TryGetValue(u.Id, out var k)
                        ? null
                        : [.. k.Select(x => new KonfliktRoleDto(x.ClenId, x.Veta))],
                    p.BezKapitana,
                    p.Pujcovni,
                    qr.GetValueOrDefault(p.LodId),
                    !p.Pujcovni && p.BezKapitana && u?.KormidelnikId is { } kid && kid != p.MajitelId,
                    p.Pujcovni || p.CisloPlachty is null
                        || !plachtyPujcovnich.TryGetValue(Plachta(p.CisloPlachty), out var shoda) || shoda.Id == p.LodId
                        ? null
                        : shoda.Nazev,
                    docasni.Contains(p.LodId),
                    u is null ? null : Profil(p.LodId, p.ZnakLodi, p.UctyLodi, p.MajitelUcet,
                        u.Znak, u.KormidelnikId, u.Podatel, u.ZmenaKapitana, u.DruhLodi));
            })
            .ToList();
    }

    /// <summary>Číslo plachty bez mezer a velikosti písmen: „CZE 9“ i „cze9“ jsou totéž.</summary>
    private static string Plachta(string? cislo) =>
        new string((cislo ?? "").Where(char.IsLetterOrDigit).ToArray()).ToUpperInvariant();

    private static string? Prazdne(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
