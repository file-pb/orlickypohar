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
 *
 * <b>Dva sloty</b> (konzilium *posádka na regatu*, ZÁVĚR bod 2): stálý klíč
 * a klíč na regatu. Klíč na regatu dá kapitán lodi B tomu, kdo jinak jezdí
 * jinde; v době regaty má přednost a stálý klíč mlčí. Po regatě, nebo po
 * „Skončit na lodi B“, telefon zase vysílá za stálý klíč. Trvalá vazba
 * k lodi B nevzniká.
 */
import * as SecureStore from 'expo-secure-store';

import type { components } from './schema';
import { sit } from './sit';

type S = components['schemas'];
/** Co smí telefon kormidelníka vydat: kolik QR ještě zbývá a do kdy. */
export type StavKormidelnika = S['StavKormidelnikaDto'];
/** Vydané QR na regatu a co po něm ze stropu zbývá. */
export type QrKormidelnika = S['PozvankaKormidelnikaDto'];

const KLIC = 'op_klic_lodi';
const KLIC_LOD = 'op_klic_lod';
const KLIC_LOD_NAZEV = 'op_klic_lod_nazev';
const KLIC_JMENO = 'op_klic_jmeno';
const KLIC_PLACHTA = 'op_klic_cislo_plachty';
/** Tajemství klíče na regatu. */
const REGATA = 'op_klic_regata';
/** Co o klíči na regatu appka ví — bez tajemství, jako JSON. */
const REGATA_UDAJE = 'op_klic_regata_udaje';
/**
 * Klíč na regatu k půjčovní lodi, který propadl s koncem regaty — bez
 * tajemství, jen co potřebuje řádek „Regata … skončila“ (konzilium
 * půjčovní lodi, bod 9; 7-psycholog: telefon nesmí loď ztratit potichu).
 */
const REGATA_PROPADLA = 'op_klic_regata_propadla';
/** Jak dlouho po konci regaty řádek o propadlém QR visí. */
const PROPADLA_DNU = 7;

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

/**
 * Klíč na regatu: za kterou loď a na jakou regatu telefon vysílá jen po
 * dobu té regaty.
 */
export type KlicNaRegatu = Klic & {
  zavodId: number | null;
  /** Název regaty. */
  regata: string | null;
  /** Od kdy platí (ISO): pražská půlnoc prvního dne regaty. */
  platiOd: string;
  /** Do kdy platí (ISO): poledne dne po regatě. */
  platiDo: string;
  /** Poslední den regaty (`2027-08-15`), pro větu „po regatě“. */
  regataDo: string | null;
  /** Kdy člověk klepl „Skončit na lodi B“. `null`, dokud neklepl. */
  ukoncenoV: string | null;
  /**
   * Loď nese značku půjčovní lodi. Od serveru 11. 12. 2026; klíč uložený
   * dřív ho nezná a chová se jako klíč soukromé lodi.
   */
  pujcovni?: boolean;
  /** Klíč kormidelníka: telefon smí vydávat posádce další QR na regatu. */
  kormidelnik?: boolean;
  /** Ročník a regata pro odkaz na výsledky. */
  serieSlug?: string | null;
  zavodSlug?: string | null;
};

/** Propadlé QR na regatu k půjčovní lodi — co appka ukáže po regatě. */
export type PropadleQr = Pick<KlicNaRegatu, 'lodNazev' | 'regata' | 'platiDo' | 'serieSlug' | 'zavodSlug'>;

async function uloz(klic: string, hodnota: string | null) {
  if (hodnota === null) await SecureStore.deleteItemAsync(klic);
  else await SecureStore.setItemAsync(klic, hodnota);
  if (klic === KLIC || klic === REGATA) ohlasZmenuKlice();
}

/**
 * Kdo chce vědět, že telefon dostal, ztratil nebo vyměnil klíč lodi.
 *
 * <b>Kvůli upozorněním</b> (ZA5, 14. 12. 2026): registrace k push nese oba
 * klíče, které telefon drží, a server podle nich najde telefon posádky bez
 * účtu, když regata pošle výstrahu OCS nebo pokyn komise. Server se o změně
 * musí dozvědět novou registrací, stejně jako o změně účtu.
 */
const posluchaciKlice = new Set<() => void>();

/** Přihlásí posluchače; vrací funkci, která ho zase odhlásí. */
export function naZmenuKlice(f: () => void): () => void {
  posluchaciKlice.add(f);
  return () => {
    posluchaciKlice.delete(f);
  };
}

function ohlasZmenuKlice() {
  for (const f of posluchaciKlice) f();
}

/**
 * Tajemství obou slotů, nehledě na to, který teď platí — pro registraci
 * k upozorněním. Dál než do hlavičky požadavku nemá chodit.
 */
export async function tajemstviObouSlotu(): Promise<{ staly: string | null; naRegatu: string | null }> {
  const [staly, naRegatu] = await Promise.all([SecureStore.getItemAsync(KLIC), tajemstviNaRegatu()]);
  return { staly, naRegatu };
}

/**
 * Který slot platí v okamžiku `kdy`. Čistá funkce, kvůli testům.
 *
 * Klíč na regatu platí od `platiOd` do `platiDo`, a jen do chvíle, kdy
 * člověk klepl „Skončit na lodi B“. Záznam trasy, který začal před tím
 * klepnutím, patří dál lodi B — proto se slot volí podle začátku záznamu,
 * ne podle chvíle odeslání.
 */
export function slotV(
  maStaly: boolean,
  naRegatu: Pick<KlicNaRegatu, 'platiOd' | 'platiDo' | 'ukoncenoV'> | null,
  kdy: number,
): 'regata' | 'staly' | null {
  if (
    naRegatu
    && kdy >= Date.parse(naRegatu.platiOd)
    && kdy < Date.parse(naRegatu.platiDo)
    && (!naRegatu.ukoncenoV || kdy < Date.parse(naRegatu.ukoncenoV))
  ) {
    return 'regata';
  }
  return maStaly ? 'staly' : null;
}

/** Klíč na regatu, pokud ho telefon má a ještě nezanikl. Zaniklý rovnou smaže. */
export async function klicNaRegatu(ted: number = Date.now()): Promise<KlicNaRegatu | null> {
  const [tajne, udaje] = await Promise.all([
    SecureStore.getItemAsync(REGATA),
    SecureStore.getItemAsync(REGATA_UDAJE),
  ]);
  if (!tajne || !udaje) return null;
  let k: KlicNaRegatu;
  try {
    k = JSON.parse(udaje) as KlicNaRegatu;
  } catch {
    return null;
  }
  // Po regatě klíč na serveru zanikl; tajemství nemá proč ležet dál.
  if (ted >= Date.parse(k.platiDo)) {
    // <b>Půjčovní loď se neztratí potichu</b> (ZAVER půjčovní lodi, bod 9):
    // tajemství jde pryč, ale appka si nechá, za kterou loď a na kterou
    // regatu vysílala. Kdo klepl „Skončit“, ví to sám — tomu nic.
    if (k.pujcovni && !k.ukoncenoV && k.regata) {
      const propadle: PropadleQr = {
        lodNazev: k.lodNazev, regata: k.regata, platiDo: k.platiDo,
        serieSlug: k.serieSlug ?? null, zavodSlug: k.zavodSlug ?? null,
      };
      await uloz(REGATA_PROPADLA, JSON.stringify(propadle));
    }
    await uloz(REGATA, null);
    await uloz(REGATA_UDAJE, null);
    return null;
  }
  return k;
}

/**
 * QR na regatu k půjčovní lodi, které propadlo s koncem regaty, dokud
 * od konce neuběhne týden. Řádek „Regata … skončila“ stojí na tom.
 */
export async function propadleQr(ted: number = Date.now()): Promise<PropadleQr | null> {
  // Přečíst klíč na regatu dřív: propadlý se teprve tady přesune sem.
  await klicNaRegatu(ted);
  const udaje = await SecureStore.getItemAsync(REGATA_PROPADLA);
  if (!udaje) return null;
  try {
    const p = JSON.parse(udaje) as PropadleQr;
    if (ted < Date.parse(p.platiDo) + PROPADLA_DNU * 24 * 3600 * 1000) return p;
  } catch {
    // Poškozený záznam nemá co říct; smaže se.
  }
  await uloz(REGATA_PROPADLA, null);
  return null;
}

/**
 * Tajemství klíče na regatu bez ohledu na slot — kormidelník vydává QR
 * i předem, kdy telefon ještě vysílá za stálý klíč.
 */
export async function tajemstviNaRegatu(): Promise<string | null> {
  return (await klicNaRegatu()) ? SecureStore.getItemAsync(REGATA) : null;
}

/**
 * Samo tajemství. Dál než do hlavičky požadavku nemá chodit.
 *
 * `kdy` vybírá slot: bez něj platí ten, který platí teď. Nahrávání trasy
 * posílá začátek záznamu, aby body z lodi B neodešly pod klíčem lodi A.
 */
export async function tajemstvi(kdy: number = Date.now()): Promise<string | null> {
  const [staly, naRegatu] = await Promise.all([SecureStore.getItemAsync(KLIC), klicNaRegatu()]);
  const slot = slotV(!!staly, naRegatu, kdy);
  if (slot === 'regata') return SecureStore.getItemAsync(REGATA);
  return slot === 'staly' ? staly : null;
}

/** Stálý klíč, nehledě na klíč na regatu. */
export async function stalyKlic(): Promise<Klic | null> {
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

/**
 * Za kterou loď telefon vysílá <b>teď</b>. `null` znamená „za žádnou".
 * V době regaty je to loď z klíče na regatu, jinak stálý klíč.
 */
export async function klic(ted: number = Date.now()): Promise<Klic | null> {
  const [staly, naRegatu] = await Promise.all([stalyKlic(), klicNaRegatu(ted)]);
  const slot = slotV(!!staly, naRegatu, ted);
  if (slot === 'regata' && naRegatu) {
    const { lodId, lodNazev, jmeno, cisloPlachty } = naRegatu;
    return { lodId, lodNazev, jmeno, cisloPlachty };
  }
  return slot === 'staly' ? staly : null;
}

/**
 * „Skončit na lodi B“ (ZÁVĚR ergonomie, bod 10): klíč na regatu přestane
 * platit hned a telefon se vrátí ke stálému klíči.
 *
 * <b>Tajemství se nemaže hned.</b> Trasa, která vznikla na lodi B a ještě
 * se celá neodeslala, se pod ním dodá; zanikne s koncem regaty.
 */
export async function skonciNaRegate(ted: number = Date.now()): Promise<void> {
  const k = await klicNaRegatu(ted);
  if (!k || k.ukoncenoV) return;
  await uloz(REGATA_UDAJE, JSON.stringify({ ...k, ukoncenoV: new Date(ted).toISOString() }));
}

const DNY_KDY = ['neděle', 'pondělí', 'úterý', 'středy', 'čtvrtka', 'pátku', 'soboty'];
const DNY_KRATCE = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'];

const denZData = (den: string) => {
  const [r, m, d] = den.slice(0, 10).split('-').map(Number);
  return new Date(r, m - 1, d);
};

/**
 * Den do věty „od… / do…“, celý (4-jazyk: „den ve větě odkdy se píše
 * celý“): „soboty 14. 8.“. Bere datum `2027-08-14`.
 */
export function denDoVety(den: string): string {
  const d = denZData(den);
  return `${DNY_KDY[d.getDay()]} ${d.getDate()}. ${d.getMonth() + 1}.`;
}

const DNY_V = ['v neděli', 'v pondělí', 'v úterý', 've středu', 've čtvrtek', 'v pátek', 'v sobotu'];

/** Pražský den v týdnu a čas okamžiku. */
function prazskyCas(iso: string): { den: string; hodina: number; cas: string } {
  const cas = new Intl.DateTimeFormat('cs-CZ', {
    timeZone: 'Europe/Prague', hour: 'numeric', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(iso));
  return { den: prazskyDen(iso), hodina: Number(cas.split(':')[0]), cas };
}

/**
 * Okamžik do věty „nejpozději …“: „v neděli ve 12:00“ (ZAVER půjčovní
 * lodi, bod 9). „ve“ před dvojkou, trojkou, čtyřkou, dvanáctkou… jako
 * se to vyslovuje.
 */
export function kdyDoVety(iso: string): string {
  const { den, hodina, cas } = prazskyCas(iso);
  const ve = [2, 3, 4, 12, 13, 14, 20, 21, 22, 23].includes(hodina) ? 've' : 'v';
  return `${DNY_V[denZData(den).getDay()]} ${ve} ${cas}`;
}

/** Okamžik krátce: „ne 12. 12. 12:00“. */
export function kdyKratce(iso: string): string {
  const { den, cas } = prazskyCas(iso);
  return `${denKratce(den)} ${cas}`;
}

/** Den krátce do pruhu pod QR: „ne 15. 8.“. */
export function denKratce(den: string): string {
  const d = denZData(den);
  return `${DNY_KRATCE[d.getDay()]} ${d.getDate()}. ${d.getMonth() + 1}.`;
}

/** Pražské datum okamžiku (`2027-08-14`) — pro den začátku klíče na regatu. */
export function prazskyDen(iso: string): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague' }).format(new Date(iso));
}

export type Uplatneni = {
  klic: string;
  lodId: number;
  lodNazev: string;
  jmeno: string | null;
  /** Od serveru c972823f; starší odpověď ho nemá. */
  cisloPlachty?: string | null;
  /** U klíče na regatu (od 55ff0a4f) regata a doba platnosti. */
  zavodId?: number | null;
  regata?: string | null;
  platiOd?: string | null;
  platiDo?: string | null;
  regataDo?: string | null;
  /** Půjčovní loď, klíč kormidelníka a adresa výsledků (od 11. 12. 2026). */
  pujcovni?: boolean;
  kormidelnik?: boolean;
  serieSlug?: string | null;
  zavodSlug?: string | null;
};

/** Co appka po uplatnění ví: stálý klíč, nebo klíč na regatu. */
export type Uplatneno = (Klic & { naRegatu?: undefined }) | (Klic & { naRegatu: KlicNaRegatu });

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
  /** U QR na regatu: regata. Klíč na regatu stálý klíč nepřepíše. */
  zavodId?: number | null;
  regata?: string | null;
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
export async function uplatni(kod: string): Promise<Uplatneno | Odmitnuti> {
  const odpoved = await sit('/klice/uplatnit', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ kod: kod.trim() }),
  });

  const odmitnuti = await odmitnutiZOdpovedi(odpoved);
  if (odmitnuti) return odmitnuti;
  if (!odpoved.ok) throw new Error(`Uplatnění pozvánky vrátilo ${odpoved.status}`);

  const u = (await odpoved.json()) as Uplatneni;
  const lod: Klic = {
    lodId: u.lodId, lodNazev: u.lodNazev, jmeno: u.jmeno, cisloPlachty: u.cisloPlachty || null,
  };

  // <b>Klíč na regatu jde do druhého slotu</b> a stálý klíč nechá být:
  // po regatě se k němu telefon vrátí sám. Předchozí klíč na regatu
  // přepíše — na regatě jedeš na jedné lodi.
  if (u.platiDo && u.platiOd) {
    const naRegatu: KlicNaRegatu = {
      ...lod,
      zavodId: u.zavodId ?? null,
      regata: u.regata ?? null,
      platiOd: u.platiOd,
      platiDo: u.platiDo,
      regataDo: u.regataDo ?? null,
      ukoncenoV: null,
      pujcovni: u.pujcovni ?? false,
      kormidelnik: u.kormidelnik ?? false,
      serieSlug: u.serieSlug ?? null,
      zavodSlug: u.zavodSlug ?? null,
    };
    await uloz(REGATA, u.klic);
    await uloz(REGATA_UDAJE, JSON.stringify(naRegatu));
    // Nové QR na regatu: řádek o tom propadlém už nemá co říct.
    await uloz(REGATA_PROPADLA, null);
    return { ...lod, naRegatu };
  }

  // Nový stálý klíč přepíše starý: telefon patří jedné lodi. Kdyby šel
  // někdo z posádky k jiné, starý klíč mu na původní lodi odebere kapitán.
  await uloz(KLIC, u.klic);
  await uloz(KLIC_LOD, String(u.lodId));
  await uloz(KLIC_LOD_NAZEV, u.lodNazev);
  await uloz(KLIC_JMENO, u.jmeno);
  await uloz(KLIC_PLACHTA, u.cisloPlachty || null);

  return lod;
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
 * Zapomene <b>stálý</b> klíč v telefonu. Klíč na regatu nechá: ten končí
 * tlačítkem „Skončit na lodi B“ nebo sám po regatě.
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

/**
 * <b>Klíč kormidelníka</b> (konzilium půjčovní lodi, bod 2): kolik QR na
 * regatu smí telefon ještě vydat posádce a do kdy. `null`, když telefon
 * klíč na regatu nemá, nebo ho server nezná (401). Meze hlídá server
 * (`KlicKormidelnika.cs`); appka jen ukazuje, co řekne.
 */
export async function stavKormidelnika(): Promise<StavKormidelnika | null> {
  const tajne = await tajemstviNaRegatu();
  if (!tajne) return null;
  const odpoved = await sit('/klice/qr-na-regatu', {
    headers: { accept: 'application/json', 'x-klic-lodi': tajne },
  });
  if (odpoved.status === 401) return null;
  if (!odpoved.ok) throw new Error(`Stav QR pro posádku vrátil ${odpoved.status}`);
  return (await odpoved.json()) as StavKormidelnika;
}

/**
 * Vydá posádce další QR na regatu. Odmítnutí (strop, konec regaty, klíč,
 * který vydávat nesmí) vrací stav s větou ze serveru; porucha se vyhazuje.
 */
export async function vydejQrPosadce(): Promise<QrKormidelnika | StavKormidelnika | null> {
  const tajne = await tajemstviNaRegatu();
  if (!tajne) return null;
  const odpoved = await sit('/klice/qr-na-regatu', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json', 'x-klic-lodi': tajne },
    body: JSON.stringify({}),
  });
  if (odpoved.status === 401) return null;
  if (odpoved.status === 403 || odpoved.status === 409) return (await odpoved.json()) as StavKormidelnika;
  if (!odpoved.ok) throw new Error(`Vydání QR pro posádku vrátilo ${odpoved.status}`);
  return (await odpoved.json()) as QrKormidelnika;
}

export const jeVydaneQr = (x: QrKormidelnika | StavKormidelnika): x is QrKormidelnika =>
  'pozvanka' in x;
