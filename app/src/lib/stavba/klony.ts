/**
 * Nabídka „přesunout i tam" po přesunu bóje (Filip, 11. 12. 2026).
 *
 * Klon trati je kopie pro svou rozjížďku, ne vazba na vzor, takže přesun
 * bóje ho sám nepřepíše. Když ale klony nejetých rozjížděk stojí na staré
 * poloze, stavitel to typicky chce převzít — *„jedeme na 5 rozjížděk…
 * přestane foukat, posune se bóje… systém se zeptá, jestli chce přestavit
 * i ty další klony"*. Tady jsou texty té otázky. Web má tutéž kopii
 * v `web/lib/klony-boje.ts`; obě hlídá `web/testy/klony-boje.test.ts`.
 */
/** Tvar řádku z `TratNaStareBojiDto`; bez importu, aby se kopie appky
 * a webu daly porovnat v jednom testu. */
type Trat = { rozjizdka: number | null; stav: string };

/** Jedna řádka výpisu: rozjížďka a stav její trati. */
export function popisTrati(t: Trat): string {
  const kde = t.rozjizdka != null ? `${t.rozjizdka}. rozjížďka` : 'trať bez rozjížďky';
  const stav = t.stav === 'Hotovo' ? 'trať hotová' : 'trať rozestavěná';
  return t.rozjizdka != null ? `${kde} · ${stav}` : `${kde} · ${stav.replace('trať ', '')}`;
}

/** Úvodní věta nad výpisem. */
export function vetaNabidky(nazev: string, pocet: number): string {
  const kolik = pocet === 1 ? 'Jedna nejetá rozjížďka má' : `Nejeté rozjížďky (${pocet}) mají`;
  return `${kolik} trať pořád se starou polohou ${nazev}. Přesunout ji i tam?`;
}

/** Popisek hlavního tlačítka podle počtu vybraných. */
export function tlacitkoPrevzeti(vybrano: number): string {
  if (vybrano === 0) return 'Nic nevybráno';
  return vybrano === 1 ? 'Přesunout i tam' : `Přesunout i tam (${vybrano})`;
}
