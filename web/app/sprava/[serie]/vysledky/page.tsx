import { redirect } from "next/navigation";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

/**
 * <b>Rozcestník výsledků už není</b> (konzilium nad navigací ročníku,
 * 10. 12. 2026, `docs/konzilium/navigace-rocniku/ZAVER.md`, bod 6).
 *
 * Byl to seznam regat s jiným sloupcem: běžně se pracuje s jednou, aktuální
 * regatou, frontu nese *Co teď* a rozjížďky jedné regaty dlaždice
 * *Rozjížďky* v okně regaty. Stará adresa vede na *Regaty*, ne na *Co teď*:
 * mimo závodní den by tam záložka „Výsledky — správa" přistála v „Teď nic
 * nečeká" a četlo by se to jako „výsledky zmizely". Regaty mají aktuální
 * regatu vždycky.
 *
 * Dotaz se nese dál celý (rizika, kolo 1: přesměrování nesmí spolknout
 * hlášku) a přibude `odkud=vysledky`, podle kterého Regaty jednu sezónu
 * řeknou, kam se výsledky přestěhovaly.
 */
export default async function StaraAdresaVysledku({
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
  dotaz.set("odkud", "vysledky");
  redirect(`/sprava/${encodeURIComponent(serie)}/regaty?${dotaz}`);
}
