import type { Udelena } from "./co-smim.ts";
import { minuleRocniky, smiTrenink, TRENINK, type Rocnik } from "./prepnuti-rocniku.ts";

/**
 * <b>Kam ze `/sprava` a z položky Ročník</b> (NA4, NA11): do ročníku, který se
 * ukazuje — aktuálního, nebo přepnutého v Archivu či v Ladění. Pořadatel
 * jediné regaty jde rovnou do jejího okna, i když je odjetá a uznaná; kdo má
 * v ročníku víc nebo roli na celý web, jde do jeho Kalendáře.
 */
/** Ročníky, kde má člověk vlastní roli. Role na celý web sem nepatří. */
function svoje(udelena: readonly Udelena[]): string[] {
  const s = udelena.filter((u) => u.serie !== null && u.role !== "Ctenar").map((u) => u.serie!);
  return [...new Set(s)];
}

const naCelyWeb = (udelena: readonly Udelena[]) =>
  udelena.some((u) => u.serie === null && u.role !== "Ctenar");

/** Minulé ročníky, které přihlášený smí spravovat — s nimi má v účtu Archiv. */
export function minuleRocnikySpravy<R extends Rocnik>(udelena: readonly Udelena[], verejne: readonly R[]): R[] {
  const web = naCelyWeb(udelena);
  const mam = svoje(udelena);
  return minuleRocniky(verejne).filter((r) => web || mam.includes(r.slug));
}

/**
 * Vlastní ročníky, které nejsou na webu a nejsou trénink: rozepsaný příští
 * rok. Nikam jinam v navigaci se nedostanou.
 */
export function nezverejneneRocniky(udelena: readonly Udelena[], verejne: readonly Rocnik[]): string[] {
  return svoje(udelena).filter((s) => s !== TRENINK && !verejne.some((r) => r.slug === s));
}

/** Regata, pokud je pořadatel právě jedné a v ročníku nemá nic jiného. */
function jedinaRegata(udelena: readonly Udelena[], serie: string): string | null {
  const role = udelena.filter((u) => u.serie === serie && u.role !== "Ctenar");
  const regaty = new Set(role.map((u) => (u.role === "Organizator" ? u.zavod : null)));
  return regaty.size === 1 ? [...regaty][0] : null;
}

/**
 * Cesta do správy ročníku, nebo `null`, když v něm člověk nic nemá.
 * `zobrazeny` je slug z `nactiZobrazeny`; bez něj (výpadek API) rozhodne jen
 * to, jestli má vlastní ročník právě jeden.
 */
export function spravaRocniku(
  udelena: readonly Udelena[],
  verejne: readonly Rocnik[],
  zobrazeny: string | undefined,
): string | null {
  const mam = svoje(udelena);
  const jine = nezverejneneRocniky(udelena, verejne);
  const serie =
    zobrazeny && (naCelyWeb(udelena) || mam.includes(zobrazeny))
      ? zobrazeny
      : jine.length === 1
        ? jine[0]
        : undefined;
  if (!serie) return null;

  const regata = naCelyWeb(udelena) ? null : jedinaRegata(udelena, serie);
  const rocnik = `/sprava/${encodeURIComponent(serie)}`;
  return regata ? `${rocnik}/zavod/${encodeURIComponent(regata)}` : rocnik;
}

/** Kam ze `/sprava`. Kdo má roli jen v testovacím poháru, jde do Ladění. */
export function pristaniSpravy(
  udelena: readonly Udelena[],
  verejne: readonly Rocnik[],
  zobrazeny: string | undefined,
): string | null {
  const rocnik = spravaRocniku(udelena, verejne, zobrazeny);
  if (rocnik) return rocnik;
  return smiTrenink(udelena) && minuleRocnikySpravy(udelena, verejne).length === 0 ? "/sprava/ladeni" : null;
}
