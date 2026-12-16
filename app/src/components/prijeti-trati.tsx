import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import type { TratSpravy } from '@/lib/api';
import { DUVODY_VRACENI, fazePrijeti, zamekJizdy, type Podminka } from '@/lib/stavba/prijeti';

/**
 * Blok „Přijetí trati" nahoře ve staviteli (Filip, 4. 12. 2026).
 *
 * <b>Stejnou obrazovku otevře stavitel na lodi i rozhodčí na břehu</b>
 * a liší se jen tím, co smí klepnout — to říká server (`smi*`). Mapka
 * a seznam průjezdů pod blokem zůstávají, jak jsou: rozhodčí se dívá na
 * totéž, co stavitel staví, a rozhoduje nad tím.
 *
 * Tvar podle bloku Uznání (`docs/konzilium/uznani-vysledku/navrh/Uznani.html`):
 * štítek stavu, seznam podmínek se stavem každé, jedno hlavní tlačítko.
 * Podmínky přijetí neblokují — rozhodčí vidí, co chybí, a rozhodne sám.
 */
export function PrijetiTrati({
  trat,
  podminky,
  posila,
  pomocnik,
  posun,
  prestavba,
  keStartu,
}: {
  trat: TratSpravy;
  podminky: Podminka[];
  posila: boolean;
  /** Pomocník u cíle o trati nerozhoduje (rozhodnutí 10). */
  pomocnik: boolean;
  posun: (krok: 'hotovo' | 'prijeti' | 'vraceni', duvod?: string) => void;
  prestavba: () => void;
  keStartu: () => void;
}) {
  const t = useTheme();
  const faze = fazePrijeti(trat);
  const [vraci, setVraci] = useState(false);
  const [duvod, setDuvod] = useState<string>(DUVODY_VRACENI[0]);
  const [vlastni, setVlastni] = useState('');
  const [prestavuje, setPrestavuje] = useState(false);

  const stitek = {
    stavi: { text: 'Staví se', barva: t.tlumeny },
    vraceno: { text: 'Vráceno', barva: t.vystraha },
    ceka: { text: trat.smiPrijmout ? 'Hotovo, čeká na tebe' : 'Hotovo, čeká na rozhodčího', barva: t.voda },
    prijato: { text: 'Přijato', barva: t.stavVypsany },
  }[faze];
  const okraj = faze === 'vraceno' ? t.vystraha : faze === 'prijato' ? t.stavVypsany : t.linka;
  // TR7: dlaždice „Zamčeno, jede se N. rozjížďka" nad tlačítky.
  const zamek = zamekJizdy(trat.zamcenoJizdou);
  const pruhZamku = zamek ? (
    <View
      accessibilityRole="text"
      style={[s.zamek, { borderColor: t.vystraha, backgroundColor: t.zvyrazneni }]}>
      <Text style={[s.zamekText, { color: t.text }]}>🔒 {zamek}</Text>
    </View>
  ) : null;

  return (
    <View style={[s.blok, { backgroundColor: t.papir, borderColor: okraj, borderWidth: faze === 'stavi' || faze === 'ceka' ? 1 : 2 }]}>
      <View style={[s.stitek, { backgroundColor: t.zvyrazneni }]}>
        <Text style={[s.stitekText, { color: stitek.barva }]}>{stitek.text}</Text>
      </View>

      {faze === 'prijato' ? (
        <>
          <Text style={[s.nadpis, { color: t.text }]}>Trať je přijatá</Text>
          <Text style={[s.veta, { color: t.tlumeny }]}>
            {trat.prijal ? `Přijal ${trat.prijal}. ` : ''}Trať je zamčená a závodníci ji vidí v appce
            i na webu.
          </Text>
          {pruhZamku}
          <Tlacitko
            posila={posila}
            text={trat.cisloRozjizdky ? `Ke startu ${trat.cisloRozjizdky}. rozjížďky ›` : 'Ke startu rozjížďky ›'}
            barva={t.stavVypsany}
            onPress={keStartu}
          />
          {trat.smiPrestavet && !pomocnik ? (
            prestavuje ? (
              <View style={{ marginTop: 10 }}>
                <Text style={[s.veta, { color: t.tlumeny }]}>
                  Veřejně se tím řekne, že se trať přestavuje. Podle odjeté se už jelo, takže se
                  nepřepíše — vznikne nová a stará zůstane přijatá.
                </Text>
                <View style={s.dvojice}>
                  <View style={{ flex: 1 }}>
                    <Tlacitko posila={posila} text="Nechat zamčené" obrys barva={t.text} onPress={() => setPrestavuje(false)} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Tlacitko posila={posila} text="Ano, odemkni" obrys barva={t.vystraha} onPress={prestavba} />
                  </View>
                </View>
              </View>
            ) : (
              <View style={{ marginTop: 10 }}>
                <Tlacitko posila={posila} text="Odemknout na přestavbu…" obrys barva={t.tlumeny} onPress={() => setPrestavuje(true)} />
              </View>
            )
          ) : null}
        </>
      ) : vraci ? (
        <>
          <Text style={[s.nadpis, { color: t.text }]}>Co má stavitel dodělat?</Text>
          <View style={s.cipy}>
            {DUVODY_VRACENI.map((d) => {
              const vybrany = duvod === d && !vlastni.trim();
              return (
                <Pressable
                  key={d}
                  onPress={() => {
                    setDuvod(d);
                    setVlastni('');
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: vybrany }}
                  style={[s.cip, { borderColor: vybrany ? t.vystraha : t.linka }]}>
                  <Text style={{ color: vybrany ? t.vystraha : t.text, fontWeight: vybrany ? '600' : '400' }}>
                    {d}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={vlastni}
            onChangeText={setVlastni}
            placeholder="Nebo vlastními slovy…"
            placeholderTextColor={t.tlumeny}
            maxLength={200}
            style={[s.pole, { borderColor: t.linka, color: t.text }]}
          />
          <Text style={[s.veta, { color: t.tlumeny }]}>
            Stavitel to uvidí nahoře na své obrazovce hned, jak chytí signál.
          </Text>
          <View style={s.dvojice}>
            <View style={{ flex: 1 }}>
              <Tlacitko posila={posila} text="Zpět" obrys barva={t.text} onPress={() => setVraci(false)} />
            </View>
            <View style={{ flex: 1 }}>
              <Tlacitko
                posila={posila}
                text="Vrátit staviteli"
                obrys
                barva={t.stavZruseny}
                onPress={() => {
                  posun('vraceni', vlastni.trim() || duvod);
                  setVraci(false);
                }}
              />
            </View>
          </View>
        </>
      ) : (
        <>
          <Text style={[s.nadpis, { color: t.text }]}>
            {faze === 'vraceno' ? 'Rozhodčí chce opravu' : 'Přijetí trati'}
          </Text>
          {faze === 'vraceno' && trat.duvodVraceni ? (
            <View style={[s.duvod, { backgroundColor: t.zvyrazneni, borderColor: t.vystraha }]}>
              <Text style={{ color: t.text, fontSize: 16 }}>{trat.duvodVraceni}</Text>
            </View>
          ) : null}
          <View style={s.podminky}>
            {podminky.map((p, i) => (
              <View key={i} style={[s.podminka, i > 0 && { borderTopWidth: 1, borderTopColor: t.linka }]}>
                <Text
                  style={[
                    s.znak,
                    { color: p.ok ? t.stavVypsany : p.ceka || p.upozorneni ? t.vystraha : t.stavZruseny },
                  ]}
                  accessibilityLabel={p.ok ? 'splněno' : p.upozorneni ? 'upozornění' : 'chybí'}>
                  {p.ok ? '✓' : p.ceka ? '◷' : p.upozorneni ? '!' : '✗'}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.text }}>{p.veta}</Text>
                  {p.pozn ? <Text style={[s.pozn, { color: t.tlumeny }]}>{p.pozn}</Text> : null}
                </View>
              </View>
            ))}
          </View>

          {pruhZamku}
          {faze === 'ceka' && trat.smiPrijmout && !pomocnik && trat.procNejdePrijmout ? (
            <Text style={[s.veta, { color: t.text, fontWeight: '600' }]} accessibilityRole="alert">
              {trat.procNejdePrijmout}
            </Text>
          ) : null}
          {faze === 'ceka' ? (
            trat.smiPrijmout && !pomocnik ? (
              <View style={s.dvojice}>
                <View style={{ flex: 1 }}>
                  <Tlacitko posila={posila} text="Vrátit…" obrys barva={t.text} onPress={() => setVraci(true)} label="Vrátit staviteli s důvodem" />
                </View>
                {/* TR7: po vyzývacím znamení věta místo Přijmout trať;
                    server by přijetí odmítl touž větou. */}
                {!trat.procNejdePrijmout ? (
                  <View style={{ flex: 1 }}>
                    <Tlacitko posila={posila} text="Přijmout trať" barva={t.stavVypsany} onPress={() => posun('prijeti')} />
                  </View>
                ) : null}
              </View>
            ) : (
              <Text style={[s.veta, { color: t.tlumeny }]}>
                Hotovo je nahlášené. Trať teď prohlíží rozhodčí — přijme ji, nebo vrátí s důvodem.
              </Text>
            )
          ) : trat.smiHlasitHotovo ? (
            <Tlacitko
              posila={posila}
              text={faze === 'vraceno' ? 'Opraveno, hlásit hotovo' : 'Hlásit hotovo'}
              onPress={() => posun('hotovo')}
            />
          ) : null}
        </>
      )}
    </View>
  );
}

/**
 * <b>Mimo `PrijetiTrati` schválně.</b> Komponenta vyrobená při vykreslení
 * je pokaždé jiný typ, takže ji React odpojí a připojí znovu — a tady
 * vykresluje každá nová poloha. Stisk, do kterého se trefila, se ztratil
 * beze slova (proklik 15. 12. 2026). Hlídá to `testy/komponenty.test.ts`.
 */
function Tlacitko({
  posila,
  text,
  onPress,
  barva,
  obrys = false,
  label,
}: {
  posila: boolean;
  text: string;
  onPress: () => void;
  barva?: string;
  obrys?: boolean;
  label?: string;
}) {
  const t = useTheme();
  const vypln = barva ?? t.voda;
  return (
    <Pressable
      disabled={posila}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label ?? text}
      style={({ pressed }) => [
        s.tlacitko,
        obrys
          ? { borderWidth: 1.5, borderColor: vypln, backgroundColor: 'transparent' }
          : { backgroundColor: vypln },
        { opacity: posila ? 0.5 : pressed ? 0.7 : 1 },
      ]}>
      <Text style={[s.tlacitkoText, { color: obrys ? vypln : '#fff' }]}>{text}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  blok: { borderRadius: 14, padding: 14, marginBottom: 14 },
  stitek: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, marginBottom: 8 },
  stitekText: { fontSize: 13, fontWeight: '700' },
  nadpis: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  veta: { fontSize: 15, marginBottom: 10 },
  podminky: { marginBottom: 12 },
  podminka: { flexDirection: 'row', gap: 8, paddingVertical: 7 },
  znak: { width: 18, fontWeight: '700', fontSize: 16 },
  pozn: { fontSize: 13, marginTop: 1 },
  duvod: { borderRadius: 10, borderLeftWidth: 4, padding: 10, marginVertical: 6 },
  tlacitko: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  tlacitkoText: { fontSize: 17, fontWeight: '700' },
  dvojice: { flexDirection: 'row', gap: 10 },
  cipy: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  cip: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 12, minHeight: 44, justifyContent: 'center' },
  zamek: { borderWidth: 2, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10 },
  zamekText: { fontSize: 16, fontWeight: '700' },
  pole: { borderWidth: 1.5, borderRadius: 10, padding: 10, fontSize: 16, marginBottom: 8 },
});
