import { View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import type { StavPolohy } from '@/lib/stavba/poloha';

/**
 * <b>Tečka stavu polohy</b> (TR8, konzilium `stavitel-trati` bod 5,
 * rozhodnuto 14. 12. 2026): plný disk = dobrá, kroužek = nepřesná,
 * kroužek s diagonálou = pípnout nejde. 20 dp.
 *
 * <b>Tvar nese význam, barva je jen druhý kanál.</b> Výstražná a zrušená
 * barva mají mezi sebou kontrast 1,09:1, při protanopii 1,00:1, takže
 * barva sama nestačí. Podle konzilia se tvary už nikdy nesmějí změnit ani
 * prohodit — kdo se je jednou naučil, čte je bez čtení.
 */
export const VELIKOST_TECKY = 20;

export function TeckaPolohy({ stav }: { stav: StavPolohy }) {
  const t = useTheme();
  const barva = stav === 'dobra' ? t.stavVypsany : stav === 'nepresna' ? t.vystraha : t.stavZruseny;
  const d = VELIKOST_TECKY;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        width: d,
        height: d,
        borderRadius: d / 2,
        borderWidth: stav === 'dobra' ? 0 : 2.5,
        borderColor: barva,
        backgroundColor: stav === 'dobra' ? barva : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
      {stav === 'nejde' ? (
        <View style={{ width: d, height: 2.5, backgroundColor: barva, transform: [{ rotate: '-45deg' }] }} />
      ) : null}
    </View>
  );
}
