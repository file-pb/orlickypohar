import { redirect } from "next/navigation";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

/**
 * <b>Kapitáni už vlastní tab nemají</b> (konzilium nad navigací ročníku,
 * etapa 3, 10. 12. 2026, `docs/konzilium/navigace-rocniku/ZAVER.md`,
 * bod 4).
 *
 * Kdo patří k lodi a kdo je kapitán, je teď oddíl detailu lodi v tabu
 * *Lodě*. Tatáž loď na dvou obrazovkách znamenala dvě výšky řádku a dvě
 * místa, kde hledat. Stará adresa vede na detail téže lodi i s dotazem
 * (hláška `chyba`/`stav` nesmí přesměrováním zmizet) a s kotvou;
 * doskočí na ni `KotvaPoNavigaci` v layoutu správy i po měkké navigaci.
 */
export default async function StaraAdresaKapitanu({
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
  const lod = Number(dotaz.get("lod"));
  const kotva = Number.isInteger(lod) && lod > 0 ? `#lod-${lod}` : "";
  const cesta = `/sprava/${encodeURIComponent(serie)}/prihlasky`;
  redirect(`${cesta}${dotaz.size > 0 ? `?${dotaz}` : ""}${kotva}`);
}
