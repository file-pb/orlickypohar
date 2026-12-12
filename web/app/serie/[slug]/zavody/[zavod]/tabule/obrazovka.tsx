"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { PoradiKategorie } from "@/lib/api";
import type { Snimek } from "@/lib/tabule";
import { LODE, pocet, ZAPIS } from "@/lib/tabule-slova";
import { Znak } from "@/app/logo";
import { NazevZavodu } from "@/app/tabule-nazev";
import { Teaser } from "./teaser";
import { Vysledky } from "./vysledky";
import { Karusel, type Panel } from "./karusel";
import { PoradiTrid } from "./poradi-tridy";
import { PasRozjizdek } from "./pas-rozjizdek";
import { Pauza } from "./pauza";
// Soubor se nejmenuje `start.tsx` schválně: kontrola `za-jizdy.test.ts`
// hlídá, že web nikde nesestaví adresu úkonu startu na API (velitelský
// čas řídí jen appka), a relativní import by se jí do vzoru trefil.
import { Start } from "./podoba-startu";
import { ZmenyPoharu } from "./zmeny-poharu";
import { MapaTrackeru } from "@/app/mapa-trackeru";
import type { VerejnePolohy } from "@/lib/polohy";
import { posunHodin } from "@/lib/hodiny-serveru";
import { startNaRade } from "@/lib/rozjizdky-tabule";
import { TRIDY, trida, useStopy } from "@/lib/stopy";
import { JMENA, pole } from "@/app/nacrt/mapa/plavba";
import type { ZaznamRozjizdky } from "@/lib/zaznam";

/**
 * Ukázková rozjížďka — tatáž, jakou ukazuje náčrt.
 *
 * <b>Dočasné, a tabule to u sebe píše.</b> Dokud appka neposílá polohy
 * průběžně, nemá tracker co kreslit, a bez něj se nedá posoudit, co jsme
 * navrhli (Filip, 24. 10. 2026: *„prostě tam ukaž ta data stejně, jako
 * jsi mi pomohl vyladit zadání pro tu předchozí stránku"*). Je to
 * i vlastní trať ukázky, ne trať závodu: po krátké trati o třech prvcích
 * nemá pole kde plout a režie by neměla co střídat.
 *
 * Spočítá se jednou pro celý modul: je deterministická a na každé obnově
 * dat by se jinak generovala znovu.
 */
import { ZnakTridy } from "@/app/tridy";
import { udalosti, type Udalost } from "@/lib/tabule-udalosti";
import { body } from "@/app/body";

/**
 * Tabule, která se obnovuje sama a přežije výpadek.
 *
 * <b>Drží poslední dobrý snímek</b> (plán, *Tabule do hospody*): visí na
 * telce, kterou nikdo neobsluhuje, takže „nedaří se načíst" by znamenalo
 * prázdnou obrazovku až do rána. Když obnovení selže, zůstane to, co
 * bylo, a jen se u toho napíše, jak je to staré.
 *
 * <b>Stáří počítá prohlížeč</b>, ne server. Mikrocache před webem drží
 * odpověď deset vteřin, takže serverem vypsané „před 8 s" by v ní zmrzlo
 * a lhalo o deset vteřin plus dobu vykreslení.
 */
/**
 * Jak často si obrazovka říká o nový snímek.
 *
 * <b>Pět vteřin, ne dvacet</b> (Filip, 20. 10. 2026: *„ten modal po dojetí
 * lodě… by měl přijít ihned po projetí cílem"*). Dvacet vteřin plus
 * minutová cache v `nactiZavod` znamenalo, že dojezd se ohlásil se
 * zpožděním, které vypadalo náhodně. Cache je pryč a tohle je zbytek:
 * mezi klepnutím v cíli a kartou na tabuli má být vteřin pár, ne půl
 * minuty.
 *
 * Dotazů na API to nepřidá: mikrocache před webem drží odpověď deset
 * vteřin pro všechny, takže se stejně ptá nanejvýš jednou za deset.
 */
const OBNOVA_MS = 5_000;

export function Obrazovka({
  serie,
  zavod,
  prvni,
  poradiSerie,
  serieNazev,
}: {
  serie: string;
  zavod: string;
  prvni: Snimek;
  /** Průběžné pořadí celé série. Pásy ho vezou, dokud neběží mapa. */
  poradiSerie?: PoradiKategorie[] | null;
  /** Jak se jmenuje série — nadpis nad pásy, aby se pořadí nepletla. */
  serieNazev?: string | null;
}) {
  const [snimek, setSnimek] = useState(prvni);
  /**
   * Pořadí poháru. <b>Stav, ne jen prop</b>: prop je to, co bylo při
   * otevření stránky, a tabule stránku celý den znovu nenačte. Obnovovací
   * cesta ho veze s každým snímkem (`tabule/data`), takže po dojeté
   * zastávce se pásy přepočítají samy. Starší odpověď pole nemá — pak se
   * drží to, co visí, místo aby pořadí zmizelo.
   */
  const [poradi, setPoradi] = useState<PoradiKategorie[] | null>(poradiSerie ?? null);
  /**
   * Čím karusel točí. <b>Dokud tahle regata nemá odjeto, pořadím série</b>
   * — prázdné panely „zatím se nejelo" zabírají tutéž plochu a neřeknou
   * nic. Jakmile přijde první výsledek, přepne se na regatu: ta je teď
   * ta zajímavější.
   */
  /**
   * Pořadí série jako řádky pro běžící pásy — <b>tytéž pásy, jaké jedou
   * při rozjížďkách</b> (Filip, 26. 10. 2026: *„ten spodní carousel bych
   * udělal podobný jako máme teď na tabuli, to bych neměnil"*). Mění se
   * jen to, co stojí za jménem: v sérii body, na vodě stáří polohy.
   */
  const serieRadky = useMemo(() => {
    if (!poradi?.length) return [];
    return poradi
      .filter((k) => k.kategorie !== "Celkem")
      .flatMap((k, ki) =>
        [...k.lode]
          .sort((a, b) => a.poradiPoSkrtu - b.poradiPoSkrtu)
          .map((l, i) => ({
            id: ki * 1000 + i,
            nazev: l.lod,
            kategorie: k.kategorie,
            stariS: null,
            dojela: false,
            popisek: `${body(l.bodyPoSkrtu)} b`,
          })),
      );
  }, [poradi]);

  /**
   * Kde loď stojí <b>dnes v regatě</b> (Z) a <b>v poháru</b> (P) — pro
   * sloupce v seznamu na vodě. Klíčem je jméno lodi: snímek i pořadí
   * série vydávají lodě jménem, tracker má vlastní id a nic je nespojí
   * jinak.
   *
   * <b>Pořadí uvnitř třídy</b> v obou sloupcích, protože v obou se
   * boduje po kategoriích; číslo přes celé pole by nic neznamenalo.
   */
  const poradiZP = useMemo(() => {
    const m = new Map<string, { z: number | null; p: number | null }>();
    for (const panel of snimek.tabule ?? []) {
      if (panel.kategorie === "Celkem") continue;
      for (const l of panel.lode) m.set(l.lod, { z: l.misto ?? null, p: null });
    }
    for (const k of poradi ?? []) {
      if (k.kategorie === "Celkem") continue;
      for (const l of k.lode) {
        const stav = m.get(l.lod) ?? { z: null, p: null };
        m.set(l.lod, { ...stav, p: l.poradiPoSkrtu ?? null });
      }
    }
    return m.size > 0 ? m : undefined;
  }, [snimek.tabule, poradi]);
  const [ted, setTed] = useState(() => Date.now());
  /**
   * Živé polohy, když je regata pouští ven. Dokud nechodí, je na místě
   * mapy teaser se startovní listinou.
   */
  const [polohy, setPolohy] = useState<VerejnePolohy | null>(null);
  /** Okamžik, od kterého mapa počítá čas. První došlá dávka ho určí. */
  const [odkdy, setOdkdy] = useState<number | null>(null);
  /**
   * O kolik jdou hodiny serveru napřed proti prohlížeči — stáří poloh se
   * počítá od hodin. Smí jen růst, protože odpověď může být ze staré
   * mikrocache (`lib/hodiny-serveru.ts`).
   */
  const [posun, setPosun] = useState<number | null>(null);
  /**
   * Fronta alertů doprostřed obrazovky. <b>Fronta, ne jeden</b>: v cíli
   * dojede několik lodí během jednoho obnovení, a překrýt je navzájem by
   * znamenalo, že se dvě z nich na televizi vůbec neobjeví.
   */
  const [fronta, setFronta] = useState<Udalost[]>([]);
  /**
   * Snímek, proti kterému se porovnává. <b>Ref, ne stav</b>: čte se
   * uvnitř obnovovací smyčky, která se nesmí restartovat pokaždé, když
   * dorazí nová data.
   */
  const posledni = useRef(prvni);

  useEffect(() => {
    const adresa = `/serie/${encodeURIComponent(serie)}/zavody/${encodeURIComponent(zavod)}/tabule/data`;

    const nacti = async () => {
      try {
        const odpoved = await fetch(adresa, { cache: "no-store" });
        if (odpoved.ok) {
          const novy = (await odpoved.json()) as Snimek & {
            poradiSerie?: PoradiKategorie[] | null;
          };
          // Snímek ze starší verze webu se zahodí. Mikrokeš před webem
          // drží odpověď deset vteřin, takže při nasazení může do nového
          // prohlížeče dorazit tělo bez polí, která komponenta čeká —
          // a tabule by spadla místo toho, aby počkala na další obnovu.
          if (!Array.isArray(novy?.tabule) || !novy?.zavod) return;

          // Alerty se počítají proti snímku, který právě visí na
          // obrazovce — ne proti tomu, co bylo při načtení stránky.
          //
          // <b>Mimo updater `setSnimek`.</b> Dokud se počítaly uvnitř něj,
          // volalo se v updateru `setFronta` — vedlejší efekt ve stavové
          // funkci. React updater spouští i víckrát, takže se každá
          // událost zařadila dvakrát. Druhá kopie měla tentýž klíč, React
          // element recykloval, animace se nespustila znovu a karta
          // zůstala v DOM neviditelná — a protože fronta se nehnula,
          // nevyjel od té chvíle **žádný další alert**. Změřeno 15. 10.
          // 2026: hlava fronty stála 37 s, zatímco tabule běžela dál.
          const nove = udalosti(posledni.current, novy);
          posledni.current = novy;
          setSnimek(novy);
          // Pole chybí u staršího webu za mikrokeší; pak se nepřepisuje.
          if (Array.isArray(novy.poradiSerie)) setPoradi(novy.poradiSerie);
          if (nove.length > 0)
            setFronta((f) => [...f, ...nove.filter((u) => !f.some((x) => x.klic === u.klic))]);
        }
        // Neúspěch se schválně nikam nepíše: tabule drží, co má.
      } catch {
        // Totéž u spadlé sítě.
      }
    };

    const adresaPoloh = `/serie/${encodeURIComponent(serie)}/zavody/${encodeURIComponent(zavod)}/tabule/polohy`;

    // Polohy se tahají vedle snímku: mají vlastní cache na API a jiný
    // důvod existence, takže výpadek jednoho nesmí shodit druhé.
    const nactiPolohy = async () => {
      try {
        const odpoved = await fetch(adresaPoloh, { cache: "no-store" });
        if (!odpoved.ok) return;
        const nove = (await odpoved.json()) as VerejnePolohy;
        if (!Array.isArray(nove?.lode)) return;
        setPolohy(nove);
        setOdkdy((o) => o ?? Date.parse(nove.ted));
        setPosun((p) => posunHodin(p, Date.parse(nove.ted), Date.now()));
      } catch {
        // Tabule drží, co má.
      }
    };

    const obnova = setInterval(nacti, OBNOVA_MS);
    const obnovaPoloh = setInterval(() => void nactiPolohy(), OBNOVA_MS);
    void nactiPolohy();
    // Vteřinový tik jen kvůli stáří; data se tahají dvacetkrát méně často.
    const tik = setInterval(() => setTed(Date.now()), 1000);
    return () => {
      clearInterval(obnova);
      clearInterval(obnovaPoloh);
      clearInterval(tik);
    };
  }, [serie, zavod]);

  /**
   * <b>Vysílá se, když někdo hlásí čerstvou polohu</b> — ne když to tvrdí
   * příznak od serveru (konzilium Režie tabule, S1).
   *
   * `vysila` zhasne v okamžiku, kdy se zavře okno rozjížďky
   * (`PolohySprava.cs`), takže tabule přepnula podobu dřív, než poslední
   * loď dojela. Appka řeší tutéž otázku ze stáří poloh a odolněji:
   * `s.lode.filter((l) => l.stav === 'Cerstva')`
   * (`app/src/app/serie/[slug]/zavody/[zavod]/index.tsx`, *„loď, která se
   * ozvala naposledy před deseti minutami, nevysílá"*). Tabule si ten
   * mechanismus bere.
   *
   * <b>Zúžit, ne rozšířit.</b> Mimo běžící rozjížďku API polohy nevydává
   * vůbec — ořez zezadu se dopředu udělat nedá —, takže stáří umí jen
   * říct „tyhle už nejsou živé", ne vykouzlit polohy, které nepřišly.
   */
  const vysila = polohy?.vysila === true && polohy.lode.some((l) => l.stav === "Cerstva");
  const zivePolohy = useStopy(vysila ? polohy.lode : null, odkdy);
  /**
   * Skutečné lodě se smějí kreslit jen nad skutečnou tratí. Ukázka má
   * vlastní, delší trať — po krátké trati o třech prvcích nemá vymyšlené
   * pole kde plout —, takže bez trati regaty se živé polohy neukazují.
   */
  const trat = snimek.znacky?.length >= 2 ? snimek.znacky : null;
  const skutecne = trat ? zivePolohy : [];

  /**
   * <b>Demo režim</b> (Filip, 26. 10. 2026: *„vpravo dole mít možnost
   * přepnout ji na demo mód, který nám umožní zobrazit si všechny její
   * režimy na simulovaných datech"*). Tabule visí v hospodě a čeká na
   * regatu; aby šlo ukázat, co umí, musí jít její režimy vyvolat ručně.
   *
   * <b>Simulovaná data se nikdy nevydávají za skutečná.</b> Dokud demo
   * běží, je přes obrazovku pruh, který to říká — je to tentýž důvod,
   * proč z ostré tabule zmizely ukázkové plavby.
   */
  /**
   * <b>Demo nabízí o jednu položku víc, než je podob.</b> Pauza má dvě
   * tváře — smyčku pořadí se záznamem a ticho s časem dalšího startu —
   * a v provozu mezi nimi rozhoduje vyčerpaná kadence, což se na tabuli
   * v hospodě nedá vyvolat. `pauza-ticho` je proto volba dema, ne podoba.
   */
  const [demoVolba, setDemoVolba] = useState<null | VolbaDema>(null);
  /**
   * <b>Ukázka tabule jednou adresou</b> (Filip, 12. 12. 2026: *„tak jako
   * u apky je ukázka, mohli bychom udělat i u webu možnost ukázky
   * (tabule na telku)"*). `/ukazka` pustí demo samo a prochází jeho
   * podoby dokola, takže se tabule dá ukázat na telce bez regaty
   * a bez klepání v nabídce. Pruh „simulovaná data" běží dál — ukázka
   * se za provoz nevydává.
   */
  const ukazkaBezi = useSearchParams().get("ukazka") === "1";
  useEffect(() => {
    if (!ukazkaBezi) return;
    setDemoVolba(PRUCHOD_UKAZKY[0]!);
    let i = 0;
    const kdy = setInterval(() => {
      i = (i + 1) % PRUCHOD_UKAZKY.length;
      setDemoVolba(PRUCHOD_UKAZKY[i]!);
    }, UKAZKA_PODOBA_MS);
    return () => clearInterval(kdy);
  }, [ukazkaBezi]);
  const demo: Rezim | null =
    demoVolba === "pauza-ticho"
      ? "pauza"
      : demoVolba === "konec-zmeny" || demoVolba === "jede-bez-poloh"
        ? demoVolba === "jede-bez-poloh"
          ? "pauza"
          : "konec"
        : demoVolba;
  const kebab = useRef<HTMLDetailsElement>(null);
  const kebabZhasne = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zavriKebab = useCallback(() => {
    if (kebab.current) kebab.current.open = false;
  }, []);
  const zvolDemo = useCallback(
    (volba: VolbaDema | null) => {
      setDemoVolba(volba);
      zavriKebab();
    },
    [zavriKebab],
  );
  /** Otevřené menu na tabuli nikdo nezavře, tak se zavře samo. */
  const hlidejKebab = useCallback(() => {
    if (kebabZhasne.current) clearTimeout(kebabZhasne.current);
    if (kebab.current?.open) kebabZhasne.current = setTimeout(zavriKebab, KEBAB_ZHASNE_MS);
  }, [zavriKebab]);
  /**
   * <b>Demo jede po trati té regaty a s jejími loděmi</b> (Filip,
   * 26. 10. 2026: *„vezmi si do simulace třeba trasu jarního větru"*) —
   * jinak by ukazovalo cizí závod a na otázku „jak to bude vypadat u nás"
   * by neodpovědělo.
   *
   * Vlastní trať si bere, jen když ta regatina nestačí: po trati
   * o jednom prvku nemá vymyšlené pole kde plout.
   */
  const ukazka = useMemo(
    () =>
      demo
        ? pole(
            // <b>Aspoň osmnáct lodí</b> (Filip, 26. 10. 2026: *„do
            // simulace dej víc lodí"*). Regata se šesti přihlášenými
            // ukázala šest teček a režie neměla co porovnávat; zbytek
            // pole si ukázka doplní vlastními jmény.
            Math.max(18, Math.min(snimek.lode.length || 24, 30)),
            trat ?? undefined,
            snimek.lode.length > 0 ? snimek.lode.map((l) => l.lod) : undefined,
            // Po čem se jede: cesta po vodě ze serveru, když je k té
            // trati. Bez ní si ukázka pomůže přímkami — na vymyšlené
            // trati v otevřené vodě to stačí.
            snimek.trasa,
          )
        : null,
    [demo, trat, snimek.lode],
  );
  const zive = demo === "mapa" && ukazka ? ukazka.lode : demo ? [] : skutecne;

  /**
   * <b>Co tabule zrovna ukazuje.</b> Rozhoduje se na jednom místě, aby
   * se podoby nedaly zapnout dvě naráz — a aby šlo kteroukoli vyvolat
   * v demu (Filip, 26. 10. 2026). Pořadí podmínek je pořadí dne:
   * lodě na vodě přebijí všechno, pak rozhoduje, jestli je po regatě,
   * jestli se už jelo, a nakonec zbyde startovní listina.
   */
  /**
   * <b>Třídy, které demo ukáže</b> (Filip, 26. 10. 2026: *„simulovaná data
   * postav i pro ostatní kategorie, je tam jen jedna… potřebuji, aby si
   * lidi udělali představu, jak to bude vypadat v reálu"*). Regata, kam
   * se zatím přihlásily dvě lodě jedné třídy, by jinak celé demo ukázala
   * jednotřídní — a přesně to se stalo na jarním větru.
   *
   * Doplňuje se, jen když je známá nejvýš jedna: tam, kde se jede víc
   * tříd, si demo nemá co vymýšlet.
   */
  const demoTridy = useMemo(() => {
    const z = new Set<string>();
    for (const k of poradi ?? []) if (k.kategorie !== "Celkem") z.add(k.kategorie);
    for (const l of snimek.lode) z.add(l.kategorie);
    // Prázdný panel nese náhradní nadpis („Pořadí"), ne jméno třídy —
    // bez téhle podmínky z něj demo udělalo kategorii a dopsalo do ní lodě.
    for (const t of snimek.tabule) {
      if (t.kategorie !== "Celkem" && t.lode.length > 0) z.add(t.kategorie);
    }
    if (z.size < 2) for (const t of TRIDY) z.add(t);
    return [...z];
  }, [poradi, snimek.lode, snimek.tabule]);

  /** Poslední dojetá rozjížďka — ta, jejíž záznam má smysl přehrávat. */
  const posledniDojeta = useMemo(
    () =>
      [...snimek.rozjizdky]
        .filter((r) => r.stav === "Dokoncena")
        .sort((a, b) => a.cislo - b.cislo)
        .at(-1)?.cislo ?? null,
    [snimek.rozjizdky],
  );

  /**
   * Rozjížďka, která <b>zrovna běží</b>. Tabule se na ni dřív neptala
   * ani jednou (konzilium Režie tabule, S1): o podobě rozhodovalo
   * `zive.length > 0`, tedy *hlásí telefony*. Průběžné odesílání poloh
   * ale zatím není, takže po celý den jedné regaty visel na televizi
   * nadpis „Průběžné pořadí" s čísly z rozjížďky, která skončila,
   * zatímco se jela další. Podoba `mapa` v ročníku 2026 nenastala
   * ani jednou.
   */
  const bezici = useMemo(
    () => snimek.rozjizdky.find((r) => r.stav === "Probiha")?.cislo ?? null,
    [snimek.rozjizdky],
  );
  const jsouOdjete = useMemo(
    () => snimek.rozjizdky.some((r) => r.stav === "Dokoncena"),
    [snimek.rozjizdky],
  );

  /**
   * Podoba ze stavu dne. <b>Běžící rozjížďka přebíjí konec dne</b>:
   * zastávka umí být `Odjety` a přitom se ještě jede (opravná, dojetí
   * po uzavření), a podoba „po regatě" by o tom mlčela.
   *
   * Polohy jsou <b>náplň</b> podoby „jede se", ne její spoušť: jsou-li,
   * kreslí se mapa; nejsou-li, ukáže se pořadí předchozí rozjížďky —
   * ale s větou o té běžící, ne jako průběžné pořadí dne.
   */
  /**
   * Kolikrát se záznam téhle rozjížďky přehrál celý. Stojí tady, protože
   * o podobě rozhoduje spolu se stavem dne: vyčerpaná kadence je pauza.
   */
  const [prehrano, setPrehrano] = useState(0);

  /**
   * <b>Startovní procedura přebíjí i mapu</b> (deska `Main`, S4).
   * V těch pěti minutách jsou lodě na vodě a hlásí polohu, takže by
   * podoba `mapa` vyhrála a odpočet by zůstal panýlkem v rohu — jenže
   * dokud se nestartovalo, není na mapě co sledovat: pole se motá kolem
   * startovní čáry a jediná otázka v sále zní „za jak dlouho".
   */
  const vProcedure = startNaRade(snimek, ted) !== null;

  const rezimZeStavu: Rezim = vProcedure
    ? "start"
    : zive.length > 0
      ? "mapa"
      : bezici !== null
        ? jsouOdjete
          ? "pauza"
          : "listina"
        : snimek.stav === "Odjety" && jsouOdjete
          ? "konec"
          : jsouOdjete
            ? "pauza"
            : "listina";

  /**
   * <b>Podoba se drží minutu a půl</b> (`PODOBA_DRZI_S`). Vstup se mění
   * po pěti vteřinách a jedna loď, která se na chvíli odmlčí, by jinak
   * přehodila celou obrazovku z mapy na tabulku a zpátky.
   *
   * Hystereze sama <b>nic neopravuje</b> — nad špatným vstupem jen podrží
   * špatnou podobu déle —, proto stojí až za opravou vstupu, ne místo ní.
   * Demo ji obchází: tam přepíná člověk a čeká odpověď hned.
   */
  const [rezimDrzeny, setRezimDrzeny] = useState<Rezim>(rezimZeStavu);
  const podobaOd = useRef(0);
  useEffect(() => {
    if (rezimZeStavu === rezimDrzeny) return;
    const prepni = () => {
      podobaOd.current = Date.now();
      setRezimDrzeny(rezimZeStavu);
    };
    // <b>Start hysterezi nepodléhá</b>, ani do ní, ani z ní. Procedura
    // trvá pět minut a rozhoduje o ní hodina, ne hlásící se lodě — nemá
    // tedy čím blikat a zdržení o minutu a půl by ukrojilo třetinu
    // odpočtu. Stejně tak po výstřelu: držet „do startu 0:00" minutu
    // a půl nad rozjetým polem by byla lež.
    if (rezimZeStavu === "start" || rezimDrzeny === "start") {
      prepni();
      return;
    }
    const zbyva = PODOBA_DRZI_S * 1000 - (Date.now() - podobaOd.current);
    if (zbyva <= 0) {
      prepni();
      return;
    }
    const casovac = setTimeout(prepni, zbyva);
    return () => clearTimeout(casovac);
  }, [rezimZeStavu, rezimDrzeny]);

  const rezim: Rezim = demo ?? rezimDrzeny;
  /**
   * Pauza ztichne, až se vyčerpá kadence záznamu (konzilium, S9): dokud
   * je co přehrávat, střídá se pořadí se záznamem; pak nastoupí čas
   * dalšího startu a pohár.
   */
  const ticho =
    rezim === "pauza" && (demoVolba === "pauza-ticho" || (!demo && prehrano >= PREHRANI_NEZ_PAUZA));
  /**
   * Po dojetí regaty totéž o krok dál: když se dokouká záznam, přijde
   * shrnutí poháru (konzilium, S6). Dnešní dojezd se do roku nepřeloží
   * sám a tohle je jediná chvíle dne, kdy na to je na obrazovce místo.
   */
  const shrnuti =
    rezim === "konec" &&
    (demoVolba === "konec-zmeny" || (!demo && prehrano >= PREHRANI_NEZ_PAUZA));
  /**
   * <b>Záznam poslední dojeté rozjížďky.</b> Stahuje se jednou, až když je
   * co přehrávat — je o dva řády větší než snímek, takže do něj nepatří.
   * `vydava: false` je odpověď, kterou tabule poslechne: rozhodčí přenos
   * ven nepustil, nebo z rozjížďky nic nepřišlo.
   */
  const [zaznam, setZaznam] = useState<ZaznamRozjizdky | null>(null);

  /**
   * Stáhne záznam, až když je co přehrávat. <b>Výpadek poslední dobrý
   * záznam nemaže</b> — tabule ho přehrává dál a nikdo u ní nestojí, aby
   * ji obnovil.
   */
  useEffect(() => {
    if (demo) return;
    if (rezim !== "pauza" && rezim !== "konec") return;
    if (posledniDojeta === null) return;

    let platne = true;
    const adresa =
      `/serie/${encodeURIComponent(serie)}/zavody/${encodeURIComponent(zavod)}` +
      `/tabule/zaznam/${posledniDojeta}`;
    fetch(adresa, { cache: "no-store" })
      .then((o) => (o.ok ? (o.json() as Promise<ZaznamRozjizdky>) : null))
      .then((z) => {
        if (platne && z) setZaznam(z);
      })
      .catch(() => {});
    return () => {
      platne = false;
    };
  }, [demo, rezim, posledniDojeta, serie, zavod]);

  /**
   * Záznam přepočtený na plavby, jak je kreslí mapa. Je to týž tvar, jaký
   * jede po trati při rozjížďce — mapa o záznamu nemusí vědět nic, jen
   * dostane jiný čas (`prehravkaMs`).
   *
   * V demu se přehrává ukázková plavba: na tabuli, kde se zrovna nejelo,
   * by se jinak zrychlené review nedalo ukázat vůbec.
   */
  const prehravka = useMemo(() => {
    if (demo) return ukazka?.lode ?? null;
    if (!zaznam?.vydava || zaznam.lode.length === 0 || !zaznam.od) return null;

    const od = Date.parse(zaznam.od);
    if (!Number.isFinite(od)) return null;

    return zaznam.lode.map((l, i) => ({
      id: l.lodId || -(i + 1),
      nazev: l.nazev,
      kategorie: trida(l.kategorie),
      body: l.body.map((b) => ({
        sirka: b.sirka,
        delka: b.delka,
        cas: Math.max(0, (Date.parse(b.cas) - od) / 1000),
      })),
      // Záznam je hotový, žádná díra na konci: všechno, co přišlo, přišlo.
      dosloDo: l.body.length,
    }));
  }, [demo, ukazka, zaznam]);

  /**
   * <b>Dlouho seznam, krátce přehrávka</b> (Filip, 26. 10. 2026). Střídání
   * běží jen tam, kde je co střídat.
   *
   * <b>Ale začíná záznamem, ne seznamem</b> (konzilium Režie tabule, S9).
   * Záznam dřív přišel až po 75 s pořadí, tedy ve chvíli, kdy divák zná
   * výsledek a záznam nemá co stavět. Minuta po dojetí je přitom nejhorší
   * v celém dni a záznam je jediné, co v ní jde poctivě ukázat: rozjížďka
   * je `Dokoncena`, výsledek teprve `Navrzeno`.
   */
  /**
   * Dojezdy poslední dojeté rozjížďky pro panel u záznamu (deska
   * `Po-dojeti`). Bez zapsaného pořadí se nevyrábí nic: prázdný seznam
   * by vypadal jako „nikdo nedojel".
   */
  const dojezdyPosledni = useMemo(() => {
    if (posledniDojeta === null) return null;
    const r = snimek.rozjizdky.find((x) => x.cislo === posledniDojeta);
    const zapsane = (r?.poradi ?? []).filter((p) => p.misto !== null);
    if (zapsane.length === 0) return null;
    return [...zapsane]
      .sort((a, b) => (a.misto ?? 999) - (b.misto ?? 999))
      .map((p) => ({ misto: p.misto, lod: p.lod, kategorie: p.kategorie, cas: p.cas }));
  }, [posledniDojeta, snimek.rozjizdky]);

  /**
   * <b>Mapa se čas od času prostřídá s deskou</b> (Filip, 12. 12. 2026:
   * *„klidně ji můžeš čas od času prostřídat s deskou i když polohy
   * znát budeš, jako v televizi"*). Mapa se souboji zůstává tím
   * hlavním — proto drží {MAPA_MS / 1000} s a deska jen
   * {DESKA_MS / 1000} s. V televizi je to totéž: záběr na pole a mezi
   * tím na chvíli tabulka, aby divák věděl, o co se hraje.
   */
  const [ukazujeDesku, setUkazujeDesku] = useState(false);
  const lzeStridat = rezim === "mapa" && jsouOdjete;
  useEffect(() => {
    if (!lzeStridat) {
      setUkazujeDesku(false);
      return;
    }
    const kdy = setTimeout(
      () => setUkazujeDesku((v) => !v),
      ukazujeDesku ? DESKA_MS : MAPA_MS,
    );
    return () => clearTimeout(kdy);
  }, [lzeStridat, ukazujeDesku]);

  /** Jak dlouho se jede běžící rozjížďka (deska `Rank`). */
  const jedeSe = useMemo(() => {
    const r = snimek.rozjizdky.find((x) => x.stav === "Probiha");
    if (!r?.startV) return null;
    const od = Date.parse(r.startV);
    if (!Number.isFinite(od)) return null;
    const vteriny = Math.floor((ted - od) / 1000);
    if (vteriny < 0) return null;
    return `${Math.floor(vteriny / 60)}:${String(vteriny % 60).padStart(2, "0")}`;
  }, [snimek.rozjizdky, ted]);

  const [ukazujeZaznam, setUkazujeZaznam] = useState(false);
  const lzePrehrat =
    (rezim === "pauza" || rezim === "konec") &&
    !ticho &&
    !shrnuti &&
    (prehravka?.length ?? 0) > 0;

  // Nová dojetá rozjížďka = nový záznam: počítadlo od nuly a hned ho pusť.
  useEffect(() => {
    setPrehrano(0);
    setUkazujeZaznam(false);
  }, [posledniDojeta]);

  useEffect(() => {
    if (!lzePrehrat) {
      setUkazujeZaznam(false);
      return;
    }
    // Vyčerpaná kadence: dál se nestřídá, podobu přebírá `pauza`.
    if (prehrano >= PREHRANI_NEZ_PAUZA && !ukazujeZaznam) return;
    const kdy = setTimeout(
      () => {
        if (ukazujeZaznam) setPrehrano((p) => p + 1);
        setUkazujeZaznam((v) => !v);
      },
      ukazujeZaznam
        ? PREHRAVKA_MS
        : // <b>Kadence ubývá, nedrží se</b> (S9): první záznam hned,
          // další po 75 s pořadí, pak po 150 s, pak po 300 s. Pauza umí
          // být hodinu a půl a sedmdesát stejných smyček z ní nedělá
          // vysílání, jen opakování.
          prehrano === 0
          ? ZAZNAM_HNED_MS
          : SEZNAM_MS * 2 ** (prehrano - 1),
    );
    return () => clearTimeout(kdy);
  }, [lzePrehrat, ukazujeZaznam, prehrano]);

  /** Snímek, jak ho vidí demo — počítá se jednou pro celou obrazovku. */
  const snimekDemo = useMemo(
    () => (demo ? sDemoDaty(snimek, rezim, demoTridy, demoVolba) : snimek),
    [demo, snimek, rezim, demoTridy, demoVolba],
  );

  /**
   * <b>I běžící pruhy dole jedou v demu na simulovaných datech</b>
   * (Filip, 26. 10. 2026: *„na demodatech u tabule simuluj i ta data
   * dole, to celkové pořadí v poháru, ty běžící řádky"*). Série po
   * jednom odjetém závodě má v pruhu pár jmen, takže se nedá posoudit,
   * jak se bude chovat plný pohár.
   */
  const radkyDole = useMemo(() => {
    if (!demo) return serieRadky;
    const uz = new Set(serieRadky.map((r) => r.nazev));
    const vsechny = [
      ...serieRadky.map((r) => ({ ...r, body: Number.parseInt(r.popisek ?? "", 10) || 0 })),
      ...snimekDemo.lode
        .filter((l) => !uz.has(l.lod))
        .map((l, i) => ({
          id: 900_000 + i,
          nazev: l.lod,
          kategorie: l.kategorie,
          stariS: null,
          dojela: false,
          popisek: "",
          // Pevné rozdělení bodů: táž tabulka při každém překreslení.
          body: 4 + ((i * 13) % 57),
        })),
    ];
    const tridy = [...new Set(vsechny.map((r) => r.kategorie))];
    return tridy.flatMap((trida) =>
      vsechny
        .filter((r) => r.kategorie === trida)
        .sort((a, b) => a.body - b.body)
        .map(({ body, ...r }) => ({ ...r, popisek: `${body} b` })),
    );
  }, [demo, serieRadky, snimekDemo]);


  const stari = Math.max(0, Math.round((ted - Date.parse(snimek.kdy)) / 1000));

  /**
   * Události z trackeru do téže fronty jako ty ze zápisu — karta
   * doprostřed obrazovky je jedna a nemá se o co přetahovat (Filip,
   * 24. 10. 2026: *„začni tam zobrazovat ty modaly animované, např. po
   * dojetí nebo swap pořadí"*). Duplicitu hlídá klíč, stejně jako
   * u dojezdů ze zápisu.
   */
  const [poradiLodi, setPoradiLodi] = useState<
    { id: number; nazev: string; kategorie: string; stariS: number | null; dojela: boolean }[]
  >([]);

  /**
   * Zařazení karty do fronty (konzilium Režie tabule, S5).
   *
   * <b>Výstraha a zpráva z vývěsky jdou na začátek.</b> Fronta dojezdů
   * umí být dlouhá přes minutu a zpráva „lodě zůstávají na břehu" za ní
   * dorazí, až bude k ničemu.
   *
   * <b>Nejvýš tři dojezdy vedle sebe.</b> Dvanáct dojezdů za sebou je
   * 54 s karet zrovna v minutě, kdy je mapa nejdůležitější — a fanoušek
   * to postavil nad svůj vlastní nález: *„zrovna v té minutě chci vidět,
   * kdo vyhrává, a dívám se přes šedou."* Zbytek pole řekne souhrnná
   * karta `venku` („5 lodí v cíli"), která existuje tak jako tak.
   */
  const zarad = useCallback((u: Udalost) => {
    setFronta((f) => {
      if (f.some((x) => x.klic === u.klic)) return f;
      if (u.druh === "vystraha" || u.druh === "zprava") return [u, ...f];
      if (u.druh === "dojezd" && f.filter((x) => x.druh === "dojezd").length >= DOJEZDU_NEJVIC)
        return f;
      return [...f, u];
    });
  }, []);

  /**
   * Kolik z mapy zakrývají panely (Filip, 24. 10. 2026: *„podle mne je
   * schovaná za ostatními komponenty"*).
   *
   * Mapa leží pod horním pruhem i pod karuselem tříd, aby měla tabule
   * pozadí po celé ploše — pole lodí se ale musí vejít do toho, co z ní
   * zbývá vidět. Výšku zná jen tahle obrazovka, protože ji určuje její
   * vlastní CSS (clamp podle šířky televize), takže ji naměří a pošle
   * mapě; natvrdo zapsané číslo by se rozešlo s rozvržením.
   */
  const vrch = useRef<HTMLElement>(null);
  const hlasky = useRef<HTMLDivElement>(null);
  const tridy = useRef<HTMLElement>(null);
  const pasDole = useRef<HTMLDivElement>(null);
  /**
   * Co leží nad tabulí. <b>Tabule není vždycky od horního okraje</b>: nad
   * ročníkem nanečisto visí pruh „Ukázková data" (`app/ukazka.tsx`), a ten
   * ji posune o svou výšku dolů. Výška přitom zůstávala
   * `100dvh − patička`, takže tabule končila pod pásem partnerů a obsah
   * uvnitř se počítal do plochy, která na obrazovce není — ve startovní
   * listině pak poslední dvě lodě třídy spadly pod běžící pásy a nic
   * o nich neřeklo (změřeno 26. 10. 2026: THEA končí na 606 px, pásy
   * začínají na 587). Pásy samotné jsou proti tomu přišpendlené k oknu
   * (`position: fixed` v `globals.css`), tohle srovnává i to, co leží nad
   * nimi.
   */
  const plocha = useRef<HTMLDivElement>(null);
  const [nadTabuli, setNadTabuli] = useState(0);
  /**
   * Kde končí plocha pro obsah — vrch běžících pásů tříd, a když pásy
   * nejsou, spodek tabule. <b>Měří to tahle obrazovka</b>, stejně jako
   * výšky pro mapu: pásy jsou přišpendlené k oknu (`position: fixed`),
   * takže jejich poloha neplyne z toho, co je nad nimi, a komponenta,
   * která do nich přetéká, si ji sama nespočítá.
   */
  const [mezObsahu, setMezObsahu] = useState(0);
  const [odsazeni, setOdsazeni] = useState({ nahore: 0, dole: 0, vrch: 0, tridyDole: 0 });
  const maTridy = poradiLodi.length > 0;
  useEffect(() => {
    const mer = () => {
      // Dvě různá čísla, a plete se to: `vrch` je jen pruh nahoře a
      // odsazuje se podle něj hláška. `nahore` je celý horní blok —
      // pruh i hlášky dohromady — a podle toho se uklízí mapa, aby jí
      // panel s prohozením nevylezl pod text (změřeno 25. 10. 2026).
      const vyskaVrchu = Math.round(vrch.current?.getBoundingClientRect().height ?? 0);
      // Když hláška není, obal se schová (`:empty`) a jeho spodek je
      // nula — bez toho `Math.max` by panel s prohozením vyskočil zpátky
      // pod hlavičku, tedy přesně tam, odkud jsme ho dostávali pryč.
      const spodekHlasek = Math.round(hlasky.current?.getBoundingClientRect().bottom ?? 0);
      // <b>Spodní blok jsou dvě věci nad sebou</b> (12. 12. 2026): pás
      // rozjížděk sedí nad pásem tříd, ale scéně se musí odečíst obojí.
      // `tridyDole` je jen ten spodní, aby věděl pás, kam si stoupnout.
      const vyskaTrid = Math.round(tridy.current?.getBoundingClientRect().height ?? 0);
      const vyskaPasu = Math.round(pasDole.current?.getBoundingClientRect().height ?? 0);
      const nove = {
        vrch: vyskaVrchu,
        nahore: Math.max(vyskaVrchu, spodekHlasek),
        dole: vyskaTrid + vyskaPasu,
        tridyDole: vyskaTrid,
      };
      setOdsazeni((p) =>
        p.nahore === nove.nahore &&
        p.dole === nove.dole &&
        p.vrch === nove.vrch &&
        p.tridyDole === nove.tridyDole
          ? p
          : nove,
      );
      // Horní okraj tabule proti oknu: co je nad ní, si musí odečíst
      // z vlastní výšky, jinak jí spodek zmizí pod pásem partnerů.
      const nad = Math.max(0, Math.round(plocha.current?.getBoundingClientRect().top ?? 0));
      setNadTabuli((p) => (p === nad ? p : nad));
      // Pásy tříd se nevykreslí, dokud není co v nich vézt; pak je mezí
      // spodek tabule.
      const mez = Math.round(
        pasDole.current?.getBoundingClientRect().top ??
          tridy.current?.getBoundingClientRect().top ??
          plocha.current?.getBoundingClientRect().bottom ??
          0,
      );
      setMezObsahu((p) => (p === mez ? p : mez));
    };
    mer();
    const sleduj = new ResizeObserver(mer);
    if (vrch.current) sleduj.observe(vrch.current);
    if (hlasky.current) sleduj.observe(hlasky.current);
    if (tridy.current) sleduj.observe(tridy.current);
    if (pasDole.current) sleduj.observe(pasDole.current);
    // Pruh nad tabulí roste při zúžení okna (text se zalomí), a ten se
    // sem jinak nedostane: tabule o něm neví, jen o své poloze.
    if (plocha.current) sleduj.observe(document.documentElement);
    return () => sleduj.disconnect();
  }, [maTridy]);

  return (
    // Výška hlavičky ven jako proměnná: pruh je `position: absolute`,
    // takže nic pod ním o něm neví. Bez tohohle ležela hláška
    // „Průběžné výsledky…" celá pod ním a nebyla vidět (změřeno
    // 25. 10. 2026 na skutečné televizi — překryv 52 px).
    <div
      className="tabule"
      ref={plocha}
      style={
        {
          "--nad-tabuli": `${nadTabuli}px`,
          "--vrch-vyska": `${odsazeni.vrch}px`,
          "--horni-blok": `${odsazeni.nahore}px`,
          // Kam až smí mapa dolů. Dřív tu stálo `12.6 * --tv` natvrdo,
          // což je o dvacet pixelů víc, než pásy tříd doopravdy měří —
          // a na televizi z toho byla pruh prázdna pod mapou (Filip,
          // 25. 10. 2026). Výšku pásů stejně měříme kvůli výřezu.
          "--dolni-blok": `${odsazeni.dole}px`,
          "--pas-nad": `${odsazeni.tridyDole}px`,
        } as React.CSSProperties
      }
    >
      {/* <b>Jediná klikatelná věc na obrazovce</b> (Filip, 15. 10. 2026:
          *„tam stačí jen hlavní logo, na které když se klepne, tak jsme
          zpět na hlavní stránce webu… jinak ať tam nic neotravuje"*).
          Hlavička webu se na tabuli schovává v CSS, tohle je náhrada za
          cestu zpátky — bez ní by se z televize nedalo odejít jinak než
          adresou. */}
      <Alert udalost={fronta[0]} hotovo={() => setFronta((f) => f.slice(1))} />
      {/* Logo vlevo, název uprostřed, stav vpravo (Filip, 15. 10. 2026).
          Jen kulatá značka: nápis „Orlická série" vedle ní by stál vedle
          názvu závodu v téže grafice a oba by se přebíjely. */}
      {/* <b>Nahoře zůstala jen značka</b> (Filip, 25. 10. 2026: *„logo bych
          chtěl samotné vlevo přímo, možná trochu odstíněné. Název regaty na
          úvod ranku a malý status pod ním"*). Pruh přes celou šířku zmizel
          a s ním i poslední místo, kde se mohlo něco o něco přetlačovat;
          mapa tím dostala plochu až k hornímu okraji. */}
      <header className="vrch" ref={vrch}>
        <Link className="odchod" href="/" aria-label="Zpět na Orlický pohár">
          <Znak />
        </Link>
        {/* Stav rozjížďky se vlajkou patří do téhož pruhu jako všechno
            ostatní (Filip, 24. 10. 2026) — dva pásy nad sebou braly dvakrát
            tolik místa než jeden. */}
        {/* <b>V pruhu zůstává jen regata a co se zrovna děje</b> (Filip,
            25. 10. 2026: *„vlastně nám stačí informace o aktuální regatě.
            Pak nějaká malá informace o rozjížďce a jejím stavu, nebo
            aktuálním statusu"*).

            Je to obrat proti 24. 10., kdy se do pruhu naopak všechno
            slučovalo — a stojí za tím zkušenost z televize: přeplněný
            pruh byl příčinou překryvů. Počet rozjížděk, lodí na startu
            i stav ročníku se dají přečíst z pořadí a z výsledků pod tím;
            nahoře by jen zabíraly místo, o které se pak perou. */}

      </header>

      {/* <b>Pruh „čísla jsou informativní" je pryč</b> (Filip, 26. 10.
          2026: *„tohle schovej"*). Požadavek z 9. 10. — aby nepodepsaná
          čísla nevypadala jako hotová — zůstává splněný, jen ho plní
          obrazovka výsledků: u pořadí stojí, jak daleko je zápis
          (`zapisuje se / ověřeno / schváleno / potvrzeno`), a dokud není
          potvrzený, visí u nadpisu cedulka. Pruh přes celou šířku to
          říkal potřetí, a na mapě navíc přes vodu. */}
      <div className="tabule-hlasky" ref={hlasky}>
      {snimek.vysledkySkryte && (
        <p className="hlaska">
          Ročník má výsledky zatím skryté, takže tady čísla nejsou. Tabule
          ukazuje jen to, co je venku — není to cesta okolo.
        </p>
      )}
      </div>

      {/* <b>Mapa je pozadí celé tabule</b> (Filip, 24. 10. 2026: *„myslel
          jsem, že to sloučíš s tou trackovací mapou, že ta tabule na telku
          bude jen jedna"*). Dřív to byl malý widget v rohu vedle semaforu;
          teď leží pod vším a panely jsou na ní. Lodě do ní přibydou, až
          bude co kreslit — průběžné odesílání poloh je krok 1 trackeru
          a zatím není. */}
      {/* <b>Dokud polohy nechodí, jedou po trati ukázkové plavby</b>
          (Filip, 24. 10. 2026: *„navrhujeme to, tak to tam dej, ten
          tracker, jak jsi mi pomohl ukázat ten webový"*). Je to návrh,
          ne provoz — proto po skutečné trati a se jmény ze startovní
          listiny, ale tabule to u sebe píše. Vydávat vymyšlené polohy za
          skutečné by byla lež, ne ukázka; až přijdou první skutečné,
          tenhle vstup zmizí. */}
      {/* <b>Dokud nikdo nehlásí polohu, je na místě mapy teaser</b>
          (Filip, 26. 10. 2026: *„pokud nemá být vidět mapa, tak alespoň
          teaser se seznamem přihlášených lodí"*). Do té doby tu jezdily
          ukázkové plavby — zástup s cedulkou, ale pořád zástup. Seznam
          lodí, které se opravdu přihlásily, řekne divákovi v hospodě víc
          než simulace cizí regaty, a hlavně je pravdivý. Ukázkové plavby
          zůstaly tam, kam patří: v náčrtu `/nacrt/tabule`. */}
      {rezim === "start" ? (
        <Start snimek={snimekDemo} ted={ted} poradi={poradi} />
      ) : rezim === "listina" ? (
        <Teaser snimek={snimekDemo} ted={ted} mez={mezObsahu} />
      ) : ticho ? (
        <Pauza snimek={snimekDemo} ted={ted} poradi={poradi} />
      ) : shrnuti ? (
        <ZmenyPoharu snimek={snimekDemo} ted={ted} poradi={poradi} />
      ) : rezim === "pauza" || rezim === "konec" ? (
        /* <b>Žádná trať vzadu</b> (Filip, 26. 10. 2026: *„měla by mít
           stejné pozadí jak ta startovní listina; ten rank vpravo
           u těchhle oken není, tak tam nemusí být to pozadí"*). Mapa je
           pozadí jen tam, kde se po ní něco pohybuje a vpravo u ní stojí
           žebříček; pod seznamem pořadí je z ní jen šmouha. Pozadí si
           tyhle podoby berou totéž co startovní listina, aby se tabule
           mezi fázemi dne nepřevlékala. */
        ukazujeZaznam && prehravka ? (
          /* <b>Zrychlené review</b>: na půl minuty se místo pořadí ukáže,
             jak se rozjížďka jela. Je to tatáž mapa jako při závodě, jen
             jí běží jiný čas — dvě komponenty by se musely opravovat
             obě. */
          <div className="tabule-mapa tabule-prehravka" aria-hidden="true">
            {/* Karta „V cíli" z desky `Po-dojeti`. Stojí na mapě, protože
                to je ta věta dne: dojelo pole, pořadí se zapisuje a body
                ještě nejsou. Bez ní je záznam jen hezká animace. */}
            {dojezdyPosledni && (
              <p className="tabule-prehravka-cil">
                <span>V cíli</span>
                <strong>Dojelo {pocet(dojezdyPosledni.length, LODE)}</strong>
                <em>pořadí se zapisuje, zatím není potvrzené</em>
              </p>
            )}
            <MapaTrackeru
              znacky={demo && ukazka ? ukazka.znacky : (trat ?? [])}
              lode={prehravka}
              /* <b>Záznam kreslí jen trať a plavby</b>: měřicí trasa po
                 vodě vede přes celou nádrž, takže by výřez odzoomoval
                 a rozjížďka by z něj zbyla jako chomáč čar uprostřed
                 (změřeno 12. 12. 2026). Deska `Po-dojeti` ji nemá. */
              tabule
              ukazka={!!demo}
              prehravkaMs={PREHRAVKA_MS}
              odsazeni={odsazeni}
              /* Deska `Po-dojeti`: v panelu stojí dojezdy téhle
                 rozjížďky, ne pořadí podle vody. Rozjížďka je dojetá —
                 kdo je na mapě zrovna napřed, je údaj z minulosti. */
              dojezdyZapisu={dojezdyPosledni ?? undefined}
              hlavickaPoradi={
                <p
                  className={`tabule-prehravka-popis${
                    dojezdyPosledni ? " tabule-prehravka-zapis" : ""
                  }`}
                >
                  {posledniDojeta !== null ? `${posledniDojeta}. rozjížďka` : "Rozjížďka"}
                  {/* Štítek „záznam" zůstává i u zapsaných dojezdů:
                      bez něj vypadá přehrávka jako živý přenos a divák
                      by čekal, že vidí, kdo zrovna vede. Vedle něj teprve
                      stojí, v jakém stavu je zápis (deska `Po-dojeti`). */}
                  <span>{dojezdyPosledni ? "záznam" : "záznam, zrychleně"}</span>
                  {dojezdyPosledni && <em>zapisuje se · čerstvé z vody</em>}
                </p>
              }
            />
          </div>
        ) : (
          <Vysledky snimek={snimekDemo} ted={ted} konec={rezim === "konec"} />
        )
      ) : ukazujeDesku ? (
        /* Televizní střídačka: na chvíli deska s pořadím, pak zpátky
           na vodu. Je to táž podoba jako mezi rozjížďkami, takže
           tabule nepřibyla, jen se zařadila do sledu. */
        <Vysledky snimek={snimekDemo} ted={ted} konec={false} />
      ) : (
      <div className="tabule-mapa" aria-hidden="true">
        <MapaTrackeru
          znacky={demo === "mapa" && ukazka ? ukazka.znacky : (trat ?? [])}
          /* <b>Měřicí trasa po vodě patří i k ukázce</b> — ale jen když
             jede po trati regaty. Když si ukázka vymyslela vlastní
             (regata trať nezveřejnila), trasa ze snímku by měřila podle
             úplně jiné vody. */
          trasa={demo === "mapa" && ukazka && ukazka.znacky !== trat ? undefined : snimek.trasa}
          /* Spojnice s obeplutím patří k téže trati jako měřicí trasa. */
          spojnice={demo === "mapa" && ukazka && ukazka.znacky !== trat ? undefined : snimek.spojnice}
          lode={zive}
          tabule
          zive
          /* Stáří poloh od hodin, ne od nejčerstvějšího bodu pole: když
             umlkne celé pole, údaj má růst, ne zamrznout (TABULE-DIVAK.md,
             nález 14; Filip, 5. 12. 2026). Jen u skutečných lodí — ukázka
             má vlastní vymyšlenou časovou osu. */
          hodiny={
            zive === skutecne && odkdy !== null && posun !== null
              ? (ted + posun - odkdy) / 1000
              : undefined
          }
          odsazeni={odsazeni}
          /* Sloupce Z a P v seznamu na vodě — deska `Zavod-mapa`.
             Pořadí podle vody samo o sobě je pořadí, které se nejede;
             teprve vedle dneška a poháru je z něj vidět, komu to něco
             mění. */
          poradiZP={poradiZP}
          nazevZavodu={snimek.nazev}
          onUdalost={zarad}
          onPoradi={setPoradiLodi}
          // <b>Nad pořadím zůstal jen název</b> (Filip, 25. 10. 2026:
          // *„tyhle řádky odstraň"*). Stav rozjížďky nesou panýlky
          // v rohu mapy a stáří dat se přestěhovalo do kolečka dole.
          hlavickaPoradi={
            <div className="poradi-hlava">
              <h1>
                <NazevZavodu text={snimek.nazev} />
              </h1>
            </div>
          }
        />
      </div>
      )}
      {/* <b>Panýlky v rohu mapy skončily 12. 12. 2026</b> (Filip: *„udělej
          jak je v návrhu"*). Totéž říká spodní pás dole, a dvakrát totéž
          je přesně chyba, kvůli které 24. 10. odešel panel se stavy. */}

      {/* <b>Druhé kolečko vedle toho se stářím dat</b> (Filip, 26. 10.
          2026). Na tabuli, kterou nikdo neobsluhuje, nemá co dělat
          tlačítko — ale musí jít ukázat, co obrazovka umí, takže je to
          tatáž nenápadná pecka jako odpočet vedle. */}
      {demo && <span className="tabule-demo-znacka">Demo — simulovaná data</span>}
      {/* <b>Kebab vedle odpočtu, a pod ním volby</b> (Filip, 26. 10.
          2026). Proti cyklování jedním tlačítkem je vidět, co se dá
          zvolit — a na tabuli, kterou nikdo neobsluhuje, je to jediné
          ovládání, takže se nemá kde zeptat. */}
      {/* <b>Po volbě se zavře a sám zhasne</b> (Filip, 26. 10. 2026:
          *„zůstává viset to kebab menu"*). Tabuli nikdo neobsluhuje,
          takže otevřené menu by na ní zůstalo do rána a překrývalo by
          pořadí. */}
      <details className="tabule-demo" ref={kebab} onToggle={hlidejKebab}>
        <summary aria-label="Ukázat, jak tabule vypadá">⋮</summary>
        <ul>
          {(
            [
              ["start", "Startovní procedura"],
              ["listina", "Startovní listina"],
              ["mapa", "Mapa se závodem"],
              ["pauza", "Mezi rozjížďkami"],
              ["pauza-ticho", "Pauza — kdy se pojede"],
              ["jede-bez-poloh", "Jede se, polohy nejsou"],
              ["konec", "Po dojetí regaty"],
              ["konec-zmeny", "Po regatě — co se změnilo v poháru"],
              [null, "Zpátky naživo"],
            ] as [VolbaDema | null, string][]
          ).map(([volba, popis]) => (
            <li key={popis}>
              <button type="button" onClick={() => zvolDemo(volba)} aria-current={demoVolba === volba}>
                {popis}
              </button>
            </li>
          ))}
        </ul>
      </details>
      {/* <b>Stáří dat jako kolečko v rohu mapy</b> (Filip: *„maximálně ten
          odpočet dej třeba do nějakého kolečka doprava dolů v mapě, ale
          citlivě, ať to neruší"*). Je to jediný údaj, podle kterého se
          pozná, že tabule žije a ne že zamrzla — proto nezmizel docela,
          jen slezl z očí. Zčervená, teprve když data zestárnou. */}
      <p
        className={`tabule-stari-kolecko${stari > 120 ? " zastarale" : ""}`}
        aria-hidden="true"
        title="stáří dat"
      >
        {/* Deska `Rank` má v rohu dva údaje vedle sebe: jak dlouho se
            jede a jak čerstvá jsou data. Doba od startu je to, podle
            čeho divák pozná, kdy čekat dojezdy — stáří signálu říká
            jen tolik, že tabule nezamrzla. */}
        {jedeSe !== null && <span className="tabule-jede-se">jede se {jedeSe}</span>}
        {stari < 60 ? `${stari} s` : `${Math.round(stari / 60)} min`}
      </p>
      <div className="pas-dole" ref={pasDole}>
        <PasRozjizdek snimek={snimek} ted={ted} poradi={poradi} />
      </div>

      {/* <b>Rozhoduje mapa, ne výsledky</b> (Filip, 26. 10. 2026: *„v režimu
            mapa bude ukazovat pořadí v regatě, ale pokud bude mapa bez
            zobrazování, tak tyhle pruhy budou ukazovat pořadí v celé
            sérii"*). Pořadí na vodě navíc plní sama mapa, takže bez ní
            žádné není. */}
        <PoradiTrid
          radky={zive.length > 0 ? poradiLodi : radkyDole}
          nadpis={zive.length > 0 ? undefined : (serieNazev ?? undefined)}
          /* Za jízdy vezou pásy pořadí na trati — pohár se do nich
             přimíchá každý třetí průjezd, ať nezmizí z obrazovky na celý
             závod (konzilium Režie tabule, S6). */
          serie={zive.length > 0 ? radkyDole : undefined}
          nadpisSerie={serieNazev ?? undefined}
          ref={tridy}
        />

      <div className="sloupce">
        {/* Zbývá jediný karusel: pořadí po třídách. Panel se stavy
            rozjížděk odešel 24. 10. 2026 — totéž říká proužek nahoře,
            a dvakrát totéž zabíralo půl obrazovky, na kterou patří mapa. */}
        {/* <b>Dokud regata nemá odjeto, točí karusel pořadí celé série</b>
            (Filip, 26. 10. 2026). Jsou to tytéž kategorie ve stejném
            rytmu, jen jiná tabulka — prázdné panely s „zatím se nejelo"
            by na televizi zabraly tutéž plochu a neřekly nic. */}
        {/* Panelový karusel patří regatě. Dokud nemá odjeto, nese
            spodek tabule běžící pásy s pořadím série — a dvě tabulky
            téhož pod sebou by si jen braly místo. */}
        {zive.length > 0 && <Karusel panely={tridyPanely(snimek)} />}


      </div>
    </div>
  );
}




const STAVY_ROZJIZDEK: Record<Snimek["rozjizdky"][number]["stav"], string> = {
  Planovana: "čeká",
  Probiha: "jede se",
  Dokoncena: "dojeto",
  Zrusena: "zrušena",
};

/**
 * Jak dlouho alert visí, než se usadí.
 *
 * <b>4,5 s bylo málo</b> (Filip, 9. 12. 2026: *„ty souboje/události jdou moc
 * rychle po sobě, nedá se to tak rychle přečíst"*). Věta na tabuli má tři
 * části — nadpisek, titulek a detail — a čte se přes místnost, často
 * koutkem oka a od poloviny.
 */
const ALERT_MS = 7000;
/**
 * Ticho mezi dvěma alerty. <b>Druhá půlka téhož nálezu</b>: fronta se dřív
 * vyprazdňovala bez mezery, takže při víc událostech najednou (v cíli jich
 * přijde několik za jedno obnovení) naskakovala karta za kartou a divák
 * neměl kdy přepnout pozornost zpátky na tabuli. Delší alert sám o sobě by
 * to nespravil — jen by řetěz prodloužil.
 */
const ALERT_MEZERA_MS = 2000;
/** Kolik dojezdových karet smí čekat ve frontě naráz (konzilium, S5). */
const DOJEZDU_NEJVIC = 3;

/**
 * Alert doprostřed obrazovky (Filip, 15. 10. 2026: *„ideálně vyanimovat
 * modal na střed a pak tu informaci vrátit na její místečko v prvku"*).
 *
 * <b>Usazení dělá animace, ne přesun v DOM.</b> Karta se na konci zmenší
 * a odjede k místu, kam informace patří. Opravdu ji tam přenést by
 * znamenalo měřit polohu cíle a dopočítávat dráhu — na televizi, která se
 * nehýbe, je to práce navíc za výsledek, který nikdo nerozezná.
 *
 * <b>Bez tlačítka na zavření.</b> Panel je pasivní: alert zmizí sám
 * a další z fronty nastoupí po něm.
 */
function Alert({ udalost, hotovo }: { udalost?: Udalost; hotovo: () => void }) {
  // Karta zmizí po `ALERT_MS`, ale z fronty se událost vyřadí až o mezeru
  // později — tím vznikne to ticho mezi dvěma alerty.
  const [odesla, setOdesla] = useState(false);
  useEffect(() => {
    if (!udalost) return;
    setOdesla(false);
    const zmizi = setTimeout(() => setOdesla(true), ALERT_MS);
    const dalsi = setTimeout(hotovo, ALERT_MS + ALERT_MEZERA_MS);
    return () => {
      clearTimeout(zmizi);
      clearTimeout(dalsi);
    };
    // Časovač má běžet od chvíle, kdy se objevila tahle událost, takže
    // závisí jen na jejím klíči — `hotovo` se mezi vykresleními mění.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [udalost?.klic]);

  if (!udalost || odesla) return null;

  return (
    <>
      {/* <b>Clona jen pod výstrahou</b> (konzilium Režie tabule, S5).
          Ztmavení celé plochy je to, co pohled přitáhne — jenže se
          renderovalo ke každé kartě, takže fronta dojezdů nechala tabuli
          pulzovat pod `rgb(0 0 0 / 0.55)` v taktu 4,5 s. Ostatní karty
          mají vlastní pozadí i `backdrop-filter`, takže je vidět i bez ní;
          výstraha je jediná, kvůli které se má divák otočit. */}
      {udalost.druh === "vystraha" && (
        <div className="tabule-clona" key={`clona-${udalost.klic}`} aria-hidden="true" />
      )}
      <div className={`tabule-alert ${udalost.druh}`} role="status" key={udalost.klic}>
        {/* Nadpisek říká, o jaký druh zprávy jde, dřív než divák dočte
            co se stalo — barva sama o sobě význam nenese, komu barvy
            splývají, ten by měl jen „LUNA" bez kontextu. */}
        <i className="druh">{NADPISKY[udalost.druh]}</i>
        <b>{udalost.titulek}</b>
        {udalost.detail && <span>{udalost.detail}</span>}
      </div>
    </>
  );
}

/** Nadpisek nad zprávou. Jedno slovo, verzálky, v barvě druhu. */
const NADPISKY: Record<Udalost["druh"], string> = {
  zprava: "Vydáno",
  vystraha: "Pozor",
  start: "Start",
  // „V cíli" bylo na jedné obrazovce třikrát: tady, na lepíku u řádku
  // a jako trvalý štítek v pořadí. Zpráva se jmenuje jinak než stav.
  dojezd: "Cíl",
  // „Na vodě" platilo o všem, co se na tabuli děje; tahle karta je
  // o souboji a říká to (konzilium Režie tabule, názvosloví).
  souboj: "Souboj",
  // <b>Nadpisek nesmí opakovat slovo z titulku ani z detailu téže karty</b>
  // (konzilium Režie tabule). „Rozjížďka" nad titulkem „3. rozjížďka je
  // venku" a „Čeká se" nad „Čeká se na rozpravu" řeklo totéž dvakrát
  // a divák z nadpisku nepoznal nic.
  dokonceno: "Dojeto",
  venku: "Výsledky",
  zrusena: "Zrušeno",
  zavod: "Regata",
  trat: "Trať",
  ceka: "Zdržení",
  lod: "Na startu",
};

/** Panely levého sloupce: co se jede a kdo je na startu. */


/**
 * Kolik řádků panel unese, aby zůstaly čitelné přes místnost. Totéž
 * číslo jako `NEJVIC` v `lib/tabule.ts`, odkud se krátí pořadí — kdyby
 * se rozešla, jeden sloupec by se stlačil a druhý ne.
 */
const NA_STRANKU = 10;

/** Rozdělí seznam na části po `kolik`. Prázdný seznam dá jednu prázdnou. */
function stranky<T>(vse: T[], kolik: number): T[][] {
  if (vse.length === 0) return [[]];
  const ven: T[][] = [];
  for (let i = 0; i < vse.length; i += kolik) ven.push(vse.slice(i, i + kolik));
  return ven;
}

/** Panely pořadí: jeden na třídu, plus celkové, když se počítá. */
function tridyPanely(snimek: Snimek): Panel[] {
  return snimek.tabule.map((t) => ({
    klic: t.kategorie,
    nadpis: (
      <>
        <ZnakTridy nazev={t.kategorie} />
        {t.kategorie === "Celkem" ? "Celkové pořadí" : t.kategorie}
      </>
    ),
    obsah:
      t.lode.length === 0 ? (
        <p className="prazdno">Zatím se nejelo.</p>
      ) : (
        <>
          <ol className="poradi">
            {t.lode.map((p) => (
              <li key={p.lod}>
                <b>{p.misto}.</b> {p.lod}
                <span className="body">{body(p.body)}</span>
              </li>
            ))}
          </ol>
          {t.dalsich > 0 && <p className="dalsi">{jesteLodi(t.dalsich)}</p>}
        </>
      ),
  }));
}

/**
 * „A ještě tři lodě" pod zkráceným pořadím. Na telku se víc než deset
 * řádků nevejde, ale pole dvanácti lodí nesmí vypadat jako pole deseti.
 */
function jesteLodi(kolik: number) {
  if (kolik === 1) return "a ještě jedna loď";
  return `a ještě ${kolik} ${kolik < 5 ? "lodě" : "lodí"}`;
}

/**
 * Kolik lodí má mít pole v demu (Filip, 26. 10. 2026: *„do těch
 * simulovaných dat mi dej víc lodí i do obrazů před, mezi rozjížďkami
 * a po závodě"*). Na regatě se šesti přihlášenými ukazovaly všechny tři
 * podoby šest řádků, a to se nedá posoudit: tabule se navrhuje na plné
 * pole, kde se o místo perou.
 */
const DEMO_LODI = 22;

/** Kolik řádků se vejde do panelu pořadí — totéž `NEJVIC` jako v `lib/tabule.ts`. */
const NEJVIC_V_PANELU = 10;

/** Kormidelníci k dopsaným lodím — vymyšlení, jako celé to pole. */
const DEMO_KORMIDELNICI = [
  "J. Hradil", "M. Vávrová", "P. Šimek", "L. Bartoš", "T. Nedvědová",
  "R. Kalous", "O. Fiala", "V. Doležalová", "Z. Mareš", "K. Pospíšil",
];

/** Stavy baterie, aby šlo vidět i vybitý telefon. */
const DEMO_BATERIE = [84, 61, 12, 97, 38, 7, 73, 25];

/**
 * Jak dlouho stojí seznam a jak dlouho běží přehrávka záznamu (Filip,
 * 26. 10. 2026: *„po dojetí rozjížděk by se tento infopanel mohl na
 * chvíli prohodit s mapkou, která nám ukáže záznam závodu z trekru a jak
 * se jel — takové zrychlené review — a pak zase delší dobu ten seznam"*).
 * Poměr je schválně nerovný: výsledky jsou to, kvůli čemu se divák dívá,
 * přehrávka je vsuvka.
 */
/**
 * Televizní střídačka za závodu: jak dlouho drží mapa a jak dlouho
 * deska. Poměr je sedm ku jedné, protože mapa se souboji je to hlavní
 * a deska jen připomene, o co se hraje (Filip, 12. 12. 2026).
 */
const MAPA_MS = 105_000;
const DESKA_MS = 15_000;

const SEZNAM_MS = 75_000;
const PREHRAVKA_MS = 30_000;
/**
 * Jak dlouho po dojetí se čeká na první přehrání záznamu. Krátce, ne
 * nijak: pořadí má mít chvíli na to, aby se dalo přečíst, ale ne 75 s.
 */
const ZAZNAM_HNED_MS = 8_000;
/** Po kolika celých přehráních se jde na podobu `pauza` (konzilium, S9). */
const PREHRANI_NEZ_PAUZA = 3;

/** Za jak dlouho se samo zavře otevřené demo menu. */
const KEBAB_ZHASNE_MS = 20_000;
/**
 * Nejkratší doba, po kterou podoba tabule vydrží, než ji smí vystřídat
 * jiná. Jednosměrný tok informací zpoždění snese (Filip, 22. 11. 2026);
 * obrazovka, která bliká mezi mapou a tabulkou, se nedá číst.
 */
const PODOBA_DRZI_S = 90;

/** Které podoby tabule umí. */
/**
 * Které podoby tabule umí.
 *
 * <b>Samá podstatná jména</b> (konzilium Režie tabule, názvosloví):
 * sada `listina | mapa | mezi | po` míchala jména s předložkami, takže
 * na pátou podobu nebylo z čeho odvodit jméno. `konec` není nový nápad,
 * kód ten stav takhle jmenoval už dřív (`konec={rezim === "po"}`).
 * Chybí tu `start`, a schválně: bez startovních signálů ve `Snimek` by
 * to byla podoba o čekání, ne o startu.
 */
type Rezim = "start" | "listina" | "mapa" | "pauza" | "konec";

/** Co jde vybrat v demu: podoby a navíc tichá tvář pauzy. */
type VolbaDema = Rezim | "pauza-ticho" | "konec-zmeny" | "jede-bez-poloh";

/**
 * Pořadí podob v ukázce a jak dlouho každá drží. Jde to dnem regaty,
 * jak se opravdu stane: listina, procedura, mapa, dojezd, pauza,
 * konec. Dvacet vteřin je tak akorát na to, aby se podoba stihla
 * přečíst a člověk u telky neodešel dřív, než uvidí mapu.
 */
const PRUCHOD_UKAZKY: VolbaDema[] = [
  "listina",
  "start",
  "mapa",
  "jede-bez-poloh",
  "pauza",
  "pauza-ticho",
  "konec",
  "konec-zmeny",
];
const UKAZKA_PODOBA_MS = 20_000;

/**
 * Snímek doplněný o to, co demo potřebuje ukázat.
 *
 * <b>Doplňuje se jen prázdné.</b> Když regata zprávy má, ukážou se její
 * vlastní — demo není náhrada dat, ale způsob, jak projít režimy i na
 * tabuli, kde se zrovna nic neděje.
 */
function sDemoDaty(snimek: Snimek, rezim?: Rezim, tridy?: string[], volba?: VolbaDema | null): Snimek {
  snimek = sPlnymPolem(snimek, tridy);
  /**
   * <b>Po dojetí je zajímavý právě ten nehotový stav</b> (Filip, 26. 10.
   * 2026: *„tam bude důležité oznamovat stavy výsledků a výsledků
   * rozjížděk"*). Na regatě, kde je všechno dávno potvrzené, by demo
   * ukázalo jen klidný seznam a na otázku „jak to vypadá, když se ještě
   * zapisuje" by neodpovědělo. Hýbe se tím nejvýš o krok zpátky a jen
   * když je všechno hotové — a přes obrazovku přitom běží pruh, že jsou
   * data simulovaná.
   */
  if (
    (rezim === "pauza" || rezim === "konec") &&
    snimek.rozjizdky.some((r) => r.stav === "Dokoncena") &&
    snimek.rozjizdky.every((r) => r.stav !== "Dokoncena" || r.stavVysledku === "Potvrzeno")
  ) {
    const posledni = snimek.rozjizdky.filter((r) => r.stav === "Dokoncena").at(-1);
    snimek = {
      ...snimek,
      rozjizdky: snimek.rozjizdky.map((r) =>
        r === posledni ? { ...r, stavVysledku: "Navrzeno" } : r,
      ),
    };
  }
  /**
   * <b>Pauza potřebuje plánovaný start</b>, jinak nemá co ukázat jako
   * největší věc na obrazovce. Regata, která má dojeto, žádný nemá —
   * demo si ho tedy dopíše, stejně jako si dopisuje zprávy.
   */
  /**
   * <b>Start potřebuje běžící proceduru</b>, jinak by demo ukázalo
   * obrazovku bez odpočtu. Čas se dopisuje doprostřed procedury, ať je
   * na osi vidět, že výzva už byla a start ještě ne.
   */
  if (rezim === "start") {
    const dalsi = Math.max(0, ...snimek.rozjizdky.map((r) => r.cislo)) + 1;
    snimek = {
      ...snimek,
      rozjizdky: [
        ...snimek.rozjizdky.filter((r) => r.stav !== "Planovana"),
        {
          cislo: dalsi,
          stav: "Planovana",
          stavVysledku: null,
          startV: new Date(Date.now() + 228 * 1000).toISOString(),
          doSerie: true,
          poradi: [],
        },
      ],
    };
  }
  /**
   * <b>Podoba „jede se, polohy nejsou"</b> (deska `Zavod-bez-poloh`)
   * potřebuje rozjížďku ve stavu `Probiha` se startem před chvílí.
   * Regata s dojeto žádnou nemá, takže si ji demo dopíše — stejně jako
   * si dopisuje plánovaný start pro pauzu.
   */
  if (volba === "jede-bez-poloh") {
    const dalsi = Math.max(0, ...snimek.rozjizdky.map((r) => r.cislo)) + 1;
    snimek = {
      ...snimek,
      rozjizdky: [
        ...snimek.rozjizdky.filter((r) => r.stav !== "Planovana"),
        {
          cislo: dalsi,
          stav: "Probiha",
          stavVysledku: null,
          startV: new Date(Date.now() - 1450 * 1000).toISOString(),
          doSerie: true,
          poradi: [],
        },
      ],
    };
    return snimek;
  }
  if (
    rezim === "pauza" &&
    !snimek.rozjizdky.some((r) => r.stav === "Planovana" && r.startV)
  ) {
    const dalsi = Math.max(0, ...snimek.rozjizdky.map((r) => r.cislo)) + 1;
    snimek = {
      ...snimek,
      rozjizdky: [
        ...snimek.rozjizdky,
        {
          cislo: dalsi,
          stav: "Planovana",
          stavVysledku: null,
          startV: new Date(Date.now() + 22 * 60_000).toISOString(),
          doSerie: true,
          poradi: [],
        },
      ],
    };
  }

  if (snimek.zpravy.length > 0) return snimek;

  const ted = Date.now();
  const kdy = (minut: number) => new Date(ted - minut * 60_000).toISOString();
  return {
    ...snimek,
    zpravy: [
      {
        id: -1,
        text: "Přechod bouřky — lodě zůstávají na břehu, čekáme na pokyn.",
        druh: "Vystraha",
        vydanoV: kdy(6),
        platiDo: null,
        stazenoV: null,
      },
      {
        id: -2,
        text: "Start první rozjížďky se odkládá o 45 minut.",
        druh: "Program",
        vydanoV: kdy(28),
        platiDo: null,
        stazenoV: null,
      },
      {
        id: -3,
        text: "Rozprava v 9:00 u klubovny, startovní procedura v 10:25.",
        druh: "Informace",
        vydanoV: kdy(150),
        platiDo: null,
        stazenoV: null,
      },
    ],
  };
}

/**
 * <b>Demo dopíše pole do plného počtu.</b>
 *
 * Startovní listina i obě podoby s pořadím kreslí to, co regata má —
 * a před závodem to bývá pár lodí. Na to se nedá navrhovat plocha, která
 * má v květnu unést celé startovní pole. Doplňuje se **jen chybějící
 * počet**: lodě, které se opravdu přihlásily, zůstávají první a tak, jak
 * jsou. Přes obrazovku přitom běží pruh, že jsou data simulovaná.
 *
 * Rozdělení je **pevné, ne náhodné** — počítá se z pořadí dopsané lodi,
 * takže se při každém překreslení vrátí tatáž tabule a nic neposkakuje.
 */
function sPlnymPolem(snimek: Snimek, tridyZvenku?: string[]): Snimek {
  const tridy = tridyZvenku?.length
    ? tridyZvenku
    : snimek.lode.length > 0
      ? [...new Set(snimek.lode.map((l) => l.kategorie))]
      : ["Race", "Nad7m", "Pod7m"];

  // <b>Doplňuje se i tehdy, když je lodí dost, ale tříd ne.</b> Pole dvaceti
  // lodí jedné třídy vypadá jako jiná regata než pole dvaceti ve třech.
  const chybiTrida = tridy.some((t) => !snimek.lode.some((l) => l.kategorie === t));
  if (snimek.lode.length >= DEMO_LODI && !chybiTrida) return snimek;

  const uz = new Set(snimek.lode.map((l) => l.lod));

  const pribyle: Snimek["lode"] = [];
  const kolik = Math.max(DEMO_LODI, tridy.length * 4);
  for (const jmeno of JMENA) {
    if (snimek.lode.length + pribyle.length >= kolik) break;
    if (uz.has(jmeno)) continue;
    const i = pribyle.length;
    // Většina lodí má dva telefony, pár jeden, jedna z šesti žádný —
    // ať je na kostičkách vidět i loď, kterou neuvidíme.
    const telefonu = [2, 1, 2, 0, 3, 1][i % 6];
    pribyle.push({
      lod: jmeno,
      kategorie: tridy[i % tridy.length],
      kormidelnik: DEMO_KORMIDELNICI[i % DEMO_KORMIDELNICI.length],
      potvrzena: i % 7 !== 3,
      telefonu,
      baterie: Array.from(
        { length: telefonu },
        (_, j) => DEMO_BATERIE[(i * 2 + j) % DEMO_BATERIE.length],
      ),
    });
  }
  if (pribyle.length === 0) return snimek;

  const lode = [...snimek.lode, ...pribyle];

  /**
   * Panel dostane i třída, která zatím žádný nemá — jinak by dopsané lodě
   * nebyly v pořadí vidět vůbec a demo by zase ukázalo jednu kategorii.
   * `Celkem` zůstává poslední, tak jak ho skládá `lib/tabule.ts`.
   */
  const bezCelkem = snimek.tabule.filter(
    (t) => t.kategorie !== "Celkem" && (t.lode.length > 0 || tridy.includes(t.kategorie)),
  );
  const celkem = snimek.tabule.filter((t) => t.kategorie === "Celkem");
  const doplnene = [
    ...bezCelkem,
    ...tridy
      .filter((t) => !bezCelkem.some((p) => p.kategorie === t))
      .map((t) => ({ kategorie: t, lode: [], dalsich: 0 })),
    ...celkem,
  ];

  const tabule = doplnene.map((panel) => {
    const vPanelu = new Set(panel.lode.map((l) => l.lod));
    const doPanelu = pribyle.filter(
      (l) => !vPanelu.has(l.lod) && (panel.kategorie === "Celkem" || l.kategorie === panel.kategorie),
    );
    const zbyva = Math.max(0, NEJVIC_V_PANELU - panel.lode.length);
    const posledni = panel.lode.at(-1);
    return {
      ...panel,
      lode: [
        ...panel.lode,
        ...doPanelu.slice(0, zbyva).map((l, i) => ({
          lod: l.lod,
          misto: (posledni?.misto ?? 0) + i + 1,
          body: (posledni?.body ?? 0) + (i + 1) * 3,
        })),
      ],
      dalsich: panel.dalsich + Math.max(0, doPanelu.length - zbyva),
    };
  });

  return { ...snimek, lode, tabule };
}
