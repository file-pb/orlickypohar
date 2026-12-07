"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { odkazPohledu, type PohledMapky } from "@/lib/pohled-mapky";

/**
 * Posun přiblížené mapky tahem prstem nebo myší, jako v appce (7. 12.
 * 2026). Kreslí se dál na serveru: během tahu se obrázek jen posune,
 * po puštění se načte nový výřez přes adresu (`?mapa=`).
 *
 * Bez přiblížení nedělá nic — tah tam patří rolování stránky. Bez
 * zakladu (veřejná trať, tabule) taky ne.
 */
export function TahMapky({
  zaklad,
  pohled,
  sirka,
  children,
}: {
  zaklad?: string;
  pohled: PohledMapky;
  /** Šířka plátna v jednotkách `viewBox`, kvůli přepočtu z pixelů obrazovky. */
  sirka: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const [posun, setPosun] = useState({ x: 0, y: 0 });
  const aktivni = !!zaklad && pohled.pribl > 0;

  if (!aktivni) return <>{children}</>;

  return (
    <div
      className="tah-mapky"
      style={{ transform: `translate(${posun.x}px, ${posun.y}px)` }}
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (start.current?.id !== e.pointerId) return;
        setPosun({ x: e.clientX - start.current.x, y: e.clientY - start.current.y });
      }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s || !zaklad) return;
        const mx = e.clientX - s.x;
        const my = e.clientY - s.y;
        if (Math.hypot(mx, my) < 6) {
          setPosun({ x: 0, y: 0 });
          return;
        }
        const meritko = sirka / e.currentTarget.getBoundingClientRect().width;
        router.replace(
          odkazPohledu(zaklad, { pribl: pohled.pribl, dx: pohled.dx - mx * meritko, dy: pohled.dy - my * meritko }),
          { scroll: false },
        );
      }}
      onPointerCancel={() => {
        start.current = null;
        setPosun({ x: 0, y: 0 });
      }}
    >
      {children}
    </div>
  );
}
