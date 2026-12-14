using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Features.Upozorneni;

/// <summary>
/// <b>Tabulka zpráv navenek</b> — jediné místo, kde žijí texty pushů
/// a mailů o regatě (konzilium rozhodci-2, P3; Filip 11. 12. 2026:
/// <i>„posílá se všechno"</i>). Test <c>ZpravyTests</c> hlídá, že žádné
/// zařazení zprávy o regatě nemá text jinde.
/// <para>
/// Pravidla textu: <b>titulek je název regaty</b> (dává ho volající), první
/// věta říká, co se stalo a proč, čas je vždy absolutní, nikdy „závodní
/// komise" (kapitán zná rozhodčího) a <b>nikdy se neslibuje další zpráva</b>.
/// Push je pojistka pro toho, kdo si vlajky nevšiml — rozhoduje dál vlajka
/// a houkačka.
/// </para>
/// </summary>
/// <remarks>
/// <code>
/// událost                    komu                  kanál
/// odklad s časem i bez       lodě na regatě        push
/// všeobecné odvolání         lodě na regatě        push
/// opakovač dole              lodě na regatě        push
/// dnes už se nejede          lodě na regatě        push
/// zrušená rozjížďka          lodě na regatě        push
/// pokyn komise               lodě na regatě        push
/// zkrácená dráha a zrušení   lodě na regatě        push
/// posun 1. vyzývacího zn.    lodě na regatě        push
/// nová verze směrnice        lodě na regatě        push
/// uznání výsledků            sledující ročník      push
/// přesun regaty              sledující ročník      push
///                            kapitáni přihlášených mail
/// zrušená regata             sledující ročník      push
///                            kapitáni přihlášených mail
/// rozhodnutí o přihlášce     účty lodi a podatel   push
///   do ročníku               podatel (účet)        mail
/// </code>
/// </remarks>
public static class Zpravy
{
    private static string Cas(DateTimeOffset kdy) => Vypsani.CasVPraze(kdy);

    private static string Veta(string text) => text.Trim().TrimEnd('.') + ".";

    public static string Odklad(int cislo, DateTimeOffset? novyStart) => novyStart is { } s
        ? $"{cislo}. rozjížďka odložena, nový start {Cas(s)}."
        : $"{cislo}. rozjížďka odložena. Nový čas na vodě a v appce.";

    public static string Odvolani(int cislo, DateTimeOffset? novyStart) => novyStart is { } s
        ? $"{cislo}. rozjížďka: všeobecné odvolání. Nový start {Cas(s)}."
        : $"{cislo}. rozjížďka: všeobecné odvolání. Vrať se za startovní čáru, nový čas na vodě a v appce.";

    public static string OpakovacDolu(int cislo, DateTimeOffset? novyStart) => novyStart is { } s
        ? $"{cislo}. rozjížďka: opakovač je dole, nový start {Cas(s)}."
        : $"{cislo}. rozjížďka: opakovač je dole.";

    public static string DnesUzNe(DuvodKonceDne? duvod, bool regataKonci)
    {
        var proc = duvod is { } d ? $": {KonecDne.Nazev(d).ToLowerInvariant()}" : "";
        return regataKonci
            ? $"Regata končí, už nestartujeme{proc}. Jedeme do přístavu."
            : $"Dnes už nestartujeme{proc}. Jedeme do přístavu.";
    }

    // <b>Přes čáru a OCS</b> (ZA6-2, Filip 14. 12. 2026): jdou jen té lodi.
    public static string PresCaru(string lod) =>
        $"{lod} je přes startovní čáru, hrozí OCS. Vraťte se za čáru.";

    public static string VratilaSe(string lod) => $"{lod} se vrátila za čáru. OCS nehrozí.";

    public static string Ocs(string lod) =>
        $"{lod}: OCS — předčasný start. Vraťte se za startovní čáru a odstartujte znovu, jinak OCS zůstane.";

    public static string OdcinilaOcs(string lod) => $"{lod}: předčasný start odčiněn.";

    public static string ZrusenaRozjizdka(int cislo, string duvod) =>
        $"{cislo}. rozjížďka zrušena: {Veta(duvod)}";

    public static string Pokyn(int cislo, RozsahPokynu rozsah, string text) => rozsah == RozsahPokynu.Den
        ? $"Pokyn na celý den: {Veta(text)}"
        : $"Pokyn pro {cislo}. rozjížďku: {Veta(text)}";

    /// <summary>
    /// Zkrácená dráha (ST6-4). Jméno značky stojí v prvním pádě za
    /// dvojtečkou — skloňovat cizí názvy bójí by se nepovedlo.
    /// </summary>
    public static string Zkraceni(int cislo, string znacka) =>
        $"{cislo}. rozjížďka: dráha zkrácena, cíl: {znacka.Trim().TrimEnd('.')}.";

    public static string ZkraceniZruseno(int cislo) =>
        $"{cislo}. rozjížďka: zkrácení zrušeno, jede se celá dráha.";

    public static string PrvniZnameni(DateTimeOffset nove, DateTimeOffset puvodni) =>
        $"První vyzývací znamení v {Cas(nove)} místo {Cas(puvodni)}.";

    public static string Smernice(int verze, string? coSeMeni) => string.IsNullOrWhiteSpace(coSeMeni)
        ? $"Platí plachetní směrnice verze {verze}. Verze {verze - 1} neplatí."
        : $"Platí plachetní směrnice verze {verze}: {Veta(coSeMeni)} Verze {verze - 1} neplatí.";

    public const string UznaniPrvni = "Výsledky jsou uznané. Počítají se do poháru.";

    public const string UznaniZnovu = "Opravené výsledky jsou znovu uznané.";

    /// <summary>
    /// Přesun (R46): <i>„Regata {název} se přesouvá na {datum}: {důvod}."</i>
    /// Komunitní akce se jmenuje akce, ne regata.
    /// </summary>
    public static string Presun(DruhZastavky druh, string nazev, string novyDen, string? duvod)
    {
        var proc = string.IsNullOrWhiteSpace(duvod) ? "." : $": {duvod.Trim().TrimEnd('.')}.";
        return $"{Co(druh)} {nazev} se přesouvá na {novyDen}{proc}";
    }

    public static string Zrusena(DruhZastavky druh, string nazev) => $"{Co(druh)} {nazev} se nekoná.";

    /// <summary>
    /// <b>Rozhodnutí o přihlášce do ročníku</b> (FRONTA C2, Filip 11. 12.
    /// 2026: „schválení přihlášky jde pushem i mailem"). Jen z čekající
    /// nebo vrácené přihlášky: schválení, vrácení k doplnění a odmítnutí.
    /// Jinak <c>null</c> — deaktivace a aktivace se kapitánovi neposílají,
    /// jsou to úkony správce nad lodí, která v poháru už je.
    /// </summary>
    public static string? PrihlaskaRocniku(
        Serial.StavPrihlasky ze, Serial.StavPrihlasky na, string lod, string rocnik, string? duvod)
    {
        if (ze is not (Serial.StavPrihlasky.Ceka or Serial.StavPrihlasky.KDoplneni) || ze == na) return null;
        var proc = string.IsNullOrWhiteSpace(duvod) ? "." : $": {duvod.Trim().TrimEnd('.')}.";
        return na switch
        {
            Serial.StavPrihlasky.Schvalena => $"{lod} je přijatá do poháru {rocnik}.",
            Serial.StavPrihlasky.KDoplneni => $"Přihlášku lodi {lod} do poháru {rocnik} je potřeba doplnit{proc}",
            Serial.StavPrihlasky.Odmitnuta => $"Přihláška lodi {lod} do poháru {rocnik} nebyla přijata{proc}",
            _ => null,
        };
    }

    /// <summary>Předmět mailu kapitánovi: název regaty a co se stalo.</summary>
    public static string PredmetMailu(string nazev, string co) => $"{nazev}: {co}";

    private static string Co(DruhZastavky druh) => druh == DruhZastavky.Akce ? "Akce" : "Regata";
}
