import { drobeckySpravy, drobekRegaty, type Drobek } from "@/app/drobecky";
import { polozkyZastavky, prava } from "@/lib/co-smim";
import { nactiJa } from "@/lib/ja";
import { cestaClanku } from "@/lib/novinky-regaty";

/**
 * Domů » Ročník » regata » Novinky » článek. Čistý editor okno regaty
 * nemá, takže mu regata zůstane bez odkazu.
 */
export async function drobeckyNovinekRegaty(
  serie: string,
  zavod: string,
  nazev: string | null,
  clanek?: string,
): Promise<Drobek[]> {
  const regata = drobekRegaty(serie, zavod, nazev);
  const maOkno = polozkyZastavky(prava((await nactiJa()).ja), serie, zavod).some((p) => p.kam === regata.kam);

  return drobeckySpravy(serie, [
    maOkno ? regata : { text: regata.text },
    { text: "Novinky", kam: cestaClanku(serie, { regata: zavod }) },
    ...(clanek ? [{ text: clanek }] : []),
  ]);
}
