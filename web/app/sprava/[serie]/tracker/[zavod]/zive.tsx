"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapaTrackeru } from "@/app/mapa-trackeru";
import type { Znacka } from "@/app/nacrt/mapa/plavba";
import type { Poloha } from "@/lib/voda";
import type { PolohaLodi, SnimekPoloh } from "@/lib/polohy";
import { trida, useStopy } from "@/lib/stopy";
import type { ZaznamRozjizdky } from "@/lib/zaznam";
import { azimut, nejblizsiStrana, vzdalenostM } from "@/lib/stavba-prvku";
import { NAZVY_SMERU } from "@/lib/trat";
import type { SnimekPole } from "@/lib/snimek-pole";
import { PrehledPole, type MapaPanelu, type Prehled } from "./prehled";
import { useRouter } from "next/navigation";

/**
 * Jak často si obrazovka říká o nový snímek.
 *
 * <b>Pět vteřin, i když telefony posílají po minutě.</b> Dávky z různých
 * lodí nechodí naráz, takže mezi dvěma minutami pořád něco přibývá —
 * a cache na straně API drží odpověď stejně pět vteřin pro všechny, takže
 * víc dotazů do databáze to neudělá.
 */
const OBNOVA_MS = 5_000;

/** Lidsky „před 8 s" / „před 4 min". */
function predJakDlouho(ms: number | null): string {
  if (ms === null) return "zatím nic";
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `před ${s} s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `před ${m} min` : `před ${Math.floor(m / 60)} h ${m % 60} min`;
}

/**
 * Kde loď je, slovy: <b>„1,2 km na jihozápad od startu"</b>.
 *
 * Plán to žádá výslovně (*Tracker běží celý blok na vodě*): odpověď na
 * *„čekáme, nebo startujeme?"* musí být vidět hned, ne až po kliknutí do
 * mapy. Na mapu se pak dá podívat, když je potřeba vědět víc.
 */
function kdeJe(
  lod: { sirka: number | null; delka: number | null },
  start: { sirka: number; delka: number } | null,
): string | null {
  if (lod.sirka === null || lod.delka === null || !start) return null;

  const m = vzdalenostM(start, { sirka: lod.sirka, delka: lod.delka });
  // Do padesáti metrů je rozdíl pod přesností GPS a směr by si vymýšlel
  // stranu podle šumu.
  if (m < 50) return "u startu";

  const kam = NAZVY_SMERU[nejblizsiStrana(azimut(start, { sirka: lod.sirka, delka: lod.delka }))];
  const kolik = m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
  return `${kolik} ${kam}`;
}

const NAZVY_STAVU = {
  Cerstva: "hlásí se",
  Starne: "stárne",
  Nedostupna: "nehlásí se",
} as const;

/**
 * Kdy obrys řádku přestane znamenat „hlásí se".
 *
 * <b>Práh musí ležet nad odesílacím oknem telefonu</b>, ne na něm. Appka
 * posílá nejvýš jednou za minutu (`ZIVE_MS`), takže stáří i u lodi, kde
 * všechno funguje, přejede od nuly k minutě a zase spadne. Kdyby se obrys
 * lámal na minutě — tedy tam, kde se láme `PolohySprava.Cerstva` a barva
 * textu —, překročila by ten práh každá zdravá loď jednou za minutu, každá
 * ve své fázi: při pětatřiceti lodích se někde v tabulce mění obrys zhruba
 * každých 1,7 s, pořád, i když je všechno v pořádku.
 *
 * Dvě minuty jsou tentýž práh, jaký má appka (`stari > 2 * ZIVE_MS`). Přes
 * něj se zdravá loď nedostane a obrys se změní, teprve když se doopravdy
 * něco děje.
 */
const DLOUHO_MS = 2 * 60_000;

/**
 * Stupeň obrysu podle stáří polohy. <b>Tři, ne čtyři</b> — čtvrtý stupeň
 * padl i s minutovým prahem.
 *
 * <b>Horní hranici neurčuje číslo tady, ale `stav` z API.</b> Pět minut
 * leží v repu na třech místech (`PolohySprava.Starne` a dvakrát
 * `NEDOSTUPNA_PO_S` ve webu), takže čtvrtá kopie by byla čtvrté místo, kde
 * se to může rozejít. Server ten stav počítá proti svým hodinám a posílá
 * ho v každém řádku; tahle funkce se o něj opře a nepočítá si ho znovu.
 */
function stupenStari(stari: number | null, stav: PolohaLodi["stav"]): string {
  if (stari === null || stav === "Nedostupna") return "stari-nehlasi";
  return stari <= DLOUHO_MS ? "stari-hlasi" : "stari-dlouho";
}

/**
 * Záznam rozjížďky přepočtený na plavby, jak je kreslí mapa. Sdílí ho
 * tracker a projednání protestu (R11), aby se nepřepočítával dvakrát
 * jinak.
 */
export function stopyZeZaznamu(zaznam: ZaznamRozjizdky | null) {
  if (!zaznam?.vydava || !zaznam.od) return [];
  const od = Date.parse(zaznam.od);
  if (!Number.isFinite(od)) return [];
  return zaznam.lode.map((l, i) => ({
    id: l.lodId || -(i + 1),
    nazev: l.nazev,
    kategorie: trida(l.kategorie),
    body: l.body.map((b) => ({
      sirka: b.sirka,
      delka: b.delka,
      cas: Math.max(0, (Date.parse(b.cas) - od) / 1000),
    })),
    dosloDo: l.body.length,
  }));
}

/**
 * Živá mapa regaty pro pořadatele a rozhodčího.
 *
 * <b>Drží poslední dobrý snímek.</b> Když se obnovení nepovede, zůstane
 * na obrazovce to, co bylo, a jen se u toho napíše, jak je to staré —
 * visí na tom rozhodnutí o odkladu startu a prázdná obrazovka by lhala
 * víc než stará data.
 *
 * <b>Dráhy vznikají skládáním snímků.</b> Server posílá poslední polohu
 * každé lodi; obrazovka si z nich staví stopu sama, takže se nepřenáší
 * nic navíc a mapa přesto kreslí, kudy loď jela.
 */
export function ZiveLode({
  serie,
  zavod,
  znacky,
  trasa,
  spojnice,
  prvni,
  rozjizdky,
  prehled,
}: {
  serie: string;
  zavod: string;
  znacky: Znacka[];
  trasa: Poloha[];
  spojnice: Record<number, Poloha[][]>;
  prvni: SnimekPoloh | null;
  /** Rozjížďky regaty — ze kterých jde vybrat záznam. */
  rozjizdky: { cislo: number; stav: string; startV: string | null }[];
  /**
   * <b>Obrazovka Lodě na vodě</b> (konzilium Lodě živě): nahoře verdikt
   * o poli, záložky Živě · Záznam, pod mapou listina lodí. Bez toho (panel
   * pod výsledky) zůstává dnešní stav a tabulka.
   */
  prehled?: Prehled;
}) {
  const [snimek, setSnimek] = useState<SnimekPole | null>(prvni as SnimekPole | null);
  const [chyba, setChyba] = useState(false);
  /**
   * <b>Stará data přestanou být zelená</b> (bod 8): počítají se nepovedené
   * obnovy za sebou a stáří se počítá proti hodinám zařízení posunutým
   * o odchylku z posledního úspěchu — čísla tak rostou i bez nového snímku.
   */
  const [selhani, setSelhani] = useState(0);
  const [posun, setPosun] = useState(() => (prvni ? Date.parse(prvni.ted) - Date.now() : 0));
  const [, setTik] = useState(0);
  const [od, setOd] = useState<number | null>(
    prvni ? Date.parse(prvni.oknoOd ?? prvni.ted) : null,
  );
  const lode = useStopy(snimek?.lode ?? null, od);
  // Vzdálenost se měří od startu: „čekáme, nebo startujeme?" je otázka
  // o něm. Bez startovního prvku se sloupec nevypisuje, místo aby se
  // měřilo od náhodné bóje.
  const start = znacky.find((z) => z.typ === "Start") ?? null;

  useEffect(() => {
    let zivy = true;
    async function obnov() {
      try {
        const odpoved = await fetch(`/sprava/${serie}/tracker/${zavod}/snimek`, {
          cache: "no-store",
        });
        if (!odpoved.ok) throw new Error(String(odpoved.status));
        const novy = (await odpoved.json()) as SnimekPole;
        if (!zivy) return;
        setSnimek(novy);
        setChyba(false);
        setSelhani(0);
        setPosun(Date.parse(novy.ted) - Date.now());
        setOd((o) => o ?? Date.parse(novy.oknoOd ?? novy.ted));
      } catch {
        // Výpadek nesmí smazat obrazovku: poslední dobrý snímek zůstává.
        if (zivy) {
          setChyba(true);
          setSelhani((n) => n + 1);
        }
      }
    }

    const tik = setInterval(() => void obnov(), OBNOVA_MS);
    // Hodiny jdou po vteřině, aby „před 8 s" nezamrzlo mezi snímky.
    const hodiny = setInterval(() => setTik((t) => t + 1), 1_000);
    void obnov();
    return () => {
      zivy = false;
      clearInterval(tik);
      clearInterval(hodiny);
    };
  }, [serie, zavod]);

  const ted = snimek ? Date.parse(snimek.ted) : Date.now();

  /**
   * <b>Trať na mapě se mění s rozjížďkou</b> (`lib/trat-panelu.ts`): vybírá
   * ji server, takže když snímek ohlásí jinou rozjížďku, obrazovka si
   * serverovou část načte znovu. Polohy se kvůli tomu neztratí.
   */
  const router = useRouter();
  const rozjizdkaSnimku = (snimek as SnimekPole | null)?.dojezdy?.cislo ?? null;
  const predchozi = useRef(rozjizdkaSnimku);
  useEffect(() => {
    if (!prehled) return;
    if (predchozi.current !== rozjizdkaSnimku) {
      predchozi.current = rozjizdkaSnimku;
      router.refresh();
    }
  }, [prehled, rozjizdkaSnimku, router]);

  /**
   * <b>Živě, nebo záznam</b> (Filip, 26. 10. 2026). Na vodě se rozhoduje
   * podle toho, kde kdo <i>je</i>; nad protestem podle toho, kudy kdo
   * <i>jel</i>. Jsou to dvě otázky a mapa na ně odpovídá jedna, takže se
   * jen přepne čas a zdroj stop — a se záznamem přibude posuvník, kterým
   * se dá vrátit k okamžiku, o kterém se vede spor.
   */
  const [cislo, setCislo] = useState<number | null>(null);
  const [zaznam, setZaznam] = useState<ZaznamRozjizdky | null>(null);
  const [nacitam, setNacitam] = useState(false);

  useEffect(() => {
    if (cislo === null) return;
    let platne = true;
    setNacitam(true);
    setZaznam(null);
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

  /**
   * Záznam přepočtený na plavby, jak je kreslí mapa — týž tvar jako živé
   * stopy, takže mapa o záznamu nemusí vědět nic. Čas běží v sekundách od
   * začátku okna záznamu, tedy od startovní procedury.
   */
  const stopyZaznamu = useMemo(() => stopyZeZaznamu(zaznam), [zaznam]);

  /** Rozjížďky, u kterých má smysl se ptát na záznam: mají zapsaný start. */
  const kZaznamu = rozjizdky.filter((r) => r.startV);

  if (prehled) {
    const mapa: MapaPanelu = ({ vybrana, onVyber }) =>
      cislo !== null ? (
        nacitam ? (
          <p className="tracker-prazdno">Záznam se načítá…</p>
        ) : zaznam === null ? (
          <p className="tracker-prazdno">Záznam se nepodařilo načíst.</p>
        ) : stopyZaznamu.length > 0 ? (
          <div className="lnv-zaznam-ram">
            <MapaTrackeru
              znacky={znacky}
              lode={stopyZaznamu}
              trasa={trasa}
              spojnice={spojnice}
              kroky
              vybranaZvenku={vybrana}
              onVyber={onVyber}
              uPosuvniku={
                <button type="button" className="lnv-zpet" onClick={() => setCislo(null)}>
                  Zpět na živě
                </button>
              }
            />
          </div>
        ) : (
          <p className="tracker-prazdno">V téhle rozjížďce se nehlásila žádná loď.</p>
        )
      ) : znacky.length < 2 ? (
        <p className="tracker-prazdno">
          Mapa chybí: trať nemá dva prvky. Všechno nad mapou platí a obnovuje se dál.
        </p>
      ) : lode.length > 0 ? (
        <MapaTrackeru
          znacky={znacky}
          lode={lode}
          trasa={trasa}
          spojnice={spojnice}
          zive
          vybranaZvenku={vybrana}
          onVyber={onVyber}
        />
      ) : (
        <p className="tracker-prazdno">
          {snimek?.lode.some((l) => l.sirka !== null)
            ? "Stopa se teprve skládá — mapa naskočí s další dávkou poloh."
            : "Zatím se neozvala žádná loď. Mapa se objeví, jakmile přijde první poloha."}
        </p>
      );
    return (
      <PrehledPole
        prehled={prehled}
        snimek={snimek}
        ted={Date.now() + posun}
        stare={selhani >= 2}
        znacky={znacky}
        kZaznamu={kZaznamu}
        cislo={cislo}
        setCislo={setCislo}
        zaznam={zaznam}
        mapa={mapa}
      />
    );
  }

  return (
    <>
      <p className="tracker-stav">
        {!snimek ? (
          "Polohy se zatím nenačetly."
        ) : !snimek.oknoBezi ? (
          <>
            <strong>Okno regaty neběží.</strong> Na mapě je poslední, co došlo.
          </>
        ) : (
          <>
            Okno běží{chyba ? " · obnovení se nedaří, data jsou starší" : ""}.
          </>
        )}
      </p>

      {kZaznamu.length > 0 && (
        /* <b>Přepínač nad mapou, ne v ní.</b> Mapa je od toho, aby kreslila;
           co se na ní ukazuje, je rozhodnutí stránky. */
        <p className="tracker-rezim">
          <label>
            mapa
            <select
              value={cislo === null ? "zive" : String(cislo)}
              onChange={(e) =>
                setCislo(e.target.value === "zive" ? null : Number(e.target.value))
              }
            >
              <option value="zive">živě</option>
              {kZaznamu.map((r) => (
                <option key={r.cislo} value={r.cislo}>
                  záznam {r.cislo}. rozjížďky
                  {r.stav === "Probiha" ? " (běží)" : ""}
                </option>
              ))}
            </select>
          </label>
          {cislo !== null && (
            <span className="tracker-rezim-popis">
              Posuvníkem se dá vrátit k okamžiku, o kterém se vede spor.
            </span>
          )}
        </p>
      )}

      {cislo !== null ? (
        nacitam ? (
          <p className="tracker-prazdno">Záznam se načítá…</p>
        ) : stopyZaznamu.length > 0 ? (
          <MapaTrackeru
            znacky={znacky}
            lode={stopyZaznamu}
            trasa={trasa}
            spojnice={spojnice}
          />
        ) : (
          <p className="tracker-prazdno">
            Z téhle rozjížďky nepřišla žádná stopa — buď se nikdo nehlásil, nebo
            se záznam nedaří načíst.
          </p>
        )
      ) : lode.length > 0 ? (
        <MapaTrackeru znacky={znacky} lode={lode} trasa={trasa} spojnice={spojnice} zive />
      ) : (
        <p className="tracker-prazdno">
          {snimek?.lode.some((l) => l.sirka !== null)
            ? "Stopa se teprve skládá — mapa naskočí s další dávkou poloh."
            : "Zatím se neozvala žádná loď. Mapa se objeví, jakmile přijde první poloha."}
        </p>
      )}

      <h2>Lodě</h2>
      {/* <b>Posouvá se tabulka, ne stránka.</b> Pět sloupců se na telefon
          nevejde — změřeno 574 px v 375 px — a bez obalu se vodorovně
          posouvala celá obrazovka. Pod výsledky je to horší než tady,
          protože tam se u cíle zapisuje právě na telefonu. */}
      <div className="tabulka-obal">
        <table className="tracker-lode">
          <thead>
            <tr>
              <th>Loď</th>
              <th>Třída</th>
              <th>Kde</th>
              <th>Poslední poloha</th>
              <th>Stav</th>
            </tr>
          </thead>
          <tbody>
            {(snimek?.lode ?? []).map((l) => (
              <Radek key={l.lodId} lod={l} ted={ted} start={start} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/**
 * Jeden řádek přehledu. <b>Odpovídá na „trackuje nám celé pole?"</b>, takže
 * loď, která mlčí, tu musí být vidět — ne chybět.
 */
function Radek({
  lod,
  ted,
  start,
}: {
  lod: PolohaLodi;
  ted: number;
  start: { sirka: number; delka: number } | null;
}) {
  const stari = lod.casGps === null ? null : ted - Date.parse(lod.casGps);
  return (
    /* <b>Stáří nese i obrys řádku</b> (Filip, 27. 10. 2026: *„obrys může
       taky demonstrovat stáří informace"*). Je to druhý kanál k textu, ne
       jeho náhrada: obrys dá přehled o celém poli jedním pohledem, text dá
       číslo o jedné lodi — a text jediný přežije ostré slunce na vodě
       i barvoslepé oko. */
    <tr className={`tracker-${lod.stav.toLowerCase()} ${stupenStari(stari, lod.stav)}`}>
      <td>
        {lod.lod}
        {lod.cisloPlachty ? <span className="stitek"> {lod.cisloPlachty}</span> : null}
      </td>
      <td>{lod.kategorie ?? "—"}</td>
      <td>{kdeJe(lod, start) ?? "—"}</td>
      <td>{predJakDlouho(stari)}</td>
      <td>{NAZVY_STAVU[lod.stav]}</td>
    </tr>
  );
}
