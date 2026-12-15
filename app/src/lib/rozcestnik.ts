/**
 * Co appka nabídne tomu, kdo ji právě zapnul.
 *
 * <b>Odpověď na otázku „co teď budeš dělat", ne menu.</b> Menu vyjmenovává,
 * co appka umí; rozcestník nabízí to, co tenhle člověk dnes dělat může, a
 * zbytek neukazuje vůbec. Filip, 29. 10. 2026: *„rozhraní podle toho, kdo
 * ji zapíná, aby tam nebyl ten současnej pelmel."*
 *
 * <b>Pravidla zvlášť od vykreslování</b>, jako u rolí a u nabídky — tohle
 * se dá ověřit bez telefonu (`app/testy/rozcestnik.test.ts`). Rozvaha, ze
 * které to vzniklo, je v `docs/ROZCESTNIK.md`.
 *
 * <b>Nic se tu nepočítá znovu.</b> Kdo kde velí a kde smí stavět, rozhoduje
 * `lib/role.ts`; tenhle soubor z toho dělá dlaždice. Platí dál, že obrazovka
 * smí být přísnější než server, nikdy volnější — rozhoduje server u každé
 * cesty.
 */
import type { Ja } from './api';
import { denVPraze, jeDenRegaty } from './konec-dne';
import { kdeStavi, kdeVeli, smiStavet, veliNekde, veliTady } from './role';

/** Čím se dlaždice pozná v testu i v `key`. */
export type KlicDlazdice = 'velim' | 'stavim' | 'zavod' | 'lod';

export type Dlazdice = {
  klic: KlicDlazdice;
  nazev: string;
  /** Řádek pod jménem. Zatím popis, ne stav — viz poznámka u `dlazdice`. */
  kontext: string;
  cil: string;
  /** Ta, kvůli které člověk dnes appku zapnul. Nejvýš jedna. */
  hlavni: boolean;
  /**
   * <b>Mimo své okno</b> (ZA7-11): velitel a stavitel vidí svou dlaždici
   * i v lednu, ztlumenou a s nejbližší regatou. Neotevírá se rovnou a nikdy
   * není hlavní.
   */
  ztlumena?: boolean;
  /**
   * Plná dlaždice <b>dnešní regaty</b> — jen ta smí úvod přeskočit (ZA7-10).
   * Stavba den předem plná je, ale úvod nepřeskočí: den regaty to není.
   */
  denRegaty?: boolean;
  /** Od kapitána se něco čeká (ZA7-h): dlaždice lodi má rámeček i sama. */
  ceka?: boolean;
};

/**
 * Co appka o tom člověku ví, když kreslí rozcestník.
 *
 * `dnes` je odpověď `GET /lod/dnes` okleštěná na to, co rozcestník
 * potřebuje. Je `null` ve dvou případech, které se schválně nerozlišují:
 * telefon nemá klíč k lodi, nebo dnes loď nikde nejede.
 */
export type Stav = {
  ja: Ja | null;
  dnes: { lod: string; cisloPlachty: string | null } | null;
  /**
   * Zastávky ročníků, kde ten člověk má roli — podle nich se pozná, jestli
   * je dnes co řídit nebo stavět. `undefined`/`null` znamená <b>nevíme</b>
   * (kalendář se nenačetl): pak se dlaždice velitele ukážou jako dřív, bez
   * okna. Ukázat víc je menší škoda než velitele v den regaty schovat.
   */
  kalendar?: RegataVKalendari[] | null;
  /** Dlaždice lodi (ZA7-12 až 14), skládá je `dlazdice-lodi.ts`. */
  lode?: Omit<Dlazdice, 'hlavni'>[];
  /** Kdy se rozcestník kreslí. Parametr kvůli testům. */
  ted?: number;
};

export type RegataVKalendari = {
  serie: string;
  slug: string;
  nazev: string;
  datum: string;
  datumKonce: string | null;
  stav?: string;
};

/** Cesta do řízení. `rizeni=1` je vstup z dlaždice (ZAVER.md, bod A-2). */
export function cestaDoRizeni(serie: string, zavod: string): string {
  return `/serie/${serie}/zavody/${zavod}?rizeni=1`;
}

const MESICE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];

/** `2027-05-15` jako „15. května". */
function kdyRegata(datum: string): string {
  const [, m, d] = datum.split('-').map(Number);
  return `${d}. ${MESICE[m - 1]}`;
}

/**
 * <b>Nejbližší regata, kde ten člověk velí nebo staví</b>, a ještě se
 * pojede (ZA7-11). Podle ní se ztlumená dlaždice jmenuje a kam vede.
 */
function nejblizsiSRoli(
  kalendar: RegataVKalendari[],
  ted: number,
  smi: (r: RegataVKalendari) => boolean,
): RegataVKalendari | null {
  const dnes = denVPraze(ted);
  return (
    kalendar
      .filter((r) => r.stav !== 'Zruseny' && (r.datumKonce ?? r.datum) >= dnes && smi(r))
      .sort((a, b) => a.datum.localeCompare(b.datum))[0] ?? null
  );
}

/** Den před `datum` ve tvaru rok-měsíc-den. */
function denPred(datum: string): string {
  const [r, m, d] = datum.split('-').map(Number);
  return new Date(Date.UTC(r, m - 1, d - 1)).toISOString().slice(0, 10);
}

/**
 * <b>Okno dlaždic velitele</b> (konzilium 9. 12. 2026, `ZAVER.md`, body
 * A-3 a A-4). Řídí se jen ve dnech regaty, staví se den předem a ve dnech
 * regaty. Okno dostanou <b>obě</b> dlaždice: kdyby ho měla jen jedna,
 * pravidlo jediné možnosti by pořadatele v lednu poslalo rovnou do
 * stavitele.
 */
export function regatyVOkne(
  ja: Ja | null,
  kalendar: RegataVKalendari[],
  ted: number,
): { ridit: RegataVKalendari[]; stavet: RegataVKalendari[] } {
  const dnes = denVPraze(ted);
  const ziva = kalendar.filter((r) => r.stav !== 'Zruseny');
  const ridit = ziva.filter(
    (r) => jeDenRegaty(r.datum, r.datumKonce, ted) && veliTady(ja, r.serie, r.slug),
  );
  const pomaha = new Set((ja?.kdePomaha ?? []).map((z) => `${z.serie}/${z.zavod}`));
  const stavet = ziva
    .filter(
      (r) =>
        (jeDenRegaty(r.datum, r.datumKonce, ted) || denPred(r.datum) === dnes) &&
        smiStavet(ja, r.serie, r.slug),
    )
    // Zastávka, kam ho dnes poslali jako pomocníka, má přednost — stejně
    // jako v `kdeStavi`.
    .sort((a, b) => Number(pomaha.has(`${b.serie}/${b.slug}`)) - Number(pomaha.has(`${a.serie}/${a.slug}`)));
  return { ridit, stavet };
}

/**
 * Dlaždice pod kalendářem úvodu, shora dolů. <b>Prázdné to být smí</b>:
 * fanoušek bez role a bez lodi má jen kalendář (ZA7-1, Filip 15. 12. 2026).
 *
 * <b>Podlaha je kalendář nad dlaždicemi.</b> Do 15. 12. ji tvořila dlaždice
 * *Sledování* (Filip, 26. 11. 2026: *„vždycky aspoň to sledování
 * zůstane"*); teď je úvod sám kalendářem, takže appka nekončí
 * u přihlašovací obrazovky ani bez dlaždic.
 *
 * <b>Velení přebíjí loď</b>, stejně jako v `postava()`: rozhodčí s vlastní
 * plachetnicí přišel k vodě velet, a kdyby byl nahoře závod, hledal by
 * start pod ním.
 *
 * <b>Kontext je zatím popis, ne stav.</b> „5 prvků stojí, dvěma chybí
 * fotka" by se musel vzít z kalendáře a ze stavby, a to je dotaz navíc na
 * obrazovce, která se otevírá jako první. Dokud se nepřidá, stojí tu, co
 * se za tou dlaždicí dělá. Jediná výjimka je *Jedu závod*: jméno lodi
 * a číslo plachty už v odpovědi `/lod/dnes` jsou.
 */
export function dlazdice({ ja, dnes, kalendar, lode = [], ted = Date.now() }: Stav): Dlazdice[] {
  const d: Omit<Dlazdice, 'hlavni'>[] = [];

  if (kalendar) {
    // <b>Kalendář známe: plná dlaždice velitele jen v okně.</b> Mimo něj
    // je ztlumená s nejbližší regatou (ZA7-11, Filip 15. 12. 2026): „pod
    // kalendářem dlaždice podle rolí" platí celý rok, a protože se úvod
    // mimo den regaty nepřeskakuje (ZA7-10), nepošle to pořadatele v lednu
    // rovnou do stavitele — kvůli tomu okno 9. 12. vzniklo.
    const { ridit, stavet } = regatyVOkne(ja, kalendar, ted);
    if (ridit.length > 0) {
      const r = ridit[0];
      d.push({
        klic: 'velim',
        nazev: 'Velím regatě',
        kontext: ridit.map((x) => x.nazev).join(' · '),
        cil: cestaDoRizeni(r.serie, r.slug),
        denRegaty: true,
      });
    }
    if (stavet.length > 0) {
      const r = stavet[0];
      d.push({
        klic: 'stavim',
        nazev: 'Stavím trať',
        kontext: `${r.nazev} · pípni značky z lodi`,
        cil: `/serie/${r.serie}/zavody/${r.slug}/stavba`,
        denRegaty: jeDenRegaty(r.datum, r.datumKonce, ted),
      });
    }
    const ztlumene: Omit<Dlazdice, 'hlavni'>[] = [];
    if (ridit.length === 0) {
      const r = nejblizsiSRoli(kalendar, ted, (x) => veliTady(ja, x.serie, x.slug));
      if (r)
        ztlumene.push({
          klic: 'velim',
          nazev: 'Velím regatě',
          kontext: `nejbližší ${r.nazev}, ${kdyRegata(r.datum)}`,
          cil: `/serie/${r.serie}/zavody/${r.slug}`,
          ztlumena: true,
        });
    }
    if (stavet.length === 0) {
      const r = nejblizsiSRoli(kalendar, ted, (x) => smiStavet(ja, x.serie, x.slug));
      if (r)
        ztlumene.push({
          klic: 'stavim',
          nazev: 'Stavím trať',
          kontext: `nejbližší ${r.nazev}, den předem`,
          cil: `/serie/${r.serie}/zavody/${r.slug}`,
          ztlumena: true,
        });
    }
    d.push(...ztlumene);
  } else {
    // <b>Kalendář neznáme</b> — dlaždice jako před oknem. Řízení se i tak
    // otevře jen tam, kde obrazovka regaty sama pozná den regaty.
    if (veliNekde(ja)) {
      const kde = kdeVeli(ja)!;
      d.push({
        klic: 'velim',
        nazev: 'Velím regatě',
        kontext: kde.zavod
          ? 'start, cíl, rozjížďky'
          : kde.serie
            ? 'vyber regatu, které velíš'
            : 'vyber ročník a regatu',
        // Správce celého webu nemá ani ročník, tak ať si vybere; stejně jako
        // u stavby je vybrat za něj ten první horší než nechat ho rozhodnout.
        cil:
          kde.zavod && kde.serie
            ? cestaDoRizeni(kde.serie, kde.zavod)
            : kde.serie
              ? `/serie/${kde.serie}`
              : '/rocniky',
      });
    }

    // Stavba má tři případy: zastávka, ročník bez zastávky, a správce webu
    // bez ročníku. Vybrat za člověka první regatu ročníku by znamenalo
    // pípat do cizí.
    const stavi = kdeStavi(ja);
    if (stavi) {
      d.push({
        klic: 'stavim',
        nazev: 'Stavím trať',
        kontext: stavi.zavod
          ? 'pípni značky z lodi'
          : stavi.serie
            ? 'vyber regatu, kde stavíš'
            : 'vyber ročník a regatu',
        cil:
          stavi.serie && stavi.zavod
            ? `/serie/${stavi.serie}/zavody/${stavi.zavod}/stavba`
            : stavi.serie
              ? `/serie/${stavi.serie}/stavba`
              : '/rocniky',
      });
    }
  }

  // <b>Závod se nabízí podle dnešního dne, ne podle vlastnictví lodi.</b>
  // Rozcestník odpovídá na „co teď", a majitel, jehož loď dnes nikde
  // nejede, tam nemá co dělat — jeho lodě zůstávají pod kebabem.
  if (dnes) {
    d.push({
      klic: 'zavod',
      nazev: 'Jedu závod',
      kontext: [dnes.lod, dnes.cisloPlachty].filter(Boolean).join(' · '),
      cil: '/zavodnik',
      denRegaty: true,
    });
  }

  // <b>Dlaždice lodi</b> (ZA7-12): plná, když se od kapitána něco čeká, jinak
  // ztlumená. Velení v okně ji přebijí pořadím výš. Dnešní loď tu není, tu
  // má *Jedu závod* (ZA7-13, hlídá `dlazdiceLodi`).
  d.push(...lode.filter((x) => !x.ztlumena));

  // <b>Sledování jako dlaždice zmizelo</b> (ZA7-9, Filip 15. 12. 2026):
  // úvod sám je kalendář, takže podlaha je teď nad dlaždicemi, ne pod nimi.

  // <b>Zvýrazněná je vždycky jen jedna</b>, a jen když je z čeho vybírat:
  // nad jedinou dlaždicí by zvýraznění nic neodlišovalo. Ztlumená není
  // hlavní nikdy — je to připomínka role, ne důvod, proč appku zapnul.
  // Plné jdou před ztlumené, takže hlavní je vždycky ta první.
  // Ze ztlumených je první loď, aby zůstala nejníž u palce (ZA7-1).
  const serazene = [
    ...d.filter((x) => !x.ztlumena),
    ...lode.filter((x) => x.ztlumena),
    ...d.filter((x) => x.ztlumena),
  ];
  return serazene.map((x, i) => ({
    ...x,
    hlavni: i === 0 && !x.ztlumena && (serazene.length > 1 || x.ceka === true),
  }));
}

/**
 * Kam appka otevře rovnou, místo aby rozcestník kreslila — nebo `null`,
 * když se má ukázat.
 *
 * <b>Pravidlo jediné možnosti</b> (Filip, 26. 11. 2026: *„v okamžiku, kdy
 * to bude jenom závodník, tak vlastně ani nepotřebuje zobrazovat ten
 * rozcestník"*). Rozcestí se kreslí jen tomu, kdo má z čeho vybírat.
 *
 * <b>Počítají se jen plné dlaždice</b>: jedna → rovnou na ni, žádná nebo
 * dvě a víc → úvod. Ztlumená (mimo okno) se nepočítá, takže mimo den
 * regaty se úvod ukáže vždycky.
 *
 * <b>Volá se až tehdy, když se role doopravdy přečetly.</b> Kdyby se
 * zavolalo nad neznámým stavem, poslalo by to rozhodčího bez signálu na
 * sledování — a vypadalo by to, že mu appka sebrala půlku funkcí. Hlídá to
 * obrazovka (`app/src/app/index.tsx`), ne tahle funkce: ta o tom, jestli
 * jsou data jistá, neví nic.
 */
export function kamRovnou(d: Dlazdice[]): string | null {
  // <b>Jen v den regaty</b> (ZA7-10, rozhodnuto podle doporučení ZA7-e):
  // plné dlaždice jsou jen v okně a *Jedu závod* jen v den, kdy loď jede.
  // Bez plné dlaždice se úvod ukáže vždycky — je to kalendář, kvůli kterému
  // tam je. Ztlumené se do počítání neberou.
  // Ani dlaždice lodi: je o jiné regatě než o dnešní, takže závodníka v den
  // regaty na úvodu nezdrží.
  const plne = d.filter((x) => !x.ztlumena && x.klic !== 'lod');
  if (plne.length === 1 && plne[0].denRegaty) return plne[0].cil;
  return null;
}
