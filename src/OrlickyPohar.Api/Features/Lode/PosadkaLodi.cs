using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Bodovani;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;
using System.Security.Claims;

namespace OrlickyPohar.Api.Features.Lode;

/// <summary>
/// Člověk lodi, jak ho vidí kapitán v přihlášce (PL1-4, API-4).
/// </summary>
/// <param name="Klic">
/// Stálý identifikátor řádku pro přepínač v přihlášce: <c>u:{účet}</c>,
/// <c>k:{klíč}</c> pro telefon bez účtu, <c>j:{jméno}</c> pro člověka, který
/// jel jen jménem. Posílá se zpátky v <see cref="PrihlaskaKapitanaVstup.Jedou"/>.
/// </param>
/// <param name="Role">Role účtu u lodi; <c>null</c>, když k lodi připojený není (jel jen jménem).</param>
/// <param name="NaposledyJel">Datum poslední regaty, na které jel; <c>null</c> = nejel nebo nevíme.</param>
/// <param name="Jede">Jede na tuhle regatu: podle podané přihlášky, jinak podle minulé regaty.</param>
/// <param name="MaTelefon">Má k lodi spárovaný telefon (stálý klíč).</param>
/// <param name="SmimOdebrat">Přihlášený ho smí od lodi odebrat (jen majitel a kapitán, ne sebe ani je).</param>
/// <param name="Ja">Je to přihlášený sám.</param>
/// <param name="VazbaId">Vazba účtu k lodi, k odebrání přes <c>DELETE /ja/lode/{lod}/pripojeni/{vazba}</c>.</param>
/// <param name="KlicId">Telefon bez účtu, k odebrání přes <c>DELETE /ja/lode/{lod}/klice/{klic}</c>.</param>
public record ClenLodiDto(
    string Klic, string Jmeno, RoleKLodi? Role, DateOnly? NaposledyJel, bool Jede, bool MaTelefon,
    bool SmimOdebrat, bool Ja, int? VazbaId = null, int? KlicId = null);

/// <summary>Posádka lodi pro přihlášku (API-4).</summary>
/// <param name="ParovatJde">
/// Telefon jde k lodi spárovat hned (QR z přihlášky). U lodi, kterou rozhodčí
/// do poháru ještě nepřijal, až po schválení (PO9).
/// </param>
public record PosadkaLodiDto(int LodId, string Lod, bool ParovatJde, IReadOnlyList<ClenLodiDto> Lide);

/// <summary>Pozvánka do posádky z přihlášky: QR a kód k opsání (API-4).</summary>
/// <param name="Adresa">Cesta na webu, která se zabalí do QR: <c>/klic#kod=…</c>.</param>
public record PozvankaLodiDto(string Kod, string KratkyKod, string Adresa, DateTimeOffset PlatiDo);

// Jmeno: čí telefon to je (nepovinné). Serie a Zavod (slugy regaty): u lodi,
// kterou si přihlašující na tu regatu půjčil (z půjčovny nebo od majitele),
// vydá QR jen na ni (NA8-4, Filip 15. 12. 2026).
public record PozvankaLodiVstup(string? Jmeno = null, string? Serie = null, string? Zavod = null);

/// <summary>Proč pozvánka nevznikla (409).</summary>
public record PozvankaLodiChybaDto(string Error);

/// <summary>
/// <b>Posádka lodi s přepínači a QR jako data</b> (API-4 k PL1-4). Jeden
/// seznam lidí lodi — připojené účty, telefony stálé posádky a lidé
/// z minulých regat — nad dnešními vazbami, klíči a posádkami na regatu.
/// Nová evidence lidí nevzniká.
/// <para>
/// <b>Nový člen se přidává jen přes QR</b> (Filip, PL1-10): pozvánka je
/// dnešní stálý klíč k lodi. Kdo appku nemá, je jen v počtu osob na palubě.
/// </para>
/// </summary>
public class PosadkaLodi(AppDbContext db, TimeProvider cas)
{
    /// <summary>QR na regatu, která už skončila nebo se zrušila.</summary>
    public const string RegataSkoncila = "Regata už skončila, QR na ni nejde vystavit.";

    public const string AzPoSchvaleni =
        "Telefony se k lodi připojí, až ji rozhodčí do poháru schválí. Do té doby stačí počet osob na palubě.";

    public static void MapPosadkaLodi(IEndpointRouteBuilder app)
    {
        app.MapGet("/ja/lode/{lod:int}/posadka", SeznamAsync)
            .RequireAuthorization()
            .Produces<PosadkaLodiDto>()
            .WithTags("Lodě")
            .WithSummary("Lidé lodi s přepínačem, kdo jede na regatu")
            .WithDescription(
                "Majitel nebo kapitán. Připojené účty, telefony stálé posádky a lidé z minulých " +
                "regat jedním seznamem. Se `serie` a `zavod` (slugy regaty) říká, kdo na ni jede: podle podané " +
                "přihlášky, jinak podle minulé regaty lodi. Zapnutí a vypnutí se posílá v přihlášce " +
                "(`jedou`).");

        app.MapPost("/ja/lode/{lod:int}/pozvanka", PozviAsync)
            .RequireAuthorization()
            .Produces<PozvankaLodiDto>(StatusCodes.Status201Created)
            .Produces<PozvankaLodiChybaDto>(StatusCodes.Status409Conflict)
            .WithTags("Lodě")
            .WithSummary("QR pro nového člena posádky přímo z přihlášky")
            .WithDescription(
                "Stálý klíč k lodi (pozvánka, 48 h), jako v Mých lodích. Kód je čitelný jen tady. " +
                "Loď, kterou rozhodčí do poháru ještě nepřijal, a půjčovní loď vrací 409 s větou. " +
                "Se `serie` a `zavod` u lodi půjčené na tu regatu (z půjčovny nebo od majitele) vydá " +
                "ten, kdo ji přihlásil, QR jen na ni — po schválení přihlášky.");
    }

    private static async Task<IResult> SeznamAsync(
        int lod, string? serie, string? zavod, ClaimsPrincipal kdo, Rozsahy rozsahy, KliceSprava klice,
        AppDbContext db, PosadkaLodi posadka, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Unauthorized();
        if (!await klice.SmiSpravovatAsync(lod, uzivatel, ct)) return Results.Forbid();
        int? zavodId = null;
        if (!string.IsNullOrEmpty(zavod))
        {
            zavodId = await db.Zavody.Where(z => z.Slug == zavod && z.Serie!.Slug == serie)
                .Select(z => (int?)z.Id).FirstOrDefaultAsync(ct);
            if (zavodId is null) return Results.NotFound();
        }
        return await posadka.NactiAsync(lod, zavodId, uzivatel, ct) is { } dto ? Results.Ok(dto) : Results.NotFound();
    }

    private static async Task<IResult> PozviAsync(
        int lod, PozvankaLodiVstup? vstup, ClaimsPrincipal kdo, Rozsahy rozsahy, KliceSprava klice,
        AppDbContext db, CancellationToken ct)
    {
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Unauthorized();
        var jmeno = string.IsNullOrWhiteSpace(vstup?.Jmeno) ? null : vstup.Jmeno.Trim();
        if (jmeno?.Length > 80) jmeno = jmeno[..80];

        // <b>Půjčená loď na regatu</b> (NA8-4, Filip 15. 12. 2026: „Ano, i půjčená“).
        // Kdo si loď na regatu půjčil, k ní vazbu nemá a stálý klíč dát nesmí;
        // telefony posádky dostanou QR jen na tuhle regatu, až rozhodčí přihlášku schválí.
        if (!string.IsNullOrEmpty(vstup?.Zavod))
        {
            var zavodId = await db.Zavody.Where(z => z.Slug == vstup.Zavod && z.Serie!.Slug == vstup.Serie)
                .Select(z => (int?)z.Id).FirstOrDefaultAsync(ct);
            if (zavodId is null) return Results.NotFound();
            var pujcena = await db.Ucasti
                .Where(u => u.ZavodId == zavodId && u.Prihlaska!.LodId == lod
                            && (u.Druh == DruhLodiNaRegatu.ZPujcovny || u.Druh == DruhLodiNaRegatu.PujcenaOdMajitele))
                .Select(u => new
                {
                    u.Stav,
                    Podatel = u.Zmeny.Where(z => z.Na == StavUcasti.Pozadavek)
                        .OrderByDescending(z => z.Id).Select(z => z.UzivatelId).FirstOrDefault(),
                })
                .FirstOrDefaultAsync(ct);
            if (pujcena is not null && pujcena.Podatel == uzivatel)
            {
                if (pujcena.Stav is not (StavUcasti.Prihlasena or StavUcasti.Potvrzena))
                    return Results.Conflict(new PozvankaLodiChybaDto(AzPoSchvaleni));
                var regata = (await klice.RegatyProKlicAsync(lod, ct)).FirstOrDefault(r => r.ZavodId == zavodId);
                if (regata is null)
                    return Results.Conflict(new PozvankaLodiChybaDto(RegataSkoncila));
                var naRegatu = await klice.PozviAsync(lod, uzivatel, jmeno, ct, regata);
                return Results.Created(
                    $"/ja/lode/{lod}/posadka",
                    new PozvankaLodiDto(naRegatu.Kod, naRegatu.KratkyKod,
                        $"/klic#kod={Uri.EscapeDataString(naRegatu.Kod)}", naRegatu.PlatiDo));
            }
        }

        if (await klice.PujcovniAsync(lod, ct))
            return Results.Conflict(new PozvankaLodiChybaDto(KliceSprava.PujcovniBezStalehoKlice));
        if (!await klice.SmiVydavatAsync(lod, uzivatel, ct))
            return await klice.SmiSpravovatAsync(lod, uzivatel, ct)
                ? Results.Conflict(new PozvankaLodiChybaDto(AzPoSchvaleni))
                : Results.Forbid();

        var p = await klice.PozviAsync(lod, uzivatel, jmeno, ct);
        return Results.Created(
            $"/ja/lode/{lod}/posadka",
            new PozvankaLodiDto(p.Kod, p.KratkyKod, $"/klic#kod={Uri.EscapeDataString(p.Kod)}", p.PlatiDo));
    }

    /// <summary>Klíč řádku pro účet.</summary>
    public static string Ucet(Guid id) => $"u:{id}";

    /// <summary>Klíč řádku pro člověka, který jel jen jménem.</summary>
    public static string Jmenem(string jmeno) => $"j:{jmeno.Trim().ToLowerInvariant()}";

    /// <summary>Kdo se může na regatu zapnout: klíč → jméno a účet.</summary>
    public record Kandidat(string Klic, string Jmeno, Guid? UzivatelId);

    /// <summary>
    /// Posádka lodi. <c>null</c>, když loď neexistuje. Oprávnění kontroluje
    /// volající.
    /// </summary>
    public async Task<PosadkaLodiDto?> NactiAsync(int lodId, int? zavodId, Guid ja, CancellationToken ct)
    {
        var lod = await db.Lode.Where(l => l.Id == lodId)
            .Select(l => new { l.Id, l.Nazev, MajitelUcet = l.Majitel == null ? null : l.Majitel.UserId })
            .FirstOrDefaultAsync(ct);
        if (lod is null) return null;

        var lide = await LideAsync(lodId, ct);

        // Kdo jede: podaná přihláška na tuhle regatu, jinak minulá regata lodi.
        var ucast = zavodId is { } z
            ? await db.Ucasti.Where(u => u.ZavodId == z && u.Prihlaska!.LodId == lodId)
                .Select(u => new { u.Id, Kormidelnik = u.Kormidelnik == null ? null : u.Kormidelnik.UserId })
                .FirstOrDefaultAsync(ct)
            : null;
        var vzor = ucast ?? await db.Ucasti
            .Where(u => u.Prihlaska!.LodId == lodId && (zavodId == null || u.ZavodId != zavodId)
                        && PosadkaNaRegatu.NaRegate.Contains(u.Stav))
            .OrderByDescending(u => u.Zavod!.Datum)
            .Select(u => new { u.Id, Kormidelnik = u.Kormidelnik == null ? null : u.Kormidelnik.UserId })
            .FirstOrDefaultAsync(ct);
        var jedou = new HashSet<string>();
        if (vzor is not null)
        {
            foreach (var c in await db.ClenovePosadky.Where(c => c.UcastId == vzor.Id)
                         .Select(c => new { c.Jmeno, c.UzivatelId }).ToListAsync(ct))
                jedou.Add(c.UzivatelId is { } u ? Ucet(u) : Jmenem(c.Jmeno));
            if (vzor.Kormidelnik is { } k) jedou.Add(Ucet(k));
        }
        // Přihlašující jede vždycky: je kormidelníkem (PL1-5).
        if (ucast is null) jedou.Add(Ucet(ja));

        var smimSpravovat = await db.VazbyKLodim.AnyAsync(v => v.LodId == lodId && v.UzivatelId == ja
            && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan), ct);
        var parovatJde = !await db.Lode.AnyAsync(l => l.Id == lodId && l.Pujcovni, ct)
            && (!await db.Prihlasky.AnyAsync(p => p.LodId == lodId, ct)
                || await db.Prihlasky.AnyAsync(p => p.LodId == lodId
                    && (p.Stav == Serial.StavPrihlasky.Schvalena || p.Stav == Serial.StavPrihlasky.Deaktivovana), ct));

        var serazeni = lide.Values
            .Select(c => c with
            {
                Ja = c.Klic == Ucet(ja),
                Jede = jedou.Contains(c.Klic),
                SmimOdebrat = smimSpravovat && c.Klic != Ucet(ja)
                              && c.Role is not (RoleKLodi.Majitel or RoleKLodi.Kapitan)
                              && (c.VazbaId is not null || c.KlicId is not null),
            })
            .OrderByDescending(c => c.Ja)
            .ThenBy(c => c.Role ?? (RoleKLodi)99)
            .ThenByDescending(c => c.NaposledyJel)
            .ThenBy(c => c.Jmeno, Jmena.Cesky)
            .ToList();
        return new PosadkaLodiDto(lod.Id, lod.Nazev, parovatJde, serazeni);
    }

    /// <summary>Kdo se dá v přihláškách zapnout, podle klíče řádku.</summary>
    public async Task<Dictionary<string, Kandidat>> KandidatiAsync(int lodId, CancellationToken ct) =>
        (await LideAsync(lodId, ct)).Values.ToDictionary(
            c => c.Klic,
            c => new Kandidat(c.Klic, c.Jmeno, c.Klic.StartsWith("u:") ? Guid.Parse(c.Klic[2..]) : null));

    private async Task<Dictionary<string, ClenLodiDto>> LideAsync(int lodId, CancellationToken ct)
    {
        var lide = new Dictionary<string, ClenLodiDto>();

        var vazby = await db.VazbyKLodim
            .Where(v => v.LodId == lodId && v.Role != RoleKLodi.Fanousek)
            .Select(v => new
            {
                v.Id, v.UzivatelId, v.Role,
                Osoba = db.Osoby.Where(o => o.UserId == v.UzivatelId)
                    .Select(o => o.Jmeno + " " + o.Prijmeni).FirstOrDefault(),
                Ucet = v.Uzivatel!.Zobrazovane,
            })
            .ToListAsync(ct);
        foreach (var v in vazby)
            lide[Ucet(v.UzivatelId)] = new ClenLodiDto(
                Ucet(v.UzivatelId), v.Osoba ?? v.Ucet, v.Role, null, false, false, false, false, VazbaId: v.Id);

        // Stálé telefony: účet z appky splyne s vazbou, telefon bez účtu je řádek sám.
        var klice = await db.Klice
            .Where(k => k.LodId == lodId && k.ZavodId == null && k.OdebranV == null)
            .Select(k => new { k.Id, k.Jmeno, k.DrzitelUcetId, Ucet = db.Uzivatele.Where(u => u.Id == k.DrzitelUcetId).Select(u => u.Zobrazovane).FirstOrDefault() })
            .ToListAsync(ct);
        foreach (var k in klice)
        {
            if (k.DrzitelUcetId is { } u)
            {
                var klic = Ucet(u);
                lide[klic] = lide.TryGetValue(klic, out var c)
                    ? c with { MaTelefon = true }
                    : new ClenLodiDto(klic, k.Ucet ?? k.Jmeno ?? "Telefon", null, null, false, true, false, false,
                        KlicId: k.Id);
            }
            else
                lide[$"k:{k.Id}"] = new ClenLodiDto(
                    $"k:{k.Id}", k.Jmeno ?? "Telefon bez jména", null, null, false, true, false, false, KlicId: k.Id);
        }

        // Lidé z minulých regat (posádka na regatu) a kormidelníci s účtem.
        var odkdy = DateOnly.FromDateTime(cas.GetUtcNow().UtcDateTime).AddYears(-2);
        var jeli = await db.ClenovePosadky
            .Where(c => c.Ucast!.Prihlaska!.LodId == lodId && c.Ucast.Zavod!.Datum >= odkdy)
            .Select(c => new { c.Jmeno, c.UzivatelId, c.Ucast!.Zavod!.Datum })
            .ToListAsync(ct);
        var kormidelnici = await db.Ucasti
            .Where(u => u.Prihlaska!.LodId == lodId && u.Zavod!.Datum >= odkdy && u.Kormidelnik!.UserId != null
                        && PosadkaNaRegatu.NaRegate.Contains(u.Stav))
            .Select(u => new
            {
                Jmeno = u.Kormidelnik!.Jmeno + " " + u.Kormidelnik.Prijmeni, UzivatelId = u.Kormidelnik.UserId,
                u.Zavod!.Datum,
            })
            .ToListAsync(ct);
        foreach (var j in jeli.Concat(kormidelnici).OrderBy(j => j.Datum))
        {
            var klic = j.UzivatelId is { } u ? Ucet(u) : Jmenem(j.Jmeno);
            lide[klic] = lide.TryGetValue(klic, out var c)
                ? c with { NaposledyJel = j.Datum }
                : new ClenLodiDto(klic, j.Jmeno.Trim(), null, j.Datum, false, false, false, false);
        }
        return lide;
    }
}
