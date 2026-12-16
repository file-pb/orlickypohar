"use client";

import { useEffect, useRef, useState } from "react";

/** Po téhle době se tlačítko odemkne samo, kdyby odeslání uvázlo na síti. */
const ODEMKNI_PO_MS = 10_000;

/**
 * <b>Odeslat jen jednou.</b> Enter a klepnutí hned po sobě poslaly formulář
 * dvakrát a druhé odeslání skončilo chybou, i když heslo sedělo (Filip,
 * 16. 12. 2026). Druhé se proto nepustí a tlačítko řekne, že se pracuje.
 *
 * Bez javascriptu zůstává obyčejné tlačítko; dvojí odeslání pak srovná
 * server (`odeslat/route.ts`).
 */
export function OdeslatJednou({ popis, behem }: { popis: string; behem: string }) {
  const tlacitko = useRef<HTMLButtonElement>(null);
  const [odeslano, nastavOdeslano] = useState(false);

  useEffect(() => {
    const formular = tlacitko.current?.form;
    if (!formular) return;
    // Mimo stav Reactu: druhé odeslání může přijít dřív, než se překreslí.
    let zamceno = false;
    let casovac: ReturnType<typeof setTimeout> | undefined;

    const odemkni = () => {
      zamceno = false;
      clearTimeout(casovac);
      nastavOdeslano(false);
    };
    const odeslani = (e: SubmitEvent) => {
      if (zamceno) {
        e.preventDefault();
        return;
      }
      zamceno = true;
      nastavOdeslano(true);
      casovac = setTimeout(odemkni, ODEMKNI_PO_MS);
    };

    formular.addEventListener("submit", odeslani);
    // Návrat tlačítkem zpět obnoví stránku z paměti i se zámkem.
    window.addEventListener("pageshow", odemkni);
    return () => {
      clearTimeout(casovac);
      formular.removeEventListener("submit", odeslani);
      window.removeEventListener("pageshow", odemkni);
    };
  }, []);

  return (
    <button ref={tlacitko} type="submit" aria-disabled={odeslano || undefined}>
      {odeslano ? behem : popis}
    </button>
  );
}
