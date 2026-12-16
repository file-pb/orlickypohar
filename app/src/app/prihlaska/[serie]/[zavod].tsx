import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { ClenSPrepinacem, Rozbal, TextovePole, Volby } from '@/components/pole-formulare';
import { QrPozvanky, type PozvankaProQr } from '@/components/qr-pozvanky';
import { Akce, Chyba, Karta, Nacitani, Nadpis, Prazdno, Radek, Sekce } from '@/components/ui';
import { useData } from '@/hooks/use-data';
import { useTheme } from '@/hooks/use-theme';
import { useZmenaUctu } from '@/hooks/use-zmena-uctu';
import {
  nactiJa,
  nactiLodeNaRegatu,
  nactiLodeZPujcovny,
  nactiPosadkuLodi,
  nactiSerii,
  nactiZavod,
  odeberKlic,
  odeberPripojeni,
  odesliPrihlasku,
  OdmitnutoServerem,
  pozviDoPosadky,
  type ClenLodi,
  type Ja,
  type LodNaRegatu,
  type PosadkaLodi,
  type ShodaLodi,
} from '@/lib/api';
import { rozsah } from '@/lib/datum';
import { pismoNaVyplni } from '@/lib/kontrast';
import {
  DRUHY,
  druhZAdresy,
  druhZApi,
  jePrihlasena,
  kapitanKPredvyplneni,
  lodeDruhu,
  mozniKapitani,
  tlacitkoOdeslani,
  vstupZFormulare,
  vyberLod,
  type Druh,
} from '@/lib/prihlaska-formular';
import {
  coChybi,
  jedeClen,
  jeSvoje,
  kategorieVPoli,
  pocetAPuvod,
  pocetOsob,
  poleFormulare,
  prepniClena,
  vetaOdebrani,
  type Formular,
  type Rozepsano,
} from '@/lib/prihlaska-pole';
import { useZamekRestartu } from '@/lib/restart';
import { STITEK_PUJCOVNI, TELEFONY_NA_LOD } from '@/lib/slovnik-kapitana';
import { SOUHLAS } from '@/lib/souhlas';

const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://orlickypohar.klihovka.cz';

/**
 * <b>Přihláška lodi na regatu nativně</b> (ZA2-3, ZA2-5). Táž jednotná
 * přihláška jako na webu (PL1): loď, která v poháru letos ještě není, se do
 * něj přihlásí touž přihláškou. Pravidla drží sdílený
 * `prihlaska-formular.ts`, stav formuláře `prihlaska-pole.ts`; tady se jen
 * kreslí. Při rozporu platí web.
 *
 * Otevírá ji *Přihlásit* na řádku regaty a `?lod=` přihlášku té lodi:
 * *Upravit* a *Opravit přihlášku* (PL4-2). `?qr=1` k tomu rovnou ukáže QR
 * pro telefon na půjčenou loď (ZA2-8).
 *
 * Posádka se spravuje jen tady (ZA2-6): přepínače, QR pro nového člena
 * a odebrání podržením řádku (ZA2-7).
 */
export default function Prihlaska() {
  const t = useTheme();
  const router = useRouter();
  const { serie, zavod, lod, qr } = useLocalSearchParams<{ serie: string; zavod: string; lod?: string; qr?: string }>();
  const posuv = useRef<ScrollView>(null);
  const [hotovo, setHotovo] = useState<{ lod: string; uprava: boolean } | null>(null);

  const { data, chyba, nacita, obnov } = useData(async () => {
    const [z, s, ja] = await Promise.all([nactiZavod(serie, zavod), nactiSerii(serie), nactiJa()]);
    if (!z || !s) return null;
    const [moje, zPujcovny] = ja
      ? await Promise.all([
          nactiLodeNaRegatu(serie, zavod),
          // Bez půjčovny se vlastní loď přihlásit dá; nabídka bude prázdná.
          nactiLodeZPujcovny(serie, zavod).catch(() => null),
        ])
      : [null, null];
    return { z, s, ja, moje: moje ?? [], zPujcovny: zPujcovny ?? [] };
  }, [serie, zavod]);
  useZmenaUctu(obnov);

  const zpet = () => (router.canGoBack() ? router.back() : router.replace('/'));

  let obsah: ReactNode;
  if (nacita && !data) obsah = <Nacitani />;
  else if (chyba && !data) obsah = <Chyba text={chyba} onZkusZnovu={() => void obnov()} />;
  else if (!data) obsah = <Prazdno text="Tuhle regatu v kalendáři nevidíme." />;
  else if (data.z.stav !== 'Vypsany' && data.z.stav !== 'Odjety')
    // Přihlašuje se od vypsání, i po odjetí: kdo dorazil, se ví až večer.
    obsah = <Prazdno text="Regata zatím není vypsaná, takže se na ni nepřihlašuje." />;
  else if (hotovo)
    obsah = (
      <Karta obrys={t.stavVypsany}>
        <Text accessibilityRole="alert" style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>
          {hotovo.uprava ? 'Přihláška uložená.' : 'Přihláška odeslaná.'}
        </Text>
        <Text style={{ color: t.text, marginTop: 6, lineHeight: 21 }}>
          {hotovo.lod ? `Loď: ${hotovo.lod}. ` : ''}Projde ji rozhodčí. O výsledku ti přijde upozornění a mail; stav
          uvidíš v kalendáři pod regatou.
        </Text>
        <Akce text="Zpátky ke kalendáři" onPress={zpet} />
      </Karta>
    );
  else if (!data.ja)
    obsah = (
      <Karta>
        <Text style={{ color: t.text, lineHeight: 21 }}>
          Loď se na regatu přihlašuje z účtu kapitána. Jedním formulářem přihlásíš i loď, která v poháru ještě nejela,
          nebo loď z půjčovny.
        </Text>
        <Akce text="Přihlásit se kódem z webu" onPress={() => router.push('/mam-kod')} />
      </Karta>
    );
  else
    obsah = (
      <VyberAFormular
        serie={serie}
        zavod={zavod}
        ja={data.ja}
        moje={data.moje}
        zPujcovny={data.zPujcovny}
        kategorie={data.s.kategorie.map((k) => k.nazev)}
        regata={data.z.nazev}
        lodZAdresy={lod}
        qrHned={qr === '1'}
        naPosadku={(y) => posuv.current?.scrollTo({ y: Math.max(0, y - 12), animated: true })}
        naHotovo={setHotovo}
      />
    );

  return (
    <ScrollView
      ref={posuv}
      contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      {/* Bez účtu stojí vpravo nahoře i <i>Přihlásit</i> a jméno regaty
          by zajelo pod něj (simulátor 16. 12. 2026). */}
      <Nadpis
        naZpet={zpet}
        odsazeniVpravo={data && !data.ja ? 150 : undefined}
        tlumene={
          data
            ? `${rozsah(data.z.datum, data.z.datumKonce)}${data.z.poradatel ? ` · ${data.z.poradatel}` : ''} · přihláškou jede loď i pohár ${data.s.rok}`
            : undefined
        }>
        {data ? `Přihláška na ${data.z.nazev}` : 'Přihláška'}
      </Nadpis>
      {obsah}
    </ScrollView>
  );
}

function VyberAFormular({
  serie,
  zavod,
  ja,
  moje,
  zPujcovny,
  kategorie,
  regata,
  lodZAdresy,
  qrHned,
  naPosadku,
  naHotovo,
}: {
  serie: string;
  zavod: string;
  ja: Ja;
  moje: LodNaRegatu[];
  zPujcovny: LodNaRegatu[];
  kategorie: string[];
  regata: string;
  lodZAdresy?: string;
  qrHned: boolean;
  /** Sroluje na oddíl posádky, když se v něm ukáže QR. */
  naPosadku: (y: number) => void;
  naHotovo: (h: { lod: string; uprava: boolean }) => void;
}) {
  const t = useTheme();
  // Z kalendáře přijde jen loď: druh se vezme z její podané přihlášky.
  const [druh, setDruh] = useState<Druh>(() => {
    const podana = moje.find((l) => String(l.lodId) === lodZAdresy)?.podana;
    return podana ? druhZApi(podana.druh) : druhZAdresy(undefined);
  });
  const [zvolena, setZvolena] = useState<string | undefined>(lodZAdresy);

  const lode = lodeDruhu(moje, zPujcovny, druh);
  const vybrana = vyberLod(lode, zvolena, druh);

  return (
    <>
      <View
        accessibilityRole="tablist"
        style={{ flexDirection: 'row', borderWidth: 1, borderColor: t.voda, borderRadius: 10, overflow: 'hidden' }}>
        {DRUHY.map((d) => {
          const je = d.druh === druh;
          return (
            <Pressable
              key={d.druh}
              onPress={() => {
                setDruh(d.druh);
                setZvolena(undefined);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: je }}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 48,
                padding: 6,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: je ? t.voda : 'transparent',
                opacity: pressed ? 0.6 : 1,
              })}>
              <Text
                style={{
                  color: je ? pismoNaVyplni(t, t.voda) : t.voda,
                  fontWeight: '700',
                  fontSize: 14,
                  textAlign: 'center',
                }}>
                {d.text}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {vybrana === 'vyber' ? (
        <>
          <Sekce>Se kterou lodí se hlásíš?</Sekce>
          {lode.map((l) => (
            <Radek
              key={l.lodId}
              text={[l.lod, l.cisloPlachty].filter(Boolean).join(' · ')}
              popis={druh === 'pujcovna' ? STITEK_PUJCOVNI : undefined}
              hodnota={l.podana ? 'přihlášená, upravit ›' : '›'}
              onPress={() => setZvolena(String(l.lodId))}
            />
          ))}
          {druh === 'vlastni' ? (
            <Radek text="Jiná loď, v poháru poprvé" hodnota="›" onPress={() => setZvolena('nova')} />
          ) : null}
        </>
      ) : vybrana === null ? (
        <Prazdno text="Žádná loď z půjčovny teď v poháru volná není. Domluv se s pořadatelem." />
      ) : (
        <FormularLodi
          // Jiná loď nebo druh je jiný formulář: rozepsané údaje se nepřenášejí.
          key={`${druh}/${vybrana === 'nova' ? 'nova' : vybrana.lodId}`}
          serie={serie}
          zavod={zavod}
          ja={ja}
          druh={druh}
          lod={vybrana === 'nova' ? null : vybrana}
          kategorie={kategorie}
          regata={regata}
          qrHned={qrHned}
          naPosadku={naPosadku}
          jinaLod={
            lode.length > 1 || (druh === 'vlastni' && lode.length > 0)
              ? () => setZvolena(druh === 'vlastni' ? 'nova' : undefined)
              : null
          }
          naHotovo={naHotovo}
        />
      )}
    </>
  );
}

/** Odkud je číslo v poli, táž slova jako web. */
const PREPSANY_POCET = 'Počítej i toho, kdo jede bez appky.';
const POCET_ODKUD = {
  prepinace: 'Spočítané z přepínačů. Přepiš, když jede i někdo bez appky.',
  zMinula: 'Tolik vás jelo minule. Přepiš, když je to dnes jinak.',
  podany: PREPSANY_POCET,
  rozepsany: PREPSANY_POCET,
} as const;

function FormularLodi({
  serie,
  zavod,
  ja,
  druh,
  lod,
  kategorie,
  regata,
  qrHned,
  naPosadku,
  jinaLod,
  naHotovo,
}: {
  serie: string;
  zavod: string;
  ja: Ja;
  druh: Druh;
  lod: LodNaRegatu | null;
  kategorie: string[];
  regata: string;
  qrHned: boolean;
  naPosadku: (y: number) => void;
  jinaLod: (() => void) | null;
  naHotovo: (h: { lod: string; uprava: boolean }) => void;
}) {
  const t = useTheme();
  const [r, setR] = useState<Rozepsano>({});
  const [shoda, setShoda] = useState<ShodaLodi | null>(null);
  const [chyba, setChyba] = useState<string | null>(null);
  const [posilam, setPosilam] = useState(false);
  const [udaje, setUdaje] = useState(!!lod && !lod.kategorie);
  const [jinyKapitan, setJinyKapitan] = useState<boolean | null>(null);
  const [celeZneni, setCeleZneni] = useState(false);
  const [qr, setQr] = useState<PozvankaProQr | null>(null);
  const [chybaQr, setChybaQr] = useState<string | null>(null);
  const [pracujuNaPosadce, setPracujuNaPosadce] = useState(false);
  const mistoPosadky = useRef(0);
  // QR server podruhé nevydá, takže ho restart nesmí zahodit taky.
  useZamekRestartu('prihlaska', Object.keys(r).length > 0 || posilam || !!qr);

  const svoje = jeSvoje(druh, lod);
  const {
    data: posadka,
    nacita: nacitaPosadku,
    chyba: chybaPosadky,
    obnovTise: obnovPosadku,
  } = useData<PosadkaLodi>(
    () => (svoje && !lod!.procNeJednotne ? nactiPosadkuLodi(lod!.lodId, serie, zavod) : Promise.resolve(null)),
    [],
  );

  // Telefony půjčené lodi: QR jen na tuhle regatu, po schválení (NA8-4).
  const qrNaRegatu = !!lod && !svoje && jePrihlasena(lod.podana?.stav);

  async function ukazQr() {
    if (!lod) return;
    setPracujuNaPosadce(true);
    setChybaQr(null);
    try {
      const p = await pozviDoPosadky(lod.lodId, serie, zavod);
      if (!p) return setChybaQr('Přihlášení vypršelo. Přihlas se a zkus to znovu.');
      setQr({ ...p, regata: qrNaRegatu ? regata : null });
      naPosadku(mistoPosadky.current);
    } catch (e) {
      setChybaQr(
        (e instanceof OdmitnutoServerem && e.duvod) || 'QR se teď nepodařilo ukázat. Zkus to prosím za chvíli.',
      );
    } finally {
      setPracujuNaPosadce(false);
    }
  }

  // Jednou: každá pozvánka je nový klíč na lodi.
  const qrVystaven = useRef(false);
  useEffect(() => {
    if (!qrHned || !qrNaRegatu || qrVystaven.current) return;
    qrVystaven.current = true;
    void ukazQr();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrHned, qrNaRegatu]);

  if (lod?.procNeJednotne)
    return (
      <View style={{ marginTop: 16 }}>
        <Karta>
          <Text style={{ color: t.text, lineHeight: 21 }}>
            <Text style={{ fontWeight: '700' }}>{lod.lod}</Text>
            {lod.cisloPlachty ? ` · ${lod.cisloPlachty}` : ''} — {lod.procNeJednotne}
          </Text>
        </Karta>
      </View>
    );
  // Bez přepínačů by odeslání počítalo s jinou posádkou, než kapitán čeká.
  if (svoje && nacitaPosadku) return <Nacitani />;

  const zmen = (z: Partial<Rozepsano>) => {
    setR((s) => ({ ...s, ...z }));
    setChyba(null);
  };
  const f: Formular = { druh, lod, lide: posadka?.lide ?? null, shoda, r };
  const podana = lod?.podana ?? null;
  const uprava = !!podana;
  const nazev = lod?.lod ?? r.nazev ?? '';
  const kategorieTed = kategorieVPoli(f);
  const kapitani = mozniKapitani(posadka?.lide ?? []);
  const kapitan = kapitanKPredvyplneni(kapitani, lod, r.kapitan);
  const znakLodi = podana?.poznavaciZnak ?? lod?.poznavaciZnak ?? '';

  function potvrdOdebrani(c: ClenLodi) {
    Alert.alert(`Odebrat: ${c.jmeno}?`, vetaOdebrani(c, nazev, jedeClen(c, r), uprava), [
      { text: 'Nechat', style: 'cancel' },
      { text: 'Odebrat z lodi', style: 'destructive', onPress: () => void odeber(c) },
    ]);
  }

  async function odeber(c: ClenLodi) {
    setPracujuNaPosadce(true);
    try {
      if (c.vazbaId != null) {
        if (!(await odeberPripojeni(lod!.lodId, c.vazbaId))) throw new Error('nepřihlášený');
        // Klíč telefonu server u připojeného účtu nevydá, ukáže ho až teď.
        const zbyl = (await nactiPosadkuLodi(lod!.lodId, serie, zavod))?.lide.find((x) => x.klic === c.klic);
        if (zbyl?.klicId != null) await odeberKlic(lod!.lodId, zbyl.klicId);
      } else if (c.klicId != null) {
        if (!(await odeberKlic(lod!.lodId, c.klicId))) throw new Error('nepřihlášený');
      }
      // Kdo s lodí už jel, v seznamu zůstane; na tuhle regatu ale nejede.
      setR((s) => (jedeClen(c, s) ? prepniClena({ ...f, r: s }, c) : s));
    } catch {
      Alert.alert('Odebrání se nedokončilo', 'Zkontroluj v seznamu, kdo na lodi zůstal, a zkus to znovu.');
    } finally {
      await obnovPosadku();
      setPracujuNaPosadce(false);
    }
  }

  async function odesli(odpoved?: 'ona' | 'jina') {
    const chybi = odpoved === 'ona' || (odpoved && shoda?.vedeJiny) ? null : coChybi(f, kategorieTed);
    if (chybi) return setChyba(chybi);
    setPosilam(true);
    setChyba(null);
    try {
      const vstup = vstupZFormulare(poleFormulare(f, odpoved));
      const v = await odesliPrihlasku(serie, zavod, vstup, uprava);
      if (!v) setChyba('Přihlášení vypršelo. Přihlas se a zkus to znovu.');
      else if (v.shoda) setShoda(v.shoda);
      else naHotovo({ lod: v.lod ?? nazev, uprava });
    } catch (e) {
      setChyba(e instanceof Error ? e.message : 'Přihlášku se teď nedaří odeslat. Zkus to prosím za chvíli.');
    } finally {
      setPosilam(false);
    }
  }

  const poznamka = { color: t.tlumeny, fontSize: 14, lineHeight: 20, marginTop: 6 } as const;
  const poleKategorie = (
    <Volby
      popisek="Kategorie"
      moznosti={kategorie.map((k) => ({ hodnota: k, text: k }))}
      vybrana={kategorieTed}
      naVyber={(k) => zmen({ kategorie: k })}
    />
  );
  const poleZnaku = (
    <TextovePole
      popisek="Poznávací znak"
      poznamka="Podle znaku vás pozná rozhodčí v cíli; číslo plachty má jen asi pětina lodí."
      placeholder="třeba: červený trup, modrý pruh na plachtě"
      maxLength={60}
      value={r.znak ?? znakLodi}
      onChangeText={(znak) => zmen({ znak })}
    />
  );
  const polePlachty = (
    <TextovePole
      popisek="Číslo plachty"
      dodatek="(když má)"
      maxLength={20}
      autoCapitalize="characters"
      autoCorrect={false}
      value={r.plachta ?? lod?.cisloPlachty ?? ''}
      onChangeText={(plachta) => zmen({ plachta })}
    />
  );

  return (
    <>
      <Sekce>Loď</Sekce>
      <Karta>
        {lod ? (
          <>
            <Text style={{ color: t.text, fontSize: 17 }}>
              <Text style={{ fontWeight: '700' }}>{lod.lod}</Text>
              {[lod.cisloPlachty, lod.kategorie, druh === 'pujcovna' ? STITEK_PUJCOVNI : null]
                .filter(Boolean)
                .map((x) => ` · ${x}`)
                .join('')}
            </Text>
            {znakLodi ? <Text style={poznamka}>Poznávací znak: {znakLodi}</Text> : null}
            {druh === 'pujcovna' ? (
              <Text style={poznamka}>
                Přihlašuješ ji ty ({ja.zobrazovane}) a jedeš na ní. Po regatě se posádka a telefony od lodi odpojí,
                příště si ji půjčí někdo jiný.
              </Text>
            ) : null}
            {druh === 'majitel' ? (
              <Text style={poznamka}>
                Ty jsi na tuhle regatu dočasný kapitán. Rozhodčí uvidí, že loď přihlašuje někdo jiný než majitel.
              </Text>
            ) : null}
            {svoje ? (
              <Rozbal text="Změnit údaje lodi" otevreno={udaje} naPrepnuti={() => setUdaje((x) => !x)}>
                {polePlachty}
                {kategorieTed !== null ? (
                  poleKategorie
                ) : (
                  <Text style={poznamka}>Kategorii lodi v poháru mění rozhodčí. Napiš mu to do poznámky.</Text>
                )}
                {poleZnaku}
                {jePrihlasena(podana?.stav) ? (
                  <Text style={poznamka}>Změna plachty nebo kategorie vrátí schválenou přihlášku rozhodčímu.</Text>
                ) : null}
              </Rozbal>
            ) : null}
            {jinaLod && !uprava ? (
              <Radek text="Jiná loď" hodnota="›" barva={t.voda} onPress={jinaLod} vedleSebe />
            ) : null}
          </>
        ) : (
          <>
            <TextovePole
              popisek="Název lodi"
              maxLength={120}
              autoCorrect={false}
              value={r.nazev ?? ''}
              onChangeText={(n) => {
                // Jiné jméno je jiná loď: nalezená shoda už neplatí.
                setShoda(null);
                zmen({ nazev: n, zmenaKapitana: undefined });
              }}
            />
            {shoda ? <Mezikrok shoda={shoda} druh={druh} r={r} zmen={zmen} odpovez={odesli} posilam={posilam} /> : null}
            {druh === 'vlastni' ? (
              <>
                {poleKategorie}
                {polePlachty}
                {poleZnaku}
              </>
            ) : !shoda ? (
              <Text style={poznamka}>
                Napiš název lodi, jak jede v poháru. Majitel dostane oznámení a rozhodčí uvidí, že loď přihlašuje někdo
                jiný než majitel.
              </Text>
            ) : null}
          </>
        )}
      </Karta>
      {lod && shoda ? (
        <Mezikrok shoda={shoda} druh={druh} r={r} zmen={zmen} odpovez={odesli} posilam={posilam} />
      ) : null}
      {podana?.zmenaKapitana === 'Koupe' && !shoda ? (
        <Text style={poznamka}>Změna kapitána: koupě. Rozhodčí schválením přihlášky potvrdí i předání.</Text>
      ) : null}

      <Sekce>Kapitán</Sekce>
      <Karta>
        <Text style={{ color: t.text, fontSize: 16 }}>
          {ja.zobrazovane}
          {ja.email ? <Text style={{ color: t.tlumeny }}> · {ja.email}</Text> : null}
        </Text>
        {svoje ? (
          <Rozbal
            text="Kapitán je někdo jiný"
            otevreno={jinyKapitan ?? kapitan !== ''}
            naPrepnuti={() => setJinyKapitan(!(jinyKapitan ?? kapitan !== ''))}>
            {kapitani.length > 0 ? (
              <Volby
                popisek="Kdo je na tuhle regatu kapitánem"
                moznosti={[
                  { hodnota: '', text: `${ja.zobrazovane} (já)` },
                  ...kapitani.map((c) => ({ hodnota: c.klic, text: c.jmeno })),
                ]}
                vybrana={kapitan}
                naVyber={(k) => zmen({ kapitan: k })}
              />
            ) : (
              <Text style={poznamka}>Kapitánem může být jen někdo s účtem připojený k lodi. Přidej ho přes QR níž.</Text>
            )}
            <Text style={poznamka}>Kdo je kapitánem, kormidluje a za loď na regatě odpovídá.</Text>
          </Rozbal>
        ) : null}
      </Karta>

      <View onLayout={(e) => (mistoPosadky.current = e.nativeEvent.layout.y)}>
        <Sekce>Kdo jede</Sekce>
      </View>
      {posadka ? (
        <Karta>
          {posadka.lide.map((c) => (
            <ClenSPrepinacem
              key={c.klic}
              jmeno={c.jmeno}
              popis={
                c.ja
                  ? 'kapitán'
                  : [c.naposledyJel ? `naposledy ${c.naposledyJel.slice(0, 4)}` : null, c.maTelefon ? 'telefon' : null]
                      .filter(Boolean)
                      .join(' · ')
              }
              jede={jedeClen(c, r)}
              naPrepnuti={c.ja ? undefined : () => zmen(prepniClena(f, c))}
              naOdebrani={c.smimOdebrat && !pracujuNaPosadce ? () => potvrdOdebrani(c) : undefined}
            />
          ))}
          {posadka.lide.some((c) => c.smimOdebrat) ? (
            <Text style={poznamka}>Koho chceš z lodi odebrat, podrž na jeho řádku prst.</Text>
          ) : null}
          {posadka.parovatJde ? (
            qr ? null : (
              <Akce
                text={pracujuNaPosadce ? 'Připravuji…' : 'Přidat člena: ukaž mu QR'}
                onPress={() => void ukazQr()}
                pracuje={pracujuNaPosadce}
              />
            )
          ) : (
            <Text style={poznamka}>
              Telefony se k lodi připojí, až ji rozhodčí do poháru schválí. Do té doby stačí počet osob na palubě.
            </Text>
          )}
        </Karta>
      ) : (
        <Text style={poznamka}>
          {chybaPosadky
            ? 'Posádku se teď nepodařilo načíst. Stačí počet osob na palubě.'
            : lod
              ? 'Posádku na lodi, kterou nevedeš, zapisuje její kapitán. Stačí počet osob na palubě.'
              : 'Posádku přidáš přes QR, až rozhodčí loď do poháru schválí. Teď stačí počet osob na palubě.'}
        </Text>
      )}
      {qrNaRegatu && !qr ? (
        <Akce
          text={pracujuNaPosadce ? 'Připravuji…' : `${TELEFONY_NA_LOD}: ukaž QR`}
          onPress={() => void ukazQr()}
          pracuje={pracujuNaPosadce}
        />
      ) : null}
      {chybaQr ? (
        <Text accessibilityRole="alert" style={{ color: t.stavZruseny, fontWeight: '600', marginTop: 8 }}>
          {chybaQr}
        </Text>
      ) : null}
      {qr && lod ? (
        <View style={{ marginTop: 12 }}>
          <QrPozvanky
            pozvanka={qr}
            lod={lod.lod}
            cisloPlachty={lod.cisloPlachty ?? null}
            dalsi={{
              text: pracujuNaPosadce ? 'Připravuji…' : qrNaRegatu ? 'Další QR na regatu' : 'Další QR pro telefon',
              onPress: () => void ukazQr(),
              pracuje: pracujuNaPosadce,
            }}
            onHotovo={() => {
              setQr(null);
              // Kdo QR mezitím naskenoval, je v seznamu.
              if (svoje) void obnovPosadku();
            }}
          />
        </View>
      ) : null}

      <TextovePole
        popisek="Počet osob na palubě"
        poznamka={posadka ? POCET_ODKUD[pocetAPuvod(f).puvod] : undefined}
        keyboardType="number-pad"
        maxLength={2}
        value={pocetOsob(f)}
        onChangeText={(p) => zmen({ pocetOsob: p.replace(/\D/g, '') })}
      />
      <TextovePole
        popisek="Poznámka pro pořadatele"
        dodatek="(nepovinná)"
        multiline
        maxLength={1000}
        value={r.poznamka ?? podana?.poznamka ?? ''}
        onChangeText={(x) => zmen({ poznamka: x })}
      />

      {/* Souhlas dává odeslání, bez zaškrtávátka (Filip, 6. 12. 2026). Celé
          znění je pod rozklepnutím jako na webu. */}
      <Text style={[poznamka, { marginTop: 20 }]}>
        Odesláním přihlášky {druh === 'pujcovna' ? 'kormidelník' : 'kapitán'} prohlašuje, že loď jede podle pravidel na
        vlastní nebezpečí, že se zaznamenává její poloha a že posádka i loď mají platné doklady.
      </Text>
      <Rozbal text="Celé prohlášení" otevreno={celeZneni} naPrepnuti={() => setCeleZneni((x) => !x)}>
        <Text style={{ color: t.text, lineHeight: 21 }}>{SOUHLAS}</Text>
        <Radek
          text="Vypsání závodu"
          hodnota="web ›"
          onPress={() =>
            void Linking.openURL(
              `${WEB}/serie/${encodeURIComponent(serie)}/zavody/${encodeURIComponent(zavod)}/vypsani`,
            )
          }
        />
        <Radek
          text="Co se s údaji děje"
          hodnota="web ›"
          onPress={() => void Linking.openURL(`${WEB}/osobni-udaje`)}
        />
      </Rozbal>

      {chyba ? (
        <Text accessibilityRole="alert" style={{ color: t.stavZruseny, fontWeight: '600', marginTop: 12 }}>
          {chyba}
        </Text>
      ) : null}
      <Pressable
        onPress={() => void odesli()}
        disabled={posilam}
        accessibilityRole="button"
        accessibilityState={{ disabled: posilam, busy: posilam }}
        style={({ pressed }) => ({
          minHeight: 56,
          marginTop: 12,
          paddingHorizontal: 14,
          borderRadius: 12,
          backgroundColor: t.voda,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed || posilam ? 0.6 : 1,
        })}>
        <Text style={{ color: pismoNaVyplni(t, t.voda), fontSize: 18, fontWeight: '700', textAlign: 'center' }}>
          {posilam ? 'Odesílám…' : tlacitkoOdeslani(nazev, uprava)}
        </Text>
      </Pressable>
      <Text style={poznamka}>
        Projde ji rozhodčí. O výsledku ti přijde upozornění a mail; stav uvidíš v kalendáři pod regatou.
      </Text>
    </>
  );
}

/**
 * <b>Mezikrok</b> (PL1-7, PL1-8): jméno nové lodi sedí s lodí v poháru, nebo
 * loď vede jiný kapitán. Odpověď odešle tentýž formulář.
 */
function Mezikrok({
  shoda,
  druh,
  r,
  zmen,
  odpovez,
  posilam,
}: {
  shoda: ShodaLodi;
  druh: Druh;
  r: Rozepsano;
  zmen: (z: Partial<Rozepsano>) => void;
  odpovez: (o: 'ona' | 'jina') => Promise<void>;
  posilam: boolean;
}) {
  const t = useTheme();
  const lod = [shoda.lod, shoda.cisloPlachty].filter(Boolean).join(' · ');
  const veta = { color: t.text, lineHeight: 21 } as const;
  const tucne = { fontWeight: '700' } as const;
  let obsah: ReactNode;
  if (shoda.vedeJiny && druh === 'vlastni')
    obsah = (
      <>
        <Text style={veta}>
          Kapitánem {shoda.lod} je v poháru <Text style={tucne}>{shoda.kapitan}</Text>.
        </Text>
        <Volby
          popisek="Proč ji přihlašuješ ty?"
          moznosti={[
            { hodnota: 'koupe', text: 'Loď jsem koupil(a)' },
            { hodnota: 'pujceni', text: 'Půjčil(a) jsem si ji od majitele' },
          ]}
          vybrana={r.zmenaKapitana ?? null}
          naVyber={(z) => zmen({ zmenaKapitana: z })}
        />
        <Text style={{ color: t.tlumeny, fontSize: 14, marginTop: 6 }}>
          Body zůstávají lodi. Rozhodčí uvidí „změna kapitána: koupě“ a schválením přihlášky potvrdí i předání.
        </Text>
        {shoda.lodId > 0 ? (
          <Akce text="Ne, je to jiná loď" onPress={() => void odpovez('jina')} vypnuto={posilam} />
        ) : null}
      </>
    );
  else if (shoda.vedeJiny)
    obsah = (
      <Text style={veta}>
        <Text style={tucne}>{lod}</Text> vede v poháru {shoda.kapitan}. Odesláním ji přihlásíš na tuhle regatu jako loď
        půjčenou od majitele.
      </Text>
    );
  else
    obsah = (
      <>
        <Text style={veta}>
          Není to <Text style={tucne}>{lod}</Text>, která pohár jela?
        </Text>
        <Akce text="Ano, je to ona" onPress={() => void odpovez('ona')} vypnuto={posilam} />
        {druh === 'vlastni' ? (
          <Akce text="Ne, jiná loď" onPress={() => void odpovez('jina')} vypnuto={posilam} />
        ) : null}
      </>
    );
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ borderWidth: 2, borderColor: t.vystraha, borderRadius: 10, padding: 12, marginTop: 12 }}>
      {obsah}
    </View>
  );
}
