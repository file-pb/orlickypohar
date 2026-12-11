"use client";

import { useEffect } from "react";

/**
 * Předvyplní kód z QR. QR nese `/pripojeni#kod=…` — kotvu prohlížeč serveru
 * neposílá, takže kód nekončí v logu proxy (`lib/kod-v-cookie.ts`). Přečíst
 * ji jde jen tady, v prohlížeči; bez javascriptu se kód opíše z papíru jako
 * dřív. Po přečtení se kotva z adresy smaže, ať nezůstane v historii.
 *
 * Nic se neodesílá samo: připojení má člověk potvrdit tlačítkem.
 */
export function KodZKotvy({ pole }: { pole: string }) {
  useEffect(() => {
    const kod = /(?:^#|&)kod=([^&]+)/.exec(window.location.hash)?.[1];
    if (!kod) return;
    const vstup = document.getElementById(pole) as HTMLInputElement | null;
    if (vstup && !vstup.value) vstup.value = decodeURIComponent(kod);
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }, [pole]);
  return null;
}

/**
 * Krok 1 průvodce nemá pole na kód. Přišel-li člověk z QR (`#kod=`), přeskočí
 * otázku a jde rovnou na formulář — kotva jde s ním, server ji neuvidí.
 */
export function KotvaNaFormular() {
  useEffect(() => {
    if (/(?:^#|&)kod=/.test(window.location.hash)) {
      window.location.replace("/pripojeni?jedu=stale" + window.location.hash);
    }
  }, []);
  return null;
}
