import { nactiJa } from "@/lib/ja";
import { prava, smi } from "@/lib/co-smim";
import { adresaDetailuLodi, klicLodi } from "@/lib/detail-lodi";
import { nactiLode, type LodSpravy } from "@/lib/lode-sprava";
import { lodeRocniku } from "@/lib/pripojeni";
import { nactiPrihlaskyRocniku, type PrihlaskaRocniku } from "@/lib/prihlasky-rocniku";

/**
 * Cesty na detail lodi z veřejných stránek ročníku (NA9-2, NA9-5). Jen pro
 * rozhodčího a správce ročníku; ostatním `null` a stránka vypadá jako dřív.
 *
 * Veřejné tabulky id lodi nenesou, páruje se proto jménem v kategorii.
 * Jméno se bere ze dvou míst: veřejný seznam ročníku má jméno, pod kterým
 * loď v tom ročníku jela, správní to dnešní hned po přejmenování.
 */
export async function nactiDetailyLodi(serie: string): Promise<{
  odkaz: (kategorie: string, lod: string) => string | undefined;
  /** Lodě, které veřejný seznam neukazuje: čekající, vrácené, deaktivované, odmítnuté. */
  mimoPohar: PrihlaskaRocniku[];
  /** Stav kapitánství; prázdné pro toho, koho kapitánské API nepustí. */
  kapitani: Map<string, LodSpravy>;
} | null> {
  const { ja } = await nactiJa();
  if (!ja || !smi(prava(ja), { role: "Rozhodci", serie })) return null;

  const [prihlasky, verejne, kapitani] = await Promise.all([
    nactiPrihlaskyRocniku(serie).catch(() => ({ data: undefined })),
    lodeRocniku(serie),
    nactiLode(serie).catch(() => ({ data: undefined })),
  ]);
  const lode = prihlasky.data?.lode ?? [];
  const id = new Map([
    ...verejne.map((l) => [klicLodi(l.kategorie, l.nazev), l.lodId] as const),
    ...lode.map((l) => [klicLodi(l.kategorie, l.lod), l.lodId] as const),
  ]);

  return {
    odkaz: (kategorie, lod) => {
      const lodId = id.get(klicLodi(kategorie, lod));
      return lodId ? adresaDetailuLodi(serie, lodId) : undefined;
    },
    mimoPohar: lode.filter((l) => l.stav !== "Schvalena"),
    kapitani: new Map((kapitani.data ?? []).map((l) => [klicLodi(l.kategorie, l.nazev), l])),
  };
}
