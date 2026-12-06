import type { ReactNode } from "react";

/**
 * <b>Druhé klepnutí</b> u úkonu, jehož omyl nejde vrátit jedním klepnutím
 * na téže obrazovce, nebo na ní není vidět (konzilium nad revizí webu,
 * 27. 11. 2026, bod 6).
 *
 * Tvar je pevný a je to celé pravidlo:
 *
 * - <b>rozbalovač, ne dialog</b> — funguje bez javascriptu jako zbytek
 *   správy a nic nepřekrývá;
 * - <b>věta následku v textu</b>, ne v `title`: ten se na dotyku neukáže
 *   a člověk by potvrzoval naslepo;
 * - <b>tlačítko nese předmět</b> („Opravdu odebrat fotku papíru
 *   z 2. rozjížďky", ne holé „Opravdu") — v seznamu lodí je to jediné místo,
 *   kde je vidět, které se úkon týká;
 * - <b>obrysově v barvě zrušeného</b>, nikdy plnou výplní: plné tlačítko
 *   patří na obrazovce jedinému hlavnímu úkonu (bod 15). Vratné
 *   úkony (`nebezpecne={false}`) zůstávají v barvě textu.
 *
 * Třetí klepnutí nikde: tlačítko uvnitř rovnou zapisuje.
 *
 * `children` jsou skrytá pole formuláře a případně pole, která úkon
 * potřebuje (soubor u náhrady fotky).
 */
export function DruheKlepnuti({
  shrnuti,
  veta,
  tlacitko,
  akce,
  nebezpecne = true,
  otevreno = false,
  trida,
  popisek,
  children,
}: {
  /**
   * Záhlaví rozbalovače — sloveso úkonu s trojtečkou, „Odebrat fotku…".
   * U role je to sám štítek role: klepne se na to, co se odebírá.
   */
  shrnuti: ReactNode;
  /** Co se stane, celou větou. */
  veta: ReactNode;
  /** Nápis potvrzujícího tlačítka i s předmětem. */
  tlacitko: string;
  akce: (formular: FormData) => Promise<void>;
  nebezpecne?: boolean;
  /** Rozbalené hned — po odmítnutí, ať rozepsaný úkon nezmizí z očí. */
  otevreno?: boolean;
  /** Třída navíc pro rozbalovač, kde záhlaví vypadá jinak (štítek role). */
  trida?: string;
  /** Jméno záhlaví pro odečítač, když samo záhlaví úkon neřekne. */
  popisek?: string;
  children?: ReactNode;
}) {
  return (
    <details
      className={`druhe-klepnuti${nebezpecne ? " nebezpecne" : ""}${trida ? ` ${trida}` : ""}`}
      open={otevreno || undefined}
    >
      <summary aria-label={popisek}>{shrnuti}</summary>
      <form action={akce}>
        {children}
        <p className="poznamka">{veta}</p>
        <button type="submit">{tlacitko}</button>
      </form>
    </details>
  );
}
