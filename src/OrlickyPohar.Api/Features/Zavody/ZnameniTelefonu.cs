namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// <b>„Jedu" — kdy se telefon u regaty naposledy ozval</b> (ST3-2, Filip
/// 14. 12. 2026). Jeden řádek na účet a regatu; přepisuje se po patnácti
/// vteřinách a při každém úkonu startu.
/// <para>
/// Bez něj nejde poznat, že velitelův telefon nejede. Vybitý telefon od
/// telefonu bez signálu nepozná ani tak — proto převzetí klepne člověk.
/// </para>
/// </summary>
public class ZnameniTelefonu
{
    public int Id { get; set; }

    public int ZavodId { get; set; }
    public Zavod? Zavod { get; set; }

    public Guid UzivatelId { get; set; }

    /// <summary>Kdy se telefon ozval naposledy, podle serveru.</summary>
    public DateTimeOffset PosledniV { get; set; }

    /// <summary>Poslední znamení před poslední odmlkou (aspoň minuta); <c>null</c>, když dnes žádná nebyla.</summary>
    public DateTimeOffset? OdmlkaOdV { get; set; }

    /// <summary>Kdy se po té odmlce zase ozval. Úkon stisknutý dřív vznikl bez signálu.</summary>
    public DateTimeOffset? NavratV { get; set; }

    /// <summary>
    /// Odkdy velitel ještě neviděl, co dělal zástupce (ST3-7). Drží první
    /// nepřečtenou odmlku, ne poslední; <c>null</c> po <i>Rozumím</i>.
    /// </summary>
    public DateTimeOffset? NectenoOdV { get; set; }
}

/// <summary>Co razítko startu zapsalo.</summary>
public enum DruhRazitka
{
    Spustit = 0,
    Odlozit = 1,
    Odvolat = 2,
    OpakovacDolu = 3,
    /// <summary>Start padl.</summary>
    Start = 4,
    /// <summary>Plánovaný čas startu z rozpravy.</summary>
    Cas = 5,
}

/// <summary>
/// <b>Razítko úkonu startu</b>: kdo, co a kdy klepl — a jak rozjížďka
/// vypadala těsně předtím (ST3-6).
/// <para>
/// <b>Stav předtím je to, co umožní přebití.</b> Velitelův telefon jel bez
/// signálu a jeho úkony dorazí až po zástupcových. Pravidla procedury by je
/// nad zástupcovým stavem odmítla („už jede"), takže se rozjížďka nejdřív
/// vrátí před první zástupcův úkon z odmlky a velitelův se použije na ni.
/// </para>
/// <para>Přebité razítko nezmizí, zůstane s časem přebití.</para>
/// </summary>
public class RazitkoStartu
{
    public int Id { get; set; }

    public int RozjizdkaId { get; set; }
    public Rozjizdka? Rozjizdka { get; set; }

    public Guid UzivatelId { get; set; }
    public DruhRazitka Druh { get; set; }

    /// <summary>Kdy to klepl, podle jeho telefonu.</summary>
    public DateTimeOffset KdyV { get; set; }

    /// <summary>Kdy to došlo na server.</summary>
    public DateTimeOffset ZapsanoV { get; set; }

    /// <summary>Čas startu, který z úkonu vyšel.</summary>
    public DateTimeOffset? StartV { get; set; }

    public StavRozjizdky PredStav { get; set; }
    public DateTimeOffset? PredStartV { get; set; }
    public DateTimeOffset? PredOpakovacOd { get; set; }
    public DateTimeOffset? PredKonecV { get; set; }
    public int PredOpakovanychStartu { get; set; }
    public bool PredStartOdVelitele { get; set; }

    public DateTimeOffset? PrebitoV { get; set; }

    /// <summary>Kdo razítko přebil — velitel výš v pořadí.</summary>
    public Guid? PrebilId { get; set; }

    /// <summary>Razítko se stavem rozjížďky před úkonem. Volá se dřív, než úkon cokoliv změní.</summary>
    public static RazitkoStartu Pred(Rozjizdka r) => new()
    {
        RozjizdkaId = r.Id,
        PredStav = r.Stav,
        PredStartV = r.StartV,
        PredOpakovacOd = r.OpakovacOd,
        PredKonecV = r.KonecV,
        PredOpakovanychStartu = r.OpakovanychStartu,
        PredStartOdVelitele = r.StartOdVelitele,
    };

    /// <summary>Vrátí rozjížďku do stavu před tímhle úkonem.</summary>
    public void Vrat(Rozjizdka r)
    {
        r.Stav = PredStav;
        r.StartV = PredStartV;
        r.OpakovacOd = PredOpakovacOd;
        r.KonecV = PredKonecV;
        r.OpakovanychStartu = PredOpakovanychStartu;
        r.StartOdVelitele = PredStartOdVelitele;
    }
}
