import { useRouter } from 'expo-router';
import { Linking, Pressable, Text, View } from 'react-native';

import { Karta, Stav } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { ZavodShrnuti } from '@/lib/api';
import { rozsah } from '@/lib/datum';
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

  return (
    <>
      {zavody.map((z, i) => {
        const prihlaska = radekPrihlasky(z, dnes);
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
