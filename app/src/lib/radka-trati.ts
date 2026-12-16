/**
 * Co stojí v pravém sloupci řádky trati — <b>jedno slovo, nebo nic</b>.
 *
 * <b>Rozhodnutí 2 druhého konzilia (21. 11. 2026).</b> Dnešní maketa dává
 * zelenou fajfku všem řádkám, tedy nejčastějšímu stavu nejvíc inkoustu.
 * Tady je to obráceně: stav, u kterého je všechno v pořádku, **mlčí**.
 *
 * <para>
 * <b>Pořadí neplyne ze závažnosti, ale z toho, co každý stav dovoluje.</b>
 * Zamčená trať nedovolí nic, takže přebíjí všechno ostatní — oznamovat
 * u ní chybějící fotku znamená poslat stavitele k úkonu, který mu server
 * odmítne. Fronta je další: dokud prvek nedošel na server, nemá serverová
 * čísla a fotka ani přesun u něj nejsou (rozhodnutí 7). Teprve pak jdou
 * stavy, se kterými se dá něco dělat, a mezi nimi je dřív ten, který brání
 * dokončení trati, než ten, který jen chybí k dokladu.
 * </para>
 *
 * <para>
 * <b>Pravidla jsou oddělená od vykreslování schválně.</b> Je to jediná
 * věc na té obrazovce, která se dá rozhodnout bez telefonu, takže má
 * testy (`app/testy/radka-trati.test.ts`).
 * </para>
 */
import type { components } from '@/lib/schema';

type S = components['schemas'];

export type StavRadky =
  | 'čeká'
  | 'chybí druhý konec'
  | 'z mapy'
  | null;

export type VstupRadky = {
  /**
   * Trať je přijatá rozhodčím. Nedovolí žádný úkon, takže přebíjí vše —
   * a řádka pak **mlčí** (Filip, 4. 12. 2026: *„není potřeba tam plýtvat
   * místem a psát pořád okolo nějaký stav"*). Zámek je jednou nahoře
   * v bloku Přijetí trati; dřív tu každá řádka psala „čeká na odemčení".
   */
  zamceno: boolean;
  /** Prvek čeká ve frontě, na server ještě nedošel. */
  veFronte: boolean;
  /** Dvoubodový prvek má jen jeden konec — trať s ním nejde dohlásit. */
  chybiDruhyKonec: boolean;
  /** Poloha je odečtená z mapy, ne změřená u bóje. Je to práce: jeď a pípni. */
  zPlanu: boolean;
  /** U značky není ani jedna fotka. */
  bezFotky: boolean;
};

export function stavRadky(v: VstupRadky): StavRadky {
  if (v.zamceno) return null;
  if (v.veFronte) return 'čeká';
  if (v.chybiDruhyKonec) return 'chybí druhý konec';
  // <b>„z mapy" řádka říká</b> (TR1-3, schváleno 14. 12. 2026): trať
  // naplánovaná doma na webu stojí na bodech z mapy a stavitel na vodě
  // musí poznat, co ještě dopípnout. Do té doby platilo opak (Filip,
  // 4. 12. 2026: *„ani jestli jsme to pípli z vody, anebo z mapy"*) —
  // tehdy ještě plán dopředu nebyl.
  if (v.zPlanu) return 'z mapy';
  // „chybí fotka" řádka neříká (Filip, 4. 12. 2026: *„když nemáme fotku,
  // tak tam prostě nepiš nic"*). Místo ní je v řádce náhled fotky, když
  // ji někdo pořídil.
  return null;
}

/** Stojí aspoň jeden konec řádky jen na bodu z mapy? */
export function jeZMapy(konce: readonly { zdroj?: string | null }[]): boolean {
  return konce.some((k) => k.zdroj === 'Mapa');
}

/**
 * <b>Osa ukazuje značky, ne průjezdy</b> (rozhodnutí 3, došly k němu tři
 * obory nezávisle).
 *
 * <para>
 * Dvoukolová trať se v modelu zapisuje <b>opakováním prvku</b>, takže na
 * jednu bóji vyjdou dva řádky — a *Přesunout sem* na jednom z nich sáhne
 * na kus plastu, který je ve vodě jeden. Stavy na řádce jsou přitom
 * vlastnosti <b>bóje</b>: jedna bóje nemůže mít fotku na druhém řádku
 * a nemít ji na prvním. Na maratonu, kde se krouží do konce závodu, by
 * těch řádků na jednu bóji byly desítky.
 * </para>
 */
export type KonecProRadku = {
  id: number;
  nazev: string;
  sirka: number;
  delka: number;
  barva?: S['BarvaBoje'];
  tvar?: S['TvarBoje'];
  znaceni?: S['DruhZnaceni'];
  /** `Telefon`, `Mapa`, `Qr`. Z mapy znamená „jeď tam a pípni". */
  zdroj: string;
  fotek: number;
};

export type PrvekProRadku = {
  /** Id prvku. Akce detailu míří na prvek, ne na bóji. */
  id?: number;
  poradi: number;
  typ: string;
  strana?: string | null;
  /** Jen u startu a cíle: světová strana, kterou se čarou projíždí. */
  smer?: S['SvetovaStrana'];
  a: KonecProRadku;
  b?: KonecProRadku | null;
};

export type ZnackaNaOse = {
  boje: KonecProRadku;
  /** Kolikrát se po té značce jede. Promítá se do předpisu řádky. */
  prujezdu: number;
  /** Předpisy v pořadí jetí. Víc různých znamená, že se liší bok. */
  predpisy: string[];
  /** Stojí v prvku, kterému chybí druhý konec. */
  chybiDruhyKonec: boolean;
  /**
   * Prvky, ve kterých ta značka stojí, v pořadí jetí.
   *
   * <b>Akce detailu míří na prvek, ne na značku</b> — smazat a přerovnat
   * se dá prvek. U značky, po které se jede víckrát, je jich víc, a
   * právě proto se u ní obojí nenabízí: dotaz „který průjezd" patří
   * kamkoliv, jen ne na nejnevratnější terč obrazovky.
   */
  prvky: PrvekProRadku[];
};

/**
 * Má ten typ dva konce? <b>Opsáno ze serveru</b>
 * (`PrvekTrati.Dvoukonec`: *„typ is not (OtocnaBoje or PrujezdniBoje)"*),
 * i s tím, že je to pravidlo negativní — nový typ je dvoukoncový, dokud
 * se neřekne jinak.
 */
export function dvoukonec(typ: string): boolean {
  return typ !== 'OtocnaBoje' && typ !== 'PrujezdniBoje';
}

/**
 * Jak se kolem té značky jede, slovy — <b>z pohledu lodi</b>.
 *
 * <b>Sloveso musí říct, jestli se značka obeplouvá, nebo jen míjí</b>
 * (Filip, 26. 11. 2026: *„piš to z pohledu, jak to jede loď, tedy i jak
 * se objíždí nebo obeplouvá"*). Do té doby tu stálo *„ponechat po
 * levoboku"* u otočné a *„nechat po levoboku"* u průjezdní — rozdíl
 * jediného písmene mezi značkou, kolem které se točí, a značkou, kterou
 * se projede. Na vodě to nerozezná nikdo.
 *
 * <b>Bok zůstává, směr otáčení ne.</b> Nálezy J7 a J8 z konzilia: ponechat
 * znak po levoboku znamená točit doprava, a rozhodčí ani směrnice
 * neříkají, kam se točí. *„Obeplout po levoboku"* mluví o straně, ne
 * o směru, takže to pravidlo neporušuje.
 */
export function predpisPrvku(typ: string, strana?: string | null): string {
  const bok = strana === 'PoLeve' ? 'levoboku' : strana === 'PoPrave' ? 'pravoboku' : null;
  switch (typ) {
    case 'OtocnaBoje':
    case 'Odskok':
      return bok ? `obeplout po ${bok}` : 'obeplout';
    case 'PrujezdniBoje':
      return bok ? `minout po ${bok}` : 'minout';
    case 'Brana':
      return 'projet bránou';
    case 'OtocnaBrana':
      return 'projet bránou a obeplout';
    case 'OtocnaZona':
      // Dotek z trasy nikdo neposoudí; ze směrnice je „otočit se za linií".
      return 'otočit se za linií';
    case 'Start':
      return 'start';
    case 'Cil':
      return 'cíl';
    default:
      return typ;
  }
}

export function znackyZTrati(prvky: PrvekProRadku[]): ZnackaNaOse[] {
  const poradi: number[] = [];
  const podleId = new Map<number, ZnackaNaOse>();

  const pridej = (
    boje: KonecProRadku,
    predpis: string,
    chybiKonec: boolean,
    prvek: PrvekProRadku,
  ) => {
    let z = podleId.get(boje.id);
    if (!z) {
      z = { boje, prujezdu: 0, predpisy: [], chybiDruhyKonec: false, prvky: [] };
      podleId.set(boje.id, z);
      poradi.push(boje.id);
    }
    z.prujezdu += 1;
    z.predpisy.push(predpis);
    z.prvky.push(prvek);
    if (chybiKonec) z.chybiDruhyKonec = true;
  };

  for (const p of [...prvky].sort((x, y) => x.poradi - y.poradi)) {
    const predpis = predpisPrvku(p.typ, p.strana);
    const chybiKonec = dvoukonec(p.typ) && !p.b;
    pridej(p.a, predpis, chybiKonec, p);
    if (p.b) pridej(p.b, predpis, false, p);
  }

  return poradi.map((id) => podleId.get(id)!);
}

/**
 * Otevřená značka v čerstvém seznamu.
 *
 * Přesun založí novou bóji, takže podle id bóje se značka po něm nenajde
 * a detail by ukazoval starou polohu bez mapky. Průjezdu id zůstává:
 * hledá se tedy bóje na témž konci téhož průjezdu.
 */
export function najdiOtevrenou(prvky: PrvekProRadku[], otevrena: ZnackaNaOse): ZnackaNaOse | null {
  const znacky = znackyZTrati(prvky);
  const tataz = znacky.find((z) => z.boje.id === otevrena.boje.id);
  if (tataz) return tataz;
  for (const stary of otevrena.prvky) {
    const novy = stary.id === undefined ? undefined : prvky.find((p) => p.id === stary.id);
    const konec = stary.a.id === otevrena.boje.id ? novy?.a : novy?.b;
    if (konec) return znacky.find((z) => z.boje.id === konec.id) ?? null;
  }
  return null;
}

/**
 * Druhá řádka: <b>celá cesta kolem té značky, v pořadí, jak se jede</b>.
 *
 * <para>
 * <b>Opakování se píše větou, ne značkou `2×`</b> (Filip, 26. 11. 2026:
 * *„nepoužívej to 2×, to je matoucí"*). `2×` stávalo u jména a mohlo
 * znamenat dvě bóje stejně dobře jako dva průjezdy; *„podruhé po
 * pravoboku"* říká totéž tak, jak to loď jede.
 * </para>
 *
 * <para>
 * Předpis patří k <b>průjezdu</b>, kdežto řádka je po rozhodnutí 3 jedna
 * na <b>značku</b> — a značka se po obrátce může na zpáteční cestě jet
 * opačnou stranou (Filip, 21. 11. 2026; model s tím počítá, `Strana`
 * sedí na prvku). Jeden vypsaný předpis by tedy o druhém průjezdu lhal,
 * a je to právě ta řádka, která se porovnává s textem plachetní
 * směrnice.
 * </para>
 *
 * <para>
 * <b>Maraton nemá číslo</b>: jede velké kolo a uvnitř opakovaně menší
 * okruh až do konce závodu (plán, 11. 10. 2026), takže kolikrát se kolem
 * značky pojede, se dopředu neví. Proto `porad` — vyjmenovat jde jen
 * konečné opakování.
 * </para>
 */
const RADY = ['', 'podruhé', 'potřetí', 'počtvrté', 'popáté', 'pošesté'];

export function predpisRadky(predpisy: string[], porad = false): string | null {
  if (predpisy.length === 0) return null;
  const ruzne = predpisy.filter((p, i) => i === 0 || p !== predpisy[i - 1]);

  // Pokaždé stejně. Mlčet o opakování nejde — na řádce je značka jedna
  // a kolikrát se po ní jede, z ní jinak nepoznáš.
  if (ruzne.length === 1) {
    if (porad) return `${ruzne[0]}, a tak pokaždé`;
    if (predpisy.length === 2) return `${ruzne[0]}, podruhé stejně`;
    if (predpisy.length > 2) return `${ruzne[0]}, a tak pokaždé`;
    return ruzne[0];
  }

  // <b>Další průjezd se píše jen tím, čím se liší.</b> Celé
  // „obeplout po levoboku, podruhé obeplout po pravoboku" se na řádce
  // usekne (měřeno 21. 11. 2026 na starším znění) — a opakovat sloveso
  // nic nepřidává, platí pro oba průjezdy stejně.
  //
  // Ořezává se <b>po celých slovech</b> (jinak by z „pravoboku" zbylo
  // „oku") a <b>aspoň dvě slova zůstanou</b>: samotné „podruhé pravoboku"
  // je bez předložky skřípavé a ušetří jediné písmeno.
  const slova = ruzne.map((p) => p.split(' '));
  let spolecnych = 0;
  while (slova.every((x) => x.length > spolecnych + 2 && x[spolecnych] === slova[0][spolecnych]))
    spolecnych += 1;

  const dalsi = slova
    .slice(1)
    .map((x, i) => `${RADY[i + 1] ?? 'pak'} ${x.slice(spolecnych).join(' ')}`);

  return [ruzne[0], ...dalsi].join(', ');
}

/** Jednotkový vektor světové strany: (k východu, k severu). */
const SMERY: Record<NonNullable<S['SvetovaStrana']>, readonly [number, number]> = {
  S: [0, 1],
  SV: [Math.SQRT1_2, Math.SQRT1_2],
  V: [1, 0],
  JV: [Math.SQRT1_2, -Math.SQRT1_2],
  J: [0, -1],
  JZ: [-Math.SQRT1_2, -Math.SQRT1_2],
  Z: [-1, 0],
  SZ: [-Math.SQRT1_2, Math.SQRT1_2],
};

/**
 * Na kterém boku lodi leží tenhle konec startu nebo cíle, když loď čarou
 * projíždí ve směru prvku.
 *
 * <b>Proč počítané, a ne jméno</b> (Filip, video 4. 12. 2026: *„taky
 * nevidím, jestli je to pravá nebo jaká strana toho startu"*). Jména konců
 * zůstávají podle toho, co na nich stojí (*start u plavidla*): nález J4
 * druhého konzilia — bok má loď, ne čára, a jméno odchází ve veřejných
 * datech. Bok ze směru průjezdu je ale pravda o lodi, ne o čáře, takže
 * popisek v detailu nic z toho neporušuje.
 *
 * `null`, když se to poznat nedá: chybí směr nebo druhý konec, nebo konec
 * leží přesně na ose průjezdu.
 */
export function bokKonceLinie(
  p: PrvekProRadku,
  bojeId: number,
): 'pravobok' | 'levobok' | null {
  if (p.typ !== 'Start' && p.typ !== 'Cil') return null;
  if (!p.b || !p.smer) return null;
  const ja = p.a.id === bojeId ? p.a : p.b.id === bojeId ? p.b : null;
  if (!ja) return null;

  const sirka = (p.a.sirka + p.b.sirka) / 2;
  const delka = (p.a.delka + p.b.delka) / 2;
  // Délka se zkracuje kosinem šířky, jinak by se úhly na Orlíku křivily.
  const k = Math.cos((sirka * Math.PI) / 180);
  const vx = (ja.delka - delka) * k;
  const vy = ja.sirka - sirka;

  const [dx, dy] = SMERY[p.smer];
  // Pravá ruka lodi s kurzem (dx, dy) je ten vektor otočený o 90° po směru.
  const soucin = vx * dy + vy * -dx;
  if (Math.abs(soucin) < 1e-12) return null;
  return soucin > 0 ? 'pravobok' : 'levobok';
}

/**
 * Popisek do detailu: „pravobok startu", nebo nic. Start a cíl bývají
 * tytéž dvě bóje a cílem se často jede opačně, takže tentýž konec je pro
 * start pravobok a pro cíl levobok — pak se řeknou oba (nezávislá
 * kontrola, 4. 12. 2026).
 */
export function popisekBoku(z: ZnackaNaOse): string | null {
  const casti: string[] = [];
  for (const p of z.prvky) {
    const bok = bokKonceLinie(p, z.boje.id);
    if (!bok) continue;
    const cast = `${bok} ${p.typ === 'Start' ? 'startu' : 'cíle'}`;
    if (!casti.includes(cast)) casti.push(cast);
  }
  return casti.length > 0 ? casti.join(' · ') : null;
}

/** Typy se dvěma bójemi, které se v seznamu ukazují jako jeden řádek. */
const BRANY = new Set(['Brana', 'OtocnaBrana', 'OtocnaZona']);

/** Jak se brána jmenuje na řádku — prvek, ne jeho dva konce. */
export function nazevBrany(typ: string): string {
  return typ === 'OtocnaBrana' ? 'otočná brána' : typ === 'OtocnaZona' ? 'otočná zóna' : 'brána';
}

export type RadkaSeznamu =
  | { druh: 'znacka'; z: ZnackaNaOse }
  | { druh: 'brana'; a: ZnackaNaOse; b: ZnackaNaOse; prvek: PrvekProRadku };

/**
 * Řádky seznamu: <b>brána je jeden řádek</b> (Filip, 4. 12. 2026:
 * *„v okamžiku, kdy ji ukazujeme na seznamu prvků, tak to je prostě jeden
 * řádek … maximálně může ukazovat ikonka toho prvku"*). Dva řádky
 * „brána levá" a „brána pravá" za sebou mátly: vypadaly jako dva průjezdy.
 * S oběma konci se pracuje až v detailu.
 *
 * Sloučí se jen konce, které nestojí v žádném jiném prvku. Bóje sdílená
 * víc prvky (brána, která je zároveň cílem) zůstane na svých řádcích —
 * jinak by její druhý průjezd zmizel.
 */
export function radkySeznamu(znacky: ZnackaNaOse[]): RadkaSeznamu[] {
  const ven: RadkaSeznamu[] = [];
  const hotove = new Set<number>();
  const podleBoje = new Map(znacky.map((z) => [z.boje.id, z]));
  for (const z of znacky) {
    if (hotove.has(z.boje.id)) continue;
    const p = z.prvky.length === 1 ? z.prvky[0] : null;
    const druhy = p && BRANY.has(p.typ) && p.b ? podleBoje.get(p.b.id === z.boje.id ? p.a.id : p.b.id) : undefined;
    if (p && druhy && druhy.prvky.length === 1 && druhy.prvky[0] === p) {
      const [a, b] = p.a.id === z.boje.id ? [z, druhy] : [druhy, z];
      ven.push({ druh: 'brana', a, b, prvek: p });
      hotove.add(a.boje.id);
      hotove.add(b.boje.id);
    } else {
      ven.push({ druh: 'znacka', z });
      hotove.add(z.boje.id);
    }
  }
  return ven;
}

/**
 * Řádka seznamu: <b>jeden průjezd, v pořadí, jak to jede loď</b> (Filip,
 * 5. 12. 2026: *„Musí se přidat za 4. jako 5. Nejde takto sdružené. Je
 * potřeba to brát z pohledu, jak to jede loď."*). Dva konce téhož prvku
 * (start, cíl, brána, zóna) jsou jedna řádka, protože se jimi projíždí
 * naráz. Druhý průjezd tou samou bójí ale svou řádku má, a cíl na bójích
 * startu taky — dřív (varianta A, 4. 12.) se slučovaly do „3. · 5." a
 * seznam pak nešel číst jako trasa. Slučuje jen mapka: tam jde o místo.
 */
export type RadkaPrvku = {
  klic: string;
  /** Prvky té řádky v pořadí jetí. */
  clenove: PrvekProRadku[];
  /** Konce (jeden, nebo dva) tak, jak je má první prvek. */
  konce: KonecProRadku[];
};

/**
 * Konce prvku zleva doprava, jak je vidí loď, která čarou projíždí.
 *
 * <b>Proč ne v pořadí pípnutí</b> (Filip, video 4. 12. 2026: *„ty bóje
 * jsou taky obrácený, vpravo by měla být naše bóje"*). Start se pípá od
 * plavidla, takže pořadí uložení říká, kde stavitel začal, ne kde konec
 * leží. U startu a cíle se bok dá spočítat ze směru průjezdu; jinde
 * (brána bez směru) zůstává pořadí uložení.
 */
export function konceZleva(p: PrvekProRadku): KonecProRadku[] {
  if (!p.b) return [p.a];
  return bokKonceLinie(p, p.a.id) === 'pravobok' ? [p.b, p.a] : [p.a, p.b];
}

export function radkyPrvku(prvky: PrvekProRadku[]): RadkaPrvku[] {
  return [...prvky]
    .sort((x, y) => x.poradi - y.poradi)
    .map((p, i) => ({ klic: `${p.id ?? 'n'}-${p.poradi}-${i}`, clenove: [p], konce: konceZleva(p) }));
}

/** Jméno prvku v řádce: u jedné bóje její jméno, u dvojice druh prvku. */
const NAZVY_PRVKU: Record<string, string> = {
  Brana: 'brána',
  OtocnaBrana: 'otočná brána',
  OtocnaZona: 'otočná zóna',
  Odskok: 'odskok',
  Start: 'start',
  Cil: 'cíl',
};

/**
 * Nadpis řádky: čísla průjezdu a jméno, jako na mapce. Když mají všechny
 * průjezdy stejné jméno (otočná dvakrát), jméno se neopakuje: „2. · 4. bóje 1".
 */
export function nadpisRadky(r: RadkaPrvku): string {
  const jmeno = (p: PrvekProRadku) => (p.b ? (NAZVY_PRVKU[p.typ] ?? p.typ) : p.a.nazev);
  const jmena = r.clenove.map(jmeno);
  if (jmena.every((j) => j === jmena[0]))
    return `${r.clenove.map((p) => `${p.poradi}.`).join(' · ')} ${jmena[0]}`;
  return r.clenove.map((p, i) => `${p.poradi}. ${jmena[i]}`).join(' · ');
}
