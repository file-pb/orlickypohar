import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import type { TratSpravy } from '@/lib/api';
import { DUVODY_VRACENI, fazePrijeti, type Podminka } from '@/lib/stavba/prijeti';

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
  znameni = null,
  bezSignalu = false,
  dalsi = null,
}: {
  trat: TratSpravy;
  podminky: Podminka[];
  posila: boolean;
  /** Pomocník u cíle o trati nerozhoduje (rozhodnutí 10). */
  pomocnik: boolean;
  posun: (krok: 'hotovo' | 'prijeti' | 'vraceni', duvod?: string) => void;
  prestavba: () => void;
  keStartu: () => void;
  /** Čas vyzývacího znamení, když už padlo — trať se pak měnit nesmí (E1). */
  znameni?: string | null;
  /** Přijetí nejde frontou (bod 7 závěru), bez signálu je neaktivní. */
  bezSignalu?: boolean;
  /** Další rozjížďka, která zatím trať nemá (R22). */
  dalsi?: number | null;
}) {
  const t = useTheme();
  const faze = fazePrijeti(trat);
  const [vraci, setVraci] = useState(false);
  const [duvod, setDuvod] = useState<string>(DUVODY_VRACENI[0]);
  const [vlastni, setVlastni] = useState('');
  const [prestavuje, setPrestavuje] = useState(false);
  const [dalsiStejne, setDalsiStejne] = useState(false);

  const stitek = {
    stavi: { text: 'Staví se', barva: t.tlumeny },
    vraceno: { text: 'Vráceno', barva: t.vystraha },
    ceka: { text: trat.smiPrijmout ? 'Hotovo, čeká na tebe' : 'Hotovo, čeká na rozhodčího', barva: t.voda },
    prijato: { text: 'Přijato', barva: t.stavVypsany },
  }[faze];
  const okraj = faze === 'vraceno' ? t.vystraha : faze === 'prijato' ? t.stavVypsany : t.linka;

  const Tlacitko = ({
    text,
    onPress,
    barva = t.voda,
    obrys = false,
    label,
    vypnuto = false,
  }: {
    text: string;
    onPress: () => void;
    barva?: string;
    obrys?: boolean;
    label?: string;
    vypnuto?: boolean;
  }) => (
    <Pressable
      disabled={posila || vypnuto}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label ?? text}
      style={({ pressed }) => [
        s.tlacitko,
        obrys
          ? { borderWidth: 1.5, borderColor: barva, backgroundColor: 'transparent' }
          : { backgroundColor: barva },
        { opacity: posila || vypnuto ? 0.4 : pressed ? 0.7 : 1 },
      ]}>
      <Text style={[s.tlacitkoText, { color: obrys ? barva : '#fff' }]}>{text}</Text>
    </Pressable>
  );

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
          <Tlacitko
            text={trat.cisloRozjizdky ? `Ke startu ${trat.cisloRozjizdky}. rozjížďky ›` : 'Ke startu rozjížďky ›'}
            barva={t.stavVypsany}
            onPress={keStartu}
          />
          {dalsi && trat.smiPrestavet && !pomocnik ? (
            /* <b>Přestavba a přiřazení na jednom místě</b> (R22): mezi
               rozjížďkami rozhodčí neřeší „trať", ale „jak pojede další".
               Stejně = klon na týchž bójích, přijatý rovnou; přestavět =
               klon otevřený ke stavbě. Odjetá trať zůstává, jak se jela. */
            <View style={[s.dalsi, { borderTopColor: t.linka }]}>
              <Text style={[s.sekce, { color: t.tlumeny }]}>{dalsi}. ROZJÍŽĎKA</Text>
              {dalsiStejne ? (
                <Text style={[s.veta, { color: t.text }]}>
                  ✓ {dalsi}. rozjížďka pojede tuhle trať. Je rovnou přijatá — stejné bóje, nic se nepípá.
                </Text>
              ) : prestavuje ? (
                <>
                  <Text style={[s.veta, { color: t.tlumeny }]}>
                    Vznikne kopie na týchž bójích a otevře se ke stavbě — přesuneš jen to, co se
                    mění. Trať, podle které se už jelo, zůstane, jak byla.
                  </Text>
                  <View style={s.dvojice}>
                    <View style={{ flex: 1 }}>
                      <Tlacitko text="Zpět" obrys barva={t.text} onPress={() => setPrestavuje(false)} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Tlacitko text="Přestavět" obrys barva={t.vystraha} onPress={prestavba} />
                    </View>
                  </View>
                </>
              ) : (
                <>
                  <Text style={[s.veta, { color: t.tlumeny }]}>
                    Zatím trať nemá. Pojede se stejně, nebo se přestaví?
                  </Text>
                  <Tlacitko text={`Jet stejně i ve ${dalsi}. rozjížďce`} obrys barva={t.voda} onPress={() => setDalsiStejne(true)} />
                  <View style={{ marginTop: 10 }}>
                    <Tlacitko text={`Přestavět pro ${dalsi}. rozjížďku…`} obrys barva={t.text} onPress={() => setPrestavuje(true)} />
                  </View>
                </>
              )}
            </View>
          ) : trat.smiPrestavet && !pomocnik ? (
            prestavuje ? (
              <View style={{ marginTop: 10 }}>
                <Text style={[s.veta, { color: t.tlumeny }]}>
                  Veřejně se tím řekne, že se trať přestavuje. Podle odjeté se už jelo, takže se
                  nepřepíše — vznikne nová a stará zůstane přijatá.
                </Text>
                <View style={s.dvojice}>
                  <View style={{ flex: 1 }}>
                    <Tlacitko text="Nechat zamčené" obrys barva={t.text} onPress={() => setPrestavuje(false)} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Tlacitko text="Ano, odemkni" obrys barva={t.vystraha} onPress={prestavba} />
                  </View>
                </View>
              </View>
            ) : (
              <View style={{ marginTop: 10 }}>
                <Tlacitko text="Odemknout na přestavbu…" obrys barva={t.tlumeny} onPress={() => setPrestavuje(true)} />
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
              <Tlacitko text="Zpět" obrys barva={t.text} onPress={() => setVraci(false)} />
            </View>
            <View style={{ flex: 1 }}>
              <Tlacitko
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
                  style={[s.znak, { color: p.ok ? t.stavVypsany : p.ceka ? t.vystraha : t.stavZruseny }]}
                  accessibilityLabel={p.ok ? 'splněno' : 'chybí'}>
                  {p.ok ? '✓' : p.ceka ? '◷' : '✗'}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.text }}>{p.veta}</Text>
                  {p.pozn ? <Text style={[s.pozn, { color: t.tlumeny }]}>{p.pozn}</Text> : null}
                </View>
              </View>
            ))}
          </View>

          {faze === 'ceka' ? (
            trat.smiPrijmout && !pomocnik ? (
              znameni ? (
                /* <b>E1</b> (bod 7 závěru, 8 : 0): po vyzývacím znamení
                   se trať pro rozjížďku měnit nesmí (ZPJ 27.1). Obrazovka
                   to řekne větou, ne odmítnutím od serveru. */
                <View style={[s.duvod, { backgroundColor: t.zvyrazneni, borderColor: t.vystraha }]}>
                  <Text style={{ color: t.text, fontSize: 16, fontWeight: '600' }}>
                    Po vyzývacím znamení ({znameni}) se trať pro {trat.cisloRozjizdky ?? 2}. rozjížďku
                    měnit nesmí.
                  </Text>
                </View>
              ) : (
                /* <b>Vrátit… pod Přijmout</b> (závěr, drobnosti): hlavní
                   úkon přes celou šířku, vrácení pod ním, ne vedle —
                   vedle se do něj na vodě strefuje palec. */
                <>
                  <Tlacitko
                    text="Přijmout trať"
                    barva={t.stavVypsany}
                    vypnuto={bezSignalu}
                    onPress={() => posun('prijeti')}
                  />
                  {bezSignalu ? (
                    <Text style={[s.veta, { color: t.tlumeny, marginTop: 8, marginBottom: 0 }]}>
                      Bez signálu přijmout nejde. Přijetí se nedává do fronty — pozdě doručené by
                      z platné trati udělalo důvod k nápravě. Přijmi ji, až chytíš signál.
                    </Text>
                  ) : null}
                  <View style={{ marginTop: 10 }}>
                    <Tlacitko text="Vrátit…" obrys barva={t.text} onPress={() => setVraci(true)} label="Vrátit staviteli s důvodem" />
                  </View>
                </>
              )
            ) : (
              <Text style={[s.veta, { color: t.tlumeny }]}>
                Hotovo je nahlášené. Trať teď prohlíží rozhodčí — přijme ji, nebo vrátí s důvodem.
              </Text>
            )
          ) : trat.smiHlasitHotovo ? (
            <Tlacitko
              text={faze === 'vraceno' ? 'Opraveno, hlásit hotovo' : 'Hlásit hotovo'}
              onPress={() => posun('hotovo')}
            />
          ) : null}
        </>
      )}
    </View>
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
  dalsi: { borderTopWidth: 1, marginTop: 14, paddingTop: 12 },
  sekce: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, marginBottom: 6 },
  cipy: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  cip: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 12, minHeight: 44, justifyContent: 'center' },
  pole: { borderWidth: 1.5, borderRadius: 10, padding: 10, fontSize: 16, marginBottom: 8 },
});
