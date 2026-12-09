/**
 * <b>Kam opsaný kód patří</b> (konzilium nad rozcestníkem appky, 9. 12. 2026,
 * ZAVER.md B-2): kód k účtu z webu, pozvánka od kapitána, nebo kód do
 * posádky. Všechny tři mají stejnou abecedu. Délka rozliší jen kód k účtu
 * (osm znaků); pozvánka a kód do posádky mají šest a rozliší je až server
 * (`POST /klice/rozpoznat`), přes tentýž limit pokusů jako krátký kód.
 *
 * Rozpoznání nic nespotřebuje: pozvánku uplatní až *Klíč k lodi* po
 * náhledu a dialogu, kód do posádky se zadává na webu.
 */
import type { components } from './schema';
import { DELKA } from './klic-uctu';
import { sit } from './sit';

export type DruhKodu = components['schemas']['RozpoznaniKoduDto']['druh'];

/** Délka pozvánky i kódu do posádky (`Kody.Delka` na serveru). */
export const DELKA_KRATKEHO = 6;

/**
 * Co s kódem udělat, než se zeptá server:
 * - `ucet` — osm znaků, rovnou na napojení (o platnosti rozhodne napojení);
 * - `zeptat` — šest znaků, rozhodne server;
 * - `prazdny` a `delka` — nic neposílat, poradit.
 *
 * Kód je už srovnaný (`kodZeVstupu`): velká písmena, jen znaky abecedy.
 */
export function coSKodem(cisty: string): 'ucet' | 'zeptat' | 'prazdny' | 'delka' {
  if (cisty.length === 0) return 'prazdny';
  if (cisty.length === DELKA) return 'ucet';
  if (cisty.length === DELKA_KRATKEHO) return 'zeptat';
  return 'delka';
}

export type Rozpoznani =
  | { druh: DruhKodu }
  | { odmitnuto: true; duvod: 'neplatna' | 'limit' }
  /** Nedá se zjistit: síť, porucha serveru, ukázka bez serveru. */
  | { nevim: true };

/** Zeptá se serveru, kam šestiznakový kód patří. Nevyhazuje. */
export async function rozpoznej(kod: string): Promise<Rozpoznani> {
  try {
    const odpoved = await sit('/klice/rozpoznat', {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({ kod }),
    });
    if (odpoved.status === 429) return { odmitnuto: true, duvod: 'limit' };
    if (odpoved.status === 400) return { odmitnuto: true, duvod: 'neplatna' };
    if (!odpoved.ok) return { nevim: true };
    const telo = (await odpoved.json()) as { druh?: unknown };
    return telo.druh === 'ucet' || telo.druh === 'pozvanka' || telo.druh === 'posadka'
      ? { druh: telo.druh }
      : { nevim: true };
  } catch {
    return { nevim: true };
  }
}
