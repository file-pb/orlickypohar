import { cache } from "react";
import { nactiJa } from "@/lib/ja";
import { jenSveZastavky, prava, roleVRocniku, smi, type Udelena } from "@/lib/co-smim";
import { nactiZastavky } from "@/lib/vysledky";
import { nactiPrihlasky } from "@/lib/prihlasky";
import { nactiPrihlaskyRocniku } from "@/lib/prihlasky-rocniku";
import { nactiKalendar } from "@/lib/kalendar";
import { ukolyNaTahu, type Ukol } from "@/lib/na-tahu";

/**
 * Úkony „na tahu jsi ty" pro přihlášeného v ročníku (DR9). Výpočet je
 * v `na-tahu.ts`; tady se jen sežene, co potřebuje.
 *
 * <b>Cache na požadavek</b> (`react/cache`): pruh tabů, řádky regat i Den
 * regaty se ptají na totéž v jednom vykreslení a nemají kvůli tomu volat
 * API třikrát.
 *
 * <b>Výpadek nic nesebere.</b> Badge je připomínka, ne obsah: když se
 * část nepřečte, prostě se nepočítá. Stránka se kvůli tomu nerozbije.
 */
export const nactiNaTahu = cache(async (serie: string): Promise<Ukol[]> => {
  const { ja } = await nactiJa();
  if (!ja) return [];
  const udelena = prava(ja);
  // Bez role v ročníku (čistý editor má jen Novinky) nic nečeká.
  if (roleVRocniku(udelena, serie).every((r) => r.role === "Editor")) return [];

  const { stav, data } = await nactiZastavky(serie).catch(() => ({ stav: "vypadek" as const, data: undefined }));
  if (stav !== "ok" || !data) return [];

  const jenSve = jenSveZastavky(udelena, serie);
  const zastavky = jenSve ? data.filter((z) => jenSve.includes(z.zavod)) : data;
  const dnes = new Date().toISOString().slice(0, 10);

  const [cekaji, uznane, lodeDoPoharu] = await Promise.all([
    cekajiciPrihlasky(udelena, serie, zastavky, dnes),
    uznaneRegaty(serie),
    lodeKeSchvaleni(udelena, serie),
  ]);

  return ukolyNaTahu({ udelena, serie, zastavky, cekaji, uznane, lodeDoPoharu, dnes });
});

/**
 * Přihlášky z webu, o kterých smí rozhodnout ten, kdo se dívá (DR9-5).
 * Rozhoduje `mozneStavy` z API — týž zdroj jako tlačítka na kartě
 * přihlášek (DR14), takže badge nikdy nevede k úkonu, který server odmítne.
 * Vrácené k doplnění čekají na kapitána, ne na správu, takže se nepočítají.
 */
async function cekajiciPrihlasky(
  udelena: Udelena[],
  serie: string,
  zastavky: { zavod: string; stav: string; datum: string }[],
  dnes: string,
): Promise<Map<string, number>> {
  const kandidati = zastavky.filter(
    (z) =>
      z.stav === "Vypsany" &&
      z.datum >= dnes &&
      (smi(udelena, { role: "Organizator", serie, zavod: z.zavod }) || smi(udelena, { role: "Rozhodci", serie })),
  );
  const pocty = await Promise.all(
    kandidati.map(async (z) => {
      const { data } = await nactiPrihlasky(serie, z.zavod).catch(() => ({ data: undefined }));
      const n = data?.lode.filter((l) => l.stav === "Pozadavek" && l.mozneStavy.length > 0).length ?? 0;
      return [z.zavod, n] as const;
    }),
  );
  return new Map(pocty.filter(([, n]) => n > 0));
}

/** Slugy uznaných regat; čte se kalendář, protože jen ten nese čas uznání. */
async function uznaneRegaty(serie: string): Promise<ReadonlySet<string> | null> {
  const { stav, prehled } = await nactiKalendar(serie).catch(() => ({ stav: "vypadek", prehled: undefined }));
  if (stav !== "ok" || !prehled) return null;
  return new Set(prehled.zastavky.filter((z) => z.vysledkyUznanoV != null).map((z) => z.slug));
}

/** Lodě čekající na schválení do poháru; jen pro toho, kdo je smí schválit. */
async function lodeKeSchvaleni(udelena: Udelena[], serie: string): Promise<number | null> {
  if (!smi(udelena, { role: "Rozhodci", serie }) && !smi(udelena, { role: "Organizator", serie })) return null;
  const { stav, data } = await nactiPrihlaskyRocniku(serie).catch(() => ({ stav: "vypadek" as const, data: undefined }));
  return stav === "ok" && data ? data.ceka : null;
}
