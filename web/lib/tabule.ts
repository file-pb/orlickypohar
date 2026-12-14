import type { KonecDne, VerejnaTrat, ZavodDetail, ZpravaRegaty } from "@/lib/api";
import type { Znacka } from "@/app/nacrt/mapa/plavba";
import { znackyZTrati } from "@/lib/znacky";
import { naMapu, type PrvekNaMape } from "@/app/mapka-trati";

/**
 * Snímek regaty pro tabuli v hospodě.
 *
 * <b>Jedna projekce pro stránku i pro obnovovací cestu.</b> Kdyby si je
 * psaly zvlášť, první načtení a obnovení by se po čase rozešly a nikdo
 * by nepoznal proč.
 */
export type Snimek = {
  /** Čas zdroje. Stáří si spočítá prohlížeč — viz `tabule/data/route.ts`. */
  kdy: string;
  /**
   * Vývěska regaty: co pořadatel vydal a co teď platí.
   *
   * <b>Jede ve snímku, ne zvlášť</b>, protože se mění během dne a tabule
   * se obnovuje právě snímkem — odklad startu, o kterém by se divák
   * dozvěděl až po obnovení stránky, je k ničemu.
   */
  zpravy: ZpravaRegaty[];
  nazev: string;
  stav: ZavodDetail["stav"];
  vysledkySkryte: boolean;
  /**
   * Pouští regata ven i nepodepsaná čísla? Tabule to musí říct nahlas —
   * předběžné pořadí, které vypadá jako hotové, je horší než žádné.
   */
  procesniDej: boolean;
  rozjizdky: {
    cislo: number;
    stav: ZavodDetail["rozjizdky"][number]["stav"];
    /**
     * Kam došel zápis: co už někdo podepsal a co je zatím návrh.
     * <c>null</c> u staršího API, které ho neposílá — <b>nedosazuje se
     * pravděpodobná hodnota</b>, tabule radši štítek nevykreslí, než aby
     * tvrdila „čerstvé z vody" o něčem, co může být potvrzené.
     */
    stavVysledku: ZavodDetail["rozjizdky"][number]["stavVysledku"] | null;
    startV: string | null;
    doSerie: boolean;
    poradi: {
      lod: string;
      kategorie: string;
      misto: number | null;
      kod: string | null;
      /**
       * Kolik vteřin po startu loď protla cíl. <b>Kvůli tomu, aby se
       * poznal čerstvý dojezd od starého</b> — tabule hlásí „V cíli" jen
       * o tom, co se právě stalo, ne o řádku, který se objevil tím, že
       * správce pustil hotovou rozjížďku ven (`lib/tabule-udalosti.ts`).
       * `null` u lodi, které se čas nezapsal (dopsaná z papíru, kód místo
       * pořadí) — pravděpodobná hodnota se nedosazuje.
       */
      cas: number | null;
    }[];
  }[];
  lode: {
    lod: string;
    kategorie: string;
    kormidelnik: string | null;
    potvrzena: boolean;
    /**
     * Kolik telefonů loď sleduje. <b>Odpověď na „trackujeme ji dobře?"</b>
     * (Filip, 26. 10. 2026), ne na „kde je" — nula znamená, že z téhle
     * lodi nepřijde nic, a to má být vidět dřív, než se odstartuje.
     */
    telefonu: number;
    /**
     * Stav baterie těch telefonů v procentech, v pořadí vydání.
     * <c>null</c> u telefonu, který ho nehlásí — starší appka pole
     * neposílá a nedosazuje se pravděpodobná hodnota.
     */
    baterie: (number | null)[];
  }[];
  /**
   * Pořadí rozdělené na panely karuselu (Filip, 15. 10. 2026: *„rozjeď ty
   * třídy lodí v karuselech, je to podle toho, kolik tříd se jede a když
   * se počítá i celkové pořadí"*).
   *
   * <b>Co je panel, rozhoduje `vyhodnoceni`, ne počet tříd v datech.</b>
   * Celkové pořadí API spočítá vždycky, i když se jede jen po třídách —
   * kdyby tabule brala za vodítko jeho přítomnost, ukazovala by pořadí,
   * které se v tomhle závodě nevyhlašuje.
   */
  tabule: {
    kategorie: string;
    lode: { lod: string; body: number; misto: number }[];
    /**
     * Kolik lodí se do panelu nevešlo. Tabule je plocha na dálku, takže
     * <b>deset řádků je strop</b> — ale divák má vědět, že tabulka
     * pokračuje. Bez toho vypadalo pole dvanácti lodí jako pole deseti
     * (průchod scénáři Izolepy, 15. 10. 2026).
     */
    dalsich: number;
  }[];
  /**
   * Tvrdý konec okna závodního dne, nebo `null`. <b>Mez, za kterou je
   * rozjížďka zapomenutá</b> — a jediná, která platí stejně na odpolední
   * regatě i na dvacetičtyřhodinovce.
   */
  oknoDo: string | null;
  /**
   * Konec závodního dne (Jedeme do přístavu), nebo `null`. Server ho vydá
   * jen platný, ale <b>tabule visí celý den</b>, takže o vypršení „pro
   * dnešek" o půlnoci rozhoduje i ona sama — `lib/konec-dne.ts`.
   */
  konecDne: KonecDne | null;
  /**
   * Stav uznání výsledků (konzilium 4. 12. 2026). Tabule z něj kreslí
   * pruh „Předběžné / Uznané výsledky" místo „Průběžné pořadí" a „N z M
   * potvrzeno". `null` = předběžné.
   */
  uznani: ZavodDetail["uznani"] | null;
  /** Věta rozhodčího k předběžným výsledkům (Z4), do pruhu. */
  poznamkaUznani: string | null;
  /**
   * Vede regata protesty? `null` = API pole neposlalo (starší verze) —
   * pravděpodobná hodnota se nedosazuje; pruh pak `!== false` čte jako
   * zapnuté, tedy beze změny proti dřívějšku (12. 12. 2026).
   */
  protestyZapnute: boolean | null;
  /**
   * Značky trati pro mapu. <b>Prázdné, dokud trať není</b> — tabule pak
   * jede po trati ukázkové plavby a napíše to u sebe.
   */
  znacky: Znacka[];
  /**
   * Měřicí trasa po vodě, podle které se počítá postup na trati.
   * <b>Nikdy se nekreslí</b> a dopisuje se až v serverové cestě
   * (`lib/trasa-mereni.ts`) — mřížka nádrže nemá co dělat v prohlížeči,
   * takže ji `snimekZavodu` samo neumí a snímek bez ní je v pořádku:
   * mapa pak měří po přímkách mezi značkami.
   */
  trasa?: { sirka: number; delka: number }[];
  /**
   * Spojnice trati z návrháře, pro každé přiblížení — <b>ta s obeplutím
   * správným bokem</b>. Na rozdíl od `trasa` se kreslit smí: měřicí
   * trasa vede značkou, tahle kolem ní.
   */
  spojnice?: Record<number, { sirka: number; delka: number }[][]>;
  /** Atributy závodu do grafiky nad obsahem. */
  zavod: {
    typ: string | null;
    poradatel: string | null;
    datum: string;
    datumKonce: string | null;
    pocetSkrtu: number;
    koeficientDoSerie: number;
    /** Kolik prvků má trať na řadě. `null`, když žádná není. */
    prvkyTrati: number | null;
  };
  /**
   * Trať, podle které se pluje. <b>Kvůli alertu o schválení</b> (Filip,
   * 15. 10. 2026) — a taky proto, že „čeká se na trať" je na tabuli
   * zpráva sama o sobě: lodě jsou na vodě a nikdo neví proč.
   *
   * `null`, dokud regata přijatou trať nemá. Bere se ta od rozjížďky,
   * která je na řadě (API, `NaRadeAsync`), takže se alert ohlásí o té
   * trati, kterou diváci zrovna sledují.
   */
  trat: {
    /** Kdy ji rozhodčí přijal. Změna = právě schválil. */
    prijatoV: string | null;
    /** Stojí se a přestavuje. */
    prestavba: boolean;
    cisloRozjizdky: number | null;
  } | null;
  /**
   * <b>Zkrácená dráha</b> (ST6-5): rozjížďka a značka, u které je od
   * zkrácení cíl. Nepovinné, aby starší snímky a ukázky zůstaly platné;
   * `null` nebo chybí, když se jede celá trať.
   */
  zkraceni?: { cisloRozjizdky: number; cil: string } | null;
  /**
   * Prvky trati na mapku (Filip, 15. 10. 2026: *„fajn by bylo tam dát
   * mapku trasy menší"*). Prázdné, když žádná trať není — mapa se pak
   * nekreslí vůbec, místo prázdného rámečku.
   */
  mapa: PrvekNaMape[];
};

/** Kolik řádků se na telku vejde, aniž by se muselo rolovat. */
/**
 * Kolik lodí se vejde do sloupce pořadí na tabuli.
 *
 * <b>Sedm, ne deset</b> (10. 12. 2026). Změřeno na 1920×1080 v prohlížeči:
 * řádek je 38 px (1,4 × --tv krát řádkování 1,25 plus odsazení) a sloupec
 * má mezi nadpisem a spodním pásem tříd 268 px, tedy sedm řádků. Při
 * deseti končila poslední loď 63 px <b>pod</b> horní hranou pásu — a za
 * pásem mizel i řádek „a další 12 lodí", tedy jediná věta, která říkala,
 * že se někdo nevešel. Tabule tím tvrdila, že pole má deset lodí.
 *
 * Nad tím je v CSS pojistka: sloupec ořezává (`overflow: hidden`) a řádek
 * „a další" drží u spodní hrany (`position: sticky`), takže na jiném
 * poměru stran se přebytek ztratí uvnitř sloupce, místo aby lezl přes pás.
 */
const NEJVIC = 7;

export function snimekZavodu(
  detail: ZavodDetail,
  /** Veřejná trať. Nepovinná: výpadek jejího čtení nesmí shodit celý snímek. */
  trat?: VerejnaTrat | null,
  /** Vývěska regaty. Nepovinná ze stejného důvodu jako trať. */
  zpravy?: ZpravaRegaty[] | null,
): Snimek {
  return {
    zpravy: zpravy ?? [],
    oknoDo: detail.oknoDo ?? null,
    konecDne: detail.konecDne ?? null,
    uznani: detail.uznani ?? null,
    poznamkaUznani: detail.poznamkaUznani ?? null,
    protestyZapnute: detail.protestyZapnute ?? null,
    znacky: znackyZTrati(trat),
    trat: trat
      ? {
          prijatoV: trat.prijatoV,
          prestavba: trat.prestavba,
          cisloRozjizdky: trat.cisloRozjizdky,
        }
      : null,
    zkraceni: zkraceniZTrati(trat),
    kdy: new Date().toISOString(),
    nazev: detail.nazev,
    stav: detail.stav,
    // Skryté výsledky se nevydávají ani sem. Tabule je veřejná plocha,
    // ne obcházka workflow.
    vysledkySkryte: detail.vysledkySkryte,
    procesniDej: detail.procesniDej ?? false,
    rozjizdky: detail.rozjizdky.map((r) => ({
      cislo: r.cislo,
      stav: r.stav,
      stavVysledku: r.stavVysledku ?? null,
      startV: r.startV,
      doSerie: r.doSerie,
      // Bez ořezu: desátým místem dojezdy nekončí a utnout je tady by
      // znamenalo, že o pozdějších lodích se nedozví ani alert, ani
      // widget „právě dojeli".
      poradi: [...r.vysledky]
        .sort((a, b) => (a.poradiVCili ?? 999) - (b.poradiVCili ?? 999))
        .map((v) => ({
          lod: v.lod,
          kategorie: v.kategorie,
          misto: v.poradiVCili ?? null,
          kod: v.kod ?? null,
          cas: v.casSekundy ?? null,
        })),
    })),
    lode: detail.lode.map((u) => ({
      lod: u.lod,
      kategorie: u.kategorie,
      kormidelnik: u.kormidelnik,
      potvrzena: u.potvrzena,
      telefonu: u.telefonu ?? 0,
      baterie: u.baterie ?? [],
    })),
    tabule: panely(detail),
    zavod: {
      typ: detail.typ,
      poradatel: detail.poradatel,
      datum: detail.datum,
      datumKonce: detail.datumKonce,
      pocetSkrtu: detail.pocetSkrtu,
      koeficientDoSerie: detail.koeficientDoSerie,
      prvkyTrati: trat ? trat.prvky.length : null,
    },
    mapa: trat ? trat.prvky.map(naMapu) : [],
  };
}

/**
 * Zkrácení z veřejné trati, jak ho ukáže tabule. Jméno značky je totéž
 * jako v pushi (`TratSprava.NazevZnacky`): jméno, u brány obě, bez
 * skloňování.
 */
export function zkraceniZTrati(
  trat?: VerejnaTrat | null,
): { cisloRozjizdky: number; cil: string } | null {
  if (!trat || trat.zkracenoUPrvkuId == null || trat.cisloRozjizdky == null) return null;
  const p = trat.prvky.find((x) => x.id === trat.zkracenoUPrvkuId);
  if (!p) return null;
  return {
    cisloRozjizdky: trat.cisloRozjizdky,
    cil: p.b ? `${p.a.nazev} – ${p.b.nazev}` : p.a.nazev,
  };
}

/** Pseudo-třída pro pořadí celého pole. Totéž jméno jako `app/tridy.tsx`. */
const CELKEM = "Celkem";

/**
 * Panely karuselu. Třídy v pořadí, v jakém je posílá API — abecedně by
 * Nad7m předběhlo Race bez důvodu, a to pořadí si drží série.
 */
function panely(detail: ZavodDetail): Snimek["tabule"] {
  const radek = (p: { lod: string; body: number }, i: number) => ({
    lod: p.lod,
    body: p.body,
    misto: i + 1,
  });

  const tridy: Snimek["tabule"] = [];
  if (detail.vyhodnoceni !== "CelePole")
    for (const p of detail.poradi) {
      let panel = tridy.find((t) => t.kategorie === p.kategorie);
      if (!panel) tridy.push((panel = { kategorie: p.kategorie, lode: [], dalsich: 0 }));
      if (panel.lode.length < NEJVIC) panel.lode.push(radek(p, panel.lode.length));
      else panel.dalsich++;
    }

  if (detail.vyhodnoceni !== "PoKategoriich") {
    const celkem = detail.poradiCelkem ?? [];
    tridy.push({
      kategorie: CELKEM,
      lode: celkem.slice(0, NEJVIC).map(radek),
      dalsich: Math.max(celkem.length - NEJVIC, 0),
    });
  }

  // Prázdný panel není co ukazovat; jeden prázdný ale zůstane, aby tabule
  // uměla říct „zatím se nejelo" místo prázdného místa. <b>Bez něj zmizel
  // celý prostřední sloupec</b> a obrazovka vypadala rozbitě: závod před
  // prvním startem nemá v pořadí nikoho, takže panelů bylo nula.
  const neprazdne = tridy.filter((t) => t.lode.length > 0);
  if (neprazdne.length > 0) return neprazdne;
  return tridy.length > 0 ? tridy.slice(0, 1) : [{ kategorie: "Pořadí", lode: [], dalsich: 0 }];
}
