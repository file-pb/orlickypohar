/**
 * <b>Náhled trati na mapě</b> — malý výřez s bójemi, podle kterého se trať
 * pozná dřív než podle čísla (Filip, 7. 12. 2026: *„asi by to chtělo náhled
 * na mapkách"*; maketa `docs/makety/vyber-trati.html`).
 *
 * Tady je jen geometrie: jaké přiblížení, které dlaždice a kam na plátno
 * padne bod. Kreslí `app/nahled-trati.tsx`. Velká mapka (`app/mapka-trati.tsx`)
 * počítá svůj výřez sama, protože bere šířku jako pevnou a výšku dopočítává;
 * náhled má pevné obě, takže se trať musí vejít na šířku i na výšku.
 *
 * Čistý modul bez `@/` importů — testy webu běží na holém nodu.
 */
import { DLAZDICE, Z_NEJMENE, Z_NEJVIC, doPixelu } from "./mapa.ts";

export type Bod = { sirka: number; delka: number };

export type VyrezNahledu = {
  z: number;
  /** Bod → souřadnice plátna (0…sirka, 0…vyska). */
  naPlatno: (sirka: number, delka: number) => { x: number; y: number };
  dlazdice: { klic: string; cesta: string; x: number; y: number }[];
  metruNaPixel: number;
};

const METRU_NA_STUPEN = 111_320;
/** Pod tohle se výřez nezmenší — jedna bóje by jinak vyplnila celý náhled. */
const NEJMENSI_ROZPETI_M = 300;
/** Kolik vody kolem trati: 1,5 = čtvrtina rozpětí na každé straně. */
const REZERVA = 1.5;

/**
 * Výřez, do kterého se body vejdou na šířku i na výšku. Přiblížení je
 * celé číslo, aby dlaždice zůstaly ostré; zbytek místa je voda kolem.
 */
export function vyrezNahledu(body: Bod[], sirka: number, vyska: number): VyrezNahledu | null {
  if (body.length === 0) return null;
  const s = body.map((b) => b.sirka);
  const d = body.map((b) => b.delka);
  const stredSirka = (Math.min(...s) + Math.max(...s)) / 2;
  const stredDelka = (Math.min(...d) + Math.max(...d)) / 2;
  const kosinus = Math.cos((stredSirka * Math.PI) / 180);

  const naVysku = Math.max((Math.max(...s) - Math.min(...s)) * METRU_NA_STUPEN, NEJMENSI_ROZPETI_M) * REZERVA;
  const naSirku = Math.max((Math.max(...d) - Math.min(...d)) * METRU_NA_STUPEN * kosinus, NEJMENSI_ROZPETI_M) * REZERVA;

  const naPixelPriZ0 = 156_543.03 * kosinus;
  const idealni = Math.min(Math.log2((naPixelPriZ0 * sirka) / naSirku), Math.log2((naPixelPriZ0 * vyska) / naVysku));
  const z = Math.max(Z_NEJMENE, Math.min(Z_NEJVIC, Math.floor(idealni)));

  const stred = doPixelu(stredSirka, stredDelka, z);
  const levo = stred.x - sirka / 2;
  const nahore = stred.y - vyska / 2;
  const naPlatno = (bs: number, bd: number) => {
    const p = doPixelu(bs, bd, z);
    return { x: p.x - levo, y: p.y - nahore };
  };

  const naSvete = 2 ** z;
  const dlazdice: VyrezNahledu["dlazdice"] = [];
  for (let tx = Math.floor(levo / DLAZDICE); tx <= Math.floor((levo + sirka) / DLAZDICE); tx++) {
    for (let ty = Math.floor(nahore / DLAZDICE); ty <= Math.floor((nahore + vyska) / DLAZDICE); ty++) {
      if (tx < 0 || ty < 0 || tx >= naSvete || ty >= naSvete) continue;
      dlazdice.push({ klic: `${z}-${tx}-${ty}`, cesta: `/dlazdice/${z}/${tx}/${ty}`, x: tx * DLAZDICE - levo, y: ty * DLAZDICE - nahore });
    }
  }

  return { z, naPlatno, dlazdice, metruNaPixel: naPixelPriZ0 / naSvete };
}

/**
 * Tratě se stejným předpisem jsou na výběr <b>jedna dlaždice</b>: „Trať 1 =
 * Trať 2". Na vodě je to jedna trať a dvě dlaždice by tvrdily, že se volí
 * mezi dvěma. Trať bez otisku (prázdná, rozestavěná) stojí sama.
 *
 * Za skupinu se posílá <b>volná</b> trať, je-li nějaká: přiřadí se bez kopie.
 * Jinak nejnovější — server z ní udělá kopii (`tratRozjizdceAkce`).
 */
export function skupinyTrati<T extends { id: number; otisk: string | null; jdePriradit: boolean }>(
  trateOdNejnovejsi: T[],
): { za: T; clenove: T[] }[] {
  const skupiny = new Map<string, T[]>();
  for (const t of trateOdNejnovejsi) {
    const klic = t.otisk ?? `bez-${t.id}`;
    skupiny.set(klic, [...(skupiny.get(klic) ?? []), t]);
  }
  return [...skupiny.values()].map((clenove) => ({
    za: clenove.find((t) => t.jdePriradit) ?? clenove[0],
    clenove,
  }));
}
