"use client";

import { useSyncExternalStore, type ReactNode } from "react";

/**
 * Telefon na výšku i naležato. Revize webu (bod 12) chtěla práh 999 × 561 px,
 * kde písmo tabule klesne pod 10 px — jenže Full HD televize s hustotou 2
 * hlásí 960 × 540 a dostala by místo tabule rozcestník. Tabule je bez
 * regrese (AGENTS.md, pravidlo 8), proto práh jen pro telefon. Stejné číslo stojí v `globals.css` u
 * `.tabule-mala` — CSS skryje tabuli hned při prvním vykreslení, tohle ji
 * po hydrataci vůbec nespustí, ať na telefonu nestahuje data každých pár
 * vteřin pro obrazovku, kterou nikdo nevidí.
 */
const MALA = "(max-width: 759px), (max-height: 459px)";

const odebirej = (zmena: () => void) => {
  const m = window.matchMedia(MALA);
  m.addEventListener("change", zmena);
  return () => m.removeEventListener("change", zmena);
};

export function JenVelka({ children }: { children: ReactNode }) {
  const mala = useSyncExternalStore(
    odebirej,
    () => window.matchMedia(MALA).matches,
    () => false,
  );
  return mala ? null : <div className="tabule-velka">{children}</div>;
}
