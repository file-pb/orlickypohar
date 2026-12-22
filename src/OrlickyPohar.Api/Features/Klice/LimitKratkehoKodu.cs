using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Vstup;

namespace OrlickyPohar.Api.Features.Klice;

/// <summary>
/// <b>Limit pokusů na krátký kód pozvánky</b> a na náhled pozvánky
/// (konzilium posádky, ZAVER „Rozhodl Filip" bod 1).
/// <para>
/// Krátký kód má šest znaků z 32, tedy asi 10⁹ možností, a platí 48 hodin
/// bez přihlášení. Kód do posádky stejné délky chrání čtvrthodinová platnost,
/// přihlášení a limit rychlosti platformy (30 požadavků za sekundu na
/// klienta); tady by to nestačilo, protože 48 hodin je dvěstěkrát víc času.
/// Proto se pokusy počítají v databázi, stejně jako limity vstupu
/// (<see cref="LimitVstupu"/>): přežijí restart a druhou repliku.
/// </para>
/// <para>
/// Dva stropy, oba za hodinu:
/// <list type="bullet">
/// <item><see cref="NejvicZIp"/> z jedné adresy — zastaví skript a pustí
///   klubovnu, kde páruje pět telefonů z jedné Wi-Fi, i s překlepy;</item>
/// <item><see cref="NejvicCelkem"/> ze všech adres — skript, který adresy
///   střídá. Za 48 hodin platnosti tak vyzkouší nejvýš 14 400 kódů, a při
///   třiceti platných pozvánkách naráz je šance trefit některou 4 · 10⁻⁴.</item>
/// </list>
/// Vyčerpaný celkový strop zastaví krátké kódy všem na hodinu. QR s dlouhým
/// tajemstvím jede dál, protože uplatnění dlouhým tajemstvím se nepočítá.
/// </para>
/// <para>
/// <b>Do celkového stropu se počítají jen puštěné pokusy</b> (22. 12. 2026).
/// Dřív se počítaly i odmítnuté, takže celkový strop vyčerpala
/// <b>jediná adresa</b> za 300 požadavků — tedy skript, který adresy vůbec
/// nestřídá, a před kterým už chránil strop na adresu. Odmítnutý pokus se
/// dál zapisuje jako <see cref="DruhPokusu.KodStop"/> a počítá se do stropu
/// své adresy, takže skript zůstane zastavený, dokud nepřestane.
/// </para>
/// <para>
/// <b>Počítá se každý pokus, i povedený</b>, a zapíše se <b>před</b> hledáním,
/// pod transakčním zámkem. Kdyby se psaly jen nezdary až po hledání, sto
/// souběžných požadavků by prošlo kontrolou dřív, než by se první zapsal.
/// </para>
/// <para>
/// Adresa klienta je z <c>CF-Connecting-IP</c>, stejně jako v platformě
/// (<c>ratelimit-standard</c>) a ve webu (<c>web/lib/limit-ip.ts</c>):
/// Cloudflare ji přepíše, takže ji klient nepodvrhne. První položku
/// <c>X-Forwarded-For</c> píše klient, proto se nebere.
/// </para>
/// </summary>
public static class LimitKratkehoKodu
{
    public const int NejvicZIp = 20;
    public const int NejvicCelkem = 300;

    public static readonly TimeSpan Okno = TimeSpan.FromHours(1);

    /// <summary>Adresa klienta pro limit.</summary>
    public static string Ip(HttpContext ctx)
    {
        var cf = ctx.Request.Headers["CF-Connecting-IP"].ToString().Trim();
        var ip = cf.Length > 0 ? cf : ctx.Connection.RemoteIpAddress?.ToString() ?? "neznama";
        return ip.Length > PokusOVstup.KlicNejvic ? ip[..PokusOVstup.KlicNejvic] : ip;
    }

    /// <summary>Čisté rozhodnutí nad spočtenými pokusy (bez toho právě zkoušeného).</summary>
    public static bool Pustit(int zIp, int celkem) => zIp < NejvicZIp && celkem < NejvicCelkem;

    /// <summary>
    /// Zapíše pokus a řekne, jestli smí pokračovat. Odmítnutý pokus se
    /// zapíše taky: jinak by skript mohl zkoušet donekonečna.
    /// </summary>
    public static async Task<bool> PustAsync(
        AppDbContext db, string ip, DateTimeOffset ted, CancellationToken ct)
    {
        var od = ted - Okno;
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(7120261209)", ct);

        var pokusy = db.PokusyOVstup.Where(p => p.Cas > od && p.Cas <= ted);
        var zIp = await pokusy.CountAsync(
            p => (p.Druh == DruhPokusu.KodKlice || p.Druh == DruhPokusu.KodStop) && p.Klic == ip, ct);
        var celkem = await pokusy.CountAsync(p => p.Druh == DruhPokusu.KodKlice, ct);
        var pustit = Pustit(zIp, celkem);

        db.PokusyOVstup.Add(new PokusOVstup
        {
            Druh = pustit ? DruhPokusu.KodKlice : DruhPokusu.KodStop, Klic = ip, Cas = ted,
        });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        return pustit;
    }
}
