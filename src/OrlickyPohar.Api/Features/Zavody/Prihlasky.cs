namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Loď, která v ročníku ještě není. Přihlášením na zastávku se stává
/// účastníkem ročníku v téhle kategorii.
/// </summary>
public record NovaLodVstup(
    string Nazev,
    string Kategorie,
    string MajitelJmeno,
    string MajitelPrijmeni,
    string? CisloPlachty = null,
    string? Typ = null,
    /// <summary>
    /// <b>Loď z půjčovny</b> (konzilium půjčovní lodi, Filipovo rozhodnutí):
    /// název půjčovny. Vyplněný znamená, že nová loď je půjčovní a jejím
    /// majitelem je půjčovna; jméno majitele pak netřeba. U lodi, která už
    /// v evidenci je, se nepoužije — značku jí přepne jen správce ročníku.
    /// </summary>
    string? Pujcovna = null,
    /// <summary>Poznávací znak lodi (PL15). Nepovinný; aditivně.</summary>
    string? PoznavaciZnak = null);

/// <summary>
/// Přihlášky lodí na zastávku: kdy se smí a co s nimi jde udělat.
/// <para>
/// Čisté funkce ze stejného důvodu jako <see cref="Zapis"/> a
/// <see cref="Workflow"/>. Kdo smí, tady není — přihlašuje pořadatel
/// zastávky a to hlídají <c>Rozsahy</c>.
/// </para>
/// </summary>
public static class Prihlasky
{
    /// <summary>
    /// Proč na zastávku nejde přihlašovat — nebo <c>null</c>.
    /// <para>
    /// <b>Od vypsání.</b> Plánovaná a potvrzená zastávka má jen termín;
    /// přihlašovat se na ni by znamenalo slibovat závod, který pořadatel
    /// ještě nevypsal. Po odjetí se přihlášky dál opravují — kdo přijel,
    /// se často ví přesně až večer.
    /// </para>
    /// </summary>
    public static string? ProcNejdeNaZavod(StavZavodu stav) => stav switch
    {
        StavZavodu.Vypsany or StavZavodu.Odjety => null,
        StavZavodu.Zruseny => "Regata je zrušená, lodě se na ni nepřihlašují.",
        _ => "Závod ještě není vypsaný. Lodě se přihlašují od vypsání.",
    };

    /// <summary>
    /// <b>Rozprava zavírá startovní listinu.</b> Filip, 7. 11. 2026:
    /// *„listina po rozpravě uzamčená pro všechny kromě rozhodčího."*
    /// Tím se nálezy R38 a R39 slučují do jednoho pravidla: R39 (uzávěrka
    /// rozpravou) je důsledek R38 (do listiny smí jen rozhodčí), ne
    /// samostatná závora.
    /// <para>
    /// <b>Zadní vrátka nejsou zvláštní cesta</b>, je to rozhodčí sám. Loď,
    /// co se domluví telefonem na startu, zapíše on — stejným tlačítkem
    /// jako předtím pořadatel. Nevzniká tedy žádný režim „mimořádné
    /// zapsání", který by se dal splést s běžným.
    /// </para>
    /// <para>
    /// <b>Pořadatel nenavrhuje.</b> Zaznamenaná verze R38 mluvila o tom,
    /// že pořadatel navrhuje a rozhodčí schvaluje; tohle rozhodnutí to
    /// zjednodušilo na zámek. Fronta návrhů by byla celá nová obrazovka
    /// kvůli situaci, kterou u vody vyřídí věta přes molo.
    /// </para>
    /// </summary>
    public const string PoRozprave =
        "Rozprava proběhla. Startovní listinu od té chvíle mění jen rozhodčí.";

    /// <summary>
    /// <b>Rozhodčí má vyšší moc</b> (Filip, 2. 12. 2026: *„svolávat smí
    /// rozhodčí i pořadatel. Ano, ale rozhodčí má vyšší moc."*). Co
    /// u lodi naposledy rozhodl rozhodčí, pořadatel nepřepíše; obráceně
    /// to jde. Bez toho by potvrzení rozhodčího v klubovně — to s největší
    /// váhou — mohl kdokoliv z pořadatelů vzít zpátky jedním klepnutím.
    /// </summary>
    public const string RozhodlRozhodci = "Tohle rozhodl rozhodčí. Změnit to může jen on.";

    /// <summary>
    /// Proč tenhle člověk do startovní listiny sáhnout nemůže — nebo
    /// <c>null</c>. Platí pro přidání lodi i pro smazání přihlášky;
    /// přepínání stavů má navíc svoje pravidla ve
    /// <see cref="ProcNejdePrepnout"/>.
    /// <para>
    /// <b>Rozhodčí smí vždycky</b> (Filip, 2. 12. 2026), pořadatel jen do
    /// rozpravy. Dřív to byla výměna — do rozpravy jen pořadatel, po ní jen
    /// rozhodčí —, jenže prezence v klubovně je před rozpravou a potvrzení
    /// rozhodčího tam má mít největší váhu (zadání `VSTUP-LODI.md`, bod A).
    /// Dvě ruce v jednom seznamu tím jsou; že si nepřepisují rozhodnutí,
    /// hlídá <see cref="RozhodlRozhodci"/>.
    /// </para>
    /// </summary>
    public static string? ProcNejdeDoListiny(bool poRozprave, Kdo kdo) => (poRozprave, kdo) switch
    {
        (true, Kdo.Poradatel) => PoRozprave,
        _ => null,
    };

    /// <summary>
    /// Proč loď do tohohle stavu přepnout nejde — nebo <c>null</c>.
    /// <para>
    /// <b>Většina přechodů jde oběma směry</b>, protože překlep se musí dát
    /// vzít zpět. Výjimky:
    /// </para>
    /// <list type="bullet">
    /// <item><b>Požadavek</b> vzniká jen přihláškou z webu, ručně se do něj nevrací.</item>
    /// <item><b>Vyloučení</b> je rozhodnutí rozhodčího, a to kdykoliv.</item>
    /// <item><b>Všechno ostatní</b> smí rozhodčí vždycky a pořadatel do
    /// rozpravy (<see cref="ProcNejdeDoListiny"/>) — a to jen u lodi, o které
    /// naposledy nerozhodl rozhodčí (<see cref="RozhodlRozhodci"/>).</item>
    /// <item><b>Loď s výsledky</b> přijela. Odhlásit, odmítnout, vrátit
    /// k doplnění ani zapsat jako nedostavenou ji nejde — zmizela by ze
    /// seznamu a výsledky by přitom dál platily.</item>
    /// </list>
    /// </summary>
    public static string? ProcNejdePrepnout(
        StavUcasti ze, StavUcasti na, bool maVysledky, Kdo kdo = Kdo.Poradatel, bool poRozprave = false,
        bool rozhodlRozhodci = false, bool regataPustiPoradatele = true)
    {
        if (ze == na) return null;

        if (na == StavUcasti.Pozadavek)
            return "Požadavek vzniká jen přihláškou z webu. Loď zapiš, nebo vrať k doplnění.";

        if (kdo == Kdo.Poradatel && rozhodlRozhodci) return RozhodlRozhodci;

        // PL8: čekající přihlášku schvaluje rozhodčí, pořadatel jen se
        // zapnutým přepínačem regaty. Jinak by ji zapsal tlačítkem, které
        // mu zápis u stolu právě vzal.
        if (ze == StavUcasti.Pozadavek && na is StavUcasti.Prihlasena or StavUcasti.Potvrzena
            && !SmiSchvalit(kdo, regataPustiPoradatele))
            return SchvalujeRozhodci;

        var vylouceni = ze == StavUcasti.Vyloucena || na == StavUcasti.Vyloucena;
        // Vyloučení je rozhodčího vždycky; kolem něj se zámek rozpravy
        // neptá, protože to není vedení listiny, ale rozhodnutí o lodi.
        if (vylouceni && kdo != Kdo.Rozhodci) return "O vyloučení ze závodu rozhoduje rozhodčí.";
        if (!vylouceni && ProcNejdeDoListiny(poRozprave, kdo) is { } zamek) return zamek;

        if (maVysledky && na is StavUcasti.Zrusena or StavUcasti.Odmitnuta
                or StavUcasti.KDoplneni or StavUcasti.Nedostavila)
            return "Loď už má na zastávce výsledky, takže přijela. "
                   + "Tenhle stav jde nastavit, až výsledky v zápisu rozjížděk smažeš.";

        return null;
    }

    /// <summary>
    /// <b>Smí ten, kdo loď zapisuje, přihlášku rovnou schválit?</b> (PL8,
    /// Filip 14. 12. 2026.) Rozhodčí vždycky; pořadatel jen u regaty, kde
    /// rozhodčí zapnul <i>Pořadatelský tým to zvládne sám</i>
    /// (<see cref="Zavod.PoradatelZapisujeVysledky"/>) — týž přepínač, který
    /// mu pouští dojezdy a přijetí trati (<see cref="Pomocnici.SmiPrijmoutTrat"/>).
    /// <para>
    /// <b>Vypnuto se zápis u stolu nezakazuje</b>, jen čeká: loď, která
    /// přijela bez přihlášky, se zapíše jako požadavek a schválí ji
    /// rozhodčí (P3). Někde zvládne pořadatelský tým přihlášky, start i cíl
    /// sám, jinde drží štábní kulturu rozhodčí. Správce jedná jako rozhodčí
    /// (pokrývá ho), takže ho přepínač neomezuje.
    /// </para>
    /// </summary>
    public static bool SmiSchvalit(Kdo kdo, bool regataPustiPoradatele) =>
        kdo == Kdo.Rozhodci || regataPustiPoradatele;

    public const string SchvalujeRozhodci =
        "Přihlášku schvaluje rozhodčí. Pořadatel ji schválí jen u regaty, kde rozhodčí zapnul "
        + "„Pořadatelský tým to zvládne sám“.";

    /// <summary>Kdo přihlášku přepíná. Pravidla se liší, viz <see cref="ProcNejdePrepnout"/>.</summary>
    public enum Kdo
    {
        Poradatel,
        Rozhodci,
    }

    /// <summary>
    /// Přechody, u kterých musí být napsané proč. Kapitán se jinak nedozví,
    /// co má doplnit, a vyloučení bez důvodu by nešlo obhájit.
    /// </summary>
    public static bool PotrebujeDuvod(StavUcasti na) =>
        na is StavUcasti.KDoplneni or StavUcasti.Odmitnuta or StavUcasti.Vyloucena;

    public const int DuvodNejvic = 500;

    public static string? ProcNejdeDuvod(StavUcasti na, string? duvod)
    {
        if (PotrebujeDuvod(na) && string.IsNullOrWhiteSpace(duvod))
            return na switch
            {
                StavUcasti.KDoplneni => "Napiš, co má kapitán doplnit nebo opravit.",
                StavUcasti.Vyloucena => "Napiš důvod vyloučení.",
                _ => "Napiš, proč přihlášku nepřijímáš.",
            };

        return duvod?.Trim().Length > DuvodNejvic ? $"Důvod může mít nejvýš {DuvodNejvic} znaků." : null;
    }

    /// <summary>
    /// Smí pořadatel přihlášku smazat? Jen nesmysl z webu: požadavek,
    /// vrácenou nebo odmítnutou, a bez výsledků. Zapsaná loď se odhlašuje — její historie
    /// má zůstat.
    /// </summary>
    public static bool SmiSmazat(StavUcasti stav, bool maVysledky) =>
        !maVysledky && stav is StavUcasti.Pozadavek or StavUcasti.Odmitnuta or StavUcasti.KDoplneni;

    /// <summary>Stavy, do kterých jde loď přepnout. Posílá se na obrazovku.</summary>
    public static IEnumerable<StavUcasti> MozneZ(
        StavUcasti ze, bool maVysledky, Kdo kdo = Kdo.Poradatel, bool poRozprave = false,
        bool rozhodlRozhodci = false, bool regataPustiPoradatele = true) =>
        Enum.GetValues<StavUcasti>()
            .Where(na => na != ze
                         && ProcNejdePrepnout(ze, na, maVysledky, kdo, poRozprave, rozhodlRozhodci,
                             regataPustiPoradatele) is null);

    /// <summary>
    /// Je loď v tomhle stavu na veřejné stránce zastávky? Seznam je o tom,
    /// kdo jede nebo jel. Nepřijaté, odhlášené a nedostavené tam nejsou;
    /// vyloučená ano — její výsledky se na stránce ukazují taky.
    /// </summary>
    public static bool VerejneViditelna(StavUcasti stav) =>
        stav is StavUcasti.Prihlasena or StavUcasti.Potvrzena or StavUcasti.Vyloucena;

    /// <summary>
    /// Proč novou loď nejde založit — nebo <c>null</c>. Délky jsou ty ze
    /// schématu: databáze by delší text odmítla až při uložení, a to
    /// hláškou, které pořadatel nerozumí.
    /// </summary>
    public static string? ProcNejdeNovaLod(NovaLodVstup v)
    {
        if (string.IsNullOrWhiteSpace(v.Nazev)) return "Loď musí mít název.";
        if (v.Nazev.Trim().Length > 120) return "Název lodi má nejvýš 120 znaků.";
        if (string.IsNullOrWhiteSpace(v.Kategorie)) return "Vyber kategorii, ve které loď pojede.";

        // Půjčovna je majitel jedním polem — název firmy příjmení nemá.
        if (!string.IsNullOrWhiteSpace(v.Pujcovna))
        {
            if (v.Pujcovna.Trim().Length > 80) return "Název půjčovny má nejvýš 80 znaků.";
        }
        // Majitel stojí ve výsledcích vedle lodi, takže bez něj by řádek
        // v tabulce zůstal napůl prázdný.
        else if (string.IsNullOrWhiteSpace(v.MajitelJmeno) || string.IsNullOrWhiteSpace(v.MajitelPrijmeni))
            return "Vyplň jméno i příjmení majitele. Ve výsledcích stojí vedle lodi.";
        else if (v.MajitelJmeno.Trim().Length > 80 || v.MajitelPrijmeni.Trim().Length > 80)
            return "Jméno i příjmení majitele mají nejvýš 80 znaků.";

        if (v.CisloPlachty?.Trim().Length > 20) return "Číslo plachty má nejvýš 20 znaků.";
        if (v.Typ?.Trim().Length > 80) return "Typ lodi má nejvýš 80 znaků.";
        if (Zapis.UpravZnak(v.PoznavaciZnak).Item2 is { } chybaZnaku) return chybaZnaku;

        return null;
    }
}
