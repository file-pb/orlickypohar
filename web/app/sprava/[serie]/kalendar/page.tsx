import { redirect } from "next/navigation";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

/**
 * <b>Kalendář bydlí na adrese ročníku</b> (NA3, 15. 12. 2026). Tahle adresa
 * zanikla už 11. 12. (konzilium nad navigací ročníku, 10. 12. 2026,
 * `docs/konzilium/navigace-rocniku/ZAVER.md`, bod 3; postaveno
 * 11. 12. 2026).
 *
 * Nabízel tytéž kroky jako pata okna regaty a seznam regat podruhé.
 * Rozpustil se v tabu, který se od 15. 12. zase jmenuje *Kalendář*: založení, termín neodjeté regaty, potvrzení
 * termínu, komunitní akce a zveřejnění ročníku jsou tam; termín odjeté
 * a zrušené regaty, zrušení a kroky zpět v patě okna regaty; vypsání
 * v dlaždici *Vypsání závodu*.
 *
 * Stará adresa přesměruje i s dotazem (byznys, *Co se při stavbě zapomene
 * první*: záložky a odkazy z e-mailů nesmějí skončit na 404 a hláška po
 * zápisu nesmí cestou zmizet). `druh=akce` otevře oddíl komunitních akcí.
 * Vzor je stará adresa `/vysledky`.
 */
export default async function StaraAdresaKalendare({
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
  redirect(`/sprava/${encodeURIComponent(serie)}${dotaz.size > 0 ? `?${dotaz}` : ""}${dotaz.get("druh") === "akce" ? "#akce" : ""}`);
}
