/**
 * <b>Kód do posádky v appce</b> (Filip, 11. 12. 2026): kdo je v appce
 * přihlášený a naskenuje kapitánův QR, přidá se do posádky přímo tady,
 * bez odskoku na web. Na web (`/pripojeni#kod=…`) jde dál jen ten, kdo
 * účet nemá — založení účtu umí jen web.
 *
 * Dva kroky, jako na webu: <b>nic se neodesílá samo.</b> Po skenu se
 * zeptá náhled (`POST /ja/pripojeni/nahled`, nic nezapíše), appka ukáže
 * loď a tlačítko, a teprve to přidá (`POST /ja/pripojeni`, tentýž
 * endpoint, který volá web v `web/lib/pripojeni.ts`).
 *
 * Kód se nikam nepíše: jde jen v těle požadavku, ne do adresy ani do logu.
 */
import { OdmitnutoServerem, posliZaSebe } from './api';
import type { components } from './schema';

export type PridaniDoPosadky = components['schemas']['PripojeniDto'];

/** Co řekl server na kód do posádky. */
export type OdpovedPosadky =
  | { lod: PridaniDoPosadky }
  /** Server kód odmítl; věta je jeho (vypršel, půjčovní loď…). */
  | { chyba: string }
  /** Telefon za nikoho nemluví, nebo jeho doklad už neplatí. */
  | { bezUctu: true };

/** Co appka po skenu kódu do posádky udělá. Čistá funkce. */
export type KrokPosadky =
  | { krok: 'web' }
  | { krok: 'potvrdit'; lod: PridaniDoPosadky }
  | { krok: 'uz'; veta: string }
  | { krok: 'chyba'; veta: string };

export const VETA_SPOJENI = 'Spojení se nepovedlo. Zkus to za chvíli.';
const VETA_PORUCHA = 'Něco se nepovedlo na naší straně. Zkus to za chvíli.';

/** „Jsi v posádce lodi BORA." — jméno se neskloňuje, pád nese slovo loď. */
export const vetaVPosadce = (nazev: string) => `Jsi v posádce lodi ${nazev}.`;
/** Neutrální, ne chyba: kód platí, jen už není co přidat. */
export const vetaUzVPosadce = (nazev: string) => `V posádce lodi ${nazev} už jsi.`;

/**
 * Rozcestí po náhledu: přihlášený jde rovnou k tlačítku, bez účtu na web.
 * „Už jsi v posádce" není chyba, nic se nepřidává a tlačítko nemá smysl.
 */
export function coPoNahledu(o: OdpovedPosadky): KrokPosadky {
  if ('bezUctu' in o) return { krok: 'web' };
  if ('chyba' in o) return { krok: 'chyba', veta: o.chyba };
  if (o.lod.jizBylo) return { krok: 'uz', veta: vetaUzVPosadce(o.lod.nazev) };
  return { krok: 'potvrdit', lod: o.lod };
}

async function zavolej(cesta: string, kod: string): Promise<OdpovedPosadky> {
  try {
    const lod = await posliZaSebe<PridaniDoPosadky>(cesta, { kod });
    return lod ? { lod } : { bezUctu: true };
  } catch (e) {
    if (e instanceof OdmitnutoServerem) return { chyba: e.duvod ?? VETA_PORUCHA };
    return { chyba: VETA_SPOJENI };
  }
}

/** Ke které lodi kód vede a jestli už v posádce jsem. Nic nezapíše. */
export const nahledPosadky = (kod: string) => zavolej('/ja/pripojeni/nahled', kod);

/** Přidá přihlášený účet do posádky. Až po klepnutí na tlačítko. */
export const pridejSeDoPosadky = (kod: string) => zavolej('/ja/pripojeni', kod);
