import type { components } from "./schema";

type Poradi = components["schemas"]["PoradiSerieDto"];
type Zastavka = Poradi["zastavky"][number];
type Lod = Poradi["kategorie"][number]["lode"][number];

/**
 * Popisek a vysvětlivky tabulky pořadí poháru (VY9, ZAVER bod 12): co to
 * je, po které regatě, kdo to vydal a co rozhodlo shodu bodů.
 *
 * Čisté funkce bez `@/` importů, hlídá je `web/testy/hlavicka-poradi.test.ts`.
 */

/** „19. 9. 2026" v Praze. */
function datum(iso: string): string {
  return new Date(iso)
    .toLocaleDateString("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric", year: "numeric" })
    .replace(/\s+/g, " ");
}

/** „Po 7 z 8 regat." Starší API celkový počet nevydává, pak jen „Po 7 regatách." */
export function poKolika(odjetych: number, celkem?: number | null): string {
  if (celkem && celkem >= odjetych) return `Po ${odjetych} z ${celkem} ${celkem === 1 ? "regaty" : "regat"}.`;
  return `Po ${odjetych} ${odjetych === 1 ? "regatě" : "regatách"}.`;
}

/**
 * Kdo a kdy tabulku vydal — podle posledního uznání.
 *
 * <b>Nad regatou v opravě „vydáno" ani jméno rozhodčího nestojí</b>: web
 * by vydával doklad, který rozhodčí nevydal (ZAVER, bod 12).
 */
export function vydano(zastavky: readonly Pick<Zastavka, "uznani">[]): string | null {
  const uznani = zastavky.map((z) => z.uznani);
  const kdy = (u: (typeof uznani)[number]) => (u?.uznano ? u.uznanoV : u?.platiUznaneZ) ?? null;
  const posledni = uznani
    .filter((u) => kdy(u))
    .sort((a, b) => Date.parse(kdy(b)!) - Date.parse(kdy(a)!))[0];
  if (!posledni) return null;
  const den = datum(kdy(posledni)!);
  if (uznani.some((u) => !u?.uznano)) return `Průběžný stav k ${den}`;
  return `Vydáno ${den}${posledni.uznal ? `, rozhodčí ${posledni.uznal}` : ""}`;
}

/** Skupiny lodí se stejnými body po škrtu, v pořadí tabulky. Jen dvě a víc. */
function skupinyShody(lode: readonly Lod[]): Lod[][] {
  const ven: Lod[][] = [];
  for (const l of lode) {
    const posledni = ven[ven.length - 1];
    if (posledni && posledni[0].bodyPoSkrtu === l.bodyPoSkrtu) posledni.push(l);
    else ven.push([l]);
  }
  return ven.filter((s) => s.length > 1);
}

/** Lodě, které dostanou hvězdičku. */
export function lodeSeShodou(lode: readonly Lod[]): Set<string> {
  return new Set(skupinyShody(lode).flat().filter((l, _, vse) => vysvetlena(l, vse)).map((l) => l.lod));
}

// Hvězdička bez věty by nikam nevedla: starší API důvod nevydává.
function vysvetlena(l: Lod, vse: readonly Lod[]): boolean {
  return Boolean(l.shoda) || vse.some((x) => x.shoda?.pred === l.lod);
}

/**
 * Věty pod tabulku, jedna na skupinu shody: „Shoda 11 bodů: ČERVENÉ CAFE
 * před Zephyr, víc 1. míst (2 : 0)."
 *
 * Lodě, které nerozhodlo nic, se vypíšou najednou. Kdo nikam nepřijel, má
 * stejně bodů jako ostatní nepřijivší, a věta pro každou dvojici by
 * tabulku utopila.
 */
export function vetyShody(lode: readonly Lod[], zastavky: readonly Pick<Zastavka, "slug" | "nazev">[]): string[] {
  return skupinyShody(lode).flatMap((skupina) => {
    const casti: string[] = [];
    let abeceda: string[] = [];
    const uzavri = () => {
      if (abeceda.length > 0) casti.push(`${vycet(abeceda)} podle abecedy, pravidla je nerozliší`);
      abeceda = [];
    };
    for (const l of skupina) {
      const s = l.shoda;
      if (!s) continue;
      if (s.duvod === "Abeceda") {
        abeceda = abeceda.length > 0 ? [...abeceda, s.pred] : [l.lod, s.pred];
        continue;
      }
      uzavri();
      const nazev = zastavky.find((z) => z.slug === s.zastavka)?.nazev;
      casti.push(
        s.duvod === "PocetMist"
          ? `${l.lod} před ${s.pred}, víc ${s.misto}. míst (${s.pocet} : ${s.proti})`
          : `${l.lod} před ${s.pred}, rozhodla ${nazev ?? "poslední společná regata"} (${s.misto}. a ${s.proti}. místo)`,
      );
    }
    uzavri();
    return casti.length > 0 ? [`Shoda ${bodu(skupina[0].bodyPoSkrtu)}: ${casti.join("; ")}.`] : [];
  });
}

function vycet(jmena: string[]): string {
  return `${jmena.slice(0, -1).join(", ")} a ${jmena[jmena.length - 1]}`;
}

function bodu(b: number): string {
  const n = Math.abs(b);
  return `${String(b).replace("-", "−")} ${n === 1 ? "bod" : n >= 2 && n <= 4 ? "body" : "bodů"}`;
}
