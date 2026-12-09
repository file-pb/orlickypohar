import { Pressable, ScrollView, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { barvaTridy } from '@/lib/tridy';

/**
 * Pilulky na jedné řádce, při víc kategoriích posuvné do strany. Terč
 * 44 bodů (`tools/kontrola-dotyku.py`); tečka nese barvu třídy, kterou
 * kategorie má i na webu a na tabuli. Pořadí seriálu a výsledky regaty
 * (jen čtenářská větev; Filip, 10. 12. 2026).
 */
export function PrepinacKategorii({
  kategorie,
  vybrana,
  onVyber,
}: {
  kategorie: string[];
  vybrana: string | null;
  onVyber: (k: string | null) => void;
}) {
  const t = useTheme();
  const volby: { klic: string | null; text: string }[] = [
    { klic: null, text: 'Vše' },
    ...kategorie.map((k) => ({ klic: k, text: k })),
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      style={{ marginHorizontal: -16, marginTop: 4 }}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
      {volby.map((v) => {
        const tato = v.klic === vybrana;
        const tecka = v.klic ? barvaTridy(v.klic, t) : null;
        return (
          <Pressable
            key={v.klic ?? '*'}
            onPress={() => onVyber(v.klic)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tato }}
            accessibilityLabel={v.klic ? `Kategorie ${v.text}` : 'Všechny kategorie'}
            style={({ pressed }) => ({
              minHeight: 44,
              paddingHorizontal: 16,
              borderRadius: 22,
              // Vybraná je obtažená, ne vyplněná: na plné modré by tmavá
              // tečka Nad7m zmizela (simulátor, 10. 12. 2026).
              borderWidth: tato ? 2.5 : 1.5,
              borderColor: tato ? t.voda : t.linka,
              backgroundColor: tato ? t.papir : 'transparent',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              opacity: pressed ? 0.6 : 1,
            })}>
            {tecka ? (
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: tecka,
                }}
              />
            ) : null}
            <Text
              style={{
                color: tato ? t.voda : t.text,
                fontWeight: tato ? '700' : '600',
                fontSize: 15,
              }}>
              {v.text}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
