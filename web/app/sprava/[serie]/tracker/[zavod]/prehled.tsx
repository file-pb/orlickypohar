"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import type { Znacka } from "@/app/nacrt/mapa/plavba";
import type { SnimekPole } from "@/lib/snimek-pole";
import type { ZaznamRozjizdky } from "@/lib/zaznam";
import { azimut, nejblizsiStrana, vzdalenostM } from "@/lib/stavba-prvku";
import { NAZVY_SMERU } from "@/lib/trat";
import {
  odznakyLodi,
  predJakDlouho,
  stavPole,
  tonBaterie,
  tonStari,
  tvar,
  vetaUzavreni,
  ziveKlice,
  kdeVuciTrati,
  type KlicPole,
  type LodPole,
  type Odznak,
  type Ton,
  type ZdrojVstup,
} from "@/lib/lode-na-vode";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { sledovaniAkce, uzavriAkce } from "./akce";

/** Co z přihlášky regaty potřebují odkazy z detailu lodi (LV-15). */
export type LodPrihlasky = {
  /** Karta Přihlášek regaty se adresuje id přihlášky, ne id lodi. */
  prihlaskaId: number;
  kapitan: string | null;
  telefon: string | null;
  posadka: string[];
};

/** Co o obrazovce ví server: kdo se dívá a kam vést. */
export type Prehled = {
  serie: string;
  zavod: string;
  /** Uzavřít den jen pořadatel regaty (Z3, i na serveru). */
  smiUzavrit: boolean;
  /** Přihlášky regaty podle id lodi; `null` = nepodařilo se načíst. */
  lode?: Record<number, LodPrihlasky> | null;
  /** Která trať je na mapě, slovy (`lib/trat-panelu.ts`). */
  popisTrati?: string | null;
};

/** Mapa, kterou skládá `zive.tsx`: dostane vybranou loď a hlásí výběr z mapy. */
export type MapaPanelu = (v: { vybrana: number | null; onVyber: (id: number | null) => void }) => ReactNode;

/** „H:MM:SS" v čase Orlíku. */
function cas(ms: number, sVterinami = true) {
  return new Date(ms).toLocaleTimeString("cs-CZ", {
    timeZone: "Europe/Prague",
    hour: "numeric",
    minute: "2-digit",
    ...(sVterinami ? { second: "2-digit" } : {}),
  });
}

/** Poloha vůči trati slovy; počítá `kdeVuciTrati` v `lib/lode-na-vode.ts`. */
const kdeNaTrati = (znacky: Znacka[]) =>
  kdeVuciTrati(znacky, {
    vzdalenostM,
    smer: (a, b) => NAZVY_SMERU[nejblizsiStrana(azimut(a, b))],
  });

function Ik({ n }: { n: string }) {
  return (
    <svg className="rz-i" aria-hidden="true" focusable="false">
      <use href={`#rz-${n}`} />
    </svg>
  );
}

const inicialy = (jmeno: string) =>
  jmeno
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0]!.toUpperCase())
    .join("");

/** Úkon z bubliny, okna nebo z „Co teď": odkaz, nebo věc na téhle obrazovce. */
type Akce = { text: string; ikona: string; href?: string; udelej?: () => void };

/**
 * Kam vede který úkon (tabulka „Kam co vede" v návrhu). <b>Karta Přihlášek
 * regaty se adresuje id přihlášky</b>; když přihlášky nejsou načtené, vede
 * se do tabu Lodě ročníku, který bere id lodi — ne do karty s cizím číslem.
 */
function cesty(serie: string, zavod: string, lodId: number, p: LodPrihlasky | undefined) {
  const s = encodeURIComponent(serie);
  const z = encodeURIComponent(zavod);
  const lod = p
    ? `/sprava/${s}/prihlasky/${z}?lod=${p.prihlaskaId}#lod-${p.prihlaskaId}`
    : `/sprava/${s}/prihlasky?lod=${lodId}#lod-${lodId}`;
  return {
    lod,
    sparovat: p ? `/sprava/${s}/prihlasky/${z}?lod=${p.prihlaskaId}&znovu=telefony#lod-${p.prihlaskaId}` : lod,
    tel: p?.telefon ? `tel:${p.telefon.replace(/[^\d+]/g, "")}` : null,
    vysledky: `/sprava/${s}/vysledky/${z}`,
  };
}

/**
 * Lodě na vodě rozvržené jako tabule (DR16, Filip 14. 12. 2026): mapa
 * pořád, vedle seznam lodí ve dvou skupinách — chtějí zásah, v pořádku —
 * se stavy piktogramem, dole stojí detail vybrané lodi. Na telefonu je
 * mapa přilepená nahoře a detail vyjede zdola. Verdikt, pás počtů
 * a fronta zmizely: nesl je seznam dvakrát.
 */
export function PrehledPole({
  prehled,
  snimek,
  ted,
  stare,
  znacky,
  kZaznamu,
  cislo,
  setCislo,
  zaznam,
  mapa,
}: {
  prehled: Prehled;
  snimek: SnimekPole | null;
  ted: number;
  stare: boolean;
  znacky: Znacka[];
  kZaznamu: { cislo: number; stav: string; startV: string | null }[];
  cislo: number | null;
  setCislo: (c: number | null) => void;
  zaznam: ZaznamRozjizdky | null;
  mapa: MapaPanelu;
}) {
  const { serie, zavod } = prehled;
  const [vybrana, setVybrana] = useState<number | null>(null);
  const [okno, setOkno] = useState<{ lodId: number; o: Odznak } | null>(null);
  const [tip, setTip] = useState<{ lodId: number; o: Odznak; x: number; y: number } | null>(null);
  const tipCas = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  // Loď z adresy (#lod-12): odkazy z Dne regaty, z karty přihlášek
  // a návrat po odepnutí telefonu otevřou rovnou její detail.
  useEffect(() => {
    const zAdresy = () => {
      const m = /^#lod-(\d+)$/.exec(window.location.hash);
      if (m) setVybrana(Number(m[1]));
    };
    zAdresy();
    window.addEventListener("hashchange", zAdresy);
    return () => window.removeEventListener("hashchange", zAdresy);
  }, []);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (okno && !d.open) d.showModal();
    if (!okno && d.open) d.close();
  }, [okno]);

  const klice = useMemo(
    () => (snimek?.klice ? new Map<number, KlicPole[]>(snimek.klice.map((k) => [k.lodId, k.klice])) : null),
    [snimek],
  );

  if (!snimek)
    return (
      <p className="lnv-stare" role="alert">
        Polohy se nepodařilo načíst. Obrazovka to zkouší znovu každých 5 s.
      </p>
    );

  const dojezdy =
    snimek.dojezdy === undefined
      ? undefined
      : snimek.dojezdy === null
        ? null
        : { cislo: snimek.dojezdy.cislo, lode: new Map(snimek.dojezdy.lode.map((l) => [l.lod, l])) };
  const spory = new Map((snimek.spory ?? []).map((sp) => [sp.lodId, sp]));
  const zdroje: ZdrojVstup[] = snimek.zdroje ?? [];
  const pole = stavPole({
    ted,
    oknoBezi: snimek.oknoBezi,
    lode: snimek.lode,
    klice,
    dojezdy,
    stare,
    kde: kdeNaTrati(znacky),
  });
  const radky = pole.lode.map((l) => {
    const k = klice?.get(l.lodId) ?? null;
    const z = zdroje.filter((x) => (k ?? []).some((kk) => kk.id === x.klicId));
    return { l, klice: k, zdroje: z, ...odznakyLodi(l, { klice: k, spor: spory.has(l.lodId), zdroje: z, oknoBezi: snimek.oknoBezi }) };
  });
  const zasah = radky.filter((r) => r.zasah);
  const vporadku = radky.filter((r) => !r.zasah);

  const casSnimku = Date.parse(snimek.ted);
  const vZaznamu = cislo !== null;
  const zaznamOd = zaznam?.od ? cas(Date.parse(zaznam.od), false) : null;
  const zaznamDo = zaznam?.do ? cas(Date.parse(zaznam.do), false) : null;
  const bezi = kZaznamu.find((r) => r.stav === "Probiha")?.cislo ?? null;
  const posledniZaznam = kZaznamu.length ? (bezi ?? kZaznamu[kZaznamu.length - 1].cislo) : null;

  const slozky: string[] = [];
  if (snimek.klice === null) slozky.push("telefony se teď nedaří načíst");
  if (snimek.dojezdy === null) slozky.push("dojezdy se teď nedaří načíst");
  else if (snimek.dojezdy && snimek.dojezdy.zapsano > 0)
    slozky.push(
      `${snimek.dojezdy.cislo}. rozjížďka: ${snimek.dojezdy.zapsano} ${tvar(snimek.dojezdy.zapsano, "dojezd", "dojezdy", "dojezdů")}`,
    );

  const vyber = (id: number | null) => {
    setVybrana(id);
    // Kotva v adrese, ať jde detail poslat odkazem a přežije obnovení.
    history.replaceState(null, "", id === null ? location.pathname + location.search : `#lod-${id}`);
  };

  const akceOdznaku = (lodId: number, o: Odznak): Akce[] => {
    const c = cesty(serie, zavod, lodId, prehled.lode?.[lodId]);
    const detail: Akce = { text: "Detail lodi", ikona: "lupa", udelej: () => vyber(lodId) };
    const tel: Akce[] = c.tel ? [{ text: "Zavolat kapitánovi", ikona: "telefon", href: c.tel }] : [];
    const stopa: Akce[] =
      posledniZaznam !== null
        ? [{ text: "Stopa v Záznamu", ikona: "trat", udelej: () => { vyber(lodId); setCislo(posledniZaznam); } }]
        : [];
    switch (o.druh) {
      case "nehlasi":
      case "mlci":
      case "baterie":
        return [...tel, detail];
      case "podvrh":
        return [...tel, ...stopa, detail];
      case "spor":
      case "odepnuty":
        return [{ text: "Telefony v detailu", ikona: "telefon", udelej: () => vyber(lodId) }, { text: "Loď v Přihláškách", ikona: "lod", href: c.lod }];
      case "bez-telefonu":
        return [{ text: "Spárovat u stolu", ikona: "qr", href: c.sparovat }, { text: "Loď v Přihláškách", ikona: "lod", href: c.lod }];
      case "cil":
      case "mimo":
        return [{ text: "Rozjížďky a zápis", ikona: "vysledky", href: c.vysledky }, detail];
      default:
        return [detail];
    }
  };

  const ukazTip = (lodId: number, o: Odznak, el: HTMLElement) => {
    if (!window.matchMedia("(hover: hover)").matches) return;
    if (tipCas.current) clearTimeout(tipCas.current);
    const r = el.getBoundingClientRect();
    setTip({ lodId, o, x: r.right, y: r.top });
  };
  const schovejTip = () => {
    if (tipCas.current) clearTimeout(tipCas.current);
    tipCas.current = setTimeout(() => setTip(null), 250);
  };

  const radek = (r: (typeof radky)[number]) => {
    const { l } = r;
    const sel = vybrana === l.lodId;
    const stari = l.stari === null ? null : predJakDlouho(l.stari);
    return (
      <div key={l.lodId} id={`lod-${l.lodId}`} className={`lnvt-r${sel ? " vybrana" : ""}`}>
        <button type="button" className="lnvt-r-lod" aria-pressed={sel} onClick={() => vyber(sel ? null : l.lodId)}>
          <b>{l.lod}</b>
          <small>{[l.cisloPlachty, l.kde ?? stari].filter(Boolean).join(" · ")}</small>
        </button>
        <span className="lnvt-pks">
          {r.odznaky.map((o) => (
            <button
              key={o.druh}
              type="button"
              className={`lnvt-pk t-${o.ton}`}
              aria-label={`${l.lod}: ${o.slovo}`}
              aria-haspopup="dialog"
              onClick={() => {
                setTip(null);
                setOkno({ lodId: l.lodId, o });
              }}
              onMouseEnter={(e) => ukazTip(l.lodId, o, e.currentTarget)}
              onMouseLeave={schovejTip}
            >
              <Ik n={o.ikona} />
              {o.cislo && <span>{o.cislo}</span>}
            </button>
          ))}
        </span>
      </div>
    );
  };

  const vybranyRadek = radky.find((r) => r.l.lodId === vybrana) ?? null;
  const oknoLod = okno ? radky.find((r) => r.l.lodId === okno.lodId)?.l : undefined;

  return (
    <section className={`lnvt${vybranyRadek ? " s-detailem" : ""}`}>
      {stare && (
        <p className="lnv-stare" role="alert">
          Stav z {cas(casSnimku, false)} · {predJakDlouho(ted - casSnimku)} — spojení se nedaří.
          <small>Co vidíš, je stará poloha — nevíme, jestli se někdo přestal hlásit.</small>
        </p>
      )}

      <div className="lnvt-plocha">
        <div className="lnvt-mapa">
          <div className="lnvt-nad-mapou">
            {kZaznamu.length > 0 && (
              <div className="lnv-zalozky" role="tablist">
                <button type="button" role="tab" aria-selected={!vZaznamu} onClick={() => setCislo(null)}>
                  Živě
                </button>
                <button type="button" role="tab" aria-selected={vZaznamu} onClick={() => setCislo(cislo ?? posledniZaznam)}>
                  Záznam
                </button>
              </div>
            )}
            {vZaznamu ? (
              <>
                <b className="lnvt-trat">
                  Záznam {cislo}. rozjížďky{zaznamOd ? ` · ${zaznamOd}–${zaznamDo ?? "běží"}` : ""}
                </b>
                {kZaznamu.length > 1 && (
                  <span className="lnv-vyber">
                    {kZaznamu.map((r) => (
                      <button key={r.cislo} type="button" aria-pressed={r.cislo === cislo} onClick={() => setCislo(r.cislo)}>
                        {r.cislo}.{r.stav === "Probiha" ? " (běží)" : ""}
                      </button>
                    ))}
                  </span>
                )}
              </>
            ) : (
              prehled.popisTrati && <span className="lnvt-trat">{prehled.popisTrati}</span>
            )}
          </div>
          {mapa({ vybrana, onVyber: (id) => id !== null && vyber(id) })}
          {vZaznamu && (
            <p className="lnv-zivesbal">
              Živě teď: chtějí zásah {zasah.length} · v pořádku {vporadku.length} · stav z {cas(casSnimku, false)}
            </p>
          )}
        </div>

        <div className="lnvt-seznam" id="listina">
          <div className="lnvt-hlava">
            <b>
              Lodě · {radky.length}
            </b>
            <TahDne prehled={prehled} oknoBezi={snimek.oknoBezi} vetaUzavreni={vetaUzavreni(pole)} />
          </div>
          {!stare && (
            <p className="lnv-cas">
              Stav z {cas(casSnimku)}
              {slozky.length > 0 && ` · ${slozky.join(" · ")}`}
            </p>
          )}
          {radky.length === 0 && <p className="poznamka">Na regatě zatím není žádná loď.</p>}
          {zasah.length > 0 && (
            <>
              <h3 className="lnvt-sk zasah">Chtějí zásah · {zasah.length}</h3>
              {zasah.map(radek)}
            </>
          )}
          {vporadku.length > 0 && (
            <>
              <h3 className="lnvt-sk">V pořádku · {vporadku.length}</h3>
              {vporadku.map(radek)}
            </>
          )}
        </div>
      </div>

      {vybranyRadek && (
        <DetailLodi
          key={vybranyRadek.l.lodId}
          prehled={prehled}
          r={vybranyRadek}
          spor={spory.get(vybranyRadek.l.lodId)}
          rozjizdkaBezi={bezi}
          baterieZTabule={snimek.baterie?.[vybranyRadek.l.lod]}
          stopa={posledniZaznam !== null ? () => setCislo(posledniZaznam) : null}
          onOkno={(o) => setOkno({ lodId: vybranyRadek.l.lodId, o })}
          onZavri={() => vyber(null)}
        />
      )}

      {tip && (
        <div
          className="lnvt-tip"
          role="tooltip"
          style={{ left: tip.x, top: tip.y } as CSSProperties}
          onMouseEnter={() => tipCas.current && clearTimeout(tipCas.current)}
          onMouseLeave={schovejTip}
        >
          <span>
            {tip.o.slovo}
            <small>klepni pro víc</small>
          </span>
          {(() => {
            const a = akceOdznaku(tip.lodId, tip.o)[0];
            return a.href ? (
              <a href={a.href}>{a.text} ›</a>
            ) : (
              <button type="button" onClick={() => { setTip(null); a.udelej?.(); }}>
                {a.text} ›
              </button>
            );
          })()}
        </div>
      )}

      <dialog ref={dialog} className="lnvt-okno" onClose={() => setOkno(null)} onClick={(e) => e.target === e.currentTarget && setOkno(null)}>
        {okno && (
          <div className={`lnvt-okno-in t-${okno.o.ton}`}>
            <button type="button" className="lnvt-zavri" aria-label="Zavřít" onClick={() => setOkno(null)}>
              ×
            </button>
            <h3>
              <span className={`lnvt-pk t-${okno.o.ton}`} aria-hidden="true">
                <Ik n={okno.o.ikona} />
                {okno.o.cislo && <span>{okno.o.cislo}</span>}
              </span>
              {oknoLod?.lod} · {okno.o.slovo}
            </h3>
            <p>{okno.o.veta}</p>
            <div className="lnvt-okno-akce">
              {akceOdznaku(okno.lodId, okno.o).map((a, i) =>
                a.href ? (
                  <a key={a.text} href={a.href} className={i === 0 ? "hlavni" : undefined} onClick={() => setOkno(null)}>
                    <Ik n={a.ikona} /> {a.text} <span aria-hidden="true">›</span>
                  </a>
                ) : (
                  <button
                    key={a.text}
                    type="button"
                    className={i === 0 ? "hlavni" : undefined}
                    onClick={() => {
                      setOkno(null);
                      a.udelej?.();
                    }}
                  >
                    <Ik n={a.ikona} /> {a.text} <span aria-hidden="true">›</span>
                  </button>
                ),
              )}
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}

const PORADI_TONU: Ton[] = ["c", "o", "z", "s"];

/**
 * Detail vybrané lodi — stojí dole, nerotuje (LV-7). Tři řádky: hlavička
 * se semaforem a úkony „Co teď", měřidla, telefony. Obraz, ne věty:
 * barva podle hodnoty se přečte přes stůl i z člunu.
 */
function DetailLodi({
  prehled,
  r,
  spor,
  rozjizdkaBezi,
  baterieZTabule,
  stopa,
  onOkno,
  onZavri,
}: {
  prehled: Prehled;
  r: { l: LodPole; klice: KlicPole[] | null; zdroje: ZdrojVstup[]; odznaky: Odznak[]; zasah: boolean };
  spor: SporPoloh | undefined;
  rozjizdkaBezi: number | null;
  baterieZTabule: (number | null)[] | undefined;
  stopa: (() => void) | null;
  onOkno: (o: Odznak) => void;
  onZavri: () => void;
}) {
  const { serie, zavod } = prehled;
  const { l, odznaky } = r;
  const p = prehled.lode?.[l.lodId];
  const c = cesty(serie, zavod, l.lodId, p);
  const nejhorsi = [...odznaky].sort((a, b) => PORADI_TONU.indexOf(a.ton) - PORADI_TONU.indexOf(b.ton))[0];
  const semafor: "c" | "o" | "z" = nejhorsi?.ton === "c" ? "c" : nejhorsi?.ton === "o" || r.zasah ? "o" : "z";
  const telefony = r.klice === null ? null : ziveKlice(r.klice);
  const sleduji = (telefony ?? []).filter((k) => k.sleduje);

  const bodu = r.zdroje.reduce((s, z) => s + z.bodu, 0);
  const jinych = r.zdroje.reduce((s, z) => s + z.podvrzenych, 0);
  const podil = bodu > 0 ? Math.round((jinych / bodu) * 100) : null;
  const bat = sleduji.map((k) => k.baterieProcent).filter((b): b is number => typeof b === "number");
  const zTabule = (baterieZTabule ?? []).filter((b): b is number => typeof b === "number");
  const nejslabsi = bat.length ? Math.min(...bat) : zTabule.length ? Math.min(...zTabule) : null;
  const naMape = spor ? spor.telefony.filter((t) => t.ukazany).length : sleduji.length > 0 && l.stari !== null ? 1 : 0;
  const posadka = [p?.kapitan, ...(p?.posadka ?? [])].filter((x, i, a): x is string => !!x && a.indexOf(x) === i);

  const tonPodil: Ton = podil === null ? "s" : jinych > 0 && r.zdroje.some((z) => z.posledniPodvrzeny) ? "o" : jinych > 0 ? "s" : "z";
  const tBat = tonBaterie(nejslabsi);

  return (
    <aside className="lnvt-detail" aria-label={`Detail lodi ${l.lod}`}>
      <div className="lnvt-d-hlava">
        <span className={`lnvt-sem s-${semafor}`} role="img" aria-label={semafor === "c" ? "semafor: červená" : semafor === "o" ? "semafor: oranžová, chce zásah" : "semafor: zelená"}>
          <i />
          <i />
          <i />
        </span>
        <a className="lnvt-d-nazev" href={c.lod} title="Loď v Přihláškách regaty">
          {l.lod} ›
        </a>
        <small>{[l.cisloPlachty, l.kategorie].filter(Boolean).join(" · ")}</small>
        {posadka.length > 0 && (
          <span className="lnvt-posadka">
            {posadka.slice(0, 5).map((j, i) => (
              <a key={j} href={c.lod} title={i === 0 && p?.kapitan ? `${j} · kapitán` : j} className={i === 0 && p?.kapitan ? "kap" : undefined}>
                {inicialy(j)}
              </a>
            ))}
          </span>
        )}
        {nejhorsi && nejhorsi.ton !== "z" && (
          <button type="button" className={`lnvt-d-veta t-${nejhorsi.ton}`} onClick={() => onOkno(nejhorsi)}>
            <Ik n={nejhorsi.ikona} /> {nejhorsi.slovo}
            {l.kde ? ` · ${l.kde}` : ""}
          </button>
        )}
        <span className="lnvt-mezera" />
        <span className="lnvt-cotedd">
          {c.tel && (
            <a className="lnvt-ib hlavni" href={c.tel}>
              <Ik n="telefon" /> {p?.kapitan ? `Zavolat ${p.kapitan.split(" ")[0]}` : "Zavolat"}
            </a>
          )}
          {r.odznaky.some((o) => o.druh === "bez-telefonu") && (
            <a className={`lnvt-ib${c.tel ? "" : " hlavni"}`} href={c.sparovat}>
              <Ik n="qr" /> Spárovat
            </a>
          )}
          {stopa && (
            <button type="button" className="lnvt-ib" onClick={stopa} title="Stopa v Záznamu">
              <Ik n="trat" /> Stopa
            </button>
          )}
          <a className="lnvt-ib" href={c.lod} title="Loď v Přihláškách">
            <Ik n="lod" /> Přihlášky
          </a>
          <button type="button" className="lnvt-ib zavri" onClick={onZavri} aria-label="Zavřít detail">
            ×
          </button>
        </span>
      </div>

      <div className="lnvt-mt">
        <div className={`lnvt-m t-${tonStari(l.stari)}`}>
          <Ik n="hodiny" />
          <b>{l.stari === null ? "—" : predJakDlouho(l.stari).replace("před ", "")}</b>
          <small>poloha</small>
        </div>
        {stopa && podil !== null ? (
          <button type="button" className={`lnvt-m t-${tonPodil}`} onClick={stopa} title={`${jinych} z ${bodu} bodů z jiné aplikace — Stopa v Záznamu`}>
            <Ik n="podvrh" />
            <b>{podil} %</b>
            <small>z jiné aplikace</small>
          </button>
        ) : (
          <div className={`lnvt-m t-${tonPodil}`} title={podil === null ? "Od otevření dne žádný bod" : `${jinych} z ${bodu} bodů z jiné aplikace`}>
            <Ik n="podvrh" />
            <b>{podil === null ? "—" : `${podil} %`}</b>
            <small>z jiné aplikace</small>
          </div>
        )}
        <div className={`lnvt-m t-${tBat}`}>
          <Ik n="baterie" />
          <b>{nejslabsi === null ? "—" : `${nejslabsi} %`}</b>
          <small>nejslabší baterie</small>
        </div>
        <a className={`lnvt-m t-${sleduji.length ? "z" : "c"}`} href="#lnvt-telefony">
          <Ik n="telefon" />
          <b>{telefony === null ? "?" : sleduji.length}</b>
          <small>{telefony === null ? "nedaří se načíst" : `${naMape} na mapě`}</small>
        </a>
      </div>

      {spor && <p className="lnvt-spor">{vetaSporu(spor)}</p>}

      <div id="lnvt-telefony">
        {telefony === null ? (
          <p className="poznamka">Telefony se teď nedaří načíst.</p>
        ) : telefony.length === 0 ? (
          <p className="poznamka">
            Bez telefonu. <a href={c.sparovat}>Spárovat u stolu ›</a>
          </p>
        ) : (
          telefony.map((k) => {
            const z = r.zdroje.find((x) => x.klicId === k.id);
            const ve = spor?.telefony.find((t) => t.klicId === k.id);
            const jmeno = k.jmeno ?? `telefon ${k.id}`;
            const ios = k.platforma === "ios";
            const zdroj: { ton: Ton; text: string } = ios
              ? { ton: "s", text: "iPhone zdroj neřekne" }
              : !z
                ? { ton: "s", text: "zatím nic" }
                : z.posledniPodvrzeny
                  ? { ton: "o", text: "jiná aplikace" }
                  : { ton: "z", text: "GPS" };
            const bb = k.baterieProcent ?? null;
            return (
              <div key={k.id} className={`lnvt-tr${k.sleduje ? "" : " odepnuty"}`}>
                <span className={`lnvt-av${k.kormidelnik ? " kap" : ""}`} aria-hidden="true">
                  {inicialy(jmeno)}
                </span>
                <span className="lnvt-tr-jm">
                  <b>{jmeno}</b>
                  <small>
                    {[
                      ve?.role ? ROLE_TELEFONU[ve.role] : k.kormidelnik ? "kormidelník" : "posádka",
                      ios ? "iPhone" : k.platforma === "android" ? "Android" : null,
                      ve ? (ve.ukazany ? "na mapě" : ve.vzdalenostM != null ? `${metry(ve.vzdalenostM)} od místa na mapě` : null) : null,
                      ve?.vyrazeny ? "z mapy vyřazený" : null,
                      k.sleduje ? null : "odepnutý",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </span>
                <span className="lnvt-kt">
                  <span title="zdroj polohy">
                    <i className={`t-${zdroj.ton}`} />
                    {zdroj.text}
                  </span>
                  <span title="baterie">
                    <i className={`t-${tonBaterie(bb)}`} />
                    <span className={`lnvt-bat t-${tonBaterie(bb)}`}>
                      <b style={{ width: `${bb ?? 0}%` }} />
                    </span>
                    {bb === null ? "?" : `${bb} %`}
                  </span>
                </span>
                {k.sleduje && rozjizdkaBezi !== null ? (
                  <DruheKlepnuti
                    shrnuti={
                      <span className="lnvt-ib cr" aria-label={`Odepnout ${jmeno}…`}>
                        <Ik n="odpojit" />
                      </span>
                    }
                    veta={`Platí i pro další regaty, dokud ho nikdo nepřipne. Z ${rozjizdkaBezi}. rozjížďky pak nebude stopa.`}
                    tlacitko={`Odepnout ${jmeno} lodi ${l.lod}`}
                    akce={sledovaniAkce}
                    trida="lnv-telefon-dk"
                  >
                    <input type="hidden" name="serie" value={serie} />
                    <input type="hidden" name="zavod" value={zavod} />
                    <input type="hidden" name="klic" value={k.id} />
                    <input type="hidden" name="lod" value={l.lodId} />
                    <input type="hidden" name="sleduje" value="ne" />
                  </DruheKlepnuti>
                ) : (
                  <form action={sledovaniAkce}>
                    <input type="hidden" name="serie" value={serie} />
                    <input type="hidden" name="zavod" value={zavod} />
                    <input type="hidden" name="klic" value={k.id} />
                    <input type="hidden" name="lod" value={l.lodId} />
                    <input type="hidden" name="sleduje" value={k.sleduje ? "ne" : "ano"} />
                    <button
                      type="submit"
                      className={`lnvt-ib${k.sleduje ? " cr" : ""}`}
                      aria-label={`${k.sleduje ? "Odepnout" : "Připnout"} ${jmeno}`}
                      title={k.sleduje ? "Odepnout — platí i pro další regaty" : "Připnout zpátky"}
                    >
                      <Ik n={k.sleduje ? "odpojit" : "pridat"} />
                      {!k.sleduje && " Připnout"}
                    </button>
                  </form>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}

/**
 * Jedno tlačítko tahu podle fáze dne (bod 7) — <b>ze snímku</b>, ne
 * z jednorázového načtení: jinak nahoře stojí „Uzavřít den" nad dnem,
 * který se už sám zavřel.
 */
function TahDne({ prehled, oknoBezi, vetaUzavreni }: { prehled: Prehled; oknoBezi: boolean; vetaUzavreni: string }) {
  const { serie, zavod, smiUzavrit } = prehled;
  if (!oknoBezi)
    return (
      <>
        {/* <b>Otevřít den bydlí v Dni regaty</b> (konzilium Průvodce dnem,
            bod 11): tam jsou volby viditelnosti i věta se zámky v jednom
            kroku. Moderátorské rozhodnutí 10. 12.: jedno místo pro úkon. */}
        <Link className="lnv-tah" href={`/sprava/${serie}/zavod/${zavod}#rozprava`}>
          Otevřít den
        </Link>
        <p className="lnv-pozn">obvykle při rozpravě · v Dni regaty</p>
      </>
    );
  if (!smiUzavrit)
    return (
      <p className="lnv-pozn">
        Den uzavře pořadatel, nebo samo do 90 min po <i>Jedeme do přístavu</i>.
      </p>
    );
  return (
    /* Za jízdy je tah appky (bod 7), proto obrysový rozbalovač, ne plné
       tlačítko na místě ranního „Otevřít den" (7-psycholog). */
    <DruheKlepnuti
      shrnuti="Uzavřít den…"
      trida="lnv-uzavrit"
      veta={
        <>
          {vetaUzavreni} Jestli jsou všichni na břehu, rozhoduje komise, ne telefony.
        </>
      }
      tlacitko="Uzavřít den"
      akce={uzavriAkce}
    >
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
    </DruheKlepnuti>
  );
}

type SporPoloh = NonNullable<SnimekPole["spory"]>[number];

const ROLE_TELEFONU: Record<string, string> = { Kormidelnik: "kormidelník", Kapitan: "kapitán" };

function metry(m: number) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}

/** Co se s polohou lodi děje, jednou větou podle verdiktu (krok 2b). */
function vetaSporu(s: SporPoloh) {
  switch (s.verdikt) {
    case "Kapitan":
      return "Mapa ukazuje telefon kapitána, ostatní jsou z mapy vyřazené.";
    case "Vetsina":
      return "Mapa ukazuje místo, na kterém se shodnou ostatní telefony.";
    case "KapitanVybocuje":
      return "Kapitánův telefon ukazuje jinde než ostatní. Mapa ho ukazuje dál; vést polohu může někdo z posádky, když jeho telefon odepneš.";
    default:
      return "Telefony se neshodnou a žádný není kapitánův. Loď je na mapě skrytá, dokud jeden neodepneš.";
  }
}

