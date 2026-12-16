/**
 * <b>Den regaty jako jízdní řád</b> (Filip, 9. 12. 2026; maketa
 * `docs/makety/den-regaty.html`, druhá verze; závěr konzilia
 * `docs/konzilium/pruvodce-dnem/ZAVER.md`).
 *
 * Čtrnáct kroků na čtyřech místech, v pořadí, jak jdou za sebou. Stav
 * každého kroku se počítá z dat, nic se neodklikává ručně. Krok „na řadě"
 * je první, který čeká na člověka; jen ten se na stránce rozbalí.
 *
 * <b>Neznámo není hotovo</b> (závěr, bod 9): co se nepodařilo načíst, je
 * `nezname` a stojí za pohled, nikdy ✓.
 *
 * <b>Po rozpravě se příprava nedohání.</b> Kroky 1–6, které nedoběhly,
 * jsou od rozpravy `pozor` — upozorní, ale den nezastaví; na řadě je pak
 * to, co se dít doopravdy dá.
 *
 * Čisté funkce bez `@/` importů — testy webu běží na holém nodu.
 */
import type { components } from "./schema";

type S = components["schemas"];

export type Misto = "pred" | "rano" | "voda" | "navrat";

export const NAZVY_MIST: Record<Misto, string> = {
  pred: "Před regatou",
  rano: "Ráno v klubovně",
  voda: "Na vodě",
  navrat: "Po návratu",
};

export type IdKroku =
  | "vypsani"
  | "prihlasky"
  | "smernice"
  | "prezence"
  | "telefony"
  | "videni"
  | "rozprava"
  | "trat"
  | "rozjizdky"
  | "pristav"
  | "vysledky"
  | "lhuta"
  | "uznani"
  | "vyhlaseni";

/**
 * - `hotovo` — z dat splněno;
 * - `ceka` — čeká na člověka; první takový je na řadě;
 * - `appka` — děje se v appce na vodě, web jen ukazuje;
 * - `bezi` — běží čas (protestní lhůta), nikdo nic nedělá;
 * - `pozor` — nezastaví den, ale stojí za pohled;
 * - `nezname` — data se nenačetla;
 * - `pozdeji` — přijde, teď se nedá nic dělat.
 */
export type StavKroku = "hotovo" | "ceka" | "appka" | "bezi" | "pozor" | "nezname" | "pozdeji";

export type Krok = {
  id: IdKroku;
  cislo: number;
  misto: Misto;
  nazev: string;
  stav: StavKroku;
  /** Krátký řádek pod názvem. */
  veta: string;
  /** Kdy se to stalo nebo stane, „H:MM" nebo den. */
  kdy?: string;
};

export type LodDne = { lod: string; stav: S["StavUcasti"] | null; zaplaceno: boolean };
export type RozjizdkaDne = {
  cislo: number;
  stav: S["StavRozjizdky"];
  stavVysledku: S["StavVysledku"];
  startV: string | null;
};
export type OknoDne = { den: number; otevrenoV: string; zavrenoV: string | null; bezi: boolean };

/**
 * Všechno, z čeho se den skládá. `undefined` = nepodařilo se načíst (nebo
 * na to přihlášený nemá právo) a krok bude `nezname`.
 */
export type VstupDne = {
  ted: number;
  stavZavodu: S["StavZavodu"];
  /** Je dnes den regaty (nebo jeden z jejích dnů)? Pak se přihlášky dohánějí při prezenci. */
  jeDenRegaty?: boolean;
  /** Body vypsání, které chybí; prázdné = vypsání je úplné. */
  chybiVeVypsani?: readonly string[];
  uzaverkaPrihlasek?: string | null;
  prvniVyzyvaciZnameni?: string | null;
  lode?: readonly LodDne[];
  smerniceVisi?: number;
  /** Lodě na regatě: kolik má telefon a které ne (`telefony-lodi.ts`). */
  telefony?: { sTelefonem: number; lodi: number; bez: readonly string[] };
  videni?: { zamceno: boolean; zamcenoV: string | null; popis: string };
  okna?: readonly OknoDne[];
  trate?: readonly { stav: S["StavTrati"]; prijatoV: string | null }[];
  rozjizdky?: readonly RozjizdkaDne[];
  konecDne?: { v: string; regataKonci: boolean } | null;
  lhuta?: { do: string | null; uplynula: boolean } | null;
  /** Kolik protestů posádky podaly z telefonu a nestáhly (11. 12. 2026). */
  protestu?: number;
  /**
   * <b>Protesty u regaty vypnuté</b> (Filip, 12. 12. 2026): krok Protestní
   * lhůta se nepřidá a uznání na lhůtu nečeká. Další kroky se přečíslují.
   */
  protestyVypnute?: boolean;
  uznani?: { uznano: boolean; uznanoV: string | null; jdeUznat: boolean; jdeUznatSeZkracenim?: boolean } | null;
  /**
   * <b>Vícedenní regata</b> (konzilium Průvodce dnem, bod 3): kolikátý den
   * z kolika, z kalendáře. V den, který není poslední, se neuznává a Hotovo
   * rozsvítí lhůta za ten den (`lhuta` pak nese lhůtu dne).
   */
  vicedenni?: { den: number; z: number };
};

export type Den = {
  kroky: Krok[];
  /** Krok na řadě, nebo `null`, když je den hotový nebo se teď čeká na vodu. */
  naRade: IdKroku | null;
  /** Všechno hotové: „Den je hotový. Nic na tebe nečeká." */
  hotovo: boolean;
  /** Velká věta nahoře: co je teď. */
  ted: string;
  /** U vícedenní regaty „2. den ze 2", jinak nic. */
  denZ: string | null;
};

/** Stav části dne na praporku: barva (`trida`) a slova vedle něj. */
export type StavMista = { trida: "s-hotovo" | "s-doplnit" | "s-nezacato"; text: string };

/**
 * <b>Praporek části dne</b> (Filip, 16. 12. 2026;
 * `docs/srovnani/regata-praporky/SROVNANI.md`). Platí první shoda. Hotový
 * den je zelený celý, i když u kroku zůstal vykřičník: oranžová by
 * odporovala větě „Nic na tebe nečeká".
 */
export function stavMista(den: Den, misto: Misto): StavMista {
  const kroky = den.kroky.filter((k) => k.misto === misto);
  const hotove = kroky.filter((k) => k.stav === "hotovo").length;
  if (den.hotovo || hotove === kroky.length) return { trida: "s-hotovo", text: "hotovo" };
  if (misto === "voda") return { trida: "s-nezacato", text: "řídí appka" };
  if (hotove > 0 || kroky.some((k) => k.stav === "pozor" || k.id === den.naRade)) {
    return { trida: "s-doplnit", text: `k doplnění · ${hotove}/${kroky.length}` };
  }
  return { trida: "s-nezacato", text: "nezačato" };
}

/** „ze 2", „z 5": předložka podle toho, jak se číslo čte (ze dvou, ze tří, ze sedmi). */
export function zeZ(n: number): "ze" | "z" {
  return [2, 3, 4, 7].includes(n) ? "ze" : "z";
}

/** „H:MM" v čase Orlíku — server jede v UTC, Orlík ne. */
export function hodiny(iso: string | null | undefined): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  return new Intl.DateTimeFormat("cs-CZ", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Europe/Prague",
  }).format(t);
}

const NA_ZAVODE = new Set(["Prihlasena", "Potvrzena"]);
const CEKA_NA_VYRIZENI = new Set(["Pozadavek", "KDoplneni"]);
const DOJETA = new Set(["Dokoncena", "Zrusena"]);
const ZAMCENE = new Set(["Schvaleno", "Potvrzeno", "Eliminovano"]);

function lodi(n: number): string {
  return n === 1 ? "loď" : n >= 2 && n <= 4 ? "lodě" : "lodí";
}

export function denRegaty(v: VstupDne): Den {
  const kroky: Krok[] = [];
  const pridej = (k: Omit<Krok, "cislo">) => kroky.push({ ...k, cislo: kroky.length + 1 });

  const okna = v.okna ?? [];
  const rozprava = okna.length > 0 ? okna.reduce((a, b) => (a.otevrenoV > b.otevrenoV ? a : b)) : null;
  // Den se rozjel i tehdy, když rozprava v aplikaci chybí, ale na vodě se
  // už startovalo — příprava se pak taky nedohání.
  const odstartovano = (v.rozjizdky ?? []).some((r) => r.stav === "Probiha" || r.stav === "Dokoncena");
  const poRozprave = rozprava !== null || v.stavZavodu === "Odjety" || odstartovano;
  /** Příprava, která nedoběhla do rozpravy: upozorní, nezastaví. */
  const priprava = (stav: StavKroku): StavKroku => (poRozprave && stav === "ceka" ? "pozor" : stav);

  // 1 Vypsání
  const vypsana = v.stavZavodu === "Vypsany" || v.stavZavodu === "Odjety";
  pridej({
    id: "vypsani",
    misto: "pred",
    nazev: "Vypsání",
    ...(v.chybiVeVypsani === undefined && !vypsana
      ? { stav: "nezname", veta: "nedaří se načíst" }
      : v.chybiVeVypsani && v.chybiVeVypsani.length > 0
        ? {
            // Vypsaná regata s mezerou ve vypsání jen upozorní: den se
            // jet dá, jen se k tomu někdo bude ptát.
            stav: vypsana ? "pozor" : priprava("ceka"),
            veta: `${vypsana ? "vypsáno, " : ""}chybí: ${v.chybiVeVypsani.slice(0, 2).join(", ")}${
              v.chybiVeVypsani.length > 2 ? ` a ${v.chybiVeVypsani.length - 2} další` : ""
            }`,
          }
        : vypsana
          ? { stav: "hotovo", veta: "vypsáno" }
          : { stav: priprava("ceka"), veta: "úplné, čeká na vypsání" }),
  });

  // 2 Přihlášky
  const lode = v.lode;
  const kVyrizeni = lode?.filter((l) => l.stav && CEKA_NA_VYRIZENI.has(l.stav)).length ?? 0;
  const naZavode = lode?.filter((l) => l.stav && NA_ZAVODE.has(l.stav)) ?? [];
  pridej({
    id: "prihlasky",
    misto: "pred",
    nazev: "Přihlášky",
    ...(lode === undefined
      ? { stav: "nezname", veta: "nedaří se načíst" }
      : kVyrizeni > 0
        ? poRozprave
          ? // Po rozpravě už prezence neběží a listinu mění jen rozhodčí
            // (Prihlasky.PoRozprave); „vyřídíš při prezenci" by lhalo (DR15).
            { stav: "pozor", veta: `${kVyrizeni} ${kVyrizeni === 1 ? "čeká" : "čekají"} na vyřízení · po rozpravě rozhodne rozhodčí` }
          : v.jeDenRegaty
          ? { stav: "pozor", veta: `${kVyrizeni} ${kVyrizeni === 1 ? "čeká" : "čekají"} na vyřízení · vyřídíš při prezenci` }
          : { stav: "ceka", veta: `${kVyrizeni} ${kVyrizeni === 1 ? "čeká" : "čekají"} na vyřízení` }
        : naZavode.length === 0
          ? { stav: priprava("ceka"), veta: "zatím žádná zapsaná loď" }
          : { stav: "hotovo", veta: `${naZavode.length} ${lodi(naZavode.length)} zapsáno` }),
  });

  // 3 Směrnice
  pridej({
    id: "smernice",
    misto: "pred",
    nazev: "Plachetní směrnice",
    ...(v.smerniceVisi === undefined
      ? { stav: "nezname", veta: "nedaří se načíst" }
      : v.smerniceVisi > 0
        ? { stav: "hotovo", veta: "visí" }
        : { stav: "pozor", veta: "nevisí" }),
  });

  // 4 Prezence — „zapsaná" čeká na prezenci, „potvrzená" je na místě.
  const cekaNaPrezenci = naZavode.filter((l) => l.stav === "Prihlasena");
  const naMiste = naZavode.filter((l) => l.stav === "Potvrzena").length;
  pridej({
    id: "prezence",
    misto: "rano",
    nazev: "Prezence lodí",
    ...(lode === undefined
      ? { stav: "nezname", veta: "nedaří se načíst" }
      : naZavode.length === 0
        ? { stav: "pozdeji", veta: "není koho odbavit" }
        : cekaNaPrezenci.length > 0
          ? {
              stav: priprava("ceka"),
              veta: `${naMiste} z ${naZavode.length} na místě · čeká se na ${cekaNaPrezenci
                .slice(0, 3)
                .map((l) => l.lod)
                .join(", ")}${cekaNaPrezenci.length > 3 ? " a další" : ""}`,
            }
          : { stav: "hotovo", veta: `${naMiste} ${lodi(naMiste)} na místě` }),
  });

  // 5 Telefony — jen upozorní, nikdy nezastaví.
  const t = v.telefony;
  pridej({
    id: "telefony",
    misto: "rano",
    nazev: "Telefony na lodích",
    ...(t === undefined
      ? { stav: "nezname", veta: "nedaří se načíst" }
      : t.lodi === 0
        ? { stav: "pozdeji", veta: "zatím žádná loď" }
        : t.sTelefonem >= t.lodi
          ? { stav: "hotovo", veta: `všech ${t.lodi} má spárovaný telefon` }
          : {
              stav: "pozor",
              veta: `${t.sTelefonem} z ${t.lodi} má telefon · bez: ${t.bez.slice(0, 3).join(", ")}${t.bez.length > 3 ? "…" : ""}`,
            }),
  });

  // 6 Kdo uvidí polohy — zamkne ho rozprava. Do té doby je to krok, který
  // se dělá spolu s rozpravou, ne před ní na čekačku: hotový „uložením" být
  // nemůže, server neříká, jestli ho někdo viděl.
  pridej({
    id: "videni",
    misto: "rano",
    nazev: "Kdo uvidí polohy",
    ...(v.videni === undefined
      ? { stav: "nezname", veta: "nedaří se načíst" }
      : v.videni.zamceno
        ? { stav: "hotovo", veta: v.videni.popis, kdy: hodiny(v.videni.zamcenoV) }
        : poRozprave
          ? { stav: "hotovo", veta: `platí: ${v.videni.popis}` }
          : { stav: "pozdeji", veta: `${v.videni.popis} · na rozpravě se zamkne` }),
  });

  // 7 Rozprava
  pridej({
    id: "rozprava",
    misto: "rano",
    nazev: "Rozprava · otevřít den",
    ...(v.okna === undefined
      ? { stav: "nezname", veta: "nedaří se načíst" }
      : rozprava
        ? {
            stav: "hotovo",
            veta: rozprava.bezi ? "den otevřen, telefony zaznamenávají" : "den otevřen",
            kdy: hodiny(rozprava.otevrenoV),
          }
        : poRozprave
          ? { stav: "pozor", veta: "na vodě se jede bez otevřeného dne · telefony nezaznamenávají" }
          : {
              stav: "ceka",
              veta: v.prvniVyzyvaciZnameni
                ? `před vyzývacím znamením ${v.prvniVyzyvaciZnameni}`
                : "zamkne listinu a pustí telefony",
            }),
  });

  // 8 Trať
  const trate = v.trate;
  // Po vodě už se trať nestaví: chybějící přijatá trať je jen upozornění,
  // ne krok, na který Den čeká (DR12).
  const poVode = !!v.konecDne || v.stavZavodu === "Odjety";
  const prijata = trate?.find((x) => x.stav === "Prijato" || x.prijatoV);
  const hotova = trate?.find((x) => x.stav === "Hotovo");
  pridej({
    id: "trat",
    misto: "voda",
    nazev: "Trať",
    ...(trate === undefined
      ? { stav: "nezname", veta: "nedaří se načíst" }
      : prijata
        ? { stav: "hotovo", veta: "přijatá", kdy: hodiny(prijata.prijatoV) }
        : poVode
          ? { stav: "pozor", veta: "přijatá trať v datech chybí" }
          : hotova
          ? { stav: poRozprave ? "ceka" : "pozdeji", veta: "stavitel hlásí hotovo · přijmout do vyzývacího znamení" }
          : { stav: poRozprave ? "appka" : "pozdeji", veta: trate.length ? "staví se v appce" : "zatím žádná, staví se v appce" }),
  });

  // 9 Rozjížďky
  const rj = v.rozjizdky;
  const jede = rj?.find((r) => r.stav === "Probiha");
  const dojete = rj?.filter((r) => DOJETA.has(r.stav)) ?? [];
  const vsechnyDojely = !!rj && rj.length > 0 && dojete.length === rj.length;
  pridej({
    id: "rozjizdky",
    misto: "voda",
    nazev: "Rozjížďky",
    ...(rj === undefined
      ? { stav: "nezname", veta: "nedaří se načíst" }
      : vsechnyDojely && (v.konecDne || v.stavZavodu === "Odjety")
        ? { stav: "hotovo", veta: `${dojete.length} ${dojete.length === 1 ? "dojela" : "dojely"}` }
        : jede
          ? { stav: "appka", veta: `jede ${jede.cislo}. · start řídí appka`, kdy: "teď" }
          : poRozprave
            ? {
                stav: "appka",
                veta: rj.length === 0 ? "start řídí appka" : `${dojete.length} z ${rj.length} dojelo · start řídí appka`,
              }
            : {
                stav: "pozdeji",
                veta: v.prvniVyzyvaciZnameni ? `1. vyzývací znamení ${v.prvniVyzyvaciZnameni}` : "start řídí appka",
              }),
  });

  // 10 Jedeme do přístavu
  pridej({
    id: "pristav",
    misto: "voda",
    nazev: "Jedeme do přístavu",
    ...(v.konecDne
      ? {
          stav: "hotovo",
          veta: v.konecDne.regataKonci ? "regata končí" : "pro dnešek",
          kdy: hodiny(v.konecDne.v),
        }
      : v.stavZavodu === "Odjety"
        ? { stav: "hotovo", veta: "regata je odjetá" }
        : poRozprave
          ? { stav: "appka", veta: "z appky · záznam poloh skončí do 90 min" }
          : { stav: "pozdeji", veta: "z appky, po poslední rozjížďce" }),
  });

  // 11 Výsledky rozjížděk
  const dokoncene = rj?.filter((r) => r.stav === "Dokoncena") ?? [];
  const nezamcene = dokoncene.filter((r) => !ZAMCENE.has(r.stavVysledku));
  const navratu = !!v.konecDne || v.stavZavodu === "Odjety";
  pridej({
    id: "vysledky",
    misto: "navrat",
    nazev: "Výsledky rozjížděk",
    ...(rj === undefined
      ? { stav: "nezname", veta: "nedaří se načíst" }
      : dokoncene.length === 0
        ? { stav: "pozdeji", veta: "zatím nic dojeté" }
        : nezamcene.length === 0
          ? { stav: vsechnyDojely ? "hotovo" : "pozdeji", veta: `${dokoncene.length} z ${dokoncene.length} zamčené` }
          : navratu && (v.uznani?.uznano || v.uznani?.jdeUznat || v.uznani?.jdeUznatSeZkracenim)
            ? // Server zbytek zamkne při uznání (UznaniSprava.UznejAsync):
              // rozhodčí tu nemá co dělat ani čím zamknout (DR13).
              { stav: "hotovo", veta: `${dokoncene.length - nezamcene.length} z ${dokoncene.length} zamčené · zbytek zamkne uznání` }
            : {
                stav: navratu || vsechnyDojely ? "ceka" : "pozdeji",
                veta: `${dokoncene.length - nezamcene.length} z ${dokoncene.length} zamčené`,
              }),
  });

  // 12 Protestní lhůta — po rozjížďkách, i u vícedenní regaty nejpozdější
  // konec z odjetých (DR5)
  const mezidenni = !!v.vicedenni && v.vicedenni.den < v.vicedenni.z;
  const l = v.lhuta;
  const uznano = !!v.uznani?.uznano;
  if (!v.protestyVypnute) pridej({
    id: "lhuta",
    misto: "navrat",
    nazev: "Protestní lhůta",
    ...(uznano
      ? { stav: "hotovo", veta: "uplynula" }
      : l === undefined
        ? { stav: "nezname", veta: "nedaří se načíst" }
        : l === null || !l.do
          ? { stav: "pozdeji", veta: "začne posledním dojezdem dne" }
          : l.uplynula
            ? { stav: "hotovo", veta: "uplynula", kdy: hodiny(l.do) }
            : { stav: "bezi", veta: `běží do ${hodiny(l.do)}`, kdy: hodiny(l.do) }),
  });
  if (v.protestu && !v.protestyVypnute) {
    const k = kroky[kroky.length - 1];
    k.veta += ` · ${v.protestu} ${v.protestu === 1 ? "podaný protest" : v.protestu <= 4 ? "podané protesty" : "podaných protestů"}`;
  }

  // 13 Uznání výsledků
  pridej({
    id: "uznani",
    misto: "navrat",
    nazev: "Uznání výsledků",
    ...(mezidenni && !uznano
      ? { stav: "pozdeji", veta: `po ${v.vicedenni!.z}. dni` }
      : v.uznani === undefined
      ? { stav: "nezname", veta: "nedaří se načíst" }
      : uznano
        ? { stav: "hotovo", veta: "uznáno", kdy: hodiny(v.uznani?.uznanoV) }
        : // O tom, jestli jde uznat, rozhoduje server; nezamčené rozjížďky
          // uznání samo zamkne, takže je tu nepodmiňovat (DR13).
          v.uznani?.jdeUznat
          ? { stav: "ceka", veta: "z dat je všechno splněno" }
          : {
              stav: "pozdeji",
              veta: v.protestyVypnute ? "po zamčení všech rozjížděk" : "po lhůtě a po zamčení všech rozjížděk",
            }),
  });

  // 14 Vyhlášení — v datech se nezapisuje; pořadí je k vyhlášení, jakmile
  // je uznané. Den nezdrží.
  pridej({
    id: "vyhlaseni",
    misto: "navrat",
    nazev: "Vyhlášení",
    ...(uznano
      ? { stav: "hotovo", veta: "pořadí je uznané, dá se vyhlásit" }
      : { stav: "pozdeji", veta: mezidenni ? "po posledním dni" : "celkové pořadí a ceny" }),
  });

  const naRadeKrok = kroky.find((k) => k.stav === "ceka") ?? null;
  // Mimo poslední den se neuznává ani nevyhlašuje: Hotovo dne rozsvítí
  // všechno ostatní, lhůta dne včetně.
  const hotovo = kroky.every(
    (k) => k.stav === "hotovo" || k.stav === "pozor" || (mezidenni && (k.id === "uznani" || k.id === "vyhlaseni")),
  );
  const naVode = kroky.find((k) => k.stav === "appka" && k.id === "rozjizdky");
  const lhutaBezi = kroky.find((k) => k.id === "lhuta" && k.stav === "bezi");

  const ted = hotovo
    ? mezidenni
      ? `${v.vicedenni!.den}. den je hotový. Nic na tebe nečeká · uznání po ${v.vicedenni!.z}. dni.`
      : "Den je hotový. Nic na tebe nečeká."
    : naRadeKrok
      ? vetaNaRade(naRadeKrok, nezamcene.length)
      : naVode
        ? jede
          ? `Na vodě: jede ${jede.cislo}. rozjížďka. Řídí appka.`
          : "Na vodě. Start řídí appka."
        : lhutaBezi
          ? `Běží protestní lhůta, ${lhutaBezi.veta.replace("běží ", "")}.`
          : "Teď se čeká na vodu. Řídí appka.";

  const denZ = v.vicedenni ? `${v.vicedenni.den}. den ${zeZ(v.vicedenni.z)} ${v.vicedenni.z}` : null;
  return { kroky, naRade: naRadeKrok?.id ?? null, hotovo, ted, denZ };
}

function vetaNaRade(k: Krok, nezamcenych: number): string {
  switch (k.id) {
    case "prezence":
      return "Teď: prezence lodí.";
    case "rozprava":
      return "Teď: rozprava. Po ní otevři den.";
    case "trat":
      return "Teď: přijmout trať.";
    case "vysledky":
      return `Zpátky u stolu: ${nezamcenych} ${nezamcenych === 1 ? "rozjížďka čeká" : nezamcenych <= 4 ? "rozjížďky čekají" : "rozjížděk čeká"} na tebe.`;
    case "uznani":
      return "Teď: uznat výsledky.";
    default:
      return `Teď: ${k.nazev.toLowerCase()}.`;
  }
}

/**
 * <b>Protesty, o kterých se ještě rozhoduje</b> (DR15, 14. 12. 2026):
 * podané z telefonu, nestažené a bez rozhodnutí komise. Rozhodnutý protest
 * už v kroku lhůty nevisí — dřív tam „1 podaný protest" zůstal napořád.
 */
export function protestuKRozhodnuti(
  rozjizdky: readonly { podani?: readonly { stazenoV: string | null; rozhodnuto: boolean }[] | null }[] | undefined,
): number | undefined {
  return rozjizdky?.reduce((n, r) => n + (r.podani ?? []).filter((p) => !p.stazenoV && !p.rozhodnuto).length, 0);
}

/** Co Den potřebuje vědět, aby řekl, kam řádek kroku vede. */
export type CilKroku = {
  serie: string;
  zavod: string;
  /** Stránka složila bránu uznání (krok 13). */
  maBranu: boolean;
  /** Dojela aspoň jedna rozjížďka. */
  dojeto: boolean;
  /** Lodě na vodě žijí od prezence do uznání (LV-17); `false` = neodkazovat. */
  lnvVidet?: boolean;
};

/**
 * <b>Je brána uznání v Dni vidět?</b> Od první dojeté rozjížďky, když je
 * uznání na řadě nebo hotové. Zapisuje se v ní i protest (Filip, 10. 12. 2026).
 */
export function branaVidet(den: Den, c: CilKroku): boolean {
  const uznani = den.kroky.find((k) => k.id === "uznani");
  return c.maBranu && !!uznani && (uznani.id === den.naRade || uznani.stav === "hotovo" || c.dojeto);
}

/**
 * <b>Kam vede řádek kroku</b> (Filip, 11. 12. 2026: „vidím, co mám udělat,
 * a kliknutím na to se mohu přepnout"). Cíle jsou tytéž jako odkazy v kartě
 * kroku na řadě — jedna pravda, ne druhá mapa. `null` = krok nemá panel
 * mimo tohle okno: rozprava se otevírá tady, v kartě kroku.
 */
export function kamKroku(krok: Krok, den: Den, c: CilKroku): string | null {
  const cesta = (co: string, navic = "") =>
    `/sprava/${encodeURIComponent(c.serie)}/${co}/${encodeURIComponent(c.zavod)}${navic}`;
  switch (krok.id) {
    case "vypsani":
      return cesta("vypsani");
    case "prihlasky":
    case "prezence":
      return cesta("prihlasky");
    case "smernice":
      return cesta("smernice");
    case "telefony":
      // Seznam na Lodích na vodě nese u každé lodi spárované telefony;
      // mimo okno panelu (LV-17) zbývají Přihlášky.
      return c.lnvVidet === false ? cesta("prihlasky") : cesta("tracker", "#listina");
    case "videni":
      return c.lnvVidet === false ? null : cesta("tracker", "#kdo-uvidi");
    case "trat":
      return cesta("boje");
    case "rozjizdky":
    case "vysledky":
      return cesta("vysledky");
    case "lhuta":
    case "uznani":
      // Brána bydlí tady v kroku 13 a zapisuje se v ní i protest, takže
      // tam vede i lhůta (DR15); když vidět není, řeší se ve Výsledcích.
      return branaVidet(den, c) ? "#uznani" : cesta("vysledky");
    case "pristav":
      return c.lnvVidet === false ? null : cesta("tracker");
    case "rozprava":
      // Karta rozpravy je tady v Dni, kdykoliv rozprava čeká (DR11).
      return krok.stav === "ceka" ? "#rozprava" : null;
    case "vyhlaseni":
      return `/sprava/${encodeURIComponent(c.serie)}/zavod/${encodeURIComponent(c.zavod)}/tisk`;
    default:
      return null;
  }
}
