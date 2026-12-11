using OrlickyPohar.Api.Features.Klice;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Protest, jak ho podává posádka z telefonu (Filip, 11. 12. 2026).
/// <para>
/// <b>Klíčem, ne přihlášením</b> — stejně jako <c>/lod/dnes</c>. Protestuje
/// loď a telefon se k lodi prokazuje klíčem, kterým vysílá; účet má na molu
/// málokdo. Rozhodčí podání čte v přehledu rozjížděk správy
/// (<c>RozjizdkaSpravaRadek.Podani</c>), u formuláře rozhodnutí.
/// </para>
/// </summary>
public static class PodaniProtestuEndpoints
{
    public static void MapPodaniProtestu(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/lod/zavody/{serie}/{zavod}/protesty").WithTags("Závodník");

        g.MapGet("/", PrehledAsync)
            .Produces<ProtestyLodiDto>()
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .WithSummary("Dojeté rozjížďky, protestní lhůty a vlastní podané protesty")
            .WithDescription(
                "Pro telefon spárovaný klíčem. U každé dojeté rozjížďky konec lhůty "
                + "(ZPJ 60.3(b)), jestli jde podat, a lodě s výsledkem — bez té "
                + "vlastní. **403**, když telefon na téhle regatě za žádnou loď nejede.");

        g.MapPost("/", PodejAsync)
            .Produces<PodaniProtestuDto>(StatusCodes.Status201Created)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status409Conflict)
            .WithSummary("Posádka podá protest")
            .WithDescription(
                "Za loď, za kterou telefon jede, a jen v protestní lhůtě rozjížďky. "
                + "**409** s větou, když rozjížďka nedojela, lhůta uplynula nebo je "
                + "regata uznaná; **400** u chyby ve vstupu. Výsledky to nemění — "
                + "rozhoduje komise zápisem rozhodnutí.");

        g.MapDelete("/{id:int}", StahniAsync)
            .Produces<PodaniProtestuDto>()
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status409Conflict)
            .WithSummary("Posádka protest stáhne")
            .WithDescription(
                "Jen loď, která ho podala, a jen dokud komise u jeho lodí nezapsala "
                + "rozhodnutí. Podání se nemaže, dostane čas stažení.");
    }

    private static async Task<IResult> PrehledAsync(
        string serie, string zavod, HttpContext ctx, KliceSprava klice, PodaniProtestuSprava sprava,
        CancellationToken ct)
    {
        if (await klice.ZHlavickyAsync(ctx, ct) is not { } klic) return Results.Unauthorized();

        var (odmitnuti, data) = await sprava.PrehledAsync(klic, serie, zavod, ct);
        return odmitnuti switch
        {
            OdmitnutiProtestu.Nic => Results.Ok(data),
            OdmitnutiProtestu.Nenalezeno => Results.NotFound(),
            _ => Results.Json(new { error = "Tenhle telefon na téhle regatě za žádnou loď nejede." },
                statusCode: StatusCodes.Status403Forbidden),
        };
    }

    private static async Task<IResult> PodejAsync(
        string serie, string zavod, PodaniProtestuVstup vstup, HttpContext ctx, KliceSprava klice,
        PodaniProtestuSprava sprava, CancellationToken ct)
    {
        if (await klice.ZHlavickyAsync(ctx, ct) is not { } klic) return Results.Unauthorized();

        var v = await sprava.PodejAsync(klic, serie, zavod, vstup, ct);
        return v.Odmitnuti == OdmitnutiProtestu.Nic
            ? Results.Json(v.Podani, statusCode: StatusCodes.Status201Created)
            : Odpoved(v);
    }

    private static async Task<IResult> StahniAsync(
        string serie, string zavod, int id, HttpContext ctx, KliceSprava klice,
        PodaniProtestuSprava sprava, CancellationToken ct)
    {
        if (await klice.ZHlavickyAsync(ctx, ct) is not { } klic) return Results.Unauthorized();

        var v = await sprava.StahniAsync(klic, serie, zavod, id, ct);
        return v.Odmitnuti == OdmitnutiProtestu.Nic ? Results.Ok(v.Podani) : Odpoved(v);
    }

    private static IResult Odpoved(VysledekProtestu v) => Results.Json(
        new { error = v.Chyba },
        statusCode: v.Odmitnuti switch
        {
            OdmitnutiProtestu.Nenalezeno => StatusCodes.Status404NotFound,
            OdmitnutiProtestu.CiziLod => StatusCodes.Status403Forbidden,
            OdmitnutiProtestu.Stav => StatusCodes.Status409Conflict,
            _ => StatusCodes.Status400BadRequest,
        });
}
