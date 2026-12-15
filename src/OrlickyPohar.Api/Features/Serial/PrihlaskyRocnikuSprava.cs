using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Features.Serial;

/// <summary>Jedna loď v přehledu přihlášek ročníku.</summary>
public record PrihlaskaRocnikuDto(
    int Id,
    int LodId,
    string Lod,
    string? CisloPlachty,
    string? Typ,
    string Kategorie,
    string Majitel,
    StavPrihlasky Stav,
    /// <summary>Důvod poslední změny — co má kapitán doplnit, proč odmítnutá.</summary>
    string? Duvod,
    DateTimeOffset? Zmeneno,
    /// <summary>Naposledy rozhodl rozhodčí. Pořadatel to nepřepíše.</summary>
    bool RozhodlRozhodci,
    bool MaVysledky,
    /// <summary>Kam smí loď přepnout ten, kdo se ptá.</summary>
    IReadOnlyList<StavPrihlasky> Moznosti,
    /// <summary>Smí ji ten, kdo se ptá, vyndat z poháru (jen bez výsledků)?</summary>
    bool SmiVyndat,
    /// <summary>Účet majitele lodi; <c>null</c>, když majitel účet nemá.</summary>
    UcetMajiteleDto? Ucet = null,
    /// <summary>Čekající žádost o převzetí lodi (<see cref="PrevzetiLodi"/>), nebo <c>null</c>.</summary>
    PrevzetiDto? Prevzeti = null,
    /// <summary>Telefon z posledního kontaktu majitele, nebo <c>null</c>.</summary>
    string? Telefon = null,
    /// <summary>Poslední předání lodi, které jde vrátit (jen rozhodčí), nebo <c>null</c>.</summary>
    PredaniDto? Predani = null,
    /// <summary>Dřívější jména lodi z uzavřených ročníků (ZAVER bod 11), nejnovější první.</summary>
    IReadOnlyList<string>? Drive = null,
    /// <summary>Poznávací znak lodi (PL15), nebo <c>null</c>.</summary>
    string? Znak = null);

/// <summary>Předání lodi rozhodčím: komu, od koho a kdy (ZAVER bod 4).</summary>
public record PredaniDto(string Komu, string Od, DateTimeOffset Kdy);

/// <summary>
/// Účet majitele lodi, jak ho vidí rozhodčí při schvalování. Nepotvrzený
/// e-mail znamená, že účet mohl založit kdokoliv na cizí adresu.
/// </summary>
/// <param name="EmailOvereno"><c>null</c> = nevíme (přihlásil se naposledy před 5. 12. 2026).</param>
public record UcetMajiteleDto(string? Email, bool? EmailOvereno);

/// <summary>
/// Přehled přihlášek ročníku: dvě fronty k vyřízení nahoře a pod nimi
/// všechny lodě. Počty jsou tu zvlášť, aby je úvodní stránka správy nemusela
/// počítat ze seznamu.
/// </summary>
public record PrihlaskyRocnikuDto(PrihlaskyRocniku.Kdo Role, int Ceka, int KDoplneni, List<PrihlaskaRocnikuDto> Lode);

/// <summary>Nový stav lodi v ročníku. Důvod je povinný u vrácení a odmítnutí.</summary>
/// <param name="Kategorie">
/// Jen při schválení: kategorie, ve které loď pojede. Kapitán ji navrhl,
/// rozhodčí ji schválením potvrdí, nebo změní (Filip, 5. 12. 2026).
/// Prázdná nechá navrženou.
/// </param>
public record ZmenaPrihlaskyVstup(StavPrihlasky Stav, string? Duvod, string? Kategorie = null);

/// <summary>
/// Schvalování, deaktivace a vyndání lodi z ročníku. Pravidla jsou
/// v <see cref="PrihlaskyRocniku"/>, tady je jen databáze kolem nich.
/// </summary>
public class PrihlaskyRocnikuSprava(AppDbContext db, TimeProvider cas, ILogger<PrihlaskyRocnikuSprava> log)
{
    public async Task<PrihlaskyRocnikuDto> SeznamAsync(int serieId, PrihlaskyRocniku.Kdo kdo, CancellationToken ct)
    {
        var lode = await NactiAsync(serieId, null, kdo, ct);
        return new PrihlaskyRocnikuDto(
            kdo,
            lode.Count(l => l.Stav == StavPrihlasky.Ceka),
            lode.Count(l => l.Stav == StavPrihlasky.KDoplneni),
            lode);
    }

    /// <summary>
    /// Přepne loď v ročníku. Vrací (<c>null</c>, <c>null</c>), když loď
    /// v ročníku není.
    /// </summary>
    public async Task<(PrihlaskaRocnikuDto? Lod, string? Chyba)> PrepniAsync(
        int serieId, int prihlaskaId, ZmenaPrihlaskyVstup vstup, PrihlaskyRocniku.Kdo kdo, Guid uzivatel,
        CancellationToken ct)
    {
        var prihlaska = await db.Prihlasky
            .FirstOrDefaultAsync(p => p.Id == prihlaskaId && p.SerieId == serieId, ct);
        if (prihlaska is null) return (null, null);

        var rozhodl = await RozhodlRozhodciAsync(prihlaska.Id, ct);
        if (PrihlaskyRocniku.ProcNejdePrepnout(prihlaska.Stav, vstup.Stav, kdo, rozhodl) is { } chyba)
            return (null, chyba);

        if (prihlaska.Stav != vstup.Stav)
        {
            if (PrihlaskyRocniku.ProcNejdeDuvod(vstup.Stav, vstup.Duvod) is { } chybaDuvodu)
                return (null, chybaDuvodu);

            // Kategorie navržená kapitánem se potvrzuje, nebo mění schválením.
            // Jindy se loď přeřazuje u správce (detail lodi), protože
            // přeřazení schválené lodi přepočítá body celé kategorii.
            int? novaKategorie = null;
            if (!string.IsNullOrWhiteSpace(vstup.Kategorie))
            {
                if (vstup.Stav != StavPrihlasky.Schvalena
                    || prihlaska.Stav is not (StavPrihlasky.Ceka or StavPrihlasky.KDoplneni))
                    return (null, "Kategorii jde potvrdit nebo změnit při schválení. "
                                  + "Schválenou loď přeřadí správce v detailu lodi.");
                var nazev = vstup.Kategorie.Trim();
                novaKategorie = await db.Kategorie
                    .Where(k => k.SerieId == serieId && k.Nazev == nazev)
                    .Select(k => (int?)k.Id).FirstOrDefaultAsync(ct);
                if (novaKategorie is null) return (null, $"Kategorie {nazev} v ročníku není.");
            }

            var puvodni = prihlaska.Stav;
            await using var tx = await db.Database.BeginTransactionAsync(ct);

            // <b>Deaktivace nad uznanou regatou projde</b> (ZAVER, bod 4):
            // pořadí poháru čte snímek a loď dojoinuje živě, takže se změní
            // samo — tady se jen zapíše do historie uznání, proč se uznaná
            // regata pohnula. Regaty se zamykají podle `Id` (ZamekRegaty).
            var meniPohar = PrihlaskyRocniku.Pocitane.Contains(puvodni)
                            != PrihlaskyRocniku.Pocitane.Contains(vstup.Stav);
            var uznane = meniPohar
                ? await db.Ucasti
                    .Where(u => u.PrihlaskaId == prihlaska.Id && u.Zavod!.VysledkyUznanoV != null)
                    .Select(u => u.ZavodId)
                    .Distinct()
                    .ToListAsync(ct)
                : [];
            await ZamekRegaty.ZamkniAsync(db, uznane, ct);

            PrihlaskyRocniku.Zmen(prihlaska, vstup.Stav, cas.GetUtcNow(), uzivatel,
                kdo == PrihlaskyRocniku.Kdo.Rozhodci, vstup.Duvod);
            if (novaKategorie is { } kategorieId) prihlaska.KategorieId = kategorieId;

            // <b>Odmítnutí nové lodi zruší i připojení z čekání</b> (ZAVER
            // bod 12). Loď, která v poháru nikdy nebyla, si posádku kódem
            // připojit smí, aby kapitán měl co dělat; po odmítnutí ale
            // zůstane jen ten, kdo ji přihlásil.
            if (vstup.Stav == StavPrihlasky.Odmitnuta
                && puvodni is StavPrihlasky.Ceka or StavPrihlasky.KDoplneni
                && !await db.Set<ZmenaPrihlasky>().AnyAsync(
                    z => z.PrihlaskaId == prihlaska.Id && z.Na == StavPrihlasky.Schvalena, ct)
                && !await db.Prihlasky.AnyAsync(p => p.LodId == prihlaska.LodId && p.Id != prihlaska.Id
                    && (p.Stav == StavPrihlasky.Schvalena || p.Stav == StavPrihlasky.Deaktivovana), ct))
                await db.VazbyKLodim
                    .Where(v => v.LodId == prihlaska.LodId && v.Puvod != PuvodVazby.Registrace)
                    .ExecuteDeleteAsync(ct);

            if (uznane.Count > 0)
            {
                var lod = await db.Lode.Where(l => l.Id == prihlaska.LodId).Select(l => l.Nazev).FirstAsync(ct);
                var veta = (PrihlaskyRocniku.Pocitane.Contains(vstup.Stav) ? "Aktivována" : "Deaktivována")
                           + $" loď {lod}" + (string.IsNullOrWhiteSpace(vstup.Duvod) ? "." : $": {vstup.Duvod.Trim()}");
                foreach (var zavodId in uznane.Order())
                    db.HistorieUznani.Add(new ZaznamUznani
                    {
                        ZavodId = zavodId, Udalost = UdalostUznani.DeaktivaceLodi, Kdy = cas.GetUtcNow(),
                        KdoId = uzivatel,
                        Duvod = veta.Length > Uznani.DuvodNejvic ? veta[..Uznani.DuvodNejvic] : veta,
                    });
            }

            if (Upozorneni.Zpravy.PrihlaskaRocniku(puvodni, vstup.Stav, "", "", null) is not null)
                await ZaradZpravuKapitanoviAsync(prihlaska, puvodni, vstup.Stav, vstup.Duvod, ct);

            // Změna i zpráva jedním uložením — outbox (Upozorneni/Odeslani.cs).
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);

            // Deaktivace i aktivace přepočítají pořadí ostatním lodím
            // kategorie, a to i za odjeté zastávky. Do logu proto patří.
            log.LogInformation(
                "Přihláška {Prihlaska} (loď {Lod}) v ročníku {Serie}: {Ze} → {Na}; změnil {Kdo} jako {Role}.",
                prihlaska.Id, prihlaska.LodId, serieId, puvodni, vstup.Stav, uzivatel, kdo);
        }

        return ((await NactiAsync(serieId, prihlaska.Id, kdo, ct)).Single(), null);
    }

    /// <summary>
    /// <b>Zpráva o rozhodnutí</b> pushem i mailem. Push jde na účty —
    /// majitel a kapitáni lodi z vazeb a ten, kdo přihlášku podal —
    /// a hledá zařízení podle účtu (<c>Zarizeni.UzivatelId</c>), nikdy
    /// podle veřejného odběru: důvod odmítnutí patří jen lodi. Mail jde
    /// na adresu účtu, který přihlášku podal; jiný kontakt přihláška do
    /// ročníku nevede. Tentýž tvar jako zpráva o přihlášce na regatu
    /// (<c>PrihlaskySprava.ZaradZpravuKapitanoviAsync</c>).
    /// </summary>
    private async Task ZaradZpravuKapitanoviAsync(
        Prihlaska prihlaska, StavPrihlasky ze, StavPrihlasky na, string? duvod, CancellationToken ct)
    {
        var lod = await db.Lode.Where(l => l.Id == prihlaska.LodId)
            .Select(l => new { l.Nazev, MajitelUcet = l.Majitel == null ? null : l.Majitel.UserId })
            .FirstAsync(ct);
        var (rocnik, slug) = await db.Serie.Where(s => s.Id == prihlaska.SerieId)
            .Select(s => new ValueTuple<int, string>(s.Rok, s.Slug)).FirstAsync(ct);

        var ucty = await db.VazbyKLodim
            .Where(v => v.LodId == prihlaska.LodId && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan))
            .Select(v => v.UzivatelId)
            .ToListAsync(ct);
        var podatel = await db.Set<ZmenaPrihlasky>()
            .Where(z => z.PrihlaskaId == prihlaska.Id && z.Na == StavPrihlasky.Ceka && z.UzivatelId != null)
            .OrderByDescending(z => z.Id).Select(z => z.UzivatelId).FirstOrDefaultAsync(ct);
        if (lod.MajitelUcet is { } m) ucty.Add(m);
        if (podatel is { } p) ucty.Add(p);

        var upozorneni = new Upozorneni.UpozorneniSprava(db, cas);
        const string cesta = "/lode";
        var titulek = $"Orlický pohár {rocnik}";
        foreach (var ucet in ucty.Distinct())
            upozorneni.Zarad(Upozorneni.Odbery.Ucet(ucet), titulek,
                Upozorneni.Zpravy.PrihlaskaRocniku(ze, na, lod.Nazev, rocnik.ToString(), duvod)!, cesta,
                // API-3: ročník a loď pro appku, regata tu žádná není.
                data: new Dictionary<string, string>
                {
                    ["serie"] = slug, ["lod"] = prihlaska.LodId.ToString(System.Globalization.CultureInfo.InvariantCulture),
                });

        var email = podatel is { } kdo
            ? await db.Uzivatele.Where(u => u.Id == kdo).Select(u => u.Email).FirstOrDefaultAsync(ct)
            : null;
        if (ZpravaKapitanovi.Adresa(email) is { } adresa)
            upozorneni.ZaradEmail(adresa, Upozorneni.Zpravy.PredmetMailu(titulek, lod.Nazev),
                Upozorneni.Zpravy.PrihlaskaRocniku(ze, na, lod.Nazev, rocnik.ToString(), duvod)!, cesta);
    }

    /// <summary>
    /// Vyndá loď z ročníku: přihláška zmizí i s přihláškami na regaty, které
    /// nemají výsledky. <b>Loď sama zůstává</b> — patří i jiným ročníkům a
    /// visí na ní vazby kapitána, které by se jinak ztratily.
    /// </summary>
    public async Task<(bool Nenalezeno, string? Chyba)> VyndejAsync(
        int serieId, int prihlaskaId, PrihlaskyRocniku.Kdo kdo, Guid uzivatel, CancellationToken ct)
    {
        var prihlaska = await db.Prihlasky
            .FirstOrDefaultAsync(p => p.Id == prihlaskaId && p.SerieId == serieId, ct);
        if (prihlaska is null) return (true, null);

        if (kdo == PrihlaskyRocniku.Kdo.Poradatel && await RozhodlRozhodciAsync(prihlaska.Id, ct))
            return (false, Zavody.Prihlasky.RozhodlRozhodci);

        // Trest za jízdu je doklad téhož druhu jako výsledek a účast pod ním
        // smazat nejde (AppDbContext, `trest.HasOne(x => x.Ucast)`, Restrict).
        var maVysledky = await db.Vysledky.AnyAsync(v => v.Ucast!.PrihlaskaId == prihlaska.Id, ct)
                         || await db.TrestyZaJizdy.AnyAsync(t => t.Ucast!.PrihlaskaId == prihlaska.Id, ct)
                         // Předčasný start (Z5) je záznam rozhodčího téhož druhu.
                         || await db.UkonyPredcasnehoStartu.AnyAsync(u => u.PrihlaskaId == prihlaska.Id, ct);
        if (PrihlaskyRocniku.ProcNejdeVyndat(maVysledky) is { } chyba) return (false, chyba);

        // Odmítnutí je záznam rozhodčího i s důvodem (ZAVER bod 14). Loď
        // v poháru není, vyndávat ji netřeba, a smazáním by se ztratilo,
        // kdo a proč ji nepřijal.
        if (prihlaska.Stav == StavPrihlasky.Odmitnuta) return (false, PrihlaskyRocniku.OdmitnutaZustava);

        await using var tx = await db.Database.BeginTransactionAsync(ct);

        var ucasti = db.Ucasti.Where(u => u.PrihlaskaId == prihlaska.Id);
        await db.Set<KontaktOsoby>().Where(k => ucasti.Any(u => u.Id == k.UcastId)).ExecuteDeleteAsync(ct);
        await ucasti.ExecuteDeleteAsync(ct);
        await db.Prihlasky.Where(p => p.Id == prihlaska.Id).ExecuteDeleteAsync(ct);

        await tx.CommitAsync(ct);

        log.LogInformation(
            "Loď {Lod} vyndána z ročníku {Serie} (přihláška {Prihlaska}); udělal {Kdo} jako {Role}.",
            prihlaska.LodId, serieId, prihlaska.Id, uzivatel, kdo);

        return (false, null);
    }

    private Task<bool> RozhodlRozhodciAsync(int prihlaskaId, CancellationToken ct) =>
        db.Set<ZmenaPrihlasky>()
            .Where(z => z.PrihlaskaId == prihlaskaId)
            .OrderByDescending(z => z.Id)
            .Select(z => z.Rozhodci)
            .FirstOrDefaultAsync(ct);

    /// <summary>Jedna loď přehledu, třeba po úkonu, který mění jen ji.</summary>
    public async Task<PrihlaskaRocnikuDto?> JednaAsync(
        int serieId, int prihlaskaId, PrihlaskyRocniku.Kdo kdo, CancellationToken ct) =>
        (await NactiAsync(serieId, prihlaskaId, kdo, ct)).SingleOrDefault();

    private async Task<List<PrihlaskaRocnikuDto>> NactiAsync(
        int serieId, int? jen, PrihlaskyRocniku.Kdo kdo, CancellationToken ct)
    {
        var radky = await db.Prihlasky
            .Where(p => p.SerieId == serieId && (jen == null || p.Id == jen))
            .Select(p => new
            {
                p.Id,
                p.LodId,
                Lod = p.Lod!.Nazev,
                p.Lod.CisloPlachty,
                p.Lod.Typ,
                p.Lod.PoznavaciZnak,
                Kategorie = p.Kategorie!.Nazev,
                KategoriePoradi = p.Kategorie.Poradi,
                Majitel = p.Lod.Majitel!.Jmeno + " " + p.Lod.Majitel.Prijmeni,
                // Telefon z posledního kontaktu majitele: do pošty je to
                // jediná cesta, jak se rozhodčí kapitánovi ozve (konzilium
                // vstup kapitána, ZAVER bod 13).
                Telefon = p.Lod.Majitel.Kontakty
                    .Where(k => k.Telefon != null)
                    .OrderByDescending(k => k.ZadanoV).ThenByDescending(k => k.Id)
                    .Select(k => k.Telefon)
                    .FirstOrDefault(),
                Prevzeti = db.Naroky
                    .Where(n => n.LodId == p.LodId && n.Prevzeti && n.RozhodnutoV == null)
                    .OrderBy(n => n.Id)
                    .Select(n => new PrevzetiDto(
                        n.Id, n.Uzivatel!.Zobrazovane, n.Uzivatel.Email, n.Uzivatel.EmailOvereno,
                        n.Poznamka, n.PodanV))
                    .FirstOrDefault(),
                Predani = db.Naroky
                    .Where(n => n.LodId == p.LodId && n.Prevzeti && n.Prijat)
                    .OrderByDescending(n => n.RozhodnutoV).ThenByDescending(n => n.Id)
                    .Take(1)
                    .Where(n => n.VracenoV == null && n.PredchoziMajitelId != null
                                && n.UzivatelId == p.Lod.Majitel.UserId)
                    .Select(n => new PredaniDto(
                        n.Uzivatel!.Zobrazovane,
                        n.PredchoziMajitel!.Jmeno + " " + n.PredchoziMajitel.Prijmeni,
                        n.RozhodnutoV!.Value))
                    .FirstOrDefault(),
                Drive = db.Prihlasky
                    .Where(o => o.LodId == p.LodId && o.NazevLodi != null && o.NazevLodi != p.Lod.Nazev)
                    .OrderByDescending(o => o.Serie!.Rok)
                    .Select(o => o.NazevLodi!)
                    .ToList(),
                Ucet = db.Uzivatele
                    .Where(u => u.Id == p.Lod.Majitel.UserId)
                    .Select(u => new UcetMajiteleDto(u.Email, u.EmailOvereno))
                    .FirstOrDefault(),
                p.Stav,
                Posledni = p.Zmeny
                    .OrderByDescending(z => z.Id)
                    .Select(z => new { z.Duvod, z.Kdy, z.Rozhodci })
                    .FirstOrDefault(),
                MaVysledky = db.Vysledky.Any(v => v.Ucast!.PrihlaskaId == p.Id)
                             || db.TrestyZaJizdy.Any(t => t.Ucast!.PrihlaskaId == p.Id)
                             || db.UkonyPredcasnehoStartu.Any(u => u.PrihlaskaId == p.Id),
            })
            .ToListAsync(ct);

        return
        [
            .. radky
                .OrderBy(r => PrihlaskyRocniku.Poradi(r.Stav))
                .ThenBy(r => r.KategoriePoradi)
                .ThenBy(r => r.Lod)
                .Select(r =>
                {
                    var rozhodl = r.Posledni?.Rozhodci ?? false;
                    return new PrihlaskaRocnikuDto(
                        r.Id, r.LodId, r.Lod, r.CisloPlachty, r.Typ, r.Kategorie, r.Majitel, r.Stav,
                        r.Posledni?.Duvod, r.Posledni?.Kdy, rozhodl, r.MaVysledky,
                        PrihlaskyRocniku.Nabidka(r.Stav, kdo, rozhodl),
                        // Odmítnutá se nevyndává (ZAVER bod 14).
                        !r.MaVysledky && r.Stav != StavPrihlasky.Odmitnuta
                        && !(kdo == PrihlaskyRocniku.Kdo.Poradatel && rozhodl),
                        r.Ucet, r.Prevzeti, r.Telefon,
                        kdo == PrihlaskyRocniku.Kdo.Rozhodci ? r.Predani : null,
                        r.Drive.Distinct().ToList(), r.PoznavaciZnak);
                }),
        ];
    }
}
