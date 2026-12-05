import { pruhUznani, type UznaniVerejne } from "@/lib/uznani-pruh";

/**
 * <b>Stavový pruh uznání</b> nad tabulkou výsledků (ZAVER, bod 7): jeden
 * tvar, jeden zdroj slov (`lib/uznani-pruh.ts`), tři místa — stránka
 * regaty, tabule a správa.
 *
 * Předběžné mají přerušovaný obrys, uznané plný tenký pruh v `--voda`.
 * <b>Rozlišení nestojí jen na barvě</b>: liší se i obrys a první slovo.
 * Patří <b>nad</b> tabulku — věta pod tabulkou se na 390 pt nepřečte.
 */
export function PruhUznani({
  uznani,
  kde = "verejne",
}: {
  uznani: UznaniVerejne | null | undefined;
  kde?: "verejne" | "sprava";
}) {
  const p = pruhUznani(uznani, kde);
  return (
    <div className={`pruh-uznani ${p.druh}`} role="status">
      <b>{p.titulek}</b>
      <span className="radek">{p.radek}</span>
      {p.oprava && <span className="radek oprava">{p.oprava}</span>}
    </div>
  );
}
