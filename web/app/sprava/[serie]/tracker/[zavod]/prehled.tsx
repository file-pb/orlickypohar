"use client";

import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import type { Znacka } from "@/app/nacrt/mapa/plavba";
import type { SnimekPole } from "@/lib/snimek-pole";
import type { ZaznamRozjizdky } from "@/lib/zaznam";
import { azimut, nejblizsiStrana, vzdalenostM } from "@/lib/stavba-prvku";
import { NAZVY_SMERU } from "@/lib/trat";
import {
  predJakDlouho,
  stavPole,
  tvar,
  vetaUzavreni,
  type KlicVstup,
  type LodPole,
  type Tvar,
  kdeVuciTrati,
} from "@/lib/lode-na-vode";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { sledovaniAkce, uzavriAkce } from "./akce";

/** Co o obrazovce ví server: kdo se dívá a kam vést. */
export type Prehled = {
  serie: string;
  zavod: string;
  /** Uzavřít den jen pořadatel regaty (Z3, i na serveru). */
  smiUzavrit: boolean;
};

/** Lodička ve flotile, v pásu i v řádku — tvar nese úroveň (bod 3). */
function Lodicka({ t, title }: { t: Tvar; title?: string }) {
  return (
    <svg className={`rz-i lnv-l lnv-l-${t}`} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <use href="#rz-lod" />
      {t === "v" && <path d="M3 3 21 21" className="lnv-skrt" />}
    </svg>
  );
}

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

/**
 * Kostičky baterie: výplň zdola podle procent, stejná řeč jako na kartě přihlášek.
 * U lodi „bez telefonu" se nekreslí: dva protichůdné údaje v jednom řádku
 * by se nevěřily oba.
 */
function Baterie({ b, spor = false }: { b: (number | null)[] | undefined; spor?: boolean }) {
  if (!b || b.length === 0) return null;
  // <b>Telefon ve sporu nesmí vypadat jako fungující</b> (2-design,
  // posádka na regatu): s plnou baterií by svítil zeleně, přitom mapa
  // ukazuje jen jedno z jeho dvou míst. Barva sporu, a slovy v popisu —
  // samotná barva nestačí.
  const popis =
    b.map((x) => (x === null ? "baterie nehlášená" : `baterie ${x} %`)).join(" · ") +
    (spor ? " · dva telefony, dvě místa" : "");
  return (
    <span className={`lnv-bat${spor ? " spor" : ""}`} title={popis} aria-label={popis}>
      {b.map((x, i) => (
        <i
          key={i}
          className={`rp-bat${x === null ? " bez" : x < 15 ? " doslo" : x < 40 ? " dochazi" : ""}`}
          style={x === null ? undefined : ({ "--baterie": `${x}%` } as CSSProperties)}
        />
      ))}
    </span>
  );
}

/**
 * Lodě na vodě — přehled pole nad mapou (konzilium Lodě živě, bod 1).
 * Pořadí je celé rozhodnutí: verdikt, pás počtů, flotila, fronta, tlačítko
 * tahu, záložky, mapa, listina. Kdo vidí horních ~300 px, ví, jestli má
 * něco dělat.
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
  mapa: ReactNode;
}) {
  const { serie, zavod } = prehled;

  if (!snimek)
    return (
      <p className="lnv-stare" role="alert">
        Polohy se nepodařilo načíst. Obrazovka to zkouší znovu každých 5 s.
      </p>
    );

  const klice = snimek.klice
    ? new Map<number, KlicVstup[]>(snimek.klice.map((k) => [k.lodId, k.klice]))
    : null;
  const dojezdy =
    snimek.dojezdy === undefined
      ? undefined
      : snimek.dojezdy === null
        ? null
        : { cislo: snimek.dojezdy.cislo, lode: new Map(snimek.dojezdy.lode.map((l) => [l.lod, l])) };

  const vSporu = new Set((snimek.spory ?? []).map((sp) => sp.lodId));
  const pole = stavPole({
    ted,
    oknoBezi: snimek.oknoBezi,
    lode: snimek.lode,
    klice,
    dojezdy,
    stare,
    kde: kdeNaTrati(znacky),
  });

  const casSnimku = Date.parse(snimek.ted);
  const vZaznamu = cislo !== null;
  const zaznamOd = zaznam?.od ? cas(Date.parse(zaznam.od), false) : null;
  const zaznamDo = zaznam?.do ? cas(Date.parse(zaznam.do), false) : null;

  // Řádek pod frontou: z kdy je stav a co ze složek chybí (bod 9).
  const slozky: string[] = [];
  if (snimek.klice === null) slozky.push("telefony se teď nedaří načíst");
  if (snimek.dojezdy === null) slozky.push("dojezdy se teď nedaří načíst");
  else if (snimek.dojezdy)
    slozky.push(
      snimek.dojezdy.zapsano === 0
        ? `dojezdy ${snimek.dojezdy.cislo}. rozjížďky zatím nezapsané`
        : `dojezdy ${snimek.dojezdy.cislo}. rozjížďky: ${snimek.dojezdy.zapsano} ${tvar(snimek.dojezdy.zapsano, "zapsaný", "zapsané", "zapsaných")}`,
    );

  const souhrnZive = (
    <>
      {stare ? (
        /* Pruh nahradí verdikt, nestojí nad ním (bod 8): zelené „v pořádku"
           pod varováním by byly dvě věty, kterým se nevěří ani jedné. */
        <p className="lnv-stare" role="alert">
          Stav z {cas(casSnimku, false)} · {predJakDlouho(ted - casSnimku)} — spojení se nedaří.
          <small>Co vidíš, je stará poloha — nevíme, jestli se někdo přestal hlásit.</small>
        </p>
      ) : (
        <p className={`lnv-verdikt${pole.vystraha ? " vystraha" : ""}`} role="status">
          {pole.verdikt}
        </p>
      )}

      {pole.pocty.length > 0 && (
        <p className="lnv-pas">
          {pole.pocty.map((p) => (
            <span key={p.skupina}>
              <Lodicka t={p.tvar} />
              {p.skupina} <b>{p.pocet}</b>
            </span>
          ))}
        </p>
      )}

      {pole.lode.length > 0 && (
        <p className="lnv-flotila" aria-label={`Flotila: ${pole.lode.length} lodí podle stavu`}>
          {pole.lode.map((l) => (
            <Lodicka key={l.lodId} t={l.tvar} title={`${l.lod} · ${l.slovo}`} />
          ))}
        </p>
      )}
    </>
  );

  return (
    <section className="lnv">
      {/* Na monitoru stojí mapa vpravo vedle hlavy i listiny (Filip 10. 12.:
          Lodě na vodě se čte hlavně z počítače); na telefonu zůstává pořadí
          hlava → mapa → listina. */}
      <div className="lnv-hlava">
        {/* Záložky Živě · Záznam (bod 14): záznam je režim celé horní části. */}
        {kZaznamu.length > 0 && (
          <div className="lnv-zalozky" role="tablist">
            <button type="button" role="tab" aria-selected={!vZaznamu} onClick={() => setCislo(null)}>
              Živě
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={vZaznamu}
              onClick={() => setCislo(cislo ?? kZaznamu[kZaznamu.length - 1].cislo)}
            >
              Záznam
            </button>
          </div>
        )}

        {vZaznamu ? (
          <>
            <p className="lnv-zaznam-hlava">
              <b>
                Záznam {cislo}. rozjížďky{zaznamOd ? ` · ${zaznamOd}–${zaznamDo ?? "běží"}` : ""}
              </b>
              <button type="button" onClick={() => setCislo(null)}>
                Zpět na živě
              </button>
            </p>
            {kZaznamu.length > 1 && (
              <p className="lnv-vyber">
                {kZaznamu.map((r) => (
                  <button key={r.cislo} type="button" aria-pressed={r.cislo === cislo} onClick={() => setCislo(r.cislo)}>
                    {r.cislo}.{r.stav === "Probiha" ? " (běží)" : ""}
                  </button>
                ))}
              </p>
            )}
          </>
        ) : (
          <>
            {souhrnZive}

            {pole.fronta.length > 0 && (
              <ul className="lnv-fronta">
                {pole.fronta.slice(0, 3).map((l) => (
                  <li key={l.lodId}>
                    <a href={`#lod-${l.lodId}`} className={l.uroven === "vystraha" ? "vystraha" : undefined}>
                      <Lodicka t={l.tvar} />
                      <span>
                        <b>
                          {l.lod} · {l.slovo}
                        </b>
                        {l.kde && <small>{l.kde}</small>}
                      </span>
                      <Baterie
                        b={l.skupina === "bez telefonu" ? undefined : snimek.baterie?.[l.lod]}
                        spor={vSporu.has(l.lodId)}
                      />
                      {l.kategorie && <span className="lnv-trida">{l.kategorie}</span>}
                    </a>
                  </li>
                ))}
                {pole.fronta.length > 3 && (
                  <li>
                    <a href="#listina" className="lnv-dalsi">
                      a další {pole.fronta.length - 3} ›
                    </a>
                  </li>
                )}
              </ul>
            )}

            {!stare && (
              <p className="lnv-cas">
                Stav z {cas(casSnimku)} · {predJakDlouho(ted - casSnimku)}
                {slozky.length > 0 && ` · ${slozky.join(" · ")}`}
              </p>
            )}

            <TahDne prehled={prehled} oknoBezi={snimek.oknoBezi} vetaUzavreni={vetaUzavreni(pole)} />
          </>
        )}
      </div>

      <div className="lnv-mapa">
        {/* V záznamu je druhé „Zpět na živě" u posuvníku v mapě (bod 14). */}
        {mapa}
        {/* Poplach z vody nesmí zmizet, ale nesmí se plést do minulosti. */}
        {vZaznamu && (
          <p className="lnv-zivesbal">
            Živě teď: {pole.pocty.map((p) => `${p.skupina} ${p.pocet}`).join(" · ")}
            {pole.vystraha && ` (${pole.fronta.filter((l) => l.uroven === "vystraha").map((l) => l.lod).join(", ")})`} · stav z{" "}
            {cas(casSnimku, false)}
          </p>
        )}
      </div>

      <SporyTelefonu
        serie={serie}
        zavod={zavod}
        spory={snimek.spory ?? []}
        rozjizdkaBezi={kZaznamu.find((r) => r.stav === "Probiha")?.cislo ?? null}
      />

      <Listina
        serie={serie}
        zavod={zavod}
        lode={pole.lode}
        klice={klice}
        baterie={snimek.baterie ?? null}
        vSporu={vSporu}
        rozjizdkaBezi={kZaznamu.find((r) => r.stav === "Probiha")?.cislo ?? null}
      />
    </section>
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

/**
 * „Dva telefony, dvě místa“ (konzilium posádka na regatu, body 6 a 8
 * a krok 2b). Za loď posílá polohu víc telefonů a jsou od sebe dál než mez
 * regaty. <b>Trasy se ukládají všechny</b>; tady se jen rozhoduje, kterou
 * ukáže mapa, a špatný telefon se odepne <b>přímo z řádku</b>.
 */
function SporyTelefonu({
  serie,
  zavod,
  spory,
  rozjizdkaBezi,
}: {
  serie: string;
  zavod: string;
  spory: SporPoloh[];
  rozjizdkaBezi: number | null;
}) {
  if (spory.length === 0) return null;
  return (
    <div className="lnv-spory" id="spory">
      <h2>{spory.length === 1 ? "Loď hlásí dvě místa" : `${spory.length} lodě hlásí víc míst`}</h2>
      {spory.map((s) => (
        <div key={s.lodId} className="lnv-spor">
          <p>
            <b>{s.lod}</b>: {s.telefony.length === 2 ? "dva telefony, dvě místa" : `${s.telefony.length} telefony na různých místech`}.{" "}
            {vetaSporu(s)}
          </p>
          <ul className="seznam tenky">
            {s.telefony.map((t) => {
              const jmeno = t.jmeno ?? `telefon ${t.klicId}`;
              const popis = [
                t.role ? ROLE_TELEFONU[t.role] : "posádka",
                t.ukazany ? "na mapě" : t.vzdalenostM != null ? `${metry(t.vzdalenostM)} od místa na mapě` : null,
                t.vyrazeny ? "z mapy vyřazený" : null,
              ].filter(Boolean).join(" · ");
              return (
                <li key={t.klicId}>
                  <span>
                    <b>{jmeno}</b> <small>{popis}</small>
                  </span>
                  {rozjizdkaBezi !== null ? (
                    <DruheKlepnuti
                      shrnuti={`Odepnout ${jmeno}…`}
                      veta={`Platí i pro další regaty, dokud ho nikdo nepřipne. Trasa, kterou poslal, zůstane.`}
                      tlacitko={`Odepnout ${jmeno} lodi ${s.lod}`}
                      akce={sledovaniAkce}
                      trida="lnv-telefon-dk"
                    >
                      <input type="hidden" name="serie" value={serie} />
                      <input type="hidden" name="zavod" value={zavod} />
                      <input type="hidden" name="klic" value={t.klicId} />
                      <input type="hidden" name="sleduje" value="ne" />
                    </DruheKlepnuti>
                  ) : (
                    <form action={sledovaniAkce} className="lnv-telefon">
                      <input type="hidden" name="serie" value={serie} />
                      <input type="hidden" name="zavod" value={zavod} />
                      <input type="hidden" name="klic" value={t.klicId} />
                      <input type="hidden" name="sleduje" value="ne" />
                      <button type="submit">Odepnout {jmeno}</button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * Listina všech lodí (bod 4 a 13): rozbalený řádek nese telefony
 * a odepnutí. <b>Odebrání klíče tu není</b> — rozsah práva (regata) je užší
 * než rozsah následku (klíč lodi napořád); zůstává kapitánovi v Mých lodích.
 */
function Listina({
  serie,
  zavod,
  lode,
  klice,
  baterie,
  vSporu,
  rozjizdkaBezi,
}: {
  serie: string;
  zavod: string;
  lode: LodPole[];
  klice: Map<number, KlicVstup[]> | null;
  baterie: Record<string, (number | null)[]> | null;
  /** Lodě, jejichž telefony hlásí dvě místa. */
  vSporu: Set<number>;
  /** Číslo běžící rozjížďky: odepnutí pak chce druhé klepnutí (bod 13). */
  rozjizdkaBezi: number | null;
}) {
  if (lode.length === 0) return null;
  return (
    <div className="lnv-listina" id="listina">
      <h2>
        {lode.length === 1 ? "Loď" : `Všech ${lode.length} lodí`} podle stavu
      </h2>
      {lode.map((l) => {
        const telefony = klice?.get(l.lodId)?.filter((k) => !k.odebran) ?? null;
        return (
          <details key={l.lodId} id={`lod-${l.lodId}`} className={`lnv-lod lnv-${l.uroven}`}>
            <summary>
              <Lodicka t={l.tvar} />
              <span>
                <b>{l.lod}</b>
                <small>
                  {[l.cisloPlachty, l.slovo, l.kde].filter(Boolean).join(" · ")}
                </small>
              </span>
              <Baterie b={l.skupina === "bez telefonu" ? undefined : baterie?.[l.lod]} spor={vSporu.has(l.lodId)} />
            </summary>
            <div className="lnv-uvnitr">
              {telefony === null ? (
                <p className="poznamka">Telefony se teď nedaří načíst.</p>
              ) : telefony.length === 0 ? (
                <p className="poznamka">
                  Bez telefonu. Spáruje kapitán nebo posádka v <Link href="/moje-lode">Mých lodích</Link>.
                </p>
              ) : (
                telefony.map((k) =>
                  k.sleduje && rozjizdkaBezi !== null ? (
                    <DruheKlepnuti
                      key={k.id}
                      shrnuti={`Odepnout telefon ${k.jmeno ?? k.id}…`}
                      veta={`Platí i pro další regaty, dokud ho nikdo nepřipne. Z ${rozjizdkaBezi}. rozjížďky pak nebude stopa.`}
                      tlacitko={`Odepnout telefon ${k.jmeno ?? k.id} lodi ${l.lod}`}
                      akce={sledovaniAkce}
                      trida="lnv-telefon-dk"
                    >
                      <input type="hidden" name="serie" value={serie} />
                      <input type="hidden" name="zavod" value={zavod} />
                      <input type="hidden" name="klic" value={k.id} />
                      <input type="hidden" name="sleduje" value="ne" />
                    </DruheKlepnuti>
                  ) : (
                  <form key={k.id} action={sledovaniAkce} className="lnv-telefon">
                    <input type="hidden" name="serie" value={serie} />
                    <input type="hidden" name="zavod" value={zavod} />
                    <input type="hidden" name="klic" value={k.id} />
                    <input type="hidden" name="sleduje" value={k.sleduje ? "ne" : "ano"} />
                    <button type="submit">
                      {k.sleduje ? "Odepnout" : "Připnout"} telefon {k.jmeno ?? k.id}
                    </button>
                    <span className="poznamka">
                      {k.sleduje
                        ? "Platí i pro další regaty, dokud ho nikdo nepřipne."
                        : "Telefon je odepnutý — nezaznamenává ani na dalších regatách."}
                    </span>
                  </form>
                  ),
                )
              )}
              <p className="poznamka">
                Párování a odebrání dělá kapitán v <Link href="/moje-lode">Mých lodích</Link>.
              </p>
            </div>
          </details>
        );
      })}
    </div>
  );
}
