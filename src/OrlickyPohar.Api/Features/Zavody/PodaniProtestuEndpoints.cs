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
                + "**409** s větou, když rozjížďka nedojela, lhůta uplynula, je "
                + "regata uznaná nebo má protesty vypnuté; **400** u chyby ve vstupu. Výsledky to nemění — "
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

        // Přílohy (Filip, 12. 12. 2026): fotka a zvuk přes API, video rovnou
        // do úložiště podepsanou adresou. Pravidla u `PrilohaProtestu`.
        g.MapPost("/{id:int}/prilohy", PridejSouborAsync)
            .Produces<PrilohaProtestuDto>(StatusCodes.Status201Created)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status409Conflict)
            .Accepts<IFormFile>("multipart/form-data")
            .DisableAntiforgery()
            .WithSummary("Loď přidá k protestu fotku nebo zvukový záznam")
            .WithDescription(
                "Formulář: `soubor`, `druh` (`Foto` nebo `Zvuk`), u zvuku `sekund`. "
                + "Fotka do 15 MB se přepočte do WebP, záznam nejvýš 5 min a 20 MB. "
                + "Nejvýš 10 příloh. Jen loď, která protest podala, od podání do "
                + "rozhodnutí komise — i po protestní lhůtě. **409** po rozhodnutí, "
                + "stažení nebo uznání regaty.");

        g.MapPost("/{id:int}/prilohy/video", ZalozVideoAsync)
            .Produces<NahraniVideaDto>(StatusCodes.Status201Created)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status409Conflict)
            .WithSummary("Adresa k nahrání videa k protestu")
            .WithDescription(
                "Video nejvýš 60 s a 100 MB, MP4 nebo MOV. Vrátí podepsanou adresu, "
                + "na kterou telefon pošle soubor metodou PUT s hlavičkou "
                + "`Content-Type`, a pak zavolá `…/prilohy/{priloha}/hotovo`.");

        g.MapPost("/{id:int}/prilohy/{priloha:guid}/hotovo", DokonciVideoAsync)
            .Produces<PrilohaProtestuDto>()
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status409Conflict)
            .WithSummary("Video k protestu je nahrané")
            .WithDescription("API se podívá do úložiště, že soubor dorazil a nepřerostl 100 MB.");

        g.MapDelete("/{id:int}/prilohy/{priloha:guid}", SmazPrilohuAsync)
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status409Conflict)
            .WithSummary("Loď smaže svou přílohu k protestu")
            .WithDescription("Jen loď, která protest podala, a jen do rozhodnutí komise.");
    }

    /// <summary>
    /// <b>Formulář se čte až po klíči</b>, ne vazbou parametrů: vazba
    /// formuláře běží před handlerem, takže telefon bez klíče by dostal
    /// 400 místo 401 (<c>OchranaZapisuTests</c>).
    /// </summary>
    private static async Task<IResult> PridejSouborAsync(
        string serie, string zavod, int id, HttpContext ctx, KliceSprava klice, PodaniProtestuSprava sprava,
        CancellationToken ct)
    {
        if (await klice.ZHlavickyAsync(ctx, ct) is not { } klic) return Results.Unauthorized();
        if (!ctx.Request.HasFormContentType)
            return Results.BadRequest(new { error = "Příloha se posílá formulářem." });

        var formular = await ctx.Request.ReadFormAsync(ct);
        if (!Enum.TryParse<DruhPrilohy>(formular["druh"], ignoreCase: true, out var d) || d == DruhPrilohy.Video)
            return Results.BadRequest(new { error = "Druh přílohy je Foto nebo Zvuk." });
        var soubor = formular.Files.GetFile("soubor");
        if (soubor is null || soubor.Length == 0)
            return Results.BadRequest(new { error = "Soubor je prázdný." });
        int? sekund = int.TryParse(formular["sekund"], out var sek) ? sek : null;

        using var obsah = new MemoryStream();
        await soubor.CopyToAsync(obsah, ct);
        var v = await sprava.PridejSouborAsync(klic, serie, zavod, id, d, obsah.ToArray(), sekund, ct);
        return v.Odmitnuti == OdmitnutiProtestu.Nic
            ? Results.Json(v.Data, statusCode: StatusCodes.Status201Created)
            : Odpoved(v.Odmitnuti, v.Chyba);
    }

    private static async Task<IResult> ZalozVideoAsync(
        string serie, string zavod, int id, VideoKProtestuVstup vstup, HttpContext ctx,
        KliceSprava klice, PodaniProtestuSprava sprava, CancellationToken ct)
    {
        if (await klice.ZHlavickyAsync(ctx, ct) is not { } klic) return Results.Unauthorized();
        var v = await sprava.ZalozVideoAsync(klic, serie, zavod, id, vstup, ct);
        return v.Odmitnuti == OdmitnutiProtestu.Nic
            ? Results.Json(v.Data, statusCode: StatusCodes.Status201Created)
            : Odpoved(v.Odmitnuti, v.Chyba);
    }

    private static async Task<IResult> DokonciVideoAsync(
        string serie, string zavod, int id, Guid priloha, HttpContext ctx,
        KliceSprava klice, PodaniProtestuSprava sprava, CancellationToken ct)
    {
        if (await klice.ZHlavickyAsync(ctx, ct) is not { } klic) return Results.Unauthorized();
        var v = await sprava.DokonciVideoAsync(klic, serie, zavod, id, priloha, ct);
        return v.Odmitnuti == OdmitnutiProtestu.Nic ? Results.Ok(v.Data) : Odpoved(v.Odmitnuti, v.Chyba);
    }

    private static async Task<IResult> SmazPrilohuAsync(
        string serie, string zavod, int id, Guid priloha, HttpContext ctx,
        KliceSprava klice, PodaniProtestuSprava sprava, CancellationToken ct)
    {
        if (await klice.ZHlavickyAsync(ctx, ct) is not { } klic) return Results.Unauthorized();
        var v = await sprava.SmazPrilohuAsync(klic, serie, zavod, id, priloha, ct);
        return v.Odmitnuti == OdmitnutiProtestu.Nic ? Results.NoContent() : Odpoved(v.Odmitnuti, v.Chyba);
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

    private static IResult Odpoved(VysledekProtestu v) => Odpoved(v.Odmitnuti, v.Chyba);

    private static IResult Odpoved(OdmitnutiProtestu odmitnuti, string? chyba) => Results.Json(
        new { error = chyba },
        statusCode: odmitnuti switch
        {
            OdmitnutiProtestu.Nedostupne => StatusCodes.Status503ServiceUnavailable,
            OdmitnutiProtestu.Nenalezeno => StatusCodes.Status404NotFound,
            OdmitnutiProtestu.CiziLod => StatusCodes.Status403Forbidden,
            OdmitnutiProtestu.Stav => StatusCodes.Status409Conflict,
            _ => StatusCodes.Status400BadRequest,
        });
}
