using System.Security.Claims;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Sprava;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// <b>Předčasné starty jako záznam</b> (Z5, R40): OCS, odčinění a jejich
/// vzetí zpět s časem klepnutí. Vedle trestů, protože jde o tutéž věc —
/// úkon rozhodčího nad jednou lodí, který se na vodě dá vzít zpět.
/// </summary>
public static class PredcasneStartyEndpoints
{
    public static void MapPredcasneStarty(this IEndpointRouteBuilder app)
    {
        var g = app.MapSpravu(
            "/sprava/serie/{serie}/zastavky/{zavod}/rozjizdky/{cislo:int}/predcasne-starty");

        g.MapGet("/", SeznamAsync)
            .Produces<List<UkonPredcasnehoStartuDto>>()
            .WithSummary("OCS a odčinění v téhle rozjížďce, i vzaté zpět")
            .WithDescription(
                "Organizátor regaty, nebo rozhodčí ročníku. V pořadí klepnutí. Vzatý zpět úkon "
                + "má `vzatoZpetV` (omyl); odčinění je vlastní řádek s druhem `Odcineni` (náprava).");

        g.MapPost("/", ZapisAsync)
            .Produces<UkonPredcasnehoStartuDto>()
            .WithSummary("Rozhodčí zapíše lodi OCS, nebo že předčasný start odčinila")
            .WithDescription(
                "Jen rozhodčí ročníku. Podle času klepnutí (`kdyV`), i po ukončení rozjížďky, do "
                + "uznání regaty. Kód OCS ve výsledku se odvodí z posledního platného úkonu a zapíše "
                + "touž cestou jako cílová obrazovka. Souběh s jiným zápisem vrací 409 — zkusit znovu.\n\n"
                + "**Přes čáru** (`PresCaru`, ST9) jen před startem: kód OCS z něj nevzniká, odčiní ho "
                + "`Odcineni` (vrátila se), OCS po startu potvrdí velitel. Push o tom jde jen té lodi.");

        g.MapPost("/{ukon:int}/zpet", VezmiZpetAsync)
            .WithSummary("Rozhodčí vezme OCS nebo odčinění zpět")
            .WithDescription(
                "Oprava omylu, **záznam, ne smazání**: úkon zůstane v seznamu s `vzatoZpetV`. "
                + "Platí čas klepnutí, do konce dne úkonu. Opakované volání nic nezmění.");
    }

    private static async Task<IResult> SeznamAsync(
        string serie, string zavod, int cislo, ClaimsPrincipal kdo, Rozsahy rozsahy,
        PredcasneStartySprava sprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        var smi = await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Organizator, rozsah.SerieId, rozsah.ZavodId), ct)
                  || await JeRozhodciAsync(kdo, rozsahy, rozsah, ct);
        if (!smi) return Results.Forbid();

        return Results.Ok(await sprava.SeznamAsync(rozsah.ZavodId.Value, cislo, ct));
    }

    private static async Task<IResult> ZapisAsync(
        string serie, string zavod, int cislo, PredcasnyStartVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, PredcasneStartySprava sprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await JeRozhodciAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Forbid();

        return Odpoved(await sprava.ZapisAsync(rozsah.ZavodId.Value, cislo, vstup, uzivatel, ct));
    }

    private static async Task<IResult> VezmiZpetAsync(
        string serie, string zavod, int cislo, int ukon, ZpetVstup? vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, PredcasneStartySprava sprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await JeRozhodciAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Forbid();

        return Odpoved(await sprava.VezmiZpetAsync(
            rozsah.ZavodId.Value, cislo, ukon, vstup?.VzatoZpetV, uzivatel, ct));
    }

    // Odmítnutí je 400 (věta pravidla, fronta v appce ho neopakuje), souběh
    // 409 (fronta to zkusí znovu s novou revizí).
    private static IResult Odpoved(PredcasneStartySprava.Vysledek v) =>
        v.Chyba is null
            ? (v.Ukon is { } u ? Results.Ok(u) : Results.NoContent())
            : v.Soubeh
                ? Results.Conflict(new { error = v.Chyba })
                : Results.BadRequest(new { error = v.Chyba });

    private static Task<bool> JeRozhodciAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, Rozsahy.Rozsah rozsah, CancellationToken ct) =>
        rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct);
}
