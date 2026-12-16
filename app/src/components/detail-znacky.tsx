import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  AccessibilityInfo,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Barvy } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  nactiBojeSpravy,
  nactiKlonyNaStareBoji,
  prepojKlony,
  type PrvekSpravy,
  type TratNaStareBoji,
} from '@/lib/api';
import { popisTrati, tlacitkoPrevzeti, vetaNabidky } from '@/lib/stavba/klony';
import { naMapuZeSpravy, NAZVY_TYPU } from '@/lib/mapka-trati';
import { MapkaTrati } from '@/components/mapka-trati';
import {
  odstranovanePrvky,
  posliUkony,
  zaradOdstraneni,
  zaradFotku,
  zaradPoradi,
  zaradPresun,
  zaradVymenu,
  zaradZnaceni,
  zaradZnovu,
} from '@/lib/stavba/ukony';
import {
  jmenoDruhu,
  moznostiVymeny,
  precislovani,
  smeryVymeny,
  srovnaniPoOdstraneni,
  vetaVymeny,
  vstupVymeny,
  type MoznostVymeny,
} from '@/lib/stavba/vymena';
import { NahledPrvku } from '@/components/nahled-prvku';
import { ulozFotku } from '@/lib/stavba/fotka';
import { procNejdeFotka } from '@/lib/prilohy-pravidla';
import { velikostSouboru } from '@/lib/prilohy-protestu';
import { akceDetailu, bojeKSebrani, popisOdstraneni } from '@/lib/detail-prvku';
import { barvaNaVyplni, pismoNaVyplni } from '@/lib/kontrast';
import { popisekBoku } from '@/lib/radka-trati';
import type { ZnackaNaOse } from '@/lib/radka-trati';
import { MapkaVyber } from '@/components/mapka-vyber';
import { BARVY, NAZVY_BAREV, NAZVY_TVARU, SiluetaZnacky } from '@/components/znak-boje';
import { znakPodleVyhlasky } from '@/lib/znak-vyhlaska';
import {
  azimut,
  NABIDKA,
  NAZVY_SMERU,
  typStavbyProPrvek,
  VOLBY,
  vzdalenostM,
} from '@/lib/stavba-prvku';
import type { Bod } from '@/lib/mapa';
import type { Fix, Posudek } from '@/lib/stavba/poloha';

/** Jak dlouho po přepnutí mapky se neberou PÍPNI ani Z mapy (dvojklep). */
const KLID_PO_MAPE_MS = 500;

/**
 * Detail značky: <b>fakta nahoře, akce pod nimi podle četnosti,
 * nevratné dole</b> (rozhodnutí 7 druhého konzilia, 21. 11. 2026).
 *
 * <para>
 * <b>Fakta jsou nahoře z jediného důvodu: nemačkají se, předčítají.</b>
 * Když se rozhodčí na vysílačce zeptá na azimut, čte se to vestoje
 * v houpající se lodi — a rolovat se k tomu nesmí.
 * </para>
 *
 * <para>
 * <b>Hlavní akcí je přesun, protože měří.</b> Dole stojí jedno velké
 * `PŘEMÍSTIT` se jménem značky a teprve klepnutí rozbalí *Pípnout tady*
 * a *Vybrat z mapy* (TR3b, 14. 12. 2026): Pípni a Z mapy se jako přesun
 * nečetly. Potvrzení u něj
 * není — přesun není nevratný, starý záznam zůstává platný pro dobu,
 * kdy platil.
 * </para>
 *
 * <para>
 * <b>Třetinu vedle má Z mapy</b> (28. 11. 2026): přesun pro toho, kdo
 * staví doma nebo v cizině a pípnout nemůže. Bez polohy je PÍPNI
 * zešedlé, ne pryč — na rozdíl od fotek níž ten úkon existuje, jen teď
 * nejde, stejně jako Pípnout na hlavní obrazovce. A terče nesmějí měnit
 * místo, viz `akcePruhu`.
 * </para>
 *
 * <para>
 * <b>Fotku přidá i appka</b> (TR6, 14. 12. 2026): *Vybrat z galerie*
 * nad *Vyfotit*, jde frontou úkonů jako přesun. Dřív tu stálo, že by
 * `expo-image-picker` posunul otisk; to přestalo platit 26. 11. 2026,
 * kdy přišel do appky s přílohami protestu.
 * </para>
 *
 * <para>
 * <b>Co tu schválně není.</b> Barvu a tvar nejde změnit na místě — API má
 * jen pípnutí, a to by kvůli kosmetice vyrobilo nový záznam měření. Chybí
 * tedy, ne zešedivělé: zešedivělé tlačítko slibuje úkon, který neexistuje.
 * </para>
 */
export function DetailZnacky({
  znacka,
  prvky,
  serie,
  zavod,
  fix,
  posudek,
  zamcena,
  jePomocnik,
  onZavri,
  onZmena,
  konce = [],
  onPrepni,
  trat,
  onOdemkni,
}: {
  /**
   * Odemčení přijaté trati na přestavbu (TR3a). Chybí, když to ten, kdo
   * se dívá, nesmí. Vrací větu chyby, nebo null.
   */
  onOdemkni?: () => Promise<string | null>;
  znacka: ZnackaNaOse;
  /**
   * Oba konce dvojice zleva doprava, když je bóje koncem startu, cíle
   * nebo brány. Seznam má na dvojici jednu řádku, takže druhý konec je
   * dosažitelný jen odsud (Filip, video 4. 12. 2026: *„nemám možnost
   * ovlivnit vůbec ten levej prvek"*).
   */
  konce?: ZnackaNaOse[];
  onPrepni?: (z: ZnackaNaOse) => void;
  /**
   * Trať, na které se staví. Přesun bóje přepojí prvky jen v ní, klony
   * ostatních rozjížděk zůstanou (Filip, 11. 12. 2026).
   */
  trat?: number;
  /** Celá trať: přerovnání potřebuje souseda, ne jen tenhle prvek. */
  prvky: PrvekSpravy[];
  serie: string;
  zavod: string;
  fix: Fix | null;
  posudek: Posudek;
  zamcena: boolean;
  jePomocnik: boolean;
  onZavri: () => void;
  /** Zavolá se po každém zápisu — obrazovka si načte trať znovu. */
  onZmena: () => void | Promise<void>;
}) {
  const t = useTheme();
  const s = styly(t);
  // Modal si bezpečnou zónu nebere sám — bez tohohle leží odkaz zpátky
  // pod hodinami ve stavovém řádku (viděno v simulátoru 21. 11. 2026).
  const okraje = useSafeAreaInsets();

  // <b>Kde bóje stojí a jak vypadá</b> (Filip, video 4. 12. 2026: *„číslo
  // mi jako člověku nic moc neřekne… kdybych to tady viděl v náhledu
  // v mapě, případně fotky"*). Mapka je z prvků, které detail už má;
  // fotky má teprve výpis bójí, takže se načtou zvlášť a bez signálu
  // prostě chybí.
  const naMape = useMemo(() => naMapuZeSpravy(prvky), [prvky]);
  const [fotky, setFotky] = useState<{ nahled: string; velky: string; popis?: string | null }[]>([]);
  // Fotky pořízené tady, dokud je server nevydá: náhled z disku telefonu,
  // ať je fotka v pásu hned, i bez signálu.
  const [nove, setNove] = useState<{ nahled: string; velky: string; popis?: string | null }[]>([]);
  useEffect(() => {
    if (znacka.boje.fotek === 0) {
      setFotky([]);
      return;
    }
    let plati = true;
    nactiBojeSpravy(serie, zavod)
      .then((boje) => {
        if (!plati) return;
        setFotky(boje?.find((b) => b.id === znacka.boje.id)?.fotky ?? []);
        // Server už fotky vydává, náhledy z disku by je zdvojily.
        setNove([]);
      })
      .catch(() => undefined);
    return () => {
      plati = false;
    };
  }, [serie, zavod, znacka.boje.id, znacka.boje.fotek]);

  const [pracuje, setPracuje] = useState(false);
  const [chyba, setChyba] = useState<string | null>(null);
  /**
   * Nabídka po přesunu (Filip, 11. 12. 2026): nejeté rozjížďky, jejichž
   * klon trati stojí na staré poloze. Vybrané jsou všechny — v praxi je
   * stavitel převezme skoro vždycky, odškrtnout jde jednotlivě.
   */
  const [nabidka, setNabidka] = useState<{
    stara: number;
    trate: TratNaStareBoji[];
    vybrane: Set<number>;
  } | null>(null);
  // Odstranění má dvě fáze: první klepnutí jen řekne, co se stane. Drží
  // id průjezdu, o kterém je řeč (značka jich může mít víc).
  const [mazeSe, setMazeSe] = useState<number | null>(null);
  // Odemčení přijaté trati taky (TR3a), stejně jako na kartě přijetí.
  const [odemyka, setOdemyka] = useState(false);
  /**
   * <b>Přemístit rozbalí volbu</b> (TR3b, 14. 12. 2026). Pípni a Z mapy
   * Filip s Milošem nečetli jako přesun; sloveso na tlačítku říká, co se
   * stane. Rozbalení spustí klid jako přepnutí mapky: Pípnout tady leží
   * pod prstem, který právě klepl na Přemístit.
   */
  const [premistuje, setPremistuje] = useState(false);
  // Výměna druhu: nabídka se rozbalí až na požádání a vybraná dlaždice
  // ještě jednou řekne, co se stane (u brány na jednu bóji vypadne konec).
  const [vymenuje, setVymenuje] = useState(false);
  const [vybrana, setVybrana] = useState<MoznostVymeny | null>(null);
  // Barva a tvar se mění jednou za ráno, z jedné krabice bójí — proto
  // jsou schované, dokud o ně někdo nepožádá.
  const [prebarvuje, setPrebarvuje] = useState(false);
  // Přesun z mapy: mapka se položí přes detail, ne jako další Modal nad
  // Modalem. Detail pod ní zůstane, jak byl, i s tím, kam byl odrolovaný.
  const [zMapy, setZMapy] = useState(false);
  // Kam se mapa naposledy posunula: omylem zavřená (tah od kraje je na
  // Androidu s gesty systémové Zpět) se otevře tam, kde byla.
  const [stredMapy, setStredMapy] = useState<Bod | null>(null);
  /**
   * <b>Klid po přepnutí mapky</b> (nezávislá kontrola, 28. 11. 2026).
   * Překryv mizí bez animace a jeho „Zpět" leží přesně nad PÍPNI: druhé
   * klepnutí dvojklepu z houpnutí lodi by přesunulo značku na loď, bez
   * potvrzení. Do té doby se PÍPNI ani Z mapy neberou.
   */
  const klidDo = useRef(0);
  const prepniMapu = (otevrit: boolean) => {
    klidDo.current = Date.now() + KLID_PO_MAPE_MS;
    setZMapy(otevrit);
  };
  const vKlidu = () => Date.now() < klidDo.current;
  /**
   * <b>Potvrzení dojede do obrazu samo</b> (Filip, 15. 12. 2026): rozbalí se
   * na konci detailu a tlačítka z něj zůstávala pod hranou. Klid jako
   * u mapky — obsah se pod prstem pohne a dvojklep z houpnutí lodi nesmí
   * trefit „Ano".
   */
  const rolovani = useRef<ScrollView>(null);
  const dojet = useRef(false);
  const ukazPotvrzeni = (otevri: () => void) => {
    klidDo.current = Date.now() + KLID_PO_MAPE_MS;
    dojet.current = true;
    otevri();
  };
  const rozbalPremisteni = () => {
    if (vKlidu()) return;
    klidDo.current = Date.now() + KLID_PO_MAPE_MS;
    setPremistuje(true);
  };
  // Čtečka obrazovky: po otevření na nadpis mapky, po zavření zpátky na
  // tlačítko, které ji otevřelo. Při prvním vykreslení nic — detail má
  // začít nahoře.
  const nadpisMapy = useRef<Text>(null);
  const tlacitkoMapy = useRef<View>(null);
  const prvni = useRef(true);
  useEffect(() => {
    if (prvni.current) {
      prvni.current = false;
      return;
    }
    const cil = zMapy ? nadpisMapy.current : tlacitkoMapy.current;
    if (cil) AccessibilityInfo.sendAccessibilityEvent(cil, 'focus');
  }, [zMapy]);

  const akce = akceDetailu({
    naServeru: znacka.prvky.every((p) => p.id !== undefined),
    zamceno: zamcena,
    opakuje: znacka.prujezdu > 1,
    jePomocnik,
    smiOdemknout: onOdemkni !== undefined,
  });

  // Prvek, na který akce míří. U značky s opakováním je jich víc, takže
  // se u ní výměna nenabízí a odstranění má každý průjezd svoje.
  const prvek = znacka.prvky.length === 1 ? znacka.prvky[0] : null;
  // Výměna potřebuje celý prvek (oba konce, pořadí, směr), ne jen řádku osy.
  const plny = prvek?.id ? (prvky.find((p) => p.id === prvek.id) ?? null) : null;

  /**
   * Zařadí úkon do fronty a hned ho zkusí poslat.
   *
   * <para>
   * <b>Bez signálu se nic neztratí.</b> Do 22. 11. 2026 tudy šlo volání
   * API napřímo, takže na vodě spadlo a stavitel dostal „nepovedlo se
   * to" — jenže signál se mu nevrátí tím, že to zkusí potřetí. Úkon se
   * teď zapíše na disk a odejde, až bude kam.
   * </para>
   *
   * <para>
   * <b>Rozdíl mezi vadou a okolností nese obrazovku.</b> Když server
   * úkon odmítne větou pravidla, detail zůstane otevřený i s tou větou:
   * rozhodnout musí člověk. Když chybí signál, je úkon zapsaný a není na
   * co čekat — zavře se stejně jako při úspěchu a čeká se ve frontě.
   * </para>
   *
   * <b>Zavírá se jen u toho, co detail vyčerpá.</b> Barvu a tvar člověk
   * mění jedním dechem; zavřít mu obrazovku po prvním klepnutí by
   * znamenalo otevřít ji znovu kvůli druhému.
   */
  /** Vrací, jak to dopadlo: odesláno, čeká na signál, nebo nic (chyba). */
  const udelej = async (
    zarad: () => void,
    zavri = true,
  ): Promise<'odeslano' | 'ceka' | null> => {
    if (pracuje) return null;
    setPracuje(true);
    setChyba(null);
    try {
      zarad();
      const v = await posliUkony();
      const odmitnuty = v.stoji.find((x) => x.odmitnuto);
      if (odmitnuty) {
        setChyba(odmitnuty.proc);
        return null;
      }
      await onZmena();
      if (zavri) onZavri();
      return v.stoji.length > 0 ? 'ceka' : 'odeslano';
    } catch (e) {
      setChyba(e instanceof Error ? e.message : 'Nepovedlo se to. Zkus to znovu.');
      return null;
    } finally {
      setPracuje(false);
    }
  };

  /**
   * Fotka k bóji (TR6). Volby jako u příloh protestu; soubor se zkopíruje
   * k appce a odejde frontou, takže bez signálu počká. Detail se nezavírá.
   */
  const pridejFotku = async (zFotaku: boolean) => {
    setChyba(null);
    if (zFotaku) {
      const p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) return setChyba('Bez povolení foťáku to nejde. Povol ho v Nastavení.');
    }
    const volby: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      quality: 0.8,
      // JPEG místo HEIC: server přepočítává do WebP a HEIC nečte.
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    };
    const v = zFotaku ? await ImagePicker.launchCameraAsync(volby) : await ImagePicker.launchImageLibraryAsync(volby);
    const a = v.canceled ? null : v.assets[0];
    if (!a) return;
    const proc = procNejdeFotka(a.fileSize ?? velikostSouboru(a.uri));
    if (proc) return setChyba(proc);
    let soubor: string;
    try {
      soubor = ulozFotku(a.uri);
    } catch {
      return setChyba('Fotku se nepovedlo uložit do telefonu. Zkus to znovu.');
    }
    setNove((n) => [...n, { nahled: soubor, velky: soubor }]);
    const jak = await udelej(
      () => zaradFotku({ serie, zavod }, znacka.boje.id, znacka.boje.nazev, soubor, a.mimeType ?? 'image/jpeg'),
      false,
    );
    if (jak === 'ceka') setChyba('Bez signálu — fotka se pošle, až bude.');
  };

  /**
   * Po přesunu: zeptat se na klony nejetých rozjížděk, nebo zavřít jako
   * dřív. <b>Bez signálu se neptá</b> — přesun leží ve frontě a klony
   * zůstanou, jak byly; to je výchozí chování.
   */
  const poPresunu = async (jak: 'odeslano' | 'ceka' | null) => {
    if (jak === null) return;
    if (jak === 'odeslano') {
      const k = await nactiKlonyNaStareBoji(serie, zavod, znacka.boje.id).catch(() => null);
      if (k?.novaId != null && k.trate.length > 0) {
        setNabidka({
          stara: znacka.boje.id,
          trate: k.trate,
          vybrane: new Set(k.trate.map((x) => x.tratId)),
        });
        return;
      }
    }
    onZavri();
  };

  const prevezmi = async () => {
    if (!nabidka || pracuje) return;
    setPracuje(true);
    setChyba(null);
    try {
      await prepojKlony(serie, zavod, nabidka.stara, [...nabidka.vybrane]);
      await onZmena();
      onZavri();
    } catch (e) {
      setChyba(e instanceof Error ? e.message : 'Přesunout i tam se nepovedlo. Zkus to znovu.');
    } finally {
      setPracuje(false);
    }
  };

  const presun = () => {
    if (vKlidu()) return;
    void udelej(() => {
      if (!fix) throw new Error('Bez polohy se přesunout nedá.');
      // Jméno, barva, tvar i značení si přenastavená bóje přebírá po té
      // staré — je to tentýž kus plastu, jen jinde. Pořadí nechává
      // server: `poradi: 0` znamená „po té staré".
      //
      // <b>Čas stisku jde s sebou</b>: bez signálu úkon poleží a serverový
      // čas zápisu by byl čas, kdy telefon chytil síť.
      zaradPresun({ serie, zavod }, znacka.boje.nazev, {
        nazev: znacka.boje.nazev,
        poradi: 0,
        sirka: fix.sirka,
        delka: fix.delka,
        presnostM: fix.presnostM ?? null,
        nahrazujeId: znacka.boje.id,
        tratId: trat ?? null,
        zdroj: 'Telefon',
        postavenaV: new Date().toISOString(),
      });
    }, false).then(poPresunu);
  };

  /**
   * Přesun na bod z mapy (nezávislá kontrola, 28. 11. 2026). Kdo staví
   * doma nebo v zahraničí, pípnout nemůže — a značku vzatou vedle by
   * jinak neopravil: pomocník ji nesmí smazat ani přerovnat a zbyla by
   * mu jen druhá značka vedle té špatné. Přesnost bod z mapy nemá
   * a server ji u zdroje `Mapa` ani nepřijme.
   */
  const presunZMapy = (bod: Bod) => {
    prepniMapu(false);
    void udelej(() => {
      zaradPresun({ serie, zavod }, znacka.boje.nazev, {
        nazev: znacka.boje.nazev,
        poradi: 0,
        sirka: bod.sirka,
        delka: bod.delka,
        presnostM: null,
        nahrazujeId: znacka.boje.id,
        tratId: trat ?? null,
        zdroj: 'Mapa',
        postavenaV: new Date().toISOString(),
      });
    }, false).then(poPresunu);
  };

  return (
    <Modal
      visible
      transparent={false}
      animationType="slide"
      // Zpět z mapy vede do detailu, ne rovnou na trať.
      onRequestClose={zMapy ? () => prepniMapu(false) : onZavri}>
      <View style={[s.obal, { backgroundColor: t.pozadi }]}>
        <ScrollView
          ref={rolovani}
          onContentSizeChange={() => {
            if (!dojet.current) return;
            dojet.current = false;
            rolovani.current?.scrollToEnd({ animated: true });
          }}
          // Pod mapkou detail čtečka obrazovky nečte.
          importantForAccessibility={zMapy ? 'no-hide-descendants' : 'auto'}
          accessibilityElementsHidden={zMapy}
          contentContainerStyle={[s.obsah, { paddingTop: okraje.top + 10 }]}>
          {/* <b>Velký terč</b> (Filip, video 4. 12. 2026: *„škoda, že to je
              takovýhle malinký tlačítko ten návrat"*). Na šířku i na výšku
              víc než 44, s orámováním, ať je vidět, kam klepnout. */}
          <Pressable
            onPress={onZavri}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Zpět na trať"
            style={({ pressed }) => [
              s.zpet,
              { borderColor: t.linka, opacity: pressed ? 0.6 : 1 },
            ]}>
            <Text style={[s.zpetText, { color: t.voda }]}>‹ Zpět na trať</Text>
          </Pressable>

          {/* <b>Bez `2×` u jména</b> (Filip, 26. 11. 2026). Kolikrát se
              po té značce jede, je vidět ze seznamu průjezdů hned pod
              tím — a ten to navíc říká i s tím, čím se který liší. */}
          <Text style={[s.jmeno, { color: t.text }]}>{znacka.boje.nazev}</Text>
          {/* Který konec čáry to je, z pohledu lodi, která jí projíždí
              (Filip, video 4. 12. 2026). Jméno konce se nemění — J4. */}
          {popisekBoku(znacka) ? (
            <Text style={[s.bok, { color: t.voda }]}>{popisekBoku(znacka)}</Text>
          ) : null}

          {konce.length === 2 && onPrepni ? (
            <View style={s.konce} accessibilityRole="tablist">
              {konce.map((k) => {
                const tento = k.boje.id === znacka.boje.id;
                return (
                  <Pressable
                    key={k.boje.id}
                    onPress={() => !tento && onPrepni(k)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: tento }}
                    accessibilityLabel={`${popisekBoku(k) ?? 'konec'}: ${k.boje.nazev}`}
                    style={({ pressed }) => [
                      s.konec,
                      {
                        borderColor: tento ? t.voda : t.linka,
                        backgroundColor: tento ? t.papir : 'transparent',
                        opacity: pressed ? 0.6 : 1,
                      },
                    ]}>
                    {/* Jen bok prvního prvku: start a cíl na týchž bójích
                        by jinak popisek uřízly. Celý stojí nad přepínačem. */}
                    <Text style={[s.konecBok, { color: tento ? t.voda : t.tlumeny }]} numberOfLines={1}>
                      {popisekBoku(k)?.split(' · ')[0] ?? 'konec'}
                    </Text>
                    <Text style={[s.konecJmeno, { color: t.text }]} numberOfLines={1}>
                      {k.boje.nazev}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {/* Průjezdy po jednom a celé: tahle řádka se porovnává
              s textem plachetní směrnice. */}
          {znacka.predpisy.map((p, i) => (
            <Text key={i} style={[s.radek, { color: t.tlumeny }]}>
              {znacka.predpisy.length > 1 ? `${i + 1}. průjezd · ` : ''}
              {p}
            </Text>
          ))}

          <View style={s.mapka}>
            <MapkaTrati prvky={naMape} soustredit={znacka.boje.id} nejniz={210} />
          </View>

          {fotky.length + nove.length > 0 ? (
            <ScrollView horizontal style={s.fotky} contentContainerStyle={{ gap: 8 }}>
              {[...fotky, ...nove].map((f) => (
                <Image
                  key={f.nahled}
                  source={{ uri: f.nahled }}
                  accessibilityLabel={f.popis ?? `Fotka bóje ${znacka.boje.nazev}`}
                  style={[s.fotka, { borderColor: t.linka }]}
                />
              ))}
            </ScrollView>
          ) : null}

          {/* Souřadnice zůstávají, ale malé: ke stavbě je mapka, čísla
              poslouží, až se bude poloha někomu posílat. */}
          <Text style={[s.radek, { color: t.tlumeny }]} selectable>
            {znacka.boje.sirka.toFixed(5)}, {znacka.boje.delka.toFixed(5)}
          </Text>
          <Text style={[s.radek, { color: t.tlumeny }]}>
            {znacka.boje.zdroj === 'Mapa' ? 'odečteno z mapy' : 'změřeno telefonem'}
            {' · '}
            {znacka.boje.fotek + nove.length === 0
              ? 'bez fotky'
              : `${znacka.boje.fotek + nove.length} ${znacka.boje.fotek + nove.length === 1 ? 'fotka' : 'fotky'}`}
          </Text>

          {/* Azimut číslicemi, protože se čte do vysílačky. Bez fixu se
              nekreslí nic — nepravdivé číslo je horší než žádné.
              Nad tlačítky fotky, ať se k němu neroluje (15. 12. 2026). */}
          {fix ? (
            <Text style={[s.fakt, { color: t.text }]}>
              {Math.round(azimut(fix, znacka.boje)).toString().padStart(3, '0')}° ·{' '}
              {Math.round(vzdalenostM(fix, znacka.boje))} m odsud
            </Text>
          ) : null}

          {/* TR6: fotka přímo ze stavby. Galerie nahoře: na vodě se fotí
              do telefonu a nahrává se až potom (konzilium stavitel-trati-2).
              Pevnou značku z minula podle fotky pozná i ten, kdo ji nestavěl. */}
          {!jePomocnik ? (
            <View style={s.fotoAkce}>
              {([
                ['Vybrat z galerie', false],
                ['Vyfotit', true],
              ] as const).map(([text, zFotaku]) => (
                <Pressable
                  key={text}
                  disabled={pracuje}
                  onPress={() => void pridejFotku(zFotaku)}
                  accessibilityRole="button"
                  accessibilityLabel={`${text} — fotka bóje ${znacka.boje.nazev}`}
                  style={({ pressed }) => [
                    s.obrysovy,
                    { borderColor: t.linka, opacity: pracuje ? 0.5 : pressed ? 0.6 : 1 },
                  ]}>
                  <Text style={[s.obrysovyText, { color: t.text }]}>{text}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {chyba ? <Text style={[s.chyba, { color: t.stavZruseny }]}>{chyba}</Text> : null}

          {/* <b>Přijatá trať řekne, proč tu nic není</b> (TR3a, 14. 12.
              2026). Dřív detail nenabídl nic a stavitel nevěděl proč.
              Odemčení je totéž jako na kartě přijetí, i se slovy. */}
          {zamcena ? (
            <View style={s.mazani}>
              <Text style={[s.radek, { color: t.tlumeny }]}>
                Trať je přijatá, proto se značka nemění.
                {akce.includes('odemknout')
                  ? ' Na změnu ji odemkni; dokud ji znovu nepřijmeš, posádky vidí tu přijatou.'
                  : ''}
              </Text>
              {akce.includes('odemknout') && onOdemkni ? (
                odemyka ? (
                  <>
                    <Text style={[s.radek, { color: t.tlumeny }]}>
                      Veřejně se tím řekne, že se trať přestavuje. Podle odjeté se už jelo, takže
                      se nepřepíše — vznikne nová a stará zůstane přijatá.
                    </Text>
                    <View style={s.poradi}>
                      <Pressable
                        onPress={() => setOdemyka(false)}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          s.sipka,
                          { borderColor: t.linka, opacity: pressed ? 0.6 : 1 },
                        ]}>
                        <Text style={[s.obrysovyText, { color: t.text }]}>Nechat zamčené</Text>
                      </Pressable>
                      <Pressable
                        disabled={pracuje}
                        onPress={async () => {
                          if (vKlidu()) return;
                          setPracuje(true);
                          setChyba(null);
                          const proc = await onOdemkni();
                          setPracuje(false);
                          if (proc) setChyba(proc);
                          else setOdemyka(false);
                        }}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          s.sipka,
                          { borderColor: t.vystraha, opacity: pressed ? 0.6 : 1 },
                        ]}>
                        <Text style={[s.obrysovyText, { color: t.vystraha }]}>Ano, odemkni</Text>
                      </Pressable>
                    </View>
                  </>
                ) : (
                  <Pressable
                    onPress={() => ukazPotvrzeni(() => setOdemyka(true))}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      s.obrysovy,
                      { borderColor: t.linka, opacity: pressed ? 0.6 : 1 },
                    ]}>
                    <Text style={[s.obrysovyText, { color: t.tlumeny }]}>
                      Odemknout na přestavbu…
                    </Text>
                  </Pressable>
                )
              ) : null}
            </View>
          ) : null}

          {/* <b>Barva a tvar: jednou za ráno, z jedné krabice bójí</b>
              (rozhodnutí 11). Vzorky jsou dvě řady po čtyřech, 56 × 56,
              a osmé pole je *neuvedeno*, protože `Barva` je nepovinná
              schválně — ne každá bójka se zapisuje barevně.

              Přepíše se jen značení. Měření zůstává: tohle je vlastnost
              toho kusu plastu, ne záznamu o jeho poloze. */}
          {akce.includes('barva-a-tvar') ? (
            prebarvuje ? (
              <View style={s.prebarveni}>
                <Text style={[s.radek, { color: t.tlumeny }]}>Barva</Text>
                <View style={s.vzorky}>
                  {([...Object.keys(BARVY), null] as (keyof typeof BARVY | null)[]).map(
                    (b) => (
                      <Pressable
                        key={b ?? 'nic'}
                        disabled={pracuje}
                        onPress={() =>
                          udelej(
                            () =>
                              zaradZnaceni({ serie, zavod }, znacka.boje.id, znacka.boje.nazev, {
                                barva: b,
                                tvar: znacka.boje.tvar,
                                znaceni: znacka.boje.znaceni,
                              }),
                            false,
                          )
                        }
                        accessibilityRole="button"
                        accessibilityLabel={b ? NAZVY_BAREV[b] : 'neuvedeno'}
                        style={({ pressed }) => [
                          s.vzorek,
                          {
                            backgroundColor: b ? BARVY[b] : 'transparent',
                            // Lem dopočítaný z výplně — bílá bójka by se
                            // na papíře jinak ztratila.
                            borderColor:
                              b === znacka.boje.barva
                                ? t.voda
                                : barvaNaVyplni(t, b ? BARVY[b] : t.papir, t.tlumeny),
                            borderWidth: b === znacka.boje.barva ? 3 : 1,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}>
                        {b ? null : (
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            style={{ color: t.tlumeny, fontSize: 11, paddingHorizontal: 4 }}>
                            neuvedeno
                          </Text>
                        )}
                      </Pressable>
                    ),
                  )}
                </View>

                <Text style={[s.radek, { color: t.tlumeny }]}>Tvar</Text>
                <View style={s.tvary}>
                  {([...Object.keys(NAZVY_TVARU), null] as (keyof typeof NAZVY_TVARU | null)[]).map(
                    (tv) => (
                      <Pressable
                        key={tv ?? 'nic'}
                        disabled={pracuje}
                        onPress={() =>
                          udelej(
                            () =>
                              zaradZnaceni({ serie, zavod }, znacka.boje.id, znacka.boje.nazev, {
                                barva: znacka.boje.barva,
                                tvar: tv,
                                znaceni: znacka.boje.znaceni,
                              }),
                            false,
                          )
                        }
                        style={({ pressed }) => [
                          s.tvarChip,
                          {
                            borderColor: tv === znacka.boje.tvar ? t.voda : t.linka,
                            opacity: pressed ? 0.6 : 1,
                          },
                        ]}>
                        <Text style={{ color: t.text, fontSize: 13 }}>
                          {tv ? NAZVY_TVARU[tv] : 'neuvedeno'}
                        </Text>
                      </Pressable>
                    ),
                  )}
                </View>
              </View>
            ) : (
              <Pressable
                onPress={() => setPrebarvuje(true)}
                style={({ pressed }) => [
                  s.obrysovy,
                  { borderColor: t.linka, opacity: pressed ? 0.6 : 1 },
                ]}>
                <View style={s.barvaRadek}>
                  <SiluetaZnacky
                    barva={znacka.boje.barva}
                    tvar={znacka.boje.tvar}
                    znaceni={znacka.boje.znaceni}
                    vychoziVypln={t.tlumeny}
                    lem={barvaNaVyplni(t, t.papir, t.tlumeny)}
                  />
                  <Text style={[s.obrysovyText, { color: t.text }]}>
                    {znacka.boje.barva ? NAZVY_BAREV[znacka.boje.barva] : 'barva neuvedena'}
                    {znacka.boje.tvar ? `, ${NAZVY_TVARU[znacka.boje.tvar]}` : ''}
                  </Text>
                </View>

                {/* <b>Co ta kombinace znamená na vodě</b> (doplněno
                    22. 11. 2026 srovnáním s webem, který to říká od
                    začátku). Kdo na Vltavě jezdí, pozná to i bez věty;
                    je to pro toho, kdo bóji zadává a chce si ověřit, že
                    vybral správně. Když vyhláška kombinaci nezná, nestojí
                    tu nic — domýšlet význam je horší než mlčet. */}
                {znakPodleVyhlasky(znacka.boje.barva, znacka.boje.tvar, znacka.boje.znaceni) ? (
                  <Text style={[s.radek, { color: t.tlumeny }]}>
                    Podle vyhlášky:{' '}
                    <Text style={{ color: t.text }}>
                      {znakPodleVyhlasky(znacka.boje.barva, znacka.boje.tvar, znacka.boje.znaceni)}
                    </Text>
                  </Text>
                ) : null}
              </Pressable>
            )
          ) : null}

          {/* <b>Projet znovu</b> (Filip, video 4. 12. 2026: *„chtěl bych
              použít třetí průjezdní bojku znova jako pátou, ale jela by se
              v opačném směru… na webu už máme"*). Jedno klepnutí přidá
              průjezd na konec trati; bóje se nepípá, značení se nevybírá.
              Jen u bóje jednoho prvku — u konce brány či startu by „znovu"
              znamenalo vybírat i ten druhý. */}
          {!zamcena && znacka.prvky.every((p) => p.id !== undefined && !p.b) ? (
            <View style={s.znovu}>
              <Text style={[s.radek, { color: t.tlumeny }]}>
                Projet znovu — přidá se na konec trati, nic se nepípá
              </Text>
              <View style={s.znovuMrizka}>
                {VOLBY.jedna.map((v) => {
                  // Jméno jako na dlaždici „Co stavíš", ať je to jeden slovník.
                  const jmeno = NABIDKA.find((n) => n.volba === v.jmeno)?.jmeno ?? v.jmeno;
                  return (
                  <Pressable
                    key={v.jmeno}
                    disabled={pracuje}
                    accessibilityRole="button"
                    accessibilityLabel={`Projet znovu: ${jmeno}`}
                    onPress={() =>
                      udelej(() =>
                        zaradZnovu({ serie, zavod }, `${znacka.boje.nazev}: ${jmeno}`, {
                          typ: v.typ,
                          poradi: 0,
                          bojeAId: znacka.boje.id,
                          strana: v.strana,
                          poznamka: null,
                        }),
                      )
                    }
                    style={({ pressed }) => [
                      s.znovuVolba,
                      { borderColor: t.linka, opacity: pressed || pracuje ? 0.6 : 1 },
                    ]}>
                    <NahledPrvku typ={typStavbyProPrvek(v.typ)} stopa={v.stopa} vyska={44} />
                    <Text style={[s.znovuText, { color: t.text }]}>{jmeno}</Text>
                  </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* <b>Vyměnit za…</b> (Filip, 11. 12. 2026). Prvek změní druh
              a nechá si místo v trati — bez smazání, mezery v číslech
              a přerovnání. Nad mazáním, protože je vratná; pravidla
              v `lib/stavba/vymena.ts`. */}
          {akce.includes('vymenit') && plny ? (
            vymenuje ? (
              <View style={s.znovu}>
                {vybrana ? (
                  <View>
                    <Text style={[s.radek, { color: t.text }]}>
                      {jmenoDruhu(plny) ?? 'Prvek'} → {vybrana.jmeno}
                    </Text>
                    <Text style={[s.radek, { color: t.tlumeny }]}>
                      {vetaVymeny(plny, vybrana, znacka.boje.id, prvky)}
                    </Text>
                    {(() => {
                      const smery = smeryVymeny(plny, vybrana);
                      const vymen = (smer: Parameters<typeof vstupVymeny>[3]) =>
                        udelej(() => {
                          zaradVymenu(
                            { serie, zavod },
                            plny.id,
                            `${jmenoDruhu(plny) ?? 'prvek'} za ${vybrana.jmeno}`,
                            vstupVymeny(plny, vybrana, znacka.boje.id, smer),
                          );
                          // Čísla ve jménech ostatních značek dorovnat na
                          // pořadí, ať jména navazují (vymena.ts).
                          for (const { prvek: q, vstup } of precislovani(prvky, plny.id))
                            zaradVymenu({ serie, zavod }, q.id, `jména značek ${q.poradi}. prvku`, vstup);
                        });
                      // Směr u výměny na start nebo cíl: pod sebe na plnou
                      // šířku, „na severozápad" se vedle dalších nevejde.
                      if (smery && smery.length > 0)
                        return (
                          <View>
                            <Text style={[s.radek, { color: t.tlumeny, marginTop: 8 }]}>
                              Kterým směrem se linií jede?
                            </Text>
                            {smery.map((sm) => (
                              <Pressable
                                key={sm}
                                disabled={pracuje}
                                accessibilityRole="button"
                                onPress={() => vymen(sm)}
                                style={({ pressed }) => [
                                  s.obrysovy,
                                  { borderColor: t.voda, marginTop: 10, opacity: pressed || pracuje ? 0.6 : 1 },
                                ]}>
                                <Text style={[s.obrysovyText, { color: t.voda }]}>
                                  {NAZVY_SMERU[sm]}
                                </Text>
                              </Pressable>
                            ))}
                            <Pressable
                              accessibilityRole="button"
                              onPress={() => setVybrana(null)}
                              style={({ pressed }) => [s.smazat, { marginTop: 10, opacity: pressed ? 0.6 : 1 }]}>
                              <Text style={[s.smazatText, { color: t.tlumeny }]}>Jiný druh</Text>
                            </Pressable>
                          </View>
                        );
                      return (
                        <View style={s.poradi}>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => setVybrana(null)}
                            style={({ pressed }) => [
                              s.sipka,
                              { borderColor: t.linka, opacity: pressed ? 0.6 : 1 },
                            ]}>
                            <Text style={[s.obrysovyText, { color: t.text }]}>Jiný druh</Text>
                          </Pressable>
                          <Pressable
                            disabled={pracuje}
                            accessibilityRole="button"
                            onPress={() => vymen(null)}
                            style={({ pressed }) => [
                              s.sipka,
                              { borderColor: t.voda, opacity: pressed || pracuje ? 0.6 : 1 },
                            ]}>
                            <Text style={[s.obrysovyText, { color: t.voda }]}>Ano, vyměň</Text>
                          </Pressable>
                        </View>
                      );
                    })()}
                  </View>
                ) : (
                  <View>
                    <Text style={[s.radek, { color: t.tlumeny }]}>
                      Vyměnit za… — místo v trati zůstane, nic se nepípá
                    </Text>
                    <View style={s.znovuMrizka}>
                      {moznostiVymeny(plny).map((d) => (
                        <Pressable
                          key={d.klic}
                          disabled={pracuje}
                          accessibilityRole="button"
                          accessibilityLabel={`Vyměnit za ${d.jmeno}`}
                          onPress={() => setVybrana(d)}
                          style={({ pressed }) => [
                            s.znovuVolba,
                            { borderColor: t.linka, opacity: pressed || pracuje ? 0.6 : 1 },
                          ]}>
                          <NahledPrvku typ={d.typ} stopa={d.volba.stopa} vyska={44} />
                          <Text style={[s.znovuText, { color: t.text }]}>{d.jmeno}</Text>
                        </Pressable>
                      ))}
                    </View>
                    {plny.b ? null : (
                      <Text style={[s.radek, { color: t.tlumeny, marginTop: 8 }]}>
                        Start, cíl, brána a odskok mají dva konce a druhý se musí pípnout —
                        na ně prvek smaž a postav znovu.
                      </Text>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setVymenuje(false)}
                      style={({ pressed }) => [s.smazat, { opacity: pressed ? 0.6 : 1 }]}>
                      <Text style={[s.smazatText, { color: t.tlumeny }]}>Nechat, jak je</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => setVymenuje(true)}
                style={({ pressed }) => [s.smazat, { opacity: pressed ? 0.6 : 1 }]}>
                <Text style={[s.smazatText, { color: t.text }]}>Vyměnit za jiný druh…</Text>
              </Pressable>
            )
          ) : null}

          {/* <b>Nejnevratnější věc na obrazovce, tedy dole a nejslabším
              tvarem.</b> Dvě fáze, a věta musí říct, že měření zůstává:
              bez toho si člověk myslí, že maže polohu, a sáhne místo toho
              po přesunu — tedy po tom jediném úkonu, který historii trati
              doopravdy přepíše. */}
          {akce.includes('odstranit')
            ? znacka.prvky.map((q) => {
                const id = q.id;
                const cely = prvky.find((x) => x.id === id);
                if (id === undefined || !cely) return null;
                const popis = popisOdstraneni(
                  {
                    typ: cely.typ,
                    poradi: cely.poradi,
                    jmeno: cely.b ? (NAZVY_TYPU[cely.typ] ?? cely.typ) : cely.a.nazev,
                  },
                  znacka.prvky.length,
                );
                if (mazeSe !== id)
                  return (
                    <Pressable
                      key={id}
                      accessibilityRole="button"
                      onPress={() => ukazPotvrzeni(() => setMazeSe(id))}
                      style={({ pressed }) => [s.smazat, { opacity: pressed ? 0.6 : 1 }]}>
                      <Text style={[s.smazatText, { color: t.tlumeny }]}>{popis}</Text>
                    </Pressable>
                  );
                // Co už na odstranění čeká ve frontě, seznam ještě ukazuje,
                // ale bóji ani číslo to držet nesmí.
                const pryc = odstranovanePrvky().add(id);
                const sebrat = bojeKSebrani(
                  prvky.filter((x) => x.id === id || !pryc.has(x.id)),
                  id,
                );
                return (
                  <View key={id} style={s.mazani}>
                    {znacka.prvky.length > 1 ? (
                      <Text style={[s.radek, { color: t.text, fontWeight: '600' }]}>{popis}</Text>
                    ) : null}
                    <Text style={[s.radek, { color: t.tlumeny }]}>
                      Smaže se <Text style={{ color: t.text }}>rozhodnutí o trati</Text>, ne
                      měření: záznam bóje zůstává a dál říká, kde ta značka stála.
                      {sebrat.includes(znacka.boje.id)
                        ? ''
                        : ' Bóje stojí dál, jede se po ní i jinde.'}
                    </Text>
                    <View style={s.poradi}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setMazeSe(null)}
                        style={({ pressed }) => [
                          s.sipka,
                          { borderColor: t.linka, opacity: pressed ? 0.6 : 1 },
                        ]}>
                        <Text style={[s.obrysovyText, { color: t.text }]}>Nechat</Text>
                      </Pressable>
                      <Pressable
                        disabled={pracuje}
                        accessibilityRole="button"
                        onPress={() => {
                          if (vKlidu()) return;
                          // TR3c-2: totéž co web — prvek pryč a bóje, které
                          // nezůstaly v jiném prvku, sebrané. Ostatním se
                          // srovnají čísla, ať v trati není mezera.
                          void udelej(() => {
                            zaradOdstraneni({ serie, zavod }, id, znacka.boje.nazev, sebrat);
                            for (const z of srovnaniPoOdstraneni(prvky, pryc))
                              zaradPoradi({ serie, zavod }, z.prvek, z.vstup);
                          });
                        }}
                        style={({ pressed }) => [
                          s.sipka,
                          { borderColor: t.stavZruseny, opacity: pressed ? 0.6 : 1 },
                        ]}>
                        <Text style={[s.obrysovyText, { color: t.stavZruseny }]}>Ano, odstraň</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })
            : null}
        </ScrollView>

        {/* <b>Dolní pruh je ven z rolovaného obsahu</b>, aby hlavní práce
            dne nikdy neodrolovala pod hranu displeje. */}
        {akce.includes('presunout') ? (
          <View
            importantForAccessibility={zMapy ? 'no-hide-descendants' : 'auto'}
            accessibilityElementsHidden={zMapy}
            style={[
              s.pruh,
              {
                borderColor: t.linka,
                backgroundColor: t.papir,
                paddingBottom: Math.max(okraje.bottom, 16) + 10,
              },
            ]}>
            {nabidka ? (
              <View accessibilityLiveRegion="polite">
                <Text style={[s.nabidkaNadpis, { color: t.text }]}>
                  {znacka.boje.nazev} je přesunutá v téhle trati.
                </Text>
                <Text style={[s.nabidkaVeta, { color: t.tlumeny }]}>
                  {vetaNabidky(znacka.boje.nazev, nabidka.trate.length)}
                </Text>
                {nabidka.trate.map((tr) => {
                  const ano = nabidka.vybrane.has(tr.tratId);
                  return (
                    <Pressable
                      key={tr.tratId}
                      disabled={pracuje}
                      onPress={() =>
                        setNabidka((n) => {
                          if (!n) return n;
                          const v = new Set(n.vybrane);
                          if (v.has(tr.tratId)) v.delete(tr.tratId);
                          else v.add(tr.tratId);
                          return { ...n, vybrane: v };
                        })
                      }
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: ano }}
                      style={({ pressed }) => [s.nabidkaRadka, { borderColor: t.linka, opacity: pressed ? 0.6 : 1 }]}>
                      <View
                        style={[
                          s.zaskrt,
                          { borderColor: t.voda, backgroundColor: ano ? t.voda : 'transparent' },
                        ]}>
                        {ano ? (
                          <Text style={{ color: pismoNaVyplni(t, t.voda), fontSize: 16, fontWeight: '800' }}>✓</Text>
                        ) : null}
                      </View>
                      <Text style={{ color: t.text, fontSize: 17, flex: 1 }}>{popisTrati(tr)}</Text>
                    </Pressable>
                  );
                })}
                <View style={[s.akcePruhu, { marginTop: 12 }]}>
                  <Pressable
                    disabled={pracuje || nabidka.vybrane.size === 0}
                    onPress={() => void prevezmi()}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      s.prevzit,
                      {
                        backgroundColor: nabidka.vybrane.size > 0 ? t.voda : t.linka,
                        opacity: pressed ? 0.7 : 1,
                      },
                    ]}>
                    <Text
                      style={{
                        color: pismoNaVyplni(t, nabidka.vybrane.size > 0 ? t.voda : t.linka),
                        fontSize: 18,
                        fontWeight: '700',
                      }}>
                      {tlacitkoPrevzeti(nabidka.vybrane.size)}
                    </Text>
                  </Pressable>
                  <Pressable
                    disabled={pracuje}
                    onPress={onZavri}
                    accessibilityRole="button"
                    style={({ pressed }) => [s.jenTady, { borderColor: t.voda, opacity: pressed ? 0.7 : 1 }]}>
                    <Text style={{ color: t.voda, fontSize: 18, fontWeight: '700' }}>Jen tady</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <>
              {posudek.ok ? null : (
                <Text style={[s.radek, { color: t.tlumeny, textAlign: 'center' }]}>
                  {posudek.proc}
                </Text>
              )}
              {/* Pořadí jako na hlavní obrazovce: Pípni vlevo a širší, Z mapy
                  vpravo. <b>Obě stojí pořád na svém místě</b> (nezávislá
                  kontrola, 28. 11. 2026): poloha kolísá kolem meze, a kdyby
                  Pípni bez ní mizelo a Z mapy se roztahovalo přes celou šířku,
                  prst mířící na mapu by po návratu polohy trefil Pípni — a
                  přesunul značku na loď, bez potvrzení. Bez polohy je proto
                  Pípni zešedlé a Z mapy plné. */}
              {premistuje ? (
              <View style={s.akcePruhu}>
                <Pressable
                  disabled={pracuje || !posudek.ok}
                  onPress={presun}
                  accessibilityRole="button"
                  accessibilityLabel={`Přemístit ${znacka.boje.nazev}: pípnout tady`}
                  style={({ pressed }) => [
                    s.pipni,
                    { backgroundColor: posudek.ok ? t.voda : t.linka, opacity: pressed ? 0.7 : 1 },
                  ]}>
                  <Text style={[s.pipniText, { color: pismoNaVyplni(t, posudek.ok ? t.voda : t.linka) }]}>
                    Pípnout tady
                  </Text>
                </Pressable>
                <Pressable
                  ref={tlacitkoMapy}
                  disabled={pracuje}
                  onPress={() => {
                    if (!vKlidu()) prepniMapu(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Přemístit ${znacka.boje.nazev}: vybrat z mapy`}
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
                      textAlign: 'center',
                    }}>
                    Vybrat z mapy
                  </Text>
                </Pressable>
              </View>
              ) : (
                <View style={s.akcePruhu}>
                <Pressable
                  disabled={pracuje}
                  onPress={rozbalPremisteni}
                  accessibilityRole="button"
                  accessibilityLabel={`Přemístit ${znacka.boje.nazev}`}
                  style={({ pressed }) => [
                    s.pipni,
                    { backgroundColor: t.voda, opacity: pressed ? 0.7 : 1 },
                  ]}>
                  <Text style={[s.pipniText, { color: pismoNaVyplni(t, t.voda) }]}>PŘEMÍSTIT</Text>
                  <Text style={[s.pipniPodtext, { color: pismoNaVyplni(t, t.voda) }]}>
                    {znacka.boje.nazev}
                  </Text>
                </Pressable>
                </View>
              )}
              <Text style={[s.pozn, { color: t.tlumeny }]}>
                Přesun není oprava překlepu: starý záznam zůstává platný pro dobu, kdy platil.
              </Text>
              </>
            )}
          </View>
        ) : null}

        {zMapy ? (
          <View
            accessibilityViewIsModal
            onAccessibilityEscape={() => prepniMapu(false)}
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: t.pozadi,
                paddingTop: okraje.top,
                paddingBottom: Math.max(12, okraje.bottom),
              },
            ]}>
            <Text ref={nadpisMapy} accessibilityRole="header" style={[s.mapaNadpis, { color: t.text }]}>
              Přesunout z mapy: {znacka.boje.nazev}
            </Text>
            <MapkaVyber
              stred={stredMapy ?? { sirka: znacka.boje.sirka, delka: znacka.boje.delka }}
              onPohyb={setStredMapy}
              body={[znacka.boje]}
              odstupM={1}
              procBlizko="Tady značka stojí teď — posuň mapu tam, kam ji přesouváš."
              vyber={presunZMapy}
              zrus={() => prepniMapu(false)}
            />
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styly = (t: Barvy) =>
  StyleSheet.create({
    obal: { flex: 1 },
    obsah: { padding: 22, paddingBottom: 30 },
    zpet: {
      minHeight: 52,
      minWidth: 150,
      alignSelf: 'flex-start',
      justifyContent: 'center',
      paddingHorizontal: 16,
      borderWidth: 1,
      borderRadius: 10,
      marginBottom: 8,
    },
    zpetText: { fontSize: 18, fontWeight: '700' },
    jmeno: { fontSize: 20, fontWeight: '700', marginTop: 4 },
    bok: { fontSize: 16, fontWeight: '600', marginTop: 2 },
    znovu: { marginTop: 18 },
    znovuMrizka: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
    znovuVolba: {
      width: '47%',
      flexGrow: 1,
      minHeight: 96,
      borderWidth: 1,
      borderRadius: 10,
      padding: 8,
      gap: 6,
    },
    znovuText: { fontSize: 15, fontWeight: '600' },
    // Dva konce vedle sebe, levý vlevo: jak je loď vidí z čáry.
    konce: { flexDirection: 'row', gap: 10, marginTop: 12 },
    konec: {
      flex: 1,
      minHeight: 56,
      borderWidth: 1.5,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 6,
      justifyContent: 'center',
    },
    konecBok: { fontSize: 13, fontWeight: '600' },
    konecJmeno: { fontSize: 16, fontWeight: '600' },
    mapka: { marginTop: 12 },
    fotky: { marginTop: 10 },
    fotka: { width: 160, height: 120, borderRadius: 8, borderWidth: 1 },
    radek: { fontSize: 13, marginTop: 6 },
    fotoAkce: { marginTop: 8 },
    fakt: { fontSize: 16, fontWeight: '600', marginTop: 12 },
    chyba: { fontSize: 13, marginTop: 14 },
    obrysovy: {
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderRadius: 10,
      marginTop: 18,
    },
    obrysovyText: { fontSize: 16, fontWeight: '600' },
    poradi: { flexDirection: 'row', gap: 10, marginTop: 12 },
    prebarveni: { marginTop: 18 },
    // Dvě řady po čtyřech, 56 x 56: obrazovka se otevře jednou za ráno,
    // takže je to nejlevnější místo, kde se dá platit velikostí.
    // <b>Dvě řady po čtyřech</b> (rozhodnutí 11). Šířka je spočítaná,
    // ne odhadnutá: 4 x 56 + 3 x 10 mezery = 254, takže se pátý vzorek
    // nevejde ani na širším telefonu a mřížka zůstane, jak se rozhodlo.
    vzorky: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6, maxWidth: 254 },
    tvary: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
    vzorek: {
      width: 56,
      height: 56,
      borderRadius: 10,
      justifyContent: 'center',
      alignItems: 'center',
    },
    tvarChip: {
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 12,
      borderWidth: 1,
      borderRadius: 10,
    },
    barvaRadek: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    sipka: {
      flex: 1,
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderRadius: 10,
    },
    mazani: { marginTop: 22 },
    smazat: { minHeight: 48, justifyContent: 'center', marginTop: 26 },
    smazatText: { fontSize: 15 },
    pruh: { borderTopWidth: 1, paddingHorizontal: 22, paddingTop: 10 },
    // Plná plocha 86 vysoká na témž místě jako `Pípnout` na hlavní
    // obrazovce — měří polohu tady a teď, takže váhu 1 nese právem.
    // Dvě třetiny šířky, třetinu vedle má Z mapy (28. 11. 2026).
    // `minHeight`, ne `height`: větší písmo by se do pevných 86 nevešlo.
    pipni: { flex: 2, minHeight: 86, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    akcePruhu: { flexDirection: 'row', gap: 12 },
    zMapy: {
      flex: 1,
      minHeight: 56,
      borderRadius: 12,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    mapaNadpis: { fontSize: 18, fontWeight: '700', paddingHorizontal: 16, paddingVertical: 12 },
    pipniText: { fontSize: 26, fontWeight: '800' },
    pipniPodtext: { fontSize: 15, fontWeight: '600', marginTop: 2 },
    pozn: { fontSize: 12, marginTop: 10, textAlign: 'center' },
    nabidkaNadpis: { fontSize: 18, fontWeight: '700', marginTop: 4 },
    nabidkaVeta: { fontSize: 15, marginTop: 4, marginBottom: 8 },
    nabidkaRadka: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 48,
      borderTopWidth: 1,
    },
    zaskrt: {
      width: 26,
      height: 26,
      borderRadius: 6,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    prevzit: { flex: 2, minHeight: 56, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    jenTady: {
      flex: 1,
      minHeight: 56,
      borderRadius: 12,
      borderWidth: 2,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
