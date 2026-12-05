namespace OrlickyPohar.Api.Features.Pocasi;

/// <summary>
/// Stav hlídání deště u jedné regaty — aby push přišel <b>jednou za déšť</b>,
/// ne každých pět minut, dokud prší.
///
/// <para>
/// <b>V databázi, ne v paměti.</b> Nasazuje se několikrát denně a stav
/// v procesu by po každém nasazení zapomněl, že se už upozorňovalo — v den
/// regaty by pak lidem chodil tentýž déšť znovu (pravidlo repozitáře:
/// žádný stav v paměti procesu).
/// </para>
/// </summary>
public class HlidaniDeste
{
    public int ZavodId { get; set; }

    /// <summary>Kdy odešel push. <c>null</c> = nabito, další déšť se ohlásí.</summary>
    public DateTimeOffset? UpozornenoV { get; set; }

    /// <summary>Od kdy radar v okruhu i v celé předpovědi ukazuje sucho.</summary>
    public DateTimeOffset? SuchoOdV { get; set; }
}

/// <summary>Co s tím krokem radaru udělat.</summary>
public record RozhodnutiODesti(bool Poslat, string? Text);

public static class DestDoHodiny
{
    /// <summary>
    /// <b>Jak dlouho musí být sucho, než se smí ohlásit další déšť.</b> Přeháňky
    /// přicházejí a odcházejí po minutách; bez téhle pauzy by se jedna
    /// mokrá hodina rozpadla na tři pushe.
    /// </summary>
    public static readonly TimeSpan Odeznelo = TimeSpan.FromMinutes(60);

    /// <summary>
    /// Kdy má smysl lidi budit: od šesti ráno do devíti večer v čase Orlíku.
    /// Regata se v noci nejede a push ve tři ráno o přeháňce je obtěžování.
    /// </summary>
    public static readonly TimeOnly Od = new(6, 0), Do = new(21, 0);

    /// <summary>
    /// Rozhodne a posune stav. Čistá funkce, ať jde vyzkoušet bez radaru.
    ///
    /// <para>
    /// <b>Mokro</b> je kterýkoliv krok (měření i předpověď) od
    /// <see cref="RadarChmi.DestDbz"/>. Nabito a mokro → push a stav si to
    /// zapamatuje. Sucho → začne se počítat <see cref="Odeznelo"/>; po ní se
    /// hlídání nabije znovu.
    /// </para>
    /// </summary>
    public static RozhodnutiODesti Rozhodni(
        IReadOnlyList<KrokRadaru> kroky, HlidaniDeste stav, DateTimeOffset ted)
    {
        var mokre = kroky.Where(k => k.Dbz >= RadarChmi.DestDbz).OrderBy(k => k.Minut).ToList();
        if (mokre.Count == 0)
        {
            stav.SuchoOdV ??= ted;
            if (stav.UpozornenoV is not null && ted - stav.SuchoOdV >= Odeznelo) stav.UpozornenoV = null;
            return new(false, null);
        }

        stav.SuchoOdV = null;
        if (stav.UpozornenoV is not null) return new(false, null);

        stav.UpozornenoV = ted;
        return new(true, Text(mokre[0].Minut, mokre.Max(k => k.Dbz!.Value)));
    }

    /// <summary>
    /// Text pushe. Krátký, má se vejít na zamčenou obrazovku: kdy a jak
    /// silně, a odkud to víme — radar se plete a lidé to mají vědět.
    /// </summary>
    public static string Text(int minut, int nejvicDbz)
    {
        var kdy = minut == 0 ? "U Orlíku začíná pršet" : $"Do {minut} minut začne u Orlíku pršet";
        var jak = nejvicDbz >= RadarChmi.BourkaDbz ? ", přívalově, nejspíš bouřka"
            : nejvicDbz >= RadarChmi.SilnyDbz ? ", silně"
            : "";
        return $"{kdy}{jak}. Podle radaru ČHMÚ.";
    }
}
