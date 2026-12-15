using OrlickyPohar.Api.Features.Identita;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Proč se zrušená rozjížďka vrací do hry (VY6).</summary>
public enum VraceniZrusene
{
    /// <summary>V zápisu je omyl — vlajka N nevisela a na vodě se jelo dál.</summary>
    OmylVZapisu,

    /// <summary>Rozhodla komise o nápravě (ZPJ 64.2).</summary>
    RozhodlaKomise,
}

/// <summary>
/// Workflow výsledků: kdo smí rozjížďku posunout kam a co u toho musí říct.
/// <para>
/// Čisté funkce ze stejného důvodu jako <c>Prava</c>, <c>Udeleni</c>,
/// <c>Psani</c> a <c>Kalendar</c>: ptá se na ně každý zápis, takže se to
/// musí dát zkoušet bez databáze, bez tokenu a bez Dockeru. Plán to říká
/// rovnou — <b>přechody hlídá jedna funkce s testy, ne rozeseté podmínky
/// po endpointech</b>.
/// </para>
/// </summary>
public static class Workflow
{
    /// <summary>
    /// Stavy tak, jak jdou po sobě. Vracení a eliminace stojí mimo řadu.
    /// <para>
    /// <b>Tři stupně, ne čtyři</b> (nález K3, 7. 11. 2026). Mezi návrhem
    /// a potvrzením býval ještě <c>Overeno</c> — jenže ověřoval i schvaloval
    /// tentýž rozhodčí a oba kroky padly po sobě, takže druhý nebyl
    /// dvojice očí, ale druhé klepnutí. Rozdělit je bude mít smysl až
    /// s protesty, protože teprve pak mezi „čísla sedí" a „pořadí platí"
    /// něco leží (nález K2).
    /// </para>
    /// </summary>
    public static readonly StavVysledku[] Rada =
    [
        StavVysledku.Navrzeno, StavVysledku.Schvaleno, StavVysledku.Potvrzeno,
    ];

    /// <summary>
    /// Kdo dostane výsledky do tohohle stavu.
    /// <para>
    /// <b>Zapsat a schválit nesmí dělat tentýž člověk</b>, jinak je schválení
    /// jen druhé kliknutí téhož. Proto zapisuje pořadatel závodu, ověřuje
    /// a schvaluje rozhodčí a poslední slovo i publikaci má správce.
    /// </para>
    /// <para>
    /// Tabulka workflow v plánu má u <c>Navrzeno</c> napsáno „editor“ —
    /// je to starší zápis téhož. Podle novějšího zadání rolí píše editor
    /// <b>jen na blog</b> a výsledky spravuje organizátor, takže platí ten.
    /// </para>
    /// </summary>
    /// <summary>
    /// Kdo smí rozjížďku zařadit do poháru, nebo ji z něj vyndat.
    /// <para>
    /// <b>Dokud jsou čísla rozepsaná, rozhoduje pořadatel</b> — na vodě se
    /// podle podmínek pozná, jestli se rozjížďka počítá, a zakládá ji taky
    /// on. Jakmile je někdo podepsal, je to zásah do poháru a patří
    /// rozhodčímu; ten do zápisu nesahá, ale o seriálu rozhoduje.
    /// </para>
    /// </summary>
    public static Role KdoSmiDoSerie(StavVysledku stav) =>
        Zapis.Otevreny(stav) ? Role.Organizator : Role.Rozhodci;

    // <b>Kdo pouští výsledky ven</b> tu stávalo (`KdoSmiPublikovat`). Od
    // revize průchodů (Z2, 6. 12. 2026) je dojetá rozjížďka venku sama
    // jako předběžná a ruční publikace není — rozhodčí uznává, nepouští.

    /// <summary>
    /// Kdo smí posunout výsledky <paramref name="ze"/> na <paramref name="na"/>.
    /// <para>
    /// <b>Eliminace je zrušení rozjížďky a rozhoduje o ní stav zápisu</b>
    /// (Filip, 16. 10. 2026: *„pořadatel dokud je zápis otevřený, pak
    /// rozhodčí a správce"*). „Nefouká, rušíme" je rozhodnutí na vodě a
    /// dělá ho pořadatel regaty, dokud jsou čísla rozepsaná. Jakmile je
    /// někdo podepsal, je vyndání rozjížďky zásah do poháru a patří
    /// rozhodčímu — tatáž úvaha jako u <see cref="KdoSmiDoSerie"/>.
    /// </para>
    /// <para>
    /// <b>Zpátky z eliminace taky rozhodčí.</b> Eliminovaná rozjížďka není
    /// otevřený zápis, takže pravidlo výš vychází na rozhodčího samo — a
    /// je to ta opatrnější strana: co rozhodčí vyndal, ať pořadatel
    /// nevrací. Filipova věta tenhle směr neřeší, tohle je dopočet z ní.
    /// </para>
    /// <para>
    /// <b>Od 3. 12. 2026 smí rozepsanou rozjížďku zrušit i rozhodčí</b> —
    /// vedle pořadatele, viz <see cref="ZrusitSmiIRozhodci"/>.
    /// </para>
    /// </summary>
    public static Role KdoSmi(StavVysledku ze, StavVysledku na) =>
        ze == StavVysledku.Eliminovano || na == StavVysledku.Eliminovano
            ? Zapis.Otevreny(ze) ? Role.Organizator : Role.Rozhodci
            : na switch
            {
                StavVysledku.Navrzeno => Role.Organizator,
                StavVysledku.Schvaleno or StavVysledku.KRevizi => Role.Rozhodci,
                _ => Role.Spravce,
            };

    /// <summary>
    /// <b>Rozepsanou rozjížďku smí zrušit i rozhodčí ročníku</b>, vedle
    /// pořadatele z <see cref="KdoSmi"/> (Filip, 3. 12. 2026: *„V praxi
    /// Miloš většinou řídí celý pohár. Až na Izolepu a možná Vánoční … to
    /// všechno startuje rozhodčí"*; a *„takhle by to musel mít v rolích
    /// rozhodčí i pořadatel u většiny regat"*).
    /// <para>
    /// <b>Pořadatel nepřichází o nic</b>: kde startuje sám, ruší sám.
    /// A je to <b>druhá cesta vedle role</b>, ne jiná role v
    /// <see cref="KdoSmi"/>, protože <c>Rozhodci</c> nepokrývá
    /// <c>Organizator</c> (<c>Prava.Pokryva</c>: rozhodčí není stupeň) —
    /// vrátit tu rozhodčího by pořadateli zrušení vzalo.
    /// </para>
    /// </summary>
    public static bool ZrusitSmiIRozhodci(StavVysledku ze, StavVysledku na) =>
        na == StavVysledku.Eliminovano && Zapis.Otevreny(ze);

    /// <summary>
    /// <b>Opravený zápis vrátí z revize do návrhu i rozhodčí ročníku</b>,
    /// vedle pořadatele z <see cref="KdoSmi"/> (konzilium nad uznáním
    /// výsledků, 4. 12. 2026, ověřeno čtyřmi obory).
    /// <para>
    /// Rozhodčí rozjížďku k revizi vrátí a opravený zápis uložit smí
    /// (<c>Pomocnik.SmiZapsatVysledky</c>), jenže krok <c>KRevizi →
    /// Navrzeno</c> patřil jen pořadateli. U regaty, kde Miloš nemá i roli
    /// pořadatele, tak oprava po protestu uvízla v revizi a dokončit ji
    /// musel druhý člověk, který mezitím odjel. Každou opravu má dokončit
    /// jeden člověk s rolí rozhodčího. Druhá cesta vedle role, ne jiná role
    /// v <see cref="KdoSmi"/>, ze stejného důvodu jako
    /// <see cref="ZrusitSmiIRozhodci"/>: pořadatel nepřichází o nic.
    /// </para>
    /// </summary>
    public static bool OtevritSmiIRozhodci(StavVysledku ze, StavVysledku na) =>
        ze == StavVysledku.KRevizi && na == StavVysledku.Navrzeno;

    /// <summary>Přechody, které rozhodčí ročníku smí navíc ke své roli.</summary>
    public static bool RozhodciSmiNavic(StavVysledku ze, StavVysledku na) =>
        ZrusitSmiIRozhodci(ze, na) || OtevritSmiIRozhodci(ze, na);

    /// <summary>
    /// <b>Rozjížďku ohlásí pořadatel regaty, nebo rozhodčí ročníku</b>
    /// (Filip, 3. 12. 2026, z téhož důvodu jako <see cref="ZrusitSmiIRozhodci"/>):
    /// kdo startuje pohár, zakládá i rozjížďky. Do té doby to smel jen
    /// pořadatel a rozhodčí bez jeho role dostal u první rozjížďky 403.
    /// <b>Pomocník u cíle ne</b> — zakládání rozjížděk za sítem úkonů u vody
    /// (nález K8) nikdy nebylo.
    /// </summary>
    public static bool SmiOhlasitRozjizdku(bool poradatelZastavky, bool rozhodciRocniku) =>
        poradatelZastavky || rozhodciRocniku;

    /// <summary>
    /// <b>Pohár u rozepsané rozjížďky přepne i rozhodčí ročníku</b>, vedle
    /// pořadatele z <see cref="KdoSmiDoSerie"/>. Kdo rozjížďku zakládá
    /// (<see cref="SmiOhlasitRozjizdku"/>), rozhoduje při tom i o poháru —
    /// a musí to umět opravit, než zápis někdo podepíše (kontrola 3. 12. 2026).
    /// </summary>
    public static bool DoSerieSmiIRozhodci(StavVysledku stav) => Zapis.Otevreny(stav);

    /// <summary>
    /// Proč výsledky takhle posunout nejde — nebo <c>null</c>, když to jde.
    /// <para>
    /// Platí čtyři pravidla:
    /// </para>
    /// <list type="number">
    /// <item>
    /// <b>Řadou po jednom kroku dopředu</b>, protože každý stupeň je něčí
    /// podpis. <b>Správce smí přeskočit</b> — to v plánu bylo od začátku
    /// a platí dál: ve svém rozsahu smí všechno, včetně toho říct „tenhle
    /// závod jsem si prošel celý sám“.
    /// </item>
    /// <item>
    /// <b>Zpátky se chodí přes revizi</b>, ne krokem vedle. Vrácení má
    /// důvod a ten je k ničemu, když se dá potichu obejít couvnutím
    /// o stupeň.
    /// </item>
    /// <item>
    /// <b>Z revize se vrací jako návrh.</b> Opravený zápis musí projít
    /// ověřením znovu — jinak by revize znamenala jen zdržení.
    /// </item>
    /// <item>
    /// <b>Eliminovat jde odkudkoliv a zpátky taky jako návrh.</b> Neplatná
    /// rozjížďka se pozná i po potvrzení; a když se ukáže, že platná byla,
    /// začíná se znovu od zápisu.
    /// </item>
    /// </list>
    /// </summary>
    public static string? ProcNejde(StavVysledku ze, StavVysledku na, bool spravce)
    {
        if (ze == na) return null;

        if (na is StavVysledku.Eliminovano) return null;

        if (na is StavVysledku.KRevizi)
            return ze switch
            {
                StavVysledku.Navrzeno => "Návrh se nemá k čemu vracet — nikdo ho ještě nekontroloval.",
                // Přes revizi by se zrušená vrátila do hry bez jednoho ze
                // dvou důvodů (VY6, ProcNejdeVratitZrusenou).
                StavVysledku.Eliminovano => "Zrušená rozjížďka se nejdřív vrací do hry, opravuje se až potom.",
                _ => null,
            };

        if (ze is StavVysledku.KRevizi or StavVysledku.Eliminovano)
            return na == StavVysledku.Navrzeno
                ? null
                : $"Odsud se vrací jako návrh, ne rovnou na „{Nazev(na)}“. "
                  + "Opravený zápis musí projít ověřením znovu.";

        var zIndex = Array.IndexOf(Rada, ze);
        var naIndex = Array.IndexOf(Rada, na);

        if (naIndex < zIndex)
            return $"Zpátky na „{Nazev(na)}“ se nechodí. Vrať výsledky k revizi s důvodem.";

        // Správce smí přeskočit dopředu; ostatním je každý stupeň něčí podpis.
        return naIndex - zIndex == 1 || spravce
            ? null
            : $"Ze stavu „{Nazev(ze)}“ na „{Nazev(na)}“ se přeskočit nedá. "
              + "Každý stupeň je něčí podpis: " + string.Join(" → ", Rada.Select(Nazev)) + ".";
    }

    /// <summary>
    /// Stavy, do kterých se rozjížďka může hnout. Posílá se na obrazovku,
    /// aby nabídla jen to, co zápis pustí — dvě různá pravidla na dvou
    /// stranách drátu se rozejdou při první změně.
    /// </summary>
    public static IEnumerable<StavVysledku> MozneZ(StavVysledku ze, bool spravce) =>
        Enum.GetValues<StavVysledku>().Where(na => na != ze && ProcNejde(ze, na, spravce) is null);

    /// <summary>
    /// Důvod je povinný u <b>vrácení k revizi</b> a u <b>zrušení</b>.
    /// Jinde by byl formulářové pole navíc u úkonu, který se dělá jedním
    /// kliknutím.
    ///
    /// <para>
    /// <b>Zrušení přibylo 28. 10. 2026</b> (nálezy R13 a R17 oponentury
    /// rozhodčího). Zrušená rozjížďka <b>mizí z poháru</b>, takže se bude
    /// vysvětlovat — a ZPJ 32.1 má pro zrušení po startu **čtyři různé
    /// příčiny**: chybu v proceduře, počasí ohrožující bezpečnost,
    /// posunutou nebo chybějící značku a jiný důvod, který přímo ovlivní
    /// regulérnost. *„Nefouká, rušíme"* a *„vytlačili je z čáry, rušíme"*
    /// vypadaly v zápisu stejně, přitom druhé z toho je náprava, o které
    /// se vede spor.
    /// </para>
    /// </summary>
    public static string? ProcNejdeBezDuvodu(StavVysledku na, string? duvod) =>
        (na, string.IsNullOrWhiteSpace(duvod)) switch
        {
            (StavVysledku.KRevizi, true) =>
                "Napiš, co je špatně. Bez důvodu začne ten, kdo to má opravit, hledáním.",
            (StavVysledku.Eliminovano, true) =>
                "Napiš, proč se rozjížďka ruší. Mizí tím z poháru a bude se to vysvětlovat "
                + "— ZPJ 32.1 rozlišuje chybu v proceduře, počasí, posunutou značku "
                + "a jiný důvod, který ovlivnil regulérnost.",
            _ => null,
        };

    /// <summary>Nejdelší věta o rozhodnutí komise; stejně ji omezuje formulář.</summary>
    public const int VraceniNejvic = 400;

    /// <summary>
    /// <b>Zrušená rozjížďka se vrací jen ze dvou důvodů</b> (VY6, konzilium
    /// rozhodci-2, bod 6; schváleno 14. 12. 2026). Zrušení dostaly posádky
    /// pushem, takže vrátit ho jedním klepnutím by z rozhodnutí udělalo
    /// omyl. U rozhodnutí komise (ZPJ 64.2) je povinná i věta.
    /// </summary>
    public static string? ProcNejdeVratitZrusenou(
        StavVysledku ze, StavVysledku na, VraceniZrusene? vraceni, string? duvod) =>
        (ze, na, vraceni) switch
        {
            (StavVysledku.Eliminovano, StavVysledku.Navrzeno, null) =>
                "Zrušenou rozjížďku jde vrátit, jen když N nevisela, nebo o tom rozhodla komise. "
                + "Vyber, co z toho platí.",
            (StavVysledku.Eliminovano, StavVysledku.Navrzeno, VraceniZrusene.RozhodlaKomise)
                when string.IsNullOrWhiteSpace(duvod) =>
                "Napiš, co komise rozhodla. Stačí číslo rozhodnutí nebo věta.",
            (StavVysledku.Eliminovano, StavVysledku.Navrzeno, VraceniZrusene.RozhodlaKomise)
                when duvod!.Trim().Length > VraceniNejvic =>
                $"Rozhodnutí komise zkrať na {VraceniNejvic} znaků.",
            _ => null,
        };

    /// <summary>Důvod vrácení slovy — do karty rozjížďky i do záznamu úkonů.</summary>
    public static string VetaVraceni(VraceniZrusene vraceni, string? duvod) => vraceni switch
    {
        VraceniZrusene.RozhodlaKomise => $"rozhodla komise: {duvod?.Trim()}",
        _ => "N nevisela",
    };

    /// <summary>
    /// Zamknout a potvrdit jde jen rozjížďku, která dojela.
    /// <para>
    /// Do 7. 12. 2026 to nehlídal nikdo, takže karta v okně regaty uměla
    /// ukázat „ohlášená" a vedle „potvrzeno" — pořadí podepsané nad
    /// rozjížďkou, která se nejela. Zrušená sem nepatří: tu drží eliminace.
    /// </para>
    /// </summary>
    public static string? ProcNejdeNedojeta(StavRozjizdky stav, StavVysledku na) =>
        (na, stav) switch
        {
            (StavVysledku.Schvaleno or StavVysledku.Potvrzeno, StavRozjizdky.Planovana) =>
                "Rozjížďka se nejela. Odjeď ji, nebo ji zruš.",
            (StavVysledku.Schvaleno or StavVysledku.Potvrzeno, StavRozjizdky.Probiha) =>
                "Rozjížďka ještě jede. Zamknout jde až po dojezdu.",
            _ => null,
        };

    /// <summary>
    /// Počítá se rozjížďka do výsledku závodu a do poháru?
    /// <para>
    /// Eliminovaná neplatí nikde — to je celý rozdíl proti
    /// <see cref="Rozjizdka.DoSerie"/>, která bere body jen poháru.
    /// </para>
    /// </summary>
    public static bool Plati(StavVysledku stav) => stav != StavVysledku.Eliminovano;

    /// <summary>České jméno stavu do hlášky. Obrazovka má vlastní, tohle je pro API.</summary>
    public static string Nazev(StavVysledku stav) => stav switch
    {
        StavVysledku.Navrzeno => "Zapisuje se",
        StavVysledku.Schvaleno => "Zapsáno",
        StavVysledku.Potvrzeno => "Potvrzeno",
        StavVysledku.KRevizi => "V revizi",
        StavVysledku.Eliminovano => "Eliminováno",
        _ => stav.ToString(),
    };
}
