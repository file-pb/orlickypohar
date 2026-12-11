using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Serial;

/// <summary>
/// <b>Historie podle ročníku</b> (ZAVER vstup-kapitana, bod 9): výsledky
/// a pořadí minulých let uvádějí loď tak, jak tehdy jela — se jménem,
/// plachtou a majitelem toho roku, ne s dnešními.
///
/// Loď sama nese jen dnešní stav. Než se změní, <see cref="ZamrazAsync"/>
/// opíše dnešní hodnoty do jejích přihlášek v <b>uzavřených</b> ročnících,
/// které je ještě nemají. Přihláška s vyplněnými poli pak lodi už nevěří.
///
/// Uzavřený ročník je starší než nejnovější zveřejněný ročník, nebo starší
/// než letošní rok. Běžící ročník se nezamrazuje: změna v sezóně (oprava
/// vrácené přihlášky, přejmenování rozhodčím) platí pro celý ten rok.
/// </summary>
public static class HistorieLodi
{
    /// <summary>
    /// Opíše dnešní jméno, plachtu a majitele lodi do jejích přihlášek
    /// v uzavřených ročnících, kde ještě nejsou. Volá se <b>před</b> změnou
    /// lodi; neukládá — uloží to volající spolu se změnou.
    /// </summary>
    public static async Task ZamrazAsync(AppDbContext db, int lodId, CancellationToken ct)
    {
        var lod = await db.Lode.AsNoTracking()
            .Where(l => l.Id == lodId)
            .Select(l => new
            {
                l.Nazev,
                l.CisloPlachty,
                // Půjčovna nemá příjmení — bez ořezu by se zamrazila s mezerou.
                Majitel = l.Majitel == null ? null : (l.Majitel.Jmeno + " " + l.Majitel.Prijmeni).Trim(),
            })
            .FirstOrDefaultAsync(ct);
        if (lod is null) return;

        var hranice = await HraniceAsync(db, ct);
        var prihlasky = await db.Prihlasky
            .Where(p => p.LodId == lodId && p.NazevLodi == null && p.Serie!.Rok < hranice)
            .ToListAsync(ct);
        foreach (var p in prihlasky)
        {
            p.NazevLodi = lod.Nazev;
            p.CisloPlachty = lod.CisloPlachty;
            p.MajitelJmeno = lod.Majitel;
        }
    }

    /// <summary>Ročníky s rokem pod touhle hranicí jsou uzavřené.</summary>
    public static async Task<int> HraniceAsync(AppDbContext db, CancellationToken ct)
    {
        var nejnovejsi = await db.Serie.Where(s => s.Publikovano).MaxAsync(s => (int?)s.Rok, ct) ?? 0;
        var letos = TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow,
            TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague")).Year;
        return Math.Max(nejnovejsi, letos);
    }
}
