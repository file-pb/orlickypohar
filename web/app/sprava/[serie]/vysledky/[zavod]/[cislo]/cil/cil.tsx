"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { slugTridy } from "@/app/tridy";
// Jen typy: hodnoty z lib/vysledky by do prohlížeče zatáhly i čtení tokenu.
import {
  cislaMist,
  cislaVKategoriich,
  odeberMisto,
  prepniShodu,
  posunRadku,
  radkyPoradi,
  rozdelRadku,
  type MistoVCili,
  zeZapisu,
} from "@/lib/cil-shoda";
import {
  KODY_UKONCENI,
  kodPriUkonceni,
  kodyPoUkonceni,
  napisUkonceni,
  type VolbyUkonceni,
  praporek,
  pruhNavrhu,
  type Ukonceni,
  type UkonNavrhu,
} from "@/lib/ukonceni";
import { krokPredrazeni, sPredrazenim, seradPodlePoharu } from "@/lib/cil-poradi";
import { DruheKlepnuti } from "../../../../../druhe-klepnuti";
import type { KodVysledku, ZapisLod, ZapisRadek, ZapisRozjizdky } from "@/lib/vysledky";
import {
  klicKonceptu,
  precti,
  rozdily,
  zahod,
  zapamatuj,
  type Koncept,
} from "../koncept";
import { ctiCilAkce, konecAkce, navrhAkce, pridejLodAkce, ulozCilAkce, znakAkce } from "./akce";

/**
 * Klepací část cílové obrazovky.
 *
 * <b>Pořadí dojezdu je pořadí v seznamu</b>, přes všechny kategorie, tak
 * jak lodě projíždějí cílem. Body se počítají po kategoriích z relativního
 * pořadí, takže se číslovat po kategoriích nemusí.
 *
 * <b>Čas patří místu v pořadí, ne lodi.</b> Klepnutí zachytí okamžik, kdy
 * něco projelo cílem. Když se dvě lodě prohodí, prohodí se jména, ale časy
 * zůstanou u míst — tak to bylo na vodě.
 *
 * <b>Tlačítka mají lodě na regatě</b> (krok 2, 22. 9. 2026): přihlášené
 * a potvrzené. Zbytek ročníku je stranou v „Dalších lodích" — pozdní loď
 * se klepnutím zapíše a zápis ji na regatu přihlásí sám. Když na regatu
 * přihlášený není nikdo (pořadatel přihlášky nevede), tlačítka má celý
 * ročník jako dřív.
 *
 * <b>Ukládá se po každé změně celá sada</b>, stejně jako ve formuláři:
 * co v zápisu není, výsledek nemá. Klepnutí během ukládání se nezahodí —
 * po doběhnutí se pošle nejnovější stav.
 *
 * <b>Bez signálu si klepnutí telefon podrží</b> (krok 5, 23. 9. 2026).
 * Neuložený stav leží v úložišti prohlížeče, takže přežije i zhasnutou
 * kartu nebo vybitý telefon, a odešle se sám, jakmile je spojení zpátky.
 * Je to pojistka: u cíle signál bývá.
 *
 * <b>Start a velení tu jen stojí, neovládají se</b> (Z1, Filip 6. 12.
 * 2026). Startovní proceduru, převzetí velení, vlajky i zkrácení dělá
 * rozhodčí v appce. Start s webovými hodinami se už jednou pokazil
 * výpadkem spojení (střípek 14 v `docs/OPONENTURA-ROZHODCI.md`) a web
 * nesmí být druhý zdroj času. Obrazovka ukazuje, co server vydal při
 * načtení, a píše u toho, jak je ten údaj starý.
 */

/** Kódy, které se dávají po dojezdu (PLAN.md). DNC a RDG patří k papíru. */
/** Po jaké chvíli klidu se mřížka přeskládá — stejně jako v appce. */
const PREKRESLIT_PO_MS = 5000;

/** Let dojeté dlaždice do seznamu — doběhne dřív, než palec přejede jinam. */
const LET_MS = 300;

/** Jak často se ptát trasování, kdo se blíží k cíli — jako appka. */
const BLIZI_MS = 10_000;

/**
 * Předřazení z trackeru: krok nejdřív po dojetí vlny a nikdy do vteřiny
 * po klepnutí — stejné meze jako v appce.
 */
const KROK_PREDRAZENI_MS = 400;
const PO_KLEPNUTI_MS = 1000;

const KODY_PO_DOJEZDU: KodVysledku[] = ["Dnf", "Ret", "Dns", "Ocs", "Dsq"];

/**
 * Místo v klepacím listu. Pravidla shody (K7, ZPJ A7) jsou v
 * `@/lib/cil-shoda` — čistá a otestovaná, protože dvě stejná čísla
 * v cílovém listu rozhodují o bodech.
 */
type Dojezd = MistoVCili;
type Ukladani = "ulozeno" | "ukladam" | "chyba";

export function Cil({
  serie,
  zavod,
  zapis,
  popisyKodu,
  otisk,
  nacteno,
  ukonceniNacteno,
  poradi,
}: {
  serie: string;
  zavod: string;
  zapis: ZapisRozjizdky;
  /** `KODY` z lib/vysledky; posílá je serverová stránka. */
  popisyKodu: Record<KodVysledku, string>;
  /** Otisk uloženého zápisu — podle něj se pozná zastaralá záloha. */
  otisk: string;
  /** Kdy server zápis vydal (ISO). Stáří stavu startu a velení. */
  nacteno: string;
  /** Kdo smí ukončit a jestli leží návrh; `null`, když se nenačetlo. */
  ukonceniNacteno: Ukonceni | null;
  /** Celkové pořadí poháru: jméno lodi → místo (srovnání cíle, bod 5). */
  poradi: Record<string, number>;
}) {
  // Lodě přidané na vodě. Mají přednost před tím, co přišlo ze serveru:
  // loď ročníku, kterou pořadatel přihlásil tady, je už na regatě.
  const [pridane, setPridane] = useState<ZapisLod[]>([]);
  // Chyba formuláře nové lodi stojí u něj: hláška nahoře by byla o dvě
  // obrazovky výš, než kam se zrovna kouká.
  const [chybaLodi, setChybaLodi] = useState<string | null>(null);
  // Od lídra poháru dolů, kdo v poháru není, na konec abecedně (srovnání
  // cíle, bod 5) — stejně jako appka. Třída zůstává barevným okrajem.
  const vsechny = seradPodlePoharu(
    [
      ...zapis.lode.map((l) => pridane.find((p) => p.prihlaskaId === l.prihlaskaId) ?? l),
      ...pridane.filter((p) => !zapis.lode.some((l) => l.prihlaskaId === p.prihlaskaId)),
    ],
    new Map(Object.entries(poradi)),
  );
  const lode = new Map(vsechny.map((l) => [l.prihlaskaId, l]));
  const nekdoNaRegate = vsechny.some((l) => l.naRegate);
  const naVode = (l: ZapisLod) => !nekdoNaRegate || l.naRegate;

  const [znaky, setZnaky] = useState<Record<number, string>>(() =>
    Object.fromEntries(
      zapis.lode.filter((l) => l.poznavaciZnak).map((l) => [l.prihlaskaId, l.poznavaciZnak!]),
    ),
  );

  // Start zapisuje appka hlavního startéra; obrazovka ho jen čte.
  const start = zapis.startV ?? null;
  // Zastavená časomíra. `null` znamená, že běží — podle toho se počítá čas
  // na liště (Filip, 20. 10. 2026: *„lodě bez cíle dopíšeme, ale čas už
  // zastav"*).
  const [konec, setKonec] = useState<string | null>(zapis.konecV ?? null);
  // Shodu server nevydává jako příznak — vydává pořadí, a dvě stejná
  // čísla za sebou jsou ta shoda (K7). Řazení uvnitř shody řeší `zeZapisu`.
  const [dojeti, setDojeti] = useState<Dojezd[]>(() => zeZapisu(zapis.lode));
  // Řádek pořadí, pod kterým je rozbalené „Zpátky na vodu" (1-ergonomie,
  // kolo 1, nález 4). ✕ sedělo 4 px od „=" a palec mířící na opravu smazal
  // dojezd i s časem, který se znovu nezměří — teď je až za klepnutím na jméno.
  const [rozbaleny, setRozbaleny] = useState<number | null>(null);
  const [kody, setKody] = useState<Record<number, KodVysledku>>(() =>
    Object.fromEntries(zapis.lode.filter((l) => l.kod).map((l) => [l.prihlaskaId, l.kod!])),
  );
  const [ukladani, setUkladani] = useState<Ukladani>("ulozeno");
  const [chyba, setChyba] = useState<string | null>(null);
  // Rozjížďku uložil mezitím někdo jiný. Opakovat tutéž sadu nemá smysl,
  // dokud to člověk nerozhodne — a svoje klepnutí si obrazovka nechává.
  const [konflikt, setKonflikt] = useState(false);
  // Přihlášení vypršelo. Stejně jako konflikt se neopakuje — čeká na
  // člověka, ne na síť; klepnutí zatím drží telefon.
  const [vyprselo, setVyprselo] = useState(false);
  // Koncept z telefonu, který se k tomuhle zápisu nehodí — viz `../koncept`.
  const [cizi, setCizi] = useState<Koncept | null>(null);

  const klic = klicKonceptu(serie, zavod, zapis.cislo);

  // Nejnovější stav pro ukládání. Stav Reactu by ve smyčce níž byl ten
  // z doby, kdy ukládání začalo.
  const posledni = useRef({ dojeti, kody });
  // Běžící ukládání; kdo přijde během něj, čeká na totéž (a na sadu, kterou
  // mezitím změnil). Vrací, jestli se nejnovější stav uložil.
  const bezi = useRef<Promise<boolean> | null>(null);
  const znovu = useRef(false);
  // Podoba sady, ze které obrazovka vychází. Po každém uložení ji server
  // posune; dokud sedí, ví se, že mezitím nikdo jiný neuložil.
  const revize = useRef(zapis.revize);

  const odesli = useCallback(async (): Promise<boolean> => {
    setUkladani("ukladam");

    let hlaska: string | null = null;
    let kolize = false;
    let odhlasen = false;
    do {
      znovu.current = false;
      const { dojeti, kody } = posledni.current;
      try {
        const vysledek = await ulozCilAkce(
          serie, zavod, zapis.cislo, radky(dojeti, kody), revize.current);
        hlaska = vysledek.chyba;
        kolize = vysledek.konflikt === true;
        odhlasen = vysledek.vyprselo === true;
        if (vysledek.revize !== undefined) revize.current = vysledek.revize;
      } catch {
        hlaska = "Spojení se nepodařilo.";
      }
      // Při konfliktu se neopakuje ani rozepsané klepnutí: poslalo by
      // tutéž starou revizi a skončilo by zase konfliktem.
    } while (znovu.current && !kolize && !odhlasen);

    bezi.current = null;
    setChyba(hlaska);
    setKonflikt(kolize);
    setVyprselo(odhlasen);
    setUkladani(hlaska ? "chyba" : "ulozeno");
    // Uložené je na serveru; záloha v telefonu už nemá co chránit. Při
    // konfliktu zůstává — je to jediná kopie těch klepnutí.
    if (!hlaska) zahod(klic);
    return hlaska === null;
  }, [serie, zavod, zapis.cislo, klic]);

  const uloz = useCallback((): Promise<boolean> => {
    if (bezi.current) znovu.current = true;
    else bezi.current = odesli();
    return bezi.current;
  }, [odesli]);

  const zmen = (noveDojeti: Dojezd[], noveKody: Record<number, KodVysledku>) => {
    posledni.current = { dojeti: noveDojeti, kody: noveKody };
    setDojeti(noveDojeti);
    setKody(noveKody);
    // Nejdřív do telefonu, pak na server: klepnutí nesmí zmizet ani při
    // vybité baterce, natož při výpadku signálu.
    zapamatuj(klic, { otisk, kdy: Date.now(), dojeti: noveDojeti, kody: noveKody });
    void uloz();
  };

  // Neodeslaná klepnutí z minula. Ke stejnému zápisu se vrátí sama
  // a rovnou se zkusí odeslat; k jinému se nabídnou, ale nepřepíšou nic
  // potichu — mezitím mohl uložit ten druhý telefon.
  useEffect(() => {
    const zaloha = precti(klic);
    if (!zaloha) return;

    if (zaloha.otisk !== otisk) {
      setCizi(zaloha);
      return;
    }

    const kodyKonceptu = zaloha.kody as Record<number, KodVysledku>;
    posledni.current = { dojeti: zaloha.dojeti, kody: kodyKonceptu };
    setDojeti(zaloha.dojeti);
    setKody(kodyKonceptu);
    void uloz();
    // Jen při připojení: běží to proti stavu, se kterým se obrazovka
    // otevřela, a `key` stránky se při změně zápisu stejně vymění.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Neuložený stav se zkusí odeslat sám: hned, jak se telefon chytí sítě,
  // a jinak co půl minuty. Bez toho by čekal na další klepnutí — a to
  // po dojezdu poslední lodi nemusí přijít.
  //
  // Konflikt se neopakuje: sada vychází ze starší podoby a každý další
  // pokus skončí stejně. Čeká na člověka, ne na síť.
  useEffect(() => {
    if (ukladani !== "chyba" || konflikt || vyprselo) return;

    const zkus = () => void uloz();
    window.addEventListener("online", zkus);
    const casovac = window.setInterval(zkus, 30_000);

    return () => {
      window.removeEventListener("online", zkus);
      window.clearInterval(casovac);
    };
  }, [ukladani, uloz, konflikt, vyprselo]);

  // Neuložené klepnutí nesmí zmizet s omylem zavřenou kartou.
  useEffect(() => {
    if (ukladani === "ulozeno") return;
    const varuj = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", varuj);
    return () => window.removeEventListener("beforeunload", varuj);
  }, [ukladani]);

  // Stav se bere z vlastností jen při připojení. Tlačítko Zpět ale umí
  // stránku obnovit z mezipaměti routeru, se zápisem z doby, kdy se odešlo
  // — a první klepnutí by pak odeslalo celou starou sadu a novější výsledky
  // smazalo. Proto se po připojení načte čerstvý zápis; když se liší,
  // stránka změní `key` a obrazovka začne znovu z něj.
  const router = useRouter();
  useEffect(() => router.refresh(), [router]);

  useDisplejSviti();
  // Tiká pořád: i po zastavení času stárne údaj o startu a velení, a to
  // má být vidět. Lišta po zastavení drží naměřený čas sama (`konec`).
  const ted = useTed(true);

  /**
   * <b>Plánovaný start: čas, kdy se jet má</b> (nález K6, 28. 10. 2026).
   * Stav ze serveru i čas musí sedět — u běžící rozjížďky je oprava
   * dopředu „klepl jsem pozdě", ne „dnes ještě nestartujeme", a vrátit ji
   * mezi plánované by lišta hlásila jako konec jízdy.
   */
  const planovany = start != null && zapis.stav === "Planovana" && Date.parse(start) > ted;

  // Čím se koncept z telefonu liší od toho, co leží na serveru. Počítá se
  // z podoby, se kterou se stránka otevřela — `key` stránky se při změně
  // zápisu vymění, takže čerstvější už nebude.
  const rozdilyKonceptu = cizi
    ? rozdily(
        cizi,
        zapis.lode.map((l) => ({
          id: l.prihlaskaId,
          poradi: l.poradiVCili ?? null,
          kod: l.kod ?? null,
        })),
      )
    : [];

  const dojela = new Set(dojeti.map((d) => d.id));
  const zbyvaji = vsechny.filter((l) => !dojela.has(l.prihlaskaId) && !kody[l.prihlaskaId]);
  const dalsi = zbyvaji.filter((l) => !naVode(l));
  const zbyleVCili = zbyvaji.filter(naVode);

  // <b>Mřížka stojí, dokud lodě dojíždějí</b> (Filip, 10. 12. 2026), stejně
  // jako v appce (`app/…/cil.tsx`). Rozhodčí kouká na čáru a dlaždice hledá
  // po paměti, takže se mu po klepnutí nesmějí posunout. Dojetá loď nechá
  // na svém místě čárkovaný obrys, její kopie odletí na první řádek seznamu
  // dojetých (~0,3 s) a mřížka se přeskládá až po pěti vteřinách klidu —
  // vlnou, jedna dlaždice po druhé (posun 160 ms, vlna nejvýš 150 ms).
  const [drzene, setDrzene] = useState<number[]>([]);
  const klid = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (klid.current) clearTimeout(klid.current);
  }, []);

  // <b>Pomocník konec navrhuje, kdo velí, rozhoduje</b> (CI5). Bez odpovědi
  // serveru se chová jako dřív; pomocníka pak odmítne server větou.
  const [ukonceni, setUkonceni] = useState(ukonceniNacteno);
  const ukonuNavrhu = useRef(0);
  const ukoncujeTady = ukonceni?.smiUkoncit ?? true;
  const pruh = pruhNavrhu(ukonceni);
  const mujPraporek = !ukoncujeTady && ukonceni ? praporek(ukonceni) : null;
  const navrhni = async (ukon: UkonNavrhu) => {
    ukonuNavrhu.current += 1;
    try {
      const vysledek = await navrhAkce(serie, zavod, zapis.cislo, ukon);
      ukonuNavrhu.current += 1;
      if ("chyba" in vysledek) return setChyba(vysledek.chyba);
      setUkonceni(vysledek.ukonceni);
    } catch {
      setChyba("Návrh se nepodařilo odeslat. Zkus to znovu.");
    }
  };

  // <b>Tracker předřadí loď, která se řítí do cíle</b> (srovnání cíle,
  // bod 6), stejně jako appka: po jedné lodi, vlnou, ne do vteřiny po
  // klepnutí a vůbec ne, dokud na mřížce stojí obrysy.
  const [blizi, setBlizi] = useState<number[]>([]);
  const [predrazene, setPredrazene] = useState<number[]>([]);
  const klepnuto = useRef(0);
  useEffect(() => {
    let zivy = true;
    const zjisti = () => {
      const ukonu = ukonuNavrhu.current;
      return ctiCilAkce(serie, zavod, zapis.cislo)
        .then((v) => {
          if (!zivy || !v) return;
          setBlizi(v.blizi);
          // Úkon nad návrhem je novější než dotaz, který mezitím letěl.
          if (ukonu === ukonuNavrhu.current && v.ukonceni) setUkonceni(v.ukonceni);
        })
        .catch(() => {});
    };
    zjisti();
    const casovac = window.setInterval(zjisti, BLIZI_MS);
    return () => {
      zivy = false;
      window.clearInterval(casovac);
    };
  }, [serie, zavod, zapis.cislo]);
  const cekaji = sPredrazenim(vsechny, predrazene).filter(
    (l) => naVode(l) && !kody[l.prihlaskaId] && (!dojela.has(l.prihlaskaId) || drzene.includes(l.prihlaskaId)),
  );

  const mrizka = useRef<HTMLDivElement | null>(null);
  const seznam = useRef<HTMLOListElement | null>(null);
  const polohy = useRef<Map<string, DOMRect> | null>(null);
  const odlet = useRef<{ uzel: HTMLElement; kde: DOMRect } | null>(null);
  const zapamatujPolohy = () => {
    const el = mrizka.current;
    if (!el) return;
    polohy.current = new Map(
      [...el.querySelectorAll<HTMLElement>("[data-lod]")].map((d) => [d.dataset.lod!, d.getBoundingClientRect()]),
    );
  };
  useEffect(() => {
    if (drzene.length > 0) return;
    const cil = blizi.filter((id) => !dojela.has(id) && !kody[id] && lode.has(id) && naVode(lode.get(id)!));
    const dalsi = krokPredrazeni(predrazene, cil);
    if (dalsi === predrazene) return;
    const za = Math.max(KROK_PREDRAZENI_MS, klepnuto.current + PO_KLEPNUTI_MS - Date.now());
    const casovac = window.setTimeout(() => {
      zapamatujPolohy();
      setPredrazene(dalsi);
    }, za);
    return () => window.clearTimeout(casovac);
  });
  const pockejNaKlid = () => {
    klepnuto.current = Date.now();
    if (klid.current) clearTimeout(klid.current);
    klid.current = setTimeout(() => {
      klid.current = null;
      zapamatujPolohy();
      setDrzene([]);
    }, PREKRESLIT_PO_MS);
  };
  useLayoutEffect(() => {
    const pred = polohy.current;
    const leti = odlet.current;
    polohy.current = null;
    odlet.current = null;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let poradi = 0;
    for (const d of pred && mrizka.current ? mrizka.current.querySelectorAll<HTMLElement>("[data-lod]") : []) {
      if (!pred) break;
      const byla = pred.get(d.dataset.lod!);
      if (!byla) continue;
      const ted = d.getBoundingClientRect();
      const dx = byla.left - ted.left;
      const dy = byla.top - ted.top;
      if (dx || dy)
        d.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
          duration: 160,
          delay: Math.min(poradi++ * 20, 150),
          easing: "ease-out",
          fill: "backwards",
        });
    }
    // Kopie dojeté dlaždice doletí na první řádek seznamu — tam už nová
    // loď stojí, a objeví se, až kopie dosedne.
    const radek = seznam.current?.querySelector<HTMLElement>("li");
    const cil = radek?.getBoundingClientRect();
    if (leti && radek && cil) {
      const { uzel, kde } = leti;
      Object.assign(uzel.style, {
        position: "fixed",
        left: `${kde.left}px`,
        top: `${kde.top}px`,
        width: `${kde.width}px`,
        height: `${kde.height}px`,
        margin: "0",
        pointerEvents: "none",
        zIndex: "10",
      });
      document.body.append(uzel);
      const dx = cil.left + cil.width * 0.3 - (kde.left + kde.width / 2);
      const dy = cil.top + cil.height / 2 - (kde.top + kde.height / 2);
      const meritko = Math.min(1, cil.height / kde.height);
      uzel
        .animate(
          [
            { transform: "none", opacity: 1 },
            { transform: `translate(${dx}px, ${dy}px) scale(${meritko})`, opacity: 0.6 },
          ],
          { duration: LET_MS, easing: "ease-in-out", fill: "forwards" },
        )
        .finished.finally(() => uzel.remove());
      radek.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 160,
        delay: LET_MS - 120,
        fill: "backwards",
      });
    }
  }, [dojeti, drzene, predrazene]);

  const dojede = (id: number) => {
    // Čas se bere hned, ne až po uložení: rozhoduje okamžik klepnutí.
    const v = new Date().toISOString();
    // Lehké ťuknutí jako potvrzení klepnutí. Umí to Android; iPhone
    // v prohlížeči vibraci nepustí a nic se nestane.
    navigator.vibrate?.(12);
    const dlazdice = mrizka.current?.querySelector<HTMLElement>(`[data-lod="${id}"]`);
    if (dlazdice) {
      const uzel = dlazdice.cloneNode(true) as HTMLElement;
      uzel.removeAttribute("data-lod");
      uzel.setAttribute("aria-hidden", "true");
      odlet.current = { uzel, kde: dlazdice.getBoundingClientRect() };
    }
    if (naVode(lode.get(id)!)) setDrzene((p) => (p.includes(id) ? p : [...p, id]));
    pockejNaKlid();
    zmen([...dojeti, { id, v }], kody);
  };

  // Vrácená loď se vrátí do svého obrysu, je-li ještě vidět; jinak
  // naskočí na své místo v mřížce.
  const vratPosledni = () => {
    zapamatujPolohy();
    pockejNaKlid();
    zmen(dojeti.slice(0, -1), kody);
  };
  const naposledy = dojeti.length > 0 ? dojeti[dojeti.length - 1] : null;

  // Čísla míst a čísla v kategorii. Obojí počítá modul pravidel, protože
  // shoda mění obě řady naráz a rozejít se nesmí (K7).
  const cisla = cislaMist(dojeti);
  const radkyDojetych = radkyPoradi(dojeti);
  const cislaKategorii = cislaVKategoriich(dojeti, (id) => lode.get(id)!.kategorie);

  /**
   * Zastaví časomíru, nebo ji pustí znovu.
   *
   * <b>Nečeká na dopsaný papír</b> (Filip, 20. 10. 2026: *„lodě bez cíle
   * dopíšeme, ale čas už zastav"*). Rozjížďka je tím dojetá; zápis zůstává
   * otevřený a lodě se dopisují dál.
   */
  const prepniKonec = async (zastavit: boolean) => {
    const puvodni = konec;
    setKonec(zastavit ? new Date().toISOString() : null);
    try {
      const { chyba } = await konecAkce(serie, zavod, zapis.cislo, zastavit);
      if (chyba) {
        setKonec(puvodni);
        setChyba(chyba);
      }
    } catch {
      setKonec(puvodni);
      setChyba("Časomíru se nepodařilo přepnout. Zkus to znovu.");
    }
  };

  // Co rozhodčí vybral lodím bez dojezdu; kdo tu není, dostane DNF.
  const [volby, setVolby] = useState<VolbyUkonceni>({});

  /**
   * <b>Ukončí rozjížďku i s kódy</b> (CI2, Filip 15. 12. 2026). Nejdřív se
   * uloží sada, teprve pak se zastaví časomíra, stejně jako v appce: když
   * uložení selže, rozjížďka jede dál a nic není napůl.
   */
  const ukonci = async (zbyle: number[]) => {
    const nove = kodyPoUkonceni(kody, zbyle, volby);
    posledni.current = { dojeti, kody: nove };
    setKody(nove);
    zapamatuj(klic, { otisk, kdy: Date.now(), dojeti, kody: nove });
    if (await uloz()) await prepniKonec(true);
  };

  const ulozZnak = async (id: number, text: string) => {
    const znak = text.trim();
    if (znak === (znaky[id] ?? "")) return;
    try {
      const { chyba } = await znakAkce(serie, zavod, id, znak);
      if (chyba) return setChyba(chyba);
      setZnaky((z) => {
        const nove = { ...z };
        if (znak) nove[id] = znak;
        else delete nove[id];
        return nove;
      });
    } catch {
      setChyba("Znak se nepodařilo uložit. Zkus to znovu.");
    }
  };

  const pridejLod = async (formular: HTMLFormElement) => {
    const pole = new FormData(formular);
    const text = (klic: string) => String(pole.get(klic) ?? "").trim();
    try {
      const vysledek = await pridejLodAkce(serie, zavod, {
        nazev: text("nazev"),
        kategorie: text("kategorie"),
        majitelJmeno: text("jmeno"),
        majitelPrijmeni: text("prijmeni"),
        cisloPlachty: text("plachta") || null,
      });
      if ("chyba" in vysledek) return setChybaLodi(vysledek.chyba);
      setChybaLodi(null);
      setPridane((p) => [...p.filter((l) => l.prihlaskaId !== vysledek.lod.prihlaskaId), vysledek.lod]);
      formular.reset();
    } catch {
      setChybaLodi("Loď se nepodařilo přidat. Zkus to znovu.");
    }
  };

  const kodLodi = (id: number, kod: KodVysledku | null) => {
    const nove = { ...kody };
    if (kod) nove[id] = kod;
    else delete nove[id];
    zmen(dojeti, nove);
  };

  return (
    <div className="cil">
      {/* <b>Čí hodiny platí</b> (nález R19, rozhodnuto 28. 10. 2026).
          Filip: *„Velitelský čas je ale jeden, je v rukách hlavního
          startéra a nesmí být závislý."* Od Z1 (6. 12. 2026) se velení
          bere jen v appce; tady se ukazuje, kdo ho má, slovy appky. */}
      <p className="poznamka" role="status">
        {zapis.veliS ? (
          <>
            <b>Velíš ty</b> — start zapisuješ v appce.
          </>
        ) : zapis.velitel != null ? (
          <>
            Velí <b>{zapis.velitel}</b>.
          </>
        ) : (
          <>Startu zatím nikdo nevelí.</>
        )}{" "}
        Start, procedura a velení se ovládají v appce rozhodčího.{" "}
        <span className="cil-stari">
          Stav z {hodiny(nacteno)}
          {ted - Date.parse(nacteno) >= 60_000 && <> · před {stari(nacteno, ted)}</>}
        </span>{" "}
        <button type="button" className="maly" onClick={() => router.refresh()}>
          Načíst znovu
        </button>
      </p>
      <div className="cil-lista" role="status" aria-live="polite">
        <div className="cil-start">
          {/* <b>Tři stavy, ne dva</b> (nález K6, 28. 10. 2026), plus
              visící opakovač (ZPJ 29.2, 8. 11. 2026), který má přednost:
              nový čas startu neexistuje, dokud opakovač nesvěsí. */}
          {zapis.opakovacOd ? (
            <span>
              Visí první opakovač · <b className="cil-cas">nahoře {trvani(zapis.opakovacOd, ted)}</b>
            </span>
          ) : planovany && start ? (
            <span>
              Plánovaný start {hodiny(start)} ·{" "}
              <b className="cil-cas">za {doStartu(start, ted)}</b>
            </span>
          ) : start ? (
            <>
              <span>
                Start {hodiny(start)} ·{" "}
                {/* Po zastavení drží lišta naměřený čas, ne běžící. */}
                <b className="cil-cas">{trvani(start, konec ? Date.parse(konec) : ted)}</b>
                {konec && <span className="stitek dojeto"> dojeto {hodiny(konec)}</span>}
                {(zapis.opakovanychStartu ?? 0) > 0 && (
                  <>
                    {" "}
                    <span className="stitek">{zapis.opakovanychStartu}× odvolaný start</span>
                  </>
                )}
              </span>
              {/* <b>Zastavit čas, než je papír dopsaný</b> (Filip, 20. 10.
                  2026: *„hodilo by se mít možnost zastavit časomíru a říci,
                  že rozjížďka je odjetá… lodě bez cíle dopíšeme, ale čas už
                  zastav"*). Patří k cíli, ne ke startu, takže zůstává
                  i po Z1. Puštění zpátky je pod druhým klepnutím
                  s větou (CI4-2): vrací rozjížďku mezi jedoucí. */}
              {mujPraporek ? (
                !konec && (
                  <span className="cil-praporek">
                    {mujPraporek.veta && <span>{mujPraporek.veta}</span>}
                    {mujPraporek.ukon && (
                      <button type="button" className="maly zastavit-cas" onClick={() => void navrhni(mujPraporek.ukon!)}>
                        {mujPraporek.ukon === "Navrhnout" ? "⚑ Navrhnout zastavení" : "Vzít návrh zpět"}
                      </button>
                    )}
                  </span>
                )
              ) : konec ? (
                <DruheKlepnuti
                  shrnuti="Pustit časomíru znovu…"
                  veta="Rozjížďka se vrátí mezi jedoucí a čas poběží dál od startu. Dojezdy zůstanou."
                  tlacitko={`Pustit časomíru ${zapis.cislo}. rozjížďky znovu`}
                  nebezpecne={false}
                  akce={() => prepniKonec(false)}
                />
              ) : (
                <button
                  type="button"
                  className="maly zastavit-cas"
                  onClick={() => void prepniKonec(true)}
                >
                  Zastavit čas
                </button>
              )}
            </>
          ) : (
            <span>Start zatím není zapsaný.</span>
          )}
        </div>
        <span className={`cil-ulozeno ${ukladani}`}>
          {ukladani === "ukladam" ? "ukládám…" : ukladani === "chyba" ? "neuloženo" : "uloženo"}
        </span>
      </div>

      {/* Co by odeslání konceptu udělalo, se musí dát přečíst předtím, než
          se na to klepne. „Přesto odeslat" samo o sobě neříká, že přepíše
          uložený zápis — a při zápisu z vody je to rozdíl mezi opravou
          a ztraceným dojezdem (oponentura, 6. 10. 2026). */}
      {cizi && (
        <div className="hlaska chyba" role="alert">
          <p>
            V telefonu leží neodeslaný zápis z {hodiny(new Date(cizi.kdy).toISOString())} (
            {cizi.dojeti.length} dojetých). Zápis se mezitím změnil — mohl ho uložit druhý
            telefon.
          </p>
          {rozdilyKonceptu.length > 0 ? (
            <>
              <p>Odeslat ho znamená přepsat uložený zápis takhle:</p>
              <ul>
                {rozdilyKonceptu.map((r) => (
                  <li key={r.id}>
                    {lode.get(r.id)?.lod ?? `loď ${r.id}`} —{" "}
                    {r.proc === "chybi"
                      ? r.kod
                        ? `přibude s kódem ${r.kod.toUpperCase()}`
                        : `přibude na ${r.poradi}. místo`
                      : r.kod
                        ? `dostane kód ${r.kod.toUpperCase()}`
                        : `přejde na ${r.poradi}. místo`}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>Uložený zápis ho už obsahuje, takže odesílat není co.</p>
          )}
          <p>
            <button
              type="button"
              className="maly"
              onClick={() => {
                zmen(cizi.dojeti, cizi.kody as Record<number, KodVysledku>);
                setCizi(null);
              }}
            >
              Odeslat z telefonu a přepsat uložené
            </button>{" "}
            <button
              type="button"
              className="maly"
              onClick={() => {
                zahod(klic);
                setCizi(null);
              }}
            >
              Zahodit zápis z telefonu
            </button>
          </p>
        </div>
      )}

      {chyba && (
        <p className="hlaska chyba" role="alert">
          {chyba}{" "}
          {/* Konflikt je jiná situace než výpadek: opakovat tutéž sadu
              nepomůže, protože vychází ze starší podoby. Klepnutí zůstávají
              v telefonu a člověk rozhodne podle porovnání zápisů. */}
          {vyprselo ? (
            <>
              Klepnutí zůstávají v telefonu.{" "}
              <a
                href={`/prihlaseni?kam=${encodeURIComponent(
                  `/sprava/${serie}/vysledky/${zavod}/${zapis.cislo}/cil`,
                )}`}
              >
                Přihlásit se znovu
              </a>{" "}
              — po návratu se uloží samy.
            </>
          ) : konflikt ? (
            <>
              Tvoje klepnutí zůstávají v telefonu.{" "}
              <a href={`/sprava/${serie}/vysledky/${zavod}/${zapis.cislo}/porovnani`}>
                Porovnat zápisy
              </a>
            </>
          ) : (
            ukladani === "chyba" && (
              <>
                Klepnutí zůstávají v telefonu a zkusí odejít samy.{" "}
                <button type="button" className="maly" onClick={() => void uloz()}>
                  Uložit znovu
                </button>
              </>
            )
          )}
        </p>
      )}

      {!start && (
        <p className="poznamka">
          Start platí pro všechny kategorie. Bez něj jde dojezd zapsat taky,
          čas od startu se dopočítá, až ho hlavní startér zapíše v appce.
        </p>
      )}

      <section aria-labelledby="cil-na-vode">
        <h2 id="cil-na-vode">Na vodě</h2>
        {/* Poslední klepnutí a vrácení hned u mřížky, jako v appce: překlep
            se opravuje vteřinu po tom, co se stane. Pruh má místo od začátku,
            aby mřížka při prvním dojezdu neposkočila. */}
        <div className="cil-posledni" aria-live="polite">
          {naposledy ? (
            <>
              <span>
                <b>
                  {cisla[dojeti.length - 1]}. {lode.get(naposledy.id)?.lod}
                </b>{" "}
                {naposledy.v && <span className="cil-cas-dojezdu">{hodiny(naposledy.v)}</span>}
              </span>
              <button type="button" className="maly" onClick={vratPosledni}>
                Vrátit
              </button>
            </>
          ) : (
            <span className="cil-posledni-prazdny">Zatím nikdo nedojel</span>
          )}
        </div>
        {cekaji.length === 0 ? (
          <p className="prazdno">Všechny lodě mají dojezd nebo kód.</p>
        ) : (
          // Třída barevným okrajem, ne nadpisem — jako v appce (Filip, 8. 11.
          // 2026): každá řádka navíc ubere loď z dohledu.
          <div className="cil-lode" ref={mrizka}>
            {cekaji.map((l) =>
              dojela.has(l.prihlaskaId) ? (
                // Obrys dojeté lodi drží místo, aby se ostatní terče nehnuly.
                <span
                  key={l.prihlaskaId}
                  className={`cil-lod cil-lod-obrys znak-${slugTridy(l.kategorie)}`}
                  data-lod={l.prihlaskaId}
                  aria-label={`${l.lod} — dojela`}
                >
                  {l.lod}
                </span>
              ) : (
                <TlacitkoLodi
                  key={l.prihlaskaId}
                  lod={l}
                  znak={znaky[l.prihlaskaId]}
                  blizi={predrazene.includes(l.prihlaskaId)}
                  onClick={dojede}
                />
              ),
            )}
          </div>
        )}
      </section>

      {/* <b>Praporek od pomocníka</b> (CI5). Pod mřížkou jako v appce:
          přijde sám a dlaždice pod palcem se nesmí pohnout. */}
      {pruh && ukoncujeTady && !konec && (
        <div className="hlaska cil-navrh" role="status">
          <b>⚑ {pruh}</b>
          <span className="cil-volby">
            <button
              type="button"
              onClick={() => {
                const dialog = document.querySelector<HTMLDetailsElement>(".cil-ukoncit");
                if (!dialog) return;
                dialog.open = true;
                dialog.scrollIntoView({ block: "center" });
              }}
            >
              Ukončit rozjížďku…
            </button>
            <button type="button" onClick={() => void navrhni("JesteNe")}>
              Ještě ne
            </button>
          </span>
        </div>
      )}

      {dalsi.length > 0 && (
        <details className="cil-dalsi">
          <summary>Další lodě ročníku ({dalsi.length})</summary>
          <p className="poznamka">
            Na regatu nepřihlášené. Klepnutím dostane loď dojezd a zápis ji na
            regatu přihlásí.
          </p>
          <div className="cil-lode">
            {dalsi.map((l) => (
              <TlacitkoLodi key={l.prihlaskaId} lod={l} onClick={dojede} />
            ))}
          </div>
        </details>
      )}

      <section aria-labelledby="cil-dojete">
        <div className="cil-nadpis">
          <h2 id="cil-dojete">Dojeté ({dojeti.length})</h2>
        </div>
        {dojeti.length === 0 ? (
          <p className="prazdno">Zatím nikdo.</p>
        ) : (
          // <b>Od posledního dojezdu</b> (Filip, 10. 12. 2026: *„aby jsme
          // viděli, jak nám přibývají ty lodě"*). Nová loď přibude nahoře,
          // kam doletí její dlaždice. Šipky míří, kam se řádka pohne:
          // nahoru je pozdější místo, dolů dřívější.
          <ol className="cil-poradi" ref={seznam}>
            {radkyDojetych.map((radka, r) => ({ radka, r })).reverse().map(({ radka, r }) => {
              const shoda = radka.mista.length > 1;
              const jmena = radka.mista.map((d) => lode.get(d.id)!.lod).join(" a ");
              const prvni = radka.mista[0];
              const vybrana = radka.mista.findIndex((d) => d.id === rozbaleny);
              return (
                // <b>Shoda je jedna řádka se dvěma jmény</b> a jedním číslem,
                // stejně jako v appce (CI4-3, Filip 15. 12. 2026).
                <li key={prvni.id}>
                  <span className="cil-misto">{cisla[radka.od]}.</span>
                  <span className="cil-jmena">
                    {radka.mista.map((d, i) => {
                      const l = lode.get(d.id)!;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          className="cil-jmeno"
                          aria-expanded={rozbaleny === d.id}
                          onClick={() => setRozbaleny(rozbaleny === d.id ? null : d.id)}
                        >
                          {l.lod}
                          <small>
                            {l.kategorie} {cislaKategorii[radka.od + i]}.
                          </small>
                        </button>
                      );
                    })}
                    {shoda && (
                      <span className="cil-shoda">
                        dojely spolu, body se dělí (A7){" "}
                        <button
                          type="button"
                          aria-label={`Rozdělit shodu ${jmena}`}
                          onClick={() => zmen(rozdelRadku(dojeti, r), kody)}
                        >
                          rozdělit
                        </button>
                      </span>
                    )}
                  </span>
                  <span className="cil-cas">
                    {prvni.v && start ? trvani(start, Date.parse(prvni.v)) : ""}
                  </span>
                  <span className="cil-opravy">
                    <button
                      type="button"
                      aria-label={`${jmena} o místo dál`}
                      disabled={r === radkyDojetych.length - 1}
                      onClick={() => zmen(posunRadku(dojeti, r, 1), kody)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label={`${jmena} o místo dřív`}
                      disabled={r === 0}
                      onClick={() => zmen(posunRadku(dojeti, r, -1), kody)}
                    >
                      ↓
                    </button>
                  </span>
                  {/* <b>Opravy, které se na řádku nevejdou</b> (CI4-4): shoda
                      je vzácná a „=" sedělo vedle šipek, kam palec míří
                      nejčastěji. Teď je za klepnutím na jméno, jako v appce. */}
                  {vybrana >= 0 && (
                    <span className="cil-zpet">
                      {radka.od + vybrana > 0 && (
                        <button
                          type="button"
                          className="cil-shodne"
                          onClick={() => {
                            setRozbaleny(null);
                            zmen(prepniShodu(dojeti, radka.od + vybrana), kody);
                          }}
                        >
                          {vybrana > 0
                            ? "Zrušit shodu s předchozí"
                            : `Dojela shodně s předchozí (${lode.get(dojeti[radka.od - 1].id)!.lod})`}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setRozbaleny(null);
                          zmen(odeberMisto(dojeti, radka.od + vybrana), kody);
                        }}
                      >
                        ✕ {lode.get(radka.mista[vybrana].id)!.lod} zpátky na vodu
                      </button>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Pod seznamem dojetých jako v appce, ne v liště: ta je přilepená
          nahoře a rozbalený seznam lodí by zakryl celou obrazovku. */}
      {mujPraporek && start && !konec && (
        <p className="poznamka">
          Rozjížďku ukončuje, kdo velí{ukonceni?.rozhoduje ? `: ${ukonceni.rozhoduje}` : ""}. Když už nikdo
          další nedojede, navrhni zastavení nahoře; tvůj zápis se ukládá zvlášť.
        </p>
      )}
      {ukoncujeTady && start && !konec && !planovany && !zapis.opakovacOd && (
        <DruheKlepnuti
          trida="cil-ukoncit"
          shrnuti="Ukončit rozjížďku…"
          veta={
            zbyleVCili.length > 0
              ? "Když už nikdo další nedojede: časomíra se zastaví a lodím bez dojezdu se zapíše vybraný kód. Opravit ho jde i potom. Máš dojezdy ještě na papíře? Použij Zastavit čas, ten kódy nezapíše."
              : "Všechny lodě mají dojezd nebo kód. Časomíra se zastaví."
          }
          tlacitko={napisUkonceni(zapis.cislo, zbyleVCili.map((l) => l.prihlaskaId), volby)}
          nebezpecne={false}
          akce={() => ukonci(zbyleVCili.map((l) => l.prihlaskaId))}
        >
          {zbyleVCili.length > 0 && (
            <ul className="cil-zbyle">
              {zbyleVCili.map((l) => (
                <li key={l.prihlaskaId}>
                  <span className="cil-jmeno">
                    {l.lod}
                    <small>{[l.cisloPlachty, l.kategorie].filter(Boolean).join(" · ")}</small>
                  </span>
                  <span className="cil-volby">
                    {KODY_UKONCENI.map((k) => (
                      <button
                        type="button"
                        key={k}
                        aria-label={`${l.lod}: ${k.toUpperCase()}, ${popisyKodu[k]}`}
                        aria-pressed={kodPriUkonceni(l.prihlaskaId, volby) === k}
                        onClick={() => setVolby((v) => ({ ...v, [l.prihlaskaId]: k }))}
                      >
                        {k.toUpperCase()}
                      </button>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DruheKlepnuti>
      )}

      <details className="cil-znaky">
        <summary>Poznávací znaky</summary>
        <p className="poznamka">
          Na čem se u cíle domluvíte — barva spinakru, bez čísla na plachtě.
          Znak stojí na tlačítku lodi a platí pro celou regatu. Ukládá se po
          opuštění pole.
        </p>
        {vsechny.some((l) => l.naRegate) ? (
          <ul>
            {vsechny
              .filter((l) => l.naRegate)
              .map((l) => (
                <li key={l.prihlaskaId}>
                  <label htmlFor={`znak-${l.prihlaskaId}`} className="cil-jmeno">
                    {l.lod}
                    {l.cisloPlachty && <small>{l.cisloPlachty}</small>}
                  </label>
                  <input
                    id={`znak-${l.prihlaskaId}`}
                    type="text"
                    maxLength={60}
                    defaultValue={znaky[l.prihlaskaId] ?? ""}
                    onBlur={(e) => void ulozZnak(l.prihlaskaId, e.currentTarget.value)}
                  />
                </li>
              ))}
          </ul>
        ) : (
          <p className="prazdno">
            Znak jde dát lodím přihlášeným na regatu. Zatím tu žádná není.
          </p>
        )}
      </details>

      <details className="cil-nova">
        <summary>Nová loď</summary>
        <p className="poznamka">
          Loď, která v ročníku ještě není. Přidáním se přihlásí na regatu
          a dostane tlačítko. Majitel je povinný, protože stojí ve výsledcích
          vedle lodi.
        </p>
        <form
          className="formular"
          onSubmit={(e) => {
            e.preventDefault();
            void pridejLod(e.currentTarget);
          }}
        >
          <label>
            Název lodi
            <input name="nazev" required maxLength={120} />
          </label>
          <label>
            Kategorie
            <select name="kategorie" required defaultValue="">
              <option value="" disabled>
                vyber
              </option>
              {[...new Set(vsechny.map((l) => l.kategorie))].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Jméno majitele
            <input name="jmeno" required maxLength={80} autoComplete="off" />
          </label>
          <label>
            Příjmení majitele
            <input name="prijmeni" required maxLength={80} autoComplete="off" />
          </label>
          <label>
            Číslo plachty <span className="poznamka">nepovinné</span>
            <input name="plachta" maxLength={20} autoComplete="off" />
          </label>
          {chybaLodi && (
            <p className="hlaska chyba" role="alert">
              {chybaLodi}
            </p>
          )}
          <button type="submit">Přidat loď</button>
        </form>
      </details>

      {/* Zavřené, dokud se jezdí: kódy přicházejí na řadu až po dojezdu
          a mezi tlačítky lodí by jen překážely. */}
      <details className="cil-kody">
        <summary>Po dojezdu — kódy lodím, které nedojely</summary>
        {cekaji.length === 0 && Object.keys(kody).length === 0 ? (
          <p className="prazdno">Všechny lodě dojely.</p>
        ) : (
          <ul>
            {cekaji.map((l) => (
              <li key={l.prihlaskaId}>
                <span className="cil-jmeno">{l.lod}</span>
                <span className="cil-volby">
                  {KODY_PO_DOJEZDU.map((k) => (
                    <button
                      type="button"
                      key={k}
                      aria-label={`${l.lod}: ${k.toUpperCase()}, ${popisyKodu[k]}`}
                      title={popisyKodu[k]}
                      onClick={() => kodLodi(l.prihlaskaId, k)}
                    >
                      {k.toUpperCase()}
                    </button>
                  ))}
                </span>
              </li>
            ))}
            {vsechny
              .filter((l) => kody[l.prihlaskaId])
              .map((l) => (
                <li key={l.prihlaskaId} className="ma-kod">
                  <span className="cil-jmeno">{l.lod}</span>
                  <span className="cil-volby">
                    <b>{kody[l.prihlaskaId].toUpperCase()}</b>
                    <button
                      type="button"
                      aria-label={`Zrušit kód lodi ${l.lod}`}
                      onClick={() => kodLodi(l.prihlaskaId, null)}
                    >
                      zrušit
                    </button>
                  </span>
                </li>
              ))}
          </ul>
        )}
      </details>
    </div>
  );
}

/**
 * Tlačítko lodi v cíli. Pod jménem domluvený znak, když je, jinak číslo
 * plachty — hlídač volá jméno, ale zapisovatel hledá očima i podle znaku.
 */
function TlacitkoLodi({
  lod,
  znak,
  blizi,
  onClick,
}: {
  lod: ZapisLod;
  znak?: string;
  /** Tracker ji vidí blízko cílové čáry — štítek v rohu. */
  blizi?: boolean;
  onClick: (id: number) => void;
}) {
  const pod = [znak, lod.cisloPlachty].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      className={`cil-lod znak-${slugTridy(lod.kategorie)}${blizi ? " cil-lod-blizi" : ""}`}
      data-lod={lod.prihlaskaId}
      aria-label={[lod.lod, blizi ? "blíží se k cíli" : null, pod, lod.kategorie].filter(Boolean).join(", ")}
      onClick={() => onClick(lod.prihlaskaId)}
    >
      {blizi && <span className="cil-lod-stitek" aria-hidden="true">blíží se</span>}
      {lod.lod}
      {pod && <small>{pod}</small>}
    </button>
  );
}

/** Celá sada pro API: dojeté s pořadím a časem, zbylé s kódem. */
function radky(dojeti: Dojezd[], kody: Record<number, KodVysledku>): ZapisRadek[] {
  const cisla = cislaMist(dojeti);
  return [
    ...dojeti.map((d, i) => ({
      prihlaskaId: d.id,
      poradiVCili: cisla[i],
      kod: null,
      dojezdV: d.v,
    })),
    ...Object.entries(kody).map(([id, kod]) => ({
      prihlaskaId: Number(id),
      poradiVCili: null,
      kod,
    })),
  ];
}

/** Hodiny startu v místním čase Orlíku, ať je telefon nastavený jakkoliv. */
function hodiny(iso: string) {
  return new Date(iso).toLocaleTimeString("cs-CZ", { timeZone: "Europe/Prague" });
}

/** Čas od startu jako h:mm:ss. Záporný (špatný start) se neukazuje. */
function trvani(start: string, konec: number) {
  const sekundy = Math.floor((konec - Date.parse(start)) / 1000);
  if (sekundy < 0) return "";
  const h = Math.floor(sekundy / 3600);
  const m = Math.floor((sekundy % 3600) / 60);
  const s = sekundy % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Kolik zbývá do plánovaného startu, jako h:mm:ss (nález K6, 28. 10.
 * 2026). Rozjížďku rozjíždí klepnutí startéra, ne hodiny — po uplynutí
 * plánovaného času už lišta plánovaný start neukazuje vůbec, protože
 * odpovídá na jinou otázku než „kolik se jede".
 */
function doStartu(start: string, ted: number) {
  return trvani(new Date(ted).toISOString(), Date.parse(start));
}

/** Stáří údaje slovy: „3 min", „1 h 20 min". */
function stari(iso: string, ted: number) {
  const minuty = Math.floor((ted - Date.parse(iso)) / 60_000);
  if (minuty < 60) return `${minuty} min`;
  return `${Math.floor(minuty / 60)} h ${minuty % 60} min`;
}

/** Aktuální čas po sekundách, jen když je co odpočítávat. */
function useTed(bezi: boolean) {
  const [ted, setTed] = useState(() => Date.now());
  useEffect(() => {
    if (!bezi) return;
    const casovac = window.setInterval(() => setTed(Date.now()), 1000);
    return () => window.clearInterval(casovac);
  }, [bezi]);
  return ted;
}

/**
 * Displej nezhasne, dokud je obrazovka otevřená. Na vodě se na telefon
 * mezi dojezdy nesahá a odemykat ho, když se blíží loď, je pozdě.
 * Prohlížeč bez podpory to tiše přeskočí.
 */
function useDisplejSviti() {
  useEffect(() => {
    let zamek: WakeLockSentinel | null = null;
    const zamkni = async () => {
      try {
        zamek = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {
        // Úsporný režim nebo zamítnuté oprávnění. Obrazovka funguje i tak.
      }
    };
    // Zámek se po přepnutí aplikace ztratí, po návratu se vezme znovu.
    const priNavratu = () => {
      if (document.visibilityState === "visible") void zamkni();
    };
    void zamkni();
    document.addEventListener("visibilitychange", priNavratu);
    return () => {
      document.removeEventListener("visibilitychange", priNavratu);
      void zamek?.release();
    };
  }, []);
}
