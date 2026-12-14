/**
 * Záznam „kdo to udělal" lidsky (Filip 11. 12. 2026). API vydává názvy
 * hodnot, věty skládá web. Bez importů, ať ji test pustí holým node.
 *
 * Slova jsou táž jako na štítcích správy (`app/stav.tsx`,
 * `lib/vysledky.ts`, `lib/co-smim.ts`); neznámá hodnota projde, jak je —
 * lepší holé jméno než prázdný řádek.
 */
export type ZaznamVeta = {
  kdy: string;
  kdo?: string | null;
  predmet: "Regata" | "Rocnik" | "Web" | "Rozjizdka";
  rozjizdka?: number | null;
  co: string;
  ze?: string | null;
  na?: string | null;
  poznamka?: string | null;
};

const SLOVA: Record<string, string> = {
  // stav regaty
  Planovany: "plánováno", Potvrzeny: "termín platí", Vypsany: "vypsáno", Odjety: "odjeto", Zruseny: "zrušeno",
  // stav výsledků rozjížďky
  Navrzeno: "zapisuje se", Schvaleno: "zamčeno", Potvrzeno: "potvrzeno", KRevizi: "v revizi", Eliminovano: "zrušená",
  // role
  Ctenar: "čtenář", Editor: "editor", Organizator: "pořadatel", Rozhodci: "rozhodčí", Spravce: "správce",
};

const slovo = (h?: string | null) => (h ? SLOVA[h] ?? h : "—");
const kod = (h?: string | null) => (h ? h.toUpperCase() : "bez kódu");

/** Co se stalo, jednou větou bez kdo a kdy. */
export function vetaZaznamu(z: ZaznamVeta): string {
  const rozj = z.rozjizdka ? `${z.rozjizdka}. rozjížďka` : "Rozjížďka";
  switch (z.co) {
    case "stav":
      return `Stav regaty: ${slovo(z.ze)} → ${slovo(z.na)}`;
    case "publikace": {
      const co = z.predmet === "Rocnik" ? "Ročník" : "Regata";
      return z.na === "stazeno" ? `${co} stažen${co === "Regata" ? "a" : ""} z webu` : `${co} zveřejněn${co === "Regata" ? "a" : ""} na webu`;
    }
    case "vysledky-regat":
      return z.na === "verejne" ? "Výsledky regat zveřejněny" : "Výsledky regat skryty";
    case "vysledky":
      return `${rozj}: výsledky ${slovo(z.ze)} → ${slovo(z.na)}${z.poznamka ? ` (${z.poznamka})` : ""}`;
    case "kod":
      return `${rozj}, ${z.poznamka ?? "loď"}: ${kod(z.ze)} → ${kod(z.na)}`;
    case "role":
      return z.na
        ? `Udělena role ${slovo(z.na)}: ${z.poznamka ?? ""}`.trim()
        : `Odebrána role ${slovo(z.ze)}: ${z.poznamka ?? ""}`.trim();
    case "pomocnik":
      return `Pomocník u startu a cíle odškrtnut: ${z.poznamka ?? ""}`.trim();
    default:
      return `${z.co}: ${slovo(z.ze)} → ${slovo(z.na)}`;
  }
}

const KDY = new Intl.DateTimeFormat("cs-CZ", {
  timeZone: "Europe/Prague", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit",
});

/** „12. 12. 10:34 · Jan Novák" — kdo prázdný je automat nebo importní token. */
export const kdoAKdy = (z: ZaznamVeta) =>
  `${KDY.format(new Date(z.kdy))} · ${z.kdo ?? "server"}`;
