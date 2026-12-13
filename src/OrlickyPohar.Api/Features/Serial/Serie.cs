namespace OrlickyPohar.Api.Features.Serial;

/// <summary>
/// Jeden ročník poháru. Nese kategorie a přihlášky — tedy to, co platí celý rok
/// bez ohledu na jednotlivá zastavení.
/// </summary>
public class Serie
{
    public int Id { get; set; }

    /// <summary>Orlický pohár 2026.</summary>
    public required string Nazev { get; set; }

    public int Rok { get; set; }

    /// <summary>Část veřejné adresy. Veřejné stránky se indexují, takže URL nesmí být číslo.</summary>
    public required string Slug { get; set; }

    /// <summary>Publikované ročníky vidí čtenář, nepublikované jen správce.</summary>
    public bool Publikovano { get; set; }

    /// <summary>
    /// Smí čtenář vidět výsledky jednotlivých regat tohohle ročníku?
    /// <para>
    /// Publikace je o celém ročníku, tohle o jeho vnitřku: kalendář i pořadí
    /// seriálu zůstávají veřejné, ale stránka regaty nevydá rozjížďky ani
    /// výsledky. Správce je vidí dál — ročník slouží ke kontrole a tréninku.
    /// </para>
    /// <para>
    /// <b>Není to obecný koncept, ale vlastnost jednoho ročníku.</b> Ročník
    /// 2026 vznikal z ručního sešitu a jsou v něm doložené nesrovnalosti
    /// (Filip, 23. 9. 2026); zveřejnit je po zásluze by otevřelo zpětné spory
    /// o odjeté regaty. Ročníky vedené od začátku v aplikaci tenhle problém
    /// nemají, a proto je výchozí hodnota <c>true</c>: mlčení se zapíná
    /// vědomě, ne omylem.
    /// </para>
    /// </summary>
    public bool VysledkyZavoduVerejne { get; set; } = true;

    /// <summary>
    /// Kolik nejhorších zastávek se v průběžném pořadí škrtá.
    /// <para>
    /// Je to číslo na ročníku, ne pravidlo v kódu. Rozhodčí 22. 9. 2026:
    /// od devíti zastávek dva škrty; co bylo dřív, neřešit.
    /// </para>
    /// </summary>
    public int PocetSkrtu { get; set; } = 1;

    /// <summary>
    /// Verze bodovacích pravidel, podle které se tenhle ročník počítá.
    /// <para>
    /// <b>Je to číslo na ročníku, ne poslední podoba kódu</b> (oponentura,
    /// 5. 10. 2026). Body se počítají při čtení, takže dokud byla pravidla
    /// konstanty v kódu, změnila jejich oprava body i u ročníku, který se
    /// vyhlásil loni — a z uložených pořadí se nedalo zjistit, podle čeho
    /// se vyhlašovalo. Co která verze znamená, je v
    /// <c>Features/Bodovani/PravidlaBodovani.cs</c>.
    /// </para>
    /// </summary>
    public int VerzePravidel { get; set; } = 1;

    /// <summary>
    /// Trénovací ročník: každou noc se maže a zakládá znovu z výchozího
    /// stavu (<c>Features/Trenink</c>).
    /// <para>
    /// <b>Je to pojistka, ne jen příznak pro výpis.</b> Nulování smí sáhnout
    /// jedině na ročník, který ho má — bez něj odmítne běžet, takže překlep
    /// ve slugu nemůže smazat sezónu. Proto nestačí poznat trénink podle
    /// adresy.
    /// </para>
    /// <para>
    /// Druhá věc, kterou dělá: ročník s ním není v <c>/serie</c>, takže
    /// nevyjede v kalendáři ani v rozcestníku tabule. Kdo zná adresu, otevře
    /// ho normálně — trénuje se ve správě, a tam se stejně chodí odkazem.
    /// </para>
    /// </summary>
    public bool Trenink { get; set; }

    public List<Kategorie> Kategorie { get; set; } = [];
}

/// <summary>
/// Race / Nad7m / Pod7m. Patří sérii, ne závodu — loď jede celý rok v jedné
/// kategorii, takže kategorii nese celoroční přihláška.
/// Dá se přidat i přejmenovat; do seriálu se boduje vždy uvnitř kategorie.
/// </summary>
public class Kategorie
{
    public int Id { get; set; }

    public int SerieId { get; set; }
    public Serie? Serie { get; set; }

    public required string Nazev { get; set; }

    /// <summary>Pořadí pro zobrazení. Abecedně by Nad7m předběhlo Race bez důvodu.</summary>
    public int Poradi { get; set; }
}

/// <summary>
/// Loď přihlášená do ročníku v jedné kategorii. <b>Nositel bodů v seriálu.</b>
/// Body sbírá loď, ne posádka — kormidelník se mezi závody mění, loď ne.
/// </summary>
public class Prihlaska
{
    public int Id { get; set; }

    public int SerieId { get; set; }
    public Serie? Serie { get; set; }

    public int LodId { get; set; }
    public Lode.Lod? Lod { get; set; }

    public int KategorieId { get; set; }
    public Kategorie? Kategorie { get; set; }

    /// <summary>
    /// Kde je loď v poháru. Výchozí hodnota je <b>schválená</b>, a to
    /// schválně: všechny přihlášky z doby před stavem (do 3. 12. 2026) jsou
    /// lodě, které v poháru jely, a migrace je tak nechává bez přepisu.
    /// Pravidla přechodů jsou v <see cref="PrihlaskyRocniku"/>.
    /// </summary>
    public StavPrihlasky Stav { get; set; }

    // <b>Loď, jak v tom roce jela</b> (ZAVER vstup-kapitana, bod 9). Prázdné
    // znamená „platí, co je dnes u lodi“. Vyplní se, až se loď změní
    // (převod, přejmenování, jiná plachta): minulé ročníky si tím ponechají
    // jméno, plachtu i majitele, pod kterými se tehdy jelo.
    // Viz <see cref="HistorieLodi"/>.

    /// <summary>Jméno lodi platné pro tento ročník; <c>null</c> = dnešní jméno lodi.</summary>
    public string? NazevLodi { get; set; }

    /// <summary>Plachta platná pro tento ročník; <c>null</c> = dnešní plachta lodi.</summary>
    public string? CisloPlachty { get; set; }

    /// <summary>Majitel (jméno a příjmení) platný pro tento ročník; <c>null</c> = dnešní majitel lodi.</summary>
    public string? MajitelJmeno { get; set; }

    public List<ZmenaPrihlasky> Zmeny { get; set; } = [];
}

/// <summary>
/// Stav lodi v ročníku (zadání <c>docs/VSTUP-LODI.md</c>, 2. 12. 2026).
/// Číselné hodnoty se ukládají, takže se nepřečíslovávají.
/// </summary>
public enum StavPrihlasky
{
    /// <summary>Loď do poháru patří: jezdí, boduje, je vidět.</summary>
    Schvalena = 0,

    /// <summary>Kapitán se přihlásil a rozhodčí nebo pořadatel to ještě neviděl.</summary>
    Ceka = 1,

    /// <summary>Vrácená kapitánovi: něco chybí nebo nesedí. Důvod je v historii.</summary>
    KDoplneni = 2,

    /// <summary>Do poháru nepatří. Důvod je v historii.</summary>
    Odmitnuta = 3,

    /// <summary>
    /// Vypnutá, ne smazaná (Filip, 2. 12. 2026): není vidět, nedá se
    /// přihlásit na regatu a nepočítá se do pořadí. Data i výsledky zůstávají
    /// a aktivací se vrátí všechno, i body.
    /// </summary>
    Deaktivovana = 4,
}

/// <summary>
/// Jedna změna stavu lodi v ročníku. Stejný vzor jako
/// <c>Zavody.ZmenaUcasti</c>, ze stejného důvodu: na posledním zápisu stojí
/// vyšší moc rozhodčího, a ta se musí dát doložit.
/// </summary>
public class ZmenaPrihlasky
{
    public int Id { get; set; }

    public int PrihlaskaId { get; set; }
    public Prihlaska? Prihlaska { get; set; }

    /// <summary>Prázdné u vzniku přihlášky.</summary>
    public StavPrihlasky? Ze { get; set; }
    public StavPrihlasky Na { get; set; }

    public DateTimeOffset Kdy { get; set; }

    /// <summary>Kdo změnu udělal. Prázdné znamená veřejnost nebo import.</summary>
    public Guid? UzivatelId { get; set; }

    /// <summary>Udělal ji jako rozhodčí? Zapisuje se v okamžiku změny, jako u účasti.</summary>
    public bool Rozhodci { get; set; }

    public string? Duvod { get; set; }
}
