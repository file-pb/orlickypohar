/**
 * Lodě na vodě — stav pole z jednoho snímku (konzilium Lodě živě,
 * `docs/konzilium/lode-zive/ZAVER.md`, body 2, 3, 5, 6, 8 a 9).
 *
 * Čistá funkce, aby šla vyzkoušet bez prohlížeče: snímek dovnitř, obraz
 * ven. Obrazovka ji volá při každé obnově i při každém tiku hodin, takže
 * stáří roste, i když se snímek nemění.
 *
 * <b>Jediný výstražný stav</b> (bod 2): loď se dnes hlásila, teď mlčí
 * a nemá zapsaný dojezd. Všechno ostatní je klidné, i když to vyžaduje
 * úkol na břehu — habituace na planý poplach je horší než tichá obrazovka.
 *
 * <b>Kód neodškrtává</b>: DNF, RET a spol. znamenají „mimo závod", ne
 * „v bezpečí". A „v cíli" je jen ze zapsaného dojezdu, nikdy z GPS.
 */

export type Uroven = "vystraha" | "pozor" | "mimo" | "ok" | "nezname";

/** Druh lodičky: tvar nese úroveň (bod 3). */
export type Tvar = "v" | "poz" | "ok" | "cil" | "mimo" | "nez";

export type VstupLodi = {
  lodId: number;
  lod: string;
  cisloPlachty: string | null;
  kategorie: string | null;
  sirka: number | null;
  delka: number | null;
  casGps: string | null;
  stav: "Cerstva" | "Starne" | "Nedostupna";
};

export type KlicVstup = { id: number; jmeno: string | null; sleduje: boolean; odebran: boolean };

export type VstupPole = {
  /** Odhad „teď" na serveru: hodiny zařízení posunuté o odchylku z posledního úspěchu. */
  ted: number;
  oknoBezi: boolean;
  lode: readonly VstupLodi[];
  /** Klíče po lodích; `null` = nepodařilo se načíst (neznámo, ne „bez telefonu"). */
  klice: ReadonlyMap<number, readonly KlicVstup[]> | null;
  /**
   * Dojezdy běžící (nebo poslední dnešní) rozjížďky podle jména lodi;
   * `null` = nepodařilo se načíst, `undefined` = dnes žádná nejela.
   */
  dojezdy?: { cislo: number; lode: ReadonlyMap<string, { dojel: boolean; kod: string | null }> } | null;
  /** Dvě nepovedené obnovy za sebou: stav je neznámo, zelená ani červená se nekreslí. */
  stare: boolean;
  /** Poloha vůči trati, slovy — dodává obrazovka (zná trať). */
  kde?: (l: VstupLodi) => string | null;
};

export type LodPole = {
  lodId: number;
  lod: string;
  cisloPlachty: string | null;
  kategorie: string | null;
  uroven: Uroven;
  tvar: Tvar;
  /** „přestala se hlásit", „telefon mlčí 3 min", „bez telefonu"… */
  slovo: string;
  /** Skupina do pásu počtů — `slovo` bez čísla. */
  skupina: string;
  /** „naposled u 3, před 7 min" — jen u lodí, na které se čeká. */
  kde: string | null;
  /** Stáří poslední polohy v ms, nebo `null`. */
  stari: number | null;
  /** Čeká se na ni: jde do fronty. */
  ceka: boolean;
};

export type Pole = {
  lode: LodPole[];
  verdikt: string;
  /** Verdikt je výstraha (červeně). */
  vystraha: boolean;
  pocty: { skupina: string; tvar: Tvar; pocet: number }[];
  fronta: LodPole[];
};

const MIN = 60_000;
const DLOUHO_MS = 2 * MIN;
const PORADI_UROVNE: Record<Uroven, number> = { vystraha: 0, pozor: 1, mimo: 2, ok: 3, nezname: 4 };

/** „1 loď", „2 lodě", „5 lodí" — jedna funkce s tvary 1 / 2–4 / 5+ (4-jazyk). */
export function tvar(n: number, jedna: string, dve: string, pet: string): string {
  return n === 1 ? jedna : n >= 2 && n <= 4 ? dve : pet;
}

export function predJakDlouho(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `před ${s} s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `před ${m} min` : `před ${Math.floor(m / 60)} h ${m % 60} min`;
}

function jednaLod(l: VstupLodi, v: VstupPole): LodPole {
  const stari = l.casGps === null ? null : Math.max(0, v.ted - Date.parse(l.casGps));
  const zaklad = { lodId: l.lodId, lod: l.lod, cisloPlachty: l.cisloPlachty, kategorie: l.kategorie, stari };
  const s = (uroven: Uroven, tvar: Tvar, slovo: string, skupina = slovo, ceka = false, kde: string | null = null): LodPole => ({
    ...zaklad,
    uroven,
    tvar,
    slovo,
    skupina,
    ceka,
    kde,
  });

  if (v.stare) return s("nezname", "nez", "neznámo");

  const dojezd = v.dojezdy?.lode.get(l.lod);
  if (dojezd?.kod) return s("mimo", "mimo", `mimo závod · ${dojezd.kod}`, "mimo závod");
  if (dojezd?.dojel) return s("ok", "cil", "v cíli");

  const klice = v.klice?.get(l.lodId);
  if (klice) {
    const zive = klice.filter((k) => !k.odebran);
    // Loď, která polohu poslala, telefon má — seznam klíčů může jen zaostávat.
    if (zive.length === 0 && l.sirka === null)
      return s("mimo", "mimo", "bez telefonu", "bez telefonu", true, "spáruje kapitán v Mých lodích");
    if (zive.length > 0 && zive.every((k) => !k.sleduje)) return s("mimo", "mimo", "telefon odepnutý");
  }

  const kde = () => {
    const misto = v.kde?.(l);
    const kdy = stari === null ? "" : predJakDlouho(stari);
    return misto ? `naposled ${misto}, ${kdy}` : `naposled ${kdy}`;
  };

  if (l.sirka === null || stari === null) return s("mimo", "mimo", "zatím nic", "zatím nic", v.oknoBezi);
  // Bod 2: v okně už polohu poslala a teď mlčí. Mimo okno mlčí všichni.
  if (v.oknoBezi && l.stav === "Nedostupna") return s("vystraha", "v", "přestala se hlásit", "přestala se hlásit", true, kde());
  if (v.oknoBezi && (l.stav === "Starne" || stari > DLOUHO_MS))
    return s("pozor", "poz", `telefon mlčí ${Math.max(2, Math.floor(stari / MIN))} min`, "telefon mlčí", true, kde());
  if (!v.oknoBezi) return s("mimo", "mimo", "den neběží", "den neběží");
  return s("ok", "ok", "hlásí se");
}

export function stavPole(v: VstupPole): Pole {
  const lode = v.lode
    .map((l) => jednaLod(l, v))
    .sort((a, b) => PORADI_UROVNE[a.uroven] - PORADI_UROVNE[b.uroven] || a.lod.localeCompare(b.lod, "cs"));

  const pocty: Pole["pocty"] = [];
  for (const l of lode) {
    const p = pocty.find((x) => x.skupina === l.skupina);
    if (p) p.pocet++;
    else pocty.push({ skupina: l.skupina, tvar: l.tvar, pocet: 1 });
  }
  // V pásu nejdřív výstraha, pak hlásí se — tak, jak se čte verdikt.
  const vahaPoctu = (t: Tvar) => ({ v: 0, ok: 1, poz: 2, cil: 3, mimo: 4, nez: 5 })[t];
  pocty.sort((a, b) => vahaPoctu(a.tvar) - vahaPoctu(b.tvar));

  const vystrazne = lode.filter((l) => l.uroven === "vystraha");
  const n = lode.length;
  const verdikt = v.stare
    ? "Stav se nedaří obnovit."
    : !v.oknoBezi
      ? "Den neběží — telefony posílají polohu až po otevření dne."
      : vystrazne.length > 0
        ? `${vystrazne.length} ${tvar(vystrazne.length, "loď se přestala hlásit", "lodě se přestaly hlásit", "lodí se přestalo hlásit")}: ${vystrazne.map((l) => l.lod).join(", ")}.`
        : n === 0
          ? "Na regatě zatím není žádná loď."
          : lode.every((l) => l.uroven === "ok" || l.skupina === "mimo závod")
            ? `${n === 1 ? "Hlásí se" : "Hlásí se všech"} ${n} ${tvar(n, "loď", "lodě", "lodí")}.`
            : `Hlásí se ${lode.filter((l) => l.uroven === "ok").length} z ${n} ${tvar(n, "lodi", "lodí", "lodí")}.`;

  return {
    lode,
    verdikt,
    vystraha: !v.stare && vystrazne.length > 0,
    pocty,
    fronta: v.stare ? [] : lode.filter((l) => l.ceka),
  };
}

/**
 * Věta před uzavřením dne (bod 12): počítá výstražné i mlčící, říká
 * „podle telefonů", nikdy „všichni jsou v přístavu".
 */
export function vetaUzavreni(p: Pole): string {
  // Za výpadku nevíme nic — „0 lodí na vodě" by byl výrok vyrobený z chyby spojení.
  if (p.lode.length > 0 && p.lode.every((l) => l.uroven === "nezname"))
    return "Stav lodí se teď nedaří obnovit — nevíme, kdo je ještě na vodě. Po uzavření je přestaneš vidět.";
  const venku = p.lode.filter((l) => l.uroven === "vystraha" || l.uroven === "pozor" || l.uroven === "ok" && l.tvar === "ok");
  if (venku.length === 0) return "Podle telefonů je na vodě 0 lodí. Po uzavření se přestane zaznamenávat.";
  const jmena = venku
    .slice(0, 5)
    .map((l) => (l.uroven === "vystraha" ? `${l.lod} (přestala se hlásit)` : l.lod))
    .join(", ");
  const navic = venku.length > 5 ? ` a další ${venku.length - 5}` : "";
  return `Podle telefonů ${tvar(venku.length, "je", "jsou", "je")} na vodě ještě ${venku.length} ${tvar(venku.length, "loď", "lodě", "lodí")}: ${jmena}${navic}. Po uzavření je přestaneš vidět.`;
}

/** Prvek trati, jak ho zná mapa — stačí pořadí, jméno, typ a uzel. */
export type PrvekTrati = { poradi: number; nazev: string; typ: string; sirka: number; delka: number };

type Bod = { sirka: number; delka: number };

/**
 * Kde loď je vůči trati, slovy (bod 6): „u 3", „mezi 2 a 3", „u startu",
 * jinak „1,2 km JZ od startu". <b>S desetinnou čárkou</b>, ne tečkou.
 * Bez trati se nic nevymýšlí. Měření dodává volající (geodézie žije
 * v `lib/stavba-prvku.ts`), aby se tahle funkce dala zkoušet bez prohlížeče.
 */
export function kdeVuciTrati(
  znacky: readonly PrvekTrati[],
  m: { vzdalenostM: (a: Bod, b: Bod) => number; smer: (z: Bod, k: Bod) => string },
) {
  const jmeno = (z: PrvekTrati) => (z.typ === "Start" ? "startu" : z.typ === "Cil" ? "cíle" : z.nazev);
  // „mezi" chce sedmý pád: mezi startem a 2, mezi 3 a cílem.
  const sedmy = (z: PrvekTrati) => (z.typ === "Start" ? "startem" : z.typ === "Cil" ? "cílem" : z.nazev);
  return (l: Pick<VstupLodi, "sirka" | "delka">): string | null => {
    if (l.sirka === null || l.delka === null || znacky.length === 0) return null;
    const bod = { sirka: l.sirka, delka: l.delka };
    const [a, b] = znacky.map((z) => ({ z, m: m.vzdalenostM(z, bod) })).sort((x, y) => x.m - y.m);
    if (a.m < 150) return `u ${jmeno(a.z)}`;
    // „Mezi" jen když loď opravdu leží mezi nimi: oklika přes ni je nejvýš
    // o třetinu delší než spojnice. Loď za startem není „mezi startem a 2".
    if (
      b &&
      Math.abs(a.z.poradi - b.z.poradi) === 1 &&
      a.m + b.m <= 1.3 * m.vzdalenostM(a.z, b.z)
    ) {
      const [x, y] = a.z.poradi < b.z.poradi ? [a.z, b.z] : [b.z, a.z];
      return `mezi ${sedmy(x)} a ${sedmy(y)}`;
    }
    const kolik =
      a.m < 1000
        ? `${Math.round(a.m / 10) * 10} m`
        : `${(a.m / 1000).toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} km`;
    return `${kolik} ${m.smer(a.z, bod)} od ${jmeno(a.z)}`;
  };
}
