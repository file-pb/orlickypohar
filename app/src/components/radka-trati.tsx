import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import Svg, { Line, Polygon } from 'react-native-svg';

import { NahledPrvku } from '@/components/nahled-prvku';
import { NAZVY_BAREV, NAZVY_ZNACENI, SiluetaZnacky, ZnakBoje } from '@/components/znak-boje';
import type { Barvy } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { barvaNaVyplni } from '@/lib/kontrast';
import { nadpisRadky, predpisPrvku, predpisRadky, type RadkaPrvku as RadkaPrvkuData, type StavRadky } from '@/lib/radka-trati';
import { stopaProPrvek, typStavbyProPrvek } from '@/lib/stavba-prvku';
import type { components } from '@/lib/schema';

type S = components['schemas'];
type BarvaBoje = S['BarvaBoje'];
type TvarBoje = S['TvarBoje'];
type DruhZnaceni = S['DruhZnaceni'];

/**
 * Jedna řádka trati — <b>čísla, ne přívlastky</b> (rozhodnutí 2 druhého
 * konzilia, 21. 11. 2026). Míry nejsou odhad, jsou změřené v posudcích:
 *
 * | | co | míra |
 * |---|---|---|
 * | vlevo | silueta značky | 28 × 36 ve žlábku 40 |
 * | uprostřed | jméno 16/600 · předpis 13/400 `tlumeny`, až dvě řádky | 66 · 134 z 292 |
 * | vpravo | stav jedním slovem 13/600 | sloupec 114 |
 *
 * <b>Celý řádek je terč</b> a vstup do detailu. Dnes jím nebyl ani
 * v maketě, ani v kódu. Jedno klepnutí je nejnižší možná cena a nic se
 * jím nemaže — chybné klepnutí otevře cizí detail, odkud vede zpátky
 * jedno klepnutí.
 *
 * <b>Žlábek 40 dp není výplň, je to osa.</b> Silueta v něm sedí na
 * vlákně, které kreslí <see cref="OsaTrati"/>.
 */
/**
 * <b>64, ne 56</b> (26. 11. 2026). Předpis se od téhož dne čte z pohledu
 * lodi a nese i další průjezdy — *„obeplout po levoboku, podruhé po
 * pravoboku"* je 42 znaků a na jednu řádku se v 13 pt nevejde ani zdaleka
 * (sloupec má kolem 222 dp, tedy asi 35 znaků). Předtím se to neprojevilo
 * jen proto, že se předpis usekl potichu; změřeno v simulátoru týž den.
 * <b>Výška je pro všechny řádky stejná</b>, i pro ty jednořádkové: vlákno
 * osy počítá s polovinou výšky prvního a posledního řádku, a to platí jen
 * tehdy, když jsou všechny stejné.
 */
export const VYSKA = 64;
export const MEZERA = 8;
export const ZLABEK = 40;

export function RadkaTrati({
  jmeno,
  predpis,
  barva,
  tvar,
  znaceni,
  stav,
  onPress,
  posun,
  druha,
  fotka,
  naFotku,
}: {
  jmeno: string;
  /**
   * Jak se kolem té značky jede, z pohledu lodi — i s dalšími průjezdy
   * („obeplout po levoboku, podruhé po pravoboku"). Čte se na břehu proti
   * směrnici, ne za jízdy.
   */
  predpis?: string | null;
  barva?: BarvaBoje;
  tvar?: TvarBoje;
  znaceni?: DruhZnaceni;
  /** Jedno slovo, nebo `null`. `odesláno` je mlčení. */
  stav: StavRadky;
  onPress: () => void;
  /**
   * <b>Režim přerovnání</b> (Filip, video 4. 12. 2026): šipky jsou
   * v seznamu, kde je pořadí vidět, ne v detailu nad mazáním. V tom
   * režimu řádka detail neotevírá — jedno klepnutí, jeden význam.
   * Chybějící šipka chybí, nezešedivuje (první nahoru nemůže).
   * `null` znamená, že tahle značka se přerovnat nedá (opakovaný průjezd).
   */
  posun?: { vys?: () => void; niz?: () => void } | null;
  /**
   * Druhý konec brány (Filip, 4. 12. 2026: brána je v seznamu jeden
   * řádek). Silueta se pak kreslí dvakrát, zmenšená vedle sebe — podle
   * nich se pozná, z čeho brána je (bóje dráhy, naše bóje, bod na břehu).
   */
  druha?: { barva?: BarvaBoje; tvar?: TvarBoje; znaceni?: DruhZnaceni };
  /**
   * Náhled fotky, když ji někdo z vody pořídil (Filip, 4. 12. 2026).
   * Stojí na místě stavu: kde je fotka, není co hlásit „chybí fotka".
   */
  fotka?: string | null;
  naFotku?: () => void;
}) {
  const t = useTheme();
  const s = styly(t);

  return (
    <Pressable
      onPress={onPress}
      disabled={posun !== undefined}
      // Na iOS by přístupný rodič schoval vnořené šipky před VoiceOverem.
      accessible={posun === undefined && !fotka}
      accessibilityRole="button"
      accessibilityLabel={`${jmeno}${predpis ? `, ${predpis}` : ''}${stav ? `, ${stav}` : ''}`}
      style={({ pressed }) => [s.radek, { opacity: pressed ? 0.7 : 1 }]}>
      <View style={s.zlabek}>
        {druha ? (
          // Uzel na ose; samotná branka je větší a stojí v kartě.
          <View style={[s.uzel, { backgroundColor: t.tlumeny }]} />
        ) : (
          <SiluetaZnacky
            barva={barva}
            tvar={tvar}
            znaceni={znaceni}
            // Bez zapsané barvy tlumená, ne červená: červená je pravá
            // strana plavební dráhy a `Barva` je nepovinná schválně.
            vychoziVypln={t.tlumeny}
            // Lem se počítá z podkladu karty. Bílý lem je na `papir`
            // 1,00:1, takže žlutá a bílá silueta by zmizely.
            lem={barvaNaVyplni(t, t.papir, t.tlumeny)}
          />
        )}
      </View>

      <View style={s.karta}>
        {druha ? (
          <Branka
            a={{ barva, tvar, znaceni }}
            b={druha}
            vypln={t.tlumeny}
            lem={barvaNaVyplni(t, t.papir, t.tlumeny)}
            cara={t.tlumeny}
            sipka={t.voda}
          />
        ) : null}
        <View style={s.stred}>
          <Text style={s.jmeno} numberOfLines={1}>
            {jmeno}
          </Text>
          {predpis ? (
            <Text style={s.predpis} numberOfLines={2}>
              {predpis}
            </Text>
          ) : null}
        </View>

        {/* Prázdno je tu správná odpověď: řádka, u které je všechno
            v pořádku, neříká nic. */}
        {posun !== undefined ? (
          <View style={s.sipky}>
            {posun === null ? (
              <Text style={s.stav}>jede se víckrát</Text>
            ) : (
              <>
                {posun.vys ? (
                  <Pressable
                    onPress={posun.vys}
                    accessibilityRole="button"
                    accessibilityLabel={`${jmeno} výš`}
                    style={({ pressed }) => [s.sipka, { opacity: pressed ? 0.6 : 1 }]}>
                    <Text style={s.sipkaText}>↑</Text>
                  </Pressable>
                ) : (
                  <View style={s.sipkaMisto} />
                )}
                {posun.niz ? (
                  <Pressable
                    onPress={posun.niz}
                    accessibilityRole="button"
                    accessibilityLabel={`${jmeno} níž`}
                    style={({ pressed }) => [s.sipka, { opacity: pressed ? 0.6 : 1 }]}>
                    <Text style={s.sipkaText}>↓</Text>
                  </Pressable>
                ) : (
                  <View style={s.sipkaMisto} />
                )}
              </>
            )}
          </View>
        ) : fotka ? (
          <Pressable
            onPress={naFotku}
            accessibilityRole="imagebutton"
            accessibilityLabel={`Fotka: ${jmeno}`}
            style={({ pressed }) => ({ minHeight: 48, minWidth: 48, opacity: pressed ? 0.6 : 1 })}>
            <Image source={{ uri: fotka }} style={s.fotka} />
          </Pressable>
        ) : stav ? (
          <Text style={s.stav}>{stav}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Jak se konec jmenuje v podtitulku: značení, barva, jinak jméno bóje. */
function popisKonce(k: { nazev: string; znaceni?: DruhZnaceni; barva?: BarvaBoje }): string {
  const z = k.znaceni ? NAZVY_ZNACENI[k.znaceni] : '';
  if (z) return z;
  if (k.barva) return `${NAZVY_BAREV[k.barva]} bóje`;
  return k.nazev;
}

/**
 * <b>Řádka seznamu, varianta A</b> (Filip, 4. 12. 2026: *„ta A. To je
 * výborný"*). Na ose je u každé řádky stejně velký čtvereček s piktogramem
 * průjezdu — týž obrazový jazyk jako dlaždice „Co stavíš", takže co si
 * stavitel vybral, to v seznamu pozná. Skutečné značky (tvar a barva:
 * dráha, naše bóje, břeh) jsou malé vpravo v kartě a vedle nich náhled
 * fotky, když ji někdo z vody pořídil. Klepnutí na náhled ukáže fotku,
 * jinam na řádku detail.
 */
export function RadkaPrvku({
  radka,
  fotka,
  naFotku,
  onPress,
  stav,
}: {
  radka: RadkaPrvkuData;
  fotka?: string | null;
  naFotku?: () => void;
  onPress: () => void;
  /** Jedno slovo, nebo nic (`stavRadky`): „chybí druhý konec", „z mapy". */
  stav?: StavRadky;
}) {
  const t = useTheme();
  const s = styly(t);
  const prvni = radka.clenove[0];
  const stopa = stopaProPrvek(prvni.typ as never, (prvni.strana ?? null) as never);
  const typ = typStavbyProPrvek(prvni.typ as never);
  const nadpis = nadpisRadky(radka);
  const podtitul =
    radka.konce.length === 2
      ? radka.konce.map(popisKonce).join(' · ')
      : (predpisRadky(radka.clenove.map((p) => predpisPrvku(p.typ, p.strana))) ?? '');
  const lem = barvaNaVyplni(t, t.papir, t.tlumeny);

  return (
    <Pressable
      onPress={onPress}
      accessible={!fotka}
      accessibilityRole="button"
      accessibilityLabel={`${nadpis}, ${podtitul}${stav ? `, ${stav}` : ''}`}
      style={({ pressed }) => [s.radek, { opacity: pressed ? 0.7 : 1 }]}>
      <View style={s.zlabek}>
        <View style={[s.piktogram, { backgroundColor: t.papir, borderColor: t.linka }]}>
          {stopa ? <NahledPrvku typ={typ} stopa={stopa} vyska={26} /> : null}
        </View>
      </View>

      <View style={s.karta}>
        <View style={s.stred}>
          <Text style={s.jmeno} numberOfLines={1}>
            {nadpis}
          </Text>
          <Text style={s.predpis} numberOfLines={2}>
            {podtitul}
          </Text>
        </View>
        {stav ? <Text style={[s.stav, { marginRight: 8 }]}>{stav}</Text> : null}
        <View style={s.znacky}>
          {radka.konce.map((k) => (
            <View key={k.id} style={s.malaZnacka}>
              <SiluetaZnacky barva={k.barva} tvar={k.tvar} znaceni={k.znaceni} vychoziVypln={t.tlumeny} lem={lem} />
            </View>
          ))}
        </View>
        {fotka ? (
          <Pressable
            onPress={naFotku}
            accessibilityRole="imagebutton"
            accessibilityLabel={`Fotka: ${nadpis}`}
            style={({ pressed }) => ({ minHeight: 48, minWidth: 48, marginLeft: 6, opacity: pressed ? 0.6 : 1 })}>
            <Image source={{ uri: fotka }} style={s.fotka} />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

/**
 * <b>Průjezdní branka v řádce</b> (Filip, 4. 12. 2026: *„inteligentnější
 * než dvě kuličky vedle sebe … aby to ukázalo průjezdní branku"*). Oba
 * konce se kreslí svými značkami — bóje plavební dráhy, naše bóje, bod na
 * břehu se tak liší —, od sebe, s čárkovanou linií mezi nimi a šipkou
 * průjezdu, jako náhled prvku na dlaždici.
 */
function Branka({
  a,
  b,
  vypln,
  lem,
  cara,
  sipka,
}: {
  a: { barva?: BarvaBoje; tvar?: TvarBoje; znaceni?: DruhZnaceni };
  b: { barva?: BarvaBoje; tvar?: TvarBoje; znaceni?: DruhZnaceni };
  vypln: string;
  lem: string;
  cara: string;
  sipka: string;
}) {
  return (
    <Svg width={64} height={44} viewBox="0 0 64 44" style={{ marginRight: 10 }} accessible={false}>
      <Line x1={12} y1={24} x2={52} y2={24} stroke={cara} strokeWidth={1.5} strokeDasharray="3 3" />
      <Line x1={32} y1={40} x2={32} y2={9} stroke={sipka} strokeWidth={2.5} strokeLinecap="round" />
      <Polygon points="32,3 37,11 27,11" fill={sipka} />
      <ZnakBoje x={10} y={24} r={8} barva={a.barva} tvar={a.tvar} znaceni={a.znaceni} vychoziVypln={vypln} lem={lem} />
      <ZnakBoje x={54} y={24} r={8} barva={b.barva} tvar={b.tvar} znaceni={b.znaceni} vychoziVypln={vypln} lem={lem} />
    </Svg>
  );
}

/**
 * Osa pod siluetami: <b>souvislé vlákno 1,5 dp</b> v `tlumeny`
 * (rozhodnutí 4, jednomyslně).
 *
 * <b>Proč ne tečky.</b> Při rozteči 64 by ze tří teček zbyly dvě a dvě
 * tečky nejsou vzorek — přerušovaná čára potřebuje tři opakování. Vlákno
 * navíc **není prvek ve sloupci**, takže rozteč je prostě výška plus
 * mezera a zkrácení na něm není vidět. Ve žlábku stojí šest různých
 * siluet a ty potřebují tichou linku, ne druhou texturu.
 *
 * Vlákno vede <b>od prvního uzlu k poslednímu</b>, ne přes celou výšku:
 * nad prvním a pod posledním by viselo do prázdna.
 */
export function OsaTrati({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  const s = styly(t);
  return (
    <View style={s.osa}>
      <View pointerEvents="none" style={[s.vlakno, { backgroundColor: t.tlumeny }]} />
      {children}
    </View>
  );
}

const styly = (t: Barvy) =>
  StyleSheet.create({
    osa: { position: 'relative' },
    vlakno: {
      position: 'absolute',
      // Na střed žlábku: (40 − 1,5) / 2.
      left: (ZLABEK - 1.5) / 2,
      width: 1.5,
      // Od středu prvního řádku ke středu posledního.
      top: VYSKA / 2,
      bottom: VYSKA / 2,
    },
    radek: {
      flexDirection: 'row',
      alignItems: 'center',
      height: VYSKA,
      marginBottom: MEZERA,
    },
    zlabek: { width: ZLABEK, alignItems: 'center', justifyContent: 'center' },
    uzel: { width: 10, height: 10, borderRadius: 5 },
    piktogram: { width: 40, height: 40, borderRadius: 9, borderWidth: 1, overflow: 'hidden', justifyContent: 'center', paddingHorizontal: 1 },
    znacky: { flexDirection: 'row', alignItems: 'center' },
    malaZnacka: { transform: [{ scale: 0.8 }], marginHorizontal: -2 },
    fotka: { width: 48, height: 48, borderRadius: 8, backgroundColor: t.zvyrazneni },
    karta: {
      flex: 1,
      height: VYSKA,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 13,
      borderRadius: 10,
      backgroundColor: t.papir,
      borderWidth: 1,
      borderColor: t.linka,
    },
    stred: { flex: 1, paddingRight: 10 },
    jmeno: { fontSize: 16, fontWeight: '600', color: t.text },
    predpis: { fontSize: 13, fontWeight: '400', color: t.tlumeny },
    stav: { fontSize: 13, fontWeight: '600', color: t.tlumeny, textAlign: 'right' },
    sipky: { flexDirection: 'row', gap: 8 },
    sipka: {
      width: 48,
      height: 48,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: t.linka,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sipkaMisto: { width: 48, height: 48 },
    sipkaText: { fontSize: 22, fontWeight: '700', color: t.voda },
  });
