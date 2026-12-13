using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Trenink;

/// <summary>
/// Každou noc vrátí trénovací ročník do výchozího stavu.
/// <para>
/// <b>Ve tři ráno pražského času.</b> Po regatě se zapisuje do noci a ráno
/// se na výsledky kouká; tři hodiny jsou jediná doba, kdy u toho nikdo není.
/// Čas se počítá v pražském pásmu, ne v UTC, aby nulování nepřeskakovalo
/// o hodinu podle ročního období.
/// </para>
/// <para>
/// <b>Běží, i když ročník ještě neexistuje</b> — první noc ho založí. Proto
/// se trénink nemusí nikam nahrávat ručně: stačí nasadit.
/// </para>
/// <para>
/// <b>Jedna replika.</b> Platí to, co pro ostatní pravidelné úlohy (AGENTS,
/// oddíl *Pozor na škálování*): s druhou replikou by nulování běželo dvakrát
/// a bylo by potřeba mu dát zámek v databázi.
/// </para>
/// </summary>
public class NocniNulovani(
    IServiceScopeFactory sluzby, TimeProvider cas, ILogger<NocniNulovani> log)
    : BackgroundService
{
    private static readonly TimeZoneInfo Praha =
        TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague");

    private static readonly TimeOnly Kdy = new(3, 0);

    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            try
            {
                await Task.Delay(DoDalsiho(cas.GetUtcNow()), cas, stop);
            }
            catch (OperationCanceledException)
            {
                return;
            }

            try
            {
                await using var scope = sluzby.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var dnes = DateOnly.FromDateTime(
                    TimeZoneInfo.ConvertTime(cas.GetUtcNow(), Praha).DateTime);
                var vysledek = await NulovaniTreninku.NulujAsync(db, dnes, stop);
                log.LogInformation(
                    "Trénovací ročník vynulován na {Dnes}: {Prihlasek} přihlášek, {Zavodu} regat",
                    dnes, vysledek.Prihlasek, vysledek.Zavodu);
            }
            catch (Exception e) when (e is not OperationCanceledException || !stop.IsCancellationRequested)
            {
                log.LogWarning(e, "Nulování trénovacího ročníku se nepovedlo");
            }
        }
    }

    /// <summary>
    /// Kolik zbývá do nejbližší pražské třetí hodiny ranní. Je to čistá
    /// funkce, aby šla vyzkoušet bez čekání — přechody letního času jsou
    /// přesně to místo, kde se počítání s pevnými 24 hodinami rozejde.
    /// </summary>
    public static TimeSpan DoDalsiho(DateTimeOffset ted)
    {
        var tam = TimeZoneInfo.ConvertTime(ted, Praha);
        var dnesniTri = new DateTimeOffset(
            DateOnly.FromDateTime(tam.DateTime), Kdy, tam.Offset);
        var cil = dnesniTri > ted ? dnesniTri : NasledujiciDen(tam);
        return cil - ted;
    }

    private static DateTimeOffset NasledujiciDen(DateTimeOffset tam)
    {
        var den = DateOnly.FromDateTime(tam.DateTime).AddDays(1);
        var mistni = new DateTime(den, Kdy, DateTimeKind.Unspecified);
        // Posun se bere k tomu dni, ne k dnešku: v noci na přechod letního
        // času by jinak nulování vyšlo o hodinu vedle.
        return new DateTimeOffset(mistni, Praha.GetUtcOffset(mistni));
    }
}
