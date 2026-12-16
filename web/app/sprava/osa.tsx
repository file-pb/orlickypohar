import type { ReactNode } from "react";
import { I, type Ikona } from "./ikony";

/**
 * <b>Osa se zastávkami</b> (`rz-osa`), jedna pro kartu rozjížďky i kartu
 * regaty v Kalendáři (NA13). Počet zastávek je libovolný; výchozí mřížka je
 * na pět.
 */
export type ZastavkaOsy = { klic: string; ikona: Ikona; nazev: string; odznak?: ReactNode };

export function OsaZastavek({
  zastavky,
  ted,
  hotovo,
  barva,
  slovo,
  zrusena,
  mini,
}: {
  zastavky: readonly ZastavkaOsy[];
  ted: string | null;
  hotovo: number;
  barva: string;
  slovo: string | null;
  zrusena?: boolean;
  mini?: boolean;
}) {
  return (
    <ol
      className={`rz-osa${zrusena ? " zrus" : ""}${mini ? " mini" : ""}`}
      style={zastavky.length === 5 ? undefined : { gridTemplateColumns: `repeat(${zastavky.length}, minmax(0, 1fr))` }}
    >
      {zastavky.map((z, i) => {
        const tady = z.klic === ted;
        return (
          <li key={z.klic} className={`rz-z${tady ? ` ted ${barva}` : i < hotovo ? " ok" : ""}`}>
            <span className="rz-kr">
              <I n={z.ikona} />
              {z.odznak}
            </span>
            {!mini && <b>{z.nazev}</b>}
            {!mini && tady && slovo && <small>{slovo}</small>}
          </li>
        );
      })}
    </ol>
  );
}
