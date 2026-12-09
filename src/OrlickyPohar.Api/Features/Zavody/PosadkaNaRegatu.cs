using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Člověk v posádce lodi na regatu, jak ho vidí správa.</summary>
/// <param name="MaUcet">Je to účet, ne jen jméno — jen takového jde poznat u druhé lodi.</param>
public record ClenPosadkyNaRegatuDto(int Id, string Jmeno, PuvodClena Puvod, bool MaUcet);

/// <summary>
/// <b>Na regatě jedna role</b> (Filip, 9. 12. 2026, ZÁVĚR posádka na regatu,
/// oddíl „Upřesnil Filip… odpoledne"). Kdo na regatu přihlásil svou loď
/// a kormidluje ji, do posádky jiné lodi téže regaty nepatří. Kde se to
/// sejde, rozhodne rozhodčí nebo pořadatel; systém volbu nabídne, sám
/// nevolí.
/// <para>
/// <b>Osobu pozná jen podle účtu</b>, nikdy podle jména. Kormidelník lodi A
/// je osoba s účtem (<c>Osoba.UserId</c>), člen posádky lodi B nese účet
/// z telefonu. Dočasný kapitán — majitel půjčí loď a jede jinde — konflikt
/// nevyvolá, protože kormidelníkem lodi A je pak někdo jiný.
/// </para>
/// </summary>
public class PosadkaNaRegatu(AppDbContext db, TimeProvider cas)
{
    /// <summary>Účast, se kterou loď na regatu jede, nebo se na ni chystá.</summary>
    public static readonly StavUcasti[] NaRegate =
        [StavUcasti.Pozadavek, StavUcasti.KDoplneni, StavUcasti.Prihlasena, StavUcasti.Potvrzena];

    public const int JmenoNejvic = 120;

    /// <summary>
    /// Loď, kterou tenhle účet na regatě kormidluje jako kapitán — jiná než
    /// <paramref name="kromeUcastId"/>. <c>null</c>, když žádnou.
    /// </summary>
    public Task<string?> KapitanJinde(Guid uzivatelId, int zavodId, int kromeUcastId, CancellationToken ct) =>
        db.Ucasti
            .Where(u => u.ZavodId == zavodId && u.Id != kromeUcastId && NaRegate.Contains(u.Stav)
                && u.Kormidelnik != null && u.Kormidelnik.UserId == uzivatelId)
            .Select(u => u.Prihlaska!.Lod!.Nazev)
            .FirstOrDefaultAsync(ct);

    /// <summary>Věta, proč člověka do posádky přidat nejde.</summary>
    public static string VetaKapitanJinde(string lod) =>
        $"Na tuhle regatu jedeš jako kapitán lodi {lod}. Do posádky jiné lodi tě přidat nejde. "
        + "Když máš jet tady, domluv se s rozhodčím.";

    /// <summary>
    /// Zapíše člověka do posádky na regatu. Účet, který tam už je, se
    /// nezdvojí. Volající předem zkontroloval <see cref="KapitanJinde"/>.
    /// </summary>
    public async Task PridejAsync(
        int ucastId, string jmeno, Guid? uzivatelId, PuvodClena puvod, Guid? zapsal, CancellationToken ct)
    {
        if (uzivatelId is { } u
            && await db.ClenovePosadky.AnyAsync(c => c.UcastId == ucastId && c.UzivatelId == u, ct))
            return;
        var j = jmeno.Trim();
        db.ClenovePosadky.Add(new ClenPosadky
        {
            UcastId = ucastId,
            Jmeno = j.Length > JmenoNejvic ? j[..JmenoNejvic] : j,
            UzivatelId = uzivatelId,
            Puvod = puvod,
            ZapsanoV = cas.GetUtcNow(),
            ZapsalId = zapsal,
        });
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// Kapitán přihlásil svou loď: <b>z posádek jiných lodí téže regaty
    /// vypadne</b> (Filip, 9. 12.: „staví si vlastní"). Vrací názvy lodí,
    /// odkud vypadl, ať to jde napsat do historie.
    /// </summary>
    public async Task<List<string>> VyradZJinychAsync(
        Guid uzivatelId, int zavodId, int kromeUcastId, CancellationToken ct)
    {
        var clenove = await db.ClenovePosadky
            .Include(c => c.Ucast!).ThenInclude(u => u.Prihlaska!).ThenInclude(p => p.Lod)
            .Where(c => c.UzivatelId == uzivatelId && c.Ucast!.ZavodId == zavodId && c.UcastId != kromeUcastId)
            .ToListAsync(ct);
        if (clenove.Count == 0) return [];
        db.ClenovePosadky.RemoveRange(clenove);
        await db.SaveChangesAsync(ct);
        return [.. clenove.Select(c => c.Ucast!.Prihlaska!.Lod!.Nazev)];
    }

    /// <summary>
    /// Posádka na regatu po účastech, pro správu.
    /// </summary>
    public async Task<Dictionary<int, List<ClenPosadkyNaRegatuDto>>> ClenoveAsync(int zavodId, CancellationToken ct) =>
        (await db.ClenovePosadky
            .Where(c => c.Ucast!.ZavodId == zavodId)
            .OrderBy(c => c.ZapsanoV)
            .Select(c => new { c.UcastId, Dto = new ClenPosadkyNaRegatuDto(c.Id, c.Jmeno, c.Puvod, c.UzivatelId != null) })
            .ToListAsync(ct))
        .GroupBy(x => x.UcastId)
        .ToDictionary(g => g.Key, g => g.Select(x => x.Dto).ToList());

    /// <summary>
    /// <b>Konflikty rolí na regatě</b>, po účastech: člen posádky, který na
    /// téže regatě kormidluje vlastní přihlášenou loď. Klíč je účast lodi,
    /// v jejíž posádce je; hodnota věta pro rozhodčího a id člena.
    /// </summary>
    public async Task<Dictionary<int, List<(int ClenId, string Veta)>>> KonfliktyAsync(
        int zavodId, CancellationToken ct)
    {
        var kapitani = await db.Ucasti
            .Where(u => u.ZavodId == zavodId && NaRegate.Contains(u.Stav)
                && u.Kormidelnik != null && u.Kormidelnik.UserId != null)
            .Select(u => new { u.Id, UserId = u.Kormidelnik!.UserId!.Value, Lod = u.Prihlaska!.Lod!.Nazev })
            .ToListAsync(ct);
        if (kapitani.Count == 0) return [];
        var ucty = kapitani.Select(k => k.UserId).ToList();

        var clenove = await db.ClenovePosadky
            .Where(c => c.Ucast!.ZavodId == zavodId && NaRegate.Contains(c.Ucast.Stav)
                && c.UzivatelId != null && ucty.Contains(c.UzivatelId.Value))
            .Select(c => new { c.Id, c.UcastId, c.Jmeno, UzivatelId = c.UzivatelId!.Value })
            .ToListAsync(ct);

        var vysledek = new Dictionary<int, List<(int, string)>>();
        foreach (var c in clenove)
        {
            var k = kapitani.FirstOrDefault(k => k.UserId == c.UzivatelId && k.Id != c.UcastId);
            if (k is null) continue;
            var veta = $"{c.Jmeno} je v posádce a zároveň kapitánem lodi {k.Lod}. Rozhodni, kde jede.";
            if (!vysledek.TryGetValue(c.UcastId, out var seznam)) vysledek[c.UcastId] = seznam = [];
            seznam.Add((c.Id, veta));
        }
        return vysledek;
    }

    /// <summary>
    /// Pořadatel nebo rozhodčí vyřadí člověka z posádky lodi na regatu.
    /// <c>false</c>, když takový člen u té regaty není.
    /// </summary>
    public async Task<bool> VyradAsync(int zavodId, int clenId, CancellationToken ct)
    {
        var c = await db.ClenovePosadky.FirstOrDefaultAsync(
            c => c.Id == clenId && c.Ucast!.ZavodId == zavodId, ct);
        if (c is null) return false;
        db.ClenovePosadky.Remove(c);
        await db.SaveChangesAsync(ct);
        return true;
    }
}
