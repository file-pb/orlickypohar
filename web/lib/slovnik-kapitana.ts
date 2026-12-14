/**
 * <b>Slovník kapitána na jednom místě</b> (konzilium vstup kapitána,
 * 5. 12. 2026, ZAVER bod 6).
 *
 * Registrace, přihláška, ročník, pohár, potvrdit a zapsat znamenaly v jedné
 * cestě různé věci. Tady je každé slovo jednou a obrazovky si ho berou
 * odsud — až padne rozhodnutí „pohár, nebo série“ (otázka na Miloše), mění
 * se jen `POHAR`.
 *
 * Pravidla, která hlídá `web/testy/slovnik.test.ts`:
 * - „přihláška do poháru {rok}“, ne „registrace“ ani „do ročníku“;
 * - u regaty pořadatel loď <b>zapíše</b>, ne „potvrdí“ (potvrzuje se jen
 *   prezence a e-mail);
 * - rok místo „ročníku“;
 * - rozhodčí přihlášku <b>posoudí</b>, kategorii <b>potvrdí, nebo změní</b>;
 * - <b>účet je podstatné jméno, loď sloveso s předmětem</b> (konzilium
 *   vstup návštěvníka, 7. 12. 2026, ZAVER bod 1): jachtař čte „přihlásit
 *   (se)“ jako přihlášku do závodu, takže účet se jmenuje *účet* nebo
 *   *přihlášení*, loď se vždycky *přihlašuje do poháru / na regatu* a holé
 *   „Přihlásit“ bez předmětu se na obrazovce nepíše. Sloveso „přihlásit se“
 *   jen tam, kde je na obrazovce pole hesla;
 * - slovo „registrace“ na obrazovce není: u svazu znamená licenci, u stolu
 *   na regatě je to <b>zápis</b>;
 * - <b>posádka a telefony: jedna věc, jedno jméno</b> (konzilium
 *   posadky-ergonomie, 9. 12. 2026, ZAVER bod 5 a `4-jazyk-kolo2.md`
 *   tabulka E). Holé „kód“ se nepíše, vždy <i>kód do posádky</i>; místo
 *   „připojit“ <i>přidat (se) do posádky</i>; pozvánka ke klíči je na
 *   obrazovce <i>Telefon na loď</i> a tlačítko <i>Ukázat QR pro telefon</i>;
 *   sloveso telefonu je <i>vysílat polohu za loď X</i> a <i>vypnout /
 *   zapnout vysílání polohy</i> (sjednoceno s appkou, konzilium
 *   rozcestnik-appky), ne „sledování“, „posílání“ ani „odepnout“; nevratně
 *   <i>odebrat telefon</i>. Slovo „host“ na obrazovce není vůbec (Filip,
 *   9. 12. 2026): pohár počítá lodě, ne lidi. Jméno lodi se neskloňuje,
 *   pád nese slovo „loď“ („na lodi Hvězda“).
 */

/** Jméno soutěže. Jediné místo, kde by se měnilo na „série“. */
export const POHAR = "pohár";

/** „pohár 2027“ ve 2. pádě: „do poháru 2027“. */
export const doPoharu = (rok: number | string) => `do poháru ${rok}`;

/** Vstup k účtu v hlavičce — podstatné jméno, ne „Přihlásit“ (viz výš). */
export const UCET = "Účet";

/** Vstup do stálé posádky (menu, `/pripojeni`). */
export const PRIDAT_SE_DO_POSADKY = "Přidat se do posádky";

/** Šestiznakový kód s rolí posádky. Nikdy holé „kód“. */
export const KOD_DO_POSADKY = "Kód do posádky";

/** Kapitánův oddíl lodi na Mých lodích. */
export const POSADKA_A_TELEFONY = "Posádka a telefony";

/** Žádost bez kódu. */
export const POZADAT_O_MISTO = "Požádat o místo v posádce";

/** Nadpis výsledku pozvánky ke klíči a stránky `/klic`. */
export const TELEFON_NA_LOD = "Telefon na loď";
/** Odkaz u schválené přihlášky v kalendáři (NA8-4): otevře QR pro telefon. */
export const TELEFONY_NA_LOD = "Telefony na loď";

/** Tlačítko, které pozvánku ke klíči vystaví. Nic neposílá, jen ukáže. */
export const UKAZAT_QR_PRO_TELEFON = "Ukázat QR pro telefon";

/** Výsledek kódu do posádky — jen to, co platí. */
export const jsiVPosadce = (lod: string) => `Jsi v posádce lodi ${lod}.`;

/** Loď, která jede jednu regatu mimo pohár. Místo slova „host“. */
export const JEN_TUHLE_REGATU = "Jedeš jen tuhle regatu a do poháru nechceš?";

/** Podstatné jméno vstupu do soutěže. */
export const prihlaskaDoPoharu = (rok: number | string) => `přihláška do poháru ${rok}`;

/** Hlavní tlačítko vstupu. */
export const prihlasitLodDoPoharu = (rok: number | string, lod?: string) =>
  `Přihlásit ${lod ?? "loď"} do poháru ${rok}`;

/** Hlavní tlačítko na regatu. */
export const prihlasitNaRegatu = (lod: string, regata: string) => `Přihlásit ${lod} na ${regata}`;

/** Věta o kategorii, jak ji slibuje přihláška. */
export const VETA_KATEGORIE = "Rozhodčí ji při posouzení potvrdí, nebo změní.";

/** Věta o výsledcích při převzetí lodi. */
export const VETA_VYSLEDKY = "Výsledky z minulých let zůstanou u lodi.";

/** Věta pro čekajícího: nemusí nic dělat. */
export const VETA_NIC_NEMUSIS = "Nic nemusíš, rozhodnutí přijde obvykle do 3 dnů.";

/** Stav lodi v poháru, jak ho vrací API (`StavPrihlasky`). */
export type StavVPoharu = "Ceka" | "KDoplneni" | "Schvalena" | "Odmitnuta" | "Deaktivovana";

/**
 * Text a barva štítku stavu. Jeden komponent pro web
 * (`app/stitek-stavu.tsx`); appka má táž slova v `app/src/lib/slovnik-kapitana.ts`.
 */
export function stitekStavu(stav: StavVPoharu, rok: number | string): { text: string; faze: string } {
  switch (stav) {
    case "Ceka":
      return { text: "čeká na rozhodčího", faze: "ceka" };
    case "KDoplneni":
      return { text: "vráceno — doplň", faze: "vraceno" };
    case "Schvalena":
      return { text: `v poháru ${rok}`, faze: "prijato" };
    case "Odmitnuta":
      return { text: "nepřijato", faze: "odmitnuto" };
    case "Deaktivovana":
      return { text: "pozastaveno rozhodčím", faze: "pozastaveno" };
  }
}

/** Stav přihlášky na regatu (`StavUcasti`) slovy kapitána. */
export function stavNaRegate(stav: string | null | undefined): string {
  switch (stav) {
    case "Pozadavek":
      return "čeká na zapsání";
    case "Prihlasena":
    case "Potvrzena":
      return "ve startovní listině";
    case "Zrusena":
      return "odhlášeno";
    default:
      return "zatím nepřihlášeno";
  }
}

/**
 * Kdo rozhoduje — jméno rozhodčího ročníku, a nemá-li ho, správce
 * (Filip 11. 12. 2026, `docs/OTAZKY.md`). Kontakt se nepíše: „ozvi se"
 * ukazuje člověka, ne adresu.
 */
export function kdoRozhoduje(rozhodci: readonly string[], spravci: readonly string[] = []): string {
  // Bez rozhodčího rozhoduje správce (Filip 11. 12. 2026: „ozvi se" ukáže
  // toho, kdo s tím může hnout). API pošle správce jen tehdy.
  if (rozhodci.length === 0 && spravci.length > 0) return `správce ${vycet(spravci)}`;
  if (rozhodci.length === 0) return "rozhodčí poháru";
  return `rozhodčí ${vycet(rozhodci)}`;
}

function vycet(jmena: readonly string[]): string {
  if (jmena.length === 1) return jmena[0];
  return `${jmena.slice(0, -1).join(", ")} nebo ${jmena[jmena.length - 1]}`;
}

/*
 * <b>Půjčovní loď</b> (konzilium půjčovní lodi, 11. 12. 2026, ZAVER bod 9).
 * Slova jsou tu dřív než obrazovky; appka má táž v
 * `app/src/lib/slovnik-kapitana.ts`.
 *
 * - Holé „kapitán“ u půjčovní lodi nepadne. Právo kormidelníka se jmenuje
 *   úkonem: <i>QR na regatu pro posádku</i>.
 * - Na obrazovce ne „půjčená“, „pronájem“, „nájemce“, „hostující“,
 *   „charter“ (hlídá `ZAKAZANE_POSADKA` ve `web/testy/slovnik.test.ts`).
 * - Do dat jde jen název firmy; slovo „půjčovna“ skládá obrazovka ze
 *   značky lodi (výhrada 4-jazyk, ZAVER bod 8).
 * - Jména lodí a regat v 1. pádě za řídícím slovem („do konce regaty
 *   {název}“), nikdy ručně skloňovaná. Bez mužského rodu minulého času.
 */

/** Štítek lodi se značkou — jen slovo, bez barvy (ZAVER „Co se nemění“). */
export const STITEK_PUJCOVNI = "půjčovní";

/** Druhá řádka seriálu: „půjčovna {název}“, bez názvu „půjčovní loď“. */
export const pujcovna = (nazev?: string | null) =>
  nazev?.trim() ? `půjčovna ${nazev.trim()}` : "půjčovní loď";

/** Celá věta tam, kde je místo (Lodě ročníku). */
export const lodZPujcovny = (nazev?: string | null) =>
  nazev?.trim() ? `loď z půjčovny ${nazev.trim()}` : "půjčovní loď";

/** Úkon kormidelníka v appce — místo role. */
export const QR_NA_REGATU_PRO_POSADKU = "QR na regatu pro posádku";

/**
 * Telefon kormidelníka: kolik QR ještě zbývá ze stropu a do kdy (ZAVER
 * půjčovní lodi, bod 9, 3-ux). `doKdy` je hotový údaj, třeba „ne 12. 12. 12:00“.
 * Bez mužského rodu: „můžeš vydat“, ne „vydal jsi“.
 */
export const vetaQrProPosadku = (zbyva: number, doKdy: string) =>
  `Můžeš vydat ještě ${zbyva} QR pro posádku, do ${doKdy}.`;

/** Tlačítko na telefonu kormidelníka. */
export const UKAZAT_QR_PRO_POSADKU = "Ukázat QR pro posádku";

/** Výběr půjčovní lodi v přihlášce na regatu (ZAVER bod 6). */
export const JEDU_NA_LODI_Z_PUJCOVNY = "Jedu na lodi z půjčovny";

/** Volba při prvním přihlášení lodi do poháru (Filipovo rozhodnutí). */
export const MOJE_LOD = "Moje loď";
export const Z_PUJCOVNY = "Z půjčovny";
export const NAZEV_PUJCOVNY = "Název půjčovny";

/** Kdo jel: kormidelník po regatách (ZAVER bod 7), jména v 1. pádě. */
export const jeli = (kdo: readonly { kormidelnik: string; regata: string }[]) =>
  `jeli: ${kdo.map((k) => `${k.kormidelnik} (${k.regata})`).join(", ")}`;

/** Buňka zastávky v seriálu: kdo kormidloval (pro `title` a `aria-label`). */
export const kormidelnikRegaty = (kormidelnik: string) => `kormidelník ${kormidelnik}`;

/** Podnět správci u lodi bez značky (ZAVER bod 4, znění 4-jazyk). */
export const vypadaJakoPujcovni = (lod: string) => `${lod} vypadá jako půjčovní loď`;

/**
 * Věta předem — pruh QR od stolu a appka po načtení (ZAVER bod 9, znění
 * 4-jazyk). `doKdy` je hotový údaj, třeba „v neděli ve 12:00“.
 */
export const vetaPujcovniPredem = (lod: string, regata: string, doKdy: string) =>
  `Za loď ${lod} vysíláš polohu do konce regaty ${regata}, nejpozději ${doKdy}. ` +
  `${lod} je půjčovní loď: na každou regatu dostane posádka nové QR.`;

/** Věta po konci — řádek v appce a v Můj účet, s odkazem na výsledky. */
export const vetaPujcovniPoKonci = (lod: string, regata: string) =>
  `Regata ${regata} skončila a QR na regatu pro loď ${lod} s ní. ` +
  `Výsledky najdeš ve výsledcích regaty. Pojedeš ${lod} znovu? QR ti dá pořadatel u prezence.`;
