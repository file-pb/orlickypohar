using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Bodovani;
using OrlickyPohar.Api.Features.Sprava;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Stav přihlášky lodi na regatu, jak ho vidí kapitán (PL4): čtyři slova
/// místo osmi stavů účasti. Prezence, nedostavení i vyloučení jsou pro
/// kapitána pořád „schváleno“, o tom mluví výsledky.
/// </summary>
public enum StavMojePrihlasky
{
    Ceka,
    Vraceno,
    Schvaleno,
    Neprijato,
}

/// <summary>
/// Jedna loď na jedné regatě ročníku (API-1). Bez stavu znamená, že loď
/// na regatu přihlášená není; <c>ProcNejde</c> pak říká, proč ji přihlásit
/// nejde, a u přihlášené, proč ji nejde upravit.
/// </summary>
/// <param name="Duvod">Důvod vrácení nebo nepřijetí, jak ho napsal rozhodčí.</param>
/// <param name="Pujcena">Loď není moje, přihlásil jsem ji z půjčovny.</param>
public record MojePrihlaskaDto(
    string Zavod,
    int LodId,
    string Lod,
    StavMojePrihlasky? Stav,
    string? Duvod,
    DateTimeOffset? OdeslanoV,
    DateTimeOffset? RozhodnutoV,
    bool SmiUpravit,
    string? ProcNejde,
    bool Pujcena = false);

/// <summary>
/// <b>Moje přihlášky v ročníku</b> (API-1, PL4, 14. 12. 2026): kalendář
/// u každé regaty ukáže, jak na ni stojí moje lodě, a appka (ZA2, ZA7)
/// totéž. Řádek je loď × regata: lodě, kde jsem majitel nebo kapitán, na
/// každé regatě poháru, a k tomu lodě z půjčovny, které jsem přihlásil já.
/// </summary>
public static class MojePrihlasky
{
    public static void MapMojePrihlasky(this IEndpointRouteBuilder app) =>
        app.MapGet("/ja/serie/{serie}/prihlasky", SeznamAsync)
            .RequireAuthorization()
            .Produces<List<MojePrihlaskaDto>>()
            .Produces(StatusCodes.Status404NotFound)
            .WithTags("Přihlášky")
            .WithSummary("Moje lodě na regatách ročníku a jak stojí jejich přihlášky")
            .WithDescription(
                "Řádek za každou loď přihlášeného (majitel, kapitán) a každou zveřejněnou regatu poháru, "
                + "a za loď z půjčovny, kterou přihlásil sám. Stav jedním slovem (`Ceka`, `Vraceno`, "
                + "`Schvaleno`, `Neprijato`, prázdný = nepřihlášená), důvod vrácení nebo nepřijetí, "
                + "kdy odešla a kdy se rozhodlo, jestli ji jde upravit a proč ne.");

    /// <summary>Stav účasti slovem pro kapitána. Odhlášená je jako nepřihlášená.</summary>
    public static StavMojePrihlasky? Slovem(StavUcasti? stav) => stav switch
    {
        StavUcasti.Pozadavek => StavMojePrihlasky.Ceka,
        StavUcasti.KDoplneni => StavMojePrihlasky.Vraceno,
        StavUcasti.Odmitnuta => StavMojePrihlasky.Neprijato,
        StavUcasti.Prihlasena or StavUcasti.Potvrzena or StavUcasti.Nedostavila or StavUcasti.Vyloucena
            => StavMojePrihlasky.Schvaleno,
        _ => null,
    };

    private static async Task<IResult> SeznamAsync(
        string serie, ClaimsPrincipal kdo, Rozsahy rozsahy, AppDbContext db, PrihlaskySprava sprava,
        CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } ja) return Results.Unauthorized();
        var serieId = await db.Serie.Where(s => s.Slug == serie && s.Publikovano)
            .Select(s => (int?)s.Id).FirstOrDefaultAsync(ct);
        if (serieId is null) return Results.NotFound();
        return Results.Ok(await NactiAsync(db, sprava, serieId.Value, ja, ct));
    }

    public static async Task<List<MojePrihlaskaDto>> NactiAsync(
        AppDbContext db, PrihlaskySprava sprava, int serieId, Guid ja, CancellationToken ct)
    {
        var regaty = await db.Zavody
            .Where(z => z.SerieId == serieId && z.Publikovano && z.Druh == DruhZastavky.Pohar)
            .OrderBy(z => z.Datum).ThenBy(z => z.Poradi)
            .Select(z => new { z.Id, z.Slug, z.Stav })
            .ToListAsync(ct);
        if (regaty.Count == 0) return [];
        var idRegat = regaty.Select(r => r.Id).ToList();

        var mojeLode = await db.Lode
            .Where(l => (l.Majitel != null && l.Majitel.UserId == ja)
                        || db.VazbyKLodim.Any(v => v.LodId == l.Id && v.UzivatelId == ja
                                                   && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan)))
            .Select(l => new
            {
                l.Id, l.Nazev,
                Rocnik = db.Prihlasky.Where(p => p.LodId == l.Id && p.SerieId == serieId)
                    .Select(p => (StavPrihlasky?)p.Stav).FirstOrDefault(),
            })
            .ToListAsync(ct);
        var idMojich = mojeLode.Select(l => l.Id).ToList();

        // Účasti mých lodí a k nim účasti, které jsem poslal sám (půjčovní loď).
        var ucasti = await db.Ucasti
            .Where(u => idRegat.Contains(u.ZavodId)
                        && (idMojich.Contains(u.Prihlaska!.LodId)
                            || u.Zmeny.Any(z => z.Na == StavUcasti.Pozadavek && z.UzivatelId == ja)))
            .Select(u => new
            {
                u.ZavodId, u.Prihlaska!.LodId, Lod = u.Prihlaska.Lod!.Nazev, u.Stav, u.PodanoV,
                Posledni = u.Zmeny.Where(z => z.Na == u.Stav).OrderByDescending(z => z.Id)
                    .Select(z => new { z.Kdy, z.Duvod }).FirstOrDefault(),
            })
            .ToListAsync(ct);

        // Proč na regatu nejde: stav regaty, nebo už proběhla rozprava.
        var zamceno = new Dictionary<int, string?>();
        foreach (var r in regaty)
            zamceno[r.Id] = Prihlasky.ProcNejdeNaZavod(r.Stav)
                            ?? (await sprava.PoRozpraveAsync(r.Id, ct) ? PrihlaskySprava.PoRozpraveZavreno : null);

        MojePrihlaskaDto Radek(string zavod, int zavodId, int lodId, string lod, StavPrihlasky? rocnik, bool pujcena)
        {
            var u = ucasti.FirstOrDefault(x => x.ZavodId == zavodId && x.LodId == lodId);
            var stav = Slovem(u?.Stav);
            var zamek = zamceno[zavodId];
            return new MojePrihlaskaDto(
                zavod, lodId, lod, stav,
                stav is StavMojePrihlasky.Vraceno or StavMojePrihlasky.Neprijato ? u?.Posledni?.Duvod : null,
                stav is null ? null : u!.PodanoV,
                stav is null or StavMojePrihlasky.Ceka ? null : u!.Posledni?.Kdy,
                SmiUpravit: stav is StavMojePrihlasky.Ceka or StavMojePrihlasky.Vraceno or StavMojePrihlasky.Schvaleno
                            && zamek is null,
                ProcNejde: stav is null ? zamek ?? (pujcena ? null : PrihlaskaKapitana.ProcNeRocnik(rocnik))
                    : stav == StavMojePrihlasky.Neprijato ? null : zamek,
                Pujcena: pujcena);
        }

        var vysledek = new List<MojePrihlaskaDto>();
        foreach (var r in regaty)
        {
            foreach (var l in mojeLode.OrderBy(l => l.Nazev, Jmena.Cesky))
                vysledek.Add(Radek(r.Slug, r.Id, l.Id, l.Nazev, l.Rocnik, pujcena: false));
            foreach (var u in ucasti
                         .Where(u => u.ZavodId == r.Id && !idMojich.Contains(u.LodId) && Slovem(u.Stav) is not null)
                         .OrderBy(u => u.Lod, Jmena.Cesky))
                vysledek.Add(Radek(r.Slug, r.Id, u.LodId, u.Lod, null, pujcena: true));
        }
        return vysledek;
    }
}
