"use client";

import { useRef } from "react";

import { ZnakTridy } from "@/app/tridy";
import type { PoradiKategorie } from "@/lib/api";
import { nazevFaze, startNaRade, vHodin } from "@/lib/rozjizdky-tabule";
import type { Snimek } from "@/lib/tabule";

import { useKolikRadku } from "./kolik-radku";
import { VrchPodoby } from "./pauza";

/**
 * <b>Podoba „start"</b> — deska `Main` z konzilia *Režie tabule* (S4),
 * postavená 12. 12. 2026 na Filipův pokyn.
 *
 * Pět minut startovní procedury je <b>jediné okno dne, jehož délku
 * tabule zná dopředu</b>, a do téhle chvíle byla tím, co po ní zbylo:
 * před první rozjížďkou visela startovní listina a odpočet běžel jako
 * panýlek v rohu, před dalšími velké hodiny v podobě `pauza` — ale bez
 * toho, čí start to je a kde v proceduře se zrovna je.
 *
 * <b>Soubor se nejmenuje `start.tsx`</b>: `za-jizdy.test.ts` hlídá, že
 * web nikde nesestaví adresu úkonu startu na API — startovní proceduru
 * řídí jen appka — a relativní import by se do toho vzoru trefil.
 *
 * Drží tři věci, všechny z desky:
 *
 * 1. <b>Kolik zbývá</b>, jako největší věc na obrazovce.
 * 2. <b>Kde v proceduře jsme</b> — fáze a osa signálů s časy, aby se
 *    divák po příchodu zorientoval bez ptaní.
 * 3. <b>Kdo startuje</b> — pole po třídách v pořadí poháru, protože
 *    právě tohle je chvíle, kdy se divák ptá „a kdo je favorit".
 *
 * <b>Vlajky se nekreslí</b>, i když je deska má. Který hadr vyletí a
 * kdy, si řídí rozhodčí a tabule o tom nemá jediný údaj — fáze se dá
 * pojmenovat podle času, vlajka ne. Důvod stojí i u `startNaRade`.
 */
export function Start({
  snimek,
  ted,
  poradi,
}: {
  snimek: Snimek;
  ted: number;
  poradi: PoradiKategorie[] | null;
}) {
  const panel = useRef<HTMLElement>(null);
  const radku = useKolikRadku(panel, ".tabule-start-trida", { min: 3, max: 6, vychozi: LODI_VE_TRIDE });

  const naRade = startNaRade(snimek, ted);
  const tridy = poleNaStartu(snimek, poradi);

  return (
    <section className="tabule-start">
      <VrchPodoby snimek={snimek} ted={ted} />

      <div className="tabule-start-telo">
        <div className="tabule-start-odpocet" data-prechod="">
          {naRade ? (
            <>
              <p className="tabule-start-faze">{nazevFaze(naRade.faze)}</p>
              <p className="tabule-start-ceho">do startu {naRade.cislo}. rozjížďky</p>
              <strong className="tabule-start-cas">{mmss(naRade.zbyva)}</strong>
              <ol className="tabule-start-signaly">
                {naRade.signaly.map((s) => (
                  <li key={s.nazev} className={s.bylo ? "bylo" : undefined}>
                    <i aria-hidden="true" />
                    {s.nazev} <b>{vHodin(s.kdy)}</b>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            /* Obrazovka tuhle podobu bez procedury nepustí; kdyby se
               start odložil mezi vykreslením a tiknutím hodin, je lepší
               věta než prázdné místo. */
            <p className="tabule-start-faze">Čeká se na start</p>
          )}
          <p className="tabule-start-pole">
            Na startu <b>{pocetLodi(snimek.lode.length)}</b>
          </p>
        </div>

        {tridy.length > 0 && (
          <aside className="tabule-start-listina" ref={panel}>
            <h2>Na startu</h2>
            <p className="tabule-start-podnadpis">po třídách, v pořadí poháru</p>
            {tridy.map((t) => (
              <div key={t.kategorie} className="tabule-start-trida">
                <h3>
                  <ZnakTridy nazev={t.kategorie} />
                  {t.kategorie}
                  <span>
                    {pocetLodi(t.lode.length)}
                    {t.lode.length > radku && " · střídá se"}
                  </span>
                </h3>
                <ol>
                  {okno(t.lode, ted, radku).map((l) => (
                    <li key={l.lod}>
                      <span className="lod">{l.lod}</span>
                      {l.poradi !== null && <b>P {l.poradi}.</b>}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </aside>
        )}
      </div>
    </section>
  );
}

/**
 * Pole po třídách, seřazené podle poháru.
 *
 * <b>Řadí se podle pořadí v poháru, ne podle abecedy</b> (deska): divák
 * před startem chce vědět, kdo je favorit. Loď, která v poháru ještě
 * nefiguruje — nová, nebo bez odjeté zastávky — jde na konec a číslo
 * u ní nestojí; dosadit jí poslední místo by bylo tvrzení, které
 * z pořadí nevyplývá.
 */
function poleNaStartu(snimek: Snimek, poradi: PoradiKategorie[] | null) {
  const vPoharu = new Map<string, number>();
  for (const k of poradi ?? []) {
    // Celkové pořadí má jiné lodě než třída a přepsalo by jí čísla.
    if (k.kategorie === "Celkem") continue;
    for (const l of k.lode) vPoharu.set(l.lod, l.poradiPoSkrtu);
  }

  const podleTrid = new Map<string, { lod: string; poradi: number | null }[]>();
  for (const l of snimek.lode) {
    const radky = podleTrid.get(l.kategorie) ?? [];
    radky.push({ lod: l.lod, poradi: vPoharu.get(l.lod) ?? null });
    podleTrid.set(l.kategorie, radky);
  }

  // <b>Pořadí tříd drží pořadí poháru</b>, ne velikost pole ani abeceda:
  // tabule ukazuje třídy v témže sledu v pásu dole i v pauze, a panel,
  // který si je přerovná po svém, nutí diváka hledat.
  const sled = new Map((poradi ?? []).map((k, i) => [k.kategorie, i]));
  return [...podleTrid.entries()]
    .map(([kategorie, lode]) => ({
      kategorie,
      lode: [...lode].sort((a, b) => (a.poradi ?? NEKONECNO) - (b.poradi ?? NEKONECNO)),
    }))
    .sort((a, b) => (sled.get(a.kategorie) ?? NEKONECNO) - (sled.get(b.kategorie) ?? NEKONECNO));
}

const NEKONECNO = Number.MAX_SAFE_INTEGER;

/**
 * Kolik lodí z třídy se do panelu vejde, než se zbytek sečte.
 *
 * Jen výchozí hodnota do prvního měření: kolik se jich doopravdy
 * vejde, spočítá `useEffect` výš z naměřené výšky panelu, protože ta
 * se mění s pruhem upozornění.
 *
 * <b>Zbytek třídy se proto střídá</b>, jak to deska u Nad7m říká
 * slovem: okno se posune každých `STRIDA_S` vteřin, takže za jednu
 * startovní proceduru projde celé pole. Nedrží to žádný stav — okno
 * plyne z `ted`, které stejně tiká kvůli odpočtu.
 */
const LODI_VE_TRIDE = 4;
const STRIDA_S = 6;

/**
 * Které lodě třídy jsou zrovna vidět. Stránkuje se po celých oknech;
 * poslední okno je dorovnané odzadu, aby se nekreslila půlprázdná
 * stránka.
 */
function okno<T>(lode: T[], ted: number, kolik: number): T[] {
  if (lode.length <= kolik) return lode;
  const stran = Math.ceil(lode.length / kolik);
  const strana = Math.floor(ted / (STRIDA_S * 1000)) % stran;
  const od = Math.min(strana * kolik, lode.length - kolik);
  return lode.slice(od, od + kolik);
}

function mmss(vterin: number): string {
  const m = Math.floor(vterin / 60);
  const s = Math.floor(vterin % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** „22 lodí" — česky, ať se to dá přečíst nahlas. */
function pocetLodi(kolik: number): string {
  if (kolik === 1) return "1 loď";
  if (kolik >= 2 && kolik <= 4) return `${kolik} lodě`;
  return `${kolik} lodí`;
}
