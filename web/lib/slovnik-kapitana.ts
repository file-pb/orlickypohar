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
 *   na regatě je to <b>zápis</b>.
 */

/** Jméno soutěže. Jediné místo, kde by se měnilo na „série“. */
export const POHAR = "pohár";

/** „pohár 2027“ ve 2. pádě: „do poháru 2027“. */
export const doPoharu = (rok: number | string) => `do poháru ${rok}`;

/** Vstup k účtu v hlavičce — podstatné jméno, ne „Přihlásit“ (viz výš). */
export const UCET = "Účet";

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
export const VETA_NIC_NEMUSIS = "Nic nemusíš, rozhodčí přihlášku posoudí.";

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
 * Kdo rozhoduje — jméno rozhodčího ročníku. Kontakt zatím ne: čí kontakt
 * a komu ho ukázat, čeká na Filipa (ZAVER „Co čeká na Filipa“ 1).
 */
export function kdoRozhoduje(rozhodci: readonly string[]): string {
  if (rozhodci.length === 0) return "rozhodčí poháru";
  if (rozhodci.length === 1) return `rozhodčí ${rozhodci[0]}`;
  return `rozhodčí ${rozhodci.slice(0, -1).join(", ")} nebo ${rozhodci[rozhodci.length - 1]}`;
}
