import { cache } from "react";
import { nactiJa } from "@/lib/ja";
import { jenSveZastavky, prava, roleVRocniku, smi, type Udelena } from "@/lib/co-smim";
import { nactiZastavky } from "@/lib/vysledky";
import { nactiPrihlasky } from "@/lib/prihlasky";
import { nactiPrihlaskyRocniku } from "@/lib/prihlasky-rocniku";
import { nactiKalendar, type PrehledZastavek } from "@/lib/kalendar";
import { nactiRocnik } from "@/lib/rocnik";
import { datum } from "@/app/datum";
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

  const [prihlasky, kalendar, rocnik, lode] = await Promise.all([
    cekajiciPrihlasky(udelena, serie, zastavky, dnes),
    prehledKalendare(serie),
    nactiRocnik(serie).catch(() => ({ rocnik: undefined })),
    lodeRocniku(udelena, serie),
  ]);

  return ukolyNaTahu({
    udelena,
    serie,
    zastavky,
    cekaji: prihlasky.pocty,
    uznane: kalendar && new Set(kalendar.zastavky.filter((z) => z.vysledkyUznanoV != null).map((z) => z.slug)),
    zverejnitRocnik: rocnik.rocnik ? rocnik.rocnik.smiPublikovat && !rocnik.rocnik.publikovano : false,
    kPotvrzeni: (kalendar?.zastavky ?? [])
      .filter((z) => (z.druh ?? "Pohar") === "Pohar" && z.stav === "Planovany" && z.mozneStavy.includes("Potvrzeny"))
      .map((z) => ({ slug: z.slug, text: `${z.nazev} (${datum(z.datum, z.datumKonce)})` })),
    // Loď s čekající přihláškou na regatu schválí její přihláška (PL6);
    // tady by byla podruhé.
    lodeDoPoharu: lode.filter((l) => l.stav === "Ceka" && l.moznosti.length > 0 && !prihlasky.lode.has(l.lodId)),
    lodeKPrevzeti: lode.filter((l) => l.stav !== "Ceka" && l.prevzeti && l.smiPredat),
    dnes,
  });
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
): Promise<{ pocty: Map<string, number>; lode: Set<number> }> {
  const kandidati = zastavky.filter(
    (z) =>
      z.stav === "Vypsany" &&
      z.datum >= dnes &&
      (smi(udelena, { role: "Organizator", serie, zavod: z.zavod }) || smi(udelena, { role: "Rozhodci", serie })),
  );
  const pocty = await Promise.all(
    kandidati.map(async (z) => {
      const { data } = await nactiPrihlasky(serie, z.zavod).catch(() => ({ data: undefined }));
      const lode = data?.lode.filter((l) => l.stav === "Pozadavek" && l.mozneStavy.length > 0) ?? [];
      return [z.zavod, lode.map((l) => l.lodId)] as const;
    }),
  );
  return {
    pocty: new Map(pocty.filter(([, l]) => l.length > 0).map(([zavod, l]) => [zavod, l.length])),
    lode: new Set(pocty.flatMap(([, l]) => l)),
  };
}

/** Kalendář ročníku: jen on nese čas uznání a co smí kdo s termínem. */
async function prehledKalendare(serie: string): Promise<PrehledZastavek | null> {
  const { stav, prehled } = await nactiKalendar(serie).catch(() => ({ stav: "vypadek", prehled: undefined }));
  return stav === "ok" && prehled ? prehled : null;
}

/**
 * Přihlášky lodí do ročníku; jen pro toho, koho k nim server pustí. Převzetí
 * lodi, jejíž majitel má účet, rozhoduje jen rozhodčí (`PrevzetiLodi.cs`).
 */
async function lodeRocniku(udelena: Udelena[], serie: string) {
  if (!smi(udelena, { role: "Rozhodci", serie }) && !smi(udelena, { role: "Organizator", serie })) return [];
  const { stav, data } = await nactiPrihlaskyRocniku(serie).catch(() => ({ stav: "vypadek" as const, data: undefined }));
  if (stav !== "ok" || !data) return [];
  return data.lode.map((l) => ({ ...l, smiPredat: data.role === "Rozhodci" || !l.ucet }));
}
