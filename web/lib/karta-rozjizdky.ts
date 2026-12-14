/**
 * <b>Karta rozjížďky v okně regaty, obrázkem</b> (Filip, 7. 12. 2026;
 * maketa `docs/makety/rizeni-rozjizdek.html`).
 *
 * Tři věci na první pohled: <b>kde</b> rozjížďka je (zvýrazněná zastávka
 * na ose), <b>na koho</b> se čeká (ikona v kroužku) a <b>co udělat</b>
 * (tlačítko, jen když je tah na tobě). Tady se z řádku API skládá jen ten
 * obraz; co se smí, rozhoduje server a karta to nečte jinak než z řádku.
 *
 * Čisté funkce bez `@/` importů — testy webu běží na holém nodu.
 */
import type { components } from "./schema";

type S = components["schemas"];
type StavRozjizdky = S["StavRozjizdky"];
type StavVysledku = S["StavVysledku"];

/** Zastávky osy v pořadí, v jakém je rozjížďka projíždí. */
export const ZASTAVKY = ["trat", "start", "cil", "vysledky", "zamek"] as const;
export type Zastavka = (typeof ZASTAVKY)[number];

export const NAZVY_ZASTAVEK: Record<Zastavka, string> = {
  trat: "Trať",
  start: "Start",
  cil: "Cíl",
  vysledky: "Výsledky",
  zamek: "Zámek",
};

/** Na koho se čeká. Barva kroužku i ikona. */
export type Kdo = "ty" | "voda" | "klid" | "hotovo" | "zruseno" | "oprava";

/** Co nabídne jediné tlačítko karty, když je tah na tobě. */
export type Akce = "trat" | "zapsat" | "opravit" | "cil" | null;

export type VstupKarty = {
  stav: StavRozjizdky;
  stavVysledku: StavVysledku;
  pocetVysledku: number;
  maTrat: boolean;
  smiZapisovat: boolean;
  /** Smí přiřadit trať — kdo na kartu vidí, ten dnes i přiřazuje. */
  smiTrat?: boolean;
  duvodRevize?: string | null;
  uznana?: boolean;
  /** Den už skončil („Jedeme do přístavu“ nebo odjetá regata). */
  poPristavu?: boolean;
};

export type ObrazKarty = {
  /** Zastávka, kde rozjížďka stojí; `null`, když je hotovo nebo zrušeno. */
  ted: Zastavka | null;
  /** Jedno slovo pod zvýrazněnou zastávkou. */
  slovo: string | null;
  /** Barva zvýrazněné zastávky. */
  barva: "voda" | "jede" | "oprava" | "klid";
  /** Kolik zastávek zleva je hotových. */
  hotovo: number;
  zrusena: boolean;
  /** Stav, který se nemá stát: zamčené pořadí nad rozjížďkou, která nejela. */
  vada: boolean;
  tah: { kdo: Kdo; nadpis: string; popis: string | null; akce: Akce };
};

/** „1 výsledek", „3 výsledky", „5 výsledků". */
export function mnozne(n: number, jeden: string, dva: string, pet: string): string {
  const slovo = n === 1 ? jeden : n >= 2 && n <= 4 ? dva : pet;
  return `${n} ${slovo}`;
}

export const vysledku = (n: number) => mnozne(n, "výsledek", "výsledky", "výsledků");

const ZAMCENE: StavVysledku[] = ["Schvaleno", "Potvrzeno"];

export function obrazKarty(r: VstupKarty): ObrazKarty {
  const hotovo = (n: number, ted: Zastavka | null, slovo: string | null, barva: ObrazKarty["barva"],
    tah: ObrazKarty["tah"]): ObrazKarty =>
    ({ ted, slovo, barva, hotovo: n, zrusena: false, vada: false, tah });

  if (r.stav === "Zrusena" || r.stavVysledku === "Eliminovano")
    return {
      ted: null, slovo: null, barva: "klid", hotovo: 0, zrusena: true, vada: false,
      tah: { kdo: "zruseno", nadpis: "Nepočítá se", popis: "do závodu ani do poháru", akce: null },
    };

  if (r.uznana)
    return hotovo(5, null, null, "klid",
      { kdo: "hotovo", nadpis: "Uznané", popis: "počítá se do poháru", akce: null });

  // Zamčené pořadí nad rozjížďkou, která nejela. Od 7. 12. 2026 to API
  // nepustí (`Workflow.ProcNejdeNedojeta`), ale starší data to nést můžou.
  if ((r.stav === "Planovana" || r.stav === "Probiha") && ZAMCENE.includes(r.stavVysledku))
    return {
      ...hotovo(r.maTrat ? 1 : 0, "start", r.stav === "Probiha" ? "nedojela" : "nejela", "oprava",
        { kdo: "oprava", nadpis: "Odjeď ji, nebo ji zruš", popis: "výsledky jsou zamčené, ale rozjížďka se nejela", akce: null }),
      vada: true,
    };

  if (r.stav === "Planovana") {
    if (!r.maTrat)
      return hotovo(0, "trat", "chybí", "voda",
        r.smiTrat === false
          ? { kdo: "klid", nadpis: "Čeká na trať", popis: "přiřadí ji pořadatel nebo rozhodčí", akce: null }
          : { kdo: "ty", nadpis: "Vyber trať", popis: "bez ní posádky nevidí, kam jedou", akce: "trat" });
    return hotovo(1, "start", "čeká", "klid",
      { kdo: "klid", nadpis: "Čeká na start", popis: "start řídí rozhodčí v appce", akce: null });
  }

  if (r.stav === "Probiha")
    return hotovo(2, "cil", `${r.pocetVysledku} v cíli`, "jede",
      { kdo: "voda", nadpis: "Lodě dojíždějí", popis: "každou loď na čáře označ na cílové obrazovce",
        akce: r.smiZapisovat ? "cil" : null });

  // Dojetá.
  switch (r.stavVysledku) {
    case "KRevizi":
      return hotovo(3, "vysledky", "v opravě", "oprava",
        r.smiZapisovat
          ? { kdo: "oprava", nadpis: "Oprav zápis", popis: r.duvodRevize ?? null, akce: "opravit" }
          : { kdo: "klid", nadpis: "Čeká na opravu", popis: r.duvodRevize ?? null, akce: null });
    case "Navrzeno":
      if (r.pocetVysledku === 0)
        return hotovo(3, "vysledky", "prázdné", "voda",
          r.smiZapisovat
            ? { kdo: "ty", nadpis: "Přepiš dojezdy z papíru", popis: "nemá zapsanou ani jednu loď", akce: "zapsat" }
            : { kdo: "klid", nadpis: "Čeká na zápis", popis: "nemá zapsanou ani jednu loď", akce: null });
      // Po přístavu (třeba po rozhodnutí protestu) už ji zamkne jen uznání
      // regaty; „Jedeme do přístavu“ by slibovalo úkon, který proběhl (DR13).
      return hotovo(3, "vysledky", "předběžné", "klid",
        r.poPristavu
          ? { kdo: "klid", nadpis: "Čeká na uznání", popis: "zamkne ji uznání regaty dole", akce: null }
          : { kdo: "klid", nadpis: "Zamkne se samo", popis: "„Jedeme do přístavu“ na konci dne", akce: null });
    case "Schvaleno":
      return hotovo(4, "zamek", "zamčené", "klid",
        { kdo: "klid", nadpis: "Čeká na uznání", popis: "zamkne ji uznání regaty dole", akce: null });
    default:
      return hotovo(5, null, null, "klid",
        { kdo: "hotovo", nadpis: "Potvrzené", popis: null, akce: null });
  }
}

/** Popis stavu na dlaždici čísla. */
export const SLOVO_DLAZDICE: Record<StavRozjizdky, string> = {
  Planovana: "ohlášená",
  Probiha: "jede se",
  Dokoncena: "odjetá",
  Zrusena: "zrušená",
};

/**
 * Pořadí tratí jako v editoru bójí (`vyber-trati.tsx`): nejstarší je
 * „Trať 1". API je vydává od nejnovější, proto se otáčí.
 */
export function cislaTrati(idOdNejnovejsi: number[]): Map<number, number> {
  return new Map([...idOdNejnovejsi].reverse().map((id, i) => [id, i + 1]));
}

/** Kde na ose lhůty leží okamžik, 0–100 %. Mimo rozsah se ořízne. */
export function polohaNaOse(od: number, kDo: number, kdy: number): number {
  if (!(kDo > od)) return 100;
  return Math.min(100, Math.max(0, ((kdy - od) / (kDo - od)) * 100));
}
