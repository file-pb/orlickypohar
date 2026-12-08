import { redirect } from "next/navigation";
import { nactiJa } from "@/lib/ja";
import { prava } from "@/lib/co-smim";
import { kamPoPrihlaseni } from "@/lib/kam-po-prihlaseni";

// Závisí na tom, kdo se přihlásil.
export const dynamic = "force-dynamic";

/**
 * Rozcestí hned po přihlášení bez konkrétního cíle (`lib/kam-po-prihlaseni.ts`).
 * Nic nevykresluje, jen pošle dál. Bez sezení — přihlášení se nepovedlo
 * nebo už vypršelo — vede na úvod.
 */
export default async function PoPrihlaseni() {
  const { ja } = await nactiJa();
  if (!ja) redirect("/");
  redirect(kamPoPrihlaseni(prava(ja).map((u) => u.role)));
}
