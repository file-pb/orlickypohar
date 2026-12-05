using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Upozorneni;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Features.Pocasi;

/// <summary>
/// Push „déšť do hodiny" v den regaty (Filip, 5. 12. 2026: zdroj radar
/// ČHMÚ, práh 24 dBZ).
///
/// <para>
/// <b>Každých pět minut, stejně často, jak ČHMÚ radar vydává</b>, ale
/// k ČHMÚ sáhne, jen když se ten den nějaká regata jede a je mezi šestou
/// a devátou. Jinak se nestáhne nic.
/// </para>
/// <para>
/// <b>Komu:</b> odběr ročníku (<c>serie:&lt;slug&gt;</c>) — na ten se telefony
/// hlásí, na odběr regaty by nedošlo nic (viz <c>KalendarSprava</c>). Jede-li
/// týž den víc regat jednoho ročníku, push jde jednou, za tu první.
/// </para>
/// <para>
/// <b>Push a stav se ukládají spolu</b> přes outbox: buď se zapamatuje, že se
/// upozornilo, i úkol k odeslání, nebo nic.
/// </para>
/// <para>
/// <b>Zapíná se proměnnou <c>Pocasi__HlidatDest=true</c></b>, jen v nasazení —
/// testy ani vývojový stroj na ČHMÚ nesahají. Jedna replika: dvě by se
/// ptaly dvakrát a mohly poslat dvakrát; s druhou replikou sem patří zámek.
/// </para>
/// </summary>
public class HlidaniDesteUloha(
    IServiceScopeFactory sluzby, IHttpClientFactory http, TimeProvider cas, ILogger<HlidaniDesteUloha> log)
    : BackgroundService
{
    public static readonly TimeSpan Interval = TimeSpan.FromMinutes(5);
    public const string Klient = "chmi";

    private static readonly TimeZoneInfo Praha = TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague");

    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        using var takt = new PeriodicTimer(Interval, cas);
        do
        {
            try
            {
                await JednouAsync(stop);
            }
            catch (Exception e) when (e is not OperationCanceledException || !stop.IsCancellationRequested)
            {
                // ČHMÚ bývá chvíli pozadu nebo nedostupné; příští takt to zkusí znovu.
                log.LogWarning(e, "Hlídání deště z radaru ČHMÚ se nepovedlo");
            }
        } while (await takt.WaitForNextTickAsync(stop));
    }

    public async Task JednouAsync(CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        await using var scope = sluzby.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        if ((await DnesniRegatyAsync(db, ted, ct)).Count == 0) return;

        if (await NactiKrokyAsync(ted, ct) is not { } kroky)
        {
            log.LogWarning("ČHMÚ: radar za posledních 30 minut nevyšel");
            return;
        }
        await ZpracujAsync(db, scope.ServiceProvider.GetRequiredService<UpozorneniSprava>(), kroky, ted, ct);
    }

    /// <summary>
    /// Regaty, které se dnes jedou, a jen v hodinách, kdy má smysl
    /// upozorňovat. Prázdný seznam znamená „ke ČHMÚ nesahej".
    /// </summary>
    public static async Task<List<Zavod>> DnesniRegatyAsync(AppDbContext db, DateTimeOffset ted, CancellationToken ct)
    {
        var mistni = TimeZoneInfo.ConvertTime(ted, Praha);
        var hodina = TimeOnly.FromDateTime(mistni.DateTime);
        if (hodina < DestDoHodiny.Od || hodina >= DestDoHodiny.Do) return [];
        var dnes = DateOnly.FromDateTime(mistni.DateTime);
        return await db.Zavody
            .Include(z => z.Serie)
            .Where(z => z.Datum <= dnes && (z.DatumKonce ?? z.Datum) >= dnes)
            .Where(z => z.Stav != StavZavodu.Zruseny && z.Stav != StavZavodu.Odjety)
            .OrderBy(z => z.SerieId).ThenBy(z => z.Poradi).ThenBy(z => z.Id)
            .ToListAsync(ct);
    }

    /// <summary>
    /// Rozhodne pro dnešní regaty a uloží stav i případný push najednou.
    /// Oddělené od stahování, ať jde vyzkoušet s podvrženými kroky.
    /// </summary>
    public static async Task ZpracujAsync(
        AppDbContext db, UpozorneniSprava upozorneni, IReadOnlyList<KrokRadaru> kroky,
        DateTimeOffset ted, CancellationToken ct)
    {
        var regaty = await DnesniRegatyAsync(db, ted, ct);
        if (regaty.Count == 0) return;
        var ids = regaty.Select(z => z.Id).ToList();
        var stavy = await db.HlidaniDeste.Where(h => ids.Contains(h.ZavodId)).ToDictionaryAsync(h => h.ZavodId, ct);

        var ohlasene = new HashSet<int>();
        foreach (var z in regaty)
        {
            if (!stavy.TryGetValue(z.Id, out var stav))
            {
                stav = new HlidaniDeste { ZavodId = z.Id };
                db.HlidaniDeste.Add(stav);
            }
            var r = DestDoHodiny.Rozhodni(kroky, stav, ted);
            // Druhá regata téhož ročníku si stav posune taky, ale push
            // nepošle — telefony ročníku už ho dostaly.
            if (r.Poslat && ohlasene.Add(z.SerieId) && z.Serie is { } serie)
                upozorneni.Zarad(Odbery.Serie(serie.Slug), z.Nazev, r.Text!, $"/serie/{serie.Slug}/zavody/{z.Slug}");
        }
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// Nejnovější termín, pro který je venku předpověď i měření. Zkouší
    /// posledních 30 minut po pěti, od nejnovějšího.
    /// </summary>
    private async Task<List<KrokRadaru>?> NactiKrokyAsync(DateTimeOffset ted, CancellationToken ct)
    {
        using var klient = http.CreateClient(Klient);
        var posledni = DateTimeOffset.FromUnixTimeSeconds(ted.ToUnixTimeSeconds() / 300 * 300);
        for (var k = 0; k <= 6; k++)
        {
            var t = posledni.AddMinutes(-5 * k);
            if (await StahniAsync(klient, RadarChmi.AdresaPredpovedi(t), ct) is not { } tar) continue;
            if (await StahniAsync(klient, RadarChmi.AdresaMereni(t), ct) is not { } mereni) continue;
            return RadarChmi.Kroky(mereni, tar);
        }
        return null;
    }

    private static async Task<byte[]?> StahniAsync(HttpClient klient, string adresa, CancellationToken ct)
    {
        using var odpoved = await klient.GetAsync(adresa, ct);
        // Termín, který ještě nevyšel.
        if (odpoved.StatusCode == System.Net.HttpStatusCode.NotFound) return null;
        odpoved.EnsureSuccessStatusCode();
        return await odpoved.Content.ReadAsByteArrayAsync(ct);
    }
}
