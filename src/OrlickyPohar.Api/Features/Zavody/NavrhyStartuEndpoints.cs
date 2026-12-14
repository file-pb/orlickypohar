using System.Security.Claims;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Sprava;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// <b>Návrhy pomocníka ze startu</b> (ST10): pomocník navrhuje, velitel
/// vybírá. Vedle předčasných startů a trestů, protože do nich vedou.
/// </summary>
public static class NavrhyStartuEndpoints
{
    public static void MapNavrhyStartu(this IEndpointRouteBuilder app)
    {
        var g = app.MapSpravu(
            "/sprava/serie/{serie}/zastavky/{zavod}/rozjizdky/{cislo:int}/navrhy-startu");

        g.MapGet("/", SeznamAsync)
            .Produces<List<NavrhStartuDto>>()
            .WithSummary("Návrhy ze startu od pomocníků, i s tím, co z nich velitel vzal")
            .WithDescription(
                "Kdo smí u vody (pořadatel regaty, rozhodčí ročníku, zaškrtnutý pomocník). V pořadí "
                + "klepnutí. `stav`: `Ceka` — velitel nic odpovídajícího nemá; `Shoda` — viděl to sám; "
                + "`Prevzato` — vzal pomocníka; `Nevzato` — nechal si svůj.");

        g.MapPost("/", NavrhniAsync)
            .Produces<NavrhStartuDto>()
            .WithSummary("Pomocník navrhne přes čáru, nebo dotek značky")
            .WithDescription(
                "Kdo smí u vody. **Návrh, ne zápis**: OCS ani trest nevznikne, dokud ho velitel "
                + "nevezme. Řádek snímku zápisu toho, kdo navrhuje. Týž `klic` podruhé návrh nezdvojí.");

        g.MapPost("/prevzit", PrevezmiAsync)
            .Produces<List<NavrhStartuDto>>()
            .WithSummary("Velitel vezme návrhy pomocníka")
            .WithDescription(
                "Jen rozhodčí ročníku, jako OCS a tresty. Zapíše úkon touž cestou: přes čáru před "
                + "startem jako přes čáru, po startu jako OCS; dotek jako trest 360°. S časem "
                + "pomocníkova klepnutí a s klíčem návrhu, takže opakování nic nezdvojí.");

        g.MapPost("/nechat", NechAsync)
            .Produces<List<NavrhStartuDto>>()
            .WithSummary("Velitel návrhy pomocníka nevezme (beru svůj)")
            .WithDescription("Jen rozhodčí ročníku. Pomocník pak u svého zápisu vidí, že nebyl vzat.");
    }

    private static async Task<IResult> SeznamAsync(
        string serie, string zavod, int cislo, ClaimsPrincipal kdo, Rozsahy rozsahy,
        PomocniciSprava pomocnici, NavrhyStartuSprava sprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await VysledkyEndpoints.SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();

        return await sprava.SeznamAsync(rozsah.ZavodId.Value, cislo, await rozsahy.UzivatelIdAsync(kdo, ct), ct)
            is { } seznam ? Results.Ok(seznam) : Results.NotFound();
    }

    private static async Task<IResult> NavrhniAsync(
        string serie, string zavod, int cislo, NavrhStartuVstup vstup, ClaimsPrincipal kdo, Rozsahy rozsahy,
        PomocniciSprava pomocnici, NavrhyStartuSprava sprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await VysledkyEndpoints.SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Forbid();

        var (v, navrh) = await sprava.NavrhniAsync(rozsah.ZavodId.Value, cislo, vstup, uzivatel, ct);
        return v.Chyba is null ? Results.Ok(navrh) : Odpoved(v);
    }

    private static async Task<IResult> PrevezmiAsync(
        string serie, string zavod, int cislo, NavrhyStartuVyberVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, NavrhyStartuSprava sprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await JeRozhodciAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Forbid();

        var v = await sprava.PrevezmiAsync(rozsah.ZavodId.Value, cislo, vstup.Klice, uzivatel, ct);
        return v.Chyba is null
            ? Results.Ok(await sprava.SeznamAsync(rozsah.ZavodId.Value, cislo, uzivatel, ct))
            : Odpoved(v);
    }

    private static async Task<IResult> NechAsync(
        string serie, string zavod, int cislo, NavrhyStartuVyberVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, NavrhyStartuSprava sprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await JeRozhodciAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();
        var uzivatel = await rozsahy.UzivatelIdAsync(kdo, ct);

        var v = await sprava.NechAsync(rozsah.ZavodId.Value, cislo, vstup.Klice, ct);
        return v.Chyba is null
            ? Results.Ok(await sprava.SeznamAsync(rozsah.ZavodId.Value, cislo, uzivatel, ct))
            : Odpoved(v);
    }

    // Odmítnutí je 400 (věta pravidla, fronta ho neopakuje), souběh 409
    // (fronta to zkusí znovu), chybějící rozjížďka nebo návrh 404.
    private static IResult Odpoved(NavrhyStartuSprava.Vysledek v) =>
        v.Soubeh ? Results.Conflict(new { error = v.Chyba })
        : v.Nenalezeno ? Results.NotFound(new { error = v.Chyba })
        : Results.BadRequest(new { error = v.Chyba });

    private static Task<bool> JeRozhodciAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, Rozsahy.Rozsah rozsah, CancellationToken ct) =>
        rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct);
}
