using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Vstup;

/// <summary>
/// <b>Účty bez lodi</b> (konzilium vstup návštěvníka, 7. 12. 2026, ZAVER
/// bod 8). Účet vzniká u poskytovatele dřív než loď; přerušená přihláška po
/// sobě nechá účet, ke kterému nic nepatří, a nikdo ho neuklidí.
/// <para>
/// Účet je „bez lodi“, když je starší než <see cref="Starsi"/> a nemá nic
/// z toho, co v poháru znamená účast: vazbu k lodi, nárok, osobu, oprávnění,
/// roli na regatě, klíč do telefonu ani zápis z vody.
/// </para>
/// <para>
/// <b>Zatím se jen počítá</b>, nemaže. Smazat se dá jen u poskytovatele, na
/// to API nemá servisní účet — a teprve počet řekne, jestli se vyplatí
/// přestavět pořadí (loď nejdřív, účet po ní). Účty, které se po založení
/// nepřihlásily ani jednou, tu nejsou vidět vůbec: API o nich neví.
/// </para>
/// </summary>
public static class UctyBezLodi
{
    public static readonly TimeSpan Starsi = TimeSpan.FromDays(7);

    public static IQueryable<Features.Identita.Uzivatel> Dotaz(AppDbContext db, DateTimeOffset ted)
    {
        var hranice = ted - Starsi;
        return db.Uzivatele.Where(u =>
            u.ZalozenV < hranice
            && !db.VazbyKLodim.Any(v => v.UzivatelId == u.Id)
            && !db.Naroky.Any(n => n.UzivatelId == u.Id)
            && !db.Osoby.Any(o => o.UserId == u.Id)
            && !db.Opravneni.Any(o => o.UzivatelId == u.Id)
            && !db.Velitele.Any(v => v.UzivatelId == u.Id)
            && !db.Pomocnici.Any(p => p.UzivatelId == u.Id)
            && !db.KliceUctu.Any(k => k.UzivatelId == u.Id)
            && !db.ZapisyNavrhu.Any(z => z.UzivatelId == u.Id));
    }

    public static Task<int> PocetAsync(AppDbContext db, DateTimeOffset ted, CancellationToken ct) =>
        Dotaz(db, ted).CountAsync(ct);
}

/// <summary>
/// Jednou denně smaže staré pokusy o vstup a zapíše do logu, kolik je účtů
/// bez lodi. Zapíná se proměnnou <c>Vstup__Uklid=true</c>, jen v nasazení
/// (jako <see cref="Lode.UklidKontaktu"/>). Jedna replika; běžela-li by
/// dvakrát, smaže totéž dvakrát.
/// </summary>
public class UklidVstupu(IServiceScopeFactory sluzby, TimeProvider cas, ILogger<UklidVstupu> log)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        using var takt = new PeriodicTimer(TimeSpan.FromDays(1), cas);
        do
        {
            try
            {
                await using var scope = sluzby.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var ted = cas.GetUtcNow();
                var pokusu = await UklidAsync(db, ted, stop);
                var bezLodi = await UctyBezLodi.PocetAsync(db, ted, stop);
                log.LogInformation("Úklid vstupu: {Pokusu} starých pokusů smazáno, {BezLodi} účtů bez lodi",
                    pokusu, bezLodi);
            }
            catch (Exception e) when (e is not OperationCanceledException || !stop.IsCancellationRequested)
            {
                log.LogWarning(e, "Úklid vstupu se nepovedl");
            }
        } while (await takt.WaitForNextTickAsync(stop));
    }

    public static Task<int> UklidAsync(AppDbContext db, DateTimeOffset ted, CancellationToken ct) =>
        db.PokusyOVstup.Where(p => p.Cas < ted - LimitVstupu.Drzet).ExecuteDeleteAsync(ct);
}
