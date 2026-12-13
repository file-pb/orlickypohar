using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Bodovani;

namespace OrlickyPohar.Api.Features.Serial;

public record SerieShrnutiDto(string Slug, string Nazev, int Rok, int PocetZavodu);

public record KategorieDto(string Nazev, int Poradi);

/// <summary>
/// Zastávka v kalendáři ročníku. Kalendář je zároveň rozcestník, takže nese
/// i stav — bez něj vypadá zastávka, která teprve bude, stejně jako ta,
/// která se nekonala.
/// </summary>
public record ZavodShrnutiDto(
    string Slug, string Nazev, DateOnly Datum, DateOnly? DatumKonce,
    string? Typ, string? Poradatel, int Poradi, Zavody.StavZavodu Stav,
    DateOnly? PuvodniDatum);

public record PrihlaskaDto(
    string Lod, string? CisloPlachty, string? TypLodi, string Majitel, string Kategorie,
    // Půjčovní loď: „Majitel“ je pak název půjčovny. Aditivně.
    bool Pujcovni = false,
    // Kdo půjčovní loď kormidloval, po odjetých regatách ročníku (konzilium
    // půjčovní lodi, bod 7: „jeli: …“ v Lodích ročníku). U ostatních prázdné.
    IReadOnlyList<KormidelnikNaRegateDto>? Jeli = null);

/// <summary>Kormidelník půjčovní lodi na jedné regatě; obě jména v 1. pádě.</summary>
public record KormidelnikNaRegateDto(string Zavod, string ZavodNazev, string Kormidelnik);

/// <summary>
/// Ročník. <c>Zavody</c> jsou <b>jen kola poháru</b>, komunitní akce jdou
/// zvlášť v <c>Akce</c>: appka na telefonu o druhu neví a akci by jinak
/// vypsala jako zastávku a započítala mezi „odjeté".
/// </summary>
public record SerieDetailDto(
    string Slug, string Nazev, int Rok,
    IReadOnlyList<KategorieDto> Kategorie,
    IReadOnlyList<ZavodShrnutiDto> Zavody,
    IReadOnlyList<PrihlaskaDto> Prihlasky,
    IReadOnlyList<ZavodShrnutiDto> Akce,
    PravidlaRocnikuDto Pravidla);

/// <summary>
/// Podle čeho se ročník boduje — <b>veřejně, dřív než se loď přihlásí</b>.
/// <para>
/// ZPJ 25.1 žádá, aby podmínky byly dostupné před přihláškou, a nález R24
/// z oponentury říká, že pravidlo, podle kterého loď patří do kategorie,
/// stojí ve vypsání a nikde jinde. U jednotlivé regaty to vypsání řeší;
/// u ročníku ekvivalent nebyl — kategorie se vydávaly jako holá jména
/// a čísla, podle kterých se počítá, zůstala uvnitř aplikace.
/// </para>
/// <para>
/// <b>Čísla jsou z ročníku, ne z poslední podoby kódu.</b> Škrty drží
/// <c>Serie.PocetSkrtu</c> a zbytek <c>PravidlaBodovani.Podle(verze)</c>,
/// takže uzavřený ročník vydá to, podle čeho se doopravdy vyhlašoval —
/// tentýž důvod, kvůli kterému verze pravidel vůbec vznikla (oponentura,
/// 5. 10. 2026).
/// </para>
/// </summary>
/// <param name="PocetSkrtu">Kolik nejhorších regat se v pořadí seriálu škrtá.</param>
/// <param name="VerzePravidel">Verze bodovacích pravidel tohohle ročníku.</param>
/// <param name="BodyZaDiskvalifikaci">Kolik bodů dostane loď za DSQ v celé regatě.</param>
/// <param name="PrirazkaZaKod">O kolik je kód horší než počet přihlášených v kategorii (ZPJ A5.2).</param>
/// <param name="PrirazkaZaNapravu">O kolik je náprava horší než poslední dokončivší.</param>
/// <param name="TrestZfpProcent">Kolik procent přidá bodový trest.</param>
public record PravidlaRocnikuDto(
    int PocetSkrtu,
    int VerzePravidel,
    int BodyZaDiskvalifikaci,
    int PrirazkaZaKod,
    int PrirazkaZaNapravu,
    int TrestZfpProcent);

/// <summary>
/// Veřejné čtení ročníku. <b>Nepublikovaný ročník neexistuje</b> — vrací se 404,
/// ne 403: prozradit, že něco existuje a jen se to neukazuje, je taky informace.
/// </summary>
/// <summary>Loď ročníku pro výběr — jméno, číslo plachty a kategorie.</summary>
public record LodVRocnikuDto(int LodId, string Nazev, string? CisloPlachty, string Kategorie, bool Pujcovni = false);

public static class SerieEndpoints
{
    public static void MapSerie(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/serie").WithTags("Série");

        g.MapGet("/", SeznamAsync).WithSummary("Vrátí publikované ročníky");
        g.MapGet("/{slug}", DetailAsync).WithSummary("Vrátí ročník s kategoriemi, regatami a přihláškami");

        g.MapGet("/{slug}/lode", LodeAsync)
            .Produces<List<LodVRocnikuDto>>()
            .WithSummary("Vrátí lodě přihlášené do ročníku, i s jejich id")
            .WithDescription(
                "Pro výběr lodi, ke které se někdo hlásí (žádost o připojení). " +
                "Jména lodí jsou veřejná i dnes — ve výpisu účastníků regaty.");
    }

    /// <summary>
    /// Loď ročníku pro výběr. <b>Id je tu schválně</b>: bez něj se nedá
    /// podat žádost o připojení, a jméno lodi samo o sobě jednoznačné není.
    /// </summary>
    private static Task<List<LodVRocnikuDto>> LodeAsync(
        string slug, AppDbContext db, CancellationToken ct) =>
        db.Prihlasky
            .Where(p => p.Serie!.Slug == slug && p.Serie.Publikovano
                        && PrihlaskyRocniku.Pocitane.Contains(p.Stav))
            .OrderBy(p => p.Kategorie!.Poradi).ThenBy(p => (p.NazevLodi ?? p.Lod!.Nazev))
            .Select(p => new LodVRocnikuDto(
                p.LodId, (p.NazevLodi ?? p.Lod!.Nazev), (p.NazevLodi != null ? p.CisloPlachty : p.Lod!.CisloPlachty), p.Kategorie!.Nazev,
                p.Lod!.Pujcovni))
            .ToListAsync(ct);

    /// <param name="trenink">
    /// Vrátit i trénovací ročník. Správa ho potřebuje vypsat — kdo má roli
    /// na celý web, dostane seznam ročníků odtud a jinak by se k tréninku
    /// nedoklikal. Veřejné stránky ho neposílají, takže kalendář ani
    /// rozcestník tabule se nemění.
    /// </param>
    private static async Task<Ok<List<SerieShrnutiDto>>> SeznamAsync(
        AppDbContext db, CancellationToken ct, bool trenink = false)
    {
        // <b>Trénovací ročník se nevypisuje</b> (Filip, 12. 12. 2026): je
        // publikovaný, aby šel otevřít přímou adresou i s tabulí, ale
        // v kalendáři ani v rozcestníku tabule nemá co dělat — data v něm
        // jsou nanečisto a každou noc zmizí.
        var rocniky = await db.Serie
            .Where(s => s.Publikovano && (trenink || !s.Trenink))
            .OrderByDescending(s => s.Rok)
            .Select(s => new SerieShrnutiDto(
                s.Slug, s.Nazev, s.Rok,
                db.Zavody.Count(z => z.SerieId == s.Id && z.Publikovano
                                     && z.Druh == Zavody.DruhZastavky.Pohar)))
            .ToListAsync(ct);

        return TypedResults.Ok(rocniky);
    }

    private static async Task<Results<Ok<SerieDetailDto>, NotFound>> DetailAsync(
        string slug, AppDbContext db, CancellationToken ct)
    {
        var serie = await db.Serie
            .Where(s => s.Slug == slug && s.Publikovano)
            .Select(s => new { s.Id, s.Slug, s.Nazev, s.Rok, s.PocetSkrtu, s.VerzePravidel })
            .FirstOrDefaultAsync(ct);

        if (serie is null) return TypedResults.NotFound();

        var kategorie = await db.Kategorie
            .Where(k => k.SerieId == serie.Id)
            .OrderBy(k => k.Poradi)
            .Select(k => new KategorieDto(k.Nazev, k.Poradi))
            .ToListAsync(ct);

        var zastavky = await db.Zavody
            .Where(z => z.SerieId == serie.Id && z.Publikovano)
            .OrderBy(z => z.Poradi)
            .Select(z => new
            {
                z.Druh,
                Shrnuti = new ZavodShrnutiDto(
                    z.Slug, z.Nazev, z.Datum, z.DatumKonce, z.Typ, z.Poradatel, z.Poradi, z.Stav,
                    z.PuvodniDatum),
            })
            .ToListAsync(ct);

        var zavody = zastavky.Where(z => z.Druh == Zavody.DruhZastavky.Pohar).Select(z => z.Shrnuti).ToList();
        var akce = zastavky.Where(z => z.Druh == Zavody.DruhZastavky.Akce).Select(z => z.Shrnuti).ToList();

        // Ve výsledcích se vedle lodi uvádí jméno majitele — proto se tahá i on.
        var prihlasky = await db.Prihlasky
            .Where(p => p.SerieId == serie.Id && PrihlaskyRocniku.Pocitane.Contains(p.Stav))
            .OrderBy(p => p.Kategorie!.Poradi).ThenBy(p => (p.NazevLodi ?? p.Lod!.Nazev))
            .Select(p => new PrihlaskaDto(
                (p.NazevLodi ?? p.Lod!.Nazev), (p.NazevLodi != null ? p.CisloPlachty : p.Lod!.CisloPlachty), p.Lod!.Typ,
                p.MajitelJmeno ?? (p.Lod!.Majitel!.Jmeno + " " + p.Lod.Majitel.Prijmeni).Trim(),
                p.Kategorie!.Nazev,
                p.Lod!.Pujcovni))
            .ToListAsync(ct);

        // Půjčovní loď jede každou regatu s jinou posádkou (bod 7): kdo ji
        // kormidloval, po odjetých regatách, kde má loď výsledek.
        if (prihlasky.Any(p => p.Pujcovni))
        {
            var jeli = await db.Ucasti
                .Where(u => u.Prihlaska!.SerieId == serie.Id && u.Prihlaska.Lod!.Pujcovni
                            && u.Zavod!.Publikovano && u.Zavod.Stav == Zavody.StavZavodu.Odjety
                            && u.Kormidelnik != null && db.Vysledky.Any(v => v.UcastId == u.Id))
                .OrderBy(u => u.Zavod!.Poradi)
                .Select(u => new
                {
                    Lod = u.Prihlaska!.NazevLodi ?? u.Prihlaska!.Lod!.Nazev,
                    Radek = new KormidelnikNaRegateDto(
                        u.Zavod!.Slug, u.Zavod.Nazev,
                        (u.Kormidelnik!.Jmeno + " " + u.Kormidelnik.Prijmeni).Trim()),
                })
                .ToListAsync(ct);
            prihlasky =
            [
                .. prihlasky.Select(p => p.Pujcovni
                    ? p with { Jeli = [.. jeli.Where(j => j.Lod == p.Lod).Select(j => j.Radek)] }
                    : p),
            ];
        }

        var pravidla = PravidlaBodovani.Podle(serie.VerzePravidel);

        return TypedResults.Ok(new SerieDetailDto(
            serie.Slug, serie.Nazev, serie.Rok, kategorie, zavody, prihlasky, akce,
            new PravidlaRocnikuDto(
                serie.PocetSkrtu,
                pravidla.Verze,
                pravidla.BodyZaDiskvalifikaci,
                pravidla.PrirazkaZaKod,
                pravidla.PrirazkaZaNapravu,
                pravidla.TrestZfpProcent)));
    }
}
