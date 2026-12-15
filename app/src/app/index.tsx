import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef } from 'react';
import { Image, Pressable, ScrollView, Text, useColorScheme, View } from 'react-native';

import { Kalendar } from '@/components/kalendar';
import { useData } from '@/hooks/use-data';
import { useMojePrihlasky } from '@/hooks/use-moje-prihlasky';
import { useTheme } from '@/hooks/use-theme';
import { useZmenaUctu } from '@/hooks/use-zmena-uctu';
import {
  nactiDnesniRegatu,
  nactiNejblizsiRegatuLodi,
  nactiPosadkuLodi,
  nactiSerie,
  nactiSerii,
  type Ja,
  type SerieDetail,
} from '@/lib/api';
import { dlazdiceLodi, klicPosadky, lodeANejblizsi, NEJVYS_LODI, type LodAJejiRegata } from '@/lib/dlazdice-lodi';
import { jePrihlasen } from '@/lib/identita';
import { mojeOpravneni } from '@/lib/opravneni';
import { otevri } from '@/lib/otevri-prihlasku';
import { cestaPrihlasky } from '@/lib/prihlaska-cesta';
import { dlazdice, kamRovnou, type Dlazdice, type RegataVKalendari } from '@/lib/rozcestnik';
import { veliNekde } from '@/lib/role';
import { kterySledovat, nejblizsiRegaty, novejsiRocnik } from '@/lib/sledovani';
import { ukazkaBezi } from '@/lib/ukazka';

/**
 * Domovská obrazovka: <b>úvod je kalendář a pod ním dlaždice podle rolí</b>
 * (ZA7-1, Filip 14. a 15. 12. 2026). Kalendář nejbližších tří regat
 * aktuálního ročníku je tu pro každého, i bez účtu; dlaždice *Velím regatě*,
 * *Stavím trať* a *Jedu závod* jsou pod ním dole u palce. Mimo den regaty se
 * úvod nepřeskakuje (ZA7-10). Návrh je v artefaktu „Appka mimo závod“.
 *
 * <b>Co tu bylo předtím.</b> Od 7. 11. 2026 tu bylo jen velké logo —
 * dočasný stav, který si Filip vyžádal, než se rozhodne, co sem patří
 * (*„landing budem měnit, a tak jen teď dočasně jen s logem"*). Tohle je
 * to rozhodnutí; rozvaha a návrh jsou v `docs/ROZCESTNIK.md`
 * a `docs/navrh/rozcestnik.html`.
 *
 * <b>Pravidla jsou vedle</b> (`lib/rozcestnik.ts`), protože se dají ověřit
 * bez telefonu. Tahle obrazovka z nich jen dělá dlaždice a hlídá jednu věc,
 * o které pravidla vědět nemůžou: <b>jestli jsou data jistá</b>.
 *
 * <b>Přeskočit se smí jen podle přečtených rolí.</b> Dokud `/ja` neodpoví,
 * nebo když selže, vypadá každý jako čtenář — a kdyby se podle toho
 * přesměrovávalo, skončil by rozhodčí bez signálu bez dlaždic a vypadalo
 * by to, že mu appka sebrala půlku funkcí. Proto se při chybě kreslí
 * rozcestník: ukázat víc, než člověk potřebuje, je menší škoda než poslat
 * ho jinam, než chtěl.
 *
 * <b>Dva dotazy, oba levné.</b> `/ja` drží minutu (`lib/opravneni.ts`),
 * `/lod/dnes` je tentýž dotaz, kterým žije obrazovka posádky. Třetí, kalendář
 * ročníku, se posílá jen tomu, kdo někde velí nebo staví: bez něj by se
 * nepoznalo okno řízení (konzilium 9. 12. 2026).
 */
export default function Domu() {
  const t = useTheme();
  const tmave = useColorScheme() === 'dark';
  const router = useRouter();
  // <b>Z upozornění o přihlášce</b> (PL4-1): úvod ukáže řádek té regaty.
  const { serie: serieZUpozorneni, regata: regataZUpozorneni } = useLocalSearchParams<{
    serie?: string;
    regata?: string;
  }>();
  const svitek = useRef<ScrollView>(null);
  const vyska = useRef({ kalendar: 0, radek: 0 });
  const srolujNaRadek = (zmena: Partial<typeof vyska.current>) => {
    vyska.current = { ...vyska.current, ...zmena };
    const { kalendar: k, radek } = vyska.current;
    if (regataZUpozorneni && k > 0) svitek.current?.scrollTo({ y: Math.max(0, k + radek - 80), animated: true });
  };

  const { data: ja, chyba: chybaJa, nacita: nacitaJa, obnov: obnovJa } = useData(mojeOpravneni);
  // <b>Má ten telefon vůbec přihlášení?</b> Čte se z úložiště, bez sítě.
  const { data: prihlasen, nacita: nacitaUcet, obnov: obnovUcet } = useData(
    async () => await jePrihlasen(),
  );
  // Po napojení se sem appka vrací navigací na kořen; rozcestník přitom
  // zůstal v zásobníku, takže by se sám znovu nenačetl a ukázal by
  // nabídku nepřihlášeného nad telefonem, který už za účet jedná.
  useZmenaUctu(obnovUcet);
  useZmenaUctu(obnovJa);
  const { data: dnes, chyba: chybaDnes, nacita: nacitaDnes } = useData(nactiDnesniRegatu);

  // <b>Kalendář ročníků, kde ten člověk velí nebo staví</b> — podle něj se
  // pozná okno řízení (konzilium 9. 12. 2026, `ZAVER.md` A-3, A-4). Kdo
  // nevelí nikde, na něj nečeká: dotaz se nepošle a `[]` znamená „nic".
  const klicJa = ja ? JSON.stringify([ja.opravneni, ja.kdePomaha, ja.web]) : 'nikdo';
  const {
    data: kalendar,
    chyba: chybaKalendar,
    nacita: nacitaKalendar,
  } = useData(
    async () => ({ pro: klicJa, regaty: await nactiKalendar(ja ?? null) }),
    [klicJa],
  );
  // <b>Kalendář patří k rolím, pro které se načetl.</b> Po příchodu `/ja`
  // proběhne jedno vykreslení, než se nový dotaz vůbec spustí — se starým
  // prázdným kalendářem by rozcestník velitele přeskočil na Sledování.
  const kalendarSedi = kalendar?.pro === klicJa;

  // <b>Aktuální ročník pro kalendář úvodu</b> (ZA7-8): letošní, a když
  // z něj nic nezbývá, nejbližší novější. Veřejné čtení, bez účtu.
  const { data: rocnik } = useData(
    () => (serieZUpozorneni ? nactiSerii(serieZUpozorneni) : nactiRocnikUvodu()),
    [serieZUpozorneni],
  );

  // <b>Dlaždice lodi</b> (ZA7-12 až 14): moje lodě a jejich nejbližší regata,
  // a regata lodi, ke které má telefon klíč (i bez účtu). Ani jedno na sebe
  // úvod nečeká: dlaždice přibude, až odpověď přijde.
  const moje = useMojePrihlasky(rocnik?.slug);
  const { data: nejblizsi } = useData(nactiNejblizsiRegatuLodi);
  const lodeUvodu = rocnik
    ? lodeANejblizsi(moje ?? [], rocnik.zavody.map((z) => ({ ...z, serie: rocnik.slug })), Date.now())
    : [];
  const sPosadkou =
    lodeUvodu.length <= NEJVYS_LODI ? lodeUvodu.filter((x) => x.prihlaska.stav && !x.prihlaska.pujcena) : [];
  const { data: posadky } = useData(
    () => nactiPocty(sPosadkou),
    [sPosadkou.map((x) => `${klicPosadky(x)}/${x.prihlaska.odeslanoV}`).join()],
  );

  const nacita = nacitaJa || nacitaDnes || nacitaUcet || nacitaKalendar || !kalendarSedi;
  // „Jisté" neznamená „něco přišlo". Nepřihlášený dostane `null` bez chyby
  // a to je plnohodnotná odpověď; chyba je naopak neznalost.
  // <b>Spor se nepřeskakuje.</b> Token v telefonu je, ale `/ja` nic
  // nevrátilo (vypršelá relace, odmítnutý token) — pak o tom člověku
  // nevíme, a přeskočit rozcestník by znamenalo poslat ho mezi čtenáře
  // bez jediného slova. Přesně to se stalo 26. 11. 2026 a hledalo se to
  // v serverových logech, protože bez tokenu se `/ja` ani neodesílá.
  const spor = prihlasen === true && ja === null;
  const jiste = !nacita && !chybaJa && !chybaDnes && !chybaKalendar && !spor;

  const d = dlazdice({
    ja: ja ?? null,
    dnes: dnes ? { lod: dnes.lod, cisloPlachty: dnes.cisloPlachty } : null,
    // Nenačtený kalendář je „nevíme", ne „nic": dlaždice velitele se pak
    // ukážou bez okna a rozcestník se nepřeskočí (`jiste`).
    kalendar: chybaKalendar || !kalendarSedi ? null : kalendar.regaty,
    lode: dlazdiceLodi({
      lode: lodeUvodu,
      nejblizsi,
      dnesLod: dnes?.lod ?? null,
      posadky: posadky ?? {},
      cestaPrihlasky,
    }),
  });

  const rovnou = jiste && !regataZUpozorneni ? kamRovnou(d) : null;
  // <b>Redirect, ne `replace` v efektu.</b> Expo Router ji má přesně na
  // tohle: *„Redirects to the href as soon as the component is mounted."*
  // (docs.expo.dev, SDK 57). Efekt by proběhl až po vykreslení, takže by
  // rozcestník na okamžik probliknul.
  if (rovnou) return <Redirect href={rovnou as Parameters<typeof router.push>[0]} />;

  // <b>Tři dlaždice nejvýš</b>, od 15. 12. bez *Sledování*: vždycky ve
  // sloupci. Mřížka 2×2 pro čtyři odešla s ní.
  const nejblizsiTri = rocnik ? nejblizsiRegaty(rocnik.zavody, new Date()) : [];
  // Regata z upozornění mezi nejbližšími třemi být nemusí, ukáže se i tak.
  const regaty =
    rocnik && regataZUpozorneni && !nejblizsiTri.some((z) => z.slug === regataZUpozorneni)
      ? [...nejblizsiTri, ...rocnik.zavody.filter((z) => z.slug === regataZUpozorneni)]
      : nejblizsiTri;
  const odjete = rocnik?.zavody.filter((z) => z.stav === 'Odjety').length ?? 0;

  return (
    <ScrollView
      ref={svitek}
      style={{ backgroundColor: t.pozadi }}
      // <b>Dlaždice dole, u palce</b> (Filip, 10. 12. 2026, závěr konzilia
      // o rozcestníku): se třemi dlaždicemi ležely na y 137–389 a pod nimi
      // zelo 455 pt prázdna, hlavní nejvýš, nejdál od palce. `flexGrow`
      // roztáhne obsah na výšku obrazovky a `marginTop: 'auto'` u dlaždic
      // je odsune dolů; hlavička s logem zůstává nahoře.
      contentContainerStyle={{ padding: 16, paddingBottom: 40, flexGrow: 1 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          // Nepřihlášenému stojí vpravo nahoře i tlačítko *Přihlásit*
          // (`_layout.tsx`), jako dřív na Sledování; bez rezervy přečnívá
          // přes podtitul.
          paddingRight: prihlasen === true || ukazkaBezi() ? 44 : 150,
        }}>
        {/* <b>Ikona má dvě verze, stejně jako na ploše telefonu.</b>
            Světlá stojí na papíru, tmavá na pozadí tmavého vzhledu — bez
            toho by v tmavém režimu svítila na černé bílá dlaždice.
            `require` nejde volat podmíněně, takže se vybírá z obou. */}
        <Image
          source={
            tmave
              ? require('../../assets/images/icon-tmava.png')
              : require('../../assets/images/icon.png')
          }
          style={{ width: 44, height: 44, borderRadius: 10 }}
          accessibilityIgnoresInvertColors
        />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ color: t.text, fontSize: 20, fontWeight: '800', letterSpacing: -0.4 }}>
            Orlický pohár
          </Text>
          <Text style={{ color: t.tlumeny, fontSize: 13 }}>
            {ja?.zobrazovane ?? 'Plachetnice na Orlické přehradě'}
          </Text>
        </View>
        {/* Nabídka tu nestojí: leží nad celým zásobníkem (`_layout.tsx`),
            takže je na každé obrazovce na stejném místě. */}
      </View>

      {/* <b>Pruh „dnes se jede" je tenký schválně.</b> Je to kontext, ne
          akce; jakmile dostane tlačítko, začne soupeřit s dlaždicemi
          o palec. <b>Ví o dnešku jen přes vlastní loď</b> — rozhodčí bez
          lodi ho neuvidí, dokud rozcestník nebude znát kalendář. */}
      {dnes?.zavodNazev ? (
        <View
          style={{
            marginTop: 16,
            borderLeftWidth: 3,
            borderLeftColor: t.voda,
            paddingLeft: 10,
          }}>
          <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>
            Dnes se jede {dnes.zavodNazev}
          </Text>
        </View>
      ) : null}

      {/* <b>Chyba nezhasne rozcestník.</b> Role se nepřečetly, takže nabídka
          je kratší, než by měla být — a to se musí říct, jinak to vypadá,
          že se appka zmenšila. Kalendář funguje tak jako tak. */}
      {chybaJa || chybaDnes || spor ? (
        <Text style={{ color: t.vystraha, fontSize: 13, marginTop: 14 }}>
          {spor
            ? 'Přihlášení neplatí. Vystav si na webu nový kód a zadej ho přes Přihlásit nahoře.'
            : 'Co smíš, se teď nedá zjistit — nabídka proto může být kratší.'}
        </Text>
      ) : null}

      {/* <b>Kalendář nahoře</b> (ZA7-1, ZA7-4): nejbližší tři regaty, které
          se ještě pojedou, první s rámečkem; pod nimi cesta na celý
          ročník. Pořadí seriálu a odběr upozornění zůstaly v detailu
          ročníku (ZA7-9). */}
      {rocnik ? (
        <View
          style={{ marginTop: 18 }}
          onLayout={(e) => srolujNaRadek({ kalendar: e.nativeEvent.layout.y })}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>{rocnik.nazev}</Text>
          <Text style={{ color: t.tlumeny, fontSize: 13, marginBottom: 4 }}>
            {rocnik.zavody.length} regat · {odjete} odjetých
          </Text>
          <Kalendar
            slug={rocnik.slug}
            zavody={regaty}
            moje={moje}
            zvyraznitPrvni
            zvyraznit={regataZUpozorneni}
            naRadek={(radek) => srolujNaRadek({ radek })}
          />
          <Pressable
            onPress={() => otevri(router, `/serie/${rocnik.slug}`)}
            accessibilityRole="link"
            hitSlop={6}
            style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center' }, pressed && { opacity: 0.6 }]}>
            <Text style={{ color: t.voda, fontWeight: '600' }}>
              Celý kalendář · {rocnik.zavody.length} regat ›
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* <b>Hlavní nejníž, u palce.</b> Ve sloupci jdou dlaždice obráceně:
          ztlumené (role mimo okno, ZA7-11) nahoře, ta, kvůli které člověk
          appku zapnul, nejblíž palci. */}
      {d.length > 0 ? (
        <View style={{ marginTop: 'auto', paddingTop: 18, gap: 12 }}>
          {[...d].reverse().map((x) => (
            <Kachlik key={x.klic + x.nazev} d={x} onPress={() => otevri(router, x.cil)} />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

/**
 * Zastávky ročníků, kde ten člověk má roli nebo pomáhá.
 *
 * <b>Jeden dotaz na ročník</b>, a jen tomu, kdo někde velí nebo staví —
 * fanouškovi ani závodníkovi se nic navíc neposílá. Správce celého webu
 * ročník nemá; bere se nejnovější ročník ze seznamu, protože regata, kterou
 * dnes řídí, leží v něm.
 */
async function nactiKalendar(ja: Ja | null): Promise<RegataVKalendari[]> {
  const serie = new Set<string>();
  for (const o of ja?.opravneni ?? []) if (o.serie) serie.add(o.serie);
  for (const z of ja?.kdePomaha ?? []) serie.add(z.serie);
  if (serie.size === 0 && !veliNekde(ja)) return [];
  if ((ja?.web ?? []).includes('Spravce')) {
    const vsechny = (await nactiSerie()) ?? [];
    const rok = Math.max(0, ...vsechny.map((x) => x.rok));
    for (const x of vsechny) if (x.rok === rok) serie.add(x.slug);
  }
  const detaily = await Promise.all([...serie].map((s) => nactiSerii(s)));
  return detaily.flatMap((x) =>
    (x?.zavody ?? []).map((z) => ({
      serie: x!.slug,
      slug: z.slug,
      nazev: z.nazev,
      datum: z.datum,
      datumKonce: z.datumKonce,
      stav: z.stav,
    })),
  );
}

/**
 * Ročník pro kalendář úvodu (ZA7-8): letošní, jinak nejnovější
 * (`kterySledovat`); a když z něj už nic nezbývá, nejbližší novější
 * zveřejněný (`novejsiRocnik`). Nejvýš tři veřejná čtení.
 */
async function nactiRocnikUvodu(): Promise<SerieDetail | null> {
  const serie = (await nactiSerie()) ?? [];
  const dnes = new Date();
  const vybrany = kterySledovat(serie, dnes);
  if (!vybrany) return null;
  const detail = await nactiSerii(vybrany.slug);
  if (!detail) return null;
  const dalsi = novejsiRocnik(serie, vybrany, detail.zavody, dnes);
  return (dalsi ? await nactiSerii(dalsi.slug) : null) ?? detail;
}

/** Kolik lidí z lodi jede. Nepovedené čtení počet jen vynechá. */
async function nactiPocty(lode: LodAJejiRegata[]): Promise<Record<string, { jede: number; lidi: number }>> {
  const dvojice = await Promise.all(
    lode.map(async (x) => {
      const p = await nactiPosadkuLodi(x.prihlaska.lodId, x.regata.serie, x.regata.slug).catch(() => null);
      return [klicPosadky(x), p && { jede: p.lide.filter((c) => c.jede).length, lidi: p.lide.length }] as const;
    }),
  );
  return Object.fromEntries(dvojice.filter((d): d is [string, { jede: number; lidi: number }] => !!d[1]));
}

/**
 * Jedna dlaždice.
 *
 * <b>Zvýrazněná je rámečkem a barvou písma, ne výplní.</b> Výplň barvou
 * vody by z ní udělala tlačítko *Startuj* — to na téhle obrazovce není nic
 * a nemá se mu podobat.
 */
function Kachlik({ d, onPress }: { d: Dlazdice; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${d.nazev}. ${d.kontext}`}
      style={({ pressed }) => [
        {
          width: '100%',
          minHeight: d.ztlumena ? 60 : 76,
          // Ztlumená je připomínka role mimo okno (ZA7-11), ne úkon.
          opacity: d.ztlumena ? 0.75 : 1,
          backgroundColor: d.hlavni ? t.zvyrazneni : t.papir,
          borderColor: d.hlavni ? t.voda : t.linka,
          borderWidth: d.hlavni ? 2 : 1,
          borderRadius: 14,
          padding: 14,
          // <b>Jména zarovnaná nahoru, ne na střed.</b> Na střed se
          // v mřížce rozejdou: dvouřádkový kontext posune jméno vedlejší
          // dlaždice výš a oko pak hledá dvakrát. Ověřeno v simulátoru
          // 26. 11. 2026 — *Jedu závod* sedělo níž než *Sledování*.
          justifyContent: 'flex-start',
        },
        pressed && { opacity: 0.6 },
      ]}>
      <Text
        style={{
          color: d.hlavni ? t.voda : t.text,
          fontSize: 17,
          fontWeight: '700',
        }}>
        {d.nazev}
      </Text>
      <Text style={{ color: t.tlumeny, fontSize: 13, marginTop: 4 }}>{d.kontext}</Text>
    </Pressable>
  );
}
