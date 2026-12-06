/**
 * <b>Slovník kapitána v appce</b> — táž slova jako web
 * (`web/lib/slovnik-kapitana.ts`, konzilium vstup kapitána, ZAVER bod 6).
 * Dvě kopie, protože appka a web nesdílí balíček; mění-li se slovo, mění se
 * v obou. Barvu dává appka z tématu, slovo je vždycky u ní.
 */

export type StavVPoharu = 'Ceka' | 'KDoplneni' | 'Schvalena' | 'Odmitnuta' | 'Deaktivovana';

export function stitekStavu(stav: StavVPoharu, rok: number | string): string {
  switch (stav) {
    case 'Ceka':
      return 'čeká na rozhodčího';
    case 'KDoplneni':
      return 'vráceno — doplň';
    case 'Schvalena':
      return `v poháru ${rok}`;
    case 'Odmitnuta':
      return 'nepřijato';
    case 'Deaktivovana':
      return 'pozastaveno rozhodčím';
  }
}

export function stavNaRegate(stav: string | null | undefined): string {
  switch (stav) {
    case 'Pozadavek':
      return 'čeká na zapsání';
    case 'Prihlasena':
    case 'Potvrzena':
      return 've startovní listině';
    case 'Zrusena':
      return 'odhlášeno';
    default:
      return 'zatím nepřihlášeno';
  }
}

export function kdoRozhoduje(rozhodci: readonly string[]): string {
  if (rozhodci.length === 0) return 'rozhodčí poháru';
  if (rozhodci.length === 1) return `rozhodčí ${rozhodci[0]}`;
  return `rozhodčí ${rozhodci.slice(0, -1).join(', ')} nebo ${rozhodci[rozhodci.length - 1]}`;
}

export const VETA_NIC_NEMUSIS = 'Nic nemusíš, rozhodčí přihlášku posoudí.';
