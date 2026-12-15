import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';

import { Akce, Karta, Nacitani, Nadpis, Radek, Sekce } from '@/components/ui';
import { ServerNeodpovidaKarta, useOpakovani } from '@/components/neodpovida';
import { useTheme } from '@/hooks/use-theme';
import { nactiMujPohar, type MujPohar } from '@/lib/api';
import { coUkazat } from '@/lib/neodpovida';
import { datum } from '@/lib/datum';
import {
  VETA_NIC_NEMUSIS,
  kdoRozhoduje,
  stavNaRegate,
  stitekStavu,
} from '@/lib/slovnik-kapitana';

const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://orlickypohar.klihovka.cz';

/**
 * Lodě přihlášeného a jejich stav v poháru — tentýž, co ukazuje web
 * v Mých lodích (`GET /ja/pohar`, konzilium vstup kapitána, ZAVER bod 1:
 * „Appka ukáže tentýž stav“). Do 6. 12. 2026 tu stála jen role a kapitán
 * se o svém schválení nedozvěděl nikde.
 *
 * Odtud kapitán i posádka párují telefony.
 *
 * <b>Vydávat smí každý, kdo je na lodi</b> — majitel, kapitán i posádka
 * (server to kontroluje v `KliceSprava.SmiVydavatAsync`). Fanoušek tu loď
 * vidí, ale bez odkazu na klíče: nabídnout tlačítko, které skončí
 * odmítnutím, je horší než ho nenabídnout.
 */
export default function MojeLode() {
  const t = useTheme();
  const [pohar, setPohar] = useState<MujPohar | null>(null);
  const [nacita, setNacita] = useState(true);
  // Chyba jako taková, ne její zpráva: podle druhu se rozhoduje, jestli
  // je to „server neodpovídá", nebo něco jiného (`coUkazat`).
  const [chyba, setChyba] = useState<unknown>(null);
  // Věta po přidání do posádky kódem z QR (`mam-kod.tsx`, `lib/posadka.ts`).
  const { posadka } = useLocalSearchParams<{ posadka?: string }>();

  const nacti = useCallback(async () => {
    setNacita(true);
    try {
      setPohar(await nactiMujPohar());
      setChyba(null);
    } catch (e) {
      setChyba(e ?? new Error('Nedaří se spojit s API.'));
    } finally {
      setNacita(false);
    }
  }, []);

  useEffect(() => {
    void nacti();
  }, [nacti]);

  // <b>Prázdno při výpadku nesmí vypadat jako „nemáš lodě"</b> (Filipovo
  // video, 11. 12. 2026): při chybě spojení se neukáže ani „nikdo",
  // ani prázdný seznam, ale karta, která to zkouší znovu.
  const ukaz = coUkazat({ nacita, data: pohar, chyba });
  useOpakovani(ukaz.neodpovida, nacita, () => void nacti());

  // Vydat klíč smí i posádka (Filip, 23. 10. 2026) — kapitán nemusí být
  // u každého párování. Fanoušek ne; ten loď jen sleduje.
  const smiVydavat = (role: string) =>
    role === 'Majitel' || role === 'Kapitan' || role === 'Posadka';

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
      {/* Bez účtu stojí vpravo nahoře i <i>Přihlásit</i> a delší nadpis
          by se o něj uřízl (simulátor 9. 12. 2026: „Moje lodě a posádk"). */}
      <Nadpis
        tlumene="Kde jsou tvoje lodě v poháru"
        odsazeniVpravo={pohar === null ? 150 : undefined}>
        Moje lodě a posádka
      </Nadpis>

      {posadka ? (
        <Karta>
          <Text style={{ color: t.text, fontWeight: '600' }}>{posadka}</Text>
        </Karta>
      ) : null}

      {ukaz.obsah === 'nacita' ? <Nacitani /> : null}

      {ukaz.neodpovida ? (
        <ServerNeodpovidaKarta onZkusZnovu={() => void nacti()} zkousi={nacita} />
      ) : null}

      {ukaz.obsah === 'nikdo' ? (
        <Karta>
          <Text style={{ color: t.text }}>
            Nikdo není přihlášený. Lodě se načtou po přihlášení na obrazovce Účet.
          </Text>
        </Karta>
      ) : null}

      {pohar && pohar.lode.length === 0 && pohar.prevzeti.length === 0 ? (
        <Karta>
          <Text style={{ color: t.text }}>Zatím u tebe žádná loď není.</Text>
          <Text style={{ color: t.tlumeny, marginTop: 8 }}>
            Loď přihlásíš do poháru rovnou s regatou, tlačítkem Přihlásit v kalendáři. Jezdíš s lodí pravidelně? Nech si od kapitána
            ukázat kód do posádky a naskenuj ho v Klíči k lodi. Na jednu regatu ti stačí QR
            pro telefon.
          </Text>
        </Karta>
      ) : null}

      {pohar?.lode.map((l) => {
        const rok = pohar.rocnik?.rok;
        const kdo = kdoRozhoduje(pohar.rozhodci, pohar.spravci ?? []);
        return (
          <View key={l.lodId} style={{ marginBottom: 12 }}>
            <Karta>
              <Text style={{ color: t.text, fontWeight: '600', fontSize: 16 }}>{l.nazev}</Text>
              <Text style={{ color: t.tlumeny, marginTop: 2 }}>
                {l.cisloPlachty ? `${l.cisloPlachty} · ` : ''}
                {popisRole(l.role)}
              </Text>
              {l.stav && rok ? (
                <Text style={{ color: t.text, fontWeight: '700', marginTop: 6 }}>
                  {stitekStavu(l.stav, rok)}
                </Text>
              ) : null}
              {l.stav === 'Ceka' ? (
                <Text style={{ color: t.tlumeny, marginTop: 4 }}>
                  {l.odKdy ? `Od ${datum(l.odKdy)}. ` : ''}Rozhoduje {kdo}. {VETA_NIC_NEMUSIS}
                </Text>
              ) : null}
              {l.stav === 'KDoplneni' || l.stav === 'Odmitnuta' || l.stav === 'Deaktivovana' ? (
                <>
                  {l.duvod ? (
                    <Text style={{ color: t.text, marginTop: 4 }}>„{l.duvod}“</Text>
                  ) : null}
                  <Text style={{ color: t.tlumeny, marginTop: 4 }}>
                    Rozhoduje {kdo}
                    {l.stav === 'KDoplneni' ? '.' : ' — ozvi se.'}
                  </Text>
                  {/* Oprava vrácené přihlášky je na webu (ZAVER bod 3); appka
                      vede rovnou na formulář. */}
                  {l.stav === 'KDoplneni' && (l.role === 'Majitel' || l.role === 'Kapitan') ? (
                    <Akce
                      text="Doplnit přihlášku"
                      onPress={() => void Linking.openURL(`${WEB}/moje-lode/oprava?lod=${l.lodId}`)}
                    />
                  ) : null}
                </>
              ) : null}
              {l.stav === 'Schvalena' && l.regata ? (
                <Text style={{ color: t.tlumeny, marginTop: 4 }}>
                  {l.regata.nazev} {datum(l.regata.datum)}: {stavNaRegate(l.regata.ucast)}
                </Text>
              ) : null}
              {smiVydavat(l.role) ? (
                <Akce text="Telefony na lodi" href={`/lode/${l.lodId}`} />
              ) : null}
            </Karta>
          </View>
        );
      })}

      {pohar?.prevzeti.map((p) => (
        <View key={p.lod} style={{ marginBottom: 12 }}>
          <Karta>
            <Text style={{ color: t.text, fontWeight: '600', fontSize: 16 }}>{p.lod}</Text>
            <Text style={{ color: t.text, fontWeight: '700', marginTop: 6 }}>čeká na rozhodčího</Text>
            <Text style={{ color: t.tlumeny, marginTop: 4 }}>
              Předání lodi od {datum(p.podanV)}. Rozhoduje {kdoRozhoduje(pohar.rozhodci, pohar.spravci ?? [])}.
            </Text>
          </Karta>
        </View>
      ))}

      {ukaz.chyba ? <Text style={{ color: t.text, marginTop: 16 }}>{ukaz.chyba}</Text> : null}

      <Sekce>K čemu to je</Sekce>
      <Karta>
        <Text style={{ color: t.tlumeny }}>
          Telefon se k lodi páruje QR pro telefon, ne účtem. Kdokoli z lodi ho ukáže, druhý ho
          naskenuje a od té chvíle jeho telefon vysílá polohu za tu loď.
        </Text>
      </Karta>
      {/* <b>Klíč k lodi bydlí tady</b> (konzilium 9. 12. 2026, ZAVER.md
          B): v tečkách ho má jen nepřihlášený, přihlášený ho najde u lodí. */}
      <Radek text="Klíč k lodi" popis="QR nebo kód od kapitána" href="/klic" />
    </ScrollView>
  );
}

function popisRole(role: string) {
  switch (role) {
    case 'Majitel':
      return 'majitel';
    case 'Kapitan':
      return 'kapitán';
    case 'Posadka':
      return 'posádka';
    default:
      return 'fanoušek';
  }
}
