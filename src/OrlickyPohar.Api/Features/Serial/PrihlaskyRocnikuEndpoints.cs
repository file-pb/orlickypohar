using System.Security.Claims;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Sprava;

namespace OrlickyPohar.Api.Features.Serial;

/// <summary>
/// Přihlášky do ročníku: schválit, vrátit, odmítnout, deaktivovat, vyndat.
/// <para>
/// <b>Smí rozhodčí ročníku a pořadatel s právem na celý ročník</b>, ne
/// pořadatel jedné regaty. Přihláška do ročníku platí celý rok a napříč
/// zastávkami, stejně jako kapitánství (<c>KapitanstviEndpoints</c>).
/// Pořadatel jedné regaty schvaluje do poháru jinými dveřmi: když
/// neschválenou loď zapíše na svou regatu (<c>PrihlaskySprava.PrihlasAsync</c>).
/// </para>
/// <para>
/// Kdo je obojí, jedná jako rozhodčí — silnější rolí, ze stejného důvodu
/// jako u přihlášek na regatu.
/// </para>
/// </summary>
public static class PrihlaskyRocnikuEndpoints
{
    public static void MapPrihlaskyRocniku(this IEndpointRouteBuilder app)
    {
        var g = app.MapSpravu("/sprava/serie/{serie}/prihlasky");

        g.MapGet("/", SeznamAsync)
            .Produces<PrihlaskyRocnikuDto>()
            .WithSummary("Vypíše přihlášky ročníku i s frontami k vyřízení")
            .WithDescription(
                "Rozhodčí ročníku nebo pořadatel celého ročníku. Čekající a vrácené " +
                "jsou nahoře a mají počty zvlášť. U každé lodi je, kam ji smí přepnout " +
                "ten, kdo se ptá — pořadateli se nenabízí nic, co naposledy rozhodl rozhodčí.");

        g.MapPut("/{prihlaska:int}/stav", PrepniAsync)
            .Produces<PrihlaskaRocnikuDto>()
            .WithSummary("Přepne loď v ročníku: schválí, vrátí, odmítne, deaktivuje, aktivuje")
            .WithDescription(
                "Rozhodčí ročníku nebo pořadatel celého ročníku. Vrátit a odmítnout jde jen " +
                "s důvodem. Deaktivovaná loď není vidět, nedá se přihlásit na regatu a nepočítá " +
                "se do pořadí — ostatním lodím kategorie se tím přepočítají body i za odjeté " +
                "zastávky, aktivací zpátky zase. Co rozhodl rozhodčí, pořadatel nepřepíše.");

        g.MapDelete("/{prihlaska:int}", VyndejAsync)
            .WithSummary("Vyndá loď z ročníku")
            .WithDescription(
                "Rozhodčí ročníku nebo pořadatel celého ročníku. Jen loď bez výsledků a trestů; " +
                "s nimi je cesta deaktivace. Odejdou i její přihlášky na regaty. Loď sama " +
                "i vazby kapitána zůstávají.");
    }

    /// <summary>
    /// Role, ve které přihlášený jedná, a jeho účet — nebo odpověď, kterou
    /// má endpoint vrátit.
    /// </summary>
    internal static async Task<(int SerieId, PrihlaskyRocniku.Kdo Kdo, Guid Uzivatel, IResult? Odpoved)> RoleAsync(
        string serie, ClaimsPrincipal kdo, Rozsahy rozsahy, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, null, ct) is not { } rozsah)
            return (0, default, default, Results.NotFound());

        var rozhodci = await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct);
        var poradatel = !rozhodci
                        && await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Organizator, rozsah.SerieId), ct);
        if (!rozhodci && !poradatel) return (0, default, default, Results.Forbid());

        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel)
            return (0, default, default, Results.Unauthorized());

        return (rozsah.SerieId,
            rozhodci ? PrihlaskyRocniku.Kdo.Rozhodci : PrihlaskyRocniku.Kdo.Poradatel,
            uzivatel, null);
    }

    private static async Task<IResult> SeznamAsync(
        string serie, ClaimsPrincipal kdo, Rozsahy rozsahy, PrihlaskyRocnikuSprava sprava, CancellationToken ct)
    {
        var (serieId, role, _, odpoved) = await RoleAsync(serie, kdo, rozsahy, ct);
        if (odpoved is not null) return odpoved;

        return Results.Ok(await sprava.SeznamAsync(serieId, role, ct));
    }

    private static async Task<IResult> PrepniAsync(
        string serie, int prihlaska, ZmenaPrihlaskyVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, PrihlaskyRocnikuSprava sprava, CancellationToken ct)
    {
        var (serieId, role, uzivatel, odpoved) = await RoleAsync(serie, kdo, rozsahy, ct);
        if (odpoved is not null) return odpoved;

        var (lod, chyba) = await sprava.PrepniAsync(serieId, prihlaska, vstup, role, uzivatel, ct);
        if (chyba is not null) return Results.BadRequest(new { error = chyba });
        return lod is null ? Results.NotFound() : Results.Ok(lod);
    }

    private static async Task<IResult> VyndejAsync(
        string serie, int prihlaska, ClaimsPrincipal kdo,
        Rozsahy rozsahy, PrihlaskyRocnikuSprava sprava, CancellationToken ct)
    {
        var (serieId, role, uzivatel, odpoved) = await RoleAsync(serie, kdo, rozsahy, ct);
        if (odpoved is not null) return odpoved;

        var (nenalezeno, chyba) = await sprava.VyndejAsync(serieId, prihlaska, role, uzivatel, ct);
        if (nenalezeno) return Results.NotFound();
        return chyba is null ? Results.NoContent() : Results.BadRequest(new { error = chyba });
    }
}
