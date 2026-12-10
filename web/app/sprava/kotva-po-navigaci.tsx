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
    const snimek = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(snimek);
  }, [cesta, dotaz]);

  return null;
}
