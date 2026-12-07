/**
 * Jak přehled flotily čte řádky z API, aby z něj šlo poznat, co dělat.
 *
 * Revize 7. 12. 2026 (Filip: *„Flotila mi vlastně nic moc neříká"*). Dřív
 * stránka ukazovala tři tabulky podle druhu identity, verzi jako kus GUID
 * a každý mrtvý zápis k upozorněním stejně nahlas jako živý telefon.
 * Stav dál počítá jen API — tady se nic nepřepočítává, jen třídí a pojmenovává
 * podle toho, **co s tím udělat**.
 *
 * Bez importů s aliasem `@/`: testy webu běží v holém Node.
 */

export type StavVerze = "aktualni" | "stary-balicek" | "stara-aktualizace" | "nouzove" | "bez-hlaseni";

export type RadekCteni = {
  stav: StavVerze;
  hlasenoV: string | null;
  aktualizace: string | null;
  ceka: string | null;
  posledniAktualizace: string | null;
  spusteni: "vestavena" | "stazena" | "nouzova" | null;
};

export type PublikaceCteni = {
  platforma: string;
  kanal: string;
  aktualizace: string;
  commit: string | null;
  publikovanoV: string;
};

/** Kolik dní bez hlášení ještě znamená „telefon žije". Sezóna má regatu zhruba po dvou týdnech. */
export const AKTIVNI_DNI = 30;

export const jeAktivni = (r: Pick<RadekCteni, "hlasenoV">, ted: number) =>
  r.hlasenoV !== null && ted - Date.parse(r.hlasenoV) <= AKTIVNI_DNI * 24 * 3600 * 1000;

/** Stažená poslední aktualizace, která čeká na příští start: spraví se sama. */
export const cekaNaRestart = (r: RadekCteni) => r.ceka !== null && r.ceka === r.posledniAktualizace;

/** Co řádek znamená, slovy toho, co s tím. Pořadí je pořadí závažnosti. */
export type Verdikt = "rozbite" | "obchod" | "pozadu" | "restart" | "aktualni";

export function verdikt(r: RadekCteni): Verdikt | null {
  switch (r.stav) {
    case "nouzove":
      return "rozbite";
    case "stary-balicek":
      return "obchod";
    case "stara-aktualizace":
      return cekaNaRestart(r) ? "restart" : "pozadu";
    case "aktualni":
      return "aktualni";
    default:
      return null;
  }
}

export const VERDIKTY: Record<Verdikt, { stitek: string; veta: (n: number) => string; trida: string }> = {
  rozbite: {
    stitek: "spadla — běží nouzově",
    veta: (n) => `${n}× appka spadla a běží nouzový kód`,
    trida: "nouzove",
  },
  obchod: {
    stitek: "potřebuje obchod",
    veta: (n) => `${n}× starý balíček, po síti se nesrovná`,
    trida: "stary-balicek",
  },
  pozadu: {
    stitek: "pozadu, srovná se sám",
    veta: (n) => `${n}× o aktualizaci pozadu, stáhne si ji sám`,
    trida: "stara-aktualizace",
  },
  restart: {
    stitek: "čeká na restart",
    veta: (n) => `${n}× má novou verzi staženou, čeká na restart`,
    trida: "stara-aktualizace",
  },
  aktualni: { stitek: "aktuální", veta: (n) => `${n}× aktuální`, trida: "aktualni" },
};

const PORADI: Verdikt[] = ["rozbite", "obchod", "pozadu", "restart", "aktualni"];

/**
 * Jedna věta nahoru: dá se klidně spát? Počítá **záznamy**, ne telefony —
 * jeden telefon může mít klíč k účtu i zápis k upozorněním a API je zatím
 * neumí spárovat. Proto „záznam", ne „telefon".
 */
export type Uroven = "klid" | "pozor" | "poplach";

export function veta(radky: RadekCteni[], ted: number): { klid: boolean; uroven: Uroven; text: string } {
  const aktivni = radky.filter((r) => jeAktivni(r, ted));
  if (aktivni.length === 0)
    return { klid: true, uroven: "klid", text: `Za posledních ${AKTIVNI_DNI} dní se neozval žádný telefon s hlášením verze.` };

  const pocty = new Map<Verdikt, number>();
  for (const r of aktivni) {
    const v = verdikt(r);
    if (v) pocty.set(v, (pocty.get(v) ?? 0) + 1);
  }
  const spatne = PORADI.filter((v) => v !== "aktualni" && v !== "restart" && pocty.get(v));
  if (spatne.length === 0) {
    const restart = pocty.get("restart") ?? 0;
    return {
      klid: true,
      uroven: "klid",
      text:
        restart === 0
          ? `Všechno, co se za ${AKTIVNI_DNI} dní ozvalo (${aktivni.length}), jede na tom, co je venku.`
          : `Všechno je v pořádku: ${aktivni.length - restart} aktuálních, ${restart} má novou verzi staženou a čeká na restart.`,
    };
  }
  // Pozadu se srovná samo při dalším spuštění; poplach je jen to, co samo ne.
  const poplach = pocty.get("rozbite") || pocty.get("obchod");
  return {
    klid: false,
    uroven: poplach ? "poplach" : "pozor",
    text: PORADI.filter((v) => pocty.get(v))
      .map((v) => VERDIKTY[v].veta(pocty.get(v)!))
      .join(" · "),
  };
}

/**
 * Na čem řádek jede, lidsky: aktualizace podle data a commitu z publikací,
 * vestavěný kód podle balíčku. Neznámý identifikátor zůstane nakrátko —
 * publikace, o které API neví, je sama o sobě zpráva.
 */
export function jedeNa(
  r: RadekCteni,
  publikace: PublikaceCteni[],
): { text: string; commit: string | null; datum: string | null } {
  if (r.spusteni === "vestavena") return { text: "kód z balíčku", commit: null, datum: null };
  if (!r.aktualizace) return { text: "—", commit: null, datum: null };
  const p = publikace.find((x) => x.aktualizace === r.aktualizace);
  if (!p) return { text: `neznámá aktualizace ${r.aktualizace.slice(0, 8)}`, commit: null, datum: null };
  return { text: "aktualizace", commit: p.commit, datum: p.publikovanoV };
}

/** Nejnovější publikace v každém kanálu a platformě — „co je venku". */
export function venku(publikace: PublikaceCteni[]): PublikaceCteni[] {
  const nejnovejsi = new Map<string, PublikaceCteni>();
  for (const p of publikace) {
    const k = `${p.platforma}/${p.kanal}`;
    const byl = nejnovejsi.get(k);
    if (!byl || Date.parse(p.publikovanoV) > Date.parse(byl.publikovanoV)) nejnovejsi.set(k, p);
  }
  // Produkce napřed — na ní jedou lidé; ostatní kanály jsou zkoušky.
  const klic = (p: PublikaceCteni) => `${p.platforma}/${p.kanal === "production" ? "" : p.kanal}`;
  return [...nejnovejsi.values()].sort((a, b) => klic(a).localeCompare(klic(b)));
}
