namespace OrlickyPohar.Api.Features.Serial;

/// <summary>
/// Pravidla stavu lodi v ročníku. Čisté funkce bez databáze, ze stejného
/// důvodu jako <c>Zavody.Prihlasky</c>: ptá se na ně každá změna a musí se
/// dát vyzkoušet bez Postgresu.
/// <para>
/// <b>Proč to existuje</b> (zadání <c>docs/VSTUP-LODI.md</c>, 2. 12. 2026).
/// Celoroční přihláška do té doby stav neměla. Vznikala mimochodem
/// s první přihláškou na regatu a nedala se schválit, odmítnout ani vypnout,
/// takže pořadatel schvaloval tutéž loď na každé regatě znovu a Miloš neměl
/// kde vidět, kdo na schválení do poháru čeká.
/// </para>
/// <para>
/// <b>Kdo rozhoduje.</b> Rozhodčí ročníku a pořadatel s právem na celý
/// ročník. Rozhodčí má vyšší moc (Filip, 2. 12. 2026): co naposledy rozhodl
/// on, pořadatel nepřepíše — stejně jako u přihlášky na regatu.
/// </para>
/// </summary>
public static class PrihlaskyRocniku
{
    /// <summary>V jaké roli kdo jedná.</summary>
    public enum Kdo
    {
        Poradatel,
        Rozhodci,
    }

    /// <summary>
    /// Stavy, které se počítají do pořadí a jsou vidět veřejně. Jen
    /// schválená: čekající loď v poháru ještě není, a kdyby se počítala,
    /// dostávala by body za neúčast na regatách, na které se nikdy nehlásila.
    /// Pole, ne metoda, aby šlo použít v dotazu (<c>Contains</c> se přeloží
    /// do SQL, volání metody ne).
    /// </summary>
    public static readonly StavPrihlasky[] Pocitane = [StavPrihlasky.Schvalena];

    public const string NeniPrechod = "Takhle přihlášku do poháru změnit nejde.";

    public const string Deaktivovana =
        "Loď je v poháru deaktivovaná. Nejdřív ji aktivuj v přihláškách ročníku.";

    public const string Odmitnuta =
        "Přihláška lodi do poháru byla odmítnutá. Ozvi se rozhodčímu.";

    public const string MaVysledky =
        "Loď už v ročníku jela a má výsledky, takže z poháru odejít nemůže. "
        + "Deaktivuj ji: nebude vidět ani se počítat a dá se vrátit.";

    /// <summary>Kam se z daného stavu dá přejít.</summary>
    public static IReadOnlyList<StavPrihlasky> MozneZ(StavPrihlasky z) => z switch
    {
        StavPrihlasky.Ceka => [StavPrihlasky.Schvalena, StavPrihlasky.KDoplneni, StavPrihlasky.Odmitnuta],
        StavPrihlasky.KDoplneni => [StavPrihlasky.Schvalena, StavPrihlasky.Odmitnuta],
        StavPrihlasky.Odmitnuta => [StavPrihlasky.Schvalena],
        StavPrihlasky.Schvalena => [StavPrihlasky.Deaktivovana],
        StavPrihlasky.Deaktivovana => [StavPrihlasky.Schvalena],
        _ => [],
    };

    /// <summary>
    /// Co z daného stavu smí ten, kdo se ptá. Pořadateli se nic nenabízí,
    /// když naposledy rozhodl rozhodčí — obrazovka tak neukáže tlačítko,
    /// které by API odmítlo.
    /// </summary>
    public static IReadOnlyList<StavPrihlasky> Nabidka(StavPrihlasky z, Kdo kdo, bool rozhodlRozhodci) =>
        kdo == Kdo.Poradatel && rozhodlRozhodci ? [] : MozneZ(z);

    /// <summary>
    /// Proč přepnout nejde — nebo <c>null</c>. Přepnutí do stavu, ve kterém
    /// loď už je, projde a nic nezmění.
    /// </summary>
    public static string? ProcNejdePrepnout(StavPrihlasky z, StavPrihlasky na, Kdo kdo, bool rozhodlRozhodci)
    {
        if (z == na) return null;
        if (!MozneZ(z).Contains(na)) return NeniPrechod;
        if (kdo == Kdo.Poradatel && rozhodlRozhodci) return Zavody.Prihlasky.RozhodlRozhodci;
        return null;
    }

    /// <summary>Vrátit a odmítnout jde jen s důvodem — kapitán ho uvidí.</summary>
    public static string? ProcNejdeDuvod(StavPrihlasky na, string? duvod)
    {
        if (na is StavPrihlasky.KDoplneni or StavPrihlasky.Odmitnuta && string.IsNullOrWhiteSpace(duvod))
            return na == StavPrihlasky.KDoplneni
                ? "Napiš, co má kapitán doplnit nebo opravit."
                : "Napiš, proč loď do poháru nepřijímáš.";

        return duvod?.Trim().Length > Zavody.Prihlasky.DuvodNejvic
            ? $"Důvod může mít nejvýš {Zavody.Prihlasky.DuvodNejvic} znaků."
            : null;
    }

    /// <summary>
    /// Vyndat z poháru jde jen loď bez výsledků (Filip, 2. 12. 2026). Loď
    /// s výsledky by vzala body i ostatním — u ní je cesta deaktivace, která
    /// se dá vrátit.
    /// </summary>
    public static string? ProcNejdeVyndat(bool maVysledky) => maVysledky ? MaVysledky : null;

    /// <summary>Odmítnutá loď se nevyndává — odmítnutí i s důvodem zůstává (ZAVER bod 14).</summary>
    public const string OdmitnutaZustava =
        "Odmítnutá loď v poháru není a odmítnutí i s důvodem zůstává. Vyndávat ji netřeba.";

    /// <summary>
    /// Může loď v tomhle stavu na regatu? Deaktivovaná ne, dokud ji někdo
    /// vědomě neaktivuje: přihlášením na regatu by se vrátila potichu.
    /// Odmítnutou smí přihlásit jen ten, kdo smí odmítnutí zvrátit — to řeší
    /// <see cref="ProcNejdeSchvalitPrihlasenim"/>.
    /// </summary>
    public static string? ProcNejdeNaRegatu(StavPrihlasky stav) =>
        stav == StavPrihlasky.Deaktivovana ? Deaktivovana : null;

    /// <summary>
    /// Zapsat neschválenou loď na regatu znamená schválit ji do poháru
    /// (Filip, 2. 12. 2026: <i>„přihlašuje se tím pádem i do poháru"</i>).
    /// Pořadatel tím ale nesmí obejít rozhodčího, který loď vrátil nebo
    /// odmítl — byla by to táž změna jinými dveřmi.
    /// </summary>
    public static string? ProcNejdeSchvalitPrihlasenim(StavPrihlasky stav, Kdo kdo, bool rozhodlRozhodci) =>
        stav == StavPrihlasky.Schvalena ? null
        : ProcNejdeNaRegatu(stav)
          ?? (kdo == Kdo.Poradatel && rozhodlRozhodci ? Zavody.Prihlasky.RozhodlRozhodci : null);

    /// <summary>Přepne stav a zapíše změnu do historie přihlášky.</summary>
    public static void Zmen(
        Prihlaska prihlaska, StavPrihlasky na, DateTimeOffset kdy, Guid? kdo, bool rozhodci, string? duvod = null,
        bool vznik = false)
    {
        prihlaska.Zmeny.Add(new ZmenaPrihlasky
        {
            Ze = vznik ? null : prihlaska.Stav,
            Na = na,
            Kdy = kdy,
            UzivatelId = kdo,
            Rozhodci = rozhodci,
            Duvod = string.IsNullOrWhiteSpace(duvod) ? null : duvod.Trim(),
        });
        prihlaska.Stav = na;
    }

    /// <summary>Pořadí front v přehledu: co čeká na rozhodnutí, je nahoře.</summary>
    public static int Poradi(StavPrihlasky stav) => stav switch
    {
        StavPrihlasky.Ceka => 0,
        StavPrihlasky.KDoplneni => 1,
        StavPrihlasky.Schvalena => 2,
        StavPrihlasky.Odmitnuta => 3,
        StavPrihlasky.Deaktivovana => 4,
        _ => 5,
    };
}
