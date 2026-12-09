/**
 * Co je v nabídce pod třemi tečkami.
 *
 * <b>Od 9. 12. 2026 podle stavu telefonu, ne podle role</b> (konzilium
 * `docs/konzilium/rozcestnik-appky/ZAVER.md`, oddíl B). Nabídka nabobtnala
 * na čtrnáct řádků a 73 % výšky obrazovky (Filip: *„nabobtnalo… chtělo by
 * to zeštíhlit"*). Zůstávají tři až pět trvalých řádků a k nim nejvýš čtyři
 * podmíněné — každý jen ve stavu, kdy je co dělat: běží ukázka, telefon
 * vysílá polohu, nepřihlášený telefon potřebuje klíč k lodi. Role řeší
 * rozcestník (`lib/rozcestnik.ts`).
 *
 * <b>Co odešlo a kam:</b> *Mám kód* (dělá totéž *Přihlásit* v hlavičce,
 * přihlášenému Účet), *Záznam trasy*, obě ukázky a odkaz na web (Účet),
 * řádek s verzí (popis Účtu a stavový řádek nahoře, `kebab.tsx`).
 *
 * <b>Pravidlo zvlášť od vykreslování</b>, stejně jako u rolí a u startu:
 * tohle se dá ověřit bez telefonu (`app/testy/nabidka.test.ts`).
 * Komponenta v `components/kebab.tsx` z toho jen dělá řádky.
 */

export type PolozkaNabidky = {
  text: string;
  /** Cesta, nebo `ukazka:konec` — tu kebab neotvírá, ale vypíná ukázku. */
  cil: string;
  popis?: string;
  /** Stav vpravo („běží"). */
  hodnota?: string;
};

export const KONEC_UKAZKY = 'ukazka:konec';

export type StavTelefonu = {
  prihlasen: boolean;
  ukazka: boolean;
  /** Telefon právě posílá polohu lodi (běžící záznam trasy). */
  vysila: boolean;
  /** Kde nabídka visí — řádek na právě otevřenou obrazovku se nekreslí. */
  cesta: string;
  /** Popis řádku Účtu: celá věta o verzi (`verzeKratce`), nebo nic. */
  verze: string | null;
};

/**
 * Nabídka. Pořadí: nejdřív únik z běžícího stavu, pak cesty podle toho,
 * jak často se tam chodí.
 */
export function nabidka(s: StavTelefonu): PolozkaNabidky[] {
  const p: PolozkaNabidky[] = [];

  // Únik z běžícího stavu stojí nahoře: kdo ukázku nezná, má vidět, jak
  // z ní ven, dřív než cokoliv jiného.
  if (s.ukazka) p.push({ text: 'Ukončit ukázku', cil: KONEC_UKAZKY, popis: 'vrátí appku na server', hodnota: 'běží' });

  // Po regatě už *Jedu závod* na rozcestníku není, a tohle je pak jediná
  // cesta k vypnutí polohy (`5-jachting`).
  if (s.vysila) p.push({ text: 'Vysílání polohy', cil: '/tracker', popis: 'tady se vypíná', hodnota: 'běží' });

  // <b>Domů musí být v nabídce</b> (Filip, 7. 11. 2026): hlavička se
  // nekreslí, a z cíle rozjížďky je zpátky gest několik.
  p.push({ text: 'Domů', cil: '/' });
  // <b>Sledování v nabídce zůstat musí</b>: komu se rozcestník přeskakuje,
  // nemá odsud jinou cestu k výsledkům. Z řízení vede do čtení.
  p.push({ text: 'Sledování', cil: '/rocniky', popis: 'kalendář, výsledky, pořadí seriálu' });
  p.push({ text: 'Moje lodě a posádka', cil: '/lode' });
  // Posádka s pozvánkou od kapitána bývá bez účtu; přihlášený má klíč
  // uvnitř *Moje lodě a posádka*.
  if (!s.prihlasen) p.push({ text: 'Klíč k lodi', cil: '/klic', popis: 'QR nebo kód od kapitána' });
  p.push({
    text: 'Účet a nastavení',
    cil: '/ucet',
    popis: s.verze ?? 'zvuk na startu, ukázka, verze appky',
  });

  return p.filter((x) => x.cil !== s.cesta);
}
