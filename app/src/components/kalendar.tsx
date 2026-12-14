import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { Karta, Stav } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { ZavodShrnuti } from '@/lib/api';
import { rozsah } from '@/lib/datum';
import { kalendarDostupny, nactiPamet, pridejDoKalendare } from '@/lib/kalendar-mobilu';
import { stavIkonky, type PametKalendare, type StavIkonky } from '@/lib/kalendar-udalost';
import { pismoNaVyplni } from '@/lib/kontrast';
import { radekPrihlasky, VETA_AZ_VYPISE } from '@/lib/sledovani';

const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://orlickypohar.klihovka.cz';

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
 * <b>Mezistav ZA2-4</b> (rozhodnuto 15. 12. 2026 podle doporučení ZA2-a):
 * dokud oblast přihlášek nevydá API pro nativní formulář, tlačítko otevře
 * přihlášku té regaty na webu. Ten ji ukáže i nepřihlášenému, přes
 * přihlášení (ZA2-2).
 *
 * Pravidlo „sdílet až po třetí kopii" (`AGENTS.md`) tu neplatí doslova:
 * tohle není abstrakce postavená ze dvou vzorků, je to tentýž kus
 * přesunutý na jedno místo.
 */
export function Kalendar({
  slug,
  zavody,
  zvyraznitPrvni,
}: {
  slug: string;
  zavody: ZavodShrnuti[];
  /** Na úvodu je první řádek nejbližší regata, s rámečkem (ZA7-4). */
  zvyraznitPrvni?: boolean;
}) {
  const t = useTheme();
  const router = useRouter();
  const dnes = new Date();
  // <b>Přidat do kalendáře</b> (ZA7-6): jen v telefonu, který nativní
  // modul má — se starším balíčkem je ikonka schovaná.
  const [pamet, setPamet] = useState<PametKalendare | null>(() =>
    kalendarDostupny() ? nactiPamet() : null,
  );
  const dnesIso = `${dnes.getFullYear()}-${String(dnes.getMonth() + 1).padStart(2, '0')}-${String(dnes.getDate()).padStart(2, '0')}`;

  async function pridej(z: ZavodShrnuti) {
    try {
      const v = await pridejDoKalendare(slug, z);
      if (v.ok) setPamet(v.pamet);
      else Alert.alert('Do kalendáře se to nezapsalo', v.proc);
    } catch (e) {
      Alert.alert('Do kalendáře se to nezapsalo', (e as Error).message);
    }
  }

  return (
    <>
      {zavody.map((z, i) => {
        const prihlaska = radekPrihlasky(z, dnes);
        const ikonka = pamet ? stavIkonky(pamet, slug, z, dnesIso) : null;
        return (
          <Karta
            key={z.slug}
            obrys={zvyraznitPrvni && i === 0 ? t.voda : undefined}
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
                    ikonka === 'pridano'
                      ? Alert.alert(z.nazev, 'Regata už je v kalendáři telefonu.')
                      : void pridej(z)
                  }
                />
              ) : null}
              {prihlaska === 'prihlasit' ? (
                <Pressable
                  onPress={() =>
                    void Linking.openURL(
                      `${WEB}/serie/${encodeURIComponent(slug)}/zavody/${encodeURIComponent(z.slug)}/prihlaska`,
                    )
                  }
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
            {prihlaska === 'az-vypise' ? (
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
                {VETA_AZ_VYPISE}
              </Text>
            ) : null}
          </Karta>
        );
      })}
    </>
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
      ? `${nazev} je v kalendáři telefonu`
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
