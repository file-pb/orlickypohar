/**
 * <b>Na tahu jsi ty</b> (DR9 a NA10, Filip 14. 12. 2026): co čeká na toho,
 * kdo se dívá, napříč regatami ročníku. Do 14. 12. to byl tab *Co teď*
 * (`[serie]/page.tsx`, `coTeď()`); tab zmizel a tentýž výpočet čtou tři
 * stupně kaskády:
 *
 * 1. badge na tabu ročníku (`PruhRocniku`) — součet;
 * 2. řádek regaty v tabu Regaty — počet a „na tahu jsi ty: …";
 * 3. Den regaty — štítek u kroku, kde úkon čeká (`krok`).
 *
 * <b>Jeden výpočet, tři místa</b> (DR9-6): když se stupně počítají zvlášť,
 * začnou si odporovat. Proto je tohle čistá funkce nad daty, která stránky
 * už čtou, a načtení dat leží zvlášť v `na-tahu-nacti.ts`.
 *
 * <b>Jen to, co smíš</b> (DR9-5): úkon se započítá tomu, koho server
 * k úkonu pustí. U přihlášek rozhoduje `mozneStavy` z API (DR14), ne role
 * odhadem; dřív se „Vyřídit přihlášky" ukazovalo i tam, kde server tlačítko
 * nepustil. Informace bez úkonu („chystá se", „čeká na uznání" pro
 * pořadatele) se nepočítají: badge, který nevede k úkonu, je falešný
 * poplach.
 *
 * Čisté funkce bez `@/` importů za běhu — testy webu běží na holém nodu.
 */
import type { components } from "./schema";
import { smi, type Udelena } from "./co-smim.ts";
import { regatyKZapisu } from "./regaty-k-zapisu.ts";

type S = components["schemas"];
type Zastavka = S["ZastavkaVysledkyDto"];
type Role = S["Role"];

/** Kam v ročníku úkon patří: tab, a u regaty krok Dne regaty. */
export type TabUkolu = "regaty" | "lode";
export type KrokUkolu = "prihlasky" | "rozjizdky" | "vysledky" | "uznani";

export type Ukol = {
  /** Sloveso úkonu do řádku regaty: „vyřídit 3 přihlášky". */
  sloveso: string;
  /** Nadpis úkonu, když stojí sám. */
  nazev: string;
  popis: string;
  kam: string;
  role: Role;
  tab: TabUkolu;
  /** Regata, ke které úkon patří; u ročníku nic. */
  zavod?: string;
  krok?: KrokUkolu;
  /** Kolik věcí úkon nese (přihlášek, rozjížděk) — do vět, ne do badge. */
  pocet: number;
};

/** Co výpočet potřebuje; načte to `na-tahu-nacti.ts`. */
export type VstupNaTahu = {
  udelena: Udelena[];
  serie: string;
  zastavky: readonly Zastavka[];
  /** Přihlášky, u kterých server tomu, kdo se dívá, pustí rozhodnutí. */
  cekaji: ReadonlyMap<string, number>;
  /** Slugy uznaných regat; `null`, když se kalendář nepřečetl. */
  uznane: ReadonlySet<string> | null;
  /** Lodě čekající na schválení do poháru; `null` = nesmí nebo nečteno. */
  lodeDoPoharu: number | null;
  /** Dnešek `YYYY-MM-DD`. */
  dnes: string;
};

const tvar = (n: number, jedna: string, dve: string, pet: string) =>
  n === 1 ? jedna : n >= 2 && n <= 4 ? dve : pet;

export function ukolyNaTahu(v: VstupNaTahu): Ukol[] {
  const { udelena, serie, zastavky, cekaji, uznane, dnes } = v;
  const kam = (zavod: string, cesta = "/vysledky") =>
    `/sprava/${encodeURIComponent(serie)}${cesta}/${encodeURIComponent(zavod)}`;
  // Jedna čekající rozjížďka: rovnou do ní (Filip, 20. 10. 2026).
  const kRozjizdkam = (zavod: string, cisla: readonly number[]) =>
    cisla.length === 1 ? `${kam(zavod)}/${cisla[0]}` : kam(zavod);
  const poradatel = (zavod: string) => smi(udelena, { role: "Organizator", serie, zavod });
  const rozhodci = smi(udelena, { role: "Rozhodci", serie });

  const ukoly: Ukol[] = [];

  // 1. Vrácené výsledky: rozhodčí napsal důvod, opravit je má pořadatel.
  for (const z of zastavky.filter((z) => z.kRevizi.length > 0 && poradatel(z.zavod))) {
    const n = z.kRevizi.length;
    ukoly.push({
      sloveso: n === 1 ? "opravit vrácenou rozjížďku" : `opravit ${n} vrácené rozjížďky`,
      nazev: `Opravit vrácené výsledky — ${z.nazev}`,
      popis:
        n === 1
          ? `${z.kRevizi[0]}. rozjížďka. Rozhodčí napsal, co je špatně.`
          : `${n} rozjížďky k revizi. Rozhodčí napsal, co je špatně.`,
      kam: kRozjizdkam(z.zavod, z.kRevizi),
      role: "Organizator",
      tab: "regaty",
      zavod: z.zavod,
      krok: "vysledky",
      pocet: n,
    });
  }

  // 2. Přihlášky na regatu, o kterých smí rozhodnout ten, kdo se dívá.
  for (const z of zastavky) {
    const n = cekaji.get(z.zavod) ?? 0;
    if (n === 0) continue;
    ukoly.push({
      sloveso: `vyřídit ${n} ${tvar(n, "přihlášku", "přihlášky", "přihlášek")}`,
      nazev: `Vyřídit přihlášky — ${z.nazev}`,
      popis:
        n === 1
          ? "Jedna přihláška čeká na vyřízení."
          : `${n} ${tvar(n, "přihláška čeká", "přihlášky čekají", "přihlášek čeká")} na vyřízení.`,
      kam: kam(z.zavod, "/prihlasky"),
      role: poradatel(z.zavod) ? "Organizator" : "Rozhodci",
      tab: "regaty",
      zavod: z.zavod,
      krok: "prihlasky",
      pocet: n,
    });
  }

  // 3. Dnes se jede: zápis z cíle je jediná práce, kde zdržení znamená
  //    ztracený výsledek. Jen v den regaty — dopředu to úkon není.
  const { jede } = regatyKZapisu(zastavky, uznane, dnes);
  for (const z of jede.filter((z) => z.datum <= dnes && poradatel(z.zavod))) {
    ukoly.push({
      sloveso: "zapsat dojezdy",
      nazev: `Zapsat dojezdy — ${z.nazev}`,
      popis: z.datum === dnes ? "Dnes. Start a klepání v cíli." : "Regata ještě není odjetá.",
      kam: kam(z.zavod),
      role: "Organizator",
      tab: "regaty",
      zavod: z.zavod,
      krok: "rozjizdky",
      pocet: 1,
    });
  }

  // 4. Otevřený zápis, který zamkne až uznání regaty — práce rozhodčího.
  if (rozhodci)
    for (const z of zastavky.filter((z) => z.kPodpisu.length > 0)) {
      const n = z.kPodpisu.length;
      ukoly.push({
        sloveso: "uznat výsledky",
        nazev: `Uznat výsledky — ${z.nazev}`,
        popis:
          n === 1
            ? `${z.kPodpisu[0]}. rozjížďka má otevřený zápis. Zamkne ho uznání regaty.`
            : `${n} z ${z.pocetRozjizdek} rozjížděk mají otevřený zápis. Zamkne ho uznání regaty.`,
        kam: kRozjizdkam(z.zavod, z.kPodpisu),
        role: "Rozhodci",
        tab: "regaty",
        zavod: z.zavod,
        krok: "uznani",
        pocet: n,
      });
    }

  // 5. Lodě do poháru — úkon ročníku, ne regaty.
  if (v.lodeDoPoharu && v.lodeDoPoharu > 0) {
    const n = v.lodeDoPoharu;
    ukoly.push({
      sloveso: `schválit ${n} ${tvar(n, "loď", "lodě", "lodí")} do poháru`,
      nazev: "Schválit lodě do poháru",
      popis: `${n === 1 ? "Jedna loď čeká" : `${n} ${tvar(n, "loď čeká", "lodě čekají", "lodí čeká")}`} na schválení.`,
      kam: `/sprava/${encodeURIComponent(serie)}/prihlasky`,
      role: rozhodci ? "Rozhodci" : "Organizator",
      tab: "lode",
      pocet: n,
    });
  }

  return ukoly;
}

/** Badge tabu: kolik úkonů čeká (ne kolik věcí v nich). */
export function odznakyTabu(ukoly: readonly Ukol[]): Record<TabUkolu, number> {
  return {
    regaty: ukoly.filter((u) => u.tab === "regaty").length,
    lode: ukoly.filter((u) => u.tab === "lode").length,
  };
}

/** Úkony jedné regaty, pro její řádek a pro Den regaty. */
export const ukolyRegaty = (ukoly: readonly Ukol[], zavod: string) => ukoly.filter((u) => u.zavod === zavod);

/** Řádek „na tahu jsi ty: vyřídit 3 přihlášky · uznat výsledky". */
export const vetaNaTahu = (ukoly: readonly Ukol[]) =>
  ukoly.length ? `na tahu jsi ty: ${ukoly.map((u) => u.sloveso).join(" · ")}` : null;
