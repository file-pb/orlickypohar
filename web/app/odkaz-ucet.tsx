"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UCET } from "@/lib/slovnik-kapitana";

/**
 * <b>Účet v hlavičce</b> (konzilium vstup návštěvníka, 7. 12. 2026, ZAVER
 * bod 1 a G1). Podstatné jméno místo „Přihlásit“: jachtař čte přihlásit
 * jako přihlášku lodi a z hlavičky pak hledal cestu, která tudy nevede.
 *
 * Nese `?kam=` stránky, na které člověk stojí, ať se po přihlášení vrátí
 * tam, odkud přišel. Z úvodu `kam` nenese: o návratu rozhodne role
 * (`lib/kam-po-prihlaseni.ts` — správa, nebo Moje lodě). Z přihlašovacích
 * stránek samých `kam` nenese, jinak by se návrat zacyklil.
 *
 * Klientský kvůli jedinému údaji, aktuální cestě (stejně jako `OdkazJinam`).
 */
export function OdkazUcet() {
  const cesta = usePathname() ?? "/";
  const kam = cesta === "/" || cesta.startsWith("/prihlaseni") ? null : cesta;
  return <Link href={kam ? `/prihlaseni?kam=${encodeURIComponent(kam)}` : "/prihlaseni"}>{UCET}</Link>;
}
