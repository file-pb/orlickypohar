namespace OrlickyPohar.Api.Features.Vodocet;

/// <summary>
/// Kolik vody z nádrže za den odteklo. Počítá se z měření, dokud jsou hustá,
/// a zůstává i potom, co je <see cref="Prorideni"/> zahodí: z jednoho vzorku
/// denně se odtok elektrárny, která běží pár hodin, spočítat nedá.
/// </summary>
public class DenniOdtok
{
    /// <summary>Den v UTC. Přirozený klíč.</summary>
    public DateOnly Den { get; set; }

    /// <summary>m³</summary>
    public double Objem { get; set; }

    public static DateTimeOffset Zacatek(DateOnly den) =>
        new(den.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);

    /// <summary>
    /// Jak staré dny se ještě dají spočítat. Dál jsou měření po šesti hodinách.
    /// </summary>
    public static readonly TimeSpan Dohledatelne = TimeSpan.FromDays(30);

    /// <summary>
    /// Dny, které už skončily, dají se spočítat a nejsou mezi
    /// <paramref name="hotove"/>. Čerstvý den s dírou přes hodinu se nechá
    /// na příště — Povodí hodinovou řadu za den doplní; po dvou dnech se
    /// bere, co je.
    /// </summary>
    public static IReadOnlyList<DenniOdtok> KDoplneni(
        IReadOnlyList<MereniNadrze> mereni, IReadOnlySet<DateOnly> hotove, DateTimeOffset nyni)
    {
        var posledni = mereni.Where(m => m.Odtok is not null).Select(m => (DateTimeOffset?)m.Cas).Max();
        if (posledni is null) return [];

        var nove = new List<DenniOdtok>();
        for (var den = PrvniDohledatelny(nyni); Zacatek(den).AddDays(1) <= posledni; den = den.AddDays(1))
        {
            if (hotove.Contains(den)) continue;

            var konec = Zacatek(den).AddDays(1);
            var tolerance = nyni - konec <= TimeSpan.FromDays(2) ? Bilance.NejdelsiMezera : Bilance.MezeraRidkych;
            if (Bilance.OdtokMezi(mereni, Zacatek(den), konec, tolerance) is { } objem)
                nove.Add(new DenniOdtok { Den = den, Objem = objem });
        }

        return nove;
    }

    /// <summary>První den, který celý leží uvnitř <see cref="Dohledatelne"/>.</summary>
    public static DateOnly PrvniDohledatelny(DateTimeOffset nyni) =>
        DateOnly.FromDateTime((nyni - Dohledatelne).UtcDateTime).AddDays(1);
}
