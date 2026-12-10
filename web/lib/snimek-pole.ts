import { nactiZavod } from "@/lib/api";
import { nactiPolohy, type SnimekPoloh } from "@/lib/polohy";
import { nactiKliceRegaty, type KliceLodi } from "@/lib/tracker";
import { nactiRozjizdky, nactiZapis } from "@/lib/vysledky";

/**
 * Snímek obrazovky Lodě na vodě: polohy + telefony + dojezdy (konzilium
 * Lodě živě, bod 9). Skládá ho webová `/snimek` i první vykreslení stránky,
 * aby to byla jedna pravda. Podrobně v `snimek/route.ts`.
 */
export type DojezdySnimku = {
  cislo: number;
  /** Kolik lodí má zapsaný dojezd nebo kód. */
  zapsano: number;
  lode: { lod: string; dojel: boolean; kod: string | null }[];
};

export type SnimekPole = SnimekPoloh & {
  klice: KliceLodi[] | null;
  /** `null` = nepodařilo se načíst; chybí = dnes žádná rozjížďka neodstartovala. */
  dojezdy?: DojezdySnimku | null;
  /**
   * Baterie telefonů po lodích (jméno lodi → procenta v pořadí vydání),
   * ze stejného snímku a se stejným stářím (bod 9). `null` = nepodařilo se načíst.
   */
  baterie?: Record<string, (number | null)[]> | null;
};

async function dojezdy(serie: string, zavod: string): Promise<DojezdySnimku | null | undefined> {
  const prehled = await nactiRozjizdky(serie, zavod).catch(() => ({ stav: "vypadek" as const, data: undefined }));
  if (prehled.stav !== "ok" || !prehled.data) return null;
  // Běžící rozjížďka, jinak poslední s odstartovaným časem.
  const s = prehled.data.rozjizdky.filter((r) => r.startV);
  const r = s.find((x) => x.stav === "Probiha") ?? s.sort((a, b) => Date.parse(b.startV!) - Date.parse(a.startV!))[0];
  if (!r) return undefined;
  const zapis = await nactiZapis(serie, zavod, r.cislo).catch(() => ({ stav: "vypadek" as const, data: undefined }));
  if (zapis.stav !== "ok" || !zapis.data) return null;
  const lode = zapis.data.lode.map((l) => ({
    lod: l.lod,
    dojel: l.poradiVCili !== null || !!l.dojezdV,
    kod: l.kod ?? null,
  }));
  return { cislo: r.cislo, zapsano: lode.filter((l) => l.dojel || l.kod).length, lode };
}

export async function nactiSnimekPole(serie: string, zavod: string): Promise<SnimekPole | null> {
  const [snimek, klice, d, detail] = await Promise.all([
    nactiPolohy(serie, zavod),
    nactiKliceRegaty(serie, zavod).catch(() => ({ data: undefined })),
    dojezdy(serie, zavod),
    nactiZavod(serie, zavod, true).catch(() => null),
  ]);
  if (!snimek) return null;
  // Veřejná účast id lodi nenese, páruje se podle jména jako na tabuli.
  const baterie = detail
    ? Object.fromEntries((detail.lode ?? []).map((u) => [u.lod, u.baterie ?? []]))
    : null;
  return { ...snimek, klice: klice.data ?? null, baterie, ...(d === undefined ? {} : { dojezdy: d }) };
}
