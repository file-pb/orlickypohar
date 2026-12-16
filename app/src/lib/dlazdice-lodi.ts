/**
 * <b>Dlaždice lodi na úvodu</b> (ZA7-12 až ZA7-14, Filip 15. 12. 2026): dole
 * u palce jméno lodi, její nejbližší regata a co se od kapitána čeká.
 *
 * <b>Věty i pravidla stavu jsou z webu</b> (`radek-kalendare.ts`), tytéž jako
 * pod řádkem regaty. Tady se jen vybírá regata a skládá dlaždice. Zkouší to
 * `app/testy/dlazdice-lodi.test.ts`.
 */
import { denVPraze } from './konec-dne';
import { DOKUD_NEVYPSANO, radekKalendare, type MojePrihlaska } from './radek-kalendare';
import type { Dlazdice, RegataVKalendari } from './rozcestnik';
import type { components } from './schema';

type DlazdiceLodi = Omit<Dlazdice, 'hlavni'>;
export type NejblizsiRegata = components['schemas']['NejblizsiRegataDto'];

/** Nad tolik lodí je jedna dlaždice *Moje lodě* (ZA7-i). */
export const NEJVYS_LODI = 2;

/** Řádek ukazuje jméno a `15. 5.`; delší datum by se vedle lodi nevešlo. */
function kratce(datum: string): string {
  const [, m, d] = datum.split('-').map(Number);
  return `${d}. ${m}.`;
}

const velke = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export type LodAJejiRegata = { prihlaska: MojePrihlaska; regata: RegataVKalendari };

/**
 * Ke každé mé lodi nejbližší regata, která se ještě pojede. Dnešní regata,
 * na kterou loď přihlášená není, se přeskočí: jede se bez ní. Půjčená loď
 * má řádek jen u regaty, na kterou ji kapitán přihlásil.
 */
export function lodeANejblizsi(
  moje: readonly MojePrihlaska[],
  regaty: readonly RegataVKalendari[],
  ted: number,
): LodAJejiRegata[] {
  const dnes = denVPraze(ted);
  const zbyva = regaty
    .filter((r) => r.stav !== 'Zruseny' && r.stav !== 'Odjety' && (r.datumKonce ?? r.datum) >= dnes)
    .sort((a, b) => a.datum.localeCompare(b.datum));
  const vysledek = new Map<number, LodAJejiRegata>();
  for (const regata of zbyva)
    for (const prihlaska of moje) {
      if (prihlaska.zavod !== regata.slug || vysledek.has(prihlaska.lodId)) continue;
      if (!prihlaska.stav && regata.datum <= dnes) continue;
      vysledek.set(prihlaska.lodId, { prihlaska, regata });
    }
  return [...vysledek.values()];
}

/** „jedou 2 ze 4“: kolik lidí lodi má zapnuto, že jede. */
export function kolikJede(jede: number, lidi: number): string {
  const sloveso = jede >= 2 && jede <= 4 ? 'jedou' : 'jede';
  const ze = [2, 3, 4, 6, 7, 12, 13, 14, 16, 17].includes(lidi) ? 'ze' : 'z';
  return `${sloveso} ${jede} ${ze} ${lidi}`;
}

/** Klíč do počtů posádky: loď a regata. */
export const klicPosadky = (x: LodAJejiRegata) => `${x.prihlaska.lodId}/${x.regata.slug}`;

export function dlazdiceLodi({
  lode,
  nejblizsi,
  dnesLod,
  posadky = {},
  cestaPrihlasky,
}: {
  lode: LodAJejiRegata[];
  /** `GET /lod/nejblizsi`: telefon s klíčem lodi, i bez účtu (ZA7-14). */
  nejblizsi: NejblizsiRegata | null;
  /** Loď, která dnes jede: má dlaždici *Jedu závod* (ZA7-13). */
  dnesLod: string | null;
  posadky?: Record<string, { jede: number; lidi: number }>;
  cestaPrihlasky: (serie: string, zavod: string, lod?: number) => string;
}): DlazdiceLodi[] {
  const ukazat = lode.filter((x) => x.prihlaska.lod !== dnesLod);
  const moje = ukazat.map((x): DlazdiceLodi => {
    const { prihlaska: p, regata: r } = x;
    const radek = radekKalendare(r.stav ?? '', false, [p]);
    const stav = radek.stavy[0];
    const ceka = radek.prihlasit || stav?.opravit === true;
    const posadka = p.stav ? posadky[klicPosadky(x)] : undefined;
    const veta = stav
      ? velke(p.stav === 'Ceka' ? `přihláška ${stav.veta}` : stav.veta)
      : radek.prihlasit
        ? 'Zatím nepřihlášená. Přihlas ji na regatu.'
        : (radek.proc ?? DOKUD_NEVYPSANO);
    // U schválené a u regaty, na kterou se ještě nejde hlásit, vede
    // klepnutí na regatu; jinak do přihlášky.
    const doPrihlasky = ceka || (p.stav === 'Ceka' && stav?.upravit);
    return {
      klic: 'lod',
      nazev: `${p.lod} · ${r.nazev} ${kratce(r.datum)}`,
      kontext: posadka ? `${veta} · ${kolikJede(posadka.jede, posadka.lidi)}` : veta,
      cil: doPrihlasky ? cestaPrihlasky(r.serie, r.slug, p.lodId) : `/serie/${r.serie}/zavody/${r.slug}`,
      ...(ceka ? { ceka: true } : { ztlumena: true }),
    };
  });

  // <b>Tři a víc lodí: jedna dlaždice</b> (ZA7-i), ať je pod kalendářem místo.
  if (moje.length > NEJVYS_LODI) {
    const ceka = moje.filter((x) => x.ceka).length;
    const lodi = moje.length <= 4 ? `${moje.length} lodě` : `${moje.length} lodí`;
    return [
      {
        klic: 'lod',
        nazev: 'Moje lodě',
        kontext: ceka > 0 ? `${lodi} · u ${ceka} se čeká na tebe` : lodi,
        cil: '/lode',
        ...(ceka > 0 ? { ceka: true } : { ztlumena: true }),
      },
    ];
  }

  // <b>Posádka bez účtu</b> (ZA7-14) ví kdy a jestli se jede. Důvod vrácení
  // ani úkon *Přihlásit* nevidí: přihlášku vede kapitán.
  if (nejblizsi && nejblizsi.lod !== dnesLod && !lode.some((x) => x.prihlaska.lod === nejblizsi.lod)) {
    const n = nejblizsi;
    moje.push({
      klic: 'lod',
      nazev: `${n.lod} · ${n.nazev} ${kratce(n.datum)}`,
      kontext:
        n.stavLodi === 'Jede'
          ? 'Loď jede, je na listině'
          : n.stavLodi === 'CekaNaRozhodciho'
            ? 'Přihláška čeká na rozhodčího'
            : 'Loď na regatu zatím přihlášená není',
      cil: `/serie/${n.serie}/zavody/${n.zavod}`,
      ztlumena: true,
    });
  }
  return moje;
}
