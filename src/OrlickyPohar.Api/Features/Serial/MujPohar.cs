using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Spolecne;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;
using System.Security.Claims;

namespace OrlickyPohar.Api.Features.Serial;

/// <summary>Ročník, ke kterému se stav vztahuje.</summary>
public record RocnikKapitanaDto(string Slug, string Nazev, int Rok);

/// <summary>Nejbližší vypsaná regata ročníku a kde v ní loď je.</summary>
public record RegataKapitanaDto(string Slug, string Nazev, DateOnly Datum, StavUcasti? Ucast);

/// <summary>
/// Jedna loď přihlášeného, jak ji vidí kapitán: role, stav v poháru, od kdy
/// a proč, a nejbližší regata.
/// </summary>
public record LodKapitanaDto(
    int LodId,
    string Nazev,
    string? CisloPlachty,
    RoleKLodi Role,
    StavPrihlasky? Stav,
    DateTimeOffset? OdKdy,
    string? Duvod,
    string? Kategorie,
    int? LoniRok,
    RegataKapitanaDto? Regata,
    // Loď do poháru ještě nikdy nepřijatá: posádku připojit smí, telefony
    // spáruje až po schválení (ZAVER bod 12). Stejné pravidlo jako
    // `KliceSprava.SmiVydavatAsync`, ať karta nenabídne, co server odmítne.
    bool TelefonyAzPoSchvaleni = false);

/// <summary>Žádost o převzetí lodi, o které ještě nikdo nerozhodl.</summary>
public record PrevzetiKapitanaDto(string Lod, DateTimeOffset PodanV, StavPrihlasky? Stav);

/// <summary>Celý stav kapitána v poháru na jednom místě.</summary>
public record MujPoharDto(
    RocnikKapitanaDto? Rocnik,
    IReadOnlyList<string> Rozhodci,
    IReadOnlyList<LodKapitanaDto> Lode,
    IReadOnlyList<PrevzetiKapitanaDto> Prevzeti,
    IReadOnlyList<PredanaLodDto>? Predane = null,
    // Komu se ozvat, když ročník rozhodčího nemá: správci ročníku, a není-li
    // ani ten, správci webu (Filip 11. 12. 2026, „ozvi se ukáže toho, kdo
    // s tím může hnout"). S rozhodčím je prázdné.
    IReadOnlyList<string>? Spravci = null);

/// <summary>
/// Loď, kterou rozhodčí předal jinému majiteli (ZAVER bod 4): dosavadní
/// majitel v Mých lodích uvidí, kam odešla, kdo to udělal a kdy.
/// </summary>
public record PredanaLodDto(string Lod, string Komu, string? Rozhodl, DateTimeOffset Kdy);

/// <summary>
/// <c>GET /ja/pohar</c> — kde je kapitán v poháru (závěr konzilia
/// <c>docs/konzilium/vstup-kapitana/ZAVER.md</c>, bod 1).
/// <para>
/// <b>Proč to existuje.</b> Po registraci kapitán četl „Čekáš na schválení“
/// a pak ticho: <i>Moje lodě</i> ukazovaly jen roli, appka nic. Stav lodi
/// v ročníku se dal zjistit jedině ze správy, kam kapitán nesmí. Tenhle
/// endpoint vrací totéž, co vidí rozhodčí, jen z pohledu lodi: stav, od kdy,
/// důvod vrácení nebo odmítnutí doslova a kdo rozhoduje.
/// </para>
/// <para>
/// <b>Aktuální ročník</b> je nejnovější publikovaný. Loď, která v něm není
/// a jela některý dřívější, nese <see cref="LodKapitanaDto.LoniRok"/> — web
/// z toho dělá výzvu k obnově.
/// </para>
/// <para>
/// <b>Kontakt na rozhodčího tu zatím není</b>, jen jméno: čí kontakt
/// a komu ho ukázat, čeká na Filipa (ZAVER, „Co čeká na Filipa“ 1).
/// </para>
/// </summary>
public static class MujPohar
{
    public static void MapMujPohar(this IEndpointRouteBuilder app)
    {
        app.MapGet("/ja/pohar", EndpointAsync)
            .RequireAuthorization()
            .Produces<MujPoharDto>()
            .WithTags("Přihlášky")
            .WithSummary("Vrátí stav lodí přihlášeného v aktuálním ročníku poháru")
            .WithDescription(
                "Lodě přihlášeného s rolí, stavem přihlášky do poháru, od kdy, důvodem vrácení " +
                "nebo odmítnutí a nejbližší regatou; k tomu čekající žádosti o převzetí a jména " +
                "rozhodčích ročníku.");
    }

    private static async Task<IResult> EndpointAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, AppDbContext db, TimeProvider cas, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatelId) return Results.Unauthorized();
        return Results.Ok(await NactiAsync(db, uzivatelId, cas.GetUtcNow(), ct));
    }

    public static async Task<MujPoharDto> NactiAsync(
        AppDbContext db, Guid uzivatelId, DateTimeOffset ted, CancellationToken ct)
    {
        var rocnik = await db.Serie.Where(s => s.Publikovano)
            .OrderByDescending(s => s.Rok).ThenByDescending(s => s.Id)
            .Select(s => new { s.Id, s.Slug, s.Nazev, s.Rok })
            .FirstOrDefaultAsync(ct);

        var vazby = await db.VazbyKLodim.Where(v => v.UzivatelId == uzivatelId)
            .OrderBy(v => v.Role).ThenBy(v => v.Lod!.Nazev)
            .Select(v => new { v.LodId, v.Lod!.Nazev, v.Lod.CisloPlachty, v.Role })
            .ToListAsync(ct);
        var lodIds = vazby.Select(v => v.LodId).ToList();

        // Všechny přihlášky mých lodí napříč ročníky — kvůli loňské lodi.
        var prihlasky = await db.Prihlasky
            .Where(p => lodIds.Contains(p.LodId) && p.Serie!.Publikovano)
            .Select(p => new
            {
                p.Id,
                p.LodId,
                p.SerieId,
                p.Serie!.Rok,
                p.Stav,
                Kategorie = p.Kategorie!.Nazev,
                Posledni = p.Zmeny.OrderByDescending(z => z.Kdy).ThenByDescending(z => z.Id)
                    .Select(z => new { z.Kdy, z.Duvod, z.Na }).FirstOrDefault(),
            })
            .ToListAsync(ct);

        var bezSchvaleni = (await db.Prihlasky
                .Where(p => lodIds.Contains(p.LodId))
                .GroupBy(p => p.LodId)
                .Where(g => !g.Any(p => p.Stav == StavPrihlasky.Schvalena || p.Stav == StavPrihlasky.Deaktivovana))
                .Select(g => g.Key)
                .ToListAsync(ct))
            .ToHashSet();

        var dnes = Praha.Den(ted);
        var regata = rocnik is null
            ? null
            : await db.Zavody
                .Where(z => z.SerieId == rocnik.Id && z.Publikovano && (z.DatumKonce ?? z.Datum) >= dnes)
                .OrderBy(z => z.Datum)
                .Select(z => new { z.Id, z.Slug, z.Nazev, z.Datum })
                .FirstOrDefaultAsync(ct);
        var ucasti = regata is null
            ? []
            : await db.Ucasti.Where(u => u.ZavodId == regata.Id && lodIds.Contains(u.Prihlaska!.LodId))
                .Select(u => new { u.Prihlaska!.LodId, u.Stav })
                .ToListAsync(ct);

        var lode = vazby.Select(v =>
        {
            var tady = rocnik is null ? null : prihlasky.FirstOrDefault(p => p.LodId == v.LodId && p.SerieId == rocnik.Id);
            var loni = tady is null
                ? prihlasky.Where(p => p.LodId == v.LodId && p.Stav == StavPrihlasky.Schvalena)
                    .OrderByDescending(p => p.Rok).FirstOrDefault()?.Rok
                : null;
            // Důvod jen u stavu, který ho nese, a jen z poslední změny
            // do toho stavu — starý důvod vrácení po schválení neplatí.
            var duvod = tady is { Stav: StavPrihlasky.KDoplneni or StavPrihlasky.Odmitnuta or StavPrihlasky.Deaktivovana }
                        && tady.Posledni?.Na == tady.Stav
                ? tady.Posledni?.Duvod
                : null;
            RegataKapitanaDto? r = tady is not null && regata is not null
                ? new RegataKapitanaDto(regata.Slug, regata.Nazev, regata.Datum,
                    ucasti.Where(u => u.LodId == v.LodId).Select(u => (StavUcasti?)u.Stav).FirstOrDefault())
                : null;
            return new LodKapitanaDto(
                v.LodId, v.Nazev, v.CisloPlachty, v.Role,
                tady?.Stav, tady?.Posledni?.Kdy, duvod, tady?.Kategorie, loni, r,
                bezSchvaleni.Contains(v.LodId));
        }).ToList();

        var prevzeti = await db.Naroky
            .Where(n => n.UzivatelId == uzivatelId && n.Prevzeti && n.RozhodnutoV == null)
            .OrderBy(n => n.PodanV)
            .Select(n => new
            {
                n.Lod!.Nazev,
                n.PodanV,
                Stav = rocnik == null
                    ? null
                    : db.Prihlasky.Where(p => p.LodId == n.LodId && p.SerieId == rocnik.Id)
                        .Select(p => (StavPrihlasky?)p.Stav).FirstOrDefault(),
            })
            .ToListAsync(ct);

        var rozhodci = rocnik is null
            ? []
            : await db.Opravneni.Where(o => o.Role == Role.Rozhodci && o.SerieId == rocnik.Id && o.ZavodId == null)
                .OrderBy(o => o.UdelenoV)
                .Select(o => o.Uzivatel!.Zobrazovane)
                .Distinct()
                .ToListAsync(ct);

        var spravci = rocnik is null || rozhodci.Count > 0
            ? []
            : await db.Opravneni
                .Where(o => o.Role == Role.Spravce && o.ZavodId == null
                            && (o.SerieId == rocnik.Id || o.SerieId == null))
                .OrderBy(o => o.SerieId == null).ThenBy(o => o.UdelenoV)
                .Select(o => new { o.SerieId, o.Uzivatel!.Zobrazovane })
                .ToListAsync(ct);
        var komuSeOzvat = spravci.Any(s => s.SerieId != null)
            ? spravci.Where(s => s.SerieId != null).Select(s => s.Zobrazovane).Distinct().ToList()
            : spravci.Select(s => s.Zobrazovane).Distinct().ToList();

        // Předané lodě za poslední rok; vrácené předání se neukazuje.
        var predane = await db.Naroky
            .Where(n => n.Prevzeti && n.Prijat && n.VracenoV == null && n.RozhodnutoV > ted.AddYears(-1)
                        && n.PredchoziMajitel!.UserId == uzivatelId && n.UzivatelId != uzivatelId)
            .OrderByDescending(n => n.RozhodnutoV)
            .Select(n => new PredanaLodDto(
                n.Lod!.Nazev, n.Uzivatel!.Zobrazovane,
                n.Rozhodl == null ? null : n.Rozhodl.Zobrazovane, n.RozhodnutoV!.Value))
            .ToListAsync(ct);

        return new MujPoharDto(
            rocnik is null ? null : new RocnikKapitanaDto(rocnik.Slug, rocnik.Nazev, rocnik.Rok),
            rozhodci,
            lode,
            prevzeti.Select(p => new PrevzetiKapitanaDto(p.Nazev, p.PodanV, p.Stav)).ToList(),
            predane,
            komuSeOzvat);
    }
}
