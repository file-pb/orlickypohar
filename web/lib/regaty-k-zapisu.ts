import type { components } from "./schema";

/**
 * Které regaty dávají v *Co teď* úkol k zápisu výsledků
 * (konzilium nad navigací ročníku, `docs/konzilium/navigace-rocniku/ZAVER.md`,
 * bod 7 a *Rozhodl Filip*, bod 4).
 *
 * <b>Dřív jen první vypsaná regata od dneška</b> (`[0]`): druhá regata
 * téhož víkendu úkol nedostala vůbec a po *Odjeto* zmizel i u první, i když
 * dojezdy dopsané nebyly. Když padl tab *Zápis výsledků*, byl by to jediný
 * ukazatel na rozepsané výsledky — a ten by lhal.
 *
 * Tři skupiny, každá vlastní úkol:
 *
 * 1. <b>jede se</b> — vypsaná regata, jejíž den je dnes nebo už byl
 *    (zapomenuté *Odjeto*, server ji přepne sám až po dvou dnech);
 * 2. <b>čeká na uznání</b> — odjetá regata s rozjížďkami, kterou rozhodčí
 *    ještě neuznal. Bez rozjížďky není co uznat, takže úkol nedává;
 * 3. <b>chystá se</b> — nejbližší vypsaná regata před námi, jen když se
 *    zrovna nic nejede. Regaty do druhého dne po ní patří k ní
 *    (sobota a neděle téhož víkendu).
 *
 * Čistá funkce, ať jde zkoušet bez Next (`testy/regaty-k-zapisu.test.ts`).
 */

type Zastavka = Pick<
  components["schemas"]["ZastavkaVysledkyDto"],
  "zavod" | "datum" | "stav" | "pocetRozjizdek"
>;

export type RegatyKZapisu<Z extends Zastavka> = {
  jede: Z[];
  cekaNaUznani: Z[];
  chystaSe: Z[];
};

/** Datum `d` posunuté o `dny` dní, ve tvaru YYYY-MM-DD. */
function posun(d: string, dny: number): string {
  const t = new Date(`${d}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + dny);
  return t.toISOString().slice(0, 10);
}

/**
 * @param uznane slugy uznaných regat; `null`, když se uznání přečíst nedalo —
 *   pak skupina „čeká na uznání" zůstane prázdná, ať úkol nelže.
 */
export function regatyKZapisu<Z extends Zastavka>(
  zastavky: readonly Z[],
  uznane: ReadonlySet<string> | null,
  dnes: string,
): RegatyKZapisu<Z> {
  const podleData = [...zastavky].sort((a, b) => a.datum.localeCompare(b.datum));

  const jede = podleData.filter((z) => z.stav === "Vypsany" && z.datum <= dnes);

  const cekaNaUznani = uznane
    ? podleData.filter((z) => z.stav === "Odjety" && z.pocetRozjizdek > 0 && !uznane.has(z.zavod))
    : [];

  const budouci = podleData.filter((z) => z.stav === "Vypsany" && z.datum > dnes);
  const prvni = budouci[0];
  const chystaSe =
    jede.length > 0 || !prvni ? [] : budouci.filter((z) => z.datum <= posun(prvni.datum, 1));

  return { jede, cekaNaUznani, chystaSe };
}

/**
 * <b>Tab Regaty po oddílech</b> (Filip, 10. 12. 2026, závěr konzilia nad
 * navigací ročníku, *Rozhodl Filip*, bod 4; postaveno 11. 12. 2026).
 *
 * - <b>aktuální</b> — ta, která se právě jede, jinak nejbližší před námi.
 *   Dvě, jen když se jedou tentýž den nebo víkend (do druhého dne po první,
 *   stejné pravidlo jako `chystaSe` výš). „Právě se jede" je vypsaná regata,
 *   jejíž den začal — i po posledním dni, dokud ji někdo nebo server
 *   nepřepne na odjetou: zapomenuté *Odjeto* pořád znamená rozepsaný den;
 * - <b>minule</b> — poslední odjetá regata, jen ke čtení. Zrušená do
 *   „Minule" nepatří: jak se o víkendu jelo, se u ní nedočteš;
 * - <b>další</b> — ostatní neodjeté a nezrušené, podle data. Patří sem
 *   i plánovaná regata, jejíž termín už minul: nejela se, takže potřebuje
 *   nový termín, a ten bydlí na řádku, ne v zavřeném oddílu;
 * - <b>odjeté a zrušené</b> — zbytek, nejnovější nahoře, bez té z „Minule".
 *
 * Odjetá neuznaná regata nahoře nezůstává — k uznání vede úkol v *Co teď*
 * (`regatyKZapisu`, skupina `cekaNaUznani`).
 */
type RadekRegaty = {
  datum: string;
  datumKonce?: string | null;
  stav: components["schemas"]["StavZavodu"];
};

export type OddilyRegat<Z extends RadekRegaty> = {
  aktualni: Z[];
  minule: Z | null;
  dalsi: Z[];
  odjeteAZrusene: Z[];
};

export function oddilyRegat<Z extends RadekRegaty>(zastavky: readonly Z[], dnes: string): OddilyRegat<Z> {
  const podleData = [...zastavky].sort((a, b) => a.datum.localeCompare(b.datum));
  const neodjete = podleData.filter((z) => z.stav !== "Odjety" && z.stav !== "Zruseny");

  const jede = neodjete.filter((z) => z.stav === "Vypsany" && z.datum <= dnes);
  const pred = neodjete.filter((z) => (z.datumKonce ?? z.datum) >= dnes);
  // Od čeho se počítá víkend: od poslední regaty, která se jede, jinak od
  // nejbližší před námi. Sobota, která se jede, tak vezme nahoru i neděli.
  const od = jede.at(-1)?.datum ?? pred[0]?.datum;
  const aktualni = od
    ? neodjete.filter((z) => jede.includes(z) || (pred.includes(z) && z.datum <= posun(od, 1)))
    : [];

  const minule = [...podleData].reverse().find((z) => z.stav === "Odjety") ?? null;

  return {
    aktualni,
    minule,
    dalsi: neodjete.filter((z) => !aktualni.includes(z)),
    odjeteAZrusene: podleData
      .filter((z) => (z.stav === "Odjety" || z.stav === "Zruseny") && z !== minule)
      .reverse(),
  };
}
