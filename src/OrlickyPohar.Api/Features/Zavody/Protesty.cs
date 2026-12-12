namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Protestní časový limit (ZPJ 60.3(b)) a podání protestu posádkou.
///
/// <para>
/// <b>Do 11. 12. 2026 se protesty jako celek nestavěly.</b> Je to velká věc
/// s vlastním rozhodnutím: pohár není pod svazem, takže odvolání k ČSJ
/// odpadá a protestní komise je poslední instancí. Nález K2 proto končil
/// u <b>věty, kterou aplikace u podpisu říká</b> (opravená 28. 10. 2026),
/// a u limitu: *„případně u rozjížďky hlídat protestní limit, protože na to
/// aplikace data má."*
/// </para>
///
/// <para>
/// <b>Od 11. 12. 2026 protest podává posádka z telefonu</b> (Filip:
/// *„protest podává posádka z telefonu; formulář rozhodnutí má nejdřív
/// ukázat lodě v protestu a pod tím možnost rozbalit celý seznam a vybrat
/// další"*). Podání žije v <see cref="PodaniProtestu"/>, jde jen v téhle
/// lhůtě (<see cref="ProcNejdePodat"/>) a výsledky nemění — rozhoduje
/// dál komise zápisem rozhodnutí. Projednání, svědci a slyšení zůstávají
/// u stolu; aplikace drží jen to, kdo na koho a kdy.
/// </para>
///
/// <para>
/// <b>Upřesněno týž den</b> (Filip, 11. 12. 2026): (1) rozjížďka bez času
/// dojezdu lhůtu nemá a protest se u ní podává na papíře; (2) protestovaná
/// loď v appce vidí, že na ni někdo protestuje — kdo, ve které rozjížďce
/// a s jakým popisem, i po lhůtě, dokud komise nerozhodne; stažený zmizí;
/// (3) podává jen telefon s klíčem lodi, ne účet kapitána.
/// </para>
///
/// <para>
/// <b>Přílohy a stažení</b> (Filip, 12. 12. 2026): posádka může protest
/// stáhnout („Stáhnout protest", ne „odvolat" — odvolání je v pravidlech
/// proti rozhodnutí) a přidat k němu fotky, videa a zvukový záznam, od
/// podání do rozhodnutí komise, i po lhůtě. <b>Přílohy vidí komise
/// (rozhodčí a pořadatel regaty), loď, která protest podala, a protestovaná
/// loď</b> — obě strany mají právo vidět důkazy před projednáním (ZPJ 63.6).
/// Ostatní lodě ani web nic. Přidávat a mazat smí jen podávající loď.
/// Podrobnosti u <see cref="PrilohaProtestu"/>.
/// </para>
///
/// <para>
/// <b>Data na to má jediná ze všech.</b> Čas dojezdu poslední lodi je
/// v <c>Vysledek.DojezdV</c> — tedy přesně to, od čeho pravidlo limit
/// odvozuje:
/// </para>
///
/// <blockquote>
/// ZPJ 60.3(b): protestní časový limit je <i>„pro protesty, které byly
/// pozorovány v závodním prostoru, dvě hodiny poté co poslední loď
/// dokončí"</i>.
/// </blockquote>
///
/// <para>
/// <b>Neuplynulý limit podpis drží</b> (Filip, 22. 11. 2026: *„dvě hodiny
/// jsou v poho, klidně"*). Do té doby to byla jen věta na obrazovce,
/// protože aplikace neví, že nějaký protest visí — nemá kam ho zapsat —,
/// takže by zamykala podle hodin, ne podle skutečnosti. To platí dál:
/// nehlídá se, že je čisto, hlídá se, že lhůta na podání uplynula.
/// </para>
/// <para>
/// <b>Zato se dá zkrátit</b> (Filip, 22. 11. 2026: *„umožnil bych zkrátit,
/// ale jen na výslovný pokyn"*). Tím se vrací případ, kvůli kterému bylo
/// zamykání sporné — všichni dojeli, nikdo neprotestoval a nikdo nechce
/// čekat —, jen už to není tiché obejití: je to úkon rozhodčího
/// s napsaným důvodem, viditelný i potom, co se pořadí podepsalo
/// (<see cref="ProcNejdeZkratit"/>).
/// </para>
///
/// <para>
/// Dvouhodinová lhůta je <b>výchozí</b>: plachetní směrnice si ji může
/// vypsat jinak (ZPJ 60.3(b) to předpokládá). Pohár ji ve směrnici
/// nepřepisuje, takže tu stojí jako konstanta — zkrátit ji jde u jedné
/// rozjížďky úkonem rozhodčího, což je něco jiného než vypsaná jiná lhůta
/// pro celou regatu.
/// </para>
/// </summary>
public static class Protesty
{
    /// <summary>
    /// Proč posádka protest nepodá ani nestáhne, když je u regaty vypnutý —
    /// věta pro <c>409</c>.
    ///
    /// <para>
    /// <b>Vypnuté protesty</b> (<see cref="Zavod.ProtestyVypnute"/>, Filip,
    /// 12. 12. 2026) schovají celou agendu: podání z telefonu, protestní
    /// lhůtu, zápis rozhodnutí a agendu u brány uznání. <b>Nic se
    /// nemaže</b> — podání, zkrácení lhůty i zapsaná rozhodnutí v databázi
    /// zůstávají a po zapnutí se vrátí. Výsledky se nemění: rozhodnutí,
    /// které už změnilo kód lodi, je v zápisu dál, jen bez kladívka.
    /// </para>
    /// <para>
    /// <b>Lhůta pak nedrží podpis rozjížďky ani uznání regaty.</b> Rozhodnuto
    /// při stavbě: regata, která protesty nevede, nemá na co čekat — lhůta
    /// by držela podpis kvůli podání, které nejde podat. Tentýž důvod, proč
    /// lhůta bez času dojezdu nedrží (<see cref="ProcNejdePodepsat"/>):
    /// netvrdí se, že běží něco, co neběží.
    /// </para>
    /// </summary>
    public const string Vypnute = "Protesty jsou u téhle regaty vypnuté. Řeš to s rozhodčím.";

    /// <summary>Věta pro úkony rozhodčího (zápis rozhodnutí, zkrácení lhůty) nad vypnutými protesty.</summary>
    public const string VypnuteSprava =
        "Protesty jsou u téhle regaty vypnuté. Zapnout je jde ve Vypsání závodu.";

    /// <summary>
    /// Proč rozhodnutí protestu nejde zapsat — nebo <c>null</c>. Protest se
    /// týká odjeté rozjížďky; u nejeté nebo jedoucí není co měnit.
    /// </summary>
    /// <summary>
    /// Kód, který je trestem za porušení pravidla — ten zproštění viny
    /// podle ZPJ 43.1(a) bere. DNF, DNS, RET a spol. trest nejsou.
    /// </summary>
    public static bool JeTrest(KodVysledku kod) =>
        kod is KodVysledku.Dsq or KodVysledku.Dne or KodVysledku.Zfp;

    /// <summary>Pravidlo, které se zapíše u zproštění, když komise jiné neuvede.</summary>
    public const string Zprosteni = "ZPJ 43.1(a)";

    public static string? ProcNejdeRozhodnuti(StavRozjizdky stav, IReadOnlyList<ProtestLodVstup> lode)
    {
        if (stav != StavRozjizdky.Dokoncena)
            return "Protest jde zapsat jen u odjeté rozjížďky.";
        if (lode.Count == 0)
            return "Vyber aspoň jednu loď a u ní rozhodnutí.";
        if (lode.GroupBy(l => l.PrihlaskaId).Any(g => g.Count() > 1))
            return "Každá loď smí mít jedno rozhodnutí.";
        if (lode.Any(l => l.Pravidlo is { Length: > 60 }))
            return "Pravidlo je dlouhé. Stačí odkaz, třeba „ZPJ 31“.";
        return null;
    }

    /// <summary>
    /// Proč posádka nemůže protest podat — nebo <c>null</c>. Podat jde jen
    /// u dojeté rozjížďky, v její protestní lhůtě a dokud regata není
    /// uznaná (11. 12. 2026). Bez času dojezdu lhůta neexistuje, a protest
    /// se pak podává u rozhodčího: z neznámého času se netvrdí, že běží.
    /// </summary>
    public static string? ProcNejdePodat(
        StavRozjizdky stav, bool regataUznana, DateTimeOffset? posledniDojezd, DateTimeOffset ted,
        DateTimeOffset? zkracenoDo = null)
    {
        if (stav != StavRozjizdky.Dokoncena)
            return "Protest jde podat až po dojetí rozjížďky.";
        if (regataUznana)
            return "Výsledky regaty jsou uznané. Protest už nejde podat.";
        if (Limit(posledniDojezd, zkracenoDo) is not { } limit)
            return "Lhůtu nejde spočítat, žádná loď nemá čas dojezdu. Protest podej u rozhodčího.";
        if (ted >= limit)
            return $"Protestní lhůta skončila v {TimeZoneInfo.ConvertTime(limit, Praha):HH:mm} "
                   + "(ZPJ 60.3(b)). Protest už jde podat jen u rozhodčího.";
        return null;
    }

    /// <summary>Dvě hodiny po dojezdu poslední lodi (ZPJ 60.3(b)).</summary>
    public static readonly TimeSpan Lhuta = TimeSpan.FromHours(2);

    /// <summary>
    /// Kdy limit končí. <c>null</c>, když ještě žádná loď nedokončila —
    /// pak není od čeho měřit a limit neexistuje, ne že už uplynul.
    /// </summary>
    public static DateTimeOffset? Limit(
        DateTimeOffset? posledniDojezd, DateTimeOffset? zkracenoDo = null)
    {
        if (posledniDojezd is not { } kdy) return null;

        var vychozi = kdy + Lhuta;

        // Zkrácení platí jen tehdy, když doopravdy zkracuje. Pozdější čas
        // se tiše ignoruje, protože prodloužení aplikace nevydává — a
        // `ProcNejdeZkratit` ho odmítne dřív, než se uloží.
        return zkracenoDo is { } zkraceno && zkraceno < vychozi ? zkraceno : vychozi;
    }

    /// <summary>
    /// Uplynul už limit? <c>false</c> i tehdy, když limit vůbec není —
    /// z neznámého času se nedá tvrdit, že lhůta prošla.
    /// </summary>
    public static bool Uplynul(
        DateTimeOffset? posledniDojezd, DateTimeOffset ted, DateTimeOffset? zkracenoDo = null) =>
        Limit(posledniDojezd, zkracenoDo) is { } limit && ted >= limit;

    /// <summary>
    /// Proč nejde podepsat pořadí — nebo <c>null</c>.
    ///
    /// <para>
    /// <b>Od 22. 11. 2026 lhůta podpis drží</b> (Filip: *„dvě hodiny jsou
    /// v poho, klidně"*). Do té doby to byla jen věta na obrazovce, a stálo
    /// u ní, že aplikace o protestech neví, takže nehlídá. Pořád o nich
    /// neví — tohle nehlídá, že je čisto, hlídá jen to, že lhůta na podání
    /// uplynula. Rozhodčí tím nedostane jistotu, dostane čas.
    /// </para>
    /// <para>
    /// <b>Rozjížďka, ze které nikdo nedokončil, nečeká.</b> Lhůta se měří
    /// od dojezdu poslední lodi; bez dojezdu není od čeho měřit, a držet
    /// podpis donekonečna by znamenalo, že se zrušená rozjížďka nedá
    /// zavřít. Je to tentýž důvod, proč <see cref="Uplynul"/> u neznámého
    /// času vrací <c>false</c>, jen obrácený: tam se netvrdí, že prošla,
    /// tady se netvrdí, že běží.
    /// </para>
    /// </summary>
    public static string? ProcNejdePodepsat(
        DateTimeOffset? posledniDojezd, DateTimeOffset ted, DateTimeOffset? zkracenoDo = null)
    {
        if (Limit(posledniDojezd, zkracenoDo) is not { } limit || ted >= limit) return null;

        var zbyva = limit - ted;
        var minut = (int)Math.Ceiling(zbyva.TotalMinutes);
        var zkracena = zkracenoDo is { } z && z < posledniDojezd!.Value + Lhuta;

        return (zkracena ? "Zkrácená protestní lhůta" : "Protestní lhůta")
               + $" běží ještě {minut} min, do "
               + $"{TimeZoneInfo.ConvertTime(limit, Praha):HH:mm}. "
               + "Podepsat jde, až uplyne (ZPJ 60.3(b)).";
    }

    /// <summary>
    /// Proč nejde lhůtu zkrátit — nebo <c>null</c>.
    ///
    /// <para>
    /// <b>Zkrátit smí rozhodčí, a je to výslovný pokyn</b> (Filip,
    /// 22. 11. 2026). Aplikace u toho hlídá tři věci, které by z pokynu
    /// udělaly nesmysl: lhůtu, která neexistuje, lhůtu posunutou dopředu
    /// a lhůtu končící dřív, než poslední loď dojela.
    /// </para>
    /// </summary>
    public static string? ProcNejdeZkratit(
        DateTimeOffset? posledniDojezd, DateTimeOffset naKdy, DateTimeOffset ted)
    {
        if (posledniDojezd is not { } dojezd)
            return "Rozjížďka, ze které žádná loď nedokončila, protestní lhůtu nemá — "
                   + "není co zkracovat.";

        if (naKdy >= dojezd + Lhuta)
            return "Lhůtu jde jen zkrátit, ne posunout dál. Výchozí konec je "
                   + $"{TimeZoneInfo.ConvertTime(dojezd + Lhuta, Praha):HH:mm} "
                   + "(ZPJ 60.3(b)).";

        if (naKdy < dojezd)
            return "Lhůta nemůže skončit dřív, než dojela poslední loď "
                   + $"({TimeZoneInfo.ConvertTime(dojezd, Praha):HH:mm}).";

        if (Uplynul(posledniDojezd, ted))
            return "Lhůta už uplynula, zkracovat ji není co.";

        return null;
    }

    /// <summary>
    /// Čas se píše v čase Orlíku, ne serveru. Server jede v UTC
    /// (`deploy/docker-compose.yml` žádné <c>TZ</c> nenastavuje), takže by
    /// hláška v létě ukazovala o dvě hodiny dřív — tutéž past měl web
    /// u zobrazení limitu.
    /// </summary>
    private static readonly TimeZoneInfo Praha =
        TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague");
}
