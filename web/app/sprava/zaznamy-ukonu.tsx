import { nactiZaznamy } from "@/lib/zaznamy";
import { kdoAKdy, vetaZaznamu } from "@/lib/zaznamy-veta";

/**
 * <b>Kdo co udělal</b> — doklad pro spor (9-rizika, revize webu, nález 6;
 * Filip 11. 12. 2026). Zavřený rozbalovač na konci oddílu, ať nic
 * nepřerovná: čte se jen tehdy, když se někdo ptá „kdo to stáhl?".
 * Kdo záznamy číst nesmí, nedostane nic — ani prázdné záhlaví.
 */
export async function ZaznamyUkonu({ kde }: { kde: { serie: string; zavod?: string } | "web" }) {
  const { stav, zaznamy } = await nactiZaznamy(kde);
  if (stav !== "ok" || !zaznamy) return null;

  return (
    <details className="zaznamy-ukonu">
      <summary>Kdo co udělal</summary>
      {zaznamy.length === 0 ? (
        <p className="prazdno">Zatím nic. Záznam se vede od 12. 12. 2026.</p>
      ) : (
        <ul>
          {zaznamy.map((z) => (
            <li key={z.id}>
              <span className="poznamka">{kdoAKdy(z)}</span> {vetaZaznamu(z)}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
