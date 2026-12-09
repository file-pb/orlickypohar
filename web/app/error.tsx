"use client";

import Link from "next/link";

/**
 * Když spadne načtení dat, návštěvník nemá vidět chybu z Nextu.
 *
 * Nejčastější příčina není chyba v kódu, ale nedostupné API — proto ta
 * nabídka zkusit znovu. Musí to být klientská komponenta, jinak nejde
 * `reset` navázat na tlačítko.
 */
export default function Chyba({ reset }: { error: Error; reset: () => void }) {
  return (
    <>
      {/* Ne „výsledky": tahle stránka chytá chybu kdekoliv, i ve správě
          (revize webu, 3-ux bod 5; `vypadek.tsx` to tak říká od 10. 10.). */}
      <h1>Stránka se teď nedaří načíst</h1>
      <p className="podtitulek">
        Nejspíš je to chvilkový výpadek na naší straně, ne chyba u tebe.
      </p>
      <p className="prazdno">
        <button className="tlacitko" onClick={reset} type="button">
          Zkusit znovu
        </button>
        <br />
        <br />
        Když to nepomůže, zkus to za chvíli znovu, nebo začni na{" "}
        <Link href="/">úvodní stránce</Link>.
      </p>
    </>
  );
}
