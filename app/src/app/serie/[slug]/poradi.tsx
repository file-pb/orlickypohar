import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { Sdilet } from '@/components/sdilet';
import { Chyba, Karta, Nacitani, Nadpis, Prazdno, Sekce } from '@/components/ui';
import { useData } from '@/hooks/use-data';
import { useTheme } from '@/hooks/use-theme';
import { useZmenaUctu } from '@/hooks/use-zmena-uctu';
import { nactiMojeLode, nactiPoradi, type PoradiLodi } from '@/lib/api';
import { body } from '@/lib/body';
import { jePrihlasen } from '@/lib/identita';
import { barvaTridy } from '@/lib/tridy';
import { ukazkaBezi } from '@/lib/ukazka';

/**
 * Průběžné pořadí. Na telefonu se tabulka devíti sloupců nevejde, a hlavně
 * je nepotřeba: čtenáře zajímá jméno lodi a body. Regaty jsou proto pod
 * řádkem jako řada čísel, ne jako sloupce.
 *
 * Přihlášený člověk z lodi má svou loď přilepenou nahoře: hledá v pořadí
 * jednu loď, a ta bývá v půlce seznamu. Páruje se podle názvu, protože
 * řádek pořadí id lodi nenese — import lodě páruje taky podle názvu.
 * Posun (▲2) je proti stavu před poslední regatou; po první regatě žádný
 * předchozí stav není, takže tam šipka prostě chybí.
 */
export default function Poradi() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const t = useTheme();
  const { data, chyba, nacita, obnov } = useData(() => nactiPoradi(slug), [slug]);

  // Nepřihlášený nebo bez lodi dostane null; chyba tady nesmí shodit pořadí.
  const { data: moje } = useData(() => nactiMojeLode().catch(() => null), []);
  // Rezerva vpravo nahoře na plovoucí Přihlásit, jako v `rocniky.tsx`:
  // bez ní leze řádek s ročníkem pod tlačítko. Po přihlášení zmizí s ním.
  const { data: ucet, obnov: obnovUcet } = useData(
    async () => ({ prihlasen: ukazkaBezi() || (await jePrihlasen()) }),
    [],
  );
  useZmenaUctu(obnovUcet);
  const mojeNazvy = new Set((moje ?? []).map((l) => l.nazev));
  const pripnute =
    data?.kategorie.flatMap((k) =>
      k.lode.filter((l) => mojeNazvy.has(l.lod)).map((l) => ({ kategorie: k.kategorie, lod: l })),
    ) ?? [];

  // <b>Přepínač kategorií nahoře</b> (Filip, 10. 12. 2026: *„někdo si
  // klepne rovnou do té svý"*). Bez něj se ke druhé kategorii došlo jen
  // scrollováním přes celou první, a že pod Race něco je, nikomu nedošlo.
  // Výchozí je kategorie vlastní lodi; kdo žádnou nemá, vidí všechno.
  // `undefined` znamená „ještě nevybral", `null` je Vše.
  const [vybrana, setVybrana] = useState<string | null | undefined>(undefined);
  const neprazdne = data?.kategorie.filter((k) => k.lode.length > 0) ?? [];
  const chtena = vybrana === undefined ? (pripnute[0]?.kategorie ?? null) : vybrana;
  const kategorie = neprazdne.some((k) => k.kategorie === chtena) ? chtena : null;

  const prazdno = data?.kategorie.every((k) => k.lode.length === 0) ?? false;

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
      stickyHeaderIndices={[1]}
      refreshControl={<RefreshControl refreshing={false} onRefresh={obnov} tintColor={t.voda} />}>

      {/* Děti ScrollView mají pevné pořadí kvůli stickyHeaderIndices:
          0 hlavička, 1 přilepená vlastní loď, 2 zbytek. */}
      <View>
        {nacita ? <Nacitani /> : null}
        {chyba ? <Chyba text={chyba} onZkusZnovu={obnov} /> : null}
        {data ? (
          // Sdílet na konci bloku nadpisu, ne v jeho první řádce: tu vpravo
          // zabírá plovoucí Přihlásit a tři tečky. Ikona stojí dole u ročníku
          // a její sloupec nahradí 44 bodů, které Nadpis jinak nechává tečkám.
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}>
              <Nadpis
                // Ikona Sdílet vpravo už drží 44 bodů na tři tečky; tady se
                // přidává jen zbytek na Přihlásit (150 celkem, jako jinde).
                odsazeniVpravo={ucet && !ucet.prihlasen ? 106 : 0}
                tlumene={`${data.nazev} · po ${data.zastavky.length} ${
                  data.zastavky.length === 1 ? 'odjeté regatě' : 'odjetých regatách'
                }`}>
                Průběžné pořadí
              </Nadpis>
            </View>
            <View style={{ marginBottom: 4 }}>
              <Sdilet veta={`${data.nazev} — průběžné pořadí`} cesta={`/serie/${slug}/poradi`} />
            </View>
          </View>
        ) : null}
        {neprazdne.length > 1 ? (
          <PrepinacKategorii
            kategorie={neprazdne.map((k) => k.kategorie)}
            vybrana={kategorie}
            onVyber={setVybrana}
          />
        ) : null}
      </View>

      {/* Přilepený blok jede pod plovoucími tlačítky (Přihlásit, nabídka),
          která sahají ~64 bodů od horního okraje. Okraj je pevný, ne podle
          toho, jestli blok zrovna drží nahoře — přepínání by seznamem škubalo.
          Štítek sedí vlevo v tom okraji, tlačítka jsou vpravo. */}
      <View style={{ backgroundColor: t.pozadi, paddingTop: pripnute.length ? 44 : 0 }}>
        {pripnute.map(({ kategorie, lod }) => (
          <View key={`${kategorie}-${lod.lod}`}>
            <Text style={{ color: t.tlumeny, fontSize: 12, marginBottom: 4 }}>
              {`Tvoje loď · ${kategorie}`}
            </Text>
            <Radek lod={lod} moje />
          </View>
        ))}
      </View>

      {data ? (
        <>
          {prazdno ? <Prazdno text="Zatím není odjetá žádná regata." /> : null}

          {neprazdne.map((k) =>
            kategorie !== null && k.kategorie !== kategorie ? null : (
              <View key={k.kategorie}>
                <Sekce>{k.kategorie}</Sekce>
                {k.lode.map((l) => (
                  <Radek key={l.lod} lod={l} moje={mojeNazvy.has(l.lod)} />
                ))}
              </View>
            ),
          )}

          <Text style={{ color: t.tlumeny, fontSize: 13, marginTop: 16 }}>
            Vítěz regaty má nula bodů, takže vyhrává nejnižší součet. Velké číslo je součet
            po škrtu nejhoršího závodu, malé je součet všeho — rozhodčí vede obojí.
          </Text>
        </>
      ) : null}
    </ScrollView>
  );
}

/**
 * Pilulky na jedné řádce, při víc kategoriích posuvné do strany. Terč
 * 44 bodů (`tools/kontrola-dotyku.py`); tečka nese barvu třídy, kterou
 * kategorie má i na webu a na tabuli.
 */
function PrepinacKategorii({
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

function Radek({ lod, moje = false }: { lod: PoradiLodi; moje?: boolean }) {
  const t = useTheme();

  return (
    <Karta obrys={moje ? t.voda : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: t.tlumeny, width: 28, fontVariant: ['tabular-nums'] }}>
          {lod.poradiPoSkrtu}.
        </Text>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontWeight: '600' }}>{lod.lod}</Text>
          {lod.majitel ? (
            <Text style={{ color: t.tlumeny, fontSize: 12 }}>{lod.majitel}</Text>
          ) : null}
          <Posun ted={lod.poradiPoSkrtu} pred={lod.poradiPred} />
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text
            style={{ color: t.text, fontWeight: '700', fontSize: 18, fontVariant: ['tabular-nums'] }}>
            {lod.bodyPoSkrtu}
          </Text>
          <Text style={{ color: t.tlumeny, fontSize: 12 }}>z {body(lod.body)}</Text>
        </View>
      </View>

      {/* Regaty jako řada čísel. Prázdné místo znamená, že tam loď nestartovala. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, gap: 6 }}>
        {lod.zastavky.map((b, i) => (
          <Text
            key={i}
            style={{
              color: b === null ? t.linka : t.tlumeny,
              fontSize: 12,
              fontVariant: ['tabular-nums'],
              minWidth: 18,
              textAlign: 'center',
            }}>
            {b ?? '—'}
          </Text>
        ))}
      </View>
    </Karta>
  );
}

/**
 * Posun proti pořadí před poslední regatou. Jako na webu bez nové barvy:
 * směr nese šipka, ne zelená a červená. Beze změny nebo bez předchozího
 * stavu (první regata) se neukazuje nic.
 */
function Posun({ ted, pred }: { ted: number; pred?: number | null }) {
  const t = useTheme();
  if (pred == null || pred === ted) return null;
  const o = Math.abs(pred - ted);
  const mist = o === 1 ? 'místo' : o < 5 ? 'místa' : 'míst';
  const vys = pred > ted;
  return (
    <Text
      style={{ color: t.tlumeny, fontSize: 12, fontVariant: ['tabular-nums'] }}
      accessibilityLabel={`O ${o} ${mist} ${vys ? 'výš' : 'níž'}, předtím ${pred}.`}>
      {vys ? '▲' : '▼'} {o} · předtím {pred}.
    </Text>
  );
}
