/**
 * Mobilní klíč k lodi.
 *
 * <b>Trasa patří lodi, ne člověku.</b> Telefon se proto neprokazuje účtem
 * posádky, ale klíčem, který mu kapitán vydal — a tím padá požadavek, aby
 * si celá posádka zakládala účty. Od posádky chceme jen zdvojení zdrojů,
 * ne registraci (Filip, 21. 10. 2026).
 *
 * Klíč se získá jednorázovou pozvánkou: kapitán ji vystaví a dá jako QR,
 * posádka ji naskenuje a appka ji tady vymění za klíč. Pozvánka platí
 * 48 hodin a jde uplatnit jednou; klíč pak drží, dokud ho kapitán
 * neodebere, nebo dokud se posádka sama neodepne.
 *
 * Klíč je <b>tajemství</b>, takže leží v SecureStore (Keychain, resp.
 * Keystore), ne v obyčejném úložišti.
 */
import * as SecureStore from 'expo-secure-store';

import { sit } from './sit';

const KLIC = 'op_klic_lodi';
const KLIC_LOD = 'op_klic_lod';
const KLIC_LOD_NAZEV = 'op_klic_lod_nazev';
const KLIC_JMENO = 'op_klic_jmeno';
const KLIC_PLACHTA = 'op_klic_cislo_plachty';

const API = process.env.EXPO_PUBLIC_API_URL ?? 'https://orlickypohar-api.klihovka.cz';
const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://orlickypohar.klihovka.cz';

/**
 * Adresa, která se zabalí do QR.
 *
 * <b>Míří na web, ne rovnou do appky.</b> Vlastní schéma `orlickypohar://`
 * by u telefonu bez appky skončilo tím, že se nestane vůbec nic; takhle
 * posádka skončí na stránce, která ji buď přehodí do appky, nebo jí řekne,
 * kde appku vzít. Web pak skládá tutéž adresu v `lib/klice.ts`.
 */
export const adresaKlice = (kod: string) =>
  `${WEB.replace(/\/$/, '')}/klic?kod=${encodeURIComponent(kod)}`;

export type Klic = {
  /** Číslo lodi, ke které klíč patří. */
  lodId: number;
  lodNazev: string;
  /** Jméno, které kapitán k pozvánce napsal — ať posádka pozná, kdo je kdo. */
  jmeno: string | null;
  /**
   * Číslo plachty, podle kterého se loď pozná na vodě. `null`, když ho loď
   * nemá, nebo když klíč vznikl před 9. 12. 2026 — `/klice/uplatnit` ho
   * do té doby nevracel a starý uložený klíč ho tedy nezná.
   */
  cisloPlachty: string | null;
};

async function uloz(klic: string, hodnota: string | null) {
  if (hodnota === null) await SecureStore.deleteItemAsync(klic);
  else await SecureStore.setItemAsync(klic, hodnota);
}

/** Samo tajemství. Dál než do hlavičky požadavku nemá chodit. */
export async function tajemstvi(): Promise<string | null> {
  return SecureStore.getItemAsync(KLIC);
}

/** Ke které lodi je telefon spárovaný. `null` znamená „k žádné". */
export async function klic(): Promise<Klic | null> {
  const [tajne, lod, nazev, jmeno, plachta] = await Promise.all([
    SecureStore.getItemAsync(KLIC),
    SecureStore.getItemAsync(KLIC_LOD),
    SecureStore.getItemAsync(KLIC_LOD_NAZEV),
    SecureStore.getItemAsync(KLIC_JMENO),
    SecureStore.getItemAsync(KLIC_PLACHTA),
  ]);
  if (!tajne || !lod) return null;
  return { lodId: Number(lod), lodNazev: nazev ?? '', jmeno, cisloPlachty: plachta || null };
}

export type Uplatneni = {
  klic: string;
  lodId: number;
  lodNazev: string;
  jmeno: string | null;
  /** Od serveru c972823f; starší odpověď ho nemá. */
  cisloPlachty?: string | null;
};

/**
 * Proč pozvánka neprošla — tak, jak to říká server (`DuvodPozvanky`).
 * `limit` je odpověď 429 na příliš mnoho pokusů o krátký kód.
 */
export type Duvod = 'pouzita' | 'vyprsela' | 'neplatna' | 'limit';

/**
 * Pozvánka neprošla. `duvod: null` znamená, že server důvod neřekl nebo
 * řekl takový, který appka nezná — pak platí obecná věta.
 */
export type Odmitnuti = { odmitnuto: true; duvod: Duvod | null };

export const jeOdmitnuti = (x: unknown): x is Odmitnuti =>
  typeof x === 'object' && x !== null && (x as Odmitnuti).odmitnuto === true;

const DUVODY: readonly Duvod[] = ['pouzita', 'vyprsela', 'neplatna', 'limit'];

/**
 * Věta pro člověka podle důvodu (konzilium *posádky-ergonomie*, ZÁVĚR
 * bod 7). <b>Pravdivá, ne obecná</b>: druhý sken téhož QR má slyšet, že
 * ho použil jiný telefon, ne že „neplatí".
 */
export function vetaOdmitnuti(duvod: Duvod | null): string {
  switch (duvod) {
    case 'pouzita':
      return 'Tenhle QR pro telefon už použil jiný telefon. Řekni si o nový.';
    case 'vyprsela':
      return 'Tenhle QR pro telefon vypršel. Řekni si o nový.';
    case 'neplatna':
      return 'Tenhle kód neznáme. Zkontroluj ho, nebo si řekni o nový QR pro telefon.';
    case 'limit':
      return 'Moc pokusů za sebou. Zkus to za hodinu, nebo naskenuj QR.';
    default:
      return 'Pozvánka neplatí — je prošlá, nebo už ji někdo uplatnil. Potřebuješ nový QR pro telefon od kohokoli z lodi.';
  }
}

/**
 * Odmítnutí z odpovědi, nebo `null`, když to odmítnutí není (2xx, porucha).
 * 400 nese `{chyba, duvod}`, 429 je vždycky limit pokusů.
 */
async function odmitnutiZOdpovedi(odpoved: {
  status: number;
  json(): Promise<unknown>;
}): Promise<Odmitnuti | null> {
  if (odpoved.status === 429) return { odmitnuto: true, duvod: 'limit' };
  if (odpoved.status !== 400) return null;
  let duvod: Duvod | null = null;
  try {
    const telo = (await odpoved.json()) as { duvod?: unknown } | null;
    const d = telo && typeof telo === 'object' ? telo.duvod : undefined;
    if (typeof d === 'string' && (DUVODY as readonly string[]).includes(d)) duvod = d as Duvod;
  } catch {
    // Tělo nemusí být JSON; důvod pak neznáme a platí obecná věta.
  }
  return { odmitnuto: true, duvod };
}

/**
 * Pozvánka z toho, co člověk opsal nebo vložil do pole v *Klíči k lodi*.
 *
 * Bere celou adresu z QR (`/klic?kod=…` i `/klic#kod=…`), dlouhé tajemství
 * i šestiznakový krátký kód. <b>Krátký kód se srovná</b> — velká písmena,
 * bez mezer a pomlček, které si do opisu „ABC DEF" každý přidá. Dlouhé
 * tajemství se nechá, jak je: rozlišuje velikost písmen a srovnat ho by
 * znamenalo ho zničit. Hranici 12 znaků má i server (`JeKratkyKod`).
 */
export function kodPozvankyZeVstupu(vstup: string): string {
  const text = vstup.trim();
  const zAdresy = /[?#&]kod=([^&#\s]+)/i.exec(text);
  if (zAdresy) return decodeURIComponent(zAdresy[1]);
  const bezOddelovacu = text.replace(/[\s-]+/g, '');
  return bezOddelovacu.length <= 12 ? bezOddelovacu.toUpperCase() : text;
}

/** Krátký kód k opsání po trojicích: „ABC DEF". */
export const kratkyKodProOko = (kod: string) =>
  kod.length === 6 ? `${kod.slice(0, 3)} ${kod.slice(3)}` : kod;

/** Za jakou loď by pozvánka telefon napojila (`POST /klice/nahled`). */
export type NahledPozvanky = {
  lodId: number;
  lodNazev: string;
  cisloPlachty: string | null;
  jmeno: string | null;
  platiDo: string;
};

/**
 * Náhled pozvánky: <b>nic nespotřebuje</b>, jen řekne, za kterou loď by
 * telefon vysílal. Kvůli dialogu před přepsáním klíče (ZÁVĚR bod 3).
 *
 * Neplatná pozvánka vrátí `Odmitnuti`. Síť nebo porucha serveru vyhodí
 * výjimku — volající se pak vrátí k obecnému dialogu.
 */
export async function nahled(kod: string): Promise<NahledPozvanky | Odmitnuti> {
  const odpoved = await sit('/klice/nahled', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ kod: kod.trim() }),
  });
  const odmitnuti = await odmitnutiZOdpovedi(odpoved);
  if (odmitnuti) return odmitnuti;
  if (!odpoved.ok) throw new Error(`Náhled pozvánky vrátil ${odpoved.status}`);
  return (await odpoved.json()) as NahledPozvanky;
}

/**
 * Vymění pozvánku za klíč a klíč si uloží.
 *
 * Když pozvánka neprojde, vrací `Odmitnuti` s důvodem ze serveru
 * (`pouzita`, `vyprsela`, `neplatna`, u 429 `limit`). Dřív vracela `null`
 * a appka psala jednu obecnou větu; od 9. 12. 2026 server důvody
 * rozlišuje a „neplatí" by lhalo tomu, komu QR jen vypršel.
 * Porucha (5xx, síť) se dál vyhazuje.
 *
 * <b>Jediný endpoint bez přihlášení</b> — pozvánka sama je tím oprávněním.
 */
export async function uplatni(kod: string): Promise<Klic | Odmitnuti> {
  const odpoved = await sit('/klice/uplatnit', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ kod: kod.trim() }),
  });

  const odmitnuti = await odmitnutiZOdpovedi(odpoved);
  if (odmitnuti) return odmitnuti;
  if (!odpoved.ok) throw new Error(`Uplatnění pozvánky vrátilo ${odpoved.status}`);

  const u = (await odpoved.json()) as Uplatneni;

  // Nový klíč přepíše starý: telefon patří jedné lodi. Kdyby šel někdo
  // z posádky k jiné, starý klíč mu na původní lodi odebere kapitán.
  await uloz(KLIC, u.klic);
  await uloz(KLIC_LOD, String(u.lodId));
  await uloz(KLIC_LOD_NAZEV, u.lodNazev);
  await uloz(KLIC_JMENO, u.jmeno);
  await uloz(KLIC_PLACHTA, u.cisloPlachty || null);

  return { lodId: u.lodId, lodNazev: u.lodNazev, jmeno: u.jmeno, cisloPlachty: u.cisloPlachty || null };
}

/**
 * Jestli se z tohohle telefonu zaznamenává. `null` znamená „nedá se zjistit"
 * — telefon není spárovaný, klíč odebrali, nebo neběží síť.
 *
 * <b>Stav drží server, ne telefon.</b> Odepnout klíč umí i kapitán ze své
 * obrazovky, takže kdyby si appka pamatovala jen svoje poslední kliknutí,
 * tvrdila by „zaznamenává se" telefonu, kterému to kapitán mezitím vypnul.
 */
export async function sledovani(): Promise<boolean | null> {
  const tajne = await tajemstvi();
  if (!tajne) return null;

  const odpoved = await sit('/klice/sledovani', {
    headers: { accept: 'application/json', 'x-klic-lodi': tajne },
  });
  if (!odpoved.ok) return null;

  return ((await odpoved.json()) as { sleduje: boolean }).sleduje;
}

/**
 * Odepne telefon ze sledování, nebo ho zase připne.
 *
 * Je to <b>„dneska nejedu", ne odchod z posádky</b>: klíč zůstává a příští
 * závod se posádka nemusí párovat znovu. Odebrat klíč natrvalo umí jen
 * kapitán — tohle je ta půlka, kterou si má člověk zvládnout sám, aniž by
 * byl odkázaný na to, že na něj někdo nezapomene.
 *
 * `null` znamená, že klíč už neplatí — kapitán ho odebral.
 */
export async function nastavSledovani(sleduje: boolean): Promise<boolean | null> {
  const tajne = await tajemstvi();
  if (!tajne) return null;

  const odpoved = await sit('/klice/sledovani', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'x-klic-lodi': tajne,
    },
    body: JSON.stringify({ sleduje }),
  });
  if (odpoved.status === 401) return null;
  if (!odpoved.ok) throw new Error(`Nastavení sledování vrátilo ${odpoved.status}`);

  return ((await odpoved.json()) as { sleduje: boolean }).sleduje;
}

/**
 * Zapomene klíč v telefonu.
 *
 * <b>Na serveru klíč zůstává platný</b> — tohle není odepnutí z posádky.
 * Odebrat ho umí jen kapitán; tady se jen tenhle telefon přestane lodí
 * prokazovat.
 */
export async function zapomen() {
  await uloz(KLIC, null);
  await uloz(KLIC_LOD, null);
  await uloz(KLIC_LOD_NAZEV, null);
  await uloz(KLIC_JMENO, null);
  await uloz(KLIC_PLACHTA, null);
}
