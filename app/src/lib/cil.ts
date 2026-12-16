/**
 * Cíl: klepání na lodě, jak projíždějí — pravidla zvlášť od vykreslování.
 *
 * <b>Je to tatáž cílová obrazovka, jakou má web</b>
 * (`web/app/sprava/[serie]/vysledky/[zavod]/[cislo]/cil/cil.tsx`), jen
 * druhými dveřmi: na vodě je rozhodčí s telefonem, u stolu s prohlížečem.
 * Pravidla jsou proto přepsaná sem a hlídají je testy obou stran — sdílet
 * by znamenalo nový balíček v buildu appky, a ten musí projít přes EAS
 * (týž důvod jako u `start.ts`).
 *
 * Tři pravidla, která odsud nesmějí zmizet, protože na nich stojí zbytek:
 *
 * <ol>
 *   <li><b>Pořadí dojezdu je pořadí v seznamu</b>, přes všechny kategorie.
 *       Body se počítají po kategoriích z relativního pořadí, takže se
 *       číslovat po kategoriích nemusí — a server to tak i kontroluje
 *       (`Zapis.ProcNejdeUlozit` hlídá jedinečnost uvnitř kategorie,
 *       čemuž průběžné číslování vyhoví samo).</li>
 *   <li><b>Čas patří místu, ne lodi.</b> Klepnutí zachytí okamžik, kdy
 *       něco projelo cílem. Když se ukáže, že se dvě lodě pletly,
 *       prohodí se jména — ale časy zůstanou u míst, protože tak to na
 *       vodě bylo.</li>
 *   <li><b>Loď má buď pořadí, nebo kód</b> — kromě bodového trestu ZFP,
 *       který se k pořadí přičítá (ZPJ 44.3(c)). Loď, která nedokončila,
 *       má DNF, ne ZFP.</li>
 * </ol>
 */

import { File, Paths } from 'expo-file-system';

import type { components } from './schema';

/**
 * Kódy výsledku tak, jak je zná API. Bere se z vygenerovaného kontraktu,
 * ne z vlastního výčtu: kód navíc by se tu jinak objevil o vydání později
 * než na serveru. Je to typ, takže v testech na Node nic nestojí.
 */
export type Kod = NonNullable<components['schemas']['KodVysledku']>;

/** Loď, na kterou se u cíle klepe — jen to, co obrazovka potřebuje. */
export type LodVCili = {
  prihlaskaId: number;
  lod: string;
  cisloPlachty: string | null;
  kategorie: string;
  /** Pořadí, které loď má ze serveru; `null` znamená „ještě nedojela". */
  poradiVCili: number | null;
  /** Kód výsledku ze serveru (DNF, OCS, ZFP…), nebo `null`. */
  kod: Kod | null;
  /** Čas dojezdu ze serveru. */
  dojezdV: string | null;
};

/** Jedno místo v cíli: kolikátá to byla loď a kdy tím místem projela. */
export type Misto = {
  /** Pořadí od jedničky, průběžně přes všechny kategorie. */
  poradi: number;
  prihlaskaId: number;
  /** Okamžik průjezdu (ISO), nebo `null` u zápisu přepsaného z papíru. */
  dojezdV: string | null;
  /**
   * <b>Dojela shodně s lodí před sebou</b> (nález K7, ZPJ A7).
   *
   * Příznak, ne číslo: čísla počítá {@link precisluj}, a kdyby se shoda
   * zapisovala přímo číslem, každé odebrání nebo prohození místa by ji
   * muselo přepočítat zvlášť — a jedna z těch cest by se dřív nebo později
   * rozešla.
   *
   * Je to <b>vztah k předchozímu místu</b>, ne vlastnost lodi. Odtud plyne,
   * jak se chová odebrání: zmizí-li loď, s níž se shoda váže, přebírá její
   * vztah ta následující, takže skupina se jen zmenší.
   */
  shodneSPredchozim?: boolean;
};

/** Řádek zápisu tak, jak ho bere API (`ZapisRadekVstup`). */
export type ZapisRadek = {
  prihlaskaId: number;
  poradiVCili: number | null;
  kod: Kod | null;
  dojezdV: string | null;
};

/**
 * Bodový trest, který <b>pořadí nenahrazuje, ale přičítá se k němu</b>
 * (ZPJ 44.3(c)). Jediný kód, který smí stát vedle pořadí — proto má
 * v kódu jméno a nečte se jako „nějaký řetězec".
 */
export const BODOVY_TREST: Kod = 'Zfp';

/** Průběžné přečíslování od jedničky; mezery po smazaném místě se zavřou. */
/**
 * Přečísluje místa od jedničky — a <b>shody drží</b> (ZPJ A7).
 *
 * Dvě lodě na třetím místě mají obě trojku a další je pátá, protože
 * obsadily dvě místa. Server z toho spočítá body: *„body za obsazená místa
 * sečte a rozdělí rovným dílem"* — dvě lodě třetí berou 3,5 (K7, 6. 11.
 * 2026), tedy jsou body desetinné.
 */
function precisluj(mista: readonly Misto[]): Misto[] {
  let cislo = 0;
  return mista.map((m, i) => {
    // První místo shodu s ničím mít nemůže, i kdyby příznak nesl — zbyl by
    // po odebrání toho, s čím se shodovalo.
    cislo = m.shodneSPredchozim && i > 0 ? cislo : i + 1;
    return m.poradi === cislo ? m : { ...m, poradi: cislo };
  });
}

/**
 * Pořadí, se kterým obrazovka začíná — z toho, co už je zapsané.
 *
 * Čte se ze serveru, ne z paměti: rozhodčí může pokračovat v zápisu, který
 * začal na webu nebo na jiném telefonu.
 */
export function zeZapisu(lode: readonly LodVCili[]): Misto[] {
  const vporadi = lode
    .filter((l) => l.poradiVCili !== null)
    .sort((a, b) => a.poradiVCili! - b.poradiVCili!);

  return precisluj(
    vporadi.map((l, i) => ({
      poradi: l.poradiVCili!,
      prihlaskaId: l.prihlaskaId,
      dojezdV: l.dojezdV,
      // <b>Shoda se pozná z čísel</b>: server ji nevydává jako příznak,
      // vydává dvě lodě s týmž pořadím (K7). Dopočítat ji tady je to, co
      // dovolí pokračovat v zápisu, který začal na webu — jinak by se
      // shoda prvním klepnutím rozpadla.
      shodneSPredchozim: i > 0 && vporadi[i - 1].poradiVCili === l.poradiVCili,
    })),
  );
}

/**
 * Klepnutí: loď projela cílem.
 *
 * <b>Podruhé se nezapíše.</b> Dvojí klepnutí na tutéž loď je na vodě
 * překlep, ne dvojí dojezd — a server by sadu se dvěma řádky téže lodi
 * stejně odmítl.
 */
export function klepni(
  mista: readonly Misto[],
  prihlaskaId: number,
  kdy: number,
): Misto[] {
  if (mista.some((m) => m.prihlaskaId === prihlaskaId)) return mista as Misto[];
  return [
    ...mista,
    { poradi: mista.length + 1, prihlaskaId, dojezdV: new Date(kdy).toISOString() },
  ];
}

/**
 * <b>Spojí poslední dvě místa do shody</b>, nebo shodu zruší (K7, ZPJ A7).
 *
 * Je to <b>oprava, ne základní gesto</b>: shoda v cíli je vzácná a klepání
 * musí zůstat jedno klepnutí na loď. Rozhodčí tedy klepne na obě lodě po
 * sobě a teprve pak řekne, že projely spolu — stejnou cestou, jakou opravuje
 * překlep.
 *
 * Vrací vstup nezměněný, když není co spojovat: s jediným zapsaným místem
 * se shoda nedá udělat, protože shoda je vztah ke dvojici.
 */
export function prepniShodu(mista: readonly Misto[], prihlaskaId: number): Misto[] {
  const kde = mista.findIndex((m) => m.prihlaskaId === prihlaskaId);
  if (kde <= 0) return mista as Misto[];

  return precisluj(
    mista.map((m, i) =>
      i === kde ? { ...m, shodneSPredchozim: !m.shodneSPredchozim } : m,
    ),
  );
}

/** Zpátky o jedno klepnutí — nejčastější oprava hned po překlepu. */
export function vratPosledni(mista: readonly Misto[]): Misto[] {
  return mista.slice(0, -1);
}

/**
 * Smaže jedno místo. Zbytek se přečísluje a <b>časy jdou s místy</b>,
 * ne s loděmi: zmizí ten okamžik, který se zapsal omylem.
 */
export function odeber(mista: readonly Misto[], prihlaskaId: number): Misto[] {
  const kde = mista.findIndex((m) => m.prihlaskaId === prihlaskaId);
  if (kde < 0) return mista as Misto[];

  // <b>Shoda je vztah k předchozímu místu</b>, takže když to předchozí
  // zmizí, musí jeho vztah přebrat ten, kdo po něm zůstal — jinak by se
  // skupina shody tiše připojila k docela jiné lodi (K7).
  const zbytek = mista
    .filter((_, i) => i !== kde)
    .map((m, i) =>
      i === kde && m.shodneSPredchozim
        ? { ...m, shodneSPredchozim: mista[kde].shodneSPredchozim ?? false }
        : m,
    );

  return precisluj(zbytek);
}

/**
 * Prohodí dvě lodě v řadě. <b>Časy zůstanou</b>, kde byly — projely cílem
 * v těch okamžicích, jen se pletla jména.
 *
 * <b>Adresuje se lodí, ne pořadím</b> (K7): od chvíle, kdy jde zapsat
 * shoda, mají dvě místa totéž pořadí a číslo už místo neurčuje. Loď je
 * v cíli právě jednou, takže její přihláška je jednoznačná.
 */
export function prehod(mista: readonly Misto[], a: number, b: number): Misto[] {
  const kdeA = mista.findIndex((m) => m.prihlaskaId === a);
  const kdeB = mista.findIndex((m) => m.prihlaskaId === b);
  if (kdeA < 0 || kdeB < 0 || a === b) return mista as Misto[];

  return mista.map((m, i) =>
    i === kdeA ? { ...m, prihlaskaId: b } : i === kdeB ? { ...m, prihlaskaId: a } : m,
  );
}

/**
 * Jedna <b>řádka pořadí</b>: loď sama, nebo lodě, které dojely shodně.
 *
 * Proč to není jen pole míst: v návrhu (`Cil.dc.html`) je shoda
 * <b>jedna řádka se dvěma jmény</b> a jedním číslem, ne dvě řádky, z nichž
 * druhá má místo čísla rovnítko. Rovnítko řeklo, že číslo není překlep;
 * neřeklo, že ty dvě lodě patří k sobě a že se jim dělí body.
 */
export type SkupinaVCili = {
  /** Pořadí celé skupiny — shodné lodě mají totéž číslo (ZPJ A7). */
  poradi: number;
  /** Místa ve skupině, v pořadí zápisu. Nikdy prázdné. */
  mista: Misto[];
};

/**
 * Posbírá místa do řádek pořadí. Skupinu dělá {@link Misto.shodneSPredchozim}.
 *
 * <b>Příznak na prvním místě se ignoruje</b> — stejně jako v
 * {@link precisluj}. Zbýt tam může po odebrání lodi, s níž se shoda
 * vázala, a skupina „shodná s ničím" by neměla kam patřit.
 */
export function skupiny(mista: readonly Misto[]): SkupinaVCili[] {
  const ven: SkupinaVCili[] = [];
  for (const m of mista) {
    const posledni = ven[ven.length - 1];
    if (m.shodneSPredchozim && posledni) posledni.mista.push(m);
    else ven.push({ poradi: m.poradi, mista: [m] });
  }
  return ven;
}

/**
 * <b>Posun řádky o jednu výš nebo níž</b> — šipky z návrhu.
 *
 * Nahrazuje „prohodit s předchozí" ze starého dialogu, a to ve dvou
 * ohledech: jde oběma směry, a posouvá <b>celou řádku</b>, takže shodná
 * dvojice se posune jako dvojice a cestou se nerozpojí.
 *
 * <b>Časy zůstávají místům</b>, ne lodím (druhé pravidlo tohohle souboru).
 * Proto se nepřesouvají místa, ale lodě přes ně: řada okamžiků, jak cílem
 * něco projelo, se nehne, a mění se jen to, komu který okamžik patří.
 *
 * Vrací vstup nezměněný, když není kam posunout nebo loď v cíli není.
 */
export function posun(
  mista: readonly Misto[],
  prihlaskaId: number,
  smer: -1 | 1,
): Misto[] {
  const sk = skupiny(mista);
  const kde = sk.findIndex((s) => s.mista.some((m) => m.prihlaskaId === prihlaskaId));
  const kam = kde + smer;
  if (kde < 0 || kam < 0 || kam >= sk.length) return mista as Misto[];

  const prehozene = [...sk];
  prehozene[kde] = sk[kam];
  prehozene[kam] = sk[kde];

  const casy = mista.map((m) => m.dojezdV);
  const ven: Misto[] = [];
  for (const s of prehozene)
    for (const [i, m] of s.mista.entries())
      ven.push({ ...m, dojezdV: casy[ven.length], shodneSPredchozim: i > 0 });

  return precisluj(ven);
}

/**
 * <b>Rozdělí shodu</b> zpátky na jednotlivé lodě (odkaz *rozdělit*
 * v návrhu).
 *
 * {@link prepniShodu} odpojí jedno místo; tohle rozpojí celou řádku, aby
 * i trojice šla rozebrat jedním klepnutím. Na řádce o jedné lodi nedělá
 * nic.
 */
export function rozdel(mista: readonly Misto[], prihlaskaId: number): Misto[] {
  const skupina = skupiny(mista).find((s) =>
    s.mista.some((m) => m.prihlaskaId === prihlaskaId),
  );
  if (!skupina || skupina.mista.length < 2) return mista as Misto[];

  const rozpojit = new Set(skupina.mista.slice(1).map((m) => m.prihlaskaId));
  return precisluj(
    mista.map((m) =>
      rozpojit.has(m.prihlaskaId) ? { ...m, shodneSPredchozim: false } : m,
    ),
  );
}

/** Lodě, které ještě nedojely — na ty se klepe. */
export function zbyva(
  lode: readonly LodVCili[],
  mista: readonly Misto[],
): LodVCili[] {
  const dojely = new Set(mista.map((m) => m.prihlaskaId));
  return lode.filter((l) => !dojely.has(l.prihlaskaId));
}

/**
 * Celá sada k uložení. <b>Posílá se vždycky celá</b>, protože co v ní
 * není, výsledek nemá — uložení maže lodě, které v sadě chybí.
 *
 * Loď, na kterou se kleplo, dostane pořadí a čas a <b>ztratí kód</b>:
 * DNF u lodi, která nakonec dojela, by sadu shodilo („má pořadí i kód").
 * Bodový trest je výjimka — ten se k pořadí přičítá, takže zůstává.
 */
export function radky(
  mista: readonly Misto[],
  lode: readonly LodVCili[],
): ZapisRadek[] {
  const poradi = new Map(mista.map((m) => [m.prihlaskaId, m]));
  return lode.map((l) => {
    const m = poradi.get(l.prihlaskaId);
    if (!m) return { prihlaskaId: l.prihlaskaId, poradiVCili: null, kod: l.kod, dojezdV: null };
    return {
      prihlaskaId: l.prihlaskaId,
      poradiVCili: m.poradi,
      kod: l.kod === BODOVY_TREST ? BODOVY_TREST : null,
      dojezdV: m.dojezdV,
    };
  });
}

/**
 * Kód předvybraný lodím, které zbyly, až rozhodčí rozjížďku ukončí.
 *
 * <b>DNF, ne DNS</b>: loď startovala a nedokončila. Rozjížďku ukončuje
 * rozhodčí, ne hodiny — appka sama neukončí nic, ani když mají dojezd
 * všichni (Filip, 29. 10. 2026).
 */
export const KOD_NEDOKONCILA: Kod = 'Dnf';

/** Na co jde kód zbylé lodi v dialogu ukončení přepnout (CI2-2). */
export const KODY_UKONCENI: readonly Kod[] = ['Dnf', 'Dns', 'Ret'];

/** Co rozhodčí vybral zbylým lodím; kdo tu není, dostane DNF. */
export type VolbyUkonceni = Readonly<Record<number, Kod>>;

/**
 * Lodě, kterým ukončení zapíše kód: bez dojezdu a bez vlastního kódu.
 *
 * <b>Dialog i uložení berou seznam odsud</b> (CI2, 14. 12. 2026). Dřív
 * dialog tvrdil, že dojezdy a kódy jde dál dopisovat, a sada mezitím
 * zbylým lodím zapsala DNF — nikde se neukázalo komu.
 */
export function lodeBezKodu(
  mista: readonly Misto[],
  lode: readonly LodVCili[],
): LodVCili[] {
  return zbyva(lode, mista).filter((l) => l.kod === null);
}

/**
 * Sada, kterou se rozjížďka uzavírá: kdo nedojel, má vybraný kód.
 *
 * Loď, která už nějaký kód má (OCS, DSQ, odstoupila), si ho nechá — ten
 * řekl rozhodčí, kdežto DNF je jen „nedojela do uzávěrky".
 */
export function radkyPriUkonceni(
  mista: readonly Misto[],
  lode: readonly LodVCili[],
  volby: VolbyUkonceni = {},
): ZapisRadek[] {
  const bezKodu = new Set(lodeBezKodu(mista, lode).map((l) => l.prihlaskaId));
  return radky(mista, lode).map((r) =>
    bezKodu.has(r.prihlaskaId) ? { ...r, kod: volby[r.prihlaskaId] ?? KOD_NEDOKONCILA } : r,
  );
}

/** Nápis tlačítka nese, co se zapíše: „Ukončit · 1× DNF, 1× RET" (CI2-4). */
export function napisUkonceni(zbyle: readonly LodVCili[], volby: VolbyUkonceni): string {
  const casti = KODY_UKONCENI.map((k) => ({
    k,
    n: zbyle.filter((l) => (volby[l.prihlaskaId] ?? KOD_NEDOKONCILA) === k).length,
  }))
    .filter((x) => x.n > 0)
    .map((x) => `${x.n}×\u00a0${x.k.toUpperCase()}`);
  return casti.length > 0 ? `Ukončit · ${casti.join(', ')}` : 'Ukončit';
}

/* ---------- pomocník konec navrhuje, velitel rozhoduje (CI5) ---------- */

/** Konec rozjížďky, jak ho vydává server: kdo rozhoduje a jestli leží návrh. */
export type Ukonceni = components['schemas']['UkonceniDto'];

/**
 * <b>Smí tenhle telefon rozjížďku ukončit?</b> Pomocník jen tehdy, když
 * převzal velení; ostatní u vody vždycky. Totéž hlídá server
 * (`NavrhUkonceni.SmiUkoncit`), tady se podle toho kreslí tlačítko.
 */
export const smiUkoncit = (jenPomocnik: boolean, velim: boolean): boolean => !jenPomocnik || velim;

const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Prague' });
const prvniJmeno = (jmeno: string) => jmeno.split(' ')[0];

/** Co ukazuje pomocník místo *Ukončit rozjížďku*: věta a tlačítko. */
export function praporek(u: Ukonceni | null): { veta: string; ukon: 'Navrhnout' | 'VzitZpet' | null } {
  const kdo = u?.rozhoduje ? prvniJmeno(u.rozhoduje) : null;
  const n = u?.navrh;
  if (n?.zatimNe) return { veta: `${prvniJmeno(n.zatimNe)} zatím neukončuje.`, ukon: 'Navrhnout' };
  if (n) {
    const rozhoduje = `rozhoduje ${kdo ?? 'rozhodčí'}`;
    return n.muj
      ? { veta: `Navrženo ${hhmm(n.navrzenoV)} · ${rozhoduje}`, ukon: 'VzitZpet' }
      : { veta: `${prvniJmeno(n.kdo)} navrhuje ukončit · ${hhmm(n.navrzenoV)} · ${rozhoduje}`, ukon: null };
  }
  return {
    veta: kdo
      ? `Rozjížďku ukončuje, kdo velí: ${kdo}. Návrh uvidí na cíli; tvůj zápis se ukládá zvlášť.`
      : 'Rozjížďku ukončuje, kdo velí. Návrh uvidí na cíli; tvůj zápis se ukládá zvlášť.',
    ukon: 'Navrhnout',
  };
}

/** Pruh pro toho, kdo rozhoduje, nebo `null`: „Jana navrhuje ukončit · 11:46". */
export function pruhNavrhu(u: Ukonceni | null): string | null {
  const n = u?.navrh;
  if (!u?.rozhodujesTy || !n || n.muj || n.zatimNe) return null;
  return `${prvniJmeno(n.kdo)} navrhuje ukončit · ${hhmm(n.navrzenoV)}`;
}

/** Jak dlouho loď plula, ve vteřinách. `null`, když chybí start nebo dojezd. */
export function plula(startV: string | null, dojezdV: string | null): number | null {
  if (!startV || !dojezdV) return null;
  const s = Date.parse(startV);
  const d = Date.parse(dojezdV);
  if (!Number.isFinite(s) || !Number.isFinite(d)) return null;
  return Math.round((d - s) / 1000);
}

/* ---------- co k tomu říká trasování (nález R33) ---------- */

/**
 * Průjezd cílem, jak ho vidí stopa z telefonu lodi. Počítá ho server
 * (`CilZTrasovani`), protože má stopy i trať.
 */
export type PrujezdZTrasovani = {
  prihlaskaId: number;
  lod: string;
  /** Okamžik protnutí cílové čáry (ISO). */
  kdy: string;
};

/**
 * Jak čerstvý musí být průjezd, aby se nabídl jako návrh.
 *
 * <b>Tři minuty.</b> Návrh má smysl ve chvíli, kdy loď projíždí — tehdy
 * se rozhodčí dívá na vodu a potřebuje jen potvrdit. Starší průjezd by
 * byl buď zapsaný, nebo to nebyl dojezd, ale průjezd brankou: trať se
 * k cíli vrací a server vydává ten poslední.
 */
export const OKNO_NAVRHU_S = 180;

/**
 * Návrhy, které se mají ukázat: loď ještě nemá místo a průjezd je
 * čerstvý. Od nejstaršího, protože v tom pořadí projely cílem.
 */
export function navrhyKZobrazeni(
  prujezdy: readonly PrujezdZTrasovani[],
  mista: readonly Misto[],
  ted: number,
  oknoS: number = OKNO_NAVRHU_S,
): PrujezdZTrasovani[] {
  const zapsane = new Set(mista.map((m) => m.prihlaskaId));
  return prujezdy
    .filter((p) => {
      if (zapsane.has(p.prihlaskaId)) return false;
      const kdy = Date.parse(p.kdy);
      return Number.isFinite(kdy) && ted - kdy <= oknoS * 1000 && kdy <= ted;
    })
    .sort((a, b) => Date.parse(a.kdy) - Date.parse(b.kdy));
}

/**
 * Jak daleko od zapsaného klepnutí smí ležet průjezd, aby šlo o tentýž
 * dojezd.
 *
 * <b>Minuta.</b> Palec přijde pozdě, obzvlášť když projíždí víc lodí za
 * sebou; dál než minutu už je to jiná událost. Loď se přitom shoduje
 * podle přihlášky, takže se nemůže zaměnit za jinou.
 */
export const TOLERANCE_NAVRHU_S = 60;

/**
 * Přesnější čas pro zapsané místo, nebo `null`.
 *
 * <b>Tohle je to „přepsání toho, co určilo trasování"</b> z nálezu R33,
 * jen naopak: rozhodčí určil, <i>kdo</i> dojel, a trasování nabídne
 * <i>kdy</i>. Nabídne se jen čas, který se od zapsaného liší — jinak
 * by obrazovka nabízela změnu, která nic nezmění.
 */
export function presnejsiCas(
  misto: Misto,
  prujezdy: readonly PrujezdZTrasovani[],
  toleranceS: number = TOLERANCE_NAVRHU_S,
): string | null {
  if (!misto.dojezdV) return null;
  const zapsano = Date.parse(misto.dojezdV);
  if (!Number.isFinite(zapsano)) return null;

  const p = prujezdy.find((x) => x.prihlaskaId === misto.prihlaskaId);
  if (!p) return null;

  const kdy = Date.parse(p.kdy);
  if (!Number.isFinite(kdy)) return null;
  if (Math.abs(kdy - zapsano) > toleranceS * 1000) return null;
  return kdy === zapsano ? null : p.kdy;
}

/**
 * Zapíše místu jiný čas — beze změny pořadí i lodi.
 *
 * Adresuje se lodí, ne pořadím, ze stejného důvodu jako u {@link prehod}.
 */
export function prepisCas(
  mista: readonly Misto[],
  prihlaskaId: number,
  dojezdV: string,
): Misto[] {
  return mista.map((m) => (m.prihlaskaId === prihlaskaId ? { ...m, dojezdV } : m));
}

/* ---------- konflikt při ukládání ---------- */

/**
 * Kolikrát po sobě se smí sada uložit přes konflikt.
 *
 * Konflikt znamená, že zápis mezitím změnil někdo jiný. Jednou dvakrát
 * je to souběh a vyhraje ten, kdo je u vody; když se to opakuje, zapisují
 * dva najednou a přepisovat by znamenalo mazat cizí opravy donekonečna.
 */
export const KONFLIKTU_NEJVIC = 3;

/** Co z odpovědi 409 rozhodnutí potřebuje (současný zápis ze serveru). */
export type ZapisPriKonfliktu = {
  revize?: number;
  stav?: string;
  konecV?: string | null;
  stavVysledku?: string;
} | null | undefined;

/**
 * Smí cílovka po konfliktu převzít revizi ze serveru a poslat svou sadu
 * znovu? Vrací tu revizi, nebo `null` = zastavit a ukázat konflikt.
 *
 * <b>Znovu jen u rozjížďky, která se pořád jede</b> (konzilium nad
 * uznáním výsledků, 4. 12. 2026, `docs/konzilium/uznani-vysledku/ZAVER.md`).
 * Dokud se jede, je konflikt souběh dvou telefonů u cíle a vyhraje ten,
 * kdo právě viděl, kdo projel. Po dojetí, po zastavené časomíře nebo
 * u zápisu vráceného k revizi ale cizí změnu dělá někdo, kdo opravuje:
 * pomocník dopisuje papír, rozhodčí v klubovně zapisuje DSQ po protestu.
 * Telefon, který chytí signál pozdě, by mu ji tiše přepsal — a nikdo by
 * to nepoznal. Takový telefon se zastaví a svou sadu si nechá.
 */
export function revizePoKonfliktu(zapis: ZapisPriKonfliktu, uzKonfliktu: number): number | null {
  if (uzKonfliktu >= KONFLIKTU_NEJVIC) return null;
  if (typeof zapis?.revize !== 'number') return null;
  if (zapis.stav === 'Dokoncena' || zapis.stav === 'Zrusena') return null;
  if (zapis.konecV) return null;
  if (zapis.stavVysledku && zapis.stavVysledku !== 'Navrzeno') return null;
  return zapis.revize;
}

/* ---------- rozepsaný zápis: přežije i konec appky ---------- */

/**
 * Rozepsaný cíl, který ještě není na serveru.
 *
 * <b>Proč se vůbec ukládá.</b> Čas dojezdu je jediný údaj z celé regaty,
 * který se nedá zjistit znovu: závod proběhl jednou. Zabitá appka nebo
 * vybitá baterie u cíle by ho vzala s sebou, a nikdo by ho nedoplnil —
 * na rozdíl od pořadí, které si rozhodčí pamatuje nebo dohledá z papíru.
 */
export type RozepsanyCil = {
  serie: string;
  zavod: string;
  cislo: number;
  mista: Misto[];
  /**
   * Revize zápisu, ze které ta klepnutí vyšla (4. 12. 2026). Bez ní by
   * se rozepsaná klepnutí po znovuotevření poslala s **novou** revizí ze
   * serveru a tiše by přepsala, co mezitím uložil někdo jiný — třeba
   * rozhodnutí protestu z klubovny. Starší soubor ji nemá.
   */
  revize?: number;
};

const PAMET = 'rozepsany-cil.json';

/**
 * Rozepsaný cíl té rozjížďky, nebo `null`.
 *
 * Jiná rozjížďka než ta otevřená se zahodí: soubor je jeden a zápis
 * z předchozí rozjížďky by do téhle natekl jako cizí pořadí.
 */
export function nactiRozepsany(
  serie: string,
  zavod: string,
  cislo: number,
): RozepsanyCil | null {
  try {
    const f = new File(Paths.document, PAMET);
    if (!f.exists) return null;
    const r = JSON.parse(f.textSync()) as RozepsanyCil;
    if (r?.serie !== serie || r?.zavod !== zavod || r?.cislo !== cislo) return null;
    return Array.isArray(r.mista) ? r : null;
  } catch {
    return null;
  }
}

/** Zapamatuje rozepsaný cíl, nebo ho zahodí (`null`), když prošel na server. */
export function ulozRozepsany(r: RozepsanyCil | null): void {
  try {
    const f = new File(Paths.document, PAMET);
    if (f.exists) f.delete();
    if (!r) return;
    f.create();
    f.write(JSON.stringify(r));
  } catch {
    // Neuložený rozepsaný zápis znamená, že se po pádu appky začne od
    // toho, co má server. Za pád obrazovky u cíle to nestojí.
  }
}
