import type { components } from './schema';
import { casStartu } from './start';

/**
 * <b>Jedeme do přístavu</b> — konec závodního dne z vody (Filip,
 * 28. 11. 2026: *„co když třeba počasí nedovoluje ohlásit další rozjížďku
 * a zkrátka regata se končí"*). Pravidla drží server
 * (`Features/Zavody/KonecDne.cs`); tady je jen to, co appka potřebuje,
 * aby to uměla ukázat a nabídnout.
 *
 * <b>Platnost počítá server</b> a v detailu regaty pošle konec dne jen
 * tehdy, když platí. Appka si ho ale drží i bez signálu, a proto se ptá
 * na `platiDo` sama: konec „pro dnešek“ o půlnoci vyprší, i když se
 * telefon na síť nedostal.
 */

export type KonecDne = components['schemas']['KonecDneVerejnyDto'];
export type DuvodKonceDne = NonNullable<components['schemas']['DuvodKonceDne']>;

/**
 * Důvody ve stejných buňkách a stejnými slovy jako plachta zrušení
 * (`DUVODY_ZRUSENI`): palec, který právě rušil rozjížďku kvůli větru,
 * trefí vítr zase vlevo nahoře. „Program je odjetý“ stojí tam, kde je
 * u zrušení značka — u konce dne značka nedává smysl.
 */
export const DUVODY_KONCE_DNE: readonly DuvodKonceDne[] = [
  'NedostatekVetru',
  'Pocasi',
  'ProgramOdjety',
  'Bezpecnost',
  'PosledniStart',
];

/** Jména důvodů. Totéž znění má server (`KonecDne.Nazev`) i web. */
export const NAZVY_DUVODU: Record<DuvodKonceDne, string> = {
  ProgramOdjety: 'Program je odjetý',
  NedostatekVetru: 'Nedostatek větru',
  Pocasi: 'Počasí',
  Bezpecnost: 'Bezpečnost',
  PosledniStart: 'Poslední možný start',
};

/**
 * Jak dlouho jde konec dne vrátit. Server to ví sám (`vratitDo`); tohle je
 * jen pro konec, který ještě visí ve frontě a server ho nezná.
 */
export const LHUTA_VRACENI_MS = 15 * 60_000;

/** Platí konec dne teď? Server ho dává jen platný; tohle hlídá půlnoc bez signálu. */
export function platiKonec(konec: KonecDne | null | undefined, ted: number): konec is KonecDne {
  if (!konec) return false;
  return !konec.platiDo || ted < Date.parse(konec.platiDo);
}

/** Dá se ještě vrátit? */
export function lzeVratit(konec: Pick<KonecDne, 'vratitDo'>, ted: number): boolean {
  return ted <= Date.parse(konec.vratitDo);
}

/** Pražské datum okamžiku jako „2027-05-15“ — v téhle podobě chodí datum regaty z API. */
export function denVPraze(kdy: number): string {
  // `en-CA` dává datum jako rok-měsíc-den, tedy přesně tvar z API.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Prague',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(kdy));
}

/** O kolik je pražský čas napřed před UTC v daném okamžiku, v ms. */
function posunPrahy(kdy: number): number {
  const casti = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Prague',
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(kdy));
  const kus = (druh: string) => Number(casti.find((c) => c.type === druh)?.value ?? '0');
  const zed = Date.UTC(kus('year'), kus('month') - 1, kus('day'), kus('hour') % 24, kus('minute'), kus('second'));
  return zed - Math.floor(kdy / 1000) * 1000;
}

/**
 * Pražská půlnoc, která po okamžiku přijde — do té doby platí konec dne
 * „pro dnešek“. Server ji počítá sám (`Praha.PulnocPo`); tohle potřebuje
 * jen ukázka, která server nemá.
 */
export function pulnocPoVPraze(kdy: number): number {
  const [rok, mesic, den] = denVPraze(kdy).split('-').map(Number);
  const naivni = Date.UTC(rok, mesic - 1, den + 1);
  return naivni - posunPrahy(naivni);
}

/**
 * <b>Jede se ta regata dnes?</b> Jen tehdy appka „Jedeme do přístavu“
 * nabídne — rozhodčí, který si v sobotu otevře příští regatu kvůli
 * přihláškám, ji nemá jak omylem ukončit. Server to hlídá taky (a k tomu
 * pustí běžící okno dvacetičtyřhodinovky po půlnoci).
 */
export function jeDenRegaty(datum: string, datumKonce: string | null | undefined, ted: number): boolean {
  const dnes = denVPraze(ted);
  return dnes >= datum && dnes <= (datumKonce ?? datum);
}

/** Je dnes poslední vypsaný den? Pak konec dne končí i regatu, bez ptaní. */
export function jePosledniDen(datum: string, datumKonce: string | null | undefined, ted: number): boolean {
  return denVPraze(ted) >= (datumKonce ?? datum);
}

/** Horní řádek karty: co se stalo. */
export function nadpisKonce(regataKonci: boolean): string {
  return regataKonci ? 'Regata skončila' : 'Pro dnešek konec';
}

/** Řádek pod ním: „od 15:42 · Nedostatek větru“. */
export function podtitulKonce(v: string, duvod: DuvodKonceDne | null | undefined): string {
  return `od ${casStartu(v)}${duvod ? ` · ${NAZVY_DUVODU[duvod]}` : ''}`;
}

/**
 * Co se stane, až rozhodčí důvod vybere — dvě věty nejvíc, ve druhé osobě.
 * Čte se na houpající se lodi; víc by nikdo nedočetl.
 */
export function dusledkyKonce(regataKonci: boolean, cekajici: number | null): string {
  const rozjizdka =
    cekajici === null
      ? ''
      : regataKonci
        ? `Rozjížďka ${cekajici} se už nepojede. `
        : `Rozjížďka ${cekajici} se odloží na další závodní den, pod svým číslem. `;
  const co = regataKonci
    ? 'Regata tím končí; záznam tras doběhne do hodiny a půl.'
    : 'Dnes se už nezávodí; záznam tras doběhne do hodiny a půl.';
  return rozjizdka + co;
}

/** Věta, kterou ohlásí telefon — po doručení, ne po klepnutí. */
export function hlaseniKonce(regataKonci: boolean): string {
  return regataKonci ? 'Regata skončila. Jedeme do přístavu.' : 'Pro dnešek konec. Jedeme do přístavu.';
}
