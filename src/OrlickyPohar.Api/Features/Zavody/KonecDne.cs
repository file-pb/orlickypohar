using OrlickyPohar.Api.Features.Spolecne;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Proč rozhodčí ukončil závodní den. <b>Ven jde jen tenhle kód</b>, větu
/// k němu skládá klient: volný text z vody by šel na web a k posádkám bez
/// jediného čtení. Hodnoty se nepřečíslovávají.
/// </summary>
public enum DuvodKonceDne
{
    /// <summary>Odjelo se, co se mělo. Běžný konec dne.</summary>
    ProgramOdjety = 0,

    NedostatekVetru = 1,

    Pocasi = 2,

    Bezpecnost = 3,

    /// <summary>Uplynul čas posledního možného startu z vypsání (J1.3(7)).</summary>
    PosledniStart = 4,
}

/// <summary>Co konec dne udělá s jednou rozjížďkou (<see cref="KonecDne.Roztrid"/>).</summary>
public enum NalozeniPriKonciDne
{
    /// <summary>Dojetá nebo zrušená. Konce dne se netýká.</summary>
    Netyka = 0,

    /// <summary>
    /// Ohlášená, neodstartovaná, bez běžící procedury a bez výsledků.
    /// Odloží se — a když končí regata, vyřadí.
    /// </summary>
    Cekajici = 1,

    /// <summary>Běží startovní procedura. Nejdřív odložit, nebo zrušit.</summary>
    Procedura = 2,

    /// <summary>Visí první opakovač. Nejdřív svěsit, nebo zrušit.</summary>
    Opakovac = 3,

    /// <summary>Jede, nebo start právě padl a appka ho ještě hlásí.</summary>
    Jede = 4,

    /// <summary>
    /// Nikým nedořešená: jízda starší třiceti hodin, start, který nikdo
    /// nepotvrdil, rozepsaný přepis papíru. Nesahá se na ni, jen se vypíše.
    /// </summary>
    Zbyla = 5,
}

/// <summary>Co o rozjížďce konec dne potřebuje vědět. Bez databáze, kvůli testům.</summary>
public record RozjizdkaPriKonciDne(
    int Cislo, StavRozjizdky Stav, DateTimeOffset? StartV, DateTimeOffset? OpakovacOd, bool MaVysledky);

/// <summary>
/// <b>Jedeme do přístavu</b> — konec závodního dne z vody. Čistá pravidla,
/// bez databáze.
///
/// <para>
/// <b>Zadání</b> (Filip, 28. 11. 2026, se snímkem obrazovky rozhodčího):
/// *„Nedává mi rozhraní rozhodčího jinou šanci při zrušení rozjížďky, než
/// ohlásit další rozjížďku. Ale co když třeba počasí nedovoluje ohlásit
/// další rozjížďku a zkrátka regata se končí."* Název a místo vedle
/// „Ohlásit rozjížďku“ padly 29. 10. 2026 (docs/APPKA-PORADI-PRACI.md);
/// postavené to nebylo, soupis odchylek to vedl jako jedinou položku, které
/// chyběl endpoint.
/// </para>
///
/// <para>
/// <b>Pravidlově je to AP nad A</b>: rozjížďky, které neodstartovaly, se
/// odkládají a ten den se už nezávodí. <b>Odkládají, neruší</b> — odložená
/// rozjížďka se smí jet jiný den, takže se další závodní den vrátí pod
/// svým číslem. Vyřadí se jen tehdy, když končí celá regata.
/// </para>
///
/// <para>
/// <b>Rozjížďku, která jede nebo startuje, konec dne nepřejede.</b> Konec
/// rozjížďky je rozhodnutí rozhodčího — cíl, nebo zrušení podle ZPJ 32.1 —,
/// ne vedlejší účinek (PLAN.md, *uzavření dne*). Co nikdo nedořešil, konec
/// dne naopak nebrzdí: panel ani cíl by takovou rozjížďku nenašly
/// (<c>start.ts</c> ji přeskakuje) a rozhodčí by stál ve slepé uličce.
/// Jen se vypíše.
/// </para>
///
/// <para>
/// Oponentura ze čtyř oborů 28. 11. 2026 návrh změnila v šesti bodech;
/// důvody jsou u jednotlivých pravidel níž.
/// </para>
/// </summary>
public static class KonecDne
{
    /// <summary>
    /// <b>Jak dlouho po konci dne ještě běží záznam tras.</b> Lodě teprve
    /// jedou do přístavu, a právě v počasí, kvůli kterému se končí, je
    /// poslední známá poloha to nejcennější, co tracker má (PLAN.md, okno
    /// závodního dne: *„po dojezdu, dokud nejsou všichni zpátky"*). Okno se
    /// proto nezavírá, jen zkracuje; dřív ho uzavře web, až jsou všichni
    /// v přístavu.
    /// </summary>
    public static readonly TimeSpan RezervaNaNavrat = TimeSpan.FromMinutes(90);

    /// <summary>
    /// <b>Jak dlouho jde konec dne vrátit.</b> AP nad A pravidla vzít zpět
    /// neumějí — start po něm by lodím, které už odjely, dal DNC a nárok na
    /// nápravu (ZPJ 61.4(b)). Čtvrt hodiny je oprava omylu, ne změna názoru;
    /// potom se týž den pokračuje jedině novou rozpravou.
    /// </summary>
    public static readonly TimeSpan LhutaVraceni = TimeSpan.FromMinutes(15);

    /// <summary>
    /// Jízda starší než tohle je zapomenutá. Totéž číslo jako
    /// <c>NEJDELSI_JIZDA_S</c> v appce — panel starší jízdu neukáže.
    /// </summary>
    public static readonly TimeSpan NejdelsiJizda = TimeSpan.FromHours(30);

    /// <summary>
    /// Tak dlouho appka padlý start hlásí serveru sama (<c>NEOHLASENY_START_S</c>).
    /// Potom už panel takovou rozjížďku neukazuje.
    /// </summary>
    public static readonly TimeSpan HlaseniStartu = TimeSpan.FromMinutes(15);

    /// <summary>
    /// <b>Kdo smí ukončit den</b>: pořadatel zastávky, nebo rozhodčí ročníku
    /// (správce je pokrývá). Totéž síto jako uzavření okna; pomocník ne —
    /// konec dne je rozhodnutí závodní komise, ne úkon u cíle.
    /// <para>
    /// Vyřadit neodstartovanou rozjížďku s koncem regaty tím smí i rozhodčí
    /// — od 3. 12. 2026 to není výjimka, rozepsanou rozjížďku smí rušit
    /// i jinak (<see cref="Workflow.ZrusitSmiIRozhodci"/>). Platí i pro vrácení.
    /// </para>
    /// </summary>
    public static bool Smi(bool poradatelZastavky, bool rozhodciRocniku) =>
        poradatelZastavky || rozhodciRocniku;

    /// <summary>Co konec dne udělá s rozjížďkou. Viz <see cref="NalozeniPriKonciDne"/>.</summary>
    public static NalozeniPriKonciDne Roztrid(RozjizdkaPriKonciDne r, DateTimeOffset ted, int delkaProceduryMin)
    {
        if (r.Stav is StavRozjizdky.Dokoncena or StavRozjizdky.Zrusena) return NalozeniPriKonciDne.Netyka;

        if (r.Stav == StavRozjizdky.Probiha)
            return r.StartV is { } jela && ted - jela > NejdelsiJizda
                ? NalozeniPriKonciDne.Zbyla
                : NalozeniPriKonciDne.Jede;

        // Visící opakovač panel ukazuje vždycky, takže tady slepá ulička
        // nehrozí: rozhodčí ho svěsí, nebo rozjížďku zruší.
        if (r.OpakovacOd is not null) return NalozeniPriKonciDne.Opakovac;

        if (r.StartV is { } start)
        {
            // <b>Start v minulosti u plánované rozjížďky</b> je buď start,
            // který appka zrovna hlásí (prvních patnáct minut), nebo start,
            // o kterém server nikdy neslyšel. Ten druhý se od plánu, který
            // se nejel, rozeznat nedá — a smazat čas rozjížďce, která na vodě
            // jela, by bylo horší než ji nechat stát.
            if (start <= ted)
                return ted - start <= HlaseniStartu ? NalozeniPriKonciDne.Jede : NalozeniPriKonciDne.Zbyla;

            if (start - TimeSpan.FromMinutes(delkaProceduryMin) <= ted) return NalozeniPriKonciDne.Procedura;
        }

        // Plánovaná rozjížďka s výsledky je přepis papíru z břehu
        // (Zapis.cs), ne čekání na vítr.
        return r.MaVysledky ? NalozeniPriKonciDne.Zbyla : NalozeniPriKonciDne.Cekajici;
    }

    /// <summary>Věta, kterou konec dne odmítne kvůli rozjížďce — nebo <c>null</c>.</summary>
    public static string? ProcNejdeKvuliRozjizdce(int cislo, NalozeniPriKonciDne nalozeni) => nalozeni switch
    {
        NalozeniPriKonciDne.Procedura =>
            $"Rozjížďce {cislo} běží startovní procedura. Nejdřív start odlož, nebo rozjížďku zruš.",
        NalozeniPriKonciDne.Opakovac =>
            $"U rozjížďky {cislo} visí první opakovač. Nejdřív ho svěs, nebo rozjížďku zruš.",
        NalozeniPriKonciDne.Jede =>
            $"Rozjížďka {cislo} podle appky pořád jede. Je-li dojetá, zastav v cíli časomíru — "
            + "dojezdy z papíru se dopíšou. Zrušit ji jde jen z důvodu podle ZPJ 32.1.",
        _ => null,
    };

    /// <summary>
    /// <b>Jede se dnes ta regata?</b> Pražské dnes mezi prvním a posledním
    /// vypsaným dnem, nebo běžící okno (dvacetičtyřhodinovka přetéká přes
    /// půlnoc). Jinak by šlo ukončit den u regaty, kterou si rozhodčí jen
    /// otevřel kvůli přihláškám.
    /// </summary>
    public static bool JeDenRegaty(DateOnly datum, DateOnly? datumKonce, DateTimeOffset ted, bool oknoBezi)
    {
        var dnes = Praha.Den(ted);
        return oknoBezi || (dnes >= datum && dnes <= (datumKonce ?? datum));
    }

    /// <summary>
    /// Je dnes poslední vypsaný den? Pak konec dne končí i regatu. Den po
    /// něm taky — regata, která se dojíždí po termínu, končí tím spíš.
    /// </summary>
    public static bool JePosledniDen(DateOnly datum, DateOnly? datumKonce, DateTimeOffset ted) =>
        Praha.Den(ted) >= (datumKonce ?? datum);

    /// <summary>Proč tu regatu ukončit nejde — nebo <c>null</c>.</summary>
    public static string? ProcNejde(StavZavodu stav, DruhZastavky druh, bool denRegaty) =>
        Kalendar.ProcNejdePoharove(druh)
        ?? (stav is not (StavZavodu.Vypsany or StavZavodu.Odjety)
            ? $"Den se ukončuje u vypsané regaty. Tahle je ve stavu „{Kalendar.Nazev(stav)}“."
            : !denRegaty
                ? "Regata se dnes nejede, takže není co ukončit."
                : null);

    /// <summary>
    /// <b>Platí konec dne?</b> Dokud nezačal nový den rozpravou (novější
    /// okno) a — u konce „pro dnešek“ — dokud nepřišla pražská půlnoc.
    /// <para>
    /// Den se v plánu počítá z rozprav, ne z kalendáře (OknaSprava), takže
    /// rozprava je to, čím se pokračuje: druhý den regaty, nebo týž den po
    /// lhůtě na vrácení. Konec regaty půlnocí nevyprší.
    /// </para>
    /// </summary>
    public static bool Plati(
        DateTimeOffset? v, bool regataKonci, DateTimeOffset? posledniRozpravaV, DateTimeOffset ted) =>
        v is { } konec
        && !(posledniRozpravaV is { } rozprava && rozprava > konec)
        && (regataKonci || ted < Praha.PulnocPo(konec));

    /// <summary>Do kdy konec platí, když se mezitím nic nestane. U konce regaty <c>null</c>.</summary>
    public static DateTimeOffset? PlatiDo(DateTimeOffset v, bool regataKonci) =>
        regataKonci ? null : Praha.PulnocPo(v);

    /// <summary>Do kdy jde konec dne vrátit (<see cref="LhutaVraceni"/>).</summary>
    public static DateTimeOffset VratitDo(DateTimeOffset v) => v + LhutaVraceni;

    /// <summary>Proč už konec dne vrátit nejde — nebo <c>null</c>.</summary>
    public static string? ProcNejdeVratit(DateTimeOffset v, DateTimeOffset ted) =>
        ted > VratitDo(v)
            ? $"Konec dne z {Vypsani.CasVPraze(v)} už vrátit nejde — vrací se jen do čtvrt hodiny, "
              + "než lodě odjedou. Pokračovat se dá novou rozpravou."
            : null;

    /// <summary>
    /// <b>Start po konci dne server odmítne</b> — spuštění procedury i padlý
    /// start, které přišly po něm. Starší appka nebo zastaralá obrazovka
    /// o konci dne neví a nabídne „Pojede se další?“; tady se to pozná.
    /// Úkony z doby před koncem dne projdou: podržený úkon z fronty i přepis.
    /// </summary>
    public static string? ProcNejdeStartovat(
        DateTimeOffset? v, bool regataKonci, DateTimeOffset? posledniRozpravaV,
        DateTimeOffset kdy, DateTimeOffset ted)
    {
        if (v is not { } konec || kdy <= konec || !Plati(v, regataKonci, posledniRozpravaV, ted)) return null;

        var co = regataKonci ? "Regata skončila" : "Pro dnešek je konec";
        var dal = ted <= VratitDo(konec)
            ? $"Vrátit to jde do {Vypsani.CasVPraze(VratitDo(konec))}."
            : regataKonci
                ? "Pokračovat se dá jen novou rozpravou."
                : "Další start až s rozpravou dalšího závodního dne.";
        return $"{co} od {Vypsani.CasVPraze(konec)} (Jedeme do přístavu), takže se nestartuje. {dal}";
    }

    /// <summary>Nový tvrdý konec okna: teď plus rezerva, ale nikdy později než ten původní.</summary>
    public static DateTimeOffset ZkracenyKonec(DateTimeOffset tvrdyKonec, DateTimeOffset ted) =>
        ted + RezervaNaNavrat < tvrdyKonec ? ted + RezervaNaNavrat : tvrdyKonec;

    /// <summary>
    /// <b>Uzavřít regatu jako odjetou?</b> Jen když končí, je vypsaná a je
    /// z ní venku aspoň jedna započítaná rozjížďka s lodí v cíli.
    /// <para>
    /// <b>Ne hned při konci dne</b> (oponentura, 28. 11. 2026): průběžné
    /// pořadí bere každou odjetou regatu a z ní jen publikované rozjížďky,
    /// takže odjetá regata bez venku vydaných výsledků by celému ročníku
    /// ukázala sloupec DNC a přepočítané škrty — večer po regatě, dokud
    /// běží protestní lhůta. Proto se uzavírá se svými prvními výsledky
    /// (<c>VysledkySprava.PublikujAsync</c>). Nepřijdou-li, platí dál
    /// dvoudenní automat (<see cref="Uzavirani"/>).
    /// </para>
    /// <para>
    /// <b>Rozjížďka bez lodi v cíli se nepočítá</b> — tak vypadá právě den,
    /// kdy nefouká (všichni DNF), a vypsání poháru žádá aspoň jednu platnou
    /// dokončenou rozjížďku.
    /// </para>
    /// </summary>
    public static bool MaSeRegataUzavrit(StavZavodu stav, bool regataKonci, bool maVerejnouDojetou) =>
        stav == StavZavodu.Vypsany && regataKonci && maVerejnouDojetou;

    /// <summary>Český název důvodu — stejnými slovy jako dlaždice v appce.</summary>
    public static string Nazev(DuvodKonceDne duvod) => duvod switch
    {
        DuvodKonceDne.ProgramOdjety => "Program je odjetý",
        DuvodKonceDne.NedostatekVetru => "Nedostatek větru",
        DuvodKonceDne.Pocasi => "Počasí",
        DuvodKonceDne.Bezpecnost => "Bezpečnost",
        DuvodKonceDne.PosledniStart => "Poslední možný start",
        _ => duvod.ToString(),
    };

    /// <summary>
    /// Důvod u rozjížďky, kterou vyřadil konec regaty. <b>Není to zrušení
    /// podle ZPJ 32.1</b> — rozjížďka nikdy neodstartovala; v listině to
    /// musí být poznat.
    /// </summary>
    public static string DuvodVyrazeni(DuvodKonceDne? duvod) =>
        "Nejela — dnes se už nezávodí (AP nad A)" + (duvod is { } d ? $" · {Nazev(d)}" : "");

    /// <summary>Konec dne tak, jak ho vidí posádka, divák a tabule — nebo <c>null</c>, když neplatí.</summary>
    public static KonecDneVerejnyDto? Verejne(
        DateTimeOffset? v, DuvodKonceDne? duvod, bool regataKonci,
        DateTimeOffset? posledniRozpravaV, DateTimeOffset ted) =>
        v is { } konec && Plati(v, regataKonci, posledniRozpravaV, ted)
            ? new KonecDneVerejnyDto(konec, duvod, regataKonci, PlatiDo(konec, regataKonci), VratitDo(konec))
            : null;

    /// <summary>
    /// Věta pro rozhodčího: co se stalo a co zbývá. Krátké věty — čte se na
    /// lodi, která se houpe.
    /// </summary>
    public static string Veta(
        bool regataKonci, IReadOnlyList<int> odlozene, IReadOnlyList<int> vyrazene, IReadOnlyList<int> zbylo,
        DateTimeOffset? oknoDo, StavZavodu stav, bool maDojetou)
    {
        var casti = new List<string> { regataKonci ? "Regata skončila." : "Pro dnešek konec." };

        if (odlozene.Count > 0)
            casti.Add(odlozene.Count == 1
                ? $"Rozjížďka {odlozene[0]} je odložená, pojede se pod svým číslem další závodní den."
                : $"{Rozjizdky(odlozene)} jsou odložené, pojedou se pod svými čísly další závodní den.");

        if (vyrazene.Count > 0)
            casti.Add(vyrazene.Count == 1
                ? $"Rozjížďka {vyrazene[0]} se nejela."
                : $"{Rozjizdky(vyrazene)} se nejely.");

        if (zbylo.Count > 0)
            casti.Add(zbylo.Count == 1
                ? $"Rozjížďka {zbylo[0]} zůstala otevřená — vyřeš ji na webu."
                : $"{Rozjizdky(zbylo)} zůstaly otevřené — vyřeš je na webu.");

        if (oknoDo is { } okno) casti.Add($"Záznam tras doběhne v {Vypsani.CasVPraze(okno)}.");

        if (regataKonci)
            casti.Add(stav == StavZavodu.Odjety
                ? "Regata je odjetá."
                : maDojetou
                    ? "Odjetá bude, až budou venku výsledky první rozjížďky."
                    : "Žádná rozjížďka nemá loď v cíli — o zrušení nebo náhradním termínu rozhodne rozhodčí na webu.");

        return string.Join(" ", casti);
    }

    /// <summary>
    /// <b>Zapomene konec dne</b> — když ho vrátí rozhodčí, nebo když o regatě
    /// rozhodne člověk jinak: vrátí ji mezi vypsané, přesune termín, nebo ji
    /// zruší (kontrola 29. 11. 2026). Konec regaty jinak půlnocí nevyprší
    /// a visel by veřejně, i když se regata pojede jindy nebo vůbec.
    /// </summary>
    public static void Zapomen(Zavod zavod)
    {
        zavod.KonecDneV = null;
        zavod.KonecDneKdoId = null;
        zavod.KonecDneDuvod = null;
        zavod.KonecDneRegataKonci = false;
        zavod.KonecDneVyrazene = null;
        zavod.KonecDneOknoId = null;
        zavod.KonecDnePuvodniKonecOkna = null;
    }

    /// <summary>„Rozjížďky 4 a 5“, „Rozjížďky 3, 4 a 5“.</summary>
    private static string Rozjizdky(IReadOnlyList<int> cisla) =>
        $"Rozjížďky {string.Join(", ", cisla.Take(cisla.Count - 1))} a {cisla[^1]}";
}
