using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Sprava;
using System.Security.Claims;

namespace OrlickyPohar.Api.Features.Serial;

/// <summary>
/// Loď přihlášeného, která v ročníku ještě není, s kategorií, kterou
/// jela naposledy (<c>null</c>, když taková v ročníku není).
/// </summary>
public record LodKObnoveDto(int LodId, string Lod, string? CisloPlachty, string? Kategorie, int? NaposledyRok);

/// <summary>Kapitán přihlašuje do ročníku loď z dřívějška.</summary>
/// <param name="Kategorie">Prázdná vezme tu, kterou loď jela naposledy.</param>
public record ObnovaPrihlaskyVstup(int LodId, string? Kategorie = null);

/// <summary>
/// <b>Obnova celoroční přihlášky v novém ročníku</b> (`VSTUP-LODI.md`,
/// *Nový ročník*). Kapitán loď z minulých let přihlásí jedním klepnutím
/// s kategorií z loňska.
/// <para>
/// <b>Bez schválení se do nového ročníku nedostane nic</b> (Filip,
/// 5. 12. 2026: <i>„defaultně je přijmout do nového ročníku bez schválení
/// nechci"</i>). Obnovená přihláška proto čeká na rozhodčího stejně jako
/// nová loď; ten ji schválí a kategorii potvrdí, nebo změní.
/// </para>
/// </summary>
public static class ObnovaPrihlasky
{
    public static void MapObnovaPrihlasky(this IEndpointRouteBuilder app)
    {
        app.MapGet("/ja/serie/{serie}/obnova", LodeAsync)
            .RequireAuthorization()
            .Produces<List<LodKObnoveDto>>()
            .WithTags("Přihlášky")
            .WithSummary("Vypíše lodi přihlášeného z dřívějška, které v ročníku ještě nejsou")
            .WithDescription("Majitel nebo kapitán. U každé lodi kategorie, kterou jela naposledy.");

        app.MapPost("/ja/serie/{serie}/obnova", ObnovEndpointAsync)
            .RequireAuthorization()
            .Produces<RegistraceLodiDto>(StatusCodes.Status201Created)
            .WithTags("Přihlášky")
            .WithSummary("Přihlásí do ročníku loď z dřívějška")
            .WithDescription(
                "Majitel nebo kapitán lodi. Přihláška čeká na schválení rozhodčím nebo pořadatelem " +
                "celého ročníku — do nového ročníku se bez schválení nedostane žádná loď.");
    }

    private static IQueryable<Lod> MojeLode(AppDbContext db, Guid uzivatelId) =>
        db.Lode.Where(l => (l.Majitel != null && l.Majitel.UserId == uzivatelId)
                           || db.VazbyKLodim.Any(v => v.LodId == l.Id && v.UzivatelId == uzivatelId
                                                      && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan)));

    private static async Task<IResult> LodeAsync(
        string serie, ClaimsPrincipal kdo, Rozsahy rozsahy, AppDbContext db, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatelId) return Results.Unauthorized();
        var rocnik = await db.Serie.Where(s => s.Slug == serie && s.Publikovano)
            .Select(s => new { s.Id }).FirstOrDefaultAsync(ct);
        if (rocnik is null) return Results.NotFound();

        var kategorie = await db.Kategorie.Where(k => k.SerieId == rocnik.Id).Select(k => k.Nazev).ToListAsync(ct);
        var lode = await MojeLode(db, uzivatelId)
            .Where(l => !db.Prihlasky.Any(p => p.LodId == l.Id && p.SerieId == rocnik.Id))
            .Select(l => new
            {
                l.Id, l.Nazev, l.CisloPlachty,
                Posledni = db.Prihlasky.Where(p => p.LodId == l.Id)
                    .OrderByDescending(p => p.Serie!.Rok)
                    .Select(p => new { p.Kategorie!.Nazev, p.Serie!.Rok })
                    .FirstOrDefault(),
            })
            .ToListAsync(ct);

        return Results.Ok(lode
            .OrderBy(l => l.Nazev)
            .Select(l => new LodKObnoveDto(
                l.Id, l.Nazev, l.CisloPlachty,
                l.Posledni is { } p && kategorie.Contains(p.Nazev) ? p.Nazev : null,
                l.Posledni?.Rok))
            .ToList());
    }

    private static async Task<IResult> ObnovEndpointAsync(
        string serie, ObnovaPrihlaskyVstup vstup, ClaimsPrincipal kdo, Rozsahy rozsahy,
        AppDbContext db, TimeProvider cas, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatelId) return Results.Unauthorized();
        var rocnik = await db.Serie.Where(s => s.Slug == serie && s.Publikovano)
            .Select(s => new { s.Id }).FirstOrDefaultAsync(ct);
        if (rocnik is null) return Results.NotFound();

        var (vysledek, chyba) = await ObnovAsync(db, cas.GetUtcNow(), uzivatelId, rocnik.Id, vstup, ct);
        return chyba is not null
            ? Results.BadRequest(new RegistraceLodi.ChybaRegistraceDto(chyba))
            : Results.Created($"/serie/{serie}", vysledek);
    }

    public static async Task<(RegistraceLodiDto? Vysledek, string? Chyba)> ObnovAsync(
        AppDbContext db, DateTimeOffset ted, Guid uzivatelId, int serieId, ObnovaPrihlaskyVstup v, CancellationToken ct)
    {
        var lod = await MojeLode(db, uzivatelId).FirstOrDefaultAsync(l => l.Id == v.LodId, ct);
        if (lod is null) return (null, "K téhle lodi nemáš právo kapitána. Přihlásí ji její majitel nebo kapitán.");
        if (await db.Prihlasky.AnyAsync(p => p.LodId == lod.Id && p.SerieId == serieId, ct))
            return (null, $"Loď {lod.Nazev} už v ročníku je.");

        var nazev = string.IsNullOrWhiteSpace(v.Kategorie)
            ? await db.Prihlasky.Where(p => p.LodId == lod.Id).OrderByDescending(p => p.Serie!.Rok)
                .Select(p => p.Kategorie!.Nazev).FirstOrDefaultAsync(ct)
            : v.Kategorie.Trim();
        var kategorie = nazev is null
            ? null
            : await db.Kategorie.FirstOrDefaultAsync(k => k.SerieId == serieId && k.Nazev == nazev, ct);
        if (kategorie is null) return (null, "Vyber kategorii, ve které loď letos pojede.");

        var prihlaska = new Prihlaska { SerieId = serieId, LodId = lod.Id, KategorieId = kategorie.Id };
        PrihlaskyRocniku.Zmen(prihlaska, StavPrihlasky.Ceka, ted, uzivatelId, rozhodci: false, vznik: true);
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync(ct);
        return (new RegistraceLodiDto(prihlaska.Id, lod.Nazev, kategorie.Nazev, prihlaska.Stav), null);
    }
}
