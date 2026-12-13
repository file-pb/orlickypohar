"use client";

import { useEffect, useMemo, useState } from "react";
import { MapaTrackeru } from "@/app/mapa-trackeru";
import type { Znacka } from "@/app/nacrt/mapa/plavba";
import type { ZaznamRozjizdky } from "@/lib/zaznam";
import { stopyZeZaznamu } from "@/app/sprava/[serie]/tracker/[zavod]/zive";

/**
 * <b>Přehrávka dojeté rozjížďky pod výsledky</b> — NÁVRH (13. 12. 2026,
 * `docs/makety/prehravka-vysledky.html`). Táž mapa a týž převod záznamu
 * jako projednání protestu, jen z veřejného výdeje: co rozhodčí nepustil
 * ven (`vydava: false`), se tu neukáže a sekce mlčí.
 *
 * <b>Načítá se až v prohlížeči.</b> Záznam je o dva řády větší než
 * stránka výsledků; kdo jde jen pro tabulku, nemá ho platit.
 */
export function PrehravkaRozjizdky({
  serie,
  zavod,
  dojete,
  znacky,
}: {
  serie: string;
  zavod: string;
  /** Čísla dojetých rozjížděk, vzestupně. */
  dojete: number[];
  znacky: Znacka[];
}) {
  const [vybrana, setVybrana] = useState(dojete.at(-1) ?? null);
  const [zaznam, setZaznam] = useState<ZaznamRozjizdky | null>(null);
  const [nacitam, setNacitam] = useState(true);
  // Sekce se ukáže, až jedna rozjížďka záznam opravdu vydá. Regata bez
  // trackingu (většina historie) tak o přehrávce nemluví vůbec.
  const [nekdyVydal, setNekdyVydal] = useState(false);

  useEffect(() => {
    if (vybrana === null) return;
    let platne = true;
    setNacitam(true);
    fetch(`/serie/${serie}/zavody/${zavod}/tabule/zaznam/${vybrana}`, { cache: "no-store" })
      .then((o) => (o.ok ? (o.json() as Promise<ZaznamRozjizdky>) : null))
      .then((z) => {
        if (!platne) return;
        setZaznam(z);
        if (z?.vydava && z.lode.length > 0) setNekdyVydal(true);
      })
      .catch(() => {})
      .finally(() => {
        if (platne) setNacitam(false);
      });
    return () => {
      platne = false;
    };
  }, [serie, zavod, vybrana]);

  const stopy = useMemo(() => stopyZeZaznamu(zaznam), [zaznam]);

  if (!nekdyVydal || znacky.length < 2) return null;

  return (
    <section className="prehravka-vysledky" aria-labelledby="prehravka-nadpis">
      <h3 id="prehravka-nadpis">Jak se jelo</h3>
      <p className="poznamka">
        Stopy z telefonů posádek. Posuvníkem pod mapou se vrátíš ke kterékoliv chvíli rozjížďky.
      </p>
      {dojete.length > 1 && (
        <div className="prehravka-rozjizdky" role="group" aria-label="rozjížďka">
          {dojete.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={c === vybrana}
              onClick={() => setVybrana(c)}
            >
              {c}. rozjížďka
            </button>
          ))}
        </div>
      )}
      {nacitam ? (
        <p className="tracker-prazdno">Záznam se načítá…</p>
      ) : stopy.length === 0 ? (
        <p className="tracker-prazdno">Z téhle rozjížďky záznam není.</p>
      ) : (
        <MapaTrackeru znacky={znacky} lode={stopy} kroky />
      )}
    </section>
  );
}
