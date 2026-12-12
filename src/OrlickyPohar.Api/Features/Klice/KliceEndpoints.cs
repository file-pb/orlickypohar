using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Http.HttpResults;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Appka;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Sprava;

namespace OrlickyPohar.Api.Features.Klice;

/// <summary>Jméno člena posádky, jak ho zadává kapitán. Víc o něm vědět nepotřebujeme.</summary>
/// <param name="ZavodId">
/// Regata, na kterou má QR dát <b>klíč na regatu</b> (konzilium posádky na
/// regatu, ZÁVĚR bod 2). Prázdné znamená stálý klíč, jako dřív.
/// </param>
public record PozvaniVstup(string? Jmeno, int? ZavodId = null);

/// <summary>
/// Kód, který telefon mění za klíč: dlouhé tajemství z QR, nebo krátký kód
/// k opsání (šest znaků, mezery a pomlčky nevadí).
/// </summary>
public record UplatneniVstup(string Kod);

/// <summary>Kód pozvánky, na kterou se telefon jen dívá: tajemství z QR nebo krátký kód.</summary>
public record NahledPozvankyVstup(string? Kod);

/// <summary>
/// Mobilní klíče k lodi.
/// <para>
/// <b>Kapitán ručí za identitu.</b> Systém neověřuje, kdo člen posádky je —
/// stačí, že mu kapitán dal QR. Od posádky se tím nechce nic: ani mail, ani
/// heslo, nanejvýš jméno, aby se vědělo, kdo je kdo.
/// </para>
/// <para>
/// <b>Uplatnění pozvánky je jediný endpoint bez přihlášení</b>, a musí být:
/// kdyby ho vyžadovalo, posádka by účet potřebovala a celý smysl QR by padl.
/// Chrání ho to, že pozvánka je jednorázová a krátkodobá. Totéž platí pro
/// náhled pozvánky, který nic nespotřebuje; krátký kód i náhled navíc hlídá
/// <see cref="LimitKratkehoKodu"/>.
/// </para>
/// </summary>
public static class KliceEndpoints
{
    public static void MapKlice(this IEndpointRouteBuilder app)
    {
        // <b>Jeden endpoint pro QR i krátký kód</b>, ne dva: appka má jednu
        // čtečku a jedno pole (konzilium posádky, ZAVER bod 2) a obojí je
        // tatáž pozvánka. Starý klient posílá dlouhé tajemství do téhož pole
        // a dostane totéž co dřív; status 400 se nemění, přibyl jen důvod.
        app.MapPost("/klice/uplatnit", UplatniAsync)
            .WithTags("Klíče")
            .Produces<UplatneniDto>()
            .Produces<NeplatnaPozvankaDto>(StatusCodes.Status400BadRequest)
            .Produces<NeplatnaPozvankaDto>(StatusCodes.Status429TooManyRequests)
            .WithSummary("Vymění pozvánku z QR nebo krátký kód za mobilní klíč k lodi")
            .WithDescription(
                "Bez přihlášení — to je celý smysl. Pozvánka je jednorázová a platí " +
                "48 hodin. `kod` je dlouhé tajemství z QR, nebo šestiznakový krátký " +
                "kód. Neprošlá pozvánka vrací 400 s důvodem `pouzita`, `vyprsela`, " +
                "nebo `neplatna`. Krátký kód hlídá limit pokusů na adresu i celkem; " +
                "po vyčerpání 429 s důvodem `limit`. Dlouhé tajemství se nepočítá.");

        app.MapPost("/klice/nahled", NahledAsync)
            .WithTags("Klíče")
            .Produces<NahledPozvankyDto>()
            .Produces<NeplatnaPozvankaDto>(StatusCodes.Status400BadRequest)
            .Produces<NeplatnaPozvankaDto>(StatusCodes.Status429TooManyRequests)
            .WithSummary("Řekne, za jakou loď by pozvánka telefon napojila, a nic nespotřebuje")
            .WithDescription(
                "Bez přihlášení, jako uplatnění. Pro dialog „Posílat za loď B?“ před " +
                "přepsáním stálého klíče. `kod` je tajemství z QR nebo krátký kód; " +
                "v těle, ne v adrese, protože je to přístupový údaj. Každý náhled se " +
                "počítá do limitu pokusů krátkého kódu.");

        // <b>Vlastní sledování si telefon řídí sám</b>, a taky bez
        // přihlášení: plán žádá, aby si ten, kdo odjíždí, vypnul záznam sám
        // a nebyl odkázaný na to, že na něj kapitán nezapomene. Držitel
        // klíče účet nemá, takže jinou cestu než klíč nemá k dispozici.
        app.MapGet("/klice/sledovani", StavSledovaniAsync)
            .WithTags("Klíče")
            .Produces<SledovaniDto>()
            .Produces(StatusCodes.Status401Unauthorized)
            .WithSummary("Řekne telefonu, jestli se z něj zaznamenává")
            .WithDescription(
                "Prokazuje se klíčem k lodi. Odpovídá i odepnutému klíči — jinak by " +
                "se telefon nedozvěděl, proč neposílá. Odebraný klíč nepozná od " +
                "neexistujícího.");

        app.MapPost("/klice/sledovani", SledujSeAsync)
            .WithTags("Klíče")
            .Produces<SledovaniDto>()
            .Produces(StatusCodes.Status401Unauthorized)
            .WithSummary("Držitel klíče se odepne ze sledování, nebo se zase připne")
            .WithDescription(
                "Prokazuje se klíčem k lodi, ne účtem. Je to tatáž změna, jakou dělá " +
                "kapitán ve výpisu klíčů — *„tuhle regatu nejedu“* —, jen o ni říká " +
                "telefon sám. **Odebrat se sám nemůže**: to je zásah do posádky a " +
                "zůstává kapitánovi.");

        // <b>Hlášení telefonu</b> (R3). Taky bez přihlášení a taky klíčem:
        // hlásí se úloha na pozadí, která žádný účet nemá a nemá ani
        // obrazovku, kde by se kdo přihlašoval.
        app.MapPost("/klice/hlaseni", HlasSeAsync)
            .WithTags("Klíče")
            .Produces<HlaseniDto>()
            .Produces(StatusCodes.Status401Unauthorized)
            .WithSummary("Telefon se ozve a dozví se, odkdy má nahrávat")
            .WithDescription(
                "Režim *„hlásím se“* z nálezu R3: telefon pošle **jen** stav baterie, " +
                "žádné souřadnice, a zpátky dostane **čas, odkdy si má sám zapnout " +
                "nahrávání** — T−20, tedy patnáct minut před procedurou. Je to " +
                "stažený čas, ne povel: telefon se jím řídí i bez signálu, protože " +
                "na vodě by povel nedošel právě té lodi, které je potřeba nejvíc. " +
                "Posádka u toho neklepe na nic; naposledy klepla v klubovně.");

        // <b>Klíč kormidelníka</b> (konzilium půjčovní lodi, bod 2): telefon
        // od stolu u půjčovní lodi vydá posádce další QR na regatu. Taky bez
        // přihlášení — kormidelník půjčovní lodi účet mít nemusí.
        app.MapGet("/klice/qr-na-regatu", StavKormidelnikaAsync)
            .WithTags("Klíče")
            .Produces<StavKormidelnikaDto>()
            .Produces(StatusCodes.Status401Unauthorized)
            .WithSummary("Řekne telefonu kormidelníka, kolik QR na regatu ještě vydá a do kdy")
            .WithDescription(
                "Prokazuje se klíčem k lodi. Klíč, který vydávat nesmí, dostane `smi: false` " +
                "s větou. Vydávat smí jen klíč kormidelníka: QR na regatu, které k půjčovní " +
                "lodi vydal pořadatel nebo rozhodčí od stolu.");

        app.MapPost("/klice/qr-na-regatu", QrOdKormidelnikaAsync)
            .WithTags("Klíče")
            .Accepts<QrKormidelnikaVstup>("application/json")
            .Produces<PozvankaKormidelnikaDto>(StatusCodes.Status201Created)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<StavKormidelnikaDto>(StatusCodes.Status403Forbidden)
            .Produces<StavKormidelnikaDto>(StatusCodes.Status409Conflict)
            .WithSummary("Telefon kormidelníka půjčovní lodi vydá posádce další QR na regatu")
            .WithDescription(
                "Prokazuje se klíčem k lodi. Čtyři meze kontroluje server: jen klíč " +
                "kormidelníka od stolu (klíč, který vydal kormidelník, dál nevydává — 403), " +
                "jen na tutéž regatu s tímtéž koncem platnosti, strop počtu klíčů na účast " +
                "(počet osob na palubě, bez něj 6) a jen do konce klíče kormidelníka; " +
                "vyčerpaný strop i zrušená regata vrací 409. Odpověď nese, kolik QR ještě " +
                "zbývá a do kdy lze vydávat.");

        var g = app.MapGroup("/ja/lode/{lod:int}/klice").WithTags("Klíče").RequireAuthorization();

        g.MapGet("/", SeznamAsync)
            .Produces<List<KlicDto>>()
            .WithSummary("Vypíše klíče k lodi")
            .WithDescription("Majitel nebo kapitán. U každého je vidět, kdy se naposledy ozval.");

        g.MapPost("/", PozviAsync)
            .Produces<PozvankaDto>(StatusCodes.Status201Created)
            .Produces<KlicNaRegatuChybaDto>(StatusCodes.Status409Conflict)
            .WithSummary("Vytvoří pozvánku pro člena posádky, nebo QR na regatu")
            .WithDescription(
                "Vrátí kód pro QR a krátký kód k opsání pod něj. Oba jsou čitelné jen " +
                "tady a už nikdy — ukládá se otisk. S `zavodId` je to **QR na regatu**: " +
                "telefon pak posílá za loď jen po dobu té regaty a vrátí se ke svému " +
                "stálému klíči. Ten vydá jen majitel nebo kapitán a jen na regatu, na " +
                "kterou je loď přihlášená a která neskončila; jinak 409 s větou. Půjčovní " +
                "loď stálý klíč nemá: bez `zavodId` vrátí 409.");

        g.MapGet("/regaty", RegatyAsync)
            .Produces<List<RegataProKlicDto>>()
            .WithSummary("Regaty, na které jde dát QR na regatu")
            .WithDescription(
                "Majitel nebo kapitán. Regaty, na které je loď přihlášená, nejsou " +
                "zrušené a ještě neskončily.");

        g.MapPost("/{klic:int}/sledovani", SledujAsync)
            .Produces(StatusCodes.Status204NoContent)
            .WithSummary("Odepne nebo zase připne klíč ze sledování")
            .WithDescription(
                "Dočasné: člen posádky zůstává, jen tuhle regatu nejede nebo odjel " +
                "po prvním dni domů. Příští závod se nemusí párovat znovu.");

        g.MapDelete("/{klic:int}", OdeberAsync)
            .Produces(StatusCodes.Status204NoContent)
            .WithSummary("Odebere klíč natrvalo")
            .WithDescription("Klíč zaniká a nedá se oživit. Pro odchod z posádky nadobro.");
    }

    /// <summary>
    /// Klíče očima pořadatele regaty.
    /// <para>
    /// <b>Pořadatel je ten, kdo past vidí z vody</b> (Filip, 25. 10. 2026).
    /// Telefon, který zůstal v autě, hlásí z parkoviště celý den a kapitán
    /// o tom neví — a dosud s tím nesměl nic dělat nikdo než on. Rozsah je
    /// tentýž jako u živých poloh a oken: pořadatel <b>té</b> regaty, nebo
    /// rozhodčí ročníku; sáhne jen na klíče lodí, které ji jedou.
    /// </para>
    /// </summary>
    public static void MapKliceRegaty(this IEndpointRouteBuilder app)
    {
        var g = app.MapSpravu("/sprava/serie/{serie}/zastavky/{zavod}/klice");

        g.MapGet("/", ProRegatuAsync)
            .Produces<List<KliceLodiDto>>()
            .WithSummary("Vypíše spárované telefony celého pole")
            .WithDescription(
                "Pořadatel regaty, nebo rozhodčí ročníku. Otázka před procedurou zní " +
                "„má celé pole zapnutý tracker?\", takže se vrací i loď, která nemá " +
                "jediný klíč.");

        g.MapPost("/qr-na-regatu", QrNaRegatuOdStoluAsync)
            .Produces<PozvankaDto>(StatusCodes.Status201Created)
            .Produces<KlicNaRegatuChybaDto>(StatusCodes.Status409Conflict)
            .WithSummary("Vydá QR na regatu pro loď, která ji jede — od stolu prezence")
            .WithDescription(
                "Pořadatel regaty, nebo rozhodčí ročníku (ergonomie posádek, ZÁVĚR bod 8: " +
                "záloha za appku kapitána). Klíč platí jen na tuhle regatu a pro jeden " +
                "telefon. Loď, která na regatu přihlášená není, vrátí 409. S `docasnyKapitan` " +
                "dá klíč kormidelníka i lodi bez značky (Dočasný kapitán), jen na tuhle regatu.");

        g.MapPost("/{klic:int}/sledovani", SledovaniRegatyAsync)
            .Produces(StatusCodes.Status204NoContent)
            .WithSummary("Odepne telefon ze sledování, nebo ho zase připne")
            .WithDescription(
                "Pořadatel regaty, nebo rozhodčí. Pro telefon, který zůstal v autě — " +
                "posádka v lodi zůstává.");

        g.MapDelete("/{klic:int}", OdeberVRegateAsync)
            .Produces(StatusCodes.Status204NoContent)
            .WithSummary("Odebere klíč natrvalo")
            .WithDescription(
                "Rozhodčí ročníku nebo správce — pořadatel regaty ne, ten telefon jen odepíná. " +
                "Klíč zaniká a nedá se oživit.");
    }

    /// <summary>Pořadatel té regaty, nebo rozhodčí ročníku — táž dvojice jako u poloh.</summary>
    private static async Task<bool> SmiNaRegateAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, Rozsahy.Rozsah rozsah, CancellationToken ct) =>
        await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Organizator, rozsah.SerieId, rozsah.ZavodId), ct)
        || await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct);

    private static async Task<IResult> ProRegatuAsync(
        string serie, string zavod, ClaimsPrincipal kdo, Rozsahy rozsahy, KliceSprava klice,
        CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await SmiNaRegateAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();

        return Results.Ok(await klice.ProRegatuAsync(rozsah.ZavodId.Value, ct));
    }

    /// <summary>Kterou loď a pro koho — jméno je nepovinné, jako u appky.</summary>
    /// <param name="DocasnyKapitan">
    /// <b>Dočasný kapitán</b> (prezence, Filip 12. 12. 2026): QR dá klíč
    /// kormidelníka i lodi bez značky — jen na tuhle regatu. Trvalý kapitán
    /// lodi zůstává; dočasný se na regatu přidává. U půjčovní lodi je QR od
    /// stolu klíčem kormidelníka vždycky. Aditivně, na konci.
    /// </param>
    public record QrNaRegatuVstup(int LodId, string? Jmeno = null, bool DocasnyKapitan = false);

    private static async Task<IResult> QrNaRegatuOdStoluAsync(
        string serie, string zavod, QrNaRegatuVstup vstup, ClaimsPrincipal kdo, Rozsahy rozsahy,
        KliceSprava klice, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await SmiNaRegateAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Unauthorized();

        var regata = (await klice.RegatyProKlicAsync(vstup.LodId, ct))
            .FirstOrDefault(r => r.ZavodId == rozsah.ZavodId);
        if (regata is null)
            return Results.Conflict(new KlicNaRegatuChybaDto(
                "Loď na tuhle regatu zapsaná není, nebo regata už skončila. QR na regatu jde jen pro loď, která ji jede."));

        // U půjčovní lodi je QR od stolu klíč kormidelníka (konzilium
        // půjčovní lodi, bod 2): jeho telefon pak vydá posádce další.
        // U lodi bez značky jen na výslovnou volbu „Dočasný kapitán“ —
        // tohle je jediné místo, kde ten příznak vzniká, a pouští sem jen
        // pořadatel té regaty, rozhodčí ročníku nebo správce (výš).
        var pozvanka = await klice.PozviAsync(
            vstup.LodId, uzivatel, vstup.Jmeno, ct, regata,
            kormidelnik: vstup.DocasnyKapitan || await klice.PujcovniAsync(vstup.LodId, ct));
        return Results.Created($"/sprava/serie/{serie}/zastavky/{zavod}/klice", pozvanka);
    }

    private static async Task<IResult> SledovaniRegatyAsync(
        string serie, string zavod, int klic, SledovaniVstup? vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, KliceSprava klice, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await SmiNaRegateAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();

        if (await klice.NaRegateAsync(rozsah.ZavodId.Value, klic, ct) is not { } nalezeny)
            return Results.NotFound();

        return await klice.SledujAsync(nalezeny.LodId, klic, vstup?.Sleduje ?? true, ct)
            ? Results.NoContent()
            : Results.NotFound();
    }

    private static async Task<IResult> OdeberVRegateAsync(
        string serie, string zavod, int klic, ClaimsPrincipal kdo, Rozsahy rozsahy,
        KliceSprava klice, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        // Odebrání je natrvalo a platí pro loď, ne pro regatu: pořadatel regaty
        // ho proto nesmí (Filip, 10. 12. 2026, závěr Lodí živě, Co čeká na
        // Filipa, bod 2). Rozhodčí ano; správce projde rolí rozhodčího sám.
        if (!await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct))
            return Results.Forbid();

        if (await klice.NaRegateAsync(rozsah.ZavodId.Value, klic, ct) is not { } nalezeny)
            return Results.NotFound();

        return await klice.OdeberAsync(nalezeny.LodId, klic, ct)
            ? Results.NoContent()
            : Results.NotFound();
    }

    /// <summary>
    /// Účet appky, která pozvánku uplatňuje, když ho posílá. Endpoint je bez
    /// přihlášení, takže se výchozí politika nespustí — schémata se zkusí
    /// tady, ve stejném pořadí: token, pak klíč k účtu.
    /// <para>
    /// <b>Nepovinné a bez chyby.</b> Neplatný nebo chybějící doklad znamená
    /// telefon bez účtu, ne odmítnutí: pozvánka je oprávnění sama.
    /// </para>
    /// </summary>
    private static async Task<Guid?> UcetZPozadavkuAsync(HttpContext ctx, Rozsahy rozsahy, CancellationToken ct)
    {
        foreach (var schema in new[] { Microsoft.AspNetCore.Authentication.JwtBearer.JwtBearerDefaults.AuthenticationScheme, KlicUctuHandler.Schema })
        {
            try
            {
                var vysledek = await Microsoft.AspNetCore.Authentication.AuthenticationHttpContextExtensions
                    .AuthenticateAsync(ctx, schema);
                if (vysledek.Succeeded && vysledek.Principal is { } p
                    && await rozsahy.UzivatelIdAsync(p, ct) is { } id)
                    return id;
            }
            catch (InvalidOperationException)
            {
                // Schéma není zaregistrované (API bez identity) — telefon bez účtu.
            }
        }
        return null;
    }

    private static async Task<IResult> UplatniAsync(
        UplatneniVstup vstup, HttpContext ctx, KliceSprava klice, AppDbContext db, TimeProvider cas,
        Rozsahy rozsahy, CancellationToken ct)
    {
        var kod = vstup.Kod ?? "";
        if (KliceSprava.JeKratkyKod(kod)
            && !await LimitKratkehoKodu.PustAsync(db, LimitKratkehoKodu.Ip(ctx), cas.GetUtcNow(), ct))
            return Results.Json(DuvodPozvanky.Dto(DuvodPozvanky.Limit), statusCode: StatusCodes.Status429TooManyRequests);

        var (uplatneni, duvod) = await klice.ZkusUplatnitAsync(kod, ct, await UcetZPozadavkuAsync(ctx, rozsahy, ct));
        return uplatneni is not null
            ? Results.Ok(uplatneni)
            : Results.BadRequest(DuvodPozvanky.Dto(duvod ?? DuvodPozvanky.Neplatna));
    }

    private static async Task<IResult> NahledAsync(
        NahledPozvankyVstup vstup, HttpContext ctx, KliceSprava klice, AppDbContext db, TimeProvider cas,
        CancellationToken ct)
    {
        if (!await LimitKratkehoKodu.PustAsync(db, LimitKratkehoKodu.Ip(ctx), cas.GetUtcNow(), ct))
            return Results.Json(DuvodPozvanky.Dto(DuvodPozvanky.Limit), statusCode: StatusCodes.Status429TooManyRequests);

        var (nahled, duvod) = await klice.NahledAsync(vstup.Kod, ct);
        return nahled is not null
            ? Results.Ok(nahled)
            : Results.BadRequest(DuvodPozvanky.Dto(duvod ?? DuvodPozvanky.Neplatna));
    }

    private static async Task<IResult> StavKormidelnikaAsync(
        HttpContext ctx, KliceSprava klice, KlicKormidelnika kormidelnik, CancellationToken ct)
    {
        if (await klice.ProSebeAsync(ctx, ct) is not { } klic) return Results.Unauthorized();
        return Results.Ok(await kormidelnik.StavAsync(klic, ct));
    }

    /// <summary>
    /// Tělo jako <c>JsonElement</c> ze stejného důvodu jako u sledování:
    /// bez klíče musí přijít 401, ne 400 za tvar těla.
    /// </summary>
    private static async Task<IResult> QrOdKormidelnikaAsync(
        JsonElement? telo, HttpContext ctx, KliceSprava klice, KlicKormidelnika kormidelnik, CancellationToken ct)
    {
        if (await klice.ProSebeAsync(ctx, ct) is not { } klic) return Results.Unauthorized();

        var jmeno = telo is { ValueKind: JsonValueKind.Object } o
                    && o.TryGetProperty("jmeno", out var j) && j.ValueKind == JsonValueKind.String
            ? j.GetString()
            : null;

        var (pozvanka, stav) = await kormidelnik.VydejAsync(klic, jmeno, ct);
        if (pozvanka is not null) return Results.Created("/klice/qr-na-regatu", pozvanka);
        return stav.Chyba == KlicKormidelnika.NeniKormidelnik
            ? Results.Json(stav, statusCode: StatusCodes.Status403Forbidden)
            : Results.Conflict(stav);
    }

    private static async Task<Results<Ok<SledovaniDto>, UnauthorizedHttpResult>>
        StavSledovaniAsync(HttpContext ctx, KliceSprava klice, CancellationToken ct)
    {
        if (await klice.ProSebeAsync(ctx, ct) is not { } klic) return TypedResults.Unauthorized();
        return TypedResults.Ok(new SledovaniDto(klic.Sleduje));
    }

    /// <summary>
    /// <b>Tělo bere jako <c>JsonElement</c> schválně</b>, ze stejného důvodu
    /// jako dávka bodů v <c>TrasyEndpoints</c>: u typovaného parametru
    /// odmítne špatný tvar model binding, tedy <b>dřív než se ověří klíč</b>,
    /// a endpoint pak i bez klíče odpoví 400 místo 401. Tvar se proto
    /// kontroluje až tady, za autorizací.
    /// </summary>
    private static async Task<Results<Ok<SledovaniDto>, UnauthorizedHttpResult, ValidationProblem>>
        SledujSeAsync(
            JsonElement? telo, HttpContext ctx, KliceSprava klice, CancellationToken ct)
    {
        if (await klice.ProSebeAsync(ctx, ct) is not { } klic) return TypedResults.Unauthorized();

        if (Sleduje(telo) is not { } sleduj)
            return TypedResults.ValidationProblem(new Dictionary<string, string[]>
            {
                ["sleduje"] = ["Čekalo se `true` nebo `false`."],
            });

        return TypedResults.Ok(new SledovaniDto(await klice.SledujSamAsync(klic, sleduj, ct)));
    }

    /// <summary>Hodnota z těla, nebo `null` u jiného tvaru.</summary>
    private static bool? Sleduje(JsonElement? telo) =>
        telo is { ValueKind: JsonValueKind.Object } o
        && o.TryGetProperty("sleduje", out var v)
        && v.ValueKind is JsonValueKind.True or JsonValueKind.False
            ? v.GetBoolean()
            : null;

    /// <summary>
    /// <b>Tělo zase jako <c>JsonElement</c></b>, ze stejného důvodu jako
    /// u sledování: typovaný parametr by odmítl špatný tvar dřív, než se
    /// ověří klíč, a endpoint by i bez klíče odpověděl 400 místo 401.
    /// <para>
    /// <b>Baterie se nevaliduje do chyby.</b> Nesmyslnou hodnotu se zahodí
    /// a hlášení platí dál — telefon, který se ozval, je hlavní zpráva, a
    /// odmítnout celé hlášení kvůli procentům by znamenalo, že o lodi
    /// nevíme vůbec nic.
    /// </para>
    /// </summary>
    private static async Task<Results<Ok<HlaseniDto>, UnauthorizedHttpResult>> HlasSeAsync(
        JsonElement? telo,
        HttpContext ctx,
        KliceSprava klice,
        Features.Zavody.ZavodnikSprava zavodnik,
        TimeProvider cas,
        CancellationToken ct)
    {
        if (await klice.ProSebeAsync(ctx, ct) is not { } klic) return TypedResults.Unauthorized();

        await klice.HlasSeAsync(klic, Baterie(telo), ct, VerzeAppky.Z(ctx));

        var startV = klic.Platny
            ? (await zavodnik.DnesniAsync(klic.LodId, ct))?.Rozjizdka?.StartV
            : null;

        return TypedResults.Ok(new HlaseniDto(
            klic.Sleduje,
            startV,
            Hlaseni.NahravatOd(startV),
            Hlaseni.NahravatTed(startV, cas.GetUtcNow())));
    }

    /// <summary>
    /// Procenta z těla. <c>null</c> u jiného tvaru i u hodnoty mimo 0–100 —
    /// a mimo rozsah schválně mlčí: je to vada čtení v telefonu, ne věc,
    /// se kterou by posádka mohla cokoli udělat.
    /// </summary>
    private static int? Baterie(JsonElement? telo) =>
        telo is { ValueKind: JsonValueKind.Object } o
        && o.TryGetProperty("baterieProcent", out var v)
        && v.ValueKind == JsonValueKind.Number
        && v.TryGetInt32(out var procent)
        && procent is >= 0 and <= 100
            ? procent
            : null;

    private static async Task<IResult> SeznamAsync(
        int lod, ClaimsPrincipal kdo, Rozsahy rozsahy, KliceSprava klice, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Unauthorized();
        if (!await klice.SmiVydavatAsync(lod, uzivatel, ct)) return Results.Forbid();

        return Results.Ok(await klice.SeznamAsync(lod, ct));
    }

    private static async Task<IResult> PozviAsync(
        int lod, PozvaniVstup? vstup, ClaimsPrincipal kdo, Rozsahy rozsahy, KliceSprava klice,
        CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Unauthorized();
        // Půjčovní loď stálý klíč nemá (konzilium půjčovní lodi, bod 1):
        // s ní jede každou regatu jiná posádka. Značka je veřejná, takže
        // věta nic neprozradí ani tomu, kdo k lodi nepatří.
        if (vstup?.ZavodId is null && await klice.PujcovniAsync(lod, ct))
            return Results.Conflict(new KlicNaRegatuChybaDto(KliceSprava.PujcovniBezStalehoKlice));
        if (!await klice.SmiVydavatAsync(lod, uzivatel, ct)) return Results.Forbid();

        RegataProKlicDto? regata = null;
        if (vstup?.ZavodId is { } zavodId)
        {
            // QR na regatu vydá jen majitel nebo kapitán (ZÁVĚR bod 2):
            // posádka i držitel klíče bez účtu ne.
            if (!await klice.SmiSpravovatAsync(lod, uzivatel, ct)) return Results.Forbid();
            regata = (await klice.RegatyProKlicAsync(lod, ct)).FirstOrDefault(r => r.ZavodId == zavodId);
            if (regata is null)
                return Results.Conflict(new KlicNaRegatuChybaDto(
                    "Na tuhle regatu loď přihlášená není, nebo už skončila. QR na regatu jde jen na regatu, kterou loď jede."));
        }

        var pozvanka = await klice.PozviAsync(lod, uzivatel, vstup?.Jmeno, ct, regata);
        return Results.Created($"/ja/lode/{lod}/klice", pozvanka);
    }

    private static async Task<IResult> RegatyAsync(
        int lod, ClaimsPrincipal kdo, Rozsahy rozsahy, KliceSprava klice, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Unauthorized();
        if (!await klice.SmiSpravovatAsync(lod, uzivatel, ct)) return Results.Forbid();

        return Results.Ok(await klice.RegatyProKlicAsync(lod, ct));
    }

    private static async Task<IResult> SledujAsync(
        int lod, int klic, SledovaniVstup? vstup, ClaimsPrincipal kdo, Rozsahy rozsahy,
        KliceSprava klice, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Unauthorized();
        if (!await klice.SmiSpravovatAsync(lod, uzivatel, ct)) return Results.Forbid();

        return await klice.SledujAsync(lod, klic, vstup?.Sleduje ?? true, ct)
            ? Results.NoContent()
            : Results.NotFound();
    }

    private static async Task<IResult> OdeberAsync(
        int lod, int klic, ClaimsPrincipal kdo, Rozsahy rozsahy, KliceSprava klice,
        CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Unauthorized();
        if (!await klice.SmiSpravovatAsync(lod, uzivatel, ct)) return Results.Forbid();

        return await klice.OdeberAsync(lod, klic, ct) ? Results.NoContent() : Results.NotFound();
    }
}

/// <summary>Zda klíč sleduje, nebo je dočasně odepnutý.</summary>
public record SledovaniVstup(bool Sleduje);

/// <summary>Stav sledování, jak ho vidí telefon o sobě.</summary>
public record SledovaniDto(bool Sleduje);
