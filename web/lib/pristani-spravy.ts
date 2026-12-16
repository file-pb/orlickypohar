import type { Udelena } from "@/lib/co-smim";

/**
 * <b>Kam ze `/sprava`</b> (NA4, Filip 14. 12. 2026): počítá se jen aktuální
 * ročník. Pořadatel jediné regaty jde rovnou do jejího okna, i když je
 * odjetá a uznaná; kdo má v ročníku víc, jde do jeho Kalendáře. Role na
 * celý web zůstává na přehledu. Minulé ročníky přistání neovlivní, jejich
 * správa je v nabídce ⋮ (`app/menu.tsx`).
 *
 * Aktuální je první z veřejného seznamu, stejně jako v hlavičce. Ročník,
 * který v seznamu není (trénink, rozepsaný příští rok), minulý není
 * a cestu k němu drží přehled.
 */
type Rocnik = { slug: string; nazev: string; rok: number };

/** Ročníky, kde má člověk vlastní roli. Role na celý web sem nepatří. */
function svoje(udelena: readonly Udelena[]): string[] {
  const s = udelena.filter((u) => u.serie !== null && u.role !== "Ctenar").map((u) => u.serie!);
  return [...new Set(s)];
}

const naCelyWeb = (udelena: readonly Udelena[]) =>
  udelena.some((u) => u.serie === null && u.role !== "Ctenar");

/** Minulé ročníky, které přihlášený smí spravovat — položky nabídky ⋮. */
export function minuleRocnikySpravy(
  udelena: readonly Udelena[],
  verejne: readonly Rocnik[],
): Rocnik[] {
  const aktualni = verejne[0];
  if (!aktualni) return [];
  const web = naCelyWeb(udelena);
  const mam = svoje(udelena);
  return verejne.filter((r) => r.rok < aktualni.rok && (web || mam.includes(r.slug)));
}

/** Regata, pokud je pořadatel právě jedné a v ročníku nemá nic jiného. */
function jedinaRegata(udelena: readonly Udelena[], serie: string): string | null {
  const role = udelena.filter((u) => u.serie === serie && u.role !== "Ctenar");
  const regaty = new Set(role.map((u) => (u.role === "Organizator" ? u.zavod : null)));
  return regaty.size === 1 ? [...regaty][0] : null;
}

/**
 * Cesta, kam přihlášeného poslat, nebo `null` — zůstane na přehledu.
 * Bez seznamu ročníků (výpadek API) rozhodne jen to, jestli má jediný.
 */
export function pristaniSpravy(
  udelena: readonly Udelena[],
  verejne: readonly Rocnik[],
): string | null {
  if (naCelyWeb(udelena)) return null;

  const minule = new Set(minuleRocnikySpravy(udelena, verejne).map((r) => r.slug));
  const mam = svoje(udelena).filter((s) => !minule.has(s));
  const aktualni = verejne[0]?.slug;
  const serie =
    aktualni && mam.includes(aktualni) ? aktualni : mam.length === 1 ? mam[0] : undefined;
  if (!serie) return null;

  const regata = jedinaRegata(udelena, serie);
  const rocnik = `/sprava/${encodeURIComponent(serie)}`;
  return regata ? `${rocnik}/zavod/${encodeURIComponent(regata)}` : rocnik;
}
