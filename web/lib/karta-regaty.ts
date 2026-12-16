/**
 * <b>Karta regaty v Kalendáři ročníku, obrázkem</b> (NA13, Filip 16. 12.
 * 2026; zadání `docs/srovnani/kalendar-karty/SROVNANI.md`). Stejný jazyk
 * jako karta rozjížďky (`karta-rozjizdky.ts`): dlaždice, osa, na koho se
 * čeká a jediné tlačítko.
 *
 * <b>Co čeká na toho, kdo se dívá, se tu nepočítá.</b> Přijde hotové
 * z `na-tahu.ts` (týž výpočet jako červené číslo na tabu) a kroky stavu
 * z `mozneStavy`, tedy od serveru.
 *
 * Čisté funkce bez `@/` importů — testy webu běží na holém nodu.
 */
import type { components } from "./schema";
import type { Kdo } from "./karta-rozjizdky.ts";
import { smiPotvrditTermin, type Ukol } from "./na-tahu.ts";

type StavZavodu = components["schemas"]["StavZavodu"];

export const ZASTAVKY_REGATY = ["termin", "vypsani", "prihlasky", "zavod", "uznani"] as const;
export type ZastavkaRegaty = (typeof ZASTAVKY_REGATY)[number];

export const NAZVY_ZASTAVEK_REGATY: Record<ZastavkaRegaty, string> = {
  termin: "Termín",
  vypsani: "Vypsání",
  prihlasky: "Přihlášky",
  zavod: "Závod",
  uznani: "Uznání",
};

export type VstupKartyRegaty = {
  stav: StavZavodu;
  datum: string;
  datumKonce?: string | null;
  mozneStavy: readonly StavZavodu[];
  vysledkyUznanoV?: string | null;
  poradatelUznava?: boolean;
  /** Z přehledu výsledků; `undefined`, když se nepřečetl. */
  pocetRozjizdek?: number;
  kRevizi?: number;
  /** Úkony téhle regaty z `na-tahu.ts`. */
  ukoly: readonly Ukol[];
  /** Má ten, kdo se dívá, v okně regaty co dělat? */
  maOkno: boolean;
  jsemRozhodci: boolean;
  dnes: string;
};

export type DruhDlazdice = "plan" | "platny" | "jede" | "odjeta" | "zrus";

export type TlacitkoRegaty =
  | { druh: "potvrdit"; text: string }
  | { druh: "okno"; text: string }
  | { druh: "vypsani"; text: string }
  | { druh: "ukol"; text: string; kam: string };

export type ObrazRegaty = {
  dlazdice: DruhDlazdice;
  ted: ZastavkaRegaty | null;
  slovo: string | null;
  barva: "voda" | "jede" | "oprava" | "klid";
  hotovo: number;
  zrusena: boolean;
  tah: { kdo: Kdo; nadpis: string; popis: string | null };
  tlacitko: TlacitkoRegaty | null;
  /** Úkony, které tlačítko nenese. */
  dalsi: Ukol[];
};

const rozjizdek = (n: number) => `${n} ${n === 1 ? "rozjížďka" : n >= 2 && n <= 4 ? "rozjížďky" : "rozjížděk"}`;
const velke = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function obrazRegaty(v: VstupKartyRegaty): ObrazRegaty {
  const ukoly = [...v.ukoly];
  const klid = (nadpis: string, popis: string | null) => ({ kdo: "klid" as const, nadpis, popis });
  const zUkolu = (u: Ukol): TlacitkoRegaty => ({ druh: "ukol", text: velke(u.sloveso), kam: u.kam });
  const karta = (o: Partial<ObrazRegaty> & Pick<ObrazRegaty, "dlazdice" | "tah">): ObrazRegaty => ({
    ted: null, slovo: null, barva: "klid", hotovo: 0, zrusena: false, tlacitko: null, dalsi: ukoly, ...o,
  });

  if (v.stav === "Zruseny")
    return karta({
      dlazdice: "zrus", zrusena: true,
      tah: { kdo: "zruseno", nadpis: "Nekonala se", popis: "do poháru se nepočítá" },
    });

  if (v.vysledkyUznanoV)
    return karta({
      dlazdice: "odjeta", hotovo: 5,
      tah: { kdo: "hotovo", nadpis: "Uznané", popis: "počítá se do poháru" },
    });

  if (v.stav === "Planovany") {
    const smim = smiPotvrditTermin(v);
    return karta({
      dlazdice: "plan", ted: "termin", slovo: "nepotvrzený", barva: smim ? "voda" : "klid",
      tah: smim
        ? { kdo: "ty", nadpis: "Potvrď termín", popis: "pak jde regata vypsat" }
        : klid("Čeká na potvrzení", "termín potvrdí rozhodčí"),
      tlacitko: smim ? { druh: "potvrdit", text: "Potvrdit termín" } : null,
    });
  }

  if (v.stav === "Potvrzeny") {
    const smim = v.mozneStavy.includes("Vypsany");
    return karta({
      dlazdice: "platny", ted: "vypsani", slovo: "chybí", barva: smim ? "voda" : "klid", hotovo: 1,
      tah: smim
        ? { kdo: "ty", nadpis: "Vypiš závod", popis: "pak se můžou hlásit lodě" }
        : klid("Čeká na vypsání", "vypíše ji pořadatel"),
      tlacitko: smim ? { druh: "vypsani", text: "Vypsat závod" } : null,
    });
  }

  if (v.stav === "Vypsany" && v.datum > v.dnes) {
    const [prvni, ...zbytek] = ukoly;
    const prihlasky = ukoly.find((u) => u.krok === "prihlasky");
    return karta({
      dlazdice: "platny", ted: "prihlasky", hotovo: 2,
      slovo: prihlasky ? `${prihlasky.pocet} ${prihlasky.pocet >= 2 && prihlasky.pocet <= 4 ? "čekají" : "čeká"}` : null,
      barva: prvni ? "voda" : "klid",
      tah: prvni
        ? { kdo: "ty", nadpis: velke(prvni.sloveso), popis: prvni.popis }
        : klid("Hlásí se lodě", "nic nečeká na tebe"),
      tlacitko: prvni ? zUkolu(prvni) : null,
      dalsi: zbytek,
    });
  }

  if (v.stav === "Vypsany") {
    const poDni = (v.datumKonce ?? v.datum) < v.dnes;
    return karta({
      dlazdice: "jede", ted: "zavod", hotovo: 3, barva: "jede",
      slovo: v.pocetRozjizdek ? rozjizdek(v.pocetRozjizdek) : null,
      tah: poDni
        ? { kdo: "voda", nadpis: "Den není ukončený", popis: "regata ještě není odjetá" }
        : { kdo: "voda", nadpis: "Dnes se jede", popis: "dojezdy se zapisují v cíli" },
      tlacitko: v.maOkno ? { druh: "okno", text: "Otevřít regatu" } : null,
    });
  }

  // Odjetá, neuznaná.
  const odjeta = { dlazdice: "odjeta" as const, ted: "uznani" as const, hotovo: 4 };
  const [prvni, ...zbytek] = ukoly;
  if (prvni) {
    const oprava = prvni.krok === "vysledky";
    return karta({
      ...odjeta, dalsi: zbytek, slovo: oprava ? "v opravě" : "chybí", barva: oprava ? "oprava" : "voda",
      tah: { kdo: oprava ? "oprava" : "ty", nadpis: velke(prvni.sloveso), popis: prvni.popis },
      tlacitko: zUkolu(prvni),
    });
  }
  if (v.kRevizi)
    return karta({ ...odjeta, slovo: "v opravě", tah: klid("Čeká na opravu", "vrácené výsledky opraví pořadatel") });
  if (v.pocetRozjizdek === 0)
    return karta({ ...odjeta, tah: klid("Bez rozjížděk", "není co uznat") });
  return karta({
    ...odjeta, slovo: "chybí",
    tah: klid(
      "Čeká na uznání",
      v.jsemRozhodci ? "uznáš ji v okně regaty" : v.poradatelUznava ? "uzná ji rozhodčí nebo pořadatel" : "uzná ji rozhodčí",
    ),
  });
}

const MESICE = ["leden", "únor", "březen", "duben", "květen", "červen", "červenec", "srpen", "září", "říjen", "listopad", "prosinec"];
const DNY = ["neděle", "pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota"];
const DNY_KRATCE = ["ne", "po", "út", "st", "čt", "pá", "so"];

/** Dlaždice s datem: „červen / 26 / sobota", „červenec / 9.–10. / pá–so". */
export function dlazdiceData(od: string, konec?: string | null): { mesic: string; den: string; tyden: string; rozsah: boolean } {
  const a = new Date(`${od}T12:00:00Z`);
  const mesic = MESICE[a.getUTCMonth()];
  if (!konec || konec === od)
    return { mesic, den: String(a.getUTCDate()), tyden: DNY[a.getUTCDay()], rozsah: false };
  const b = new Date(`${konec}T12:00:00Z`);
  return {
    mesic,
    den: `${a.getUTCDate()}.–${b.getUTCDate()}.`,
    tyden: `${DNY_KRATCE[a.getUTCDay()]}–${DNY_KRATCE[b.getUTCDay()]}`,
    rozsah: true,
  };
}

/** Pás „Termíny · potvrzeno N z M". `null`, když na toho, kdo se dívá, žádný nečeká. */
export function pasTerminu(
  regaty: readonly { stav: StavZavodu; mozneStavy: readonly StavZavodu[] }[],
): { potvrzeno: number; celkem: number; ceka: number } | null {
  const ceka = regaty.filter(smiPotvrditTermin).length;
  if (ceka === 0) return null;
  const platne = regaty.filter((z) => z.stav !== "Zruseny");
  return { potvrzeno: platne.filter((z) => z.stav !== "Planovany").length, celkem: platne.length, ceka };
}
