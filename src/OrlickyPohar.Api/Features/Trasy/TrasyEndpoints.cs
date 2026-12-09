using System.Text.Json;
using Microsoft.AspNetCore.Http.HttpResults;
using OrlickyPohar.Api.Features.Klice;

namespace OrlickyPohar.Api.Features.Trasy;

/// <summary>
/// Nahrávání tras z telefonu na palubě.
/// <para>
/// <b>Prokazuje se mobilním klíčem, ne přihlášením.</b> Trasa patří lodi,
/// ne člověku, a nahrávání jde touhle cestou vždycky — ať telefon drží
/// kapitán nebo posádka. Dvě různé cesty k témuž by znamenaly dvě místa,
/// kde se dá udělat chyba v bezpečnosti.
/// </para>
/// <para>
/// <b>Veřejné čtení tu není a nebude v pilotu.</b> Kdo trasy vidí, je
/// rozhodnutí rozhodčího — stejně jako u bójí a u živých poloh.
/// </para>
/// </summary>
public static class TrasyEndpoints
{
    /// <summary>Hlavička, ve které telefon posílá svůj klíč.</summary>
    public const string HlavickaKlice = KliceSprava.Hlavicka;

    public static void MapTrasy(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/trasy").WithTags("Trasy");

        g.MapGet("/", MojeAsync)
            .Produces<List<TrasaDto>>()
            .Produces<ChybaTrasy>(StatusCodes.Status401Unauthorized)
            .WithSummary("Vypíše trasy nahrané tímhle telefonem")
            .WithDescription("Včetně rozdělaných — podle `dokoncena` se pozná, co se ještě doposílá.");

        g.MapPost("/", ZalozAsync)
            .Produces<TrasaDto>()
            .Produces<ChybaTrasy>(StatusCodes.Status401Unauthorized)
            .Produces<ChybaTrasy>(StatusCodes.Status409Conflict)
            .WithSummary("Založí trasu, nebo vrátí tu existující")
            .WithDescription(
                "Idempotentní podle `lokalniId`, které si vyrábí telefon. Opakované " +
                "volání druhou trasu nezaloží — na vodě signál padá a nahrání se " +
                "bude opakovat. **Bez běžícího okna regaty trasa nevznikne** a vrací " +
                "se 409: záznam smí běžet jen od rozpravy do uzavření závodního dne " +
                "a jen lodi, která je v té regatě přihlášená. Doposílat do už " +
                "založené trasy jde i potom. Proč se odmítlo, říká `duvod` " +
                "(viz `ChybaTrasy`).");

        g.MapPost("/{lokalniId}/body", PridejAsync)
            // Tělo se v dokumentu pojmenuje ručně, protože handler ho bere
            // jako `JsonElement` — viz komentář u `PridejAsync`.
            .Accepts<List<BodVstup>>("application/json")
            .Produces<DavkaDto>()
            .Produces<ChybaTrasy>(StatusCodes.Status401Unauthorized)
            .WithSummary("Přijme dávku bodů")
            .WithDescription(
                "Idempotentní podle pořadového čísla bodu v telefonu: body, které " +
                "už došly, se přeskočí a započítají jako `preskoceno`.");

        g.MapPost("/{lokalniId}/dokonceno", DokonciAsync)
            .Produces<TrasaDto>()
            .Produces<ChybaTrasy>(StatusCodes.Status401Unauthorized)
            .WithSummary("Uzavře nahrávání trasy")
            .WithDescription("Do té doby je trasa rozdělaná a smí se do ní doposílat.");
    }

    /// <summary>
    /// Najde klíč podle hlavičky. `null` u chybějícího, neznámého,
    /// odepnutého i odebraného klíče.
    /// </summary>
    private static Task<KlicLodi?> KlicAsync(
        HttpContext ctx, KliceSprava klice, CancellationToken ct) =>
        klice.ZHlavickyAsync(ctx, ct);

    /// <summary>
    /// <b>401 s důvodem.</b> Rozlišuje se jen odepnutý klíč
    /// (<c>vysilani-vypnute</c>) — to se jeho držitel dozví i jinudy, viz
    /// <see cref="KliceSprava.OdepnutyAsync"/>. Chybějící, neznámý
    /// a odebraný klíč dopadnou stejně (<c>klic-neplatny</c>), aby se
    /// z odpovědi nedalo vyčíst, který klíč kdy existoval.
    /// </summary>
    private static async Task<JsonHttpResult<ChybaTrasy>> NeplatiAsync(
        HttpContext ctx, KliceSprava klice, CancellationToken ct) =>
        TypedResults.Json(
            DuvodOdmitnutiTrasy.Dto(await klice.OdepnutyAsync(ctx, ct)
                ? DuvodOdmitnutiTrasy.VysilaniVypnute
                : DuvodOdmitnutiTrasy.KlicNeplatny),
            statusCode: StatusCodes.Status401Unauthorized);

    private static async Task<Results<Ok<List<TrasaDto>>, JsonHttpResult<ChybaTrasy>>> MojeAsync(
        HttpContext ctx, KliceSprava klice, TrasySprava sprava, CancellationToken ct)
    {
        if (await KlicAsync(ctx, klice, ct) is not { } klic) return await NeplatiAsync(ctx, klice, ct);
        return TypedResults.Ok(await sprava.MojeAsync(klic, ct));
    }

    private static async Task<Results<Ok<TrasaDto>, JsonHttpResult<ChybaTrasy>, ValidationProblem,
            Conflict<ChybaTrasy>>>
        ZalozAsync(
            ZalozTrasuVstup vstup, HttpContext ctx, KliceSprava klice, TrasySprava sprava,
            CancellationToken ct)
    {
        if (await KlicAsync(ctx, klice, ct) is not { } klic) return await NeplatiAsync(ctx, klice, ct);

        if (string.IsNullOrWhiteSpace(vstup.LokalniId))
            return TypedResults.ValidationProblem(new Dictionary<string, string[]>
            {
                ["lokalniId"] = ["Identifikátor trasy z telefonu chybí."],
            });

        // Jméno lodi je povinné schválně: přejímací podmínka č. 6 je
        // „telefon přiřazený ke špatné lodi" a potvrzení jména při startu
        // záznamu je to nejmenší, co ji pokrývá. Klíč sice loď zná, ale
        // rozejití obou hodnot je právě ta chyba, kterou chceme vidět.
        if (string.IsNullOrWhiteSpace(vstup.Lod))
            return TypedResults.ValidationProblem(new Dictionary<string, string[]>
            {
                ["lod"] = ["Jméno lodi chybí."],
            });

        var (trasa, duvod) = await sprava.ZalozAsync(klic, vstup, ct);
        return trasa is null
            ? TypedResults.Conflict(DuvodOdmitnutiTrasy.Dto(duvod!))
            : TypedResults.Ok(trasa);
    }

    /// <summary>
    /// <b>Tělo bere jako <c>JsonElement</c> schválně.</b> U parametru typu
    /// <c>List&lt;BodVstup&gt;</c> odmítne špatný tvar rovnou model binding,
    /// tedy <b>dřív než se ověří klíč</b>, a endpoint pak i bez klíče
    /// odpoví 400 místo 401 — prozradí tím, že existuje a jaký tvar čeká.
    /// Chytil to test <c>OchranaZapisuTests</c>, protože měří skutečný
    /// výsledek, ne metadata. Tvar se proto kontroluje až tady, za
    /// autorizací.
    /// </summary>
    private static async Task<Results<Ok<DavkaDto>, NotFound<ChybaTrasy>, JsonHttpResult<ChybaTrasy>,
            ValidationProblem>>
        PridejAsync(
            string lokalniId, JsonElement? telo, HttpContext ctx, KliceSprava klice,
            TrasySprava sprava, CancellationToken ct)
    {
        if (await KlicAsync(ctx, klice, ct) is not { } klic) return await NeplatiAsync(ctx, klice, ct);

        var body = Body(telo);
        if (body is null)
            return TypedResults.ValidationProblem(new Dictionary<string, string[]>
            {
                [""] = ["Čekal se seznam bodů."],
            });

        return await sprava.PridejAsync(klic, lokalniId, body, ct) is { } davka
            ? TypedResults.Ok(davka)
            : TypedResults.NotFound(DuvodOdmitnutiTrasy.Dto(DuvodOdmitnutiTrasy.TrasaNeznama));
    }

    private static async Task<Results<Ok<TrasaDto>, NotFound<ChybaTrasy>, JsonHttpResult<ChybaTrasy>>>
        DokonciAsync(
            string lokalniId, DokonceniVstup? vstup, HttpContext ctx, KliceSprava klice,
            TrasySprava sprava, CancellationToken ct)
    {
        if (await KlicAsync(ctx, klice, ct) is not { } klic) return await NeplatiAsync(ctx, klice, ct);

        return await sprava.DokonciAsync(klic, lokalniId, vstup?.Konec, ct) is { } trasa
            ? TypedResults.Ok(trasa)
            : TypedResults.NotFound(DuvodOdmitnutiTrasy.Dto(DuvodOdmitnutiTrasy.TrasaNeznama));
    }

    /// <summary>Převede tělo na dávku. `null` u jiného tvaru než seznamu.</summary>
    private static List<BodVstup>? Body(JsonElement? telo)
    {
        if (telo is not { ValueKind: JsonValueKind.Array } pole) return null;
        try
        {
            return pole.Deserialize<List<BodVstup>>(JsonSerializerOptions.Web);
        }
        catch (JsonException)
        {
            return null;
        }
    }
}

/// <summary>Kdy posádka záznam ukončila. Nepovinné — server si vystačí s tím, co má.</summary>
public record DokonceniVstup(DateTimeOffset? Konec);

/// <summary>
/// Proč server trasu nebo dávku odmítl. <c>Error</c> je věta pro člověka,
/// <c>Duvod</c> strojový důvod z <see cref="DuvodOdmitnutiTrasy"/> — podle
/// něj telefon pozná, jestli má zkoušet dál, nebo počkat na změnu.
/// <c>Duvod</c> přibyl 9. 12. 2026 (krok 2a posádky na regatu); starší
/// server ho neposílá a appka se pak chová jako dřív.
/// </summary>
public record ChybaTrasy(string Error, string Duvod);

/// <summary>
/// Hodnoty <see cref="ChybaTrasy.Duvod"/>. <b>Žádné nové odmítnutí</b> —
/// jen jména pro ta, která server dělal už předtím (podmínka 3-ux
/// v <c>docs/konzilium/posadka-na-regatu/ZAVER.md</c>).
/// </summary>
public static class DuvodOdmitnutiTrasy
{
    /// <summary>401: klíč chybí, neexistuje, nebo ho na lodi odebrali.</summary>
    public const string KlicNeplatny = "klic-neplatny";

    /// <summary>401: klíč platí, ale je odepnutý ze sledování.</summary>
    public const string VysilaniVypnute = "vysilani-vypnute";

    /// <summary>409: loď ten den podle přihlášek nikde nezávodí.</summary>
    public const string LodDnesNejede = "lod-dnes-nejede";

    /// <summary>409: loď dnes jede, ale okno regaty neběží — před rozpravou, nebo po konci dne.</summary>
    public const string MimoOkno = "mimo-okno";

    /// <summary>404: tenhle klíč takovou trasu nezaložil.</summary>
    public const string TrasaNeznama = "trasa-neznama";

    public static ChybaTrasy Dto(string duvod) => new(duvod switch
    {
        KlicNeplatny => "Klíč k lodi neplatí. Řekni si o nový QR pro telefon.",
        VysilaniVypnute => "Vysílání polohy je vypnuté.",
        LodDnesNejede => "Loď dnes podle přihlášek nejede.",
        TrasaNeznama => "Takovou trasu tenhle telefon nezaložil.",
        _ => TrasySprava.MimoOkno,
    }, duvod);
}
