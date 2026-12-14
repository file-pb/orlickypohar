namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// <b>Co zvládne pořadatelský tým regaty</b> (UR9, Filip 14. 12. 2026).
/// Dva přepínače, které zapíná rozhodčí podle toho, kdo regatu pořádá:
/// <list type="number">
/// <item><b>Zvládne sám</b> (<see cref="Zavod.PoradatelZapisujeVysledky"/>):
/// pořadatel smí zapsat loď u stolu a tím ji schválit (PL8) a zapisovat
/// dojezdy z cíle.</item>
/// <item><b>Smí i uznat</b> (<see cref="Zavod.PoradatelUznava"/>): uznáním
/// jdou body do poháru.</item>
/// </list>
/// Druhý bez prvního nejde (UR9-5): uznat cizí zápis bez práva zapisovat
/// nedává smysl. Vypnutím prvního se vypne i druhý.
/// </summary>
public static class PoradatelskyTym
{
    public const string UznatBezZapisu =
        "Uznat výsledky smí pořadatelský tým jen tehdy, když regatu zvládne sám. " +
        "Zapni nejdřív „Pořadatelský tým to zvládne sám“.";

    /// <summary>Proč se ta kombinace přepínačů uložit nedá, nebo nic.</summary>
    public static string? ProcNejde(bool zvladneSam, bool smiUznat) =>
        smiUznat && !zvladneSam ? UznatBezZapisu : null;

    /// <summary>
    /// Co se uloží z přepínačů na obrazovce: vypnutý první vezme s sebou
    /// i druhý, aby tlačítko „vypnout" nikdy neskončilo chybou.
    /// </summary>
    public static (bool ZvladneSam, bool SmiUznat) Uloz(bool zvladneSam, bool smiUznat) =>
        (zvladneSam, zvladneSam && smiUznat);
}
