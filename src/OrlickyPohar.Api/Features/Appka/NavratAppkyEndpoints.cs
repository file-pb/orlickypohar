using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Import;

namespace OrlickyPohar.Api.Features.Appka;

/// <summary>Co dorovnání v CI pošle, když kanál vrací telefony na vestavěný bundle.</summary>
/// <param name="Platforma"><c>android</c> nebo <c>ios</c>.</param>
/// <param name="Kanal">Kanál Expa.</param>
/// <param name="Otisk">Otisk nativní části (<c>runtimeVersion</c>).</param>
/// <param name="NavratV">Čas direktivy (<c>parameters.commitTime</c>), ISO 8601 s posunem nebo Z.</param>
public record ZapisNavratuAppky(string Platforma, string Kanal, string Otisk, string NavratV);

public record ZapisNavratuAppkyVysledek(bool Nove);

public static class NavratAppkyEndpoints
{
    public static void MapNavratAppky(this IEndpointRouteBuilder app)
    {
        app.MapPost("/appka/navrat", ZapisAsync)
            .WithTags("Appka")
            .Produces<ZapisNavratuAppkyVysledek>()
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .WithSummary("Zápis návratu kanálu na vestavěný bundle z CI")
            .WithDescription(
                "Chráněno tokenem v hlavičce X-Vydani-Token, stejným jako zápis publikace. " +
                "Idempotentní podle platformy, kanálu, otisku a času direktivy; opakované " +
                "odeslání posune jen čas, kdy byl návrat v kanálu viděn naposledy. Podle " +
                "něj pozná přehled flotily, že kanál vydává vestavěný bundle.");
    }

    /// <summary>Token dřív než tvar, stejně jako u publikace.</summary>
    private static async Task<IResult> ZapisAsync(
        ZapisNavratuAppky vstup, HttpContext ctx, AppDbContext db, IConfiguration config,
        TimeProvider cas, CancellationToken ct)
    {
        switch (ImportniToken.Over(ctx, config["Appka:Token"], VydaniAppkyEndpoints.Hlavicka))
        {
            case StavTokenu.Nenakonfigurovan:
                return Results.Problem(
                    "Zápis návratu není nakonfigurovaný.", statusCode: StatusCodes.Status503ServiceUnavailable);
            case StavTokenu.Nesedi:
                return Results.Unauthorized();
        }

        if (Chyba(vstup, out var navratV) is { } chyba) return Results.BadRequest(new { error = chyba });

        return Results.Ok(await UlozAsync(db, vstup, navratV, cas.GetUtcNow(), ct));
    }

    /// <summary>
    /// Co na zápisu nesedí, nebo <c>null</c>. Čas musí nést posun: bez něj by
    /// se četl v pásmu serveru a stejná direktiva by po přesunu serveru
    /// dostala jiný klíč.
    /// </summary>
    public static string? Chyba(ZapisNavratuAppky v, out DateTimeOffset navratV)
    {
        navratV = default;
        if (PublikaceAppkyEndpoints.ChybaKanalu(v.Platforma, v.Kanal, v.Otisk) is { } chyba) return chyba;
        if (string.IsNullOrEmpty(v.NavratV)
            || !(v.NavratV.EndsWith('Z') || v.NavratV.Length > 6 && v.NavratV[^6] is '+' or '-')
            || !DateTimeOffset.TryParse(v.NavratV, CultureInfo.InvariantCulture, DateTimeStyles.None, out navratV))
            return "Čas návratu musí být ISO 8601 s posunem nebo Z.";
        navratV = navratV.ToUniversalTime();
        return null;
    }

    /// <summary>Upsert podle přirozeného klíče; souběh dvou stejných zápisů dopadne jako opakování.</summary>
    public static async Task<ZapisNavratuAppkyVysledek> UlozAsync(
        AppDbContext db, ZapisNavratuAppky v, DateTimeOffset navratV, DateTimeOffset ted, CancellationToken ct)
    {
        ted = ted.ToUniversalTime();
        var radek = await db.NavratyAppky.FirstOrDefaultAsync(
            x => x.Platforma == v.Platforma && x.Kanal == v.Kanal && x.Otisk == v.Otisk
                 && x.NavratV == navratV, ct);

        if (radek is not null)
        {
            radek.VidenoV = ted;
            await db.SaveChangesAsync(ct);
            return new ZapisNavratuAppkyVysledek(false);
        }

        db.NavratyAppky.Add(new NavratAppky
        {
            Platforma = v.Platforma,
            Kanal = v.Kanal,
            Otisk = v.Otisk,
            NavratV = navratV,
            ZapsanoV = ted,
            VidenoV = ted,
        });

        try
        {
            await db.SaveChangesAsync(ct);
            return new ZapisNavratuAppkyVysledek(true);
        }
        catch (DbUpdateException e) when (e.InnerException is PostgresException
                                          {
                                              SqlState: PostgresErrorCodes.UniqueViolation,
                                          })
        {
            return new ZapisNavratuAppkyVysledek(false);
        }
    }
}
