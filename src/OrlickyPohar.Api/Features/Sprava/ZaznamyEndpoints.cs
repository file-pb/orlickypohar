using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;

namespace OrlickyPohar.Api.Features.Sprava;

/// <summary>
/// Jeden řádek záznamu „kdo to udělal". <c>Ze</c>/<c>Na</c> jsou názvy
/// hodnot (enum), do češtiny je převádí web. <c>Rozjizdka</c> je číslo
/// rozjížďky, týká-li se záznam rozjížďky.
/// </summary>
public record ZaznamUkonuDto(
    long Id, DateTimeOffset Kdy, string? Kdo, PredmetZaznamu Predmet, int? Rozjizdka,
    string Co, string? Ze, string? Na, string? Poznamka);

public static class ZaznamyEndpoints
{
    /// <summary>Kolik nejnovějších záznamů se vydá. Starší zůstávají v databázi.</summary>
    public const int Nejvic = 50;

    public static void MapZaznamyUkonu(this IEndpointRouteBuilder app)
    {
        app.MapGet("/sprava/serie/{serie}/zaznamy", RocnikAsync)
            .RequireAuthorization()
            .Produces<List<ZaznamUkonuDto>>()
            .WithSummary("Kdo co udělal v ročníku, nebo u jedné regaty")
            .WithDescription(
                "Bez parametru zavod: publikace ročníku a role v něm, vyžaduje rozhodčího ročníku. " +
                "Se zavod: stav a publikace regaty, stav výsledků a kódy lodí jejích rozjížděk, " +
                "vyžaduje pořadatele té regaty. Nejnovější první, nejvýš 50.");

        app.MapGet("/sprava/web/zaznamy", WebAsync)
            .RequireAuthorization()
            .Produces<List<ZaznamUkonuDto>>()
            .WithSummary("Kdo komu udělil a odebral roli na celý web")
            .WithDescription("Jen správce celého webu. Nejnovější první, nejvýš 50.");
    }

    private static async Task<IResult> RocnikAsync(
        string serie, string? zavod, ClaimsPrincipal kdo, Rozsahy rozsahy, AppDbContext db, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { } rozsah) return Results.NotFound();
        if (zavod is not null && rozsah.ZavodId is null) return Results.NotFound();

        if (rozsah.ZavodId is { } zavodId)
        {
            if (!await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Organizator, rozsah.SerieId, zavodId), ct))
                return Results.Forbid();
            var rozjizdky = db.Rozjizdky.Where(r => r.ZavodId == zavodId).Select(r => (int?)r.Id);
            return Results.Ok(await NactiAsync(db, db.ZaznamyUkonu.Where(z =>
                (z.Predmet == PredmetZaznamu.Regata && z.PredmetId == zavodId)
                || (z.Predmet == PredmetZaznamu.Rozjizdka && rozjizdky.Contains(z.PredmetId))), ct));
        }

        if (!await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct))
            return Results.Forbid();
        return Results.Ok(await NactiAsync(db, db.ZaznamyUkonu.Where(z =>
            z.Predmet == PredmetZaznamu.Rocnik && z.PredmetId == rozsah.SerieId), ct));
    }

    private static async Task<IResult> WebAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, AppDbContext db, CancellationToken ct)
    {
        if (!await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Spravce, null), ct)) return Results.Forbid();
        return Results.Ok(await NactiAsync(db, db.ZaznamyUkonu.Where(z => z.Predmet == PredmetZaznamu.Web), ct));
    }

    private static Task<List<ZaznamUkonuDto>> NactiAsync(
        AppDbContext db, IQueryable<ZaznamUkonu> zaznamy, CancellationToken ct) =>
        zaznamy
            .OrderByDescending(z => z.Kdy).ThenByDescending(z => z.Id)
            .Take(Nejvic)
            .Select(z => new ZaznamUkonuDto(
                z.Id, z.Kdy, z.Kdo == null ? null : z.Kdo.Zobrazovane, z.Predmet,
                z.Predmet == PredmetZaznamu.Rozjizdka
                    ? db.Rozjizdky.Where(r => r.Id == z.PredmetId).Select(r => (int?)r.Cislo).FirstOrDefault()
                    : null,
                z.Co, z.Ze, z.Na, z.Poznamka))
            .ToListAsync(ct);
}
