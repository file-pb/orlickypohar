import type { Snimek } from "./tabule.ts";
import { ROZJIZDKY, pocet } from "./tabule-slova.ts";
import { jedeDoopravdy, platnyKonecDne, vetaKonceDne } from "./konec-dne.ts";

/**
 * Co tabule říká o rozjížďkách — pravidla zvlášť od vykreslování.
 *
 * Je to tentýž důvod jako u `poradi-na-vode.ts`: kdy se ukáže startovní
 * procedura a co napíše panýlek je pravidlo, ne kreslení, a chce to umět
 * ověřit bez prohlížeče (`web/testy/rozjizdky.test.ts`). V mocku se to
 * nedá zahlédnout, protože tam žádná rozjížďka nečeká na start.
 */

export type Rozjizdka = Snimek["rozjizdky"][number];

/** Kolik vteřin uplynulo od startu; záporné číslo znamená „do startu". */
export function odStartu(startV: string | null, ted: number): number | null {
  if (!startV) return null;
  const t = Date.parse(startV);
  return Number.isFinite(t) ? Math.round((ted - t) / 1000) : null;
}

export function mmss(vterin: number): string {
  const s = Math.abs(Math.round(vterin));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Co panýlek řekne. <b>Prázdné znamená „jen číslo"</b> — dokud se na
 * rozjížďce nic neděje, nemá co dodat.
 *
 * Odpočet před startem tu schválně není: ten nese štítek vlevo od
 * panýlků (Filip, 25. 10. 2026), a dvakrát totéž na jednom pásu by se
 * přebíjelo.
 */
export function popis(r: Rozjizdka, ted: number): string | null {
  const od = odStartu(r.startV, ted);
  if (r.stav === "Probiha") return od !== null && od >= 0 ? `jede se ${mmss(od)}` : "jede se";
  if (r.stav === "Zrusena") return "zrušena";
  return null;
}

/**
 * Jak dlouho před startem běží startovní procedura, ve vteřinách.
 *
 * Pět minut je obvyklý začátek (návěst třídy). <b>Je to ale jen výchozí
 * hodnota</b>: pětka má v ZPJ 26 hvězdičku *„nebo tak, jak je stanoveno
 * ve vypsání závodu nebo v plachetních směrnicích"*, takže délka je
 * parametr regaty (`Zavod.DelkaProceduryMin`) — nález R12 oponentury
 * rozhodčího, 28. 10. 2026. Funkce níž ji berou jako volitelný argument;
 * tabule předá hodnotu ze snímku, jakmile ji vydá API.
 *
 * Přesné vlajky a jejich časy si řídí rozhodčí; tabule říká jen, že
 * procedura běží a kolik zbývá.
 */
export const PROCEDURA_S = 5 * 60;

/**
 * Běží startovní procedura? Vrací, kolik vteřin do startu zbývá — nebo
 * `null`, když se zrovna nestartuje.
 */
export function procedura(
  snimek: Pick<Snimek, "rozjizdky">,
  ted: number,
  /** Délka procedury té regaty ve vteřinách; bez ní platí pět minut. */
  delkaS: number = PROCEDURA_S,
): number | null {
  for (const r of snimek.rozjizdky) {
    if (r.stav !== "Planovana") continue;
    const od = odStartu(r.startV, ted);
    if (od !== null && od < 0 && od >= -delkaS) return -od;
  }
  return null;
}

/** Fáze startovní procedury, jak ji tabule pojmenuje. */
export type FazeStartu = "vyzva" | "pripravny" | "minuta";

/** Jeden signál na ose startu. */
export type SignalStartu = { nazev: string; kdy: number; bylo: boolean };

/** Start, který je na řadě — podklad pro podobu `start`. */
export type StartNaRade = {
  cislo: number;
  /** Vteřin do startu. */
  zbyva: number;
  /** Čas startu, v ms. */
  start: number;
  faze: FazeStartu;
  signaly: SignalStartu[];
};

/**
 * <b>Start, který je na řadě</b> — číslo rozjížďky, odpočet a osa
 * signálů (deska `Main` z konzilia *Režie tabule*, S4; staví se
 * 12. 12. 2026).
 *
 * Proč vedle {@link procedura}, která počítá totéž: ta vrací jen
 * vteřiny, protože ji chce panýlek v rohu. Podoba `start` potřebuje
 * vědět i <b>čí</b> start to je a <b>kde v proceduře</b> se zrovna je,
 * a dosadit si to z pole rozjížděk podruhé v komponentě by znamenalo
 * mít pravidlo na dvou místech.
 *
 * <b>Osa signálů se dopočítává z času startu</b>, nečte se odnikud:
 * výzva na začátku procedury, přípravný o minutu později, start na
 * konci. ZPJ 26 to tak popisuje a `delkaS` je parametr regaty.
 *
 * <b>Vlajky tabule nekreslí.</b> Který hadr vyletí a kdy, si řídí
 * rozhodčí — může jet P, I, Z, U i černou — a tabule o tom nemá
 * jediný údaj. Pojmenovat fázi podle času jde, tvrdit vlajku ne.
 */
export function startNaRade(
  snimek: Pick<Snimek, "rozjizdky">,
  ted: number,
  /** Délka procedury té regaty ve vteřinách; bez ní platí pět minut. */
  delkaS: number = PROCEDURA_S,
): StartNaRade | null {
  let nejblizsi: { cislo: number; zbyva: number; start: number } | null = null;
  for (const r of snimek.rozjizdky) {
    if (r.stav !== "Planovana" || !r.startV) continue;
    const od = odStartu(r.startV, ted);
    if (od === null || od >= 0 || od < -delkaS) continue;
    if (!nejblizsi || -od < nejblizsi.zbyva) {
      nejblizsi = { cislo: r.cislo, zbyva: -od, start: Date.parse(r.startV) };
    }
  }
  if (!nejblizsi) return null;

  const { zbyva, start } = nejblizsi;
  // Hranice fází: poslední minuta je poslední minuta, přípravný běží
  // od minuty po výzvě. U kratší procedury než dvě minuty by se obě
  // hranice překryly — pak zbyde výzva a minuta, což je pravda o tom,
  // co divák vidí, ne výpadek.
  const faze: FazeStartu = zbyva > delkaS - 60 ? "vyzva" : zbyva > 60 ? "pripravny" : "minuta";
  const signaly: SignalStartu[] = [
    { nazev: "Výzva", kdy: start - delkaS * 1000, bylo: true },
    { nazev: "Přípravný", kdy: start - (delkaS - 60) * 1000, bylo: faze !== "vyzva" },
    { nazev: "Start", kdy: start, bylo: false },
  ];
  return { cislo: nejblizsi.cislo, zbyva, start, faze, signaly };
}

/** Jak se fáze jmenuje na obrazovce. */
export function nazevFaze(faze: FazeStartu): string {
  return faze === "vyzva" ? "Výzva" : faze === "pripravny" ? "Přípravný signál" : "Poslední minuta";
}

/**
 * Kdy začne startovní procedura, v místním čase.
 *
 * Zóna je napevno pražská, ne prohlížečova: tabule visí v hospodě na
 * Orlíku a má říkat tamní čas i tehdy, když ji někdo otevře z jiné
 * zóny — a test pak dává stejný výsledek kdekoli.
 */
export function vHodin(kdy: number): string {
  return new Intl.DateTimeFormat("cs-CZ", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Prague",
  }).format(new Date(kdy));
}

/**
 * Jedna věta o tom, kde je závodní den. <b>Pravidlo, ne vykreslování</b>,
 * ze stejného důvodu jako zbytek tohohle souboru.
 *
 * Dvě věci, které to říkalo špatně (změřeno 28. 10. 2026):
 *
 * <ul>
 *   <li><b>„Čeká se na rozpravu" po rozpravě.</b> Věta byla poslední
 *       možnost v řadě, takže platila vždycky, když žádná rozjížďka nemá
 *       čas startu — tedy i hodinu po rozpravě. Že den začal, se pozná
 *       podle okna: to otevírá rozprava.</li>
 *   <li><b>„Čeká se na rozpravu" u odjeté regaty.</b> Ročník se skrytými
 *       výsledky nevydá rozjížďky vůbec (`ZavodEndpoints`, zkratka hned
 *       za načtením závodu), takže tabule nemá co počítat a odjetá regata
 *       vypadala jako regata před startem. Stav zastávky ale ven jde.</li>
 * </ul>
 *
 * <b>Konec dne (Jedeme do přístavu) jde před počet odjetých</b> a před
 * „čeká se na start" (28. 11. 2026). Odložená rozjížďka po konci „pro
 * dnešek" dál existuje jako plánovaná bez času, takže by tabule po
 * odjezdu do přístavu tvrdila, že se na start čeká.
 */
export function stavDne(
  snimek: Pick<Snimek, "rozjizdky" | "stav" | "vysledkySkryte" | "oknoDo" | "konecDne">,
  ted: number,
): string {
  // <b>Zrušená regata nemá na co čekat.</b> Bez téhle větve spadl stav
  // na poslední možnost v řadě a tabule hlásila „Čeká se na rozpravu"
  // divákovi, který sedí pod obrazovkou kvůli závodu, co se nejede
  // (změřeno na mocku, `radavska-regata`: `stav: Zruseny`, nula
  // rozjížděk). Jde to nahoru, protože zrušení přebíjí všechno ostatní.
  if (snimek.stav === "Zruseny") return "Regata je zrušená — dneska se nejede.";

  // Tabule běží celý den bez načtení stránky, takže „pro dnešek" musí
  // o půlnoci zhasnout samo — viz `lib/konec-dne.ts`.
  const doPristavu = platnyKonecDne(snimek.konecDne, ted);

  // Po konci dne má přednost jen jízda mladší třiceti hodin; zapomenutá
  // jízda konec dne nepřebije (`jedeDoopravdy`).
  if (snimek.rozjizdky.some((r) => r.stav === "Probiha" && (!doPristavu || jedeDoopravdy(r, ted))))
    return "Rozjížďka běží — na mapu se lodě objeví, jakmile začnou hlásit polohu.";

  const hodiny = casomira(snimek, ted);
  if (hodiny) return hodiny.text;

  if (doPristavu) return vetaKonceDne(doPristavu);

  const odjeto = snimek.rozjizdky.filter((r) => r.stav === "Dokoncena").length;
  if (odjeto > 0) return `Odjeto ${pocet(odjeto, ROZJIZDKY)}`;

  // Čísla nejsou venku, ale že se jelo, tabule ví ze stavu zastávky.
  if (snimek.vysledkySkryte && snimek.stav === "Odjety")
    return "Odjeto — výsledky ročník zatím nezveřejnil.";

  // Okno otevírá rozprava, takže už proběhla. Po jeho tvrdém konci se
  // netvrdí nic: mohlo se zavřít dřív a tabule o tom neví.
  //
  // <b>Tenhle předpoklad má datum spotřeby.</b> Nález R3 v
  // `docs/OPONENTURA-ROZHODCI.md` chce brát trasy už od fáze přihlášek,
  // ne od rozpravy — až se to udělá, okno přestane být tím, co o začátku
  // dne rozhoduje, a tahle větev bude tvrdit „po rozpravě" o dni, který
  // rozprava neotevřela. Čím ji nahradit, se pozná teprve tam; do té doby
  // je `oknoDo` jediný údaj o začátku dne, který jde ven.
  const konec = snimek.oknoDo ? Date.parse(snimek.oknoDo) : NaN;
  if (Number.isFinite(konec) && ted < konec) return "Po rozpravě — čeká se na start";

  return "Čeká se na rozpravu";
}

export type Casomira = { druh: "ceka" | "procedura"; text: string };

/**
 * <b>Malá časomíra k nejbližšímu startu</b> (Filip, 25. 10. 2026:
 * *„přemýšlím, zda by nebyla vhodná nějaká forma malé časomíry
 * (startovní procedura začne v, pak startovní procedura x do startu,
 * rozjížďka probíhá). Ostatní máme."*).
 *
 * Má dvě fáze, protože dvě různé otázky:
 * <ul>
 *   <li><b>čeká</b> — „kdy se zase pojede?" Odpovědí je hodina, ne
 *       odpočet: do odpoledního startu by odpočet běžel hodinu a nikdo
 *       by ho nesledoval.</li>
 *   <li><b>procedura</b> — „za jak dlouho?" Tady už odpočet smysl dává,
 *       protože pět minut se dá odsedět.</li>
 * </ul>
 *
 * Třetí fázi („jede se") nese panýlek té rozjížďky, viz {@link popis} —
 * je to vlastnost jedné rozjížďky, kdežto časomíra mluví o dni.
 *
 * Bere <b>nejbližší</b> plánovanou rozjížďku se startovním časem. Když
 * žádná taková není, vrací `null` a na tabuli po ní nezbyde ani stopa.
 */
export function casomira(
  snimek: Pick<Snimek, "rozjizdky">,
  ted: number,
  /** Délka procedury té regaty ve vteřinách; bez ní platí pět minut. */
  delkaS: number = PROCEDURA_S,
): Casomira | null {
  let nejblizsi: { do: number; start: number } | null = null;
  for (const r of snimek.rozjizdky) {
    if (r.stav !== "Planovana" || !r.startV) continue;
    const od = odStartu(r.startV, ted);
    if (od === null || od >= 0) continue;
    if (!nejblizsi || -od < nejblizsi.do) nejblizsi = { do: -od, start: Date.parse(r.startV) };
  }
  if (!nejblizsi) return null;
  if (nejblizsi.do <= delkaS) {
    return { druh: "procedura", text: `startovní procedura ${mmss(nejblizsi.do)}` };
  }
  return { druh: "ceka", text: `procedura ve ${vHodin(nejblizsi.start - delkaS * 1000)}` };
}

/**
 * Rozdělí stav rozjížďky na <b>předponu a údaj</b> — „jede se" + „12:30".
 *
 * Spodní pás tabule má na úzké kartě (čtyři rozjížďky a panel s pořadím
 * vedle) kolem sta pixelů; „jede se 12:30" potřebuje 156 a ořezalo by
 * se na „jede se 1…", tedy právě o ten čas, kvůli kterému tam stav je.
 * Předpona proto dostane vlastní element a na úzké kartě zmizí.
 *
 * <b>Dělí se jen tam, kde zbyde údaj</b>: „Odjeto" ani „zrušena" nic
 * jiného nenesou, takže jdou celé do údaje a předpona je prázdná.
 */
export function rozdelStav(text: string): { predpona: string; hodnota: string } {
  const m = /^(.+ )(\d+:\d{2})$/.exec(text);
  return m ? { predpona: m[1]!, hodnota: m[2]! } : { predpona: "", hodnota: text };
}
