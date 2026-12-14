using OrlickyPohar.Api.Features.Identita;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Jeden řádek snímku zápisu. Tvarem odpovídá <see cref="ZapisRadekVstup"/> —
/// je to přesně to, co ten zapisovatel naposledy poslal.
/// </summary>
public class NavrhRadek
{
    public int PrihlaskaId { get; set; }
    public int? PoradiVCili { get; set; }
    public KodVysledku? Kod { get; set; }
    public DateTimeOffset? DojezdV { get; set; }
}

/// <summary>
/// Snímek zápisu jednoho zapisovatele (PLAN.md, Zápis z vody, krok 4).
/// <para>
/// <b>Na vodě zapisují dva</b> a každý na svém telefonu. Výsledky rozjížďky
/// jsou jedny, takže druhé uložení to první přepíše — a bez snímků by verze
/// toho prvního zmizela dřív, než by si jí kdo všiml. Snímek proto vzniká
/// při každém uložení zápisu a drží se k dvojici rozjížďka × uživatel.
/// </para>
/// <para>
/// <b>Není to výsledek, je to doklad o tom, co kdo viděl.</b> Do bodování
/// nevstupuje; slouží k porovnání, ze kterého zapisovatelé vyberou správné
/// pořadí. S jedním zapisovatelem je snímek jen jeden a porovnávat není co.
/// </para>
/// <para>
/// Řádky leží v jednom sloupci jako JSON. Jsou to pracovní data, ke kterým
/// se nikdy nepřipojuje ani nedotazuje podle jednotlivé lodi — vlastní
/// tabulka by přidala vazby, které by nikdo nepoužil.
/// </para>
/// </summary>
public class ZapisNavrh
{
    public int Id { get; set; }

    public int RozjizdkaId { get; set; }
    public Rozjizdka? Rozjizdka { get; set; }

    /// <summary>Kdo zapisoval. Snímek je vždycky čísi, anonymní nemá smysl.</summary>
    public Guid UzivatelId { get; set; }
    public Uzivatel? Uzivatel { get; set; }

    /// <summary>Kdy tenhle zapisovatel naposledy uložil.</summary>
    public DateTimeOffset ZapsanoV { get; set; }

    /// <summary>
    /// Přečetl ta čísla stroj z fotky papíru?
    /// <para>
    /// <b>Třetí zapisovatel vedle dvou lidských</b> (oponentura rozhodčího,
    /// 27. 10. 2026). Papír z cíle se stejně fotí a fotka v aplikaci leží;
    /// rozpoznaná čísla jsou přesně takový druhý zdroj jako zápis z druhého
    /// telefonu — nezávazný doklad o tom, co kdo viděl.
    /// </para>
    /// <para>
    /// <b>Proč vlastní příznak a ne jen autor.</b> Snímek je vždycky čísi,
    /// takže patří tomu, kdo rozpoznaná čísla vložil. Jenže ten je
    /// nezapisoval ani neviděl v cíli — a rozhodčí, který verze porovnává,
    /// musí vědět, které z nich četl stroj. Ruční zápis je svědectví,
    /// tohle je odhad z fotky; spolehlivost je nižší a u výsledků je chyba
    /// drahá (Filip, 18. 11. 2026).
    /// </para>
    /// </summary>
    public bool ZPapiru { get; set; }

    /// <summary>
    /// Čemu stroj nerozuměl — řádky z papíru, které se nepodařilo spárovat
    /// s lodí. Drží se u snímku, aby bylo při potvrzování vidět, že fotka
    /// nesla víc, než co je v tabulce.
    /// </summary>
    public List<string> Neprecteno { get; set; } = [];

    public List<NavrhRadek> Radky { get; set; } = [];

    /// <summary>
    /// <b>Co zapisovatel viděl na startu</b> (ST10, Filip 14. 12. 2026).
    /// <para>
    /// Pomocník stojí na druhém konci dlouhé čáry a vidí, co velitel ne.
    /// Jenže <i>„pomocník nikdy nerozhoduje sám"</i> — jeho klepnutí proto
    /// není OCS ani trest, ale řádek jeho snímku, stejně jako jeho dojezdy
    /// v cíli. Do výsledků se dostane jen tím, že ho velitel vezme
    /// (<see cref="NavrhyStartuSprava"/>).
    /// </para>
    /// <para>
    /// JSON ze stejného důvodu jako <see cref="Radky"/>: pracovní data, ke
    /// kterým se nikdo nedotazuje podle lodi.
    /// </para>
    /// </summary>
    public List<NavrhStartu> Start { get; set; } = [];
}

/// <summary>Co pomocník na startu navrhuje (ST10).</summary>
public enum CoNaStartu
{
    /// <summary>Loď je přes čáru — před startem „hrozí OCS", po něm OCS.</summary>
    PresCaru = 0,

    /// <summary>Loď se dotkla značky (ZPJ 31) — trest 360°.</summary>
    Dotek = 1,
}

/// <summary>
/// Jeden návrh pomocníka ze startu. Klíč přichází z telefonu (fronta na
/// vodě), takže opakované odeslání návrh nezdvojí — a týž klíč nese
/// i velitelův úkon, když návrh vezme: podle něj se pozná „vzal pomocníka"
/// od „viděl to sám".
/// </summary>
public class NavrhStartu
{
    public Guid Klic { get; set; }
    public int PrihlaskaId { get; set; }
    public CoNaStartu Co { get; set; }

    /// <summary>Které značky se loď dotkla (otázka 7: kterékoliv, s výběrem).</summary>
    public string? Prvek { get; set; }

    /// <summary>Kdy pomocník klepl, podle hodin jeho telefonu.</summary>
    public DateTimeOffset KdyV { get; set; }

    /// <summary>
    /// Kdy velitel řekl „beru svůj" — návrh nevzal. <c>null</c>, dokud
    /// nerozhodl; vezme-li ho později přece, platí převzetí.
    /// </summary>
    public DateTimeOffset? NevzatoV { get; set; }
}
