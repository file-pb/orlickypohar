import { cache } from "react";
import { maSezeni } from "@/lib/ja";
import { mujPohar } from "@/lib/pripojeni";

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
