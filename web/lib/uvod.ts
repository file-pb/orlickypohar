/**
 * <b>Věta o stavu ročníku a jedno tlačítko na úvodu webu</b> (NA7, Filip
 * 14. 12. 2026). Fázi roku počítá `vyzvaKPrihlasce`, tady je jen to, co se
 * v ní řekne a kam vede tlačítko. Čistá funkce, ať jde vyzkoušet každá fáze
 * bez prohlížeče (`testy/uvod.test.ts`).
 */
import { jedeDoopravdy } from "./konec-dne.ts";
import { vyzvaKPrihlasce } from "./vyzva.ts";

export type RegataUvodu = {
  slug: string;
  nazev: string;
  datum: string;
  datumKonce?: string | null;
  stav: string;
};

export type RozjizdkaUvodu = {
  cislo: number;
  stav: string;
  startV?: string | null;
  orientacniStartV?: string | null;
};

export type Uvod = {
  /** Kousky věty za sebou; s `kam` jsou odkaz. */
  veta: { text: string; kam?: string }[];
  tlacitko: { text: string; kam: string };
  /** Drobná věta pod tlačítkem. */
  pod?: string;
};

/** Místo prázdného pořadí před první regatou (NA11, pravidlo 8). */
export const PORADI_ZACNE = "Pořadí začne po první regatě.";

/** Ročník má regaty a žádná z nich zatím není odjetá. */
export const jesteSeNejelo = (zavody: readonly { stav: string }[]) =>
  zavody.length > 0 && !zavody.some((z) => z.stav === "Odjety");

/** Regata poháru, která se jede dnes. Podle ní úvod ví, které rozjížďky číst. */
export function dnesniRegata<Z extends RegataUvodu>(zavody: readonly Z[], dnes: string): Z | null {
  return (
    zavody.find((z) => z.stav !== "Zruseny" && z.datum <= dnes && dnes <= (z.datumKonce ?? z.datum)) ?? null
  );
}

export function uvodRocniku(v: {
  slug: string;
  rok: number;
  zavody: readonly RegataUvodu[];
  /** Vedoucí loď každé kategorie z pořadí ročníku (NA7-6). */
  vedouci: readonly string[];
  /** Rozjížďky dnešní regaty; prázdné, když se nejede nebo je API nevydalo. */
  rozjizdky: readonly RozjizdkaUvodu[];
  /** Dnešek v Praze, `RRRR-MM-DD`. */
  dnes: string;
  ted: number;
  /** „19. září“ — formát dat drží `app/datum.ts`. */
  denAMesic: (iso: string) => string;
}): Uvod {
  const { slug, rok, dnes, denAMesic } = v;
  const serie = `/serie/${slug}`;
  const zavody = v.zavody.filter((z) => z.stav !== "Zruseny").sort((a, b) => a.datum.localeCompare(b.datum));
  const faze = vyzvaKPrihlasce([...v.zavody], dnes);

  if (faze === "skoncil")
    return {
      veta: [{ text: `Ročník ${rok} je uzavřený`, kam: serie }],
      tlacitko: { text: "Výsledky ročníku", kam: `${serie}/poradi` },
      pod: `Přihlášky do poháru ${rok + 1} se otevřou, až bude vypsaný.`,
    };

  const dnesni = dnesniRegata(zavody, dnes);
  if (faze === "den-regaty" && dnesni) {
    const regata = `${serie}/zavody/${dnesni.slug}`;
    const kde = kdeJeDen(v.rozjizdky, v.ted);
    const sloveso = dnesni.stav === "Odjety" ? "Dnes se jela" : "Dnes se jede";
    return {
      veta: [{ text: `${sloveso} ${dnesni.nazev}${kde ? `, ${kde}` : ""}`, kam: regata }],
      tlacitko: { text: "Sledovat regatu", kam: `${regata}/tabule` },
    };
  }

  if (faze === "vyrazna" || faze === "pred-vypsanim") {
    // Přihlašuje se na vypsanou regatu (PL14). Dokud žádná není, věta ani
    // tlačítko neslibují přihlášky, které kalendář ještě nemá.
    const otevrene = faze === "vyrazna";
    const prihlasky = otevrene ? "přihlášky otevřené" : "přihlášky se otevřou s vypsáním";
    const prvni = zavody[0];
    return {
      veta: [
        {
          text: prvni
            ? `Ročník ${rok}: první regata ${denAMesic(prvni.datum)}, ${prihlasky}`
            : `Ročník ${rok} se chystá, ${prihlasky}`,
          kam: serie,
        },
      ],
      tlacitko: { text: otevrene ? "Přihlásit loď" : `Kalendář ${rok}`, kam: `${serie}#kalendar` },
    };
  }

  // Mezi regatami.
  const odjeto = zavody.filter((z) => z.stav === "Odjety").length;
  const dalsi = zavody.find((z) => z.stav !== "Odjety" && z.datum > dnes);
  const veta: Uvod["veta"] = [];
  if (odjeto > 0 && v.vedouci.length > 0)
    veta.push({
      text: `Po ${odjeto} ${odjeto === 1 ? "regatě" : "regatách"} ${v.vedouci.length === 1 ? "vede" : "vedou"} ${vyjmenuj(v.vedouci)}`,
      kam: `${serie}/poradi`,
    });
  else veta.push({ text: `Odjeto ${odjeto} z ${zavody.length} regat`, kam: serie });
  if (dalsi)
    veta.push({
      text: `další ${dalsi.nazev} ${denAMesic(dalsi.datum)}`,
      kam: `${serie}/zavody/${dalsi.slug}`,
    });
  return { veta, tlacitko: { text: "Pořadí poháru", kam: `${serie}/poradi` } };
}

/**
 * Kde je závodní den: „2. rozjížďka“, když jede, „po 2. rozjížďce“ mezi
 * nimi, „start v 10:30“ před první. `null`, když se to z dat neví — věta
 * pak řekne jen regatu.
 */
function kdeJeDen(rozjizdky: readonly RozjizdkaUvodu[], ted: number): string | null {
  const podleCisla = [...rozjizdky].sort((a, b) => a.cislo - b.cislo);
  const jede = podleCisla.filter((r) => jedeDoopravdy(r, ted)).at(-1);
  if (jede) return `${jede.cislo}. rozjížďka`;
  const odjeta = podleCisla.filter((r) => r.stav === "Dokoncena").at(-1);
  if (odjeta) return `po ${odjeta.cislo}. rozjížďce`;
  const prvni = podleCisla.find((r) => r.stav === "Planovana");
  const start = Date.parse(prvni?.startV ?? prvni?.orientacniStartV ?? "");
  // Prošlý čas se nepíše: start se odložil a web neví na kdy.
  if (!Number.isFinite(start) || start < ted) return null;
  return `start v ${new Intl.DateTimeFormat("cs-CZ", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Europe/Prague",
  }).format(start)}`;
}

/** „A, B a C“. */
function vyjmenuj(jmena: readonly string[]): string {
  if (jmena.length < 2) return jmena.join("");
  return `${jmena.slice(0, -1).join(", ")} a ${jmena.at(-1)}`;
}
