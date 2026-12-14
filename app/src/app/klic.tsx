import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, View } from 'react-native';

import { ukazkaBezi } from '@/lib/ukazka';
import { nabidniPoSparovani } from '@/lib/upozorneni';

import { PropadleQrRadek } from '@/components/propadle-qr';
import { QrProPosadku } from '@/components/qr-pro-posadku';
import { Akce, Karta, Nadpis, Sekce } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { chcePrepsat, zaLod as zaLodNazev } from '@/lib/dialog-klice';
import {
  denDoVety,
  jeOdmitnuti,
  kdyDoVety,
  kodPozvankyZeVstupu,
  klic as nactiKlic,
  klicNaRegatu,
  nahled,
  nastavSledovani,
  prazskyDen,
  skonciNaRegate,
  sledovani,
  stalyKlic,
  uplatni,
  vetaOdmitnuti,
  zapomen,
  type Klic,
  type KlicNaRegatu,
} from '@/lib/klic';
import { vetaPujcovniPredem } from '@/lib/slovnik-kapitana';

/**
 * Spárování telefonu s lodí.
 *
 * <b>Posádka tu nic nezakládá.</b> Kapitán dá QR, iOS i Android ho přečtou
 * systémovou kamerou a otevřou `orlickypohar://klic?kod=…` — appka pozvánku
 * uplatní sama a posádka jen uvidí, ke které lodi patří. Ruční zadání je
 * záloha pro případ, že se QR nedá naskenovat.
 *
 * Proč takhle: od posádky chceme co nejméně (Filip, 21. 10. 2026). Účet
 * potřebuje jen kapitán, kvůli kontaktu a vydávání klíčů; zbytek posádky
 * je pro nás zdvojení zdroje polohy, ne seznam registrovaných.
 */

const zaLod = (k: Klic) => zaLodNazev(k.lodNazev);

/** „na lodi BORA“ — jméno se neskloňuje, pád nese slovo loď. */
const naLodi = (k: Klic) => (k.lodNazev ? `na lodi ${k.lodNazev}` : 'na té lodi');

/**
 * Věta po skenu QR na regatu (ZÁVĚR ergonomie, bod 7): jmenuje obě lodě
 * a konec. Před prvním dnem regaty řekne odkdy.
 */
export function vetaPoSkenu(r: KlicNaRegatu, staly: Klic | null, ted: number = Date.now()): string {
  const kdy = ted < Date.parse(r.platiOd) ? `Od ${denDoVety(prazskyDen(r.platiOd))} jedeš` : 'Dnes jedeš';
  const potom = staly
    ? `Po regatě zase vysíláš za ${zaLod(staly)}.`
    : 'Po regatě telefon za žádnou loď nevysílá.';
  return `${kdy} ${naLodi(r)}. ${potom}`;
}

export default function KlicObrazovka() {
  const t = useTheme();
  const router = useRouter();
  const { kod: kodZOdkazu } = useLocalSearchParams<{ kod?: string }>();

  // `muj` je loď, za kterou telefon vysílá teď; `staly` stálý klíč
  // a `naRegatu` klíč na regatu, když ho telefon má.
  const [muj, setMuj] = useState<Klic | null>(null);
  const [staly, setStaly] = useState<Klic | null>(null);
  const [naRegatu, setNaRegatu] = useState<KlicNaRegatu | null>(null);
  // `null` znamená „nevím" — telefon není spárovaný, nebo se server neozval.
  const [sleduje, setSleduje] = useState<boolean | null>(null);
  const [kod, setKod] = useState('');
  const [delam, setDelam] = useState(false);
  const [zprava, setZprava] = useState<string | null>(null);

  const nacti = useCallback(async () => {
    const [k, s, r] = await Promise.all([nactiKlic(), stalyKlic(), klicNaRegatu()]);
    setMuj(k);
    setStaly(s);
    setNaRegatu(r && !r.ukoncenoV ? r : null);
    setSleduje(k ? await sledovani() : null);
  }, []);

  /**
   * „Skončit na lodi B“ (ZÁVĚR ergonomie, bod 10). Ukončí klíč na regatu
   * a vrátí telefon ke stálému klíči — vypnout vysílání by to nesplnilo.
   */
  function skoncit(r: KlicNaRegatu) {
    Alert.alert(
      `Skončit ${naLodi(r)}?`,
      staly
        ? `Telefon přestane vysílat za ${zaLod(r)} a zase vysílá za ${zaLod(staly)}. `
          + `Zpátky ${naLodi(r)} to půjde jen přes nový QR na regatu.`
        : `Telefon přestane vysílat za ${zaLod(r)}. Zpátky to půjde jen přes nový QR na regatu.`,
      [
        { text: 'Nechat', style: 'cancel' },
        {
          text: `Skončit ${naLodi(r)}`,
          style: 'destructive',
          onPress: () => {
            void skonciNaRegate().then(async () => {
              await nacti();
              setZprava(staly ? `Zase vysíláš za ${zaLod(staly)}.` : 'Telefon za žádnou loď nevysílá.');
            });
          },
        },
      ],
    );
  }

  async function prepniSledovani() {
    if (sleduje === null) return;
    setDelam(true);
    setZprava(null);
    try {
      const novy = await nastavSledovani(!sleduje);
      if (novy === null) {
        setZprava('Klíč už neplatí, někdo z lodi ho odebral. Potřebuješ nový QR pro telefon.');
        setSleduje(null);
        return;
      }
      setSleduje(novy);
    } catch (e) {
      setZprava(e instanceof Error ? e.message : 'Nedaří se spojit s API.');
    } finally {
      setDelam(false);
    }
  }

  useEffect(() => {
    void nacti();
  }, [nacti]);

  const uplatniKod = useCallback(
    async (vstup: string) => {
      const hodnota = kodPozvankyZeVstupu(vstup);
      if (!hodnota) return;
      setDelam(true);
      setZprava(null);
      try {
        // První klíč jde bez dialogu; kdo už za loď vysílá, toho se ptáme.
        // <b>Nejdřív náhled</b> (`/klice/nahled`, nic nespotřebuje): dialog
        // tak jmenuje loď B a tatáž loď projde bez otázky.
        const stary = await stalyKlic();
        if (stary) {
          let nova: string | null = null;
          let tataz = false;
          try {
            const n = await nahled(hodnota);
            if (jeOdmitnuti(n)) {
              setZprava(vetaOdmitnuti(n.duvod));
              return;
            }
            nova = n.lodNazev || null;
            // QR na regatu stálý klíč nepřepíše, takže se není na co ptát
            // (ZÁVĚR ergonomie, bod 3).
            tataz = n.lodId === stary.lodId || n.zavodId != null;
          } catch {
            // Náhled nejde přečíst (síť, porucha): obecný dialog jako dřív.
          }
          if (!tataz && !(await chcePrepsat(stary.lodNazev, nova))) {
            setZprava(`Telefon dál vysílá polohu za ${zaLod(stary)}.`);
            return;
          }
        }
        const novy = await uplatni(hodnota);
        if (jeOdmitnuti(novy)) {
          setZprava(vetaOdmitnuti(novy.duvod));
          return;
        }
        await nacti();
        if (novy.naRegatu) setZprava(vetaPoSkenu(novy.naRegatu, stary));
        setKod('');
        // ZA5-1: teď je jasné, proč upozornění — výstraha od rozhodčího.
        if (!ukazkaBezi()) void nabidniPoSparovani();
      } catch (e) {
        setZprava(e instanceof Error ? e.message : 'Nedaří se spojit s API.');
      } finally {
        setDelam(false);
      }
    },
    [],
  );

  // Kód z odkazu se uplatní jednou. Bez téhle pojistky by ho každé
  // překreslení obrazovky poslalo znovu — a pozvánka je jednorázová,
  // takže druhý pokus by posádce ohlásil, že neplatí.
  const uplatneny = useRef<string | null>(null);
  useEffect(() => {
    if (!kodZOdkazu || uplatneny.current === kodZOdkazu) return;
    uplatneny.current = kodZOdkazu;
    void uplatniKod(kodZOdkazu);
  }, [kodZOdkazu, uplatniKod]);

  // Klíč na regatu vydaný předem: velký řádek ukazuje loď, za kterou
  // telefon vysílá teď, tahle karta tu, za kterou bude (ZÁVĚR bod 11).
  const predem =
    naRegatu && Date.now() < Date.parse(naRegatu.platiOd) ? (
      <Karta>
        <Text style={{ color: t.text }}>
          Od {denDoVety(prazskyDen(naRegatu.platiOd))} vysíláš za {zaLod(naRegatu)}
          {naRegatu.regata ? ` na regatu ${naRegatu.regata}` : ''}.
        </Text>
        <Akce text={`Skončit ${naLodi(naRegatu)}`} onPress={() => skoncit(naRegatu)} />
      </Karta>
    ) : null;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
      <Nadpis tlumene="Telefon se prokazuje klíčem k lodi, ne účtem">Klíč k lodi</Nadpis>

      <PropadleQrRadek obnova={naRegatu} />

      {muj ? (
        <>
          {/* Typografie jako karta identity v `zavodnik.tsx` (22/800,
              číslo plachty 18/700 vedle jména). Číslo chybí u klíče
              uloženého před 9. 12. 2026, kdy ho `/klice/uplatnit` nevracel. */}
          <Karta>
            <Text style={{ color: t.tlumeny, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }}>
              VYSÍLÁŠ ZA LOĎ
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 2 }}>
              <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', flexShrink: 1 }}>
                {muj.lodNazev}
              </Text>
              {muj.cisloPlachty ? (
                <Text
                  style={{
                    color: t.tlumeny,
                    fontSize: 18,
                    fontWeight: '700',
                    marginLeft: 8,
                    fontVariant: ['tabular-nums'],
                  }}>
                  {muj.cisloPlachty}
                </Text>
              ) : null}
            </View>
            {muj.jmeno ? (
              <Text style={{ color: t.tlumeny, marginTop: 2 }}>{muj.jmeno}</Text>
            ) : null}
            <Text style={{ color: t.tlumeny, marginTop: 8 }}>
              Tenhle telefon vysílá polohu za {zaLod(muj)}.
            </Text>
            {naRegatu && muj.lodId === naRegatu.lodId && Date.now() >= Date.parse(naRegatu.platiOd) ? (
              <>
                {/* U půjčovní lodi věta „po regatě zase vysíláš za…“
                    nepadne (Filip, 11. 12. 2026); místo ní věta předem
                    ze ZAVER půjčovní lodi, bod 9. */}
                <Text style={{ color: t.tlumeny, marginTop: 2 }}>
                  {naRegatu.pujcovni && naRegatu.regata
                    ? vetaPujcovniPredem(naRegatu.lodNazev, naRegatu.regata, kdyDoVety(naRegatu.platiDo))
                    : `${naRegatu.regata ? `Na regatu ${naRegatu.regata}. ` : ''}${
                        staly
                          ? `Po regatě zase vysíláš za ${zaLod(staly)}.`
                          : 'Po regatě telefon za žádnou loď nevysílá.'
                      }`}
                </Text>
                <Akce text={`Skončit ${naLodi(naRegatu)}`} onPress={() => skoncit(naRegatu)} />
              </>
            ) : null}
          </Karta>

          {predem}
          {naRegatu ? <QrProPosadku naRegatu={naRegatu} /> : null}

          {/* <b>Kdo odjíždí, vypne si to sám</b> (plán, *Telefon jako mobilní
              klíč k lodi*). Je to ta půlka odebrání, která nemá čekat na
              kapitána — řeší past „telefon, který zůstal v autě" z té strany,
              kde o ní člověk ví první. */}
          <Sekce>Vysílání polohy</Sekce>
          <Karta>
            <Text style={{ color: t.text }}>
              {sleduje === null
                ? 'Nedaří se zjistit, jestli tenhle telefon vysílá polohu.'
                : sleduje
                  ? `Při závodě telefon vysílá polohu za ${zaLod(muj)}.`
                  : 'Vysílání polohy je vypnuté. Tenhle telefon polohu nevysílá.'}
            </Text>
            <Text style={{ color: t.tlumeny, marginTop: 8 }}>
              Vypnout vysílání znamená „tuhle regatu nejedu“, ne odchod z posádky: klíč
              zůstává a příští závod se nemusíš párovat znovu.
            </Text>
            <Akce
              text={sleduje ? 'Vypnout vysílání polohy' : 'Zapnout vysílání polohy'}
              onPress={() => {
                void prepniSledovani();
              }}
              vypnuto={delam || sleduje === null}
            />
          </Karta>

          {/* <b>Jen stálý klíč, vždycky se jménem lodi</b> (7-psycholog):
              v době regaty by holé „Zapomenout klíč“ smazalo stálý klíč A,
              zatímco nahoře svítí loď B. */}
          {staly ? (
            <>
              <Sekce>Odpojit telefon</Sekce>
              <Karta>
                <Text style={{ color: t.tlumeny }}>
                  Klíč se smaže z telefonu, ale na lodi zůstane platný. Odebrat ho umí jen
                  majitel nebo kapitán lodi. Když jde jen o to nejet, stačí vypnout vysílání
                  polohy výš.
                </Text>
                <Akce
                  text={`Zapomenout klíč k ${staly.lodNazev ? `lodi ${staly.lodNazev}` : 'lodi'}`}
                  onPress={() => {
                    void zapomen().then(nacti);
                  }}
                />
              </Karta>
            </>
          ) : null}
        </>
      ) : (
        <>
          {predem}
          {naRegatu ? <QrProPosadku naRegatu={naRegatu} /> : null}
          <Karta>
            <Text style={{ color: t.text }}>
              Telefon za žádnou loď nevysílá. Naskenuj QR pro telefon od kohokoli z lodi, se kterou
              dnes jedeš. Appka se otevře sama a klíč si uloží.
            </Text>
          </Karta>
        </>
      )}

      {/* <b>Pole je vidět i se stálým klíčem</b> (ZÁVĚR bod 2): dřív se
          schovalo a na jinou loď se odsud přejít nedalo. Přepsání hlídá
          dialog v `uplatniKod`. */}
      <Sekce>{muj ? 'Jiná loď? Naskenuj QR pro telefon' : 'Nebo naskenuj QR pro telefon'}</Sekce>
      <Karta>
        {/* <b>Jedna čtečka</b> (ZÁVĚR bod 2): hledáček žije v *Účtu*
            a QR pro telefon pošle zpátky sem, i s dialogem před přepsáním. */}
        <Akce
          text="Naskenovat QR"
          onPress={() => router.push({ pathname: '/mam-kod', params: { skenovat: '1' } })}
          vypnuto={delam}
        />
        <Text style={{ color: t.tlumeny, marginTop: 12 }}>
          Kdo nemůže skenovat, opíše šest znaků pod QR pro telefon.
        </Text>
        <TextInput
          value={kod}
          onChangeText={setKod}
          autoCapitalize="characters"
          autoCorrect={false}
          editable={!delam}
          placeholder="kód pozvánky, např. ABC DEF"
          placeholderTextColor={t.tlumeny}
          style={{ color: t.text, paddingVertical: 8 }}
        />
        <View style={{ height: 1, backgroundColor: t.hranicePole }} />
        <Akce
          text={delam ? 'Uplatňuji…' : 'Uplatnit pozvánku'}
          onPress={() => {
            void uplatniKod(kod);
          }}
          vypnuto={delam || !kod.trim()}
        />
      </Karta>

      {zprava ? <Text style={{ color: t.text, marginTop: 16 }}>{zprava}</Text> : null}
    </ScrollView>
  );
}
