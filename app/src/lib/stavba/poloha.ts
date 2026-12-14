/**
 * Kdy se poloha smí vzít jako pípnutí.
 *
 * <b>Jádro je stáří fixu, ne přesnost.</b> Systém umí vrátit polohu
 * zaměřenou před chvílí, a protože stavitel mezi dvěma body popojede,
 * položila by taková poloha druhou značku tam, kde stála první. Na
 * obrazovce by to vypadalo úplně stejně jako správné pípnutí — proto to
 * musí hlídat pravidlo, ne oko.
 *
 * <para>
 * <b>Meze jsou opsané ze serveru</b> (`Pipnuti` v `Features/Boje/Boje.cs`:
 * `NejhorsiPresnostM`, `SirkaOd`…`DelkaDo`); hranice území přišly do
 * sdíleného modulu `lib/hranice.ts`, protože je potřebuje i web. Opisují
 * se schválně: prvek,
 * který by server odmítl, by se jinak zařadil do fronty a <b>zastavil ji
 * celou</b>, dokud ho někdo ručně nezahodí. Lepší je neuložit ho. Když se
 * čísla jednou rozejdou, rozhoduje server — tyhle jen šetří cestu.
 * </para>
 *
 * Čisté funkce, bez `expo-location` — dají se zkoušet na Node
 * (`app/testy/poloha.test.ts`).
 */
import { vCesku } from '../hranice';

/** Nad tuhle přesnost poloha není z družic a server ji odmítne. */
export const NEJHORSI_PRESNOST_M = 100;

/**
 * Nad tuhle přesnost se pípnout dá, ale řekne se to nahlas.
 * Telefon u vody hlásí běžně 3 až 10 m; třicet metrů je bóje o půl délky
 * startovní linie vedle, a to stavitel má vědět dřív, než klepne.
 */
export const PRESNOST_K_ZAMYSLENI_M = 25;

/**
 * Jak stará smí poloha být. Čtyři vteřiny jsou kompromis: odběr hlásí
 * novou polohu po vteřině, takže čerstvý fix je skoro vždycky po ruce,
 * a motorák mezitím neujede tolik, aby to posunulo značku.
 */
export const NEJSTARSI_FIX_MS = 4000;

export { SIRKA_OD, SIRKA_DO, DELKA_OD, DELKA_DO } from '../hranice';

/** Jedna poloha z telefonu. `kdy` je čas zaměření, ne čas čtení. */
export type Fix = {
  sirka: number;
  delka: number;
  presnostM: number | null;
  kdy: number;
};

export type Posudek =
  /** Pípnout jde. `varovani` je věta, která nebrání, ale má být vidět. */
  | { ok: true; varovani: string | null }
  /** Pípnout nejde a tohle je důvod, kterým se to řekne staviteli. */
  | { ok: false; proc: string };

/**
 * Smí se z téhle polohy udělat pípnutí?
 *
 * <b>Pořadí otázek není libovolné.</b> Nejdřív jestli poloha vůbec je,
 * pak jestli je čerstvá, pak jestli je k něčemu a nakonec jestli je na
 * Orlíku. Opačně by stará poloha z Prahy hlásila „nejsi na Orlíku",
 * což je pravda o špatné věci.
 */
export function posud(fix: Fix | null, ted: number): Posudek {
  if (!fix) return { ok: false, proc: 'Čekám na polohu z družic.' };

  const stari = ted - fix.kdy;
  if (stari > NEJSTARSI_FIX_MS)
    return {
      ok: false,
      proc: `Poloha je ${Math.round(stari / 1000)} s stará. Počkej, až telefon zaměří znovu.`,
    };

  // Záporné stáří znamená, že se hodiny telefonu a čas fixu rozcházejí.
  // Není to důvod nepípnout — čas se stejně posílá zvlášť a server ho
  // zváží sám —, ale tvářit se, že je poloha čerstvá, taky ne.
  if (stari < -NEJSTARSI_FIX_MS)
    return { ok: false, proc: 'Hodiny telefonu nesedí s časem polohy. Zkus to za chvíli.' };

  if (fix.presnostM != null && fix.presnostM > NEJHORSI_PRESNOST_M)
    return {
      ok: false,
      proc:
        `Poloha je přesná jen na ${Math.round(fix.presnostM)} m — to už je ze sítě, ` +
        'ne z družic. Počkej na lepší signál.',
    };

  if (!vCesku(fix.sirka, fix.delka))
    // Sem dojde jen čerstvá a přesná poloha, takže telefon v cizině
    // opravdu je — rada o družicích by vedla jinam (nezávislá kontrola,
    // 28. 11. 2026). Cesta dál je mapa.
    return { ok: false, proc: 'Tahle poloha není v Česku, pípnout tu nejde. Bod vezmi z mapy.' };

  if (fix.presnostM == null)
    return { ok: true, varovani: 'Telefon nehlásí přesnost.' };

  if (fix.presnostM > PRESNOST_K_ZAMYSLENI_M)
    return {
      ok: true,
      varovani: `Přesnost ${Math.round(fix.presnostM)} m. Pípnout jde, ale značka bude nepřesná.`,
    };

  return { ok: true, varovani: null };
}

/**
 * <b>Stav polohy slovem</b> (TR8, konzilium `stavitel-trati` body 4 a 5,
 * rozhodnuto 14. 12. 2026). Proužek stavby nese místo pohyblivého čísla
 * jeden ze tří stavů; na ±4 → ±7 → ±11 stavitel nic neudělá, jen čeká,
 * a číslo, které se hýbe s každým fixem, si pozornost vybere samo.
 *
 * - `dobra` — pípnout jde a poloha je přesná,
 * - `nepresna` — pípnout jde, ale značka bude nepřesná,
 * - `nejde` — pípnout nejde; proč, řekne věta z `posud`.
 *
 * <b>Hystereze 25 → 20 m</b>: na `nepresna` se přepne nad 25 m, zpátky na
 * `dobra` až pod 20 m. Bez ní by slovo kolem meze blikalo a četlo se jako
 * nejistota nástroje. Platí jen pro slovo a tečku; jestli jde pípnout,
 * rozhoduje dál `posud` beze změny.
 */
export type StavPolohy = 'dobra' | 'nepresna' | 'nejde';

/** Pod tuhle přesnost se stav vrátí z `nepresna` na `dobra` (hystereze). */
export const PRESNOST_ZPET_M = 20;

export function stavPolohy(
  posudek: Posudek,
  presnostM: number | null | undefined,
  predchozi: StavPolohy | null,
): StavPolohy {
  if (!posudek.ok) return 'nejde';
  // Telefon, který přesnost nehlásí, nemá čím říct, že je poloha dobrá.
  if (presnostM == null) return 'nepresna';
  if (presnostM > PRESNOST_K_ZAMYSLENI_M) return 'nepresna';
  if (predchozi === 'nepresna' && presnostM >= PRESNOST_ZPET_M) return 'nepresna';
  return 'dobra';
}

/** Slovo do proužku. U `nejde` je to věta z `posud`, ta říká, co udělat. */
export function slovoPolohy(stav: StavPolohy, posudek: Posudek): string {
  if (stav === 'dobra') return 'Poloha je dobrá';
  if (stav === 'nepresna') return 'Poloha je nepřesná, pípnout jde';
  return posudek.ok ? 'Poloha je nepřesná, pípnout jde' : posudek.proc;
}

/** Přesnost na obrazovku. Bez čísla se 5 m a 65 m tváří stejně. */
export function popisPresnosti(fix: Fix | null): string {
  if (!fix) return 'hledám polohu';
  if (fix.presnostM == null) return 'přesnost neznámá';
  return `±${Math.round(fix.presnostM)} m`;
}
