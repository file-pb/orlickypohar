/**
 * Proč se trasa neodeslala — a co s tím telefon udělá.
 *
 * <b>Každý stav neposílání má vlastní stav, ne jen větu</b> (konzilium
 * *posádka na regatu*, ZÁVĚR bod 9.1 a „Co se při stavbě zapomene první“,
 * 3-ux a 7-psycholog). Dřív se každá 409 slila do „čeká na rozpravu“
 * a telefon posílal donekonečna; a tři různé potíže se stejnou větou
 * vedly člověka k tomu, že telefon spároval znovu a přepsal si stálý klíč.
 *
 * Důvod posílá server v `duvod` (`ChybaTrasy`, `DuvodOdmitnutiTrasy`
 * v API). <b>Neznámý důvod nebo starší server bez něj se chová jako
 * dřív</b>: 401 je „bez klíče“, 409 „mimo okno“.
 *
 * Čisté funkce bez telefonu, aby se daly ověřit v Node
 * (`app/testy/duvod.test.ts`).
 */

/**
 * Proč poslední pokus nevyšel.
 *
 * - `sit` — nedoletělo. Zkouší se dál.
 * - `bez-klice` — telefon klíč nemá, nebo server neřekl proč (starší
 *   server). Zkouší se dál, jako dřív.
 * - `mimo-okno` — loď dnes jede, jen okno regaty neběží (před rozpravou,
 *   po konci dne). Není to porucha; zkouší se dál.
 * - `klic-neplatny` — klíč neexistuje, nebo ho na lodi odebrali.
 *   **Trvalé**: čeká se na nový klíč.
 * - `vysilani-vypnute` — klíč je odepnutý ze sledování. **Trvalé**: čeká se
 *   na zapnutí vysílání, nový klíč nebo další den.
 * - `lod-dnes-nejede` — loď ten den podle přihlášek nikde nezávodí.
 *   **Trvalé**: čeká se na další den nebo nový klíč.
 */
export type Potiz =
  | 'sit'
  | 'bez-klice'
  | 'mimo-okno'
  | 'klic-neplatny'
  | 'vysilani-vypnute'
  | 'lod-dnes-nejede';

/** Důvody, se kterými se nemá zkoušet znovu, dokud se něco nezmění. */
export type TrvalaPotiz = 'klic-neplatny' | 'vysilani-vypnute' | 'lod-dnes-nejede';

export const jeTrvala = (p: Potiz | null | undefined): p is TrvalaPotiz =>
  p === 'klic-neplatny' || p === 'vysilani-vypnute' || p === 'lod-dnes-nejede';

/**
 * Stav z odmítnuté odpovědi serveru. `null` u statusu, který odmítnutím
 * se známým významem není — volající s ním naloží jako dřív (vyhodí).
 *
 * Důvod se bere jen u statusu, ke kterému patří: `klic-neplatny` ve 409
 * by byl rozpor a na rozpor se nespoléhá.
 */
export function potizZOdmitnuti(status: number, duvod: unknown): Potiz | null {
  if (status === 401) {
    if (duvod === 'klic-neplatny') return 'klic-neplatny';
    if (duvod === 'vysilani-vypnute') return 'vysilani-vypnute';
    return 'bez-klice';
  }
  if (status === 409) {
    if (duvod === 'lod-dnes-nejede') return 'lod-dnes-nejede';
    return 'mimo-okno';
  }
  return null;
}

/**
 * Věta pro člověka na palubě. Krátká, nikoho neobviňuje, jméno lodi stojí
 * za slovem „loď“. `null` u `sit` a bez potíže — tam se nic vysvětlovat
 * nemusí, stav řekne řádek odesílání.
 */
export function vetaPotize(p: Potiz | null | undefined, lod: string): string | null {
  const l = lod.trim() || 'tvoje';
  switch (p) {
    case 'klic-neplatny':
      return `Klíč k lodi ${l} už neplatí. Řekni si o nový QR pro telefon.`;
    case 'vysilani-vypnute':
      return `Vysílání polohy za loď ${l} je vypnuté. Poloha se uloží v telefonu.`;
    case 'lod-dnes-nejede':
      return `Loď ${l} dnes podle přihlášek nejede. Poloha se uloží v telefonu.`;
    case 'mimo-okno':
      return 'Regata zatím nezačala. Poloha se uloží v telefonu a odešle se po rozpravě.';
    case 'bez-klice':
      return 'Telefon nevysílá polohu za žádnou loď. Naskenuj QR pro telefon od kohokoli z lodi.';
    default:
      return null;
  }
}

/**
 * Věta, když za tutéž loď posílá polohu i jiný telefon, který je jinde
 * (konzilium *posádka na regatu*, bod 6). Body se přijaly — není to
 * odmítnutí, jen zpráva. <b>Nikoho neobviňuje</b> (7-psycholog) a dostanou
 * ji oba telefony; co má udělat ten, kdo sedí na jiné lodi, řekne sama.
 */
export function vetaSporu(lod: string, vzdalenostM: number | null | undefined): string {
  const l = lod.trim() || 'tvoje';
  const kde =
    vzdalenostM == null
      ? 'jinde'
      : vzdalenostM < 1000
        ? `asi ${Math.round(vzdalenostM / 50) * 50} m odsud`
        : `asi ${Math.round(vzdalenostM / 1000)} km odsud`;
  return `Za loď ${l} teď posílá polohu i jiný telefon, ${kde}. Pořadatel to vidí. `
    + 'Jedeš-li dnes na jiné lodi, řekni si jejímu kapitánovi o klíč na regatu.';
}

/** Kalendářní den v místním čase telefonu, `2027-06-26`. */
export function denTelefonu(ted: number): string {
  const d = new Date(ted);
  const dva = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dva(d.getMonth() + 1)}-${dva(d.getDate())}`;
}

/**
 * Otisk klíče, podle kterého se pozná, že telefon dostal nový. **Není to
 * zabezpečení**, jen porovnání: tajemství má 32 náhodných bajtů a 32bitový
 * FNV-1a z něj nic nevrátí. Samo tajemství do databáze záznamu nesmí.
 */
export function otiskKlice(tajemstvi: string | null): string {
  if (!tajemstvi) return '';
  let h = 0x811c9dc5;
  for (let i = 0; i < tajemstvi.length; i++) {
    h ^= tajemstvi.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/**
 * Jak často se u odepnutého klíče přece jen zkusí poslat. Zapnout vysílání
 * umí i kapitán ze své obrazovky a telefon se to jinak nedozví; jednou za
 * čtvrt hodiny je dost řídké, aby to nebylo „donekonečna“, a dost časté,
 * aby po zapnutí nechyběla polovina rozjížďky.
 */
export const VYPNUTE_ZKUS_ZNOVU_MS = 15 * 60_000;

/** Kdy telefon frontu zastavil — co bylo pravda v okamžiku odmítnutí. */
export type Zastaveni = {
  potiz: Potiz | null;
  /** Otisk klíče, se kterým server odmítl. */
  klic: string | null;
  /** Den telefonu, kdy server odmítl. */
  den: string | null;
  /** Kdy se naposledy zkusilo poslat (ms). */
  posledniPokus: number;
};

/**
 * <b>Má fronta dál stát?</b> Trvalý důvod zastaví živé odesílání, dokud se
 * nezmění to, na čem stojí:
 *
 * - `klic-neplatny` — jen nový klíč (odebraný se neoživí);
 * - `lod-dnes-nejede` — nový klíč nebo další den;
 * - `vysilani-vypnute` — nový klíč, další den, nebo po
 *   {@link VYPNUTE_ZKUS_ZNOVU_MS} (zapnout mohl kapitán). Zapnutí v appce
 *   zastavení zruší rovnou (`odblokujOdesilani`).
 *
 * <b>Body se nemažou nikdy</b> — jsou podklad k protestu. Tohle jen říká,
 * jestli se je teď má cenu posílat.
 */
export function stojiFronta(z: Zastaveni, klic: string, dnes: string, ted: number): boolean {
  if (!jeTrvala(z.potiz)) return false;
  if (z.klic !== klic) return false;
  if (z.potiz === 'klic-neplatny') return true;
  if (z.den !== dnes) return false;
  if (z.potiz === 'vysilani-vypnute') return ted - z.posledniPokus < VYPNUTE_ZKUS_ZNOVU_MS;
  return true;
}
