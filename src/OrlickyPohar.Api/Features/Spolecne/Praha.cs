namespace OrlickyPohar.Api.Features.Spolecne;

/// <summary>
/// <b>Pražský den, ne den serveru.</b> Server běží v UTC, regata na Orlíku
/// — a v letním čase končí pražský den o dvě hodiny dřív než ten v UTC.
/// Mezi půlnocí a druhou ráno by se jinak „dnes“ rozcházelo s tím, co mají
/// lidé na hodinkách.
/// <para>
/// Zvlášť proto, že se na to ptá konec dne i obrazovka posádky, a každý by
/// si to jinak spočítal po svém. Starší místa (<c>Uzavirani</c>,
/// <c>Vypsani</c>) mají zónu vlastní a fungují; přepisovat je kvůli tomu
/// nebylo nutné.
/// </para>
/// </summary>
public static class Praha
{
    public static readonly TimeZoneInfo Zona = TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague");

    /// <summary>Okamžik v pražské zóně.</summary>
    public static DateTimeOffset Cas(DateTimeOffset kdy) => TimeZoneInfo.ConvertTime(kdy, Zona);

    /// <summary>Pražské datum okamžiku.</summary>
    public static DateOnly Den(DateTimeOffset kdy) => DateOnly.FromDateTime(Cas(kdy).DateTime);

    /// <summary>
    /// Pražská půlnoc na začátku dne <paramref name="den"/>, <b>v UTC</b> —
    /// jde do dotazů nad <c>timestamp with time zone</c> a Npgsql jiný posun
    /// než nulu nezapíše.
    /// </summary>
    public static DateTimeOffset Pulnoc(DateOnly den)
    {
        var pulnoc = den.ToDateTime(TimeOnly.MinValue);
        return new DateTimeOffset(pulnoc, Zona.GetUtcOffset(pulnoc)).ToUniversalTime();
    }

    /// <summary>
    /// Pražská půlnoc, která po <paramref name="kdy"/> přijde. Přechod času
    /// je na Orlíku ve dvě a ve tři ráno, takže půlnoc posun má vždycky
    /// jednoznačný.
    /// </summary>
    public static DateTimeOffset PulnocPo(DateTimeOffset kdy)
    {
        var pulnoc = Den(kdy).AddDays(1).ToDateTime(TimeOnly.MinValue);
        return new DateTimeOffset(pulnoc, Zona.GetUtcOffset(pulnoc));
    }
}
