using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using OrlickyPohar.Api.Features.Fotky;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Sprava;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Start rozjížďky. Bez času platí okamžik požadavku.</summary>
public record StartVstup(
    DateTimeOffset? StartV = null,
    /// <summary>
    /// Kdy to telefon zapsal (ST3). Posílá ho jen appka: podle něj se pozná
    /// start z výpadku signálu, který přebíjí, co mezitím zapsal zástupce.
    /// </summary>
    DateTimeOffset? ZapsanoV = null);

/// <summary>
/// Který úkon startovní procedury se provádí a <b>kdy ho startér zmáčkl</b>.
/// <para>
/// <b>Čas startu se pořád nepředává</b> a předávat nesmí: spuštění
/// i odvolání ho počítají z pravidel (ZPJ 26 a 29.2) a z délky procedury
/// regaty. <see cref="ZapsanoV"/> je něco jiného — je to okamžik stisku,
/// tedy ten „teď", na který se pravidlo použije.
/// </para>
/// <para>
/// <b>Bez něj by výpadek sítě posunul start.</b> Appka u vody odpočítává
/// z vlastních hodin a úkon podrží, dokud nemá kam ho odeslat; serverový
/// čas zápisu je pak chvíle, kdy telefon chytil síť. Start by tím padl
/// později, než ho posádky slyšely — a to je přesně ten rozpor, kterému
/// pyramida autority brání (velitelský čas vzniká na telefonu hlavního
/// startéra). Cizí hodiny se neberou naslepo, mez hlídá
/// <see cref="Spolecne.CasKlienta"/>.
/// </para>
/// <para>
/// <b><see cref="NovyStartV"/> jen u odkladu</b> (ST5, 14. 12. 2026): nový
/// čas, na který se odkládá, v témže těle. Dvěma voláními se rozešlo
/// pořadí a odklad smazal čas, který dorazil před ním.
/// </para>
/// </summary>
public record ProceduraVstup(
    DruhProcedury Druh, DateTimeOffset? ZapsanoV = null, DateTimeOffset? NovyStartV = null);

/// <summary>
/// Zastavení časomíry. Bez času se vezme okamžik požadavku;
/// <c>Pustit: true</c> zastavení zruší a čas běží dál.
/// </summary>
public record KonecVstup(
    DateTimeOffset? KonecV = null,
    bool Pustit = false,
    // Kde byl rozhodčí, když rozjížďku uzavřel. Appka to nezobrazuje;
    // doloží to rozhodnutí, které někdo později zpochybní.
    Spolecne.OkolnostiVstup? Okolnosti = null);

/// <summary>Nová rozjížďka. Bez těla jde do poháru, jako dřív.</summary>
public record NovaRozjizdkaVstup(bool DoSerie = true, DateTimeOffset? OrientacniStartV = null);

/// <summary>Orientační čas startu; <c>null</c> ho smaže.</summary>
public record OrientacniStartVstup(DateTimeOffset? OrientacniStartV);

/// <summary>Zařazení rozjížďky do poháru.</summary>
public record DoSerieVstup(bool DoSerie);

/// <summary>
/// Fotka papírového zápisu. Autor ani souhlas se neposílají — doklad
/// z cíle se nikde nezveřejňuje a nahrál ho ten, kdo je přihlášený.
/// </summary>
public record PapirFormular(IFormFile? Soubor);

/// <summary>Poznávací znak lodi na regatě. Prázdný znak smaže.</summary>
public record ZnakVstup(string? Znak);

/// <summary>
/// Workflow výsledků: navrženo → ověřeno → schváleno → potvrzeno, k tomu
/// vrácení k revizi a eliminace. A zápis samotných čísel.
/// <para>
/// <b>Stav se vede na rozjížďce, ne na jednotlivém výsledku.</b> Rozhodčí
/// schvaluje sadu výsledků jako celek; stav na řádku by znamenal, že
/// rozjížďka může být zpola schválená.
/// </para>
/// <para>
/// Pravidla přechodů leží ve <see cref="Workflow"/>, pravidla zápisu
/// v <see cref="Zapis"/> — jedna funkce s testy, ne rozeseté podmínky po
/// endpointech.
/// </para>
/// </summary>
public static class VysledkyEndpoints
{
    public static void MapSpravaVysledku(this IEndpointRouteBuilder app)
    {
        var g = app.MapSpravu("/sprava/serie/{serie}/vysledky");

        g.MapGet("/", ZastavkyAsync)
            .Produces<List<ZastavkaVysledkyDto>>()
            .WithSummary("Vypíše regaty ročníku i s tím, kolik výsledků je venku")
            .WithDescription(
                "Rozcestník. Vyžaduje roli rozhodčího v ročníku, nebo organizátora " +
                "aspoň na jedné zastávce.");

        g.MapGet("/{zavod}", PrehledAsync)
            .Produces<PrehledVysledkuDto>()
            .WithSummary("Vypíše rozjížďky regaty i s tím, co s nimi přihlášený smí");

        g.MapPost("/{zavod}/rozjizdky", PridejRozjizdkuAsync)
            .Produces<RozjizdkaSpravaRadek>(StatusCodes.Status201Created)
            .WithSummary("Přidá zastávce další rozjížďku")
            .WithDescription(
                "Pořadatel regaty nebo rozhodčí ročníku, od vypsání závodu. Nová rozjížďka je návrh " +
                "a na webu není.");

        // <b>Velitelský čas</b> (nález R19, rozhodnuto 28. 10. 2026).
        // Čtení je zvlášť od zápisu schválně: <b>telefon se musí při
        // každém připojení zeptat, jestli je pořád hlavní</b> — bez toho
        // by se startér, kterému velení mezitím někdo převzal, o ztrátě
        // nedozvěděl a vznikli by dva hlavní. Je to tentýž vzorec jako
        // u oken závodních dnů (`OknaEndpoints.ProTelefonAsync`).
        g.MapGet("/{zavod}/velitel", VelitelAsync)
            // <b>Tvar odpovědi musí stát v kontraktu.</b> Handler vrací
            // `IResult`, takže exportér tělo neodvodí a `VeleniDto` se
            // z dokumentu vynechá — appka si kvůli tomu nesla jediný ručně
            // psaný tvar v celém souboru (`app/src/lib/api.ts`).
            .Produces<VeleniDto>()
            .WithTags("Výsledky")
            .WithSummary("Kdo velí startu téhle regaty")
            .WithDescription(
                "Vrací hlavního startéra, jestli jím je ten, kdo se ptá, a doklad "
                + "o tom, jak se velení předávalo. Telefon se ptá při každém připojení.");

        g.MapPost("/{zavod}/velitel", PrevezmiVeleniAsync)
            .Produces<VeleniDto>()
            .WithTags("Výsledky")
            .WithSummary("Převezme velení startu")
            .WithDescription(
                "Velí nejvýš postavený telefon a nikdo to nenastavuje. Zástupce velení "
                + "převezme klepnutím, až se nikdo nad ním minutu neozval, i uprostřed "
                + "odpočtu. Jakmile se velitel ozve, velí znovu sám. Zapíše se kdo a kdy "
                + "a zůstane z toho doklad.");

        g.MapPost("/{zavod}/veleni/znameni", ZnameniAsync)
            .Produces<VeleniDto>()
            .WithTags("Výsledky")
            .WithSummary("Telefon u regaty hlásí, že jede")
            .WithDescription(
                "Po patnácti vteřinách z obrazovky regaty. Vrací pořadí velení "
                + "(rozhodčí, pořadatel, pomocník; při stejné roli kdo byl přidán dřív) "
                + "a kdy se který telefon ozval. Veliteli po návratu i to, co mezitím "
                + "dělal zástupce. Běží-li na jeho telefonu procedura, kterou zástupce "
                + "posunul, platí jeho čas.");

        // <b>Startovní procedura</b> (nálezy R5 a R12, 28. 10. 2026):
        // spuštění odpočtu, odložení podle ZPJ 27.3 a všeobecné odvolání
        // podle ZPJ 29.2. Jedna cesta pro tři úkony, které k sobě patří —
        // viz `ZapisSprava.ProceduraAsync`.
        g.MapPost("/{zavod}/rozjizdky/{cislo:int}/procedura", ProceduraAsync)
            .WithTags("Výsledky")
            .WithSummary("Spustí startovní proceduru, odloží start, nebo ho odvolá")
            .WithDescription(
                "Čas startu se nepředává — počítá se z pravidla a z délky procedury regaty. "
                + "`zapsanoV` je okamžik stisku: appka odpočítává z vlastních hodin a úkon "
                + "podrží, dokud nemá kam ho odeslat, takže bez něj by start padl až ve "
                + "chvíli, kdy telefon chytil síť. `novyStartV` smí jen odklad: nový čas startu "
                + "v témže požadavku.");

        // <b>Co trasování vidí u cíle</b> (nález R33). Jen návrh: zapisuje
        // pořád rozhodčí, stopa umí dodat přesnější čas, než na jaký
        // stačí palec.
        g.MapGet("/{zavod}/rozjizdky/{cislo:int}/cil-z-trasovani", CilZTrasovaniAsync)
            .WithTags("Výsledky")
            .Produces<CilZTrasovaniDto>()
            .WithSummary("Dojezdy, jak je vidí trasování")
            .WithDescription(
                "Pro cílovou obrazovku: u kterých lodí stopa z telefonu protla cílovou "
                + "čáru ve směru do cíle. Hledá se jen v posledních dvaceti minutách a "
                + "až od startu — průjezd zpřed hodiny už je zapsaný a celá stopa "
                + "třicetihodinové jízdy by byla desítky tisíc bodů na loď. "
                + "`procNe` je věta pro rozhodčího (trať bez cíle, rozjížďka bez "
                + "startu), ne chyba.");

        g.MapPost("/{zavod}/rozjizdky/{cislo:int}/start", StartAsync)
            .Produces<ZapisRozjizdkyDto>()
            .WithSummary("Zapíše start rozjížďky")
            .WithDescription(
                "Cílová obrazovka. Bez času v těle se vezme okamžik požadavku. Jde přepsat, " +
                "dokud je zápis otevřený; časy dojetých lodí se přepočítají. Nový start " +
                "zruší zastavenou časomíru — je to opakování startu.");

        g.MapPost("/{zavod}/rozjizdky/{cislo:int}/konec", KonecAsync)
            .Produces<ZapisRozjizdkyDto>()
            .WithSummary("Zastaví časomíru rozjížďky, nebo ji pustí znovu")
            .WithDescription(
                "Cílová obrazovka. Zastavením je rozjížďka dojetá, i když lodě ještě nemají "
                + "dojezd ani kód — ty se dopisují dál, zápis zůstává otevřený. Bez času "
                + "v těle se vezme okamžik požadavku; `pustit: true` zastavení zruší a stav "
                + "se dopočítá ze zápisu jako dřív. Zastavit jde jen odstartovanou rozjížďku. "
                + "Pomocník, který nevelí, konec jen navrhuje (`/navrh-ukonceni`).");

        g.MapPost("/{zavod}/rozjizdky/{cislo:int}/navrh-ukonceni", NavrhUkonceniAsync)
            .Produces<UkonceniDto>()
            .WithSummary("Návrh ukončení rozjížďky: navrhnout, vzít zpět, ještě ne")
            .WithDescription(
                "Kdo smí u vody. Pomocník konec rozjížďky navrhuje (`Navrhnout`, `VzitZpet`); kdo ji "
                + "ukončit smí, odpovídá `/konec`, nebo `JesteNe`. Dokud jeden návrh čeká, druhý nic "
                + "nemění. Stav návrhu vydává i `cil-z-trasovani`.");

        // Token jde v hlavičce, ne v cookie — proti podvrženému formuláři
        // tu není co chránit (stejně jako u obrázku článku).
        g.MapPut("/{zavod}/rozjizdky/{cislo:int}/papir", PapirAsync)
            .DisableAntiforgery()
            .WithMetadata(new RequestSizeLimitAttribute(Nahravani.NejvicBajtu + 1024 * 1024))
            .Produces<ObrazekDto>()
            .WithSummary("Nahraje fotku papírového zápisu rozjížďky")
            .WithDescription(
                "Pořadatel regaty, i u podepsaných čísel — je to doklad k zápisu, ne zásah do něj. " +
                "JPEG, PNG nebo WebP do 15 MB. Veřejně se nevydává. Bez nastaveného úložiště vrací 503.");

        g.MapDelete("/{zavod}/rozjizdky/{cislo:int}/papir", OdeberPapirAsync)
            .WithSummary("Odebere fotku papírového zápisu a smaže její soubory");

        g.MapPut("/{zavod}/lode/{prihlaska:int}/znak", ZnakAsync)
            .WithSummary("Nastaví poznávací znak lodi na regatě")
            .WithDescription(
                "Cílová obrazovka. Pořadatel regaty, od vypsání. Jen loď, která na regatě je " +
                "(přihlášená, potvrzená nebo vyloučená). Prázdný znak ho smaže.");

        g.MapGet("/{zavod}/rozjizdky/{cislo:int}/navrhy", NavrhyAsync)
            .Produces<NavrhyDto>()
            .WithSummary("Vypíše snímky zápisu od jednotlivých zapisovatelů")
            .WithDescription(
                "Pořadatel regaty. Na vodě zapisují dva a každý na svém telefonu; tohle jsou " +
                "jejich verze k porovnání. S jedním zapisovatelem je snímek jeden.");

        g.MapPost("/{zavod}/rozjizdky/{cislo:int}/navrhy/papir", ZPapiruAsync)
            .Produces<NavrhyDto>()
            .WithSummary("Uloží snímek přečtený z fotky papírového zápisu")
            .WithDescription(
                "Pořadatel regaty, dokud je zápis otevřený. Výsledky rozjížďky to nemění — " +
                "je to třetí zapisovatel vedle dvou lidských, nezávazný a k porovnání. " +
                "Rozpoznává člověk s modelem, ne server; aplikace jen přijme výsledek.");

        g.MapPost("/{zavod}/rozjizdky/{cislo:int}/navrhy/{autor:guid}/pouzit", PouzijNavrhAsync)
            .Produces<ZapisRozjizdkyDto>()
            .WithSummary("Přepíše výsledky rozjížďky snímkem jednoho zapisovatele")
            .WithDescription("Pořadatel regaty, dokud je zápis otevřený. Ostatní snímky zůstávají.");

        g.MapGet("/{zavod}/rozjizdky/{cislo:int}", ZapisAsync)
            .Produces<ZapisRozjizdkyDto>()
            .WithSummary("Vypíše zápis rozjížďky: všechny lodě ročníku a jejich výsledky")
            .WithDescription(
                "Vidí ho každý, kdo smí na výsledky ročníku. Měnit ho smí jen " +
                "pořadatel regaty, a jen v návrhu nebo po vrácení k revizi.");

        g.MapPut("/{zavod}/rozjizdky/{cislo:int}/vysledky", UlozAsync)
            .Produces<ZapisRozjizdkyDto>()
            .WithSummary("Uloží celou sadu výsledků rozjížďky")
            .WithDescription(
                "Loď, která v sadě nemá pořadí ani kód, výsledek nemá. Pořadí, " +
                "nebo kód, ne obojí; stejné pořadí v jedné kategorii neprojde. " +
                "Čas se nemění. Povinné `revize` je podoba sady, ze které klient " +
                "vycházel — při nesouladu vrací 409 a svou sadu si klient nechává.");

        // Rozhodnutí protestu u jedné nebo víc lodí (ZAVER uznání, bod 3).
        // Jen rozhodčí ročníku; ukládá se touž cestou jako oprava zápisu.
        g.MapPost("/{zavod}/rozjizdky/{cislo:int}/protest", ProtestAsync)
            .Produces<ZapisRozjizdkyDto>()
            .WithSummary("Zapíše rozhodnutí protestu a označí změněné řádky.");

        g.MapPost("/{zavod}/rozjizdky/{cislo:int}/stav", StavAsync)
            .Produces<RozjizdkaSpravaRadek>()
            .WithSummary("Posune výsledky rozjížďky ve workflow")
            .WithDescription(
                "Řadou po jednom kroku; správce smí přeskočit. Zpátky se chodí " +
                "vrácením k revizi, a to má povinný důvod.");

        g.MapPost("/{zavod}/rozjizdky/{cislo:int}/protestni-lhuta", ZkratLhutuAsync)
            .Produces<RozjizdkaSpravaRadek>()
            .WithSummary("Zkrátí protestní lhůtu rozjížďky")
            .WithDescription(
                "Smí rozhodčí ročníku, s povinným důvodem. Prázdné `do` znamená " +
                "„končí teď\". Jen zkrátit: pozdější čas než dvě hodiny od dojezdu " +
                "poslední lodi se odmítá, stejně jako lhůta u rozjížďky, ze které " +
                "nikdo nedokončil, a lhůta, která už uplynula.");

        g.MapPut("/{zavod}/rozjizdky/{cislo:int}/orientacni-start", OrientacniStartAsync)
            .Produces<RozjizdkaSpravaRadek>()
            .WithSummary("Nastaví nebo smaže orientační čas startu rozjížďky")
            .WithDescription(
                "Jen informace pro posádky, kdy zhruba se začne; start řídí appka. Smí, kdo smí " +
                "rozjížďku ohlásit (pořadatel regaty, rozhodčí ročníku), a jen dokud se nejede.");

        g.MapPost("/{zavod}/rozjizdky/{cislo:int}/pohar", DoSerieAsync)
            .Produces<RozjizdkaSpravaRadek>()
            .WithSummary("Zařadí rozjížďku do poháru, nebo ji z něj vyndá")
            .WithDescription(
                "Dokud je zápis rozepsaný, smí pořadatel regaty; u podepsaných čísel rozhodčí " +
                "ročníku. Výsledek regaty se nemění — ten se počítá ze všech odjetých rozjížděk.");

        // <b>Publikace rozjížďky (`/publikace`) tu už není</b> (revize
        // průchodů, Z2, 6. 12. 2026). Dojetá rozjížďka je venku sama jako
        // předběžná a push výsledků odchází jen při uznání. Příznak
        // `Publikovano` zůstává v datech: drží venku, co venku bylo, a uznání
        // ho dál nastavuje.

        // <b>Uznání výsledků za celou regatu</b> (konzilium 4. 12. 2026,
        // `docs/konzilium/uznani-vysledku/ZAVER.md`). Blok „Uznání" nad kartami
        // rozjížděk: podmínky, lhůta, souhrn pro druhé klepnutí, historie.
        g.MapGet("/{zavod}/uznani", UznaniAsync)
            .Produces<UznaniRegatyDto>()
            .WithSummary("Vypíše stav uznání regaty: podmínky, lhůtu, souhrn a historii")
            .WithDescription(
                "Kdo smí na výsledky ročníku. `podminky` jsou všechny najednou, splněné i nesplněné, "
                + "každá případně s číslem rozjížďky. `otisk` se při uznání posílá zpátky beze změny.");

        g.MapPost("/{zavod}/uznani", UznejAsync)
            .Produces<UznaniRegatyDto>()
            .WithSummary("Uzná výsledky regaty")
            .WithDescription(
                "Rozhodčí ročníku nebo správce; pořadatel regaty jen se zapnutým `poradatelUznava`. "
                + "V jedné transakci zamkne rozjížďky (Schvaleno, i z revize), pustí je ven, uloží "
                + "snímek pro pořadí poháru a historii a zařadí jeden push. `otisk` jsou revize "
                + "ze souhrnu: když se kterákoliv rozjížďka mezitím změnila, vrací 409 s větou která. "
                + "Nesplněné podmínky vrací 400 se seznamem `podminky`. `duvodZkraceni` zkrátí "
                + "běžící protestní lhůtu na teď v témž požadavku.");

        g.MapPost("/{zavod}/uznani/zpet", VezmiUznaniZpetAsync)
            .Produces<UznaniRegatyDto>()
            .WithSummary("Vezme uznání výsledků regaty zpět")
            .WithDescription(
                "Tatáž práva jako uznání, povinný `duvod`. Pořadí poháru dál počítá z naposled "
                + "uznaného snímku; rozjížďky zůstávají zapsané a oprava jde přes vrácení k revizi.");

        g.MapPost("/{zavod}/uznani/poznamka", PoznamkaUznaniAsync)
            .Produces<UznaniRegatyDto>()
            .WithSummary("Zapíše, změní nebo smaže větu pro veřejnost u předběžných výsledků")
            .WithDescription(
                "Tatáž práva jako uznání. Nepovinná věta bez jmen („Uznání čekám do neděle…“), "
                + "ukáže se v pruhu předběžných výsledků. Prázdná ji smaže, uznání ji smaže samo. "
                + "Žádná zpráva s ní neodchází. Uznaná regata ji odmítne.");
    }

    private static async Task<IResult> PoznamkaUznaniAsync(
        string serie, string zavod, PoznamkaUznaniVstup vstup, ClaimsPrincipal kdo, AppDbContext db,
        Rozsahy rozsahy, UznaniSprava uznani, CancellationToken ct)
    {
        if (await RegataProUznaniAsync(serie, zavod, rozsahy, db, ct) is not { } rozsah)
            return Results.NotFound();
        if (!await SmiUznatAsync(kdo, rozsahy, db, rozsah, ct)) return Results.Forbid();

        if (await uznani.PoznamkaAsync(rozsah.ZavodId!.Value, vstup.Poznamka, ct) is { } chyba)
            return Results.BadRequest(new { error = chyba });

        return Results.Ok(await uznani.PrehledAsync(rozsah.ZavodId.Value, true, ct));
    }

    private static async Task<IResult> UznaniAsync(
        string serie, string zavod, ClaimsPrincipal kdo, AppDbContext db,
        Rozsahy rozsahy, UznaniSprava uznani, PomocniciSprava pomocnici, CancellationToken ct)
    {
        if (await RegataProUznaniAsync(serie, zavod, rozsahy, db, ct) is not { } rozsah)
            return Results.NotFound();
        if (await PohledAsync(kdo, rozsahy, pomocnici, rozsah.SerieId, ct) is null) return Results.Forbid();

        return Results.Ok(await uznani.PrehledAsync(
            rozsah.ZavodId!.Value, await SmiUznatAsync(kdo, rozsahy, db, rozsah, ct), ct));
    }

    private static async Task<IResult> UznejAsync(
        string serie, string zavod, UznaniVstup vstup, ClaimsPrincipal kdo, AppDbContext db,
        Rozsahy rozsahy, UznaniSprava uznani, Upozorneni.UpozorneniSprava upozorneni, CancellationToken ct)
    {
        if (await RegataProUznaniAsync(serie, zavod, rozsahy, db, ct) is not { } rozsah)
            return Results.NotFound();
        if (!await SmiUznatAsync(kdo, rozsahy, db, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } ja) return Results.Forbid();

        var vysledek = await uznani.UznejAsync(rozsah.ZavodId!.Value, ja, vstup, upozorneni, ct);

        // Konflikt má vlastní kód, ne 400: souhrn, který rozhodčí viděl,
        // neplatí a klient ho má načíst znovu — vydává se k tomu i nový.
        if (vysledek.Konflikt)
            return Results.Json(
                new { error = vysledek.Chyba, uznani = await uznani.PrehledAsync(rozsah.ZavodId.Value, true, ct) },
                statusCode: StatusCodes.Status409Conflict);

        if (vysledek.Chyba is { } chyba)
            return Results.BadRequest(new { error = chyba, podminky = vysledek.Podminky ?? [] });

        return Results.Ok(await uznani.PrehledAsync(rozsah.ZavodId.Value, true, ct));
    }

    private static async Task<IResult> VezmiUznaniZpetAsync(
        string serie, string zavod, VzetiUznaniVstup vstup, ClaimsPrincipal kdo, AppDbContext db,
        Rozsahy rozsahy, UznaniSprava uznani, CancellationToken ct)
    {
        if (await RegataProUznaniAsync(serie, zavod, rozsahy, db, ct) is not { } rozsah)
            return Results.NotFound();
        if (!await SmiUznatAsync(kdo, rozsahy, db, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } ja) return Results.Forbid();

        if (await uznani.VezmiZpetAsync(rozsah.ZavodId!.Value, ja, vstup.Duvod, ct) is { } chyba)
            return Results.BadRequest(new { error = chyba });

        return Results.Ok(await uznani.PrehledAsync(rozsah.ZavodId.Value, true, ct));
    }

    /// <summary>Regata pro uznání: existuje a je to kolo poháru. Komunitní akce výsledky nemá.</summary>
    private static async Task<Rozsahy.Rozsah?> RegataProUznaniAsync(
        string serie, string zavod, Rozsahy rozsahy, AppDbContext db, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah) return null;
        var druh = await db.Zavody.Where(z => z.Id == rozsah.ZavodId).Select(z => z.Druh).FirstAsync(ct);
        return Kalendar.ProcNejdePoharove(druh) is null ? rozsah : null;
    }

    /// <summary>
    /// <b>Kdo smí uznat a vzít zpět</b> — pravidlo v <see cref="Uznani.Smi"/>.
    /// Přepínač regaty se čte jen tehdy, když o něj jde: rozhodčímu a správci
    /// do databáze nechodíme.
    /// </summary>
    private static async Task<bool> SmiUznatAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, AppDbContext db, Rozsahy.Rozsah rozsah, CancellationToken ct)
    {
        var rozhodci = await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct);
        if (rozhodci) return true;

        var poradatel = await rozsahy.SmiAsync(
            kdo, new Pozadavek(Role.Organizator, rozsah.SerieId, rozsah.ZavodId), ct);
        var pusti = poradatel && await db.Zavody
            .Where(z => z.Id == rozsah.ZavodId)
            .Select(z => z.PoradatelUznava)
            .FirstOrDefaultAsync(ct);

        return Uznani.Smi(rozhodci, poradatel, pusti);
    }

    private static async Task<IResult> ZastavkyAsync(
        string serie, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, PomocniciSprava pomocnici, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, null, ct) is not { } rozsah)
            return Results.NotFound();

        if (await PohledAsync(kdo, rozsahy, pomocnici, rozsah.SerieId, ct) is null) return Results.Forbid();

        return Results.Ok(await sprava.ZastavkyAsync(rozsah.SerieId, ct));
    }

    private static async Task<IResult> PrehledAsync(
        string serie, string zavod, ClaimsPrincipal kdo, AppDbContext db,
        Rozsahy rozsahy, VysledkySprava sprava, PomocniciSprava pomocnici, TimeProvider cas,
        PodaniProtestuSprava podaniSprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();

        if (await PohledAsync(kdo, rozsahy, pomocnici, rozsah.SerieId, ct) is not { } pohled)
            return Results.Forbid();

        var hlavicka = await db.Zavody
            .Where(z => z.Id == rozsah.ZavodId)
            .Select(z => new
            {
                z.Nazev, z.Stav, z.Publikovano, z.Druh, SerieNazev = z.Serie!.Nazev, z.ProtestyVypnute,
            })
            .FirstAsync(ct);

        // Komunitní akce výsledky nemá, takže tahle stránka pro ni neexistuje.
        if (Kalendar.ProcNejdePoharove(hlavicka.Druh) is not null) return Results.NotFound();

        var rozjizdky = await sprava.RozjizdkyAsync(rozsah.ZavodId.Value, ct);

        // Agenda protestů u brány uznání a kladívko na kartě (ZAVER, bod 3).
        var protesty = (await db.Vysledky
                .Where(v => v.Rozjizdka!.ZavodId == rozsah.ZavodId && v.ProtestZapsanoV != null)
                .Select(v => new
                {
                    v.Rozjizdka!.Cislo,
                    v.Ucast!.PrihlaskaId,
                    Lod = (v.Ucast.Prihlaska!.NazevLodi ?? v.Ucast.Prihlaska!.Lod!.Nazev),
                    v.Kod,
                    v.PoradiVCili,
                    v.ProtestPravidlo,
                    ZapsanoV = v.ProtestZapsanoV!.Value,
                })
                .ToListAsync(ct))
            .OrderBy(p => p.ZapsanoV)
            .ToLookup(p => p.Cislo, p => new RozhodnutiProtestuDto(
                p.PrihlaskaId, p.Lod, p.Kod, p.PoradiVCili, p.ProtestPravidlo, p.ZapsanoV));

        // Podané protesty z telefonů (11. 12. 2026) — formulář rozhodnutí
        // podle nich řadí lodě v protestu nahoru.
        var podani = await podaniSprava.PodaniAsync(rozsah.ZavodId.Value, ct);
        // Přílohy (12. 12. 2026) vidí jen komise — rozhodčí a pořadatel
        // regaty. Pomocník u vody přehled čte taky, důkazy ne.
        if (pohled.Rozhodci || pohled.Poradatel(rozsah.ZavodId.Value))
            podani = await podaniSprava.SPrilohamiAsync(podani, ct);

        // <b>Vypnuté protesty se schovají celé</b> (Filip, 12. 12. 2026):
        // lhůta, její zkrácení, podání i agenda rozhodnutí. V databázi
        // zůstávají a po zapnutí se vrátí; viz `Protesty.Vypnute`.
        var vypnute = hlavicka.ProtestyVypnute;

        return Results.Ok(new PrehledVysledkuDto(
            serie, hlavicka.SerieNazev, zavod, hlavicka.Nazev, hlavicka.Stav, hlavicka.Publikovano,
            [.. rozjizdky.Select(r => pohled.Radek(
                rozsah.ZavodId.Value, r.Rozjizdka, r.PocetVysledku, r.PosledniDojezd,
                cas.GetUtcNow()) switch
                {
                    var radek when vypnute => radek with
                    {
                        ProtestniLimit = null, LimitUplynul = false, LhutaZkracena = false,
                        DuvodZkraceniLhuty = null, SmiZkratitLhutu = false, Protesty = [], Podani = [],
                    },
                    var radek => radek with
                    {
                        Protesty = [.. protesty[r.Rozjizdka.Cislo]],
                        Podani = [.. podani.Where(p => p.Rozjizdka == r.Rozjizdka.Cislo)],
                    },
                })],
            SmiPridatRozjizdku: Workflow.SmiOhlasitRozjizdku(pohled.Poradatel(rozsah.ZavodId.Value), pohled.Rozhodci)
                                && Zapis.ProcNejdeNaZavod(hlavicka.Stav) is null,
            ProtestyZapnute: !vypnute));
    }

    private static async Task<IResult> VelitelAsync(
        string serie, string zavod, ClaimsPrincipal kdo, Rozsahy rozsahy,
        VeleniSprava veleni, PomocniciSprava pomocnici, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();

        var ja = await rozsahy.UzivatelIdAsync(kdo, ct);
        return Results.Ok(await veleni.PohledAsync(rozsah.ZavodId.Value, ja, ct));
    }

    private static async Task<IResult> PrevezmiVeleniAsync(
        string serie, string zavod, [FromBody] PrevzetiVeleniVstup? vstup, ClaimsPrincipal kdo, Rozsahy rozsahy,
        VeleniSprava veleni, PomocniciSprava pomocnici, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } ja) return Results.Forbid();

        await veleni.OzviSeAsync(rozsah.ZavodId.Value, ja, ct);
        if (await veleni.PrevezmiAsync(
                rozsah.ZavodId.Value, ja, ct, TimeSpan.FromSeconds(vstup?.PredS ?? 0)) is { } chyba)
            return Results.BadRequest(new { error = chyba });

        return Results.Ok(await veleni.PohledAsync(rozsah.ZavodId.Value, ja, ct));
    }

    private static async Task<IResult> ZnameniAsync(
        string serie, string zavod, [FromBody] ZnameniVstup? vstup, ClaimsPrincipal kdo, Rozsahy rozsahy,
        VeleniSprava veleni, PomocniciSprava pomocnici, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: { } zavodId } rozsah)
            return Results.NotFound();
        if (!await SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } ja) return Results.Forbid();

        await veleni.OzviSeAsync(zavodId, ja, ct);
        if (vstup?.Bezi is { } bezi) await veleni.VratBeziciAsync(zavodId, ja, bezi, ct);
        if (vstup?.Precteno == true) await veleni.PrectenoAsync(zavodId, ja, ct);
        return Results.Ok(await veleni.PohledAsync(zavodId, ja, ct));
    }

    private static async Task<IResult> ProceduraAsync(
        string serie, string zavod, int cislo, [FromBody] ProceduraVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, ZapisSprava zapis, VeleniSprava veleni,
        PomocniciSprava pomocnici, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;
        if (!await SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();

        // Velitelský čas: odložit a odvolat jen ten, kdo velí (8c). Úkon je
        // zároveň znamení, že telefon jede (ST3-2) — proto před otázkou, kdo velí.
        var ja = await rozsahy.UzivatelIdAsync(kdo, ct);
        if (ja is { } jede) await veleni.OzviSeAsync(rozsah.ZavodId!.Value, jede, ct);
        var velitel = await veleni.KdoVeliProAsync(rozsah.ZavodId!.Value, ja, ct);

        if (await zapis.ProceduraAsync(
                rozjizdka, vstup.Druh, vstup.ZapsanoV, ct, ja, velitel, vstup.NovyStartV) is { } chyba)
            return Results.BadRequest(new { error = chyba });

        return Results.Ok(await zapis.NactiAsync(rozjizdka, poradatel: true, ct, ja));
    }

    private static async Task<IResult> CilZTrasovaniAsync(
        string serie, string zavod, int cislo, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, CilZTrasovaniSprava trasovani,
        PomocniciSprava pomocnici, NavrhUkonceniSprava navrh, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;
        // Kde je která loď, je údaj pro závodní výbor — čte to tedy jen
        // ten, kdo smí zapisovat výsledky.
        if (!await SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();

        return Results.Ok(await trasovani.ProRozjizdkuAsync(rozjizdka, ct) with
        {
            Ukonceni = await navrh.StavAsync(
                rozjizdka, await rozsahy.UzivatelIdAsync(kdo, ct),
                await JenPomocnikAsync(kdo, rozsahy, rozsah, ct), ct),
        });
    }

    private static async Task<IResult> StartAsync(
        string serie, string zavod, int cislo, [FromBody] StartVstup? vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, ZapisSprava zapis, VeleniSprava veleni,
        TimeProvider cas, PomocniciSprava pomocnici, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;
        if (!await SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();

        // Velitelský čas: kdo zapisuje a kdo velí (nález R19). Znamení dává
        // jen appka: rozhodčí, který dopisuje papír na webu, u vody není a nesmí
        // velení vzít tomu, kdo tam je.
        var ja = await rozsahy.UzivatelIdAsync(kdo, ct);
        if (ja is { } jede && vstup?.ZapsanoV is not null)
            await veleni.OzviSeAsync(rozsah.ZavodId!.Value, jede, ct);
        var velitel = await veleni.KdoVeliProAsync(rozsah.ZavodId!.Value, ja, ct);

        if (await zapis.StartAsync(
                rozjizdka, vstup?.StartV ?? cas.GetUtcNow(), ct, ja, velitel, vstup?.ZapsanoV) is { } chyba)
            return Results.BadRequest(new { error = chyba });

        return Results.Ok(await zapis.NactiAsync(rozjizdka, poradatel: true, ct, ja));
    }

    private static async Task<IResult> KonecAsync(
        string serie, string zavod, int cislo, [FromBody] KonecVstup? vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, ZapisSprava zapis, TimeProvider cas,
        Spolecne.OkolnostiSprava okolnosti, AppDbContext db, PomocniciSprava pomocnici, NavrhUkonceniSprava navrh, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;
        if (!await SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();
        if (!await navrh.SmiUkoncitAsync(
                rozjizdka.ZavodId, await rozsahy.UzivatelIdAsync(kdo, ct),
                await JenPomocnikAsync(kdo, rozsahy, rozsah, ct), ct))
            return Results.BadRequest(new { error = NavrhUkonceni.JenNavrh });

        var kdy = vstup?.Pustit == true ? (DateTimeOffset?)null : vstup?.KonecV ?? cas.GetUtcNow();
        if (await zapis.KonecAsync(rozjizdka, kdy, ct) is { } chyba)
            return Results.BadRequest(new { error = chyba });

        // Doklad k rozhodnutí: uzavřením rozjížďky dostanou lodě bez dojezdu
        // DNF, a to je přesně ten druh zásahu, který se zpětně zpochybňuje.
        // Zapisuje se až po úspěchu a jen u uzavření — puštění časomíry zpět
        // nic lodím nebere.
        if (vstup?.Pustit != true && await rozsahy.UzivatelIdAsync(kdo, ct) is { } ktery)
        {
            okolnosti.Pripoj(
                rozjizdka.ZavodId, Spolecne.DruhRozhodnuti.UkonceniRozjizdky, ktery,
                vstup?.Okolnosti, rozjizdkaId: rozjizdka.Id);
            await db.SaveChangesAsync(ct);
        }

        return Results.Ok(await zapis.NactiAsync(rozjizdka, poradatel: true, ct));
    }

    private static async Task<IResult> NavrhUkonceniAsync(
        string serie, string zavod, int cislo, NavrhUkonceniVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, PomocniciSprava pomocnici, NavrhUkonceniSprava navrh,
        CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;
        if (!await SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } ja) return Results.Forbid();

        var jenPomocnik = await JenPomocnikAsync(kdo, rozsahy, rozsah, ct);
        return await navrh.ProvedAsync(rozjizdka, vstup.Ukon, ja, jenPomocnik, ct) is { } chyba
            ? Results.BadRequest(new { error = chyba })
            : Results.Ok(await navrh.StavAsync(rozjizdka, ja, jenPomocnik, ct));
    }

    /// <summary>
    /// Stojí u vody jen jako zaškrtnutý pomocník? Ptá se až za
    /// <see cref="SmiUVodyAsync"/>, takže kdo není pořadatel ani rozhodčí,
    /// prošel jako pomocník.
    /// </summary>
    private static async Task<bool> JenPomocnikAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, Rozsahy.Rozsah rozsah, CancellationToken ct) =>
        !await SmiZapisovatAsync(kdo, rozsahy, rozsah, ct)
        && !await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct);

    private static async Task<IResult> PapirAsync(
        string serie, string zavod, int cislo, IFormFile? soubor, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, FotkySprava fotky, IUloziste uloziste, PomocniciSprava pomocnici, CancellationToken ct)
    {
        var formular = new PapirFormular(soubor);
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;
        if (!await SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Forbid();

        if (!fotky.Pripraveno)
            return Results.Json(
                new { error = FotkySprava.Vypnuto }, statusCode: StatusCodes.Status503ServiceUnavailable);

        // Autor je ten, kdo fotku nahrál, a souhlas se neptá: papír z cíle
        // není fotka na web, jde jen o doklad k číslům. Kdo ho vyfotil, je
        // stejně zapsaný v `Fotka.Nahral`.
        var jmeno = kdo.FindFirst("name")?.Value ?? kdo.FindFirst("preferred_username")?.Value ?? "zapisovatel";
        var vstup = new FotkaFormular(
            formular.Soubor, jmeno, $"Papírový zápis {cislo}. rozjížďky", Souhlas: true);

        var (obrazek, chyba) = await fotky.NastavAsync(rozjizdka, vstup, uzivatel, ct);
        return obrazek is null ? Results.BadRequest(new { error = chyba }) : Results.Ok(obrazek);
    }

    private static async Task<IResult> OdeberPapirAsync(
        string serie, string zavod, int cislo, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, FotkySprava fotky, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;
        if (!await SmiZapisovatAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();

        return await fotky.OdeberAsync(rozjizdka, ct) is { } chyba
            ? Results.Json(new { error = chyba }, statusCode: StatusCodes.Status503ServiceUnavailable)
            : Results.NoContent();
    }

    private static async Task<IResult> ZnakAsync(
        string serie, string zavod, int prihlaska, ZnakVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, ZapisSprava zapis, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();

        if (!await SmiZapisovatAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();

        return await zapis.ZnakAsync(rozsah.ZavodId.Value, prihlaska, vstup.Znak, ct) is { } chyba
            ? Results.BadRequest(new { error = chyba })
            : Results.NoContent();
    }

    private static async Task<IResult> PridejRozjizdkuAsync(
        string serie, string zavod, [FromBody] NovaRozjizdkaVstup? vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, ZapisSprava zapis, PomocniciSprava pomocnici, TimeProvider cas,
        HttpRequest pozadavek, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();

        // Ohlásí pořadatel, nebo rozhodčí ročníku (Workflow.SmiOhlasitRozjizdku).
        var poradatel = await SmiZapisovatAsync(kdo, rozsahy, rozsah, ct);
        if (!Workflow.SmiOhlasitRozjizdku(
                poradatel,
                !poradatel && await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct)))
            return Results.Forbid();

        // <b>Z vody jen ve dnech regaty</b> (8b). Appka nese hlavičku
        // verze s každým požadavkem (`sit.ts`), web ji nemá — a web přidává
        // rozjížďku i po regatě, aby do ní přepsal papír. Hlavička tu
        // nic nepovoluje, jen zapíná přísnější kontrolu; kdo ji vynechá,
        // dostane totéž, co smí z webu.
        var zVody = !string.IsNullOrWhiteSpace(pozadavek.Headers[Appka.VerzeAppky.Hlavicka]);
        var (rozjizdka, chyba) = await zapis.PridejRozjizdkuAsync(
            rozsah.ZavodId.Value, ct, vstup?.DoSerie ?? true, zVody, vstup?.OrientacniStartV);
        if (chyba is not null) return Results.BadRequest(new { error = chyba });

        return Results.Created(
            $"/sprava/serie/{serie}/vysledky/{zavod}/rozjizdky/{rozjizdka!.Cislo}",
            await RadekAsync(kdo, rozsahy, sprava, rozsah, rozjizdka, pomocnici, cas, ct));
    }

    private static async Task<IResult> ZapisAsync(
        string serie, string zavod, int cislo, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, ZapisSprava zapis, PomocniciSprava pomocnici,
        AppDbContext db, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;

        // Číst smí každý, kdo smí na výsledky ročníku — rozhodčí ověřuje
        // právě tenhle zápis, takže ho musí vidět, i když ho nemění.
        if (await PohledAsync(kdo, rozsahy, pomocnici, rozsah.SerieId, ct) is null) return Results.Forbid();

        // `kdo` se předává kvůli velitelskému času: obrazovka musí vědět,
        // jestli velí ten, kdo se dívá (nález R19).
        // <b>Týž příznak, jakým se řídí uložení.</b> Kdyby obrazovka
        // dostala širší právo než brána u zápisu, nabídla by klepání,
        // které server odmítne — a to je u cíle ta nejhorší chvíle.
        return Results.Ok(await zapis.NactiAsync(
            rozjizdka, await SmiZapsatVysledkyAsync(kdo, rozsahy, pomocnici, db, rozsah, ct), ct,
            await rozsahy.UzivatelIdAsync(kdo, ct),
            rozhodci: await JeRozhodciAsync(kdo, rozsahy, rozsah, ct)));
    }

    private static async Task<IResult> UlozAsync(
        string serie, string zavod, int cislo, ZapisVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, ZapisSprava zapis,
        Spolecne.OkolnostiSprava okolnosti, AppDbContext db, PomocniciSprava pomocnici, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;

        if (!await SmiZapsatVysledkyAsync(kdo, rozsahy, pomocnici, db, rozsah, ct))
            return Results.Forbid();

        var ktery = await rozsahy.UzivatelIdAsync(kdo, ct);
        var rozhodci = await JeRozhodciAsync(kdo, rozsahy, rozsah, ct);
        var vysledek = await zapis.UlozAsync(
            rozjizdka, vstup.Radky, ct, ktery, vstup.Revize, rozhodci);

        // Doklad k zápisu. Až po úspěchu a jen tehdy, když appka okolnosti
        // poslala — web je neposílá a dokládat „někdo u počítače" nemá cenu.
        if (!vysledek.Konflikt && vysledek.Chyba is null
            && vstup.Okolnosti is { } kde && ktery is { } tenKdo)
        {
            okolnosti.Pripoj(
                rozjizdka.ZavodId, Spolecne.DruhRozhodnuti.ZapisDojezdu, tenKdo, kde,
                rozjizdkaId: rozjizdka.Id);
            await db.SaveChangesAsync(ct);
        }

        // Konflikt má vlastní kód, ne 400: klient na něj musí reagovat jinak
        // než na chybu v datech — svou sadu si nechat a nabídnout porovnání.
        // Vydává se k němu i současný stav, aby ji bylo s čím srovnat.
        if (vysledek.Konflikt)
            return Results.Json(
                new
                {
                    error = vysledek.Chyba,
                    zapis = await zapis.NactiAsync(rozjizdka, poradatel: true, ct, rozhodci: rozhodci),
                },
                statusCode: StatusCodes.Status409Conflict);

        if (vysledek.Chyba is { } chyba) return Results.BadRequest(new { error = chyba });

        return Results.Ok(await zapis.NactiAsync(rozjizdka, poradatel: true, ct, rozhodci: rozhodci));
    }

    private static async Task<IResult> ProtestAsync(
        string serie, string zavod, int cislo, ProtestVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, ZapisSprava zapis, AppDbContext db, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;
        if (!await JeRozhodciAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();
        if (await ProtestyVypnuteAsync(db, rozjizdka.ZavodId, ct))
            return Results.Json(new { error = Protesty.VypnuteSprava }, statusCode: StatusCodes.Status409Conflict);

        var vysledek = await zapis.ProtestAsync(
            rozjizdka, vstup.Lode, vstup.Revize, await rozsahy.UzivatelIdAsync(kdo, ct), ct);

        if (vysledek.Konflikt)
            return Results.Json(
                new
                {
                    error = vysledek.Chyba,
                    zapis = await zapis.NactiAsync(rozjizdka, poradatel: true, ct, rozhodci: true),
                },
                statusCode: StatusCodes.Status409Conflict);

        if (vysledek.Chyba is { } chyba) return Results.BadRequest(new { error = chyba });

        return Results.Ok(await zapis.NactiAsync(rozjizdka, poradatel: true, ct, rozhodci: true));
    }

    private static async Task<IResult> NavrhyAsync(
        string serie, string zavod, int cislo, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, ZapisSprava zapis, PomocniciSprava pomocnici, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;
        if (!await SmiUVodyAsync(kdo, rozsahy, pomocnici, rozsah, ct)) return Results.Forbid();

        return Results.Ok(await zapis.NavrhyAsync(rozjizdka, await rozsahy.UzivatelIdAsync(kdo, ct), ct));
    }

    private static async Task<IResult> ZPapiruAsync(
        string serie, string zavod, int cislo, SnimekZPapiruVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, ZapisSprava zapis, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;
        if (!await SmiZapisovatAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();

        // Snímek je vždycky čísi — anonymní nemá co dokládat. Sem se
        // bez účtu nedá dostat (`SmiZapisovatAsync` výš), takže je to
        // pojistka, ne větev, kterou by někdo prošel.
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } vkladatel)
            return Results.Forbid();

        var chyba = await zapis.ZPapiruAsync(
            rozjizdka, vkladatel, vstup.Radky, vstup.Neprecteno ?? [], ct);

        if (chyba is not null) return Results.BadRequest(new { error = chyba });

        return Results.Ok(await zapis.NavrhyAsync(rozjizdka, vkladatel, ct));
    }

    private static async Task<IResult> PouzijNavrhAsync(
        string serie, string zavod, int cislo, Guid autor, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, ZapisSprava zapis, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;
        if (!await SmiZapisovatAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();

        var (nenalezen, chyba) = await zapis.PouzijNavrhAsync(
            rozjizdka, autor, await rozsahy.UzivatelIdAsync(kdo, ct), ct);

        if (nenalezen) return Results.NotFound();
        if (chyba is not null) return Results.BadRequest(new { error = chyba });

        return Results.Ok(await zapis.NactiAsync(rozjizdka, poradatel: true, ct));
    }

    /// <summary>
    /// Zkrácení protestní lhůty na výslovný pokyn rozhodčího (Filip,
    /// 22. 11. 2026). <b>Pořadateli regaty se nenabízí</b>: lhůta je
    /// pravidlo závodu, ne provozní věc dne, a zkrátit ji znamená vzít
    /// někomu čas na protest.
    /// </summary>
    private static async Task<IResult> ZkratLhutuAsync(
        string serie, string zavod, int cislo, ZkraceniLhutyVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, PomocniciSprava pomocnici, TimeProvider cas,
        AppDbContext db, CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;

        if (!await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct))
            return Results.Forbid();
        if (await ProtestyVypnuteAsync(db, rozjizdka.ZavodId, ct))
            return Results.Json(new { error = Protesty.VypnuteSprava }, statusCode: StatusCodes.Status409Conflict);

        var chyba = await sprava.ZkratLhutuAsync(
            rozjizdka, vstup.Do, vstup.Duvod, await rozsahy.UzivatelIdAsync(kdo, ct), ct);

        if (chyba is not null) return Results.BadRequest(new { error = chyba });

        return Results.Ok(await RadekAsync(kdo, rozsahy, sprava, rozsah, rozjizdka, pomocnici, cas, ct));
    }

    private static async Task<IResult> StavAsync(
        string serie, string zavod, int cislo, StavVysledkuVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, PomocniciSprava pomocnici, TimeProvider cas,
        CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;

        // Rozhoduje cílový stav — a u zrušení i ten, ze kterého se jde:
        // zapisuje pořadatel, ověřuje a schvaluje rozhodčí, potvrzuje
        // správce, a ruší pořadatel, dokud je zápis otevřený.
        var pozadavek = new Pozadavek(
            Workflow.KdoSmi(rozjizdka.StavVysledku, vstup.Stav), rozsah.SerieId, rozsah.ZavodId);

        // Rozepsanou rozjížďku zruší a opravený zápis z revize vrátí i rozhodčí
        // ročníku (Workflow.RozhodciSmiNavic).
        var smi = await rozsahy.SmiAsync(kdo, pozadavek, ct)
                  || (Workflow.RozhodciSmiNavic(rozjizdka.StavVysledku, vstup.Stav)
                      && await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct));
        if (!smi) return Results.Forbid();

        var spravce = await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Spravce, rozsah.SerieId), ct);

        if (await sprava.PrepniStavAsync(rozjizdka, vstup.Stav, vstup.Duvod, spravce, ct,
                kdo: await rozsahy.UzivatelIdAsync(kdo, ct), vraceni: vstup.Vraceni) is { } chyba)
            return Results.BadRequest(new { error = chyba });

        return Results.Ok(await RadekAsync(kdo, rozsahy, sprava, rozsah, rozjizdka, pomocnici, cas, ct));
    }

    private static async Task<IResult> OrientacniStartAsync(
        string serie, string zavod, int cislo, OrientacniStartVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, PomocniciSprava pomocnici, TimeProvider cas,
        CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;

        // Tatáž brána jako u ohlášení: čas říká ten, kdo rozjížďku ohlašuje.
        var poradatel = await SmiZapisovatAsync(kdo, rozsahy, rozsah, ct);
        if (!Workflow.SmiOhlasitRozjizdku(
                poradatel,
                !poradatel && await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct)))
            return Results.Forbid();

        if (await sprava.OrientacniStartAsync(rozjizdka, vstup.OrientacniStartV, ct) is { } chyba)
            return Results.BadRequest(new { error = chyba });
        return Results.Ok(await RadekAsync(kdo, rozsahy, sprava, rozsah, rozjizdka, pomocnici, cas, ct));
    }

    private static async Task<IResult> DoSerieAsync(
        string serie, string zavod, int cislo, DoSerieVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, VysledkySprava sprava, PomocniciSprava pomocnici, TimeProvider cas,
        CancellationToken ct)
    {
        if (await NajdiAsync(serie, zavod, cislo, rozsahy, sprava, ct) is not { } nalezena)
            return Results.NotFound();

        var (rozsah, rozjizdka) = nalezena;

        var pozadavek = new Pozadavek(
            Workflow.KdoSmiDoSerie(rozjizdka.StavVysledku), rozsah.SerieId, rozsah.ZavodId);

        // U rozepsané rozjížďky smí i rozhodčí ročníku (Workflow.DoSerieSmiIRozhodci).
        var smi = await rozsahy.SmiAsync(kdo, pozadavek, ct)
                  || (Workflow.DoSerieSmiIRozhodci(rozjizdka.StavVysledku)
                      && await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct));
        if (!smi) return Results.Forbid();

        if (await sprava.DoSerieAsync(rozjizdka, vstup.DoSerie, ct) is { } chyba)
            return Results.BadRequest(new { error = chyba });
        return Results.Ok(await RadekAsync(kdo, rozsahy, sprava, rozsah, rozjizdka, pomocnici, cas, ct));
    }

    /// <summary>
    /// <b>Kdo smí to, co se dělá u vody</b> — převzít velení, pustit
    /// proceduru, zapsat start, konec, dojezdy a papír (nález K8).
    ///
    /// <para>
    /// Pořadatel zastávky smí, protože směl vždycky. Navíc smí
    /// <b>zaškrtnutý pomocník</b>: pořadatel jiné zastávky ročníku, který
    /// dneska stojí u cíle a bez příznaku by musel dostat celou tuhle
    /// regatu. Startovní listina, posun výsledků, pohár ani publikace za
    /// tímhle sítem <b>nejsou</b> — ty zůstávají na <see cref="SmiZapisovatAsync"/>;
    /// zakládání rozjížděk má vlastní pravidlo (<see cref="Workflow.SmiOhlasitRozjizdku"/>).
    /// </para>
    /// </summary>
    internal static async Task<bool> SmiUVodyAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, PomocniciSprava pomocnici,
        Rozsahy.Rozsah rozsah, CancellationToken ct)
    {
        var poradatel = await SmiZapisovatAsync(kdo, rozsahy, rozsah, ct);

        // Rozhodčí ročníku (druhá polovina R38). Ptá se dřív než na
        // pomocníka, protože je to dotaz na práva, který už máme v ruce —
        // pomocník je cesta do databáze.
        var rozhodci = !poradatel
                       && await rozsahy.SmiAsync(
                           kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct);

        // Na pomocníka se ptá jen tam, kde pořadatelství ani rozhodčí
        // nestačí. Jinak by se dotaz navíc platil u každého zápisu i tomu,
        // kdo regatu vede — a to je ten, kdo zapisuje nejčastěji.
        var pomaha = !poradatel && !rozhodci
                     && await pomocnici.JeAsync(
                         rozsah.ZavodId!.Value, await rozsahy.UzivatelIdAsync(kdo, ct), ct);

        return Pomocnici.SmiUVody(poradatel, pomaha, rozhodci);
    }

    /// <summary>
    /// Zapisuje pořadatel zastávky; správce ho pokrývá. Rozhodčí ne — ten
    /// zápis ověřuje a kdyby ho smel i měnit, ověřoval by sám sebe.
    /// </summary>
    /// <summary>
    /// <b>Smí zapsat dojezdy?</b> Totéž síto jako <see cref="SmiUVodyAsync"/>,
    /// jen pořadatel navíc potřebuje svolení regaty
    /// (<see cref="Zavod.PoradatelZapisujeVysledky"/>, rozhodl Filip
    /// 21. 11. 2026). Pravidlo samo je v <see cref="Pomocnici.SmiZapsatVysledky"/>,
    /// aby šlo otestovat bez databáze.
    ///
    /// <para>
    /// <b>Čte se to odevšad stejně.</b> Zápis dojezdů má dvě cesty — web
    /// posílá celou sadu, appka klepe po lodích —, ale obě jdou touhle
    /// jedinou branou, takže se přepínač nedá obejít tím, že se vezme
    /// druhý klient.
    /// </para>
    /// </summary>
    /// <summary>
    /// Je rozhodčí ročníku — opraví i podepsanou rozjížďku, dokud regata
    /// není uznaná (<see cref="Zapis.RozhodciOpravuje"/>).
    /// </summary>
    private static Task<bool> JeRozhodciAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, Rozsahy.Rozsah rozsah, CancellationToken ct) =>
        rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct);

    private static async Task<bool> SmiZapsatVysledkyAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, PomocniciSprava pomocnici, AppDbContext db,
        Rozsahy.Rozsah rozsah, CancellationToken ct)
    {
        var zapisuje = await SmiZapisovatAsync(kdo, rozsahy, rozsah, ct);

        // Správce se ptá zvlášť, protože `SmiZapisovatAsync` ho vrací
        // společně s pořadatelem — a přepínač platí jen na pořadatele.
        var spravce = zapisuje
                      && await rozsahy.SmiAsync(
                          kdo, new Pozadavek(Role.Spravce, rozsah.SerieId), ct);

        var rozhodci = !zapisuje
                       && await rozsahy.SmiAsync(
                           kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct);

        var pomaha = !zapisuje && !rozhodci
                     && await pomocnici.JeAsync(
                         rozsah.ZavodId!.Value, await rozsahy.UzivatelIdAsync(kdo, ct), ct);

        // Přepínač se čte jen tehdy, když o něj jde: správce, rozhodčí ani
        // pomocník na něm nevisí, takže se za ně do databáze nechodí.
        var pusti = !spravce && !rozhodci && !pomaha
                    && zapisuje
                    && await db.Zavody
                        .Where(z => z.Id == rozsah.ZavodId!.Value)
                        .Select(z => z.PoradatelZapisujeVysledky)
                        .FirstOrDefaultAsync(ct);

        return Pomocnici.SmiZapsatVysledky(
            poradatel: zapisuje && !spravce, pomocnik: pomaha,
            rozhodci: rozhodci, spravce: spravce, regataPustiPoradatele: pusti);
    }

    private static Task<bool> SmiZapisovatAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, Rozsahy.Rozsah rozsah, CancellationToken ct) =>
        rozsahy.SmiAsync(kdo, new Pozadavek(
            Workflow.KdoSmi(StavVysledku.Navrzeno, StavVysledku.Navrzeno),
            rozsah.SerieId, rozsah.ZavodId), ct);

    private static async Task<(Rozsahy.Rozsah Rozsah, Rozjizdka Rozjizdka)?> NajdiAsync(
        string serie, string zavod, int cislo,
        Rozsahy rozsahy, VysledkySprava sprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return null;

        var rozjizdka = await sprava.NajdiAsync(rozsah.ZavodId.Value, cislo, ct);
        return rozjizdka is null ? null : (rozsah, rozjizdka);
    }

    /// <summary>
    /// Co přihlášený v tomhle ročníku smí. Zjišťuje se <b>jednou na
    /// požadavek</b>: osm rozjížděk krát tři dotazy na práva je dvacet
    /// čtyři cest do databáze za jedno zobrazení.
    /// </summary>
    private sealed record Pohled(
        bool Rozhodci, bool Spravce, bool OrganizatorRocniku, IReadOnlyList<int> Zavody,
        IReadOnlyList<int> KdePomaha)
    {
        public bool Poradatel(int zavodId) => Spravce || OrganizatorRocniku || Zavody.Contains(zavodId);

        /// <summary>
        /// Smí u vody — zapsat start, konec a dojezdy (nález K8). Je to
        /// tatáž odpověď jako u <c>SmiUVodyAsync</c>, a <b>musí být</b>:
        /// kdyby obrazovka nabídla méně, než zápis pustí, startér by
        /// u vody viděl zamčenou rozjížďku, do které by přitom psát mohl.
        /// </summary>
        public bool UVody(int zavodId) =>
            Pomocnici.SmiUVody(Poradatel(zavodId), KdePomaha.Contains(zavodId), Rozhodci);

        public RozjizdkaSpravaRadek Radek(
            int zavodId, Rozjizdka r, int pocetVysledku, DateTimeOffset? posledniDojezd,
            DateTimeOffset ted)
        {
            var organizator = Poradatel(zavodId);

            var mozne = Workflow.MozneZ(r.StavVysledku, Spravce)
                .Where(na => Workflow.KdoSmi(r.StavVysledku, na) switch
                {
                    Role.Organizator => organizator
                                        || (Rozhodci && Workflow.RozhodciSmiNavic(r.StavVysledku, na)),
                    Role.Rozhodci => Rozhodci,
                    _ => Spravce,
                })
                .ToList();

            // Stav zastávky se tu neptá: je stejný pro všechny rozjížďky
            // a obrazovka zápisu řekne sama, proč je jen ke čtení.
            return new RozjizdkaSpravaRadek(
                r.Cislo, r.StartV, r.Stav, r.DoSerie, r.StavVysledku, r.Publikovano,
                r.DuvodRevize, pocetVysledku,
                // Ruční publikace skončila (Z2): pole zůstává kvůli starším
                // klientům a je vždycky `false`, ať nenabídnou tlačítko,
                // za kterým už endpoint není.
                SmiPublikovat: false,
                MozneStavy: mozne,
                SmiZapisovat: UVody(zavodId)
                              && (Zapis.Otevreny(r.StavVysledku)
                                  || (Rozhodci && Zapis.RozhodciOpravuje(r.StavVysledku))),
                SmiDoPoharu: Workflow.KdoSmiDoSerie(r.StavVysledku) switch
                {
                    Role.Organizator => organizator
                                        || (Rozhodci && Workflow.DoSerieSmiIRozhodci(r.StavVysledku)),
                    _ => Rozhodci,
                },
                MaPapir: r.FotkaId is not null,
                DuvodZruseni: r.DuvodZruseni,
                // Protestní limit (ZPJ 60.3(b), nález K2). Počítá se tady,
                // ne v prohlížeči: lhůta je pravidlo, ne zobrazení, a dvě
                // místa by se rozešla. Co dělá, stojí u `Protesty`.
                ProtestniLimit: Protesty.Limit(posledniDojezd, r.ProtestniLhutaDo),
                LimitUplynul: Protesty.Uplynul(posledniDojezd, ted, r.ProtestniLhutaDo),
                LhutaZkracena: r.ProtestniLhutaDo is not null,
                DuvodZkraceniLhuty: r.DuvodZkraceniLhuty,
                // Zkrátit jde jen běžící lhůtu, a jen rozhodčímu. Správce
                // ho pokrývá přes `Prava.Pokryva`, takže se neptá zvlášť.
                SmiZkratitLhutu: Rozhodci
                                 && Protesty.Limit(posledniDojezd, r.ProtestniLhutaDo) is not null
                                 && !Protesty.Uplynul(posledniDojezd, ted, r.ProtestniLhutaDo),
                OrientacniStartV: r.OrientacniStartV,
                DuvodVraceni: r.DuvodVraceni);
        }
    }

    /// <summary>
    /// Vrací <c>null</c>, když přihlášený u výsledků ročníku nemá co
    /// pohledávat — tedy není ani rozhodčí, ani pořadatel jediné zastávky.
    /// </summary>
    private static async Task<Pohled?> PohledAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, PomocniciSprava pomocnici, int serieId,
        CancellationToken ct)
    {
        var rozhodci = await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, serieId), ct);
        var spravce = await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Spravce, serieId), ct);
        var (celyRocnik, zavody) = await rozsahy.KdeSmiAsync(kdo, Role.Organizator, serieId, ct);

        if (!rozhodci && !celyRocnik && zavody.Count == 0) return null;

        // Zaškrtnutý pomocník je vždycky pořadatel některé zastávky ročníku,
        // takže sítem výš projde — ptáme se až tady, co mu příznak otevřel
        // na zastávkách, které jeho nejsou (K8).
        return new Pohled(
            rozhodci, spravce, celyRocnik, zavody,
            await pomocnici.KdePomahaAsync(
                serieId, await rozsahy.UzivatelIdAsync(kdo, ct), ct));
    }

    /// <summary>Má regata protesty vypnuté? (<see cref="Zavod.ProtestyVypnute"/>)</summary>
    private static Task<bool> ProtestyVypnuteAsync(AppDbContext db, int zavodId, CancellationToken ct) =>
        db.Zavody.Where(z => z.Id == zavodId).Select(z => z.ProtestyVypnute).FirstOrDefaultAsync(ct);

    /// <summary>Jeden řádek po zápisu — aby si obrazovka nemusela nový stav domýšlet.</summary>
    private static async Task<RozjizdkaSpravaRadek> RadekAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, VysledkySprava sprava,
        Rozsahy.Rozsah rozsah, Rozjizdka rozjizdka, PomocniciSprava pomocnici, TimeProvider cas,
        CancellationToken ct)
    {
        var pohled = await PohledAsync(kdo, rozsahy, pomocnici, rozsah.SerieId, ct)
                     ?? new Pohled(false, false, false, [], []);

        var moje = (await sprava.RozjizdkyAsync(rozsah.ZavodId!.Value, ct))
            .First(r => r.Rozjizdka.Cislo == rozjizdka.Cislo);

        return pohled.Radek(
            rozsah.ZavodId.Value, rozjizdka, moje.PocetVysledku, moje.PosledniDojezd,
            cas.GetUtcNow());
    }
}
