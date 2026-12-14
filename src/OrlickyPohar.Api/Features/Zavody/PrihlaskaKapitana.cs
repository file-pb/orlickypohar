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
    string? PoznavaciZnak = null,
    // ── Jednotná přihláška PL1 (API-2, 15. 12. 2026). Vše aditivně: bez
    // `Druh` jede přihláška jako dřív. ──
    /// <summary>Druh lodi (PL1-2). Vyplněný zapíná jednotnou přihlášku.</summary>
    DruhLodiNaRegatu? Druh = null,
    /// <summary>Nová loď (PL1-7); <c>LodId</c> je pak 0.</summary>
    NovaLodNaRegatuVstup? NovaLod = null,
    /// <summary>Kategorie v ročníku: u nové lodi a lodi, která letos v poháru ještě není.</summary>
    string? Kategorie = null,
    /// <summary>Proč loď přihlašuje někdo jiný než její kapitán v poháru (PL1-8).</summary>
    DuvodZmenyKapitana? ZmenaKapitana = null,
    /// <summary>
    /// Kdo z lidí lodi jede (klíče řádků z <c>GET /ja/lode/{lod}/posadka</c>).
    /// Nahrazuje textovou <c>Posadka</c>; přihlašující jede vždy.
    /// </summary>
    IReadOnlyList<string>? Jedou = null,
    /// <summary>„Kapitán je někdo jiný“: klíč řádku člověka s účtem; prázdné = přihlašující.</summary>
    string? Kapitan = null,
    /// <summary>Číslo plachty z „Změnit údaje lodi“; prázdný řetězec plachtu smaže.</summary>
    string? CisloPlachty = null);

/// <summary>Podaná přihláška lodi na regatu, k předvyplnění úpravy (PL4-2).</summary>
/// <param name="Kapitan">Klíč řádku kapitána na regatu (<c>u:{účet}</c>), jako v posádce lodi.</param>
/// <param name="SmiUpravit">Úprava jde poslat (<c>PUT</c>).</param>
public record PodanaPrihlaskaDto(
    StavUcasti Stav, DruhLodiNaRegatu? Druh, DuvodZmenyKapitana? ZmenaKapitana, int? PocetOsob,
    string? Poznamka, string? PoznavaciZnak, string? Kapitan, bool SmiUpravit);

/// <summary>
/// Loď přihlášeného (majitel nebo kapitán), jak stojí vůči jedné regatě.
/// <c>ProcNe</c> prázdné znamená, že ji jde přihlásit.
/// </summary>
/// <param name="PocetOsobZMinula">Počet osob z poslední přihlášky lodi, k předvyplnění.</param>
/// <param name="PoznavaciZnak">Poznávací znak lodi (PL15), k předvyplnění.</param>
public record LodKapitanaNaRegatuDto(
    int LodId, string Lod, string? CisloPlachty, StavPrihlasky? Rocnik, StavUcasti? Regata, string? ProcNe,
    int? PocetOsobZMinula = null, string? PoznavaciZnak = null,
    // Jednotná přihláška (PL1, aditivně):
    string? Kategorie = null,
    string? ProcNeJednotne = null,
    PodanaPrihlaskaDto? Podana = null,
    bool VedeJiny = false,
    // PL11-1: kapitán z minulé regaty lodi (klíč `u:…` jako u posádky),
    // ať ho formulář předvyplní, když loď na tuhle regatu ještě podaná není.
    string? KapitanZMinula = null);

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

        app.MapPut("/ja/serie/{serie}/zavody/{zavod}/prihlaska", UpravAsync)
            .RequireAuthorization()
            .Produces<PrijataPrihlaskaDto>()
            .Produces<ShodaLodiDto>(StatusCodes.Status409Conflict)
            .WithTags("Přihlášky")
            .WithSummary("Upraví podanou přihlášku na regatu")
            .WithDescription(
                "Tělo jako u odeslání. Čekající a vrácená jde znovu rozhodčímu; schválená zůstává " +
                "schválená, dokud se nemění loď (plachta, kategorie) ani kapitán — pak se vrátí rozhodčímu.");

        app.MapPost("/ja/serie/{serie}/zavody/{zavod}/prihlaska", PrihlasAsync)
            .RequireAuthorization()
            .Produces<PrijataPrihlaskaDto>(StatusCodes.Status201Created)
            .Produces<ShodaLodiDto>(StatusCodes.Status409Conflict)
            .WithTags("Přihlášky")
            .WithSummary("Přihlásí loď schváleného kapitána na regatu")
            .WithDescription(
                "Majitel nebo kapitán lodi schválené do poháru. Vzniká požadavek, který pořadatel " +
                "nebo rozhodčí jen potvrdí. Vyžaduje souhlas. S `druh` je to jednotná přihláška " +
                "(PL1): i loď, která v poháru letos není, nová loď (`lodId` 0 a `novaLod`), posádka " +
                "přepínači (`jedou`). Shoda jména nové lodi, nebo loď, kterou vede jiný kapitán, " +
                "vrátí 409 s nalezenou lodí.");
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

    private static async Task<IResult> UpravAsync(
        string serie, string zavod, PrihlaskaKapitanaVstup vstup, ClaimsPrincipal kdo, Rozsahy rozsahy,
        AppDbContext db, JednotnaPrihlaska jednotna, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatelId) return Results.Unauthorized();
        if (await NajdiAsync(db, serie, zavod, ct) is not { } z) return Results.NotFound();
        var v = await jednotna.PodejAsync(z.Id, uzivatelId, vstup with { Druh = vstup.Druh ?? DruhLodiNaRegatu.Vlastni },
            uprava: true, ct);
        return await OdpovedAsync(v, db, serie, zavod, z, vytvoreno: false, ct);
    }

    private static async Task<IResult> OdpovedAsync(
        JednotnaPrihlaska.Vysledek v, AppDbContext db, string serie, string zavod, Nalez z, bool vytvoreno,
        CancellationToken ct)
    {
        if (v.Shoda is not null) return Results.Conflict(v.Shoda);
        if (v.Chyba is not null) return Results.BadRequest(new { error = v.Chyba });
        var u = await db.Ucasti.Where(u => u.Id == v.UcastId)
            .Select(u => new { Lod = u.Prihlaska!.Lod!.Nazev, u.Stav }).FirstAsync(ct);
        var dto = new PrijataPrihlaskaDto(z.Nazev, u.Lod, u.Stav);
        return vytvoreno ? Results.Created($"/serie/{serie}/zavody/{zavod}", dto) : Results.Ok(dto);
    }

    private static async Task<IResult> PrihlasAsync(
        string serie, string zavod, PrihlaskaKapitanaVstup vstup, ClaimsPrincipal kdo, Rozsahy rozsahy,
        AppDbContext db, PrihlaskySprava sprava, JednotnaPrihlaska jednotna, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatelId) return Results.Unauthorized();
        if (await NajdiAsync(db, serie, zavod, ct) is not { } z) return Results.NotFound();

        if (vstup.Druh is not null)
            return await OdpovedAsync(await jednotna.PodejAsync(z.Id, uzivatelId, vstup, uprava: false, ct),
                db, serie, zavod, z, vytvoreno: true, ct);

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
