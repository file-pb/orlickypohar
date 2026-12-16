import type { ReactNode } from 'react';
import { Pressable, Switch, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/** Popisek, pole a případná věta pod ním. */
export function TextovePole({
  popisek,
  dodatek,
  poznamka,
  ...vstup
}: TextInputProps & { popisek: string; dodatek?: string; poznamka?: string }) {
  const t = useTheme();
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={{ color: t.text, fontWeight: '600' }}>
        {popisek}
        {dodatek ? <Text style={{ color: t.tlumeny, fontWeight: '400' }}> {dodatek}</Text> : null}
      </Text>
      <TextInput
        accessibilityLabel={popisek}
        placeholderTextColor={t.tlumeny}
        {...vstup}
        style={[
          {
            color: t.text,
            backgroundColor: t.papir,
            borderWidth: 1,
            borderColor: t.hranicePole,
            borderRadius: 9,
            minHeight: 48,
            paddingHorizontal: 12,
            paddingVertical: 10,
            marginTop: 6,
            fontSize: 16,
          },
          vstup.multiline ? { minHeight: 76, textAlignVertical: 'top' } : null,
        ]}
      />
      {poznamka ? <Text style={{ color: t.tlumeny, fontSize: 13, marginTop: 4 }}>{poznamka}</Text> : null}
    </View>
  );
}

/** Jedna z několika možností: kolečko a text, terčem je celá řádka. */
export function Volby<H extends string>({
  popisek,
  moznosti,
  vybrana,
  naVyber,
}: {
  popisek: string;
  moznosti: readonly { hodnota: H; text: string }[];
  vybrana: H | null;
  naVyber: (h: H) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ marginTop: 12 }} accessibilityRole="radiogroup" accessibilityLabel={popisek}>
      <Text style={{ color: t.text, fontWeight: '600' }}>{popisek}</Text>
      {moznosti.map((m) => {
        const je = m.hodnota === vybrana;
        return (
          <Pressable
            key={m.hodnota}
            onPress={() => naVyber(m.hodnota)}
            accessibilityRole="radio"
            accessibilityState={{ checked: je }}
            accessibilityLabel={m.text}
            style={({ pressed }) => ({
              minHeight: 44,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              opacity: pressed ? 0.6 : 1,
            })}>
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                borderWidth: 2,
                borderColor: je ? t.voda : t.hranicePole,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              {je ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.voda }} /> : null}
            </View>
            <Text style={{ color: t.text, fontSize: 16, flex: 1 }}>{m.text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Rozklepnutí: co většina lidí nemění, je schované pod jedním řádkem. */
export function Rozbal({
  text,
  otevreno,
  naPrepnuti,
  children,
}: {
  text: string;
  otevreno: boolean;
  naPrepnuti: () => void;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <View>
      <Pressable
        onPress={naPrepnuti}
        accessibilityRole="button"
        accessibilityState={{ expanded: otevreno }}
        style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
        <Text style={{ color: t.voda, fontSize: 15, fontWeight: '600' }}>
          {otevreno ? '▾' : '▸'} {text}
        </Text>
      </Pressable>
      {otevreno ? children : null}
    </View>
  );
}

/** Člověk z lodi s přepínačem jede / nejede (PL1-4). Terčem je celá řádka. */
export function ClenSPrepinacem({
  jmeno,
  popis,
  jede,
  naPrepnuti,
  naOdebrani,
}: {
  jmeno: string;
  popis: string;
  jede: boolean;
  /** Bez něj je řádek zamčený: kapitán jede vždycky. */
  naPrepnuti?: () => void;
  /** Podržení řádku (ZA2-7); jen u toho, koho kapitán odebrat smí. */
  naOdebrani?: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={naPrepnuti}
      onLongPress={naOdebrani}
      disabled={!naPrepnuti}
      // Podržení čtečka obrazovky nenabídne sama.
      accessibilityActions={naOdebrani ? [{ name: 'odebrat', label: 'Odebrat z lodi' }] : undefined}
      onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'odebrat' ? naOdebrani?.() : undefined)}
      accessibilityRole="switch"
      accessibilityState={{ checked: jede, disabled: !naPrepnuti }}
      accessibilityLabel={`${jmeno} jede`}
      style={({ pressed }) => ({
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderBottomWidth: 1,
        borderBottomColor: t.linka,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ flex: 1, paddingVertical: 6 }}>
        <Text style={{ color: t.text, fontSize: 16 }}>{jmeno}</Text>
        {popis ? <Text style={{ color: t.tlumeny, fontSize: 13 }}>{popis}</Text> : null}
      </View>
      <Text style={{ color: jede ? t.text : t.tlumeny, fontSize: 14 }}>{jede ? 'jede' : 'nejede'}</Text>
      <Switch
        value={jede}
        disabled={!naPrepnuti}
        onValueChange={naPrepnuti}
        trackColor={{ false: t.linka, true: t.voda }}
        thumbColor={t.papir}
        ios_backgroundColor={t.linka}
        // React Native dává přepínači na iOS `flex-start`, takže by visel
        // nad středem řádku.
        style={{ alignSelf: 'center' }}
      />
    </Pressable>
  );
}
