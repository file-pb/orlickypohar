import type { Metadata } from "next";
import { UKAZKOVE_SERIE } from "@/lib/ukazka";

/**
 * **Ukázkový ročník vyhledávačům nedáváme** (konzilium vstup-navstevnika,
 * 11. 12. 2026): ročník nanečisto má skutečná jména lodí a vymyšlené
 * výsledky. Kdo ho najde ve vyhledávání, pruh *Ukázková data* už neuvidí
 * v náhledu, jen „Loď X skončila třetí". Platí pro všechny stránky pod
 * ročníkem — regaty, pořadí, lodě i tabuli; stránka, která si `robots`
 * nastaví sama, to přebije.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return UKAZKOVE_SERIE.includes(slug) ? { robots: { index: false, follow: false } } : {};
}

export default function RocnikLayout({ children }: { children: React.ReactNode }) {
  return children;
}
