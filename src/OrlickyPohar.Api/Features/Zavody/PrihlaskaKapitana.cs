using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Sprava;
using System.Security.Claims;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Co se posílá zpátky na web: přihláška přijata, čeká na pořadatele.</summary>
public record PrijataPrihlaskaDto(string Zavod, string Lod, StavUcasti Stav);

/// <summary>Kapitán přihlašuje svou loď na regatu z účtu.</summary>
public record PrihlaskaKapitanaVstup(
    int LodId, string? Posadka = null, string? Poznamka = null, bool Souhlas = false,
    // Kdo bude kormidlovat, jménem a příjmením (konzilium vstup kapitána,
    // ZAVER bod 10). Prázdné = přihlášený sám; u půjčovní lodi povinné.
    // Ve startovní listině
    // a výsledcích regaty stojí kormidelník, v pořadí poháru majitel lodi.
    string? Kormidelnik = null,
    // Počet osob na palubě (ZÁVĚR posádka na regatu, bod 5). Aditivně.
    int? PocetOsob = null,
    // Poznávací znak lodi (PL15). Vyplněný přepíše znak lodi a platí pro
    // tuhle regatu; prázdný = znak, který loď už má. Aditivně.
    string? PoznavaciZnak = null);

/// <summary>
/// Loď přihlášeného (majitel nebo kapitán), jak stojí vůči jedné regatě.
/// <c>ProcNe</c> prázdné znamená, že ji jde přihlásit.
/// </summary>
/// <param name="PocetOsobZMinula">Počet osob z poslední přihlášky lodi, k předvyplnění.</param>
/// <param name="PoznavaciZnak">Poznávací znak lodi (PL15), k předvyplnění.</param>
public record LodKapitanaNaRegatuDto(
    int LodId, string Lod, string? CisloPlachty, StavPrihlasky? Rocnik, StavUcasti? Regata, string? ProcNe,
    int? PocetOsobZMinula = null, string? PoznavaciZnak = null);

/// <summary>
/// <b>Přihláška schváleného kapitána na regatu</b> (`VSTUP-LODI.md`,
/// *Každá další regata — výběr lodi a potvrzení*). Kapitán vybere svou
/// loď, pořadatel nebo rozhodčí ji v seznamu přihlášek jen potvrdí — loď
/// už znají, nic se o ní nevyplňuje znovu.
/// <para>
/// Vzniká týž <see cref="StavUcasti.Pozadavek"/> jako z veřejného
/// formuláře, jen se zapsaným účtem v historii změn. Podle toho ho správa
/// pozná (<see cref="LodNaZastavceDto.ZUctuKapitana"/>).
/// </para>
/// <para>
/// <b>Jediná cesta na regatu z webu</b> (Filip, 5. 12. 2026). Veřejný
/// formulář bez účtu zmizel: byla to zadní dvířka, kterými se zahlásil
/// kdokoliv. Host na jednu regatu se domluví s pořadatelem a ten ho zapíše
/// ve správě (<see cref="PrihlaskySprava.PrihlasAsync"/>).
/// </para>
/// <para>
/// <b>Smí majitel nebo kapitán lodi</b>, a jen loď <b>schválenou do
/// poháru</b>: dokud rozhodčí kapitána neschválil, nesmí nic jiného než
/// vidět, jak jeho přihláška stojí.
/// </para>
/// </summary>
public static class PrihlaskaKapitana
{
    public const int PosadkaNejvic = 400;
    public const int PocetOsobNejvic = 30;
    public const int PoznamkaNejvic = 1000;
    public const string Ceka = "Přihláška na regatu už čeká, až ji pořadatel potvrdí.";
    public const string BezPrava = "K téhle lodi nemáš právo kapitána. Přihlásí ji její majitel nebo kapitán.";

    /// <summary>
    /// Půjčovní loď kapitána nemá, takže kormidelník se za přihlašujícího
    /// ani za půjčovnu nedosadí (konzilium půjčovní lodi, bod 6).
    /// </summary>
    public const string KormidelnikPujcovni =
        "Napiš kormidelníka jménem i příjmením. U lodi z půjčovny stojí ve výsledcích on.";

    public static void MapPrihlaskaKapitana(this IEndpointRouteBuilder app)
    {
        app.MapGet("/ja/serie/{serie}/zavody/{zavod}/prihlaska", LodeAsync)
            .RequireAuthorization()
            .Produces<List<LodKapitanaNaRegatuDto>>()
            .WithTags("Přihlášky")
            .WithSummary("Vypíše lodi přihlášeného a jestli je jde přihlásit na regatu")
            .WithDescription(
                "Lodě, kde je přihlášený majitel nebo kapitán, se stavem v ročníku a na regatě. " +
                "U lodi, kterou přihlásit nejde, je důvod.");

        app.MapGet("/ja/serie/{serie}/zavody/{zavod}/prihlaska/pujcovni", LodeZPujcovnyAsync)
            .RequireAuthorization()
            .Produces<List<LodKapitanaNaRegatuDto>>()
            .WithTags("Přihlášky")
            .WithSummary("Vypíše lodi z půjčovny, které jde přihlásit na regatu")
            .WithDescription(
                "Lodě se značkou půjčovní, schválené do poháru. Přihlásí je kdokoli s účtem, " +
                "kormidelník je povinný a vazba k lodi nevznikne.");

        app.MapPost("/ja/serie/{serie}/zavody/{zavod}/prihlaska", PrihlasAsync)
            .RequireAuthorization()
            .Produces<PrijataPrihlaskaDto>(StatusCodes.Status201Created)
            .WithTags("Přihlášky")
            .WithSummary("Přihlásí loď schváleného kapitána na regatu")
            .WithDescription(
                "Majitel nebo kapitán lodi schválené do poháru. Vzniká požadavek, který pořadatel " +
                "nebo rozhodčí jen potvrdí. Vyžaduje souhlas.");
    }

    private static async Task<IResult> LodeAsync(
        string serie, string zavod, ClaimsPrincipal kdo, Rozsahy rozsahy, AppDbContext db,
        PrihlaskySprava sprava, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatelId) return Results.Unauthorized();
        if (await NajdiAsync(db, serie, zavod, ct) is not { } z) return Results.NotFound();
        return Results.Ok(await sprava.LodeKapitanaAsync(z.Id, uzivatelId, ct));
    }

    private static async Task<IResult> LodeZPujcovnyAsync(
        string serie, string zavod, ClaimsPrincipal kdo, Rozsahy rozsahy, AppDbContext db,
        PrihlaskySprava sprava, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is null) return Results.Unauthorized();
        if (await NajdiAsync(db, serie, zavod, ct) is not { } z) return Results.NotFound();
        return Results.Ok(await sprava.LodeZPujcovnyAsync(z.Id, ct));
    }

    private static async Task<IResult> PrihlasAsync(
        string serie, string zavod, PrihlaskaKapitanaVstup vstup, ClaimsPrincipal kdo, Rozsahy rozsahy,
        AppDbContext db, PrihlaskySprava sprava, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatelId) return Results.Unauthorized();
        if (await NajdiAsync(db, serie, zavod, ct) is not { } z) return Results.NotFound();

        var (ucastId, chyba) = await sprava.ZUctuKapitanaAsync(z.Id, uzivatelId, vstup, ct);
        if (chyba is not null) return Results.BadRequest(new { error = chyba });

        var lod = await db.Ucasti.Where(u => u.Id == ucastId)
            .Select(u => u.Prihlaska!.Lod!.Nazev).FirstAsync(ct);
        return Results.Created(
            $"/serie/{serie}/zavody/{zavod}", new PrijataPrihlaskaDto(z.Nazev, lod, StavUcasti.Pozadavek));
    }

    private record Nalez(int Id, string Nazev);

    // Stejně jako veřejný formulář: nepublikovaný ročník ani zastávka neexistují.
    private static Task<Nalez?> NajdiAsync(AppDbContext db, string serie, string zavod, CancellationToken ct) =>
        db.Zavody
            .Where(z => z.Slug == zavod && z.Publikovano && z.Serie!.Slug == serie && z.Serie.Publikovano)
            .Select(z => new Nalez(z.Id, z.Nazev))
            .FirstOrDefaultAsync(ct);

    /// <summary>Proč loď v tomhle stavu ročníku na regatu přihlásit nejde.</summary>
    public static string? ProcNeRocnik(StavPrihlasky? stav) => stav switch
    {
        null => "Loď v poháru letos není. Nejdřív ji přihlas do poháru.",
        StavPrihlasky.Schvalena => null,
        StavPrihlasky.Ceka => "Loď čeká na schválení do poháru. Až ji rozhodčí schválí, přihlásíš ji tady.",
        StavPrihlasky.KDoplneni => "Přihláška do poháru je vrácená k doplnění. Doplň ji v Mých lodích.",
        StavPrihlasky.Odmitnuta => PrihlaskyRocniku.Odmitnuta,
        _ => "Loď teď v poháru startovat nemůže. Ozvi se rozhodčímu.",
    };
}
