import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { Karta, Stav } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { ZavodShrnuti } from '@/lib/api';
import { rozsah } from '@/lib/datum';
import { kalendarDostupny, nactiPamet, otevriKalendar, pridejDoKalendare } from '@/lib/kalendar-mobilu';
import {
  stavIkonky,
  vetaUzZapsano,
  vetaZapsano,
  type PametKalendare,
  type StavIkonky,
} from '@/lib/kalendar-udalost';
import { pismoNaVyplni } from '@/lib/kontrast';
import { otevri, otevriPrihlasku } from '@/lib/otevri-prihlasku';
import { cestaTelefonu } from '@/lib/prihlaska-cesta';
import { radekKalendare, type MojePrihlaska, type StavRadku } from '@/lib/radek-kalendare';
import { TELEFONY_NA_LOD } from '@/lib/slovnik-kapitana';

/**
 * Kalendář ročníku — jedna řádka na regatu.
 *
 * <b>Společné třem obrazovkám</b>: úvodu (`app/index.tsx`, nejbližší tři),
 * sledování (`app/rocniky.tsx`) a detailu ročníku (`app/serie/[slug]/index.tsx`).
 * Druhá kopie by se rozešla v první drobnosti — škrtnutí zrušené regaty,
 * přesunutý termín — a poznalo by se to podle toho, že si dva lidé u vody
 * ukazují dvě různé obrazovky (ZA7-5).
 *
 * <b>Vpravo na řádku Přihlásit</b> (ZA2-1), u plánované regaty věta pod ní
 * (VR1-1). Tvar drží webový návrh PL14 · VR1 · PL4. Klepnutí mimo tlačítko
 * dál otevře regatu.
 *
 * <b>Pod regatou stav přihlášky každé mé lodi</b> (PL4-1) a u něj *Upravit*
 * nebo *Opravit přihlášku* (PL4-2), u schválené i *Telefony na loď* (ZA2-8).
 * Pravidlo i věty jsou tytéž jako na webu
 * (`radek-kalendare.ts`, sdílená kopie).
 *
 * Tlačítka otevřou přihlášku v appce (ZA2-3, `app/prihlaska`); nepřihlášeného
 * pošle k přihlášení (ZA2-2).
 *
 * Pravidlo „sdílet až po třetí kopii" (`AGENTS.md`) tu neplatí doslova:
 * tohle není abstrakce postavená ze dvou vzorků, je to tentýž kus
 * přesunutý na jedno místo.
 */
export function Kalendar({
  slug,
  zavody,
  moje,
  zvyraznitPrvni,
  zvyraznit,
  naRadek,
}: {
  slug: string;
  zavody: ZavodShrnuti[];
  /** Přihlášky mých lodí (`useMojePrihlasky`); `null` je návštěvník. */
  moje: readonly MojePrihlaska[] | null;
  /** Na úvodu je první řádek nejbližší regata, s rámečkem (ZA7-4). */
  zvyraznitPrvni?: boolean;
  /** Řádek, na který vede upozornění (PL4-1); má přednost před prvním. */
  zvyraznit?: string;
  /** Kde zvýrazněný řádek leží, ať na něj obrazovka sroluje. */
  naRadek?: (y: number) => void;
}) {
  const t = useTheme();
  const router = useRouter();
  const dnes = new Date();
  const vramecku = zvyraznit ?? (zvyraznitPrvni ? zavody[0]?.slug : undefined);
  // <b>Přidat do kalendáře</b> (ZA7-6): jen v telefonu, který nativní
  // modul má — se starším balíčkem je ikonka schovaná.
  const [pamet, setPamet] = useState<PametKalendare | null>(() =>
    kalendarDostupny() ? nactiPamet() : null,
  );
  const dnesIso = `${dnes.getFullYear()}-${String(dnes.getMonth() + 1).padStart(2, '0')}-${String(dnes.getDate()).padStart(2, '0')}`;

  const otevrit = (z: ZavodShrnuti) => ({
    text: 'Otevřít kalendář',
    onPress: () =>
      void otevriKalendar(z.datum).catch(() =>
        Alert.alert('Kalendář se neotevřel', 'Otevři ho v telefonu ručně.'),
      ),
  });

  function uzZapsano(z: ZavodShrnuti) {
    Alert.alert(z.nazev, vetaUzZapsano(rozsah(z.datum, z.datumKonce)), [
      otevrit(z),
      { text: 'Přidat znovu', onPress: () => void pridej(z, false) },
      { text: 'Zavřít', style: 'cancel' },
    ]);
  }

  async function pridej(z: ZavodShrnuti, zmena: boolean) {
    try {
      const v = await pridejDoKalendare(slug, z);
      if (v.ok) {
        setPamet(v.pamet);
        Alert.alert(z.nazev, vetaZapsano(rozsah(z.datum, z.datumKonce), v.kam, zmena), [
          otevrit(z),
          { text: 'Zavřít', style: 'cancel' },
        ]);
      } else Alert.alert('Do kalendáře se to nezapsalo', v.proc);
    } catch (e) {
      Alert.alert('Do kalendáře se to nezapsalo', (e as Error).message);
    }
  }

  return (
    <>
      {zavody.map((z) => {
        const r = radekKalendare(z.stav, false, moje ? moje.filter((m) => m.zavod === z.slug) : null);
        const ikonka = pamet ? stavIkonky(pamet, slug, z, dnesIso) : null;
        return (
          <View
            key={z.slug}
            onLayout={z.slug === zvyraznit && naRadek ? (e) => naRadek(e.nativeEvent.layout.y) : undefined}>
          <Karta
            obrys={z.slug === vramecku ? t.voda : undefined}
            onPress={() => router.push(`/serie/${slug}/zavody/${z.slug}`)}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                  <Text
                    style={{
                      color: t.text,
                      fontWeight: '600',
                      fontSize: 16,
                      textDecorationLine: z.stav === 'Zruseny' ? 'line-through' : 'none',
                    }}>
                    {z.nazev}
                  </Text>
                  <Stav stav={z.stav} />
                </View>
                <Text style={{ color: t.tlumeny, marginTop: 3 }}>
                  {rozsah(z.datum, z.datumKonce)}
                  {z.poradatel ? ` · ${z.poradatel}` : ''}
                </Text>
                {z.puvodniDatum ? (
                  <Text style={{ color: t.tlumeny, fontSize: 12, marginTop: 2 }}>
                    přesunuto z {rozsah(z.puvodniDatum)}
                  </Text>
                ) : null}
              </View>
              {ikonka ? (
                <IkonkaKalendare
                  stav={ikonka}
                  nazev={z.nazev}
                  onPress={() =>
                    ikonka === 'pridano' ? uzZapsano(z) : void pridej(z, ikonka === 'zmena')
                  }
                />
              ) : null}
              {r.prihlasit ? (
                <Pressable
                  onPress={() => otevriPrihlasku(router, slug, z.slug)}
                  accessibilityRole="button"
                  accessibilityLabel={`Přihlásit loď na ${z.nazev}`}
                  hitSlop={6}
                  style={({ pressed }) => [
                    {
                      minHeight: 44,
                      paddingHorizontal: 14,
                      borderRadius: 9,
                      backgroundColor: t.voda,
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                    pressed && { opacity: 0.6 },
                  ]}>
                  <Text style={{ color: pismoNaVyplni(t, t.voda), fontWeight: '700', fontSize: 15 }}>Přihlásit</Text>
                </Pressable>
              ) : null}
            </View>
            {/* Věta pod řádek, ne vedle: na úzkém telefonu by se vedle
                zalomila do čtyř řádků (VR1-1). */}
            {r.proc ? (
              <Text
                style={{
                  color: t.tlumeny,
                  fontSize: 13,
                  marginTop: 8,
                  paddingTop: 8,
                  borderTopWidth: 1,
                  borderTopColor: t.linka,
                  borderStyle: 'dashed',
                }}>
                {r.proc}
              </Text>
            ) : null}
            {r.stavy.map((x) => (
              <RadekStavu
                key={x.lodId}
                s={x}
                regata={z.nazev}
                onPrihlaska={() => otevriPrihlasku(router, slug, z.slug, x.lodId)}
                onTelefony={() => otevri(router, cestaTelefonu(slug, z.slug, x))}
              />
            ))}
          </Karta>
          </View>
        );
      })}
    </>
  );
}

/** `2026-12-12T18:40:00Z` → `12. 12.` podle hodin telefonu. */
function denMesic(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()}. ${d.getMonth() + 1}.`;
}

/**
 * Stav přihlášky jedné mé lodi pod regatou (PL4-1). Barva jen doprovází
 * větu, sama nic neříká. *Opravit přihlášku* je plné, protože se od
 * kapitána čeká; *Upravit* obrysové.
 */
function RadekStavu({
  s,
  regata,
  onPrihlaska,
  onTelefony,
}: {
  s: StavRadku;
  regata: string;
  onPrihlaska: () => void;
  onTelefony: () => void;
}) {
  const t = useTheme();
  const barva = s.ton === 'ok' ? t.stavVypsany : s.ton === 'ceka' ? t.vystraha : t.stavZruseny;
  const ukon = s.opravit ? 'Opravit přihlášku' : s.upravit ? 'Upravit' : null;
  // Vedle dvou tlačítek by se věta lámala do tří řádků, takže jdou pod ni.
  const podSebou = !!ukon && s.telefony;
  return (
    <View
      style={{
        flexDirection: podSebou ? 'column' : 'row',
        flexWrap: podSebou ? 'nowrap' : 'wrap',
        alignItems: podSebou ? 'stretch' : 'center',
        gap: 8,
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: t.linka,
      }}>
      <Text
        style={[
          { color: barva, fontSize: 14, fontWeight: '600' },
          podSebou ? null : { flexGrow: 1, flexShrink: 1, flexBasis: 160 },
        ]}>
        {s.lod} · {s.veta}
        {s.odeslanoV && s.ton === 'ceka' ? (
          <Text style={{ color: t.tlumeny, fontWeight: '400' }}> · odesláno {denMesic(s.odeslanoV)}</Text>
        ) : null}
      </Text>
      {ukon || s.telefony ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
          {ukon ? (
            <UkonRadku text={ukon} popis={`${ukon}: ${s.lod}, ${regata}`} plne={s.opravit} onPress={onPrihlaska} />
          ) : null}
          {s.telefony ? (
            <UkonRadku text={TELEFONY_NA_LOD} popis={`${TELEFONY_NA_LOD}: ${s.lod}, ${regata}`} onPress={onTelefony} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function UkonRadku({
  text,
  popis,
  plne,
  onPress,
}: {
  text: string;
  popis: string;
  plne?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={popis}
      style={({ pressed }) => [
        {
          minHeight: 44,
          paddingHorizontal: 14,
          borderRadius: 9,
          borderWidth: 1.5,
          borderColor: t.voda,
          backgroundColor: plne ? t.voda : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        },
        pressed && { opacity: 0.6 },
      ]}>
      <Text style={{ color: plne ? pismoNaVyplni(t, t.voda) : t.voda, fontWeight: '700', fontSize: 15 }}>{text}</Text>
    </Pressable>
  );
}

/**
 * Ikonka kalendáře na řádku (ZA7-6): kalendář s plusem, po zápisu
 * s fajfkou. Ikonka, ne druhé tlačítko s textem — *Přihlásit* je úkon,
 * kvůli kterému kapitán přišel, a nemá s ničím soupeřit. Cíl 44 pt.
 */
function IkonkaKalendare({
  stav,
  nazev,
  onPress,
}: {
  stav: Exclude<StavIkonky, null>;
  nazev: string;
  onPress: () => void;
}) {
  const t = useTheme();
  const barva = stav === 'pridano' ? t.stavVypsany : stav === 'zmena' ? t.vystraha : t.voda;
  const popis =
    stav === 'pridano'
      ? `${nazev}: appka ji už do kalendáře telefonu zapsala`
      : stav === 'zmena'
        ? `Termín ${nazev} se změnil, přidat znovu do kalendáře`
        : `Přidat ${nazev} do kalendáře telefonu`;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={popis}
      style={({ pressed }) => [
        {
          width: 44,
          height: 44,
          borderRadius: 9,
          borderWidth: 1.5,
          borderColor: stav === 'pridat' ? t.linka : barva,
          alignItems: 'center',
          justifyContent: 'center',
        },
        pressed && { opacity: 0.6 },
      ]}>
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={barva} strokeWidth={2}>
        <Rect x={3} y={5} width={18} height={16} rx={2} />
        <Path d="M3 10h18M8 3v4M16 3v4" />
        {stav === 'pridano' ? (
          <Path d="M8.5 15.5l2.5 2.5 4.5-5" />
        ) : stav === 'zmena' ? (
          <Path d="M12 13v3M12 18.5v.5" />
        ) : (
          <Path d="M12 13v5M9.5 15.5h5" />
        )}
      </Svg>
    </Pressable>
  );
}
