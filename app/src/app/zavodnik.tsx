import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { ActivityIndicator, Alert, AppState, Pressable } from 'react-native';

import { Baterie } from '@/components/baterie';
import { Preskok } from '@/components/preskok';
import { PropadleQrRadek } from '@/components/propadle-qr';
import { ProtestPosadky } from '@/components/protest-posadky';
import { Karta, Nacitani, Nadpis, Prazdno } from '@/components/ui';
import { useData } from '@/hooks/use-data';
import { useTheme } from '@/hooks/use-theme';
import { nactiDnesniRegatuPodrobne, type ClenPosadky, type ZavodnikDnes } from '@/lib/api';
import { posledniZnameni, znameniStartu } from '@/lib/hlaseni';
import { pismoNaVyplni } from '@/lib/kontrast';
import { ukazkaBezi } from '@/lib/ukazka';
import { nadpisKonce, platiKonec, podtitulKonce } from '@/lib/konec-dne';
import {
  denDoVety,
  klic as nactiKlic,
  klicNaRegatu,
  nastavSledovani,
  prazskyDen,
  stalyKlic,
  type Klic,
} from '@/lib/klic';
import { hlasim, obnovHlaseni, vypniHlaseni, type Hlasim } from '@/lib/tracker/hlasim-se';
import { jeTrvala, vetaPotize, vetaSporu } from '@/lib/tracker/duvod';
import { stavNahravani } from '@/lib/tracker/nahravani';
import { predJakDlouho } from '@/lib/tracker/stav';
import {
  obnovZaznam, odblokujOdesilani, pozastavZaznam, bezicZaznam, otevrenyZaznam, type Zaznam,
} from '@/lib/tracker/zaznam';
import { spustZaznamNaPozadi, zastavZaznamNaPozadi } from '@/lib/tracker/uloha';

/**
 * Co vidí posádka na vodě.
 *
 * <b>Odpočet tu schválně není</b> (nález R34, rozhodnuto 29. 10. 2026):
 * *„odpočet u posádek není v prvních verzích potřeba, navíc je to zdroj
 * problémů."* Zpožděný odpočet na lodi lže; barva stavu se zpožděním
 * nelže, jen zestárne. Řídit se má znameními komise, ne telefonem.
 * <b>Ale na obrazovce to nestojí.</b> 7. 11. 2026: *„tohle tam nedávej,
 * co je závodníkům do toho."* Proč tu odpočet není, je naše věc; posádce
 * se ukazuje stav, ne omluva za to, co chybí.
 *
 * <b>Není to na klepání.</b> Všechno tady zapsal někdo jiný — rozhodčí
 * nebo komise. Posádka to jen vidí; potvrzovat vykonání trestu si Miloš
 * sám odmítl: *„abychom jim nekomplikovali život."*
 *
 * <b>Jeden dotaz.</b> Celá obrazovka jde z `GET /lod/dnes`, protože na
 * vodě je signál drahý a čtyři volání znamenají čtyři příležitosti
 * skončit s půlkou obrazovky.
 */

/**
 * Kterou vlajku k pokynu komise hledat na startovní lodi.
 *
 * Od R41 (12. 12. 2026) vlajku vydává server (`PokynDto.vlajka`), protože
 * pokyn komise ji nese jen někdy (Y u vest, zákaz spinakrů žádnou). Odvození
 * z druhu zůstává pro server, který pole ještě nevydává. Písmena jsou táž,
 * jakou nese obrazovka trati rozhodčímu — kdyby se rozešla, mluvil by
 * každý o jiné vlajce. Neznámý druh raději nevypíše nic než špatné
 * písmeno: na vodě se podle něj hledá očima.
 */
function vlajkaPokynu(p: { druh: string; vlajka?: string | null }): string | null {
  if (p.vlajka !== undefined) return p.vlajka || null;
  if (p.druh === 'ZmenaUseku') return 'C';
  if (p.druh === 'ChybejiciZnacka') return 'M';
  return null;
}

/**
 * Které znamení startu naposledy padlo, nebo `null` mimo proceduru.
 * Jen u plánované rozjížďky s časem startu; běžící už řekne „Jede se“.
 */
function fazeStartu(d: ZavodnikDnes, ted: number): string | null {
  if (d.stavRozjizdky !== 'Planovana' || !d.startV) return null;
  return posledniZnameni((Date.parse(d.startV) - ted) / 1000)?.jmeno ?? null;
}

/**
 * Jak se stav rozjížďky řekne posádce — slovem, ne kódem. <b>Během
 * procedury jménem znamení</b> (Filip, 11. 12. 2026: *„podle toho stavu
 * měň barvu té dlaždice a zobrazuj ten stav"*): „Příprava“ řekne víc než
 * „Startuje se“, a kdo houkačku přeslechl, přečte ji tady.
 */
function vetaStavu(d: ZavodnikDnes, faze: string | null): string {
  if (d.stavRozjizdky === 'Probiha') return 'Jede se';
  if (d.stavRozjizdky === 'Zrusena') return 'Zrušeno';
  if (d.stavRozjizdky === 'Dokoncena') return 'Dojeto';
  if (faze) return faze;
  // Plánovaná s časem startu znamená, že se na vodě chystá start;
  // plánovaná bez času znamená, že se čeká na rozhodčího.
  return d.startV ? 'Startuje se' : 'Čeká se';
}

export default function Zavodnik() {
  const t = useTheme();
  const {
    data: odpoved,
    nacita,
    chyba,
    obnov,
    obnovTise,
  } = useData(nactiDnesniRegatuPodrobne, []);
  const data = odpoved?.stav === 'ok' ? odpoved.data : null;

  // Uložený klíč říká, za kterou loď telefon vysílá, i když loď dnes
  // nejede a `/lod/dnes` nevrátí nic (ZÁVĚR bod 11).
  const [muj, setMuj] = useState<Klic | null>(null);
  useEffect(() => {
    if (odpoved?.stav === 'nejede') void nactiKlic().then(setMuj);
  }, [odpoved?.stav]);

  // <b>Tlumená řádka pod jménem lodi</b> (ZÁVĚR ergonomie, bod 11 a
  // posádka na regatu, bod 2): v době regaty na lodi B připomene stálý
  // klíč, klíč na regatu vydaný předem řekne odkdy.
  const [podJmenem, setPodJmenem] = useState<string | null>(null);
  useEffect(() => {
    void Promise.all([stalyKlic(), klicNaRegatu()]).then(([staly, r]) => {
      const ted = Date.now();
      if (!r || r.ukoncenoV) return setPodJmenem(null);
      if (ted < Date.parse(r.platiOd)) {
        return setPodJmenem(`Od ${denDoVety(prazskyDen(r.platiOd))} za loď ${r.lodNazev}.`);
      }
      setPodJmenem(
        staly
          ? `Stálý klíč: loď ${staly.lodNazev}, po regatě se vrátí.`
          : 'Po regatě telefon za žádnou loď nevysílá.',
      );
    });
  }, [odpoved]);

  // <b>Vteřinový tik jen kvůli ukázce.</b> Nabídka přeskoku se musí
  // přepočítat, jak se blíží další troubení, a obrazovka posádky jinak
  // běží bez taktu — hodiny v hlavičce si tikají samy. U vody by
  // překreslování celé obrazovky každou vteřinu bylo placení za nic,
  // takže tiká jen v ukázce a jen dokud je na co čekat.
  const [tik, setTik] = useState(Date.now());
  const vUkazce = ukazkaBezi();
  const doStartuS = data?.startV ? (Date.parse(data.startV) - tik) / 1000 : null;
  const tikat = vUkazce && doStartuS !== null && doStartuS > 0;
  useEffect(() => {
    if (!tikat) return;
    const id = setInterval(() => setTik(Date.now()), 1000);
    return () => clearInterval(id);
  }, [tikat]);

  // <b>Dlaždice přejde na další znamení sama</b>, bez vteřinového tiku:
  // jeden časovač na okamžik, kdy padne další znamení, a přečtení hodin
  // po návratu z pozadí (časovač na pozadí stojí).
  const dalsiZnameniS =
    data?.stavRozjizdky === 'Planovana' && doStartuS !== null
      ? (znameniStartu()
          .map((z) => z.vterinDoStartu)
          .filter((v) => v < doStartuS)
          .sort((a, b) => b - a)[0] ?? null)
      : null;
  useEffect(() => {
    if (dalsiZnameniS === null || doStartuS === null) return;
    const id = setTimeout(() => setTik(Date.now()), (doStartuS - dalsiZnameniS) * 1000 + 50);
    return () => clearTimeout(id);
  }, [dalsiZnameniS, doStartuS]);
  useEffect(() => {
    const posluchac = AppState.addEventListener('change', (stavAppky) => {
      if (stavAppky === 'active') setTik(Date.now());
    });
    return () => posluchac.remove();
  }, []);

  // <b>Tichá obnova</b> (oponentura konce dne, 28. 11. 2026): obrazovka
  // posádky se dřív načetla jednou a dost. Konec dne, který dal rozhodčí
  // na vodě, by posádka uviděla, až by obrazovku zavřela a otevřela —
  // a push o něm schválně nejde. Minuta stačí, konec dne nespěchá na
  // vteřinu; při návratu appky z pozadí hned.
  useEffect(() => {
    const id = setInterval(() => void obnovTise(), 60_000);
    const posluchac = AppState.addEventListener('change', (stavAppky) => {
      if (stavAppky === 'active') void obnovTise();
    });
    return () => {
      clearInterval(id);
      posluchac.remove();
    };
  }, [obnovTise]);

  if (nacita && !data) {
    return (
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Stack.Screen options={{ title: 'Moje regata' }} />
        <Nacitani />
      </ScrollView>
    );
  }

  if (!data) {
    return (
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Stack.Screen options={{ title: 'Moje regata' }} />
        <Nadpis>Moje regata</Nadpis>
        {/* <b>Dva důvody, dvě věty</b> (konzilium *posádky-ergonomie*,
            ZÁVĚR bod 11). Dřív tu stála jedna — „Dnes tvoje loď nikde
            nejede" — a lhala členovi posádky, který klíč nemá: jeho loď
            jet může, jen za ni jeho telefon nevysílá. S klíčem žádné
            tlačítko k párování nepatří, telefon je spárovaný správně. */}
        <Prazdno
          text={
            chyba || odpoved?.stav === 'chyba'
              ? 'Nepovedlo se zjistit, co se dnes jede.'
              : odpoved?.stav === 'nejede'
                ? muj?.lodNazev
                  ? `Vysíláš za loď ${muj.lodNazev}${muj.cisloPlachty ? ` (${muj.cisloPlachty})` : ''}. Loď dnes nejede.`
                  : 'Vysíláš za svou loď. Loď dnes nejede.'
                : 'Telefon za žádnou loď nevysílá. Naskenuj QR od kapitána lodi, se kterou dnes jedeš.'
          }
        />
        {/* Po regatě na půjčovní lodi: proč telefon za loď už nevysílá. */}
        <PropadleQrRadek obnova={odpoved} />
      </ScrollView>
    );
  }

  // <b>Jedeme do přístavu</b>: konec dne má přednost před „Čeká se“.
  // Odložená rozjížďka tu totiž dál visí jako plánovaná — pojede se
  // další den —, a bez přednosti by posádka večer četla, že se čeká.
  const konec = platiKonec(data.konecDne, Date.now()) ? data.konecDne : null;
  const faze = konec ? null : fazeStartu(data, tik);

  // Barva nese stav na dálku. Na světlé ploše tmavé písmo a naopak —
  // bílá na světle zelené dává 2,07:1, tedy hluboko pod mezí.
  // Během procedury tytéž barvy jako panel odpočtu rozhodčího
  // (`odpocet.tsx`, `Bezi`): procedura modře, poslední minuta jantarem,
  // a po startovním znamení zelená, i než server přepne na „Jede se“.
  // Před vyzývacím znamením neutrálně: start je naplánovaný, ale na vodě
  // se ještě nic neděje — a modrá „voda“ by ve světlé sadě splynula
  // s modrou procedury, takže by začátek procedury nebyl vidět.
  const vypln = konec
    ? t.zvyrazneni
    : data.stavRozjizdky === 'Probiha' || faze === 'Start'
      ? t.jede
      : data.stavRozjizdky === 'Zrusena'
        ? t.stavZruseny
        : faze === 'Jedna minuta'
          ? t.vystraha
          : faze
            ? t.procedura
            : t.zvyrazneni;
  const naVyplni = pismoNaVyplni(t, vypln);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
      <Stack.Screen options={{ title: data.zavodNazev }} />

      <View
        style={{
          backgroundColor: vypln,
          borderRadius: 14,
          padding: 18,
          marginBottom: 12,
          // Pruh stavu lodi dole sahá k hranám karty, proto se
          // ořezává rádiusem.
          overflow: 'hidden',
        }}>
        {/* <b>Vpravo nahoře sedí kebab.</b> Nabídka se kreslí nad celým
            zásobníkem obrazovek, takže prvních ~48 pt zprava patří jí —
            7. 11. 2026 v simulátoru se z názvu regaty četlo *„Izole"* a
            zbytek mizel pod třemi tečkami. Odsazení je tedy vlastnost
            téhle první řádky, ne kosmetika. */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingRight: 48 }}>
          <Text style={{ color: naVyplni, fontSize: 13, fontWeight: '700', letterSpacing: 0.6 }}>
            {konec
              ? nadpisKonce(konec.regataKonci).toUpperCase()
              : data.rozjizdka
                ? `ROZJÍŽĎKA ${data.rozjizdka}`
                : 'ZATÍM ŽÁDNÁ ROZJÍŽĎKA'}
          </Text>
          <Text
            numberOfLines={1}
            style={{ color: naVyplni, fontSize: 13, flexShrink: 1, marginLeft: 8 }}>
            {data.zavodNazev}
          </Text>
        </View>

        <Text
          style={{
            color: naVyplni,
            fontSize: 42,
            fontWeight: '800',
            letterSpacing: -1,
            marginTop: 6,
          }}>
          {konec ? 'Do přístavu' : vetaStavu(data, faze)}
        </Text>

        {/* <b>Kdy to nastane</b> (Filip, 7. 11. 2026: *„nerozumím téhle
            obrazovce — kdy nastane"*). Hodina, ne odpočet: hodina se
            zpožděním zestárne, odpočet lže. Po startu se ukazuje, kdy
            se odstartovalo — posádka podle toho pozná, jestli vidí svou
            rozjížďku, nebo tu předí. */}
        {konec ? (
          <Text style={{ color: naVyplni, fontSize: 20, fontWeight: '700', marginTop: 8 }}>
            {podtitulKonce(konec.v, konec.duvod)}
          </Text>
        ) : data.startV ? (
          <Text style={{ color: naVyplni, fontSize: 20, fontWeight: '700', marginTop: 8 }}>
            {data.stavRozjizdky === 'Probiha' || faze === 'Start' ? 'Odstartováno v ' : 'Start v '}
            {new Date(data.startV).toLocaleTimeString('cs-CZ', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        ) : data.orientacniStartV && data.stavRozjizdky === 'Planovana' ? (
          // <b>Orientační čas</b> (Filip, 10. 12. 2026): kdy zhruba se
          // začne, dokud rozhodčí start nespustí. „Zhruba", protože je to
          // slib, ne start — ten řídí appka rozhodčího.
          <Text style={{ color: naVyplni, fontSize: 20, fontWeight: '700', marginTop: 8 }}>
            {'Zhruba v '}
            {new Date(data.orientacniStartV).toLocaleTimeString('cs-CZ', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        ) : null}

        {/* „Poslední znamení“ pod časem tu stávalo do 11. 12. 2026; od té
            doby jméno znamení nese velký nápis i barva dlaždice. */}
        {/* <b>Běžící hodiny</b>, jak je kreslí návrh (`Zavodnik.dc.html`:
            13:58:02). Není to odpočet — ten tu schválně není —, je to
            hodina telefonu, podle které si posádka sama spočítá, kolik
            zbývá. Zpožděná by nelhala, protože hodiny nikdo neposílá po
            síti; jdou z telefonu. */}
        <Hodiny barva={naVyplni} />

        {/* <b>Stav naší lodi patří k hodinám, ne na konec obrazovky</b>
            (Filip, 11. 12. 2026: *„když je loď v trestu, ta informace se
            zobrazuje až dole, musí se za ni odscrollovat … klidně jako
            součást hodin dole pruh, že prostě má trest a co tam musí
            udělat dál"*). Do té doby to byl pruh pod kartami telefonů:
            na vodě ho posádka bez odscrollování nenašla, takže se
            o trestu nedozvěděla ta jediná, kdo ho může odkroužit.

            <b>Je to jediné místo v appce, kde posádka vidí, co o ní
            zapsal někdo jiný</b>, a není to na klepání. Vykonání trestu
            si potvrzovat nebude — Miloš to sám odmítl. */}
        {data.stavLodi ? (
          <View
            style={{
              marginHorizontal: -18,
              marginBottom: -18,
              marginTop: 14,
              paddingHorizontal: 18,
              paddingVertical: 12,
              // Tmavší vrstva přes barvu stavu, ne vlastní barva: pruh
              // musí odsadit od hodin na všech čtyřech výplních, které
              // hlavička umí, a čtvrtý token by se s nimi rozešel.
              //
              // <b>Výjimka: přes čáru</b> (ZA1-2, Filip 14. 12. 2026). Výstraha
              // „hrozí OCS" je jediná věta, kterou posádka nesmí přehlédnout,
              // proto červeně. Barvu pozná podle `vystraha` ze serveru;
              // starší server ji neposílá a pruh zůstane jako dřív.
              backgroundColor: data.stavLodi.vystraha ? t.stavZruseny : 'rgba(0, 0, 0, 0.16)',
              flexDirection: 'row',
              alignItems: 'center',
            }}>
            <Text
              style={{
                color: data.stavLodi.vystraha ? pismoNaVyplni(t, t.stavZruseny) : naVyplni,
                fontSize: 17,
                fontWeight: '800',
                flex: 1,
              }}>
              {data.stavLodi.veta}
            </Text>
            {data.stavLodi.kdy ? (
              <Text
                style={{
                  color: data.stavLodi.vystraha ? pismoNaVyplni(t, t.stavZruseny) : naVyplni,
                  fontSize: 13,
                  opacity: 0.72,
                  marginLeft: 8,
                }}>
                {new Date(data.stavLodi.kdy).toLocaleTimeString('cs-CZ', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Pokyn komise je tu, jen když nějaký je — a nezmizí sám. */}
      {data.pokyny.map((p, i) => (
        <View
          key={`${p.druh}-${p.vyhlasenoV}-${i}`}
          style={{
            backgroundColor: t.papir,
            borderWidth: 1,
            borderColor: t.linka,
            borderLeftWidth: 5,
            borderLeftColor: t.vystraha,
            borderRadius: 12,
            padding: 14,
            marginBottom: 10,
          }}>
          <Text style={{ color: t.vystraha, fontSize: 12, fontWeight: '700', letterSpacing: 0.6 }}>
            POKYN ZÁVODNÍ KOMISE
          </Text>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', marginTop: 4 }}>
            {p.veta}
          </Text>
          {/* <b>Vlajka k pokynu</b> (návrh `Zavodnik-svetly.dc.html`:
              *„Vyhlášeno 14:21 · vlajka S"*). Na vodě se úkon pozná
              podle vlajky na startovní lodi a mluví se o něm písmenem —
              posádka tedy potřebuje vědět, kterou má hledat.

              Písmeno vydává server (R41); viz `vlajkaPokynu`. Pokyn na
              celý den to řekne, ať posádka ví, že platí i v další
              rozjížďce. */}
          <Text style={{ color: t.tlumeny, fontSize: 13, marginTop: 6 }}>
            Vyhlášeno {new Date(p.vyhlasenoV).toLocaleTimeString('cs-CZ', {
              hour: '2-digit',
              minute: '2-digit',
            })}
            {vlajkaPokynu(p) ? ` · vlajka ${vlajkaPokynu(p)}` : ''}
            {p.naCelyDen ? ' · platí celý den' : ''}
          </Text>
        </View>
      ))}

      {/* <b>Protest hned pod trestem</b> (Filip, 12. 12. 2026: *„protest musí
          být vidět hned pod tresty"*). Obojí je to, co o lodi rozhoduje
          komise; dole pod kartami telefonů ho posádka nenašla. Ukáže se,
          jen když běží protestní lhůta nebo protest podala či dostala.
          <b>Až za pokyny komise</b> (Filip, 12. 12. 2026: *„protesty až za
          pokyny pořadatelů"*): pokyn platí pro jízdu teď, protest je až
          po ní. */}
      <ProtestPosadky serie={data.serie} zavod={data.zavod} obnoveni={odpoved} />

      {/* Tohle posádka kontroluje na břehu: že telefon visí u správné lodi.
          <b>Jméno lodi na to nestačí</b> (zbytek R34) — dvě Luny na Orlíku
          nejsou nic divného, a číslo na plachtě je to, čím se loď na vodě
          pozná. Proto je velké a vedle jména. */}
      <Karta>
        {/* Návěští ve stylu „TELEFONY NA LODI": jméno pod ním je loď,
            za kterou telefon vysílá teď (ZÁVĚR bod 11). */}
        <Text
          style={{
            color: t.tlumeny,
            fontSize: 11,
            fontWeight: '700',
            letterSpacing: 0.8,
            marginBottom: 2,
          }}>
          VYSÍLÁŠ ZA LOĎ
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <Text style={{ color: t.text, fontSize: 22, fontWeight: '800' }}>{data.lod}</Text>
          {data.cisloPlachty ? (
            <Text
              style={{
                color: t.tlumeny,
                fontSize: 18,
                fontWeight: '700',
                marginLeft: 8,
                fontVariant: ['tabular-nums'],
              }}>
              {data.cisloPlachty}
            </Text>
          ) : null}
          {data.kategorie ? (
            <Text style={{ color: t.tlumeny, fontSize: 14, marginLeft: 'auto' }}>
              {data.kategorie}
            </Text>
          ) : null}
        </View>

        {podJmenem ? <Text style={{ color: t.tlumeny, marginTop: 4 }}>{podJmenem}</Text> : null}

        {/* Kdo z posádky má klíč, stojí v kartě *Telefony na lodi* —
            tam je u každého i to, jestli vysílá a kolik má baterie. Dva
            seznamy téhož by se lišily jen tím, co zamlčí. */}
      </Karta>

      <StavTelefonu nahravatOd={data.nahravatOd} posadka={data.posadka} konecDne={Boolean(konec)} />

      <TelefonyNaLodi posadka={data.posadka} />

      {/* <b>Přeskok čekání</b> (Filip, 7. 11. 2026: *„ukázku pro závodníka
          vybav také modalem pro přeskočení času"*). Táž součástka jako na
          obrazovce rozhodčího — posádka čeká na týž start a v ukázce je to
          totéž čekání. `obnov` je tu navíc: `/lod/dnes` se načítá jednou,
          takže po posunu startu by obrazovka ukazovala starý čas. */}
      <Preskok doStartuS={doStartuS} poPreskoku={obnov} />
    </ScrollView>
  );
}

/**
 * <b>Karta stavu telefonu</b> (zbytek R34).
 *
 * Posádka má na vodě jednu otázku o telefonu: <i>jede to?</i> A je to
 * otázka, kterou si klade na břehu, ne na vodě — tam už s odpovědí nic
 * neudělá. Proto tu nestojí procenta baterie (*„to uživatel vidí na
 * telefonu nativně"*, Filip, 26. 10. 2026) ani počty bodů; stojí tu
 * <b>jestli telefon ví, co má dělat</b>.
 *
 * Tři stavy, ne dva:
 *
 * <ul>
 *   <li><b>nahrává</b> — záznam běží, stopa vzniká;</li>
 *   <li><b>hlásí se a čeká</b> — režim z klubovny (R3), nahrávání naskočí
 *       samo v T−20; souřadnice se do té chvíle nikam neposílají;</li>
 *   <li><b>nic</b> — telefon o dnešní regatě neví a někdo to musí zapnout.
 *       To je ten stav, kvůli kterému karta existuje.</li>
 * </ul>
 *
 * <b>Čte se z disku, ne z paměti</b>, protože režim i záznam žijí v SQLite
 * (úloha na pozadí se budí v jiném JS kontextu). Překresluje se po deseti
 * sekundách: je to stav, který se mění hlášením po pěti minutách, takže
 * častěji by to byla práce pro nic.
 */
function StavTelefonu({
  nahravatOd,
  posadka,
  konecDne,
}: {
  nahravatOd: string | null;
  posadka: readonly ClenPosadky[];
  /** Dnes se už nezávodí — věta o tom, kdy naskočí nahrávání, by lhala. */
  konecDne?: boolean;
}) {
  const t = useTheme();
  const [stav, setStav] = useState<{ hlas: Hlasim; zaznam: Zaznam | null }>({
    hlas: { zapnuto: false, lod: null, regata: null, nahravatOd: null, posledniHlaseni: 0 },
    zaznam: null,
  });

  useEffect(() => {
    const precti = () => setStav({ hlas: hlasim(), zaznam: bezicZaznam() });
    precti();
    const id = setInterval(precti, 10_000);
    return () => clearInterval(id);
  }, []);

  const [prepina, setPrepina] = useState(false);

  const nahrava = stav.zaznam !== null;
  const hlasi = stav.hlas.zapnuto;
  // Pozastaveno je vědomé rozhodnutí posádky, ne porucha — a pozná se po
  // tom, že telefon o lodi ví, ale nehlásí se a nenahrává.
  const pozastaveno = !nahrava && !hlasi && stav.hlas.lod !== null;

  /**
   * <b>Pozastavit vysílání polohy</b> — Filipova věta z plánu: *„kdo
   * odjíždí, vypne si to sám a není odkázaný na to, že na něj někdo
   * nezapomene."*
   *
   * Dělá se obojí a je to schválně. <b>Lokálně</b> se zastaví záznam i
   * odběr polohy, takže telefon polohu ani nedostává — ne že by ji jen
   * neposílal. A <b>na serveru</b> se klíč odepne ze sledování, protože
   * kdyby se to stalo na vodě bez signálu, nedoslaná dávka by se jinak
   * doposlala potom.
   */
  async function prepni(vysilat: boolean) {
    if (prepina) return;
    setPrepina(true);
    try {
      if (vysilat) {
        const z = otevrenyZaznam();
        if (z?.stav === 'pozastaveny') obnovZaznam(z.id);
        if (obnovHlaseni() || z) await spustZaznamNaPozadi();
      } else {
        const z = bezicZaznam();
        if (z) pozastavZaznam(z.id);
        if (stav.hlas.zapnuto) vypniHlaseni();
        await zastavZaznamNaPozadi();
      }

      // Až za lokální změnou: kdyby se čekalo na server a ten nebyl,
      // posádka by zmáčkla „pozastavit" a telefon by vysílal dál.
      await nastavSledovani(vysilat);
      // Zapnuté vysílání je změna, na kterou zastavená fronta čeká
      // (`duvod.ts`): další odeslání se zkusí hned, ne za čtvrt hodiny.
      if (vysilat) odblokujOdesilani();
    } catch (e) {
      Alert.alert(
        vysilat ? 'Nepovedlo se zapnout' : 'Nepovedlo se úplně vypnout',
        `${e instanceof Error ? e.message : String(e)}\n\n`
          + 'Telefon už polohu nezaznamenává, ale serveru se to nepodařilo říct. '
          + 'Až chytí signál, zkus to znovu.',
      );
    } finally {
      setPrepina(false);
      setStav({ hlas: hlasim(), zaznam: bezicZaznam() });
    }
  }

  // Čas se bere z appky, když ho má — je stažený a platí i bez signálu —
  // a jinak z odpovědi serveru, aby karta řekla hodinu i telefonu, který
  // se ještě nikdy neozval.
  const zapneSe = stav.hlas.nahravatOd ?? (nahravatOd ? Date.parse(nahravatOd) : null);

  const barva = nahrava
    ? t.stavVypsany
    : hlasi
      ? t.voda
      : pozastaveno
        ? t.tlumeny
        : t.stavZruseny;
  const veta = nahrava
    ? 'Nahrává trasu'
    : hlasi
      ? 'Hlásí se a čeká na start'
      : pozastaveno
        ? 'Vysílání polohy vypnuté'
        : 'Nehlásí se';

  // Co o tomhle telefonu ví server. Je to jiná otázka než „co telefon
  // dělá": appka může zapisovat a přitom se k serveru nedostat.
  const ja = posadka.find((c) => c.ja);

  // Proč se trasa neodesílá, když to server řekl a nemá smysl zkoušet
  // dál (krok 2a posádky na regatu). Body přitom zůstávají v telefonu.
  const nahravani = stav.zaznam ? stavNahravani(stav.zaznam.id) : null;
  const potiz = nahravani?.potiz ?? null;
  // Dva telefony jedné lodi na dvou místech (bod 6): body se přijaly,
  // jen o tom má vědět i člověk s telefonem.
  const vetaSporuLodi =
    stav.zaznam && nahravani?.spor ? vetaSporu(stav.zaznam.lod, nahravani.spor.vzdalenostM) : null;
  const vetaOdmitnuti =
    stav.zaznam && jeTrvala(potiz) ? vetaPotize(potiz, stav.zaznam.lod) : null;
  // Vysílání může vypnout i kapitán ze své obrazovky; telefon to pozná
  // až z odmítnutí serveru. Pak tlačítko nabízí zapnout, ne vypnout.
  const vypnutoServerem = potiz === 'vysilani-vypnute';
  const nabidnoutZapnuti = pozastaveno || vypnutoServerem;

  return (
    <Karta>
      {/* <b>Technický stav, ne zpráva o dohledu</b> (Filip, 8. 11. 2026:
          *„jakmile je někde napsáno, že někdo někoho sleduje, první, co
          člověka napadne, je narušení soukromí, a to není smyslem…
          spíš informace pro závodníka o technických podmínkách"*).

          Návrh (`Zavodnik.dc.html`) tu měl *„Komise tě vidí"*. Věcně to
          sedělo — je to jediná věta na obrazovce, kterou neříká appka
          o sobě, nýbrž server o ní — ale říkala to z pohledu toho, kdo
          se dívá. Otázka posádky je jiná a technická: <i>funguje mi
          všechno, nebo mám něco řešit?</i> Nadpis proto odpovídá na ni
          a podrobnost pod ním říká, co přesně telefon dělá.

          <b>Nadpis musí sedět s tím, co stojí pod ním.</b> Napoprvé
          nesl jen to, co ví server, a nad větou *„telefon o dnešní
          regatě neví"* četl *„všechno funguje"* — doslova protimluv
          (simulátor, 8. 11. 2026). Zelená je proto až tehdy, když sedí
          obě strany: telefon zaznamenává nebo se hlásí <b>a</b> server
          má jeho polohu čerstvou. Rozejdou-li se, nadpis řekne tu
          stranu, která drhne.

          <b>Vypnuté vysílání není porucha</b> — posádka si ho vypnula
          sama, takže má tlumenou tečku, ne výstražnou. */}
      {/* <b>Jeden puntík, ne dva.</b> Napoprvé tu stály dvě barevné řádky
          nad sebou — *„Komise tě vidí"* zeleně a hned pod tím *„Nehlásí
          se"* červeně — a na simulátoru se to 7. 11. 2026 četlo jako
          protimluv. Jsou to dvě různé otázky (co ví server × co dělá
          telefon), ale posádka se ptá na tu první; ta druhá je vysvětlení
          k ní, ne druhý stav. */}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View
          style={{
            width: 10,
            height: 10,
            borderRadius: 999,
            // Tečka jde s nadpisem: zelená jen tehdy, když sedí obě
            // strany. Vypnuté vysílání má tlumenou, ne výstražnou —
            // je to volba posádky, ne porucha.
            backgroundColor: !ja
              ? barva
              : nahrava || hlasi
                ? ja.vysila
                  ? t.stavVypsany
                  : t.vystraha
                : barva,
            marginRight: 9,
          }}
        />
        <Text style={{ color: t.text, fontWeight: '700', flex: 1 }}>
          {!ja
            ? veta
            : nahrava || hlasi
              ? ja.vysila
                ? 'Všechno funguje'
                : 'Poloha se neodesílá'
              : pozastaveno
                ? 'Vysílání polohy je vypnuté'
                : 'Záznam není zapnutý'}
        </Text>
        {ja ? (
          <Text style={{ color: t.tlumeny, fontSize: 12 }}>
            {ja.ozvalSeV === null
              ? 'zatím nikdy'
              : predJakDlouho(Date.now() - Date.parse(ja.ozvalSeV))}
          </Text>
        ) : null}
      </View>

      {/* Co dělá tenhle telefon — jen když je co říct vedle toho, co už
          stojí výš. */}
      {ja ? (
        <Text style={{ color: t.tlumeny, fontSize: 13, marginTop: 6 }}>
          {veta}
          {nahrava || hlasi ? '' : ' · nikdo tu záznam nezapnul'}
        </Text>
      ) : null}

      {nahrava && vetaOdmitnuti ? (
        <Text style={{ color: t.text, fontSize: 13, marginTop: 6 }}>{vetaOdmitnuti}</Text>
      ) : nahrava && vetaSporuLodi ? (
        <Text style={{ color: t.text, fontSize: 13, marginTop: 6 }}>{vetaSporuLodi}</Text>
      ) : nahrava ? (
        <Text style={{ color: t.tlumeny, fontSize: 13, marginTop: 6 }}>
          Po dojezdu ho ukonči v Trase. Do té doby na nic klepat nemusíš.
        </Text>
      ) : hlasi ? (
        <>
          <Text style={{ color: t.tlumeny, fontSize: 13, marginTop: 6 }}>
            {zapneSe === null
              ? konecDne
                ? 'Dnes se už nezávodí — nahrávání se samo nezapne.'
                : 'Nahrávání naskočí samo, až rozhodčí po rozpravě zapíše čas startu.'
              : `Nahrávání naskočí samo ve ${new Date(zapneSe).toLocaleTimeString('cs-CZ', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}.`}
          </Text>
          <Text style={{ color: t.tlumeny, fontSize: 12, marginTop: 4 }}>
            {stav.hlas.posledniHlaseni === 0
              ? 'zatím se neozval'
              : `naposledy se ozval ${predJakDlouho(Date.now() - stav.hlas.posledniHlaseni)}`}
          </Text>
        </>
      ) : (
        // Tahle věta je celý účel karty: na vodě už se s tím nedá nic
        // udělat, na břehu ano.
        <Text style={{ color: t.tlumeny, fontSize: 13, marginTop: 6 }}>
          {pozastaveno
            ? 'Telefon polohu nevysílá ani nezaznamenává. Zapnout to jde jedním klepnutím.'
            : 'Telefon o dnešní regatě neví. Zapněte to v klubovně u zápisu — pak už na to '
              + 'posádka nesahá.'}
        </Text>
      )}

      {/* Jediné tlačítko na celé obrazovce posádky — a patří jí: polohu
          vysílá její telefon. Všechno ostatní tady zapsal někdo jiný. */}
      {nahrava || hlasi || pozastaveno ? (
        <Pressable
          onPress={() => {
            if (!nabidnoutZapnuti) {
              Alert.alert(
                'Vypnout vysílání polohy?',
                'Telefon přestane zaznamenávat i vysílat. Ve stopě tím vznikne díra — '
                  + 'a při protestu je stopa to, čím se dokazuje, kde loď byla.',
                [
                  { text: 'Nechat běžet', style: 'cancel' },
                  { text: 'Vypnout', style: 'destructive', onPress: () => void prepni(false) },
                ],
              );
            } else {
              void prepni(true);
            }
          }}
          disabled={prepina}
          style={({ pressed }) => ({
            minHeight: 44,
            marginTop: 12,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: t.linka,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed || prepina ? 0.6 : 1,
          })}>
          {prepina ? (
            <ActivityIndicator color={t.tlumeny} />
          ) : (
            <Text style={{ color: t.text, fontWeight: '600' }}>
              {nabidnoutZapnuti ? 'Zapnout vysílání polohy' : 'Vypnout vysílání polohy'}
            </Text>
          )}
        </Pressable>
      ) : null}
    </Karta>
  );
}

/**
 * Hodiny s vteřinami, jak je kreslí návrh.
 *
 * <b>Netiká to po vteřině zbytečně:</b> `setInterval` stojí, když je appka
 * na pozadí nebo displej zhasne, a po návratu by hodiny ukazovaly starý
 * čas, dokud nepřijde tik. Proto se při návratu čas přečte z hodin dřív,
 * než stihne tiknout — tentýž vzorec jako v `odpocet.tsx`.
 */
function Hodiny({ barva }: { barva: string }) {
  const [ted, setTed] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setTed(Date.now()), 1000);
    const posluchac = AppState.addEventListener('change', (stav) => {
      if (stav === 'active') setTed(Date.now());
    });
    return () => {
      clearInterval(id);
      posluchac.remove();
    };
  }, []);

  return (
    <Text
      style={{
        color: barva,
        fontSize: 15,
        fontWeight: '700',
        marginTop: 8,
        opacity: 0.85,
        fontVariant: ['tabular-nums'],
      }}>
      {new Date(ted).toLocaleTimeString('cs-CZ', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })}
    </Text>
  );
}

/**
 * <b>Telefony na lodi</b> — karta z návrhu (`Zavodnik.dc.html`).
 *
 * Posádka se na břehu ptá na dvě věci a karta odpovídá na obě naráz:
 * <i>hlásí se všichni?</i> (počet v hlavičce) a <i>vydrží nám telefony?</i>
 * (baterie po řádcích). Na vodě už se s odpovědí nedá nic udělat, takže
 * karta není pro vodu — je pro klubovnu.
 *
 * <b>Vlastní baterie se tu ukazuje taky</b>, ačkoliv ji telefon umí sám:
 * řádek bez ní by v seznamu vypadal jako chybějící údaj a posádka by
 * hledala, co je s ním. Slovo *„tvůj"* říká, který řádek je čí — tak to
 * kreslí návrh.
 *
 * <b>Kdo se nehlásí, má místo baterie čas.</b> Procenta telefonu, který se
 * neozval, jsou stará a tvrdila by víc, než se ví; *„nehlásí se 12 min"* je
 * to, co se s tím dá dělat.
 */
function TelefonyNaLodi({ posadka }: { posadka: readonly ClenPosadky[] }) {
  const t = useTheme();
  if (posadka.length === 0) return null;

  const vysila = posadka.filter((c) => c.vysila).length;

  return (
    <Karta>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 8 }}>
        <Text style={{ color: t.tlumeny, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }}>
          TELEFONY NA LODI
        </Text>
        <Text
          style={{ color: t.text, fontSize: 13, fontWeight: '700', marginLeft: 'auto' }}>
          {/* „vysílá" a „vysílají", ne „vysílá" + „jí": na simulátoru se
              7. 11. 2026 četlo *„2 ze 3 vysílájí"*. */}
          {`${vysila} ze ${posadka.length} ${vysila === 1 ? 'vysílá' : 'vysílají'}`}
        </Text>
      </View>

      {posadka.map((c, i) => (
        <View
          key={`${c.jmeno ?? 'bez-jmena'}-${i}`}
          style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 5, gap: 9 }}>
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              backgroundColor: c.vysila ? t.stavVypsany : t.vystraha,
            }}
          />
          <Text style={{ color: t.text, fontSize: 14, flex: 1 }} numberOfLines={1}>
            {c.jmeno ?? 'bez jména'}
            {/* Role jen tam, kde ji server ví z účtu (odchylka 5); ostatní
                posádka štítek nemá, na lodi plné posádky by nic neřekl. */}
            {c.role ? (
              <Text style={{ color: t.tlumeny, fontSize: 12 }}>
                {` · ${c.role === 'Kormidelnik' ? 'kormidelník' : 'kapitán'}`}
              </Text>
            ) : null}
          </Text>

          {c.vysila ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              {c.ja ? <Text style={{ color: t.tlumeny, fontSize: 12 }}>tvůj</Text> : null}
              {c.baterieProcent !== null ? (
                <>
                  <Baterie procent={c.baterieProcent} t={t} />
                  <Text
                    style={{ color: t.tlumeny, fontSize: 12, fontVariant: ['tabular-nums'] }}>
                    {c.baterieProcent} %
                  </Text>
                </>
              ) : (
                <Text style={{ color: t.tlumeny, fontSize: 12 }}>baterii neříká</Text>
              )}
            </View>
          ) : (
            <Text style={{ color: t.vystraha, fontSize: 12 }}>
              {c.ozvalSeV === null
                ? 'zatím se neozval'
                : `nehlásí se ${predJakDlouho(Date.now() - Date.parse(c.ozvalSeV)).replace('před ', '')}`}
            </Text>
          )}
        </View>
      ))}
    </Karta>
  );
}
