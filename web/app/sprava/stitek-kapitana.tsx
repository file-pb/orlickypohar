import type { LodSpravy } from "@/lib/lode-sprava";

/**
 * Co u lodi chybí správci: kapitán, jeho potvrzení nebo značka půjčovní.
 * Loď v pořádku štítek nemá. Nesou ho Lodě ročníku i detail lodi — tab,
 * ve kterém byl dřív, zmizel (NA9, 15. 12. 2026).
 */
export function StitekKapitana({ lod }: { lod: LodSpravy }) {
  if (lod.pujcovni) return null;
  // Podnět ze stolu prezence (konzilium půjčovní lodi, bod 4): loď bez
  // značky dostala QR na regatu a její kormidelník není majitel.
  if (lod.vypadaJakoPujcovni)
    return (
      <span
        className="stitek"
        title={`${lod.nazev} vypadá jako půjčovní: u stolu prezence dostala QR na regatu a kormidelník není majitel. Značku půjčovní nastavíš v detailu lodi.`}
      >
        vypadá jako půjčovní
      </span>
    );
  if (!lod.maKapitana) return <span className="stitek">bez kapitána</span>;
  if (lod.keKontrole) return <span className="stitek">kapitán ke kontrole</span>;
  return null;
}
