import { cookies } from "next/headers";
import type { Role } from "@/lib/sprava";

/**
 * Co se má po zápisu ukázat a nese to e-mail: rozepsané udělení, které
 * server odmítl, a odebraná role pro „Vrátit roli" (NA15). Žije deset minut
 * v httpOnly cookie — <b>e-mail do adresy nepatří</b>, zůstal by v historii
 * prohlížeče i v logu.
 */
export const PAMET_ROLI = "op_role";

export type PametRoli = {
  serie: string;
  druh: "rozepsane" | "odebrano";
  email?: string;
  role?: Role;
  zavod?: string;
  kdo?: string;
  /** Hláška API u odmítnutého udělení — i v ní stojí e-mail. */
  chyba?: string;
};

export async function nactiPamet(serie: string): Promise<PametRoli | null> {
  const hodnota = (await cookies()).get(PAMET_ROLI)?.value;
  if (!hodnota) return null;
  try {
    const p = JSON.parse(hodnota) as PametRoli;
    return p.serie === serie ? p : null;
  } catch {
    return null;
  }
}
