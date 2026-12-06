import { notFound } from "next/navigation";
import { ApiNedostupne, nactiVerejnouTrat, nactiZavod, type VerejnaTrat, type ZavodDetail } from "@/lib/api";

/**
 * Co potřebuje každá sekce regaty: detail závodu pro hlavičku a taby, trať
 * kvůli pruhu upozornění a tabu „Trať".
 *
 * <b>Trať se čte na každé sekci, i když ji ta sekce nevykresluje.</b>
 * Přestavba je věta, která platí všude — kdo se dívá na seznam lodí, má
 * vědět, že se trať právě mění. Je to jedno volání na naše vlastní API;
 * sekce za to dostane upozornění, které jinak uvidí jen ten, kdo zrovna
 * stojí na úvodu.
 *
 * <b>Detail se čte bez minutové cache</b> (revize průchodů, Z2, 6. 12.
 * 2026). Předběžné výsledky jdou ven samy hned po dojezdu a opravy před
 * uznáním se mají veřejně ukázat hned — minutu stará odpověď by ukazovala
 * pořadí, které rozhodčí už opravil. Mikrocache před webem drží odpověď
 * deset vteřin pro všechny, takže API to nezatíží (viz `nacti` v `lib/api`).
 *
 * Výpadek API vrací `null` místo detailu, aby stránka mohla ukázat
 * `Vypadek` místo pádu. Trať si výpadek řeší sama (vrací `null`).
 */
export type Zastavka = { detail: ZavodDetail; trat: VerejnaTrat | null };

export async function nactiZastavku(
  serie: string,
  zavod: string,
  /**
   * Která rozjížďka na stránce trati. Ostatní sekce ji nepředávají —
   * potřebují trať jen kvůli pruhu o přestavbě, a tam je jedno která.
   */
  rozjizdka?: number,
): Promise<Zastavka | null> {
  let detail, trat;
  try {
    [detail, trat] = await Promise.all([
      nactiZavod(serie, zavod, true),
      nactiVerejnouTrat(serie, zavod, rozjizdka),
    ]);
  } catch (e) {
    if (e instanceof ApiNedostupne) return null;
    throw e;
  }
  if (!detail) notFound();

  return { detail, trat };
}
