import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailZnacky } from '@/components/detail-znacky';
import { MapkaTrati } from '@/components/mapka-trati';
import { NahledPrvku } from '@/components/nahled-prvku';
import { MapkaVyber } from '@/components/mapka-vyber';
import { OsaTrati, RadkaPrvku, RadkaTrati } from '@/components/radka-trati';
import { PrijetiTrati } from '@/components/prijeti-trati';
import { Chyba, Nacitani, Nadpis, Prazdno, Sekce } from '@/components/ui';
import type { Barvy } from '@/constants/theme';
import { useData } from '@/hooks/use-data';
import { usePoloha } from '@/hooks/use-poloha';
import { useTheme } from '@/hooks/use-theme';
import {
  nactiPrvkySpravy,
  nactiRozestavenouTrat,
  nactiBojeSpravy,
  posunTrati,
  prestavbaTrati,
  type PrvekSpravy,
} from '@/lib/api';
import { pismoNaVyplni } from '@/lib/kontrast';
import { vychoziStred, type Bod } from '@/lib/mapa';
import { mojeOpravneni } from '@/lib/opravneni';
import { lzePotvrdit, vyprselo } from '@/lib/stavba/potvrzeni';
import { naMapuZeSpravy, popisekPrvku } from '@/lib/mapka-trati';
import { moznostiPosunu, prerovnani } from '@/lib/stavba/poradi';
import { podminkyPrijeti } from '@/lib/stavba/prijeti';
import { posliUkony, zaradPoradi, zaradVymenu } from '@/lib/stavba/ukony';
import { precislovani } from '@/lib/stavba/vymena';
import { cekajici as cekajiciUkony } from '@/lib/outbox';
import { jePouzePomocnik } from '@/lib/role';
import {
  predpisRadky,
  dvoukonec,
  jeZMapy,
  radkyPrvku,
  stavRadky,
  znackyZTrati,
  type ZnackaNaOse,
  predpisPrvku,
} from '@/lib/radka-trati';
import {
  NAZVY_SMERU,
  SMERY,
  azimut,
  vzdalenostM,
  dlazdiceNabidky,
  ZNACENI,
  jmenaBodu,
  vyzvaBodu,
  kolmice,
  NEJKRATSI_LINIE_M,
  patriSmer,
  type Predvolba,
  type TypStavby,
  type Volba,
} from '@/lib/stavba-prvku';
import {
  cekajici,
  novyKlic,
  zahod,
  zarad,
  type CekajiciPrvek,
  type PrvekKPostaveni,
} from '@/lib/stavba/fronta';
import { odesliFrontu } from '@/lib/stavba/odesilani';
import { hlidejFrontu } from '@/lib/stavba/hlidani';
import {
  popisPresnosti,
  posud,
  slovoPolohy,
  stavPolohy,
  type Fix,
  type Posudek,
  type StavPolohy,
} from '@/lib/stavba/poloha';
import { TeckaPolohy } from '@/components/tecka-polohy';
import { useZamekRestartu } from '@/lib/restart';

/**
 * Stavitel trati: pípni, popojeď, pípni.
 *
 * <b>Zadání</b> (Filip, 10. 10. 2026): *„Stavitel bude potřebovat kliknout
 * na typ prvku, dostat se do obrazovky pro daný typ a tam to jen pípnout,
 * zvolit atributy, popojet, pípnout."* A proč to má být appka a ne web:
 * *„Jede a tahá se se závažím a lany na motoráku, není dobré ho zatěžovat
 * formem a textíky."*
 *
 * <para>
 * <b>Pravidla průvodce jsou ve sdíleném modulu</b> (`lib/stavba-prvku.ts`,
 * kopie z `packages/stavba/`), tentýž, ze kterého staví web. Kolik bodů
 * který typ potřebuje, jak se jmenují a jaké předpisy dávají smysl, tedy
 * nejde v appce říct jinak než na webu. Tahle obrazovka je jen ruce.
 * </para>
 *
 * <para>
 * <b>Co appka přidává nad prohlížeč, je fronta</b>, ne obrazovky. Pípat
 * umí i prohlížeč na telefonu; co neumí, je podržet prvek, když není
 * signál, a odeslat ho, až bude. Prvek se proto staví jedním požadavkem
 * (`POST …/trat/prvky/postav`) a čeká v SQLite.
 * </para>
 *
 * <para>
 * <b>Co obrazovka vědomě neumí:</b> přenastavení značky (cesta pro
 * zvláštní případ, ta zůstává na webu). Fotku u značky přidá detail
 * značky (TR6, 14. 12. 2026); `expo-image-picker` je v appce od 26. 11.
 * a otisk se tím nehýbe.
 * </para>
 *
 * <para>
 * <b>Výběr bodu z mapy umí od 28. 11. 2026</b> (Filip, mimo republiku:
 * *„trať můžu stavět prostě doma, mimo vodu. A určitě potřebuji mít možnost
 * pípnout to z mapy."*). Do té doby ho vědomě neměla — „na vodě telefon
 * měří" — jenže mimo Česko ověření polohy pípnutí zastavilo a jiná cesta
 * nebyla. Pípnutí z družic dál hlídá `posud`; bod z mapy nemá přesnost
 * a server ho pozná podle zdroje `Mapa`.
 * </para>
 */

/** Jak se o prvku mluví v seznamu. Táž slova jako na webu. */
const NAZVY_TYPU: Record<string, string> = {
  OtocnaBoje: 'otočná bóje',
  PrujezdniBoje: 'průjezdní bóje',
  Brana: 'brána',
  OtocnaBrana: 'otočná brána',
  OtocnaZona: 'otočná zóna',
  Odskok: 'otočná s odskokem',
  Start: 'start',
  Cil: 'cíl',
};

function popisPrvku(p: PrvekSpravy): string {
  const strana = p.strana === 'PoLeve' ? 'levobokem' : p.strana === 'PoPrave' ? 'pravobokem' : null;
  const znacky = p.b ? `${p.a.nazev} – ${p.b.nazev}` : p.a.nazev;
  return [NAZVY_TYPU[p.typ ?? ''] ?? p.typ, znacky, strana].filter(Boolean).join(' · ');
}

/**
 * Jak dlouho po zavření mapy se nebere Pípnout: zavírací animace a jedno
 * houpnutí navíc.
 */
const KLID_PO_MAPE_MS = 600;

/** Výchozí značení: naše bóje. Tatáž předvolba, jakou nabízí web. */
const VYCHOZI_ZNACENI = ZNACENI.find((z) => z.id === 'NaseBoje')!;

/**
 * Nasbíraný bod rozdělaného prvku: změřený telefonem, nebo vybraný z mapy.
 * Zdroj se pamatuje u bodu, ne u prvku — u startu se klidně pípne bóje
 * z vody a konec u mola z mapy.
 */
type BodStavby = Fix & {
  zdroj: 'Telefon' | 'Mapa';
  /**
   * <b>Značení patří bodu, ne prvku</b> (Filip, 5. 12. 2026). Konce startu
   * a brány bývají různé věci — zelený kužel na jednom, plameňák na druhém —
   * a jedno značení za celý prvek zapsalo oběma totéž. Bere se to, co je
   * vybrané ve chvíli pípnutí, stejně jako ve webovém staviteli.
   */
  znak: Predvolba;
};

export default function StavbaTrati() {
  const { slug, zavod } = useLocalSearchParams<{ slug: string; zavod: string }>();
  const router = useRouter();
  const t = useTheme();
  const s = styly(t);

  const { fix, opravneni } = usePoloha(true);
  const okraje = useSafeAreaInsets();
  const [zMapy, setZMapy] = useState(false);
  // Kam se mapa naposledy posunula. Omylem zavřený výběr (na Androidu
  // s gesty je tah od kraje systémové Zpět) se otevře tam, kde byl;
  // nový bod tuhle paměť smaže, ať další výběr začne u něj.
  const [stredMapy, setStredMapy] = useState<Bod | null>(null);
  // Co výběr ukazuje, zachycené při otevření. Modal po zavření ještě
  // dojíždí animací, a kdyby četl živý stav, problikl by v něm už další
  // bod: nový nadpis, tečka pod křížkem a „Moc blízko" (viděno
  // v simulátoru 28. 11. 2026).
  const [mapaPro, setMapaPro] = useState<{ copipat: string; body: BodStavby[] } | null>(null);
  /**
   * <b>Klid po zavření mapy</b> (nezávislá kontrola, 28. 11. 2026).
   * „Zpět" v mapě leží nad Pípnout; druhé klepnutí dvojklepu z houpnutí
   * lodi by po zavření pípnulo bod tam, kde zrovna stojí loď.
   */
  const klidDo = useRef(0);
  const zavriMapu = () => {
    klidDo.current = Date.now() + KLID_PO_MAPE_MS;
    setZMapy(false);
  };

  // Která značka má otevřený detail. <b>Drží se jen jako klíč k bóji</b>:
  // detail ukazuje vždycky tu ze seznamu, který se po každém úkonu načte
  // znovu. Snímek z okamžiku klepnutí ukazoval po přebarvení starou barvu,
  // i když ji server už měl novou (Filip, 4. 12. 2026). Kdyby bóje ze
  // seznamu zmizela, zůstane poslední známý tvar, ať se detail nezavře
  // uprostřed rozhodování.
  const [otevrena, setVybrana] = useState<ZnackaNaOse | null>(null);

  // Kdo se dívá. Pomocník smí přesouvat, ale ne sebrat, přerovnat ani
  // mazat (rozhodnutí 10) — a to pravidlo patří k rolím, ne sem.
  const { data: ja } = useData(mojeOpravneni);

  // Odemčení má dvě fáze: první klepnutí jen řekne, co se tím veřejně
  // stane. Je to úkon, o kterém se venku ví.
  const [prestavuje, setPrestavuje] = useState(false);

  // Zahození prvku z fronty: který terč je ve druhé fázi a odkdy.
  const [zahazuje, setZahazuje] = useState<number | null>(null);
  const [otevrenoV, setOtevrenoV] = useState<number | null>(null);

  // Kolik úkonů detailu čeká na signál. Patří do dolního pruhu: je to
  // dluh vůči serveru a stavitel o něm musí vědět dřív, než odjede.
  const [cekaUkonu, setCekaUkonu] = useState(0);

  const { data: zavodData, chyba: chybaZavodu, nacita, obnov } = useData(
    useCallback(() => nactiRozestavenouTrat(slug, zavod), [slug, zavod]),
  );

  const [prvky, setPrvky] = useState<PrvekSpravy[] | null>(null);

  // Fotky bójí pro náhled v řádce (Filip, 4. 12. 2026): kde ji někdo
  // z vody pořídil, ukáže se v seznamu a klepnutím se zvětší. Načítá se
  // jen tehdy, když nějaká bóje fotku má — jinak je to dotaz navíc.
  const [fotkyBoji, setFotkyBoji] = useState<Map<number, { nahled: string; velky: string }>>(new Map());
  const [velkaFotka, setVelkaFotka] = useState<string | null>(null);
  const fotekCelkem = (prvky ?? []).reduce((n, p) => n + p.a.fotek + (p.b?.fotek ?? 0), 0);
  useEffect(() => {
    if (fotekCelkem === 0) return;
    let plati = true;
    nactiBojeSpravy(slug, zavod)
      .then((boje) => {
        if (!plati || !boje) return;
        const m = new Map<number, { nahled: string; velky: string }>();
        for (const b of boje) if (b.fotky?.length) m.set(b.id, b.fotky[0]);
        setFotkyBoji(m);
      })
      .catch(() => undefined);
    return () => {
      plati = false;
    };
  }, [slug, zavod, fotekCelkem]);
  const naMape = useMemo(() => naMapuZeSpravy(prvky ?? []), [prvky]);
  const vybrana = otevrena
    ? (znackyZTrati(prvky ?? []).find((z) => z.boje.id === otevrena.boje.id) ?? otevrena)
    : null;
  const [fronta, setFronta] = useState<CekajiciPrvek[]>([]);
  const [hlaska, setHlaska] = useState<string | null>(null);
  const [posila, setPosila] = useState(false);

  // Průvodce. Stav je schválně plochý: každý krok plyne z toho, co je
  // vyplněné, takže se nedá dostat do stavu, který nikam nevede.
  const [typ, setTyp] = useState<TypStavby | null>(null);
  const [volba, setVolba] = useState<Volba | null>(null);
  const [znaceni, setZnaceni] = useState<Predvolba>(VYCHOZI_ZNACENI);
  const [body, setBody] = useState<BodStavby[]>([]);
  // Rozpracovaný prvek je jen v paměti: restart by zahodil změřené body
  // a stavitel by bóji objížděl znovu.
  useZamekRestartu('stavba', typ !== null || body.length > 0 || posila);
  useEffect(() => setStredMapy(null), [body.length, typ]);
  const [smer, setSmer] = useState<(typeof SMERY)[number] | null>(null);

  /** Vrací větu chyby, nebo null, když se odemklo (detail značky ji ukáže u sebe). */
  const odemkni = useCallback(async (): Promise<string | null> => {
    setPosila(true);
    setHlaska(null);
    try {
      await prestavbaTrati(slug, zavod);
      setPrestavuje(false);
      obnov();
      setHlaska('Trať je odemčená. Veřejně se hlásí, že se přestavuje.');
      return null;
    } catch (e) {
      const proc = e instanceof Error ? e.message : 'Odemknout se nepovedlo.';
      setHlaska(proc);
      return proc;
    } finally {
      setPosila(false);
    }
  }, [slug, zavod, obnov]);

  // Posun stavu trati z bloku Přijetí. Bez fronty: rozhodnutí o trati
  // padá na břehu se signálem a bez něj se nemá tvářit, že prošlo.
  const posunStavu = useCallback(
    async (krok: 'hotovo' | 'prijeti' | 'vraceni', duvod?: string) => {
      if (!zavodData) return;
      setPosila(true);
      setHlaska(null);
      try {
        await posunTrati(slug, zavod, krok, zavodData.id, duvod);
        // Výsledek ukáže blok Přijetí sám (štítek, důvod, další krok);
        // věta pod ním by jen opakovala, co je nad ní.
        obnov();
      } catch (e) {
        setHlaska(e instanceof Error ? e.message : 'Nepovedlo se. Zkus to znovu, až bude signál.');
      } finally {
        setPosila(false);
      }
    },
    [slug, zavod, zavodData, obnov],
  );

  const nactiPrvky = useCallback(async () => {
    setPrvky(await nactiPrvkySpravy(slug, zavod));
  }, [slug, zavod]);

  // <b>Přerovnání v seznamu</b> (Filip, video 4. 12. 2026). Režim, ne
  // šipky na každé řádce natrvalo: v běžném stavu klepnutí na řádku
  // otevírá detail a šipky by z každé řádky udělaly tři terče.
  const [prerovnavaChci, setPrerovnava] = useState(false);
  const [chybaPoradi, setChybaPoradi] = useState<string | null>(null);
  const [posouva, setPosouva] = useState(false);
  const posunPrvek = useCallback(
    async (prvek: number, nahoru: boolean) => {
      if (posouva || !prvky) return;
      setPosouva(true);
      setChybaPoradi(null);
      try {
        const ukony = prerovnani(prvky, prvek, nahoru);
        for (const u of ukony) zaradPoradi({ serie: slug, zavod }, u.prvek, u.vstup);
        // <b>Pořadí se překreslí hned, i bez signálu</b> (nezávislá
        // kontrola, 4. 12. 2026). Další klepnutí musí počítat z toho, co
        // už leží ve frontě, ne ze stavu serveru — jinak dva posuny bez
        // signálu skončí dvěma prvky na tomtéž místě.
        setPrvky((stare) =>
          stare?.map((p) => {
            const u = ukony.find((x) => x.prvek === p.id);
            return u ? { ...p, poradi: u.vstup.poradi } : p;
          }) ?? stare,
        );
        const v = await posliUkony();
        const odmitnuty = v.stoji.find((x) => x.odmitnuto);
        if (odmitnuty) {
          setChybaPoradi(odmitnuty.proc);
          await nactiPrvky().catch(() => undefined);
        } else if (v.stoji.length > 0) {
          setChybaPoradi('Bez signálu — pořadí se pošle, až bude.');
        } else {
          // Ze serveru až po doručení; bez signálu by přepsal to, co je ve frontě.
          await nactiPrvky().catch(() => undefined);
        }
      } catch (e) {
        setChybaPoradi(e instanceof Error ? e.message : 'Přerovnat se nepovedlo.');
      } finally {
        setCekaUkonu(cekajiciUkony().length);
        setPosouva(false);
      }
    },
    [posouva, prvky, slug, zavod, nactiPrvky],
  );

  // <b>Čísla ve jménech po přerovnání</b> (Filip, 11. 12. 2026): po
  // „Hotovo, pořadí sedí" dostanou značky číslo svého nového místa, aby
  // „2. otočná 3" nemátlo. Jména jsou prvku v téhle trati, klonů se to
  // netýká. Fronta jde podle zařazení, takže přejmenování dojde až po
  // přerovnání, které už v ní leží.
  const potvrdPoradi = useCallback(async () => {
    if (!prvky) return;
    const prejmenovat = precislovani(prvky, -1);
    if (prejmenovat.length === 0) return;
    for (const { prvek: q, vstup } of prejmenovat)
      zaradVymenu({ serie: slug, zavod }, q.id, `jména značek ${q.poradi}. prvku`, vstup);
    try {
      const v = await posliUkony();
      const odmitnuty = v.stoji.find((x) => x.odmitnuto);
      if (odmitnuty) setChybaPoradi(odmitnuty.proc);
      else if (v.stoji.length > 0) setChybaPoradi('Bez signálu — jména značek se srovnají, až bude.');
      if (v.stoji.length === 0 || odmitnuty) await nactiPrvky().catch(() => undefined);
    } catch (e) {
      setChybaPoradi(e instanceof Error ? e.message : 'Srovnat jména značek se nepovedlo.');
    } finally {
      setCekaUkonu(cekajiciUkony().length);
    }
  }, [prvky, slug, zavod, nactiPrvky]);

  const obnovFrontu = useCallback(() => {
    setFronta(cekajici(slug, zavod));
  }, [slug, zavod]);

  useEffect(() => {
    void nactiPrvky();
    obnovFrontu();
  }, [nactiPrvky, obnovFrontu]);

  /**
   * Zkusí vyprázdnit frontu. <b>Volá se i při otevření obrazovky</b>:
   * stavitel se k signálu vrátí dřív, než postaví další prvek, a čekat
   * s odesláním na jeho další klepnutí by nedávalo smysl.
   */
  const posliCoJde = useCallback(async () => {
    if (posila) return;
    setPosila(true);
    try {
      const vysledek = await odesliFrontu(slug, zavod);
      // Úkony detailu (sebrání, značení, pořadí, mazání, přesun) jdou
      // vlastní frontou: na pořadí prvků nezávisí, takže je odmítnutý
      // prvek nemá co blokovat.
      const ukony = await posliUkony();
      setCekaUkonu(cekajiciUkony().length);
      obnovFrontu();
      if (vysledek.odeslano > 0 || ukony.odeslano > 0) await nactiPrvky();
    } finally {
      setPosila(false);
    }
  }, [slug, zavod, posila, obnovFrontu, nactiPrvky]);

  useEffect(() => {
    void posliCoJde();
    // Jen při otevření obrazovky; dál se posílá po každém postaveném prvku.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, zavod]);

  // TR4: fronta se pošle i bez klepnutí — při návratu appky do popředí
  // a každých 10 s, dokud něco čeká (`lib/stavba/hlidani.ts`). Volá se
  // vždycky poslední `posliCoJde`, ať interval nedrží starý stav.
  const posliRef = useRef(posliCoJde);
  posliRef.current = posliCoJde;
  const cekaNeco = fronta.some((f) => !f.odmitnuto) || cekaUkonu > 0;
  useEffect(() => hlidejFrontu(() => void posliRef.current(), cekaNeco, AppState), [cekaNeco]);

  const zamcena = zavodData?.stav === 'Prijato';
  // Rozhodčí, který přišel trať přijmout, se dívá, ne staví: průvodce
  // a dolní pruh pípání se mu schovají, ať je mapka hned pod blokem
  // Přijetí. Stavitel (bez práva přijmout) staví dál i v „hotovo".
  const kontroluje = zavodData?.stav === 'Hotovo' && zavodData.smiPrijmout;
  // Režim platí, jen dokud dává smysl: když trať zamkne rozhodčí nebo
  // prvek zbude jeden, tlačítko „Hotovo" zmizí — a s ním i režim, jinak
  // by zůstaly neklepatelné řádky (nezávislá kontrola, 4. 12. 2026).
  const lzePrerovnat =
    !zamcena && !jePouzePomocnik(ja ?? null, slug, zavod) && (prvky?.length ?? 0) > 1;
  const prerovnava = prerovnavaChci && lzePrerovnat;
  // Bez přístupu k poloze fix nikdy nepřijde a „Čekám na polohu
  // z družic" by čekalo donekonečna (nezávislá kontrola, 28. 11. 2026).
  const posudek: Posudek =
    opravneni === 'ne'
      ? { ok: false, proc: 'Bez přístupu k poloze pípnout nejde. Bod vezmi z mapy.' }
      : posud(fix, Date.now());
  // TR8: stav polohy slovem a tečkou, s hysterezí 25 → 20 m. Pamatuje
  // si předchozí stav; o pípnutí dál rozhoduje jen `posudek`.
  const predchoziPoloha = useRef<StavPolohy | null>(null);
  const poloha = stavPolohy(posudek, fix?.presnostM, predchoziPoloha.current);
  predchoziPoloha.current = poloha;

  // Kolikátý prvek se staví — jen do automatických jmen. Počítá se
  // i s tím, co čeká ve frontě: jinak by dvě značky postavené bez signálu
  // dostaly totéž jméno.
  const dalsiPoradi = (prvky?.length ?? 0) + fronta.length + 1;
  const jmena = typ ? jmenaBodu(typ, volba, dalsiPoradi) : [];
  const dalsiBod = typ ? typ.body[body.length] : null;
  // Výzva smí záviset na předpisu (nález J5), proto ne `dalsiBod.vyzva`.
  const dalsiVyzva = typ ? vyzvaBodu(typ, volba, body.length) : null;
  const vsechnyBody = typ ? body.length >= typ.body.length : false;
  const cekaNaSmer = typ ? patriSmer(typ) && vsechnyBody && smer === null : false;

  /**
   * <b>Obrazovka dojede k tomu, co je na řadě</b> (Filip, 15. 12. 2026).
   * Průvodce stojí nahoře a dlaždice pod sebou mizí, takže po volbě níž
   * v nabídce zůstalo značení i „Postavit prvek" nad obrazovkou a prvek
   * vypadal postavený. Rozvržení se nemění, jen se doroluje.
   */
  const rolovani = useRef<ScrollView>(null);
  const pruvodceY = useRef(0);
  useEffect(() => {
    if (!typ) return;
    rolovani.current?.scrollTo({ y: Math.max(0, pruvodceY.current - 12), animated: true });
  }, [typ, body.length, cekaNaSmer]);

  const vycisti = () => {
    setTyp(null);
    setVolba(null);
    setZnaceni(VYCHOZI_ZNACENI);
    setBody([]);
    setSmer(null);
  };

  /**
   * Zapíše bod. <b>Poloha se bere znovu při každém doteku</b> — mezi
   * dvěma body se popojede, takže držet jedno měření by druhou značku
   * položilo tam, kde stála první. Jestli je fix čerstvý, rozhoduje
   * `posud`, ne tahle funkce.
   */
  const pipni = () => {
    if (!fix || !posudek.ok || !typ || Date.now() < klidDo.current) return;
    setBody([...body, { ...fix, zdroj: 'Telefon', znak: znaceni }]);
    setHlaska(null);
  };

  /**
   * Bod z mapy. Přesnost nemá — vymyslet k bodu z mapy metry by byla lež
   * v záznamu, a server ji u zdroje `Mapa` ani nepřijme. Čas je čas výběru.
   */
  const vzitZMapy = (bod: Bod) => {
    if (!typ) return;
    setBody([
      ...body,
      { sirka: bod.sirka, delka: bod.delka, presnostM: null, kdy: Date.now(), zdroj: 'Mapa', znak: znaceni },
    ]);
    zavriMapu();
    setHlaska(null);
  };

  /** Složí prvek, zařadí ho do fronty a hned zkusí odeslat. */
  const postav = async () => {
    if (!typ || !volba || !vsechnyBody) return;

    const vstup: PrvekKPostaveni = {
      klic: novyKlic(),
      typ: volba.typ,
      body: body.map((b, i) => ({
        nazev: jmena[i] ?? `značka ${dalsiPoradi}`,
        sirka: b.sirka,
        delka: b.delka,
        // Přesnost hlásí jen měření. Když ji telefon neudá, neposílá se
        // nic — vymyslet k poloze metry by byla lež v záznamu. Bod z mapy
        // ji nemá nikdy.
        presnostM: b.zdroj === 'Mapa' ? null : b.presnostM,
        zdroj: b.zdroj,
        barva: b.znak.barva,
        tvar: b.znak.tvary[0] ?? null,
        znaceni: b.znak.id,
        // Kdy se značka postavila, ne kdy to doputovalo na server.
        postavenaV: new Date(b.kdy).toISOString(),
      })),
      strana: volba.strana,
      smer: patriSmer(typ) ? smer : null,
      druhStartu: volba.druhStartu ?? null,
    };

    const popis = `${dalsiPoradi}. ${volba.detail}`;
    zarad(slug, zavod, popis, vstup);
    obnovFrontu();
    vycisti();
    setHlaska(`${popis} — zařazeno.`);
    await posliCoJde();
  };

  /**
   * Zahození má dvě fáze na témž terči, který se nepohne. První klepnutí
   * potvrzení otevře, druhé maže — a mezi nimi je prodleva proti
   * dvojklepu z houpnutí lodi. Po pěti vteřinách se to vrátí zpátky.
   */
  const zahodCekajici = (id: number) => {
    const ted = Date.now();
    if (zahazuje !== id || vyprselo(otevrenoV, ted)) {
      setZahazuje(id);
      setOtevrenoV(ted);
      return;
    }
    if (!lzePotvrdit(otevrenoV, ted)) return;

    setZahazuje(null);
    setOtevrenoV(null);
    zahod(id);
    obnovFrontu();
    void posliCoJde();
  };

  if (nacita && !zavodData && prvky === null) return <Nacitani />;
  if (chybaZavodu && !zavodData && prvky === null) {
    return <Chyba text={chybaZavodu} onZkusZnovu={obnov} />;
  }

  const stojici = fronta.find((f) => f.odmitnuto) ?? null;

  // Co se zrovna pípá. Prázdno znamená, že hlavní akce v tomhle stavu
  // není — vybírá se dlaždice, čeká se na směr, nebo je trať zamčená.
  const copipat =
    !zamcena && typ && volba && !vsechnyBody && !cekaNaSmer ? jmena[body.length] : null;

  return (
    <View style={{ flex: 1, backgroundColor: t.pozadi }}>
    <ScrollView
      ref={rolovani}
      contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
      refreshControl={
        <RefreshControl
          refreshing={false}
          onRefresh={() => {
            void nactiPrvky();
            void posliCoJde();
            obnov();
          }}
          tintColor={t.voda}
        />
      }>
      <Nadpis naZpet={() => router.back()} zpetKam="Stavba trati — zpět na regatu">
        Stavba trati
      </Nadpis>

      {/* <b>Přijetí trati nahoře</b> (Filip, 4. 12. 2026): stavitel tu
          hlásí hotovo, rozhodčí ve svém mobilu přijme nebo vrátí a jde
          rovnou ke startu. Zámek se tím ukazuje nahoře, ne až jako chyba
          od serveru — dozvědět se o něm z odmítnutého prvku je na vodě
          o dvě klepnutí navíc. Přestavba je v bloku u přijaté trati
          (Filip, 21. 11. 2026: *„má to jít odevšad"*). */}
      {zavodData ? (
        <PrijetiTrati
          trat={zavodData}
          podminky={podminkyPrijeti(prvky ?? [], fronta.length + cekaUkonu)}
          posila={posila}
          pomocnik={jePouzePomocnik(ja ?? null, slug, zavod)}
          posun={posunStavu}
          prestavba={odemkni}
          // Ne `back()`: stavba se otevírá i dlaždicí na úvodu a zpět by
          // vedlo tam, ne ke startu. `dismissTo` se vrátí na regatu, když
          // pod stavbou je, jinak ji stavbou nahradí.
          keStartu={() => router.dismissTo(`/serie/${slug}/zavody/${zavod}`)}
        />
      ) : null}

      {opravneni === 'ne' ? (
        <View style={[s.pas, { backgroundColor: t.zvyrazneni, borderColor: t.stavZruseny }]}>
          <Text style={{ color: t.text, fontWeight: '600' }}>Appka nemá přístup k poloze.</Text>
          <Text style={{ color: t.tlumeny, marginTop: 2 }}>
            Bez ní se pípnout nedá. Povol ji v nastavení telefonu.
          </Text>
        </View>
      ) : null}

      {fronta.length > 0 ? (
        <View style={[s.pas, { backgroundColor: t.papir, borderColor: t.linka }]}>
          <Text style={{ color: t.text, fontWeight: '600' }}>
            {fronta.length === 1 ? '1 prvek čeká na odeslání' : `${fronta.length} prvků čeká na odeslání`}
            {posila ? ' — posílám…' : ''}
          </Text>
          {stojici ? (
            <>
              <Text
                style={{
                  color: stojici.odmitnuto ? t.stavZruseny : t.tlumeny,
                  marginTop: 4,
                }}>
                {stojici.potiz}
              </Text>
              <Text style={{ color: t.tlumeny, marginTop: 2, fontSize: 13 }}>
                Dokud tenhle prvek stojí, čeká i všechno za ním — pořadí na trati
                určuje server podle pořadí, v jakém prvky dorazí.
              </Text>

              {/* <b>Zkusit znovu stojí nad Zahodit</b> a obojí je obrysové
                  (rozhodnutí 6 prvního konzilia): jediná plná barevná
                  plocha na obrazovce zůstává pípnutí. */}
              <Pressable
                disabled={posila}
                onPress={() => void posliCoJde()}
                style={({ pressed }) => [
                  s.odemknout,
                  { borderColor: t.linka, marginTop: 10, opacity: pressed ? 0.6 : 1 },
                ]}>
                <Text style={{ color: t.text, fontWeight: '600' }}>Zkusit znovu</Text>
              </Pressable>

              {/* <b>Zahodit se nabízí jen u vady prvku.</b> Když stojí
                  okolnosti — výpadek proxy, chybějící signál —, prvek je
                  v pořádku a fronta se rozjede sama; nabídnout tam mazání
                  nenahraditelného měření by byla ta nejhorší rada. */}
              {stojici.odmitnuto ? (
                <Pressable
                  onPress={() => zahodCekajici(stojici.id)}
                  style={({ pressed }) => [
                    s.odemknout,
                    {
                      borderColor: zahazuje === stojici.id ? t.stavZruseny : t.linka,
                      marginTop: 8,
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}>
                  <Text
                    style={{
                      color: zahazuje === stojici.id ? t.stavZruseny : t.tlumeny,
                      fontWeight: '600',
                    }}>
                    {zahazuje === stojici.id
                      ? 'Klepni ještě jednou — měření zmizí'
                      : `Zahodit „${stojici.popis}"`}
                  </Text>
                </Pressable>
              ) : null}
            </>
          ) : null}
        </View>
      ) : null}

      {hlaska ? <Text style={{ color: t.jede, marginBottom: 12 }}>{hlaska}</Text> : null}

      {zamcena || kontroluje ? null : (
        <View
          onLayout={(e) => {
            pruvodceY.current = e.nativeEvent.layout.y;
          }}>
          <Sekce>
            {!typ
              ? 'Co stavíš'
              : cekaNaSmer
                ? 'Kterým směrem'
                : vsechnyBody
                  ? 'Hotovo?'
                  : (dalsiVyzva ?? dalsiBod?.vyzva ?? 'Pípni')}
          </Sekce>

          {/* 1. <b>Jedna úplná věc na dlaždici</b> (Filip, 18. 11. 2026;
              nález 2 návrhu konzilia). Dřív to byly dva kroky — nejdřív
              kolik bodů se pípá, pak co loď udělá. Jenže stavitel veze
              v lodi žlutou bóji a ví, že to bude otočná, kterou se jede
              levobokem: jedna věc, ne dvě. „Jedna značka" byla kategorie
              vymyšlená kvůli zápisu, ne vlastnost trati.

              <b>Dva sloupce, protože dvanáct řádků se nevejde.</b> Ani bez
              mezer: 12 × 56 je 672 pt proti 596 volným. Zmenšit řádek na
              44 pt by stlačilo rozteč z 68 na 48 — a na motoráku je jeden
              člověk, který zároveň kormidluje (Filip, 18. 11. 2026), takže
              se terče zmenšovat nebudou. V mřížce vyjde seznam na zhruba
              400 pt a neroluje; rolování je v rukavicích nejhorší možná
              interakce, protože nechtěné klepnutí během něj zapíše prvek.

              Pořadí dlaždic je hitparáda podle použití — žije v `NABIDKA`
              ve sdílených pravidlech i s tím, že je to zatím odhad. */}
          {!typ ? (
            <View style={s.nabidka}>
              {dlazdiceNabidky().map((d) => (
                <Pressable
                  key={d.jmeno}
                  onPress={() => {
                    setTyp(d.typ);
                    setVolba(d.volba);
                  }}
                  style={({ pressed }) => [
                    s.dlazdice,
                    { backgroundColor: t.papir, borderColor: t.linka, opacity: pressed ? 0.6 : 1 },
                  ]}>
                  {/* Ikonka: kudy kolem značek loď jede (Filip, 4. 12. 2026). */}
                  <NahledPrvku typ={d.typ} stopa={d.volba.stopa} />
                  <Text style={{ color: t.text, fontSize: 15, fontWeight: '600', marginTop: 6 }}>
                    {d.jmeno}
                  </Text>
                  <Text style={{ color: t.tlumeny, fontSize: 12, marginTop: 2 }}>{d.detail}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {/* 3. Pípání. Značení má rozumnou výchozí hodnotu, takže nic
              nečeká na volbu — tlačítko je odemčené od začátku. */}
          {typ && volba && !vsechnyBody ? (
            <View>
              {/* U prvku se dvěma body říct, čí značení se vybírá: patří
                  jen bodu, který se pípne teď. */}
              {typ.body.length > 1 && jmena[body.length] ? (
                <Text style={{ color: t.tlumeny, marginBottom: 6 }}>
                  Čím je {jmena[body.length]}
                </Text>
              ) : null}
              <View style={s.znaceni}>
                {ZNACENI.map((z) => (
                  <Pressable
                    key={z.id}
                    onPress={() => setZnaceni(z)}
                    style={[
                      s.chip,
                      {
                        borderColor: znaceni.id === z.id ? t.voda : t.linka,
                        backgroundColor: znaceni.id === z.id ? t.voda : t.papir,
                      },
                    ]}>
                    <Text
                      style={{
                        color: znaceni.id === z.id ? pismoNaVyplni(t, t.voda) : t.tlumeny,
                        fontWeight: '600',
                        fontSize: 13,
                      }}>
                      {z.jmeno}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {/* Pípnutí odsud odešlo do pevného dolního pruhu
                  (rozhodnutí 1): hlavní práce dne nesmí odrolovat pod
                  hranu displeje, a na `Fronta` ležela přesně tam. */}
              <Pressable onPress={vycisti} style={s.zpet}>
                <Text style={{ color: t.tlumeny }}>Zahodit rozdělaný prvek</Text>
              </Pressable>
            </View>
          ) : null}

          {/* 4. Růžice u startu a cíle. Nabízí dvě možnosti, ne osm:
              šipka je vždycky kolmá na linii, takže třetí by nemohla
              být správně. */}
          {typ && volba && cekaNaSmer ? (
            <View>
              {(kolmice(body[0], body[1]) ?? []).map((sm) => (
                <Pressable
                  key={sm}
                  onPress={() => setSmer(sm)}
                  style={({ pressed }) => [
                    s.velke,
                    { backgroundColor: t.papir, borderColor: t.linka, opacity: pressed ? 0.6 : 1 },
                  ]}>
                  <Text style={{ color: t.text, fontSize: 18, fontWeight: '600' }}>
                    {NAZVY_SMERU[sm]}
                  </Text>
                </Pressable>
              ))}
              {kolmice(body[0], body[1]) === null ? (
                <Prazdno text="Oba body leží skoro na sobě, takže z nich linie nevyjde. Pípni je znovu dál od sebe." />
              ) : null}
              <Pressable onPress={vycisti} style={s.zpet}>
                <Text style={{ color: t.tlumeny }}>Zahodit rozdělaný prvek</Text>
              </Pressable>
            </View>
          ) : null}

          {/* 5. Potvrzení. U typů bez růžice by prvek mohl vzniknout
              posledním pípnutím, ale jedno klepnutí navíc je proti
              špatně postavenému prvku nic. */}
          {typ && volba && vsechnyBody && !cekaNaSmer ? (
            <View>
              <Text style={{ color: t.text, marginBottom: 8 }}>
                {dalsiPoradi}. {volba.jmeno.toLowerCase()} — {jmena.join(' a ')}
                {smer ? `, ${NAZVY_SMERU[smer]}` : ''}
              </Text>
              <Pressable
                onPress={() => void postav()}
                style={({ pressed }) => [
                  s.pipnout,
                  { backgroundColor: t.jede, opacity: pressed ? 0.7 : 1 },
                ]}>
                <Text style={{ color: pismoNaVyplni(t, t.jede), fontSize: 20, fontWeight: '700' }}>
                  Postavit prvek
                </Text>
              </Pressable>
              <Pressable onPress={vycisti} style={s.zpet}>
                <Text style={{ color: t.tlumeny }}>Zahodit rozdělaný prvek</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      )}

      <Sekce>Co už stojí</Sekce>
      {prvky === null && fronta.length === 0 ? (
        <Prazdno text="Trať se zatím nenačetla. Bez signálu se stavět dá, jen nevidíš, co na ní je." />
      ) : (prvky?.length ?? 0) + fronta.length === 0 ? (
        <Prazdno text="Na trati zatím nic nestojí. Začni prvním prvkem." />
      ) : (
        <>
          {/* <b>Mapka s dráhou</b> (Filip, video 4. 12. 2026: *„kde už mi to
              kreslí tu dráhu, tak jako to máme třeba u toho webu"*). Jen
              z toho, co došlo na server — rozdělaný prvek je výš v průvodci. */}
          {naMape.length > 0 ? (
            <View style={{ marginBottom: 12 }}>
              <MapkaTrati prvky={naMape} />
            </View>
          ) : null}
          {lzePrerovnat ? (
            <Pressable
              onPress={() => {
                setPrerovnava((x) => !x);
                setChybaPoradi(null);
                if (prerovnava) void potvrdPoradi();
              }}
              accessibilityRole="button"
              style={({ pressed }) => [
                s.prerovnat,
                { borderColor: prerovnava ? t.voda : t.linka, opacity: pressed ? 0.6 : 1 },
              ]}>
              <Text style={{ color: t.voda, fontSize: 16, fontWeight: '700' }}>
                {prerovnava ? 'Hotovo, pořadí sedí' : '↑↓ Změnit pořadí'}
              </Text>
            </Pressable>
          ) : null}
          {chybaPoradi ? (
            <Text style={{ color: t.stavZruseny, marginBottom: 8 }}>{chybaPoradi}</Text>
          ) : null}
          {/* <b>Osa ukazuje značky, ne průjezdy</b> (rozhodnutí 3): táž
              bóje je ve vodě jedna, i když se po ní jede dvakrát. */}
          {prerovnava ? (
            // <b>V režimu pořadí jeden řádek na průjezd, ne na značku</b>
            // (nezávislá kontrola, 4. 12. 2026). Osa značek řadí bóji podle
            // prvního průjezdu, takže posun opakovaného průjezdu by se na ní
            // neprojevil a stavitel by klepl znovu. Tady je řádek ten
            // průjezd sám, číslovaný jako na mapce — dotaz „který průjezd"
            // (rozhodnutí 6) tím vůbec nevzniká.
            <View>
              {naMape
                .slice()
                .sort((x, y) => x.poradi - y.poradi)
                .map((p) => {
                  const zdroj = (prvky ?? []).find((x) => x.id === p.klic);
                  const m = zdroj ? moznostiPosunu([zdroj], prvky ?? [], false) : null;
                  return (
                    <RadkaTrati
                      key={String(p.klic)}
                      jmeno={`${p.poradi}. ${popisekPrvku(p)}`}
                      predpis={zdroj ? predpisPrvku(zdroj.typ, zdroj.strana) : null}
                      barva={p.konce[0].barva}
                      tvar={p.konce[0].tvar}
                      znaceni={p.konce[0].znaceni}
                      stav={null}
                      onPress={() => undefined}
                      posun={
                        m
                          ? {
                              vys: m.vys ? () => void posunPrvek(m.prvek, true) : undefined,
                              niz: m.niz ? () => void posunPrvek(m.prvek, false) : undefined,
                            }
                          : null
                      }
                    />
                  );
                })}
            </View>
          ) : (
            <OsaTrati>
              {(() => {
                const znacky = new Map(znackyZTrati(prvky ?? []).map((z) => [z.boje.id, z]));
                return radkyPrvku(prvky ?? []).map((r) => {
                  const fotka = r.konce.map((k) => fotkyBoji.get(k.id)).find(Boolean);
                  const znacka = znacky.get(r.konce[0].id);
                  return (
                    <RadkaPrvku
                      key={r.klic}
                      radka={r}
                      stav={stavRadky({
                        zamceno: zamcena,
                        veFronte: false,
                        chybiDruhyKonec: r.clenove.some((p) => dvoukonec(p.typ) && !p.b),
                        // TR1-3: bod jen z mapy, u vody ho nikdo nenapípal.
                        zPlanu: jeZMapy(r.konce),
                        bezFotky: false,
                      })}
                      fotka={fotka?.nahled}
                      naFotku={() => fotka && setVelkaFotka(fotka.velky)}
                      onPress={() => znacka && setVybrana(znacka)}
                    />
                  );
                });
              })()}
            </OsaTrati>
          )}
          {fronta.map((f) => (
            <View
              key={f.id}
              style={[s.radek, { borderColor: t.linka, backgroundColor: t.zvyrazneni }]}>
              <Text style={{ color: t.text }}>{f.popis}</Text>
              <Text style={{ color: f.odmitnuto ? t.stavZruseny : t.tlumeny, fontSize: 13 }}>
                {f.odmitnuto ? (f.potiz ?? 'server prvek odmítl') : 'čeká na odeslání'}
              </Text>
            </View>
          ))}
        </>
      )}

      {posila ? <ActivityIndicator color={t.tlumeny} style={{ marginTop: 12 }} /> : null}

      <Modal
        visible={velkaFotka !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setVelkaFotka(null)}>
        <Pressable
          onPress={() => setVelkaFotka(null)}
          accessibilityRole="button"
          accessibilityLabel="Zavřít fotku"
          style={s.fotkaPodklad}>
          {velkaFotka ? (
            <Image source={{ uri: velkaFotka }} resizeMode="contain" style={s.fotkaVelka} />
          ) : null}
          <Text style={s.fotkaZavrit}>Klepnutím zavřeš</Text>
        </Pressable>
      </Modal>

      {vybrana ? (
        <DetailZnacky
          znacka={vybrana}
          prvky={prvky ?? []}
          serie={slug}
          zavod={zavod}
          trat={zavodData?.id}
          fix={fix}
          posudek={posudek}
          zamcena={zamcena}
          jePomocnik={jePouzePomocnik(ja ?? null, slug, zavod)}
          // Odemčení z detailu (TR3a) je totéž co na kartě přijetí, se
          // stejným právem.
          onOdemkni={zavodData?.smiPrestavet ? odemkni : undefined}
          onZavri={() => setVybrana(null)}
          konce={(() => {
            const znacky = new Map(znackyZTrati(prvky ?? []).map((z) => [z.boje.id, z]));
            const r = radkyPrvku(prvky ?? []).find(
              (x) => x.konce.length === 2 && x.konce.some((k) => k.id === vybrana.boje.id),
            );
            return r ? r.konce.flatMap((k) => znacky.get(k.id) ?? []) : [];
          })()}
          onPrepni={setVybrana}
          onZmena={async () => {
            await nactiPrvky();
            setCekaUkonu(cekajiciUkony().length);
          }}
        />
      ) : null}

    </ScrollView>

    {/* <b>Dolní pruh je ve všech stavech a je ven z rolování</b>
        (rozhodnutí 1 a 11). Vždycky nese proužek polohy — podle něj se
        pozná, jestli má pípnutí vůbec cenu —, a hlavní akci tam, kde
        v tom stavu nějaká je.

        Číslo u akce je tu schválně jedno a na pevném místě
        (rozhodnutí 8): číslo na proměnlivém řádku se musí najít, totéž
        číslo nad tlačítkem se nehledá vůbec. Azimut a vzdálenost ke
        značce patří do detailu, kde je ke které — tady se teprve pípá,
        takže cíl zatím neexistuje. */}
    {zamcena || kontroluje ? null : (
      <View
        style={[
          s.pruh,
          {
            borderColor: t.linka,
            backgroundColor: t.papir,
            // <b>Dolní bezpečný okraj</b> (Filip, 28. 11. 2026, se snímkem
            // z Ulefonu: „přepolené tlačítko"). Expo kreslí na Androidu až
            // pod systémovou lištu a kořenové rozvržení odsazuje jen nahoře.
            // Pevných 26 bodů nestačilo na tři tlačítka ◁ ○ □ (48 dp), takže
            // pod nimi zmizela spodní třetina Pípnout — a pruh se neroluje,
            // takže se k ní nedalo dostat ani tahem.
            paddingBottom: Math.max(16, okraje.bottom + 8),
          },
        ]}>
        {/* TR8: proužek nese stav polohy slovem s tečkou, ne pohyblivé
            číslo. U „nejde" je slovem věta z `posud`, která říká, co
            udělat; proto pod proužkem už druhý řádek s větou není. Nejvýš
            dva řádky: pruh je pevný a každý řádek navíc bere místo seznamu. */}
        <View style={s.prouzekPolohy}>
          <TeckaPolohy stav={poloha} />
          <Text numberOfLines={2} style={[s.pruhRadek, { color: t.tlumeny, flex: 1, marginBottom: 0 }]}>
            {(prvky?.length ?? 0) + fronta.length} {pocetPrvku((prvky?.length ?? 0) + fronta.length)}
            {' · '}
            <Text style={{ color: poloha === 'dobra' ? t.tlumeny : t.vystraha }}>{slovoPolohy(poloha, posudek)}</Text>
            {cekaUkonu > 0 ? ` · ${cekaUkonu} ${cekaUkonu === 1 ? 'úkon čeká' : 'úkonů čeká'}` : ''}
            {copipat && poloha !== 'nejde' ? ` · ${copipat}` : ''}
          </Text>
        </View>

        {copipat ? (
          <>
            {/* Živé číslo jen nad Pípnout, na pozadí pruhu (kontrast
                5,60:1), ne na modré ploše tlačítka (3,79:1). Řádek stojí
                i bez čísla, ať se tlačítka nehýbou. */}
            <View style={s.akcePruhu}>
              <Text style={[s.cisloPolohy, { color: t.tlumeny }]}>
                {posudek.ok ? popisPresnosti(fix) : ' '}
              </Text>
              <View style={{ flex: 1 }} />
            </View>
            <View style={s.akcePruhu}>
              <Pressable
                onPress={pipni}
                disabled={!posudek.ok}
                accessibilityRole="button"
                accessibilityLabel={`Pípnout ${copipat}`}
                style={({ pressed }) => [
                  s.pipnout,
                  {
                    backgroundColor: posudek.ok ? t.voda : t.linka,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}>
                <Text
                  style={{
                    color: pismoNaVyplni(t, posudek.ok ? t.voda : t.linka),
                    fontSize: 22,
                    fontWeight: '700',
                  }}>
                  Pípnout
                </Text>
              </Pressable>
              {/* Z mapy jde vždycky — doma, v zahraničí i bez signálu z družic
                  (Filip, 28. 11. 2026). Ověřuje se až bod pod křížkem.
                  <b>Když pípnutí stojí, je Z mapy plné</b>: je to jediná
                  cesta dál. <b>Místo ani velikost se ale nemění</b> —
                  přesnost na vodě kolísá kolem meze, a tlačítka, která si
                  při tom prohazují místa, by pod prstem vyměnila Pípnout
                  za mapu. */}
              <Pressable
                onPress={() => {
                  setMapaPro({ copipat, body });
                  setZMapy(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Vybrat ${copipat} z mapy`}
                style={({ pressed }) => [
                  s.zMapy,
                  {
                    borderColor: t.voda,
                    backgroundColor: posudek.ok ? t.papir : t.voda,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}>
                <Text
                  style={{
                    color: posudek.ok ? t.voda : pismoNaVyplni(t, t.voda),
                    fontSize: 18,
                    fontWeight: '700',
                  }}>
                  Z mapy
                </Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </View>
    )}

    {/* Výběr z mapy přes celou obrazovku: mapa potřebuje plochu, a pruh
        s tlačítky by ji zmenšil na proužek. */}
    <Modal visible={zMapy} animationType="slide" onRequestClose={zavriMapu}>
      <View
        style={{
          flex: 1,
          backgroundColor: t.pozadi,
          paddingTop: okraje.top,
          paddingBottom: Math.max(12, okraje.bottom),
        }}>
        <Text style={[s.mapaNadpis, { color: t.text }]}>
          {mapaPro ? `Vyber z mapy: ${mapaPro.copipat}` : 'Vyber z mapy'}
        </Text>
        <MapkaVyber
          stred={
            stredMapy ??
            vychoziStred(
              [
                body[body.length - 1],
                fronta[fronta.length - 1]?.vstup.body.at(-1),
                prvky?.length ? (prvky[prvky.length - 1].b ?? prvky[prvky.length - 1].a) : null,
              ],
              fix,
            )
          }
          body={mapaPro?.body ?? body}
          odstupM={NEJKRATSI_LINIE_M}
          procBlizko={`Od bodu, který už máš, je to pod ${NEJKRATSI_LINIE_M} m — dva body na jednom místě prvek neudělají.`}
          vyber={vzitZMapy}
          zrus={zavriMapu}
          onPohyb={setStredMapy}
        />
      </View>
    </Modal>
    </View>
  );
}

/** Prvek, prvky, prvků — ať pruh nehlásí „1 prvky". */
function pocetPrvku(n: number): string {
  if (n === 1) return 'prvek';
  return n >= 2 && n <= 4 ? 'prvky' : 'prvků';
}

const styly = (t: Barvy) =>
  StyleSheet.create({
    fotkaPodklad: {
      flex: 1,
      minHeight: 44,
      backgroundColor: 'rgba(0,0,0,0.92)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 12,
    },
    fotkaVelka: { width: '100%', height: '80%' },
    fotkaZavrit: { color: '#fff', marginTop: 14, fontSize: 15 },
    pas: {
      borderWidth: 1,
      borderRadius: 10,
      padding: 12,
      marginBottom: 12,
    },
    // Velké cíle schválně: na palubě v rukavicích se do malého tlačítka
    // nikdo netrefí a gesta jsou v nich ještě horší než klepání.
    // Mřížka o dvou sloupcích. `flexBasis` pod polovinou plus `flexGrow`
    // nechá dvojici vyplnit řádek a třetí dlaždici zalomit; `gap` drží
    // odstup, který v rukavicích rozhoduje o překlepu víc než velikost.
    nabidka: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    dlazdice: {
      flexBasis: '47%',
      flexGrow: 1,
      borderWidth: 1,
      borderRadius: 12,
      padding: 12,
      minHeight: 56,
      justifyContent: 'center',
    },
    velke: {
      borderWidth: 1,
      borderRadius: 12,
      paddingVertical: 18,
      paddingHorizontal: 16,
      marginBottom: 10,
    },
    pipnout: {
      flex: 2,
      borderRadius: 14,
      paddingVertical: 24,
      alignItems: 'center',
    },
    // Pípnout a Z mapy vedle sebe: pípnutí zůstává hlavní a širší,
    // mapa je po ruce, ne schovaná pod čarou.
    akcePruhu: { flexDirection: 'row', gap: 12, marginTop: 4 },
    prouzekPolohy: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
    cisloPolohy: { flex: 2, textAlign: 'center', fontSize: 15, fontWeight: '600', lineHeight: 20 },
    zMapy: {
      flex: 1,
      borderRadius: 14,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 56,
    },
    mapaNadpis: { fontSize: 18, fontWeight: '700', paddingHorizontal: 16, paddingVertical: 12 },
    zpet: {
      paddingVertical: 14,
      alignItems: 'center',
    },
    znaceni: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      marginBottom: 10,
    },
    // Dvanáct, ne osm: s řádkem textu to dělá 44 pt, tedy mez, kterou
    // hlídá `tools/kontrola-dotyku.py`. Osm jich dalo 36 a kontrola to
    // chytila — v rukavicích je rozdíl mezi 36 a 44 pt rozdíl mezi
    // „trefím" a „trefím to vedlejší".
    chip: {
      borderWidth: 1,
      borderRadius: 999,
      // <b>Podlahu drží `minHeight`, ne výplň</b> (konzilium nad stavitelem
      // trati, bod 8). Samotná výplň dávala 24 pt a písmo 13 pt k tomu
      // zhruba 15,6 — dohromady 39,6, tedy pod mezí. Prošlo to proto, že
      // `kontrola-dotyku.py` připisovala každému řádku paušálních 20 pt
      // místo výšky podle písma; obojí je opravené týmž commitem.
      minHeight: 44,
      justifyContent: "center",
      alignItems: "center",
      paddingVertical: 12,
      paddingHorizontal: 14,
    },
    prerovnat: {
      minHeight: 48,
      alignSelf: 'flex-start',
      justifyContent: 'center',
      paddingHorizontal: 16,
      borderWidth: 1,
      borderRadius: 10,
      marginBottom: 10,
    },
    radek: {
      borderWidth: 1,
      borderRadius: 8,
      padding: 10,
      marginBottom: 6,
    },
    prestavba: { marginTop: 10 },
    odemknout: {
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderRadius: 10,
      paddingHorizontal: 14,
      flexGrow: 1,
    },
    pruh: { borderTopWidth: 1, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 26 },
    pruhRadek: { fontSize: 13, marginBottom: 6 },
    zahodit: {
      // Text bez `fontSize` jede na výchozích 14 pt, takže s výplní
      // vycházelo 40,8 — viz `chip` výš.
      minHeight: 44,
      justifyContent: "center",
      paddingVertical: 12,
      marginTop: 4,
    },
  });
