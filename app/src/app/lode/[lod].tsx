import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Akce, Karta, Nacitani, Nadpis, Radek, Sekce } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import {
  nactiKliceLodi,
  nactiMojeLode,
  nactiMujPohar,
  odeberKlic,
  pozviKlicem,
  prepniSledovani,
  type KlicLodi,
  type Pozvanka,
} from '@/lib/api';
import { chcePrepsat, zaLod } from '@/lib/dialog-klice';
import {
  adresaKlice,
  jeOdmitnuti,
  klic as nactiKlic,
  kratkyKodProOko,
  uplatni,
  vetaOdmitnuti,
  type Klic,
} from '@/lib/klic';
import { jmenoUctu } from '@/lib/klic-uctu';
import { casAMinuty } from '@/lib/tracker/formaty';

/**
 * Klíče jedné lodi — kapitánova obrazovka.
 *
 * <b>Kód pozvánky se vrací jen jednou.</b> Server si ho neukládá, drží jen
 * otisk, takže co zmizí z téhle obrazovky, to už nikdo nezjistí; posádka pak
 * potřebuje novou pozvánku. Proto se QR ukazuje hned a zůstane na obrazovce,
 * dokud ho kapitán sám nezavře.
 *
 * QR vede na **web**, ne rovnou do appky. Čte ho systémová kamera, takže
 * appka nepotřebuje přístup ke kameře ani vlastní čtečku. A kdo appku ještě
 * nemá, neskončí ve slepé uličce: adresa `orlickypohar://` by u něj neudělala
 * nic, kdežto stránka na webu ho pošle dál (Filip, 23. 10. 2026).
 */
export default function KliceLodi() {
  const t = useTheme();
  const { lod } = useLocalSearchParams<{ lod: string }>();
  const lodId = Number(lod);

  const [klice, setKlice] = useState<KlicLodi[] | null>(null);
  const [nacita, setNacita] = useState(true);
  const [pozvanka, setPozvanka] = useState<Pozvanka | null>(null);
  const [delam, setDelam] = useState(false);
  const [chyba, setChyba] = useState<string | null>(null);
  // Vydat klíč smí i posádka, ale sáhnout na cizí klíč jen kapitán
  // a majitel. Bez téhle znalosti by obrazovka nabízela tlačítka,
  // která server odmítne.
  const [smiSpravovat, setSmiSpravovat] = useState(false);
  // Vydat klíč smí jen ten, kdo k lodi patří. Server to hlídá
  // (`SmiVydavatAsync`), ale tlačítko, které vrátí „nemáš práva", je slib
  // naprázdno — a ten je horší než chybějící tlačítko.
  const [smiVydavat, setSmiVydavat] = useState(false);
  // Loď, kterou rozhodčí ještě nepřijal, telefony nepáruje (konzilium vstup
  // kapitána, ZAVER bod 12). Příznak dává server.
  const [azPoSchvaleni, setAzPoSchvaleni] = useState(false);
  // Jméno lodi pro tlačítko „Vysílat polohu za loď X z tohohle telefonu".
  const [nazev, setNazev] = useState<string | null>(null);
  // Za kterou loď vysílá tenhle telefon (uložený klíč), nebo `null`.
  const [muj, setMuj] = useState<Klic | null>(null);
  const [vysilam, setVysilam] = useState(false);

  const nacti = useCallback(async () => {
    if (!Number.isFinite(lodId)) return;
    setNacita(true);
    try {
      const [k, lode, pohar, klicTelefonu] = await Promise.all([
        nactiKliceLodi(lodId),
        nactiMojeLode(),
        nactiMujPohar().catch(() => null),
        nactiKlic(),
      ]);
      setMuj(klicTelefonu);
      setAzPoSchvaleni(!!pohar?.lode.find((l) => l.lodId === lodId)?.telefonyAzPoSchvaleni);
      setKlice(k);
      const moje = lode?.find((l) => l.lodId === lodId);
      setNazev(moje?.nazev ?? null);
      setSmiSpravovat(moje?.role === 'Majitel' || moje?.role === 'Kapitan');
      setSmiVydavat(moje !== undefined && moje.role !== 'Fanousek');
      setChyba(null);
    } catch (e) {
      setChyba(e instanceof Error ? e.message : 'Nedaří se spojit s API.');
    } finally {
      setNacita(false);
    }
  }, [lodId]);

  useEffect(() => {
    void nacti();
  }, [nacti]);

  async function pozvi() {
    setDelam(true);
    try {
      const p = await pozviKlicem(lodId, null);
      if (p === null) {
        setChyba('Nikdo není přihlášený. Klepni nahoře na Účet a zadej kód k účtu z webu.');
        return;
      }
      setPozvanka(p);
      await nacti();
    } catch (e) {
      setChyba(e instanceof Error ? e.message : 'QR pro telefon se nepodařilo ukázat.');
    } finally {
      setDelam(false);
    }
  }

  /**
   * <b>Tlačítko A</b> (konzilium *posádky-ergonomie*, ZÁVĚR bod 1): QR na
   * vlastním displeji se naskenovat nedá, takže appka pozvánku vystaví
   * a hned sama uplatní. Server se nemění: `pozviKlicem` + `uplatni`.
   *
   * Dialog před přepsáním jde <b>před</b> vystavením — loď známe, náhled
   * netřeba, a „Nechat" tak nenechá na lodi viset nevyužitou pozvánku.
   */
  async function vysilatZTohoTelefonu() {
    setVysilam(true);
    setChyba(null);
    try {
      const stary = await nactiKlic();
      if (stary && stary.lodId !== lodId && !(await chcePrepsat(stary.lodNazev, nazev))) {
        setChyba(`Telefon dál vysílá polohu za ${zaLod(stary.lodNazev)}.`);
        return;
      }
      // Jméno účtu k pozvánce, ať je v seznamu telefonů vidět, čí je.
      const p = await pozviKlicem(lodId, await jmenoUctu());
      if (p === null) {
        setChyba('Nikdo není přihlášený. Klepni nahoře na Účet a zadej kód k účtu z webu.');
        return;
      }
      const u = await uplatni(p.kod);
      if (jeOdmitnuti(u)) {
        setChyba(vetaOdmitnuti(u.duvod));
        return;
      }
      setMuj(u);
      await nacti();
    } catch (e) {
      setChyba(e instanceof Error ? e.message : 'Nedaří se spojit s API.');
    } finally {
      setVysilam(false);
    }
  }

  const zive = klice?.filter((k) => !k.odebran) ?? [];

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
      <Nadpis tlumene="Posádka naskenuje QR a telefon začne vysílat polohu za tuhle loď">
        Telefony na lodi
      </Nadpis>

      {pozvanka ? (
        <>
          <Karta>
            <Text style={{ color: t.text, fontWeight: '600' }}>Naskenuj foťákem</Text>
            <Text style={{ color: t.tlumeny, marginTop: 4, marginBottom: 16 }}>
              Platí do {casAMinuty(Date.parse(pozvanka.platiDo))} a jen pro jeden telefon.
            </Text>
            {/* Bílé pozadí schválně i v tmavém režimu: čtečky počítají
                s tmavým kódem na světlém podkladu. */}
            <View style={{ alignSelf: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 12 }}>
              <QRCode value={adresaKlice(pozvanka.kod)} size={220} />
            </View>
            {/* Krátký kód pro toho, kdo skenovat nemůže (ZÁVĚR, krok 1).
                Po trojicích a s číslicemi stejné šířky, ať se opisuje
                bez počítání znaků. */}
            {pozvanka.kratkyKod ? (
              <>
                <Text
                  selectable
                  accessibilityLabel={`Kód ${pozvanka.kratkyKod.split('').join(' ')}`}
                  style={{
                    color: t.text,
                    fontSize: 32,
                    fontWeight: '800',
                    letterSpacing: 4,
                    textAlign: 'center',
                    marginTop: 16,
                    fontVariant: ['tabular-nums'],
                  }}>
                  {kratkyKodProOko(pozvanka.kratkyKod)}
                </Text>
                <Text style={{ color: t.tlumeny, marginTop: 4, textAlign: 'center' }}>
                  Kdo nemůže skenovat, opíše kód v appce v Klíči k lodi.
                </Text>
              </>
            ) : null}
            <Text style={{ color: t.tlumeny, marginTop: 16, fontSize: 12 }}>
              QR uvidíš jenom teď, server si ho neukládá. Když obrazovku zavřeš, ukaž nový.
              Komu appka chybí, tomu se na té adrese ukáže, kde ji vzít.
            </Text>
            <Akce text="Hotovo" onPress={() => setPozvanka(null)} />
          </Karta>
        </>
      ) : smiVydavat && azPoSchvaleni ? (
        <Karta>
          <Text style={{ color: t.tlumeny }}>Po schválení spáruješ telefony.</Text>
        </Karta>
      ) : smiVydavat ? (
        <Karta>
          {/* Tlačítko A jen majiteli a kapitánovi a jen pro tenhle telefon
              (Filip 9. 12.: předání jinému je QR nebo krátký kód). */}
          {smiSpravovat && muj?.lodId === lodId ? (
            <Text style={{ color: t.text, marginBottom: 12 }}>
              Tenhle telefon vysílá polohu za {zaLod(nazev ?? muj.lodNazev)}.
            </Text>
          ) : smiSpravovat ? (
            <View style={{ marginBottom: 12 }}>
              <Akce
                text={
                  vysilam
                    ? 'Připravuji…'
                    : `Vysílat polohu za ${zaLod(nazev)} z tohohle telefonu`
                }
                onPress={() => void vysilatZTohoTelefonu()}
                pracuje={vysilam}
                vypnuto={delam}
              />
            </View>
          ) : null}
          <Text style={{ color: t.text }}>
            QR pro telefon platí 48 hodin a jde naskenovat jednou. Každý telefon potřebuje svůj.
          </Text>
          <Akce
            text={delam ? 'Připravuji…' : 'Ukázat QR pro telefon'}
            onPress={() => void pozvi()}
            pracuje={delam}
            vypnuto={vysilam}
          />
        </Karta>
      ) : (
        <Karta>
          <Text style={{ color: t.tlumeny }}>
            Klíč k téhle lodi vydává její majitel, kapitán nebo posádka.
          </Text>
        </Karta>
      )}

      <Sekce>Spárované telefony</Sekce>

      {nacita ? <Nacitani /> : null}

      {!nacita && zive.length === 0 ? (
        <Karta>
          <Text style={{ color: t.tlumeny }}>Zatím žádný. Ukaž QR pro telefon a dej ho posádce naskenovat.</Text>
        </Karta>
      ) : null}

      {zive.map((k) => (
        <View key={k.id} style={{ marginBottom: 12 }}>
          <Karta>
            <Text style={{ color: t.text, fontWeight: '600' }}>
              {k.jmeno ?? `Telefon #${k.id}`}
            </Text>
            <Text style={{ color: t.tlumeny, marginTop: 2, fontSize: 13 }}>
              spárován {casAMinuty(Date.parse(k.vydanV))}
              {k.posledniPouzitiV
                ? ` · naposled se ozval ${casAMinuty(Date.parse(k.posledniPouzitiV))}`
                : ' · zatím se neozval'}
            </Text>

            <Text style={{ color: k.sleduje ? t.stavVypsany : t.tlumeny, marginTop: 8 }}>
              {k.sleduje ? 'Vysílá polohu' : 'Vysílání polohy vypnuté'}
            </Text>

            {smiSpravovat ? (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              {/* Vypnout vysílání polohy je vratné: na tuhle regatu nejede, ale
                  v posádce zůstává a příště se nemusí párovat znovu. */}
              <Radek
                text={k.sleduje ? 'Vypnout vysílání' : 'Zapnout vysílání'}
                barva={t.voda}
                vedleSebe
                onPress={() => {
                  void prepniSledovani(lodId, k.id, !k.sleduje)
                    .then(nacti)
                    .catch((e: unknown) =>
                      Alert.alert('Nešlo to', e instanceof Error ? e.message : String(e)),
                    );
                }}
              />

              <Radek
                text="Odebrat telefon"
                barva={t.stavZruseny}
                vedleSebe
                onPress={() => potvrdOdebrani(k)}
              />
            </View>
            ) : null}
          </Karta>
        </View>
      ))}

      {chyba ? <Text style={{ color: t.text, marginTop: 16 }}>{chyba}</Text> : null}
    </ScrollView>
  );

  function potvrdOdebrani(k: KlicLodi) {
    Alert.alert(
      'Odebrat telefon?',
      'Klíč zanikne a nedá se oživit — telefon se bude muset spárovat znovu. '
        + 'Co má rozdělané a neodeslané, už nedoplní. '
        + 'Pro jednu regatu stačí vypnout vysílání polohy.',
      [
        { text: 'Zrušit', style: 'cancel' },
        {
          text: 'Odebrat',
          style: 'destructive',
          onPress: () => {
            void odeberKlic(lodId, k.id)
              .then(nacti)
              .catch((e: unknown) =>
                Alert.alert('Nešlo to', e instanceof Error ? e.message : String(e)),
              );
          },
        },
      ],
    );
  }
}
