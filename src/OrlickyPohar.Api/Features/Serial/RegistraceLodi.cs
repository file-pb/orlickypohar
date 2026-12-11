using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;
using System.Security.Claims;

namespace OrlickyPohar.Api.Features.Serial;

/// <summary>Co kapitán vyplní o sobě a o lodi.</summary>
public record RegistraceLodiVstup(
    string Jmeno,
    string Prijmeni,
    string? Telefon,
    string Lod,
    string Kategorie,
    string? CisloPlachty = null,
    string? Typ = null,
    /// <summary>
    /// <b>Loď z půjčovny</b> (konzilium půjčovní lodi, Filipovo rozhodnutí):
    /// název půjčovny. Vyplněný znamená, že loď je půjčovní — majitelem je
    /// půjčovna a ten, kdo loď přihlašuje, k ní trvalou vazbu nedostane.
    /// </summary>
    string? Pujcovna = null);

public record RegistraceLodiDto(int Prihlaska, string Lod, string Kategorie, StavPrihlasky Stav);

/// <summary>
/// <b>Registrace lodi do ročníku z vlastního účtu</b> (`VSTUP-LODI.md`,
/// *První vstup — kapitán, jednou*). Přihlášený kapitán založí loď a
/// celoroční přihlášku, která čeká na schválení rozhodčím nebo pořadatelem.
/// <para>
/// <b>Jen nová loď.</b> Loď, která už v evidenci je, se tu nezakládá ani
/// nepřebírá: kdo by napsal cizí název, nesmí se tím k lodi dostat.
/// Převzetí známé lodi je zvláštní cesta (<see cref="PrevzetiLodi"/>),
/// u které rozhodčí vidí, komu loď dosud patřila.
/// </para>
/// <para>
/// <b>Osoba se nehledá podle jména.</b> Import i formulář u regaty párují
/// osoby jménem a příjmením; tady by to účtu přiřadilo cizího Jana Nováka
/// i s jeho loděmi. Majitelem lodi je osoba tohohle účtu — jeho dosavadní,
/// nebo nová.
/// </para>
/// <para>
/// Účet dostane k lodi vazbu <see cref="RoleKLodi.Majitel"/>, stejně jako
/// párování e-mailem u majitele. Kapitánství uděluje správce ročníku při
/// schválení, ne registrace.
/// </para>
/// </summary>
public static class RegistraceLodi
{
    public static void MapRegistraceLodi(this IEndpointRouteBuilder app)
    {
        app.MapPost("/ja/serie/{serie}/prihlaska", EndpointAsync)
            .RequireAuthorization()
            .Produces<RegistraceLodiDto>(StatusCodes.Status201Created)
            .WithTags("Přihlášky")
            .WithSummary("Přihlásí do ročníku novou loď přihlášeného kapitána")
            .WithDescription(
                "Založí loď s přihlášeným jako majitelem a celoroční přihlášku ve stavu čeká. " +
                "Loď, která už v evidenci je, odmítne — o tu se žádá převzetím. Schvaluje rozhodčí " +
                "nebo pořadatel celého ročníku v přihláškách ročníku.");
    }

    private static async Task<Results<Created<RegistraceLodiDto>, BadRequest<ChybaRegistraceDto>, NotFound, UnauthorizedHttpResult>>
        EndpointAsync(
            string serie, RegistraceLodiVstup vstup, ClaimsPrincipal kdo,
            Rozsahy rozsahy, AppDbContext db, TimeProvider cas, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatelId) return TypedResults.Unauthorized();

        var rocnik = await db.Serie.Where(s => s.Slug == serie && s.Publikovano)
            .Select(s => new { s.Id }).FirstOrDefaultAsync(ct);
        if (rocnik is null) return TypedResults.NotFound();

        var (vysledek, chyba) = await RegistrujAsync(db, cas.GetUtcNow(), uzivatelId, rocnik.Id, vstup, ct);
        return chyba is not null
            ? TypedResults.BadRequest(new ChybaRegistraceDto(chyba))
            : TypedResults.Created($"/serie/{serie}", vysledek!);
    }

    public record ChybaRegistraceDto(string Error);

    /// <summary>Proč registrace neprojde, nebo <c>null</c>.</summary>
    public static string? ProcNejde(RegistraceLodiVstup v)
    {
        if (Prihlasky.ProcNejdeNovaLod(new NovaLodVstup(
                v.Lod ?? "", v.Kategorie ?? "", v.Jmeno ?? "", v.Prijmeni ?? "", v.CisloPlachty, v.Typ)) is { } chyba)
            return chyba;
        if (v.Telefon?.Trim().Length > 30) return "Telefon má nejvýš 30 znaků.";
        if (v.Pujcovna?.Trim().Length > 80) return "Název půjčovny má nejvýš 80 znaků.";
        return null;
    }

    public static async Task<(RegistraceLodiDto? Vysledek, string? Chyba)> RegistrujAsync(
        AppDbContext db, DateTimeOffset ted, Guid uzivatelId, int serieId, RegistraceLodiVstup v, CancellationToken ct)
    {
        if (ProcNejde(v) is { } chybaVstupu) return (null, chybaVstupu);

        var nazev = v.Lod.Trim();
        var nazevKategorie = v.Kategorie.Trim();

        if (await ProcNejdeDalsiAsync(db, uzivatelId, ct) is { } strop) return (null, strop);

        var kategorie = await db.Kategorie.FirstOrDefaultAsync(
            k => k.SerieId == serieId && k.Nazev == nazevKategorie, ct);
        if (kategorie is null) return (null, $"Kategorie {nazevKategorie} v ročníku není.");

        // Stejné párování názvu jako všude jinde (`PrihlaskaNoveLodiAsync`):
        // přesná shoda. Podobné názvy hlídá web nabídkou „nemyslíš tuhle
        // loď?" ještě před odesláním.
        if (await db.Lode.AnyAsync(l => l.Nazev == nazev && l.Pujcovni, ct))
            return (null, VazbyLodi.PujcovniMajitel);
        if (await db.Lode.AnyAsync(l => l.Nazev == nazev, ct))
            return (null, $"Loď {nazev} už v evidenci je. Jestli je tvoje, požádej o její převzetí "
                          + "— rozhodčí ji předá na tvůj účet. Jestli jde o jinou loď se stejným jménem, "
                          + "odliš ji v názvu, třeba číslem plachty.");

        var ucet = await db.Uzivatele.FirstAsync(u => u.Id == uzivatelId, ct);

        var osoba = await db.Osoby.Include(o => o.Kontakty).FirstOrDefaultAsync(o => o.UserId == uzivatelId, ct);
        if (osoba is null)
        {
            osoba = new Osoba { Jmeno = v.Jmeno.Trim(), Prijmeni = v.Prijmeni.Trim(), UserId = uzivatelId };
            db.Osoby.Add(osoba);
        }

        // <b>Z půjčovny:</b> majitelem je půjčovna, vedená jménem bez účtu
        // (ZAVER bod 8), a vazba k lodi nevznikne (bod 1). Osoba účtu zůstává
        // kontaktem pro rozhodčího. U nové lodi není co uklízet.
        var pujcovna = Prazdne(v.Pujcovna);
        var lod = new Lod
        {
            Nazev = nazev,
            CisloPlachty = Prazdne(v.CisloPlachty),
            Typ = Prazdne(v.Typ),
            Majitel = pujcovna is null ? osoba : await Pujcovny.NajdiNeboZalozAsync(db, pujcovna, ct),
            Pujcovni = pujcovna is not null,
            PujcovniZmenilId = pujcovna is null ? null : uzivatelId,
            PujcovniZmenenoV = pujcovna is null ? null : ted,
        };
        db.Lode.Add(lod);

        var prihlaska = new Prihlaska { SerieId = serieId, Lod = lod, KategorieId = kategorie.Id };
        PrihlaskyRocniku.Zmen(prihlaska, StavPrihlasky.Ceka, ted, uzivatelId, rozhodci: false, vznik: true);
        db.Prihlasky.Add(prihlaska);

        if (!lod.Pujcovni)
            db.VazbyKLodim.Add(new VazbaKLodi
            {
                Lod = lod,
                UzivatelId = uzivatelId,
                Role = RoleKLodi.Majitel,
                Puvod = PuvodVazby.Registrace,
                VzniklaV = ted,
            });

        // Kontakt, aby se rozhodčí měl jak ozvat — e-mail z účtu, telefon
        // z formuláře. Stejné pravidlo jako u formuláře regaty: nový záznam
        // jen, když se něco změnilo.
        var posledni = osoba.Kontakty.OrderByDescending(k => k.ZadanoV).ThenByDescending(k => k.Id).FirstOrDefault();
        if (Kontakty.Novy(posledni, ucet.Email, Prazdne(v.Telefon), ted, null) is { } novy)
            osoba.Kontakty.Add(novy);

        await db.SaveChangesAsync(ct);

        return (new RegistraceLodiDto(prihlaska.Id, lod.Nazev, kategorie.Nazev, prihlaska.Stav), null);
    }

    /// <summary>
    /// Kolik lodí smí jeden účet mít naráz u rozhodčího (antispam, konzilium
    /// vstup kapitána, ZAVER bod 14). Tři stačí i majiteli, který kupuje
    /// a prodává; skript, který formulář sype dokola, zastaví čtvrtá.
    /// </summary>
    public const int NejvicCekajicich = 3;

    public const string MocCekajicich =
        "Na rozhodčího už čekají tři tvoje lodě. Další přihlásíš, až o nich rozhodne.";

    /// <summary>Čekající přihlášky lodí, které účet vlastní, plus jeho nevyřízená převzetí.</summary>
    public static async Task<string?> ProcNejdeDalsiAsync(AppDbContext db, Guid uzivatelId, CancellationToken ct)
    {
        var cekaji = await db.Prihlasky.CountAsync(
                p => p.Stav == StavPrihlasky.Ceka && p.Lod!.Majitel!.UserId == uzivatelId, ct)
            + await db.Naroky.CountAsync(
                n => n.UzivatelId == uzivatelId && n.Prevzeti && n.RozhodnutoV == null, ct);
        return cekaji >= NejvicCekajicich ? MocCekajicich : null;
    }

    private static string? Prazdne(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
