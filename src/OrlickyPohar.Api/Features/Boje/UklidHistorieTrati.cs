using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Boje;

/// <summary>
/// Jednou denně zahodí historii trati mimo doklad u regat uznaných před
/// víc než <see cref="Lhuta"/> (ZADANI-ZJEDNODUSENI, Z6; Filip, 6. 12. 2026).
///
/// <para>
/// <b>Doklad zůstává vždycky</b> (ZAVER rozhodci-2, bod 10): polohy bóje
/// mezi přijetím trati a koncem odjeté rozjížďky. Rozsudek, co doklad je,
/// tu nikdo nepočítá znovu — dělá ho <see cref="BojeSprava.UklidAsync"/>,
/// tentýž, který dřív stál za ručním „Zahodit je" a jehož výčet vrací
/// <see cref="UklidDto"/>. Tahle úloha rozhoduje jen o tom, <b>kdy</b>.
/// </para>
///
/// <para>
/// <b>Lhůta běží od posledního uznání.</b> <c>Zavod.VysledkyUznanoV</c>
/// nese čas posledního uznání a vzetím zpět se vynuluje, takže regata
/// uznaná, vzatá zpět a znovu uznaná čeká 30 dní od toho druhého. Neuznaná
/// regata se nezahazuje nikdy. Porovnávají se okamžiky v UTC, ne kalendářní
/// dny — změna času ani půlnoc v Praze na lhůtu nesáhnou.
/// </para>
///
/// <para>
/// <b>Zapíná se proměnnou <c>Boje__Uklid=true</c></b>, jen v nasazení —
/// testy mají vlastní data a nemají o ně přicházet podle hodin. Jedna
/// replika; běžela-li by dvakrát, podruhé nenajde co zahodit. Až přibude
/// druhá replika, patří sem zámek — stejně jako u <c>UklidKontaktu</c>,
/// podle kterého je tahle úloha udělaná.
/// </para>
/// </summary>
public class UklidHistorieTrati(
    IServiceScopeFactory sluzby, TimeProvider cas, ILogger<UklidHistorieTrati> log)
    : BackgroundService
{
    /// <summary>
    /// Jak dlouho po uznání historie zůstává celá. Chyba po uznání (R13)
    /// tak má na doklady čas.
    /// </summary>
    public static readonly TimeSpan Lhuta = TimeSpan.FromDays(30);

    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        using var takt = new PeriodicTimer(TimeSpan.FromDays(1), cas);
        do
        {
            try
            {
                await using var scope = sluzby.CreateAsyncScope();
                var zahozeno = await UklidAsync(
                    scope.ServiceProvider.GetRequiredService<AppDbContext>(),
                    scope.ServiceProvider.GetRequiredService<BojeSprava>(),
                    cas.GetUtcNow(), stop);

                if (zahozeno > 0)
                    log.LogInformation(
                        "Úklid historie trati: zahozeno {Pocet} záznamů bójí mimo doklad", zahozeno);
            }
            catch (Exception e) when (e is not OperationCanceledException || !stop.IsCancellationRequested)
            {
                log.LogWarning(e, "Úklid historie trati se nepovedl");
            }
        } while (await takt.WaitForNextTickAsync(stop));
    }

    /// <summary>Uplynula od uznání lhůta? Neuznaná regata nikdy.</summary>
    public static bool MaSeUklidit(DateTimeOffset? uznanoV, DateTimeOffset ted) =>
        uznanoV is { } kdy && ted - kdy >= Lhuta;

    /// <summary>
    /// Zahodí historii mimo doklad u všech regat, kterým lhůta uplynula.
    /// Vrací, kolik záznamů zmizelo.
    ///
    /// <para>
    /// Hrubé síto v databázi bere jen uznané regaty starší než lhůta, které
    /// mají v historii aspoň jeden záznam — rozhodnutí samo pak dělá
    /// <see cref="MaSeUklidit"/>. Záznamy dokladu v historii zůstávají
    /// navždy, takže regata se do síta vrací každý den; je jich pár za rok.
    /// </para>
    /// </summary>
    public static async Task<int> UklidAsync(
        AppDbContext db, BojeSprava sprava, DateTimeOffset ted, CancellationToken ct)
    {
        var hranice = ted - Lhuta;

        var kandidati = await db.Zavody
            .Where(z => z.VysledkyUznanoV != null && z.VysledkyUznanoV <= hranice
                        && db.Boje.Any(b => b.ZavodId == z.Id
                                            && (b.NahrazenaV != null || b.SebranaV != null)))
            .Select(z => new { z.Id, z.VysledkyUznanoV })
            .ToListAsync(ct);

        var zahozeno = 0;
        foreach (var k in kandidati)
        {
            if (!MaSeUklidit(k.VysledkyUznanoV, ted)) continue;
            zahozeno += await sprava.UklidAsync(k.Id, ct);
        }

        return zahozeno;
    }
}
