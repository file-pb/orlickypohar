using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Vstup;

namespace OrlickyPohar.Api.Features.Upozorneni;

/// <summary>
/// <b>Limit registrací zařízení z jedné adresy</b> (22. 12. 2026).
/// <para>
/// <c>PUT /zarizeni</c> je bez přihlášení schválně (divák nemá kvůli termínu
/// nic zakládat) a token se kontroluje jen na tvar. Bez limitu by jeden stroj
/// pod stropem platformy (30 požadavků za sekundu) zapsal statisíce falešných
/// tokenů za hodinu; rozesílání po dávkách by je pak procházelo dřív, než
/// je úklid po <c>DeviceNotRegistered</c> smaže, a skutečná upozornění
/// v den závodu by čekala za nimi.
/// </para>
/// <para>
/// Appka registruje při změně tokenu nebo odběrů a jednou po nové verzi,
/// takže 60 za hodinu z jedné adresy unese i klubovnu na jedné Wi-Fi.
/// Celkový strop tu záměrně není — vyčerpat by ho šlo zvenku a zastavil by
/// upozornění všem. Adresa je z <c>CF-Connecting-IP</c> stejně jako u kódů.
/// </para>
/// </summary>
public static class LimitZarizeni
{
    public const int NejvicZIp = 60;

    public static readonly TimeSpan Okno = TimeSpan.FromHours(1);

    /// <summary>Zapíše pokus a řekne, jestli smí pokračovat.</summary>
    public static async Task<bool> PustAsync(
        AppDbContext db, string ip, DateTimeOffset ted, CancellationToken ct)
    {
        var od = ted - Okno;
        var zIp = await db.PokusyOVstup.CountAsync(
            p => p.Druh == DruhPokusu.Zarizeni && p.Klic == ip && p.Cas > od && p.Cas <= ted, ct);

        db.PokusyOVstup.Add(new PokusOVstup { Druh = DruhPokusu.Zarizeni, Klic = ip, Cas = ted });
        await db.SaveChangesAsync(ct);

        return zIp < NejvicZIp;
    }

    public static string Ip(HttpContext ctx) => LimitKratkehoKodu.Ip(ctx);
}
