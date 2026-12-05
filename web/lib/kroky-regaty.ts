import type { components } from "./schema";

/**
 * Kroky mezi stavy regaty: jak se jmenují, co udělají a kam na obrazovce
 * patří. <b>Zvlášť od `lib/kalendar.ts` jen proto, že tohle jsou čisté
 * funkce</b> — kalendář vedle nich volá API s tokenem ze sezení, a ten se
 * mimo Next načíst nedá. Takhle je jde zkoušet (`testy/kroky-regaty.test.ts`).
 */

type S = components["schemas"];
type StavZavodu = S["StavZavodu"];
type DruhZastavky = S["DruhZastavky"];

/**
 * Co tlačítko udělá a co to znamená.
 *
 * <b>Nápisy jsou slovesa, ne názvy stavů.</b> Na štítku stojí „vypsáno",
 * protože popisuje, jak to je; na tlačítku „Vypsat závod", protože se
 * klikáním něco dělá. Tentýž text na obojím by znamenal, že se nedá poznat,
 * jestli je regata vypsaná, nebo se vypsat teprve má.
 *
 * <c>Record</c> je tu naschvál: nový stav v modelu tak shodí překlad webu,
 * ne až prázdné tlačítko na stránce — přesně to se stalo se stavem
 * <c>Potvrzeny</c>.
 */
export const PRECHODY: Record<StavZavodu, { tlacitko: string; popis: string }> = {
  Planovany: { tlacitko: "Vrátit do plánu", popis: "Zpátky mezi nejisté termíny." },
  Potvrzeny: { tlacitko: "Potvrdit termín", popis: "Termín platí. Závod ještě není vypsaný." },
  Vypsany: { tlacitko: "Vypsat závod", popis: "Vypsání a plachetní směrnice jsou venku." },
  Odjety: { tlacitko: "Odjeto", popis: "Závod proběhl. Teprve teď dávají výsledky smysl." },
  Zruseny: { tlacitko: "Zrušit", popis: "Nekonal se. Do poháru se nepočítá vůbec." },
};

/**
 * Nápisy u komunitní akce. Stavy jsou tytéž, ale „Vypsat závod" a „Odjeto"
 * by u setkání lhaly — a „Do poháru se nepočítá" u zrušené akce by
 * naznačovalo, že se jinak počítala.
 */
const PRECHODY_AKCE: Partial<Record<StavZavodu, { tlacitko: string; popis: string }>> = {
  Potvrzeny: { tlacitko: "Potvrdit termín", popis: "Termín platí. Akce ještě není oznámená." },
  Vypsany: { tlacitko: "Oznámit akci", popis: "Akce je oznámená, přijít se dá." },
  Odjety: { tlacitko: "Proběhla", popis: "Akce proběhla." },
  Zruseny: { tlacitko: "Zrušit", popis: "Akce se nekoná." },
};

/** Co přechod udělá — u akce jejími slovy, jinak slovy poháru. */
export const prechod = (na: StavZavodu, druh?: DruhZastavky | null) =>
  (druh === "Akce" && PRECHODY_AKCE[na]) || PRECHODY[na];

/** Stavy v pořadí, jak jdou v čase. Totéž co `Kalendar.Rada` v API. */
const RADA: StavZavodu[] = ["Planovany", "Potvrzeny", "Vypsany", "Odjety"];

/**
 * Nápis na tlačítku podle toho, kam se jde.
 *
 * <b>Krok zpátky se musí jmenovat jinak než krok dopředu.</b> „Vypsat
 * závod" u odjeté regaty by znamenalo, že se vypisuje znovu — přitom se
 * jen opravuje překlep. Že je to návrat, ví jen ten, kdo zná dosavadní
 * stav, takže se to musí rozhodnout tady, ne v tabulce výše.
 */
export function nazevPrechodu(ze: StavZavodu, na: StavZavodu, druh?: DruhZastavky | null) {
  const zpatky = RADA.includes(na) && RADA.includes(ze) && RADA.indexOf(ze) > RADA.indexOf(na);
  if (!zpatky) return prechod(na, druh).tlacitko;

  // Do plánovaného se vrací i ze zrušeného, takže „Vrátit do plánu" stojí
  // rovnou v tabulce výš; sem patří jen ty dva stavy, jejichž nápis se
  // podle směru mění.
  return na === "Potvrzeny" ? "Vrátit na potvrzený termín"
    : na === "Vypsany" ? (druh === "Akce" ? "Vrátit mezi oznámené" : "Vrátit mezi vypsané")
    : prechod(na, druh).tlacitko;
}

/**
 * Je to krok vpřed? Zrušení ani návrat mezi ně nepatří.
 *
 * <b>Podle toho se úkony dělí na dvě místa</b> (konzilium nad revizí webu,
 * 27. 11. 2026, body 1 a 2): krok vpřed stojí na kartě v kalendáři, protože
 * je nejčastější a nemá stát otevírání regaty; kroky zpět a zrušení bydlí
 * v oddílu „Stav regaty" v okně té jedné regaty, kde se nedají splést
 * s vedlejší kartou.
 */
export const jeKrokVpred = (ze: StavZavodu, na: StavZavodu) =>
  RADA.includes(ze) && RADA.includes(na) && RADA.indexOf(na) > RADA.indexOf(ze);

/**
 * Co krok zpět nebo zrušení udělá — <b>věta následku</b>, kterou oddíl
 * „Stav regaty" ukazuje nad tlačítkem (bod 6 téhož závěru: druhým klepnutím
 * je rozbalovač s větou, ne `title`, který se na dotyku neukáže).
 *
 * <b>Každá věta opisuje pravidlo serveru</b>, a proto u ní stojí, odkud je:
 * kdyby se pravidlo změnilo a věta ne, sliboval by web něco jiného, než se
 * stane.
 */
export function nasledekKroku(
  ze: StavZavodu,
  na: StavZavodu,
  druh?: DruhZastavky | null,
  publikovano = true,
): string {
  const akce = druh === "Akce";

  if (na === "Zruseny")
    return akce
      ? "Akce se nekoná. Vrátit se dá jen jako plánovaná a termín se pak potvrzuje znovu."
      : // `Prihlasky.ProcNejdeNaZavod` a `Zapis.ProcNejdeNaZavod`: zrušená
        // regata odmítne přihlášky i zápis. Vrací se jen jako plánovaná
        // (`Kalendar.ProcNejde`, třetí pravidlo).
        "Regata se nekoná a do poháru se nepočítá. Přihlášky i zápis výsledků se zavřou; vrátit se dá jen jako plánovaná a termín se pak potvrzuje znovu.";

  if (na === "Planovany")
    return ze === "Zruseny"
      ? "Vrátí se mezi nejisté termíny. Termín je potřeba znovu potvrdit."
      : "Termín přestane platit a vrátí se mezi nejisté.";

  if (na === "Potvrzeny")
    return akce
      ? "Termín dál platí, ale akce přestane být oznámená."
      : // Táž dvě pravidla: přihlašuje se a zapisuje až od vypsání.
        "Termín dál platí, ale regata přestane být vypsaná: lodě se na ni nepřihlásí a výsledky se nedají zapisovat, dokud ji znovu nevypíšeš.";

  // Odjetá → Vypsaná. Nabízí se jen regatě, ze které se do poháru nic
  // nepočítá (`Kalendar.ProcNejdeZpetZOdjete`); v pořadí do té doby stála
  // jako sloupec stejných bodů za neúčast (`PoradiEndpoints`, jen odjeté).
  // Dva dny jsou lhůta automatu od vrácení (`Uzavirani.Zacatek`).
  // Nezveřejněná regata v pořadí nestojí vůbec (`PoradiEndpoints`, podmínka
  // `Publikovano`), takže u ní se nehne nic.
  if (na === "Vypsany") {
    if (akce) return "Akce bude zase vedená jako oznámená, ne jako proběhlá.";
    const automat = "Má-li dojetou rozjížďku, server ji za dva dny uzavře znovu sám.";
    return publikovano
      ? `Regata vypadne z průběžného pořadí. Body z ní žádné nejsou, ale stojí tam jako sloupec bodů za neúčast a bere lodím škrt — pořadí se tím může pohnout. ${automat}`
      : `Regata bude zase vedená jako vypsaná. V průběžném pořadí nestojí, protože není zveřejněná, takže se v něm nic nepohne. ${automat}`;
  }

  return prechod(na, druh).popis;
}

/**
 * Co udělá skrytí na webu. U odjeté regaty je to zásah do poháru, ne jen do
 * kalendáře: průběžné pořadí bere jen zveřejněné regaty
 * (`PoradiEndpoints`, podmínka `Publikovano`).
 */
export const nasledekSkryti = (stav: StavZavodu, druh?: DruhZastavky | null) =>
  druh === "Akce"
    ? "Zmizí z kalendáře na webu. Stav akce se tím nemění."
    : stav === "Odjety"
      ? "Zmizí z webu i s výsledky. Co se z ní počítá do poháru, z průběžného pořadí vypadne, dokud ji nezveřejníš znovu."
      : "Zmizí z kalendáře na webu. Stav regaty se tím nemění.";

/**
 * Nápis tlačítka, které nese jméno regaty. <b>S podstatným jménem před
 * názvem</b>, protože názvy regat se neskloňují stejně („Jarní vítr",
 * „Izolepa") a „Zrušit Jarní vítr" i „Zrušit Izolepu" by chtěly každé jiný
 * pád; „regatu Jarní vítr" drží názvu první pád vždycky.
 */
export function nazevKrokuSeJmenem(
  ze: StavZavodu,
  na: StavZavodu,
  nazev: string,
  druh?: DruhZastavky | null,
) {
  const co = `${druh === "Akce" ? "akci" : "regatu"} ${nazev}`;
  if (na === "Zruseny") return `Zrušit ${co}`;
  if (na === "Planovany") return `Vrátit ${co} do plánu`;
  if (na === "Potvrzeny") return `Vrátit ${co} na potvrzený termín`;
  if (na === "Vypsany" && !jeKrokVpred(ze, na))
    return `Vrátit ${co} mezi ${druh === "Akce" ? "oznámené" : "vypsané"}`;
  return `${nazevPrechodu(ze, na, druh)} — ${nazev}`;
}
