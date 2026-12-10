using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using OrlickyPohar.Api.Features.Appka;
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
            .WithTags("Upozornění")
            .WithSummary("Zapíše zařízení k odběru upozornění")
            .WithDescription(
                "Bez přihlášení. Appka volá, když se změní token nebo odběry, a jednou po "
                + "každé nové verzi appky (kvůli hlavičce X-Appka-Verze); druhý zápis téhož "
                + "tokenu jen přepíše odběry. Odběr má tvar `serie:{slug}` nebo `zavod:{slug}`. "
                + "S klíčem účtu (X-Klic-Uctu) nebo tokenem se zařízení přiřadí účtu a dostává "
                + "i zprávy jen pro něj (přihlášky jeho lodí); registrace bez nich přiřazení zruší.");
    }

    private static async Task<IResult> ZapisAsync(
        ZarizeniVstup vstup, HttpContext ctx, UpozorneniSprava sprava, Rozsahy rozsahy,
        CancellationToken ct)
    {
        var chyba = await sprava.ZapisZarizeniAsync(
            vstup.Token, vstup.Platforma, vstup.Odbery ?? [], ct, VerzeAppky.Z(ctx),
            await UcetAsync(ctx, rozsahy, ct));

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
