/**
 * <b>Na tahu jsi ty</b> (DR9 a NA10, Filip 14. 12. 2026): co čeká na toho,
 * kdo se dívá, napříč regatami ročníku. Do 14. 12. to byl tab *Co teď*
 * (`[serie]/page.tsx`, `coTeď()`); tab zmizel a tentýž výpočet čtou tři
 * stupně kaskády:
 *
 * 1. badge na tabu Kalendář (`PruhRocniku`) — součet všech úkonů;
 * 2. řádek regaty a karta „Ročník" v Kalendáři — „na tahu jsi ty: …";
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
import { adresaDetailuLodi } from "./detail-lodi.ts";
import { regatyKZapisu } from "./regaty-k-zapisu.ts";

type S = components["schemas"];
type Zastavka = S["ZastavkaVysledkyDto"];
type Role = S["Role"];

/** Kam v Dni regaty úkon patří. Úkon ročníku krok nemá. */
export type KrokUkolu = "prihlasky" | "rozjizdky" | "vysledky" | "uznani";

export type Ukol = {
  /** Sloveso úkonu do řádku regaty: „vyřídit 3 přihlášky". */
  sloveso: string;
  /** Nadpis úkonu, když stojí sám. */
  nazev: string;
  popis: string;
  kam: string;
  role: Role;
  /** Regata, ke které úkon patří; u ročníku nic. */
  zavod?: string;
  krok?: KrokUkolu;
  /** Jednotlivé věci úkolu ročníku s cestou k nim; u regaty prázdné. */
  veci: { text: string; kam: string }[];
  /** Kolik věcí úkon nese (přihlášek, rozjížděk) — do vět, ne do badge. */
  pocet: number;
  /** Termíny k potvrzení: nese je pás a karty regat, ne karta ročníku (NA13). */
  terminy?: true;
};

/**
 * Pustí server potvrzení termínu tomu, kdo se dívá? Jedno pravidlo pro
 * červené číslo, pás termínů i tlačítko na kartě regaty.
 */
export const smiPotvrditTermin = (z: { stav: S["StavZavodu"]; mozneStavy: readonly S["StavZavodu"][] }) =>
  z.stav === "Planovany" && z.mozneStavy.includes("Potvrzeny");

/** Co výpočet potřebuje; načte to `na-tahu-nacti.ts`. */
export type VstupNaTahu = {
  udelena: Udelena[];
  serie: string;
  zastavky: readonly Zastavka[];
  /** Přihlášky, u kterých server tomu, kdo se dívá, pustí rozhodnutí. */
  cekaji: ReadonlyMap<string, number>;
  /** Slugy uznaných regat; `null`, když se kalendář nepřečetl. */
  uznane: ReadonlySet<string> | null;
  /** Smí ročník zveřejnit a ročník je skrytý. */
  zverejnitRocnik: boolean;
  /** Regaty, u kterých server pustí potvrzení termínu; `text` je jméno s datem. */
  kPotvrzeni: readonly { slug: string; text: string }[];
  /** Lodě čekající do poháru, o kterých v okně regaty rozhodnout nejde. */
  lodeDoPoharu: readonly { lodId: number; lod: string }[];
  /** Lodě v ročníku, o které někdo žádá a rozhodnutí je na tom, kdo se dívá. */
  lodeKPrevzeti: readonly { lodId: number; lod: string }[];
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
      zavod: z.zavod,
      krok: "vysledky",
      veci: [],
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
      zavod: z.zavod,
      krok: "prihlasky",
      veci: [],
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
      zavod: z.zavod,
      krok: "rozjizdky",
      veci: [],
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
          zavod: z.zavod,
        krok: "uznani",
        veci: [],
        pocet: n,
      });
    }

  // 5. Zveřejnit ročník — dokud je skrytý, web neukáže ani zveřejněné regaty.
  const koren = `/sprava/${encodeURIComponent(serie)}`;
  if (v.zverejnitRocnik)
    ukoly.push({
      sloveso: "zveřejnit ročník",
      nazev: "Zveřejnit ročník",
      popis: "Veřejné stránky ho zatím neukazují vůbec.",
      kam: `${koren}#rocnik`,
      role: "Spravce",
      veci: [{ text: "Ročník je skrytý", kam: `${koren}#rocnik` }],
      pocet: 1,
    });

  // 6. Nepotvrzené termíny. Jeden úkon pro celý ročník, ne jeden na regatu:
  //    v lednu by jich badge ukázal osm a nic jiného by v něm nebylo vidět.
  if (v.kPotvrzeni.length > 0) {
    const n = v.kPotvrzeni.length;
    ukoly.push({
      sloveso: n === 1 ? "potvrdit termín" : `potvrdit ${n} ${tvar(n, "termín", "termíny", "termínů")}`,
      nazev: n === 1 ? "Potvrdit termín" : "Potvrdit termíny",
      popis: "Termín potvrdíš na kartě regaty.",
      kam: `${koren}#${encodeURIComponent(v.kPotvrzeni[0].slug)}`,
      role: rozhodci ? "Rozhodci" : "Organizator",
      terminy: true,
      veci: v.kPotvrzeni.map((r) => ({ text: r.text, kam: `${koren}#${encodeURIComponent(r.slug)}` })),
      pocet: n,
    });
  }

  // 7. Lodě, o kterých v okně regaty rozhodnout nejde: čekají do poháru bez
  //    čekající přihlášky na regatu, nebo o ně někdo žádá (NA9, PL6-7).
  for (const [lode, nazev, sloveso] of [
    [v.lodeDoPoharu, "Rozhodnout o lodi do poháru", "do poháru"],
    [v.lodeKPrevzeti, "Rozhodnout o převzetí lodi", "k převzetí"],
  ] as const) {
    if (lode.length === 0) continue;
    const n = lode.length;
    ukoly.push({
      sloveso: `rozhodnout o ${n} ${n === 1 ? "lodi" : "lodích"} ${sloveso}`,
      nazev,
      popis: `${n === 1 ? "Jedna loď čeká" : `${n} ${tvar(n, "loď čeká", "lodě čekají", "lodí čeká")}`} na rozhodnutí.`,
      kam: adresaDetailuLodi(serie, lode[0].lodId),
      role: rozhodci ? "Rozhodci" : "Organizator",
      veci: lode.map((l) => ({ text: l.lod, kam: adresaDetailuLodi(serie, l.lodId) })),
      pocet: n,
    });
  }

  return ukoly;
}

/**
 * Úkoly ročníku mimo regaty, pro kartu „Ročník · na tahu jsi ty" (NA3-3).
 * Termíny v ní nejsou: ukazuje je pás a karty regat (NA13), v červeném čísle
 * zůstávají.
 */
export const ukolyRocniku = (ukoly: readonly Ukol[]) => ukoly.filter((u) => !u.zavod && !u.terminy);

/** Úkony jedné regaty, pro její řádek a pro Den regaty. */
export const ukolyRegaty = (ukoly: readonly Ukol[], zavod: string) => ukoly.filter((u) => u.zavod === zavod);

/** Řádek „na tahu jsi ty: vyřídit 3 přihlášky · uznat výsledky". */
export const vetaNaTahu = (ukoly: readonly Ukol[]) =>
  ukoly.length ? `na tahu jsi ty: ${ukoly.map((u) => u.sloveso).join(" · ")}` : null;
