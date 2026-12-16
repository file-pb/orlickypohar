import { redirect } from "next/navigation";
import { staraAdresaLodi } from "@/lib/detail-lodi";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

/**
 * <b>Tab Lodě už není</b> (NA9, Filip 15. 12. 2026). Přihlášky se vyřizují
 * v okně regaty (PL6), detail lodi má vlastní adresu `/lode/{id}` a lodě,
 * o kterých v okně regaty rozhodnout nejde, stojí v Kalendáři v kartě
 * „Ročník · na tahu jsi ty".
 *
 * Stará adresa vedla na loď dotazem `?lod=` (kotvu `#lod-…` server nevidí),
 * a ten rozhoduje: s lodí jde na její detail, bez ní do Kalendáře.
 */
export default async function StaraAdresaTabuLode({
  params,
  searchParams,
}: {
  params: Promise<{ serie: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  redirect(staraAdresaLodi((await params).serie, await searchParams));
}
