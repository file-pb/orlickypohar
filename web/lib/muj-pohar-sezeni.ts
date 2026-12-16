import { cache } from "react";
import { maSezeni } from "@/lib/ja";
import { mujPohar } from "@/lib/pripojeni";
import { mojePrihlasky } from "@/lib/moje-prihlasky";
import { patriDoNabidky, pocetNaTahu, type RegataNaStrance } from "@/lib/moje-lode";

/**
 * Stav lodí přihlášeného v poháru, jednou na požadavek (hlavička i stránka
 * se ptají zároveň). Nepřihlášený a výpadek API vrací `null` — výzva se pak
 * ukáže jako dřív, nic se neschová omylem.
 */
export const mujPoharProVyzvu = cache(async () => {
  if (!(await maSezeni())) return null;
  const odpoved = await mujPohar().catch(() => null);
  return odpoved?.stav === "ok" ? (odpoved.data ?? null) : null;
});

/**
 * Položka <i>Moje lodě</i> v nabídce účtu (NA8-1, NA8-9): `null`, když tam
 * nepatří, jinak počet lodí, u kterých se čeká na kapitána. Na přihlášky se
 * ptá jen u toho, kdo položku uvidí — hlavička je na každé stránce.
 */
export async function mojeLodeVNabidce(
  rocnik: { slug: string; zavody: readonly RegataNaStrance[] } | null,
  dnes: string,
): Promise<number | null> {
  const pohar = await mujPoharProVyzvu();
  if (!pohar || !patriDoNabidky(pohar.lode)) return null;
  const tentyz = rocnik && rocnik.slug === pohar.rocnik?.slug ? rocnik : null;
  const prihlasky = tentyz ? ((await mojePrihlasky(tentyz.slug)) ?? []) : [];
  return pocetNaTahu(pohar.lode, prihlasky, tentyz?.zavody ?? [], dnes);
}
