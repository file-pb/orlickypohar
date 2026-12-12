using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;

namespace OrlickyPohar.Api.Features.Sprava;

/// <summary>Čeho se záznam týká. <see cref="ZaznamUkonu.PredmetId"/> je id téhle věci.</summary>
public enum PredmetZaznamu
{
    Regata = 0,
    Rocnik = 1,
    /// <summary>Oprávnění celého webu; <c>PredmetId</c> je prázdné.</summary>
    Web = 2,
    Rozjizdka = 3,
}

/// <summary>
/// <b>Záznam „kdo to udělal"</b> (9-rizika v revizi webu, nález 6; Filip
/// 11. 12. 2026). Stav a publikace regaty, publikace ročníku, oprávnění,
/// stav výsledků rozjížďky a kód lodi se dřív jen přepsaly — při sporu
/// („kdo loď vyloučil?") nebyl doklad a omyl nešel odlišit od záměru ani
/// od zneužitého účtu.
/// <para>
/// <b>Jen přibývá.</b> Nic ho nemění ani nemaže; texty v <c>Ze</c>/<c>Na</c>
/// jsou názvy hodnot (enum), ne věty, aby šly číst i po přejmenování
/// popisků. Přihlášky mají vlastní záznam (<c>ZmenaUcasti</c>), uznání
/// výsledků taky (<c>ZaznamUznani</c>).
/// </para>
/// </summary>
public class ZaznamUkonu
{
    public long Id { get; set; }

    public DateTimeOffset Kdy { get; set; }

    /// <summary>Kdo. Prázdné, když to udělal automat nebo importní token.</summary>
    public Guid? KdoId { get; set; }
    public Uzivatel? Kdo { get; set; }

    public PredmetZaznamu Predmet { get; set; }

    public int? PredmetId { get; set; }

    /// <summary>Co se měnilo: <c>stav</c>, <c>publikace</c>, <c>role</c>, <c>kod</c>…</summary>
    public required string Co { get; set; }

    public string? Ze { get; set; }

    public string? Na { get; set; }

    /// <summary>Komu nebo čeho přesně: jméno lodi, e-mail účtu s rolí, důvod.</summary>
    public string? Poznamka { get; set; }
}

/// <summary>Zápis do <see cref="ZaznamUkonu"/>. <b>Neukládá</b> — patří do transakce volajícího.</summary>
public static class Zaznamy
{
    public const int CoMax = 40, HodnotaMax = 100, PoznamkaMax = 300;

    public static void Pridej(
        AppDbContext db, TimeProvider cas, Guid? kdo, PredmetZaznamu predmet, int? predmetId,
        string co, string? ze, string? na, string? poznamka = null)
    {
        static string? Orez(string? s, int max) =>
            string.IsNullOrWhiteSpace(s) ? null : s.Length > max ? s[..max] : s;

        db.ZaznamyUkonu.Add(new ZaznamUkonu
        {
            Kdy = cas.GetUtcNow(),
            KdoId = kdo,
            Predmet = predmet,
            PredmetId = predmetId,
            Co = Orez(co, CoMax)!,
            Ze = Orez(ze, HodnotaMax),
            Na = Orez(na, HodnotaMax),
            Poznamka = Orez(poznamka, PoznamkaMax),
        });
    }
}
