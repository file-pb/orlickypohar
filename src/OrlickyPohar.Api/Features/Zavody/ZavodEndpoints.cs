using OrlickyPohar.Api.Features.Serial;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Bodovani;
using OrlickyPohar.Api.Features.Fotky;
using OrlickyPohar.Api.Features.Smernice;
using OrlickyPohar.Api.Features.Poradatele;
// Řez i třída se jmenují stejně, takže se prosté `Bodovani` uvnitř sousedního
// jmenného prostoru rozumí jako název jmenného prostoru. Alias to rozsekne.
using Vypocet = OrlickyPohar.Api.Features.Bodovani.Bodovani;

namespace OrlickyPohar.Api.Features.Zavody;

public record VysledekDto(
    string Lod, string Kategorie, string? Kormidelnik,
    int? PoradiVCili, int? CasSekundy, KodVysledku? Kod);

/// <param name="StavVysledku">
/// <b>V jakém stavu je zápis té rozjížďky.</b> Vydává se vždycky, i když
/// regata procesní děj zapnutý nemá — divák pak u publikovaných čísel
/// vidí, že jsou potvrzená, a to je informace, ne únik. Co se mění se
/// zapnutým přepínačem, je <em>které</em> rozjížďky sem vůbec přijdou
/// s čísly.
/// </param>
public record RozjizdkaDto(
    int Cislo, DateTimeOffset? StartV, StavRozjizdky Stav, bool DoSerie,
    IReadOnlyList<VysledekDto> Vysledky,
    StavVysledku StavVysledku = StavVysledku.Navrzeno,
    /// <summary>
    /// Kdy byl vyvěšen první opakovač, pokud ještě visí (ZPJ 29.2,
    /// 8. 11. 2026). <b>Vydává se i veřejně</b>, a to schválně: vlajka
    /// visí na stěžni a posádky ji vidí z vody — appka jim má říct totéž,
    /// protože v tomhle stavu žádný čas startu neexistuje a odpočet by
    /// jinak jen zmizel. Aditivně, starší klienti ho nečtou.
    /// </summary>
    DateTimeOffset? OpakovacOd = null,
    /// <summary>
    /// Orientační čas startu (10. 12. 2026): kdy zhruba se začne. Jen
    /// informace, dokud rozjížďka nejede; start řídí appka.
    /// </summary>
    DateTimeOffset? OrientacniStartV = null);

/// <summary>
/// Loď, která na zastávku přijela — bez ohledu na to, jestli se už jelo.
/// U plánované zastávky je to jediné, co o ní jde říct: výsledky ještě
/// nejsou a seznam přihlášených lodí ano.
/// </summary>
public record UcastDto(
    string Lod,
    string Kategorie,
    string? Kormidelnik,
    // Přihlášená loď, kterou pořadatel ještě nepotvrdil. Zrušené se sem
    // nedostanou vůbec. Na konci a s výchozí hodnotou: změny API jsou jen
    // aditivní a appka na telefonu o poli neví.
    bool Potvrzena = true,
    // Vyloučená rozhodčím. Na stránce zůstává, protože má výsledky.
    bool Vyloucena = false,
    /// <summary>
    /// Kolik telefonů má loď spárovaných a zapnutých ke sledování.
    /// <para>
    /// <b>Je to odpověď na „trackujeme tu loď dobře?"</b> (Filip,
    /// 26. 10. 2026), ne na „kde je" — vydává se tedy i mimo rozjížďku,
    /// kdy se polohy ven nepouštějí vůbec. Nula znamená, že z téhle lodi
    /// nepřijde nic, a to je vidět na tabuli dřív, než se odstartuje.
    /// </para>
    /// <para>
    /// Odebrané klíče a odepnuté telefony se nepočítají: telefon, který
    /// zůstal v autě, loď nesleduje, i když je spárovaný.
    /// </para>
    /// </summary>
    int Telefonu = 0,
    /// <summary>
    /// Stav baterie těch telefonů, v procentech a v pořadí, v jakém byly
    /// vydány. <c>null</c> u telefonu, který ho nehlásí — starší appka
    /// pole neposílá a <b>nedosazuje se pravděpodobná hodnota</b>.
    /// <para>
    /// Je to tentýž druh údaje jako počet: odpověď na „dojedeme s nimi do
    /// konce?", ne na „kde loď je". *„Vidíme všechny, ale jsou vybití"* je
    /// jiná zpráva než *„nevidíme je"* (Filip, 26. 10. 2026).
    /// </para>
    /// </summary>
    IReadOnlyList<int?>? Baterie = null,
    /// <summary>
    /// Číslo na plachtě, podle kterého loď pozná rozhodčí i soupeř
    /// (revize webu, 7. 12. 2026: listina bez něj neslouží tomu, kdo ji
    /// čte na břehu). Poznávací znak přihlášky se veřejně nevydává dál.
    /// Aditivně, starší klienti ho nečtou.
    /// </summary>
    string? CisloPlachty = null);

/// <summary>Body lodi v jedné rozjížďce, už jako pořadí v její kategorii.</summary>
public record BodyVRozjizdceDto(int Cislo, decimal Body, bool Skrtnuto);

/// <summary>
/// Výsledek lodi v závodě: součet bodů z rozjížděk a pořadí v kategorii.
/// Vítěz závodu má jeden bod — do seriálu z toho jde pořadí, ne tenhle součet.
/// </summary>
public record VysledekZavoduDto(
    string Lod, string Kategorie, decimal Body, int Poradi,
    IReadOnlyList<BodyVRozjizdceDto> Rozjizdky);

public record ZavodDetailDto(
    string Slug, string Nazev, DateOnly Datum, DateOnly? DatumKonce,
    string? Typ, string? Poradatel, StavZavodu Stav, DateOnly? PuvodniDatum,
    int PocetSkrtu, Vyhodnoceni Vyhodnoceni, decimal KoeficientDoSerie,
    IReadOnlyList<RozjizdkaDto> Rozjizdky,
    IReadOnlyList<VysledekZavoduDto> Poradi,
    IReadOnlyList<UcastDto> Lode,
    // Celé pole dohromady, bez ohledu na kategorie. Vydává se vždycky,
    // ukázat ho je věc `Vyhodnoceni` — do poháru jdou dál body
    // z kategorií (Filip, 22. 9. 2026). Aditivně, na konci.
    IReadOnlyList<VysledekZavoduDto>? PoradiCelkem = null,
    // Komunitní akce má stránku jako zastávka, jen bez výsledků a pravidel.
    DruhZastavky Druh = DruhZastavky.Pohar,
    // Pořadatel i s webem, kontaktem a souřadnicemi. `Poradatel` výš zůstává
    // jako jméno pro appku, která o záznamu neví.
    PoradatelDto? Medailonek = null,
    // Ročník, který výsledky regat veřejně nevydává (Serie.VysledkyZavoduVerejne).
    // Bez tohohle příznaku vypadá odjetá regata jako plánovaná: prázdné
    // rozjížďky a prázdné pořadí, a čtenář nemá jak poznat rozdíl mezi
    // „nejelo se" a „neukazujeme to". Aditivně, výchozí false — starší
    // klienti o něm nevědí a nic se jim nemění.
    bool VysledkySkryte = false,
    // Plachetní směrnice vyvěšené u zastávky, od nejnovější verze. U regaty
    // je to povinný dokument a appka je oficiální vývěska, takže se vydává
    // veřejně a se všemi verzemi — co bylo vyvěšené, musí jít doložit.
    IReadOnlyList<SmerniceDto>? Smernice = null,
    // Verze bodovacích pravidel ročníku. Vydává se ze stejného důvodu jako
    // počet škrtů a koeficient: bez ní se pořadí nedá zkontrolovat a čtenář
    // nemá jak poznat, podle čeho se počítalo.
    int VerzePravidel = 1,
    // Regata, která pouští ven i nepodepsaná čísla — každé se svým stavem
    // (Filip, 9. 10. 2026, „procesní děj"). Čtenář to musí vědět, jinak
    // by předběžné pořadí vypadalo jako hotové. Aditivně, výchozí false.
    bool ProcesniDej = false,
    // Konec okna závodního dne (skutečný, ne jen tvrdý), pokud nějaké běželo. Vydává se kvůli
    // tabuli: <b>rozjížďka, která „běží" po konci okna, je zapomenutá</b>,
    // a tenhle čas je jediná mez, která to pozná u dvacetičtyřhodinovky
    // stejně dobře jako u odpolední regaty (Filip, 24. 10. 2026: *„24 se
    // jede klidně 30 h i s tou přípravou a dojezdy"*). Polohy to
    // neprozrazuje, je to provozní čas regaty.
    DateTimeOffset? OknoDo = null,
    // Délka startovní procedury téhle regaty v minutách. Bez ní neumí
    // klient spočítat odpočet: ví, kdy je start, ale ne odkdy procedura
    // běží — a pětiminutovka z ZPJ 26 je jen výchozí hodnota, pravidlo
    // k ní má hvězdičku *„nebo tak, jak je stanoveno ve vypsání závodu
    // nebo v plachetních směrnicích"* (nález R12 oponentury rozhodčího).
    // Bez tohohle pole by appka i tabule počítaly pětku i u regaty, která
    // startuje jinak, a lhaly by tím hlasitěji, čím blíž je start.
    // Aditivně, výchozí je ta pětka — starší klient o poli neví.
    int DelkaProceduryMin = Procedura.DelkaVychozi,
    // <b>Jedeme do přístavu</b> (28. 11. 2026): konec závodního dne, pokud
    // platí — server ho sem dá jen tehdy, takže klient nic nepočítá.
    // Posádka podle něj místo „Čeká se“ ukáže konec dne, divák taky.
    // Aditivně, starší klient o poli neví.
    KonecDneVerejnyDto? KonecDne = null,
    // <b>Uznání výsledků</b> (konzilium 4. 12. 2026). Veřejně dva stavy:
    // předběžné a uznané. `null` znamená, že regata uznaná nikdy nebyla —
    // čísla jsou předběžná. Aditivně, na konci.
    UznaniVerejneDto? Uznani = null,
    // <b>Věta rozhodčího k předběžným výsledkům</b> (revize průchodů, Z4):
    // „Uznání čekám do neděle, kontroluji papírový zápis." Jen dokud
    // regata uznaná není; patří do pruhu „předběžné". Aditivně, na konci.
    string? PoznamkaUznani = null,
    // <b>Vede regata protesty?</b> (Filip, 12. 12. 2026). S vypnutými
    // (`Zavod.ProtestyVypnute`) pruh předběžných výsledků o protestech
    // nemluví — „Do uznání se ještě mohou změnit." místo „Po protestech…".
    // Aditivně, na konci; výchozí true, starší klient o poli neví.
    bool ProtestyZapnute = true);

/// <summary>
/// Stav uznání regaty pro veřejnou stránku a tabuli. Jeden zdroj pro
/// stavový pruh (ZAVER, bod 7).
/// </summary>
/// <param name="Uznano">Výsledky jsou uznané a počítají se do poháru.</param>
/// <param name="Uznal">Zobrazované jméno toho, kdo uznal.</param>
/// <param name="VzatoZpetV">Uznání se vzalo zpět a opravuje se. Čísla na stránce jsou pak ze snímku.</param>
/// <param name="Opravuje">Které rozjížďky se po vzetí zpět opravují.</param>
/// <param name="PlatiUznaneZ">Kdy byla regata naposled uznaná — „v poháru zatím platí uznané z…".</param>
/// <param name="ZeSnimku">Čísla rozjížděk na stránce jsou ze snímku uznání (uznaná, nebo naposled uznaná podoba), ne živá.</param>
public record UznaniVerejneDto(
    bool Uznano,
    DateTimeOffset? UznanoV,
    string? Uznal,
    DateTimeOffset? VzatoZpetV,
    string? DuvodVzetiZpet,
    IReadOnlyList<int> Opravuje,
    DateTimeOffset? PlatiUznaneZ,
    bool ZeSnimku);

/// <summary>
/// Veřejné čtení jedné zastávky. Pravidla závodu (škrty, vyhodnocení,
/// koeficient) se vydávají spolu s výsledky schválně: bez nich se pořadí
/// nedá zkontrolovat a divák nemá jak poznat, proč se která rozjížďka
/// nepočítá.
/// <para>
/// Body počítá <b>server</b>. Vydávají se vedle výsledků, ne místo nich:
/// syrové pořadí z vody je pravda, body jsou z něj dopočítané.
/// </para>
/// </summary>
public static class ZavodEndpoints
{
    /// <summary>
    /// Náhradní kategorie pro výpočet celého pole. Prázdná schválně: je to
    /// klíč výpočtu, ne název, který by se někde ukázal.
    /// </summary>
    private const string CelePole = "";

    public static void MapZavody(this IEndpointRouteBuilder app)
    {
        app.MapGet("/serie/{serieSlug}/zavody/{slug}", DetailAsync)
            .WithTags("Závody")
            .WithSummary("Vrátí regatu s rozjížďkami a výsledky");

        // <b>Veřejně a bez přihlášení</b> (nález R1, 28. 10. 2026): ZPJ 25.1
        // žádají, aby vypsání bylo dostupné každé lodi <b>dřív, než se
        // přihlásí</b> — a podle něj se člověk rozhoduje, jestli pojede.
        // Vlastní cesta, ne pole v detailu: detail si tahá tabule každých
        // dvacet vteřin a vypsání se mezitím nemění.
        app.MapGet("/serie/{serieSlug}/zavody/{slug}/vypsani", VypsaniAsync)
            .WithTags("Závody")
            .WithSummary("Vrátí vypsání závodu sestavené podle Dodatku J1");
    }

    /// <summary>
    /// Kdo na zastávku přijel. U plánované zastávky je to jediný obsah, který
    /// stránka má — a u odjeté se z toho pozná loď, která přijela a nakonec
    /// nestartovala v žádné rozjížďce. U ročníku se skrytými výsledky je to
    /// zase jediné, co ze zastávky zbude.
    /// <para>
    /// Veřejně jen lodě, které jedou nebo jely (<c>Prihlasky.VerejneViditelna</c>,
    /// tady rozepsané, aby se dotaz přeložil do SQL). Požadavky, odhlášené
    /// a nepřijaté zůstávají jen pro pořadatele.
    /// </para>
    /// </summary>
    private static Task<List<UcastDto>> LodeAsync(AppDbContext db, int zavodId, CancellationToken ct) =>
        db.Ucasti
            .Where(u => u.ZavodId == zavodId
                        && (u.Stav == StavUcasti.Prihlasena || u.Stav == StavUcasti.Potvrzena
                            || u.Stav == StavUcasti.Vyloucena)
                        && PrihlaskyRocniku.Pocitane.Contains(u.Prihlaska!.Stav))
            .OrderBy(u => u.Prihlaska!.Kategorie!.Poradi).ThenBy(u => (u.Prihlaska!.NazevLodi ?? u.Prihlaska!.Lod!.Nazev))
            .Select(u => new UcastDto(
                (u.Prihlaska!.NazevLodi ?? u.Prihlaska!.Lod!.Nazev),
                u.Prihlaska.Kategorie!.Nazev,
                u.Kormidelnik == null ? null : u.Kormidelnik.Jmeno + " " + u.Kormidelnik.Prijmeni,
                u.Stav != StavUcasti.Prihlasena,
                u.Stav == StavUcasti.Vyloucena,
                db.Klice.Count(k =>
                    k.LodId == u.Prihlaska.LodId && k.OdebranV == null && k.Sleduje),
                db.Klice
                    .Where(k => k.LodId == u.Prihlaska.LodId && k.OdebranV == null && k.Sleduje)
                    .OrderBy(k => k.VydanV)
                    .Select(k => k.BaterieProcent)
                    .ToList(),
                u.Prihlaska.Lod!.CisloPlachty))
            .ToListAsync(ct);

    /// <summary>
    /// Vyvěšené směrnice zastávky, od nejnovější. Bez úložiště prázdné.
    /// <para>
    /// <b>Stažené verze se nevydávají vůbec</b>, ne jen bez adresy: appka
    /// zůstává lidem na telefonech a starší verze klienta by o stažení
    /// nevěděla. Odkaz na odvolaný dokument je to jediné, co se tu stát
    /// nesmí; že verze zmizela z vývěsky, je vidět ve správě i v historii
    /// (oponentura, 5. 10. 2026).
    /// </para>
    /// </summary>
    private static async Task<List<SmerniceDto>> SmerniceAsync(
        AppDbContext db, IUloziste uloziste, int zavodId, CancellationToken ct)
    {
        var smernice = await db.Smernice
            .Include(s => s.Vyvesil)
            .Where(s => s.ZavodId == zavodId && s.StazenoV == null)
            .OrderByDescending(s => s.Verze)
            .ToListAsync(ct);

        return [.. smernice.Select(s => Vyveseni.Dto(s, uloziste.VerejnaAdresa)).OfType<SmerniceDto>()];
    }

    /// <summary>
    /// Vypsání závodu jako dokument (nálezy R1 a R8, 28. 10. 2026).
    /// Sestavuje ho <see cref="Vypsani.Sestav"/> z dat regaty a ročníku —
    /// tady se jen posbírají.
    /// <para>
    /// <b>Komunitní akce vypsání nemá</b>, stejně jako nemá výsledky: nejede
    /// se podle závodních pravidel, takže není co vypisovat.
    /// </para>
    /// </summary>
    private static async Task<Results<Ok<VypsaniDto>, NotFound>> VypsaniAsync(
        string serieSlug, string slug, AppDbContext db, CancellationToken ct)
    {
        var zavod = await db.Zavody
            .Where(z => z.Slug == slug && z.Publikovano
                        && z.Serie!.Slug == serieSlug && z.Serie.Publikovano)
            .Select(z => new
            {
                z.Id, z.SerieId, z.Nazev, z.Datum, z.DatumKonce, z.Typ, z.Poradatel, z.Druh,
                z.UzaverkaPrihlasek, z.Startovne, z.PrvniVyzyvaciZnameni, z.DelkaProceduryMin,
                z.PocetSkrtu, z.KoeficientDoSerie, z.PosunDoSerie, z.Vyhodnoceni,
                SerieNazev = z.Serie!.Nazev, z.Serie.Rok,
                SkrtySerie = z.Serie.PocetSkrtu, z.Serie.VerzePravidel,
                // Dva body, které vydává pořadatel sám (R21).
                z.Draha, z.PosledniStartV, z.MistoKonani, z.PocetRozjizdek,
            })
            .FirstOrDefaultAsync(ct);

        if (zavod is null || Kalendar.ProcNejdePoharove(zavod.Druh) is not null)
            return TypedResults.NotFound();

        var kategorie = await db.Kategorie
            .Where(k => k.SerieId == zavod.SerieId)
            .OrderBy(k => k.Poradi)
            .Select(k => k.Nazev)
            .ToListAsync(ct);

        var maSmernice = await db.Smernice.AnyAsync(
            sm => sm.ZavodId == zavod.Id && sm.StazenoV == null, ct);

        return TypedResults.Ok(Vypsani.Sestav(new VypsaniVstup(
            zavod.SerieNazev, zavod.Rok, zavod.Nazev, zavod.Datum, zavod.DatumKonce,
            zavod.Poradatel, zavod.Typ,
            zavod.UzaverkaPrihlasek, zavod.Startovne, zavod.PrvniVyzyvaciZnameni,
            zavod.DelkaProceduryMin,
            kategorie,
            zavod.PocetSkrtu, zavod.KoeficientDoSerie, zavod.PosunDoSerie, zavod.Vyhodnoceni,
            zavod.SkrtySerie,
            PravidlaBodovani.Podle(zavod.VerzePravidel),
            maSmernice,
            zavod.Draha, zavod.PosledniStartV, zavod.MistoKonani, zavod.PocetRozjizdek)));
    }

    private static async Task<Results<Ok<ZavodDetailDto>, NotFound>> DetailAsync(
        string serieSlug, string slug, AppDbContext db, IUloziste uloziste, TimeProvider cas,
        CancellationToken ct)
    {
        var zavod = await db.Zavody
            .Where(z => z.Slug == slug && z.Publikovano
                        && z.Serie!.Slug == serieSlug && z.Serie.Publikovano)
            .Select(z => new
            {
                z.Id, z.SerieId, z.Slug, z.Nazev, z.Datum, z.DatumKonce, z.Typ, z.Poradatel,
                z.Stav, z.PuvodniDatum, z.PocetSkrtu, z.Vyhodnoceni, z.KoeficientDoSerie,
                z.ProcesniDej,
                z.Druh, z.PoradatelZaznam, FotkaPoradatele = z.PoradatelZaznam!.Fotka,
                VysledkyVerejne = z.Serie!.VysledkyZavoduVerejne,
                z.Serie.VerzePravidel,
                z.DelkaProceduryMin,
                z.KonecDneV, z.KonecDneDuvod, z.KonecDneRegataKonci,
                z.VysledkyUznanoV, z.SnimekUznani, z.SnimekUznaniV, z.PoznamkaUznani,
                z.ProtestyVypnute,
                Uznal = db.Uzivatele.Where(u => u.Id == z.UznalId).Select(u => u.Zobrazovane).FirstOrDefault(),
            })
            .FirstOrDefaultAsync(ct);

        if (zavod is null) return TypedResults.NotFound();

        // <b>Uznaná regata ukazuje uznanou podobu, a po vzetí zpět tu
        // naposled uznanou</b> (ZAVER, bod 4): pohár i veřejná stránka regaty
        // počítají ze snímku, dokud se oprava znovu neuzná. Rozpracovaná
        // čísla vidí jen správa. U uznané regaty se snímek s živými daty
        // shoduje (je zmrazená) — čte se ze snímku i tak, ať jsou cesty
        // k číslům jen dvě: předběžná živá a uznaná ze snímku.
        var snimek = Uznani.Nacti(zavod.SnimekUznani);

        var konecDne = zavod.KonecDneV is null
            ? null
            : KonecDne.Verejne(
                zavod.KonecDneV, zavod.KonecDneDuvod, zavod.KonecDneRegataKonci,
                await KonecDneSprava.PosledniRozpravaAsync(db, zavod.Id, ct), cas.GetUtcNow());

        // Ročník, který výsledky regat veřejně nevydává: stránka zastávky
        // zůstane — termín, pořadatel, kdo přijel — ale rozjížďky a pořadí
        // se nevydají. Zkratka je tu schválně nahoře, ne filtr v dotazech
        // níž: kdyby se čísla načetla a teprve pak zahodila, stačilo by
        // jedno nedopatření v projekci a byla by venku.
        if (!zavod.VysledkyVerejne)
        {
            var kdoPrijel = await LodeAsync(db, zavod.Id, ct);
            var smerniceSkryte = await SmerniceAsync(db, uloziste, zavod.Id, ct);
            return TypedResults.Ok(new ZavodDetailDto(
                zavod.Slug, zavod.Nazev, zavod.Datum, zavod.DatumKonce, zavod.Typ, zavod.Poradatel,
                zavod.Stav, zavod.PuvodniDatum, zavod.PocetSkrtu, zavod.Vyhodnoceni,
                zavod.KoeficientDoSerie, [], [], kdoPrijel, [], zavod.Druh,
                zavod.PoradatelZaznam is null
                    ? null
                    : PoradateleSprava.Dto(zavod.PoradatelZaznam, zavod.FotkaPoradatele, uloziste.VerejnaAdresa),
                VysledkySkryte: true,
                Smernice: smerniceSkryte,
                VerzePravidel: zavod.VerzePravidel,
                OknoDo: await OknoDoAsync(db, zavod.Id, ct),
                DelkaProceduryMin: zavod.DelkaProceduryMin,
                KonecDne: konecDne,
                ProtestyZapnute: !zavod.ProtestyVypnute));
        }

        // Jeden dotaz na všechny výsledky závodu, ne dotaz na rozjížďku.
        // Rozjížděk bývá osm a lodí dvacet — N+1 by tu bylo osm zbytečných cest.
        //
        // Jen publikované: dokud správce výsledky nepustí ven, rozjížďka na
        // stránce je (jelo se), ale čísla u ní ne. Prázdná rozjížďka je
        // pravda, nepotvrzené pořadí by pravda být nemuselo.
        // <b>Co se pustí ven, rozhoduje přepínač regaty</b> (Filip,
        // 9. 10. 2026, „procesní děj"). Výchozí je ten konzervativní —
        // jen publikovaná čísla —, protože publikaci dělá správce a
        // hospoda by jinak viděla pořadí, které se ještě může změnit.
        // Se zapnutým dějem jdou ven i nepodepsaná a každá rozjížďka
        // s sebou nese `StavVysledku`, aby šlo poznat, co už někdo
        // podepsal a co ne.
        //
        // <b>Eliminovaná ven nejde ani tak.</b> „Neplatí nikde" není
        // stupeň rozpracovanosti, u kterého by mělo smysl ukazovat čísla
        // a čekat, jak to dopadne.
        //
        // <b>Dojetá rozjížďka je venku sama, jako předběžná</b> (ZAVER,
        // bod 6, 4. 12. 2026; ruční publikace zrušená revizí průchodů, Z2,
        // 6. 12. 2026). `Publikovano` se tu čte dál, aby nezmizelo, co
        // někdo dřív pustil ven ručně, a nastavuje ho uznání. Rozepsané
        // `Uznani.Venku`, aby se dotaz přeložil do SQL.
        var radky = await db.Vysledky
            .Where(v => v.Rozjizdka!.ZavodId == zavod.Id
                        && (v.Rozjizdka.Publikovano
                            || (v.Rozjizdka.StavVysledku != StavVysledku.Eliminovano
                                && (v.Rozjizdka.Stav == StavRozjizdky.Dokoncena || zavod.ProcesniDej)))
                        // Deaktivovaná loď není vidět ani tady, jinak by
                        // výsledky regaty a pořadí ročníku dávaly jiné body.
                        && PrihlaskyRocniku.Pocitane.Contains(v.Ucast!.Prihlaska!.Stav))
            .OrderBy(v => v.Rozjizdka!.Cislo)
            .ThenBy(v => v.PoradiVCili ?? int.MaxValue)
            .Select(v => new
            {
                v.Rozjizdka!.Cislo,
                v.Rozjizdka.StartV,
                v.Rozjizdka.Stav,
                v.Rozjizdka.DoSerie,
                Lod = (v.Ucast!.Prihlaska!.NazevLodi ?? v.Ucast!.Prihlaska!.Lod!.Nazev),
                Kategorie = v.Ucast.Prihlaska.Kategorie!.Nazev,
                Kormidelnik = v.Ucast.Kormidelnik == null
                    ? null
                    : v.Ucast.Kormidelnik.Jmeno + " " + v.Ucast.Kormidelnik.Prijmeni,
                v.PoradiVCili,
                v.NamerenyCas,
                v.Kod,
            })
            .ToListAsync(ct);

        var lode = await LodeAsync(db, zavod.Id, ct);

        // Seznam rozjížděk se bere z rozjížděk, ne z výsledků: rozjížďka bez
        // jediného zapsaného řádku i ta s nepublikovanými čísly na stránce
        // být má, jen prázdná.
        //
        // <b>Zrušená taky</b> (Filip, 17. 10. 2026: *„ať zůstane vidět jako
        // zrušená"*). Dřív se odsud vyfiltrovala a divákovi prostě zmizela
        // jedna rozjížďka z řady — to je horší než říct, že se nejela.
        // Nepočítat ji se musí až u bodů, ne tím, že se zatají: filtr
        // o pár řádků níž.
        var vsechny = await db.Rozjizdky
            .Where(r => r.ZavodId == zavod.Id)
            .OrderBy(r => r.Cislo)
            .Select(r => new { r.Cislo, r.StartV, r.Stav, r.DoSerie, r.StavVysledku, r.OpakovacOd, r.OrientacniStartV })
            .ToListAsync(ct);

        var podleCisla = radky.GroupBy(r => r.Cislo).ToDictionary(g => g.Key, g => g.ToList());
        var stavVysledku = vsechny.ToDictionary(r => r.Cislo, r => r.StavVysledku);

        if (snimek is not null)
        {
            // Řádky ze snímku s živou lodí a kategorií (deaktivace platí dál).
            // Rozjížďka, která ve snímku není, je na stránce prázdná — dojela
            // až po vzetí zpět a uznaná ještě nebyla.
            var ucastiSnimku = snimek.Rozjizdky.SelectMany(r => r.Vysledky).Select(v => v.UcastId).Distinct().ToList();
            var lodeSnimku = await db.Ucasti
                .Where(u => ucastiSnimku.Contains(u.Id) && PrihlaskyRocniku.Pocitane.Contains(u.Prihlaska!.Stav))
                .Select(u => new
                {
                    u.Id,
                    Lod = (u.Prihlaska!.NazevLodi ?? u.Prihlaska!.Lod!.Nazev),
                    Kategorie = u.Prihlaska.Kategorie!.Nazev,
                    Kormidelnik = u.Kormidelnik == null ? null : u.Kormidelnik.Jmeno + " " + u.Kormidelnik.Prijmeni,
                })
                .ToDictionaryAsync(u => u.Id, ct);

            var veSnimku = snimek.Rozjizdky.ToDictionary(r => r.Cislo);
            podleCisla = vsechny.ToDictionary(r => r.Cislo, r => veSnimku.TryGetValue(r.Cislo, out var sr)
                ? [
                    .. sr.Vysledky
                        .Where(v => lodeSnimku.ContainsKey(v.UcastId))
                        .OrderBy(v => v.PoradiVCili ?? int.MaxValue)
                        .Select(v => new
                        {
                            r.Cislo, sr.StartV, Stav = StavRozjizdky.Dokoncena, sr.DoSerie,
                            lodeSnimku[v.UcastId].Lod, lodeSnimku[v.UcastId].Kategorie,
                            lodeSnimku[v.UcastId].Kormidelnik,
                            v.PoradiVCili,
                            NamerenyCas = v.CasSekundy is { } c ? (TimeSpan?)TimeSpan.FromSeconds(c) : null,
                            v.Kod,
                        }),
                ]
                // Prázdný seznam téhož (anonymního) typu jako řádky z dotazu.
                : podleCisla.GetValueOrDefault(r.Cislo, []).Take(0).ToList());
            // Ve snímku platí, co platilo při uznání: rozjížďka, která tam
            // je, se počítá, i kdyby ji oprava mezitím zrušila.
            stavVysledku = vsechny.ToDictionary(
                r => r.Cislo,
                r => veSnimku.ContainsKey(r.Cislo) ? StavVysledku.Schvaleno : StavVysledku.Eliminovano);
        }

        // <b>Stav se u zrušené dopočítá, nebere se uložený.</b> `Stav` jde
        // se zrušením od 17. 10. 2026, jenže rozjížďka eliminovaná dřív —
        // nebo přinesená importem ročníku — ho má pořád starý. Na stránce
        // by pak visela bez jakékoliv známky, že se nejela, což je přesně
        // ta díra v číslování, kvůli které tu zůstává vidět.
        var rozjizdky = vsechny
            .Select(r => new RozjizdkaDto(
                r.Cislo, r.StartV,
                Workflow.Plati(r.StavVysledku) ? r.Stav : StavRozjizdky.Zrusena,
                r.DoSerie,
            [
                .. podleCisla.GetValueOrDefault(r.Cislo, []).Select(v => new VysledekDto(
                    v.Lod, v.Kategorie, v.Kormidelnik, v.PoradiVCili,
                    v.NamerenyCas == null ? null : (int)v.NamerenyCas.Value.TotalSeconds,
                    v.Kod)),
            ], r.StavVysledku, r.OpakovacOd,
                r.Stav == StavRozjizdky.Planovana && r.StartV is null ? r.OrientacniStartV : null))
            .ToList();

        // Kódy mají přihlášených do závodu + 1 (A5.2), takže je potřeba
        // vědět, kolik lodí přihlášených je — i těch, co nepřijely.
        var prihlaseno = await db.Ucasti
            .Where(u => u.ZavodId == zavod.Id && Vypocet.PrihlasenaDoZavodu.Contains(u.Stav)
                        && PrihlaskyRocniku.Pocitane.Contains(u.Prihlaska!.Stav))
            .GroupBy(u => u.Prihlaska!.Kategorie!.Nazev)
            .Select(g => new { Kategorie = g.Key, Pocet = g.Count() })
            .ToDictionaryAsync(x => x.Kategorie, x => x.Pocet, ct);

        // Pravidla podle verze ročníku, ne poslední podoba kódu: uzavřený
        // ročník se nehýbe (viz PravidlaBodovani).
        var pravidla = PravidlaBodovani.Podle(zavod.VerzePravidel);

        // <b>Do bodů jde všechno, co se v závodě odjelo a je venku</b> —
        // příznak `DoSerie` rozhoduje o poháru, ne o výsledku závodu.
        // Zrušená rozjížďka se nejela, takže se nepočítá nikam; na stránce
        // zůstává vidět, aby divák poznal, proč v řadě chybí.
        var bodovane = rozjizdky
            .Where(r => Workflow.Plati(stavVysledku[r.Cislo]))
            .ToList();

        var poradi = Vypocet.VysledkyZavodu(
        [
            .. bodovane.Select(r => new RozjizdkaVstup(r.Cislo,
                [.. r.Vysledky.Select(v => new VysledekVstup(v.Lod, v.Kategorie, v.PoradiVCili, v.Kod))])),
        ], zavod.PocetSkrtu, prihlaseno, pravidla);

        // Kategorie se řadí podle série, ne podle toho, v jakém pořadí je
        // vrátila databáze. Abecedně by Nad7m předběhlo Race bez důvodu
        // a klienti by to museli dorovnávat každý sám.
        var poradiKategorii = await db.Kategorie
            .Where(k => k.SerieId == zavod.SerieId)
            .ToDictionaryAsync(k => k.Nazev, k => k.Poradi, ct);

        poradi = [.. poradi
            .OrderBy(v => poradiKategorii.GetValueOrDefault(v.Kategorie, int.MaxValue))
            .ThenBy(v => v.Poradi)];

        // Celé pole dohromady: tentýž výpočet, jen kategorie je jedna pro
        // všechny. Nejde o jiné pravidlo, jen o jiné seskupení — vítěz
        // dlouhé regaty se vyhlašuje napříč kategoriemi.
        var celePole = Vypocet.VysledkyZavodu(
        [
            .. bodovane.Select(r => new RozjizdkaVstup(r.Cislo,
                [.. r.Vysledky.Select(v => new VysledekVstup(v.Lod, CelePole, v.PoradiVCili, v.Kod))])),
        ], zavod.PocetSkrtu, new Dictionary<string, int> { [CelePole] = prihlaseno.Values.Sum() },
            pravidla);

        // Kategorie lodi zůstává k zobrazení, i když se pořadí počítá bez ní.
        var kategorieLodi = rozjizdky
            .SelectMany(r => r.Vysledky)
            .GroupBy(v => v.Lod)
            .ToDictionary(g => g.Key, g => g.First().Kategorie);

        return TypedResults.Ok(new ZavodDetailDto(
            zavod.Slug, zavod.Nazev, zavod.Datum, zavod.DatumKonce, zavod.Typ, zavod.Poradatel,
            zavod.Stav, zavod.PuvodniDatum, zavod.PocetSkrtu, zavod.Vyhodnoceni, zavod.KoeficientDoSerie,
            rozjizdky,
            [.. poradi.Select(v => new VysledekZavoduDto(
                v.Lod, v.Kategorie, v.Body, v.Poradi,
                [.. v.Rozjizdky.Select(b => new BodyVRozjizdceDto(b.Cislo, b.Body, b.Skrtnuto))]))],
            lode,
            [.. celePole.OrderBy(v => v.Poradi).Select(v => new VysledekZavoduDto(
                v.Lod, kategorieLodi.GetValueOrDefault(v.Lod, ""), v.Body, v.Poradi,
                [.. v.Rozjizdky.Select(b => new BodyVRozjizdceDto(b.Cislo, b.Body, b.Skrtnuto))]))],
            zavod.Druh,
            zavod.PoradatelZaznam is null
                ? null
                : PoradateleSprava.Dto(zavod.PoradatelZaznam, zavod.FotkaPoradatele, uloziste.VerejnaAdresa),
            Smernice: await SmerniceAsync(db, uloziste, zavod.Id, ct),
            VerzePravidel: zavod.VerzePravidel,
            ProcesniDej: zavod.ProcesniDej,
            OknoDo: await OknoDoAsync(db, zavod.Id, ct),
            DelkaProceduryMin: zavod.DelkaProceduryMin,
            KonecDne: konecDne,
            Uznani: await UznaniAsync(db, zavod.Id, zavod.VysledkyUznanoV, zavod.Uznal,
                zavod.SnimekUznaniV, zavod.SnimekUznani, ct),
            PoznamkaUznani: zavod.VysledkyUznanoV is null ? zavod.PoznamkaUznani : null,
            ProtestyZapnute: !zavod.ProtestyVypnute));
    }

    /// <summary>
    /// Stav uznání pro veřejnost. <c>null</c>, když regata uznaná nikdy
    /// nebyla — čísla jsou pak předběžná a říct to je věc klienta.
    /// </summary>
    /// <remarks>Volá ho i pořadí poháru — u regaty v opravě říká tentýž řádek.</remarks>
    internal static async Task<UznaniVerejneDto?> UznaniAsync(
        AppDbContext db, int zavodId, DateTimeOffset? uznanoV, string? uznal,
        DateTimeOffset? snimekV, string? snimekJson, CancellationToken ct)
    {
        if (uznanoV is not null)
            return new UznaniVerejneDto(true, uznanoV, uznal, null, null, [], snimekV, true);

        if (Uznani.Nacti(snimekJson) is not { } snimek) return null;

        var vzato = await db.HistorieUznani
            .Where(h => h.ZavodId == zavodId && h.Udalost == UdalostUznani.VzatoZpet)
            .OrderByDescending(h => h.Kdy).ThenByDescending(h => h.Id)
            .Select(h => new { h.Kdy, h.Duvod })
            .FirstOrDefaultAsync(ct);
        var rozjizdky = await db.Rozjizdky.AsNoTracking().Where(r => r.ZavodId == zavodId).ToListAsync(ct);

        return new UznaniVerejneDto(
            false, null, null, vzato?.Kdy, vzato?.Duvod,
            UznaniSprava.Opravuje(snimek, rozjizdky), snimekV, true);
    }

    /// <summary>
    /// Konec posledního okna závodního dne, nebo <c>null</c>, když regata
    /// žádné nemá. <b>Skutečný konec, ne jen tvrdý</b>: uzavřel-li den
    /// člověk dřív, platí jeho čas — tabule jinak o dřív uzavřeném dni
    /// nevěděla a rozjížďku po něm měla za jedoucí.
    /// <para>
    /// <b>Bere se poslední otevřené, ne to běžící.</b> Tabule s ním pozná
    /// rozjížďku, kterou nikdo neuzavřel — a ta se pozná právě tím, že
    /// „běží" i potom, co tracker dávno skončil.
    /// </para>
    /// </summary>
    private static async Task<DateTimeOffset?> OknoDoAsync(
        AppDbContext db, int zavodId, CancellationToken ct) =>
        await db.Okna
            .Where(o => o.ZavodId == zavodId)
            .OrderByDescending(o => o.OtevrenoV)
            .Select(o => (DateTimeOffset?)(o.ZavrenoV != null && o.ZavrenoV < o.TvrdyKonec
                ? o.ZavrenoV
                : o.TvrdyKonec))
            .FirstOrDefaultAsync(ct);
}
