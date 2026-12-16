using OrlickyPohar.Api.Features.Serial;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Features.Bodovani;

/// <summary>Zastávka, ze které do pořadí přišly body. Slouží jako hlavička sloupce.</summary>
/// <param name="Uznani">
/// Stav uznání regaty (konzilium 4. 12. 2026). V pořadí poháru jsou jen
/// regaty s uznanými výsledky; u regaty, které se uznání vzalo zpět, říká
/// řádek „opravuje se … v poháru zatím platí uznané z …". Aditivně.
/// </param>
public record ZastavkaDto(string Slug, string Nazev, DateOnly Datum, int Poradi,
    UznaniVerejneDto? Uznani = null);

/// <summary>
/// Jedna loď v průběžném pořadí. <c>Zastavky</c> drží body po zastávkách ve
/// stejném pořadí, v jakém je vydává <c>Zastavky</c> na celé sérii.
/// <para>
/// <c>Kody</c> jdou souběžně se <c>Zastavky</c> a říkají, odkud se číslo
/// vzalo, když to není umístění: <c>DNC</c> (loď na zastávce nebyla) nebo
/// <c>DSQ</c> (diskvalifikace v regatě). <c>Skrtnute</c> jsou indexy
/// škrtnutých zastávek, <c>Skrtnuto</c> jejich součet. Obojí přibylo
/// 22. 9. 2026 jako aditivní změna; prázdné místo v <c>Zastavky</c> od té
/// doby nenastává, ale klienti s ním dál počítat smějí.
/// </para>
/// </summary>
public record PoradiLodiDto(
    string Lod,
    string Majitel,
    IReadOnlyList<int?> Zastavky,
    int Body,
    int Poradi,
    int BodyPoSkrtu,
    int PoradiPoSkrtu,
    int? Skrtnuto,
    IReadOnlyList<string?> Kody,
    IReadOnlyList<int> Skrtnute,
    // Pořadí po škrtu před poslední zastávkou (5. 12. 2026), aditivně. Prázdné
    // u první zastávky a u lodi, která tehdy v pořadí nebyla. Obsahuje i škrt,
    // který poslední zastávkou naskočil — je to posun v pořadí, ne za jízdu.
    int? PoradiPred = null,
    // Půjčovní loď (konzilium půjčovní lodi, bod 7), aditivně. `Majitel` je
    // pak název půjčovny; slovo „půjčovna“ skládá obrazovka.
    bool Pujcovni = false,
    // Kormidelník po zastávkách, souběžně se `Zastavky` — jen u půjčovní
    // lodi, která jede každou regatu s jinou posádkou. U ostatních prázdné.
    IReadOnlyList<string?>? Kormidelnici = null,
    // Proč stojí před další lodí se stejnými body po škrtu (VY9, 15. 12.
    // 2026), aditivně. Prázdné, když s ní shodu nemá.
    ShodaPoradiDto? Shoda = null);

/// <summary>Rozhodnutí shody bodů; větu z něj skládá obrazovka.</summary>
/// <param name="Pred">Loď hned za ní, se kterou má shodu.</param>
/// <param name="Misto">Umístění, kterého má víc, nebo její místo v rozhodující regatě.</param>
/// <param name="Pocet">Kolikrát umístění má.</param>
/// <param name="Proti">Kolikrát ho má druhá loď, nebo její místo v rozhodující regatě.</param>
/// <param name="Zastavka">Slug rozhodující regaty.</param>
public record ShodaPoradiDto(
    string Pred, DuvodShody Duvod, int? Misto, int? Pocet, int? Proti, string? Zastavka);

public record PoradiKategorieDto(string Kategorie, IReadOnlyList<PoradiLodiDto> Lode);

public record PoradiSerieDto(
    string Slug, string Nazev, int Rok,
    IReadOnlyList<ZastavkaDto> Zastavky,
    IReadOnlyList<PoradiKategorieDto> Kategorie,
    // Verze bodovacích pravidel, podle které je tabulka spočítaná. Aditivně:
    // bez ní se pořadí nedá zkontrolovat a po opravě pravidel by nešlo
    // poznat, podle čeho se vyhlašovalo.
    int VerzePravidel = 1,
    // Zastávka, proti které se měří `PoradiPred` — poslední ve `Zastavky`.
    // Prázdné, dokud není s čím srovnávat.
    string? PredZastavkou = null,
    // Kolik regat poháru ročník má, bez zrušených — „po 7 z 8“ (VY9).
    int? RegatCelkem = null);

/// <summary>
/// Průběžné pořadí seriálu, po kategoriích. Do poháru se boduje vždy uvnitř
/// kategorie, i když se závod vyhodnocoval jako celé pole — seriál má proto
/// tři pořadí, ne jedno.
/// <para>
/// Vydávají se <b>obě čísla</b>, součet i součet po škrtu. Rozhodčí vede
/// v sešitu obojí a rozdíl mezi nimi rozhoduje; zahodit jedno by znamenalo
/// zahodit informaci, kterou si čtenář nemá jak dopočítat.
/// </para>
/// </summary>
public static class PoradiEndpoints
{
    public static void MapPoradi(this IEndpointRouteBuilder app)
    {
        app.MapGet("/serie/{slug}/poradi", PoradiAsync)
            .WithTags("Série")
            .WithSummary("Vrátí průběžné pořadí seriálu po kategoriích");
    }

    private static async Task<Results<Ok<PoradiSerieDto>, NotFound>> PoradiAsync(
        string slug, AppDbContext db, CancellationToken ct)
    {
        // Nepublikovaný ročník neexistuje — 404, ne 403, stejně jako u ostatního čtení.
        var serie = await db.Serie
            .Where(s => s.Slug == slug && s.Publikovano)
            .Select(s => new { s.Id, s.Slug, s.Nazev, s.Rok, s.PocetSkrtu, s.VerzePravidel })
            .FirstOrDefaultAsync(ct);

        if (serie is null) return TypedResults.NotFound();

        // Pravidla podle verze ročníku, ne poslední podoba kódu: jinak by
        // oprava výpočtu přepsala body i u ročníku vyhlášeného loni.
        var pravidla = PravidlaBodovani.Podle(serie.VerzePravidel);

        // Jen odjeté zastávky. Plánovaná nemá výsledky a zrušená se do poháru
        // nepočítá vůbec — v tabulce by obojí vypadalo jako prázdný sloupec,
        // ale znamená to něco jiného. A jen kola poháru: odjetá komunitní
        // akce by tu jinak stála jako prázdný sloupec.
        //
        // <b>Od 4. 12. 2026 jen uznané — a čísla ze snímku uznání</b>
        // (konzilium, ZAVER bod 4). Předběžná čísla pořadím nehýbou a po
        // vzetí uznání zpět platí naposled uznaná podoba, dokud se oprava
        // znovu neuzná. Kopie téže podmínky je v `KalendarSprava.VPoharu`.
        var zastavky = (await db.Zavody
            .Where(z => z.SerieId == serie.Id && z.Publikovano && z.Stav == StavZavodu.Odjety
                        && z.Druh == DruhZastavky.Pohar && z.SnimekUznani != null)
            .OrderBy(z => z.Poradi)
            .Select(z => new
            {
                z.Id, z.Slug, z.Nazev, z.Datum, z.Poradi, z.PocetSkrtu, z.KoeficientDoSerie, z.PosunDoSerie,
                z.SnimekUznani, z.VysledkyUznanoV, z.SnimekUznaniV,
                Uznal = db.Uzivatele.Where(u => u.Id == z.UznalId).Select(u => u.Zobrazovane).FirstOrDefault(),
            })
            .ToListAsync(ct))
            .Select(z => (Zavod: z, Snimek: Uznani.Nacti(z.SnimekUznani)!))
            .ToList();

        // Řádky ze snímků, k nim živě přihláška, loď a kategorie. Jeden
        // dotaz na účasti všech zastávek, ne dotaz na každou.
        //
        // Deaktivovaná loď se do pořadí nepočítá (Filip, 2. 12. 2026):
        // vypadne z rozjížděk, takže lodím za ní se pořadí v cíli posune
        // a body přepočítají. Snímek ji drží dál, filtruje se živě.
        var ucastiSnimku = zastavky
            .SelectMany(z => z.Snimek.Rozjizdky.SelectMany(r => r.Vysledky).Select(v => v.UcastId))
            .Distinct()
            .ToList();
        var lodeSnimku = await db.Ucasti
            .Where(u => ucastiSnimku.Contains(u.Id) && PrihlaskyRocniku.Pocitane.Contains(u.Prihlaska!.Stav))
            .Select(u => new { u.Id, Lod = (u.Prihlaska!.NazevLodi ?? u.Prihlaska!.Lod!.Nazev), Kategorie = u.Prihlaska.Kategorie!.Nazev })
            .ToDictionaryAsync(u => u.Id, ct);

        var radky = zastavky
            .SelectMany(z => z.Snimek.Rozjizdky
                // Do poháru jen rozjížďky, které při uznání do poháru patřily.
                .Where(r => r.DoSerie)
                .SelectMany(r => r.Vysledky
                    .Where(v => lodeSnimku.ContainsKey(v.UcastId))
                    .Select(v => new
                    {
                        ZavodId = z.Zavod.Id,
                        r.Cislo,
                        lodeSnimku[v.UcastId].Lod,
                        lodeSnimku[v.UcastId].Kategorie,
                        v.PoradiVCili,
                        v.Kod,
                    })))
            .ToList();

        var kategorie = await db.Kategorie
            .Where(k => k.SerieId == serie.Id)
            .OrderBy(k => k.Poradi)
            .Select(k => k.Nazev)
            .ToListAsync(ct);

        // Projekce až v databázi, ne v klíči slovníku: `ToDictionaryAsync`
        // materializuje přihlášky bez navigací, takže `p.Lod` by tam bylo
        // prázdné a klíč by spadl.
        var prihlasky = await db.Prihlasky
            .Where(p => p.SerieId == serie.Id && PrihlaskyRocniku.Pocitane.Contains(p.Stav))
            .Select(p => new
            {
                Lod = (p.NazevLodi ?? p.Lod!.Nazev),
                Kategorie = p.Kategorie!.Nazev,
                // Půjčovna nemá příjmení — bez ořezu by za názvem visela mezera.
                Majitel = p.MajitelJmeno ?? (p.Lod!.Majitel!.Jmeno + " " + p.Lod.Majitel.Prijmeni).Trim(),
                p.Lod!.Pujcovni,
            })
            .ToListAsync(ct);

        var majitele = prihlasky.ToDictionary(p => p.Lod, p => p.Majitel);
        var pujcovni = prihlasky.Where(p => p.Pujcovni).Select(p => p.Lod).ToHashSet();

        // Přihlášené do závodu po zastávkách a kategoriích. Z nich se počítá
        // neúčast i kódy (A5.2), ne z lodí, které dojely.
        var zastavkyId = zastavky.Select(z => z.Zavod.Id).ToList();
        var ucasti = await db.Ucasti
            .Where(u => zastavkyId.Contains(u.ZavodId) && Bodovani.PrihlasenaDoZavodu.Contains(u.Stav)
                        && PrihlaskyRocniku.Pocitane.Contains(u.Prihlaska!.Stav))
            .Select(u => new { u.ZavodId, Lod = (u.Prihlaska!.NazevLodi ?? u.Prihlaska!.Lod!.Nazev), Kategorie = u.Prihlaska.Kategorie!.Nazev })
            .ToListAsync(ct);

        // Kdo kormidloval půjčovní loď na které zastávce (bod 7): kdo jel, je
        // o klepnutí dál — v `title` buňky zastávky. Jen lodě se značkou.
        var kormidelnici = await db.Ucasti
            .Where(u => zastavkyId.Contains(u.ZavodId) && u.Prihlaska!.SerieId == serie.Id
                        && u.Prihlaska.Lod!.Pujcovni && u.Kormidelnik != null)
            .Select(u => new
            {
                u.ZavodId, Lod = (u.Prihlaska!.NazevLodi ?? u.Prihlaska!.Lod!.Nazev),
                Kormidelnik = (u.Kormidelnik!.Jmeno + " " + u.Kormidelnik.Prijmeni).Trim(),
            })
            .ToListAsync(ct);

        // Loď přihlášená do ročníku, která na zastávku nepřijela, dostane
        // tolik bodů, kolik lodí její kategorie bylo do závodu přihlášeno —
        // i těch, které se nedostavily. Proto se počítá z přihlášek, ne jen
        // z výsledků: kdo se přihlásil a nepřijel, číslo zvedá.
        var lodeRocniku = prihlasky.Select(p => (p.Lod, p.Kategorie)).ToList();

        var body = new Dictionary<(string Lod, string Kategorie), BodyZeZastavky?[]>();

        for (var i = 0; i < zastavky.Count; i++)
        {
            var zastavka = zastavky[i].Zavod;

            var rozjizdky = radky
                .Where(r => r.ZavodId == zastavka.Id)
                .GroupBy(r => r.Cislo)
                .OrderBy(g => g.Key)
                .Select(g => new RozjizdkaVstup(g.Key,
                    [.. g.Select(r => new VysledekVstup(r.Lod, r.Kategorie, r.PoradiVCili, r.Kod))]))
                .ToList();

            var prihlaseno = ucasti
                .Where(u => u.ZavodId == zastavka.Id)
                .Select(u => (u.Lod, u.Kategorie))
                .Concat(radky.Where(r => r.ZavodId == zastavka.Id).Select(r => (r.Lod, r.Kategorie)))
                .Distinct()
                .GroupBy(x => x.Kategorie)
                .ToDictionary(g => g.Key, g => g.Count());

            var vysledky = Bodovani.VysledkyZavodu(
                rozjizdky, zastavka.PocetSkrtu, prihlaseno, pravidla);

            foreach (var radek in SerieBodovani.BodyDoSerie(
                         vysledky, lodeRocniku, zastavka.KoeficientDoSerie, zastavka.PosunDoSerie,
                         prihlaseno, pravidla))
            {
                if (!body.TryGetValue((radek.Lod, radek.Kategorie), out var rada))
                    body[(radek.Lod, radek.Kategorie)] = rada = new BodyZeZastavky?[zastavky.Count];

                rada[i] = radek.DoSerie;
            }
        }

        var poradi = kategorie
            .Select(kat =>
            {
                var lode = body.Where(x => x.Key.Kategorie == kat).ToList();

                // Prázdné místo zbyde jen lodi, která v ročníku nemá přihlášku
                // a přesto jela — neúčast jí není z čeho spočítat.
                var spocteno = SerieBodovani.Poradi(
                    lode.Select(x => new LodVSerii(x.Key.Lod, [.. x.Value.Where(b => b is not null).Select(b => b!)])),
                    serie.PocetSkrtu);

                // Stejný výpočet nad řadami bez poslední zastávky, ne druhý
                // vzorec na škrty (`SerieBodovani.PoradiPredPosledni`).
                var pred = SerieBodovani.PoradiPredPosledni(
                    lode.Select(x => (x.Key.Lod, (IReadOnlyList<BodyZeZastavky?>)x.Value)),
                    serie.PocetSkrtu);

                return new PoradiKategorieDto(kat,
                [
                    .. spocteno.Select(p =>
                    {
                        var rada = body[(p.Lod, kat)];

                        // Škrty jsou indexy v řadě bez prázdných míst; tady se
                        // převedou zpátky na indexy zastávek.
                        var obsazene = rada.Select((b, i) => (b, i)).Where(x => x.b is not null).Select(x => x.i).ToList();

                        return new PoradiLodiDto(
                            p.Lod,
                            majitele.GetValueOrDefault(p.Lod, string.Empty),
                            [.. rada.Select(b => b?.Body)],
                            p.Body, p.Poradi, p.BodyPoSkrtu, p.PoradiPoSkrtu, p.Skrtnuto,
                            [.. rada.Select(b => b?.Kod)],
                            [.. p.Skrtnute.Select(i => obsazene[i])],
                            pred.TryGetValue(p.Lod, out var predtim) ? predtim : null,
                            pujcovni.Contains(p.Lod),
                            pujcovni.Contains(p.Lod)
                                ? [.. zastavky.Select(z => kormidelnici
                                    .FirstOrDefault(k => k.ZavodId == z.Zavod.Id && k.Lod == p.Lod)?.Kormidelnik)]
                                : null,
                            p.Shoda is { } s
                                ? new ShodaPoradiDto(s.Pred, s.Duvod, s.Misto, s.Pocet, s.Proti,
                                    s.Zastavka is { } kde ? zastavky[obsazene[kde]].Zavod.Slug : null)
                                : null);
                    }),
                ]);
            })
            .ToList();

        var hlavicky = new List<ZastavkaDto>();
        foreach (var (z, _) in zastavky)
            hlavicky.Add(new ZastavkaDto(z.Slug, z.Nazev, z.Datum, z.Poradi,
                await ZavodEndpoints.UznaniAsync(
                    db, z.Id, z.VysledkyUznanoV, z.Uznal, z.SnimekUznaniV, z.SnimekUznani, ct)));

        var regatCelkem = await db.Zavody.CountAsync(
            z => z.SerieId == serie.Id && z.Publikovano && z.Druh == DruhZastavky.Pohar
                 && z.Stav != StavZavodu.Zruseny, ct);

        return TypedResults.Ok(new PoradiSerieDto(
            serie.Slug, serie.Nazev, serie.Rok,
            hlavicky,
            poradi, serie.VerzePravidel,
            zastavky.Count >= 2 ? zastavky[^1].Zavod.Slug : null,
            regatCelkem));
    }
}
