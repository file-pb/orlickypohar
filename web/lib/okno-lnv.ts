/**
 * <b>Lodě na vodě žijí od prezence do uznání výsledků</b> (Filip,
 * 14. 12. 2026, návrh LV-17). Mimo to okno se panel i odkazy na něj
 * schovají: před regatou není co sledovat, po uznání už se na vodě nic
 * neřeší a panel by jen svítil starými stavy.
 *
 * - <b>Začátek</b> je ráno prvního dne regaty (pražské datum), ne první
 *   odbavená loď: pořadatel u prezence potřebuje vidět, kdo nemá telefon
 *   (krok 5), dřív než odbaví první loď (LV-j).
 * - <b>Konec</b> je uznání. Vzaté zpět („v opravě“) panel vrátí, protože
 *   API pak `vysledkyUznanoV` nevydává (LV-k).
 * - Zrušená regata panel nemá.
 *
 * Okno se odvozuje z dat dne, ne z přepínače, takže ho nikdo nezavírá.
 * Skrytí není smazání: polohy a záznam drží retenční pravidla, a záznam
 * pro projednání protestu se čte svou vlastní cestou.
 */
export type OknoLnv =
  | { vidi: true }
  | { vidi: false; proc: "pred"; od: string }
  | { vidi: false; proc: "uznano"; uznanoV: string }
  | { vidi: false; proc: "zrusena" };

export type RadekRegaty = {
  datum: string;
  stav: string;
  vysledkyUznanoV?: string | null;
};

/** Pražské datum „YYYY-MM-DD" okamžiku `ted`. */
export function datumVPraze(ted: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague" }).format(ted);
}

export function oknoLodiNaVode(r: RadekRegaty, ted: number): OknoLnv {
  if (r.stav === "Zruseny") return { vidi: false, proc: "zrusena" };
  if (r.vysledkyUznanoV) return { vidi: false, proc: "uznano", uznanoV: r.vysledkyUznanoV };
  const od = r.datum.slice(0, 10);
  if (datumVPraze(ted) < od) return { vidi: false, proc: "pred", od };
  return { vidi: true };
}

/** Věta pro toho, kdo na panel přijde mimo okno. */
export function vetaMimoOkno(o: Exclude<OknoLnv, { vidi: true }>): string {
  const den = (iso: string) =>
    new Date(iso).toLocaleDateString("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric" });
  const cas = (iso: string) =>
    new Date(iso).toLocaleTimeString("cs-CZ", { timeZone: "Europe/Prague", hour: "numeric", minute: "2-digit" });
  switch (o.proc) {
    case "pred":
      return `Lodě na vodě začnou ráno v den regaty (${den(o.od)}), s prezencí.`;
    case "uznano":
      return `Lodě na vodě skončily uznáním výsledků ${den(o.uznanoV)} v ${cas(o.uznanoV)}.`;
    case "zrusena":
      return "Regata je zrušená, Lodě na vodě nemá.";
  }
}
