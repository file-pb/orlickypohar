/** Věta o frontě e-mailů ve správě. Bez importů, ať ji test pustí holým node. */
export type StavPostyVeta = {
  zapnuto: boolean;
  ceka: number;
  dalsiDavkaV?: string | null;
};

const hodiny = new Intl.DateTimeFormat("cs-CZ", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Europe/Prague",
});

/** Věta pod čísly: kdy odejde, co čeká. Čistá funkce kvůli testu. */
export function vetaPosty(p: StavPostyVeta): string {
  if (!p.zapnuto)
    return p.ceka > 0
      ? "Pošta je vypnutá — chybí heslo k poštovnímu serveru. Maily čekají a odejdou, až přibude."
      : "Pošta je vypnutá — chybí heslo k poštovnímu serveru.";
  if (p.ceka === 0) return "Nic nečeká. Co přibude, odejde do minuty.";
  if (p.dalsiDavkaV)
    return `Dávka je vyčerpaná. Další maily odejdou v ${hodiny.format(new Date(p.dalsiDavkaV))}.`;
  return "Odejdou do minuty.";
}
