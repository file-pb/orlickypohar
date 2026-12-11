/**
 * Jedna čtečka QR pro celou appku (konzilium *posádky-ergonomie*, ZÁVĚR
 * bod 2, krok 1). Hledáček v *Účtu* i cesta z *Klíče k lodi* posílají
 * všechno, co přečtou, sem — a tady se rozhodne, co to je a kam to patří.
 *
 * Tři druhy QR Orlického poháru:
 * - **pozvánka ke klíči** (`/klic?kod=…`, `/klic#kod=…`, `adresaKlice`
 *   v `lib/klic.ts` a `web/lib/klice.ts`) → uplatní se v *Klíči k lodi*;
 * - **napojení účtu** (`/napojeni?kod=…` nebo holých 8 znaků) → *Účet*;
 * - **kód do posádky** (`/pripojeni#kod=…`, `web/lib/pripojeni.ts`) →
 *   s účtem v appce přidat se rovnou tady (`lib/posadka.ts`), bez účtu
 *   na webu.
 *
 * Pozvánka a kód do posádky se poznávají <b>dřív</b> než účet:
 * `kodZeSkenu` by si z kterékoli adresy s `kod=` vyškrábal osm znaků.
 *
 * Čistá funkce bez Reactu, ať se dá zkoušet v `testy/ctecka.test.ts`.
 */
import { kodZeSkenu } from './klic-uctu';

export type DruhQr =
  | { druh: 'klic'; kod: string }
  | { druh: 'ucet'; kod: string }
  | { druh: 'posadka'; kod: string };

const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://orlickypohar.klihovka.cz';

/** Hodnota `kod` z dotazu i z kotvy (`?kod=`, `&kod=`, `#kod=`). */
function kodZAdresy(text: string): string | null {
  const m = /[?#&]kod=([^&#\s]+)/i.exec(text);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return m[1];
  }
}

/** Cesta adresy (`https://web/klic?…` → `/klic`, `orlickypohar://klic` → `/klic`). */
function cesta(text: string): string | null {
  const m = /^(?:https?:\/\/[^/?#\s]+|orlickypohar:\/)(\/[^?#\s]*)/i.exec(text);
  return m ? m[1].replace(/\/+$/, '').toLowerCase() : null;
}

/**
 * Co je v QR. `null` znamená „tohle není QR Orlického poháru", ne
 * „neplatný kód" — platnost posoudí až server.
 */
export function poznejQr(data: string): DruhQr | null {
  const text = (data ?? '').trim();
  const kod = kodZAdresy(text);
  const c = cesta(text);

  if (kod && c === '/klic') return { druh: 'klic', kod };
  if (kod && c === '/pripojeni') return { druh: 'posadka', kod };

  const ucet = kodZeSkenu([{ data: text }]);
  return ucet ? { druh: 'ucet', kod: ucet } : null;
}

/** Adresa webu, kde se člověk s kódem přidá do posádky. Kód v kotvě, ne v dotazu. */
export const adresaPripojeni = (kod: string) =>
  `${WEB.replace(/\/$/, '')}/pripojeni#kod=${encodeURIComponent(kod)}`;
