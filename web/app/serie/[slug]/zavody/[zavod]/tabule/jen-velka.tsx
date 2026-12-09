"use client";

import { useSyncExternalStore, type ReactNode } from "react";

/**
 * Práh, pod kterým je písmo tabule menší než 10 px (revize webu, bod 12):
 * telefon na výšku i naležato. Stejné číslo stojí v `globals.css` u
 * `.tabule-mala` — CSS skryje tabuli hned při prvním vykreslení, tohle ji
 * po hydrataci vůbec nespustí, ať na telefonu nestahuje data každých pár
 * vteřin pro obrazovku, kterou nikdo nevidí.
 */
const MALA = "(max-width: 999px), (max-height: 561px)";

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
