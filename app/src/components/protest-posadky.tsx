import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Akce, Karta } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import {
  nactiProtesty,
  podejProtest,
  stahniProtest,
  type PodanyProtest,
  type ProtestyLodi,
} from '@/lib/api';
import { popisekIkonky } from '@/lib/prilohy-pravidla';

/**
 * <b>Protest posádky z telefonu</b> (Filip, 11. 12. 2026).
 *
 * Karta na obrazovce závodníka, ne v laděných obrazovkách rozhodčího. Ukáže
 * se jen tehdy, když je co dělat: běží protestní lhůta některé dojeté
 * rozjížďky (ZPJ 60.3(b)), nebo loď už nějaký protest podala. Jinak tu
 * nestojí nic — většinu dne posádka protest nepotřebuje.
 *
 * Výběr lodí je dlaždicemi, ne seznamem s háčky: na molu se klepe palcem
 * a dlaždice s číslem na plachtě se trefí i v rukavici.
 */
export function ProtestPosadky({ serie, zavod, obnoveni }: { serie: string; zavod: string; obnoveni?: unknown }) {
  const t = useTheme();
  const [data, setData] = useState<ProtestyLodi | null>(null);
  const [otevreno, setOtevreno] = useState(false);
  const [rozjizdka, setRozjizdka] = useState<number | null>(null);
  const [proti, setProti] = useState<number[]>([]);
  const [popis, setPopis] = useState('');
  const [zprosteni, setZprosteni] = useState(false);
  const [pracuje, setPracuje] = useState(false);
  const [chyba, setChyba] = useState<string | null>(null);
  const [hotovo, setHotovo] = useState<string | null>(null);

  const nacti = useCallback(async () => {
    try {
      setData(await nactiProtesty(serie, zavod));
    } catch {
      // Bez signálu karta zůstane, jak byla; protest nespěchá na vteřiny.
    }
  }, [serie, zavod]);

  useEffect(() => {
    void nacti();
  }, [nacti, obnoveni]);

  if (!data) return null;
  const otevrene = data.rozjizdky.filter((r) => r.lzePodat);
  // Protesty proti mé lodi (Filip, 11. 12. 2026): i po lhůtě, dokud komise
  // nerozhodne; stažený server nevydá.
  const protiMne = data.protiMne ?? [];
  if (otevrene.length === 0 && data.podane.length === 0 && protiMne.length === 0) return null;

  const vybrana = otevrene.find((r) => r.cislo === rozjizdka) ?? (otevrene.length === 1 ? otevrene[0] : null);
  const konecLhuty = otevrene.reduce<string | null>(
    (a, r) => (r.lhutaDo && (!a || r.lhutaDo > a) ? r.lhutaDo : a),
    null,
  );

  function zavri() {
    setOtevreno(false);
    setRozjizdka(null);
    setProti([]);
    setPopis('');
    setZprosteni(false);
    setChyba(null);
  }

  async function odesli() {
    if (!vybrana || proti.length === 0) return;
    setPracuje(true);
    setChyba(null);
    try {
      const v = await podejProtest(serie, zavod, {
        rozjizdka: vybrana.cislo,
        proti,
        popis: popis.trim() || null,
        zadaZprosteni: zprosteni,
      });
      if (!v.ok) return setChyba(v.chyba);
      zavri();
      setHotovo('Protest je podaný. Komise ho uvidí u rozhodnutí.');
      await nacti();
    } catch {
      setChyba('Bez signálu se protest neodeslal. Zkus to znovu.');
    } finally {
      setPracuje(false);
    }
  }

  function stahni(p: PodanyProtest) {
    Alert.alert('Stáhnout protest?', `Protest na ${p.proti.map((l) => l.lod).join(', ')} se stáhne.`, [
      { text: 'Nechat', style: 'cancel' },
      {
        text: 'Stáhnout',
        style: 'destructive',
        onPress: async () => {
          setPracuje(true);
          try {
            const v = await stahniProtest(serie, zavod, p.id);
            setHotovo(v.ok ? 'Protest je stažený.' : v.chyba);
            await nacti();
          } catch {
            setHotovo('Bez signálu se protest nestáhl. Zkus to znovu.');
          } finally {
            setPracuje(false);
          }
        },
      },
    ]);
  }

  return (
    <Karta>
      <Text style={{ color: t.tlumeny, fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 2 }}>
        PROTEST
      </Text>

      {protiMne.map((p) => (
        <View
          key={`proti-${p.id}`}
          style={{
            borderLeftWidth: 4,
            borderLeftColor: t.vystraha,
            paddingLeft: 10,
            marginBottom: 10,
            paddingRight: (p.prilohy?.length ?? 0) > 0 ? 48 : 0,
          }}>
          {(p.prilohy?.length ?? 0) > 0 ? (
            <IkonkaPriloh serie={serie} zavod={zavod} id={p.id} pocet={p.prilohy!.length} />
          ) : null}
          <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>
            {p.protestujici.lod} protestuje proti tvé lodi
          </Text>
          <Text style={{ color: t.tlumeny, marginTop: 2 }}>
            {p.rozjizdka}. rozjížďka{p.popis ? ` · ${p.popis}` : ''} · podáno {cas(p.podanoV)}
          </Text>
          <Text style={{ color: t.text, marginTop: 4 }}>
            Přijď na projednání k rozhodčímu a sleduj vývěsku.
          </Text>
        </View>
      ))}

      {otevrene.length > 0 && !otevreno ? (
        <>
          <Text style={{ color: t.text, fontSize: 15, marginBottom: 8 }}>
            Protestní lhůta běží{konecLhuty ? ` do ${cas(konecLhuty)}` : ''}.
          </Text>
          <Akce
            text="Podat protest"
            barva={t.stavZruseny}
            onPress={() => {
              setHotovo(null);
              setOtevreno(true);
            }}
          />
        </>
      ) : null}

      {otevreno ? (
        <View style={{ gap: 10 }}>
          {otevrene.length > 1 ? (
            <>
              <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>Která rozjížďka</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {otevrene.map((r) => (
                  <Dlazdice
                    key={r.cislo}
                    vybrana={vybrana?.cislo === r.cislo}
                    nahore={`${r.cislo}.`}
                    dole={r.lhutaDo ? `do ${cas(r.lhutaDo)}` : ''}
                    onPress={() => {
                      setRozjizdka(r.cislo);
                      setProti([]);
                    }}
                  />
                ))}
              </View>
            </>
          ) : vybrana ? (
            <Text style={{ color: t.tlumeny }}>
              {vybrana.cislo}. rozjížďka{vybrana.lhutaDo ? ` · lhůta do ${cas(vybrana.lhutaDo)}` : ''}
            </Text>
          ) : null}

          {vybrana ? (
            <>
              <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>Na kterou loď</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {vybrana.lode.map((l) => (
                  <Dlazdice
                    key={l.prihlaskaId}
                    siroka
                    vybrana={proti.includes(l.prihlaskaId)}
                    nahore={l.lod}
                    dole={l.cisloPlachty ?? ''}
                    onPress={() =>
                      setProti((p) =>
                        p.includes(l.prihlaskaId) ? p.filter((x) => x !== l.prihlaskaId) : [...p, l.prihlaskaId],
                      )
                    }
                  />
                ))}
              </View>
              {/* <b>Vytlačená loď</b> (R13, Filip 11. 12. 2026): kdo uhnul od
                  bóje nebo mimo start, protože ho jiná loď vytlačila, žádá
                  zproštění viny podle ZPJ 43.1(a). Komise to uvidí u podání. */}
              <Dlazdice
                siroka
                vybrana={zprosteni}
                nahore="Vytlačili nás"
                dole="žádáme zproštění viny, ZPJ 43.1(a)"
                onPress={() => setZprosteni((z) => !z)}
              />
              <TextInput
                value={popis}
                onChangeText={setPopis}
                maxLength={300}
                multiline
                placeholder="Co se stalo, nepovinné. Třeba ZPJ 10 u návětrné."
                placeholderTextColor={t.tlumeny}
                style={{
                  color: t.text,
                  minHeight: 64,
                  borderWidth: 1,
                  borderColor: t.hranicePole,
                  borderRadius: 10,
                  padding: 10,
                  textAlignVertical: 'top',
                }}
              />
            </>
          ) : null}

          {chyba ? <Text style={{ color: t.stavZruseny }}>{chyba}</Text> : null}

          <Akce
            text={proti.length > 1 ? `Odeslat protest na ${proti.length} ${proti.length <= 4 ? 'lodě' : 'lodí'}` : 'Odeslat protest'}
            barva={t.stavZruseny}
            vypnuto={!vybrana || proti.length === 0}
            pracuje={pracuje}
            onPress={odesli}
          />
          <Akce text="Zpět" barva={t.tlumeny} onPress={zavri} />
        </View>
      ) : null}

      {hotovo ? <Text style={{ color: t.text, marginTop: 8 }}>{hotovo}</Text> : null}

      {data.podane.map((p) => (
        <View
          key={p.id}
          style={{
            borderTopWidth: 1,
            borderTopColor: t.linka,
            marginTop: 10,
            paddingTop: 10,
            paddingRight: 48,
          }}>
          {/* Ikonka příloh v rohu (Filip, 12. 12. 2026): s počtem, nebo
              „+", dokud se dá přidávat. Rozhodnutý protest bez příloh nemá nic. */}
          {(p.prilohy?.length ?? 0) > 0 || (!p.stazenoV && !p.rozhodnuto) ? (
            <IkonkaPriloh serie={serie} zavod={zavod} id={p.id} pocet={p.prilohy?.length ?? 0} />
          ) : null}
          <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>
            {p.rozjizdka}. rozjížďka · na {p.proti.map((l) => l.lod).join(', ')}
          </Text>
          <Text style={{ color: t.tlumeny, marginTop: 2 }}>
            {p.zadaZprosteni ? 'žádáme zproštění · ' : ''}{p.popis ? `${p.popis} · ` : ''}podáno {cas(p.podanoV)}
            {p.stazenoV ? ` · staženo ${cas(p.stazenoV)}` : p.rozhodnuto ? ' · komise rozhodla' : ''}
          </Text>
          {!p.stazenoV && !p.rozhodnuto ? (
            <View style={{ marginTop: 6 }}>
              <Akce text="Stáhnout protest" barva={t.tlumeny} pracuje={pracuje} onPress={() => stahni(p)} />
            </View>
          ) : null}
        </View>
      ))}
    </Karta>
  );
}

/**
 * Ikonka příloh v pravém horním rohu dlaždice protestu (Filip, 12. 12. 2026):
 * sponka s počtem, bez příloh „+". Kreslí se menší, než na co se klepe —
 * terč má 44 × 44 pt. Vede na obrazovku příloh.
 */
function IkonkaPriloh({ serie, zavod, id, pocet }: { serie: string; zavod: string; id: number; pocet: number }) {
  const t = useTheme();
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/protest-prilohy', params: { serie, zavod, id: String(id) } })}
      accessibilityRole="button"
      accessibilityLabel={popisekIkonky(pocet)}
      style={({ pressed }) => ({
        position: 'absolute',
        top: pocet > 0 ? 0 : 4,
        right: 0,
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 22,
        backgroundColor: pressed ? t.zvyrazneni : 'transparent',
        zIndex: 1,
      })}>
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path
          d="M16.5 6.5v10a4.5 4.5 0 0 1-9 0V5a3 3 0 0 1 6 0v10.5a1.5 1.5 0 0 1-3 0V6.5"
          stroke={t.voda}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      <Text
        style={{
          position: 'absolute',
          right: 2,
          bottom: 2,
          minWidth: 18,
          paddingHorizontal: 3,
          borderRadius: 9,
          overflow: 'hidden',
          textAlign: 'center',
          fontSize: 12,
          fontWeight: '700',
          color: t.papir,
          backgroundColor: t.voda,
          fontVariant: ['tabular-nums'],
        }}>
        {pocet > 0 ? pocet : '+'}
      </Text>
    </Pressable>
  );
}

/** Dlaždice k výběru, aspoň 52 pt vysoká (dotyk 44 pt s rezervou). */
function Dlazdice({
  nahore,
  dole,
  vybrana,
  siroka,
  onPress,
}: {
  nahore: string;
  dole: string;
  vybrana: boolean;
  siroka?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: vybrana }}
      style={({ pressed }) => ({
        minHeight: 52,
        minWidth: siroka ? '47%' : 72,
        flexGrow: siroka ? 1 : 0,
        paddingHorizontal: 10,
        paddingVertical: 6,
        justifyContent: 'center',
        borderRadius: 10,
        borderWidth: 2,
        borderColor: vybrana ? t.stavZruseny : pressed ? t.voda : t.linka,
        backgroundColor: vybrana ? t.zvyrazneni : t.papir,
      })}>
      <Text numberOfLines={1} style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>
        {nahore}
      </Text>
      {dole ? (
        <Text numberOfLines={1} style={{ color: t.tlumeny, fontSize: 13, fontVariant: ['tabular-nums'] }}>
          {dole}
        </Text>
      ) : null}
    </Pressable>
  );
}

function cas(iso: string) {
  return new Date(iso).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
}
