/**
 * Rozložení mapky trati: přiblížení, dlaždice, body, dráha po vodě,
 * měřítko. <b>Čisté počty</b>, kreslí `components/mapka-trati.tsx`.
 *
 * <b>Zadání (Filip, video 4. 12. 2026):</b> *„v té stavbě trati už by se
 * hodila nějaká mapka, kde už mi to kreslí tu dráhu, tak jako to máme
 * třeba u toho webu"* — a v detailu bóje *„kde ta bojka stojí… číslo mi
 * jako člověku nic moc neřekne"*. Obojí kreslí tatáž mapka; detail ji jen
 * soustředí na jednu bóji.
 *
 * <b>Opsané z webu</b> (`web/app/mapka-trati.tsx`), včetně důvodů:
 * výřez z bójí s rezervou, uzel prvku ve středu mezi konci, spojnice po
 * vodě (`voda.ts`), start a cíl se stejným uzlem jako jedna skupina.
 * Projekce Web Mercator, stejná jako dlaždice.
 */
import { DLAZDICE, doPixelu, zPixelu, Z_NEJMENE, Z_NEJVIC } from './mapa';
import type { components } from './schema';
import { spojniceTrati, type UzelTrati } from './voda';

type S = components['schemas'];

export type PrvekNaMape = {
  klic: string | number;
  typ: S['TypPrvku'];
  poradi: number;
  konce: {
    id?: number;
    nazev: string;
    sirka: number;
    delka: number;
    barva?: S['BarvaBoje'];
    tvar?: S['TvarBoje'];
    znaceni?: S['DruhZnaceni'];
    /** Bod jen z mapy, u vody nenapípaný (TR1-3): kreslí se prázdným kroužkem. */
    zMapy?: boolean;
  }[];
  smer?: S['SvetovaStrana'];
  strana?: S['StranaPrvku'] | null;
};

export const NAZVY_TYPU: Record<string, string> = {
  OtocnaBoje: 'otočná bóje',
  PrujezdniBoje: 'průjezdní bóje',
  Brana: 'brána',
  OtocnaBrana: 'otočná brána',
  Odskok: 'odskok',
  OtocnaZona: 'otočná zóna',
  Start: 'start',
  Cil: 'cíl',
};

const METRU_NA_STUPEN = 111_320;
/** Nejmenší plocha kolem trati, ať jedna bóje nevyjde na maximální přiblížení. */
const NEJMENSI_ROZPETI_M = 250;
/** Kolik vody kolem jedné bóje ukáže detail. */
const OKOLI_BOJE_M = 450;

function stranaPatri(typ: string) {
  return typ === 'OtocnaBoje' || typ === 'PrujezdniBoje' || typ === 'Odskok';
}

/** U značky jméno bóje, u prvku mezi dvěma konci jeho druh. */
export function popisekPrvku(p: PrvekNaMape): string {
  if (p.konce.length === 1) return p.konce[0].nazev;
  return NAZVY_TYPU[p.typ] ?? p.typ;
}

/** Hezké číslo pro měřítko: 10, 20, 50, 100, 200, 500 m… */
export function kulateMetry(hrube: number) {
  const rad = 10 ** Math.floor(Math.log10(Math.max(hrube, 1)));
  const podil = hrube / rad;
  return (podil >= 5 ? 5 : podil >= 2 ? 2 : 1) * rad;
}

export type BodNaPlatne = { x: number; y: number };
export type KonecNaPlatne = PrvekNaMape['konce'][number] & BodNaPlatne;
export type SkupinaNaPlatne = {
  prvek: PrvekNaMape;
  konce: KonecNaPlatne[];
  uzel: BodNaPlatne;
  /** Prvky se stejným uzlem (start a cíl na týchž bójích), v pořadí. */
  clenove: PrvekNaMape[];
};

export type RozlozeniMapky = {
  z: number;
  vyska: number;
  dlazdice: { klic: string; z: number; tx: number; ty: number; x: number; y: number }[];
  skupiny: SkupinaNaPlatne[];
  /** Spojnice po vodě jako seznamy bodů na plátně; kde cesta není, čára chybí. */
  tahy: BodNaPlatne[][];
  meritko: { metru: number; pixelu: number };
  /** Zvýrazněná bóje na plátně, když ji detail soustředí. */
  zvyraznena: BodNaPlatne | null;
  /** Střed výřezu ve stupních — z něj se počítá posun tahem prstu. */
  stred: { sirka: number; delka: number };
  /** O kolik se dá ještě přiblížit, než narazí na strop dlaždic. */
  lzePriblizit: boolean;
};

/**
 * Nový střed po posunu prstem o `dx`, `dy` pixelů při přiblížení `z`.
 * Tah doprava posouvá mapu doprava, takže střed jde doleva.
 */
export function posunutyStred(
  stred: { sirka: number; delka: number },
  z: number,
  dx: number,
  dy: number,
): { sirka: number; delka: number } {
  const p = doPixelu(stred.sirka, stred.delka, z);
  return zPixelu(p.x - dx, p.y - dy, z);
}

/** Uzel prvku nejbližší těžišti všech uzlů trati. */
function bojeKPriblizeni(
  prvky: readonly PrvekNaMape[],
  kosinus: number,
): { sirka: number; delka: number } {
  const uzly = prvky
    .filter((p) => p.konce.length > 0)
    .map((p) => ({
      sirka: p.konce.reduce((s, k) => s + k.sirka, 0) / p.konce.length,
      delka: p.konce.reduce((s, k) => s + k.delka, 0) / p.konce.length,
    }));
  const tS = uzly.reduce((s, u) => s + u.sirka, 0) / uzly.length;
  const tD = uzly.reduce((s, u) => s + u.delka, 0) / uzly.length;
  const vzdal = (u: { sirka: number; delka: number }) => (u.sirka - tS) ** 2 + ((u.delka - tD) * kosinus) ** 2;
  return uzly.reduce((a, b) => (vzdal(a) <= vzdal(b) ? a : b));
}

/**
 * Spočítá mapku do šířky `sirka`. Bez `soustredit` ukáže celou trať
 * (výška podle tvaru trati, mezi `nejniz` a `nejvys`); se `soustredit`
 * vycentruje na bóji s tím id a ukáže kus vody kolem ní ve výšce `nejniz`.
 */
export function rozlozMapku(
  prvky: readonly PrvekNaMape[],
  sirka: number,
  volby: {
    soustredit?: number;
    nejniz?: number;
    nejvys?: number;
    /**
     * <b>Přiblížení navíc</b> (Filip, 5. 12. 2026: *„kdybychom mohli
     * zoomovat v té mapě trošku"*). Celé stupně dlaždic nad tím, co se
     * vejde, ať jsou dlaždice ostré a ne roztažené. Výška se nemění.
     */
    pribliz?: number;
    /** Střed po posunu prstem; bez něj střed trati nebo bóje. */
    stred?: { sirka: number; delka: number };
  } = {},
): RozlozeniMapky | null {
  const nejniz = volby.nejniz ?? 220;
  const nejvys = volby.nejvys ?? 420;
  const vsechny = prvky.flatMap((p) => p.konce);
  if (vsechny.length === 0 || sirka <= 0) return null;

  const cil =
    volby.soustredit !== undefined ? vsechny.find((k) => k.id === volby.soustredit) : undefined;
  if (volby.soustredit !== undefined && !cil) return null;

  const sirky = vsechny.map((b) => b.sirka);
  const delky = vsechny.map((b) => b.delka);
  const vychoziSirka = cil ? cil.sirka : (Math.min(...sirky) + Math.max(...sirky)) / 2;
  const vychoziDelka = cil ? cil.delka : (Math.min(...delky) + Math.max(...delky)) / 2;
  const stredSirka = vychoziSirka;
  const kosinus = Math.cos((stredSirka * Math.PI) / 180);

  const naPixelPriZ0 = 156_543.03 * kosinus;
  // <b>Vejít se musí na šířku i na výšku</b> (nezávislá kontrola,
  // 4. 12. 2026). Web má výřez čtvercový, appka má šířku podle telefonu
  // a strop výšky — na tabletu by trať protažená po údolí sever–jih
  // přetekla nahoře i dole. Na výšku se počítá se stropem bez rezervy
  // na popisky a měřítko.
  const vodorovneM = Math.max(
    (Math.max(...delky) - Math.min(...delky)) * METRU_NA_STUPEN * kosinus,
    NEJMENSI_ROZPETI_M,
  ) * 1.4;
  const svisleM = Math.max(
    (Math.max(...sirky) - Math.min(...sirky)) * METRU_NA_STUPEN,
    NEJMENSI_ROZPETI_M,
  ) * 1.4;
  const idealni = cil
    ? Math.log2((naPixelPriZ0 * sirka) / OKOLI_BOJE_M)
    : Math.min(
        Math.log2((naPixelPriZ0 * sirka) / vodorovneM),
        Math.log2((naPixelPriZ0 * Math.max(nejvys - 100, 100)) / svisleM),
      );
  const z0 = Math.max(Z_NEJMENE, Math.min(Z_NEJVIC, Math.floor(idealni)));

  // <b>Výška se počítá bez přiblížení</b>, jinak by mapka při každém
  // klepnutí na + poskočila a odstrčila, co je pod ní.
  const stred0 = doPixelu(vychoziSirka, vychoziDelka, z0);
  const vyskaZ0 = Math.max(
    ...prvky.flatMap((p) => p.konce.map((k) => Math.abs(doPixelu(k.sirka, k.delka, z0).y - stred0.y))),
  );
  const vyska = cil ? nejniz : Math.round(Math.min(nejvys, Math.max(nejniz, vyskaZ0 * 2 + 100)));

  const z = Math.max(Z_NEJMENE, Math.min(Z_NEJVIC, z0 + Math.max(0, Math.round(volby.pribliz ?? 0))));
  // <b>Přiblížení míří na bóji</b>, ne do středu obdélníku kolem trati: ten
  // u zahnuté trati padne na pevninu (Izolepa, trať 4; Filip, 10. 12. 2026,
  // srovnání teď × návrh). Uzel prvku nejbližší těžišti všech uzlů — místo,
  // kudy vede dráha. Stejně to dělá web (`web/app/mapka-trati.tsx`).
  const stredMapy =
    volby.stred ??
    (!cil && z > z0 ? bojeKPriblizeni(prvky, kosinus) : { sirka: vychoziSirka, delka: vychoziDelka });
  const stred = doPixelu(stredMapy.sirka, stredMapy.delka, z);

  const naPlatno0 = (s: number, d: number) => {
    const p = doPixelu(s, d, z);
    return { x: p.x - stred.x + sirka / 2, y: p.y - stred.y };
  };
  const body0 = prvky.map((prvek) => {
    const k = prvek.konce.map((x) => ({ ...x, ...naPlatno0(x.sirka, x.delka) }));
    const uzel = {
      x: k.reduce((s, x) => s + x.x, 0) / k.length,
      y: k.reduce((s, x) => s + x.y, 0) / k.length,
    };
    return { prvek, konce: k, uzel };
  });
  const posun = (b: BodNaPlatne) => ({ x: b.x, y: b.y + vyska / 2 });
  const body = body0.map((b) => ({
    prvek: b.prvek,
    konce: b.konce.map((k) => ({ ...k, ...posun(k) })),
    uzel: posun(b.uzel),
  }));

  // Dlaždice, které výřez překrývají.
  const levo = stred.x - sirka / 2;
  const nahore = stred.y - vyska / 2;
  const naSvete = 2 ** z;
  const dlazdice: RozlozeniMapky['dlazdice'] = [];
  for (let tx = Math.floor(levo / DLAZDICE); tx <= Math.floor((levo + sirka) / DLAZDICE); tx++) {
    for (let ty = Math.floor(nahore / DLAZDICE); ty <= Math.floor((nahore + vyska) / DLAZDICE); ty++) {
      if (tx < 0 || ty < 0 || tx >= naSvete || ty >= naSvete) continue;
      dlazdice.push({ klic: `${z}-${tx}-${ty}`, z, tx, ty, x: tx * DLAZDICE - levo, y: ty * DLAZDICE - nahore });
    }
  }

  // Start a cíl bývají tytéž dvě bóje: kreslí se jednou, popisek se spojí.
  const mapa = new Map<string, typeof body>();
  for (const b of body) {
    const klic = `${b.uzel.x.toFixed(0)},${b.uzel.y.toFixed(0)}`;
    mapa.set(klic, [...(mapa.get(klic) ?? []), b]);
  }
  const skupiny: SkupinaNaPlatne[] = [...mapa.values()].map((clenove) => {
    const serazene = [...clenove].sort((a, b) => a.prvek.poradi - b.prvek.poradi);
    return { ...serazene[0], clenove: serazene.map((c) => c.prvek) };
  });

  const vPoradi = [...body].sort((a, b) => a.prvek.poradi - b.prvek.poradi);
  const metruNaPixel = naPixelPriZ0 / 2 ** z;
  const uzly: UzelTrati[] = vPoradi.map((b) => ({
    poloha: {
      sirka: b.konce.reduce((s, k) => s + k.sirka, 0) / b.konce.length,
      delka: b.konce.reduce((s, k) => s + k.delka, 0) / b.konce.length,
    },
    bok: stranaPatri(b.prvek.typ) ? ((b.prvek.strana ?? null) as UzelTrati['bok']) : null,
    otaci: b.prvek.typ === 'OtocnaBoje',
  }));
  const tahy =
    uzly.length > 1
      ? spojniceTrati(uzly, metruNaPixel).map((tah) =>
          tah.map((p) => posun(naPlatno0(p.sirka, p.delka))),
        )
      : [];

  const metru = kulateMetry((sirka / 4) * metruNaPixel);
  const zvyraznena = cil ? posun(naPlatno0(cil.sirka, cil.delka)) : null;

  return {
    z,
    vyska,
    dlazdice,
    skupiny,
    tahy,
    meritko: { metru, pixelu: metru / metruNaPixel },
    zvyraznena,
    stred: stredMapy,
    lzePriblizit: z < Z_NEJVIC,
  };
}

/** Konec prvku, jak ho vydává správa (`PrvekDto.a` a `.b`). */
type KonecSpravy = {
  id: number;
  nazev: string;
  sirka: number;
  delka: number;
  barva?: S['BarvaBoje'];
  tvar?: S['TvarBoje'];
  znaceni?: S['DruhZnaceni'];
  zdroj?: string | null;
};

/** Prvky trati ze správy na mapku. Prvek bez serverového id dostane pořadí jako klíč. */
export function naMapuZeSpravy(
  prvky: readonly {
    id?: number;
    typ: string;
    poradi: number;
    strana?: string | null;
    smer?: S['SvetovaStrana'];
    a: KonecSpravy;
    b?: KonecSpravy | null;
  }[],
): PrvekNaMape[] {
  const konec = (k: KonecSpravy) => ({
    id: k.id,
    nazev: k.nazev,
    sirka: k.sirka,
    delka: k.delka,
    barva: k.barva ?? undefined,
    tvar: k.tvar ?? undefined,
    znaceni: k.znaceni ?? undefined,
    zMapy: k.zdroj === 'Mapa',
  });
  return prvky.map((p) => ({
    klic: p.id ?? `p${p.poradi}`,
    typ: p.typ as S['TypPrvku'],
    poradi: p.poradi,
    konce: p.b ? [konec(p.a), konec(p.b)] : [konec(p.a)],
    smer: p.smer ?? null,
    strana: (p.strana ?? null) as S['StranaPrvku'] | null,
  }));
}
