/**
 * <b>Náhledová větev (6. 12. 2026), na main nepatří.</b>
 *
 * Přepínače, kterými se v ukázce nafotí stavy ze závěru konzilia
 * rozhodčího (`docs/konzilium/rozhodci-2/ZAVER.md`), které se v ukázce
 * samy nestanou: vyzývací znamení už padlo, telefon nemá signál, další
 * rozjížďka čeká na trať, appku drží pomocník. Nastavuje je deep link
 * `orlickypohar://nahled?stav=…` (`app/nahled.tsx`).
 */
export type Nahled = {
  /** Čas vyzývacího znamení rozjížďky, které trať patří — padlo. */
  znameni: string | null;
  bezSignalu: boolean;
  /** Další rozjížďka (číslo trati + 1) zatím trať nemá. */
  dalsi: boolean;
  pomocnik: boolean;
};

export const nahled: Nahled = { znameni: null, bezSignalu: false, dalsi: false, pomocnik: false };

export function nastavNahled(stav: string): void {
  const s = new Set(stav.split(','));
  nahled.znameni = s.has('znameni') ? '12:25' : null;
  nahled.bezSignalu = s.has('bezsignalu');
  nahled.dalsi = s.has('dalsi');
  nahled.pomocnik = s.has('pomocnik');
}
