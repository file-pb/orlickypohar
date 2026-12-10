import { usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radek } from '@/components/ui';
import { nabidniAktualizaci, useNabidka } from '@/components/verze-appky';
import { useData } from '@/hooks/use-data';
import { useTheme } from '@/hooks/use-theme';
import { useZmenaUctu } from '@/hooks/use-zmena-uctu';
import { jePrihlasen, relaceVyprsela } from '@/lib/identita';
import { KONEC_UKAZKY, nabidka } from '@/lib/nabidka';
import { mojeOpravneni } from '@/lib/opravneni';
import { prepniUkazku } from '@/components/prepni-ukazku';
import { NEJDELSI_JIZDA_S } from '@/lib/start';
import { bezicZaznam } from '@/lib/tracker/zaznam';
import { ukazkaBezi } from '@/lib/ukazka';
import * as Updates from 'expo-updates';
import { useUpdates } from 'expo-updates';

import { CERSTVE_OVERENO_MS, nactiPamet, predChvili, stavJs, type StavJs } from '@/lib/aktualizace';
import { puvod, verzeKratce } from '@/lib/verze';

/**
 * Kebab: všechno, co není „co teď".
 *
 * <b>Proč to není na obrazovce.</b> Filip, 7. 11. 2026: *„to menu hoď pod
 * nějaký kebab, ať to neotravuje."* Účet, lodě, klíč a trasa jsou věci,
 * které se vyřizují jednou — na břehu, v klubovně, před sezónou. Na
 * obrazovce, kterou má posádka otevřenou celou rozjížďku, jsou to čtyři
 * řádky, přes které se kouká na to podstatné.
 *
 * <b>Terč má 44 pt, i když ty tři tečky jsou malé.</b> Kreslí se menší,
 * než na co se klepe — jinak by to byl přesně ten případ, který měření
 * 30. 10. 2026 našlo třicetkrát (`tools/kontrola-dotyku.py`).
 */

export function Kebab() {
  const t = useTheme();
  const router = useRouter();
  const okraje = useSafeAreaInsets();
  const [otevreno, setOtevreno] = useState(false);
  const cesta = usePathname();
  const [vUkazce, setVUkazce] = useState(ukazkaBezi());
  const [vysila, setVysila] = useState(vysilaTed());
  // Oprávnění se drží minutu (`lib/opravneni.ts`); nabídka je na každé
  // obrazovce a dotaz za přechod by na vodě stál čekání u každého klepnutí.
  const { obnov: obnovOpravneni } = useData(mojeOpravneni);
  const { data: ucet, obnov: obnovUcet } = useData(async () => ({
    prihlasen: ukazkaBezi() || (await jePrihlasen()),
    vyprselo: !ukazkaBezi() && (await relaceVyprsela()),
  }));

  /**
   * <b>Napojí-li se telefon jinde, header to musí vědět hned.</b> Kebab se
   * připojí jednou za běh appky, takže bez tohohle by „Přihlásit" svítilo
   * dál nad telefonem, který už za účet jedná — až do prvního otevření
   * nabídky. Oprávnění jdou s ním: co účet smí, je důvod se napojovat.
   */
  useZmenaUctu(obnovUcet);
  useZmenaUctu(obnovOpravneni);

  // Balíček v obchodě jen na Androidu — jinde ho CI nezapisuje a dotaz by
  // byl zbytečný. Obnovuje se při otevření nabídky, stejně jako oprávnění.
  const { data: nabidkaData, obnov: obnovBalicek } = useNabidka();
  const novaVerze = nabidkaData?.nabidka ?? null;
  const aktualizace = useUpdates();
  const pamet = nactiPamet();
  const js = Updates.isEnabled
    ? stavJs({
        zapnute: true,
        nouzove: Updates.isEmergencyLaunch,
        pripravena: aktualizace.isUpdatePending,
        hleda: false,
        odmitnuta: pamet.odmitnuta !== null,
        chyba: aktualizace.checkError?.message ?? null,
        kontrola: pamet.kontrola,
      })
    : null;
  const verze = verzeKratce(nabidkaData?.nase ?? null, puvod().otisk, js, Date.now(), novaVerze);
  const stavovy = js ? stavovyRadek(js, Date.now()) : null;

  // Zavřít dřív, než se někam jde: jinak by nabídka zůstala viset nad
  // obrazovkou, na kterou se právě přešlo.
  const jdi = (cil: string) => {
    setOtevreno(false);
    // <b>Domů se nevrší, nahrazuje.</b> `push` by z páté obrazovky
    // udělal šestou a gesto zpět by vedlo tam, odkud člověk právě utekl;
    // `navigate` na kořen zásobník srovná.
    if (cil === '/') router.navigate('/');
    else router.push(cil as Parameters<typeof router.push>[0]);
  };

  return (
    <View style={s.rada}>
      {/* <b>Přihlášení patří na header, vedle teček</b> (Filip, 26. 11.
          2026). Ne do nabídky pod nimi: tam ho v hospodě marně hledal,
          zatímco appka mlčky ukazovala jen sledování. Je vidět na každé
          obrazovce a zmizí, jakmile telefon za někoho jedná — pak už
          místo nahoře nezabírá nic.

          <b>Vede na *Mám kód*, ne na poskytovatele</b> (rozhodnuto
          26. 11. 2026, `docs/ROZCESTNIK.md`, *Přihlášení bez cesty na
          Zitadel*, bod 4). Do té doby otevíralo stránku `ucty.klihovka.cz`
          s heslem, které pořadatel nemá. Slovo „Přihlásit" zůstává, protože
          ho lidé hledají; obrazovka za ním řekne, že se to dělá kódem
          z webu. Neplatí na něj `prihlasovaniJde`: kód na poskytovateli
          nezávisí, a appka bez jeho adresy by se jinak nenapojila vůbec. */}
      {/* Na obrazovkách, které přihlášení samy nabízejí, by druhé tlačítko
          jen překrylo nadpis — v simulátoru 9. 12. 2026 leželo přes
          „Účet a nastavení" i jeho podtitul. */}
      {ucet && !ucet.prihlasen && cesta !== '/ucet' && cesta !== '/mam-kod' ? (
        <Pressable
          onPress={() => jdi('/mam-kod')}
          accessibilityRole="button"
          accessibilityLabel="Přihlásit se kódem z webu"
          // <b>Obrysové, ne plné</b> (Filip, 10. 12. 2026, závěr konzilia
          // o rozcestníku). Místo vedle teček zůstává; plná `voda` ale byla
          // na první obrazovce fanouška nejsilnější prvek, silnější než
          // regata na řadě. Podklad `papir` zůstává, protože tlačítko visí
          // nad čímkoliv — stejně jako podklad teček.
          style={({ pressed }) => [
            s.prihlasit,
            { backgroundColor: t.papir, borderColor: t.voda },
            pressed && { opacity: 0.6 },
          ]}>
          <Text style={[s.prihlasitText, { color: t.voda }]}>
            {ucet.vyprselo ? 'Přihlásit znovu' : 'Přihlásit'}
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        onPress={() => {
          setOtevreno(true);
          setVUkazce(ukazkaBezi());
          setVysila(vysilaTed());
          // <b>Ptát se až při otevření, ne jednou při startu.</b> Kebab
          // visí v kořenovém rozvržení, takže se připojí jedinkrát za běh
          // aplikace — a `useData` načítá právě tehdy. Kdo v tu chvíli
          // ještě nebyl přihlášený (klíč ze SecureStore se čte asynchronně)
          // nebo zapnul ukázku až potom, měl nabídku bez oprávnění do
          // konce běhu. Měřeno v simulátoru 18. 11. 2026: v ukázce
          // s pořadatelem závodu řádek *Stavba trati* chyběl.
          // Opakované otevření nestojí dotaz — drží ho `mojeOpravneni`.
          void obnovOpravneni();
          void obnovUcet();
          void obnovBalicek();
        }}
        accessibilityRole="button"
        accessibilityLabel="Nabídka"
        style={({ pressed }) => [s.terc, pressed && { opacity: 0.5 }]}>
        {/* <b>Tečky potřebují podklad.</b> Nabídka visí nad vším, takže
            pod ní může být cokoliv — na tmavě tyrkysovém pruhu stavu
            z nich 7. 11. 2026 v simulátoru nebylo vidět nic. Podklad má
            barvu papíru a 34 pt; terč zůstává 44. */}
        <View style={[s.podklad, { backgroundColor: t.papir, borderColor: t.linka }]}>
          <View style={[s.tecka, { backgroundColor: t.tlumeny }]} />
          <View style={[s.tecka, { backgroundColor: t.tlumeny }]} />
          <View style={[s.tecka, { backgroundColor: t.tlumeny }]} />
        </View>
      </Pressable>

      <Modal
        visible={otevreno}
        transparent
        animationType="fade"
        onRequestClose={() => setOtevreno(false)}>
        {/* Klepnutí vedle zavírá. Je to větší terč než cokoliv v nabídce,
            a tedy nejsnazší cesta zpátky. */}
        <Pressable style={s.stin} onPress={() => setOtevreno(false)} />
        <View
          style={[
            s.panel,
            { backgroundColor: t.papir, borderColor: t.linka, paddingTop: okraje.top + 8 },
          ]}>
          {/* <b>Stavový řádek nahoře, jen když je co dělat</b> (konzilium
              9. 12. 2026, ZAVER.md B-3). Nová verze v obchodě, stažená
              verze čekající na restart, nouzové spuštění, odmítnutá verze
              nebo dlouho neověřená. V normálním stavu tu není nic a verze
              je v popisu *Účet a nastavení*. Nahoře proto, že kdo tu řádku
              nevidí, jede dál na starém (Filip, 26. 11. 2026: *„aby se to
              nemuselo odhadovat"*). */}
          {novaVerze && novaVerze.druh !== 'nic' ? (
            <Radek
              text="Nová verze appky"
              popis={
                novaVerze.druh === 'aktualizovat'
                  ? 'stáhne se přímo tady'
                  : novaVerze.druh === 'dokoncit'
                    ? 'stahuje se — appka se pak sama restartuje'
                    : novaVerze.playNenabizi
                      ? 'Play ji tomuhle telefonu ještě nenabídl'
                      : 'v Obchodě Play'
              }
              hodnota="aktualizovat"
              barvaHodnoty={t.voda}
              onPress={() => {
                setOtevreno(false);
                nabidniAktualizaci(novaVerze);
              }}
            />
          ) : stavovy ? (
            <Radek
              text={stavovy.text}
              popis={stavovy.popis}
              barvaHodnoty={t.vystraha}
              hodnota="!"
              onPress={() => jdi('/ucet')}
            />
          ) : null}
          {nabidka({
            prihlasen: ucet?.prihlasen ?? false,
            ukazka: vUkazce,
            vysila,
            cesta,
            verze,
          }).map((k) => (
            <Radek
              key={k.cil}
              text={k.text}
              popis={k.popis}
              hodnota={k.hodnota}
              barvaHodnoty={k.hodnota ? t.voda : undefined}
              onPress={() => {
                if (k.cil !== KONEC_UKAZKY) return jdi(k.cil);
                setOtevreno(false);
                if (prepniUkazku(router, false)) setVUkazce(false);
              }}
            />
          ))}
          {/* <b>Zavřít ztlumené</b> (ZAVER.md B, `2-design`): tučné a modré
              bylo nejtěžším prvkem nabídky, přitom nikam nevede. Klepnutí
              vedle zavírá taky. */}
          <Pressable
            onPress={() => setOtevreno(false)}
            style={({ pressed }) => [s.zavrit, pressed && { opacity: 0.5 }]}>
            <Text style={[s.zavritText, { color: t.tlumeny }]}>Zavřít</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

/**
 * Vysílá telefon právě polohu? Záznam starší než nejdelší možná jízda je
 * zapomenutý, ne běžící — stejně jako v `aktualizator.tsx`.
 */
function vysilaTed(): boolean {
  try {
    const z = bezicZaznam();
    return z !== null && Date.now() - z.zacatek <= NEJDELSI_JIZDA_S * 1000;
  } catch {
    return false;
  }
}

/**
 * Stavový řádek lidskou řečí, nebo `null`, když je všechno v pořádku.
 * „Otisk" ani „balíček č." sem nepatří (`4-jazyk`); ty jsou v Účtu.
 */
function stavovyRadek(js: StavJs, ted: number): { text: string; popis: string } | null {
  switch (js.druh) {
    case 'pripravena':
      return { text: 'Nová verze čeká na restart', popis: 'použije se sama, až appka nic nedrží' };
    case 'nouzove':
      return { text: 'Appka jede na starší verzi', popis: 'stažená verze se nenačetla' };
    case 'odmitnuta':
      return { text: 'Appka jede na starší verzi', popis: 'poslední nová verze se nevzala' };
    case 'neovereno':
      // Na vodě kontrola padá často; svítit má teprve dlouhé neověření.
      // Bez jediného úspěšného ověření (čerstvá instalace) se nesvítí:
      // v simulátoru to 9. 12. 2026 svítilo hned po spuštění. Popis Účtu
      // „neověřeno" to říká tak jako tak.
      if (!js.naposledyOk || ted - js.naposledyOk < CERSTVE_OVERENO_MS) return null;
      return { text: 'Verzi se nedaří zjistit', popis: `naposledy ${predChvili(ted, js.naposledyOk)}` };
    default:
      return null;
  }
}

const s = StyleSheet.create({
  // Terč je 44 pt, tečky uvnitř mají dohromady 16.
  terc: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  podklad: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tecka: { width: 4, height: 4, borderRadius: 2 },

  stin: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  panel: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    borderBottomWidth: 1,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  // Tečky a tlačítko v jedné řadě, zarovnané doprava od kotvy
  // v `app/_layout.tsx`.
  rada: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // <b>Terč je 44 pt na výšku jako tečky</b> — táž mez
  // (`tools/kontrola-dotyku.py`). Napoprvé tu stálo 36 a kontrola to
  // v CI zastavila; komentář přitom tvrdil 44. Měřená mez je k tomu, aby
  // se takhle nedalo lhát ani sobě.
  prihlasit: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: 'center',
  },
  prihlasitText: { fontSize: 14, fontWeight: '700' },

  zavrit: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  zavritText: { fontSize: 16, fontWeight: '400' },
});
