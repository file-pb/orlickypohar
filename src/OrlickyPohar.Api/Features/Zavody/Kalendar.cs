using OrlickyPohar.Api.Features.Identita;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Pravidla kalendáře ročníku, která nepotřebují databázi: kdo smí posunout
/// zastávku kam, co je platný termín a jak se z názvu stane adresa.
/// <para>
/// Zvlášť ze stejného důvodu jako <c>Prava</c>, <c>Udeleni</c> a
/// <c>Psani</c>: ptá se na ně každý zápis, takže se to musí dát zkoušet bez
/// databáze, bez tokenu a bez Dockeru.
/// </para>
/// </summary>
public static class Kalendar
{
    /// <summary>Nejdelší slug, který se ještě vejde do sloupce zastávky.</summary>
    private const int SlugNejvic = 80;

    /// <summary>
    /// Stavy tak, jak jdou v čase po sobě. <b>Je to řada, ne čísla výčtu</b>
    /// — <c>Potvrzeny</c> má číslo 4, protože přibyl později a přečíslování
    /// by z odjetých závodů udělalo zrušené.
    /// </summary>
    public static readonly StavZavodu[] Rada =
        [StavZavodu.Planovany, StavZavodu.Potvrzeny, StavZavodu.Vypsany, StavZavodu.Odjety];

    /// <summary>
    /// Kdo zastávku do tohohle stavu dostane. Přesně podle tabulky
    /// životního cyklu: <b>termín je věc rozhodčího, průběh závodu věc
    /// pořadatele</b>.
    /// <para>
    /// Rozhoduje <b>cílový</b> stav, ne směr. Stáhnout vypsaný závod zpátky
    /// na potvrzený termín tedy smí rozhodčí, ne organizátor — vypsání už
    /// vidělo publikum a vzít ho zpátky je zásah do kalendáře, ne do závodu.
    /// </para>
    /// <para>
    /// Správce smí obojí, protože ve svém rozsahu smí všechno; plyne to
    /// z <see cref="Prava"/> a neopisuje se to sem.
    /// </para>
    /// </summary>
    public static Role KdoSmi(StavZavodu na) => na switch
    {
        StavZavodu.Vypsany or StavZavodu.Odjety => Role.Organizator,
        _ => Role.Rozhodci,
    };

    /// <summary>
    /// Smí tenhle krok vedle role z <see cref="KdoSmi"/> i pořadatel té
    /// regaty? <b>Jen zrušení</b> (Filip, 10. 12. 2026, závěr konzilia nad
    /// navigací ročníku, oddíl <i>Rozhodl Filip</i>, bod 1): regatu ruší
    /// pořadatel, rozhodčí i správce — o tom, že se nepojede, se ví nejdřív
    /// u vody.
    /// <para>
    /// <b>Je to výjimka vedle tabulky, ne její změna.</b> <see cref="KdoSmi"/>
    /// vrací dál rozhodčího a <c>Prava</c> se nemění: pořadatel nedostal
    /// práva rozhodčího, jen druhou cestu k jednomu kroku. Návrat zrušené
    /// regaty do plánu zůstává rozhodčímu — obnovený termín se potvrzuje
    /// znovu.
    /// </para>
    /// </summary>
    public static bool SmiIPoradatel(StavZavodu na) => na == StavZavodu.Zruseny;

    /// <summary>
    /// Proč zastávka takhle posunout nejde — nebo <c>null</c>, když jde.
    /// <para>
    /// Platí čtyři pravidla a nic víc:
    /// </para>
    /// <list type="number">
    /// <item>
    /// <b>Po řadě, o jeden krok, oběma směry.</b> Přeskočit dopředu nejde:
    /// vypsat závod na termín, který rozhodčí nepotvrdil, by znamenalo, že
    /// si organizátor odsouhlasil termín sám. Krok zpátky jde, protože
    /// překlep se musí dát vzít zpět.
    /// </item>
    /// <item>
    /// <b>Zrušit jde všechno, co se ještě nejelo.</b> Odjetý závod se
    /// zrušit nedá — jsou v něm výsledky a ty by zmizely z pohárů, aniž by
    /// je kdo smazal.
    /// </item>
    /// <item>
    /// <b>Zrušená zastávka se vrací jako plánovaná.</b> Ne rovnou jako
    /// vypsaná: když se termín obnoví, musí ho někdo znovu potvrdit.
    /// </item>
    /// <item>
    /// <b>Odjetá regata se mezi vypsané nevrací, dokud se z ní něco počítá
    /// do poháru.</b> Průběžné pořadí bere jen odjeté regaty
    /// (<c>PoradiEndpoints</c>), takže krok zpět by z něj regatu vyndal
    /// i s body a všem lodím přepočítal škrty — jedním klepnutím, které
    /// smí i pořadatel té jediné regaty, a aniž by se kdokoliv dotkl
    /// výsledků. Co má z poháru ven, jde po rozjížďkách („Vrátit k revizi“,
    /// „Vyndat z poháru“); teprve prázdná regata se vrátí.
    /// <para>
    /// <b>Prázdná odjetá regata v pořadí přitom nechybí</b>: stojí tam jako
    /// sloupec, ve kterém mají všechny lodě stejné body za neúčast, a bere
    /// jim jeden škrt. Vrátit ji mezi vypsané je tedy oprava chybného
    /// „odjeto“, ne zásah do výsledků — a proto to pravidlo pouští.
    /// </para>
    /// <para>
    /// Rozhodnuto konziliem 27. 11. 2026 (bod 3 závěru revize webu, hlasy
    /// 3 : 2 proti výjimce pro rozhodčího): výjimka by nechala otevřenou
    /// přesně tu cestu, kterou má pravidlo zavřít.
    /// </para>
    /// </item>
    /// </list>
    /// <para>
    /// <paramref name="vPoharu"/> je počet rozjížděk regaty, které se právě
    /// počítají do poháru (<c>KalendarSprava.VPoharuAsync</c>). <b>Nemá
    /// výchozí hodnotu schválně</b>: kdo by ji zapomněl předat, dostal by
    /// pravidlo, které pouští všechno.
    /// </para>
    /// </summary>
    public static string? ProcNejde(StavZavodu ze, StavZavodu na, int vPoharu)
    {
        if (ze == na) return null;

        if (ProcNejdeZpetZOdjete(ze, na, vPoharu) is { } vPoharuJe) return vPoharuJe;

        if (na == StavZavodu.Zruseny)
            return ze == StavZavodu.Odjety
                ? "Odjetý závod zrušit nejde — jsou v něm výsledky, které se počítají do poháru."
                : null;

        if (ze == StavZavodu.Zruseny)
            return na == StavZavodu.Planovany
                ? null
                : "Zrušená regata se vrací jako plánovaná. Termín pak znovu potvrď.";

        var zIndex = Array.IndexOf(Rada, ze);
        var naIndex = Array.IndexOf(Rada, na);

        return Math.Abs(zIndex - naIndex) == 1
            ? null
            : $"Ze stavu „{Nazev(ze)}“ se na „{Nazev(na)}“ neskáče. Jde to jen po jednom kroku: "
              + string.Join(" → ", Rada.Select(Nazev)) + ".";
    }

    /// <summary>
    /// Stavy, do kterých se zastávka může hnout. Posílá se na obrazovku,
    /// aby nabídla jen to, co zápis pustí — dvě různá pravidla na dvou
    /// stranách drátu se rozejdou při první změně.
    /// </summary>
    public static IEnumerable<StavZavodu> MozneZ(StavZavodu ze, int vPoharu) =>
        Enum.GetValues<StavZavodu>().Where(na => na != ze && ProcNejde(ze, na, vPoharu) is null);

    /// <summary>
    /// Čtvrté pravidlo z <see cref="ProcNejde"/> zvlášť, protože ho
    /// potřebuje i obrazovka: krok, který zápis odmítne, se nenabízí, a
    /// tlačítko, které zmizelo beze slova, si člověk vyloží jako vlastní
    /// chybu. Řádek kalendáře proto tu větu nese (<c>ZastavkaRadek.ProcNejdeZpet</c>).
    /// </summary>
    public static string? ProcNejdeZpetZOdjete(StavZavodu ze, StavZavodu na, int vPoharu) =>
        ze == StavZavodu.Odjety && na == StavZavodu.Vypsany && vPoharu > 0
            ? $"Mezi vypsané ji vrátit nejde — {Rozjizdek(vPoharu)} do poháru a průběžné pořadí "
              + "by se přepočítalo bez ní. Co do poháru nepatří, vrať k revizi nebo vyndej "
              + "z poháru ve Výsledcích; prázdná regata se pak vrátit dá."
            : null;

    /// <summary>„1 rozjížďka se počítá“, „3 rozjížďky se počítají“, „5 rozjížděk se počítá“.</summary>
    private static string Rozjizdek(int pocet) => pocet switch
    {
        1 => "1 rozjížďka se z ní počítá",
        >= 2 and <= 4 => $"{pocet} rozjížďky se z ní počítají",
        _ => $"{pocet} rozjížděk se z ní počítá",
    };

    /// <summary>
    /// Proč na zastávce nejde nic z toho, co patří poháru — rozjížďky,
    /// výsledky, přihlášky lodí — nebo <c>null</c>.
    /// <para>
    /// Jedna věta na jednom místě: ptá se na ni zápis výsledků i přihlášky
    /// a každá by jinak řekla totéž trochu jinak.
    /// </para>
    /// </summary>
    public static string? ProcNejdePoharove(DruhZastavky druh) =>
        druh == DruhZastavky.Akce
            ? "Komunitní akce nemá rozjížďky, výsledky ani přihlášky lodí."
            : null;

    /// <summary>České jméno stavu do hlášky. Obrazovka má vlastní, tohle je pro API.</summary>
    public static string Nazev(StavZavodu stav) => stav switch
    {
        StavZavodu.Planovany => "Plánovaný",
        StavZavodu.Potvrzeny => "Potvrzený",
        StavZavodu.Vypsany => "Vypsaný",
        StavZavodu.Odjety => "Odjetý",
        StavZavodu.Zruseny => "Zrušený",
        _ => stav.ToString(),
    };

    /// <summary>
    /// Adresa zastávky z názvu. Vyrábí ji <c>Psani.Slug</c> — je to totéž
    /// pravidlo a druhý opis by znamenal, že „Jarní vítr“ skončí u článku
    /// jinak než u zastávky. Liší se jen strop: sloupec zastávky je kratší.
    /// </summary>
    public static string Slug(string nazev)
    {
        var slug = Clanky.Psani.Slug(nazev);
        return slug.Length > SlugNejvic ? slug[..SlugNejvic].TrimEnd('-') : slug;
    }

    /// <summary>
    /// Proč zastávku takhle uložit nejde — nebo <c>null</c>, když jde.
    /// Vrací větu, protože jediný, kdo z toho něco má, je člověk na druhé
    /// straně obrazovky.
    /// </summary>
    public static string? ProcNejdeUlozit(
        string? nazev, DateOnly datum, DateOnly? konec, string? slug, int? rokSerie = null)
    {
        if (string.IsNullOrWhiteSpace(nazev)) return "Regata musí mít název.";

        if (string.IsNullOrEmpty(slug))
            return "Z názvu nejde udělat adresa. Napiš do něj aspoň jedno písmeno nebo číslici.";

        // Vícedenní závod má konec po začátku. Rovnost se pouští: jednodenní
        // zapsaný dvakrát je neškodný a odmítat ho by bylo jen otravné.
        if (konec is { } k && k < datum)
            return "Konec závodu je dřív než jeho začátek.";

        // <b>Regata patří do roku svého ročníku</b> (16. 10. 2026). Kalendář
        // je kalendář jednoho ročníku, takže termín v jiném roce je skoro
        // jistě překlep — při průchodu scénáři Izolepy jsem do ročníku 2026
        // vypsal regatu na rok 2027 a nic se neozvalo. Hlídá se celý termín
        // včetně konce: vícedenní závod přes Silvestra by ročník přesáhl.
        if (rokSerie is { } rok)
        {
            if (datum.Year != rok)
                return $"Ročník je {rok}, ale termín vychází na rok {datum.Year}. "
                       + "Oprav termín, nebo regatu vypiš v ročníku, kam patří.";

            if (konec is { } kon && kon.Year != rok)
                return $"Ročník je {rok}, ale konec závodu vychází na rok {kon.Year}.";
        }

        return null;
    }

    /// <summary>Nejvyšší koeficient, který dává smysl. Víc je překlep.</summary>
    public const decimal KoeficientNejvic = 10m;

    /// <summary>
    /// Nejvyšší rozumný počet škrtů. <b>Tohle číslo slibovala jen
    /// obrazovka</b> (`max="20"` na formuláři), server nic — přes API
    /// prošlo i 99 (testovací session, 16. 10. 2026). Nespadlo by to,
    /// protože bodování stejně škrtá nejvýš o jednu rozjížďku míň, než
    /// kolik jich je, ale je to rozpor mezi tím, co se slibuje, a tím,
    /// co se drží.
    /// </summary>
    public const int SkrtuNejvic = 20;

    /// <summary>
    /// <b>Proč nejdou uložit počty do poháru</b> — nebo <c>null</c>.
    ///
    /// <para>
    /// Počet škrtů, koeficient a bonus do seriálu se do 16. 10. 2026 nedaly
    /// nastavit odnikud než importem celého ročníku: <c>ZastavkaVstup</c> je
    /// nenesl, takže regata vypsaná v kalendáři měla navždy škrty 0 a
    /// koeficient 1,0 — a u okruhové regaty je obvyklý jeden škrt.
    /// </para>
    ///
    /// <para>
    /// Rozsahy jsou široké schválně: pravidla si rozhodčí upřesňuje a
    /// aplikace mu do nich nemá mluvit. Brání se jen tomu, co je jistě
    /// překlep — záporný počet škrtů a koeficient, který by výsledky
    /// vynuloval nebo poslal do nesmyslného řádu.
    /// </para>
    /// </summary>
    public static string? ProcNejdouPocty(int? pocetSkrtu, decimal? koeficient)
    {
        if (pocetSkrtu is < 0) return "Počet škrtů nemůže být záporný.";

        if (pocetSkrtu > SkrtuNejvic)
            return $"Škrtat jde nejvýš {SkrtuNejvic} rozjížděk. Vyšší číslo bývá překlep.";

        if (koeficient is null) return null;

        if (koeficient <= 0)
            return "Koeficient do poháru musí být kladný. Regatu, která se do poháru "
                   + "počítat nemá, z něj vyndej u rozjížďky.";

        if (koeficient > KoeficientNejvic)
            return $"Koeficient do poháru je nejvýš {KoeficientNejvic:0.#}. "
                   + "Vyšší číslo bývá překlep.";

        return null;
    }

    /// <summary>
    /// Původní termín po změně data — nebo <c>null</c>, když se žádný
    /// pamatovat nemá.
    /// <para>
    /// <b>Přesun není stav</b>, zůstává po něm jen tohle datum. Pamatuje se
    /// <b>první</b>, ne předposlední: termín, na který se lidé chystali, je
    /// ten, který jednou oznámil kalendář.
    /// </para>
    /// <para>
    /// <b>Plánovaná zastávka se nepřesouvá, jen se jí mění termín.</b>
    /// Předběžný kalendář je návrh a hlásit u něj „přesunuto z“ by znamenalo
    /// tvrdit, že něco platilo, když nic neplatilo.
    /// </para>
    /// </summary>
    public static DateOnly? PuvodniPoPresunu(
        StavZavodu stav, DateOnly stare, DateOnly nove, DateOnly? puvodni)
    {
        if (stare == nove) return puvodni;
        if (stav == StavZavodu.Planovany) return puvodni;

        return puvodni ?? stare;
    }

    /// <summary>
    /// Je tahle změna data <b>přesunem závodu</b>, o kterém se musí dát vědět?
    /// <para>
    /// <b>ZPJ 80</b> (nález K5): *„Když je závod přeložen na jiný termín, než
    /// je uvedeno ve vypsání závodu, všechny přihlášené lodě musejí být
    /// informovány."* Povinnost je na rozhodčím a přesun je jeho úkon —
    /// aplikace ho do 7. 11. 2026 pečlivě zapsala a neřekla o něm nikomu.
    /// </para>
    /// <para>
    /// Podmínka je tatáž jako u <see cref="PuvodniPoPresunu"/>, a schválně:
    /// kdyby se rozešly, aplikace by hlásila přesun, který si nepamatuje,
    /// nebo si pamatovala přesun, o kterém mlčí. Plánovaná zastávka proto
    /// není přesun ani tady — u návrhu kalendáře není co překládat.
    /// </para>
    /// </summary>
    /// <summary>Nejdelší důvod přesunu — vejde se do jedné notifikace.</summary>
    public const int DuvodPresunuMax = 200;

    public static string? ProcNejdeDuvodPresunu(string? duvod) =>
        duvod is not null && duvod.Trim().Length > DuvodPresunuMax
            ? $"Důvod přesunu je delší než {DuvodPresunuMax} znaků; do upozornění se nevejde."
            : null;

    /// <summary>
    /// Věta upozornění o přesunu, jak ji stanovil závěr konzilia rozhodčího 2
    /// (R46): <i>„Regata {název} se přesouvá na {datum}: {důvod}."</i>
    /// Do 12. 12. 2026 tu stálo „Termín se mění z … na …" bez důvodu — kdo
    /// dostal zprávu, nevěděl proč, a starý termín, na který se chystal,
    /// zná sám. Komunitní akce se jmenuje akce, ne regata.
    /// </summary>
    public static string VetaPresunu(DruhZastavky druh, string nazev, string novyDen, string? duvod)
    {
        var co = druh == DruhZastavky.Akce ? "Akce" : "Regata";
        var proc = string.IsNullOrWhiteSpace(duvod) ? "." : $": {duvod.Trim().TrimEnd('.')}.";
        return $"{co} {nazev} se přesouvá na {novyDen}{proc}";
    }

    public static bool JdeOPresun(StavZavodu stav, DateOnly stare, DateOnly nove) =>
        stare != nove && stav != StavZavodu.Planovany;

    /// <summary>
    /// Přečíslování zastávek podle data. Vrací pořadí pro každý
    /// identifikátor.
    /// <para>
    /// <b>Kalendář se řadí časem</b>, a pořadí zastávky je právě jeho
    /// zápis — jinak by zastávka doplněná dodatečně skončila v ročníku až
    /// za Vánoční regatou, protože dostala nejvyšší číslo. Shodné datum
    /// rozhoduje dosavadní pořadí, aby se dvoudenní víkend nepřehazoval
    /// při každém uložení.
    /// </para>
    /// </summary>
    public static IReadOnlyDictionary<int, int> Preradit(
        IEnumerable<(int Id, DateOnly Datum, int Poradi)> zastavky) =>
        zastavky
            .OrderBy(z => z.Datum).ThenBy(z => z.Poradi).ThenBy(z => z.Id)
            .Select((z, i) => (z.Id, Poradi: i + 1))
            .ToDictionary(z => z.Id, z => z.Poradi);
}
