using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using OrlickyPohar.Api.Features.Appka;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Sprava;

namespace OrlickyPohar.Api.Features.Upozorneni;

/// <summary>Co appka posílá při registraci k odběru.</summary>
public record ZarizeniVstup(
    string? Token,
    PlatformaZarizeni Platforma = PlatformaZarizeni.Android,
    IReadOnlyList<string>? Odbery = null);

public static class UpozorneniEndpoints
{
    public static void MapUpozorneni(this IEndpointRouteBuilder app)
    {
        // <b>Bez přihlášení, schválně</b> (plán, *Dvě úrovně upozornění*):
        // veřejná upozornění — výsledky, článek, termín — nesmějí vyžadovat
        // účet. Divák ani fanoušek nemá kvůli termínu závodu nic zakládat.
        // Účastnická upozornění přijdou zvlášť a ta účet potřebují, protože
        // se musí vědět, které zařízení patří které lodi.
        app.MapPut("/zarizeni", ZapisAsync)
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status429TooManyRequests)
            .WithTags("Upozornění")
            .WithSummary("Zapíše zařízení k odběru upozornění")
            .WithDescription(
                "Bez přihlášení. Appka volá, když se změní token nebo odběry, a jednou po "
                + "každé nové verzi appky (kvůli hlavičce X-Appka-Verze); druhý zápis téhož "
                + "tokenu jen přepíše odběry. Odběr má tvar `serie:{slug}` nebo `zavod:{slug}`. "
                + "S klíčem účtu (X-Klic-Uctu) nebo tokenem se zařízení přiřadí účtu a dostává "
                + "i zprávy jen pro něj (přihlášky jeho lodí); registrace bez nich přiřazení zruší. "
                + "S klíčem lodi (X-Klic-Lodi, druhý slot X-Klic-Lodi-Regata) dostává zprávy regat, "
                + "na které ta loď jede, i bez účtu; registrace bez klíče tu vazbu zruší.");
    }

    private static readonly Pozadavek SpravceWebu = new(Role.Spravce, null);

    public static void MapStavPosty(this IEndpointRouteBuilder app)
    {
        app.MapGet("/sprava/posta", StavPostyAsync)
            .RequireAuthorization()
            .WithTags("Správa")
            .Produces<PostaStavDto>()
            .WithSummary("Vrátí, kolik e-mailů čeká ve frontě a kdy jede další dávka")
            .WithDescription(
                "Vyžaduje roli správce celého webu. E-maily odcházejí po dávkách (davka za "
                + "oknoMinut), aby se vešly pod strop spojení na poštovní server; "
                + "dalsiDavkaV je prázdné, když se dá posílat hned nebo nic nečeká.");
    }

    private static async Task<IResult> StavPostyAsync(
        System.Security.Claims.ClaimsPrincipal kdo, Rozsahy rozsahy, UpozorneniSprava sprava,
        Posta posta, CancellationToken ct)
    {
        if (!await rozsahy.SmiAsync(kdo, SpravceWebu, ct))
            return Results.Json(new { error = "Poštu vidí jen správce celého webu." },
                statusCode: StatusCodes.Status403Forbidden);
        return Results.Ok(await sprava.StavPostyAsync(posta.Zapnuto, ct));
    }

    private static async Task<IResult> ZapisAsync(
        ZarizeniVstup vstup, HttpContext ctx, UpozorneniSprava sprava, Rozsahy rozsahy,
        Klice.KliceSprava klice, Data.AppDbContext db, TimeProvider cas, CancellationToken ct)
    {
        if (!await LimitZarizeni.PustAsync(db, LimitZarizeni.Ip(ctx), cas.GetUtcNow(), ct))
            return Results.Json(new { error = "Příliš mnoho registrací z jedné adresy, zkus to za hodinu." },
                statusCode: StatusCodes.Status429TooManyRequests);

        // <b>Klíč lodi jako identita k regatě</b> (ZA5): telefon posádky bez
        // účtu. Neplatný klíč nic neshodí, jen se vazba nezapíše — stejně
        // jako u klíče účtu. Odepnutý projde (ProSebe): připnutím se zase
        // rozjede, aniž by se appka musela registrovat znovu.
        var staly = await klice.ProSebeAsync(ctx.Request.Headers[Klice.KliceSprava.Hlavicka].ToString(), ct);
        var naRegatu = await klice.ProSebeAsync(
            ctx.Request.Headers[Klice.KliceSprava.HlavickaNaRegatu].ToString(), ct);
        var chyba = await sprava.ZapisZarizeniAsync(
            vstup.Token, vstup.Platforma, vstup.Odbery ?? [], ct, VerzeAppky.Z(ctx),
            await UcetAsync(ctx, rozsahy, ct), staly?.Id, naRegatu?.Id);

        return chyba is null ? Results.NoContent() : Results.BadRequest(new { error = chyba });
    }

    /// <summary>
    /// Čí je telefon, nebo <c>null</c>. Endpoint je veřejný, takže se
    /// identita nevyžaduje — jen se zkusí obě schémata, stejně jako je zkouší
    /// výchozí politika: klíč účtu napřed (má v appce přednost), pak token.
    /// <b>Neplatný klíč nic neshodí</b>: registrace k veřejným odběrům projde
    /// a účet se od zařízení odpojí.
    /// </summary>
    private static async Task<Guid?> UcetAsync(
        HttpContext ctx, Rozsahy rozsahy, CancellationToken ct)
    {
        // <b>Ze služeb požadavku, ne jako parametr endpointu</b>: bez
        // nastaveného přihlášení se poskytovatel schémat neregistruje
        // a minimal API by pak při startu nevědělo, odkud parametr vzít
        // (10. 12. 2026, PR CI „Nastartuje se API image doopravdy?“).
        if (ctx.RequestServices.GetService<IAuthenticationSchemeProvider>() is not { } schemata)
            return null;
        foreach (var schema in new[] { Klice.KlicUctuHandler.Schema, JwtBearerDefaults.AuthenticationScheme })
        {
            // Bez nastaveného poskytovatele identity schémata neexistují.
            if (await schemata.GetSchemeAsync(schema) is null) continue;
            var vysledek = await ctx.AuthenticateAsync(schema);
            if (vysledek.Succeeded && await rozsahy.UzivatelIdAsync(vysledek.Principal, ct) is { } id)
                return id;
        }
        return null;
    }
}
