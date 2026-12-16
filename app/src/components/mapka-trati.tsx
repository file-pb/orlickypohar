import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, PanResponder, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Polyline, Text as SvgText } from 'react-native-svg';

import { ZnakBoje } from '@/components/znak-boje';
import { useTheme } from '@/hooks/use-theme';
import { adresaDlazdice, DLAZDICE } from '@/lib/mapa';
import { popisekPrvku, posunutyStred, rozlozMapku, type PrvekNaMape } from '@/lib/mapka-trati';

/** Odkud jdou dlaždice: náš server, ne rovnou OSM (jako `mapka-vyber.tsx`). */
const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://orlickypohar.klihovka.cz';

/** Barvy mapy jsou vlastnost podkladu, ne motivu: mapa je světlá i v noci. */
const SPOJNICE = '#c1121f';
const CARA = '#1a1a1a';
const LEM = '#fff';
const VYPLN = '#c1121f';

/** Za jak dlouho se zkusí dlaždice, která nedorazila — jako `mapka-vyber.tsx`. */
const PRODLEVY_MS = [2_000, 65_000];

/**
 * Dlaždice s opakováním. <b>Náhradní pixel 1 × 1 se ukládá v telefonu
 * i v nginxu</b>, takže dlaždice, která jednou nedorazila, by pod stejnou
 * adresou zůstala prázdná i po návratu signálu (nezávislá kontrola,
 * 4. 12. 2026). Opakování jde adresou s jedinečným `znovu`.
 */
function Dlazdice({ d, relace }: { d: { z: number; tx: number; ty: number; x: number; y: number }; relace: string }) {
  const [pokus, setPokus] = useState(0);
  const casovac = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (casovac.current) clearTimeout(casovac.current);
  }, []);
  const zkusZnovu = () => {
    if (pokus >= PRODLEVY_MS.length || casovac.current) return;
    casovac.current = setTimeout(() => {
      casovac.current = null;
      setPokus((p) => p + 1);
    }, PRODLEVY_MS[pokus]);
  };
  return (
    <Image
      source={{ uri: adresaDlazdice(WEB, d, false, pokus ? `${relace}-${pokus}` : undefined) }}
      onLoad={(e) => {
        if (e.nativeEvent.source.width <= 1) zkusZnovu();
      }}
      onError={zkusZnovu}
      style={{ position: 'absolute', left: d.x, top: d.y, width: DLAZDICE, height: DLAZDICE }}
    />
  );
}

const STUPNE: Record<string, number> = { S: 0, SV: 45, V: 90, JV: 135, J: 180, JZ: 225, Z: 270, SZ: 315 };

/** Text s bílým lemem — nad lesem i nad vodou čitelný. */
function Popisek({ x, y, text, velikost = 13 }: { x: number; y: number; text: string; velikost?: number }) {
  return (
    <>
      <SvgText x={x} y={y} textAnchor="middle" fontSize={velikost} fontWeight="600" stroke={LEM} strokeWidth={3} strokeLinejoin="round" strokeMiterlimit={1} fill={LEM}>
        {text}
      </SvgText>
      <SvgText x={x} y={y} textAnchor="middle" fontSize={velikost} fontWeight="600" fill={CARA}>
        {text}
      </SvgText>
    </>
  );
}

/**
 * Mapka trati v appce — totéž, co kreslí web (`web/app/mapka-trati.tsx`):
 * bóje nad mapovým podkladem, dráha po vodě v pořadí objíždění, start
 * a cíl jako čára se šipkou průjezdu, měřítko.
 *
 * <b>Neposouvá se a nepřibližuje</b>, stejně jako na webu: ukazuje právě
 * trať a kus vody kolem. Na výběr bodu je `MapkaVyber`. Bez mapové
 * knihovny — dlaždice jsou obrázky a kresba je `react-native-svg`, který
 * appka už má, takže se nativní otisk nepohne.
 *
 * Se `soustredit` (id bóje) ji detail bóje vycentruje na tu bóji
 * a zvýrazní ji kroužkem: *„kde ta bojka stojí"* (Filip, 4. 12. 2026).
 */
export function MapkaTrati({
  prvky,
  soustredit,
  nejniz,
  nejvys,
}: {
  prvky: readonly PrvekNaMape[];
  soustredit?: number;
  nejniz?: number;
  nejvys?: number;
}) {
  const t = useTheme();
  const [sirka, setSirka] = useState(0);
  const [relace] = useState(() => Date.now().toString(36));
  const onLayout = (e: LayoutChangeEvent) => setSirka(Math.round(e.nativeEvent.layout.width));

  // <b>Přiblížení a posun</b> (Filip, 5. 12. 2026: *„kdybychom mohli
  // zoomovat v té mapě trošku"*). Tlačítka, ne štípnutí: na vodě v
  // rukavicích se dvěma prsty netrefuje, a tlačítko je vidět. Přibližuje
  // se po celých stupních dlaždic, takže mapa zůstane ostrá. Tahem se
  // posouvá jen přiblížená mapa — jinak by se obrazovka nedala rolovat.
  const [pribliz, setPribliz] = useState(0);
  const [stred, setStred] = useState<{ sirka: number; delka: number } | undefined>(undefined);
  const [tah, setTah] = useState({ dx: 0, dy: 0 });
  useEffect(() => {
    setPribliz(0);
    setStred(undefined);
  }, [soustredit]);

  const r = useMemo(
    () => (sirka > 0 ? rozlozMapku(prvky, sirka, { soustredit, nejniz, nejvys, pribliz, stred }) : null),
    [prvky, sirka, soustredit, nejniz, nejvys, pribliz, stred],
  );

  // Ref, protože PanResponder vzniká jednou a jinak by držel první výřez.
  const aktualni = useRef({ r, pribliz });
  aktualni.current = { r, pribliz };
  const posun = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => aktualni.current.pribliz > 0 && Math.hypot(g.dx, g.dy) > 6,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => setTah({ dx: g.dx, dy: g.dy }),
        onPanResponderRelease: (_, g) => {
          const rr = aktualni.current.r;
          if (rr) setStred(posunutyStred(rr.stred, rr.z, g.dx, g.dy));
          setTah({ dx: 0, dy: 0 });
        },
        onPanResponderTerminate: () => setTah({ dx: 0, dy: 0 }),
      }),
    [],
  );

  const popis = useMemo(
    () =>
      [...prvky]
        .sort((a, b) => a.poradi - b.poradi)
        .map((p) => `${p.poradi}. ${popisekPrvku(p)}`)
        .join(', '),
    [prvky],
  );

  return (
    <View onLayout={onLayout} style={s.obal}>
      {r ? (
        <View style={s.ram}>
        <View
          {...posun.panHandlers}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Mapka trati. ${popis}. Sever nahoře, měřítko ${r.meritko.metru} metrů.`}
          style={[s.plocha, { height: r.vyska, borderColor: t.linka }]}>
          <View style={[StyleSheet.absoluteFill, { transform: [{ translateX: tah.dx }, { translateY: tah.dy }] }]}>
          {r.dlazdice.map((d) => (
            <Dlazdice key={d.klic} d={d} relace={relace} />
          ))}
          <Svg width={sirka} height={r.vyska} style={StyleSheet.absoluteFill}>
            {/* Spojnice po vodě: čárkovaná, je to pořadí a hrubá cesta. */}
            {r.tahy.map((tah, i) => (
              <Polyline
                key={`tah-${i}`}
                points={tah.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                fill="none"
                stroke={SPOJNICE}
                strokeWidth={2}
                strokeDasharray="7 5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}

            {/* Čára a brána jako plná úsečka mezi konci. */}
            {r.skupiny
              .filter((b) => b.konce.length === 2)
              .map((b) => (
                <Line
                  key={`cara-${b.prvek.klic}`}
                  x1={b.konce[0].x}
                  y1={b.konce[0].y}
                  x2={b.konce[1].x}
                  y2={b.konce[1].y}
                  stroke={CARA}
                  strokeWidth={2.5}
                  strokeOpacity={0.85}
                />
              ))}

            {r.zvyraznena ? (
              <Circle
                cx={r.zvyraznena.x}
                cy={r.zvyraznena.y}
                r={18}
                fill="none"
                stroke={t.voda}
                strokeWidth={4}
              />
            ) : null}

            {r.skupiny.map((b) => (
              <G key={`skupina-${b.prvek.klic}`}>
                {/* <b>Bod jen z mapy je prázdný kroužek</b> (TR1-3, 14. 12.
                    2026): stavitel na vodě pozná, co ještě musí dopípnout.
                    Napípaná značka se kreslí, jak se kreslila. */}
                {b.konce.map((k, i) =>
                  k.zMapy ? (
                    // Bílý lem pod tmavým kroužkem: na světlé mapě i na vodě.
                    <G key={i}>
                      <Circle cx={k.x} cy={k.y} r={7} fill="none" stroke={LEM} strokeWidth={5} />
                      <Circle cx={k.x} cy={k.y} r={7} fill="none" stroke={VYPLN} strokeWidth={2.5} />
                    </G>
                  ) : (
                  <ZnakBoje
                    key={i}
                    x={k.x}
                    y={k.y}
                    barva={k.barva ?? undefined}
                    tvar={k.tvar ?? undefined}
                    znaceni={k.znaceni ?? undefined}
                    vychoziVypln={VYPLN}
                    lem={LEM}
                  />
                  ),
                )}
                {b.prvek.smer ? (
                  <G transform={`translate(${b.uzel.x} ${b.uzel.y}) rotate(${STUPNE[b.prvek.smer] ?? 0})`}>
                    <Line x1={0} y1={0} x2={0} y2={-28} stroke={CARA} strokeWidth={3} strokeOpacity={0.9} />
                    <Polygon points="0,-35 -5,-25 5,-25" fill={CARA} />
                  </G>
                ) : null}
                <Popisek
                  x={b.uzel.x}
                  y={b.uzel.y - 15}
                  text={b.clenove.map((c) => `${c.poradi}. ${popisekPrvku(c)}`).join(' · ')}
                />
              </G>
            ))}

          </Svg>
          </View>
          <Svg width={sirka} height={r.vyska} style={StyleSheet.absoluteFill} pointerEvents="none">
            {/* Měřítko. Bez něj je mapka bez rozměru jen obrázek. Stojí
                mimo posouvanou vrstvu, ať při tahu zůstane v rohu. */}
            <G stroke={CARA} strokeWidth={2}>
              <Line x1={12} y1={r.vyska - 12} x2={12 + r.meritko.pixelu} y2={r.vyska - 12} />
              <Line x1={12} y1={r.vyska - 17} x2={12} y2={r.vyska - 7} />
              <Line
                x1={12 + r.meritko.pixelu}
                y1={r.vyska - 17}
                x2={12 + r.meritko.pixelu}
                y2={r.vyska - 7}
              />
            </G>
            <Popisek x={12 + r.meritko.pixelu / 2} y={r.vyska - 19} text={`${r.meritko.metru} m`} velikost={12} />
          </Svg>
        </View>
          <View style={s.tlacitka}>
            <Pressable
              onPress={() => setPribliz((p) => p + 1)}
              disabled={!r.lzePriblizit}
              accessibilityRole="button"
              accessibilityLabel="Přiblížit mapu"
              style={({ pressed }) => [s.tlacitko, { opacity: !r.lzePriblizit ? 0.35 : pressed ? 0.6 : 1 }]}>
              <Text style={s.tlacitkoText}>+</Text>
            </Pressable>
            {pribliz > 0 ? (
              <Pressable
                onPress={() => {
                  // Úplně oddálená mapa se vrací i na střed trati: celá
                  // trať posunutá stranou by mátla.
                  if (pribliz <= 1) setStred(undefined);
                  setPribliz(Math.max(0, pribliz - 1));
                }}
                accessibilityRole="button"
                accessibilityLabel="Oddálit mapu"
                style={({ pressed }) => [s.tlacitko, { opacity: pressed ? 0.6 : 1 }]}>
                <Text style={s.tlacitkoText}>−</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
      {/* Uvedení zdroje chtějí pravidla OSM. */}
      {r ? <Text style={[s.zdroj, { color: t.tlumeny }]}>Sever nahoře · © přispěvatelé OpenStreetMap</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  obal: { width: '100%' },
  plocha: { width: '100%', overflow: 'hidden', borderRadius: 10, borderWidth: 1, backgroundColor: '#aad3df' },
  zdroj: { fontSize: 11, marginTop: 4 },
  ram: { position: 'relative' },
  // Vlevo: vpravo nahoře stojí plovoucí nabídka ⋮ a při rolování
  // tlačítko zakryla (proklik 15. 12. 2026).
  tlacitka: { position: 'absolute', top: 8, left: 8, gap: 8 },
  tlacitko: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tlacitkoText: { fontSize: 26, fontWeight: '600', color: CARA, lineHeight: 30 },
});
