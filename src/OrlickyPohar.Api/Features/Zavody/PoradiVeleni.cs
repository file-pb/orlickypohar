namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Vrstva v pořadí velení (ST3-1). Číselná hodnota je pořadí: nižší velí.
/// </summary>
public enum VrstvaVeleni
{
    Rozhodci = 0,
    Poradatel = 1,
    Pomocnik = 2,
}

/// <summary>
/// Jeden telefon v pořadí velení. V pořadí je jen ten, kdo se dnes u regaty
/// ozval — rozhodčí, který je doma, nikoho neblokuje.
/// </summary>
/// <param name="OdV">
/// Od kdy je k regatě přidaný: u rozhodčího a pořadatele udělení role,
/// u pomocníka zaškrtnutí. Rozhoduje při stejné vrstvě.
/// </param>
/// <param name="PosledniZnameniV">Kdy se jeho telefon naposledy ozval.</param>
/// <param name="PrevzetiV">Kdy dnes naposledy převzal velení klepnutím; <c>null</c>, když ne.</param>
public record ClenVeleni(
    Guid UzivatelId,
    string Jmeno,
    VrstvaVeleni Vrstva,
    DateTimeOffset OdV,
    DateTimeOffset PosledniZnameniV,
    DateTimeOffset? PrevzetiV);

/// <summary>
/// <b>Velí nejvýš postavený telefon</b> (ST3, Filip 14. 12. 2026). Čisté
/// funkce, bez databáze. Totéž pravidlo má appka ve <c>app/src/lib/veleni.ts</c>:
/// bez signálu musí vědět sama, jestli velí, a obě strany se nesmí rozejít.
/// </summary>
public static class PoradiVeleni
{
    /// <summary>Po jak dlouhém mlčení se velitel „neozývá" (otázka 2: 60 s).</summary>
    public static readonly TimeSpan Ticho = TimeSpan.FromSeconds(60);

    /// <summary>Role, potom kdo byl k regatě přidán dřív. Id jen pro shodu na vteřinu.</summary>
    public static IReadOnlyList<ClenVeleni> Serad(IEnumerable<ClenVeleni> clenove) =>
        [.. clenove.OrderBy(c => c.Vrstva).ThenBy(c => c.OdV).ThenBy(c => c.UzivatelId)];

    /// <summary>
    /// Velí tenhle telefon?
    /// <para>
    /// <b>První v pořadí velí vždycky</b>, i když nemá signál (ST3-4). Ostatní
    /// jen po převzetí klepnutím, a jen dokud se nikdo nad nimi neozval:
    /// návrat velitele velení vrátí sám, bez klepnutí (ST3-7).
    /// </para>
    /// <para>
    /// <b>Pomocník velí vždycky až po klepnutí</b>, i kdyby byl u regaty sám
    /// (CI5: panel dostane, jen když velení převezme).
    /// </para>
    /// </summary>
    public static bool Veli(IReadOnlyList<ClenVeleni> poradi, Guid kdo)
    {
        for (var i = 0; i < poradi.Count; i++)
        {
            var ja = poradi[i];
            if (ja.UzivatelId != kdo) continue;
            if (i == 0 && ja.Vrstva != VrstvaVeleni.Pomocnik) return true;
            return ja.PrevzetiV is { } prevzeti
                && poradi.Take(i).All(nad => nad.PosledniZnameniV < prevzeti);
        }
        return false;
    }

    /// <summary>
    /// Kdo velí z pohledu serveru: nejníž postavený z těch, kdo velí.
    /// Velitel bez signálu o sobě dál tvrdí, že velí; platné převzetí pod ním
    /// ale znamená, že zástupce ví, že nejede.
    /// </summary>
    public static ClenVeleni? KdoVeli(IReadOnlyList<ClenVeleni> poradi) =>
        poradi.LastOrDefault(c => Veli(poradi, c.UzivatelId));

    /// <summary>
    /// Proč velení teď převzít nejde, nebo <c>null</c>. Převzít jde, až se
    /// minutu neozval nikdo, kdo je výš (ST3-5).
    /// </summary>
    public static string? ProcNejdePrevzit(
        IReadOnlyList<ClenVeleni> poradi, Guid kdo, DateTimeOffset kdy) =>
        poradi.TakeWhile(c => c.UzivatelId != kdo)
            .FirstOrDefault(nad => kdy - nad.PosledniZnameniV < Ticho) is { } zije
            ? $"Velí {zije.Jmeno}: jeho telefon se ozývá. Převzít velení jde, až se minutu neozve."
            : null;
}
