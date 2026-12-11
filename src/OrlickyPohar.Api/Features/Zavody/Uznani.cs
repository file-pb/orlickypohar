using System.Text.Json;
using System.Text.Json.Serialization;
using OrlickyPohar.Api.Features.Spolecne;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Rozjížďka tak, jak ji potřebuje posoudit uznání. Bez databáze.</summary>
public record RozjizdkaProUznani(
    int Id,
    int Cislo,
    StavRozjizdky Stav,
    StavVysledku StavVysledku,
    bool DoSerie,
    int Revize,
    int? RevizePriVraceni,
    /// <summary>Má aspoň jednu loď s pořadím v cíli nebo s časem dojezdu.</summary>
    bool MaVysledek,
    /// <summary>Kdy dojela poslední loď — <c>MAX(DojezdV)</c>.</summary>
    DateTimeOffset? PosledniDojezd);

/// <summary>Regata tak, jak ji potřebuje posoudit uznání. Bez databáze.</summary>
public record RegataProUznani(
    StavZavodu Stav,
    DateOnly Datum,
    DateOnly? DatumKonce,
    /// <summary>Platí konec dne s volbou „regata končí" (<see cref="KonecDne.Plati"/>)?</summary>
    bool KonecRegatyPlati,
    DateTimeOffset? KonecDneV,
    bool Uznana,
    IReadOnlyList<RozjizdkaProUznani> Rozjizdky,
    DateTimeOffset? ZkracenaDo = null,
    DateTimeOffset? ZkracenaZaklad = null,
    DateTimeOffset? FixovanaDo = null,
    IReadOnlyCollection<int>? RozjizdkyPriUznani = null,
    /// <summary>Protesty u regaty vypnuté — lhůta pak není a uznání nedrží (<see cref="Protesty.Vypnute"/>).</summary>
    bool ProtestyVypnute = false);

/// <summary>
/// Jedna podmínka uznání a jestli platí. Web je ukazuje všechny najednou,
/// splněné i nesplněné (maketa `Uznani.html`, stav 1); server tytéž věty
/// vrací jako pojistku, když se uznat nedá.
/// </summary>
/// <param name="Kod">Strojový klíč: <c>stav</c>, <c>skoncila</c>, <c>jede</c>, <c>vysledek</c>, <c>revize</c>, <c>lhuta</c>, <c>uznana</c>.</param>
/// <param name="Rozjizdka">Číslo rozjížďky, které se podmínka týká — web na ni odkáže.</param>
/// <param name="ZkratitJde">
/// Jen u lhůty: nesplněná podmínka, kterou vyřeší zkrácení lhůty v témž
/// požadavku (<c>duvodZkraceni</c>). Web podle toho nabídne „Uznat
/// a zkrátit lhůtu" místo zamčeného tlačítka.
/// </param>
public record PodminkaUznaniDto(
    string Kod, bool Splnena, string Veta, string? Detail = null, int? Rozjizdka = null,
    bool ZkratitJde = false);

/// <summary>Jak na tom je protestní lhůta regaty.</summary>
/// <param name="Zaklad">Dojezd poslední lodi počítaných rozjížděk. <c>null</c>, když nikdo čas dojezdu nemá.</param>
/// <param name="Do">Kdy lhůta končí, se zkrácením i fixací. <c>null</c>, když lhůta není.</param>
/// <param name="ZkraceniNeplati">Věta, proč dřív vydané zkrácení přestalo platit. Blok ji musí ukázat.</param>
public record LhutaRegaty(
    DateTimeOffset? Zaklad,
    DateTimeOffset? Do,
    bool Uplynula,
    bool Zkracena,
    bool Fixovana,
    string? ZkraceniNeplati);

/// <summary>Úkony, na které se ptá zmrazení uznané regaty (<see cref="Uznani.ProcNejdeUkon"/>).</summary>
public enum UkonNadRegatou
{
    ZapisSady,
    PrevzetiNavrhu,
    /// <summary>Přechod stavu výsledků — ten má vlastní funkci s cílovým stavem, viz <see cref="Uznani.ProcNejdePrechod"/>.</summary>
    PrechodStavu,
    DoSerie,
    OhlaseniRozjizdky,
    StartRozjizdky,
    ZkraceniLhuty,
    /// <summary>Koeficient, posun, škrty, vyhodnocení — cokoliv, co mění body.</summary>
    ZmenaPravidel,
    ZmenaStavuRegaty,
    StazeniRegaty,
    ImportBezOpravy,
    ImportOprava,
    DeaktivaceLodi,
    Automat,
}

/// <summary>Snímek výsledků regaty při uznání. Ukládá se do <see cref="Zavod.SnimekUznani"/>.</summary>
public record SnimekUznani(int Verze, IReadOnlyList<SnimekRozjizdky> Rozjizdky);

/// <summary>
/// Rozjížďka ve snímku. Eliminované tu nejsou — neplatí nikde. <c>DoSerie</c>
/// se drží ve snímku, ne živě: během opravy se smí změnit a pohár má
/// ukazovat naposled uznanou podobu.
/// </summary>
public record SnimekRozjizdky(
    int Cislo, bool DoSerie, DateTimeOffset? StartV, int Revize, IReadOnlyList<SnimekVysledku> Vysledky);

/// <summary>Vstupní řádek výsledku. Čas v celých sekundách, ne <c>TimeSpan</c> — viz <c>AppDbContext</c>.</summary>
public record SnimekVysledku(
    int UcastId, int? PoradiVCili, KodVysledku? Kod, DateTimeOffset? DojezdV, int? CasSekundy);

/// <summary>
/// <b>Uznání výsledků za celou regatu</b> (konzilium 4. 12. 2026,
/// <c>docs/konzilium/uznani-vysledku/ZAVER.md</c>). Čisté funkce, stejně
/// jako <see cref="Workflow"/>: kdy se smí uznat, jak běží lhůta regaty,
/// co uznaná regata odmítne a kdo smí.
/// <para>
/// <b>Uznání je jeden úkon nad regatou, až regata skončí.</b> Zamkne, co
/// zůstalo otevřené, přepne rozjížďky na <c>Schvaleno</c>, zapíše snímek
/// pro pohár a pošle jeden push. Rozhodčí na vodě kvůli tomu neklepe nic
/// navíc — zápis zamyká „Jedeme do přístavu" a zbytek uznání.
/// </para>
/// </summary>
public static class Uznani
{
    public const int DuvodNejvic = 400;

    public const string RegataJeUznana = "Regata je uznaná. Nejdřív vezmi uznání zpět.";

    public const string PushPrvni = "Výsledky jsou uznané. Počítají se do poháru.";
    public const string PushZnovu = "Opravené výsledky jsou znovu uznané.";

    /// <summary>
    /// <b>Věta pro veřejnost v bloku uznání</b> (revize průchodů, Z4,
    /// 6. 12. 2026) — „Uznání čekám do neděle, kontroluji papírový zápis."
    /// Krátká: ukazuje se v pruhu „předběžné" na webu i v appce.
    /// </summary>
    public const int PoznamkaNejvic = 200;

    public const string DuvodZpetChybi =
        "Napiš, proč se uznání bere zpět. Důvod se uloží do historie regaty.";

    /// <summary>
    /// <b>Kdo smí uznat a vzít uznání zpět</b> (Filip, 4. 12. 2026): rozhodčí
    /// ročníku, správce (pokrývá rozhodčího v <c>Prava</c>) a pořadatel jen
    /// tam, kde to regata povolí (<see cref="Zavod.PoradatelUznava"/>).
    /// </summary>
    public static bool Smi(bool rozhodciRocniku, bool poradatelZastavky, bool regataPoustiPoradatele) =>
        rozhodciRocniku || (poradatelZastavky && regataPoustiPoradatele);

    /// <summary>Počítaná rozjížďka: taková, která platí (není eliminovaná).</summary>
    /// <remarks>
    /// <b>Rozhodnuto při stavbě:</b> počítá se i rozjížďka mimo pohár
    /// (<c>DoSerie: false</c>). Do výsledku regaty patří, je na veřejné
    /// stránce, a kdyby ji uznání nezamklo, měnila by se pod nálepkou
    /// „uznané".
    /// </remarks>
    public static bool Pocitana(RozjizdkaProUznani r) => Workflow.Plati(r.StavVysledku);

    /// <summary>
    /// <b>Skončila regata?</b> Konec dne s volbou „regata končí", stav
    /// odjetá, nebo poslední vypsaný den už minul (pražský čas).
    /// <para>
    /// <b>Rozhodnuto při stavbě: „minul", ne „je".</b> V poslední den ráno
    /// by se jinak dala uznat vícedenní regata po prvním dni, a ta se po
    /// dnech neuznává. Večer téhož dne regatu ukončí „Jedeme do přístavu",
    /// které v poslední den volbu „regata končí" nastaví samo.
    /// </para>
    /// </summary>
    public static bool Skoncila(RegataProUznani r, DateTimeOffset ted) =>
        r.KonecRegatyPlati || r.Stav == StavZavodu.Odjety || Praha.Den(ted) > (r.DatumKonce ?? r.Datum);

    /// <summary>
    /// <b>Protestní lhůta regaty</b> — výchozí ZPJ 60.3(b), dvě hodiny od
    /// dojezdu poslední lodi počítaných rozjížděk (Filip, 4. 12. 2026: bez
    /// <c>KonecDneV</c>). Počítá ji <see cref="Protesty.Limit"/>.
    /// <list type="bullet">
    /// <item><b>Fixace</b> z uznání vyhrává, dokud nedojede rozjížďka, která
    /// při uznání neexistovala (9-rizika).</item>
    /// <item><b>Zkrácení</b> platí jen nad základem, nad kterým bylo vydané;
    /// posunutý dojezd ho zruší a vrátí se věta proč.</item>
    /// </list>
    /// </summary>
    public static LhutaRegaty Lhuta(RegataProUznani r, DateTimeOffset ted)
    {
        var pocitane = r.Rozjizdky.Where(Pocitana).ToList();
        var zaklad = pocitane.Max(x => x.PosledniDojezd);

        // Vypnuté protesty: lhůta není, a tedy ani nedrží (12. 12. 2026).
        // Fixace ani zkrácení se nemažou — po zapnutí platí dál.
        if (r.ProtestyVypnute)
            return new LhutaRegaty(zaklad, null, true, Zkracena: false, Fixovana: false, null);

        if (r.RozjizdkyPriUznani is { } pri
            && !pocitane.Any(x => x.PosledniDojezd is not null && !pri.Contains(x.Id)))
            return new LhutaRegaty(zaklad, r.FixovanaDo,
                r.FixovanaDo is not { } f || ted >= f, Zkracena: false, Fixovana: true, null);

        string? neplati = null;
        DateTimeOffset? zkraceno = null;
        if (r.ZkracenaDo is { } z)
        {
            if (r.ZkracenaZaklad == zaklad) zkraceno = z;
            else
                neplati = $"Zkrácení lhůty na {Cas(z)} přestalo platit: "
                          + (zaklad is { } posledni
                              ? $"poslední loď teď dojela v {Cas(posledni)}."
                              : "dojezd, nad kterým bylo vydané, už v zápisu není.");
        }

        var limit = Protesty.Limit(zaklad, zkraceno);
        return new LhutaRegaty(
            zaklad, limit,
            // Bez dojezdu lhůta není a uznání nedrží — tentýž důvod jako
            // u podpisu rozjížďky (`Protesty.ProcNejdePodepsat`): bez času
            // se netvrdí, že běží.
            limit is not { } l || ted >= l,
            Zkracena: zkraceno is not null && limit < zaklad + Protesty.Lhuta,
            Fixovana: false,
            neplati);
    }

    /// <summary>
    /// <b>Všechny podmínky uznání najednou</b>, splněné i nesplněné, v pořadí
    /// bloku na webu. <paramref name="sZkracenim"/> říká, že požadavek nese
    /// důvod zkrácení — běžící lhůta pak uznání nedrží.
    /// </summary>
    public static IReadOnlyList<PodminkaUznaniDto> Podminky(
        RegataProUznani r, DateTimeOffset ted, bool sZkracenim = false)
    {
        var podminky = new List<PodminkaUznaniDto>();

        if (r.Uznana)
            podminky.Add(new("uznana", false, "Regata je už uznaná.",
                "Kdo chce cokoliv opravit, vezme nejdřív uznání zpět."));

        if (r.Stav is StavZavodu.Zruseny)
            podminky.Add(new("stav", false, "Regata je zrušená, výsledky nemá."));
        else if (r.Stav is not (StavZavodu.Vypsany or StavZavodu.Odjety))
            podminky.Add(new("stav", false, "Regata ještě není vypsaná."));

        podminky.Add(Skoncila(r, ted)
            ? new("skoncila", true, "Regata skončila.",
                r.KonecRegatyPlati && r.KonecDneV is { } k ? $"Jedeme do přístavu v {Cas(k)}." : null)
            : new("skoncila", false, "Regata ještě neskončila.",
                "Ukončí ji „Jedeme do přístavu“ s volbou „regata končí“."));

        var platne = r.Rozjizdky.Where(Pocitana).OrderBy(x => x.Cislo).ToList();

        foreach (var x in platne.Where(x => x.Stav == StavRozjizdky.Probiha))
            podminky.Add(new("jede", false, $"{x.Cislo}. rozjížďka se ještě jede.", Rozjizdka: x.Cislo));

        // <b>Rozhodnuto při stavbě:</b> ohlášená rozjížďka, která nejela,
        // drží taky. Uznání by ji jinak přepnulo na „zapsáno" bez jediného
        // řádku, a v souhrnu by se počítala mezi odjeté.
        foreach (var x in platne.Where(x => x.Stav == StavRozjizdky.Planovana))
            podminky.Add(new("jede", false, $"{x.Cislo}. rozjížďka je ohlášená a nejela.",
                "Odjeď ji, nebo ji zruš.", x.Cislo));

        if (!platne.Any(x => x.Stav is StavRozjizdky.Probiha or StavRozjizdky.Planovana))
            podminky.Add(new("jede", true, "Nic se nejede."));

        podminky.Add(platne.Any(x => x.Stav == StavRozjizdky.Dokoncena && x.MaVysledek)
            ? new("vysledek", true, platne.Count(x => x.Stav == StavRozjizdky.Dokoncena) switch
            {
                1 => "1 rozjížďka dojetá.",
                var n and >= 2 and <= 4 => $"{n} rozjížďky dojeté.",
                var n => $"{n} rozjížděk dojetých.",
            })
            : new("vysledek", false, "Žádná rozjížďka nemá loď v cíli.",
                "Uznat jde regatu, ve které aspoň jedna počítaná rozjížďka dojela."));

        // <b>Vrácená k opravě bez uloženého zápisu drží.</b> Uznání by zamklo
        // starou sadu a oprava, kvůli které se rozjížďka vrátila, by se
        // ztratila. Poznat to jde z revize při vrácení; u starších vrácení
        // (<c>null</c>) to poznat nejde a uznání je nedrží.
        foreach (var x in platne.Where(x => x.StavVysledku == StavVysledku.KRevizi
                                            && x.RevizePriVraceni is { } pri && x.Revize <= pri))
            podminky.Add(new("revize", false, $"{x.Cislo}. rozjížďka je vrácená k opravě.",
                "Od vrácení ji nikdo neuložil. Ulož opravený zápis, zamkne se uznáním.", x.Cislo));

        // Bez protestů podmínka lhůty vůbec není — ani splněná: dlaždice
        // „Lhůta uplynula" by tvrdila, že nějaká běžela.
        if (r.ProtestyVypnute) return podminky;

        var lhuta = Lhuta(r, ted);
        if (lhuta.Uplynula)
            podminky.Add(new("lhuta", true,
                lhuta.Do is null ? "Protestní lhůta se nepočítá — žádná loď nemá čas dojezdu."
                : lhuta.Zkracena ? $"Protestní lhůta zkrácená, skončila v {Cas(lhuta.Do.Value)}."
                : $"Protestní lhůta uplynula v {Cas(lhuta.Do.Value)}.",
                lhuta.ZkraceniNeplati));
        else if (sZkracenim)
            podminky.Add(new("lhuta", true, $"Protestní lhůta běží do {Cas(lhuta.Do!.Value)} — zkrátí se na teď.",
                lhuta.ZkraceniNeplati, ZkratitJde: true));
        else
        {
            var zbyva = lhuta.Do!.Value - ted;
            podminky.Add(new("lhuta", false, $"Protestní lhůta běží do {Cas(lhuta.Do.Value)}.",
                lhuta.ZkraceniNeplati ?? $"Zbývá {Zbyva(zbyva)}. Zkrátit jde v témž kroku jako uznání.",
                ZkratitJde: true));
        }

        return podminky;
    }

    /// <summary>Nesplněné podmínky — to, co server při uznání odmítne.</summary>
    public static IReadOnlyList<PodminkaUznaniDto> ProcNejdeUznat(
        RegataProUznani r, DateTimeOffset ted, bool sZkracenim) =>
        [.. Podminky(r, ted, sZkracenim).Where(p => !p.Splnena)];

    /// <summary>
    /// Proč zkrácení lhůty při uznání nedává smysl — nebo <c>null</c>. Důvod
    /// je povinný; zkracuje se na teď (maketa: „Čas je okamžik klepnutí
    /// a tak se i uloží").
    /// </summary>
    public static string? ProcNejdeZkratit(string? duvod) =>
        string.IsNullOrWhiteSpace(duvod)
            ? "Zkrácení protestní lhůty má povinný důvod."
            : duvod.Trim().Length > DuvodNejvic
                ? $"Důvod zkrácení je delší než {DuvodNejvic} znaků."
                : null;

    /// <summary>
    /// <b>Předvyplněný důvod zkrácení</b> (4-jazyk, přijali 5 a 7). Čas je
    /// okamžik, kdy se blok načetl; uloží se ten, který klient pošle.
    /// </summary>
    /// <remarks>
    /// <b>Smí znít jen „všechny lodě se vzdaly protestu"</b> (konzilium
    /// Průvodce dnem, 9. 12. 2026, bod 7): lhůtu dává směrnice a protest
    /// podaný v původní lhůtě platí dál (ZPJ 90.2(c)). Pravidla ji zkrátit
    /// nedovolují, takže věta nesmí tvrdit „projednané".
    /// </remarks>
    public static string PredvyplnenyDuvod(DateTimeOffset ted) =>
        $"Všechny lodě se vzdaly protestu (ověřeno v klubovně v {Cas(ted)}).";

    /// <summary>
    /// <b>Prohlášení, které rozhodčí stvrdí samotným uznáním</b> (konzilium
    /// Průvodce dnem, H5, 7 : 0). Ukládá se do historie uznání: o protestech
    /// systém neví nic, a po sporu je to jediný doklad, co rozhodčí tvrdil.
    /// </summary>
    public const string Prohlaseni = "Uznávám. Žádný protest ani žádost o nápravu nečeká na projednání.";

    /// <summary>
    /// <b>Co uznaná regata odmítne</b> (9-rizika-kolo2, oddíl D). Vrací větu
    /// odmítnutí, nebo <c>null</c>, když úkon projde. Neuznaná regata
    /// nedrží nic.
    /// <para>
    /// Projde deaktivace lodi (zapíše se do historie) a automat, který
    /// regatu zavírá.
    /// Import v režimu opravy projde: přepíše snímek a zapíše to do historie.
    /// </para>
    /// </summary>
    public static string? ProcNejdeUkon(UkonNadRegatou ukon, bool uznana) =>
        !uznana
            ? null
            : ukon switch
            {
                UkonNadRegatou.DeaktivaceLodi
                    or UkonNadRegatou.Automat
                    or UkonNadRegatou.ImportOprava => null,
                _ => RegataJeUznana,
            };

    /// <summary>
    /// Přechod stavu výsledků nad uznanou regatou. Projde jen archivní
    /// <c>Potvrzeno</c> od správce — uznání nemění (9-rizika, oddíl D).
    /// Vrácení k revizi, eliminace i cokoliv jiného odmítne.
    /// </summary>
    public static string? ProcNejdePrechod(bool uznana, StavVysledku ze, StavVysledku na) =>
        uznana && !(na == StavVysledku.Potvrzeno || ze == na) ? RegataJeUznana : null;

    /// <summary>Proč uznání nejde vzít zpět — nebo <c>null</c>.</summary>
    public static string? ProcNejdeVzitZpet(bool uznana, string? duvod) =>
        !uznana ? "Regata uznaná není, není co brát zpět."
        : string.IsNullOrWhiteSpace(duvod) ? DuvodZpetChybi
        : duvod.Trim().Length > DuvodNejvic ? $"Důvod je delší než {DuvodNejvic} znaků."
        : null;

    /// <summary>
    /// Proč větu pro veřejnost nejde zapsat — nebo <c>null</c>. Prázdná je
    /// smazání, ne chyba. <b>Uznaná regata ji odmítne</b>: s uznáním věta
    /// zmizela a pruh „uznané" ji neukazuje, takže by se zapsala naprázdno.
    /// </summary>
    public static string? ProcNejdePoznamka(bool uznana, string? poznamka) =>
        uznana ? "Regata je uznaná. Věta pro veřejnost patří k předběžným výsledkům."
        : poznamka is not null && poznamka.Trim().Length > PoznamkaNejvic
            ? $"Věta je delší než {PoznamkaNejvic} znaků."
        : null;

    /// <summary>
    /// Porovná otisk ze souhrnu s rozjížďkami pod zámkem. Vrací větu, která
    /// rozjížďka se mezitím změnila, nebo <c>null</c>. Rozjížďka, která
    /// v otisku chybí, nebo přebývá, je změna taky.
    /// </summary>
    public static string? ProcNesediOtisk(
        IReadOnlyList<RevizeRozjizdkyDto> otisk, IReadOnlyList<RozjizdkaProUznani> rozjizdky)
    {
        var poslane = otisk.GroupBy(o => o.Cislo).ToDictionary(g => g.Key, g => g.First().Revize);

        foreach (var r in rozjizdky.OrderBy(r => r.Cislo))
        {
            if (!poslane.TryGetValue(r.Cislo, out var revize))
                return $"Mezitím přibyla {r.Cislo}. rozjížďka. Souhrn neplatí, načti ho znovu.";
            if (revize != r.Revize)
                return $"{r.Cislo}. rozjížďka se mezitím změnila. Souhrn neplatí, načti ho znovu.";
        }

        var nadbytecna = poslane.Keys.Except(rozjizdky.Select(r => r.Cislo)).Order().FirstOrDefault();
        return nadbytecna != 0
            ? $"{nadbytecna}. rozjížďka mezitím zmizela. Souhrn neplatí, načti ho znovu."
            : null;
    }

    /// <summary>
    /// <b>Předběžné výsledky jdou ven samy</b> (ZAVER, bod 6): dojetá
    /// rozjížďka je veřejně vidět i bez publikace. Tady se jen zapíše, kdy
    /// to bylo poprvé, a s jakou revizí sady — push se neposílá. Volá se
    /// všude, kde se rozjížďce dopočítá stav.
    /// </summary>
    public static void Vyves(Rozjizdka r, DateTimeOffset ted)
    {
        if (r.Stav != StavRozjizdky.Dokoncena || r.PredbezneVyvesenoV is not null) return;
        r.PredbezneVyvesenoV = ted;
        r.RevizePriVyveseni = r.Revize;
    }

    /// <summary>
    /// Je rozjížďka veřejně venku? Publikovaná ručně (kompatibilita), dojetá
    /// jako předběžná, nebo u regaty s procesním dějem cokoliv platného.
    /// Eliminovaná nikdy.
    /// </summary>
    public static bool Venku(bool publikovano, StavRozjizdky stav, StavVysledku stavVysledku, bool procesniDej) =>
        publikovano
        || (Workflow.Plati(stavVysledku) && (stav == StavRozjizdky.Dokoncena || procesniDej));

    private static readonly JsonSerializerOptions JsonSnimku = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.Never,
    };

    public static string Uloz(SnimekUznani snimek) => JsonSerializer.Serialize(snimek, JsonSnimku);

    /// <summary>Snímek z databáze. <c>null</c>, když regata snímek nemá.</summary>
    public static SnimekUznani? Nacti(string? json) =>
        string.IsNullOrWhiteSpace(json) ? null : JsonSerializer.Deserialize<SnimekUznani>(json, JsonSnimku);

    /// <summary>
    /// Dají oba snímky stejná čísla? Porovnává obsah, ne text: snímek
    /// z migrace a snímek z aplikace se liší formátem času i pořadím klíčů.
    /// Revize se nesrovnává — import ji nemění a o číslech nic neříká.
    /// </summary>
    public static bool StejneVysledky(SnimekUznani? a, SnimekUznani? b) => Klic(a) == Klic(b);

    private static string Klic(SnimekUznani? s) =>
        s is null
            ? "-"
            : string.Join("|", s.Rozjizdky.OrderBy(r => r.Cislo).Select(r =>
                $"{r.Cislo}:{r.DoSerie}:{r.StartV?.UtcTicks}:" + string.Join(";",
                    r.Vysledky.OrderBy(v => v.UcastId).Select(v =>
                        $"{v.UcastId},{v.PoradiVCili},{(int?)v.Kod},{v.DojezdV?.UtcTicks},{v.CasSekundy}"))));

    private static string Cas(DateTimeOffset kdy) => $"{Praha.Cas(kdy):HH:mm}";

    private static string Zbyva(TimeSpan zbyva)
    {
        var minut = (int)Math.Ceiling(zbyva.TotalMinutes);
        return minut >= 60 ? $"{minut / 60} h {minut % 60} min" : $"{minut} min";
    }
}
