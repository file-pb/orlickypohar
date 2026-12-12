import Link from "@/app/sprava/odkaz";
import type { PodminkaUznani, UznaniRegaty } from "@/lib/uznani";
import type { RozjizdkaRadek, ZapisRozjizdky } from "@/lib/vysledky";
import { SLOVO_DLAZDICE, polohaNaOse } from "@/lib/karta-rozjizdky";
import { protestAkce } from "../akce";
import { I, type Ikona } from "@/app/sprava/ikony";

/**
 * <b>Brána uznání obrázkem</b> (Filip, 7. 12. 2026; maketa
 * `docs/makety/rizeni-rozjizdek.html`, oddíl „Než regatu uznáš").
 *
 * Vysvětlení nestojí v odstavcích (Filip: *„to nikdo číst nebude"*), ale
 * v řešení samém: dlaždice s bublinou, vypnutá volba, krátký důvod u tlačítka.
 * Podmínky počítá server; tady se jen skládají do pěti dlaždic.
 */

/**
 * `nazev` platí pro splněnou podmínku, `ne` pro nesplněnou — nadpis nesmí
 * tvrdit opak toho, co ukazuje křížek (Filip, 7. 12. 2026: „Regata skončila /
 * Regata ještě neskončila"). `rada` je krátké „co s tím", když chybí čísla
 * rozjížděk, na které by se dalo klepnout.
 */
type Skupina = { kod: string; ikona: Ikona; nazev: string; ne: string; rada?: string; tip: string };

const SKUPINY: Skupina[] = [
  { kod: "skoncila", ikona: "kotva", nazev: "Regata skončila", ne: "Regata ještě běží", rada: "zavře ji „Jedeme do přístavu“",
    tip: "Rozhodčí na vodě klepl na „Jedeme do přístavu“ s volbou „regata končí“." },
  { kod: "jede", ikona: "plachta", nazev: "Nic se nejede", ne: "Ještě se jede",
    tip: "Žádná počítaná rozjížďka nesmí jet ani čekat na start. Ohlášenou, která se nejela, odjeď, nebo zruš." },
  { kod: "vysledek", ikona: "cil", nazev: "Aspoň jedna dojela", ne: "Žádná nedojela", rada: "regata nemá výsledek",
    tip: "Regata bez jediné dojeté rozjížďky nemá výsledek." },
  { kod: "revize", ikona: "oprava", nazev: "Opravy uložené", ne: "Čeká oprava",
    tip: "Rozjížďka vrácená k opravě musí mít opravu uloženou." },
  { kod: "lhuta", ikona: "hodiny", nazev: "Lhůta uplynula", ne: "Protestní lhůta běží",
    tip: "Dvě hodiny od posledního dojezdu. Zkrátit jde při uznání, s důvodem." },
];

type Stav = "ok" | "ne" | "ceka" | "nezname";

function stavSkupiny(kod: string, podminky: PodminkaUznani[]): { stav: Stav; polozky: PodminkaUznani[] } {
  const polozky = podminky.filter((p) => p.kod === kod);
  // Opravy: server je hlásí, jen když nějaká drží. Ticho znamená splněno.
  // <b>U ostatních skupin ticho není ✓</b> (konzilium Průvodce dnem, bod 9):
  // server je posílá vždycky, takže chybějící skupina je neznámo.
  if (polozky.length === 0) return { stav: kod === "revize" ? "ok" : "nezname", polozky };
  const nesplnene = polozky.filter((p) => !p.splnena);
  if (nesplnene.length === 0) return { stav: "ok", polozky };
  return { stav: nesplnene.every((p) => p.zkratitJde) ? "ceka" : "ne", polozky: nesplnene };
}

/** „Protestní lhůta běží do 04:03." pod nadpisem „Protestní lhůta běží" → „do 04:03." */
function bezNadpisu(veta: string | undefined, nadpis: string) {
  if (!veta) return null;
  return veta.startsWith(nadpis) ? veta.slice(nadpis.length).trim() || null : veta;
}

/**
 * Skupiny, které regata má. <b>Bez protestů není dlaždice lhůty</b>
 * (12. 12. 2026): server podmínku lhůty neposílá, a „Lhůta?" s otazníkem
 * by tvrdila, že o něčem neví — přitom žádná není.
 */
export function skupiny(protesty = true) {
  return protesty ? SKUPINY : SKUPINY.filter((s) => s.kod !== "lhuta");
}

export function skore(podminky: PodminkaUznani[], protesty = true) {
  return skupiny(protesty).filter((s) => stavSkupiny(s.kod, podminky).stav === "ok").length;
}

/** Pět dlaždic podmínek (čtyři bez protestů). Nesplněná ukáže čísla rozjížděk, které ji drží. */
/** `naKartu` vede na kartu rozjížďky; brána bydlí v Dni, karty na obrazovce Rozjížďky. */
export function DlazdicePodminek({
  podminky,
  naKartu,
  protesty = true,
}: {
  podminky: PodminkaUznani[];
  naKartu: (cislo: number) => string;
  protesty?: boolean;
}) {
  const navic = podminky.filter((p) => !p.splnena && (p.kod === "stav" || p.kod === "uznana"));
  return (
    <>
      {navic.map((p) => (
        <p key={p.kod} className="rz-navic" role="status">
          ✗ {p.veta}
        </p>
      ))}
      <ul className="rz-podm">
        {skupiny(protesty).map((s) => {
          const { stav, polozky } = stavSkupiny(s.kod, podminky);
          const znak = stav === "ok" ? "✓" : stav === "ceka" ? "◷" : stav === "nezname" ? "?" : "✗";
          const sRozjizdkou = polozky.filter((p) => p.rozjizdka !== null && p.rozjizdka !== undefined);
          return (
            <li key={s.kod} className={`rz-pd ${stav}`} title={s.tip}>
              <span className="rz-ik">
                <I n={s.ikona} />
              </span>
              <div>
                <b>{stav === "ok" ? s.nazev : stav === "nezname" ? `${s.nazev}?` : s.ne}</b>
                <small>
                  {stav === "nezname"
                    ? "neznámo — server to neposlal"
                    : stav !== "ok" && sRozjizdkou.length > 0
                    ? sRozjizdkou.map((p) => (
                        <a key={p.rozjizdka} href={naKartu(p.rozjizdka ?? 0)} className="rz-pan" title={p.veta}>
                          {p.rozjizdka}
                        </a>
                      ))
                    : s.kod === "revize" && stav === "ok"
                      ? "nic nečeká"
                      : stav === "ok"
                        ? (polozky[0]?.detail ?? null)
                        : (s.rada ?? bezNadpisu(polozky[0]?.veta, s.ne))}
                </small>
              </div>
              <span
                className="rz-zn"
                aria-label={stav === "ok" ? "splněno" : stav === "ceka" ? "čeká" : stav === "nezname" ? "neznámo" : "nesplněno"}
              >
                {znak}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

const hodina = (ms: number | string) =>
  new Date(ms).toLocaleTimeString("cs-CZ", { timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit" });

const DVE_HODINY = 2 * 60 * 60 * 1000;

type Priloha = NonNullable<RozjizdkaRadek["podani"]>[number]["prilohy"] extends (infer P)[] | null | undefined
  ? P
  : never;

/**
 * Přílohy podaného protestu (Filip, 12. 12. 2026): fotky jako náhledy,
 * video a záznam nativním přehrávačem — správa je bez javascriptu a nic
 * víc to nepotřebuje. Adresy jsou podepsané a krátkodobé; po vypršení
 * stačí stránku načíst znovu. Vidí je jen komise, API je jinému nevydá.
 */
function Prilohy({ prilohy }: { prilohy: Priloha[] }) {
  if (prilohy.length === 0) return null;
  const plati = prilohy.find((a) => a.platiDo)?.platiDo;
  return (
    <div className="rz-prilohy" aria-label={`Přílohy, ${prilohy.length}`}>
      {prilohy.map((a) =>
        !a.adresa ? (
          <span key={a.id} className="rz-priloha-ne">{DRUH[a.druh]} · teď nejde otevřít</span>
        ) : a.druh === "Foto" ? (
          <a key={a.id} href={a.adresa} target="_blank" rel="noopener noreferrer" className="rz-priloha-foto">
            <img src={a.nahled ?? a.adresa} alt="Fotka k protestu" loading="lazy" />
          </a>
        ) : a.druh === "Video" ? (
          <video key={a.id} controls preload="metadata" src={a.adresa} className="rz-priloha-video" />
        ) : (
          <audio key={a.id} controls preload="none" src={a.adresa} className="rz-priloha-zvuk" />
        ),
      )}
      {plati ? <small>odkazy platí do {hodina(plati)}, pak načti stránku znovu</small> : null}
    </div>
  );
}

const DRUH: Record<Priloha["druh"], string> = { Foto: "Fotka", Video: "Video", Zvuk: "Záznam" };

/**
 * Časová osa protestní lhůty: od posledního dojezdu po dvě hodiny, čárka
 * „teď" a kladívko tam, kde se zapsalo rozhodnutí.
 */
export function OsaLhuty({
  lhuta,
  rozhodnuti,
  ted,
}: {
  lhuta: UznaniRegaty["lhuta"];
  rozhodnuti: { zapsanoV: string }[];
  ted: number;
}) {
  if (!lhuta.zaklad) return null;
  const od = Date.parse(lhuta.zaklad);
  const konec = od + DVE_HODINY;
  const skutecny = lhuta.do ? Date.parse(lhuta.do) : konec;
  const uplynulo = polohaNaOse(od, konec, Math.min(ted, skutecny));
  const stav = lhuta.zkracena ? `zkrácena v ${hodina(skutecny)}` : lhuta.uplynula ? "uplynula" : "běží";
  return (
    <div className="rz-cas">
      <div className="rz-cas-h">
        <span>
          <I n="hodiny" /> <b>Protestní lhůta</b> {stav}
        </span>
        <span>2 h od posledního dojezdu</span>
      </div>
      <div className="rz-dr" role="img" aria-label={`Protestní lhůta ${stav}, konec ${hodina(skutecny)}`}>
        <div className="rz-pas" />
        <div className="rz-ubehlo" style={{ width: `${uplynulo}%` }} />
        {rozhodnuti.map((r, i) => (
          <div key={i} className="rz-pin" style={{ left: `${polohaNaOse(od, konec, Date.parse(r.zapsanoV))}%` }}
            title={`Rozhodnutí protestu v ${hodina(r.zapsanoV)}`}>
            <span>
              <I n="kladivko" />
            </span>
          </div>
        ))}
        {!lhuta.uplynula && <div className="rz-ted" style={{ left: `${polohaNaOse(od, konec, ted)}%` }} />}
      </div>
      <div className="rz-cas-h">
        <span>dojezd {hodina(od)}</span>
        <span>konec {hodina(skutecny)}</span>
      </div>
    </div>
  );
}

export type RadekAgendy = {
  cislo: number;
  lod: string;
  kod?: string | null;
  pravidlo?: string | null;
  zapsanoV: string;
};

export function agendaZ(rozjizdky: RozjizdkaRadek[]): RadekAgendy[] {
  return rozjizdky
    .flatMap((r) => (r.protesty ?? []).map((p) => ({ cislo: r.cislo, lod: p.lod, kod: p.kod, pravidlo: p.pravidlo, zapsanoV: p.zapsanoV })))
    .sort((a, b) => a.zapsanoV.localeCompare(b.zapsanoV));
}

/** Agenda protestů: co komise rozhodla a že je to v zápisu. */
export function Agenda({ radky, naKartu }: { radky: RadekAgendy[]; naKartu: (cislo: number) => string }) {
  if (radky.length === 0) return null;
  return (
    <div className="rz-agenda">
      <div className="rz-ag-h">
        <I n="kladivko" /> Agenda protestů
        <span>{radky.length === 1 ? "1 rozhodnutí" : `${radky.length} rozhodnutí`}</span>
      </div>
      {radky.map((r, i) => (
        <div key={i} className="rz-ag">
          <span className="rz-ag-ik">
            <I n="kladivko" />
          </span>
          <a className="rz-pan" href={naKartu(r.cislo)}>
            {r.cislo}
          </a>
          <div>
            <b>
              {r.lod} → {r.kod?.toUpperCase() ?? (r.pravidlo?.includes("43.1") ? "zproštěna" : "—")}
            </b>
            <small>
              {r.pravidlo ? `${r.pravidlo} · ` : ""}zapsáno {hodina(r.zapsanoV)}
            </small>
          </div>
          <span className="rz-ag-st" title="Rozhodnutí je uložené v zápisu rozjížďky.">✓ v zápisu</span>
        </div>
      ))}
    </div>
  );
}

const KODY_PROTESTU = [
  { kod: "", text: "—", tip: "Výsledek lodi zůstane, jak je." },
  { kod: "Dsq", text: "DSQ", tip: "Diskvalifikace. Pořadí lodi se nahradí kódem." },
  { kod: "Dne", text: "DNE", tip: "Diskvalifikace, kterou nejde škrtnout." },
  { kod: "Rdg", text: "RDG · náprava", tip: "Náprava. Body podle pravidel bodování." },
  // R13: loď, kterou porušení jiné lodi donutilo porušit pravidlo, se
  // netrestá. Trest (DSQ, DNE, ZFP) zmizí, pořadí zůstane.
  { kod: "Zprostena", text: "zproštěna", tip: "Zproštěna viny (ZPJ 43.1(a)). Trest zmizí, pořadí zůstane." },
] as const;

/**
 * Zápis rozhodnutí protestu. Krok 1 je odkaz na dlaždici rozjížďky (bez
 * javascriptu se vybraná rozjížďka pozná z adresy), krok 2 je u každé lodi
 * vlastní řada voleb, krok 3 je souhrn — ukazuje ho CSS přes `:has()`.
 */
export function ZapisProtestu({
  serie,
  zavod,
  rozjizdky,
  vybrana,
  zapis,
}: {
  serie: string;
  zavod: string;
  rozjizdky: RozjizdkaRadek[];
  vybrana: number | null;
  zapis: ZapisRozjizdky | null;
}) {
  const jde = (r: RozjizdkaRadek) => r.stav === "Dokoncena" && r.pocetVysledku > 0 && r.stavVysledku !== "Eliminovano";
  const proc = (r: RozjizdkaRadek) =>
    r.stav === "Probiha" ? "Jede se. Protest až po dojezdu."
    : r.stav === "Zrusena" || r.stavVysledku === "Eliminovano" ? "Zrušená, nepočítá se."
    : r.stav === "Planovana" ? "Nejela, nemá výsledky."
    : "Nemá zapsané výsledky.";
  const lode = zapis
    ? zapis.lode.filter((l) => l.poradiVCili !== null || l.kod !== null || l.naRegate)
    : [];
  const id = `protest-${vybrana ?? 0}`;
  // <b>Lodě v protestu nahoře</b> (Filip, 11. 12. 2026): posádky protest
  // podávají z telefonu, takže komise ví, o kterých lodích se jedná. Ty jdou
  // první, celé pole až pod rozbalovač. Bez podání zůstává celý seznam.
  const podani = (rozjizdky.find((r) => r.cislo === vybrana)?.podani ?? []).filter((p) => !p.stazenoV);
  const vProtestu = new Set(podani.flatMap((p) => [p.protestujici.prihlaskaId, ...p.proti.map((l) => l.prihlaskaId)]));
  const nahore = lode.filter((l) => vProtestu.has(l.prihlaskaId));
  const dalsi = lode.filter((l) => !vProtestu.has(l.prihlaskaId));
  const radek = (l: (typeof lode)[number]) => (
    <div key={l.prihlaskaId} className="rz-lr" role="radiogroup" aria-label={l.lod}>
      <i>
        {l.lod}
        <small>{l.kod ? l.kod.toUpperCase() : l.poradiVCili ? `${l.poradiVCili}.` : "bez výsledku"}</small>
      </i>
      {KODY_PROTESTU.map((k) => (
        <label key={k.kod} title={k.tip} className={k.kod ? "" : "nic-k"}>
          <input
            type="radio"
            name={`kod-${l.prihlaskaId}`}
            value={k.kod}
            id={`k-${l.prihlaskaId}-${k.kod || "nic"}`}
            defaultChecked={k.kod === ""}
          />
          <span>{k.text}</span>
        </label>
      ))}
    </div>
  );

  return (
    <section className="rz-prot" id="protest" aria-labelledby="protest-nadpis">
      <div className="rz-prot-h">
        <span className="rz-prot-ik">
          <I n="kladivko" />
        </span>
        <b id="protest-nadpis">Zapsat rozhodnutí protestu</b>
      </div>

      <p className="rz-otazka">
        <span className="rz-krok">1</span>Které rozjížďky se týká?
      </p>
      <div className="rz-volba">
        {rozjizdky.map((r) =>
          jde(r) ? (
            <Link
              key={r.cislo}
              className={`rz-vr${r.cislo === vybrana ? " vybrana" : ""}`}
              href={`/sprava/${serie}/zavod/${zavod}?protest=${r.cislo}#protest`}
              aria-current={r.cislo === vybrana ? "true" : undefined}
            >
              <MalaDlazdice r={r} />
              <small>{r.pocetVysledku === 1 ? "1 loď" : r.pocetVysledku <= 4 ? `${r.pocetVysledku} lodě` : `${r.pocetVysledku} lodí`}</small>
            </Link>
          ) : (
            <span key={r.cislo} className="rz-vr vyp" title={proc(r)} aria-disabled="true">
              <MalaDlazdice r={r} />
              <small>{SLOVO_DLAZDICE[r.stav]}</small>
            </span>
          ),
        )}
      </div>

      {vybrana !== null && zapis === null && <p className="rz-pozn">Zápis {vybrana}. rozjížďky se teď nedaří načíst.</p>}

      {/* <b>Doklady před rozhodnutím</b> (R11): záznam tras, tresty z vody,
          předčasné starty a pořadí v cíli na jedné obrazovce u stolu. */}
      {vybrana !== null && (
        <p className="rz-pozn">
          <Link href={`/sprava/${serie}/vysledky/${zavod}/${vybrana}/projednani`}>
            Doklady k projednání {vybrana}. rozjížďky
          </Link>{" "}
          — záznam tras, tresty z vody, předčasné starty a pořadí v cíli.
        </p>
      )}

      {vybrana !== null && zapis && (
        <form action={protestAkce} id={id} className="rz-komiks">
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="zavod" value={zavod} />
          <input type="hidden" name="cislo" value={vybrana} />
          <input type="hidden" name="revize" value={zapis.revize ?? 0} />
          {/* Souhrn bez javascriptu: řádek souhrnu se ukáže, když je
              zaškrtnutá jeho volba. Pravidla se skládají tady, protože
              id lodí zná až server. */}
          <style>
            {lode
              .flatMap((l) =>
                KODY_PROTESTU.filter((k) => k.kod).map(
                  (k) => `#${id}:has(#k-${l.prihlaskaId}-${k.kod}:checked) .rz-s-${l.prihlaskaId}-${k.kod}{display:flex}`,
                ),
              )
              .join("\n") +
              `\n#${id}:has(.rz-lr input:checked:not([value=""])) .rz-s-nic{display:none}` +
              `\n#${id}:not(:has(.rz-lr input:checked:not([value=""]))) .rz-ulozit{opacity:.5}`}
          </style>

          <fieldset className="rz-ram siroky">
            <legend>
              <span className="rz-krok">2</span>Co komise rozhodla u které lodi
            </legend>
            <small className="rz-ram-p">každá loď zvlášť · netknuté zůstanou</small>
            {podani.length > 0 ? (
              <>
                <ul className="rz-podani" aria-label="Podané protesty">
                  {podani.map((p) => (
                    <li key={p.id}>
                      <b>
                        {p.protestujici.lod} → {p.proti.map((l) => l.lod).join(", ")}
                      </b>
                      <small>
                        {p.zadaZprosteni ? "žádá zproštění viny, ZPJ 43.1(a) · " : ""}
                        {p.popis ? `${p.popis} · ` : ""}podáno {hodina(p.podanoV)}
                      </small>
                      <Prilohy prilohy={p.prilohy ?? []} />
                    </li>
                  ))}
                </ul>
                <div className="rz-lod-l">{nahore.map(radek)}</div>
                {dalsi.length > 0 && (
                  <details className="rz-dalsi-lode">
                    <summary>Další lodě ({dalsi.length})</summary>
                    <div className="rz-lod-l">{dalsi.map(radek)}</div>
                  </details>
                )}
              </>
            ) : (
              <div className="rz-lod-l">{lode.map(radek)}</div>
            )}
            <label className="rz-pravidlo">
              Pravidlo <small>nepovinné</small>
              <input name="pravidlo" maxLength={60} placeholder="ZPJ 31" />
            </label>
          </fieldset>

          <div className="rz-ram">
            <span className="rz-krok">3</span>
            <b>Souhrn a uložit</b>
            <ul className="rz-souhrn">
              <li className="rz-s-nic">zatím nic</li>
              {lode.flatMap((l) =>
                KODY_PROTESTU.filter((k) => k.kod).map((k) => (
                  <li key={`${l.prihlaskaId}-${k.kod}`} className={`rz-s rz-s-${l.prihlaskaId}-${k.kod}`}>
                    <I n="kladivko" />
                    {l.lod}
                    {l.poradiVCili ? ` ${l.poradiVCili}.` : ""} → {k.text.split(" ")[0]}
                  </li>
                )),
              )}
            </ul>
            <button
              type="submit"
              className="rz-btn rz-ulozit"
              title="Změní zápis rozjížďky, lodím dá značku kladívka a přidá řádek do agendy."
            >
              Uložit rozhodnutí
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function MalaDlazdice({ r }: { r: RozjizdkaRadek }) {
  const trida = { Planovana: "plan", Probiha: "jede", Dokoncena: "odjeta", Zrusena: "zrus" }[r.stav];
  return (
    <span className={`rz-dl rz-dl-${trida}`} aria-label={`${r.cislo}. rozjížďka`}>
      <span className="rz-dl-st">{SLOVO_DLAZDICE[r.stav]}</span>
      <span className="rz-dl-cis">{r.cislo}</span>
      <span className="rz-dl-cas">
        {r.startV ? hodina(r.startV) : "—"}
      </span>
    </span>
  );
}
