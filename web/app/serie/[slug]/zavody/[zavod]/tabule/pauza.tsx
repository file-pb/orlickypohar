"use client";

import { Znak } from "@/app/logo";
import { NazevZavodu } from "@/app/tabule-nazev";
import { ZnakTridy } from "@/app/tridy";
import type { PoradiKategorie } from "@/lib/api";
import { casomira } from "@/lib/rozjizdky-tabule";
import { LODE, pocet } from "@/lib/tabule-slova";
import { vetaTridy, vetaZastavek } from "@/lib/o-co-se-jede";
import type { Snimek } from "@/lib/tabule";
import Link from "next/link";
import { useRef } from "react";

import { Infopanel } from "./infopanel";
import { useKolikRadku } from "./kolik-radku";

/**
 * <b>Podoba „pauza"</b> (konzilium Režie tabule, S9).
 *
 * Pauza mezi rozjížďkami je u okruhové trati čtvrt hodiny, u Izolepy
 * a Fcanceru se čeká na dojezdy z dálky <b>hodinu a půl</b>. Smyčka
 * „75 s pořadí, 30 s záznam" se v ní nezopakovala sedmnáctkrát, ale až
 * sedmdesátkrát — a na jedinou otázku, kterou v pauze divák má, přitom
 * neodpověděla ani jednou.
 *
 * Drží proto dvě věci:
 *
 * 1. <b>Kdy se zase pojede</b>, jako největší věc na obrazovce. Tabule to
 *    uměla spočítat (`casomira`), jen to vycházelo jako panýlek v rohu mapy.
 * 2. <b>Pohár.</b> Pauza je jediná část dne, kdy má divák kapacitu
 *    dozvědět se, o co se celý den hraje (insider i fanoušek shodně).
 *
 * Posun v poháru se bere z `poradiPred` — pořadí před poslední zastávkou,
 * které API vydává a stránka `/poradi` už kreslí. Konzilium ho mělo za
 * chybějící vstup; v API byl celou dobu.
 */
/**
 * Vršek podoby: vývěska vlevo, značka a název vpravo. Tentýž u pauzy
 * i u shrnutí poháru — tabule se mezi podobami přepíná sama a divák u ní
 * nesedí od rána, takže přeskládaný vršek by se musel číst znovu.
 */
export function VrchPodoby({ snimek, ted }: { snimek: Snimek; ted: number }) {
  return (
    <div className="tabule-pauza-vrch">
      <Infopanel zpravy={snimek.zpravy} ted={ted} />
      <header>
        <Link href="/" className="tabule-vysledky-znak" aria-label="Zpět na Orlický pohár">
          <Znak />
        </Link>
        <h1>
          <NazevZavodu text={snimek.nazev} zarovnani="vlevo" />
        </h1>
      </header>
    </div>
  );
}

export function Pauza({
  snimek,
  ted,
  poradi,
}: {
  snimek: Snimek;
  ted: number;
  poradi: PoradiKategorie[] | null;
}) {
  const hodiny = casomira(snimek, ted);
  const kategorie = (poradi ?? []).filter((k) => k.lode.length > 0);
  /*
    Kolik lodí se do karty vejde, se MĚŘÍ. Výška scény není daná:
    ukrajuje z ní pruh upozornění (tři zprávy stojí 255 px), spodní pás
    i pás pořadí série, takže tři řádky z desky se někdy vejdou a jindy
    ne. Pod jednu loď se neklesá — to už by karta neřekla nic.
  */
  const karty = useRef<HTMLDivElement>(null);
  const radku = useKolikRadku(karty, ".tabule-pauza-trida ol", {
    min: 1,
    max: POHAR_LODI,
    vychozi: POHAR_LODI,
  });

  return (
    <section className="tabule-pauza">
      <VrchPodoby snimek={snimek} ted={ted} />

      <p className="tabule-pauza-cas" data-prechod="">
        {hodiny ? (
          <>
            {/* Popisek musí sedět na to, co je pod ním: „další start"
                nad časem procedury by lhal o pět minut. Běžící procedura
                odpočítává, čekající říká, v kolik začne. */}
            <span className="tabule-pauza-druh">
              {hodiny.druh === "procedura" ? "do startu" : "startovní procedura ve"}
            </span>
            <strong>{hodiny.text.replace(/^(startovní procedura|procedura ve) /, "")}</strong>
          </>
        ) : (
          <>
            <span className="tabule-pauza-druh">pauza</span>
            <strong>čeká se na pokyn</strong>
          </>
        )}
      </p>

      {kategorie.length > 0 && (
        <div className="tabule-pauza-pohar">
          <h2>
            O co se jede
            <span>{vetaZastavek()}</span>
          </h2>
          <div className="tabule-pauza-tridy" ref={karty}>
            {kategorie
              .filter((k) => k.kategorie !== "Celkem")
              .map((k) => (
                <div key={k.kategorie} className="tabule-pauza-trida">
                  <h3>
                    <ZnakTridy nazev={k.kategorie} />
                    {k.kategorie}
                    <span className="tabule-pauza-pocet">
                      {pocet(k.lode.length, LODE)} ve třídě
                    </span>
                  </h3>
                  <ol>
                    {k.lode.slice(0, radku).map((l, i) => {
                      // Posun proti stavu před poslední zastávkou. Nula se
                      // nekreslí: šipka u každého řádku by neřekla nic.
                      const posun =
                        typeof l.poradiPred === "number" ? l.poradiPred - l.poradiPoSkrtu : 0;
                      return (
                        <li key={l.lod} className={i === 0 ? "vede" : undefined}>
                          {/* Vedoucí má štít jako na desce, zbytek číslo:
                              v poháru se hraje o první místo a ostatní
                              řádky jsou kontext. */}
                          <b>{i === 0 ? <span className="tabule-pauza-stit">1</span> : `${l.poradiPoSkrtu}.`}</b>
                          <span className="lod">{l.lod}</span>
                          {posun !== 0 && (
                            <span className={posun > 0 ? "posun nahoru" : "posun dolu"}>
                              {posun > 0 ? `▲ ${posun}` : `▼ ${-posun}`}
                            </span>
                          )}
                          <span className="body">{l.bodyPoSkrtu}</span>
                        </li>
                      );
                    })}
                  </ol>
                  {/* Věta pod třídou je to, co si divák odnese: čísla
                      v tabulce si sám neporovná (deska `Pauza`). */}
                  <p className="tabule-pauza-veta">{vetaTridy(k)}</p>
                </div>
              ))}
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * Kolik lodí z poháru se v pauze ukáže. <b>Tři</b>, jak je na desce
 * `Pauza`: pod nimi stojí věta o tom, jak je to nahoře těsné, a ta
 * řekne víc než čtvrtý a pátý řádek. Na celé pořadí je na webu vlastní
 * stránka, kterou tabule nenahradí.
 */
const POHAR_LODI = 3;
