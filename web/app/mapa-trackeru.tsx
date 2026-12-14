"use client";

/**
 * Mapa trackeru: trať, lodě a režie.
 *
 * <b>K čemu to je</b> (PLAN.md, *Jak se trackování zobrazuje*): rozprava
 * 24. 10. 2026 rozhodla, jak se tracking ukazuje, ale několik těch
 * rozhodnutí se na papíře ověřit nedá — jak vypadá čtyřicet stop, které se
 * potkají u bóje, jestli je šedá tenká stopa ještě vidět, a jestli se
 * v pomyslném pořadí vede mění dost na to, aby to bavilo. Náčrt je levnější
 * odpověď než wireframe a pravdivější.
 *
 * <b>Co je tu doopravdy</b>: projekce z `lib/mapa.ts` a dlaždice přes
 * `/dlazdice`, tedy totéž, co kreslí mapku trati. <b>Co je nanečisto</b>:
 * data (`plavba.ts`), spojnice mezi značkami (přímá, ne po vodě) a pořadí
 * počítané v prohlížeči místo na serveru.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from "react";
import { DLAZDICE, Z_NEJMENE, Z_NEJVIC, doPixelu, zPixelu } from "@/lib/mapa";
import { MAPA_LEM, MAPA_VYPLN, NAZVY_BAREV, NAZVY_TVARU, ZnakBoje } from "@/app/znak-boje";
import { NAZVY_STRAN, nazevTypu, type TypPrvku } from "@/lib/trat";
import { CELKEM, ZnakTridy } from "@/app/tridy";
import type { Poloha } from "@/lib/voda";
import type { Lod, Znacka } from "@/app/nacrt/mapa/plavba";
import { seradNaVode } from "@/lib/poradi-na-vode";
import { KROK_M, bodyTrati, kamPadneKolmice, postupVMetrech } from "@/lib/postup-po-trase";
import { planRezie, type Zaber } from "@/lib/rezie-tabule";
import { LODE, pocet } from "@/lib/tabule-slova";

const KATEGORIE: Lod["kategorie"][] = ["Race", "Nad7m", "Pod7m"];

/**
 * Loď na mapě: trup s hrotem vpřed a vykrojenou zádí, nakreslený kolem
 * počátku a natočený podle kurzu (Filip, 24. 10. 2026). <b>Proti kolečku
 * to přidá směr</b> — a ten na mapě plachetnic znamená víc než poloha,
 * protože z něj je vidět, na kterém boku loď jede a jestli už se otočila.
 *
 * Kde kurz neznáme — loď má jediné hlášení, takže se nemá z čeho spočítat
 * — zůstane kolečko. Natočit loď na sever „aby něco bylo" by byl výmysl.
 */
const LODICKA = "M 0,-1 L 0.62,0.62 L 0,0.28 L -0.62,0.62 Z";

/** Jak staré smí být hlášení, než loď přestane být čerstvá. */
/**
 * Jak dlouho žebříček stojí, než popojede. Dost na přečtení přes
 * místnost, ne tak dlouho, aby se na zadní lodě nedostalo.
 */
const TOCENI_MS = 18_000;
/** Kolik vedoucích lodí se na tabuli neodroluje. */
const PRIPICHNUTO = 3;

const STARNE_PO_S = 60;
/** A kdy propadne nakonec. */
const NEDOSTUPNA_PO_S = 300;
/**
 * Barva lodi. <b>Pevně podle pořadí v poli</b>, ne podle pozice v seznamu
 * — jinak by loď při každém prohození změnila barvu a oko by ji ztratilo.
 * Zlatý úhel rozhází odstíny tak, aby sousední lodě nebyly podobné.
 */
/**
 * Barvy stop na mapě.
 *
 * <b>Pevná paleta, ne spočítaný odstín</b> (Filip, 25. 10. 2026:
 * *„pokus se zobrazovat barvy, aby nebyly podobné, špatně se to
 * porovnává"*). Dřív se odstín počítal zlatým úhlem z `id` lodi, jenže
 * `id` jsou z databáze: nejdou po jedné, takže se zlatý úhel rozsypal a
 * vedle sebe skončily dvě růžové. A protože se měnil jen odstín, lišily
 * se stopy i tak jen tónem.
 *
 * Tahle paleta střídá <b>odstín i jas</b> — sousední položky jsou vždy
 * jedna tmavá a jedna světlá, takže se dají rozeznat i přes místnost a
 * při pohledu na mapu plnou čar.
 */
const PALETA = [
  "#e6194b", // červená
  "#3cb44b", // zelená
  "#ffa510", // oranžová
  "#4363d8", // modrá
  "#f032e6", // purpurová
  "#1ecbe1", // tyrkysová
  "#bfef45", // limetka
  "#9a3ed7", // fialová
  "#ff8f6b", // lososová
  "#2e8b7a", // mořská
  "#ffd21e", // žlutá
  "#c46210", // skořicová
  "#7fb4ff", // nebeská
  "#d81b7a", // malinová
  "#6cd97e", // mátová
  "#a0522d", // hnědá
];

/**
 * Barva podle <b>pořadí ve startovní listině</b>, ne podle `id`. Tím se
 * paleta prochází po jedné a sousedé jsou si co nejvíc nepodobní.
 */
function barvaPodleIndexu(index: number) {
  return PALETA[((index % PALETA.length) + PALETA.length) % PALETA.length];
}

/**
 * Jak silně kreslit stopu lodi, o které byla řeč před `kolikDavno` focusy.
 * Nula je ta právě vybraná a kreslí se jinde, plně.
 */
const DOZNIVANI = [1, 0.45, 0.22];

/** Jak dlouho musí prohození vydržet, aby se uznalo. */
const PRAH_PROHOZENI_S = 60;
/**
 * A o kolik musí nový vedoucí vést, v metrech postupu po trati.
 *
 * <b>Čas sám nestačí.</b> Dvě lodě, které jedou bok po boku, se v pořadí
 * přehazují o délku lodi a vydrží to klidně minutu — to není souboj, to je
 * šum. Odstup je proti tomu robustní: filtruje podle toho, jestli se
 * doopravdy něco stalo, ne jak dlouho se to nedělo.
 *
 * <b>Sto dvacet metrů, ne dvanáct.</b> Práh byl původně v pixelech
 * plátna a při obvyklém přiblížení vycházel kolem sto padesáti metrů;
 * když postup přešel na metry (26. 10. 2026), zůstalo z něj dvanáct —
 * tedy délka lodi, přesně ten šum, kterému se vyhýbá. Změřeno: 274
 * prohození za jednu rozjížďku místo 97.
 */
const ODSTUP_PROHOZENI_M = 120;
/**
 * Jak blízko u sebe musí být dvě lodě, aby to byl souboj i bez prohození.
 *
 * Padesát metrů je u sedmimetrové lodi osm délek trupu — vzdálenost, ve
 * které se na vodě doopravdy řeší, kdo komu uhne. Sto dvacet metrů
 * (`ODSTUP_PROHOZENI_M`) je sedmnáct délek a tam už žádné pravidlo
 * části 2 na dvojici neplatí.
 */
const BLIZKO_M = 50;
/** Jak dlouho musí uplynout, než táž dvojice dá souboj z blízkosti znovu. */
const BLIZKOST_ZNOVU_S = 120;
/** Jak dlouho pak dráhy obou lodí hoří, než vyhasnou. */
const HORENI_S = 180;
/**
 * Nejkratší odstup mezi dvěma kartami o souboji. Dvě minuty: karta se
 * posílá jen při změně v čele, ale u dvou lodí, které se přetahují,
 * jich i tak může přijít pět za minutu.
 */
const SOUBOJ_KARTA_MS = 120_000;
/**
 * Nejvyšší rychlost, se kterou se počítá, kam až loď mohla doplout.
 *
 * Plachetnice na Orlíku jede sotva pět metrů za vteřinu; dvanáct je
 * velkorysá mez, do které se vejde i zákmit GPS. Slouží jen k tomu, aby
 * postup po trati nepřeskočil na kus, kam loď nedoplula.
 */
const NEJVIC_M_ZA_S = 12;
/**
 * A jak dlouho se prohození hraje v žebříčku.
 *
 * <b>Mnohem kratší než focus</b>: šipky a předjetí doprovázejí okamžik,
 * ne celý záběr. Po minutě a půl už jsou obě lodě v seznamu kdovíkde,
 * takže ustupující šipka ukazuje někam, kam se divák nedívá — a při
 * zkoušce na náčrtu nebyla vidět vůbec.
 */
const ANIMACE_PROHOZENI_S = 20;
/**
 * Jedno přehození v žebříčku má tři takty (Filip, 24. 10. 2026): *„to, co
 * jde dolů, má červenou šipku místo čísla, a to, co jde nahoru, zelenou
 * místo čísla; odjedou swap a zhasnou šipky a zobrazí čísla, a pak jede
 * další pár, pokud je potřeba."*
 *
 * <b>Další pár tedy čeká</b>, než ten předchozí dohraje celý. Dřív se
 * krok spouštěl po pevném intervalu bez ohledu na to, kde jsou animace
 * šipek, takže se takty překrývaly a v seznamu se to motalo.
 */
/** Jak dlouho se dvojice míjí. */
const VYMENA_MS = 1100;
/** Kdy je po zhasnutí šipek a návratu čísel hotovo a smí jet další pár. */
const TAKT_MS = 1900;
/**
 * Od kolika lodí mimo své místo se přestane přehazovat po dvojicích
 * a pořadí se srovná jedním souběžným přesunem (konzilium, S-efekty).
 */
const SOUBEZNE_OD = 3;
/** Jak dlouho u řádku svítí šipka, než zhasne a odhalí číslo. */
const SIPKA_MS = 2000;
/** Jak dlouho visí záložka u lodi, která právě dojela. */
const LEPIK_MS = 6000;

/** Jak dlouho se na tabuli drží jedna loď, když se nic neděje. */

/**
 * Režie zoomu na tabuli (Filip, 24. 10. 2026): *„musíme držet zoom celého
 * pole, aby se to rozvrhlo hezky samo, a jak nám začnou dojíždět první
 * lodě do cíle, tak na to budeme přepínat — zoom na prvních 5 lodí pole
 * a pak zase na celé pole na chvíli."*
 */
/** Jak dlouho drží celkový záběr. */
/**
 * Úroveň hrubého podkladu pod dlaždicemi. Celé závodní pole se na ní
 * vejde do hrstky dlaždic, takže je po prvním načtení pořád po ruce.
 *
 * <b>Čtrnáctka, ne třináctka:</b> při obvyklém přiblížení 16 je rozdíl
 * dvě úrovně, tedy čtyřnásobné zvětšení. O úroveň níž byl podklad
 * roztažený osmkrát a jeho popisky („402 m") přerostly do výšky prstu,
 * což je přes půl obrazovky vidět, než dojedou ostré dlaždice.
 */
const PODKLAD_Z = 14;

const ZABER_CELEK_MS = 18_000;
/** A jak dlouho záběr na čelo. */
const ZABER_CELO_MS = 12_000;
/** Kolik lodí je „čelo". */
const CELO_LODI = 5;
/**
 * Odkdy se považuje loď za dojetou a přestává záběr zajímat. Postup se
 * počítá v pixelech po trase, takže podíl, ne metry.
 */
const DOJELA_PODIL = 0.97;
/**
 * Jak roztažené musí pole být, aby mělo cenu přepínat na čelo. Pod tím
 * je celek a čelo skoro týž záběr a střídání by jen blikalo.
 */
const ROZTAZENE_POLE = 2;

type Stav = "cerstva" | "starnouci" | "nedostupna";

function stav(stariS: number | null): Stav {
  if (stariS === null || stariS > NEDOSTUPNA_PO_S) return "nedostupna";
  return stariS > STARNE_PO_S ? "starnouci" : "cerstva";
}

/**
 * Rozměry výřezu. <b>Na tabuli je mapa pozadím celé obrazovky</b>
 * (Filip, 24. 10. 2026) a ostatní se rozvrhne na ni, takže má poměr
 * televize. Protože se podle rozměrů počítá i výchozí přiblížení,
 * nestačí SVG roztáhnout CSS — mapa by se zmenšila doprostřed.
 */
const VYREZ = {
  stranka: { sirka: 880, vyska: 560 },
  // Tabule: mapa je pozadí celé obrazovky, takže poměr televize.
  tabule: { sirka: 1600, vyska: 900 },
};

/**
 * Výřez, do kterého se vejde zadaná množina bodů i s rezervou.
 *
 * <b>Na tabuli se tím drží pole, ne trať</b> (Filip, 24. 10. 2026):
 * záběr se sám přizpůsobuje tomu, kde lodě zrovna jsou, takže se mapa
 * rozvrhne sama a nezůstane poloprázdná, když se pole stáhne k bóji.
 */
function vyrezPro(
  body: { sirka: number; delka: number }[],
  SIRKA: number,
  VYSKA: number,
  rezerva = 1.6,
) {
  if (body.length === 0) return null;
  const sirky = body.map((b) => b.sirka);
  const delky = body.map((b) => b.delka);
  const stredSirka = (Math.min(...sirky) + Math.max(...sirky)) / 2;
  const stredDelka = (Math.min(...delky) + Math.max(...delky)) / 2;
  const kosinus = Math.cos((stredSirka * Math.PI) / 180);
  const METRU_NA_STUPEN = 111_320;
  // Jediná loď nebo těsný chuchvalec by přiblížily mapu na pár metrů,
  // takže rozpětí má spodní hranici.
  const rozpetiX = Math.max((Math.max(...delky) - Math.min(...delky)) * METRU_NA_STUPEN * kosinus, 150);
  const rozpetiY = Math.max((Math.max(...sirky) - Math.min(...sirky)) * METRU_NA_STUPEN, 150);
  const naPixelPriZ0 = 156_543.03 * kosinus;
  const podleX = Math.log2((naPixelPriZ0 * SIRKA) / (rozpetiX * rezerva));
  const podleY = Math.log2((naPixelPriZ0 * VYSKA) / (rozpetiY * rezerva));
  /**
   * <b>Zaokrouhluje se na nejbližší stupeň, ne dolů</b> (Filip, 25. 10.
   * 2026: *„tohle zoomuj lépe, je tam spousta mapy navíc"*). Dlaždice
   * jsou rastrové, takže `z` musí být celé — jenže `floor` zahazoval až
   * celý stupeň, a jeden stupeň je dvojnásobek plochy: pole o pár set
   * metrech se kreslilo přes půl Orlíku.
   *
   * Zaokrouhlení nahoru přiblíží nejvýš √2×, takže rezerva 1,6 pořád
   * stačí (1,6 / 1,41 ≈ 1,13) a pole se vejde celé.
   */
  const z = Math.max(Z_NEJMENE, Math.min(Z_NEJVIC, Math.round(Math.min(podleX, podleY))));
  return { z, stred: { sirka: stredSirka, delka: stredDelka } };
}

/** Přiblížení, při kterém se celá trať vejde do výřezu i s rezervou. */
function vychoziZ(znacky: Znacka[], SIRKA: number, VYSKA: number) {
  const sirky = znacky.map((m) => m.sirka);
  const delky = znacky.map((m) => m.delka);
  const stredSirka = (Math.min(...sirky) + Math.max(...sirky)) / 2;
  const kosinus = Math.cos((stredSirka * Math.PI) / 180);
  const METRU_NA_STUPEN = 111_320;
  const rozpetiX = (Math.max(...delky) - Math.min(...delky)) * METRU_NA_STUPEN * kosinus;
  const rozpetiY = (Math.max(...sirky) - Math.min(...sirky)) * METRU_NA_STUPEN;
  const naPixelPriZ0 = 156_543.03 * kosinus;
  const podleX = Math.log2((naPixelPriZ0 * SIRKA) / (rozpetiX * 1.6));
  const podleY = Math.log2((naPixelPriZ0 * VYSKA) / (rozpetiY * 1.6));
  return Math.max(Z_NEJMENE, Math.min(Z_NEJVIC, Math.floor(Math.min(podleX, podleY))));
}

/**
 * Jmenovka u lodi. <b>Poloprůhledná a tmavá</b>, ne bílý štítek: leží na
 * mapě, kde je pod ní jednou voda a jednou les, a musí být čitelná nad
 * obojím, aniž by mapu zakryla.
 *
 * Šířka se odhaduje z počtu znaků — v SVG se text změřit nedá bez toho,
 * aby se nejdřív vykreslil, a kvůli jmenovce nemá cenu překreslovat
 * dvakrát.
 */
function Jmenovka({ x, y, text }: { x: number; y: number; text: string }) {
  const sirka = text.length * 7.4 + 12;
  return (
    <g transform={`translate(${x} ${y})`} style={{ pointerEvents: "none" }}>
      <rect
        x={-sirka / 2}
        y={-30}
        width={sirka}
        height={17}
        rx={4}
        fill="rgb(0 0 0 / 55%)"
      />
      <text
        x={0}
        y={-18}
        textAnchor="middle"
        fill="#fff"
        fontSize={12}
        fontWeight={600}
      >
        {text}
      </text>
    </g>
  );
}

function Lodicka({
  x,
  y,
  kurz,
  velikost,
  barva,
  opacity,
  silna,
}: {
  x: number;
  y: number;
  kurz: number | null;
  velikost: number;
  barva: string;
  opacity: number;
  silna?: boolean;
}) {
  const lem = silna ? 2 : 1.3;
  if (kurz === null) {
    return (
      <circle cx={x} cy={y} r={velikost * 0.6} fill={barva} stroke="#fff" strokeWidth={lem} opacity={opacity} />
    );
  }
  return (
    <path
      d={LODICKA}
      transform={`translate(${x} ${y}) rotate(${kurz}) scale(${velikost})`}
      fill={barva}
      stroke="#fff"
      strokeWidth={lem / velikost}
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

/**
 * Zkratka třídy do sloupce vedle jména — `Nad7m` → `NAD`.
 *
 * Deska `Zavod-mapa` má u každého řádku třídu i pořadí, jenže na znak
 * třídy vedle čísel není místo: štítek o třech písmenech se čte stejně
 * a zabere třetinu.
 */
function zkratkaTridy(kategorie: string): string {
  const k = kategorie.toLowerCase();
  if (k.startsWith("nad")) return "NAD";
  if (k.startsWith("pod")) return "POD";
  return kategorie.slice(0, 4).toUpperCase();
}

/**
 * Seznam dojezdů v panelu u záznamu (deska `Po-dojeti`): pořadí, loď,
 * třída a čas od startu. Kolik řádků se vypíše, rozhoduje výška panelu
 * — pod seznamem stojí věta, kolik lodí zbývá a že body čekají na
 * potvrzení rozhodčím, protože než rozhodčí pořadí uzná, žádné body
 * neexistují.
 */
function SeznamDojezdu({
  dojezdy,
}: {
  dojezdy: { misto: number | null; lod: string; kategorie: string; cas: number | null }[];
}) {
  const obal = useRef<HTMLDivElement>(null);
  const [kolik, setKolik] = useState(6);
  useEffect(() => {
    const prvek = obal.current;
    if (!prvek) return;
    const prepocet = () => {
      const seznam = prvek.querySelector("ol");
      const radek = seznam?.querySelector("li");
      if (!seznam || !radek) return;
      // Řádky nejsou stejné: první je větší. Měří se ten druhý, a není-li,
      // ten první — jinak by se počet odvodil z nejvyššího řádku a seznam
      // by zůstal kratší, než se vejde.
      const radky = [...seznam.querySelectorAll("li")];
      const vzorek = radky[1] ?? radky[0]!;
      const vyskaRadku = vzorek.getBoundingClientRect().height;
      if (vyskaRadku <= 0) return;
      const misto = seznam.getBoundingClientRect().height;
      setKolik(Math.max(3, Math.min(dojezdy.length, Math.floor(misto / vyskaRadku))));
    };
    // Dvakrát: hned a po vykreslení. První běh padne do chvíle, kdy panel
    // ještě nemá výšku, a seznam by zůstal na třech řádcích.
    prepocet();
    const snimek = requestAnimationFrame(prepocet);
    const sledovac = new ResizeObserver(prepocet);
    sledovac.observe(prvek);
    const ol = prvek.querySelector("ol");
    if (ol) sledovac.observe(ol);
    return () => {
      cancelAnimationFrame(snimek);
      sledovac.disconnect();
    };
  }, [dojezdy.length]);
  const zbyva = dojezdy.length - Math.min(kolik, dojezdy.length);
  return (
    <div className="nacrt-dojezdy-blok" ref={obal} aria-hidden="true">
      <ol>
        {dojezdy.slice(0, kolik).map((d, i) => (
          <li key={d.lod} className={i === 0 ? "nacrt-dojezd-prvni" : undefined}>
            <span className="nacrt-dojezd-misto">{d.misto ?? "—"}</span>
            <span className="nacrt-dojezd-nazev">{d.lod}</span>
            <span className="nacrt-zp-trida">{zkratkaTridy(d.kategorie)}</span>
            <span className="nacrt-dojezd-cas">{d.cas === null ? "—" : casOdStartu(d.cas)}</span>
          </li>
        ))}
      </ol>
      <p className="nacrt-dojezdy-veta">
        {zbyva > 0 ? `A dalších ${zbyva} lodí. ` : ""}
        Body a škrty se spočítají, až rozhodčí pořadí potvrdí.
      </p>
    </div>
  );
}

/** Čas od startu v minutách a vteřinách — tak, jak ho čte rozhodčí. */
function casOdStartu(sekundy: number): string {
  const m = Math.floor(sekundy / 60);
  const s = Math.round(sekundy % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function MapaTrackeru({
  znacky,
  lode,
  trasa,
  spojnice,
  tabule,
  zive,
  hodiny,
  ukazka,
  prehravkaMs,
  odsazeni,
  zebricek,
  poradiZP,
  nazevZavodu,
  hlavickaPoradi,
  dojezdyZapisu,
  onPoradi,
  onUdalost,
  kroky,
  uPosuvniku,
  vybranaZvenku,
  onVyber,
}: {
  /**
   * Loď vybraná mimo mapu — Lodě na vodě ji vybírají v seznamu vedle
   * (DR16). Volitelné: bez toho si mapa vybírá sama jako dosud, takže
   * tabule ani projednání se nemění (AGENTS, pravidlo 8).
   */
  vybranaZvenku?: number | null;
  /** Mapa dá vědět, kterou loď vybral uživatel klepnutím do mapy. */
  onVyber?: (id: number | null) => void;
  /**
   * Tlačítka −10 s a +10 s u posuvníku záznamu (konzilium Lodě živě,
   * 1-ergonomie). Volitelné a bez nich se nic nekreslí, takže tabule
   * ani projednání se nemění (AGENTS, pravidlo 8).
   */
  kroky?: boolean;
  /** Co stojí hned za posuvníkem záznamu — Lodě na vodě tam dávají „Zpět na živě". */
  uPosuvniku?: React.ReactNode;
  znacky: Znacka[];
  lode: Lod[];
  /**
   * Živý provoz: čas se drží na konci došlých dat a posuvník mizí.
   *
   * <b>Rozdíl proti záznamu je jen v tom, kde stojí čas.</b> Mapa
   * zůstává tatáž — jinak by vznikly dvě komponenty, které se musí
   * opravovat obě. Posuvník se schovává proto, že odskočit v živém
   * přenosu dozadu znamená dívat se na starou polohu a nevědět o tom;
   * k tomu je záznam.
   */
  zive?: boolean;
  /**
   * Teď, na téže časové ose jako `cas` bodů (sekundy od `od` v `useStopy`).
   * Když přijde, <b>stáří polohy se počítá od něj</b>, ne od nejčerstvějšího
   * bodu pole — jinak by při výpadku celého pole všechny lodě zůstaly na
   * „signál 0 s" (TABULE-DIVAK.md, nález 14). Poloha na mapě se tím nemění,
   * ta dál stojí na posledním známém bodu.
   */
  hodiny?: number;
  /**
   * Jedou po trati ukázkové plavby, ne skutečné lodě. <b>Musí to být
   * vidět u pořadí</b>, ne jen v proužku nahoře: jména jsou ze startovní
   * listiny, takže seznam vypadá jako výsledek, dokud u něj nestojí, že
   * je vymyšlený.
   */
  ukazka?: boolean;
  /**
   * Rozložení pro televizi v hospodě. <b>Mizí celé ovládání</b> — na
   * tabuli není kam klepnout —, čas běží sám a třídy se střídají místo
   * tabů. Zbývá mapa, žebříček a režie, která si vybírá sama.
   */
  tabule?: boolean;
  /**
   * Čím je plocha mapy zakrytá, v pixelech (Filip, 24. 10. 2026: *„podle
   * mne je schovaná za ostatními komponenty"*).
   *
   * <b>Mapa kreslí pod panely, ale pole se vejde mezi ně.</b> Dlaždice
   * mají sahat až pod horní pruh a pod karusel tříd, protože jinak
   * tabule nemá pozadí — jenže pole lodí centrované do celé plochy pak
   * půlkou leží tam, kam divák nevidí. Odsazení odděluje jednu věc od
   * druhé: kreslí se celá plocha, zaměřuje se jen její viditelné okno.
   * Čísla si měří ten, kdo panely rozvrhuje, protože jen on zná jejich
   * skutečnou výšku — natvrdo zapsaná by se rozešla s CSS při první
   * změně velikosti písma.
   */
  odsazeni?: { nahore?: number; dole?: number; vlevo?: number; vpravo?: number };
  /**
   * Co stojí nad pořadím — na tabuli název regaty a stav rozjížďky
   * (Filip, 25. 10. 2026). Posílá to obrazovka, protože mapa o regatě
   * nic neví a vědět nemá.
   */
  /**
   * Sloupce <b>Z</b> (pořadí dnešní regaty) a <b>P</b> (pořadí poháru)
   * u každé lodi, podle jména — deska `Zavod-mapa` z konzilia *Režie
   * tabule*. Bez nich se panel kreslí jako dřív, takže správa ani
   * projednání se nemění (AGENTS, pravidlo 8).
   *
   * <b>Pořadí uvnitř třídy</b>, ne přes celé pole: body se počítají po
   * kategoriích, takže číslo přes pole by nic neznamenalo.
   */
  poradiZP?: Map<string, { z: number | null; p: number | null }>;
  /** Jméno regaty do legendy sloupce `Z` — „Z Izolepa". */
  nazevZavodu?: string;
  hlavickaPoradi?: React.ReactNode;
  /**
   * <b>Dojezdy dojeté rozjížďky</b> (deska `Po-dojeti`). Při záznamu
   * nejde o to, kdo je zrovna na mapě napřed — rozjížďka je dojetá
   * a divák chce vidět, jak dopadla: pořadí, třídu a čas od startu.
   * Je-li tahle vrstva vyplněná, panel ukáže ji místo pořadí podle
   * vody; ta dvě pořadí nejsou totéž a míchat je by lhalo.
   */
  dojezdyZapisu?: { misto: number | null; lod: string; kategorie: string; cas: number | null }[];
  /**
   * Měřicí trasa po vodě, ze serveru. <b>Nikdy se nekreslí</b> (Filip,
   * 24. 10. 2026: *„měřicí trasu bych vůbec neumožnil zobrazit, ta je jen
   * pro výpočet"*) — ani v náčrtu, aby se na ni nedalo zvyknout. Slouží
   * jen k počítání postupu po trati.
   */
  trasa?: Poloha[];
  /** Spojnice trati z návrháře, pro každé přiblížení. Tahle se ukazovat smí. */
  spojnice?: Record<number, Poloha[][]>;
  /**
   * Za jak dlouho přehrát celý záznam, v milisekundách. <b>Zrychlená
   * přehrávka</b> po dojetí rozjížďky (Filip, 26. 10. 2026: *„takové
   * zrychlené review"*): tabule se na chvíli prohodí s mapkou a ukáže,
   * jak se jelo. Bez téhle hodnoty běží čas jako dosud, dvojnásobnou
   * rychlostí po desetivteřinových krocích.
   */
  prehravkaMs?: number;
  /**
   * Náhradní žebříček, když polohy ještě nechodí.
   *
   * <b>Tabule ho plní pořadím ze zápisu</b>, aby panel nebyl prázdný,
   * než se postaví průběžné odesílání. Je to tentýž seznam se stejnou
   * grafikou i animacemi — mění se jen zdroj pořadí, takže až polohy
   * přijdou, zmizí tenhle vstup a nic jiného.
   */
  zebricek?: { id: number; nazev: string; kategorie: Lod["kategorie"] }[];
  /**
   * Co se právě stalo na vodě. <b>Mapa to neumí ukázat sama</b> — velká
   * karta doprostřed obrazovky patří tabuli, která už jednu takovou má
   * pro dojezdy ze zápisu. Tudy se k ní dostanou i události z trackeru:
   * prohození v čele a loď, která právě dojela.
   */
  /**
   * Pořadí, jak ho mapa spočítala. Tabule z něj staví karusel kategorií
   * dole — počítat postup podruhé by znamenalo dvě pravdy o tomtéž.
   */
  onPoradi?: (
    radky: {
      id: number;
      nazev: string;
      kategorie: Lod["kategorie"];
      stariS: number | null;
      dojela: boolean;
    }[],
  ) => void;
  onUdalost?: (u: {
    klic: string;
    druh: "dojezd" | "souboj";
    titulek: string;
    detail?: string;
  }) => void;
}) {
  /**
   * <b>Výřez podle skutečné plochy</b> (Filip, 24. 10. 2026: *„kdyby šlo
   * ještě zkrotit mapu, aby se neschovávala za ostatní komponenty a byla
   * responzivní"*). Pevné rozměry znamenaly, že se SVG do plochy
   * doškálovalo — a všechno, co se na mapě pozicuje, sedělo jinde, než
   * kam divák kouká. Měřit kontejner je jediný způsob, jak to udržet
   * pravdivé na každé obrazovce.
   */
  const platno = useRef<HTMLDivElement>(null);
  const [zmereno, setZmereno] = useState<{ sirka: number; vyska: number } | null>(null);
  useLayoutEffect(() => {
    const el = platno.current;
    if (!el) return;

    const uloz = (sirka: number, vyska: number) => {
      if (sirka <= 0 || vyska <= 0) return;
      setZmereno((p) =>
        p && p.sirka === Math.round(sirka) && p.vyska === Math.round(vyska)
          ? p
          : { sirka: Math.round(sirka), vyska: Math.round(vyska) },
      );
    };

    // <b>Změřit hned, ne čekat na první změnu.</b> Na tabuli plátno vzniká
    // rovnou v konečné velikosti, takže `ResizeObserver` poslal jediný
    // záznam — a ten ještě s nulou, protože rodič v tu chvíli neměl
    // rozměry. Druhý už nepřišel (nic se nezměnilo) a mapa zůstala na
    // náhradním výřezu 1600×900, který se do plochy jen doškáloval:
    // naměřeno 1447×754 proti viewBoxu 1600×900 (24. 10. 2026). Všechno,
    // co se pozicuje, pak sedí jinde, než kam se divák dívá.
    const r = el.getBoundingClientRect();
    uloz(r.width, r.height);

    const sleduj = new ResizeObserver(([zaznam]) => {
      const c = zaznam.contentRect;
      uloz(c.width, c.height);
    });
    sleduj.observe(el);
    return () => sleduj.disconnect();
  }, []);

  const vychozi = tabule ? VYREZ.tabule : VYREZ.stranka;
  const { sirka: SIRKA, vyska: VYSKA } = zmereno ?? vychozi;
  // Viditelné okno uvnitř plochy: do něj se zaměřuje, ne do celého SVG.
  const kryje = { nahore: 0, dole: 0, vlevo: 0, vpravo: 0, ...odsazeni };
  const OKNO = {
    sirka: Math.max(240, SIRKA - kryje.vlevo - kryje.vpravo),
    vyska: Math.max(160, VYSKA - kryje.nahore - kryje.dole),
  };
  // O kolik je střed okna vedle středu plochy.
  const posunX = (kryje.vlevo - kryje.vpravo) / 2;
  const posunY = (kryje.nahore - kryje.dole) / 2;
  const [z, setZ] = useState(() => vychoziZ(znacky, SIRKA, VYSKA));
  /**
   * Sáhl si na přiblížení člověk? Dokud ne, patří mapě — a ta si ho po
   * naměření plochy přepočítá.
   */
  const zoomRucne = useRef(false);
  const [stred, setStred] = useState({
    sirka: znacky.reduce((s, m) => s + m.sirka, 0) / znacky.length,
    delka: znacky.reduce((s, m) => s + m.delka, 0) / znacky.length,
  });
  const [vybrana, setVybrana] = useState<number | null>(null);
  /**
   * Lodě, o kterých byla řeč, od nejnovější. <b>Stopa nemizí hned</b>
   * (Filip, 24. 10. 2026): když se focus přesune jinam, předchozí loď
   * ještě chvíli slábne, takže je vidět souboj, ne jen jeho vítěz.
   */
  const [historie, setHistorie] = useState<number[]>([]);
  /**
   * Co se kreslí, když si divák nic nezaškrtl. <b>Výchozí je „nic"</b>
   * (Filip, 24. 10. 2026: *„když nebudu mít nic zaškrtnuto, tak nezobrazuj
   * dráhy všech"*) — náčrt předtím ukázal, že čtyřicet drah je koberec, ať
   * se kreslí jakkoli průhledně. Mapa tedy začíná tečkami a dráhu dostane
   * až to, co si někdo vybral, nebo na co ukázala režie.
   */
  const [rezim, setRezim] = useState<"nic" | "posledni" | "tabule">(
    tabule ? "tabule" : "nic",
  );
  /**
   * Lodě, které si divák zaškrtl v žebříčku (Filip, 24. 10. 2026: *„co to
   * udělat jako zaškrtávací body v ranku, tím si tam každý dá, co ho
   * zajímá"*). <b>Je to volba, ne automatika</b> — a jakmile je někdo
   * zaškrtnutý, přebíjí režim doznívání: ten je pro tabuli, kde zaškrtávat
   * nemá kdo.
   */
  const [zaskrtnute, setZaskrtnute] = useState<Set<number>>(new Set());
  /** Kterou třídu zrovna sledujeme; `null` je celé pole. */
  const [filtr, setFiltr] = useState<Lod["kategorie"] | null>(null);
  /**
   * Čas rozjížďky. <b>Začíná v její půlce</b>, ne na pevné vteřině:
   * šest set vteřin bylo dobré číslo pro vymyšlenou trať z náčrtu, ale
   * po krátké trati je pole v tu dobu dávno v cíli — a na tabuli se čas
   * cyklí, takže se zastavil na nule a lodě stály na startu.
   */
  const [cas, setCas] = useState(() =>
    Math.round(Math.max(0, ...lode.map((l) => l.body.at(-1)?.cas ?? 0)) / 2),
  );
  const [jenTuhle, setJenTuhle] = useState(false);
  /**
   * <b>Prvek na vodě se dá rozkliknout</b> (Filip, 26. 10. 2026: *„taky
   * zoomování a detaily lodí a prvků na vodě"*). Nad protestem je otázka
   * „kterým bokem se měla ta bóje objet?" stejně častá jako „kde kdo byl",
   * a odpověď na ni je v datech trati — jen ji doteď nebylo kde přečíst.
   * Na tabuli se nerozklikává nic: tam nikdo neklepá.
   */
  const [vybranyPrvek, setVybranyPrvek] = useState<number | null>(null);

  function vyber(id: number | null, zvenku = false) {
    setVybrana(id);
    if (id !== null) setHistorie((h) => [id, ...h.filter((x) => x !== id)].slice(0, 3));
    if (!zvenku) onVyber?.(id);
  }
  useEffect(() => {
    if (vybranaZvenku !== undefined) vyber(vybranaZvenku, true);
    // `vyber` se mění s každým vykreslením; tady jde jen o změnu výběru zvenku.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vybranaZvenku]);
  const [tratVidet, setTratVidet] = useState(true);
  const tahne = useRef<{ x: number; y: number } | null>(null);

  /**
   * <b>Výchozí přiblížení se přepočítá, až je plocha naměřená.</b>
   *
   * Při prvním renderu se počítá z náhradních rozměrů (880×560), protože
   * plátno ještě nikdo nezměřil. Na širokém monitoru je skutečné plátno
   * skoro dvakrát větší, takže zůstat u prvního výpočtu znamená mapu
   * zbytečně odzoomovanou — závodní pole je pak bod uprostřed krajiny
   * (změřeno na trackeru regaty 24. 10. 2026). Tabule si přiblížení řídí
   * režií, tam se to neplete.
   */
  useEffect(() => {
    if (tabule || zoomRucne.current || !zmereno || znacky.length === 0) return;
    setZ(vychoziZ(znacky, zmereno.sirka, zmereno.vyska));
  }, [tabule, zmereno, znacky]);

  const konec = useMemo(
    () => Math.max(...lode.map((l) => l.body.at(-1)?.cas ?? 0)),
    [lode],
  );

  const stredPx = doPixelu(stred.sirka, stred.delka, z);

  /**
   * Souřadnice se <b>zaokrouhlují na desetinu pixelu</b>, a ne kvůli
   * velikosti DOM: `doPixelu` počítá přes `Math.log` a `Math.atan`, a Node
   * se s prohlížečem rozchází v posledním bitu. React to hlásí jako
   * neshodu při hydrataci. Desetina pixelu je pod rozlišením obrazovky,
   * takže se tím nic neztratí.
   */
  const naPlatno = (sirka: number, delka: number) => {
    const p = doPixelu(sirka, delka, z);
    return {
      x: Math.round((p.x - stredPx.x + SIRKA / 2) * 10) / 10,
      y: Math.round((p.y - stredPx.y + VYSKA / 2) * 10) / 10,
    };
  };

  // <b>Postup se měří po trase, ne po přímkách mezi značkami.</b> Přímka
  // mezi bójemi vede v zatopeném údolí přes kopec a loď, která ho objíždí,
  // by měla v pořadí propadnout za někoho, kdo ji nepředjel.
  /**
   * Trasa, po které se měří postup. <b>Bez ní je postup všude nula</b>,
   * takže nevznikne pořadí ani prohození — a tabule, která měřicí trasu
   * nepočítá, tím přišla o celou režii. Náhradou jsou uzly značek
   * v pořadí: hrubší než cesta po vodě, ale měří.
   */
  const cesta =
    trasa?.length
      ? trasa
      : [...znacky].sort((a, b) => a.poradi - b.poradi).map((m) => ({ sirka: m.sirka, delka: m.delka }));

  /**
   * Trať v metrech, ne v pixelech.
   *
   * <b>Postup nesmí záviset na přiblížení</b> (Filip, 26. 10. 2026:
   * *„nevypadá to na dobře spočítané pořadí"*). Do 26. 10. se délky noh
   * měřily na plátně, a protože režie přiblížením střídá celek a čelo,
   * přepočítalo se při každém střihu celé pořadí s jinou jemností —
   * i průjezdní body po trati vycházely pokaždé jinak husté. Tady je
   * jeden metr pořád metr: rovinná aproximace kolem středu pole, která
   * na vodní ploše o pár kilometrech stačí.
   */
  const stredTrati = cesta.reduce((s, p) => s + p.sirka, 0) / (cesta.length || 1);
  const naMetry = useCallback(
    (sirka: number, delka: number) => ({
      x: delka * Math.cos((stredTrati * Math.PI) / 180) * 111_320,
      y: sirka * 111_320,
    }),
    [stredTrati],
  );
  const uzly = cesta.map((p) => naMetry(p.sirka, p.delka));
  const delkyNoh = uzly.slice(0, -1).map((a, i) => Math.hypot(uzly[i + 1].x - a.x, uzly[i + 1].y - a.y));
  const celkovaDelka = delkyNoh.reduce((s, d) => s + d, 0) || 1;

  /** Uzly trati v pořadí — podklad pro přímou spojnici, když není cesta po vodě. */
  /**
   * <b>Čárkovaná spojnice vede po vodě</b> (Filip, 26. 10. 2026: *„no
   * jasně že po vodě"*).
   *
   * Je to obrat proti 24. 10., kdy padlo *„měřicí trasu bych vůbec
   * neumožnil zobrazit, ta je jen pro výpočet"* — a stojí za ním, co se
   * mezitím ukázalo na skutečné trati: přímka mezi dvěma značkami vede
   * přes poloostrov v třetině až polovině vzorků (změřeno 26. 10. na
   * jarním větru a na Izolepě), a čára přes kopec je na tabuli větší lež
   * než čára, která se drží šedesát metrů od břehu. Spojnice není stopa
   * ani vytyčená dráha — je čárkovaná právě proto, že říká jen „tudy se
   * jede". Kde je k dispozici vyladěná spojnice z návrháře, kreslí se
   * stejně ona (níž), a tahle je náhradou tam, kde není.
   */
  const uzlyTrati = cesta.map((p) => naPlatno(p.sirka, p.delka));

  /** Stav každé lodi k zvolenému času: poloha, stáří, postup, stopa. */
  /**
   * Postup každé lodi ke každému jejímu hlášení. <b>Jeden průchod stopou</b>
   * místo přepočtu při každém posunu času — a hlavně je z něj vidět, jak
   * se pořadí vyvíjelo, což potřebuje režie tabule.
   */
  /** Barvy lodí: jednou spočítané podle pořadí, pak jen vyhledání. */
  const barvy = useMemo(() => {
    const m = new Map<number, string>();
    lode.forEach((l, i) => m.set(l.id, barvaPodleIndexu(i)));
    return m;
  }, [lode]);
  const barva = useCallback(
    (id: number) => barvy.get(id) ?? PALETA[0],
    [barvy],
  );

  const postupy = useMemo(() => {
    // Body se rozestaví jednou pro celou trať a sdílí je všechny lodě.
    const body = bodyTrati(uzly, delkyNoh);
    return lode.map((lod) => {
      let idx = 0;
      let predchoziCas: number | null = null;
      let nejdal = 0;
      return lod.body.map((b) => {
        const kde = naMetry(b.sirka, b.delka);
        /**
         * Kolik průjezdních bodů loď od minulého hlášení nanejvýš stihla.
         *
         * <b>I první hlášení má strop</b>, totiž čas od startu rozjížďky
         * — bez něj se kolmice hledala po celé trati, a protože cíl leží
         * na startu, padla lodi rovnou do cíle. Tabule pak hlásila
         * dojezd dřív, než loď minula první bóji (Filip, 26. 10. 2026:
         * *„RACEK určitě nevede"*; změřeno: v cíli ve třicáté vteřině
         * rozjížďky, po jedné značce ze čtyř).
         */
        const odKdy = predchoziCas ?? 0;
        const maxVpred = Math.ceil((Math.max(0, b.cas - odKdy) * NEJVIC_M_ZA_S) / KROK_M);
        idx = kamPadneKolmice(body, kde, idx, maxVpred);
        predchoziCas = b.cas;
        // Dopočet mezi dvěma body smí kolísat o kousek zpátky, i když
        // průjezdní bod zůstal; pořadí z toho kmitat nemá.
        nejdal = Math.max(nejdal, postupVMetrech(body, kde, idx));
        return nejdal;
      });
    });
  }, [lode, naMetry, stredTrati]);

  /**
   * Kdy loď dojela — první bod, kterým překročila práh.
   *
   * <b>Proč to potřebujeme</b> (Filip, 25. 10. 2026): *„po jetí do cíle se
   * stále swapují lodě v ranku, to už by nemělo."* Postup po trase se totiž
   * počítá z průmětu na trať a **může klesnout** — loď po dojezdu stáčí
   * k přístavu, průmět jí sjede zpátky a v pořadí propadne. Divák pak vidí,
   * jak se dojeté lodě pořád přehazují, přestože o nich je dávno rozhodnuto.
   *
   * Od dojezdu proto pořadí neurčuje postup, ale **čas, kdy loď dojela**.
   * Opravit ho smí teprve skutečný výsledek z vody nebo ze zápisu
   * rozhodčího — ten tahle mapa nezná a vědět nemá.
   */
  const dojezdy = useMemo(() => {
    return lode.map((lod, i) => {
      const prah = celkovaDelka * DOJELA_PODIL;
      const kdy = postupy[i].findIndex((p) => p >= prah);
      if (kdy === -1 || kdy >= lod.dosloDo) return null;
      return { index: kdy, cas: lod.body[kdy].cas, postup: postupy[i][kdy] };
    });
  }, [lode, postupy, celkovaDelka]);

  /**
   * Prohození dvojic v pomyslném pořadí, jak po sobě šla.
   *
   * <b>K čemu</b> (Filip, 24. 10. 2026): *„na tabuli, když bude swap lodí
   * v pořadí, tak se takhle zobrazí jejich dráhy a pomalu budou
   * vyhasínat."* Tabule se neovládá, takže si režii musí udělat sama —
   * a prohození je ta událost, kterou má ukázat.
   *
   * <b>Jen prohození, která vydrží</b>: při křižování se pořadí mění
   * každou chvíli a kdyby se zapalovalo každé zablikání, hořelo by pořád
   * všechno. Dvojice se proto musí držet v novém pořadí po celé okno,
   * než se prohození uzná (PLAN.md, *Pro režii potřebuje práh*).
   */
  const prohozeni = useMemo(() => {
    const kroky: number[] = [];
    for (let t = 0; t <= konec; t += 10) kroky.push(t);

    /** Postup lodi v čase t, nebo null, dokud nemá hlášení. */
    const postupV = (i: number, t: number) => {
      const lod = lode[i];
      let idx = -1;
      for (let j = 0; j < lod.body.length; j++) {
        if (lod.body[j].cas > t) break;
        idx = j;
      }
      const vid = Math.min(idx, lod.dosloDo - 1);
      return vid >= 0 ? postupy[i][vid] : null;
    };

    const vede = new Map<string, boolean>();
    const ven: { cas: number; nahoru: number; dolu: number; pozice: number }[] = [];
    const cekani = new Map<string, { od: number; stav: boolean }>();
    /** Kdy naposled dala tahle dvojice souboj z blízkosti. */
    const blizko = new Map<string, number>();

    /** Kolikátá pozice to je: kolik lodí je před tou lepší z dvojice. */
    const pozicePro = (lepsi: number, t: number) => {
      let pred = 0;
      for (let k = 0; k < lode.length; k++) {
        const pk = postupV(k, t);
        if (pk !== null && pk > lepsi) pred++;
      }
      return pred + 1;
    };

    for (const t of kroky) {
      for (let i = 0; i < lode.length; i++) {
        for (let j = i + 1; j < lode.length; j++) {
          const pa = postupV(i, t);
          const pb = postupV(j, t);
          if (pa === null || pb === null) continue;
          // Obě už dojely: o jejich pořadí rozhodl cíl, ne postup. Kdyby
          // se tu dál porovnávaly, tabule by zapalovala souboje, které
          // se nekonají.
          const da = dojezdy[i];
          const db = dojezdy[j];
          if (da && db && da.cas <= t && db.cas <= t) continue;
          const klic = `${i}-${j}`;
          const teď = pa > pb;
          const rozdil = Math.abs(pa - pb);

          /**
           * <b>Spouští blízkost, ne potvrzené prohození</b> (konzilium
           * Režie tabule, S2, vrstva „spoušť"). Dosavadní podmínka
           * `60 s + 120 m` je u lodí pod sedm metrů <b>sedmnáct délek
           * trupu</b> — tam na dvojici neplatí žádné pravidlo části 2
           * a záběr ji ukazoval ve chvíli, kdy jsou od sebe nejdál za
           * celou epizodu. Souboj je naopak to, co se děje, dokud jsou
           * lodě u sebe.
           *
           * Prohození zůstává taky: je to ta část souboje, o které se
           * dá říct, kdo koho předjel.
           */
          if (rozdil <= BLIZKO_M) {
            const naposled = blizko.get(klic);
            if (naposled === undefined || t - naposled >= BLIZKOST_ZNOVU_S) {
              blizko.set(klic, t);
              ven.push({
                cas: t,
                nahoru: teď ? i : j,
                dolu: teď ? j : i,
                pozice: pozicePro(Math.max(pa, pb), t),
              });
            }
          }
          const drive = vede.get(klic);
          if (drive === undefined) {
            vede.set(klic, teď);
            continue;
          }
          if (teď === drive) {
            cekani.delete(klic);
            continue;
          }
          // Pořadí se obrátilo — čeká se, jestli to vydrží a jestli se
          // lodě opravdu rozjedou, ne jen míjejí o délku trupu.
          const ceka = cekani.get(klic);
          if (!ceka || ceka.stav !== teď) {
            cekani.set(klic, { od: t, stav: teď });
          } else if (t - ceka.od >= PRAH_PROHOZENI_S && rozdil >= ODSTUP_PROHOZENI_M) {
            // Na kolikáté pozici se to stalo — kolik lodí je před tou lepší
            // z dvojice. Podle toho se pozná souboj o čelo od šumu vzadu.
            const pozice = pozicePro(Math.max(pa, pb), t);
            // Kdo šel dopředu a kdo dozadu — hláška to má říct, ne nechat
            // diváka hádat z pořadí jmen.
            ven.push({ cas: t, nahoru: teď ? i : j, dolu: teď ? j : i, pozice });
            vede.set(klic, teď);
            cekani.delete(klic);
          }
        }
      }
    }
    return ven;
  }, [lode, postupy, dojezdy, konec]);

  const vStavu = useMemo(() => {
    return lode.map((lod, i) => {
      const doIndexu = lod.body.findIndex((b) => b.cas > cas);
      const konecIndex = (doIndexu === -1 ? lod.body.length : doIndexu) - 1;
      // Server zná jen to, co došlo: min(čas, hranice doručení).
      const videnoDo = Math.min(konecIndex, lod.dosloDo - 1);
      const posledni = videnoDo >= 0 ? lod.body[videnoDo] : null;
      // Celé vteřiny: přehrávka jede zrychleně a `cas` je zlomkový, takže
      // v žebříčku stálo „před 46.1666666 s" a jména se zmáčkla do pár znaků.
      const stariS = posledni
        ? Math.max(0, Math.round((hodiny ?? cas) - posledni.cas))
        : null;

      const stopa = videnoDo >= 0 ? lod.body.slice(0, videnoDo + 1) : [];
      const vPixelech = stopa.map((b) => naPlatno(b.sirka, b.delka));
      // Po dojezdu se postup zmrazí na hodnotě, se kterou loď protla cíl.
      // Dál už jen pluje k přístavu a živý průmět by s ní v pořadí házel.
      const dojezd = dojezdy[i];
      const dojela = dojezd !== null && videnoDo >= dojezd.index;
      const postup = dojela
        ? dojezd.postup
        : videnoDo >= 0
          ? postupy[i][videnoDo]
          : 0;

      // Rychlost a kurz z posledních dvou hlášení. Z jednoho bodu se
      // spočítat nedají a vymýšlet se nebudou — karta pak řekne „neznámá".
      const predtim = videnoDo >= 1 ? lod.body[videnoDo - 1] : null;
      let rychlostUzlu: number | null = null;
      let kurz: number | null = null;
      if (posledni && predtim) {
        const kosinus = Math.cos((posledni.sirka * Math.PI) / 180);
        const dx = (posledni.delka - predtim.delka) * 111_320 * kosinus;
        const dy = (posledni.sirka - predtim.sirka) * 111_320;
        const dt = posledni.cas - predtim.cas || 1;
        rychlostUzlu = Math.hypot(dx, dy) / dt / 0.5144;
        kurz = (Math.round((Math.atan2(dx, dy) * 180) / Math.PI) + 360) % 360;
      }

      return {
        lod,
        poloha: posledni ? naPlatno(posledni.sirka, posledni.delka) : null,
        // Ve stupních, aby šel spočítat výřez bez závislosti na zoomu.
        kde: posledni ? { sirka: posledni.sirka, delka: posledni.delka } : null,
        stariS,
        stav: stav(stariS),
        postup,
        stopa: vPixelech,
        rychlostUzlu,
        kurz,
        dojela,
        /** Kdy protla cíl. Od té chvíle o jejím místě rozhoduje tohle. */
        dojelaV: dojela ? dojezd.cas : null,
      };
    });
  }, [lode, cas, hodiny, z, stred.sirka, stred.delka, postupy, dojezdy]);

  /**
   * Pomyslné pořadí. <b>Nedostupné propadnou nakonec</b>, stárnoucí si
   * pozici drží (PLAN.md, *Loď, která nehlásí*).
   */
  // Pravidlo pořadí sedí v `lib/poradi-na-vode.ts`, aby šlo ověřit bez
  // prohlížeče — a aby existovalo jen jednou.
  const zPoloh = seradNaVode(
    vStavu
      .filter((v) => !filtr || v.lod.kategorie === filtr)
      .map((v) => ({ ...v, nedostupna: v.stav === "nedostupna" })),
  );

  // Dodaný žebříček se použije jen tehdy, když polohy nejsou vůbec —
  // jakmile jedna loď hlásí, pořadí na vodě je pravdivější než zápis.
  const poradi =
    zPoloh.length > 0
      ? zPoloh
      : (zebricek ?? [])
          .filter((r) => !filtr || r.kategorie === filtr)
          .map((r, i) => ({
            lod: { id: r.id, nazev: r.nazev, kategorie: r.kategorie, body: [], dosloDo: 0 } as Lod,
            poloha: null,
            kde: null,
            stariS: null,
            // Ne „nedostupná": loď o sobě nemlčí, jen ji nesleduje nikdo.
            // S tím stavem by měla v žebříčku pomlčku místo čísla.
            stav: "cerstva" as const,
            postup: -i,
            stopa: [],
            rychlostUzlu: null,
            kurz: null,
            dojela: false,
            dojelaV: null,
          }));

  // Dlaždice překrývající výřez.
  const levo = stredPx.x - SIRKA / 2;
  const nahore = stredPx.y - VYSKA / 2;

  /**
   * Dlaždice jedné úrovně přes celý výřez. `krok` je, kolik pixelů
   * téhle mapy jedna dlaždice zabere — u podkladu z nižšího zoomu je
   * větší než sama dlaždice.
   */
  const vrstva = (uroven: number) => {
    const krok = DLAZDICE * 2 ** (z - uroven);
    const naSvete = 2 ** uroven;
    const ven = [];
    for (let tx = Math.floor(levo / krok); tx <= Math.floor((levo + SIRKA) / krok); tx++) {
      for (let ty = Math.floor(nahore / krok); ty <= Math.floor((nahore + VYSKA) / krok); ty++) {
        if (tx < 0 || ty < 0 || tx >= naSvete || ty >= naSvete) continue;
        ven.push({
          klic: `${uroven}-${tx}-${ty}`,
          cesta: `/dlazdice/${uroven}/${tx}/${ty}`,
          x: tx * krok - levo,
          y: ty * krok - nahore,
          krok,
        });
      }
    }
    return ven;
  };

  /**
   * <b>Hrubý podklad pod ostrými dlaždicemi.</b>
   *
   * Režie na tabuli střídá celek a čelo, takže se mění přiblížení — a při
   * každé změně se vymění celá sada dlaždic naráz. Nové se teprve
   * stahují, takže mapa na vteřinu zmizela a zbyly z ní obdélníky
   * (Filip, 24. 10. 2026: *„při dojezdu lodi se rozhodí design"* — potkalo
   * se to s okamžikem, kdy režie zaměřuje na dojíždějící loď).
   *
   * Podklad proto sedí na <b>pevné úrovni</b>, ne o dvě níž, než je
   * zrovna přiblížení: kdyby se počítal ze `z`, měnil by se s ním a při
   * přepnutí záběru by se překresloval taky. Takhle se nemění vůbec,
   * drží se v cache prohlížeče a nad ním se jen vyměňují ostré dlaždice.
   * Celé závodní pole na něm zabere jednotky dlaždic.
   */
  const podklad = vrstva(Math.max(Z_NEJMENE, Math.min(z - 1, PODKLAD_Z)));
  const dlazdice = vrstva(z);

  function posunMapu(dx: number, dy: number) {
    const n = DLAZDICE * 2 ** z;
    setStred((s) => {
      const p = doPixelu(s.sirka, s.delka, z);
      const x = p.x - dx;
      const y = p.y - dy;
      const delka = (x / n) * 360 - 180;
      const radiany = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
      return { sirka: (radiany * 180) / Math.PI, delka };
    });
  }

  /**
   * Režie tabule (Filip, 24. 10. 2026): *„pokud se nic nebude dít na
   * tabuli, tak budeme postupně přepínat focus pořadím, aby byly vidět
   * dráhy a nebyl to guláš. Jakmile se někde změní pořadí, tak dostanou
   * chvilku focus ty dvě lodě a pak to zase naváže na ten kolotoč."*
   *
   * <b>Počítá se dopředu pro celou rozjížďku</b>, ne krok po kroku —
   * jednak je to deterministické (týž čas dá týž záběr), jednak kolotoč
   * musí umět navázat tam, kde ho souboj přerušil. K tomu se počítá čas
   * strávený mimo souboje, ne čas od startu.
   */
  const rezie = useMemo(
    () => planRezie({ lode, postupy, prohozeni, znacky, konec, dojezdy }),
    [lode, postupy, prohozeni, konec, znacky, dojezdy],
  );

  /**
   * Na tabuli běží čas sám. <b>Dvojnásobnou rychlostí</b>, protože náčrt
   * má ukázat režii za pár minut, ne za celou rozjížďku; na ostro poběží
   * 1 : 1, protože tam se dívá na skutečný závod.
   */
  useEffect(() => {
    if (!tabule || zive) return;
    /**
     * <b>Zrychlená přehrávka má pevnou délku, ne pevný krok.</b> Rozjížďka
     * trvá od dvaceti minut po čtyřiadvacet hodin, takže krok po deseti
     * vteřinách by jednu stlačil na pár vteřin a druhou protáhl na
     * hodiny. Tik po vteřině je kompromis: televize dopočítává mezisnímky
     * a při čtyřech obrázcích za vteřinu z toho dělá duchy, kdežto jeden
     * je pohyb, který ještě zvládne.
     */
    if (prehravkaMs && konec > 0) {
      const tikMs = 1000;
      const krok = (konec * tikMs) / prehravkaMs;
      const tik = setInterval(
        () => setCas((c) => (c + krok > konec ? 0 : c + krok)),
        tikMs,
      );
      return () => clearInterval(tik);
    }
    const tik = setInterval(() => setCas((c) => (c + 10 > konec ? 0 : c + 10)), 5000);
    return () => clearInterval(tik);
  }, [tabule, zive, konec, prehravkaMs]);

  /** Přehrávka začíná od začátku, ne od půlky jako náčrt. */
  useEffect(() => {
    if (prehravkaMs) setCas(0);
  }, [prehravkaMs]);

  /**
   * Živě se čas nepřehrává, drží se na konci. Každá došlá dávka posune
   * `konec` a s ním i to, co je vidět — mapa tím ukazuje poslední známý
   * stav a nic jiného.
   */
  useEffect(() => {
    if (zive) setCas(konec);
  }, [zive, konec]);

  /**
   * Záběr mapy na tabuli: střídá <b>celé pole</b> a <b>čelo</b>, a dojeté
   * lodě do něj nepočítá — ty už nikoho nezajímají (Filip, 24. 10. 2026).
   * Na čelo se přepíná, jen když je pole roztažené; jinak by byl celek
   * i čelo skoro týž záběr a střídání by blikalo.
   */
  const [zaber, setZaber] = useState<"celek" | "celo">("celek");
  const stavRef = useRef(vStavu);
  stavRef.current = vStavu;
  const poradiRef = useRef(poradi);
  poradiRef.current = poradi;
  const zaberyRef = useRef<Zaber | null>(null);

  /**
   * <b>Rám jde za režií, ne za vlastním budíkem</b> (konzilium Režie
   * tabule). Časovač výřezu se o `zabery` nezajímal, jedinou výjimkou byl
   * dav u bóje. Režie přitom řekla „dívej se na souboj" a rám k tomu
   * ukazoval celé pole: s karuselem tříd a předmětem záběru z toho
   * vycházela jedna viditelná změna každých ~5 s a žádné dvě na sebe za
   * šest minut nesedly (nsn(36, 30, 40) = 360 s). Ze dvou pultů je jeden.
   *
   * Kolotoč rám neřídí: tam režie jen projíždí pořadím a střídání celku
   * s čelem je to, co dává měřítko.
   */
  const rezijniZaber: "celek" | "celo" | null =
    tabule && zaberyRef.current && zaberyRef.current.duvod !== "kolotoc" ? "celo" : null;
  const zaberTed = rezijniZaber ?? zaber;

  useEffect(() => {
    // Dokud rám řídí režie, budík mlčí — jinak by jí pod rukama přepnul
    // výřez uprostřed souboje.
    if (!tabule || rezijniZaber) return;
    const tik = setTimeout(
      () => setZaber((z) => (z === "celek" ? "celo" : "celek")),
      zaber === "celek" ? ZABER_CELEK_MS : ZABER_CELO_MS,
    );
    return () => clearTimeout(tik);
  }, [tabule, zaber, rezijniZaber]);

  useEffect(() => {
    if (!tabule) return;
    // Dokud se závodí, do záběru patří ti, kdo ještě jedou. Když dojedou
    // všichni, zabere se celé pole v cíli — jinak mapa zůstane tam, kde
    // zrovna byla, a divák se kouká na prázdnou vodu (24. 10. 2026).
    const jedou = poradiRef.current.filter((v) => v.kde && !v.dojela);
    const zavodi = jedou.length > 0 ? jedou : poradiRef.current.filter((v) => v.kde);
    if (zavodi.length === 0) return;

    const celek = vyrezPro(zavodi.map((v) => v.kde!), OKNO.sirka, OKNO.vyska);
    /**
     * <b>Když se někdo tlačí u bóje, je bližším záběrem ten dav</b>, ne
     * čelo pole (Filip, 25. 10. 2026). Čelo je pořád totéž — kdo vede;
     * tlačenice u značky je jediné místo, kde je vidět volba trasy, a ta
     * se z celku nepozná.
     */
    const vZaberu =
      zaberyRef.current && zaberyRef.current.duvod !== "kolotoc"
        ? zavodi.filter((v) => zaberyRef.current!.lode.includes(v.lod.id))
        : [];
    const blizsi = vZaberu.length >= 2 ? vZaberu : zavodi.slice(0, CELO_LODI);
    const celo = vyrezPro(
      blizsi.map((v) => v.kde!),
      OKNO.sirka,
      OKNO.vyska,
    );
    if (!celek || !celo) return;

    // Roztažené pole se pozná z toho, o kolik se liší přiblížení obou
    // záběrů: když je to míň než stupeň, není co střídat.
    const roztazene = celo.z - celek.z >= Math.log2(ROZTAZENE_POLE);
    // Souboj a dav se zabírají zblízka i na neroztaženém poli: dvě lodě
    // u sebe jsou těsný záběr z definice.
    const cil = zaberTed === "celo" && (roztazene || rezijniZaber) ? celo : celek;
    setZ(cil.z);
    // Střed pole míří doprostřed okna, ne doprostřed plochy: `naPlatno`
    // sází `stred` na polovinu SVG, takže se o rozdíl posune sám střed.
    if (!posunX && !posunY) {
      setStred(cil.stred);
    } else {
      const p = doPixelu(cil.stred.sirka, cil.stred.delka, cil.z);
      setStred(zPixelu(p.x - posunX, p.y - posunY, cil.z));
    }
    // Identita záběru patří do závislostí: bez ní se výřez přepočítal
    // po desetivteřinových krocích závodního času, tedy jindy, než se
    // střihlo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    tabule,
    zaberTed,
    rezijniZaber,
    zaberyRef.current?.od,
    zaberyRef.current?.duvod,
    Math.floor(cas / 10),
    OKNO.sirka,
    OKNO.vyska,
    posunX,
    posunY,
  ]);

  /**
   * <b>Na tabuli se třídy nestřídají</b> (Filip, 24. 10. 2026): vpravo
   * je celé pole a kategorie mají vlastní karusel dole. Střídání tříd
   * v jednom panelu znamenalo, že divák čekal, až přijde ta jeho.
   */


  /**
   * <b>V přehrávce se režie na plán nepouští</b> (konzilium Režie tabule).
   * Zrychlená přehrávka stlačuje rozjížďku na půl minuty, takže při
   * hodinovém závodě jde 120 s závodního času na jeden tik — plán má
   * rozlišení 10 s, a v jediném prostřihu, který tabule má, se tedy
   * zvýrazňovala jiná dvojice každou vteřinu a kaskáda výměn se do tiku
   * ani nevešla. Jeden záběr na celou půlminutu: lodě, které v rozjížďce
   * skončily do třetího místa.
   */
  const zaberPrehravky = useMemo(() => {
    if (!prehravkaMs) return null;
    const trojice = lode
      .map((lod, i) => ({ id: lod.id, dojela: dojezdy[i]?.cas ?? null }))
      .filter((x) => x.dojela !== null)
      .sort((a, b) => a.dojela! - b.dojela!)
      .slice(0, 3)
      .map((x) => x.id);
    return trojice.length > 0
      ? ({ lode: trojice, duvod: "kolotoc", od: 0, do: konec } satisfies Zaber)
      : null;
  }, [prehravkaMs, lode, dojezdy, konec]);

  /** Co tabule ukazuje v zvoleném čase. */
  const zabery = zaberPrehravky ?? rezie.get(Math.floor(cas / 10) * 10) ?? null;
  zaberyRef.current = zabery;

  /**
   * Jak silně svítí dráha toho, na co režie právě ukazuje.
   *
   * <b>Dohasíná v rámci záběru, ne napříč závodem.</b> První pokus nechával
   * hořet každé prohození po dobu `HORENI_S`, jenže těch je za pár minut
   * tolik, že v režimu tabule svítilo 23 drah z 24 — přesně ten koberec,
   * kterému se vyhýbáme. Hoří proto jen to, co je zrovna na obrazovce, a ke
   * konci záběru slábne, aby přechod na další nebyl střih přes černou.
   */
  /**
   * Jak silně svítí stopa lodi, na kterou je záběr. Posledních dvacet
   * vteřin dohasíná, aby střih nebyl skok.
   *
   * <b>Proti konci záběru, ne proti násobku jeho délky.</b> Dřív se
   * zbytek počítal jako `delka - (cas % delka)`, jenže souboj začíná
   * v čase prohození — číslo z dat, ne násobek čtyřiceti. Stopa proto
   * zhasínala uprostřed záběru a na samotném střihu svítila na 0,95,
   * tedy přesně obráceně. Hranice teď nese `Zaber` sám (`od`, `do`).
   */
  const silaZaberu = useMemo(() => {
    if (!zabery) return 0;
    const doKonce = Math.max(zabery.do - cas, 0);
    return doKonce < 20 ? 0.3 + (0.65 * doKonce) / 20 : 0.95;
  }, [zabery, cas]);

  /**
   * Které lodě dostanou jmenovku. Projde je odshora dolů a vynechá
   * každou, která by se trefila do už umístěné.
   */
  const sJmenovkou = useMemo(() => {
    if (!tabule || zaber !== "celo") return new Set<number>();
    const SIRKA_JM = 86;
    const VYSKA_JM = 22;
    const umistene: { x: number; y: number }[] = [];
    const ven = new Set<number>();
    for (const v of poradi) {
      if (!v.poloha) continue;
      const kolize = umistene.some(
        (u) =>
          Math.abs(u.x - v.poloha!.x) < SIRKA_JM && Math.abs(u.y - v.poloha!.y) < VYSKA_JM,
      );
      if (kolize) continue;
      umistene.push(v.poloha);
      ven.add(v.lod.id);
    }
    return ven;
  }, [tabule, zaber, poradi]);

  /**
   * Ohlášení ven: dojezdy. <b>Jen jednou za událost</b>
   * — klíč nese čas, takže tabule pozná, že kartu už ukazovala, a při
   * posunu času zpátky ji nevytáhne podruhé.
   */
  const ohlaseno = useRef(new Set<string>());
  /** Kdy naposled šla ven karta o souboji — viz `SOUBOJ_KARTA_MS`. */
  const soubojOhlasen = useRef(0);
  useEffect(() => {
    if (!onUdalost) return;
    // <b>Prohození velkou kartu nedostane</b> (Filip, 24. 10. 2026):
    // má svou hlášku v rohu mapy a ta stačí. Karta přes půl obrazovky
    // patří dojezdu, který se stane jednou za loď, ne souboji, který
    // se stane každou chvíli.
    //
    // <b>Jedna výjimka: změna v čele</b> (konzilium Režie tabule, S2,
    // vrstva „karta"). Kdo vede, je ta jediná věta o souboji, kterou
    // divák v hospodě chce slyšet i od vedlejšího stolu — a stane se
    // párkrát za rozjížďku, ne každou chvíli. Strop je tvrdý, aby se
    // z výjimky nestalo pravidlo.
    for (const p of prohozeni) {
      if (p.pozice !== 1) continue;
      if (cas - p.cas < 0 || cas - p.cas > PRAH_PROHOZENI_S) continue;
      const klic = `celo-${p.cas}-${p.nahoru}`;
      if (ohlaseno.current.has(klic)) continue;
      if (Date.now() - soubojOhlasen.current < SOUBOJ_KARTA_MS) continue;
      ohlaseno.current.add(klic);
      soubojOhlasen.current = Date.now();
      onUdalost({
        klic,
        druh: "souboj",
        // Jméno lodi v prvním pádě: nadpisek karty nese slovo „Souboj",
        // takže věta pod ním nemusí být větou.
        titulek: lode[p.nahoru]?.nazev ?? "",
        detail: `vede před ${lode[p.dolu]?.nazev ?? ""}`,
      });
    }

    for (const v of vStavu) {
      if (!v.dojela) continue;
      const klic = `cil-${v.lod.id}`;
      if (ohlaseno.current.has(klic)) continue;
      ohlaseno.current.add(klic);
      // <b>Dojezd nedostane kartu přes mapu</b> (Filip, 25. 10. 2026:
      // *„prostě to je jen highlight na to, že ta loď právě dojela"*).
      // Místo ní se u řádku té lodi na chvíli vysune záložka, jako lepík
      // v knize — divák se dívá tam, kde stejně hledá jméno, a mapa
      // zůstane celá vidět.
      setLepik({ id: v.lod.id, kdy: Date.now() });
    }
  }, [cas, prohozeni, vStavu, lode, onUdalost]);

  /**
   * Záložka u lodi, která právě dojela. <b>Jen na chvíli</b> — je to
   * zpráva, ne stav; „v cíli" u řádku zůstane tak jako tak.
   */
  const [lepik, setLepik] = useState<{ id: number; kdy: number } | null>(null);
  const [lepikNahore, setLepikNahore] = useState<number | null>(null);
  useEffect(() => {
    if (!lepik) return;
    const casovac = setTimeout(() => setLepik(null), LEPIK_MS);
    return () => clearTimeout(casovac);
  }, [lepik]);

  /**
   * Kde záložku nakreslit. <b>Mimo seznam</b>: ten roluje, takže má
   * `overflow`, a cokoli uvnitř by se u levé hrany ořízlo. Pozice se
   * proto měří a záložka visí vedle seznamu.
   */
  useLayoutEffect(() => {
    if (!lepik || !seznam.current) {
      setLepikNahore(null);
      return;
    }
    const radek = seznam.current.querySelector(`li[data-lod="${lepik.id}"]`);
    const panel = seznam.current.closest(".nacrt-poradi");
    if (!radek || !panel) {
      setLepikNahore(null);
      return;
    }
    const r = radek.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    // Když řádek zrovna není vidět (seznam je odrolovaný), záložka se
    // nekreslí — ukazovala by na prázdno.
    const viditelny = r.top >= p.top && r.bottom <= p.bottom;
    setLepikNahore(viditelny ? Math.round(r.top - p.top + r.height / 2) : null);
  }, [lepik, cas]);

  /**
   * Pořadí ven. <b>Jen při skutečné změně</b> — bez porovnání by každý
   * tik času překreslil karusel dole a ten by nikdy nedojel panel.
   */
  const posledniPoradi = useRef("");
  useEffect(() => {
    if (!onPoradi) return;
    const radky = poradi.map((v) => ({
      id: v.lod.id,
      nazev: v.lod.nazev,
      kategorie: v.lod.kategorie,
      stariS: v.stariS,
      dojela: v.dojela,
    }));
    // Otisk nese i stav, jinak by se pás nedozvěděl, že loď dojela.
    const otisk = radky.map((r) => `${r.id}:${r.dojela ? 1 : 0}`).join(",");
    if (otisk === posledniPoradi.current) return;
    posledniPoradi.current = otisk;
    onPoradi(radky);
  }, [poradi, onPoradi]);

  /** Poslední prohození, které ještě hoří — tabule o něm řekne slovy. */
  const posledniSwap = [...prohozeni]
    .reverse()
    .find(
      // Bez filtru podle pozice, stejně jako v plánu režie: souboj
      // o devatenácté místo může být ten jediný, který s pohárem něco
      // udělá (Filip, 4. 12. 2026). Kdyby filtr zůstal jen tady, záběr
      // a zvýrazněný řádek by se rozešly.
      (p) => cas - p.cas >= 0 && cas - p.cas <= HORENI_S,
    );

  /**
   * Při prohození odroluje seznam na tu dvojici. Bez toho se předjetí
   * odehraje mimo výřez — žebříček má čtyřiadvacet řádků a vidět je jich
   * tak devět.
   */
  const seznam = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (!posledniSwap || cas - posledniSwap.cas > ANIMACE_PROHOZENI_S) return;
    const ol = seznam.current;
    const a = ol?.querySelector(".nacrt-radek-nahoru");
    const b = ol?.querySelector(".nacrt-radek-dolu");
    if (!ol || !a || !b) return;
    // Doprostřed mezi oba, ne na vítěze — ten, kdo o místo přišel, je ta
    // půlka zprávy, kterou by jinak nikdo neviděl.
    const r = ol.getBoundingClientRect();
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    const stred = (ra.top + rb.bottom) / 2 - r.top + ol.scrollTop;
    ol.scrollTo({ top: stred - r.height / 2, behavior: "smooth" });
  }, [posledniSwap, cas]);

  /**
   * <b>Žebříček se točí, aby se divák dostal i na zadní lodě.</b>
   *
   * Dělá to scroll, ne CSS animace. Ta posouvala celý seznam o rozdíl
   * odhadnutý z `vh`, takže při jiném poměru obrazovky schovala první
   * dvě lodě a nad ně položila díru (Filip, 24. 10. 2026: *„první dvě
   * pozice v ranku nejsou vidět"*). Scroll zná skutečné přetečení, takže
   * se vrátí přesně na vrch — a nepere se s posunem na dvojici, která se
   * zrovna prohazuje, protože je to tentýž mechanismus.
   */
  /**
   * <b>Vedoucí trojice je připíchnutá</b> (konzilium Režie tabule, S7):
   * žebříček se točí po `TOCENI_MS` a první místa pravidelně odrolovala
   * z obrazovky. Řádky jsou `sticky` a odsazení shora jim dává výška
   * těch nad nimi — ta se mění se štítkem „v cíli", proto se měří.
   * U ostatních řádků se odsazení maže: kdo z trojice vypadne, jinak by
   * si ho odnesl.
   */
  useLayoutEffect(() => {
    const ol = seznam.current;
    if (!tabule || !ol) return;
    let y = 0;
    ol.querySelectorAll<HTMLElement>(":scope > li").forEach((li, k) => {
      if (k < PRIPICHNUTO) {
        li.style.top = `${y}px`;
        y += li.getBoundingClientRect().height;
      } else if (li.style.top) {
        li.style.top = "";
      }
    });
  });

  useEffect(() => {
    if (!tabule) return;
    const ol = seznam.current;
    if (!ol) return;

    let dolu = true;
    const tik = setInterval(() => {
      const preteceni = ol.scrollHeight - ol.clientHeight;
      // Vejde-li se celý, není kam jezdit.
      if (preteceni <= 1) return;
      ol.scrollTo({ top: dolu ? preteceni : 0, behavior: "smooth" });
      dolu = !dolu;
    }, TOCENI_MS);
    return () => clearInterval(tik);
  }, [tabule]);

  /**
   * Pořadí, jak se zrovna ukazuje. <b>Není to rovnou to spočítané</b>
   * (Filip, 24. 10. 2026: *„pokud padá o více lodí, tak to jeď dál, zase
   * dvě vedle sebe, dokud není pořadí správné"*) — loď, která klesá
   * o několik míst, to odehraje jako řadu výměn se sousedem, aby šlo
   * očima sledovat, co se stalo. Skokové přeskládání by vypadalo jako
   * porucha.
   */
  const cilove = poradi.map((v) => v.lod.id);
  const [zobrazene, setZobrazene] = useState<number[]>(cilove);
  const [prehazuje, setPrehazuje] = useState<{ nahoru: number; dolu: number } | null>(null);
  /**
   * Kolikátá výměna to je. <b>Nese ho `key` šipky</b>, takže se zhasínací
   * animace spustí znovu u každého kroku kaskády — bez toho šipka u lodi,
   * která stoupá přes pět míst, zhasla po dvou vteřinách a zbytek cesty
   * urazila potmě.
   */
  const [krok, setKrok] = useState(0);

  useEffect(() => {
    // Nová loď v poli nebo první vykreslení: srovnat bez animace.
    if (zobrazene.length !== cilove.length || cilove.some((id) => !zobrazene.includes(id))) {
      setZobrazene(cilove);
      setPrehazuje(null);
      return;
    }
    const kam = new Map(cilove.map((id, i) => [id, i]));

    /**
     * <b>Hodně inverzí najednou se vymění souběžně</b> (konzilium Režie
     * tabule). Kaskáda jde po dvojicích v taktu `TAKT_MS`, takže dvanáct
     * inverzí trvá 22,8 s — a za tu dobu dorazí další data a žebříček se
     * přerovná ještě jednou, takže se řádky hýbou pořád a dojet nestihnou
     * nikdy. Do tří dvojic je kaskáda to, co dělá souboj čitelným; nad
     * ní je čitelnější jeden společný přesun.
     */
    const jinde = zobrazene.filter((id, j) => kam.get(id) !== j).length;
    if (jinde > SOUBEZNE_OD) {
      setPrehazuje(null);
      setZobrazene(cilove);
      setKrok((k) => k + 1);
      return;
    }

    const i = zobrazene.findIndex((id, j) => j + 1 < zobrazene.length && kam.get(id)! > kam.get(zobrazene[j + 1])!);
    if (i === -1) {
      if (prehazuje) setPrehazuje(null);
      return;
    }
    // Dokud běží takt předchozí dvojice, další nezačíná.
    if (prehazuje) return;

    // Ten, co stoupá, je ten pod ním; ten, co klesá, je ten nad ním.
    setPrehazuje({ nahoru: zobrazene[i + 1], dolu: zobrazene[i] });
    setZobrazene((p) => {
      const dal = [...p];
      [dal[i], dal[i + 1]] = [dal[i + 1], dal[i]];
      return dal;
    });
    setKrok((k) => k + 1);
  }, [cilove.join(","), zobrazene.join(","), prehazuje]);

  /**
   * Konec taktu má <b>vlastní efekt</b>. Když stál v tom hořejším, jeho
   * cleanup ho zrušil hned při dalším průchodu (a ten přišel okamžitě,
   * protože se změnilo `zobrazene`) — takže se `prehazuje` nikdy
   * nevynulovalo a kaskáda se zastavila po první výměně.
   */
  useEffect(() => {
    if (!prehazuje) return;
    const casovac = setTimeout(() => setPrehazuje(null), TAKT_MS);
    return () => clearTimeout(casovac);
  }, [prehazuje]);

  /**
   * Výměna míst, ne poskočení (Filip, 24. 10. 2026: *„nedá se to animovat
   * tak, že to bude vypadat, jakoby se ty dva řádky vždy pozičně
   * vyměnily?"*).
   *
   * <b>Technika je FLIP:</b> před překreslením se zapamatují polohy
   * řádků, po něm se spočítá rozdíl, řádek se transformem vrátí na staré
   * místo a odtud se nechá dojet na nové. Rozdíl proti předchozí podobě je
   * podstatný — CSS animace hrála dekoraci *po* skoku, takže řádek
   * poskočil a teprve pak se zavlnil. Takhle se dvojice míjí.
   *
   * Ustupující se při tom odkloní stranou a ztlumí, takže je vidět, kdo
   * komu uhýbá.
   */
  const pozice = useRef(new Map<number, number>());
  useLayoutEffect(() => {
    const ol = seznam.current;
    if (!ol) return;
    const nove = new Map<number, number>();
    ol.querySelectorAll<HTMLLIElement>("li[data-lod]").forEach((li) => {
      const id = Number(li.dataset.lod);
      const top = li.offsetTop;
      nove.set(id, top);
      const stare = pozice.current.get(id);
      if (stare === undefined || stare === top) return;
      const delta = stare - top;
      const klesa = delta < 0;
      li.animate(
        klesa
          ? [
              { transform: `translateY(${delta}px)`, opacity: 1 },
              { transform: `translate(14px, ${delta / 2}px)`, opacity: 0.5, offset: 0.5 },
              { transform: "none", opacity: 1 },
            ]
          : [{ transform: `translateY(${delta}px)` }, { transform: "none" }],
        { duration: VYMENA_MS, easing: "cubic-bezier(.4, 0, .2, 1)" },
      );
    });
    pozice.current = nove;

    // Šipka a číslo si mají předat buňku znovu při každém kroku kaskády.
    // Restart bez remountu: vypnout animaci, vynutit přepočet, zapnout.
    for (const sel of [".nacrt-radek-nahoru", ".nacrt-radek-dolu"]) {
      ol.querySelectorAll<HTMLElement>(`${sel} .nacrt-sipka-radku, ${sel} .nacrt-cislo-pod`)
        .forEach((el) => {
          el.style.animation = "none";
          void el.offsetWidth;
          el.style.animation = "";
        });
    }
  }, [zobrazene.join(","), krok]);

  const poradiKZobrazeni = zobrazene
    .map((id) => poradi.find((v) => v.lod.id === id))
    .filter((v): v is (typeof poradi)[number] => Boolean(v));
  /**
   * Vedoucí každé třídy v dnešní regatě, pro kartu nad seznamem.
   * Vede ten, kdo má ve sloupci `Z` jedničku; `vodou` je jeho pořadí
   * mezi hlásícími se loděmi, tedy řádek v seznamu pod tím.
   */
  const vedouciTrid = !poradiZP
    ? []
    : [...new Set(poradi.map((v) => v.lod.kategorie))]
        .map((kategorie) => {
          const vede = poradi.find(
            (v) => v.lod.kategorie === kategorie && poradiZP.get(v.lod.nazev)?.z === 1,
          );
          if (!vede) return null;
          const i = poradiKZobrazeni.findIndex((v) => v.lod.id === vede.lod.id);
          return {
            id: vede.lod.id,
            nazev: vede.lod.nazev,
            kategorie,
            barva: barva(vede.lod.id),
            vodou: i >= 0 && vede.stav !== "nedostupna" ? i + 1 : null,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

  /** Jede jen jedna třída — pak je pořadí na vodě pořadím závodu. */
  const jednaTrida = new Set(poradi.map((v) => v.lod.kategorie)).size === 1;

  const vybranaLod =
    vStavu.find((v) => v.lod.id === vybrana && (!filtr || v.lod.kategorie === filtr)) ?? null;

  return (
    <div className={tabule ? "nacrt nacrt-na-tv" : "nacrt"}>
      <div className="nacrt-mapa">
        <div className="nacrt-platno-obal" ref={platno}>
        <svg
          viewBox={`0 0 ${SIRKA} ${VYSKA}`}
          className="nacrt-platno"
          onPointerDown={(e) => {
            tahne.current = { x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!tahne.current) return;
            const merítko = SIRKA / e.currentTarget.getBoundingClientRect().width;
            posunMapu(
              (e.clientX - tahne.current.x) * merítko,
              (e.clientY - tahne.current.y) * merítko,
            );
            tahne.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={() => (tahne.current = null)}
          onPointerLeave={() => (tahne.current = null)}
        >
          {podklad.map((d) => (
            <Dlazdice key={d.klic} cesta={d.cesta} x={d.x} y={d.y} krok={d.krok} />
          ))}
          {dlazdice.map((d) => (
            <Dlazdice key={d.klic} cesta={d.cesta} x={d.x} y={d.y} krok={d.krok} />
          ))}

          {/*
            Spojnice trati z návrháře — <b>vyladěná a ukazovat se smí</b>:
            vede po vodě, naznačuje obeplutí značky a říká, kudy se jede.
            Je to něco jiného než měřicí trasa pod ní.
          */}
          {/*
            <b>Bez cesty po vodě se trať spojí přímo.</b> Spojnice
            z návrháře se počítá na serveru nad mřížkou nádrže, a tam,
            kde ji nemáme (tabule), je přímá čára přes uzly pořád lepší
            než nic: divák aspoň vidí, kudy se jede a v jakém pořadí.
          */}
          {tratVidet && !spojnice && uzlyTrati.length > 1 && (
            <polyline
              points={uzlyTrati.map((u) => `${u.x},${u.y}`).join(" ")}
              fill="none"
              stroke="#fff"
              strokeWidth={2.5}
              strokeDasharray="9 7"
              strokeLinecap="round"
              opacity={0.85}
              style={{ filter: "drop-shadow(0 0 2px rgb(0 0 0 / 55%))" }}
            />
          )}

          {tratVidet &&
            (spojnice?.[z] ?? []).map((tah, i) => (
              <polyline
                key={i}
                points={tah
                  .map((p) => {
                    const q = naPlatno(p.sirka, p.delka);
                    return `${q.x},${q.y}`;
                  })
                  .join(" ")}
                fill="none"
                stroke="#fff"
                strokeWidth={2.5}
                strokeDasharray="9 7"
                strokeLinecap="round"
                opacity={0.9}
                style={{ filter: "drop-shadow(0 0 2px rgb(0 0 0 / 55%))" }}
              />
            ))}


          {/*
            <b>Jmenovky se nesmějí překrývat</b> (Filip, 24. 10. 2026).
            Rozmisťovat je kolem lodí by znamenalo řešit, kam uhnout, aby
            se neskryla jiná; levnější a čitelnější je nakreslit jen ty,
            na které je místo — kde by se dvě potkaly, zůstane jen první.
            Pole se v chumlu nedá popsat tak jako tak.
          */}
          {/* Ostatní lodě: celá dráha, barevně a hodně průhledně. */}
          {vStavu
            // Tab nad žebříčkem platí i na mapu (Filip, 24. 10. 2026):
            // filtrovat seznam a nechat na mapě celé pole by znamenalo
            // dívat se na dvě různé regaty vedle sebe.
            .filter((v) => !filtr || v.lod.kategorie === filtr)
            .filter((v) => v.lod.id !== vybrana && !(jenTuhle && vybrana !== null))
            .map((v) => {
              if (!v.poloha) return null;
              // Při záběru na dojezd je lodí v obraze pár a je místo na
              // jmenovky (Filip, 24. 10. 2026). V celkovém záběru by se
              // čtyřiadvacet jmen slilo v jeden chuchvalec.
              const blizko = tabule && zaber === "celo" && sJmenovkou.has(v.lod.id);
              const davno = historie.indexOf(v.lod.id);
              // Zaškrtnuté lodě vyhrávají nad vším ostatním: když si divák
              // vybral, koho sleduje, nemá mu to nic přebíjet.
              const silaStopy = zaskrtnute.size
                ? zaskrtnute.has(v.lod.id)
                  ? 0.9
                  : 0
                : rezim === "tabule"
                  ? zabery?.lode.includes(v.lod.id)
                    ? silaZaberu
                    : 0
                  : rezim === "posledni" && davno > 0
                    ? DOZNIVANI[davno]
                    : 0;
              return (
                <g
                  key={v.lod.id}
                  onClick={() => vyber(v.lod.id)}
                  style={{ cursor: "pointer" }}
                >
                  {v.stopa.length > 1 && silaStopy > 0 && (
                    <polyline
                      // Síla stopy se mění na místě, takže patří do
                      // prostředního rejstříku: ne skok, ne keyframe při
                      // připojení. `data-prechod` je ta utilita.
                      data-prechod=""
                      points={v.stopa.map((p) => `${p.x},${p.y}`).join(" ")}
                      fill="none"
                      stroke={barva(v.lod.id)}
                      strokeWidth={silaStopy > 0.5 ? 3 : 2}
                      opacity={silaStopy}
                      strokeLinejoin="round"
                    />
                  )}
                  <Lodicka
                    x={v.poloha.x}
                    y={v.poloha.y}
                    kurz={v.kurz}
                    velikost={blizko ? 15 : zaskrtnute.has(v.lod.id) ? 12 : 10}
                    barva={barva(v.lod.id)}
                    opacity={v.stav === "nedostupna" ? 0.45 : silaStopy === 0 ? 0.6 : 1}
                  />
                  {blizko && (
                    <Jmenovka x={v.poloha.x} y={v.poloha.y} text={v.lod.nazev} />
                  )}
                </g>
              );
            })}

          {vybranaLod?.poloha && (
            <g>
              <polyline
                points={vybranaLod.stopa.map((p) => `${p.x},${p.y}`).join(" ")}
                fill="none"
                stroke={barva(vybranaLod.lod.id)}
                strokeWidth={3.5}
                strokeLinejoin="round"
                style={{ filter: "drop-shadow(0 0 3px rgb(255 255 255 / 85%))" }}
              />
              <Lodicka
                x={vybranaLod.poloha.x}
                y={vybranaLod.poloha.y}
                kurz={vybranaLod.kurz}
                velikost={16}
                barva={barva(vybranaLod.lod.id)}
                opacity={1}
                silna
              />
            </g>
          )}

          {/*
            Značky až navrch, ať je přes ně nic nekreslí — a <b>tak, jak je
            kreslí návrhář</b> (Filip, 24. 10. 2026: *„i prvky z návrháře"*),
            tedy znakem bóje s barvou a tvarem, ne kolečkem. Startovní a
            cílová čára se kreslí jako čára mezi svými konci.
          */}
          {tratVidet &&
            znacky.map((m) => {
              const konce = m.konce.map((k) => ({ ...k, ...naPlatno(k.sirka, k.delka) }));
              const uzel = naPlatno(m.sirka, m.delka);
              return (
                <g
                  key={m.poradi}
                  className={tabule ? undefined : "nacrt-prvek"}
                  onClick={tabule ? undefined : () => setVybranyPrvek(m.poradi)}
                >
                  {!tabule && (
                    /* Terč na klepnutí: samotná bójka je pro prst malá. */
                    <circle cx={uzel.x} cy={uzel.y} r={16} fill="transparent" />
                  )}
                  {konce.length === 2 && (
                    <line
                      x1={konce[0].x}
                      y1={konce[0].y}
                      x2={konce[1].x}
                      y2={konce[1].y}
                      stroke="#fff"
                      strokeWidth={2}
                      opacity={0.85}
                    />
                  )}
                  {konce.map((k, i) => (
                    <ZnakBoje
                      key={i}
                      x={k.x}
                      y={k.y}
                      r={7}
                      barva={k.barva}
                      tvar={k.tvar}
                      znaceni={k.znaceni}
                      vychoziVypln={MAPA_VYPLN}
                      lem={MAPA_LEM}
                    />
                  ))}
                  <text x={uzel.x + 12} y={uzel.y + 4} className="nacrt-znacka">
                    {m.poradi}. {m.nazev}
                  </text>
                </g>
              );
            })}
        </svg>

          {/* <b>Značka souboje na mapě</b> (konzilium Režie tabule, S2,
              vrstva „značka"). Režie uměla na souboj zabrat, ale divák se
              nedozvěděl, že se dívá na souboj — CSS pro tenhle pás leželo
              v repozitáři nepoužité. Drží celý záběr, protože mizející
              cedulka by přišla dřív, než se oko přesune od žebříčku.

              Barva je `--pozor`, ne zeleň: zelená na tabuli znamená
              „hotovo, vypsáno", a souboj je přesně to, co hotové není. */}
          {tabule && zabery?.duvod === "souboj" && zabery.lode.length === 2 && (
            <div className="nacrt-swap nacrt-souboj" key={`souboj-${zabery.od}`}>
              <span className="nacrt-souboj-pozice">souboj</span>
              <span className="nacrt-souboj-lod">
                <b className="nacrt-nahoru">
                  ▲ {lode.find((l) => l.id === zabery.lode[0])?.nazev ?? ""}
                </b>
                <b className="nacrt-dolu">
                  ▼ {lode.find((l) => l.id === zabery.lode[1])?.nazev ?? ""}
                </b>
              </span>
            </div>
          )}

          <div className="nacrt-zoom">
            <button
              type="button"
              onClick={() => {
                zoomRucne.current = true;
                setZ((v) => Math.min(Z_NEJVIC, v + 1));
              }}
              disabled={z >= Z_NEJVIC}
              aria-label="přiblížit"
              title="přiblížit"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => {
                zoomRucne.current = true;
                setZ((v) => Math.max(Z_NEJMENE, v - 1));
              }}
              disabled={z <= Z_NEJMENE}
              aria-label="oddálit"
              title="oddálit"
            >
              −
            </button>
          </div>

        {/* <b>Záběr se pozná v pořadí, ne cedulí</b> (Filip, 25. 10. 2026:
            *„na vodě předělat na zvýraznění lodě třeba v ranku"*). Divák
            se tak dívá na jedno místo a vidí zároveň jméno i to, kolikátá
            ta loď je. Cedule přes mapu říkala jméno podruhé a brala místo.

            Zbytek komentáře o prohození platí dál: */}
        {/* <b>Prohození nedostane ceduli</b> (Filip, 25. 10. 2026: *„switch
            lodí bych asi nezobrazoval v popupu, stačí to, že se to animuje
            na ranku"*). Pořadí vpravo se při prohození přeskupí a to je
            vidět samo; cedule přes mapu říkala totéž podruhé — a přitom
            zrovna ona se na televizi prala o místo s hláškou pod
            hlavičkou. Záběr se kvůli souboji mění dál, jen se o tom
            nepíše.

            Zůstává popisek kolotoče: ten říká, na koho se zrovna díváme,
            což z mapy samotné poznat nejde. */}


        {vybranyPrvek !== null && !vybranaLod && (() => {
          const m = znacky.find((x) => x.poradi === vybranyPrvek);
          if (!m) return null;
          return (
            <div className="nacrt-karta">
              <div className="nacrt-karta-hlava">
                <strong>
                  {m.poradi}. {m.nazev}
                </strong>
                <span className="nacrt-kategorie">{nazevTypu(m.typ as TypPrvku)}</span>
                <button type="button" onClick={() => setVybranyPrvek(null)} aria-label="zavřít">
                  ×
                </button>
              </div>
              <dl>
                {m.strana && (
                  <div>
                    <dt>míjí se</dt>
                    <dd>{NAZVY_STRAN[m.strana]}</dd>
                  </div>
                )}
                <div>
                  <dt>{m.konce.length === 2 ? "konce" : "bóje"}</dt>
                  <dd>
                    {m.konce
                      .map(
                        (k) =>
                          [
                            k.barva && NAZVY_BAREV[k.barva],
                            k.tvar && NAZVY_TVARU[k.tvar],
                          ]
                            .filter(Boolean)
                            .join(" ") || "bez popisu",
                      )
                      .join(" · ")}
                  </dd>
                </div>
                <div>
                  <dt>poloha</dt>
                  <dd>
                    {m.sirka.toFixed(5)}, {m.delka.toFixed(5)}
                  </dd>
                </div>
              </dl>
            </div>
          );
        })()}

        {vybranaLod && (
          <div className="nacrt-karta">
            <div className="nacrt-karta-hlava">
              <strong>{vybranaLod.lod.nazev}</strong>
              <span className="nacrt-kategorie">{vybranaLod.lod.kategorie}</span>
              <button type="button" onClick={() => vyber(null)} aria-label="zavřít">
                ×
              </button>
            </div>
            <dl>
              <div>
                <dt>poloha</dt>
                <dd className={`nacrt-${vybranaLod.stav}`}>
                  {vybranaLod.stariS === null
                    ? "nehlásí se"
                    : vybranaLod.stariS < 60
                      ? `před ${vybranaLod.stariS} s`
                      : `před ${Math.round(vybranaLod.stariS / 60)} min`}
                </dd>
              </div>
              <div>
                <dt>rychlost</dt>
                <dd>
                  {vybranaLod.rychlostUzlu === null
                    ? "neznámá"
                    : `${vybranaLod.rychlostUzlu.toFixed(1)} kt`}
                </dd>
              </div>
              <div>
                <dt>kurz</dt>
                <dd>{vybranaLod.kurz === null ? "neznámý" : `${vybranaLod.kurz}°`}</dd>
              </div>
            </dl>
          </div>
        )}
        </div>

        {!tabule && (
        <div className="nacrt-ovladani">
          {zive ? null : (
          <label>
            čas {Math.floor(cas / 60)}:{String(cas % 60).padStart(2, "0")}
            <input
              type="range"
              min={0}
              max={konec}
              step={10}
              value={cas}
              onChange={(e) => setCas(Number(e.target.value))}
            />
          </label>
          )}
          {!zive && kroky && (
            <span className="mapa-kroky">
              <button type="button" onClick={() => setCas((c) => Math.max(0, c - 10))}>
                −10 s
              </button>
              <button type="button" onClick={() => setCas((c) => Math.min(konec, c + 10))}>
                +10 s
              </button>
            </span>
          )}
          {!zive && uPosuvniku}
          <label>
            stopy
            <select value={rezim} onChange={(e) => setRezim(e.target.value as typeof rezim)}>
              <option value="nic">jen zaškrtnuté</option>
              <option value="posledni">poslední tři focusy</option>
              <option value="tabule">tabule: kolotoč a souboje</option>
            </select>
          </label>
          <label className="nacrt-prepinac">
            <input
              type="checkbox"
              checked={tratVidet}
              onChange={(e) => setTratVidet(e.target.checked)}
            />
            trať z návrháře
          </label>
          {vybrana !== null && (
            <label className="nacrt-prepinac">
              <input
                type="checkbox"
                checked={jenTuhle}
                onChange={(e) => setJenTuhle(e.target.checked)}
              />
              jen tuhle stopu
            </label>
          )}
        </div>
        )}
      </div>

      <aside className={`nacrt-poradi${poradiZP ? " nacrt-se-zp" : ""}${dojezdyZapisu ? " nacrt-dojezdy" : ""}`}>
        {hlavickaPoradi}
        {dojezdyZapisu ? (
          <SeznamDojezdu dojezdy={dojezdyZapisu} />
        ) : (
        <>
        {poradiZP && vedouciTrid.length > 0 && (
          /*
            <b>Kdo vede na regatě</b> — karta z desky `Zavod-mapa`.
            Seznam na vodě je dvacet řádků a vítěz každé třídy se v něm
            ztrácí; tohle jsou tři řádky, které divák přečte z chodby.
            Čte se ze sloupce Z (vede ten, kdo má jedničku) a vedle
            stojí, kolikátý je zrovna po vodě.
          */
          <div className="nacrt-vedouci" aria-hidden="true">
            <p className="nacrt-vedouci-nadpis">
              {/* Bez předložky: „na Izolepě" by znamenalo skloňovat
                  jméno regaty, a to tabule nemá podle čeho — jména jsou
                  Izolepa, Dřevo, Ročník mistrů… Pomlčka je přečte správně
                  všechna. */}
              <span>Kdo vede{nazevZavodu ? ` — ${nazevZavodu}` : ""}</span>
              <span>vítězové tříd</span>
            </p>
            {vedouciTrid.map((v) => (
              <p className="nacrt-vedouci-radek" key={v.id}>
                <span className="nacrt-vedouci-stit">1</span>
                <span className="nacrt-tecka" style={{ background: v.barva }} />
                <span className="nacrt-vedouci-nazev">{v.nazev}</span>
                <span className="nacrt-zp-trida">{zkratkaTridy(v.kategorie)}</span>
                <span className="nacrt-vedouci-vodou">
                  {v.vodou === null ? "nehlásí" : `vodou ${v.vodou}.`}
                </span>
              </p>
            ))}
          </div>
        )}
        {/*
          Jeden nadpis místo dvou (Filip, 24. 10. 2026: *„tohle do jednoho
          nadpisu, např. Celé pole — pořadí"*). Dva řádky nad sebou říkaly
          totéž dvakrát a braly panelu dva centimetry.
        */}
        <h2>
          {tabule && !poradiZP && <ZnakTridy nazev={filtr ?? CELKEM} />}
          {/* Deska `Zavod-mapa`: panel se jmenuje podle toho, co ukazuje
              — lodě na vodě —, a vedle nese velikost pole. „Celé pole —
              pořadí" říkalo slovo pořadí podruhé, hned nad legendou. */}
          {poradiZP
            ? "Na vodě"
            : tabule
              ? `${filtr ?? "Celé pole"} — pořadí`
              : "Pomyslné pořadí"}
          {poradiZP && (
            <span className="nacrt-pocet">{pocet(poradiKZobrazeni.length, LODE)}</span>
          )}
          {ukazka && <span className="nacrt-ukazka">ukázka</span>}
        </h2>
        {poradiZP && (
          /* Legenda sloupců z desky: bez ní jsou to dvě čísla bez jména
             a divák by hádal, které je dnešek a které pohár. */
          <p className="nacrt-legenda" aria-hidden="true">
            <span>pořadí podle vody, všechny třídy</span>
            <span>
              <b>Z</b> {nazevZavodu ?? "regata"}
            </span>
            <span>
              <b>P</b> pohár
            </span>
          </p>
        )}
        {tabule ? null : (
        <div className="nacrt-taby" role="tablist" aria-label="třída lodí">
          <button
            type="button"
            role="tab"
            aria-selected={filtr === null}
            className={filtr === null ? "vybrany" : undefined}
            onClick={() => setFiltr(null)}
          >
            {/*
              Celé pole není třída, a má proto starou značku poháru —
              stejně jako v tabech výsledků (`CELKEM` v `app/tridy.tsx`).
            */}
            <ZnakTridy nazev={CELKEM} />
            vše
          </button>
          {KATEGORIE.map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={filtr === k}
              className={filtr === k ? "vybrany" : undefined}
              onClick={() => setFiltr(filtr === k ? null : k)}
            >
              <ZnakTridy nazev={k} />
              {k}
            </button>
          ))}
        </div>
        )}
        {!tabule && zaskrtnute.size > 0 && (
          <button
            type="button"
            className="nacrt-zrusit"
            onClick={() => setZaskrtnute(new Set())}
          >
            zrušit výběr ({zaskrtnute.size})
          </button>
        )}
        {rezim === "tabule" && lepik && lepikNahore !== null && (
          <span className="nacrt-lepik" style={{ top: `${lepikNahore}px` }} aria-hidden="true">
            {/* <b>„V cíli" říkala jedna obrazovka třikrát</b> — nadpisek
                karty, tenhle lepík a trvalý štítek v pořadí —, a ze tří
                jsou dvě zpráva a jedna stav (konzilium Režie tabule).
                Lepík je ta zpráva, takže říká, co se právě stalo. */}
            právě dojela
          </span>
        )}
        <ol ref={seznam}>
          {poradiKZobrazeni.map((v, i) => {
            // Pečeť nese první trojice, jen když jede jedna třída — jinak
            // je to pomyslné pořadí přes třídy a pečeť by tvrdila pořadí,
            // které se nejede (Filip, 5. 12. 2026). Tvar je tentýž jako
            // ve výsledcích, takže se oba pohledy čtou stejně.
            const pecet =
              tabule && jednaTrida && i < 3 && v.stav !== "nedostupna";
            // Animuje se vždycky jen dvojice, která se právě vyměňuje —
            // ne celý souboj po dobu focusu (Filip, 24. 10. 2026).
            const jdeNahoru = prehazuje?.nahoru === v.lod.id;
            const jdeDolu = prehazuje?.dolu === v.lod.id;
            const vSouboji = jdeNahoru || jdeDolu;
            return (
            <li
              key={v.lod.id}
              data-lod={v.lod.id}
              className={
                [
                  jdeNahoru ? "nacrt-radek-nahoru" : jdeDolu ? "nacrt-radek-dolu" : "",
                  // Vedoucí trojice se neodroluje (konzilium Režie tabule, S7).
                  tabule && i < PRIPICHNUTO ? "nacrt-pripichnuta" : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
            >
              {!tabule && (
              <input
                type="checkbox"
                aria-label={`sledovat ${v.lod.nazev}`}
                checked={zaskrtnute.has(v.lod.id)}
                style={{ accentColor: barva(v.lod.id) }}
                onChange={(e) =>
                  setZaskrtnute((p) => {
                    const dal = new Set(p);
                    if (e.target.checked) dal.add(v.lod.id);
                    else dal.delete(v.lod.id);
                    return dal;
                  })
                }
              />
              )}
              <button
                type="button"
                className={[
                  v.lod.id === vybrana ? "vybrana" : "",
                  // Kam míří záběr, to se rozsvítí tady — cedule přes
                  // mapu říkala jméno podruhé (Filip, 25. 10. 2026).
                  rezim === "tabule" && zabery?.lode.includes(v.lod.id) ? "nacrt-v-zaberu" : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined}
                // Zvýraznění nese barvu té lodi, tedy touž, jakou má její
                // stopa na mapě — řádek a stopa se tím spojí bez hledání.
                style={{ ["--barva-lodi" as string]: barva(v.lod.id) }}
                onClick={() => vyber(v.lod.id)}
              >
                <span className="nacrt-cislo">
                  {/*
                    Šipka svítí pár vteřin a zhasne, číslo se pod ní
                    rozsvítí (Filip, 24. 10. 2026). Oba leží ve stejné
                    buňce mřížky, takže se nic neposouvá.

                    <b>Oba prvky tu jsou vždycky</b> a mění se jim jen
                    třída. Restart animace přes `key` se neosvědčil: React
                    staré spany nechával v DOM, takže se v jedné buňce
                    sešly tři šipky z předchozích kroků a pod nimi číslo.
                    Animace se proto restartuje ručně, v `useLayoutEffect`
                    u přehození.
                  */}
                  <span
                    className={`nacrt-sipka-radku ${
                      vSouboji ? (jdeNahoru ? "nacrt-nahoru" : "nacrt-dolu") : "nacrt-bez-sipky"
                    }`}
                  >
                    {jdeNahoru ? "▲" : jdeDolu ? "▼" : ""}
                  </span>
                  <span
                    className={
                      [
                        vSouboji ? "nacrt-cislo-pod" : "",
                        pecet ? "nacrt-pecet" : "",
                      ]
                        .filter(Boolean)
                        .join(" ") || undefined
                    }
                    aria-label={pecet ? `${i + 1}. místo` : undefined}
                  >
                    {v.stav === "nedostupna" ? "—" : i + 1}
                  </span>
                </span>
                {/*
                  Znak třídy z `app/tridy.tsx` — tentýž, jaký nosí výsledky
                  a průběžné pořadí. Kreslí se inline, takže mu barvy dává
                  CSS podle režimu; `<img>` by v tmavém svítil.

                  <b>Před jménem</b> (Filip, 25. 10. 2026): oko pak sjíždí
                  sloupec znaků a jmen zvlášť, místo aby je přeskakovalo.
                */}
                {poradiZP ? (
                  /* Barevná tečka místo znaku třídy: třída stojí ve
                     štítku u čísel a znak by ji řekl podruhé, kdežto
                     barva spojí řádek se stopou na mapě (deska
                     `Zavod-mapa`). */
                  <span
                    className="nacrt-tecka"
                    style={{ background: barva(v.lod.id) }}
                    aria-hidden="true"
                  />
                ) : (
                <span className="nacrt-trida" title={v.lod.kategorie}>
                  <ZnakTridy nazev={v.lod.kategorie} />
                </span>
                )}
                <span className="nacrt-nazev">{v.lod.nazev}</span>
                {/*
                  Sloupce Z a P podle desky `Zavod-mapa`: kde je loď
                  dnes v regatě a kde v poháru. Panel do téhle chvíle
                  říkal jen pořadí podle vody, a to je pořadí, které se
                  nejede — divák z něj nepoznal, komu dnešek něco mění.
                */}
                {poradiZP && (
                  <span className="nacrt-zp" aria-hidden="true">
                    <span className="nacrt-zp-trida">{zkratkaTridy(v.lod.kategorie)}</span>
                    <span
                      className={`nacrt-zp-cislo${
                        (poradiZP.get(v.lod.nazev)?.z ?? 0) === 1 ? " nacrt-zp-vede" : ""
                      }`}
                    >
                      {poradiZP.get(v.lod.nazev)?.z != null ? `${poradiZP.get(v.lod.nazev)!.z}.` : "—"}
                    </span>
                    <span
                      className={`nacrt-zp-cislo${
                        (poradiZP.get(v.lod.nazev)?.p ?? 9) <= 3 ? " nacrt-zp-vede" : ""
                      }`}
                    >
                      {poradiZP.get(v.lod.nazev)?.p != null ? `${poradiZP.get(v.lod.nazev)!.p}.` : "—"}
                    </span>
                  </span>
                )}
                {/*
                  Dojetá loď to má napsané u sebe (Filip, 24. 10. 2026:
                  *„to se dá taky udělat nějakým tagem do ranku"*).
                  Samostatný widget „Právě dojeli" vedle pořadí říkal
                  totéž podruhé.
                */}
                {v.dojela && !poradiZP && <span className="nacrt-stitek-cil">v cíli</span>}
                {/* Se sloupci Z/P zbyde na stáří signálu říct jen to, co
                    jinak nikde nestojí: že loď nehlásí. „signál 3 min"
                    u každého řádku bralo místo sázce. */}
                <span className={`nacrt-stav nacrt-${v.stav}`}>
                  {poradiZP && v.stariS !== null
                    ? ""
                    : v.stariS === null
                    ? zPoloh.length === 0
                      ? ""
                      : tabule
                        ? "nehlásí"
                        : "nehlásí se"
                    : // Na tabuli slovo o signálu: „před 12 s" vedle pořadí
                      // se čte jako ztráta na vedoucího (konzilium Režie tabule).
                      `${tabule ? "signál" : "před"} ${
                        v.stav === "cerstva"
                          ? `${v.stariS} s`
                          : `${Math.round(v.stariS / 60)} min`
                      }`}
                </span>
              </button>
            </li>
            );
          })}
        </ol>
        {/* Výhrada patří pod čísla, ne nad ně (Filip, 24. 10. 2026):
            nahoře zabírala místo a strašila dřív, než bylo co číst. */}
        {/* Se sloupci Z/P stojí vysvětlení nahoře v legendě („pořadí
            podle vody") a tenhle odstavec by říkal totéž podruhé — za
            dva řádky, o které přijde seznam. */}
        {!poradiZP && (
        <p className="nacrt-vysvetlivka">
          Pořadí mezi loděmi, které hlásí polohu — ne pořadí závodu. O výsledku
          rozhoduje cíl.
        </p>
        )}
        </>
        )}
      </aside>
    </div>
  );
}

/**
 * Kolikrát zkusit dlaždici znovu, než se vzdá. Pauza se zdvojnásobuje
 * (0,5 → 8 s), takže pět pokusů pokryje i výměnu kontejneru při nasazení
 * — ta trvá přes dvacet vteřin.
 */
const POKUSU_O_DLAZDICI = 5;

/**
 * <b>Dlaždice, která se neprozradí, když se nestáhne.</b>
 *
 * Při přepnutí záběru si mapa říká o celou sadu naráz — několik desítek
 * požadavků v jedné vteřině. Když jeden z nich neprojde (výměna
 * kontejneru při nasazení, zaškrcení), prohlížeč do `<image>` nakreslí
 * svou ikonu rozbitého obrázku a **nechá ji tam napořád**: tabule na
 * televizi se sama neobnoví a nikdo u ní nestojí. Filip vyfotil
 * 26. 10. 2026 celou obrazovku pokrytou tou ikonou (*„je to
 * rozsypaný"*).
 *
 * Spadlá dlaždice proto zmizí — pod ní je hrubý podklad, takže mapa
 * zůstane celá, jen rozmazanější — a třikrát to zkusí znovu
 * s prodlužující se pauzou. Dotaz navíc nese `?pokus=`, aby se
 * nedotáhl z cache ten neúspěch.
 */
function Dlazdice({
  cesta,
  x,
  y,
  krok,
}: {
  cesta: string;
  x: number;
  y: number;
  krok: number;
}) {
  const [pokus, setPokus] = useState(0);
  const [spadla, setSpadla] = useState(false);

  useEffect(() => {
    if (!spadla || pokus >= POKUSU_O_DLAZDICI) return;
    const za = setTimeout(
      () => {
        setSpadla(false);
        setPokus((p) => p + 1);
      },
      500 * 2 ** pokus,
    );
    return () => clearTimeout(za);
  }, [spadla, pokus]);

  if (spadla) return null;
  return (
    <image
      href={pokus === 0 ? cesta : `${cesta}?pokus=${pokus}`}
      x={x}
      y={y}
      width={krok}
      height={krok}
      onError={() => setSpadla(true)}
    />
  );
}
