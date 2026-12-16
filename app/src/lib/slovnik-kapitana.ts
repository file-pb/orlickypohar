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

export function kdoRozhoduje(rozhodci: readonly string[], spravci: readonly string[] = []): string {
  // Bez rozhodčího rozhoduje správce (Filip 11. 12. 2026: „ozvi se" ukáže
  // toho, kdo s tím může hnout). API pošle správce jen tehdy.
  if (rozhodci.length === 0 && spravci.length > 0) return `správce ${vycet(spravci)}`;
  if (rozhodci.length === 0) return 'rozhodčí poháru';
  return `rozhodčí ${vycet(rozhodci)}`;
}

function vycet(jmena: readonly string[]): string {
  if (jmena.length === 1) return jmena[0];
  return `${jmena.slice(0, -1).join(', ')} nebo ${jmena[jmena.length - 1]}`;
}

export const VETA_NIC_NEMUSIS = 'Nic nemusíš, rozhodnutí přijde obvykle do 3 dnů.';

/*
 * Půjčovní loď (konzilium půjčovní lodi, ZAVER bod 9) — táž slova jako
 * `web/lib/slovnik-kapitana.ts`, tam i s pravidly. Žádná obrazovka appky
 * je zatím nepoužívá; jsou tu dřív, než vznikne první.
 */
export const STITEK_PUJCOVNI = 'půjčovní';

/** Tlačítko u schválené přihlášky v kalendáři (NA8-4): otevře QR pro telefon. */
export const TELEFONY_NA_LOD = 'Telefony na loď';

export const pujcovna = (nazev?: string | null) =>
  nazev?.trim() ? `půjčovna ${nazev.trim()}` : 'půjčovní loď';

export const QR_NA_REGATU_PRO_POSADKU = 'QR na regatu pro posádku';

/**
 * Telefon kormidelníka: kolik QR ještě zbývá ze stropu a do kdy (ZAVER
 * půjčovní lodi, bod 9, 3-ux). `doKdy` je hotový údaj, třeba „ne 12. 12. 12:00“.
 * Bez mužského rodu: „můžeš vydat“, ne „vydal jsi“.
 */
export const vetaQrProPosadku = (zbyva: number, doKdy: string) =>
  `Můžeš vydat ještě ${zbyva} QR pro posádku, do ${doKdy}.`;

/** Tlačítko na telefonu kormidelníka. */
export const UKAZAT_QR_PRO_POSADKU = 'Ukázat QR pro posádku';

export const vetaPujcovniPredem = (lod: string, regata: string, doKdy: string) =>
  `Za loď ${lod} vysíláš polohu do konce regaty ${regata}, nejpozději ${doKdy}. ` +
  `${lod} je půjčovní loď: na každou regatu dostane posádka nové QR.`;

export const vetaPujcovniPoKonci = (lod: string, regata: string) =>
  `Regata ${regata} skončila a QR na regatu pro loď ${lod} s ní. ` +
  `Výsledky najdeš ve výsledcích regaty. Pojedeš ${lod} znovu? QR ti dá pořadatel u prezence.`;
