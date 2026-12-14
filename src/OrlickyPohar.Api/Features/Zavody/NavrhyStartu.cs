using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Co velitel s návrhem pomocníka udělal (ST10-3, ST10-5).</summary>
public enum StavNavrhuStartu
{
    /// <summary>Velitel nemá nic, co by návrhu odpovídalo, a ještě nerozhodl.</summary>
    Ceka = 0,

    /// <summary>Velitel to viděl sám: má u té lodi týž druh úkonu.</summary>
    Shoda = 1,

    /// <summary>Velitel klepl „Beru pomocníka" — jeho úkon nese klíč návrhu.</summary>
    Prevzato = 2,

    /// <summary>Velitel klepl „Beru svůj" — návrh nevzal.</summary>
    Nevzato = 3,
}

/// <summary>
/// Návrh pomocníka ze startu, i s tím, co z něj velitel vzal. <c>VelitelKdyV</c>
/// je čas velitelova úkonu, který návrhu odpovídá — u shody ho velitel vidí
/// vedle pomocníkova („Ty: přes čáru 13:59:25").
/// </summary>
public record NavrhStartuDto(
    Guid Klic,
    Guid AutorId,
    string Kdo,
    bool Muj,
    int PrihlaskaId,
    string Lod,
    CoNaStartu Co,
    string? Prvek,
    DateTimeOffset KdyV,
    StavNavrhuStartu Stav,
    DateTimeOffset? VelitelKdyV);

/// <summary>Pomocník na startu navrhuje (ST10-2).</summary>
public record NavrhStartuVstup(
    int Prihlaska,
    CoNaStartu Co,
    /// <summary>Klíč z telefonu; týž klíč podruhé návrh nezdvojí.</summary>
    Guid Klic,
    /// <summary>Kdy pomocník klepl, podle hodin telefonu.</summary>
    DateTimeOffset? KdyV = null,
    /// <summary>U doteku: které značky se loď dotkla.</summary>
    string? Prvek = null);

/// <summary>Které návrhy velitel bere, nebo nebere.</summary>
public record NavrhyStartuVyberVstup(IReadOnlyList<Guid> Klice);

/// <summary>
/// <b>Pomocník na startu píše na svém telefonu a velitel vybírá</b> (ST10,
/// schváleno Filipem 14. 12. 2026).
/// <para>
/// Pomocník je příznak, ne role (<see cref="Pomocnik"/>), a <i>„nikdy
/// nerozhoduje sám"</i>. Jeho „přes čáru" a „dotek značky" proto nejsou OCS
/// ani trest: jsou to řádky jeho snímku <see cref="ZapisNavrh"/>, stejně jako
/// jeho dojezdy v cíli. Filip k OCS: <i>„velitelský čas je pravda, co přebije
/// server; ostatní může maximálně doporučovat."</i>
/// </para>
/// <para>
/// <b>Do výsledků vede jediná cesta: velitel návrh vezme</b>, a to touž
/// cestou, jakou by úkon zapsal sám — přes čáru a OCS přes
/// <see cref="PredcasneStartySprava"/>, dotek jako trest 360° přes
/// <see cref="TrestyZaJizdySprava"/>. Úkon nese klíč návrhu, takže
/// opakované převzetí nic nezdvojí a pomocník vidí „vzal".
/// </para>
/// </summary>
public class NavrhyStartuSprava(
    AppDbContext db, TimeProvider cas, PredcasneStartySprava predcasne, TrestyZaJizdySprava tresty)
{
    public const int NejdelsiPrvek = 80;

    public record Vysledek(string? Chyba, bool Soubeh = false, bool Nenalezeno = false);

    public async Task<List<NavrhStartuDto>?> SeznamAsync(
        int zavodId, int cislo, Guid? kdo, CancellationToken ct)
    {
        var rozjizdka = await db.Rozjizdky
            .FirstOrDefaultAsync(r => r.ZavodId == zavodId && r.Cislo == cislo, ct);
        return rozjizdka is null ? null : await SeznamAsync(db, rozjizdka, kdo, ct);
    }

    /// <summary>
    /// Návrhy ze startu všech zapisovatelů rozjížďky, v pořadí klepnutí.
    /// Statická, aby ji mohlo porovnání zápisu (<see cref="ZapisSprava.NavrhyAsync"/>)
    /// zavolat bez kruhu mezi službami.
    /// </summary>
    public static async Task<List<NavrhStartuDto>> SeznamAsync(
        AppDbContext db, Rozjizdka rozjizdka, Guid? kdo, CancellationToken ct)
    {
        var snimky = await db.ZapisyNavrhu
            .AsNoTracking()
            .Where(n => n.RozjizdkaId == rozjizdka.Id && !n.ZPapiru)
            .Select(n => new { n.UzivatelId, Kdo = n.Uzivatel!.Zobrazovane, n.Start })
            .ToListAsync(ct);

        var navrhy = snimky.SelectMany(s => s.Start.Select(x => (s.UzivatelId, s.Kdo, Navrh: x))).ToList();
        if (navrhy.Count == 0) return [];

        var lode = await db.Prihlasky
            .Where(p => p.SerieId == db.Zavody.Where(z => z.Id == rozjizdka.ZavodId).Select(z => z.SerieId).First())
            .Select(p => new { p.Id, p.Lod!.Nazev })
            .ToDictionaryAsync(p => p.Id, p => p.Nazev, ct);

        // Velitelovy úkony, které návrhu odpovídají: platné (ne vzaté zpět).
        // Přes čáru odpovídá přes čáru i OCS — po startu z něj OCS je.
        var predcasne = await db.UkonyPredcasnehoStartu
            .Where(u => u.RozjizdkaId == rozjizdka.Id && u.VzatoZpetV == null
                        && (u.Druh == DruhPredcasnehoStartu.PresCaru || u.Druh == DruhPredcasnehoStartu.Ocs))
            .Select(u => new Veliteluv(u.PrihlaskaId, u.KdyV, u.Klic))
            .ToListAsync(ct);
        var dotyky = await db.TrestyZaJizdy
            // Dotek značky je 360° (ZPJ 31); 720° je dotek s lodí, jiná věc.
            .Where(t => t.RozjizdkaId == rozjizdka.Id && t.VzatoZpetV == null && t.Druh == DruhTrestu.Otacka360)
            .Select(t => new Veliteluv(t.Ucast!.PrihlaskaId, t.UlozenoV, t.Klic))
            .ToListAsync(ct);

        return
        [
            .. navrhy
                .OrderBy(n => n.Navrh.KdyV)
                .Select(n =>
                {
                    var x = n.Navrh;
                    var kandidati = (x.Co == CoNaStartu.PresCaru ? predcasne : dotyky)
                        .Where(v => v.PrihlaskaId == x.PrihlaskaId)
                        .ToList();
                    var prevzaty = kandidati.FirstOrDefault(v => v.Klic == x.Klic);
                    var shoda = kandidati
                        .OrderBy(v => (v.KdyV - x.KdyV).Duration())
                        .FirstOrDefault();
                    var stav = prevzaty is not null ? StavNavrhuStartu.Prevzato
                        : shoda is not null ? StavNavrhuStartu.Shoda
                        : x.NevzatoV is not null ? StavNavrhuStartu.Nevzato
                        : StavNavrhuStartu.Ceka;
                    return new NavrhStartuDto(
                        x.Klic, n.UzivatelId, n.Kdo, n.UzivatelId == kdo, x.PrihlaskaId,
                        lode.GetValueOrDefault(x.PrihlaskaId) ?? "neznámá loď",
                        x.Co, x.Prvek, x.KdyV, stav, (prevzaty ?? shoda)?.KdyV);
                }),
        ];
    }

    private record Veliteluv(int PrihlaskaId, DateTimeOffset KdyV, Guid? Klic);

    /// <summary>
    /// Zapíše návrh do snímku toho, kdo navrhuje (ST10-2). <b>Výsledky ani
    /// tresty nemění</b>; to udělá až velitel.
    /// </summary>
    public async Task<(Vysledek Vysledek, NavrhStartuDto? Navrh)> NavrhniAsync(
        int zavodId, int cislo, NavrhStartuVstup vstup, Guid kdo, CancellationToken ct)
    {
        var rozjizdka = await db.Rozjizdky
            .FirstOrDefaultAsync(r => r.ZavodId == zavodId && r.Cislo == cislo, ct);
        if (rozjizdka is null) return (new("Taková rozjížďka u téhle regaty není.", Nenalezeno: true), null);

        if (vstup.Klic == Guid.Empty) return (new("Návrh potřebuje klíč z telefonu."), null);
        if (vstup.Prvek is { Length: > NejdelsiPrvek })
            return (new($"Název značky smí mít nejvýš {NejdelsiPrvek} znaků."), null);

        // Týž klíč podruhé: odpověď zapadla a telefon to zkusil znovu.
        if (await NajdiAsync(rozjizdka, vstup.Klic, kdo, ct) is { } uz) return (new(null), uz);

        var zavod = await db.Zavody.Where(z => z.Id == zavodId)
            .Select(z => new { z.SerieId, Uznana = z.VysledkyUznanoV != null }).FirstAsync(ct);
        if (Uznani.ProcNejdeUkon(UkonNadRegatou.ZapisSady, zavod.Uznana) is { } uznana) return (new(uznana), null);

        var vRocniku = await db.Prihlasky.AnyAsync(p => p.Id == vstup.Prihlaska && p.SerieId == zavod.SerieId, ct);
        if (!vRocniku) return (new("Taková loď v téhle regatě není."), null);

        var ted = cas.GetUtcNow();
        var (kdy, _) = Spolecne.CasKlienta.Kdy(vstup.KdyV, ted);

        var snimek = await db.ZapisyNavrhu
            .FirstOrDefaultAsync(n => n.RozjizdkaId == rozjizdka.Id && n.UzivatelId == kdo && !n.ZPapiru, ct);
        if (snimek is null)
        {
            // Nový snímek jen se startem. Čas zápisu se u existujícího nehýbe:
            // řadí snímky v porovnání cíle a návrh ze startu tam nic nemění.
            snimek = new ZapisNavrh { RozjizdkaId = rozjizdka.Id, UzivatelId = kdo, ZapsanoV = ted };
            db.ZapisyNavrhu.Add(snimek);
        }

        snimek.Start =
        [
            .. snimek.Start,
            new NavrhStartu
            {
                Klic = vstup.Klic,
                PrihlaskaId = vstup.Prihlaska,
                Co = vstup.Co,
                Prvek = vstup.Co == CoNaStartu.Dotek && !string.IsNullOrWhiteSpace(vstup.Prvek)
                    ? vstup.Prvek.Trim()
                    : null,
                KdyV = kdy.ToUniversalTime(),
            },
        ];

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Dva první návrhy téhož člověka naráz: snímek založil ten druhý.
            return (new("Souběh s jiným návrhem, zkus to znovu.", Soubeh: true), null);
        }

        return (new(null), await NajdiAsync(rozjizdka, vstup.Klic, kdo, ct));
    }

    /// <summary>
    /// <b>Beru pomocníka</b> (ST10-3, ST10-4): zapíše velitelův úkon touž
    /// cestou, jakou by ho zapsal sám, s časem pomocníkova klepnutí a s
    /// klíčem návrhu. Přes čáru před startem je přes čáru, po startu OCS;
    /// dotek je trest 360° (ZPJ 31). Zastaví se na první chybě.
    /// </summary>
    public async Task<Vysledek> PrevezmiAsync(
        int zavodId, int cislo, IReadOnlyList<Guid> klice, Guid kdo, CancellationToken ct)
    {
        var rozjizdka = await db.Rozjizdky.AsNoTracking()
            .FirstOrDefaultAsync(r => r.ZavodId == zavodId && r.Cislo == cislo, ct);
        if (rozjizdka is null) return new("Taková rozjížďka u téhle regaty není.", Nenalezeno: true);

        var navrhy = await NavrhyPodleKliceAsync(rozjizdka.Id, klice, ct);
        if (navrhy.Count != klice.Distinct().Count()) return new("Takový návrh u téhle rozjížďky není.", Nenalezeno: true);

        foreach (var x in navrhy.OrderBy(x => x.KdyV))
        {
            string? chyba;
            bool soubeh = false;
            if (x.Co == CoNaStartu.PresCaru)
            {
                var druh = rozjizdka.Stav == StavRozjizdky.Planovana
                    ? DruhPredcasnehoStartu.PresCaru
                    : DruhPredcasnehoStartu.Ocs;
                var v = await predcasne.ZapisAsync(
                    zavodId, cislo, new PredcasnyStartVstup(x.PrihlaskaId, druh, x.KdyV, x.Klic), kdo, ct);
                chyba = v.Chyba;
                soubeh = v.Soubeh;
            }
            else
            {
                var v = await tresty.UlozAsync(
                    zavodId, cislo,
                    new TrestVstup(0, DruhTrestu.Otacka360, x.KdyV, x.Klic, x.PrihlaskaId), kdo, ct);
                chyba = v.Chyba;
            }

            if (chyba is not null) return new(chyba, soubeh);
        }

        return new(null);
    }

    /// <summary>
    /// <b>Beru svůj</b> (ST10-3): velitel návrh nevzal. Zapíše se k návrhu,
    /// aby pomocník věděl, že má volat vysílačkou (ST10-5). Vezme-li ho
    /// velitel později přece, platí převzetí.
    /// </summary>
    public async Task<Vysledek> NechAsync(
        int zavodId, int cislo, IReadOnlyList<Guid> klice, CancellationToken ct)
    {
        var rozjizdka = await db.Rozjizdky
            .FirstOrDefaultAsync(r => r.ZavodId == zavodId && r.Cislo == cislo, ct);
        if (rozjizdka is null) return new("Taková rozjížďka u téhle regaty není.", Nenalezeno: true);

        var snimky = await db.ZapisyNavrhu
            .Where(n => n.RozjizdkaId == rozjizdka.Id && !n.ZPapiru)
            .ToListAsync(ct);
        var ted = cas.GetUtcNow();
        var nalezeno = 0;
        foreach (var s in snimky)
        {
            if (!s.Start.Any(x => klice.Contains(x.Klic))) continue;
            // Kolekce se skládá znovu: změna uvnitř JSON sloupce se tak
            // zapíše spolehlivě, ne jen když ji sledování zrovna zachytí.
            s.Start =
            [
                .. s.Start.Select(x =>
                {
                    if (!klice.Contains(x.Klic)) return x;
                    nalezeno++;
                    return new NavrhStartu
                    {
                        Klic = x.Klic, PrihlaskaId = x.PrihlaskaId, Co = x.Co, Prvek = x.Prvek,
                        KdyV = x.KdyV, NevzatoV = x.NevzatoV ?? ted,
                    };
                }),
            ];
        }

        if (nalezeno != klice.Distinct().Count()) return new("Takový návrh u téhle rozjížďky není.", Nenalezeno: true);
        await db.SaveChangesAsync(ct);
        return new(null);
    }

    private async Task<List<NavrhStartu>> NavrhyPodleKliceAsync(
        int rozjizdkaId, IReadOnlyList<Guid> klice, CancellationToken ct)
    {
        var snimky = await db.ZapisyNavrhu.AsNoTracking()
            .Where(n => n.RozjizdkaId == rozjizdkaId && !n.ZPapiru)
            .Select(n => n.Start)
            .ToListAsync(ct);
        return [.. snimky.SelectMany(s => s).Where(x => klice.Contains(x.Klic))];
    }

    private async Task<NavrhStartuDto?> NajdiAsync(Rozjizdka rozjizdka, Guid klic, Guid kdo, CancellationToken ct) =>
        (await SeznamAsync(db, rozjizdka, kdo, ct)).FirstOrDefault(n => n.Klic == klic);
}
