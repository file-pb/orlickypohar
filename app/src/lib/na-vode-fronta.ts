import {
  OdmitnutoServerem,
  type TrestZaJizdy,
  type UkonPredcasnehoStartu,
  odcinilPredcasnyStart,
  oznacTrestVykonan,
  vezmiPredcasnyStartZpet,
  ulozTrest,
  vezmiTrestZpet,
  vezmiVykonaniZpet,
  zapisPredcasnyStart,
  zapisPresCaru,
  navrhniNaStartu,
  rozhodniNavrhy,
  type NavrhStartu,
} from './api';
import { cekajici, hotovo, prirad, prirazeno, zahod, zapisPotiz, zarad } from './outbox';
import { novyKlic } from './stavba/fronta';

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
 * <b>Trest a OCS jdou frontou taky</b> (8. 12. 2026, ZAVER P2). Server jim
 * přiděluje číslo, na které se vzetí zpět odkazuje, a to v chvíli klepnutí
 * ještě není. Proto nesou <b>klíč z telefonu</b>: pozdější úkon se odkazuje
 * klíčem a před odesláním se klíč přeloží na číslo, které server mezitím
 * vrátil (`prirazene` v outboxu). Server týž klíč podruhé nezdvojí, takže
 * opakované odeslání po zapadlé odpovědi trest neuloží dvakrát.
 *
 * <b>Návrhy pomocníka a velitelovo rozhodnutí o nich</b> (ST10) jdou touž
 * frontou: pomocník stojí na druhém konci čáry, signál tam bývá nejhorší,
 * a návrh, který dojde večer, je k ničemu.
 */

export const DRUH_NA_VODE = 'na-vode';

/**
 * Odkaz na trest nebo OCS: číslo od serveru, nebo klíč z telefonu, dokud
 * úkon neodešel.
 */
export type Odkaz = number | string;

export type UkonNaVode =
  | { co: 'trest'; klic: string; prihlaska: number; lod: string; druh: 'Otacka360' | 'Otacka720' }
  | { co: 'ocs'; klic: string; prihlaska: number; lod: string }
  | { co: 'presCaru'; klic: string; prihlaska: number; lod: string }
  | { co: 'trestZpet'; trest: Odkaz }
  | { co: 'ocsZpet'; ukon: Odkaz }
  | { co: 'odcineni'; prihlaska: number }
  | { co: 'vykonano'; trest: Odkaz }
  | { co: 'vykonanoZpet'; trest: Odkaz }
  /** Pomocník navrhuje (ST10-2): řádek jeho snímku, ne OCS ani trest. */
  | { co: 'navrh'; klic: string; prihlaska: number; lod: string; druh: 'PresCaru' | 'Dotek'; prvek?: string | null }
  /** Velitel bere návrh pomocníka (ST10-3), nebo si nechá svůj. Klíč návrhu. */
  | { co: 'beruPomocnika'; navrh: string }
  | { co: 'beruSvuj'; navrh: string };

type Telo = UkonNaVode & {
  serie: string;
  zavod: string;
  cislo: number;
  /** Chvíle klepnutí, ISO. */
  kdy: string;
};

export type CekajiciNaVode = Telo & { id: number };

const POPIS: Record<UkonNaVode['co'], string> = {
  trest: 'Trest',
  ocs: 'Předčasný start (OCS)',
  presCaru: 'Přes čáru před startem',
  trestZpet: 'Vzetí trestu zpět',
  ocsZpet: 'Vzetí zpět u předčasného startu',
  odcineni: 'Odčinění předčasného startu',
  vykonano: 'Vykonání trestu',
  vykonanoZpet: 'Vrácení vykonání trestu',
  navrh: 'Návrh ze startu',
  beruPomocnika: 'Převzetí návrhu pomocníka',
  beruSvuj: 'Návrh pomocníka nevzat',
};

const cil = (u: UkonNaVode): Odkaz =>
  u.co === 'trest' || u.co === 'ocs' || u.co === 'presCaru' || u.co === 'navrh'
    ? u.klic
    : u.co === 'beruPomocnika' || u.co === 'beruSvuj'
    ? u.navrh
    : u.co === 'ocsZpet' ? u.ukon : u.co === 'odcineni' ? u.prihlaska : u.trest;

/** Nový klíč pro trest nebo OCS, který jde frontou. */
export const klicUkonu = novyKlic;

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

/** Odkaz na úkon, který server ještě nezná — jeho založení neprošlo. */
class BezCisla extends Error {}

/** Klíč z telefonu → číslo od serveru. Číslo projde, jak je. */
function cislo(o: Odkaz): number {
  if (typeof o === 'number') return o;
  const id = prirazeno(o);
  if (id === null) throw new BezCisla(o);
  return id;
}

/**
 * Zapamatuje číslo z odpovědi. Server starší než 8. 12. 2026 na trest
 * odpovídal bez těla: pak úkon zůstane ve frontě a zkusí se znovu, až
 * nový server naběhne (klíč ho nezdvojí).
 */
function priradOdpoved(klic: string, v: { id?: number } | null | undefined): unknown {
  if (typeof v?.id !== 'number') throw new Error('Server nevrátil číslo úkonu.');
  prirad(klic, v.id);
  return v;
}

/**
 * OCS nebo přes čáru, které server odmítl jako nepovolené (403): pošle se
 * jako návrh pod týmž klíčem. Velitel ho uvidí a rozhodne (ST10).
 */
function jakoNavrh(t: Telo & { klic: string; prihlaska: number }, druh: 'PresCaru'): Promise<NavrhStartu> {
  return navrhniNaStartu(t.serie, t.zavod, t.cislo, t.prihlaska, druh, t.kdy, t.klic);
}

async function posli(t: Telo): Promise<unknown> {
  switch (t.co) {
    case 'trest': {
      const v = await ulozTrest(t.serie, t.zavod, t.cislo, t.prihlaska, t.druh, t.kdy, t.klic);
      return priradOdpoved(t.klic, v);
    }
    case 'ocs': {
      try {
        const v = await zapisPredcasnyStart(t.serie, t.zavod, t.cislo, t.prihlaska, t.kdy, t.klic);
        return priradOdpoved(t.klic, v);
      } catch (e) {
        if (e instanceof OdmitnutoServerem && e.stav === 403) return jakoNavrh(t, 'PresCaru');
        throw e;
      }
    }
    case 'presCaru': {
      try {
        const v = await zapisPresCaru(t.serie, t.zavod, t.cislo, t.prihlaska, t.kdy, t.klic);
        return priradOdpoved(t.klic, v);
      } catch (e) {
        // Pomocník OCS ani přes čáru zapsat nesmí (403). Dřív se úkon
        // zahodil a jeho klepnutí zmizelo; teď jde jako návrh (ST10-2).
        if (e instanceof OdmitnutoServerem && e.stav === 403) return jakoNavrh(t, 'PresCaru');
        throw e;
      }
    }
    case 'navrh':
      return navrhniNaStartu(t.serie, t.zavod, t.cislo, t.prihlaska, t.druh, t.kdy, t.klic, t.prvek);
    case 'beruPomocnika':
      return rozhodniNavrhy(t.serie, t.zavod, t.cislo, 'prevzit', [t.navrh]);
    case 'beruSvuj':
      return rozhodniNavrhy(t.serie, t.zavod, t.cislo, 'nechat', [t.navrh]);
    case 'trestZpet':
      return vezmiTrestZpet(t.serie, t.zavod, t.cislo, cislo(t.trest), t.kdy);
    case 'ocsZpet':
      return vezmiPredcasnyStartZpet(t.serie, t.zavod, t.cislo, cislo(t.ukon), t.kdy);
    case 'odcineni':
      return odcinilPredcasnyStart(t.serie, t.zavod, t.cislo, t.prihlaska, t.kdy);
    case 'vykonano':
      return oznacTrestVykonan(t.serie, t.zavod, t.cislo, cislo(t.trest), t.kdy);
    case 'vykonanoZpet':
      return vezmiVykonaniZpet(t.serie, t.zavod, t.cislo, cislo(t.trest), t.kdy);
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
      // Úkon u trestu nebo OCS, jehož založení server odmítl: není k čemu
      // ho poslat. Odmítnutí rozhodčí už viděl u založení.
      if (e instanceof BezCisla) {
        zahod(u.id);
        continue;
      }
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
  /**
   * Odkaz na úkon OCS pro <i>Vzít zpět</i>: číslo od serveru, klíč, dokud
   * OCS čeká ve frontě, `null` u odčinění, které ještě neodešlo.
   */
  ukon: Odkaz | null;
  prihlaskaId: number;
  lod: string;
  /**
   * `presCaru` — přes čáru před startem, hrozí OCS (ST9); `vratilaSe` —
   * odčinění, které platí nad přes čáru, ne nad OCS.
   */
  stav: 'ocs' | 'odcinila' | 'presCaru' | 'vratilaSe';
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
  /**
   * Začátek dnešní procedury (ms) — přes čáru zapsané dřív patří k proceduře,
   * která se odložila nebo odvolala, a neplatí (ST9-5, táž mez jako server).
   */
  odProcedury?: number,
): OcsVPruhu[] {
  type Radek = { ukon: Odkaz | null; prihlaskaId: number; lod: string; druh: string; kdyV: string; vzato: boolean; ceka: boolean };
  const vzate = new Set<Odkaz>(ceka.flatMap((c) => (c.co === 'ocsZpet' ? [c.ukon] : [])));
  const jeVzaty = (id: number, klic?: string | null) => vzate.has(id) || (klic != null && vzate.has(klic));
  const naServeru = new Set(ukony.flatMap((u) => (u.klic ? [u.klic] : [])));
  const radky: Radek[] = ukony.map((u) => ({
    ukon: u.id, prihlaskaId: u.prihlaskaId, lod: u.lod, druh: u.druh, kdyV: u.kdyV,
    vzato: Boolean(u.vzatoZpetV) || jeVzaty(u.id, u.klic),
    ceka: !u.vzatoZpetV && jeVzaty(u.id, u.klic),
  }));
  for (const c of ceka) {
    if (c.co === 'ocs' || c.co === 'presCaru') {
      // Odešel, jen odpověď zapadla: server ho už má, podruhé se neukáže.
      if (naServeru.has(c.klic)) continue;
      radky.push({
        ukon: c.klic, prihlaskaId: c.prihlaska, lod: c.lod,
        druh: c.co === 'ocs' ? 'Ocs' : 'PresCaru', kdyV: c.kdy,
        vzato: vzate.has(c.klic), ceka: true,
      });
      continue;
    }
    if (c.co !== 'odcineni') continue;
    const lod = radky.find((u) => u.prihlaskaId === c.prihlaska)?.lod ?? '';
    radky.push({ ukon: null, prihlaskaId: c.prihlaska, lod, druh: 'Odcineni', kdyV: c.kdy, vzato: false, ceka: true });
  }

  const lode = new Map<number, OcsVPruhu>();
  const ceklo = new Set<number>();
  for (const r of radky) {
    if (r.ceka) ceklo.add(r.prihlaskaId);
    // Vzatý zpět úkon nic neplatí: u lodi zůstane, co platilo před ním.
    if (r.vzato) continue;
    // Přes čáru z dřívější procedury (odklad, odvolání) už neplatí (ST9-5).
    if (r.druh === 'PresCaru' && odProcedury !== undefined && Date.parse(r.kdyV) < odProcedury) {
      lode.delete(r.prihlaskaId);
      continue;
    }
    const predtim = lode.get(r.prihlaskaId)?.stav;
    lode.set(r.prihlaskaId, {
      ukon: r.ukon, prihlaskaId: r.prihlaskaId, lod: r.lod,
      stav:
        r.druh === 'Ocs' ? 'ocs'
        : r.druh === 'PresCaru' ? 'presCaru'
        : predtim === 'presCaru' ? 'vratilaSe'
        : 'odcinila',
      kdyV: r.kdyV, ceka: false,
    });
  }
  return [...lode.values()].map((l) => ({ ...l, ceka: ceklo.has(l.prihlaskaId) }));
}

/** Trest v pruhu: od serveru, nebo čekající ve frontě (pak `id` je klíč). */
export type TrestVPruhu = Omit<TrestZaJizdy, 'id'> & { id: Odkaz; ceka?: boolean };

/**
 * Tresty pro pruh: vzaté zpět pryč, i ty, jejichž vzetí zpět čeká ve frontě.
 * Vykonání a Vrátit, které čekají, se započítají hned — platí poslední
 * klepnutí u trestu, jako by prošlo. Trest, který sám čeká ve frontě, se
 * ukáže hned na konci, s klíčem místo čísla.
 */
export function trestyDoPruhu(
  tresty: TrestZaJizdy[] | undefined,
  ceka: CekajiciNaVode[],
): TrestVPruhu[] | undefined {
  if (!tresty && !ceka.some((c) => c.co === 'trest')) return undefined;
  const vzate = new Set<Odkaz>(ceka.flatMap((c) => (c.co === 'trestZpet' ? [c.trest] : [])));
  const vykonani = new Map<Odkaz, string | null>();
  for (const c of ceka) {
    if (c.co === 'vykonano') vykonani.set(c.trest, c.kdy);
    else if (c.co === 'vykonanoZpet') vykonani.set(c.trest, null);
  }
  const naServeru = new Set((tresty ?? []).flatMap((x) => (x.klic ? [x.klic] : [])));
  const cekajici: TrestVPruhu[] = ceka.flatMap((c) =>
    c.co === 'trest' && !naServeru.has(c.klic)
      ? [{
          id: c.klic, ucastId: 0, lod: c.lod, druh: c.druh, otacek: c.druh === 'Otacka360' ? 1 : 2,
          ulozenoV: c.kdy, vykonanoV: null, klic: c.klic, ceka: true,
        }]
      : [],
  );
  const vykonano = (x: TrestVPruhu) => {
    for (const o of [x.id, x.klic]) if (o != null && vykonani.has(o)) return { has: true, v: vykonani.get(o) ?? null };
    return { has: false, v: null };
  };
  return [...(tresty ?? []), ...cekajici]
    .filter((x) => !x.vzatoZpetV && !vzate.has(x.id) && !(x.klic != null && vzate.has(x.klic)))
    .map((x) => {
      const v = vykonano(x);
      return v.has ? { ...x, vykonanoV: v.v } : x;
    });
}

/** Návrh ze startu v panelu: od serveru, nebo čekající ve frontě. */
export type NavrhVPanelu = {
  klic: string;
  kdo: string;
  muj: boolean;
  prihlaskaId: number;
  lod: string;
  co: 'PresCaru' | 'Dotek';
  prvek: string | null;
  kdyV: string;
  stav: 'Ceka' | 'Shoda' | 'Prevzato' | 'Nevzato';
  velitelKdyV: string | null;
  /** Návrh, nebo velitelovo rozhodnutí o něm, ještě neodešel. */
  odesila: boolean;
};

/**
 * <b>Návrhy pomocníků pro panel</b> (ST10-3, ST10-5). Co čeká ve frontě, se
 * započítá hned, jako by prošlo: pomocníkův návrh se ukáže v „Moje zápisy",
 * velitelovo „Beru pomocníka" jako vzato. Platí poslední klepnutí velitele.
 */
export function navrhyDoPanelu(
  navrhy: readonly NavrhStartu[] | null | undefined,
  ceka: readonly CekajiciNaVode[],
  ja: string,
): NavrhVPanelu[] {
  const rozhodnuti = new Map<string, 'Prevzato' | 'Nevzato'>();
  for (const c of ceka) {
    if (c.co === 'beruPomocnika') rozhodnuti.set(c.navrh, 'Prevzato');
    else if (c.co === 'beruSvuj') rozhodnuti.set(c.navrh, 'Nevzato');
  }
  const naServeru = new Set((navrhy ?? []).map((n) => n.klic));
  const radky: NavrhVPanelu[] = (navrhy ?? []).map((n) => {
    const r = rozhodnuti.get(n.klic);
    // Shodu a převzetí velitelovo „beru svůj" nepřebije: úkon už leží.
    const stav = r && (n.stav === 'Ceka' || n.stav === 'Nevzato' || r === 'Prevzato') ? r : n.stav;
    return {
      klic: n.klic, kdo: n.kdo, muj: n.muj, prihlaskaId: n.prihlaskaId, lod: n.lod,
      co: n.co, prvek: n.prvek ?? null, kdyV: n.kdyV, stav, velitelKdyV: n.velitelKdyV ?? null,
      odesila: r !== undefined,
    };
  });
  for (const c of ceka) {
    if (c.co !== 'navrh' || naServeru.has(c.klic)) continue;
    radky.push({
      klic: c.klic, kdo: ja, muj: true, prihlaskaId: c.prihlaska, lod: c.lod, co: c.druh,
      prvek: c.prvek ?? null, kdyV: c.kdy, stav: 'Ceka', velitelKdyV: null, odesila: true,
    });
  }
  return radky.sort((a, b) => Date.parse(a.kdyV) - Date.parse(b.kdyV));
}
