using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Fotky;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Features.Import;

/// <summary>
/// Import celého ročníku z jednoho souboru. Do fáze 4 neexistuje žádná
/// identita, takže endpoint chrání sdílené tajemství ze souboru
/// v <c>/run/secrets/Import__Token</c>.
/// </summary>
public static class ImportEndpoints
{
    public static void MapImport(this IEndpointRouteBuilder app)
    {
        app.MapPost("/import/serie", ImportujAsync)
            .WithTags("Import")
            .WithSummary("Nahraje celý ročník z jednoho souboru")
            .WithDescription(
                "Idempotentní: druhé odeslání téhož souboru nic nezduplikuje. " +
                "Buď projde celá dávka, nebo se neuloží nic.\n\n" +
                "`rezim=nahled` nic neuloží a vrátí, co by se stalo, i s otiskem " +
                "ročníku. `rezim=bezpecny` (výchozí) uloží, ale odmítne dávku, " +
                "která by přepsala výsledky zapsané v aplikaci nebo stáhla " +
                "publikaci. `rezim=oprava` přepíše i je a vyžaduje `otisk` " +
                "z náhledu — idempotence chrání před opakováním souboru, " +
                "ne před jeho zastaralostí.");
    }

    private static async Task<IResult> ImportujAsync(
        SerieVstup vstup,
        HttpContext ctx,
        AppDbContext db,
        IConfiguration config,
        ILoggerFactory logu,
        IUloziste uloziste,
        CancellationToken ct,
        // Řetězec a výslovné `[FromQuery]`, ne výčet: výčet jako nepovinný
        // parametr se binderem nesvázal a každý požadavek s `rezim=` skončil
        // chybou požadavku. Řetězec se nemá na čem splést a oproti čtení
        // z `Request.Query` oba parametry stojí v OpenAPI dokumentu —
        // kontrakt se tím dokumentuje sám. Hodnotu přebírá `Prepis.Rezim`.
        [FromQuery] string? rezim = null,
        [FromQuery] string? otisk = null)
    {
        switch (ImportniToken.Over(ctx, config))
        {
            case StavTokenu.Nenakonfigurovan:
                return Results.Problem(
                    "Import není nakonfigurovaný.", statusCode: StatusCodes.Status503ServiceUnavailable);
            case StavTokenu.Nesedi:
                return Results.Unauthorized();
        }

        var log = logu.CreateLogger("Import");

        var (rezimImportu, chybaRezimu) = Prepis.Rezim(rezim);
        if (chybaRezimu is not null) return Results.BadRequest(new { error = chybaRezimu });

        // Tvar souboru napřed. Kolize i otisk ze vstupu staví slovníky, takže
        // vadný soubor musí spadnout tady — s větou, co je v něm špatně.
        try
        {
            ImportHandler.OveřVstup(vstup);
        }
        catch (ImportException ex)
        {
            return Results.BadRequest(new { error = ex.Message });
        }

        // Otisk se čte před zápisem, aby šel vrátit i v odpovědi náhledu.
        var otiskPred = await Prepis.OtiskAsync(db, vstup.Slug, ct);

        // Náhled i oprava stojí na témže otisku: náhled ho vydá, oprava ho
        // musí poslat zpátky. Mezitím mohl někdo zapsat výsledky a rozdíl,
        // který člověk viděl, by už neplatil.
        if (otisk is not null && otisk != otiskPred)
            return Results.Json(new { error = Prepis.OtiskNesedi, otisk = otiskPred },
                statusCode: StatusCodes.Status409Conflict);

        if (rezimImportu == RezimImportu.Oprava && otisk is null)
            return Results.BadRequest(new { error = Prepis.OtiskChybi, otisk = otiskPred });

        var kolize = await Prepis.KolizeAsync(db, vstup, ct);

        if (rezimImportu == RezimImportu.Bezpecny && kolize.Count > 0)
            return Results.Json(
                new { error = Prepis.PotrebaOprava, otisk = otiskPred, kolize },
                statusCode: StatusCodes.Status409Conflict);

        // Celá dávka, nebo nic. Napůl naimportovaný ročník je horší než žádný,
        // protože chybějící výsledky nikdo nepozná.
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        try
        {
            // Adresa úložiště kvůli obrázkům v tělech článků: v textu projde jen
            // obrázek nahraný k nám, cizí se zahodí.
            var vysledek = await ImportHandler.ZpracujAsync(db, vstup, ct, uloziste.VerejnaAdresa);

            // <b>Uznaná regata, které soubor změnil čísla</b> (ZAVER, bod 8).
            // Pozná se až průchodem — rozdíl se neodhaduje, počítá se — takže
            // kolize přibude po zpracování: bezpečný režim celou dávku vrátí,
            // náhled ji ukáže, oprava ji uloží i s řádkem v historii uznání.
            var uznaneKolize = (vysledek.PrepsaneUznane ?? [])
                .Select(slug => new Kolize(slug, null,
                    "přepsalo by uznanou regatu — nejdřív vezmi uznání zpět, nebo pusť opravu"))
                .ToList();
            kolize = [.. kolize, .. uznaneKolize];

            if (rezimImportu == RezimImportu.Bezpecny && uznaneKolize.Count > 0)
            {
                await tx.RollbackAsync(ct);
                return Results.Json(
                    new { error = Prepis.PotrebaOprava, otisk = otiskPred, kolize },
                    statusCode: StatusCodes.Status409Conflict);
            }

            // Náhled projde týmž kódem a pak se vrátí zpátky. Rozdíl se tím
            // nepočítá podruhé a nemá jak se s importem rozejít.
            if (rezimImportu == RezimImportu.Nahled)
            {
                await tx.RollbackAsync(ct);
                log.LogInformation("Náhled importu série {Serie}: {Kolize} kolizí",
                    vstup.Slug, kolize.Count);
                return Results.Ok(new NahledImportu(otiskPred, kolize, vysledek));
            }

            await tx.CommitAsync(ct);

            log.LogInformation(
                "Import série {Serie} ({Rezim}): {NoveZavody} nových závodů, "
                + "{NoveVysledky} nových výsledků, {Kolize} přepsaných míst.",
                vysledek.Serie, rezimImportu, vysledek.Zavody.Nove, vysledek.Vysledky.Nove,
                kolize.Count);

            return Results.Ok(vysledek);
        }
        catch (ImportException ex)
        {
            await tx.RollbackAsync(ct);
            return Results.BadRequest(new { error = ex.Message });
        }
    }
}
