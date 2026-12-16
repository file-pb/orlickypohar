import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { AppState } from 'react-native';

import { posliZnameni, type Veleni } from '@/lib/api';
import {
  kdoVeli,
  nabidkaPrevzeti,
  poradiZeServeru,
  veliTentoTelefon,
  type ClenPoradi,
  type JaVPoradi,
  type Nabidka,
} from '@/lib/veleni';

/** Jak často telefon hlásí „jedu" (ST3-2). Čtyři pokusy do minuty ticha. */
const ZNAMENI_MS = 15_000;

/**
 * Po jaké době bez odpovědi se drží vlastní časy. Kratší než minuta, po které
 * smí zástupce převzít: cizí čas se na obrazovku nesmí dostat dřív, než
 * telefon pošle, co na něm běží.
 */
const DRZET_MS = 45_000;

/** Po jaké mezeře v tiku appka prokazatelně stála (uspaná, v pozadí). */
const USPANI_MS = 5_000;

type Prijato = { veleni: Veleni; v: number };

/**
 * Poslední známé pořadí regat. Přežije přechod mezi obrazovkou regaty a cílem,
 * takže telefon bez signálu ví, kdo velí, i po návratu z cíle.
 */
const znama = new Map<string, Prijato>();

export type VeleniTelefonu = {
  /** Odpověděl už server pořadím? Bez něj platí chování před ST3. */
  zname: boolean;
  velim: boolean;
  poradi: ClenPoradi[];
  ja: JaVPoradi | null;
  kdo: (ted: number) => ClenPoradi | null;
  nabidka: (ted: number) => Nabidka | null;
  mezitim: Veleni['mezitim'];
  /**
   * Velím, dlouho jsem bez odpovědi a obrazovka mezitím běžela: časy ze
   * serveru teď můžou být zástupcovy a platí ty moje (ST3-6).
   */
  drziCasy: boolean;
  ozviSe: () => Promise<void>;
  precteno: () => void;
};

/**
 * <b>Velení podle pořadí</b> (ST3): posílá znamení „jedu", drží pořadí
 * a odpovídá, jestli velí tenhle telefon. Pravidla jsou v `lib/veleni.ts`.
 *
 * Pro cíl (CI5) stejně: `useVeleni(slug, zavod, …).velim`.
 */
export function useVeleni(
  serie: string,
  zavod: string,
  zapnuto: boolean,
  volby: {
    /** Kdy člověk klepl na „Velím já", dokud to server neví (z fronty). */
    prevzetiCeka: number | null;
    /** Co na telefonu běží: rozjížďka a její čas startu. Plní obrazovka po výpočtu odpočtu. */
    bezi: RefObject<{ cislo: number; startV: string } | null>;
    /**
     * Po návratu signálu, ještě než se přestanou držet vlastní časy: server
     * už ví, co na telefonu běží, a obrazovka si má načíst výsledek.
     */
    naNavrat: () => Promise<void>;
  },
): VeleniTelefonu {
  const klic = `${serie}/${zavod}`;
  const [prijato, setPrijato] = useState<Prijato | null>(() => znama.get(klic) ?? null);
  // Převzetí platí od klepnutí, dokud ho server nepotvrdí pořadím. Samotná
  // fronta nestačí: mezi doručením a příští odpovědí by velení na okamžik padlo.
  const [prevzeti, setPrevzeti] = useState<number | null>(null);
  const prevzetiTed = volby.prevzetiCeka ?? prevzeti;
  // Tik po nepovedeném znamení: „drzím časy" se mění s časem, ne s daty.
  const [, setPokus] = useState(0);

  /**
   * Běžela appka od poslední odpovědi bez přerušení? Uspaný telefon nevelel.
   * Pozná se to podle mezery v tiku, ne podle stavu appky: se zvukem běží
   * odpočet i v kapse se zhasnutým displejem a tam telefon velí dál.
   */
  const bezPreruseni = useRef(false);
  const tik = useRef(Date.now());
  const tikni = useCallback(() => {
    const ted = Date.now();
    if (ted - tik.current > USPANI_MS) bezPreruseni.current = false;
    tik.current = ted;
  }, []);

  const poradi = prijato ? poradiZeServeru(prijato.veleni, prijato.v) : [];
  const jaId = prijato?.veleni.poradi?.find((c) => c.jsemTo)?.uzivatelId ?? null;
  const ja: JaVPoradi | null = jaId ? { uzivatelId: jaId, prevzetiV: prevzetiTed } : null;
  const velim = ja !== null && veliTentoTelefon(poradi, ja, Date.now());
  const drziCasy =
    zapnuto && velim && bezPreruseni.current && prijato !== null && Date.now() - prijato.v > DRZET_MS;

  const posledni = useRef({ ...volby, velim, drziCasy });
  posledni.current = { ...volby, velim, drziCasy };

  const odesila = useRef(false);
  const posli = useCallback(
    async (precteno: boolean) => {
      if (odesila.current && !precteno) return;
      odesila.current = true;
      tikni();
      try {
        const p = posledni.current;
        const cekalo = p.prevzetiCeka;
        const v = await posliZnameni(serie, zavod, {
          // Hlásí se jen to, co na telefonu běželo celou dobu. Telefon probuzený
          // z kapsy nevelel a zástupcův čas přebíjet nemá.
          bezi: p.velim && bezPreruseni.current ? p.bezi.current : null,
          precteno,
        });
        if (!v?.poradi) return;
        if (posledni.current.drziCasy) await posledni.current.naNavrat();
        const nove = { veleni: v, v: Date.now() };
        znama.set(klic, nove);
        bezPreruseni.current = true;
        setPrijato(nove);
        if (cekalo === null && posledni.current.prevzetiCeka === null) setPrevzeti(null);
      } catch {
        // Bez signálu platí poslední známé pořadí; velení výpadek nebere.
        setPokus((n) => n + 1);
      } finally {
        odesila.current = false;
      }
    },
    [serie, zavod, klic, tikni],
  );

  useEffect(() => {
    if (volby.prevzetiCeka !== null) setPrevzeti(volby.prevzetiCeka);
  }, [volby.prevzetiCeka]);

  useEffect(() => {
    if (!zapnuto) return;
    void posli(false);
    const id = setInterval(() => void posli(false), ZNAMENI_MS);
    const hodiny = setInterval(tikni, 1000);
    const posluchac = AppState.addEventListener('change', (stav) => {
      if (stav === 'active') void posli(false);
    });
    return () => {
      clearInterval(id);
      clearInterval(hodiny);
      posluchac.remove();
    };
  }, [zapnuto, posli, tikni]);

  return {
    zname: prijato !== null && poradi.length > 0,
    velim,
    poradi,
    ja,
    kdo: (ted) => (ja ? kdoVeli(poradi, ja, ted) : null),
    nabidka: (ted) => (ja ? nabidkaPrevzeti(poradi, ja, ted) : null),
    mezitim: prijato?.veleni.mezitim ?? null,
    drziCasy,
    ozviSe: () => posli(false),
    precteno: () => {
      setPrijato((p) => (p ? { ...p, veleni: { ...p.veleni, mezitim: null } } : p));
      void posli(true);
    },
  };
}
