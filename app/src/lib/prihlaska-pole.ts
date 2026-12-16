/**
 * <b>Nativní formulář přihlášky bez obrazovky</b> (ZA2-3, ZA2-5). Stav
 * formuláře se převede na tatáž pole, která odesílá web, a tělo požadavku
 * z nich složí sdílená `vstupZFormulare`. Vlastní pravidla tu nejsou;
 * zkouší to `app/testy/prihlaska-pole.test.ts`.
 */
import { kapitanKPredvyplneni, mozniKapitani, predvyplnenyPocet, type Druh, type Pole } from './prihlaska-formular';
import type { components } from './schema';

type LodKapitana = components['schemas']['LodKapitanaNaRegatuDto'];
type ShodaLodi = components['schemas']['ShodaLodiDto'];
type ClenLodi = components['schemas']['ClenLodiDto'];

/** Co kapitán ve formuláři změnil. Chybějící klíč je „nechal předvyplněné“. */
export type Rozepsano = {
  nazev?: string;
  kategorie?: string;
  plachta?: string;
  znak?: string;
  kapitan?: string;
  pocetOsob?: string;
  poznamka?: string;
  /** Přepnutí lidé; kdo tu není, platí pro něj návrh ze serveru. */
  jede?: Record<string, boolean>;
  zmenaKapitana?: 'koupe' | 'pujceni';
};

export type Formular = {
  druh: Druh;
  /** Vybraná loď, nebo `null` u nové. */
  lod: LodKapitana | null;
  /** Lidé lodi s přepínači; `null`, když je kapitán nevede. */
  lide: readonly ClenLodi[] | null;
  shoda: ShodaLodi | null;
  r: Rozepsano;
};

/** Loď, kterou vedu: její údaje a posádku smím měnit. */
export const jeSvoje = (druh: Druh, lod: LodKapitana | null) => !!lod && druh === 'vlastni' && !lod.vedeJiny;

export const jedeClen = (c: ClenLodi, r: Rozepsano) => c.ja || (r.jede?.[c.klic] ?? c.jede);

/**
 * Počet osob v poli: přepsaný, podaný, z minula, nebo spočítaný
 * z přepínačů (PL1-6). Odesílá se vždycky to, co v poli stojí: appka číslo
 * při přepnutí mění sama, takže ho nemusí dopočítávat server.
 */
export const pocetOsob = (f: Formular): string => pocetAPuvod(f).pocet;

/** Počet a odkud je, pro větu pod polem. Vymazané pole zůstane prázdné. */
export function pocetAPuvod({ lod, lide, r }: Formular): ReturnType<typeof predvyplnenyPocet> {
  if (r.pocetOsob !== undefined) return { pocet: r.pocetOsob, puvod: 'rozepsany' };
  const zapnuti = lide ? lide.filter((c) => jedeClen(c, r)).length : 1;
  return predvyplnenyPocet(zapnuti, { podany: lod?.podana?.pocetOsob, zMinula: lod?.pocetOsobZMinula });
}

/**
 * Přepnutí člověka. Počet osob jde s ním: přičte nebo odečte jednoho, takže
 * kdo jede bez appky, v počtu zůstane.
 */
export function prepniClena(f: Formular, c: ClenLodi): Rozepsano {
  const jede = !jedeClen(c, f.r);
  const pocet = Number(pocetOsob(f));
  return {
    ...f.r,
    jede: { ...f.r.jede, [c.klic]: jede },
    pocetOsob: Number.isFinite(pocet) ? String(Math.min(30, Math.max(1, pocet + (jede ? 1 : -1)))) : f.r.pocetOsob,
  };
}

/**
 * Co se stane odebráním člověka z lodi (ZA2-7). `uprava` je podaná
 * přihláška: ta drží svou posádku, dokud se neuloží znovu.
 */
export function vetaOdebrani(c: ClenLodi, lod: string, jede: boolean, uprava: boolean): string {
  return [
    c.vazbaId != null ? `${c.jmeno} už nebude v posádce lodi ${lod}.` : null,
    c.maTelefon ? `Telefon přestane vysílat polohu za loď ${lod} a zpátky se připojí jen novým QR.` : null,
    'Odjeté regaty zůstanou.',
    uprava && jede ? 'Na tuhle regatu platí změna, až přihlášku uložíš.' : null,
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * Co ještě chybí, nebo `null`. Totéž, co na webu hlídá prohlížeč povinnými
 * poli. Odpověď na mezikrok (`Ano`/`Ne`) se na ně neptá: rozhodne server.
 */
export function coChybi(f: Formular, kategorieVPoli: string | null): string | null {
  const nova = !f.lod;
  if (nova && !f.r.nazev?.trim()) return 'Napiš název lodi.';
  if (f.shoda?.vedeJiny && f.druh === 'vlastni' && !f.r.zmenaKapitana) return 'Vyber, proč loď přihlašuješ ty.';
  if (kategorieVPoli === '') return 'Vyber kategorii, ve které loď pojede.';
  if (nova && f.druh === 'vlastni' && !f.shoda && !f.r.znak?.trim())
    return 'Napiš poznávací znak lodi, ať ji rozhodčí v cíli pozná.';
  const pocet = Number(pocetOsob(f));
  if (!Number.isInteger(pocet) || pocet < 1 || pocet > 30) return 'Počet osob na palubě je číslo od 1 do 30.';
  return null;
}

/** Kategorie ve formuláři; `null`, když se tu nemění (loď je v poháru schválená). */
export function kategorieVPoli({ druh, lod, r }: Formular): string | null {
  if (!lod) return druh === 'vlastni' ? (r.kategorie ?? '') : null;
  return jeSvoje(druh, lod) && lod.rocnik !== 'Schvalena' ? (r.kategorie ?? lod.kategorie ?? '') : null;
}

/** Pole, jak by je odeslal web; `odpoved` je tlačítko mezikroku. */
export function poleFormulare(f: Formular, odpoved?: 'ona' | 'jina'): Pole {
  const { druh, lod, lide, shoda, r } = f;
  const svoje = jeSvoje(druh, lod);
  const p: Pole = {
    druh,
    lodId: lod ? String(lod.lodId) : 'nova',
    kategorie: kategorieVPoli(f) ?? undefined,
    pocetOsob: pocetOsob(f),
    poznamka: r.poznamka ?? lod?.podana?.poznamka ?? '',
    souhlas: 'on',
  };
  if (!lod) {
    p.nazev = r.nazev;
    if (druh === 'vlastni') Object.assign(p, { plachtaNove: r.plachta, znak: r.znak });
  }
  if (svoje) {
    p.cisloPlachty = r.plachta ?? lod!.cisloPlachty ?? '';
    p.znak = r.znak ?? lod!.podana?.poznavaciZnak ?? lod!.poznavaciZnak ?? '';
    p.kapitan = kapitanKPredvyplneni(mozniKapitani(lide ?? []), lod, r.kapitan);
  }
  if (lide) {
    p.posadkaPoslana = '1';
    p.jedou = lide.filter((c) => !c.ja && jedeClen(c, r)).map((c) => c.klic);
  }
  if (shoda) {
    p.shodaLodId = String(shoda.lodId);
    // Loď, kterou vede jiný: odeslání formuláře znamená „ano, je to ona“.
    p.odpoved = odpoved ?? (shoda.vedeJiny ? 'ona' : undefined);
    p.zmenaKapitana = r.zmenaKapitana;
  } else if (lod?.podana?.zmenaKapitana === 'Koupe') p.zmenaKapitana = 'koupe';
  return p;
}
