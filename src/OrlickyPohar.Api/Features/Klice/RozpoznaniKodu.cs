using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;

namespace OrlickyPohar.Api.Features.Klice;

/// <summary>Kód, o kterém má server říct, kam patří.</summary>
public record RozpoznaniKoduVstup(string? Kod);

/// <summary>
/// Kam kód patří: <c>ucet</c> (napojení telefonu na účet, <c>/klice/napojit</c>),
/// <c>pozvanka</c> (klíč k lodi, <c>/klice/nahled</c> a <c>/klice/uplatnit</c>),
/// nebo <c>posadka</c> (kód do posádky; zadává se na webu v <c>/pripojeni</c>).
/// </summary>
public record RozpoznaniKoduDto(string Druh);

/// <summary>
/// <b>Jeden vstup pro všechny druhy kódu</b> (konzilium nad rozcestníkem
/// appky, 9. 12. 2026, ZAVER.md B-2). Obrazovka za *Přihlásit* dostane
/// cokoliv, co člověk opsal, a musí to poslat, kam to patří. Abeceda je
/// u všech tří stejná (<see cref="Kody.Abeceda"/>), takže appka sama
/// pozná nejvýš délku: kód k účtu má osm znaků, krátká pozvánka k lodi
/// i kód do posádky šest. Ty dva rozliší až vyhledání — proto server.
/// <para>
/// <b>Nic nespotřebuje.</b> Pozvánka se uplatní až po souhlasu: appka ji
/// předá *Klíči k lodi*, ten zavolá náhled a před přepsáním stálého klíče
/// se zeptá (<c>dialog-klice.ts</c>). Kód do posádky se v appce neuplatňuje
/// vůbec (ZAVER posadky-ergonomie, bod 2 α1).
/// </para>
/// <para>
/// <b>Vyhledání jde přes tentýž limit pokusů</b> jako krátký kód pozvánky
/// (<see cref="LimitKratkehoKodu"/>). Bez toho by se tudy dalo hádat
/// pozvánky i kódy do posádky mimo limit. Osmiznakový kód k účtu se tu
/// nehledá a do limitu se nepočítá — rozhodne o něm napojení.
/// </para>
/// </summary>
public static class RozpoznaniKodu
{
    public const string Ucet = "ucet";
    public const string Pozvanka = "pozvanka";
    public const string Posadka = "posadka";

    public static void MapRozpoznaniKodu(this IEndpointRouteBuilder app)
    {
        app.MapPost("/klice/rozpoznat", RozpoznejAsync)
            .WithTags("Klíče")
            .Produces<RozpoznaniKoduDto>()
            .Produces<NeplatnaPozvankaDto>(StatusCodes.Status400BadRequest)
            .Produces<NeplatnaPozvankaDto>(StatusCodes.Status429TooManyRequests)
            .WithSummary("Řekne, jestli je kód k účtu, pozvánka k lodi, nebo kód do posádky")
            .WithDescription(
                "Bez přihlášení a nic nespotřebuje. `druh` je `ucet`, `pozvanka`, nebo " +
                "`posadka`. Šestiznakový kód se hledá a počítá do limitu pokusů krátkého " +
                "kódu (429 s důvodem `limit`); neznámý vrací 400 s důvodem `neplatna`.");
    }

    /// <summary>
    /// Druh podle tvaru, nebo <c>null</c>, když o něm musí rozhodnout
    /// vyhledání (šest znaků) či tvar nesedí vůbec.
    /// </summary>
    public static string? PodleTvaru(string? kod)
    {
        // Dlouhé tajemství z QR je jen u pozvánky; napojení účtu i kód do
        // posádky mají v QR adresu s krátkým kódem.
        if (!KliceSprava.JeKratkyKod(kod)) return Pozvanka;
        return Kody.Uprav(kod).Length == KliceUctuSprava.KodDelka ? Ucet : null;
    }

    private static async Task<IResult> RozpoznejAsync(
        RozpoznaniKoduVstup vstup, HttpContext ctx, KliceSprava klice, AppDbContext db,
        TimeProvider cas, CancellationToken ct)
    {
        if (PodleTvaru(vstup.Kod) is { } druh) return Results.Ok(new RozpoznaniKoduDto(druh));

        var upraveny = Kody.Uprav(vstup.Kod);
        if (upraveny.Length != Kody.Delka) return Results.BadRequest(Neznamy);

        if (!await LimitKratkehoKodu.PustAsync(db, LimitKratkehoKodu.Ip(ctx), cas.GetUtcNow(), ct))
            return Results.Json(DuvodPozvanky.Dto(DuvodPozvanky.Limit), statusCode: StatusCodes.Status429TooManyRequests);

        // <b>I použitá nebo propadlá pozvánka je pozvánka.</b> *Klíč k lodi*
        // pak řekne pravdivý důvod („už ji použil jiný telefon"), místo
        // aby tahle obrazovka tvrdila, že kód nezná.
        var (pozvanka, _) = await klice.NajdiPozvankuAsync(upraveny, ct);
        if (pozvanka is not null) return Results.Ok(new RozpoznaniKoduDto(Pozvanka));

        // Totéž u kódu do posádky: propadlý řekne web, kam patří.
        if (await db.PripojovaciKody.AnyAsync(k => k.Kod == upraveny, ct))
            return Results.Ok(new RozpoznaniKoduDto(Posadka));

        return Results.BadRequest(Neznamy);
    }

    private static readonly NeplatnaPozvankaDto Neznamy = new(
        "Takový kód neznáme. Kód z webu má osm znaků, pozvánka od kapitána i kód do posádky šest.",
        DuvodPozvanky.Neplatna);
}
