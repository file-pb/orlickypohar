/**
 * Přijetí trati rozhodčím přímo ve staviteli (Filip, 4. 12. 2026):
 * *„stavitel mu bude jezdit na lodi, bude stavět bojky a v okamžiku, kdy
 * bude dostavěno, tak by rozhodčí mohl použít toho stavitele trati ve svém
 * mobilu … prohlídnout, jak na tom jsou s tou tratí, uznat ji jako platnou
 * a rovnou přejít k startování rozjížďky."*
 *
 * Server to umí od začátku (Rozestaveno → Hotovo → Přijato, vrácení
 * s důvodem, přestavba; `TratSprava`). Tady je jen to, co obrazovka
 * z dat vyčte: ve které fázi trať je a co jí ještě chybí. Co kdo smí,
 * říká server (`smi*` v `TratDto`), ne tenhle modul.
 */
import type { TratSpravy } from '../api';

type Konec = { id: number; zdroj?: string | null };
type Prvek = { typ: string; poradi?: number; smer?: string | null; a?: Konec; b?: Konec | null };

/** Fáze z pohledu obrazovky. Vrácená trať je rozestavěná s důvodem. */
export type FazePrijeti = 'stavi' | 'vraceno' | 'ceka' | 'prijato';

export function fazePrijeti(trat: Pick<TratSpravy, 'stav' | 'duvodVraceni'>): FazePrijeti {
  if (trat.stav === 'Prijato') return 'prijato';
  if (trat.stav === 'Hotovo') return 'ceka';
  return trat.duvodVraceni ? 'vraceno' : 'stavi';
}

/**
 * <b>Zámek jízdy</b> (TR7, Filip 14. 12. 2026, varianta A — dlaždice).
 * Dokud se na trati jede rozjížďka (od vyzývacího znamení do konce), karta
 * přijetí to řekne nad tlačítky. Číslo posílá server (`zamcenoJizdou`),
 * appka čas nepočítá — řekne totéž co web i server.
 */
export function zamekJizdy(zamcenoJizdou: number | null | undefined): string | null {
  return zamcenoJizdou ? `Zamčeno, jede se ${zamcenoJizdou}. rozjížďka` : null;
}

export type Podminka = {
  ok: boolean;
  veta: string;
  pozn?: string;
  ceka?: boolean;
  /** Upozornění, ne chyba: přijmout jde i tak (TR1-5). */
  upozorneni?: boolean;
};

const SLOVY = ['', 'Jedna', 'Dvě', 'Tři', 'Čtyři'];
const SLOVA_PRVKU = ['', 'Jeden', 'Dva', 'Tři', 'Čtyři'];

/**
 * Kolik značek stojí jen na bodu z mapy (TR1-5, 14. 12. 2026). Počítá se
 * bóje, ne průjezd: po téže bóji se může jet dvakrát, ve vodě je jedna.
 */
export function znacekZMapy(prvky: readonly Prvek[]): number {
  const z = new Set<number>();
  for (const p of prvky)
    for (const k of [p.a, p.b]) if (k && k.zdroj === 'Mapa') z.add(k.id);
  return z.size;
}

/** „Tři značky jsou jen z mapy, nikdo je u vody nenapípal." */
export function vetaZMapy(n: number): string {
  const kolik = n < SLOVY.length ? SLOVY[n] : String(n);
  if (n === 1) return `${kolik} značka je jen z mapy, nikdo ji u vody nenapípal.`;
  if (n < 5) return `${kolik} značky jsou jen z mapy, nikdo je u vody nenapípal.`;
  return `${kolik} značek je jen z mapy, nikdo je u vody nenapípal.`;
}

/**
 * Kolik prvků stojí v pořadí až za cílem (Filip, 15. 12. 2026). Loď po
 * cíli nikam nejede, takže je to skoro vždycky prvek přidaný později,
 * který zapomněl někdo posunout před cíl.
 */
export function prvkuZaCilem(prvky: readonly Prvek[]): number {
  const cile = prvky.filter((p) => p.typ === 'Cil').map((p) => p.poradi ?? 0);
  if (cile.length === 0) return 0;
  const cil = Math.max(...cile);
  return prvky.filter((p) => p.typ !== 'Cil' && (p.poradi ?? 0) > cil).length;
}

export function vetaZaCilem(n: number): string {
  const kolik = n < SLOVA_PRVKU.length ? SLOVA_PRVKU[n] : String(n);
  if (n === 1) return `${kolik} prvek je v pořadí až za cílem.`;
  if (n < 5) return `${kolik} prvky jsou v pořadí až za cílem.`;
  return `${kolik} prvků je v pořadí až za cílem.`;
}

/**
 * Co trati chybí k přijetí. <b>Neblokuje</b>: hotovo jde hlásit i tak
 * a rozhodčí rozhodne sám — seznam mu jen řekne, nač se dívá. Polohu má
 * každá postavená značka vždycky (server bez ní prvek nepřijme), proto tu
 * podmínka o poloze není; místo ní fronta, která na vodě drží prvky, o
 * kterých server ještě neví.
 */
export function podminkyPrijeti(prvky: readonly Prvek[], cekaNaSignal: number): Podminka[] {
  const start = prvky.find((p) => p.typ === 'Start');
  const cil = prvky.some((p) => p.typ === 'Cil');
  const znacek = prvky.filter((p) => p.typ !== 'Start' && p.typ !== 'Cil').length;
  const ven: Podminka[] = [
    start
      ? { ok: true, veta: 'Start postavený', pozn: start.smer ? `směr ${start.smer}` : undefined }
      : { ok: false, veta: 'Start ještě není', pozn: 'Pípni oba konce startovní linie.' },
    cil
      ? { ok: true, veta: 'Cíl postavený' }
      : { ok: false, veta: 'Cíl ještě není', pozn: 'Pípni cíl, nebo ho dej na start.' },
    znacek > 0
      ? { ok: true, veta: `${znacek} ${znacek === 1 ? 'značka' : znacek < 5 ? 'značky' : 'značek'} na trati` }
      : { ok: false, veta: 'Na trati není žádná značka' },
  ];
  if (start && !start.smer)
    ven.push({ ok: false, veta: 'Start nemá směr', pozn: 'Bez směru se nepozná strana konců linie.' });
  // <b>Upozornění, ne zákaz</b> (TR1-5): pevná bóje plavební dráhy nebo
  // molo z mapy stačí. Chrání vlastní bóji, kterou nikdo nespustil.
  const zMapy = znacekZMapy(prvky);
  if (zMapy > 0)
    ven.push({
      ok: false,
      upozorneni: true,
      veta: vetaZMapy(zMapy),
    });
  const zaCilem = prvkuZaCilem(prvky);
  if (zaCilem > 0)
    ven.push({
      ok: false,
      upozorneni: true,
      veta: vetaZaCilem(zaCilem),
      pozn:
        zaCilem === 1
          ? 'Posuň ho ve „Změnit pořadí“, nebo ho odstraň.'
          : 'Posuň je ve „Změnit pořadí“, nebo je odstraň.',
    });
  if (cekaNaSignal > 0)
    ven.push({
      ok: false,
      ceka: true,
      veta: cekaNaSignal === 1 ? '1 úkon čeká na signál' : `${cekaNaSignal} úkonů čeká na signál`,
      pozn: 'Odešle se sám. Rozhodčí ho zatím nevidí.',
    });
  return ven;
}

/**
 * Nejčastější důvody vrácení jedním klepnutím. Vlastní věta zůstává jako
 * druhá možnost; na břehu s mobilem v jedné ruce se psát nechce.
 */
export const DUVODY_VRACENI = [
  'Návětrná je moc blízko',
  'Posunout start',
  'Chybí bóje',
  'Jiné pořadí',
] as const;
