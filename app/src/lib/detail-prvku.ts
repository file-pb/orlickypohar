/**
 * Které akce detail prvku vůbec nabídne a v jakém pořadí.
 *
 * <b>Rozhodnutí 7, 9 a 10 druhého konzilia (21. 11. 2026).</b> Pořadí je
 * dané frekvencí a nevratností, s jednou výjimkou: <b>fakta jsou nahoře,
 * protože se nemačkají, ale předčítají</b> — do vysílačky, vestoje
 * v houpající se lodi a bez rolování. Fakta tenhle soubor neřeší, ta na
 * obrazovce stojí nad akcemi vždycky.
 *
 * <para>
 * <b>Chybějící akce se nezešedivuje, chybí.</b> Dokud prvek nedošel na
 * server, nemá serverová čísla, takže na něj nejde pověsit fotku ani
 * přesun — a to je na vodě ten <b>obvyklejší</b> tvar detailu, ne
 * výjimka. Zešedivělé tlačítko slibuje úkon, který neexistuje.
 * </para>
 *
 * <para>
 * <b>Pravidla jsou tady, ne ve vykreslování</b>, protože jsou to tři
 * rozhodnutí konzilia a každé se dá porušit jedinou podmínkou v JSX.
 * Testy: `app/testy/detail-prvku.test.ts`.
 * </para>
 */
export type AkceDetailu =
  | 'presunout'
  | 'vyfotit'
  | 'vybrat-z-galerie'
  | 'barva-a-tvar'
  | 'vymenit'
  | 'odstranit'
  | 'odemknout';

export type StavDetailu = {
  /** Prvek už došel na server a má svoje čísla. */
  naServeru: boolean;
  /** Trať je přijatá rozhodčím, tedy zamčená. */
  zamceno: boolean;
  /** Jede se po té značce víckrát. */
  opakuje: boolean;
  /** Kdo se dívá: pomocník má užší příznak než pořadatel a rozhodčí. */
  jePomocnik: boolean;
  /**
   * Smí ten, kdo se dívá, trať odemknout na přestavbu — stejné právo jako
   * na kartě přijetí (`smiPrestavet` regaty).
   */
  smiOdemknout?: boolean;
};

export function akceDetailu(s: StavDetailu): AkceDetailu[] {
  // Zamčená trať nedovolí nic. Nabízet cokoliv znamená poslat stavitele
  // k úkonu, který server odmítne — a zámek by byl jen nápis.
  // <b>Jediná výjimka je odemčení</b> (TR3a, 14. 12. 2026): stavitel
  // v detailu přijaté trati dřív nenašel nic a nevěděl proč. Je to totéž
  // odemčení jako na kartě přijetí, se stejným právem.
  if (s.zamceno) return s.smiOdemknout && !s.jePomocnik ? ['odemknout'] : [];

  const akce: AkceDetailu[] = [];

  // <b>Přesun je hlavní práce dne</b> a měří, takže stojí první. Pomocník
  // ho smí: *Přesunout sem* je pípnutí, tedy přesně to, kvůli čemu jeho
  // příznak existuje. Zákaz by nic neušetřil — pomocník, který nesmí
  // přesouvat, pípne vedle staré bóje novou značku, a to smí; výsledkem
  // je trať se zdvojenými značkami a bez řetězu nahrazení.
  if (s.naServeru) akce.push('presunout');

  // <b>Galerie nad foťákem</b>: cesta, které může chybět EXIF, nemá být
  // ta snáz dosažitelná.
  if (s.naServeru) akce.push('vybrat-z-galerie', 'vyfotit');

  // <b>Sebrat z vody tu není</b> (TR3c, 14. 12. 2026). Bóje se sbírá
  // jen spolu s odstraněním z trati, když v ní nezůstala jinde.

  // Barva a tvar se mění jednou za ráno, z jedné krabice bójí.
  akce.push('barva-a-tvar');

  // <b>Výš a níž tu nejsou</b> (Filip, video 4. 12. 2026). Pořadí je vidět
  // v seznamu trati, takže se tam i mění (`lib/stavba/poradi.ts`) — a tady
  // šipky ležely hned nad mazáním, kam se Filip jednou proklepl až
  // k potvrzení.

  // <b>Výměna druhu nad mazáním</b> (Filip, 11. 12. 2026): je to
  // rozhodnutí o trati jako mazání, takže ne pomocníkovi. U značky
  // s opakováním chybí dál — který průjezd by se měnil, neřekne.
  // Vratná je, proto výš a bez druhého klepnutí na tlačítku úkonu.
  if (!s.jePomocnik && !s.opakuje) akce.push('vymenit');

  // <b>Odstranění má každý průjezd svoje</b> (Filip, 15. 12. 2026, mění
  // závěr konzilia z 21. 11.). Dřív se u značky s opakováním nenabízelo,
  // protože dotaz „který průjezd" je na nevratném terči horší než chybějící
  // akce. Jenže průjezd navíc ani start s cílem na společné čáře pak v appce
  // nešly odebrat nikde. Dotaz nevzniká ani teď: tlačítek je tolik, kolik
  // je průjezdů, a každé říká svůj (`popisOdstraneni`).
  // <b>Odstranit z trati</b> (TR3c-2) je totéž co na webu: smaže prvek
  // a bóje, které nezůstaly v jiném prvku, sebere.
  if (!s.jePomocnik) akce.push('odstranit');

  return akce;
}

/**
 * Co stojí na tlačítku odstranění. Jediný průjezd se jmenovat nemusí,
 * u víc průjezdů říká tlačítko číslo a jméno jako řádka trati; start a cíl
 * jsou na trati jen jednou, takže jim číslo nic nepřidá.
 */
export function popisOdstraneni(
  p: { typ: string; poradi: number; jmeno: string },
  prujezdu: number,
): string {
  if (prujezdu <= 1) return 'Odstranit z trati';
  if (p.typ === 'Start') return 'Odstranit start';
  if (p.typ === 'Cil') return 'Odstranit cíl';
  return `Odstranit ${p.poradi}. ${p.jmeno}`;
}

/**
 * Které bóje s odstraněním prvku zmizí z vody: ty, které nestojí
 * v žádném jiném prvku trati. Stejně to dělá web (`odeberPrvekAkce`).
 */
type KonecId = { id: number };
export function bojeKSebrani(
  prvky: { id?: number | null; a: KonecId; b?: KonecId | null }[],
  prvekId: number,
): number[] {
  const tento = prvky.find((p) => p.id === prvekId);
  if (!tento) return [];
  const konce = (p: { a: KonecId; b?: KonecId | null }) => [p.a.id, ...(p.b ? [p.b.id] : [])];
  const jinde = new Set(prvky.filter((p) => p.id !== prvekId).flatMap(konce));
  return [...new Set(konce(tento))].filter((b) => !jinde.has(b));
}
