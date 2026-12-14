import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Modal, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Baterie } from '@/components/baterie';
import { Odpocet } from '@/components/odpocet';
import { PrepinacKategorii } from '@/components/prepinac-kategorii';
import { PruhUznani } from '@/components/pruh-uznani';
import { Sdilet, sRokem } from '@/components/sdilet';
import {
  Akce,
  Chyba,
  Karta,
  Nacitani,
  Nadpis,
  Prazdno,
  Sekce,
  Stav,
  procNejsouVysledky,
} from '@/components/ui';
import { useData } from '@/hooks/use-data';
import { useTheme } from '@/hooks/use-theme';
import { barvaTridy } from '@/lib/tridy';
import {
  nactiJa,
  nactiPolohy,
  nactiVeleni,
  prevezmiVeleni,
  nactiZavod,
  nactiZapis,
  nactiPredcasneStarty,
  nactiNavrhyStartu,
  nactiTrat,
  type ZapisLod,
  ohlasRozjizdku,
  nactiTresty,
  zrusRozjizdku,
  vratKonecDne,
  OdmitnutoServerem,
  type UcastLodi,
  type Veleni,
  type VysledekZavodu,
  type ZavodDetail,
} from '@/lib/api';
import { pismoNaVyplni } from '@/lib/kontrast';
import { jePouzePomocnik, veliTady } from '@/lib/role';
import { baterieProcent, obnovBaterii } from '@/lib/tracker/baterie';
import {
  cekajiciUkony,
  sCekajicimi,
  vyprazdniFrontu,
  zahodRozjizdku,
  zaradUkon,
  type UkonProcedury,
  type UkonStartuVeFronte,
} from '@/lib/fronta-startu';
import { PROCEDURA_S, DUVODY_ZRUSENI, stavStartu } from '@/lib/start';
import { rozsah } from '@/lib/datum';
import { body } from '@/lib/body';
import { useZamekRestartu } from '@/lib/restart';
import {
  DUVODY_KONCE_DNE,
  NAZVY_DUVODU,
  dusledkyKonce,
  jeDenRegaty,
  jePosledniDen,
  type DuvodKonceDne,
  type KonecDne,
} from '@/lib/konec-dne';
import {
  cekajiciKonec,
  posliKonec,
  zahodKonec,
  zaradKonec,
  type CekajiciKonec,
  type VysledekOdeslani,
} from '@/lib/konec-dne-fronta';
import {
  cekajiciNaVode,
  klicUkonu,
  navrhyDoPanelu,
  posliNaVode,
  predcasneDoPruhu,
  trestyDoPruhu,
  zaradNaVode,
  type CekajiciNaVode,
} from '@/lib/na-vode-fronta';

/**
 * Jak často se zkouší odeslat podržený úkon. Deset vteřin: na vodě signál
 * přichází a odchází po chvílích, a častější dotazy by jen vybíjely
 * telefon, který musí vydržet celý závodní den.
 */
const POKUS_MS = 10_000;

/** Jak často se obnovují návrhy pomocníka (ST10-3): živě, ne až večer. */
const NAVRHY_MS = 5_000;

/**
 * Jak často se velitel ptá, kolik lodí vysílá polohu.
 *
 * Patnáct vteřin. Server si snímek drží pět v cache (popis endpointu
 * `/polohy`), takže častější dotaz by byl dotaz o tomtéž — a odpověď
 * stárne pomaleji než odpočet: že loď přestala vysílat, se pozná podle
 * stáří polohy, ne podle vteřiny dotazu.
 */
const POLOHY_MS = 15_000;

/**
 * Jak často si velitel tiše obnoví detail regaty. <b>Po cizí akci se
 * obrazovka dřív neobnovila nikdy</b> (SCENARE-OVLADANI.md) — konec dne,
 * který dal pořadatel z břehu, by velitel u vody neuviděl ani neslyšel,
 * dokud by obrazovku nestáhl dolů. Půl minuty: konec dne se nehlásí na
 * vteřinu, a detail regaty je větší dotaz než polohy.
 */
const OBNOVA_MS = 30_000;

export default function Zastavka() {
  const { slug, zavod, rizeni } = useLocalSearchParams<{
    slug: string;
    zavod: string;
    rizeni?: string;
  }>();
  const t = useTheme();
  const router = useRouter();
  const { data, chyba, nacita, obnov, obnovTise } = useData(
    () => nactiZavod(slug, zavod),
    [slug, zavod],
    // Při nasazení vrací server chvíli 404; panel startu kvůli tomu
    // nesmí zmizet (kontrola 29. 11. 2026).
    { nullDrziStara: true },
  );
  const { data: ja } = useData(nactiJa);

  // <b>Spodní plachty musí minout ukazatel domů.</b> `paddingBottom: 24`
  // bylo méně než jeho 34 bodů, takže poslední řádek obou nabídek ležel
  // pod ním — změřeno 7. 11. 2026 na simulátoru: obsah končil 24 bodů
  // nad hranou obrazovky, ukazatel zabírá 34.
  const okraje = useSafeAreaInsets();

  // Čím server poslední úkon <b>odmítl</b>. Není to „nepovedlo se
  // odeslat" — to si appka podrží a zkouší dál; tohle je věta pravidla
  // („Rozjížďka už jede. Na nový start je všeobecné odvolání."), a tu
  // musí rozhodčí vidět, protože opakování by nepomohlo.
  const [chybaStartu, setChybaStartu] = useState<string | null>(null);

  // <b>Co appka drží, dokud to neprojde.</b> Čte se ze souboru, takže to
  // přežije i konec appky: start, který se nedoručil, se nesmí ztratit
  // s procesem.
  // Jedna fronta pro všechny úkony startu (`fronta-startu.ts`, ST5):
  // druhý úkon bez signálu už nepřepíše první.
  const [ceka, setCeka] = useState<UkonStartuVeFronte[]>(() => cekajiciUkony(slug, zavod));
  const cekaNeco = ceka.length > 0;
  // Proč fronta stojí: bez signálu, nebo vypršelé přihlášení — to druhé
  // síť nespraví a rozhodčí to musí slyšet jinými slovy.
  const [stojiFronta, setStojiFronta] = useState<'sit' | 'prihlaseni' | null>(null);
  // Neodeslaný úkon startu dosílá jen tahle obrazovka; restart by ho
  // nechal ležet, dokud se sem velitel nevrátí.
  useZamekRestartu('cekajici-ukon', cekaNeco);

  // <b>Jedeme do přístavu, který ještě neodešel</b> (`konec-dne-fronta.ts`).
  // Čte se z fronty, takže přežije i zabití appky; restart počká, dokud
  // ho obrazovka nedošle — dosílá ho jen ona, stejně jako úkon startu.
  const [cekaKonec, setCekaKonec] = useState<CekajiciKonec | null>(() =>
    cekajiciKonec(slug, zavod),
  );
  useZamekRestartu('konec-dne', cekaKonec !== null);
  // Co server po doručení konce dne řekl („Rozjížďka 4 je odložená…“).
  const [vetaKonce, setVetaKonce] = useState<string | null>(null);
  const [plachtaKonce, setPlachtaKonce] = useState(false);
  const [konciRegata, setKonciRegata] = useState(false);
  // <b>Doručený konec, než dorazí data.</b> Po odeslání karta jinak na
  // okamžik spadla zpátky na „Pojede se další?“ — a bez signálu tam
  // zůstala, i když server konec vzal (kontrola 29. 11. 2026).
  const [dorucenyKonec, setDorucenyKonec] = useState<KonecDne | null>(null);
  useEffect(() => {
    if (data?.konecDne) setDorucenyKonec(null);
  }, [data?.konecDne]);

  const delkaS = (data?.delkaProceduryMin ?? PROCEDURA_S / 60) * 60;

  // Rozjížďky, jak je vidí odpočet: s dosazeným čekajícím úkonem. Tím
  // odpočet běží z hodin telefonu, ne z toho, co stihl potvrdit server
  // — první pravidlo pyramidy autority.
  const rozjizdky = sCekajicimi(data?.rozjizdky ?? [], ceka, delkaS);

  // <b>Tresty se čtou k té rozjížďce, kterou drí panel</b> — tedy
  // k té, co se jede, nebo k nejbližší plánované. Jiné číslo by
  // znamenalo pruh, který patří jinam než dlaždice nad ním.
  const cisloVPanelu = stavStartu(rozjizdky, Date.now(), delkaS)?.cislo ?? null;
  const { data: tresty, obnov: obnovTresty } = useData(
    () => (cisloVPanelu === null ? Promise.resolve(null) : nactiTresty(slug, zavod, cisloVPanelu)),
    [slug, zavod, cisloVPanelu],
  );

  /**
   * <b>Obrazovka velitele je pracovní, ne čtenářská</b> (Filip, 7. 11.
   * 2026: *„ten seznam je tam zbytečný, stačí, aby okno končilo tím,
   * tresty na trati"*, a 8. 11.: *„tohle je taky zbytečný"* o velkém
   * nadpisu s datem).
   *
   * <b>Váže se to na velení, ne na rozjížďku v panelu.</b> Do 8. 11.
   * 2026 tu stálo `&& cisloVPanelu !== null` a mezi zrušením rozjížďky
   * a ohlášením další — tedy ve chvíli, kdy žádná v panelu není —
   * obrazovka na okamžik spadla zpátky do čtenářské podoby i s pořadím
   * (Filip: *„furt je tam tohle"*). Panel přitom pořád něco ukazuje:
   * nabídku *Pojede se další?*.
   *
   * Startovní listina i výsledky patří tomu, kdo regatu čte. Veliteli,
   * který zrovna drží rozjížďku, jsou k ničemu — lodě má v dlaždicích
   * cíle a ve výběru k trestu, a body z minulých rozjížděk u startu
   * nepotřebuje (tatáž úvaha jako v `docs/APPKA-PORADI-PRACI.md`:
   * *„Výsledky na obrazovku rozhodčího nepatří"*). Zabíraly jen místo
   * pod pruhem trestů na trati, který je to poslední, co má vidět.
   *
   * Platí jen pro velitele a jen s rozjížďkou v panelu: čtenář regaty
   * ani velitel mezi rozjížďkami o nic nepřijdou.
   */
  //
  // <b>Kdy a komu</b> (konzilium 9. 12. 2026,
  // `docs/konzilium/rozcestnik-appky/ZAVER.md`, bod A-2): jedna hodnota
  // `ridim` = smí řídit <i>tuhle</i> regatu ∧ je den regaty ∧ přišel
  // dlaždicí *Velím regatě* (`?rizeni=1`). Dřív stačila role kdekoliv,
  // takže ze Sledování se pořadatel octl v řízení cizí, loňské regaty
  // a výsledky žádné neviděl. Jak řízení vypadá, se tím nemění (pravidlo 7).
  //
  // Dokud detail nedorazil, platí vstup a právo: okno se ověří hned, jak
  // přijde datum, a do té doby obrazovka jen načítá.
  const ridim =
    rizeni === '1' &&
    veliTady(ja ?? null, slug, zavod) &&
    (data ? jeDenRegaty(data.datum, data.datumKonce, Date.now()) : true);
  const uVody = ridim;
  // <b>Pomocník na startu jen navrhuje</b> (ST10-1, Filip 14. 12. 2026):
  // panel velitele nevidí, dostane dvě dlaždice a jeho klepnutí jde
  // veliteli jako návrh. Dnes rozhoduje příznak pomocníka (jen pomocník,
  // bez role); až bude velení podle pořadí (ST3), rozhodne
  // `veliTentoTelefon`. `velim` je zbytek: kdo smí řídit a není jen pomocník.
  const jenPomocnik = ridim && jePouzePomocnik(ja ?? null, slug, zavod);
  const velim = ridim && !jenPomocnik;

  // <b>Kolik lodí vysílá polohu</b> — řádek v panelu startu z návrhu.
  // Ptá se jen velitel a jen tehdy, když panel něco drží: čtenáři regaty
  // je to jedno a endpoint je navíc pod `/sprava`.
  //
  // Patnáct vteřin: server si snímek drží pět v cache, takže častější
  // dotaz by byl dotaz o tomtéž, a odpověď stárne pomaleji než odpočet.
  const [polohy, setPolohy] = useState<{ vysila: number; celkem: number } | null>(null);
  useEffect(() => {
    if (!uVody) {
      setPolohy(null);
      return;
    }
    let zivy = true;
    const nacti = async () => {
      try {
        const s = await nactiPolohy(slug, zavod);
        if (!zivy || !s) return;
        // „Vysílá" je čerstvá poloha, ne jakákoliv: loď, která se ozvala
        // naposledy před deseti minutami, nevysílá — a právě na tu se
        // rozhodčí ptá.
        setPolohy({
          vysila: s.lode.filter((l) => l.stav === 'Cerstva').length,
          celkem: s.lode.length,
        });
      } catch {
        // Trackování je pomůcka, ne podmínka startu. Mlčky dál.
      }
    };
    void nacti();
    const id = setInterval(() => void nacti(), POLOHY_MS);
    return () => {
      zivy = false;
      clearInterval(id);
    };
  }, [uVody, slug, zavod]);

  // <b>Tichá obnova</b>: při návratu na obrazovku (z cíle, kde se
  // rozjížďka ukončila), při návratu appky z pozadí a veliteli i průběžně.
  // Bez ní se o cizím konci dne — nebo o vlastní dojeté rozjížďce —
  // obrazovka dozvěděla jen stažením dolů.
  const prvniFokus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (prvniFokus.current) {
        prvniFokus.current = false;
        return;
      }
      // Zkrácení dráhy (ST6) se řadí do téže fronty z obrazovky trati.
      // Co tam zůstalo neodeslané, převezme po návratu panel a pošle samo.
      setCeka(cekajiciUkony(slug, zavod));
      void obnovTise();
    }, [obnovTise, slug, zavod]),
  );
  useEffect(() => {
    const posluchac = AppState.addEventListener('change', (stavAppky) => {
      if (stavAppky === 'active') void obnovTise();
    });
    const id = uVody ? setInterval(() => void obnovTise(), OBNOVA_MS) : null;
    return () => {
      posluchac.remove();
      if (id) clearInterval(id);
    };
  }, [uVody, obnovTise]);

  // <b>Zadání úkonu nečeká na odpověď.</b> Zapíše se do fronty a odpočet
  // se rozjede hned; odesílá se vedle (efekt níž). Dřív se čekalo na
  // server a bez signálu se po zmáčknutí neobjevilo nic.
  const zarad = (u: Omit<UkonStartuVeFronte, 'serie' | 'zavod' | 'kdy'>) => {
    zaradUkon({ serie: slug, zavod, kdy: Date.now(), ...u });
    setCeka(cekajiciUkony(slug, zavod));
    setChybaStartu(null);
  };
  const zadej = (cislo: number, druh: UkonProcedury, novyStart?: number) =>
    zarad({
      cislo,
      druh,
      // Odklad s novým časem je jedno tělo: čas poslaný zvlášť mohl dorazit
      // dřív a odklad ho pak smazal.
      startV:
        druh === 'Odlozit' && novyStart !== undefined ? new Date(novyStart).toISOString() : null,
    });

  // Odesílání fronty. Zkusí hned a pak každých pár vteřin, dokud to
  // neprojde — na vodě signál přichází a odchází. Jeden pokus naráz: dva
  // souběžné by poslaly tentýž úkon dvakrát a pořadí by se rozsypalo.
  const posilaFrontu = useRef(false);
  useEffect(() => {
    if (!cekaNeco) {
      setStojiFronta(null);
      return;
    }
    let zivy = true;

    const zkus = async () => {
      if (posilaFrontu.current) return;
      posilaFrontu.current = true;
      try {
        const v = await vyprazdniFrontu(slug, zavod);
        if (!zivy) return;
        setCeka(cekajiciUkony(slug, zavod));
        setStojiFronta(v.stoji);
        // <b>Server odpověděl a odmítl.</b> Opakování by nepomohlo; úkon
        // z fronty zmizel a důvod jde na obrazovku.
        if (v.odmitnuto.length > 0) setChybaStartu(v.odmitnuto.at(-1)!);
        if (v.odeslano > 0 || v.odmitnuto.length > 0) obnov();
      } finally {
        posilaFrontu.current = false;
      }
    };

    void zkus();
    const id = setInterval(() => void zkus(), POKUS_MS);
    return () => {
      zivy = false;
      clearInterval(id);
    };
  }, [cekaNeco, slug, zavod, obnov]);

  // <b>Odesílání konce dne.</b> Až po podrženém úkonu procedury: konec dne
  // doručený před odkladem by na serveru narazil na proceduru, která
  // podle něj pořád běží. Jeden pokus naráz — přímé volání nemá časový
  // limit a dva souběžné by si jen překážely.
  const posilaKonec = useRef(false);
  // Pokus, který zrovna letí — vrácení na něj musí počkat (viz `vratit`).
  const pokusKonce = useRef<Promise<VysledekOdeslani> | null>(null);
  useEffect(() => {
    if (!cekaKonec || cekaNeco) return;
    let zivy = true;

    const zkus = async () => {
      if (posilaKonec.current) return;
      posilaKonec.current = true;
      try {
        const pokus = posliKonec(slug, zavod);
        pokusKonce.current = pokus;
        const v = await pokus;
        if (!zivy) return;
        if (v.co === 'odeslano') {
          setCekaKonec(null);
          setVetaKonce(v.odpoved.veta);
          setDorucenyKonec(v.odpoved.konec ?? null);
          void obnov();
        } else if (v.co === 'odmitnuto') {
          // Server odpověděl pravidlem (rozjížďka jede, procedura běží…):
          // karta se vrátí a věta jde nahoru, opakování by nepomohlo.
          setCekaKonec(null);
          setChybaStartu(v.proc);
          void obnov();
        } else if (v.co === 'nic') {
          setCekaKonec(null);
        }
      } finally {
        posilaKonec.current = false;
        pokusKonce.current = null;
      }
    };

    void zkus();
    const id = setInterval(() => void zkus(), POKUS_MS);
    return () => {
      zivy = false;
      clearInterval(id);
    };
  }, [cekaKonec, cekaNeco, slug, zavod, obnov]);

  // Proceduru spouští jen ten, kdo velí. Práva hlídá server; tohle jen
  // neukazuje tlačítko tomu, komu nepatří — obrazovku regaty čte každý.
  const spustit = ridim
    ? (cislo: number) => zadej(cislo, 'Spustit')
    : undefined;

  // <b>Start se neohlašuje rukou.</b> Odpočet doběhl, tím rozjížďka
  // odstartovala — appka to serveru řekne sama (viz `ohlasStart`).
  const ohlas = ridim
    ? (cislo: number) => {
        // Posílá se čas, na který odpočet došel, ne „teď": mezi nulou
        // a doručením je latence a u vody i výpadek, a bez něj by se
        // start zapsal později, než ho posádky slyšely.
        //
        // Jde frontou za úkony procedury: ohlášení doručené dřív než
        // spuštění, které ho dalo, by server zapsal bez procedury.
        const startV = rozjizdky.find((r) => r.cislo === cislo)?.startV;
        zarad({ cislo, druh: 'Ohlaseni', startV: startV ?? new Date().toISOString() });
      }
    : undefined;

  // <b>Čas startu z rozpravy</b> (K6). Jde to tou samou cestou jako
  // skutečný start — jedním endpointem, protože rozdíl mezi plánovaným
  // a padlým startem je jedině v tom, jestli ten čas už přišel
  // (`ZapisSprava`). Dvě cesty k témuž by se rozešly.
  //
  // Frontou, jako ostatní úkony startu: bez signálu čas neztratí a odpočet
  // z něj běží hned. Odmítnutí přijde větou pod panelem.
  const zapisCasStartu = ridim
    ? (cislo: number, kdy: number) =>
        zarad({ cislo, druh: 'Cas', startV: new Date(kdy).toISOString() })
    : undefined;

  // <b>Ohlášení další rozjížďky.</b> Jediný úkon startu, který nejde
  // podržet ve frontě: číslo rozjížďky určuje server, takže bez odpovědi
  // není co očíslovat. Proto se odmítnutí i nedoručení ukazují stejně —
  // obojí znamená „nestalo se, zkus to znovu".
  const ohlasit = ridim
    ? async () => {
        setChybaStartu(null);
        try {
          await ohlasRozjizdku(slug, zavod);
          obnov();
        } catch (e) {
          setChybaStartu(
            e instanceof OdmitnutoServerem
              ? (e.duvod ?? 'Server rozjížďku odmítl založit.')
              : 'Nepovedlo se ohlásit — zkus to znovu.',
          );
        }
      }
    : undefined;

  // <b>Jedeme do přístavu</b> (Filip, 28. 11. 2026). Nabízí se jen v den
  // regaty a u vypsané (nebo už odjeté) regaty — rozhodčí, který si otevře
  // příští regatu kvůli přihláškám, ji nemá jak omylem ukončit. Server to
  // hlídá taky; tohle jen nekreslí tlačítko, které by odmítl.
  const ted = Date.now();
  const denRegaty = data ? jeDenRegaty(data.datum, data.datumKonce, ted) : false;
  const posledniDen = data ? jePosledniDen(data.datum, data.datumKonce, ted) : true;
  const vicedenni = Boolean(data?.datumKonce && data.datumKonce !== data.datum);
  const panelTed = stavStartu(rozjizdky, ted, delkaS);
  const odlozena = panelTed?.druh === 'bezCasu' ? panelTed.cislo : null;
  const regataKonci = posledniDen || konciRegata;

  const otevriKonec =
    uVody && denRegaty && (data?.stav === 'Vypsany' || data?.stav === 'Odjety')
      ? () => {
          setKonciRegata(false);
          setPlachtaKonce(true);
        }
      : undefined;

  // Klepnutí na důvod: do fronty a hned karta. Nečeká se na server — na
  // vodě signál přichází a odchází a rozhodnutí se nesmí ztratit.
  const ukonci = (duvod: DuvodKonceDne) => {
    zaradKonec(slug, zavod, duvod, regataKonci);
    setCekaKonec(cekajiciKonec(slug, zavod));
    setVetaKonce(null);
    setChybaStartu(null);
    setPlachtaKonce(false);
  };

  // <b>Vrátit</b>: neodeslaný konec se zahodí, odeslaný vezme zpět server
  // (do čtvrt hodiny, `KonecDne.LhutaVraceni`).
  const vratit = uVody
    ? async () => {
        setChybaStartu(null);
        if (cekaKonec) {
          // <b>Pokus, který už letí, se nezastaví</b> — počká se na něj.
          // Nedoletěl-li, konec se zahodí; doletěl-li, vrací se na serveru.
          const letici = pokusKonce.current;
          const v = letici ? await letici : null;
          if (v?.co !== 'odeslano') {
            zahodKonec(slug, zavod);
            setCekaKonec(null);
            return;
          }
        }
        try {
          await vratKonecDne(slug, zavod);
          setVetaKonce(null);
          setDorucenyKonec(null);
          await obnov();
        } catch (e) {
          setChybaStartu(
            e instanceof OdmitnutoServerem
              ? (e.duvod ?? 'Server vrácení odmítl.')
              : 'Nepovedlo se vrátit — zkus to znovu.',
          );
        }
      }
    : undefined;

  // <b>Předčasný start (OCS).</b> Lodě se berou ze zápisu rozjížďky, ne
  // z detailu závodu: `prihlaskaId`, kterým se výsledek adresuje, nese
  // jen zápis. Načítá se až při otevření — na obrazovce, která je
  // otevřená celou rozjížďku, by to byl dotaz navíc o ničem.
  type ProCo = {
    cislo: number;
    ukon: 'Ocs' | 'PresCaru' | 'Otacka360' | 'Otacka720' | 'NavrhPresCaru' | 'NavrhDotek';
  };
  const [vyber, setVyber] = useState<ProCo | null>(null);
  const [vyberLode, setVyberLode] = useState<ZapisLod[] | null>(null);
  // <b>Dotek značky má druhý krok: kterou</b> (otázka 7, Filip 14. 12. 2026:
  // kterákoliv značka, s výběrem). Nabízejí se značky trati rozjížďky.
  const [dotekLodi, setDotekLodi] = useState<{ prihlaska: number; lod: string } | null>(null);
  const [znacky, setZnacky] = useState<string[] | null>(null);

  // <b>Zrušení má vlastní vrstvu, ne tutéž jako výběr lodi.</b> Vybírá se
  // z důvodů, ne z lodí — sdílet jeden seznam by znamenalo rozhodovat
  // uvnitř něj, co vlastně zobrazuje.
  const [ruseni, setRuseni] = useState<number | null>(null);
  const [rusi, setRusi] = useState(false);

  const zrus = async (duvod: string) => {
    if (ruseni === null || rusi) return;
    setRusi(true);
    try {
      await zrusRozjizdku(slug, zavod, ruseni, duvod);

      // <b>Podržený úkon zrušené rozjížďky se zahazuje.</b> Fronta
      // zkouší odeslat dál a dál (`POKUS_MS`), takže start spuštěný bez
      // signálu by se po návratu spojení doručil k rozjížďce, kterou
      // rozhodčí mezitím zrušil — a ta by se rozjela znovu. Na vodě je
      // to ten horší konec: zrušení je rozhodnutí, fronta jen doprava.
      zahodRozjizdku(slug, zavod, ruseni);
      setCeka(cekajiciUkony(slug, zavod));

      setRuseni(null);
      obnov();
    } catch (e) {
      setChybaStartu(
        e instanceof OdmitnutoServerem
          ? (e.duvod ?? 'Server zrušení odmítl.')
          : 'Nepovedlo se zrušit — zkus to znovu.',
      );
    } finally {
      setRusi(false);
    }
  };

  const otevriVyber = async (cislo: number, ukon: ProCo['ukon']) => {
    setVyber({ cislo, ukon });
    setVyberLode(null);
    setDotekLodi(null);
    setChybaStartu(null);
    try {
      const zapis = await nactiZapis(slug, zavod, cislo);
      setVyberLode(zapis?.lode ?? []);
    } catch {
      setVyberLode([]);
      setChybaStartu('Nepovedlo se načíst lodě. Zkus to znovu.');
    }
  };

  // <b>Trest a OCS jdou frontou</b> (8. 12. 2026, ZAVER P2): bez signálu se
  // neztratí a odejdou s časem klepnutí. Pruh je ukáže hned a pod nadpisem
  // stojí, že čekají. Dřív šly rovnou na server a bez signálu skončily
  // větou „Nepovedlo se zapsat“ — trest, který rozhodčí uložil, nebyl nikde.
  //
  // <b>Pruh trestů se musí ukázat hned</b> (Filip, 8. 11. 2026: *„vyberu
  // trest a pak loď, a ono to vypadá, že se nepřidá mezi lodě s tresty"*).
  // Zapsaný trest, který není vidět, se na vodě zapíše podruhé.
  const oznacLod = (prihlaskaId: number) => {
    if (vyber === null || cisloVPanelu === null) return;
    const lod = vyberLode?.find((l) => l.prihlaskaId === prihlaskaId)?.lod ?? '';
    const klic = klicUkonu();
    if (vyber.ukon === 'NavrhDotek') {
      setDotekLodi({ prihlaska: prihlaskaId, lod });
      setZnacky(null);
      void nactiTrat(slug, zavod, vyber.cislo)
        .then((trat) =>
          setZnacky([
            ...new Set((trat?.prvky ?? []).flatMap((p) => [p.a.nazev, ...(p.b ? [p.b.nazev] : [])])),
          ]),
        )
        .catch(() => setZnacky([]));
      return;
    }
    if (vyber.ukon === 'NavrhPresCaru') {
      zaradNaVode(slug, zavod, vyber.cislo, { co: 'navrh', klic, prihlaska: prihlaskaId, lod, druh: 'PresCaru' });
      setCekaVRegate(cekajiciNaVode(slug, zavod));
      setChybaStartu(null);
      setVyber(null);
      return;
    }
    zaradNaVode(
      slug,
      zavod,
      vyber.cislo,
      vyber.ukon === 'Ocs'
        ? { co: 'ocs', klic, prihlaska: prihlaskaId, lod }
        : vyber.ukon === 'PresCaru'
        ? { co: 'presCaru', klic, prihlaska: prihlaskaId, lod }
        : { co: 'trest', klic, prihlaska: prihlaskaId, lod, druh: vyber.ukon },
    );
    setCekaVRegate(cekajiciNaVode(slug, zavod));
    setChybaStartu(null);
    setVyber(null);
  };

  /** Pomocník vybral značku: návrh doteku jde frontou (ST10-2). */
  const oznacZnacku = (prvek: string | null) => {
    if (vyber === null || dotekLodi === null) return;
    zaradNaVode(slug, zavod, vyber.cislo, {
      co: 'navrh', klic: klicUkonu(), prihlaska: dotekLodi.prihlaska, lod: dotekLodi.lod,
      druh: 'Dotek', prvek,
    });
    setCekaVRegate(cekajiciNaVode(slug, zavod));
    setChybaStartu(null);
    setDotekLodi(null);
    setVyber(null);
  };

  // <b>Zapsaný předčasný start musí být vidět</b> (Filip, 8. 11. 2026:
  // *„dám OCS, vyberu loď, a neobjeví se mi ve výpisu trestů"*) — zápis,
  // který není vidět, se na vodě udělá podruhé.
  //
  // <b>Od 6. 12. 2026 ze záznamu úkonů</b> (Z5), ne z kódu v zápisu
  // výsledků: kód neřekne, kdy OCS padl, ani jestli ho loď odčinila, nebo
  // ho rozhodčí vzal zpět. Ptá se jen velitel, stejně jako na tresty.
  const { data: predcasneVPanelu, obnov: obnovZapisPanelu } = useData(
    () =>
      cisloVPanelu === null || !velim
        ? Promise.resolve(null)
        : nactiPredcasneStarty(slug, zavod, cisloVPanelu),
    [slug, zavod, cisloVPanelu, velim],
  );

  // <b>Návrhy pomocníka živě</b> (ST10-3, ST10-5): velitel je vidí pod
  // panelem, pomocník u svých zápisů, co z nich velitel vzal. Po pěti
  // vteřinách — pomocník stojí na druhém konci čáry a návrh, který velitel
  // uvidí až po startu, je k ničemu.
  const { data: navrhyStartu, obnov: obnovNavrhy } = useData(
    () =>
      cisloVPanelu === null || !ridim
        ? Promise.resolve(null)
        : nactiNavrhyStartu(slug, zavod, cisloVPanelu).catch(() => null),
    [slug, zavod, cisloVPanelu, ridim],
  );
  useEffect(() => {
    if (cisloVPanelu === null || !ridim) return;
    const id = setInterval(obnovNavrhy, NAVRHY_MS);
    return () => clearInterval(id);
  }, [cisloVPanelu, ridim, obnovNavrhy]);

  // <b>Vzít zpět a odčinění, které ještě neodešly</b> (`na-vode-fronta.ts`).
  // Čtou se z fronty, takže přežijí i zabití appky; pruh je ukazuje hned,
  // jako by prošly, a pod nadpisem stojí, že ještě čekají.
  const [cekaVRegate, setCekaVRegate] = useState<CekajiciNaVode[]>(() => cekajiciNaVode(slug, zavod));
  useEffect(() => {
    setCekaVRegate(cekajiciNaVode(slug, zavod));
  }, [slug, zavod]);
  useZamekRestartu('na-vode', cekaVRegate.length > 0);
  const cekaNaVode = cekaVRegate.filter((c) => c.cislo === cisloVPanelu);

  const posilaNaVode = useRef(false);
  useEffect(() => {
    if (cekaVRegate.length === 0) return;
    let zivy = true;
    const zkus = async () => {
      if (posilaNaVode.current) return;
      posilaNaVode.current = true;
      try {
        const v = await posliNaVode();
        if (!zivy) return;
        if (v.co === 'odmitnuto') setChybaStartu(v.proc);
        if (v.kolik > 0 || v.co === 'odmitnuto') {
          setCekaVRegate(cekajiciNaVode(slug, zavod));
          obnov();
          obnovTresty();
          obnovZapisPanelu();
          obnovNavrhy();
        }
      } finally {
        posilaNaVode.current = false;
      }
    };
    void zkus();
    const id = setInterval(() => void zkus(), POKUS_MS);
    return () => {
      zivy = false;
      clearInterval(id);
    };
  }, [cekaVRegate.length, slug, zavod, obnov, obnovTresty, obnovZapisPanelu, obnovNavrhy]);

  const naVodu = (co: Parameters<typeof zaradNaVode>[3]) => {
    if (cisloVPanelu === null) return;
    zaradNaVode(slug, zavod, cisloVPanelu, co);
    setCekaVRegate(cekajiciNaVode(slug, zavod));
    setChybaStartu(null);
  };

  // Přes čáru platí jen v dnešní proceduře (ST9-5): po odkladu nebo
  // odvolání je nový start nová procedura. Táž mez jako na serveru.
  const startVPanelu = rozjizdky.find((r) => r.cislo === cisloVPanelu)?.startV;
  const ocsVPanelu = predcasneDoPruhu(
    predcasneVPanelu ?? [],
    cekaNaVode,
    startVPanelu ? Date.parse(startVPanelu) - delkaS * 1000 : Number.POSITIVE_INFINITY,
  );
  const trestyVPanelu = trestyDoPruhu(tresty ?? undefined, cekaNaVode);
  const navrhyVPanelu = navrhyDoPanelu(navrhyStartu, cekaNaVode, ja?.zobrazovane ?? 'já');

  // Odložení a odvolání jdou do téže fronty jako spuštění.
  const ukon = ridim
    ? (cislo: number, druh: UkonProcedury, novyStart?: number) => zadej(cislo, druh, novyStart)
    : undefined;

  const kategorie = [...new Set(data?.poradi.map((v) => v.kategorie) ?? [])];
  // Přepínač kategorií nad výsledky, jako v pořadí seriálu: k Nad7m se
  // jinak došlo jen scrollováním přes celé Race. `null` je Vše.
  const [vybranaKategorie, setVybranaKategorie] = useState<string | null>(null);
  const zobrazenaKategorie =
    vybranaKategorie !== null && kategorie.includes(vybranaKategorie) ? vybranaKategorie : null;

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={obnov} tintColor={t.voda} />}>

      {nacita ? <Nacitani /> : null}
      {chyba ? <Chyba text={chyba} onZkusZnovu={obnov} /> : null}
      {!nacita && !chyba && !data ? <Prazdno text="Regata není zveřejněná." /> : null}

      {data ? (
        <>
          {/* <b>Veliteli stačí jméno regaty malé</b> (Filip, 8. 11. 2026:
              *„tohle je taky zbytečný, stačí jen název regaty někam
              níže"*), a návrh to tak kreslí od začátku: v každém
              artboardu rozhodčího je jedna úzká řádka — jméno malým
              písmem, vedle něj odznak stavu, baterie a hodiny. Velký
              nadpis a datum tam nejsou vůbec. (Návrh kreslí patnáct
              bodů, appka sedmnáct — tolik má i zbytek hlavičky a dvě
              velikosti v jedné řádce by se jen praly.)

              Datum ani pořadatele tu velitel nepotřebuje: stojí na té
              regatě, takže ví, která je a kdy. Čtenáři regaty nadpis
              zůstává — ten přišel odjinud a potřebuje vědět, kde je. */}
          {uVody ? null : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                <Nadpis>{data.nazev}</Nadpis>
                <View style={{ marginBottom: 16 }}>
                  <Stav stav={data.stav} />
                </View>
              </View>
              {/* <b>Sdílet jen čtenáři</b>: tahle větev se velícímu nekreslí.
                  Ikona stojí na konci řádku s datem, ne v řádce nadpisu —
                  tu vpravo zabírá plovoucí Přihlásit a tři tečky. Záporné
                  okraje vracejí text tam, kde byl bez 44bodové ikony. */}
              <View
                style={{ flexDirection: 'row', alignItems: 'center', marginTop: -20, marginBottom: -4 }}>
                <Text style={{ color: t.tlumeny, flex: 1 }}>
                  {rozsah(data.datum, data.datumKonce)}
                  {data.poradatel ? ` · pořádá ${data.poradatel}` : ''}
                </Text>
                <Sdilet
                  veta={`${sRokem(data.nazev, data.datum)} — výsledky`}
                  cesta={`/serie/${slug}/zavody/${zavod}`}
                />
              </View>
            </>
          )}

          {/* <b>Hodiny a baterie v hlavičce</b>, jak je kreslí návrh
              (`Jede.dc.html`). Jen tomu, kdo velí: čtenáři regaty je
              jedno, kolik je a kolik má telefon.

              Hodiny proto, že rozhodčí se podle nich domlouvá s ostatními
              a odpočet mu říká jen „za jak dlouho". Baterie proto, že
              startovní procedura na vybitém telefonu je jediná věc, kterou
              appka nedohoní — a je to <b>vlastní</b> baterie, tedy ta
              výjimka z pravidla, že si ji uživatel vidí nativně: ruku má
              na houkačce a do stavového řádku se nekouká. */}
          {ridim ? (
            <HlavickaVelitele
              serie={slug}
              zavod={zavod}
              nazev={uVody ? data.nazev : null}
              stav={data.stav}
            />
          ) : null}

          {/* <b>Stavba trati tady není, a je to rozhodnutí</b> (Filip,
              17. 11. 2026: *„nemá to co dělat v rozhraní pro startování
              regaty"*). Tahle obrazovka obsluhuje rozjížďku, která se
              zrovna jede; trať se staví ráno, než se startuje cokoliv.
              Vchod do ní je v nabídce pod kebabem (`components/kebab.tsx`),
              odkud je dosažitelná odkudkoliv, ne jen odsud. */}

          {/* Panel startu se ukáže sám, jen když se zrovna startuje nebo jede.
              Jindy nevykreslí nic — stránka regaty tím zůstává tím, čím je. */}
          <Odpocet
            rozjizdky={rozjizdky}
            delkaProceduryMin={data.delkaProceduryMin}
            naSpusteni={velim ? spustit : undefined}
            naStartu={velim ? ohlas : undefined}
            naUkon={velim ? ukon : undefined}
            naOhlaseni={velim ? ohlasit : undefined}
            naCasStartu={velim ? zapisCasStartu : undefined}
            naPredcasnyStart={velim ? (c) => otevriVyber(c, 'Ocs') : undefined}
            naPresCaru={velim ? (c) => otevriVyber(c, 'PresCaru') : undefined}
            naPotvrzeniOcs={
              velim && cisloVPanelu !== null
                ? (prihlaska, lod) => {
                    // <b>OCS potvrzuje velitel</b> (Filip, 14. 12. 2026): ze
                    // „přes čáru" se startem nic samo nestane.
                    zaradNaVode(slug, zavod, cisloVPanelu, {
                      co: 'ocs', klic: klicUkonu(), prihlaska, lod,
                    });
                    setCekaVRegate(cekajiciNaVode(slug, zavod));
                  }
                : undefined
            }
            naTrest={velim ? otevriVyber : undefined}
            pomocnik={
              jenPomocnik
                ? { naNavrh: (c, co) => void otevriVyber(c, co === 'Dotek' ? 'NavrhDotek' : 'NavrhPresCaru') }
                : undefined
            }
            navrhy={navrhyVPanelu}
            naBeruPomocnika={velim ? (navrh) => naVodu({ co: 'beruPomocnika', navrh }) : undefined}
            naBeruSvuj={velim ? (navrh) => naVodu({ co: 'beruSvuj', navrh }) : undefined}
            tresty={trestyVPanelu}
            ocs={ocsVPanelu}
            cekaNaVode={cekaNaVode.length}
            naOdcineniOcs={
              velim ? (prihlaska) => naVodu({ co: 'odcineni', prihlaska }) : undefined
            }
            naVzitZpetOcs={velim ? (ukon) => naVodu({ co: 'ocsZpet', ukon }) : undefined}
            naVzitZpetTrest={velim ? (trest) => naVodu({ co: 'trestZpet', trest }) : undefined}
            naVykonano={velim ? (trest) => naVodu({ co: 'vykonano', trest }) : undefined}
            naVratVykonani={velim ? (trest) => naVodu({ co: 'vykonanoZpet', trest }) : undefined}
            naZruseni={velim ? setRuseni : undefined}
            naCil={
              ridim
                ? () => router.push(`/serie/${slug}/zavody/${zavod}/cil`)
                : undefined
            }
            naTrat={
              ridim
                ? () => router.push(`/serie/${slug}/zavody/${zavod}/trat`)
                : undefined
            }
            chyba={chybaStartu}
            nedoslano={cekaNeco ? (stojiFronta ?? 'sit') : null}
            polohy={polohy}
            konecDne={velim ? (data.konecDne ?? null) : null}
            konecDoruceny={dorucenyKonec}
            cekaKonec={cekaKonec}
            naKonecDne={velim ? otevriKonec : undefined}
            naVratit={velim ? vratit : undefined}
            vetaKonce={vetaKonce}
          />

          {/* Předběžné, nebo uznané (Z2): pořadí je venku hned po dojezdu
              a kapitán musí poznat, že se ještě může změnit. */}
          {!uVody && !data.vysledkySkryte && data.poradi.length > 0 ? (
            <PruhUznani
              uznani={data.uznani}
              poznamka={data.poznamkaUznani}
              protesty={data.protestyZapnute !== false}
            />
          ) : null}

          {uVody ? null : data.vysledkySkryte ? (
            // Ročník, u kterého se výsledky jednotlivých regat veřejně
            // neukazují. Bez téhle věty vypadá odjetá regata jako ta, co se
            // nejela. Pořadí seriálu veřejné zůstává, odkaz na něj je
            // o obrazovku výš.
            <>
              <Prazdno text={
                'Výsledky jednotlivých regat tohohle ročníku nejsou zveřejněné — ' +
                'vznikaly ručně a jsou v nich nesrovnalosti. Platí konečné pořadí seriálu.'} />
              <PrihlaseneLode lode={data.lode} />
            </>
          ) : data.poradi.length === 0 ? (
            <>
              <Prazdno text={procNejsouVysledky(data.stav)} />
              <PrihlaseneLode lode={data.lode} />
            </>
          ) : (
            <>
              {kategorie.length > 1 ? (
                <View style={{ marginTop: 8 }}>
                  <PrepinacKategorii
                    kategorie={kategorie}
                    vybrana={zobrazenaKategorie}
                    onVyber={setVybranaKategorie}
                  />
                </View>
              ) : null}
              {kategorie
                .filter((k) => zobrazenaKategorie === null || k === zobrazenaKategorie)
                .map((k) => (
                  <View key={k}>
                    <Sekce>{k}</Sekce>
                    {data.poradi
                      .filter((v) => v.kategorie === k)
                      .sort((a, b) => a.poradi - b.poradi)
                      .map((v) => (
                        <Lod key={v.lod} vysledek={v} zavod={data} />
                      ))}
                  </View>
                ))}
            </>
          )}

          {!uVody && data.poradi.length > 0 ? (
            <Text style={{ color: t.tlumeny, fontSize: 13, marginTop: 16 }}>
              Čísla pod jménem jsou body z jednotlivých rozjížděk — pořadí v této kategorii, ne
              v celém poli. Přeškrtnutá se do součtu nepočítá.
            </Text>
          ) : null}
        </>
      ) : null}
      {/* <b>Která loď startovala předčasně.</b> Druhý krok schválně:
          OCS je nevratný zápis do výsledku a na startovní lodi se klepe
          palcem (Filip, 28. 10. 2026 o nevratných úkonech). Seznam je
          ze zápisu rozjížďky, takže nese `prihlaskaId`, kterým se
          výsledek adresuje. */}
      <Modal
        visible={vyber !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setVyber(null)}>
        {/* Klepnutí vedle zavírá — tatáž plocha jako v nabídce. Rozměry
            jsou psané, ne flexem, aby je přečetla kontrola terčů. */}
        <Pressable
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: 'rgba(0,0,0,0.45)',
          }}
          onPress={() => setVyber(null)}
        />
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            maxHeight: '75%',
            backgroundColor: t.papir,
            borderTopWidth: 1,
            borderColor: t.linka,
            paddingBottom: 24 + okraje.bottom,
          }}>
          <Text
            style={{
              color: t.text,
              fontSize: 17,
              fontWeight: '700',
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: 4,
            }}>
            {dotekLodi
              ? `Dotek značky — ${dotekLodi.lod}: která značka?`
              : `${
                  vyber?.ukon === 'Ocs'
                    ? 'Předčasný start'
                    : vyber?.ukon === 'PresCaru' || vyber?.ukon === 'NavrhPresCaru'
                      ? 'Přes čáru'
                      : vyber?.ukon === 'NavrhDotek'
                        ? 'Dotek značky'
                        : 'Otáčkový trest'
                } — která loď?`}
          </Text>
          <Text style={{ color: t.tlumeny, paddingHorizontal: 16, paddingBottom: 8 }}>
            {vyber?.ukon === 'NavrhPresCaru' || vyber?.ukon === 'NavrhDotek'
              ? 'Jde to veliteli jako návrh. Rozhodne on; u svých zápisů uvidíš, co vzal.'
              : vyber?.ukon === 'Ocs'
              ? 'Zapíše se OCS. Vrátí-li se, klepni na ni v pruhu pod panelem; omyl vezmeš zpět podržením.'
              : vyber?.ukon === 'PresCaru'
              ? 'Lodi hrozí OCS a posádka dostane zprávu. Vrátí-li se, klepni na ni v pruhu pod panelem; po startu tam OCS potvrdíš.'
              : `Zapíše se ${vyber?.ukon === 'Otacka360' ? 'jedna otáčka' : 'dvě otáčky'}. Pořadí to nemění.`}
          </Text>

          {/* <b>Mřížka jmen, ne seznam s kategoriemi</b> (Filip, 8. 11.
              2026: *„uprav ten seznam lodí, je to bez designu a má to
              zbytečně kategorii"*) — a návrh (`VyberLodi.dc.html`) to
              tak kreslí: tři sloupce dlaždic po šedesáti bodech, na
              každé jen jméno lodi.

              Kategorie je pryč <b>jako řádka textu</b>, ne jako
              informace: od 8. 11. 2026 ji nese barevný okraj, týž,
              jakým se lodě značí v cíli (Filip: *„tohle bychom mohli
              roznést do celé appky, tam, kde je tlačítko lodi"*).
              Vypsaná prodlužovala dlaždici a rozhodčí ji nečte —
              hledá loď, kterou právě viděl, a ta je jedna. Barva
              přitom dělá to jediné, k čemu je tu třída dobrá: dvě
              lodě vedle sebe jsou vidět jako dvě různé.
              Co zůstává textem, je <b>kód, který loď už má</b>: ten
              varuje, že se zapisuje k lodi, u které něco stojí. */}
          {dotekLodi ? (
            znacky === null ? (
              <Nacitani />
            ) : (
              <ScrollView
                contentContainerStyle={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: 8,
                  paddingHorizontal: 16,
                  paddingTop: 4,
                  paddingBottom: 8,
                }}>
                {/* Značky trati rozjížďky; bez přijaté trati jen „jiná
                    značka" — návrh se kvůli chybějící trati neztratí. */}
                {[...znacky, null].map((z) => (
                  <Pressable
                    key={z ?? '—'}
                    onPress={() => oznacZnacku(z)}
                    accessibilityRole="button"
                    accessibilityLabel={z ?? 'jiná značka'}
                    style={({ pressed }) => ({
                      width: '31.8%',
                      minHeight: 60,
                      paddingVertical: 8,
                      paddingHorizontal: 6,
                      borderWidth: 1,
                      borderRadius: 12,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: t.papir,
                      borderColor: t.linka,
                      opacity: pressed ? 0.6 : 1,
                    })}>
                    <Text
                      style={{ color: z ? t.text : t.tlumeny, fontSize: 15, fontWeight: '700', textAlign: 'center' }}
                      numberOfLines={2}>
                      {z ?? 'jiná značka'}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )
          ) : vyberLode === null ? (
            <Nacitani />
          ) : (
            <ScrollView
              contentContainerStyle={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 8,
                paddingHorizontal: 16,
                paddingTop: 4,
                paddingBottom: 8,
              }}>
              {vyberLode.map((l) => {
                const barva = barvaTridy(l.kategorie, t);
                return (
                <Pressable
                  key={l.prihlaskaId}
                  onPress={() => void oznacLod(l.prihlaskaId)}
                  accessibilityRole="button"
                  // Třída zůstává ve čtečce: barvu z ní nikdo nepřečte.
                  accessibilityLabel={[l.lod, l.kategorie, l.kod ? `zapsáno ${l.kod}` : null]
                    .filter(Boolean)
                    .join(', ')}
                  style={({ pressed }) => ({
                    // Tři sloupce: dvě mezery po osmi bodech ukrojené
                    // rovným dílem. Výška je z návrhu a je nad mezí
                    // terče (44 pt) i s delším jménem na dvě řádky.
                    width: '31.8%',
                    minHeight: 60,
                    paddingVertical: 8,
                    paddingHorizontal: 6,
                    borderWidth: 1,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: t.papir,
                    borderColor: t.linka,
                    // Okraj vlevo jako v cíli. Třída, kterou paleta
                    // nezná, zůstane u obyčejné linky — viz `lib/tridy.ts`.
                    borderLeftWidth: barva ? 6 : 1,
                    borderLeftColor: barva ?? t.linka,
                    opacity: pressed ? 0.6 : 1,
                  })}>
                  <Text
                    style={{
                      color: t.text,
                      fontSize: 15,
                      fontWeight: '700',
                      letterSpacing: 0.2,
                      textAlign: 'center',
                    }}
                    numberOfLines={2}>
                    {l.lod}
                  </Text>
                  {l.kod ? (
                    <Text style={{ color: t.tlumeny, fontSize: 11, marginTop: 2 }} numberOfLines={1}>
                      {l.kod}
                    </Text>
                  ) : null}
                </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      </Modal>
      <Modal
        visible={ruseni !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setRuseni(null)}>
        <Pressable
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: 'rgba(0,0,0,0.45)',
          }}
          onPress={() => setRuseni(null)}
        />
        {/* <b>Strop a scrollování</b>, stejně jako má výběr lodi nad tím
            (Filip, 7. 11. 2026: *„u zrušení rozjížďky nelze scrollovat
            seznamem důvodů"*). Plachta bez stropu roste obsahem a čtvrtý
            důvod skončil pod spodní hranou — a protože to nebyl seznam,
            ale čtyři řádky ve `View`, nedalo se k němu dojet. Strop ji
            drží v obrazovce a důvody si scrollují samy. */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            maxHeight: '75%',
            backgroundColor: t.papir,
            borderTopWidth: 1,
            borderColor: t.linka,
            paddingBottom: 24 + okraje.bottom,
          }}>
          <Text
            style={{
              color: t.text,
              fontSize: 17,
              fontWeight: '700',
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: 4,
            }}>
            Zrušit rozjížďku — proč?
          </Text>
          {/* <b>VY6-4</b> (Filip, 14. 12. 2026): rozhodčí má vědět předem, že
              zrušení je skoro konečné. Slova jsou táž jako dva důvody vrácení
              v návrhu cíle (VY6); přejmenuje-li je cíl, mění se tahle věta
              s nimi. */}
          <Text style={{ color: t.tlumeny, paddingHorizontal: 16, paddingBottom: 8 }}>
            Rozjížďka přestane platit a nejede se. Důvod uvidí i posádky. Vrátit
            ji půjde, jen když byl omyl v zápisu, nebo když o nápravě rozhodne
            komise.
          </Text>
          {/* <b>ZPJ 61.4(d)</b> (nález R13): před zrušením se mají přijmout
              důkazy z vhodných zdrojů. Záznam trasy je na vytlačení od bojky
              nejlepší, co existuje — z trasy se to pozná a z paluby ne —, a
              tuhle pravidlovou funkci plnil, aniž by mu ji kdo připsal.
              Nekreslí se odkaz: na vodě se stopa neprohlíží a rozhodovat se
              musí teď. Ale je to věta, kterou si má rozhodčí vzít s sebou. */}
          <Text
            style={{
              color: t.tlumeny,
              fontSize: 12,
              paddingHorizontal: 16,
              paddingBottom: 10,
              lineHeight: 16,
            }}>
            Zrušení se bude vysvětlovat (ZPJ 61.4(d)). Co se na vodě stalo, je
            vidět ze záznamu trasy — vytlačení od bojky z paluby ne.
          </Text>
          {/* <b>Důvody jako dlaždice, ne jako seznam řádků</b> (Filip,
              8. 11. 2026: *„uprav design"* nad snímkem čtyř holých
              řádek). Panel nad tím je samá dlaždice — úkony na startu,
              tresty za jízdy, lodě u OCS —, takže řádkový seznam tady
              vypadal jako kus jiné appky. Terč je u toho větší, a to
              není ozdoba: ruší se na houpající se lodi a omyl mezi
              „Počasí" a „Bezpečnost" je důvod, který se pak vysvětluje
              (ZPJ 61.4(d)). */}
          <ScrollView
            contentContainerStyle={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 10,
              paddingHorizontal: 16,
              paddingTop: 4,
              paddingBottom: 8,
            }}>
            {DUVODY_ZRUSENI.map((d) => (
              <Pressable
                key={d}
                onPress={() => void zrus(d)}
                accessibilityRole="button"
                disabled={rusi}
                style={({ pressed }) => ({
                  flexGrow: 1,
                  flexBasis: '46%',
                  minHeight: 72,
                  borderWidth: 1,
                  borderRadius: 14,
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  justifyContent: 'center',
                  backgroundColor: t.papir,
                  borderColor: t.linka,
                  opacity: pressed || rusi ? 0.6 : 1,
                })}>
                <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>{d}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
      {/* <b>Jedeme do přístavu — proč?</b> Plachta podle vzoru zrušení, aby
          ruka nemusela hledat: stejné rozložení, stejná slova důvodů ve
          stejných buňkách. Nahoře nejvýš dvě věty, co se stane — čte se
          na houpající se lodi. Dole Zpět, protože plachtu zrušení šlo
          zavřít jen klepnutím mimo ni, a to na lodi nikoho nenapadne. */}
      <Modal
        visible={plachtaKonce}
        transparent
        animationType="fade"
        onRequestClose={() => setPlachtaKonce(false)}>
        <Pressable
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: 'rgba(0,0,0,0.45)',
          }}
          onPress={() => setPlachtaKonce(false)}
        />
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            maxHeight: '88%',
            backgroundColor: t.papir,
            borderTopWidth: 1,
            borderColor: t.linka,
            paddingBottom: 24 + okraje.bottom,
          }}>
          <Text
            style={{
              color: t.text,
              fontSize: 17,
              fontWeight: '700',
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: 4,
            }}>
            Jedeme do přístavu — proč?
          </Text>
          <Text
            style={{
              color: t.text,
              fontSize: 15,
              lineHeight: 20,
              paddingHorizontal: 16,
              paddingBottom: 10,
            }}>
            {dusledkyKonce(regataKonci, odlozena)} Důvod uvidí i posádky.
          </Text>

          {/* <b>Regata končí i jindy než poslední den</b> — dvoudenní
              regata, u které se zítra nepojede. Poslední den to platí
              samo a přepínač se neukazuje. Výchozí je vypnutý: konec
              regaty vyřadí čekající rozjížďku, a to se nemá stát
              mimochodem. */}
          {vicedenni && !posledniDen ? (
            <Pressable
              onPress={() => setKonciRegata((v) => !v)}
              accessibilityRole="switch"
              accessibilityState={{ checked: konciRegata }}
              style={({ pressed }) => ({
                minHeight: 52,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                marginHorizontal: 16,
                marginBottom: 10,
                paddingHorizontal: 14,
                borderWidth: 1,
                borderRadius: 12,
                borderColor: konciRegata ? t.stavZruseny : t.linka,
                opacity: pressed ? 0.6 : 1,
              })}>
              <Text style={{ fontSize: 22, color: konciRegata ? t.stavZruseny : t.tlumeny }}>
                {konciRegata ? '☑' : '☐'}
              </Text>
              <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: t.text }}>
                Regata tím končí — zítra se nejede
              </Text>
            </Pressable>
          ) : null}

          <ScrollView
            contentContainerStyle={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 10,
              paddingHorizontal: 16,
              paddingTop: 4,
              paddingBottom: 8,
            }}>
            {DUVODY_KONCE_DNE.map((d) => {
              // „Program je odjetý“ neplatí, dokud čeká rozjížďka — ale
              // buňka zůstává, ztlumená: ostatní důvody se nesmějí
              // posunout jinam než v plachtě zrušení.
              const nejde = d === 'ProgramOdjety' && odlozena !== null;
              return (
                <Pressable
                  key={d}
                  onPress={() => ukonci(d)}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: nejde }}
                  disabled={nejde}
                  style={({ pressed }) => ({
                    flexGrow: 1,
                    flexBasis: '46%',
                    minHeight: 72,
                    borderWidth: 1,
                    borderRadius: 14,
                    paddingVertical: 12,
                    paddingHorizontal: 14,
                    justifyContent: 'center',
                    backgroundColor: t.papir,
                    borderColor: t.linka,
                    opacity: nejde ? 0.35 : pressed ? 0.6 : 1,
                  })}>
                  <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>
                    {NAZVY_DUVODU[d]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={{ paddingHorizontal: 16, paddingTop: 6 }}>
            <Akce text="Zpět" onPress={() => setPlachtaKonce(false)} barva={t.tlumeny} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function Lod({ vysledek, zavod }: { vysledek: VysledekZavodu; zavod: ZavodDetail }) {
  const t = useTheme();

  // Kód se ukazuje u bodů, ne místo nich: body platí, kód říká, odkud jsou.
  const kod = (cislo: number) =>
    zavod.rozjizdky
      .find((r) => r.cislo === cislo)
      ?.vysledky.find((v) => v.lod === vysledek.lod)?.kod;

  return (
    <Karta>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: t.tlumeny, width: 28, fontVariant: ['tabular-nums'] }}>
          {vysledek.poradi}.
        </Text>
        <Text style={{ color: t.text, fontWeight: '600', flex: 1 }}>{vysledek.lod}</Text>
        <Text
          style={{ color: t.text, fontWeight: '700', fontSize: 18, fontVariant: ['tabular-nums'] }}>
          {body(vysledek.body)}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, gap: 10 }}>
        {vysledek.rozjizdky.map((r) => (
          <View key={r.cislo} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
            <Text
              style={{
                color: t.tlumeny,
                fontSize: 13,
                fontVariant: ['tabular-nums'],
                textDecorationLine: r.skrtnuto ? 'line-through' : 'none',
              }}>
              {body(r.body)}
            </Text>
            {kod(r.cislo) ? (
              <Text style={{ color: t.tlumeny, fontSize: 10 }}>{kod(r.cislo)!.toUpperCase()}</Text>
            ) : null}
          </View>
        ))}
      </View>
    </Karta>
  );
}

/** U regaty, která se teprve pojede, je seznam lodí jediné, co je známo. */
/**
 * Kdo na regatě startuje, a kdo je zatím jen přihlášený.
 *
 * <b>Startovní listina je ten, kdo startuje</b> (nález R10 oponentury
 * rozhodčího; Filip 27. 10. 2026: *„To bude startovní listina"*). Web to
 * má takhle od 28. 10. 2026 a appka je **tytéž dveře do téhož produktu**,
 * takže se to nesmí rozejít: do té doby tu stál jeden seznam všech lodí,
 * ve kterém vyloučená loď vypadala stejně jako ta, co za chvíli
 * odstartuje.
 *
 * Loď *„čeká na potvrzení"* ani *„vyloučená ze závodu"* na listině nemá co
 * dělat — ale zmizet nesmí, jinak kapitán nepozná, že jeho přihláška
 * dorazila. Proto dva seznamy pod sebou, stejně jako na webu.
 */
function PrihlaseneLode({ lode }: { lode: UcastLodi[] }) {
  const t = useTheme();
  if (lode.length === 0) return null;

  // Starší API pole `potvrzena` nemá; tam loď platí, jako dřív.
  const startuje = (l: UcastLodi) => !l.vyloucena && l.potvrzena !== false;
  const listina = lode.filter(startuje);
  const prihlasky = lode.filter((l) => !startuje(l));

  // Třídy jen z listiny: třída, ve které nikdo nestartuje, by jinak dala
  // prázdný nadpis a loď by zůstala jen v seznamu pod ním.
  const kategorie = [...new Set(listina.map((l) => l.kategorie))];

  return (
    <>
      <Sekce>Startovní listina ({listina.length})</Sekce>
      {kategorie.map((k) => (
        <View key={k} style={{ marginBottom: 12 }}>
          <Text style={{ color: t.tlumeny, fontSize: 13, marginBottom: 6 }}>{k}</Text>
          {listina
            .filter((l) => l.kategorie === k)
            .map((l) => (
              <View key={l.lod} style={{ flexDirection: 'row', paddingVertical: 4 }}>
                <Text style={{ color: t.text, flex: 1 }}>{l.lod}</Text>
                <Text style={{ color: t.tlumeny, fontSize: 13 }}>{l.kormidelnik ?? '—'}</Text>
              </View>
            ))}
        </View>
      ))}

      {prihlasky.length > 0 ? (
        <>
          <Sekce>Přihlášené, ještě ne na listině ({prihlasky.length})</Sekce>
          {prihlasky.map((l) => (
            <View key={l.lod} style={{ flexDirection: 'row', paddingVertical: 4 }}>
              <Text style={{ color: t.text, flex: 1 }}>{l.lod}</Text>
              <Text style={{ color: t.tlumeny, fontSize: 13 }}>
                {l.vyloucena ? 'vyloučená ze závodu' : 'čeká na potvrzení'}
              </Text>
            </View>
          ))}
        </>
      ) : null}
    </>
  );
}

/**
 * Hodiny s vteřinami a stav vlastní baterie — pruh pro toho, kdo velí
 * (návrh `Jede.dc.html`).
 *
 * <b>Baterie se čte po minutě, hodiny po vteřině.</b> Procenta se mění po
 * hodinách, takže častější čtení by byla práce pro nic; a `expo-battery`
 * se ptá systému, což není zdarma.
 *
 * <b>Chybějící baterie se nekreslí.</b> V simulátoru vrací `expo-battery`
 * minus jedničku a prázdný obrys by vypadal jako vybitý telefon.
 */
function HlavickaVelitele({
  serie,
  zavod,
  nazev,
  stav,
}: {
  serie: string;
  zavod: string;
  /** Jméno regaty, když velkou hlavičku nahrazuje tahle řádka; jinak `null`. */
  nazev: string | null;
  stav: ZavodDetail['stav'];
}) {
  const t = useTheme();
  const [ted, setTed] = useState(() => Date.now());
  const [baterie, setBaterie] = useState<number | null>(null);

  // <b>Kdo drží start.</b> Ptá se při otevření obrazovky, ne jednou při
  // startu appky: velení mohl mezitím někdo převzít a telefon, který to
  // neví, by odesílal úkony, které server zahodí (nález R19).
  const [veleni, setVeleni] = useState<Veleni | null>(null);
  const [ptaSe, setPtaSe] = useState(false);
  const [bere, setBere] = useState(false);
  const [chyba, setChyba] = useState<string | null>(null);

  const zjisti = useCallback(async () => {
    try {
      setVeleni(await nactiVeleni(serie, zavod));
    } catch {
      // Kdo velí, je doplněk k panelu, ne podmínka startu.
    }
  }, [serie, zavod]);

  useEffect(() => {
    void zjisti();
  }, [zjisti]);

  useEffect(() => {
    const precti = () => {
      obnovBaterii();
      setBaterie(baterieProcent());
    };
    precti();
    const hodiny = setInterval(() => setTed(Date.now()), 1000);
    const proud = setInterval(precti, 60_000);
    const posluchac = AppState.addEventListener('change', (stav) => {
      if (stav === 'active') {
        setTed(Date.now());
        precti();
      }
    });
    return () => {
      clearInterval(hodiny);
      clearInterval(proud);
      posluchac.remove();
    };
  }, []);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: -2,
        marginBottom: 12,
        // Prvních ~48 bodů zprava patří nabídce, která se kreslí nad
        // celým zásobníkem — bez odsazení lezou hodiny pod tři tečky.
        paddingRight: 48,
      }}>
      {/* <b>Jméno regaty malé, v téže řádce</b> — tak to kreslí každý
          artboard rozhodčího. Velký nadpis a datum nad tím jsou pro
          čtenáře, který přišel odjinud; velitel na té regatě stojí. */}
      {nazev ? (
        <>
          <Text
            style={{ color: t.text, fontSize: 17, fontWeight: '800', flexShrink: 1 }}
            numberOfLines={1}>
            {nazev}
          </Text>
          <Stav stav={stav} />
        </>
      ) : null}

      {/* <b>Pilulka s velením a baterií</b>, jak ji kreslí každý artboard
          rozhodčího. V návrhu nese popisek *„předat velení"*; server to
          ale podle nálezu R19 umí obráceně — velení si <b>vyžádá</b> ten,
          kdo ho chce, a dát ho někomu jinému nejde. Tlačítko tedy říká,
          co se doopravdy stane: kdo velí, to jen vidí; kdo nevelí, může
          si velení vzít. */}
      <Pressable
        onPress={() => {
          setChyba(null);
          setPtaSe(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={
          veleni?.jsemTo
            ? `Velíš ty${baterie !== null ? `, baterie ${baterie} procent` : ''}`
            : `Velí ${veleni?.jmeno ?? 'zatím nikdo'} — převzít velení`
        }
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          minHeight: 44,
          paddingHorizontal: 10,
          borderWidth: 1,
          borderColor: veleni?.jsemTo ? t.linka : t.vystraha,
          borderRadius: 999,
          opacity: pressed ? 0.6 : 1,
        })}>
        {baterie !== null ? (
          <>
            <Baterie procent={baterie} t={t} />
            <Text style={{ color: t.tlumeny, fontSize: 12, fontVariant: ['tabular-nums'] }}>
              {baterie} %
            </Text>
          </>
        ) : null}
        {/* <b>„velíš ty" v barvě textu, ne tlumeně</b> (Filip, 10. 12. 2026,
            závěr konzilia o rozcestníku, návrh `2-design`). Hlavička bez
            štítku režimu se znakem řízení stává sama, a to slovo je v ní
            jediné, které říká „řídíš ty". Šedé se ztrácelo vedle hodin.
            Jen barva; okraj, rozměr ani pořadí se nemění (pravidlo 7). */}
        <Text
          style={{
            color: veleni?.jsemTo ? t.text : t.vystraha,
            fontSize: 12,
            fontWeight: '700',
          }}
          numberOfLines={1}>
          {/* Dokud se server neozval, nepíše se nic: „velení…" by na
              obrazovce zůstalo viset tam, kde se zeptat nedá. */}
          {veleni === null ? '' : veleni.jsemTo ? 'velíš ty' : `velí ${veleni.jmeno ?? 'někdo jiný'}`}
        </Text>
      </Pressable>

      <Text
        style={{
          color: t.text,
          fontSize: 17,
          fontWeight: '700',
          marginLeft: 'auto',
          fontVariant: ['tabular-nums'],
        }}>
        {new Date(ted).toLocaleTimeString('cs-CZ', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })}
      </Text>

      <Modal
        visible={ptaSe}
        transparent
        animationType="fade"
        onRequestClose={() => setPtaSe(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: t.papir, borderRadius: 14, padding: 20, gap: 12 }}>
            <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>
              {veleni?.jsemTo ? 'Velíš ty' : 'Převzít velení?'}
            </Text>
            <Text style={{ color: t.tlumeny, fontSize: 15, lineHeight: 21 }}>
              {veleni?.jsemTo
                ? 'Hlas, klakson a odpočet drží tenhle telefon. Jiný telefon si '
                  + 'velení může vzít — tenhle se to dozví, až se zeptá serveru.'
                : `Startovní proceduru pak drží tenhle telefon a ${veleni?.jmeno ?? 'ten druhý'} `
                  + 'o velení přijde. Hlavní je vždycky jeden; server to hlídá.'}
            </Text>
            {chyba ? (
              <Text style={{ color: t.stavZruseny, fontSize: 15 }}>{chyba}</Text>
            ) : null}

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <Pressable
                onPress={() => setPtaSe(false)}
                disabled={bere}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 48,
                  borderWidth: 1,
                  borderColor: t.linka,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.6 : 1,
                })}>
                <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }}>
                  {veleni?.jsemTo ? 'Zavřít' : 'Zpátky'}
                </Text>
              </Pressable>

              {veleni?.jsemTo ? null : (
                <Pressable
                  onPress={async () => {
                    if (bere) return;
                    setBere(true);
                    setChyba(null);
                    try {
                      setVeleni(await prevezmiVeleni(serie, zavod));
                      setPtaSe(false);
                    } catch (e) {
                      setChyba(
                        e instanceof OdmitnutoServerem && e.duvod
                          ? e.duvod
                          : 'Nepovedlo se převzít velení. Zkus to prosím znovu.',
                      );
                    } finally {
                      setBere(false);
                    }
                  }}
                  style={({ pressed }) => ({
                    flex: 1,
                    minHeight: 48,
                    backgroundColor: t.voda,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: pressed || bere ? 0.6 : 1,
                  })}>
                  <Text
                    style={{
                      color: pismoNaVyplni(t, t.voda),
                      fontWeight: '700',
                      fontSize: 15,
                    }}>
                    {bere ? 'Beru…' : 'Převzít'}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
