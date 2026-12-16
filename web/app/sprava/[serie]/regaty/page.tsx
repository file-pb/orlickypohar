import { redirect } from "next/navigation";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

/**
 * <b>Tab Regaty se jmenuje Kalendář</b> a bydlí na adrese ročníku (NA3-2,
 * Filip 15. 12. 2026). Stará adresa přesměruje i s dotazem: záložky a hláška
 * po zápisu nesmějí cestou zmizet. Kotvu (`#{regata}`) přenese prohlížeč sám.
 *
 * Akce tabu (`akce.ts`) a rozepsaný formulář zůstaly v téhle složce.
 */
export default async function StaraAdresaRegat({
  params,
  searchParams,
}: {
  params: Promise<{ serie: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { serie } = await params;
  const dotaz = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) {
    for (const h of Array.isArray(v) ? v : v === undefined ? [] : [v]) dotaz.append(k, h);
  }
  redirect(`/sprava/${encodeURIComponent(serie)}${dotaz.size > 0 ? `?${dotaz}` : ""}`);
}
