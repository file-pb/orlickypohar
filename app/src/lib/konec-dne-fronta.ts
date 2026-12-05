import { OdmitnutoServerem, ukonciDen } from './api';
import { denVPraze, type DuvodKonceDne } from './konec-dne';
import { cekajici, hotovo, zahod, zapisPotiz, zarad } from './outbox';
import type { components } from './schema';

/**
 * <b>Konec dne se nesmí ztratit bez signálu.</b> Zapomenutý konec dne je
 * přesně to, čemu se plán brání (PLAN.md, *konec dne visí na úkonu*):
 * rozhodčí klepne na lodi, signál zrovna není, a doma už na to nikdo
 * nemyslí. Proto jde přes frontu (`outbox.ts`), ne přímo jako ohlášení —
 * nic neočíslovává a dvakrát poslaný je pořád jeden (server je
 * idempotentní).
 *
 * <b>Odesílá ho obrazovka regaty</b>, a až po podrženém úkonu procedury
 * téže regaty (`cekajici-start.ts`): konec dne doručený dřív než odklad
 * by na serveru narazil na rozjížďku, které pořád běží procedura.
 */

export const DRUH_KONCE_DNE = 'konec-dne';

type Telo = {
  serie: string;
  zavod: string;
  duvod: DuvodKonceDne | null;
  regataKonci: boolean;
  /** Chvíle klepnutí, ISO. Od ní konec dne platí. */
  kdy: string;
};

export type CekajiciKonec = Telo & { id: number };

/**
 * Zařadí konec dne. Klíč nese den a druh konce, takže druhé klepnutí téhož
 * dne nic nepřidá — povýšení na konec regaty ale ano.
 */
export function zaradKonec(
  serie: string,
  zavod: string,
  duvod: DuvodKonceDne | null,
  regataKonci: boolean,
  kdy: number = Date.now(),
): void {
  const telo: Telo = { serie, zavod, duvod, regataKonci, kdy: new Date(kdy).toISOString() };
  zarad(
    DRUH_KONCE_DNE,
    `${serie}/${zavod}/${denVPraze(kdy)}/${regataKonci ? 'regata' : 'den'}`,
    regataKonci ? 'Regata skončila' : 'Pro dnešek konec',
    telo,
  );
}

/**
 * Konce dne téhle regaty, které ještě čekají. <b>Starý konec „pro dnešek“
 * se zahodí</b> (kontrola 29. 11. 2026): klepnutý v sobotu bez signálu
 * a doručený v neděli by už nic neznamenal — přes půlnoc vypršel. Server
 * ho odmítne taky; tady se jen neukazuje jako čekající karta.
 */
function teto(serie: string, zavod: string) {
  const dnes = denVPraze(Date.now());
  return cekajici(DRUH_KONCE_DNE).filter((u) => {
    const t = u.telo as Telo;
    if (t.serie !== serie || t.zavod !== zavod) return false;
    if (!t.regataKonci && denVPraze(Date.parse(t.kdy)) !== dnes) {
      zahod(u.id);
      return false;
    }
    return true;
  });
}

/** Poslední konec dne téhle regaty, který ještě neodešel. */
export function cekajiciKonec(serie: string, zavod: string): CekajiciKonec | null {
  const u = teto(serie, zavod).at(-1);
  return u ? { ...(u.telo as Telo), id: u.id } : null;
}

/** Zahodí neodeslaný konec dne — vrácení dřív, než o něm server věděl. */
export function zahodKonec(serie: string, zavod: string): void {
  for (const u of teto(serie, zavod)) zahod(u.id);
}

export type VysledekOdeslani =
  | { co: 'odeslano'; odpoved: components['schemas']['KonecDneDto'] }
  | { co: 'odmitnuto'; proc: string }
  | { co: 'ceka' }
  | { co: 'nic' };

/**
 * Pošle čekající konce dne téhle regaty, nejstarší první.
 *
 * <b>Odmítnutí se z fronty vyhazuje</b> a vrací se jeho věta: server
 * odpověděl pravidlem („Rozjížďka 3 podle appky pořád jede…“), opakování by
 * nepomohlo a rozhodčí to musí vidět. Cokoliv jiného je okolnost — zkusí se
 * to znovu.
 */
export async function posliKonec(serie: string, zavod: string): Promise<VysledekOdeslani> {
  const fronta = teto(serie, zavod);
  if (fronta.length === 0) return { co: 'nic' };

  let posledni: VysledekOdeslani = { co: 'nic' };
  for (const u of fronta) {
    const t = u.telo as Telo;
    try {
      const odpoved = await ukonciDen(t.serie, t.zavod, {
        duvod: t.duvod,
        regataKonci: t.regataKonci,
        kdyRozhodl: t.kdy,
      });
      hotovo(u.id);
      posledni = { co: 'odeslano', odpoved };
    } catch (e) {
      // Konečná je jen věta pravidla (400) a chybějící právo (403).
      // 404, 408 nebo 429 při nasazení je okolnost a zkusí se znovu.
      if (e instanceof OdmitnutoServerem && (e.stav === 400 || e.stav === 403)) {
        zahod(u.id);
        return { co: 'odmitnuto', proc: e.duvod ?? 'Server konec dne odmítl.' };
      }
      zapisPotiz(u.id, 'Zatím se nepodařilo odeslat — není signál.', false);
      return { co: 'ceka' };
    }
  }
  return posledni;
}
