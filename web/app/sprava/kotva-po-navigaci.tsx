"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

/**
 * <b>Doskočí na kotvu i po měkké navigaci</b> (10. 12. 2026).
 *
 * Akce správy se vracejí na místo, kde člověk stál: `#lod-8`, `#uznani`,
 * `#stav-regaty`, `#termin-…`. Bez javascriptu formulář odejde obyčejně
 * a kotvu najde prohlížeč sám. S javascriptem ale přesměrování ze serverové
 * akce udělá Next měkce a změnu jen dotazu na téže stránce kotvou
 * neposune. Změřeno na 390 px: hláška u detailu lodi na y 2 396, stránka
 * zůstala na y 363. Hláška o odmítnutém zápisu tak ležela tři obrazovky
 * pod místem, kde ji nikdo neviděl (konzilium nad navigací ročníku,
 * rizika, kolo 1).
 *
 * Nic nevykresluje. Po každé změně cesty nebo dotazu najde prvek podle
 * kotvy a posune k němu, až ho React vykreslí.
 */
export function KotvaPoNavigaci() {
  const cesta = usePathname();
  const dotaz = useSearchParams();

  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const snimek = requestAnimationFrame(() => doskoc(id, false));
    return () => cancelAnimationFrame(snimek);
  }, [cesta, dotaz]);

  // Odkaz na <b>tutéž</b> adresu, na které člověk stojí, nezmění cestu ani
  // dotaz, takže efekt výš neproběhne. Typicky: loď otevřená z adresy
  // (`?lod=6#lod-6`), člověk ji sbalí a klepne na odkaz k ní znovu — a nic
  // (Filip, 12. 12. 2026: „nefunguje to opakovaně"). Tady se to dožene.
  useEffect(() => {
    const klik = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.target) return;
      const kam = new URL(a.href, window.location.href);
      if (kam.origin !== window.location.origin || kam.pathname !== window.location.pathname) return;
      if (kam.search !== window.location.search || !kam.hash) return;
      const id = decodeURIComponent(kam.hash.slice(1));
      setTimeout(() => doskoc(id, true), 0);
    };
    document.addEventListener("click", klik);
    return () => document.removeEventListener("click", klik);
  }, []);

  return null;
}

/**
 * Posune ke kotvě a <b>rozbalí ji</b>. `open` u `<details>` drží React z
 * vlastnosti; když ji člověk ručně sbalí a server pošle tutéž hodnotu znovu,
 * React DOM nepřepíše a cíl zůstane zavřený. Proto se otevře tady: sám cíl,
 * jeho přímé `<details>` a všechny `<details>` nad ním.
 *
 * Po přesměrování z akce (`klepnuti = false`) se cíl, který je sám
 * `<details>`, neotevírá: `#termin-…` nebo `#stav-regaty` se po uložení
 * mají zavřít, jak je server vykreslí. Otevře se jen obal kolem kotvy
 * (řádek lodi `#lod-…`) a co je nad ní.
 */
function doskoc(id: string, klepnuti: boolean) {
  const cil = document.getElementById(id);
  if (!cil) return;
  const vlastni = cil instanceof HTMLDetailsElement ? cil : cil.querySelector(":scope > details");
  if (vlastni instanceof HTMLDetailsElement && (klepnuti || vlastni !== cil)) vlastni.open = true;
  for (let d = cil.parentElement?.closest("details"); d; d = d.parentElement?.closest("details")) d.open = true;
  cil.scrollIntoView({ block: "start" });
}
