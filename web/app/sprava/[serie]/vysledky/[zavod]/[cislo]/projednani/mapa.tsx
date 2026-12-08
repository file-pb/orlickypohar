"use client";

import { useEffect, useMemo, useState } from "react";
import { MapaTrackeru } from "@/app/mapa-trackeru";
import type { Znacka } from "@/app/nacrt/mapa/plavba";
import type { Poloha } from "@/lib/voda";
import type { ZaznamRozjizdky } from "@/lib/zaznam";
import { stopyZeZaznamu } from "@/app/sprava/[serie]/tracker/[zavod]/zive";

/**
 * <b>Záznam tras jedné rozjížďky</b> k projednání protestu (R11). Táž mapa
 * i týž zdroj jako záznam v trackeru, jen bez přepínače: komise se dívá na
 * rozjížďku, o které se vede spor. Posuvníkem se vrátí k okamžiku sporu.
 */
export function MapaZaznamu({
  serie,
  zavod,
  cislo,
  znacky,
  trasa,
  spojnice,
}: {
  serie: string;
  zavod: string;
  cislo: number;
  znacky: Znacka[];
  trasa: Poloha[];
  spojnice: Record<number, Poloha[][]>;
}) {
  const [zaznam, setZaznam] = useState<ZaznamRozjizdky | null>(null);
  const [nacitam, setNacitam] = useState(true);

  useEffect(() => {
    let platne = true;
    fetch(`/sprava/${serie}/tracker/${zavod}/zaznam/${cislo}`, { cache: "no-store" })
      .then((o) => (o.ok ? (o.json() as Promise<ZaznamRozjizdky>) : null))
      .then((z) => {
        if (platne) setZaznam(z);
      })
      .catch(() => {})
      .finally(() => {
        if (platne) setNacitam(false);
      });
    return () => {
      platne = false;
    };
  }, [serie, zavod, cislo]);

  const stopy = useMemo(() => stopyZeZaznamu(zaznam), [zaznam]);

  if (nacitam) return <p className="tracker-prazdno">Záznam se načítá…</p>;
  if (stopy.length === 0)
    return (
      <p className="tracker-prazdno">
        Z téhle rozjížďky nepřišla žádná stopa — buď se nikdo nehlásil, nebo se záznam nedaří
        načíst.
      </p>
    );
  return <MapaTrackeru znacky={znacky} lode={stopy} trasa={trasa} spojnice={spojnice} />;
}
