import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { pruhUznani, type UznaniVerejne } from '@/lib/uznani-pruh';

/**
 * Pruh nad pořadím regaty: <b>předběžné</b> přerušovaný obrys, uznané
 * plný v barvě vody — jako na webu. Rozlišení nestojí jen na barvě,
 * liší se i obrys a první slovo.
 */
export function PruhUznani({
  uznani,
  poznamka,
}: {
  uznani: UznaniVerejne | null | undefined;
  poznamka?: string | null;
}) {
  const t = useTheme();
  const p = pruhUznani(uznani, poznamka);
  const uznane = p.druh === 'uznane';
  return (
    <View
      accessibilityRole="summary"
      style={[
        s.pruh,
        {
          borderColor: uznane ? t.voda : t.tlumeny,
          borderStyle: uznane ? 'solid' : 'dashed',
        },
      ]}>
      <Text style={{ color: uznane ? t.voda : t.text, fontWeight: '700' }}>{p.titulek}</Text>
      {p.radek ? <Text style={{ color: t.tlumeny, fontSize: 13 }}>{p.radek}</Text> : null}
      {p.poznamka ? (
        <Text style={{ color: t.text, fontSize: 13, fontStyle: 'italic' }}>{p.poznamka}</Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  pruh: { borderWidth: 2, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, gap: 2, marginTop: 12 },
});
