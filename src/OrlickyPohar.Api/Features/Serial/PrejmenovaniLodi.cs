using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Sprava;
using System.Security.Claims;

namespace OrlickyPohar.Api.Features.Serial;

public record PrejmenovaniLodiVstup(string Nazev, string? CisloPlachty);

/// <summary>
/// <b>Přejmenování a změna plachty rozhodčím</b> (ZAVER vstup-kapitana,
/// bod 11) — v nejmenší podobě: jméno a plachta jedné lodi, bez slučování
/// dvou lodí do jedné.
/// <para>
/// Staví na historii podle ročníku (bod 9): než se loď přejmenuje,
/// <see cref="HistorieLodi.ZamrazAsync"/> opíše dnešní jméno do uzavřených
/// ročníků, takže staré výsledky zůstanou pod jménem, pod kterým se jelo.
/// Běžící ročník nese nové jméno celý, i u regat, které už proběhly.
/// </para>
/// <para>
/// Tím je průchozí S6 a vzkaz z opravy vrácené přihlášky (bod 3) nevede
/// do prázdna: kapitán napíše nové jméno rozhodčímu a ten ho tady změní.
/// </para>
/// </summary>
public static class PrejmenovaniLodi
{
    public const string JenRozhodci = "Jméno a plachtu lodi mění jen rozhodčí ročníku.";

    public static void MapPrejmenovaniLodi(this IEndpointRouteBuilder app)
    {
        app.MapSpravu("/sprava/serie/{serie}/prihlasky")
            .MapPut("/{prihlaska:int}/lod", ZmenEndpointAsync)
            .Produces<PrihlaskaRocnikuDto>()
            .WithSummary("Změní jméno a plachtu lodi")
            .WithDescription(
                "Jen rozhodčí ročníku. Uzavřené ročníky si nechají dosavadní jméno a plachtu; " +
                "běžící ročník nese nové celý. Jméno, které už má jiná loď, odmítne — lodě se neslučují.");
    }

    private static async Task<IResult> ZmenEndpointAsync(
        string serie, int prihlaska, PrejmenovaniLodiVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, AppDbContext db, PrihlaskyRocnikuSprava sprava,
        ILoggerFactory logy, CancellationToken ct)
    {
        var (serieId, role, uzivatel, odpoved) = await PrihlaskyRocnikuEndpoints.RoleAsync(serie, kdo, rozsahy, ct);
        if (odpoved is not null) return odpoved;
        if (role != PrihlaskyRocniku.Kdo.Rozhodci) return Results.BadRequest(new { error = JenRozhodci });

        var p = await db.Prihlasky.FirstOrDefaultAsync(x => x.Id == prihlaska && x.SerieId == serieId, ct);
        if (p is null) return Results.NotFound();

        var (stare, chyba) = await ZmenAsync(db, p.LodId, vstup, ct);
        if (chyba is not null) return Results.BadRequest(new { error = chyba });

        logy.CreateLogger(typeof(PrejmenovaniLodi)).LogInformation(
            "Loď {Lod}: {Puvodni} → {Nove}; změnil {Kdo}.", p.LodId, stare, vstup.Nazev.Trim(), uzivatel);
        return Results.Ok(await sprava.JednaAsync(serieId, p.Id, role, ct));
    }

    /// <summary>Vrací dosavadní „jméno (plachta)“ pro log, nebo chybu.</summary>
    public static async Task<(string? Stare, string? Chyba)> ZmenAsync(
        AppDbContext db, int lodId, PrejmenovaniLodiVstup vstup, CancellationToken ct)
    {
        var nazev = (vstup.Nazev ?? "").Trim();
        var plachta = string.IsNullOrWhiteSpace(vstup.CisloPlachty) ? null : vstup.CisloPlachty.Trim();
        if (nazev.Length == 0) return (null, "Napiš jméno lodi.");
        if (nazev.Length > 120) return (null, "Jméno lodi má nejvýš 120 znaků.");
        if (plachta?.Length > 20) return (null, "Číslo plachty má nejvýš 20 znaků.");

        var lod = await db.Lode.FirstOrDefaultAsync(l => l.Id == lodId, ct);
        if (lod is null) return (null, "Loď se nenašla.");
        if (lod.Nazev == nazev && lod.CisloPlachty == plachta) return ($"{lod.Nazev} ({lod.CisloPlachty})", null);

        var velka = nazev.ToUpper();
        if (await db.Lode.AnyAsync(l => l.Id != lodId && l.Nazev.ToUpper() == velka, ct))
            return (null, $"Loď {nazev} už v poháru je. Dvě lodě se tu neslučují — jde-li o tutéž loď, napiš správci.");

        var stare = $"{lod.Nazev} ({lod.CisloPlachty})";
        await HistorieLodi.ZamrazAsync(db, lodId, ct);
        lod.Nazev = nazev;
        lod.CisloPlachty = plachta;
        await db.SaveChangesAsync(ct);
        return (stare, null);
    }
}
