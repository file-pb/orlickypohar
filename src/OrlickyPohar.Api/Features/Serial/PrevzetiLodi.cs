using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Sprava;
using System.Security.Claims;

namespace OrlickyPohar.Api.Features.Serial;

/// <summary>Kapitán žádá o loď, která už v poháru jela.</summary>
public record PrevzetiLodiVstup(
    string Jmeno,
    string Prijmeni,
    string? Telefon,
    string Lod,
    string Kategorie,
    string? Poznamka = null);

/// <summary>Čekající žádost o převzetí, jak ji vidí rozhodčí u přihlášky.</summary>
/// <param name="EmailOvereno"><c>null</c> = nevíme.</param>
public record PrevzetiDto(int Narok, string Kdo, string? Email, bool? EmailOvereno, string? Poznamka, DateTimeOffset PodanV);

/// <summary>Rozhodnutí rozhodčího o převzetí.</summary>
public record RozhodnutiPrevzetiVstup(bool Prijmout);

/// <summary>
/// <b>Převzetí lodi, která už v poháru jela</b> (`VSTUP-LODI.md`, krok 4).
/// Registrace takovou loď nezaloží znovu (body by se rozpadly mezi dvě)
/// a nepřevezme ji ani sama — kdo napíše cizí název, nesmí se tím k lodi
/// dostat. Místo toho podá <b>žádost o převzetí</b>: nárok s příznakem
/// <see cref="NarokNaLod.Prevzeti"/> a, pokud loď v ročníku ještě není,
/// přihlášku, která čeká na schválení.
/// <para>
/// <b>Rozhoduje rozhodčí nebo pořadatel ročníku</b>, ne dosavadní kapitán:
/// u lodí z dřívějších let žádný kapitán s účtem není, a kapitánství
/// uděluje správa ročníku. Vidí u přihlášky, komu loď dosud patřila,
/// a jestli má žadatel potvrzený e-mail.
/// </para>
/// <para>
/// <b>Loď, jejíž majitel už účet má, se takhle nepřebírá.</b> Ten o ní ví
/// a připojí žadatele sám (nárok do jeho fronty nebo kód).
/// </para>
/// </summary>
public static class PrevzetiLodi
{
    public const string UzMaUcet =
        "Loď už má majitele s účtem. Požádej ho, ať tě k ní připojí — v appce nebo na webu v Moje lodě.";
    public const string UzZadas = "O převzetí téhle lodi už žádáš. Rozhodčí to uvidí v přihláškách ročníku.";
    public const string Zamitnuto = "Převzetí téhle lodi rozhodčí zamítl. Domluv se s ním napřímo.";

    public static void MapPrevzetiLodi(this IEndpointRouteBuilder app)
    {
        app.MapPost("/ja/serie/{serie}/prevzeti", ZadostAsync)
            .RequireAuthorization()
            .Produces<RegistraceLodiDto>(StatusCodes.Status201Created)
            .WithTags("Přihlášky")
            .WithSummary("Požádá o převzetí lodi, která už v poháru jela")
            .WithDescription(
                "Podá žádost o převzetí lodi jako majitel a, pokud loď v ročníku není, přihlášku " +
                "ve stavu čeká. Rozhoduje rozhodčí nebo pořadatel celého ročníku v přihláškách " +
                "ročníku. Loď, jejíž majitel už účet má, odmítne.");

        app.MapSpravu("/sprava/serie/{serie}/prihlasky")
            .MapPost("/{prihlaska:int}/prevzeti", RozhodniEndpointAsync)
            .Produces<PrihlaskaRocnikuDto>()
            .WithSummary("Rozhodne o převzetí lodi")
            .WithDescription(
                "Rozhodčí ročníku nebo pořadatel celého ročníku. Přijetí udělá z žadatele majitele " +
                "lodi; dosavadní majitel zůstává v historii výsledků. Stav přihlášky to nemění.");
    }

    private static async Task<Results<Created<RegistraceLodiDto>, BadRequest<RegistraceLodi.ChybaRegistraceDto>, NotFound, UnauthorizedHttpResult>>
        ZadostAsync(
            string serie, PrevzetiLodiVstup vstup, ClaimsPrincipal kdo,
            Rozsahy rozsahy, AppDbContext db, TimeProvider cas, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatelId) return TypedResults.Unauthorized();
        var rocnik = await db.Serie.Where(s => s.Slug == serie && s.Publikovano)
            .Select(s => new { s.Id }).FirstOrDefaultAsync(ct);
        if (rocnik is null) return TypedResults.NotFound();

        var (vysledek, chyba) = await ZadejAsync(db, cas.GetUtcNow(), uzivatelId, rocnik.Id, vstup, ct);
        return chyba is not null
            ? TypedResults.BadRequest(new RegistraceLodi.ChybaRegistraceDto(chyba))
            : TypedResults.Created($"/serie/{serie}", vysledek!);
    }

    public static async Task<(RegistraceLodiDto? Vysledek, string? Chyba)> ZadejAsync(
        AppDbContext db, DateTimeOffset ted, Guid uzivatelId, int serieId, PrevzetiLodiVstup v, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(v.Jmeno) || string.IsNullOrWhiteSpace(v.Prijmeni))
            return (null, "Vyplň jméno i příjmení.");
        if (v.Telefon?.Trim().Length > 30) return (null, "Telefon má nejvýš 30 znaků.");
        if (v.Poznamka?.Trim().Length > NarokySprava.PoznamkaNejvic)
            return (null, $"Poznámka má nejvýš {NarokySprava.PoznamkaNejvic} znaků.");

        if (await RegistraceLodi.ProcNejdeDalsiAsync(db, uzivatelId, ct) is { } strop) return (null, strop);

        var nazev = (v.Lod ?? "").Trim();
        var lod = await db.Lode.Include(l => l.Majitel).FirstOrDefaultAsync(l => l.Nazev == nazev, ct);
        if (lod is null) return (null, $"Loď {nazev} v poháru neznáme.");

        if (lod.Majitel?.UserId == uzivatelId) return (null, NarokySprava.UzPatris);
        if (lod.Majitel?.UserId is not null) return (null, UzMaUcet);

        var drivejsi = await db.Naroky
            .Where(n => n.LodId == lod.Id && n.UzivatelId == uzivatelId && n.Prevzeti)
            .OrderByDescending(n => n.Id)
            .FirstOrDefaultAsync(ct);
        if (drivejsi is { RozhodnutoV: null }) return (null, UzZadas);
        if (drivejsi is { Prijat: false }) return (null, Zamitnuto);

        // Přihláška do ročníku: když loď letos ještě nejede, čeká na
        // schválení s kategorií, kterou kapitán navrhl. Když jede, zůstane,
        // jak je — převzetí její stav nemění.
        var prihlaska = await db.Prihlasky.Include(p => p.Kategorie)
            .FirstOrDefaultAsync(p => p.SerieId == serieId && p.LodId == lod.Id, ct);
        if (prihlaska is null)
        {
            var nazevKategorie = (v.Kategorie ?? "").Trim();
            var kategorie = await db.Kategorie.FirstOrDefaultAsync(
                k => k.SerieId == serieId && k.Nazev == nazevKategorie, ct);
            if (kategorie is null) return (null, $"Kategorie {nazevKategorie} v ročníku není.");
            prihlaska = new Prihlaska { SerieId = serieId, LodId = lod.Id, Kategorie = kategorie };
            PrihlaskyRocniku.Zmen(prihlaska, StavPrihlasky.Ceka, ted, uzivatelId, rozhodci: false, vznik: true);
            db.Prihlasky.Add(prihlaska);
        }

        // Osoba účtu hned, ne až po přijetí: nese kontakt, aby se rozhodčí
        // měl jak ozvat. Podle jména se nehledá (viz RegistraceLodi).
        var ucet = await db.Uzivatele.FirstAsync(u => u.Id == uzivatelId, ct);
        var osoba = await db.Osoby.Include(o => o.Kontakty).FirstOrDefaultAsync(o => o.UserId == uzivatelId, ct);
        if (osoba is null)
        {
            osoba = new Osoba { Jmeno = v.Jmeno.Trim(), Prijmeni = v.Prijmeni.Trim(), UserId = uzivatelId };
            db.Osoby.Add(osoba);
        }
        var posledni = osoba.Kontakty.OrderByDescending(k => k.ZadanoV).ThenByDescending(k => k.Id).FirstOrDefault();
        var telefon = string.IsNullOrWhiteSpace(v.Telefon) ? null : v.Telefon.Trim();
        if (Kontakty.Novy(posledni, ucet.Email, telefon, ted, null) is { } novy)
            osoba.Kontakty.Add(novy);

        db.Naroky.Add(new NarokNaLod
        {
            LodId = lod.Id,
            UzivatelId = uzivatelId,
            Poznamka = string.IsNullOrWhiteSpace(v.Poznamka) ? null : v.Poznamka.Trim(),
            PodanV = ted,
            Prevzeti = true,
        });
        await db.SaveChangesAsync(ct);
        return (new RegistraceLodiDto(prihlaska.Id, lod.Nazev, prihlaska.Kategorie!.Nazev, prihlaska.Stav), null);
    }

    private static async Task<IResult> RozhodniEndpointAsync(
        string serie, int prihlaska, RozhodnutiPrevzetiVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, AppDbContext db, PrihlaskyRocnikuSprava sprava, TimeProvider cas,
        ILoggerFactory logy, CancellationToken ct)
    {
        var (serieId, role, uzivatel, odpoved) = await PrihlaskyRocnikuEndpoints.RoleAsync(serie, kdo, rozsahy, ct);
        if (odpoved is not null) return odpoved;

        var p = await db.Prihlasky.FirstOrDefaultAsync(x => x.Id == prihlaska && x.SerieId == serieId, ct);
        if (p is null) return Results.NotFound();

        var chyba = await RozhodniAsync(db, cas.GetUtcNow(), p.LodId, vstup.Prijmout, uzivatel, ct);
        if (chyba is not null) return Results.BadRequest(new { error = chyba });

        logy.CreateLogger(typeof(PrevzetiLodi)).LogInformation(
            "Převzetí lodi {Lod} (přihláška {Prihlaska}): {Vysledek}; rozhodl {Kdo} jako {Role}.",
            p.LodId, p.Id, vstup.Prijmout ? "přijato" : "zamítnuto", uzivatel, role);
        return Results.Ok(await sprava.JednaAsync(serieId, p.Id, role, ct));
    }

    /// <summary>
    /// Rozhodne čekající převzetí lodi. Přijetí: lodi se změní majitel na
    /// osobu žadatele a žadatel dostane vazbu <see cref="RoleKLodi.Majitel"/>.
    /// Dosavadní osoba zůstává — výsledky visí na lodi, ne na majiteli.
    /// </summary>
    public static async Task<string?> RozhodniAsync(
        AppDbContext db, DateTimeOffset ted, int lodId, bool prijmout, Guid kdo, CancellationToken ct)
    {
        var narok = await db.Naroky
            .Where(n => n.LodId == lodId && n.Prevzeti && n.RozhodnutoV == null)
            .OrderBy(n => n.Id)
            .FirstOrDefaultAsync(ct);
        if (narok is null) return "U téhle lodi žádné převzetí nečeká.";

        narok.RozhodnutoV = ted;
        narok.RozhodlId = kdo;
        narok.Prijat = prijmout;

        if (prijmout)
        {
            var lod = await db.Lode.Include(l => l.Majitel).FirstAsync(l => l.Id == lodId, ct);
            if (lod.Majitel?.UserId is { } jiny && jiny != narok.UzivatelId) return UzMaUcet;

            var osoba = await db.Osoby.FirstOrDefaultAsync(o => o.UserId == narok.UzivatelId, ct);
            if (osoba is null) return "Žadatel nemá osobu — požádej ho, ať o převzetí zažádá znovu.";
            // Minulé ročníky si nechají majitele, se kterým se jelo (bod 9).
            await HistorieLodi.ZamrazAsync(db, lodId, ct);
            lod.MajitelId = osoba.Id;

            var vazba = await db.VazbyKLodim.FirstOrDefaultAsync(
                v => v.LodId == lodId && v.UzivatelId == narok.UzivatelId, ct);
            if (vazba is null)
                db.VazbyKLodim.Add(new VazbaKLodi
                {
                    LodId = lodId,
                    UzivatelId = narok.UzivatelId,
                    Role = RoleKLodi.Majitel,
                    Puvod = PuvodVazby.Narok,
                    VzniklaV = ted,
                    PotvrdilId = kdo,
                });
            else if (vazba.Role != RoleKLodi.Majitel && vazba.Role != RoleKLodi.Kapitan)
                vazba.Role = RoleKLodi.Majitel;

            // Ostatní čekající převzetí téže lodi jsou tím bezpředmětná.
            await db.Naroky
                .Where(n => n.LodId == lodId && n.Prevzeti && n.RozhodnutoV == null && n.Id != narok.Id)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(n => n.RozhodnutoV, ted)
                    .SetProperty(n => n.RozhodlId, kdo)
                    .SetProperty(n => n.Prijat, false), ct);
        }

        await db.SaveChangesAsync(ct);
        return null;
    }
}
