using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Sprava;
using System.Security.Claims;

namespace OrlickyPohar.Api.Features.Serial;

/// <summary>Co je v přihlášce vrácené k doplnění a co z toho kapitán smí změnit.</summary>
public record OpravaPrihlaskyDto(
    int PrihlaskaId,
    int LodId,
    string Lod,
    string? CisloPlachty,
    string? Typ,
    string Kategorie,
    string? Telefon,
    // Proč rozhodčí přihlášku vrátil, doslova.
    string? Duvod,
    // Loď bez historie smí kapitán přejmenovat i změnit plachtu; loď, která
    // už v poháru jela, jen vzkazem rozhodčímu.
    bool SmiNazevAPlachtu,
    IReadOnlyList<string> MozneKategorie);

public record OpravaPrihlaskyVstup(
    string? Lod,
    string? CisloPlachty,
    string? Typ,
    string? Kategorie,
    string? Telefon,
    string? Vzkaz);

public record ChybaOpravyDto(string Error);

/// <summary>
/// <b>Oprava vrácené přihlášky</b> (konzilium vstup kapitána, 5. 12. 2026,
/// ZAVER bod 3). Rozhodčí přihlášku vrátí s důvodem, kapitán na kartě lodi
/// klepne na <i>Doplnit</i>, opraví předvyplněný formulář a pošle ho znovu —
/// přihláška přejde z <c>KDoplneni</c> zpátky mezi čekající.
/// <para>
/// <b>Co kapitán smí změnit:</b> loď, která v poháru ještě nejela, celou;
/// loď s historií (převzetí, obnova) jen kategorii, typ a telefon. Název
/// a plachtu u ní mění rozhodčí, kapitán mu je napíše do vzkazu — jinak
/// by přejmenování přepsalo jméno i ve výsledcích minulých let.
/// </para>
/// <para>
/// Rozhodčí u odeslané opravy vidí, co se změnilo, a vzkaz: obojí jde do
/// důvodu změny stavu, který správa ukazuje u čekající lodi.
/// </para>
/// </summary>
public static class OpravaPrihlasky
{
    public const string NeniVracena =
        "Přihláška lodi není vrácená k doplnění. Opravit jde jen to, co rozhodčí vrátil.";

    public const string NazevURozhodciho =
        "Loď už v poháru jela, takže název a plachtu změní rozhodčí. Napiš mu je do vzkazu.";

    public static void MapOpravaPrihlasky(this IEndpointRouteBuilder app)
    {
        app.MapGet("/ja/pohar/lode/{lod:int}/oprava", NactiEndpointAsync)
            .RequireAuthorization()
            .Produces<OpravaPrihlaskyDto>()
            .Produces(StatusCodes.Status404NotFound)
            .WithTags("Přihlášky")
            .WithSummary("Vrátí vrácenou přihlášku lodi k opravě")
            .WithDescription(
                "Majitel nebo kapitán lodi. Předvyplněná pole, důvod vrácení, kategorie ročníku " +
                "a jestli smí změnit název a plachtu.");

        app.MapPost("/ja/pohar/lode/{lod:int}/oprava", OpravEndpointAsync)
            .RequireAuthorization()
            .Produces(StatusCodes.Status204NoContent)
            .Produces<ChybaOpravyDto>(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status404NotFound)
            .WithTags("Přihlášky")
            .WithSummary("Pošle opravenou přihlášku znovu rozhodčímu")
            .WithDescription(
                "Přihláška vrácená k doplnění přejde mezi čekající. Co se změnilo, a vzkaz " +
                "rozhodčímu se zapíšou do historie přihlášky.");
    }

    private sealed record Kontext(Prihlaska Prihlaska, Lod Lod, bool MaHistorii, Osoba? Osoba);

    /// <summary>Vrácená přihláška lodi v aktuálním ročníku, kterou smí uživatel opravit.</summary>
    private static async Task<Kontext?> NajdiAsync(AppDbContext db, Guid uzivatelId, int lodId, CancellationToken ct)
    {
        var smi = await db.VazbyKLodim.AnyAsync(v => v.LodId == lodId && v.UzivatelId == uzivatelId
            && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan), ct);
        if (!smi) return null;

        // Aktuální ročník stejně jako `/ja/pohar`: nejnovější zveřejněný.
        var rocnikId = await db.Serie.Where(s => s.Publikovano)
            .OrderByDescending(s => s.Rok).ThenByDescending(s => s.Id)
            .Select(s => (int?)s.Id).FirstOrDefaultAsync(ct);
        if (rocnikId is null) return null;

        var prihlaska = await db.Prihlasky.Include(p => p.Lod).Include(p => p.Kategorie)
            .FirstOrDefaultAsync(p => p.LodId == lodId && p.SerieId == rocnikId, ct);
        if (prihlaska is null) return null;

        var maHistorii = await db.Prihlasky.AnyAsync(p => p.LodId == lodId && p.Id != prihlaska.Id, ct)
                         || await db.Vysledky.AnyAsync(v => v.Ucast!.Prihlaska!.LodId == lodId, ct);
        var osoba = await db.Osoby.Include(o => o.Kontakty).FirstOrDefaultAsync(o => o.UserId == uzivatelId, ct);
        return new Kontext(prihlaska, prihlaska.Lod!, maHistorii, osoba);
    }

    private static async Task<IResult> NactiEndpointAsync(
        int lod, ClaimsPrincipal kdo, Rozsahy rozsahy, AppDbContext db, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatelId) return Results.Unauthorized();
        if (await NajdiAsync(db, uzivatelId, lod, ct) is not { } k
            || k.Prihlaska.Stav != StavPrihlasky.KDoplneni)
            return Results.NotFound();

        var duvod = await db.Set<ZmenaPrihlasky>()
            .Where(z => z.PrihlaskaId == k.Prihlaska.Id && z.Na == StavPrihlasky.KDoplneni)
            .OrderByDescending(z => z.Kdy).ThenByDescending(z => z.Id)
            .Select(z => z.Duvod).FirstOrDefaultAsync(ct);
        var kategorie = await db.Kategorie.Where(x => x.SerieId == k.Prihlaska.SerieId)
            .OrderBy(x => x.Poradi).Select(x => x.Nazev).ToListAsync(ct);
        var telefon = k.Osoba?.Kontakty.OrderByDescending(x => x.ZadanoV).ThenByDescending(x => x.Id)
            .Select(x => x.Telefon).FirstOrDefault(t => t != null);

        return Results.Ok(new OpravaPrihlaskyDto(
            k.Prihlaska.Id, k.Lod.Id, k.Lod.Nazev, k.Lod.CisloPlachty, k.Lod.Typ,
            k.Prihlaska.Kategorie!.Nazev, telefon, duvod, !k.MaHistorii, kategorie));
    }

    private static async Task<IResult> OpravEndpointAsync(
        int lod, OpravaPrihlaskyVstup vstup, ClaimsPrincipal kdo, Rozsahy rozsahy, AppDbContext db,
        TimeProvider cas, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatelId) return Results.Unauthorized();
        var (nenalezeno, chyba) = await OpravAsync(db, cas.GetUtcNow(), uzivatelId, lod, vstup, ct);
        if (nenalezeno) return Results.NotFound();
        return chyba is null ? Results.NoContent() : Results.BadRequest(new ChybaOpravyDto(chyba));
    }

    public static async Task<(bool Nenalezeno, string? Chyba)> OpravAsync(
        AppDbContext db, DateTimeOffset ted, Guid uzivatelId, int lodId, OpravaPrihlaskyVstup v, CancellationToken ct)
    {
        if (await NajdiAsync(db, uzivatelId, lodId, ct) is not { } k) return (true, null);
        if (k.Prihlaska.Stav != StavPrihlasky.KDoplneni) return (false, NeniVracena);

        var lod = k.Lod;
        var nazev = string.IsNullOrWhiteSpace(v.Lod) ? lod.Nazev : v.Lod.Trim();
        var plachta = Prazdne(v.CisloPlachty);
        var typ = Prazdne(v.Typ);
        var nazevKategorie = string.IsNullOrWhiteSpace(v.Kategorie) ? k.Prihlaska.Kategorie!.Nazev : v.Kategorie.Trim();
        var telefon = Prazdne(v.Telefon);
        var vzkaz = Prazdne(v.Vzkaz);

        if (nazev.Length > 120) return (false, "Název lodi má nejvýš 120 znaků.");
        if (plachta?.Length > 20) return (false, "Číslo plachty má nejvýš 20 znaků.");
        if (typ?.Length > 80) return (false, "Typ lodi má nejvýš 80 znaků.");
        if (telefon?.Length > 30) return (false, "Telefon má nejvýš 30 znaků.");

        var meniNazevNeboPlachtu = nazev != lod.Nazev || plachta != lod.CisloPlachty;
        if (meniNazevNeboPlachtu && k.MaHistorii) return (false, NazevURozhodciho);
        if (nazev != lod.Nazev && await db.Lode.AnyAsync(l => l.Nazev == nazev && l.Id != lod.Id, ct))
            return (false, $"Loď {nazev} už v evidenci je. Odliš název, třeba číslem plachty, "
                           + "nebo to napiš rozhodčímu do vzkazu.");

        var kategorie = await db.Kategorie.FirstOrDefaultAsync(
            x => x.SerieId == k.Prihlaska.SerieId && x.Nazev == nazevKategorie, ct);
        if (kategorie is null) return (false, $"Kategorie {nazevKategorie} v ročníku není.");

        // Co se změnilo, slovy rozhodčího — stojí v historii i ve správě.
        var zmeny = new List<string>();
        void Zapis(string co, string? ze, string? na)
        {
            if (ze != na) zmeny.Add($"{co} {ze ?? "–"} → {na ?? "–"}");
        }
        Zapis("název", lod.Nazev, nazev);
        Zapis("plachta", lod.CisloPlachty, plachta);
        Zapis("typ", lod.Typ, typ);
        Zapis("kategorie", k.Prihlaska.Kategorie!.Nazev, kategorie.Nazev);

        var posledni = k.Osoba?.Kontakty.OrderByDescending(x => x.ZadanoV).ThenByDescending(x => x.Id).FirstOrDefault();
        if (k.Osoba is not null && telefon is not null && telefon != posledni?.Telefon
            && Kontakty.Novy(posledni, null, telefon, ted, null) is { } novy)
        {
            k.Osoba.Kontakty.Add(novy);
            zmeny.Add($"telefon {telefon}");
        }

        var duvod = (zmeny.Count > 0 ? "Opraveno: " + string.Join("; ", zmeny) + "." : "Bez změn v údajích.")
                    + (vzkaz is null ? "" : $" Vzkaz: {vzkaz}");
        if (duvod.Length > Zavody.Prihlasky.DuvodNejvic)
            return (false, "Vzkaz je moc dlouhý. Zkrať ho, rozhodčí si ostatní řekne po telefonu.");

        await HistorieLodi.ZamrazAsync(db, lod.Id, ct);
        lod.Nazev = nazev;
        lod.CisloPlachty = plachta;
        lod.Typ = typ;
        k.Prihlaska.KategorieId = kategorie.Id;
        PrihlaskyRocniku.Zmen(k.Prihlaska, StavPrihlasky.Ceka, ted, uzivatelId, rozhodci: false, duvod);

        await db.SaveChangesAsync(ct);
        return (false, null);
    }

    private static string? Prazdne(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
