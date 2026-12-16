/**
 * <b>Který ročník se ukazuje</b> (NA11, Filip 16. 12. 2026): vždycky aktuální,
 * dokud si přihlášený v Archivu nebo v Ladění vědomě nepřepne jiný. Historie
 * a trénink jsou totéž přepnutí, nad oběma stojí pruh s cestou zpátky.
 *
 * Čisté funkce bez čtení cookie a API, ty dodá `zobrazeny-rocnik.ts`; zkouší
 * je `testy/prepnuti-rocniku.test.ts`.
 */
import type { Udelena } from "./co-smim.ts";

/**
 * Cookie přepnutí, bez `maxAge`: končí zavřením prohlížeče. Platí <b>jen
 * přihlášenému</b> — mezipaměť před webem (`deploy/cache/default.conf`) ji
 * v klíči nemá a obchází se podle cookie sezení, takže přepnutí
 * nepřihlášeného by zapsalo jiný ročník všem.
 */
export const COOKIE_ROCNIK = "op_rocnik";

/** Testovací pohár. Z `/serie` se vydá jen na vyžádání (`?trenink=true`). */
export const TRENINK = "trenink";

export type Rocnik = { slug: string; nazev: string; rok: number };
export type Druh = "aktualni" | "historie" | "trenink";
export type Zobrazeny<R extends Rocnik = Rocnik> = { rocnik: R; druh: Druh };

/** Role, která něco spravuje: v tom ročníku, nebo na celém webu. */
export const maRoli = (udelena: readonly Udelena[], serie: string) =>
  udelena.some((u) => u.role !== "Ctenar" && (u.serie === null || u.serie === serie));

export const smiTrenink = (udelena: readonly Udelena[]) => maRoli(udelena, TRENINK);

/** Minulé ročníky: co stojí v Archivu. Aktuální je první z veřejného seznamu. */
export function minuleRocniky<R extends Rocnik>(verejne: readonly R[]): R[] {
  const aktualni = verejne[0];
  return aktualni ? verejne.filter((r) => r.slug !== TRENINK && r.rok < aktualni.rok) : [];
}

/**
 * Ročník, na který se smí přepnout, nebo `null`. Ptá se tím formulář i každé
 * vykreslení: cookie přežije odebrání role, právo ne. Nepřihlášený má prázdná
 * práva, takže mu podvržená cookie nedá nic.
 */
export function prepnutelny<R extends Rocnik>(
  slug: string | undefined,
  udelena: readonly Udelena[],
  verejne: readonly R[],
  trenink: R | undefined,
): Zobrazeny<R> | null {
  if (!slug || !maRoli(udelena, slug)) return null;
  if (slug === TRENINK) return trenink ? { rocnik: trenink, druh: "trenink" } : null;
  const minuly = minuleRocniky(verejne).find((r) => r.slug === slug);
  return minuly ? { rocnik: minuly, druh: "historie" } : null;
}

export function zobrazenyRocnik<R extends Rocnik>(
  cookie: string | undefined,
  udelena: readonly Udelena[],
  verejne: readonly R[],
  trenink: R | undefined,
): Zobrazeny<R> | null {
  const aktualni = verejne[0];
  return (
    prepnutelny(cookie, udelena, verejne, trenink) ??
    (aktualni ? { rocnik: aktualni, druh: "aktualni" } : null)
  );
}

/** Jméno odkazu na ročník v hlavičce a v ⋮. Trénink nese rok letošní sezóny, a ten by mátl. */
export const jmenoRocniku = (z: Zobrazeny) => (z.druh === "trenink" ? "Trénink" : `Ročník ${z.rocnik.rok}`);

/** Adresy pod `/sprava`, které nejsou ročník. */
const STRANKY_WEBU = new Set(["web", "ladeni", "opravneni-webu", "naklady", "flotila", "posta"]);

/** Ročník z adresy `/serie/{slug}…` a `/sprava/{slug}…`; jiné adresy ho nemají. */
export function rocnikZAdresy(cesta: string): string | null {
  const [, patro, slug] = /^\/(serie|sprava)\/([^/]+)/.exec(cesta) ?? [];
  if (!slug || (patro === "sprava" && STRANKY_WEBU.has(slug))) return null;
  return decodeURIComponent(slug);
}

/**
 * Stránky, které pracují s ostrým ročníkem, ať je přepnuto cokoliv:
 * přihláška lodi, posádka, vlastní lodě a přihlášení.
 */
const JEN_AKTUALNI = ["/prihlaska", "/pripojeni", "/moje-lode", "/prihlaseni", "/registrace", "/klic"];
/** Tabule přepnutí nečte a pruh nad ní nestojí (AGENTS.md, pravidlo 8). */
const TABULE = /^\/(?:tabule|ukazka)(?:\/|$)|\/tabule(?:\/|$)/;

export type Pruh = { druh: "historie" | "trenink"; rok: number };

/**
 * Pruh nad stránkou, nebo `null`. <b>Řídí se tím, co stránka ukazuje:</b>
 * ročník v adrese má přednost před přepnutím, takže trénink zapnutý vedle
 * odkazu do ostrého ročníku nad ním nesvítí.
 */
export function pruhNad(
  cesta: string,
  v: { zobrazeny: { slug: string; rok: number; druh: Druh }; minule: readonly { slug: string; rok: number }[] },
): Pruh | null {
  if (TABULE.test(cesta) || JEN_AKTUALNI.some((s) => cesta === s || cesta.startsWith(`${s}/`))) return null;

  const { zobrazeny } = v;
  const zAdresy = rocnikZAdresy(cesta);
  if (zAdresy === TRENINK) return { druh: "trenink", rok: zobrazeny.rok };
  if (zAdresy) {
    // Jiný ročník než minulý je ostrý: aktuální, nebo rozepsaný příští.
    const minuly = v.minule.find((r) => r.slug === zAdresy);
    return minuly ? { druh: "historie", rok: minuly.rok } : null;
  }

  return zobrazeny.druh === "aktualni" ? null : { druh: zobrazeny.druh, rok: zobrazeny.rok };
}

/**
 * Kam po přepnutí zpátky na aktuální ročník. Ze stránky opouštěného ročníku
 * do téhož místa aktuálního, odjinud zůstat stát.
 */
export function kamZpatky(odkud: string, aktualni: string): string {
  const zAdresy = rocnikZAdresy(odkud);
  if (!zAdresy || zAdresy === aktualni) return odkud;
  return odkud.startsWith("/serie/") ? `/serie/${encodeURIComponent(aktualni)}` : "/sprava";
}
