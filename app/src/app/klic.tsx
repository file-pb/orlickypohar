import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, View } from 'react-native';

import { Akce, Karta, Nadpis, Sekce } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import {
  klic as nactiKlic,
  nastavSledovani,
  sledovani,
  uplatni,
  zapomen,
  type Klic,
} from '@/lib/klic';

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

/** Jméno lodi vždy za slovem „loď“, které nese pád — jméno se neskloňuje. */
const zaLod = (k: Klic) => (k.lodNazev ? `loď ${k.lodNazev}` : 'svou loď');

/**
 * <b>Dialog předem, ne lítost potom</b> (konzilium *posádky-ergonomie*,
 * ZÁVĚR bod 3). Nový klíč starý přepíše a staré tajemství zmizí
 * (`uplatni` v `lib/klic.ts`), takže „vrátit" nejde nabídnout až po skenu.
 *
 * <b>Proč obecná věta a ne „za loď B"</b>: pozvánka je náhodné tajemství
 * a server z ní drží jen otisk (`KliceSprava.Tajemstvi`/`Otisk`). Adresa
 * v QR nese jen `kod`, žádnou loď, a endpoint, který by loď ukázal bez
 * uplatnění, neexistuje. Kterou loď pozvánka dá, se tedy pozná až jejím
 * spotřebováním — proto se ptáme pokaždé, když telefon klíč už drží,
 * a tatáž loď se poznat nedá. Server se kvůli tomu v kroku 0 nemění.
 *
 * „Nechat" pozvánku nespotřebuje a server nevolá.
 */
function chcePrepsat(stary: Klic): Promise<boolean> {
  return new Promise((hotovo) => {
    Alert.alert(
      'Vysílat za jinou loď?',
      `Telefon teď vysílá polohu za ${zaLod(stary)}. Novou pozvánkou může začít vysílat za jinou `
        + `loď a za ${zaLod(stary)} přestane. Zpátky to půjde jen přes novou pozvánku.`,
      [
        { text: `Nechat ${zaLod(stary)}`, style: 'cancel', onPress: () => hotovo(false) },
        { text: 'Vysílat za loď z QR', style: 'destructive', onPress: () => hotovo(true) },
      ],
      { cancelable: true, onDismiss: () => hotovo(false) },
    );
  });
}

export default function KlicObrazovka() {
  const t = useTheme();
  const { kod: kodZOdkazu } = useLocalSearchParams<{ kod?: string }>();

  const [muj, setMuj] = useState<Klic | null>(null);
  // `null` znamená „nevím" — telefon není spárovaný, nebo se server neozval.
  const [sleduje, setSleduje] = useState<boolean | null>(null);
  const [kod, setKod] = useState('');
  const [delam, setDelam] = useState(false);
  const [zprava, setZprava] = useState<string | null>(null);

  const nacti = useCallback(async () => {
    const k = await nactiKlic();
    setMuj(k);
    setSleduje(k ? await sledovani() : null);
  }, []);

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
    async (hodnota: string) => {
      if (!hodnota.trim()) return;
      // První klíč jde bez dialogu; kdo už za loď vysílá, toho se ptáme.
      const stary = await nactiKlic();
      if (stary && !(await chcePrepsat(stary))) {
        setZprava(`Telefon dál vysílá polohu za ${zaLod(stary)}.`);
        return;
      }
      setDelam(true);
      setZprava(null);
      try {
        const novy = await uplatni(hodnota);
        if (novy === null) {
          setZprava('Pozvánka neplatí — je prošlá, nebo už ji někdo uplatnil. Potřebuješ nový QR pro telefon od kohokoli z lodi.');
          return;
        }
        setMuj(novy);
        setKod('');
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

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
      <Nadpis tlumene="Telefon se prokazuje klíčem k lodi, ne účtem">Klíč k lodi</Nadpis>

      {muj ? (
        <>
          {/* Typografie jako karta identity v `zavodnik.tsx` (22/800).
              Číslo plachty vedle jména tu chybí jen proto, že ho
              `/klice/uplatnit` nevrací a uložený klíč ho tedy nezná. */}
          <Karta>
            <Text style={{ color: t.tlumeny, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }}>
              VYSÍLÁŠ ZA LOĎ
            </Text>
            <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', marginTop: 2 }}>
              {muj.lodNazev}
            </Text>
            {muj.jmeno ? (
              <Text style={{ color: t.tlumeny, marginTop: 2 }}>{muj.jmeno}</Text>
            ) : null}
            <Text style={{ color: t.tlumeny, marginTop: 8 }}>
              Tenhle telefon vysílá polohu za {zaLod(muj)}.
            </Text>
          </Karta>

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

          <Sekce>Odpojit telefon</Sekce>
          <Karta>
            <Text style={{ color: t.tlumeny }}>
              Klíč se smaže z telefonu, ale na lodi zůstane platný. Odebrat ho umí jen
              majitel nebo kapitán lodi. Když jde jen o to nejet, stačí vypnout vysílání
              polohy výš.
            </Text>
            <Akce
              text={`Zapomenout klíč k ${muj.lodNazev ? `lodi ${muj.lodNazev}` : 'lodi'}`}
              onPress={() => {
                void zapomen().then(nacti);
              }}
            />
          </Karta>
        </>
      ) : (
        <Karta>
          <Text style={{ color: t.text }}>
            Telefon za žádnou loď nevysílá. Naskenuj QR pro telefon od kohokoli z lodi, se kterou
            dnes jedeš. Appka se otevře sama a klíč si uloží.
          </Text>
        </Karta>
      )}

      {/* <b>Pole je vidět i se stálým klíčem</b> (ZÁVĚR bod 2): dřív se
          schovalo a na jinou loď se odsud přejít nedalo. Přepsání hlídá
          dialog v `uplatniKod`. */}
      <Sekce>{muj ? 'Jiná loď? Zadej kód pozvánky' : 'Nebo zadej kód pozvánky'}</Sekce>
      <Karta>
        <TextInput
          value={kod}
          onChangeText={setKod}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!delam}
          placeholder="kód pozvánky"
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
