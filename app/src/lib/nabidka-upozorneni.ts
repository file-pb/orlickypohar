/**
 * <b>Upozornění po spárování s lodí</b> (ZA5-1, ZA5-2; Filip 14. 12. 2026).
 *
 * Posádka bez účtu přijde jen s QR a k odběrům se nikdy nedostane — výstraha
 * od rozhodčího („jsi přes čáru") by jí pak nedošla. Appka se proto zeptá
 * <b>jednou</b>, hned po spárování, kdy je jasné proč. Odmítnutí se
 * podruhé nevnucuje: v Účtu svítí *Upozornění vypnutá* s cestou do
 * nastavení telefonu.
 *
 * Tady jsou jen pravidla bez nativních modulů, ať je změří test na holém
 * nodu. Dotaz sám je v `lib/upozorneni.ts`.
 */

export const VETA_NABIDKY = 'Ať ti dojde výstraha od rozhodčího, třeba že jsi přes čáru.';

/** Co telefon říká o povolení (tvar `PermissionResponse`, jen potřebné). */
export type Povoleni = { granted: boolean; canAskAgain: boolean };

/** Zeptat se po spárování? Jen když povolení chybí, jde se ptát a ještě jsme se neptali. */
export function maSeNabidnout(p: Povoleni, uzNabidnuto: boolean): boolean {
  return !p.granted && p.canAskAgain && !uzNabidnuto;
}

/**
 * Řádek v Účtu. `null` = neukazovat (povoleno, nebo appka se ještě
 * neptala — pak to není „vypnutá", jen nezapnutá a řeší ji Odběry).
 * `zeptat` = systém se ještě zeptat dá (odmítnutá byla jen naše věta),
 * `nastaveni` = systém už se neptá, cesta vede do nastavení telefonu.
 */
export function radekVypnutych(p: Povoleni, uzNabidnuto: boolean): 'zeptat' | 'nastaveni' | null {
  if (p.granted || !uzNabidnuto) return null;
  return p.canAskAgain ? 'zeptat' : 'nastaveni';
}
