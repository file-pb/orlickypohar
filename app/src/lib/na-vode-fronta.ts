import {
  OdmitnutoServerem,
  type TrestZaJizdy,
  type UkonPredcasnehoStartu,
  odcinilPredcasnyStart,
  oznacTrestVykonan,
  vezmiPredcasnyStartZpet,
  vezmiTrestZpet,
  vezmiVykonaniZpet,
} from './api';
import { cekajici, hotovo, zahod, zapisPotiz, zarad } from './outbox';

/**
 * <b>Vzít zpět a odčinění jdou frontou</b> (Z5, ZAVER P2). Rozhodčí klepne
 * na lodi, signál zrovna není, a úkon se nesmí ztratit — ani se poslat
 * s časem, kdy telefon chytil síť. Proto `outbox.ts` a čas klepnutí.
 *
 * <b>Vykonání trestu a jeho Vrátit</b> jdou touž frontou (6. 12. 2026:
 * Vykonáno je jedno klepnutí). Bez signálu se neztratí a Vrátit nedojde
 * dřív než vykonání, které vrací.
 *
 * <b>Jeden druh pro všechny úkony</b>: odejdou v tom pořadí, v jakém
 * rozhodčí klepl. Odčinění a jeho vzetí zpět musí dojít v pořadí, jinak by
 * server vzal zpět něco, o čem ještě neví.
 *
 * <b>Trest a OCS samy frontou nejdou</b> — server jim přiděluje číslo, na
 * které se vzetí zpět odkazuje, a bez odpovědi by appka neměla co vzít
 * zpět. Celá fronta úkonů z P2 je samostatný krok.
 */

export const DRUH_NA_VODE = 'na-vode';

export type UkonNaVode =
  | { co: 'trestZpet'; trest: number }
  | { co: 'ocsZpet'; ukon: number }
  | { co: 'odcineni'; prihlaska: number }
  | { co: 'vykonano'; trest: number }
  | { co: 'vykonanoZpet'; trest: number };

type Telo = UkonNaVode & {
  serie: string;
  zavod: string;
  cislo: number;
  /** Chvíle klepnutí, ISO. */
  kdy: string;
};

export type CekajiciNaVode = Telo & { id: number };

const POPIS: Record<UkonNaVode['co'], string> = {
  trestZpet: 'Vzetí trestu zpět',
  ocsZpet: 'Vzetí zpět u předčasného startu',
  odcineni: 'Odčinění předčasného startu',
  vykonano: 'Vykonání trestu',
  vykonanoZpet: 'Vrácení vykonání trestu',
};

const cil = (u: UkonNaVode) =>
  u.co === 'ocsZpet' ? u.ukon : u.co === 'odcineni' ? u.prihlaska : u.trest;

/** Úkony, které se u téhož záznamu smí opakovat — klíč nese i čas. */
const opakovatelny = (u: UkonNaVode) => u.co === 'odcineni' || u.co === 'vykonano' || u.co === 'vykonanoZpet';

/**
 * Zařadí úkon. Vzetí zpět téhož záznamu je jedno — druhé klepnutí nic
 * nepřidá. Odčinění, vykonání a jeho vrácení nesou i čas: po vrácení může
 * loď trest odkroužit znovu.
 */
export function zaradNaVode(
  serie: string,
  zavod: string,
  cislo: number,
  ukon: UkonNaVode,
  kdy: number = Date.now(),
): void {
  const telo: Telo = { ...ukon, serie, zavod, cislo, kdy: new Date(kdy).toISOString() };
  const klic = `${serie}/${zavod}/${cislo}/${ukon.co}/${cil(ukon)}${opakovatelny(ukon) ? `/${kdy}` : ''}`;
  zarad(DRUH_NA_VODE, klic, POPIS[ukon.co], telo);
}

/**
 * Co z téhle regaty ještě neodešlo, v pořadí klepnutí — volitelně jen
 * z jedné rozjížďky. Odesílá se za celou regatu: vzetí zpět z minulé
 * rozjížďky nesmí uvíznout jen proto, že panel už drží další.
 */
export function cekajiciNaVode(serie: string, zavod: string, cislo?: number): CekajiciNaVode[] {
  return cekajici(DRUH_NA_VODE)
    .map((u) => ({ ...(u.telo as Telo), id: u.id }))
    .filter((t) => t.serie === serie && t.zavod === zavod && (cislo === undefined || t.cislo === cislo));
}

export type VysledekOdeslani =
  | { co: 'odeslano'; kolik: number }
  | { co: 'odmitnuto'; kolik: number; proc: string }
  | { co: 'ceka'; kolik: number };

function posli(t: Telo): Promise<unknown> {
  switch (t.co) {
    case 'trestZpet':
      return vezmiTrestZpet(t.serie, t.zavod, t.cislo, t.trest, t.kdy);
    case 'ocsZpet':
      return vezmiPredcasnyStartZpet(t.serie, t.zavod, t.cislo, t.ukon, t.kdy);
    case 'odcineni':
      return odcinilPredcasnyStart(t.serie, t.zavod, t.cislo, t.prihlaska, t.kdy);
    case 'vykonano':
      return oznacTrestVykonan(t.serie, t.zavod, t.cislo, t.trest, t.kdy);
    case 'vykonanoZpet':
      return vezmiVykonaniZpet(t.serie, t.zavod, t.cislo, t.trest, t.kdy);
  }
}

/**
 * Pošle všechno, co čeká, nejstarší první, a zastaví se na prvním, co
 * neprojde — pořadí klepnutí se nesmí přeskočit.
 *
 * <b>Odmítnutí se z fronty vyhazuje</b> a vrací se jeho věta (tatáž dohoda
 * jako u konce dne): server odpověděl pravidlem („Vzít zpět jde jen do
 * konce dne…“), opakování by nepomohlo a rozhodčí to musí vidět. Cokoliv
 * jiného — výpadek, souběh se zápisem z cíle (409) — se zkusí znovu.
 */
export async function posliNaVode(): Promise<VysledekOdeslani> {
  let kolik = 0;
  for (const u of cekajici(DRUH_NA_VODE)) {
    try {
      await posli(u.telo as Telo);
      hotovo(u.id);
      kolik += 1;
    } catch (e) {
      // Konečná je jen věta pravidla (400) a chybějící právo (403); 404
      // při nasazení je okolnost, stejně jako u konce dne.
      if (e instanceof OdmitnutoServerem && (e.stav === 400 || e.stav === 403)) {
        zahod(u.id);
        return { co: 'odmitnuto', kolik, proc: e.duvod ?? 'Server úkon odmítl.' };
      }
      zapisPotiz(u.id, 'Zatím se nepodařilo odeslat — není signál.', false);
      return { co: 'ceka', kolik };
    }
  }
  return { co: 'odeslano', kolik };
}

/** Předčasný start v pruhu: co u lodi teď platí. */
export type OcsVPruhu = {
  /** Řádek úkonu na serveru; `null`, dokud odčinění čeká ve frontě. */
  ukon: number | null;
  prihlaskaId: number;
  lod: string;
  stav: 'ocs' | 'odcinila';
  kdyV: string;
  /** Poslední klepnutí u téhle lodi ještě neodešlo. */
  ceka: boolean;
};

/**
 * <b>Předčasné starty pro pruh</b>, po lodích. Platí poslední úkon, který
 * není vzatý zpět — OCS, nebo odčinění. Co čeká ve frontě, se započítá
 * hned, jako by prošlo (vzetí zpět jako čas, odčinění jako řádek na konci);
 * <c>ceka</c> to řekne.
 */
export function predcasneDoPruhu(
  ukony: UkonPredcasnehoStartu[],
  ceka: CekajiciNaVode[],
): OcsVPruhu[] {
  type Radek = { ukon: number | null; prihlaskaId: number; lod: string; druh: string; kdyV: string; vzato: boolean; ceka: boolean };
  const vzate = new Set(ceka.flatMap((c) => (c.co === 'ocsZpet' ? [c.ukon] : [])));
  const radky: Radek[] = ukony.map((u) => ({
    ukon: u.id, prihlaskaId: u.prihlaskaId, lod: u.lod, druh: u.druh, kdyV: u.kdyV,
    vzato: Boolean(u.vzatoZpetV) || vzate.has(u.id), ceka: !u.vzatoZpetV && vzate.has(u.id),
  }));
  for (const c of ceka) {
    if (c.co !== 'odcineni') continue;
    const lod = ukony.find((u) => u.prihlaskaId === c.prihlaska)?.lod ?? '';
    radky.push({ ukon: null, prihlaskaId: c.prihlaska, lod, druh: 'Odcineni', kdyV: c.kdy, vzato: false, ceka: true });
  }

  const lode = new Map<number, OcsVPruhu>();
  const ceklo = new Set<number>();
  for (const r of radky) {
    if (r.ceka) ceklo.add(r.prihlaskaId);
    // Vzatý zpět úkon nic neplatí: u lodi zůstane, co platilo před ním.
    if (r.vzato) continue;
    lode.set(r.prihlaskaId, {
      ukon: r.ukon, prihlaskaId: r.prihlaskaId, lod: r.lod,
      stav: r.druh === 'Ocs' ? 'ocs' : 'odcinila', kdyV: r.kdyV, ceka: false,
    });
  }
  return [...lode.values()].map((l) => ({ ...l, ceka: ceklo.has(l.prihlaskaId) }));
}

/**
 * Tresty pro pruh: vzaté zpět pryč, i ty, jejichž vzetí zpět čeká ve frontě.
 * Vykonání a Vrátit, které čekají, se započítají hned — platí poslední
 * klepnutí u trestu, jako by prošlo.
 */
export function trestyDoPruhu(
  tresty: TrestZaJizdy[] | undefined,
  ceka: CekajiciNaVode[],
): TrestZaJizdy[] | undefined {
  if (!tresty) return undefined;
  const vzate = new Set(ceka.flatMap((c) => (c.co === 'trestZpet' ? [c.trest] : [])));
  const vykonani = new Map<number, string | null>();
  for (const c of ceka) {
    if (c.co === 'vykonano') vykonani.set(c.trest, c.kdy);
    else if (c.co === 'vykonanoZpet') vykonani.set(c.trest, null);
  }
  return tresty
    .filter((x) => !x.vzatoZpetV && !vzate.has(x.id))
    .map((x) => (vykonani.has(x.id) ? { ...x, vykonanoV: vykonani.get(x.id) ?? null } : x));
}
