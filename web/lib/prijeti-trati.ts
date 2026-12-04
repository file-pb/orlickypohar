/**
 * Přijetí trati — <b>kopie z appky</b> (`app/src/lib/stavba/prijeti.ts`).
 *
 * Blok „Přijetí trati" má na webu stejný tvar jako ve staviteli v appce
 * (Filip, 4. 12. 2026: *„sjednotit … abychom to měli jednotný"*): štítek
 * stavu, seznam podmínek, jedno hlavní tlačítko. Co kdo smí, říká server
 * (`smi*` v `TratDto`), ne tenhle modul. Když se pravidla v appce změní,
 * změň je i tady.
 *
 * <b>Rozdíl proti appce</b>: web nemá frontu úkonů bez signálu, takže
 * podmínka „čeká na signál" tu nikdy nevznikne (`cekaNaSignal` je 0),
 * a přestavba má vlastní fázi — appka ji ukazuje jako rozestavěnou, web
 * dřív psal „Přestavuje se" a to se ztratit nemá.
 */
import type { Trat } from "./trat";

type Prvek = { typ: string; smer?: string | null };

export type FazePrijeti = "stavi" | "prestavba" | "vraceno" | "ceka" | "prijato";

export function fazePrijeti(trat: Pick<Trat, "stav" | "duvodVraceni">): FazePrijeti {
  if (trat.stav === "Prijato") return "prijato";
  if (trat.stav === "Hotovo") return "ceka";
  if (trat.duvodVraceni) return "vraceno";
  return trat.stav === "Prestavba" ? "prestavba" : "stavi";
}

export type Podminka = { ok: boolean; veta: string; pozn?: string; ceka?: boolean };

/**
 * Co trati chybí k přijetí. <b>Neblokuje</b>: hotovo jde hlásit i tak
 * a rozhodčí rozhodne sám — seznam mu jen řekne, nač se dívá.
 */
export function podminkyPrijeti(prvky: readonly Prvek[], cekaNaSignal = 0): Podminka[] {
  const start = prvky.find((p) => p.typ === "Start");
  const cil = prvky.some((p) => p.typ === "Cil");
  const znacek = prvky.filter((p) => p.typ !== "Start" && p.typ !== "Cil").length;
  const ven: Podminka[] = [
    start
      ? { ok: true, veta: "Start postavený", pozn: start.smer ? `směr ${start.smer}` : undefined }
      : { ok: false, veta: "Start ještě není", pozn: "Pípni oba konce startovní linie." },
    cil
      ? { ok: true, veta: "Cíl postavený" }
      : { ok: false, veta: "Cíl ještě není", pozn: "Pípni cíl, nebo ho dej na start." },
    znacek > 0
      ? {
          ok: true,
          // Tvar čísla opravený proti appce, která píše „3 značek".
          veta:
            znacek === 1
              ? "1 značka na trati"
              : znacek < 5
                ? `${znacek} značky na trati`
                : `${znacek} značek na trati`,
        }
      : { ok: false, veta: "Na trati není žádná značka" },
  ];
  if (start && !start.smer)
    ven.push({ ok: false, veta: "Start nemá směr", pozn: "Bez směru se nepozná strana konců linie." });
  if (cekaNaSignal > 0)
    ven.push({
      ok: false,
      ceka: true,
      veta: cekaNaSignal === 1 ? "1 úkon čeká na signál" : `${cekaNaSignal} úkonů čeká na signál`,
      pozn: "Odešle se sám. Rozhodčí ho zatím nevidí.",
    });
  return ven;
}

/** Nejčastější důvody vrácení jedním klepnutím; vlastní věta zůstává. */
export const DUVODY_VRACENI = [
  "Návětrná je moc blízko",
  "Posunout start",
  "Chybí bóje",
  "Jiné pořadí",
] as const;
