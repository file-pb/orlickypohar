import { redirect } from "next/navigation";
import { staraAdresaLodi } from "@/lib/detail-lodi";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

/**
 * Seznam lodí ve správě není (NA9, 15. 12. 2026): detail jedné lodi bydlí
 * na `/lode/{id}`. Dotaz `?lod=` z dřívějška sem ještě vede ze záložek.
 */
export default async function StaraAdresaKapitanu({
  params,
  searchParams,
}: {
  params: Promise<{ serie: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  redirect(staraAdresaLodi((await params).serie, await searchParams));
}
