import { useEffect, useRef, useState } from 'react';
import Reanimated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import {
  ActivityIndicator,
  Alert,
  Animated,
  AppState,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';

import { Pressable } from 'react-native';

import DateTimePicker from '@react-native-community/datetimepicker';

import { Preskok } from '@/components/preskok';
import { Akce } from '@/components/ui';
import {
  nadpisKonce,
  platiKonec,
  podtitulKonce,
  type DuvodKonceDne,
  type KonecDne,
} from '@/lib/konec-dne';
import type { NavrhVPanelu, Odkaz, OcsVPruhu, TrestVPruhu } from '@/lib/na-vode-fronta';
import { PO_ODVOLANI_S } from '@/lib/fronta-startu';
import { useDirigent } from '@/lib/dirigent';
import { casRozpravy } from '@/lib/start';
import { barvaNaVyplni, pismoNaVyplni, sPruhlednosti } from '@/lib/kontrast';
import { useTheme } from '@/hooks/use-theme';
import type { Barvy } from '@/constants/theme';
import {
  dusledekUkonu,
  mmss,
  nazevUkonu,
  PROCEDURA_S,
  kolikDoStartu,
  trvani,
  stavStartu,
  ukonyStartu,
  usekyProcedury,
  casStartu,
  casStartuPresne,
  zacatekProceduryPresne,
  type RozjizdkaProOdpocet,
  type StavStartu,
  type UkonPanelu,
  type UkonStartu,
} from '@/lib/start';
import { startDrzi, useZamekRestartu } from '@/lib/restart';

/**
 * Panel startu: co se zrovna děje a kolik zbývá.
 *
 * <b>Odměřuje si to telefon sám</b> z vlastních hodin a času startu, který
 * dostal — ne tikáním ze serveru. Na vodě signál vypadne a odpočet je ta
 * jediná věc, která vypadnout nesmí (nález R19; Filip, 27. 10. 2026:
 * *„dokud nebude na připojení, tak si to apka odměří"*).
 *
 * <b>A nesmí uhnout, ani když přijde hovor nebo se přepne jiná appka</b>
 * (Filip, 29. 10. 2026). Proto se čas <b>nepočítá přičítáním</b>, ale
 * pokaždé znovu z hodin: na pozadí `setInterval` stojí, takže čítač by se
 * po návratu opozdil přesně o tu dobu, co appka nebyla vidět — a opozdil
 * by se tím víc, čím delší byl hovor. Takhle je po návratu správný bez
 * ohledu na to, co se mezitím dělo.
 *
 * Návrat z pozadí navíc překreslí hned, ne až s dalším tikem: vteřina
 * čekání na starý údaj je u odpočtu vteřina, kdy obrazovka lže.
 *
 * Pravidla, kdy co platí, jsou v `lib/start.ts` a mají vlastní testy; tahle
 * komponenta je jen kreslí.
 */

/** Jak často se překresluje. Vteřina stačí — odpočet se čte po vteřinách. */
const TIK_MS = 1000;

export function Odpocet({
  rozjizdky,
  delkaProceduryMin,
  naSpusteni,
  naStartu,
  naUkon,
  naCil,
  naTrat,
  naOhlaseni,
  naPredcasnyStart,
  velim = true,
  naPresCaru,
  naPotvrzeniOcs,
  naTrest,
  tresty,
  ocs,
  cekaNaVode,
  pomocnik,
  navrhy,
  naBeruPomocnika,
  naBeruSvuj,
  naOdcineniOcs,
  naVzitZpetOcs,
  naVzitZpetTrest,
  naVykonano,
  naVratVykonani,
  naZruseni,
  naCasStartu,
  chyba,
  nedoslano,
  polohy,
  konecDne,
  konecDoruceny,
  cekaKonec,
  naKonecDne,
  naVratit,
  vetaKonce,
}: {
  rozjizdky: readonly RozjizdkaProOdpocet[];
  delkaProceduryMin?: number;
  /** Čím server poslední úkon odmítl, nebo `null`. */
  chyba?: string | null;
  /**
   * Drží appka úkon, který se ještě nepodařilo odeslat? Panel to musí
   * říct: mlčící fronta vypadá jako hotová věc. `prihlaseni` znamená, že
   * přihlášení vypršelo — to síť nespraví, a proto jiná věta (ST5).
   */
  nedoslano?: 'sit' | 'prihlaseni' | null;
  /**
   * Kolik lodí regaty zrovna vysílá polohu a kolik jich je celkem.
   * `null`, dokud se to nenačetlo, nebo když se ptát nemá kdo.
   */
  polohy?: { vysila: number; celkem: number } | null;
  /**
   * <b>Jedeme do přístavu</b> — konec dne ze serveru. Server ho pošle jen
   * platný; půlnoc bez signálu hlídá `platiKonec`.
   */
  konecDne?: KonecDne | null;
  /**
   * Konec dne, který server právě vzal, ale data o něm ještě nepřišla.
   * <b>Jen pro kresbu karty</b>, ne pro hlášení: přechod se pozná až
   * z dat, která přinesou i vyřazené rozjížďky — jinak by v další obnově
   * zatroubilo zrušení rozjížďky, která nejela (kontrola 3. 12. 2026).
   */
  konecDoruceny?: KonecDne | null;
  /**
   * Konec dne, který visí ve frontě (`konec-dne-fronta.ts`). Karta naskočí
   * hned po klepnutí, s řádkem, že se to ještě odesílá — fronta, která
   * mlčí, vypadá jako hotová věc.
   */
  cekaKonec?: { duvod: DuvodKonceDne | null; regataKonci: boolean; kdy: string } | null;
  /** Otevře plachtu Jedeme do přístavu. Chybí-li, tlačítko není. */
  naKonecDne?: () => void;
  /** Vezme konec dne zpět. Chybí-li, karta je jen ke čtení. */
  naVratit?: () => void | Promise<void>;
  /** Co server po doručení konce dne řekl — kterou rozjížďku odložil a kdy doběhne záznam. */
  vetaKonce?: string | null;
  /**
   * Co udělat, když rozhodčí spustí proceduru. Chybí-li, tlačítko se
   * neukáže — obrazovku regaty čte i ten, kdo nevelí.
   */
  naSpusteni?: (cislo: number) => void | Promise<void>;
  /**
   * Co udělat ve chvíli, kdy odpočet dojde na nulu — appka to pošle sama.
   * Chybí-li, panel jen ukazuje, že start padl.
   */
  naStartu?: (cislo: number) => void | Promise<void>;
  /**
   * Co udělat, když rozhodčí start odloží nebo odvolá. Chybí-li, volby
   * se neukážou — obrazovku regaty čte i ten, kdo nevelí.
   */
  /** `novyStart` jen u odkladu: nový čas startu (ms), jde s odkladem v jednom těle. */
  naUkon?: (cislo: number, ukon: UkonPanelu, novyStart?: number) => void | Promise<void>;
  /**
   * Kam na cíl. Karta se ukáže, jen když rozjížďka doopravdy jede —
   * <b>start a cíl jsou dvě karty pod jménem regaty</b>, ne položky
   * v nabídce (Filip, 29. 10. 2026: *„start i cíl musí být po zapnutí
   * telefonu hned"*). Panel je tím, kdo ví, co je na vodě, takže kartu
   * drží on.
   */
  naCil?: () => void;
  /**
   * Kam na úkony za jízdy (změna úseku, chybějící značka). Ukazuje se jen
   * u rozjížďky na vodě — před startem se staví rovnou jiná trať, po
   * dojetí se už nemění, kudy se jelo.
   */
  naTrat?: () => void;
  /**
   * Co udělat, když rozhodčí ohlásí další rozjížďku. Chybí-li, nabídka
   * se neukáže — obrazovku regaty čte i ten, kdo nevelí.
   */
  naOhlaseni?: () => void | Promise<void>;
  /**
   * Předčasný start (OCS). Chybí-li, dlaždice se neukáže — stejně jako
   * u ostatních úkonů ji vidí jen ten, kdo velí.
   */
  naPredcasnyStart?: (cislo: number) => void;
  /**
   * Velí tenhle telefon podle pořadí (ST3, `veliTentoTelefon`)? Troubí jen
   * on; panel ani dlaždice se tím nemění.
   */
  velim?: boolean;
  /**
   * <b>Přes čáru během procedury</b> (ST9, Filip 14. 12. 2026): táž
   * dlaždice jako OCS, do startu pod tímhle jménem a klepnutelná.
   */
  naPresCaru?: (cislo: number) => void;
  /**
   * <b>Velitel potvrdí OCS</b> lodi, která byla při startu přes čáru —
   * ze „přes čáru" se startem nic samo nestane.
   */
  naPotvrzeniOcs?: (prihlaskaId: number, lod: string) => void;
  /**
   * <b>Tenhle telefon drží pomocník</b> (ST10-1, Filip 14. 12. 2026): na
   * startu dostane jen „Přes čáru" a „Dotek značky" a obojí jde veliteli
   * jako návrh. Zbytek panelu velitele nevidí — <i>„pomocník nikdy
   * nerozhoduje sám"</i>. Převezme-li velení podle pořadí (ST3), prop
   * zmizí a dostane panel velitele.
   */
  pomocnik?: { naNavrh: (cislo: number, co: 'PresCaru' | 'Dotek') => void };
  /**
   * Návrhy pomocníků v téhle rozjížďce (ST10-3, ST10-5). Velitel pod
   * panelem vybírá, pomocník v nich vidí, co velitel vzal.
   */
  navrhy?: NavrhVPanelu[];
  naBeruPomocnika?: (klic: string) => void;
  naBeruSvuj?: (klic: string) => void;
  /**
   * Otáčkový trest (ZPJ 44.2). Chybí-li, dlaždice se neukážou.
   */
  naTrest?: (cislo: number, druh: 'Otacka360' | 'Otacka720') => void;
  /** Co rozhodčí v téhle rozjížďce uložil a ještě neodkliknul. */
  tresty?: TrestVPruhu[];
  /** Předčasné starty v téhle rozjížďce: OCS a odčiněné (Z5). */
  ocs?: OcsVPruhu[];
  /** Kolik vzetí zpět a odčinění ještě čeká ve frontě. */
  cekaNaVode?: number;
  /** Loď se vrátila a start odčinila (R40) — náprava, jiný záznam než vzetí zpět. */
  naOdcineniOcs?: (prihlaskaId: number) => void | Promise<void>;
  /** Vezme OCS nebo odčinění zpět — omyl (Z5). */
  naVzitZpetOcs?: (ukon: Odkaz) => void | Promise<void>;
  /** Vezme trest zpět — omyl (Z5). */
  naVzitZpetTrest?: (trest: Odkaz) => void | Promise<void>;
  /** Rozhodčí zapisuje, že loď otáčku odkroužila — jedno klepnutí. */
  naVykonano?: (trest: Odkaz) => void | Promise<void>;
  /** Vrátí vykonání, klepl-li rozhodčí na jinou loď. */
  naVratVykonani?: (trest: Odkaz) => void | Promise<void>;
  /** Zrušení rozjížďky s důvodem (ZPJ 32.1). */
  naZruseni?: (cislo: number) => void;
  /**
   * <b>Čas startu z rozpravy</b> (nález K6). Chybí-li, se zadáváním se
   * nikde nezačne — obrazovku regaty čte i ten, kdo nevelí.
   */
  naCasStartu?: (cislo: number, kdy: number) => void | Promise<void>;
}) {
  const t = useTheme();
  const [ted, setTed] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setTed(Date.now()), TIK_MS);
    // Hovor, přepnutí appky, uspaný displej: `setInterval` mezitím stojí.
    // Při návratu se čas vezme z hodin dřív, než stihne tiknout.
    const posluchac = AppState.addEventListener('change', (stav) => {
      if (stav === 'active') setTed(Date.now());
    });
    return () => {
      clearInterval(id);
      posluchac.remove();
    };
  }, []);

  const delkaS = (delkaProceduryMin ?? PROCEDURA_S / 60) * 60;
  const stav = stavStartu(rozjizdky, ted, delkaS);

  // <b>Dirigent: hlas, klakson a svítící displej.</b> Jen tomu, kdo velí —
  // obrazovku regaty čte i závodník a divák, a těm by telefon začal
  // troubit bez vyzvání. Co a kdy se ozve, je partitura (`lib/hlaseni.ts`);
  // tady se jen pozná, kdo je u toho.
  const veli = Boolean(naSpusteni || naUkon);
  const dirigent = useDirigent(stav, ted, delkaS, veli, velim);
  // Restart v okně procedury by umlčel klakson i hlas a vypnul Nerušit —
  // samoaktualizace proto počká (`restart.ts`).
  useZamekRestartu('start', veli && startDrzi(stav, ted, delkaS));

  // <b>Zkratka jen pro ukázku</b> (Filip, 7. 11. 2026): dlouhé čekání se
  // dá přeskočit, aby se simulace dala ladit rychleji. Rozhodování i
  // bublina bydlí v `components/preskok.tsx`, protože od 7. 11. 2026 je
  // má i obrazovka posádky — tady zbývá jen říct, kolik zbývá do startu.
  const doStartu = kolikDoStartu(stav, ted);

  // <b>Konec dne: platný ze serveru, nebo čekající ve frontě.</b> Čekající
  // má přednost — je to novější rozhodnutí, o kterém server ještě neví.
  const konecZeServeru = platiKonec(konecDne, ted) ? konecDne : null;
  const konecNaKartu = konecZeServeru ?? (platiKonec(konecDoruceny, ted) ? konecDoruceny : null);
  const konec: KartaKonce | null = cekaKonec
    ? { v: cekaKonec.kdy, duvod: cekaKonec.duvod, regataKonci: cekaKonec.regataKonci, vratitDo: null, ceka: true }
    : konecNaKartu
      ? { ...konecNaKartu, ceka: false }
      : null;

  // <b>Konec dne se ohlašuje přechodem dat</b>, stejně jako zrušení: ozve
  // se i tehdy, když ho dal někdo jiný, a u vlastního úkonu až po
  // doručení. <b>A v téže obnově nic jiného</b> — rozjížďky, které konec
  // regaty vyřadil, by jinak zatroubily dva dlouhé, jediné vyhlášené
  // znamení poháru, a to znamená zrušení podle 32.1 (oponentura,
  // 28. 11. 2026). Konec dne je jeden ping a jedna věta.
  // Klíč nese i to, jestli končí regata: povýšení dnešku na konec regaty
  // z druhého telefonu je nový přechod, s hlášením i s tichem za vyřazené.
  const konecV = konecZeServeru ? `${konecZeServeru.v}|${konecZeServeru.regataKonci}` : null;
  const minulyKonec = useRef<string | null | undefined>(undefined);
  const konecPrave =
    minulyKonec.current !== undefined && konecV !== null && konecV !== minulyKonec.current;
  const konecHlas = dirigent.konecDne;
  const konecRegaty = konecZeServeru?.regataKonci ?? false;
  useEffect(() => {
    const drive = minulyKonec.current;
    minulyKonec.current = konecV;
    // První průchod si jen zapamatuje, co platilo před otevřením obrazovky.
    if (drive === undefined || konecV === null || konecV === drive) return;
    konecHlas(konecRegaty);
  }, [konecV, konecHlas, konecRegaty]);

  // <b>Zrušení se ohlašuje přechodem, ne klepnutím.</b> Rozjížďku může
  // zrušit i někdo jiný z webu, a i tehdy má rozhodčí u vody slyšet, že
  // se nejede. Panel ji přitom přestane ukazovat (`stavStartu` zrušené
  // přeskakuje), takže bez tohohle by zmizela beze zvuku.
  //
  // Klíč je řetězec čísel, ne pole: `rozjizdky` vzniká při každém
  // překreslení znovu (`sCekajicim`) a jako závislost by efekt pouštěl
  // pořád dokola.
  const zruseneCisla = rozjizdky
    .filter((r) => r.stav === 'Zrusena')
    .map((r) => r.cislo)
    .join(',');
  const zrusenoHlas = dirigent.zruseno;
  const uzZruseno = useRef<Set<number> | null>(null);
  useEffect(() => {
    const ted2 = new Set(
      zruseneCisla === '' ? [] : zruseneCisla.split(',').map(Number),
    );
    const drive = uzZruseno.current;
    uzZruseno.current = ted2;
    // První průchod jen zapamatuje, co bylo zrušené před otevřením
    // obrazovky — jinak by appka po otevření zatroubila za celý den.
    if (drive === null) return;
    // V obnově, která přinesla konec dne, se netroubí za rozjížďky, které
    // konec vyřadil — nejely. <b>Zrušení jedoucí rozjížďky podle 32.1 ale
    // zatroubí dál</b>: snímek `uzVideno` je v tu chvíli ještě předchozí,
    // protože efekt přerušení běží až po tomhle.
    for (const c of ted2)
      if (!drive.has(c) && (!konecPrave || uzVideno.current?.get(c)?.stav === 'Probiha'))
        zrusenoHlas(c);
  }, [zruseneCisla, zrusenoHlas, konecPrave]);

  // <b>Odklad a odvolání se ohlašují taky přechodem</b>, ze stejného
  // důvodu jako zrušení: udělat je může i web a rozhodčí u vody to má
  // slyšet. Pozná se to z dvojice (stav, čas startu), protože úkon sám
  // se v datech nevede — vede se jeho výsledek:
  //
  // <ul>
  //   <li><b>odvolání</b> — rozjížďka byla <code>Probiha</code> a je
  //       zase plánovaná (ZPJ 29.2, nový čas spočítal server);</li>
  //   <li><b>odklad</b> — čas startu zmizel (ZPJ 27.3), nebo se posunul
  //       dopředu u rozjížďky, která nejela.</li>
  // </ul>
  //
  // Zapsání času u rozjížďky, která žádný neměla, se schválně nehlásí:
  // to není přerušení, to je rozprava.
  const snimekStartu = rozjizdky
    .map((r) => `${r.cislo}:${r.stav}:${r.startV ?? ''}`)
    .join('|');
  const prerusenHlas = dirigent.prerusen;
  const uzVideno = useRef<Map<number, { stav: string; startV: string }> | null>(null);
  useEffect(() => {
    const ted2 = new Map<number, { stav: string; startV: string }>(
      snimekStartu === ''
        ? []
        : snimekStartu.split('|').map((kus) => {
            const [cislo, stavR, startV] = kus.split(':');
            // Čas je ISO a ten dvojtečky obsahuje — zbytek se slepí zpět.
            return [Number(cislo), { stav: stavR, startV: kus.split(':').slice(2).join(':') }];
          }),
    );
    const drive = uzVideno.current;
    uzVideno.current = ted2;
    // Odklad, který přinesl konec dne, ohlásí konec dne sám.
    if (drive === null || konecPrave) return;

    for (const [cislo, nyni] of ted2) {
      const bylo = drive.get(cislo);
      if (!bylo || nyni.stav !== 'Planovana') continue;

      if (bylo.stav === 'Probiha') {
        prerusenHlas('odvolani', cislo, nyni.startV ? casStartu(nyni.startV) : null);
      } else if (bylo.startV && !nyni.startV) {
        prerusenHlas('odklad', cislo, null);
      } else if (
        bylo.startV &&
        nyni.startV &&
        Date.parse(nyni.startV) > Date.parse(bylo.startV)
      ) {
        prerusenHlas('odklad', cislo, casStartu(nyni.startV));
      }
    }
  }, [snimekStartu, prerusenHlas, konecPrave]);

  // <b>Start se neklepe, start padne.</b> Rozhodčí spustil proceduru,
  // odpočet doběhl — tím rozjížďka odstartovala a appka to serveru řekne
  // sama. Dřív tu bylo tlačítko „Jede se" a panel o sobě tvrdil, že čeká
  // na potvrzení startu; Filip (29. 10. 2026): *„no potvrzení startu nevím
  // co je."* Neví to nikdo, protože takový úkon na vodě není — po startu
  // se podle ZPJ 29 odvolává, nepotvrzuje.
  //
  // Posílá to appka, která odpočet drží, protože server sám nic v čase
  // nespouští: `Procedura.StavPo` nechává rozjížďku `Planovana` a bez
  // přechodu na `Probiha` nejede trať, úkony za jízdy ani polohy.
  const ohlaseno = useRef<number | null>(null);
  useEffect(() => {
    if (!naStartu || stav?.druh !== 'odstartovano') return;
    if (ohlaseno.current === stav.cislo) return;
    ohlaseno.current = stav.cislo;
    // Nepovede-li se to, zkusí to další tik — proto se číslo vrátí zpátky.
    Promise.resolve(naStartu(stav.cislo)).catch(() => {
      if (ohlaseno.current === stav.cislo) ohlaseno.current = null;
    });
  }, [naStartu, stav?.druh, stav?.druh === 'odstartovano' ? stav.cislo : null]);

  // <b>Dokud se na startu nic neděje, panel není</b> — ale veliteli se
  // místo něj nabídne ohlášení další rozjížďky. Bez toho by se na vodě
  // k další rozjížďce nedostal: appka uměla proceduru spustit, ale
  // rozjížďku, kterou by spustil, zakládal jen web (Filip, 30. 10. 2026:
  // *„a jak si tam vklepnu novou rozjížďku?"*).
  // <b>Konec dne má přednost před ohlášením i před odloženou rozjížďkou</b>,
  // ne před tím, co jede nebo startuje: tam rozhoduje rozhodčí, ne konec
  // dne (server takový konec dne ani nepřijme). Odložená rozjížďka zůstává
  // plánovaná bez času, protože se pojede další den — bez téhle přednosti
  // by panel hned po konci dne nabídl její start.
  //
  // <b>Kartu vidí i čtenář</b>, bez tlačítek: divák a posádka mají vědět,
  // že se dnes už nejede, ne koukat na prázdnou obrazovku.
  if (konec && (!stav || stav.druh === 'bezCasu')) {
    return <KonecDneKarta t={t} konec={konec} ted={ted} naVratit={naVratit} veta={vetaKonce} chyba={chyba} />;
  }

  if (!stav) {
    return naOhlaseni ? (
      <Ohlaseni t={t} naOhlaseni={naOhlaseni} naKonecDne={naKonecDne} chyba={chyba} />
    ) : null;
  }

  // <b>Rozjížďka bez času startu je nástroj velitele, ne zpráva pro
  // čtenáře.</b> Takhle totiž vypadá i každá regata, které ještě nikdo
  // časy nenastavil — tedy celý ročník dopředu. Čtenář by četl „bez času
  // startu" u závodu, který se jede za půl roku; velitel je ten, kdo
  // s tím něco udělá.
  if (stav.druh === 'bezCasu' && !naSpusteni) return null;

  const panel =
    stav.druh === 'ceka' || stav.druh === 'bezCasu' ? (
      <Ceka
        stav={stav}
        delkaS={delkaS}
        t={t}
        naSpusteni={naSpusteni}
        naCasStartu={naCasStartu}
      />
    ) : stav.druh === 'jede' ? (
      <Jede stav={stav} t={t} />
    ) : stav.druh === 'odstartovano' ? (
      <Odstartovano stav={stav} t={t} />
    ) : stav.druh === 'opakovac' ? (
      <Opakovac stav={stav} delkaS={delkaS} t={t} naUkon={naUkon} />
    ) : (
      <Bezi stav={stav} delkaS={delkaS} t={t} polohy={polohy} />
    );

  // <b>Volby hned pod odpočtem</b> (Filip, 29. 10. 2026: *„hned pod
  // odpočet chceme tlačítka rychlých voleb odložení a zrušení"*) — ne
  // schované v nabídce. Na startovní linii se nehledá.
  return (
    <>
      {panel}

      {/* <b>Odložená rozjížďka a vítr, který nepřišel</b> (AP nad A): do
          přístavu se jde i odsud, ne jen z prázdné karty. Oddělené čarou
          od spuštění procedury — dvě tlačítka s opačným významem nesmějí
          stát v jedné řadě. */}
      {stav.druh === 'bezCasu' && naKonecDne ? (
        <View style={[s.oddeleni, { borderColor: t.linka }]}>
          <DoPristavu t={t} naKonecDne={naKonecDne} odlozi={stav.cislo} />
        </View>
      ) : null}

      {/* <b>Fronta se nesmí tvářit jako hotovo.</b> Odpočet běží z hodin
          telefonu, takže na obrazovce vypadá všechno v pořádku i tehdy,
          když o startu nikdo jiný neví. */}
      {/* <b>Ovládání zvuku tu bylo a odešlo do nastavení</b> (Filip,
          8. 11. 2026: *„to pole dáme do nějakého meníčka v settings.
          To nemusíme mít na každý obrazovce a nemusí to tam zabírat
          místo"*). Panel na startovní linii má ukazovat odpočet
          a úkony; přepínač zvuku se nastaví jednou za sezónu a pak
          překáží. Je v Účtu, v sekci *Zvuk na startu*, a od té doby
          zvlášť pro hlas a zvlášť pro klakson. */}

      {/* <b>Nerušit se povoluje jednou a pak platí.</b> Nabízí se proto
          rovnou na startovní obrazovce — v nastavení appky by to rozhodčí
          nenašel a hodilo by se mu to právě tady. Klepnutí otevře
          nastavení systému; povolit to za uživatele nesmí nikdo. */}
      {dirigent.klidChybiPovoleni ? (
        <Pressable
          onPress={dirigent.povolKlid}
          style={({ pressed }) => [s.hlas, { opacity: pressed ? 0.6 : 1 }]}>
          <Text style={[s.hlasText, { color: t.vystraha }]}>
            Povolit „Nerušit" na dobu procedury — telefon by teď zazvonil
          </Text>
        </Pressable>
      ) : null}

      {/* Doinstalovat hlas umí jen uživatel v nastavení telefonu, takže
          jediné, co appka může, je říct to dřív, než na to přijde na
          vodě. */}
      {dirigent.bezCestiny ? (
        <Text style={[s.radekPodPanelem, { color: t.vystraha }]}>
          Telefon nemá český hlas — hlášení bude k nepoznání. Doinstaluje se
          v nastavení telefonu (řeč, jazyky).
        </Text>
      ) : null}

      {nedoslano ? (
        <Text style={[s.radekPodPanelem, { color: t.vystraha }]}>
          {nedoslano === 'prihlaseni'
            ? 'Neodesláno — přihlášení vypršelo. Přihlas se znovu, úkon počká v telefonu.'
            : 'Zatím neodesláno — odpočet běží z hodin telefonu a zkouším dál.'}
        </Text>
      ) : null}

      {chyba ? (
        <Text style={[s.radekPodPanelem, { color: t.stavZruseny }]}>{chyba}</Text>
      ) : null}

      {naCil && (stav.druh === 'jede' || stav.druh === 'odstartovano') ? (
        <Pressable
          onPress={naCil}
          style={({ pressed }) => [
            s.cil,
            { borderColor: t.jede, backgroundColor: t.papir, opacity: pressed ? 0.6 : 1 },
          ]}>
          <Text style={[s.cilText, { color: t.jede }]}>Cíl — zapisovat dojezdy</Text>
        </Pressable>
      ) : null}

      {/* Třetí karta pod jménem regaty, vedle startu a cíle: značka chybí
          tady a teď, a dosud se to dalo vyhlásit jedině z webu.
          <b>Jen za jízdy</b> (Filip, 15. 12. 2026): před startem by stála
          nad úkony startu a Odložit i Zrušit by odsunula. Pokyn lodím má
          do té doby vlastní tlačítko dole pod tresty. */}
      {naTrat && stav.druh === 'jede' ? (
        <Pressable
          onPress={naTrat}
          style={({ pressed }) => [
            s.cil,
            { borderColor: t.linka, backgroundColor: t.papir, opacity: pressed ? 0.6 : 1 },
          ]}>
          <Text style={[s.cilText, { color: t.text }]}>
            Trať — pokyn lodím, změna úseku, značka chybí
          </Text>
        </Pressable>
      ) : null}

      {/* <b>Úkony jsou po ruce od chvíle, kdy je nastavený čas startu</b>
          (Filip, 7. 11. 2026, podle návrhu: *„po kliknutí na ukázkový
          režim má nastat toto"*). Rozhodčí je vidí pohromadě, ne až
          v tu fázi, kdy na ně dojde — na startovní lodi se nehledá.
          Co v dané chvíli nejde, je ztlumené, ne schované. */}
      {stav.druh !== 'bezCasu' && (naUkon || naPredcasnyStart || naZruseni) ? (
        <UkonyNaStartu
          stav={stav}
          t={t}
          naUkon={naUkon}
          naPredcasnyStart={naPredcasnyStart}
          naPresCaru={naPresCaru}
          naZruseni={naZruseni}
          naCasStartu={naCasStartu}
        />
      ) : null}

      {/* <b>Pomocník píše na svém telefonu, velitel vybírá</b> (ST10). Dvě
          dlaždice a jeho zápisy; odklad, odvolání, zrušení ani spuštění
          nemá. */}
      {pomocnik && stav.druh !== 'bezCasu' ? (
        <NaStartuPomocnik
          t={t}
          cislo={stav.cislo}
          jdeZapsat={stav.druh === 'procedura' || stav.druh === 'odstartovano' || stav.druh === 'jede'}
          naNavrh={pomocnik.naNavrh}
          navrhy={(navrhy ?? []).filter((n) => n.muj)}
        />
      ) : null}

      {/* <b>Tresty jsou dostupné celou rozjížďku</b>, ne jako krok
          (Miloš, nahrávka 23: dlaždice se má *„průběžně posouvat"*).
          Dotek bóje i dotek s lodí se stane kdykoliv mezi startem
          a cílem. */}
      {naTrest && stav.druh !== 'bezCasu' ? (
        <>
          <Text style={[s.skupina, { color: t.tlumeny }]}>ZA JÍZDY</Text>
          <View style={s.mrizka}>
            <Dlazdice
              t={t}
              nadpis="360°"
              popis="dotek bóje · ZPJ 31"
              velke
              onPress={() => naTrest(stav.cislo, 'Otacka360')}
            />
            <Dlazdice
              t={t}
              nadpis="720°"
              popis="dotek s lodí · ZPJ 44.1"
              velke
              onPress={() => naTrest(stav.cislo, 'Otacka720')}
            />
          </View>
        </>
      ) : null}

      {/* <b>Pokyn lodím před startem stojí dole</b> (DR10, Filip 15. 12. 2026:
          „Dole pod 360°/720°"). Vesty pod Y a zákaz spinakrů se hlásí před
          startem, a přitom se nad tlačítkem nic neposune: odpočet, Odložit
          i Zrušit zůstávají, kde je rozhodčí má v ruce. Vede na tutéž
          obrazovku jako karta Trať, která ho za jízdy vystřídá. */}
      {naTrat && stav.druh !== 'jede' ? (
        <Pressable
          onPress={naTrat}
          accessibilityRole="button"
          style={({ pressed }) => [
            s.cil,
            stav.druh !== 'bezCasu' && s.podDlazdicemi,
            { borderColor: t.linka, backgroundColor: t.papir, opacity: pressed ? 0.6 : 1 },
          ]}>
          <Text style={[s.cilText, { color: t.text }]}>
            Pokyn lodím — vlajka Y, příkaz nebo zákaz
          </Text>
        </Pressable>
      ) : null}

      {/* <b>Pruh trestů na trati</b> (`Jede.dc.html`). Bez něj šel trest
          zapsat, ale už ne odkliknout — appka tedy věděla o uložení
          a nikdy o vykonání, ačkoliv API `.../vykonan` měla od začátku.
          Ukazují se jen neodkliknuté: odkroužený trest už rozhodčího
          nezajímá a pruh by se do konce rozjížďky zanesl. */}
      <TrestyNaTrati
        t={t}
        tresty={tresty}
        ocs={ocs}
        cekaNaVode={cekaNaVode}
        ted={ted}
        naVykonano={naVykonano}
        naVratVykonani={naVratVykonani}
        naOdcineniOcs={naOdcineniOcs}
        naVzitZpetOcs={naVzitZpetOcs}
        naVzitZpetTrest={naVzitZpetTrest}
        naPotvrzeniOcs={naPotvrzeniOcs}
        poStartu={stav.druh === 'odstartovano' || stav.druh === 'jede'}
      />

      {/* <b>Návrhy pomocníka živě pod panelem</b> (ST10-3): pomocník stojí na
          druhém konci dlouhé čáry a jeho návrh je k ničemu, když ho velitel
          uvidí až večer. Shoda se vezme sama, rozdíl čeká na klepnutí. */}
      {!pomocnik && naBeruPomocnika ? (
        <NavrhyPomocnika
          t={t}
          navrhy={(navrhy ?? []).filter((n) => !n.muj)}
          naBeruPomocnika={naBeruPomocnika}
          naBeruSvuj={naBeruSvuj}
        />
      ) : null}

      <Preskok doStartuS={doStartu} delkaS={delkaS} />
    </>
  );
}

/**
 * Nabídka, která stojí na místě panelu, dokud není co odpočítávat.
 *
 * <b>„Ohlásit", ne „zahájit"</b> (Filip, 29. 10. 2026): zahájení zní,
 * jako by se tím startovalo. Ohlášení je to, co rozhodčí doopravdy dělá
 * — řekne, že se pojede další, a teprve pak se spustí procedura. Proto
 * jsou to dvě klepnutí, a mezi nimi je chvíle na rozhlédnutí po poli.
 */
function Ohlaseni({
  t,
  naOhlaseni,
  naKonecDne,
  chyba,
}: {
  t: Barvy;
  naOhlaseni: () => void | Promise<void>;
  /**
   * <b>Druhá odpověď na „Pojede se další?“</b> (Filip, 28. 11. 2026: *„co
   * když třeba počasí nedovoluje ohlásit další rozjížďku a zkrátka regata
   * se končí"*). Rozhodnuto 29. 10. 2026, že stojí právě tady, vedle
   * ohlášení — v tu chvíli se rozhoduje mezi těmi dvěma.
   */
  naKonecDne?: () => void;
  chyba?: string | null;
}) {
  const [ohlasuje, setOhlasuje] = useState(false);

  return (
    <View style={[s.panel, { backgroundColor: t.zvyrazneni, borderColor: t.linka, borderWidth: 1 }]}>
      <Text style={[s.radek, { color: t.tlumeny }]}>Žádná rozjížďka nečeká</Text>
      <Text style={[s.vetaVelka, { color: t.text }]}>Pojede se další?</Text>

      <Pressable
        onPress={async () => {
          if (ohlasuje) return;
          setOhlasuje(true);
          try {
            await naOhlaseni();
          } finally {
            setOhlasuje(false);
          }
        }}
        style={({ pressed }) => [
          s.spustit,
          { backgroundColor: t.voda, opacity: pressed || ohlasuje ? 0.6 : 1 },
        ]}>
        {ohlasuje ? (
          <ActivityIndicator color={pismoNaVyplni(t, t.voda)} />
        ) : (
          <Text style={[s.spustitText, { color: pismoNaVyplni(t, t.voda) }]}>
            Ohlásit rozjížďku
          </Text>
        )}
      </Pressable>
      {/* Věta pod tlačítkem, ne nad ním: vysvětluje to, nad čím je palec,
          a druhé tlačítko odsouvá o kus dál (rozestup aspoň 24 bodů). */}
      <Text style={[s.vetaPodTlacitkem, { color: t.text }]}>
        Ohlášením se rozjížďka jen založí. Čas startu padne až na konci
        procedury, kterou spustíš potom.
      </Text>

      {naKonecDne ? <DoPristavu t={t} naKonecDne={naKonecDne} vypnuto={ohlasuje} /> : null}

      {/* <b>Tohle jediné z úkonů startu se nedá podržet ve frontě.</b>
          Číslo rozjížďky určuje server, takže bez odpovědi není co
          očíslovat — a rozhodčí to musí poznat hned, ne až tím, že
          odpočet nikdy nezačne. */}
      {chyba ? (
        <Text style={[s.pripominka, { color: t.stavZruseny }]}>{chyba}</Text>
      ) : null}
    </View>
  );
}

/**
 * <b>Jedeme do přístavu</b> — tlačítko a věta pod ním. Běžná akce v obrysu
 * (48 bodů), ne plná: plné je „co se dělá teď“, a to je ohlášení nebo
 * spuštění procedury. Klepnutí jen otevře plachtu s důvody; teprve
 * vybraný důvod něco udělá.
 */
function DoPristavu({
  t,
  naKonecDne,
  odlozi,
  vypnuto,
}: {
  t: Barvy;
  naKonecDne: () => void;
  /** Číslo rozjížďky, která čeká bez času a konec dne ji odloží. */
  odlozi?: number;
  vypnuto?: boolean;
}) {
  return (
    <View style={s.doPristavu}>
      <Akce text="Jedeme do přístavu" onPress={naKonecDne} vypnuto={vypnuto} />
      <Text style={[s.vetaPodTlacitkem, { color: t.text }]}>
        {odlozi !== undefined
          ? `Dnes se už nezávodí. Rozjížďka ${odlozi} se odloží, nebo s koncem regaty vypadne.`
          : 'Dnes se už nezávodí (AP nad A). Posádky to uvidí v appce.'}
      </Text>
    </View>
  );
}

/** Co karta konce dne potřebuje — ze serveru, nebo z fronty. */
type KartaKonce = {
  v: string;
  duvod: DuvodKonceDne | null | undefined;
  regataKonci: boolean;
  /** `null` u konce, který server ještě nezná: ten se vrací zahozením. */
  vratitDo: string | null;
  ceka: boolean;
};

/**
 * <b>Pro dnešek konec.</b> Stojí na místě panelu, dokud konec dne platí.
 *
 * <b>Vzít zpět jde jen čtvrt hodiny</b> (Z5: dřív „Vrátit — omylem“; tatáž
 * slova jako u trestu a OCS) — AP nad A pravidla vzít zpět neumějí
 * a start po něm by lodím, které už odjely, dal DNC. Je to oprava omylu,
 * ne změna názoru. Konec, který ještě visí ve frontě, se vrací zahozením
 * a jde to kdykoliv: server o něm neví.
 */
function KonecDneKarta({
  t,
  konec,
  ted,
  naVratit,
  veta,
  chyba,
}: {
  t: Barvy;
  konec: KartaKonce;
  ted: number;
  naVratit?: () => void | Promise<void>;
  veta?: string | null;
  chyba?: string | null;
}) {
  const [vraci, setVraci] = useState(false);
  // Věta serveru začíná tím, co už stojí v nadpisu („Regata skončila.“);
  // podruhé pod ním by jen zabírala místo před tím, co je nové.
  const doplneni = veta?.replace(/^(Pro dnešek konec|Regata skončila)\.\s*/, '').trim() || null;
  const muzeVratit =
    Boolean(naVratit) && (konec.ceka || (konec.vratitDo !== null && ted <= Date.parse(konec.vratitDo)));

  const vrat = () =>
    Alert.alert(
      'Vzít konec dne zpět?',
      konec.ceka
        ? 'Konec dne se ještě neodeslal, takže se zahodí. Jestli mezitím odešel, vezme se zpět na serveru.'
        : (konec.regataKonci
            ? 'Regata nekončí a rozjížďky, které konec vyřadil, se vrátí do programu.'
            : 'Dnes se pojede dál.') +
          ' Lodě, které už jedou do přístavu, by měly nárok na nápravu.',
      [
        { text: 'Zpět, nechat konec', style: 'cancel' },
        {
          text: 'Ano, vzít zpět',
          style: 'destructive',
          onPress: async () => {
            if (vraci || !naVratit) return;
            setVraci(true);
            try {
              await naVratit();
            } finally {
              setVraci(false);
            }
          },
        },
      ],
    );

  return (
    <View style={[s.panel, { backgroundColor: t.zvyrazneni, borderColor: t.linka, borderWidth: 1 }]}>
      {/* Pro čtečku jeden celek jen nadpis — stav, věta serveru a Vrátit
          musí zůstat zvlášť, jinak na ně VoiceOver nedosáhne. */}
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={`${nadpisKonce(konec.regataKonci)}, do přístavu, ${podtitulKonce(konec.v, konec.duvod)}`}>
        <Text style={[s.radek, { color: t.tlumeny }]}>{nadpisKonce(konec.regataKonci).toUpperCase()}</Text>
        <Text style={[s.vetaVelka, { color: t.text }]}>Do přístavu</Text>
        <Text style={[s.konecPodtitul, { color: t.text }]}>{podtitulKonce(konec.v, konec.duvod)}</Text>
      </View>

      {konec.ceka ? (
        <Text style={[s.vetaPodTlacitkem, { color: t.vystraha }]}>
          Zatím neodesláno — zkouším dál.
        </Text>
      ) : doplneni ? (
        <Text style={[s.vetaPodTlacitkem, { color: t.text }]}>{doplneni}</Text>
      ) : null}

      {chyba ? (
        <Text style={[s.vetaPodTlacitkem, { color: t.stavZruseny }]}>{chyba}</Text>
      ) : null}

      {muzeVratit ? (
        <View style={s.doPristavu}>
          <Akce text="Vzít zpět" onPress={vrat} pracuje={vraci} barva={t.stavZruseny} />
        </View>
      ) : null}
    </View>
  );
}

/**
 * Čím se běžící start zastaví.
 *
 * <b>Potvrzení, ne přímé klepnutí</b> (Filip, 28. 10. 2026 o nevratných
 * úkonech: *„dej to nějak, aby se do toho nahodou nekleplo a dej tam
 * potvrzení offcanvas nebo modal."*) — odvolání startu vrací celé
 * soutěžní pole na začátek procedury a omylem se to stát nesmí.
 */
/**
 * Jedna dlaždice úkonu. <b>Dvě velikosti písma, ne tři</b>: název a pod
 * ním věta, čím to je — stejně jako v návrhu. Vypnutá dlaždice se
 * ztlumí, ale zůstane: rozhodčí má vidět, co existuje, i když to zrovna
 * nejde.
 */
function Dlazdice({
  t,
  nadpis,
  popis,
  onPress,
  vypnuto,
  varovne,
  velke,
}: {
  t: Barvy;
  nadpis: string;
  popis?: string;
  onPress?: () => void;
  vypnuto?: boolean;
  /** Nevratný úkon — červený okraj i písmo. */
  varovne?: boolean;
  /** Velké číslo místo názvu (360°, 720°). */
  velke?: boolean;
}) {
  const barva = vypnuto ? t.tlumeny : varovne ? t.stavZruseny : t.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={vypnuto || !onPress}
      style={({ pressed }) => [
        s.dlazdice,
        {
          borderColor: varovne && !vypnuto ? t.stavZruseny : t.linka,
          backgroundColor: t.papir,
          opacity: pressed && !vypnuto ? 0.6 : vypnuto ? 0.55 : 1,
        },
      ]}>
      <Text style={[velke ? s.dlazdiceCislo : s.dlazdiceNadpis, { color: barva }]}>{nadpis}</Text>
      {popis ? <Text style={[s.dlazdicePopis, { color: t.tlumeny }]}>{popis}</Text> : null}
    </Pressable>
  );
}

/**
 * Čím je ten úkon na dlaždici — druhý řádek, jako v návrhu.
 *
 * <b>Dvakrát opravená řádka</b> (Filip, 8. 11. 2026: *„ta minuta se mi
 * nějak nezdá"*). Nejdřív tu stálo „přidá minutu", a minuta je přitom
 * odstup k <b>vyzývacímu znamení</b>, ne ke startu. Pak tu stálo
 * „minuta a pak celá procedura", a to měřilo od vyvěšení opakovače —
 * ZPJ 29.2 ale počítá od jeho <b>svěšení</b> *(„one minute after the
 * First Substitute is removed")*, a jak dlouho visí, pravidlo neurčuje
 * vůbec. Odvolání tedy žádný čas nedává; dá ho svěšení, a to je
 * samostatný úkon.
 */
function popisUkonu(ukon: UkonStartu): string {
  return ukon === 'Odlozit'
    ? 'vlajka AP · zeptá se na nový čas'
    : 'ZPJ 29.2 · opakovač nahoru, čas až po svěšení';
}

/**
 * <b>Volba času kolečkem</b>, ne klávesnicí (Filip, 8. 11. 2026:
 * *„možná místo textu by se hodil nějaký nástroj"*).
 *
 * Mluví v „HH:MM", ne v `Date`, schválně: platnost času dál počítá
 * {@link casRozpravy} — hlídá pražskou zónu a odmítá hodinu, která už
 * minula. Volič je tedy jen jiný způsob, jak to pole vyplnit, a žádné
 * pravidlo se kvůli němu nestěhuje.
 *
 * <b>Dvě cesty, protože systémy to mají jinak.</b> Na iOSu se kolečko
 * kreslí do vlastní plachty, na Androidu si `DateTimePicker` otevře
 * systémový dialog sám, jakmile se připojí — tam se tedy jen připojí
 * a zase odpojí.
 *
 * <b>`onValueChange` a `onDismiss`, ne `onChange`.</b> Starý jediný
 * callback je od verze 9 označený jako zastaralý a appka na něm
 * nechávala v konzoli varování při každém otevření kolečka. Rozdíl je
 * věcný, ne jen jmenný: zavření bez volby chodí vlastní cestou, takže
 * se nemusí hádat z `event.type`.
 */
function VolbaCasu({
  hodnota,
  naZmenu,
  t,
  vypnuto,
}: {
  /** Čas jako „HH:MM", nebo prázdno, když žádný není. */
  hodnota: string;
  naZmenu: (hhmm: string) => void;
  t: Barvy;
  vypnuto?: boolean;
}) {
  const [otevreno, setOtevreno] = useState(false);
  const [vybrano, setVybrano] = useState(() => new Date());
  // Kolečko je nativní, takže si světlost musí říct samo — `useTheme`
  // mu nic nepředá.
  const tmave = useColorScheme() === 'dark';

  /** Co kolečku nabídnout: napsaný čas, jinak půlhodina odsud. */
  const vychozi = () => {
    const d = new Date();
    const m = /^(\d{1,2})[:.](\d{2})$/.exec(hodnota.trim());
    if (m) d.setHours(Number(m[1]), Number(m[2]), 0, 0);
    else d.setMinutes(d.getMinutes() + 30, 0, 0);
    return d;
  };

  const naHodinu = (d: Date) =>
    d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', hour12: false });

  return (
    <>
      <Pressable
        disabled={vypnuto}
        onPress={() => {
          setVybrano(vychozi());
          setOtevreno(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={hodnota ? `Čas ${hodnota} — změnit` : 'Vybrat čas'}
        style={({ pressed }) => [
          s.poleCasu,
          {
            color: t.text,
            borderColor: t.linka,
            backgroundColor: t.zvyrazneni,
            opacity: pressed ? 0.6 : 1,
            justifyContent: 'center',
          },
        ]}>
        <Text style={[s.poleCasuText, { color: hodnota ? t.text : t.tlumeny }]}>
          {hodnota || '--:--'}
        </Text>
      </Pressable>

      {Platform.OS === 'android' && otevreno ? (
        <DateTimePicker
          value={vybrano}
          mode="time"
          is24Hour
          display="spinner"
          onValueChange={(_u, d) => {
            setOtevreno(false);
            naZmenu(naHodinu(d));
          }}
          onDismiss={() => setOtevreno(false)}
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={otevreno} transparent animationType="fade" onRequestClose={() => setOtevreno(false)}>
          <View style={s.stin}>
            <View style={[s.dialog, { backgroundColor: t.papir }]}>
              <Text style={[s.dialogNadpis, { color: t.text }]}>Nový čas startu</Text>
              <DateTimePicker
                value={vybrano}
                mode="time"
                is24Hour
                display="spinner"
                locale="cs-CZ"
                themeVariant={tmave ? 'dark' : 'light'}
                onValueChange={(_u, d) => setVybrano(d)}
                style={{ alignSelf: 'stretch' }}
              />
              <View style={s.dialogTlacitka}>
                <Pressable
                  onPress={() => setOtevreno(false)}
                  style={({ pressed }) => [s.volba, s.volbaVedleSebe, { borderColor: t.linka, opacity: pressed ? 0.6 : 1 }]}>
                  <Text style={[s.volbaText, { color: t.text }]}>Zpátky</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    naZmenu(naHodinu(vybrano));
                    setOtevreno(false);
                  }}
                  style={({ pressed }) => [
                    s.volba,
                    s.volbaVedleSebe,
                    { backgroundColor: t.voda, borderColor: 'transparent', opacity: pressed ? 0.6 : 1 },
                  ]}>
                  <Text style={[s.volbaText, { color: pismoNaVyplni(t, t.voda) }]}>Hotovo</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}

function UkonyNaStartu({
  stav,
  t,
  naUkon,
  naPredcasnyStart,
  naPresCaru,
  naZruseni,
  naCasStartu,
}: {
  stav: StavStartu;
  t: Barvy;
  /** `novyStart` jen u odkladu: nový čas startu (ms), jde s odkladem v jednom těle. */
  naUkon?: (cislo: number, ukon: UkonPanelu, novyStart?: number) => void | Promise<void>;
  naPredcasnyStart?: (cislo: number) => void;
  naPresCaru?: (cislo: number) => void;
  naZruseni?: (cislo: number) => void;
  /** Zapsat nový čas startu — používá ho odklad hned po odložení. */
  naCasStartu?: (cislo: number, kdy: number) => void | Promise<void>;
}) {
  const [potvrzuje, setPotvrzuje] = useState<UkonStartu | null>(null);
  const [posila, setPosila] = useState(false);
  const [chyba, setChyba] = useState<string | null>(null);

  // <b>Nový čas se ptá rovnou v odkladu.</b> Dlaždice to slibuje
  // (*„vlajka AP · zeptá se na nový čas"*) a návrh `Odklad.dc.html` to
  // tak kreslí — do 7. 11. 2026 se ale neptalo nic: úkon jen sebral čas
  // startu a potvrzení samo říkalo opak, *„nový čas nastavíš sám"*.
  // Dlaždice tedy slibovala, co se nestane.
  //
  // Prázdné pole zůstává platnou odpovědí: odklad podle ZPJ 27.3 nový
  // čas nepředepisuje a na vodě se často neví.
  const [napsano, setNapsano] = useState('');
  const kdy = casRozpravy(napsano, Date.now());
  const zadavaCas = potvrzuje === 'Odlozit' && Boolean(naCasStartu);

  /** Čas startu, od kterého se počítají zkratky +15 / +30 / +1 hod. */
  const odKdy =
    stav.druh === 'ceka' || stav.druh === 'procedura' ? Date.parse(stav.startV) : Date.now();
  // <b>Ukážou se oba, nejde vždycky oba.</b> Odklad patří před start,
  // všeobecné odvolání po něm (ZPJ 29.2) — `ukonyStartu` proto vrací
  // jen ten, který v téhle fázi platí. Návrh je ale kreslí vedle sebe,
  // a to je lepší: rozhodčí vidí, co vůbec existuje. Ten druhý je
  // ztlumený, ne schovaný.
  const lze = ukonyStartu(stav);
  // <b>OCS až od startovního znamení</b> (srovnání startu, bod 1, Filip
  // 10. 12. 2026). Předčasný start vzniká teprve startem (ZPJ 29.1), takže
  // dřív je dlaždice ztlumená jako vedle ní odvolání — ne schovaná, nic se
  // nepřesune. Rozsvítí ji stav z hodin telefonu, na síť nečeká.
  const poStartu = stav.druh === 'odstartovano' || stav.druh === 'jede';

  const posli = async (ukon: UkonStartu) => {
    if (posila || !naUkon) return;
    setPosila(true);
    setChyba(null);
    try {
      // <b>Odklad s časem je jedno tělo</b> (ST5, 14. 12. 2026). Dřív šly
      // dvě volání — odklad frontou, čas přímo — a čas mohl dorazit první;
      // odklad ho pak smazal. Odklad bez času platí dál (ZPJ 27.3).
      await naUkon(
        stav.cislo,
        ukon,
        ukon === 'Odlozit' && kdy !== null && naCasStartu ? kdy : undefined,
      );
      setNapsano('');
      setPotvrzuje(null);
    } catch {
      setChyba('Nepovedlo se odeslat. Zkus to prosím znovu.');
    } finally {
      setPosila(false);
    }
  };

  /** Zkratka „+15 min": dopíše do pole hodinu, ne odstup. */
  const posunOMinut = (minut: number) => {
    const c = new Date(odKdy + minut * 60_000);
    setNapsano(
      c.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', hour12: false }),
    );
  };

  const ukonDlazdice = (u: UkonStartu) => (
    <Dlazdice
      key={u}
      t={t}
      nadpis={nazevUkonu(u)}
      popis={popisUkonu(u)}
      vypnuto={!naUkon || !lze.includes(u)}
      onPress={() => setPotvrzuje(u)}
    />
  );

  return (
    <>
      <Text style={[s.skupina, { color: t.tlumeny }]}>NA STARTU</Text>
      <View style={s.mrizka}>
        {ukonDlazdice('Odlozit')}
        {/* <b>Během procedury je to Přes čáru</b> (ST9-1, Filip 14. 12.
            2026): rozhodčí vidí loď přes čáru dřív, než OCS vznikne. Táž
            dlaždice na témže místě, jen jiné jméno a klepnutelná; po
            startovním znamení je to zase OCS. */}
        {poStartu ? (
          <Dlazdice
            t={t}
            nadpis="OCS"
            popis="předčasný start · vybereš loď"
            vypnuto={!naPredcasnyStart}
            onPress={() => naPredcasnyStart?.(stav.cislo)}
          />
        ) : (
          <Dlazdice
            t={t}
            nadpis="Přes čáru"
            popis="před startem · vybereš loď"
            vypnuto={!naPresCaru || stav.druh !== 'procedura'}
            onPress={() => naPresCaru?.(stav.cislo)}
          />
        )}
        {ukonDlazdice('Odvolat')}
        <Dlazdice
          t={t}
          nadpis="Zrušit rozjížďku"
          popis="řekne se důvod"
          varovne
          vypnuto={!naZruseni}
          onPress={() => naZruseni?.(stav.cislo)}
        />
      </View>

      <Modal
        visible={potvrzuje !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPotvrzuje(null)}>
        <View style={s.stin}>
          <View style={[s.dialog, { backgroundColor: t.papir }]}>
            <Text style={[s.dialogNadpis, { color: t.text }]}>
              {potvrzuje ? nazevUkonu(potvrzuje) : ''} — rozjížďka {stav.cislo}
            </Text>
            <Text style={[s.dialogVeta, { color: t.tlumeny }]}>
              {potvrzuje ? dusledekUkonu(potvrzuje) : ''}
            </Text>
            {/* <b>Nový čas, jak ho kreslí návrh</b> (`Odklad.dc.html`):
                pole, tři zkratky a věta o tom, že prázdné je v pořádku.
                Zkratky píšou hodinu, ne odstup — na tlačítku *Odložit na
                14:30* má rozhodčí vidět tutéž hodinu, kterou pak řekne
                megafonem. */}
            {zadavaCas ? (
              <>
                <VolbaCasu hodnota={napsano} naZmenu={setNapsano} t={t} vypnuto={posila} />
                <View style={s.zkratky}>
                  {([15, 30, 60] as const).map((m) => (
                    <Pressable
                      key={m}
                      onPress={() => posunOMinut(m)}
                      disabled={posila}
                      style={({ pressed }) => [
                        s.zkratka,
                        { borderColor: t.linka, opacity: pressed ? 0.6 : 1 },
                      ]}>
                      <Text style={[s.volbaText, { color: t.text }]}>
                        {m === 60 ? '+1 hod' : `+${m} min`}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {napsano.trim() !== '' && kdy === null ? (
                  <Text style={[s.dialogVeta, { color: t.stavZruseny }]}>
                    Tohle není čas, který ještě přijde. Napiš hodinu dneška, třeba 14:30.
                  </Text>
                ) : (
                  <Text style={[s.dialogVeta, { color: t.tlumeny }]}>
                    Necháš-li čas prázdný, odklad platí a čas doplníš později. Posádkám se
                    ukáže, že se odkládá — bez odpočtu, dokud čas není.
                  </Text>
                )}
              </>
            ) : null}

            {chyba ? <Text style={[s.dialogVeta, { color: t.vystraha }]}>{chyba}</Text> : null}

            <View style={s.dialogTlacitka}>
              <Pressable
                onPress={() => setPotvrzuje(null)}
                disabled={posila}
                style={({ pressed }) => [s.volba, { borderColor: t.linka, opacity: pressed ? 0.6 : 1 }]}>
                <Text style={[s.volbaText, { color: t.text }]}>Zpátky</Text>
              </Pressable>
              <Pressable
                onPress={() => potvrzuje && posli(potvrzuje)}
                // Napsaná, ale nepoužitelná hodina odeslat nejde —
                // odložilo by se bez ní a rozhodčí by si myslel, že čas
                // prošel.
                disabled={posila || (zadavaCas && napsano.trim() !== '' && kdy === null)}
                style={({ pressed }) => [
                  s.volba,
                  s.volbaHlavni,
                  {
                    backgroundColor: t.vystraha,
                    opacity:
                      pressed || posila || (zadavaCas && napsano.trim() !== '' && kdy === null)
                        ? 0.6
                        : 1,
                  },
                ]}>
                <View style={s.spustitObsah}>
                  {posila ? <ActivityIndicator color={pismoNaVyplni(t, t.vystraha)} /> : null}
                  <Text style={[s.volbaText, { color: pismoNaVyplni(t, t.vystraha) }]}>
                    {posila
                      ? 'Posílám…'
                      : zadavaCas && kdy !== null
                        ? `Odložit na ${napsano.trim()}`
                        : zadavaCas
                          ? 'Odložit bez času'
                          : 'Provést'}
                  </Text>
                </View>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

/**
 * <b>Visí první opakovač</b> — stav mezi všeobecným odvoláním a novým
 * startem (ZPJ 29.2).
 *
 * <b>Proč to vůbec je obrazovka</b> (Filip, 8. 11. 2026: *„po stisku
 * toho tlačítka musí být vyvěšeno modální okno, které informuje o tom
 * stavu, a v okamžiku, kdy ho zavřeme, běží ona minuta"*). Pravidlo
 * neříká „minutu po odvolání", ale *„jednu minutu poté, co je první
 * opakovač svěšen"* — a kdy se svěsí, neurčuje: komise ho drží, dokud
 * se pole nevrátí za čáru. Dopočítaný čas startu by tedy byl čas, který
 * nikdo neslíbil, a appka by ho ukazovala posádkám.
 *
 * <b>Panel, ne jen okno.</b> Okno se dá zavřít, appka vypnout a telefon
 * vybít; stav přitom trvá minuty a drží ho server
 * (`Rozjizdka.OpakovacOd`). Kdyby žil jen v okně, po zavření by panel
 * hlásil „bez času startu" a jediné pokračování by nebylo odkud
 * zmáčknout.
 *
 * <b>Odpočet se nekreslí.</b> Není co odpočítávat — čas startu neexistuje
 * a vzniká až stiskem. Nahoru jde proto, jak dlouho opakovač visí: to je
 * jediné číslo, které v tom okamžiku něco znamená.
 */
function Opakovac({
  stav,
  delkaS,
  t,
  naUkon,
}: {
  stav: Extract<StavStartu, { druh: 'opakovac' }>;
  delkaS: number;
  t: Barvy;
  /** `novyStart` jen u odkladu: nový čas startu (ms), jde s odkladem v jednom těle. */
  naUkon?: (cislo: number, ukon: UkonPanelu, novyStart?: number) => void | Promise<void>;
}) {
  const [posila, setPosila] = useState(false);
  // <b>Okno se otevře samo, protože o stavu rozhoduje stav, ne stisk.</b>
  // Odvolat může i druhý telefon nebo web a tenhle rozhodčí to musí
  // vidět taky. Klíčem je číslo rozjížďky, aby se okno po zavření
  // neotvíralo každým tikem.
  //
  // <b>Se zpožděním, a to je nutnost, ne ozdoba.</b> Odvolání se potvrzuje
  // taky v `Modal` (`UkonyNaStartu`) a na iOSu se dva prezentované
  // modály nepřekryjí: dokud se první dozavírá, druhý se neukáže
  // vůbec — a protože se stav mezitím nezmění, nezkusí se znovu.
  // Změřeno v simulátoru 8. 11. 2026: panel naskočil, okno nikdy.
  const [okno, setOkno] = useState(false);
  const videno = useRef<number | null>(null);
  useEffect(() => {
    if (videno.current === stav.cislo) return;
    videno.current = stav.cislo;
    const id = setTimeout(() => setOkno(true), 450);
    return () => clearTimeout(id);
  }, [stav.cislo]);

  const svesOpakovac = async () => {
    if (posila || !naUkon) return;
    setPosila(true);
    try {
      await naUkon(stav.cislo, 'OpakovacDolu');
      setOkno(false);
    } finally {
      setPosila(false);
    }
  };

  /** Kdy nový start padne, zmáčkne-li se to teď. */
  const novyStart = casStartu(
    new Date(Date.now() + (PO_ODVOLANI_S + delkaS) * 1000).toISOString(),
  );

  const tlacitko = (vOkne: boolean) => (
    <Pressable
      onPress={() => void svesOpakovac()}
      disabled={posila || !naUkon}
      accessibilityRole="button"
      accessibilityLabel={`První opakovač dolů — nový start ve ${novyStart}`}
      style={({ pressed }) => [
        vOkne ? s.oknoTlacitko : s.spustit,
        {
          backgroundColor: t.voda,
          opacity: pressed || posila || !naUkon ? 0.6 : 1,
        },
      ]}>
      <View style={s.spustitObsah}>
        {posila ? <ActivityIndicator color={pismoNaVyplni(t, t.voda)} /> : null}
        <Text style={[s.spustitText, { color: pismoNaVyplni(t, t.voda) }]}>
          {posila ? 'Posílám…' : 'Opakovač dolů'}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <View style={[s.panel, { backgroundColor: t.zvyrazneni, borderColor: t.vystraha, borderWidth: 2 }]}>
      <Text style={[s.radek, { color: t.tlumeny }]}>Rozjížďka {stav.cislo}</Text>
      <Text style={[s.vetaVelka, { color: t.text }]}>Visí první opakovač</Text>
      <Text style={[s.pripominka, { color: t.tlumeny }]}>
        všeobecné odvolání · nahoře {mmss(stav.visiS)}
      </Text>

      {naUkon ? (
        <>
          {tlacitko(false)}
          <Text style={[s.pripominka, { color: t.tlumeny }]}>
            Nech ho nahoře, dokud se pole nevrátí za čáru. Minuta do vyzývacího
            znamení běží od svěšení (ZPJ 29.2), ne od odvolání — zmáčkni to ve
            chvíli, kdy opakovač doopravdy spustíš.
          </Text>

          <Modal
            visible={okno}
            transparent
            animationType="fade"
            onRequestClose={() => setOkno(false)}>
            <View style={s.stin}>
              <View style={[s.dialog, { backgroundColor: t.papir }]}>
                <Text style={[s.dialogNadpis, { color: t.text }]}>
                  Visí první opakovač — rozjížďka {stav.cislo}
                </Text>
                <Text style={[s.dialogVeta, { color: t.tlumeny }]}>
                  Start je odvolaný a pole se vrací za startovní čáru. Opakovač
                  nechej nahoře, dokud tam nebudou všichni.
                </Text>
                <Text style={[s.dialogVeta, { color: t.text }]}>
                  Jak ho svěsíš, zmáčkni to tady: od té chvíle běží minuta do
                  vyzývacího znamení a pak celá procedura. Teď by to znamenalo
                  nový start ve {novyStart}.
                </Text>

                <View style={s.dialogTlacitka}>
                  <Pressable
                    onPress={() => setOkno(false)}
                    disabled={posila}
                    style={({ pressed }) => [
                      s.volba,
                      { borderColor: t.linka, opacity: pressed ? 0.6 : 1 },
                    ]}>
                    <Text style={[s.volbaText, { color: t.text }]}>Zatím visí</Text>
                  </Pressable>
                  {tlacitko(true)}
                </View>
              </View>
            </View>
          </Modal>
        </>
      ) : (
        <Text style={[s.pripominka, { color: t.tlumeny }]}>
          Start byl odvolán. Nový čas začne běžet, až závodní komise opakovač
          svěsí (ZPJ 29.2).
        </Text>
      )}
    </View>
  );
}

/**
 * Čeká se. Žádný odpočet — nemá co odpočítávat. Dva důvody, jeden panel:
 * <ul>
 *   <li>čas startu je nastavený a procedura ještě nezačala — ukáže se,
 *       kdy začne;</li>
 *   <li>čas startu žádný není, což je stav po odložení (ZPJ 27.3) —
 *       ukáže se, že se na něj čeká.</li>
 * </ul>
 *
 * <b>Tlačítko je v obou případech totéž, protože i úkon je tentýž:</b>
 * spustit proceduru. Tím se po odložení volí nový čas — pravidlo ho
 * nedopočítává, takže ho určuje chvíle, kdy startér zmáčkne.
 */
function Ceka({
  stav,
  delkaS,
  t,
  naSpusteni,
  naCasStartu,
}: {
  stav: Extract<StavStartu, { druh: 'ceka' | 'bezCasu' }>;
  delkaS: number;
  t: Barvy;
  naSpusteni?: (cislo: number) => void | Promise<void>;
  naCasStartu?: (cislo: number, kdy: number) => void | Promise<void>;
}) {
  const [spousti, setSpousti] = useState(false);
  const [zadava, setZadava] = useState(false);
  const [napsano, setNapsano] = useState('');
  const [posila, setPosila] = useState(false);

  // Čas se přečte při každém překreslení, takže hláška o minulém času
  // zmizí sama, jakmile se napíše použitelný.
  const kdy = casRozpravy(napsano, Date.now());

  return (
    <View style={[s.panel, { backgroundColor: t.zvyrazneni, borderColor: t.linka, borderWidth: 1 }]}>
      <Text style={[s.radek, { color: t.tlumeny }]}>Rozjížďka {stav.cislo}</Text>
      <Text style={[s.vetaVelka, { color: t.text }]}>
        {stav.druh === 'bezCasu'
          ? 'Bez času startu'
          : `Procedura začne ve ${zacatekProceduryPresne(stav.startV, delkaS)}`}
      </Text>

      {/* <b>Čas startu a to, že se o odpočet nikdo nemusí starat</b> —
          oboje kreslí návrh (`Ceka.dc.html`) a oboje chybělo. Rozhodčí
          se podle hodiny domlouvá s ostatními; bez té věty o odpočtu
          navíc nevidí, jestli se má k panelu ještě vracet. */}
      {stav.druh === 'ceka' ? (
        <Text style={[s.pripominka, { color: t.tlumeny }]}>
          start ve {casStartuPresne(stav.startV)} · odpočet naskočí sám
        </Text>
      ) : null}

      {/* Po odložení musí být z obrazovky poznat, odkud se vezme nový
          čas — jinak rozhodčí hledá, kde se zadává, a zadat se nikde
          nedá: vezme se z chvíle, kdy zmáčkne. */}
      {stav.druh === 'bezCasu' ? (
        <Text style={[s.pripominka, { color: t.tlumeny }]}>
          Nový čas se nedopočítává (ZPJ 27.3) — start padne na konci procedury,
          tedy {delkaS / 60} min po spuštění.
        </Text>
      ) : null}

      {/* <b>Tohle je v datech rozprava</b> (K6 a R39): zapsaný plánovaný čas
          první rozjížďky. Do 7. 11. 2026 to šlo jen z webu, takže rozhodčí
          musel po rozpravě k počítači — a rozprava je přitom to poslední,
          co se dělá na břehu, kdy už má v ruce telefon.

          Nabízí se jen u rozjížďky bez času: u té, která čas má, by se
          druhým zadáním nenápadně přepsala domluvená hodina. Na změnu je
          odložení (vlajka AP), které si o nový čas řekne samo. */}
      {stav.druh === 'bezCasu' && naCasStartu ? (
        <>
          <Pressable
            onPress={() => {
              setNapsano('');
              setZadava(true);
            }}
            style={({ pressed }) => [
              s.spustit,
              {
                backgroundColor: t.papir,
                borderWidth: 1,
                borderColor: t.linka,
                opacity: pressed ? 0.6 : 1,
              },
            ]}>
            <Text style={[s.spustitText, { color: t.text }]}>Zapsat čas startu</Text>
          </Pressable>
          <Text style={[s.pripominka, { color: t.tlumeny }]}>
            Co se domluvilo na rozpravě. Odpočet pak naskočí sám a telefony posádek
            se rozjedou 20 minut předtím.
          </Text>

          <Modal visible={zadava} animationType="fade" transparent onRequestClose={() => setZadava(false)}>
            <View style={s.zastena}>
              <View style={[s.okno, { backgroundColor: t.papir, borderColor: t.linka }]}>
                <Text style={[s.vetaVelka, { color: t.text }]}>Čas startu</Text>
                <Text style={[s.pripominka, { color: t.tlumeny, marginTop: 4 }]}>
                  Rozjížďka {stav.cislo} · hodina a minuta, pražského času
                </Text>

                <VolbaCasu hodnota={napsano} naZmenu={setNapsano} t={t} />

                {/* Napsané, ale nepoužitelné, se musí vysvětlit. Nejčastější
                    omyl je hodina, která už minula — a tiché přesunutí na
                    zítřek by bylo horší než odmítnutí. */}
                {napsano.trim() !== '' && kdy === null ? (
                  <Text style={[s.pripominka, { color: t.stavZruseny }]}>
                    Tohle není čas, který ještě přijde. Napiš hodinu dneška, třeba 11:00.
                  </Text>
                ) : null}

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <Pressable
                    onPress={() => setZadava(false)}
                    style={({ pressed }) => [
                      s.oknoTlacitko,
                      { borderColor: t.linka, borderWidth: 1, opacity: pressed ? 0.6 : 1 },
                    ]}>
                    <Text style={[s.spustitText, { color: t.tlumeny }]}>Zrušit</Text>
                  </Pressable>

                  <Pressable
                    disabled={kdy === null || posila}
                    onPress={async () => {
                      if (kdy === null || posila) return;
                      setPosila(true);
                      try {
                        await naCasStartu(stav.cislo, kdy);
                        setZadava(false);
                      } finally {
                        setPosila(false);
                      }
                    }}
                    style={({ pressed }) => [
                      s.oknoTlacitko,
                      {
                        backgroundColor: t.voda,
                        opacity: pressed || posila ? 0.6 : kdy === null ? 0.45 : 1,
                      },
                    ]}>
                    {posila ? (
                      <ActivityIndicator color={pismoNaVyplni(t, t.voda)} />
                    ) : (
                      <Text style={[s.spustitText, { color: pismoNaVyplni(t, t.voda) }]}>
                        Zapsat
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            </View>
          </Modal>
        </>
      ) : null}

      {naSpusteni ? (
        <>
          {/* <b>Stisk musí být vidět a čekání taky.</b> Bez toho tlačítko
              „vypadalo jako nefunkční" (Filip na telefonu, 29. 10. 2026):
              po klepnutí se chvíli nic neděje, protože se čeká na server,
              a rozhodčí to zmáčkne podruhé. */}
          <Pressable
            onPress={async () => {
              if (spousti) return;
              setSpousti(true);
              try {
                await naSpusteni(stav.cislo);
              } finally {
                setSpousti(false);
              }
            }}
            disabled={spousti}
            style={({ pressed }) => [
              s.spustit,
              { backgroundColor: t.procedura, opacity: pressed || spousti ? 0.6 : 1 },
            ]}>
            <View style={s.spustitObsah}>
              {spousti ? <ActivityIndicator color={pismoNaVyplni(t, t.procedura)} /> : null}
              <Text style={[s.spustitText, { color: pismoNaVyplni(t, t.procedura) }]}>
                {spousti ? 'Spouštím…' : 'Spustit startovní proceduru'}
              </Text>
            </View>
          </Pressable>

          {/* Jediná pojistka, kterou appka sama nezařídí: hovor přeruší
              hlášení a iOS to neobejde. Připomíná se tady, protože tohle
              je poslední klidná chvíle před procedurou. */}
          <Text style={[s.pripominka, { color: t.vystraha }]}>
            Zapni si Nerušit — hovor přeruší hlášení.
          </Text>
        </>
      ) : null}
    </View>
  );
}

/**
 * Odpočet doběhl: start padl a běží čas rozjížďky.
 *
 * <b>Panel nesmí zmizet.</b> Změřeno 29. 10. 2026 na telefonu: po startu
 * se obrazovka vyprázdnila a rozhodčí neměl co zmáčknout. Miloš to přitom
 * řekl rovnou (nahrávka 21): *„pokud ty dlaždice nevyužiju, tak by se měla
 * objevit kolonka start nebo odstartováno."*
 *
 * <b>Nic se tu neklepe.</b> Panel drží jen tu chvíli, než server potvrdí
 * přechod rozjížďky na „probíhá"; pak ji vystřídá `Jede`.
 */
function Odstartovano({
  stav,
  t,
}: {
  stav: Extract<StavStartu, { druh: 'odstartovano' }>;
  t: Barvy;
}) {
  // Bílá tu byla napevno a v tmavé sadě dávala 2,07:1 — `jede` je tam
  // světlá zelená. Písmo se proto bere podle výplně (`lib/kontrast.ts`).
  const pismo = pismoNaVyplni(t, t.jede);
  return (
    <View style={[s.panel, { backgroundColor: t.jede }]}>
      <Text style={[s.radek, { color: pismo }]}>Rozjížďka {stav.cislo} — start padl</Text>
      <View style={s.casRadek}>
        <Text style={[s.casVelky, { color: pismo }]}>{mmss(stav.odStartuS)}</Text>
        <Text style={[s.doStartu, s.tlumeneNaVyplni, { color: pismo }]}>od startu</Text>
      </View>
    </View>
  );
}

/**
 * <b>Tresty na trati.</b> Co rozhodčí uložil a ještě neodkliknul, jako
 * čipy po lodích.
 *
 * <b>Proč to musí být vidět pořád.</b> Na poháře se vlajky nevyvěšují
 * a trest se sděluje megafonem (nálezy R15, R16), takže tenhle zápis je
 * jediná stopa, že byl uložen. Rozhodčí si ho jinde nepřipomene.
 *
 * <b>Čas běží od uložení</b>, ne do něčeho: říká, jak dlouho už loď
 * otáčku dluží. Pravidlo pro ni žádnou lhůtu nemá, ale rozhodčí podle
 * toho pozná, jestli ji nepřehlédl.
 *
 * <b>Klepnutí udělá to obvyklé, podržení vezme zpět</b> (Filip 6. 12. 2026:
 * *„Vykonáno na jedno klepnutí, vzetí zpět na podržení"*). Klepnutí na trest
 * zapíše *Vykonáno*, na OCS *vrátila se a odstartovala*; podržení nabídne
 * *Vzít zpět…* s druhým potvrzením (maketa R25-A-VzitZpet). Mezi Z5 a tímhle
 * klepnutí otevíralo nabídku, takže Vykonáno stálo dvě klepnutí; do Z5 ho
 * zapsalo jedno klepnutí, ale bez cesty zpět.
 *
 * <b>Vykonaný trest z pruhu zmizí, proto Vrátit.</b> Čip po klepnutí na
 * {@link VRATIT_MS} zůstane na svém místě jako „vykonáno · Vrátit“ —
 * klepl-li rozhodčí na vedlejší loď, vrátí to dalším klepnutím tamtéž.
 * Řádek pod čipy to být nemůže: pruh stojí u spodního okraje a řádek pod
 * ním vyjel z obrazovky (ověřeno v simulátoru 6. 12. 2026). Vrácení je záznam
 * jako vzetí zpět: na serveru zůstane vykonání i jeho vrácení s časem.
 * Odčiněná loď v pruhu zůstává, takže u ní stačí klepnutí na čip.
 *
 * <b>Odkroužené a vzaté zpět mizí.</b> Pruh je seznam toho, co platí;
 * doklad o celé rozjížďce vede API, ne obrazovka.
 */
function TrestyNaTrati({
  t,
  tresty,
  ocs,
  cekaNaVode = 0,
  ted,
  naVykonano,
  naVratVykonani,
  naOdcineniOcs,
  naVzitZpetOcs,
  naVzitZpetTrest,
  naPotvrzeniOcs,
  poStartu = false,
}: {
  t: Barvy;
  tresty?: TrestVPruhu[];
  ocs?: OcsVPruhu[];
  cekaNaVode?: number;
  ted: number;
  naVykonano?: (trest: Odkaz) => void | Promise<void>;
  naVratVykonani?: (trest: Odkaz) => void | Promise<void>;
  naOdcineniOcs?: (prihlaskaId: number) => void | Promise<void>;
  naVzitZpetOcs?: (ukon: Odkaz) => void | Promise<void>;
  naVzitZpetTrest?: (trest: Odkaz) => void | Promise<void>;
  naPotvrzeniOcs?: (prihlaskaId: number, lod: string) => void;
  poStartu?: boolean;
}) {
  const [vraceni, setVraceni] = useState<{ trest: Odkaz; do: number } | null>(null);
  const zbyva = (tresty ?? []).filter((x) => x.vykonanoV === null);
  const predcasne = ocs ?? [];
  // Vrátit zmizí samo, až uplyne čas, nebo se trest mezitím vrátil do pruhu.
  const vratit =
    vraceni && Math.max(ted, Date.now()) < vraceni.do && !zbyva.some((x) => x.id === vraceni.trest)
      ? vraceni.trest
      : null;
  const vPruhu = (tresty ?? []).filter((x) => x.vykonanoV === null || x.id === vratit);

  // <b>Přeskládání doklouže vlnou</b> (Filip 10. 12. 2026: *„když se to
  // udělá frame for frame, člověk musí očima načíst znova ty dlaždice"*).
  // Čip, který z pruhu zmizí, posune ostatní o místo; když dvě lodě
  // odkroužily naráz, palec míří tam, kde ta druhá před vteřinou stála.
  // Zbylé čipy proto na nové místo dojedou jeden po druhém, takže oko
  // vidí, kam se která loď posunula. Doběhne to do ~0,3 s — dřív, než
  // palec přejede na další čip. Stejné tempo jako mřížka cíle (`cil.tsx`).
  const vlna = (i: number) => LinearTransition.duration(160).delay(Math.min(i * 20, 150));
  let poradiCipu = 0;

  if (vPruhu.length === 0 && predcasne.length === 0 && cekaNaVode === 0) return null;

  const naVyplni = pismoNaVyplni(t, t.text);
  const ovlada = Boolean(naVykonano || naOdcineniOcs || naVzitZpetOcs || naVzitZpetTrest);

  // Druhé klepnutí u vzetí zpět (maketa R25-A-VzitZpet): co zmizí a co
  // zůstane v záznamu.
  const potvrdZpet = (otazka: string, veta: string, nechat: string, ano: string, proved: () => void) =>
    Alert.alert(otazka, veta, [
      { text: nechat, style: 'cancel' },
      { text: ano, style: 'destructive', onPress: proved },
    ]);

  const vykonej = (x: TrestVPruhu) => {
    if (!naVykonano) return;
    void naVykonano(x.id);
    if (naVratVykonani) setVraceni({ trest: x.id, do: Date.now() + VRATIT_MS });
  };

  const zpetTrest = (x: TrestVPruhu) => {
    if (!naVzitZpetTrest) return;
    const stupnu = x.otacek * 360;
    potvrdZpet(
      `Vzít zpět trest ${stupnu}° — ${x.lod}?`,
      `Trest zmizí z pruhu a posádce se nepočítá. V záznamu zůstane: uložen ${hhmmss(x.ulozenoV)}, ` +
        'vzat zpět teď — komise večer uvidí obojí.',
      'Zpět, nechat trest',
      'Ano, vzít trest zpět',
      () => void naVzitZpetTrest(x.id),
    );
  };

  // Zamčená je loď, u níž čeká úkon bez odkazu (odčinění, které neodešlo).
  // OCS, který sám čeká ve frontě, zamčený není: odkazuje se na něj klíčem
  // a další klepnutí odejde až za ním (8. 12. 2026).
  const zamceno = (x: OcsVPruhu) => x.ukon === null || (x.ceka && typeof x.ukon !== 'string');

  const zpetOcs = (x: OcsVPruhu) => {
    if (zamceno(x) || x.ukon === null || !naVzitZpetOcs) return;
    const ukon = x.ukon;
    if (x.stav === 'presCaru') {
      potvrdZpet(
        `Vzít zpět přes čáru — ${x.lod}?`,
        `Zapsané omylem: lodi OCS nehrozí. V záznamu zůstane přes čáru z ${hhmmss(x.kdyV)} ` +
          'i jeho vzetí zpět. Loď, která se vrátila za čáru, neber zpět — klepni na ni.',
        'Zpět, nechat',
        'Ano, vzít zpět',
        () => void naVzitZpetOcs(ukon),
      );
      return;
    }
    if (x.stav === 'odcinila' || x.stav === 'vratilaSe') {
      potvrdZpet(
        `Vzít zpět odčinění — ${x.lod}?`,
        `Lodi znovu platí OCS. V záznamu zůstane odčinění z ${hhmmss(x.kdyV)} i jeho vzetí zpět.`,
        'Zpět, nechat odčinění',
        'Ano, vzít odčinění zpět',
        () => void naVzitZpetOcs(ukon),
      );
      return;
    }
    potvrdZpet(
      `Vzít zpět OCS — ${x.lod}?`,
      `Zapsaný omylem: OCS se lodi nepočítá. V záznamu zůstane OCS z ${hhmmss(x.kdyV)} ` +
        'i jeho vzetí zpět. Loď, která se vrátila za čáru, neber zpět — klepni na ni, ta start odčinila.',
      'Zpět, nechat OCS',
      'Ano, vzít OCS zpět',
      () => void naVzitZpetOcs(ukon),
    );
  };

  // Klepnutí na OCS: vrátila se. Na odčiněnou loď: nabídne vzetí odčinění
  // zpět — jiné obvyklé klepnutí u ní není.
  const klepOcs = (x: OcsVPruhu) => {
    if (zamceno(x)) return;
    // <b>Přes čáru</b> (ST9): do startu klepnutí = vrátila se. Po startu
    // rozhoduje velitel — OCS, nebo vrátila se; samo se nestane nic.
    if (x.stav === 'presCaru') {
      if (!poStartu || !naPotvrzeniOcs) {
        if (naOdcineniOcs) void naOdcineniOcs(x.prihlaskaId);
        return;
      }
      Alert.alert(
        `${x.lod} byla přes čáru — OCS?`,
        `Přes čáru zapsáno ${hhmmss(x.kdyV)}. Startem se OCS samo nezapsalo; rozhoduješ ty.`,
        [
          { text: 'Zpět', style: 'cancel' },
          { text: 'Vrátila se', onPress: () => void naOdcineniOcs?.(x.prihlaskaId) },
          { text: 'OCS', style: 'destructive', onPress: () => naPotvrzeniOcs(x.prihlaskaId, x.lod) },
        ],
      );
      return;
    }
    if (x.stav === 'ocs' && naOdcineniOcs) void naOdcineniOcs(x.prihlaskaId);
    else zpetOcs(x);
  };

  return (
    <View style={[s.naTrati, { backgroundColor: t.text }]}>
      <View style={s.naTratiHlava}>
        {/* <b>Nadpis se řídí obsahem.</b> Návrh (`Jede.dc.html`) kreslí
            pruh jen s otáčkami a jmenuje ho *Tresty na trati*. Od
            8. 11. 2026 v něm stojí i předčasné starty — OCS je zápis
            ze startu, ne trest na trati, takže by ten nadpis lhal.
            Pruh je jediné místo, kde rozhodčí vidí, co uložil (R15,
            R16: vlajky se nevyvěšují a trest se sděluje megafonem),
            a zápis, který není vidět, se zapíše podruhé. */}
        <Text style={[s.skupina, { color: naVyplni }]}>
          {predcasne.length === 0
            ? 'TRESTY NA TRATI'
            : vPruhu.length === 0 && predcasne.every((x) => x.stav === 'presCaru')
              ? 'HROZÍ OCS'
              : 'ZAPSÁNO'}
        </Text>
        {/* Fronta, která mlčí, vypadá jako hotová věc (P2). Podržení
            nikdo neobjeví sám, proto stojí v nápovědě. */}
        {cekaNaVode > 0 ? (
          <Text style={[s.naTratiNapoveda, { color: sPruhlednosti(naVyplni, 0.72) }]}>
            čeká na odeslání ({cekaNaVode})
          </Text>
        ) : ovlada ? (
          <Text style={[s.naTratiNapoveda, { color: sPruhlednosti(naVyplni, 0.72) }]}>
            klepni = hotovo · podrž = vzít zpět
          </Text>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {/* <b>Předčasné starty první.</b> Jsou ze startu, tedy starší
            než cokoli na trati, a odčinit se musí hned — loď se vrací
            za konec čáry, zatímco pole už jede. */}
        {predcasne.map((x) => (
          <Reanimated.View
            key={`ocs-${x.prihlaskaId}`}
            layout={vlna(poradiCipu++)}
            entering={FadeIn.duration(160)}
            exiting={FadeOut.duration(160)}>
          <Pressable
            disabled={!ovlada || zamceno(x)}
            onPress={() => klepOcs(x)}
            onLongPress={() => zpetOcs(x)}
            accessibilityRole="button"
            accessibilityLabel={
              x.stav === 'ocs'
                ? `${x.lod}, předčasný start — klepnutím vrátila se, podržením vzít zpět`
                : x.stav === 'presCaru'
                  ? `${x.lod}, přes čáru, hrozí OCS — ${poStartu ? 'klepnutím rozhodnout OCS' : 'klepnutím vrátila se'}, podržením vzít zpět`
                  : `${x.lod}, odčinila předčasný start — vzít zpět`
            }
            accessibilityActions={[{ name: 'longpress', label: 'Vzít zpět' }]}
            onAccessibilityAction={(e) => e.nativeEvent.actionName === 'longpress' && zpetOcs(x)}
            style={({ pressed }) => [
              s.naTratiCip,
              {
                backgroundColor: sPruhlednosti(naVyplni, 0.12),
                borderColor: sPruhlednosti(
                  x.stav === 'ocs' || x.stav === 'presCaru' ? t.stavZruseny : naVyplni,
                  x.stav === 'ocs' || x.stav === 'presCaru' ? 0.9 : 0.26,
                ),
                opacity: pressed || x.ceka ? 0.6 : 1,
              },
            ]}>
            <Text style={[s.naTratiLod, { color: naVyplni }]}>{x.lod}</Text>
            <Text style={[s.naTratiCas, { color: sPruhlednosti(naVyplni, 0.78) }]}>
              {x.stav === 'ocs'
                ? 'OCS · předčasný start'
                : x.stav === 'presCaru'
                  ? poStartu
                    ? 'přes čáru · OCS?'
                    : `přes čáru · ${hhmm(x.kdyV)}`
                  : x.stav === 'vratilaSe'
                    ? `vrátila se · ${hhmm(x.kdyV)}`
                    : `odčinila · ${hhmm(x.kdyV)}`}
            </Text>
          </Pressable>
          </Reanimated.View>
        ))}
        {vPruhu.map((x) => (
          <Reanimated.View
            key={x.id}
            layout={vlna(poradiCipu++)}
            entering={FadeIn.duration(160)}
            exiting={FadeOut.duration(160)}>
          {x.id === vratit ? (
            <Pressable
              onPress={() => {
                void naVratVykonani?.(x.id);
                setVraceni(null);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${x.lod}, trest zapsán jako vykonaný — klepnutím vrátit`}
              style={({ pressed }) => [
                s.naTratiCip,
                { borderColor: naVyplni, borderStyle: 'dashed', opacity: pressed ? 0.6 : 1 },
              ]}>
              <Text style={[s.naTratiLod, { color: sPruhlednosti(naVyplni, 0.6) }]}>{x.lod}</Text>
              <Text style={[s.naTratiCas, { color: naVyplni }]}>
                vykonáno · <Text style={{ fontWeight: '700' }}>Vrátit</Text>
              </Text>
            </Pressable>
          ) : (
          <Pressable
            disabled={!ovlada}
            onPress={() => vykonej(x)}
            onLongPress={() => zpetTrest(x)}
            accessibilityRole="button"
            accessibilityLabel={`${x.lod}, trest ${x.otacek * 360} stupňů — klepnutím vykonáno, podržením vzít zpět`}
            accessibilityActions={[{ name: 'longpress', label: 'Vzít trest zpět' }]}
            onAccessibilityAction={(e) => e.nativeEvent.actionName === 'longpress' && zpetTrest(x)}
            style={({ pressed }) => [
              s.naTratiCip,
              {
                backgroundColor: sPruhlednosti(naVyplni, 0.12),
                borderColor: sPruhlednosti(naVyplni, 0.26),
                opacity: pressed ? 0.6 : 1,
              },
            ]}>
            <Text style={[s.naTratiLod, { color: naVyplni }]}>{x.lod}</Text>
            <Text style={[s.naTratiCas, { color: sPruhlednosti(naVyplni, 0.78) }]}>
              {x.otacek * 360}° · {trvani(Math.max(0, (ted - Date.parse(x.ulozenoV)) / 1000))}
            </Text>
          </Pressable>
          )}
          </Reanimated.View>
        ))}
      </ScrollView>
    </View>
  );
}

const coNavrhu = (n: NavrhVPanelu) =>
  n.co === 'PresCaru' ? 'přes čáru' : n.prvek ? `dotek: ${n.prvek}` : 'dotek značky';

/**
 * <b>Panel pomocníka na startu</b> (ST10-1, ST10-5). Na tomtéž místě, kde
 * má velitel své úkony, jen dvě dlaždice — a pod nimi, co z jeho zápisů
 * velitel vzal. Bez toho by nevěděl, jestli má volat vysílačkou.
 */
function NaStartuPomocnik({
  t,
  cislo,
  jdeZapsat,
  naNavrh,
  navrhy,
}: {
  t: Barvy;
  cislo: number;
  jdeZapsat: boolean;
  naNavrh: (cislo: number, co: 'PresCaru' | 'Dotek') => void;
  navrhy: NavrhVPanelu[];
}) {
  const vysledek = (n: NavrhVPanelu) =>
    n.stav === 'Shoda' || n.stav === 'Prevzato'
      ? 'velitel vzal'
      : n.stav === 'Nevzato'
        ? 'velitel nevzal'
        : n.odesila
          ? 'čeká na odeslání'
          : 'čeká na velitele';
  return (
    <>
      <Text style={[s.skupina, { color: t.tlumeny }]}>ZAPISUJU · VELITEL TO UVIDÍ JAKO NÁVRH</Text>
      <View style={s.mrizka}>
        <Dlazdice
          t={t}
          nadpis="Přes čáru"
          popis="vybereš loď"
          vypnuto={!jdeZapsat}
          onPress={() => naNavrh(cislo, 'PresCaru')}
        />
        <Dlazdice
          t={t}
          nadpis="Dotek značky"
          popis="360° · vybereš loď a značku"
          vypnuto={!jdeZapsat}
          onPress={() => naNavrh(cislo, 'Dotek')}
        />
      </View>
      {navrhy.length > 0 ? (
        <>
          <Text style={[s.skupina, { color: t.tlumeny }]}>MOJE ZÁPISY</Text>
          {navrhy.map((n) => (
            <View key={n.klic} style={[s.navrhRadek, { borderColor: t.linka }]}>
              <Text style={[s.navrhText, { color: t.text }]}>
                {hhmmss(n.kdyV)} · <Text style={{ fontWeight: '700' }}>{n.lod}</Text> {coNavrhu(n)}
              </Text>
              <Text
                style={[
                  s.navrhStav,
                  { color: n.stav === 'Nevzato' ? t.stavZruseny : t.tlumeny },
                ]}>
                {vysledek(n)}
              </Text>
            </View>
          ))}
        </>
      ) : null}
      <Text style={[s.dlazdicePopis, { color: t.tlumeny, marginTop: 8 }]}>
        Odklad, odvolání, zrušení ani spuštění pomocník nemá.
      </Text>
    </>
  );
}

/**
 * <b>Návrhy pomocníka u velitele</b> (ST10-3). Shoda se vezme sama; u rozdílu
 * velitel klepne „Beru pomocníka", nebo „Beru svůj". Velitelův zápis platí,
 * dokud nevezme pomocníkův — poslední slovo má velitel.
 */
function NavrhyPomocnika({
  t,
  navrhy,
  naBeruPomocnika,
  naBeruSvuj,
}: {
  t: Barvy;
  navrhy: NavrhVPanelu[];
  naBeruPomocnika: (klic: string) => void;
  naBeruSvuj?: (klic: string) => void;
}) {
  if (navrhy.length === 0) return null;
  const autori = [...new Set(navrhy.map((n) => n.kdo))];
  const ceka = navrhy.filter((n) => n.stav === 'Ceka').length;
  return (
    <>
      <Text style={[s.skupina, { color: t.tlumeny }]}>
        {(autori.length === 1 ? autori[0] : 'POMOCNÍCI').toUpperCase()} NAVRHUJE
        {ceka > 0 ? ` · ${ceka}` : ''}
      </Text>
      {navrhy.map((n) => {
        const tvuj =
          n.velitelKdyV !== null
            ? `Ty: ${n.co === 'PresCaru' ? 'přes čáru' : 'trest'} ${hhmmss(n.velitelKdyV)}`
            : 'Ty: nic';
        return (
          <View key={n.klic} style={[s.navrhRadek, { borderColor: t.linka }]}>
            <Text style={[s.navrhText, { color: t.text }]}>
              <Text style={{ fontWeight: '700' }}>{n.lod}</Text> · {coNavrhu(n)} {hhmmss(n.kdyV)}
            </Text>
            <Text style={[s.navrhStav, { color: t.tlumeny }]}>
              {tvuj}
              {n.stav === 'Shoda'
                ? ' · shoda · vzato'
                : n.stav === 'Prevzato'
                  ? ' · vzato'
                  : n.stav === 'Nevzato'
                    ? ' · nechal sis svůj'
                    : ''}
              {n.odesila ? ' · čeká na odeslání' : ''}
            </Text>
            {n.stav === 'Ceka' || n.stav === 'Nevzato' ? (
              <View style={s.navrhVolby}>
                <Pressable
                  onPress={() => naBeruPomocnika(n.klic)}
                  accessibilityRole="button"
                  accessibilityLabel={`${n.lod}, ${coNavrhu(n)} — beru pomocníka`}
                  style={({ pressed }) => [
                    s.navrhVolba,
                    { borderColor: t.text, backgroundColor: t.papir, opacity: pressed ? 0.6 : 1 },
                  ]}>
                  <Text style={[s.navrhVolbaText, { color: t.text }]}>Beru pomocníka</Text>
                </Pressable>
                {n.stav === 'Ceka' && naBeruSvuj ? (
                  <Pressable
                    onPress={() => naBeruSvuj(n.klic)}
                    accessibilityRole="button"
                    accessibilityLabel={`${n.lod}, ${coNavrhu(n)} — beru svůj`}
                    style={({ pressed }) => [
                      s.navrhVolba,
                      { borderColor: t.linka, backgroundColor: t.papir, opacity: pressed ? 0.6 : 1 },
                    ]}>
                    <Text style={[s.navrhVolbaText, { color: t.text }]}>Beru svůj</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </>
  );
}

/**
 * Jak dlouho zůstane po klepnutí na trest čip s *Vrátit*. Deset vteřin
 * (Filip 6. 12. 2026: osm bylo málo, *„10 vteřin. To už stačí"*) — déle
 * by pruh držel trest, který už neplatí, i po tom, co se rozhodčí dívá
 * na trať.
 */
const VRATIT_MS = 10_000;

/** Čas úkonu podle hodin telefonu, jak ho rozhodčí viděl. */
const hhmmss = (iso: string) =>
  new Date(iso).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', hour12: false });

/** Po startu: počítá se nahoru a panel zeslábne — už se nic nehlídá. */
function Jede({ stav, t }: { stav: Extract<StavStartu, { druh: 'jede' }>; t: Barvy }) {
  return (
    <View style={[s.panel, s.jede, { backgroundColor: t.papir, borderColor: t.jede }]}>
      <View style={{ flex: 1 }}>
        <Text style={[s.radek, { color: t.jede, fontWeight: '700' }]}>
          Rozjížďka {stav.cislo} jede
        </Text>
      </View>
      <Text style={[s.casStredni, { color: t.text }]}>{trvani(stav.odStartuS)}</Text>
    </View>
  );
}

/**
 * Odpočet. V poslední minutě mění panel barvu na jantarovou — je to stav,
 * ve kterém se nejvíc chybuje, a pozná se tak i koutkem oka. Červená je
 * v appce vyhrazená zrušení rozjížďky, tedy jediné nevratné věci.
 */
/**
 * Posledních deset vteřin. Tady už se nečte čas, jen se čeká na výstřel —
 * a panel to dává najevo tepem, ne další barvou. Barev je v appce tak
 * akorát a další odstín by se pletl; pohyb zahlédne oko i tehdy, když
 * se rozhodčí dívá na vodu.
 */
const TEP_OD_S = 10;

function Bezi({
  stav,
  delkaS,
  t,
  polohy,
}: {
  stav: Extract<StavStartu, { druh: 'procedura' }>;
  delkaS: number;
  t: Barvy;
  polohy?: { vysila: number; celkem: number } | null;
}) {
  const useky = usekyProcedury(stav.doStartuS, delkaS);
  const minuta = stav.doStartuS <= 60;
  const bezi = useky.find((u) => u.hotovo < 1);
  const pozadi = minuta ? t.vystraha : t.procedura;
  // Dvě různé výplně, a v tmavé sadě chce každá opačné písmo: `procedura`
  // je tmavá modrá, `vystraha` světlý jantar (na něm bílá 2,75:1).
  const pismo = pismoNaVyplni(t, pozadi);
  const tep = useRef(new Animated.Value(1)).current;
  const tepe = stav.doStartuS <= TEP_OD_S;

  useEffect(() => {
    if (!tepe) {
      tep.setValue(1);
      return;
    }
    // Jedna vteřina na tep: sedne si to na odpočet, takže puls a číslo
    // jdou spolu, ne proti sobě.
    const smycka = Animated.loop(
      Animated.sequence([
        Animated.timing(tep, { toValue: 0.72, duration: 500, useNativeDriver: true }),
        Animated.timing(tep, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    );
    smycka.start();
    return () => smycka.stop();
  }, [tepe, tep]);

  return (
    <Animated.View style={[s.panel, { backgroundColor: pozadi, opacity: tep }]}>
      <View style={s.hlava}>
        <Text style={[s.radek, { color: pismo }]}>
          Rozjížďka {stav.cislo} {minuta ? '— poslední minuta' : 'startuje'}
        </Text>
        {/* Návrh (`Main.dc.html`) má hodinu startu v pravém rohu panelu.
            Odpočet říká za jak dlouho, tohle na kolik — a to druhé je
            to, co rozhodčí říká do megafonu. */}
        <Text style={[s.radek, s.tlumeneNaVyplni, { color: pismo }]}>
          start {casStartuPresne(stav.startV)}
        </Text>
      </View>

      <View style={s.casRadek}>
        <Text style={[s.casVelky, { color: pismo }]}>{mmss(stav.doStartuS)}</Text>
        <Text style={[s.doStartu, s.tlumeneNaVyplni, { color: pismo }]}>do startu</Text>
      </View>

      <View style={s.useky}>
        {useky.map((u) => (
          <View key={u.faze} style={{ flex: u.delkaS }}>
            <View
              style={[
                s.zlab,
                { backgroundColor: sPruhlednosti(pismo, 0.3) },
                u.faze === 'minuta' && minuta ? s.zlabMinuta : null,
              ]}>
              <View
                style={{
                  width: `${Math.round(u.hotovo * 100)}%`,
                  height: '100%',
                  borderRadius: 3,
                  // Barvy znamení zůstávají, dokud je plocha pod nimi
                  // unese. Na jantaru poslední minuty v tmavé sadě by
                  // zmizely (2,75:1 a 1,64:1 proti mezi 3:1), takže tam
                  // ustoupí písmu panelu — pevná barva pro obě plochy
                  // neexistuje, viz `lib/kontrast.ts`.
                  backgroundColor: barvaNaVyplni(
                    t,
                    pozadi,
                    u.faze === 'vyzva'
                      ? t.vyzvaZnameni
                      : u.faze === 'priprava'
                        ? t.pripravaZnameni
                        : t.minutaZnameni,
                  ),
                }}
              />
            </View>
            {/* Běžící fáze tučně a plnou barvou, ostatní tlumeně (srovnání
                startu, bod 2): v hluku nebo bez zvuku zbude jen tenhle popisek. */}
            <Text
              style={[
                s.popisekUseku,
                u === bezi ? s.popisekBezi : s.popisekTlumeny,
                { color: pismo },
              ]}>
              {u.faze === 'vyzva' ? 'výzva' : u.faze === 'priprava' ? 'příprava' : 'minuta'}
            </Text>
          </View>
        ))}
      </View>

      {/* <b>Trackuje nám celé pole?</b> Řádek z návrhu (`Main.dc.html`:
          *„12 z 12 lodí vysílá polohu"*, bez signálu *„9 z 12"*).
          Rozhodčí u startu jinak nepozná, že třem lodím vysílání
          vypadlo — a dozví se to až z prázdné stopy po závodě.

          Tečka mění barvu, ne jen číslo: na dálku a na slunci se čte
          dřív než text (nález o velikosti a poloze z `Terce.dc.html`). */}
      {polohy && polohy.celkem > 0 ? (
        <View style={s.polohy}>
          <View
            style={[
              s.tecka,
              {
                backgroundColor: barvaNaVyplni(
                  t,
                  pozadi,
                  polohy.vysila === polohy.celkem ? t.jede : t.vystraha,
                ),
              },
            ]}
          />
          <Text style={[s.radek, s.tlumeneNaVyplni, { color: pismo }]}>
            {polohy.vysila} z {polohy.celkem}{' '}
            {polohy.celkem === 1 ? 'lodi vysílá' : 'lodí vysílá'} polohu
          </Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  skupina: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, marginTop: 18, marginBottom: 8 },
  // Pruh trestů na trati: tmavá plocha pod dlaždicemi, čipy vedle sebe.
  naTrati: { marginTop: 14, marginHorizontal: -16, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14 },
  naTratiHlava: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 8 },
  naTratiNapoveda: { fontSize: 11 },
  naTratiCip: {
    minHeight: 56,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    gap: 2,
  },
  naTratiLod: { fontSize: 15, fontWeight: '700', letterSpacing: 0.2 },
  naTratiCas: { fontSize: 12 },

  mrizka: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  // Návrhy pomocníka (ST10): řádek na návrh, pod ním volba velitele.
  navrhRadek: { borderTopWidth: 1, paddingVertical: 8, gap: 2 },
  navrhText: { fontSize: 15 },
  navrhStav: { fontSize: 12 },
  navrhVolby: { flexDirection: 'row', gap: 8, marginTop: 6 },
  navrhVolba: { flex: 1, minHeight: 44, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  navrhVolbaText: { fontSize: 14, fontWeight: '700' },
  // Dvě na řádek; 80 pt je tolik, aby se na lodi netrefilo vedle.
  dlazdice: { flexGrow: 1, flexBasis: '46%', minHeight: 80, borderWidth: 1, borderRadius: 14, padding: 12, justifyContent: 'center' },
  dlazdiceNadpis: { fontSize: 16, fontWeight: '700' },
  dlazdiceCislo: { fontSize: 20, fontWeight: '800' },
  dlazdicePopis: { fontSize: 11, marginTop: 3, lineHeight: 15 },
  tresty: { flexDirection: 'row', gap: 10, marginTop: 10 },
  // Dlaždice, ne řádek: na vodě se do nich klepe palcem a 80 pt je
  // tolik, aby se netrefil vedle.
  trest: { flex: 1, minHeight: 80, borderWidth: 1, borderRadius: 14, padding: 12, justifyContent: 'center' },
  trestCislo: { fontSize: 20, fontWeight: '800' },
  trestPopis: { fontSize: 11, marginTop: 3, lineHeight: 15 },
  panel: { borderRadius: 14, padding: 16, marginBottom: 16 },

  // Volby sedí hned pod panelem — proto se záporným okrajem vracejí
  // zpátky k němu a odstup drží až pod sebou.
  volby: { flexDirection: 'row', gap: 8, marginTop: -8, marginBottom: 16 },
  cil: { borderWidth: 2, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 14, alignItems: 'center', marginTop: -8, marginBottom: 16 },
  // `cil` je odsazený pod panel startu; pod dlaždicemi by je překryl.
  podDlazdicemi: { marginTop: 10, marginBottom: 0 },
  // Na střed i na dvou řádcích: „Trať — pokyn lodím, změna úseku, značka
  // chybí" se na jeden nevejde a lepila se na levý okraj.
  cilText: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  radekPodPanelem: { fontSize: 13, fontWeight: '600', marginTop: -8, marginBottom: 12, lineHeight: 18 },

  // Přepínač hlasu je řádek, ne tlačítko: mačká se jednou za den, kdežto
  // volby pod ním rozhodují o startu a musí být větší terč.
  // <b>Popisek a knoflík u sebe uprostřed</b> (Filip, 8. 11. 2026:
  // *„ten nový přepínač vycentruj"*). Roztažené po krajích se na šířku
  // telefonu rozešly tak, že spolu přestaly vypadat jako jedna věc.
  hlas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
    marginTop: -8,
    marginBottom: 12,
  },
  hlasText: { fontSize: 15, fontWeight: '700' },
  volba: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    // Podlaha 44 pt: samotná výplň dává s patnáctibodovým písmem 42 a
    // `kontrola-dotyku.py` to od 18. 11. 2026 vidí — dřív každému řádku
    // připisovala paušálních 20 pt, takže terč vyšel přesně na mez.
    minHeight: 44,
    justifyContent: 'center',
  },
  volbaHlavni: { borderColor: 'transparent' },
  polohy: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 10 },
  tecka: { width: 7, height: 7, borderRadius: 4 },
  // Zkratky odkladu: tři vedle sebe, každá přes mez terče.
  zkratky: { flexDirection: 'row', gap: 8 },
  zkratka: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  volbaText: { fontWeight: '700', fontSize: 15 },

  stin: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: { borderRadius: 14, padding: 20, gap: 12 },
  dialogNadpis: { fontSize: 18, fontWeight: '800' },
  dialogVeta: { fontSize: 15, lineHeight: 21 },
  dialogTlacitka: { flexDirection: 'row', gap: 8, marginTop: 4 },
  jede: { borderWidth: 2, flexDirection: 'row', alignItems: 'center', gap: 12 },
  hlava: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  radek: { fontSize: 14, fontWeight: '600' },
  vetaVelka: { fontSize: 19, fontWeight: '700', marginTop: 3, lineHeight: 24 },
  casRadek: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 2 },
  // `fontVariant` drží číslice stejně široké, aby odpočet neposkakoval.
  casVelky: { fontSize: 60, fontWeight: '700', lineHeight: 64, fontVariant: ['tabular-nums'] },
  casStredni: { fontSize: 32, fontWeight: '700', fontVariant: ['tabular-nums'] },
  doStartu: { fontSize: 15 },
  // Tlumená varianta se dělá průhledností, ne druhou barvou: jinak by
  // k výběru písma podle výplně musel existovat i výběr jeho zeslabení.
  tlumeneNaVyplni: { opacity: 0.85 },
  useky: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, marginTop: 12 },
  // Barvu žlábku dosazuje komponenta: bílá napevno byla na jantarovém
  // panelu v tmavé sadě k nerozeznání od plochy.
  zlab: { height: 7, borderRadius: 3, overflow: 'hidden' },

  // <b>Poslední minuta se pozná tvarem, ne barvou.</b> Filip chtěl na ní
  // červenou (29. 10. 2026) a lososová, která z toho vyšla, mu neseděla
  // — *„lososová nic moc ale tepání je fajn."* Měřeno na jantarovém
  // panelu `#8a5000`: žádná červená se nedostane nad 2.33:1, a grafický
  // prvek chce podle WCAG 3:1. Místo odstínu, který nejde, proto roste
  // výška — a hraje to s tím, co se povedlo: tep si taky všimne oko
  // koutkem, když se rozhodčí dívá na vodu.
  zlabMinuta: { height: 14, borderRadius: 5 },
  popisekUseku: { fontSize: 12, marginTop: 3 },
  popisekBezi: { fontWeight: '700' },
  popisekTlumeny: { opacity: 0.6 },
  spustit: { marginTop: 14, minHeight: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  spustitObsah: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  spustitText: { fontSize: 17, fontWeight: '700' },
  pripominka: { fontSize: 12, marginTop: 8, lineHeight: 16 },
  // Věty, které se čtou na slunci: v barvě textu a aspoň patnáct bodů.
  vetaPodTlacitkem: { fontSize: 15, marginTop: 8, lineHeight: 20 },
  doPristavu: { marginTop: 24 },
  oddeleni: { borderTopWidth: StyleSheet.hairlineWidth, marginBottom: 16 },
  konecPodtitul: { fontSize: 20, fontWeight: '600', marginTop: 6, lineHeight: 26 },

  // Okno na čas startu (K6). Zástěna je tmavá, ne jen průhledná: na vodě
  // je displej v protisvětle a slabý závoj nerozdělí okno od panelu.
  zastena: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  okno: { borderRadius: 14, borderWidth: 1, padding: 18 },
  // Velké číslice: zadává se to v rukavicích a na houpající se lodi.
  poleCasuText: { fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'], textAlign: 'center' },
  volbaVedleSebe: { flex: 1 },
  // <b>Obal, ne text.</b> Od 8. 11. 2026 je to klepací pole, které
  // otevírá kolečko; číslice kreslí `poleCasuText` uvnitř. Výška je nad
  // mezí terče se slušnou rezervou — mačká se to na vodě.
  poleCasu: {
    marginTop: 12,
    minHeight: 64,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  oknoTlacitko: {
    flex: 1,
    minHeight: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
