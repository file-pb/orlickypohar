import { Platform, Pressable, Share } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://orlickypohar.klihovka.cz';

/**
 * <b>Sdílení jednou větou a odkazem na tutéž stránku webu</b> (konzilium
 * rozcestníku appky, 9. 12. 2026). Do té doby se výsledky sdílely
 * screenshotem a z něj nevedla žádná cesta zpátky k poháru.
 *
 * Ikona 44 pt v řádce nadpisu, ne tlačítko pod ní (`2-design`); slovo
 * *Sdílet* je to, kterým mluví systémová nabídka (`4-jazyk`). Jen pro
 * čtenáře — do řízení regaty nepatří.
 *
 * Android `url` nezná, takže tam odkaz jede ve zprávě. iOS ho dostane
 * zvlášť, aby z něj Zprávy a Mail udělaly náhled stránky.
 */
export function Sdilet({ veta, cesta }: { veta: string; cesta: string }) {
  const t = useTheme();
  const url = `${WEB}${cesta}`;

  const sdilej = () => {
    void Share.share(
      Platform.OS === 'ios' ? { message: veta, url } : { message: `${veta}\n${url}` },
    ).catch(() => {});
  };

  return (
    <Pressable
      onPress={sdilej}
      accessibilityRole="button"
      accessibilityLabel="Sdílet"
      hitSlop={4}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}>
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 3v12M7.5 7.5 12 3l4.5 4.5M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2"
          stroke={t.voda}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}

/** Rok do věty jen tehdy, když už není ve jménu („Orlický pohár 2026"). */
export function sRokem(nazev: string, datum: string | null | undefined): string {
  const rok = datum?.slice(0, 4);
  return rok && /^\d{4}$/.test(rok) && !nazev.includes(rok) ? `${nazev} ${rok}` : nazev;
}
