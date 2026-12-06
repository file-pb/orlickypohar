/**
 * <b>Náhled sdíleného odkazu</b> (konzilium vstup návštěvníka, 7. 12. 2026,
 * G10). Odkaz poslaný do WhatsAppu nebo na Facebook ukáže fotku z Orlíku,
 * ne snímek obrazovky s daty — ukázkové pořadí by se v klubových skupinách
 * drželo v mezipaměti i po úklidu. Popis se skládá z dat, takže nikdy
 * neslibuje víc než stránka.
 *
 * Next skládá `openGraph` mělce: stránka, která nastaví vlastní, musí
 * obrázek přidat sama. Proto `nahled()` a ne jen výchozí hodnota v layoutu.
 */
export const OBRAZEK_NAHLEDU = [
  { url: "/foto/hero.jpg", alt: "Závodní plachetnice v náklonu na Orlické přehradě" },
];

export function nahled(title: string, description: string) {
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: "Orlický pohár",
      locale: "cs_CZ",
      type: "website" as const,
      images: OBRAZEK_NAHLEDU,
    },
  };
}

/** „1 regata, 3 regaty, 9 regat“. */
export function regat(n: number): string {
  if (n === 1) return "1 regata";
  if (n >= 2 && n <= 4) return `${n} regaty`;
  return `${n} regat`;
}
