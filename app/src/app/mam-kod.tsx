import { CameraView, scanFromURLAsync, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Akce, Karta, Nadpis } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { adresaPripojeni, poznejQr, type DruhQr } from '@/lib/ctecka';
import {
  DELKA,
  jmenoUctu,
  kodZeVstupu,
  napoj,
  zapomenKlic,
} from '@/lib/klic-uctu';
import { pismoNaVyplni } from '@/lib/kontrast';
import { zapomenOpravneni } from '@/lib/opravneni';

const WEB = 'https://orlickypohar.klihovka.cz';

/** Věta pro šestiznakový kód do posádky, který sem někdo opsal. */
const VETA_POSADKA = 'Tohle je kód do posádky lodi. Zadává se na webu v Přidat se do posádky.';
/** Kód do posádky z QR, appka bez účtu: web se otevře sám, tohle stojí pod tím. */
const VETA_POSADKA_WEB = 'Do posádky se přidáš na webu. Otevřel se ti v prohlížeči, kód je už vyplněný.';
/** QR, který appka nezná (ZÁVĚR bod 2: hledáček nemlčí). */
const VETA_CIZI = 'Tohle není QR Orlického poháru.';

/**
 * Přihlášení kódem z webu — napojení telefonu na účet místo přihlašování. Dřív *Mám kód*;
 * přejmenováno podle slovníku konzilia *posádky-ergonomie* (ZÁVĚR bod 5),
 * aby se holé „kód" nepletlo s kódem do posádky.
 *
 * <b>Proč tohle místo přihlášení</b> (Filip, 26. 11. 2026): *„na zitadel
 * uživatele tahat nechci… rád bych, aby se dalo přihlásit přímo v apce."*
 * Člověk se přihlásí na webu u počítače, na svém profilu si vystaví kód
 * a tady ho zadá. Poskytovatele appka neukáže.
 *
 * <b>Tři cesty dovnitř, jeden konec</b> (Filip, 26. 11. 2026: *„no tak to
 * chce ještě možnost zadani qr kodu a nevo vyber z galerie"*). Foťák na
 * obrazovku, obrázek z galerie, nebo opsání z ruky — všechny tři vedou do
 * `napojKodem`, takže se chybové stavy ani držený klíč nevětví podle toho,
 * odkud kód přišel.
 *
 * Pořadí na obrazovce je pořadí podle četnosti: u počítače je nejblíž
 * namířit foťák, snímek obrazovky ve zprávě je druhý nejčastější a opsání
 * z ruky je ta cesta, která funguje i bez přístupu k foťáku.
 */
export default function MamKod() {
  const t = useTheme();
  const router = useRouter();
  const okraje = useSafeAreaInsets();

  const [kod, setKod] = useState('');
  const [pracuje, setPracuje] = useState(false);
  const [chyba, setChyba] = useState<string | null>(null);
  const [kdo, setKdo] = useState<string | null>(null);
  const [hledacek, setHledacek] = useState(false);
  const [doNastaveni, setDoNastaveni] = useState(false);
  const [opravneni, zadejOpravneni] = useCameraPermissions();
  // Hledáček právě vidí QR, který není náš — místo ticha věta.
  const [cizi, setCizi] = useState(false);
  // Z *Klíče k lodi* se sem chodí jen pro hledáček (jedna čtečka).
  const { skenovat } = useLocalSearchParams<{ skenovat?: string }>();

  // Hledáček hlásí nález mnohokrát za sekundu, dokud QR vidí. Bez zámku
  // by se napojení poslalo několikrát a druhý pokus by dopadl na „kód už
  // je uplatněný" — tedy na chybu nad kódem, který právě prošel.
  const zamek = useRef(false);

  useEffect(() => {
    void jmenoUctu().then(setKdo);
  }, []);

  /**
   * Jediný konec všech tří cest. Co se sem dostane, je už srovnaný kód;
   * jestli platí, rozhoduje server.
   */
  const napojKodem = useCallback(
    async (cisty: string) => {
      if (cisty.length === 0) {
        setChyba('Zadej kód ze svého účtu na webu.');
        return;
      }
      // Kód k účtu má 8 znaků, kód do posádky 6. Serveru se takový
      // neposílá: „Kód neplatí, vystav si nový" by tu bylo nepravdivé.
      if (cisty.length === 6) {
        setChyba(VETA_POSADKA);
        return;
      }

      setPracuje(true);
      setChyba(null);
      try {
        // Vizitka do seznamu na webu, ať se pozná, který telefon odebrat.
        // <b>Jen systém, ne jméno zařízení</b>: na to je potřeba nativní
        // `expo-device` a nic se podle téhle vizitky nerozhoduje.
        const jmeno = await napoj(cisty, Platform.OS === 'ios' ? 'iPhone' : 'Android');
        if (!jmeno) {
          // Vymyšlený, propadlý i už uplatněný kód dopadnou stejně — tak
          // to odpovídá server a rada je ve všech třech případech táž.
          // Druhá věta pro pozvánku k lodi (konzilium 9. 12. 2026, ZAVER.md
          // B-2): má stejnou abecedu, a dokud ji tahle obrazovka nepozná,
          // nesmí o platné pozvánce jen tvrdit, že neplatí.
          setChyba(
            'Kód neplatí. Vystav si na webu nový — platí jen pár minut a jednou. Je to pozvánka od kapitána? Ta patří do Klíče k lodi.',
          );
          return;
        }

        // Držená odpověď `/ja` je z doby, kdy appka nikoho neznala.
        zapomenOpravneni();
        setKdo(jmeno);
        setKod('');
        router.navigate('/');
      } finally {
        setPracuje(false);
      }
    },
    [router],
  );

  /**
   * Co dělat s rozpoznaným QR — jediné místo pro foťák i galerii
   * (*jedna čtečka*, ZÁVĚR bod 2, krok 1):
   * - pozvánka ke klíči → *Klíč k lodi*, ta se před přepsáním sama zeptá;
   * - kód do posádky → web `/pripojeni#kod=…`. S účtem se tam člověk
   *   rovnou přidá, bez účtu dostane větu, že se přidává na webu;
   * - napojení účtu → `napojKodem`, jako dřív.
   */
  const nalozS = async (qr: DruhQr) => {
    setHledacek(false);
    if (qr.druh === 'klic') {
      router.replace({ pathname: '/klic', params: { kod: qr.kod } });
      return;
    }
    if (qr.druh === 'posadka') {
      setChyba(kdo ? null : VETA_POSADKA_WEB);
      await Linking.openURL(adresaPripojeni(qr.kod));
      return;
    }
    await napojKodem(qr.kod);
  };

  /**
   * Nález z hledáčku. <b>Cizí QR hledáček nezavře</b>, běží dál: foťák
   * namířený na monitor chytne i QR z vedlejší stránky a zavřít kvůli tomu
   * hledáček s chybou by znamenalo hlásit „neplatný kód" nad obrazovkou, na
   * které ten platný je. Neznámý QR dostane v hledáčku větu, ať čtečka
   * nemlčí.
   */
  const naNalez = ({ data }: { data: string }) => {
    if (zamek.current) return;
    const qr = poznejQr(data);
    if (!qr) {
      setCizi(true);
      return;
    }
    zamek.current = true;
    void nalozS(qr).finally(() => {
      zamek.current = false;
    });
  };

  const otevriHledacek = async () => {
    setChyba(null);
    setDoNastaveni(false);

    if (!opravneni?.granted) {
      const odpoved = await zadejOpravneni();
      if (!odpoved.granted) {
        // <b>Dvě různé situace, dvě různé rady.</b> Odmítnutí v dialogu
        // se dá vzít zpět dalším klepnutím; odepření „natrvalo" se dá
        // zrušit jedině v nastavení telefonu, a tam je potřeba poslat.
        setDoNastaveni(!odpoved.canAskAgain);
        setChyba(
          odpoved.canAskAgain
            ? 'Bez přístupu k foťáku skenovat nejde. Kód se dá opsat z ruky dole.'
            : 'Přístup k foťáku je odepřený v nastavení telefonu.',
        );
        return;
      }
    }

    zamek.current = false;
    setCizi(false);
    setHledacek(true);
  };

  // Hledáček rovnou, když sem poslal *Klíč k lodi*. Jednou, ne při
  // každém překreslení.
  const otevreno = useRef(false);
  useEffect(() => {
    if (skenovat !== '1' || otevreno.current) return;
    otevreno.current = true;
    void otevriHledacek();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skenovat]);

  /**
   * QR z obrázku. Tahle cesta je tu kvůli snímku obrazovky: kód přijde ve
   * zprávě jako obrázek a namířit foťák není na co.
   */
  const zGalerie = async () => {
    setChyba(null);
    setDoNastaveni(false);
    try {
      // Na fotky systémový výběr oprávnění nepotřebuje — vybírá uživatel
      // v systémovém okně a appka dostane jen ten jeden soubor.
      const vybrane = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (vybrane.canceled) return;

      const nalezy = await scanFromURLAsync(vybrane.assets[0].uri, ['qr']);
      // Na jedné fotce bývá víc QR; bere se první, který je náš.
      const qr = nalezy
        .map((n: { data: string }) => poznejQr(n.data))
        .find((d: DruhQr | null) => d !== null);
      if (!qr) {
        setChyba(
          'Na tom obrázku QR Orlického poháru není. Musí na něm být celý QR, ne jen jeho část.',
        );
        return;
      }
      await nalozS(qr);
    } catch {
      // Obrázek se nemusí dát přečíst (formát, oprávnění, prázdný výběr).
      // Opsání z ruky zůstává, takže se tím nic nekončí.
      setChyba('Ten obrázek přečíst nešlo. Zkus jiný, nebo kód opiš.');
    }
  };

  const odpoj = async () => {
    await zapomenKlic();
    zapomenOpravneni();
    setKdo(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.pozadi, padding: 16 }}>
      <Nadpis
        tlumene="Appka se nepřihlašuje heslem. Kód nebo QR si vystav na webu, ve svém účtu."
        naZpet={() => router.back()}
        zpetKam="Zpátky">
        Přihlášení kódem z webu
      </Nadpis>

      {kdo ? (
        <Karta>
          <Text style={{ color: t.text, fontSize: 16, fontWeight: '600' }}>{kdo}</Text>
          <Text style={{ color: t.tlumeny, marginTop: 2 }}>
            Telefon je napojený na tenhle účet.
          </Text>
          {/* <b>Odpojit platí jen tady.</b> Aby klíč přestal platit i na
              serveru, musí ho majitel odebrat na webu — tohle je pro
              telefon, který mám v ruce, odebrání na webu pro ten, co jsem
              ztratil. */}
          <Akce text="Odpojit tenhle telefon" onPress={odpoj} />
        </Karta>
      ) : null}

      <Karta>
        <Text style={{ color: t.tlumeny, marginBottom: 8 }}>
          {kdo ? 'Napojit na jiný účet' : 'QR kód z webu'}
        </Text>
        <Akce text="Naskenovat QR" onPress={otevriHledacek} vypnuto={pracuje} />
        <Akce text="Vybrat obrázek z galerie" onPress={zGalerie} vypnuto={pracuje} />
      </Karta>

      <Karta>
        <Text style={{ color: t.tlumeny, marginBottom: 8 }}>…nebo kód opiš</Text>
        <TextInput
          value={kod}
          onChangeText={setKod}
          placeholder={`${DELKA} znaků, např. JKM6 2Q7P`}
          placeholderTextColor={t.tlumeny}
          autoCapitalize="characters"
          autoCorrect={false}
          // Celou adresu z QR to taky vezme, `kodZeVstupu` si kód vybere.
          style={{
            color: t.text,
            borderColor: t.hranicePole,
            borderWidth: 1,
            borderRadius: 10,
            padding: 12,
            fontSize: 20,
            letterSpacing: 2,
          }}
        />
        <Akce
          text={pracuje ? 'Napojuji…' : 'Napojit'}
          onPress={() => void napojKodem(kodZeVstupu(kod))}
          pracuje={pracuje}
        />
      </Karta>

      {chyba ? (
        <Text style={{ color: t.stavZruseny, marginTop: 8 }}>{chyba}</Text>
      ) : null}
      {doNastaveni ? (
        <Akce text="Otevřít nastavení telefonu" onPress={() => void Linking.openSettings()} />
      ) : null}

      <Text style={{ color: t.tlumeny, marginTop: 16, fontSize: 13 }}>
        Kód i QR najdeš na webu v nabídce pod svým jménem, v Mém účtu.
      </Text>
      <Text
        style={{ color: t.voda, marginTop: 6, fontSize: 13 }}
        onPress={() => void Linking.openURL(`${WEB}/muj-ucet`)}>
        {WEB.replace('https://', '')}/muj-ucet
      </Text>

      {/* <b>Hledáček je modal, ne vlastní obrazovka.</b> Výsledek se tím
          nemusí předávat parametrem cesty zpátky a zavření nemá co udělat
          se zásobníkem obrazovek. Foťák běží jen dokud je modal otevřený. */}
      <Modal
        visible={hledacek}
        animationType="slide"
        onRequestClose={() => setHledacek(false)}>
        <View style={s.hledacek}>
          <CameraView
            style={s.obraz}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={naNalez}
          />
          <View style={[s.rada, { paddingTop: okraje.top + 8 }]}>
            <Text style={s.vysvetleni}>
              {cizi
                ? VETA_CIZI
                : 'Namiř na QR z Orlického poháru: z Mého účtu, QR pro telefon, nebo kód do posádky.'}
            </Text>
          </View>
          <Pressable
            onPress={() => setHledacek(false)}
            accessibilityRole="button"
            accessibilityLabel="Zrušit skenování"
            style={({ pressed }) => [
              s.zrusit,
              { bottom: okraje.bottom + 24, backgroundColor: t.papir },
              pressed && { opacity: 0.6 },
            ]}>
            <Text style={[s.zrusitText, { color: pismoNaVyplni(t, t.papir) }]}>Zrušit</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  hledacek: { flex: 1, backgroundColor: '#000' },
  obraz: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  rada: { paddingHorizontal: 16, paddingBottom: 8 },
  // Na obraz z foťáku se nedá spoléhat jako na podklad, proto vlastní.
  vysvetleni: {
    color: '#FCFCFB',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  // Terč 44 pt jako všude jinde (`tools/kontrola-dotyku.py`).
  zrusit: {
    position: 'absolute',
    alignSelf: 'center',
    minHeight: 44,
    minWidth: 140,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zrusitText: { fontSize: 16, fontWeight: '700' },
});
