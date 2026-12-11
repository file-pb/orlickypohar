import Constants from 'expo-constants';
import {
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  RecordingPresets,
} from 'expo-audio';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { Akce, Karta, Nadpis } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { nactiProtesty, type PodanyProtest } from '@/lib/api';
import {
  NEJVIC_ZVUK_S,
  mikrofonVBalicku,
  popisPrilohy,
  procNejdeFotka,
  procNejdeVideo,
  zbyva,
} from '@/lib/prilohy-pravidla';
import {
  nahrajSoubor,
  nahrajVideo,
  smazPrilohu,
  velikostSouboru,
  type PrilohaProtestu,
} from '@/lib/prilohy-protestu';

/**
 * <b>Přílohy k protestu</b> (Filip, 12. 12. 2026): fotky, videa a záznam.
 *
 * Na kartu protestu se nevešly — tam je jen ikonka v rohu dlaždice a ta
 * vede sem. Vidí je obě strany protestu (ZPJ 63.6) a komise; přidávat
 * a mazat smí jen loď, která protest podala, do rozhodnutí komise.
 *
 * <b>Natočit video a nahrát záznam chce mikrofon</b>, a ten dnešní balíček
 * appky nemá (`mikrofonVBalicku`). Do té doby jde fotka foťákem nebo
 * z galerie a video z galerie — to zvládne aktualizace po síti.
 */
export default function PrilohyProtestu() {
  const t = useTheme();
  const { serie, zavod, id } = useLocalSearchParams<{ serie: string; zavod: string; id: string }>();
  const [protest, setProtest] = useState<PodanyProtest | null>(null);
  const [vlastni, setVlastni] = useState(false);
  const [nacteno, setNacteno] = useState(false);
  const [pracuje, setPracuje] = useState(false);
  const [zprava, setZprava] = useState<string | null>(null);
  const mikrofon = mikrofonVBalicku(Constants.expoConfig as { plugins?: unknown[] } | null);

  const nacti = useCallback(async () => {
    try {
      const data = await nactiProtesty(serie, zavod);
      const cislo = Number(id);
      const moje = data?.podane.find((p) => p.id === cislo);
      const proti = data?.protiMne?.find((p) => p.id === cislo);
      setProtest(moje ?? proti ?? null);
      setVlastni(Boolean(moje));
    } catch {
      // Bez signálu zůstane, co bylo.
    } finally {
      setNacteno(true);
    }
  }, [serie, zavod, id]);

  useEffect(() => {
    void nacti();
  }, [nacti]);

  if (!nacteno) return <Stack.Screen options={{ title: 'Přílohy' }} />;
  if (!protest)
    return (
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 64 }}>
        <Stack.Screen options={{ title: 'Přílohy' }} />
        <Text style={{ color: t.text }}>Tenhle protest tu není. Možná ho komise už vyřídila.</Text>
      </ScrollView>
    );

  const prilohy = protest.prilohy ?? [];
  const meni = vlastni && !protest.stazenoV && !protest.rozhodnuto;
  const zbyvaPriloh = zbyva(prilohy.length);

  async function hotovo(v: { ok: true } | { ok: false; chyba: string }, ok: string) {
    setZprava(v.ok ? ok : v.chyba);
    if (v.ok) await nacti();
  }

  async function fotka(zFotaku: boolean) {
    setZprava(null);
    if (zFotaku) {
      const p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) return setZprava('Bez povolení foťáku to nejde. Povol ho v Nastavení.');
    }
    const volby: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      quality: 0.8,
      // JPEG místo HEIC: server přepočítává do WebP a HEIC nečte.
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    };
    const v = zFotaku ? await ImagePicker.launchCameraAsync(volby) : await ImagePicker.launchImageLibraryAsync(volby);
    const a = v.canceled ? null : v.assets[0];
    if (!a) return;
    const chyba = procNejdeFotka(a.fileSize ?? velikostSouboru(a.uri));
    if (chyba) return setZprava(chyba);
    setPracuje(true);
    try {
      await hotovo(
        await nahrajSoubor(serie, zavod, protest!.id, 'Foto', a.uri, a.mimeType ?? 'image/jpeg'),
        'Fotka je u protestu.',
      );
    } finally {
      setPracuje(false);
    }
  }

  async function video(natocit: boolean) {
    setZprava(null);
    if (natocit) {
      const p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) return setZprava('Bez povolení foťáku to nejde. Povol ho v Nastavení.');
    }
    const volby: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['videos'],
      videoMaxDuration: 60,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    };
    const v = natocit ? await ImagePicker.launchCameraAsync(volby) : await ImagePicker.launchImageLibraryAsync(volby);
    const a = v.canceled ? null : v.assets[0];
    if (!a) return;
    const bajtu = a.fileSize ?? velikostSouboru(a.uri);
    const sekund = Math.max(1, Math.round((a.duration ?? 0) / 1000));
    const typ = a.mimeType ?? (a.uri.toLowerCase().endsWith('.mov') ? 'video/quicktime' : 'video/mp4');
    const chyba = procNejdeVideo(bajtu, sekund, typ);
    if (chyba) return setZprava(chyba);
    setPracuje(true);
    setZprava('Video se nahrává…');
    try {
      await hotovo(await nahrajVideo(serie, zavod, protest!.id, a.uri, typ, bajtu, sekund), 'Video je u protestu.');
    } finally {
      setPracuje(false);
    }
  }

  function smaz(p: PrilohaProtestu) {
    Alert.alert('Smazat přílohu?', `${popisPrilohy(p.druh, p.sekund)} zmizí i komisi.`, [
      { text: 'Nechat', style: 'cancel' },
      {
        text: 'Smazat',
        style: 'destructive',
        onPress: async () => {
          setPracuje(true);
          try {
            await hotovo(await smazPrilohu(serie, zavod, protest!.id, p.id), 'Příloha je smazaná.');
          } finally {
            setPracuje(false);
          }
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 64, gap: 12 }}>
      <Stack.Screen options={{ title: 'Přílohy' }} />
      <Nadpis>Přílohy k protestu</Nadpis>
      <Text style={{ color: t.tlumeny }}>
        {protest.rozjizdka}. rozjížďka · {protest.protestujici.lod} na {protest.proti.map((l) => l.lod).join(', ')}
      </Text>
      <Text style={{ color: t.tlumeny }}>
        {vlastni ? 'Vidí je komise a protestovaná loď.' : 'Důkazy druhé strany. Vidí je i komise.'}
      </Text>

      {prilohy.length === 0 ? <Text style={{ color: t.text }}>Zatím tu nic není.</Text> : null}

      {prilohy.map((p) => (
        <Karta key={p.id}>
          <Priloha p={p} />
          {meni ? (
            <View style={{ marginTop: 8 }}>
              <Akce text="Smazat přílohu" barva={t.tlumeny} pracuje={pracuje} onPress={() => smaz(p)} />
            </View>
          ) : null}
        </Karta>
      ))}

      {meni && zbyvaPriloh > 0 ? (
        <View style={{ gap: 8 }}>
          <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>Přidat</Text>
          <Akce text="Vyfotit" pracuje={pracuje} onPress={() => void fotka(true)} />
          <Akce text="Fotka z galerie" pracuje={pracuje} onPress={() => void fotka(false)} />
          {mikrofon ? <Akce text="Natočit video" pracuje={pracuje} onPress={() => void video(true)} /> : null}
          <Akce text="Video z galerie" pracuje={pracuje} onPress={() => void video(false)} />
          {mikrofon ? (
            <NahravaniZaznamu
              pracuje={pracuje}
              onHotovo={async (uri, sekund) => {
                setPracuje(true);
                try {
                  await hotovo(
                    await nahrajSoubor(serie, zavod, protest.id, 'Zvuk', uri, 'audio/mp4', sekund),
                    'Záznam je u protestu.',
                  );
                } finally {
                  setPracuje(false);
                }
              }}
            />
          ) : (
            <Text style={{ color: t.tlumeny }}>Natočit video a nahrát záznam půjde v příští verzi appky.</Text>
          )}
          <Text style={{ color: t.tlumeny }}>
            Video nejvýš 60 s a 100 MB, záznam 5 min. Ještě {zbyvaPriloh} z 10.
          </Text>
        </View>
      ) : null}
      {meni && zbyvaPriloh === 0 ? <Text style={{ color: t.tlumeny }}>Víc než 10 příloh nejde.</Text> : null}

      {zprava ? <Text style={{ color: t.text }}>{zprava}</Text> : null}
    </ScrollView>
  );
}

/**
 * Jedna příloha: fotka náhledem, video a záznam tlačítkem. Video otevře
 * systémový přehrávač — vlastní přehrávač videa by byl nativní modul
 * navíc, a ten by posunul otisk.
 */
function Priloha({ p }: { p: PrilohaProtestu }) {
  const t = useTheme();
  if (!p.adresa) return <Text style={{ color: t.tlumeny }}>{popisPrilohy(p.druh, p.sekund)} · teď nejde otevřít</Text>;
  if (p.druh === 'Foto')
    return (
      <Pressable
        onPress={() => void Linking.openURL(p.adresa!)}
        accessibilityRole="imagebutton"
        accessibilityLabel="Fotka k protestu, otevřít"
        style={{ minHeight: 44 }}>
        <Image
          source={{ uri: p.nahled ?? p.adresa }}
          style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 8, backgroundColor: t.linka }}
          resizeMode="cover"
        />
      </Pressable>
    );
  if (p.druh === 'Video')
    return <Akce text={`Přehrát · ${popisPrilohy(p.druh, p.sekund)}`} onPress={() => void Linking.openURL(p.adresa!)} />;
  return <Prehravac adresa={p.adresa} popis={popisPrilohy(p.druh, p.sekund)} />;
}

function Prehravac({ adresa, popis }: { adresa: string; popis: string }) {
  const prehravac = useAudioPlayer(adresa);
  const stav = useAudioPlayerStatus(prehravac);
  return (
    <Akce
      text={`${stav.playing ? 'Zastavit' : 'Přehrát'} · ${popis}`}
      onPress={() => {
        if (stav.playing) prehravac.pause();
        else {
          if (stav.didJustFinish || (stav.duration > 0 && stav.currentTime >= stav.duration)) void prehravac.seekTo(0);
          prehravac.play();
        }
      }}
    />
  );
}

/**
 * Nahrání záznamu. Jen v balíčku s mikrofonem (`mikrofonVBalicku`); jinak
 * se vůbec nevykreslí. Po pěti minutách se zastaví samo.
 */
function NahravaniZaznamu({
  pracuje,
  onHotovo,
}: {
  pracuje: boolean;
  onHotovo: (uri: string, sekund: number) => Promise<void>;
}) {
  const t = useTheme();
  const nahravac = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [od, setOd] = useState<number | null>(null);
  const [ted, setTed] = useState(Date.now());
  const zastavRef = useRef<() => Promise<void>>(async () => {});

  async function zastav() {
    if (od === null) return;
    const sekund = Math.max(1, Math.round((Date.now() - od) / 1000));
    await nahravac.stop();
    setOd(null);
    await setAudioModeAsync({ allowsRecording: false });
    if (nahravac.uri) await onHotovo(nahravac.uri, Math.min(sekund, NEJVIC_ZVUK_S));
  }
  zastavRef.current = zastav;

  useEffect(() => {
    if (od === null) return;
    const i = setInterval(() => {
      setTed(Date.now());
      if (Date.now() - od >= NEJVIC_ZVUK_S * 1000) void zastavRef.current();
    }, 500);
    return () => clearInterval(i);
  }, [od]);

  async function zacni() {
    const p = await requestRecordingPermissionsAsync();
    if (!p.granted) return Alert.alert('Mikrofon', 'Bez povolení mikrofonu to nejde. Povol ho v Nastavení.');
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await nahravac.prepareToRecordAsync();
    nahravac.record();
    setOd(Date.now());
    setTed(Date.now());
  }

  if (od === null) return <Akce text="Nahrát záznam" pracuje={pracuje} onPress={() => void zacni()} />;
  const s = Math.floor((ted - od) / 1000);
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: t.stavZruseny, fontWeight: '700' }}>
        Nahrává se · {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
      </Text>
      <Akce text="Zastavit a uložit" barva={t.stavZruseny} onPress={() => void zastav()} />
    </View>
  );
}
