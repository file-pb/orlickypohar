/**
 * Ukázkový režim: appka bez serveru.
 *
 * <b>Proč.</b> Filip, 7. 11. 2026: *„když si to bude někdo chtít
 * prohlídnout, tam mu to nechci pouštět na serveru po telefonu a musíme
 * mít nějaký demo mód."* Z možností, jak to udělat, splní tu větu
 * doopravdy jen přibalený snímek — v ukázce appka <b>na síť nesáhne
 * vůbec</b>, ani kdyby byla online.
 *
 * <b>Data se nevymýšlejí.</b> `ukazka/snimek.json` pořizuje
 * `app/scripts/ukazka.py` z mocku (`tools/fake-api.py`), tedy z týchž
 * dat, na kterých se zkouší web. Ručně psaný snímek by se tvarem rozešel
 * se schématem a poznalo by se to, až by v appce zůstalo prázdno.
 *
 * <b>Zápisy se nezahazují, mění snímek v paměti.</b> Kdyby se jen
 * spolkly, ukázka by po klepnutí na *Ohlásit rozjížďku* neudělala nic
 * a vypadala by rozbitě. Mění se jen kopie v paměti; po vypnutí režimu
 * se zahodí a soubor zůstává, jaký byl.
 *
 * <b>Ukázka začíná deset minut před startem</b> (Filip, 7. 11. 2026:
 * *„ukázka simuluje obrazovku dejme tomu 10 minut do startu regaty
 * a pak podle pokynu a užití"*). Bez toho by prohlížející zapnul režim
 * a našel klidnou obrazovku — ve snímku jsou všechny regaty odjeté
 * a každá rozjížďka dokončená, takže odpočet, hlas ani cíl by si
 * nezkusil.
 *
 * <b>Deset, ne pět, a je v tom rozdíl.</b> Procedura trvá pět minut,
 * takže v desáté minutě ještě neběží: panel nabízí *Spustit startovní
 * proceduru* a prohlížející si pustí celou věc od začátku, i s hlasem
 * a klaksonem. Kdyby se otevřel uprostřed odpočtu, o tu půlku by přišel.
 *
 * <b>Režim se nepamatuje mezi spuštěními.</b> Zapnout ho jde jen klepnutím
 * v nabídce; po zabití appky je zase pryč. Je to pojistka proti tomu
 * nejhoršímu, co tahle věc umí — aby někdo u vody startoval rozjížďku
 * v ukázce a čekal, že se to stalo.
 *
 * Pravidla jsou oddělená od vykreslování a mají testy bez telefonu
 * (`app/testy/ukazka.test.ts`).
 */

import snimek from '../ukazka/snimek.json';
import type { components } from './schema';
import { LHUTA_VRACENI_MS, denVPraze, pulnocPoVPraze } from './konec-dne';

type S = components['schemas'];

/** Co z odpovědi appka potřebuje. `Response` tomu vyhovuje tvarem. */
export type OdpovedSite = {
  status: number;
  ok: boolean;
  json: () => Promise<unknown>;
  /** Některá volání čtou tělo jako text (chybová hláška od serveru). */
  text: () => Promise<string>;
};

/** Snímek rozbalený do paměti; `null`, dokud režim neběží. */
let stav: Record<string, unknown> | null = null;

export function ukazkaBezi(): boolean {
  return stav !== null;
}

/**
 * Kolik minut do startu ukázka nachystá. Dvojnásobek procedury, aby se
 * dala spustit celá, ne jen dokoukat.
 */
export const DO_STARTU_MIN = 10;

/**
 * Nachystá rozjížďku, která startuje za deset minut.
 *
 * <b>Scéna se staví při zapnutí, ne ve snímku.</b> Čas ve snímku je
 * absolutní a za týden by zestaral; `teď + 10 minut` platí vždycky.
 *
 * <b>Přidává se nová, ne přepisuje stará.</b> Odjeté rozjížďky v ukázce
 * zůstávají, protože jsou to ty „různé stavy" — dokončená s výsledky
 * vedle čerstvé, která se teprve rozbíhá.
 *
 * Regata se bere ta, které ukázkový účet velí; `kdeVeli` na ni otevře
 * start a cíl, takže je to táž, ke které se prohlížející doklepe.
 */
/**
 * <b>Posune start blíž</b> — zkratka, aby se simulace dala ladit
 * rychleji (Filip, 7. 11. 2026: *„je to jenom abychom mohli pouštět
 * simulaci a ladit ji rychleji"*).
 *
 * Mění se čas startu, ne odpočet: tím projde celá partitura stejně jako
 * u vody, jen se vynechá čekání. Kdyby se přetáčel odpočet, byl by to
 * druhý zdroj pravdy o tom, kolik zbývá.
 *
 * <b>Jen v ukázce.</b> Mimo ni funkce nic neudělá — `stav` je `null`.
 */
export function posunStartUkazky(oS: number): void {
  if (!stav || oS <= 0) return;

  const driv = (kdy: string) => new Date(Date.parse(kdy) - oS * 1000).toISOString();

  for (const telo of Object.values(stav)) {
    const z = telo as S['ZavodDetailDto'] | undefined;
    if (!z || !Array.isArray(z.rozjizdky)) continue;
    for (const r of z.rozjizdky) {
      if (!r.startV || r.stav === 'Dokoncena' || r.stav === 'Zrusena') continue;
      r.startV = driv(r.startV);
    }
  }

  // <b>Pohled posádky má vlastní kopii času</b>, protože `/lod/dnes` se
  // skládá při zapnutí ukázky a `rozjizdky` v sobě nemá — smyčka výš ho
  // tedy mine. Dokud přeskok uměl jen rozhodčí, nevadilo to; od 7. 11.
  // 2026 ho umí i posádka a bez tohohle by si obrazovky odporovaly:
  // rozhodčí by odpočítával k posunutému startu a posádka by nad týmž
  // startem četla ten původní.
  const dnes = stav['/lod/dnes'] as
    | { startV?: string | null; nahravatOd?: string | null }
    | undefined;
  if (dnes?.startV) {
    dnes.startV = driv(dnes.startV);
    // T−20 se veze s ním: je to odvozená hodnota, ne druhý údaj.
    if (dnes.nahravatOd) dnes.nahravatOd = driv(dnes.nahravatOd);
  }
}

/**
 * <b>Pohled posádky do ukázky.</b> `/lod/dnes` nemá ve snímku co hledat —
 * snímek se bere z mocku pod přihlášením, kdežto tahle cesta jde klíčem.
 * Skládá se proto z téhož, co ukázka už má: z velené regaty a její
 * nachystané rozjížďky.
 *
 * <b>Loď je vymyšlená, a je to vidět.</b> Ukázkový účet žádnou nemá —
 * tvářit se, že ano, by znamenalo tvrdit o datech něco, co v nich není.
 */
function nachystejZavodnika(data: Record<string, unknown>): void {
  const ja = data['/ja'] as S['JaDto'] | undefined;
  const kde = (ja?.opravneni ?? []).find((o) => o.zavod);
  if (!kde?.zavod) return;

  const z = data[`/serie/${kde.serie}/zavody/${kde.zavod}`] as S['ZavodDetailDto'] | undefined;
  if (!z) return;

  const r = z.rozjizdky.find((x) => x.stav === 'Planovana' || x.stav === 'Probiha');

  data['/lod/dnes'] = {
    serie: kde.serie,
    zavod: kde.zavod,
    zavodNazev: z.nazev,
    lod: z.lode?.[0]?.lod ?? 'JOY',
    kategorie: z.lode?.[0]?.kategorie ?? null,
    // Plachetní číslo a telefony na lodi (zbytek R34). Ukázka je musí
    // nést, jinak by karta „Telefony na lodi" v ní nikdy nebyla vidět —
    // a právě ta je na té obrazovce nová.
    cisloPlachty: 'CZE 142',
    posadka: [
      {
        jmeno: 'Svoboda',
        ja: true,
        baterieProcent: 78,
        ozvalSeV: new Date(Date.now() - 8_000).toISOString(),
        vysila: true,
        role: 'Kormidelnik',
      },
      {
        jmeno: 'Nováková',
        ja: false,
        baterieProcent: 41,
        ozvalSeV: new Date(Date.now() - 3 * 60_000).toISOString(),
        vysila: true,
      },
      // Třetí se nehlásí — na břehu je to ta řádka, kvůli které karta
      // existuje. S třemi vysílajícími by ukázka tvrdila, že se nic
      // zajímavého stát nemůže.
      {
        jmeno: 'Dvořák',
        ja: false,
        baterieProcent: null,
        ozvalSeV: new Date(Date.now() - 12 * 60_000).toISOString(),
        vysila: false,
      },
    ],
    rozjizdka: r?.cislo ?? null,
    stavRozjizdky: r?.stav ?? null,
    startV: r?.startV ?? null,
    // Orientační čas jako na serveru: jen do startu.
    orientacniStartV: r?.stav === 'Planovana' && !r.startV ? (r.orientacniStartV ?? null) : null,
    // T−20 proti času startu, jak ho počítá server (`Klice.Hlaseni`).
    nahravatOd: r?.startV
      ? new Date(Date.parse(r.startV) - 20 * 60_000).toISOString()
      : null,
    // <b>Ukázka musí obrazovku ukázat celou.</b> S prázdným `stavLodi`
    // a `pokyny` zbyl na obrazovce pruh a jméno lodi, a nebylo z čeho
    // poznat, k čemu je (Filip, 7. 11. 2026: *„nerozumím téhle
    // obrazovce"*). Dva záznamy stačí: pokyn komise a to, co o lodi
    // zapsal rozhodčí.
    stavLodi: {
      veta: 'Trest 720° — odkružit, pak jet dál',
      kdy: new Date(Date.now() - 4 * 60_000).toISOString(),
    },
    // <b>Pokyn musí být ten, který server opravdu vydává.</b> Do 8. 11.
    // 2026 tu stál druh `Odlozeni` s větou *„nový čas dostanete
    // megafonem"* — obojí vymyšlené: `PokynyAsync` zná jen změnu úseku
    // a chybějící značku, a věty k nim píše sama. Ukázka tím posádce
    // slibovala hlášení, o kterém appka nic neví, a `vlajkaPokynu` na
    // ten druh neměla písmeno, takže pokyn visel bez vlajky.
    // Od R41 (12. 12. 2026) server vydává i pokyn komise — s větou
    // rozhodčího, vlajkou jen někdy a rozsahem „celý den".
    pokyny: [
      {
        druh: 'Pokyn',
        veta: 'Zákaz spinakrů',
        vyhlasenoV: new Date(Date.now() - 40 * 60_000).toISOString(),
        vlajka: null,
        naCelyDen: true,
      },
      {
        druh: 'ZmenaUseku',
        veta: 'Změna následujícího úseku dráhy',
        vyhlasenoV: new Date(Date.now() - 9 * 60_000).toISOString(),
        vlajka: 'C',
        naCelyDen: false,
      },
    ],
  };
}

function nachystejStart(data: Record<string, unknown>): void {
  const ja = data['/ja'] as S['JaDto'] | undefined;
  const kde = (ja?.opravneni ?? []).find((o) => o.zavod);
  if (!kde?.zavod) return;

  const z = data[`/serie/${kde.serie}/zavody/${kde.zavod}`] as S['ZavodDetailDto'] | undefined;
  if (!z) return;

  const cislo = Math.max(0, ...z.rozjizdky.map((r) => r.cislo)) + 1;
  z.rozjizdky.push({
    cislo,
    startV: new Date(Date.now() + DO_STARTU_MIN * 60_000).toISOString(),
    stav: 'Planovana',
    doSerie: true,
    vysledky: [],
  } as S['RozjizdkaDto']);

  // <b>Posunout rozjížďku nestačí, musí se posunout i regata.</b> Ve
  // snímku jsou všechny odjeté, takže v kalendáři ročníku by u téhle
  // stál štítek *odjeto* a datum ze září — a nikdo by dovnitř nešel
  // hledat odpočet, který se tam za chvíli rozběhne. Nalezeno zkouškou
  // v simulátoru 7. 11. 2026.
  // Pražský den, ne UTC: appka den regaty počítá v Praze, a po půlnoci by
  // jinak „Jedeme do přístavu“ v ukázce chybělo (kontrola 29. 11. 2026).
  const dnes = denVPraze(Date.now());
  z.stav = 'Vypsany';
  z.datum = dnes;
  z.datumKonce = null;

  // Kalendář ročníku má vlastní kopii téhož; kdyby se změnila jen jedna,
  // obrazovky by si odporovaly.
  const serie = data[`/serie/${kde.serie}`] as S['SerieDetailDto'] | undefined;
  const vKalendari = serie?.zavody?.find((x) => x.slug === kde.zavod);
  if (vKalendari) {
    vKalendari.stav = 'Vypsany';
    vKalendari.datum = dnes;
    vKalendari.datumKonce = null;
  }
}

/**
 * <b>Tresty v ukázce.</b> Snažit se je vecpat do snímů nedává smysl —
 * sníměk je odečtený stav webu a tresty vznikají až za jízdy. Drží se
 * proto zvlášť a žijí jen po dobu ukázky.
 *
 * <b>Dva předem uložené</b>, aby bylo co odkliknout hned po zapnutí:
 * jinak je pruh prázdný a nepozná se, že existuje.
 */
type TrestUkazky = {
  id: number;
  ucastId: number;
  lod: string;
  druh: 'Otacka360' | 'Otacka720';
  otacek: number;
  ulozenoV: string;
  vykonanoV: string | null;
  vzatoZpetV?: string | null;
  klic?: string | null;
};

let tresty: { cislo: number; trest: TrestUkazky }[] = [];

/**
 * Které rozjížďky vyřadil konec regaty v ukázce — kvůli vrácení. Server si
 * to pamatuje u regaty (`KonecDneVyrazene`), ukázka tady.
 */
let vyrazeneKoncem: number[] = [];
let dalsiTrestId = 1;

/** Předčasné starty v ukázce (Z5): úkony s časem, jako na serveru. */
let predcasne: { cislo: number; ukon: S['UkonPredcasnehoStartuDto'] }[] = [];
let dalsiOcsId = 1;

/**
 * Návrhy pomocníka ze startu (ST10). Ukázka drží jejich tvar ze serveru
 * a stav (shoda, vzato) odvozuje z předčasných startů a trestů jako on.
 */
let navrhyStartu: { cislo: number; navrh: S['NavrhStartuDto']; nevzato: boolean }[] = [];

/**
 * <b>Ukázka jako pomocník</b> — jen pro zkoušky fronty: OCS, přes čáru,
 * tresty a rozhodnutí o návrzích vrací 403, jako server pomocníkovi.
 */
let jakoPomocnik = false;

/** Praporek v ukázce: Honza ho zvedne, jakmile na vodě zbývají tři lodě. */
let praporekUkazky: { cislo: number; navrzenoV: string; zatimNe: boolean } | null = null;

function ukonceniUkazky(cesta: string, cislo: number): S['UkonceniDto'] {
  const r = regata(cesta)?.rozjizdky.find((x) => x.cislo === cislo);
  const hotovo = r?.vysledky?.length ?? 0;
  if (praporekUkazky?.cislo !== cislo) praporekUkazky = null;
  if (!praporekUkazky && hotovo > 0 && listina(regata(cesta)!).length - hotovo <= 3)
    praporekUkazky = { cislo, navrzenoV: new Date().toISOString(), zatimNe: false };
  return {
    smiUkoncit: true,
    rozhoduje: 'Ty',
    rozhodujesTy: true,
    navrh: praporekUkazky && {
      kdo: 'Honza Linhart',
      navrzenoV: praporekUkazky.navrzenoV,
      muj: false,
      zatimNe: praporekUkazky.zatimNe ? 'Ty' : null,
    },
  };
}

export function ukazkaJakoPomocnik(zap: boolean): void {
  jakoPomocnik = zap;
}

/** Co komise vyhlásila: pokyn lodím, změna úseku, chybějící značka. */
let vyhlaseno: { cislo: number; ukon: S['UkonDto'] }[] = [];
let dalsiUkonId = 1;

/** Postavené prvky podle klíče z fronty — druhé odeslání vrátí týž. */
const postavene = new Map<string, Record<string, unknown>>();

function nachystejTresty(data: Record<string, unknown>): void {
  postavene.clear();
  presunute.clear();
  vyhlaseno = [];
  dalsiUkonId = 1;
  tresty = [];
  dalsiTrestId = 1;
  predcasne = [];
  dalsiOcsId = 1;
  navrhyStartu = [];
  praporekUkazky = null;
  jakoPomocnik = false;

  const ja = data['/ja'] as S['JaDto'] | undefined;
  const kde = (ja?.opravneni ?? []).find((o) => o.zavod);
  if (!kde?.zavod) return;
  const z = data[`/serie/${kde.serie}/zavody/${kde.zavod}`] as S['ZavodDetailDto'] | undefined;
  if (!z) return;

  const r = z.rozjizdky.find((x) => x.stav === 'Planovana' || x.stav === 'Probiha');
  if (!r) return;

  const lode = listina(z);
  const zalozen = (i: number, druh: 'Otacka360' | 'Otacka720', predS: number) => {
    const l = lode[i];
    if (!l) return;
    tresty.push({
      cislo: r.cislo,
      trest: {
        id: dalsiTrestId++,
        ucastId: l.prihlaskaId,
        lod: l.lod,
        druh,
        otacek: druh === 'Otacka360' ? 1 : 2,
        ulozenoV: new Date(Date.now() - predS * 1000).toISOString(),
        vykonanoV: null,
      },
    });
  };
  zalozen(1, 'Otacka720', 84);
  zalozen(3, 'Otacka360', 12);
}

export function zapniUkazku(): void {
  // Pokaždé čerstvá kopie: druhá ukázka nemá začínat tam, kde skončila
  // ta první.
  stav = JSON.parse(JSON.stringify(snimek)) as Record<string, unknown>;
  vyrazeneKoncem = [];
  nachystejStart(stav);
  nachystejZavodnika(stav);
  nachystejTresty(stav);
  protestyUkazky = [];
}

export function vypniUkazku(): void {
  stav = null;
}

/**
 * Kam ukázku otevřít, aby bylo co číst.
 *
 * Ukázka stojí na jedné identitě: `Organizator` jednoho závodu (dnes
 * `2026-nanecisto` / `izolepa`). Obrazovka toho závodu je to, co ukázka
 * vlastně ukazuje — start, cíl a trať tak, jak je vidí rozhodčí. Cesta se
 * proto **odvozuje ze snímku**, ne zapisuje natvrdo: až se snímek pořídí
 * znovu nad jiným závodem, povede odkaz s ním.
 *
 * Vrací rozebrané slugy, ne hotovou cestu: expo-router má typované cesty
 * a dynamickou adresu skládá z `pathname` a `params`, takže řetězec by
 * stejně musel volající rozebrat zpátky.
 *
 * `null` znamená, že ve snímku žádné oprávnění k závodu není — pak nemá
 * kam vést a volající zůstane, kde je.
 */
export function kamVUkazce(): { serie: string; zavod: string } | null {
  const ja = stav?.['/ja'] as S['JaDto'] | undefined;
  const kde = (ja?.opravneni ?? []).find((o) => o.zavod);
  return kde?.zavod && kde.serie ? { serie: kde.serie, zavod: kde.zavod } : null;
}

// <b>Tělo se vydává jako kopie</b>, jako by přišlo ze sítě (10. 12. 2026).
// Dokud ukázka vracela přímo svůj stav, dostala obrazovka po smazání prvku
// totéž pole, jen zkrácené — `useMemo` nad ním se nepřepočítalo a mapka
// trati dál kreslila smazanou bránu, zatímco seznam už ji neměl.
const odpoved = (status: number, telo: unknown = null): OdpovedSite => ({
  status,
  ok: status >= 200 && status < 300,
  json: () => Promise.resolve(telo === null ? null : JSON.parse(JSON.stringify(telo))),
  text: () => Promise.resolve(telo === null ? '' : JSON.stringify(telo)),
});

/**
 * Konec dne v ukázce — POST ho dá, DELETE vezme zpět. Promítá se do
 * detailu regaty i do `/lod/dnes`, protože obrazovku posádky ukázka skládá
 * zvlášť (tatáž past jako u zrušení rozjížďky).
 */
function konecDneUkazky(
  z: S['ZavodDetailDto'],
  metoda: string,
  telo: Record<string, unknown>,
): OdpovedSite {
  const dnes = stav?.['/lod/dnes'] as
    | {
        konecDne?: S['KonecDneVerejnyDto'] | null;
        rozjizdka?: number | null;
        stavRozjizdky?: string | null;
        startV?: string | null;
      }
    | undefined;

  if (metoda === 'DELETE') {
    if (!z.konecDne) return odpoved(200, { vraceno: false, veta: 'Konec dne neplatí, není co vracet.' });
    for (const r of z.rozjizdky)
      if (vyrazeneKoncem.includes(r.cislo) && r.stav === 'Zrusena') r.stav = 'Planovana';
    if (dnes && dnes.rozjizdka !== null && dnes.rozjizdka !== undefined && vyrazeneKoncem.includes(dnes.rozjizdka))
      dnes.stavRozjizdky = 'Planovana';
    vyrazeneKoncem = [];
    z.konecDne = null;
    if (dnes) dnes.konecDne = null;
    return odpoved(200, { vraceno: true, veta: 'Konec dne je vzatý zpět. Pojede se dál.' });
  }

  const ted = Date.now();
  if (z.konecDne) {
    return odpoved(200, {
      konec: z.konecDne, odlozene: [], vyrazene: [], zbylo: [], oknoDo: null, stav: z.stav,
      veta: z.konecDne.regataKonci ? 'Regata skončila.' : 'Pro dnešek konec.',
    });
  }

  const delkaMs = (z.delkaProceduryMin ?? 5) * 60_000;
  for (const r of z.rozjizdky) {
    const start = r.startV ? Date.parse(r.startV) : null;
    if (r.stav === 'Probiha' || (r.stav === 'Planovana' && start !== null && start <= ted && ted - start <= 15 * 60_000))
      return odpoved(400, {
        error: `Rozjížďka ${r.cislo} podle appky pořád jede. Je-li dojetá, zastav v cíli časomíru — dojezdy z papíru se dopíšou. Zrušit ji jde jen z důvodu podle ZPJ 32.1.`,
      });
    if (r.stav === 'Planovana' && r.opakovacOd)
      return odpoved(400, { error: `U rozjížďky ${r.cislo} visí první opakovač. Nejdřív ho svěs, nebo rozjížďku zruš.` });
    if (r.stav === 'Planovana' && start !== null && start > ted && start - delkaMs <= ted)
      return odpoved(400, { error: `Rozjížďce ${r.cislo} běží startovní procedura. Nejdřív start odlož, nebo rozjížďku zruš.` });
  }

  // Ukázka je jednodenní (`nachystejStart` nuluje datum konce), takže
  // konec dne v ní končí i regatu — stejně jako by to rozhodl server.
  const regataKonci = telo.regataKonci === true || !z.datumKonce;
  const odlozene: number[] = [];
  const vyrazene: number[] = [];
  for (const r of z.rozjizdky) {
    if (r.stav !== 'Planovana' || r.opakovacOd) continue;
    if (r.startV && Date.parse(r.startV) <= ted) continue; // nepotvrzený start: nesahá se
    if (r.vysledky.length > 0) continue; // přepis papíru
    if (regataKonci) {
      r.stav = 'Zrusena';
      vyrazene.push(r.cislo);
    } else {
      r.startV = null;
      odlozene.push(r.cislo);
    }
  }

  const konec: S['KonecDneVerejnyDto'] = {
    v: new Date(ted).toISOString(),
    duvod: (telo.duvod ?? null) as S['KonecDneVerejnyDto']['duvod'],
    regataKonci,
    platiDo: regataKonci ? null : new Date(pulnocPoVPraze(ted)).toISOString(),
    vratitDo: new Date(ted + LHUTA_VRACENI_MS).toISOString(),
  };
  z.konecDne = konec;
  vyrazeneKoncem = vyrazene;
  if (dnes) {
    dnes.konecDne = konec;
    if (dnes.rozjizdka !== null && dnes.rozjizdka !== undefined) {
      if (vyrazene.includes(dnes.rozjizdka)) dnes.stavRozjizdky = 'Zrusena';
      if (odlozene.includes(dnes.rozjizdka)) dnes.startV = null;
    }
  }

  const veta = [
    regataKonci ? 'Regata skončila.' : 'Pro dnešek konec.',
    ...odlozene.map((c) => `Rozjížďka ${c} je odložená, pojede se pod svým číslem další závodní den.`),
    ...vyrazene.map((c) => `Rozjížďka ${c} se nejela.`),
  ].join(' ');
  return odpoved(200, { konec, odlozene, vyrazene, zbylo: [], oknoDo: null, stav: z.stav, veta });
}

/** Cesta bez dotazu — snímek je klíčovaný cestou, ne celou adresou. */
const bezDotazu = (cesta: string) => cesta.split('?')[0];

/**
 * Regata, do které cesta míří. Zápisy chodí přes správu
 * (`/sprava/serie/{s}/vysledky/{z}/…`), ale měnit se musí to, co appka
 * čte veřejně — jinak by se obrazovka po uložení překreslila do starého.
 *
 * <b>I `zastavky`, ne jen `vysledky`.</b> Tresty za jízdy mají vlastní
 * větev správy (`/zastavky/…/tresty`) a tahle funkce ji dřív nepoznala,
 * takže si zápis trestu hledal regatu po svém — prvním klíčem, který
 * ve snímku vypadal jako regata. To je *24hodinovka*, ne ta otevřená,
 * a loď se v její listině nenašla, takže trest přistál v pruhu jako
 * holé „Loď" (Filip, 8. 11. 2026).
 */
function regata(cesta: string): S['ZavodDetailDto'] | null {
  const m = /^\/sprava\/serie\/([^/]+)\/(?:vysledky|zastavky)\/([^/]+)\//.exec(cesta);
  if (!m || !stav) return null;
  return (stav[`/serie/${m[1]}/zavody/${m[2]}`] as S['ZavodDetailDto'] | undefined) ?? null;
}

/**
 * Lodě na startovní listině, očíslované — snímek `prihlaskaId` nenese.
 *
 * <b>Zapsané kódy a pořadí se přibalí</b>, je-li rozjížďka po ruce.
 * Do 8. 11. 2026 tady stálo `kod: null` natvrdo, takže i uložený
 * předčasný start se při dalším čtení ztratil a zápis vypadal, jako by
 * se nic nestalo (Filip: *„dám OCS, vyberu loď, a neobjeví se"*).
 */
function listina(z: S['ZavodDetailDto'], cislo?: number): S['ZapisLodDto'][] {
  const r = cislo === undefined ? undefined : z.rozjizdky.find((x) => x.cislo === cislo);
  return z.lode
    .filter((l) => !l.vyloucena && l.potvrzena !== false)
    .map((l, i) => {
      const v = r?.vysledky.find((x) => x.lod === l.lod);
      return {
        prihlaskaId: i + 1,
        lod: l.lod,
        cisloPlachty: null,
        kategorie: l.kategorie,
        poradiVCili: v?.poradiVCili ?? null,
        kod: v?.kod ?? null,
        casSekundy: v?.casSekundy ?? null,
        naRegate: true,
      };
    });
}

/** Rozepsaný zápis cílové obrazovky, složený z veřejného detailu. */
function zapis(z: S['ZavodDetailDto'], cislo: number): unknown {
  const r = z.rozjizdky.find((x) => x.cislo === cislo);
  return {
    serie: '',
    serieNazev: '',
    zavod: z.slug,
    zavodNazev: z.nazev,
    stavZavodu: z.stav,
    cislo,
    stavVysledku: 'Koncept',
    duvodRevize: null,
    smiZapisovat: true,
    procNelze: null,
    lode: listina(z, cislo),
    startV: r?.startV ?? null,
    doSerie: r?.doSerie ?? true,
    smiPapir: false,
    revize: 1,
  };
}

/**
 * Odpověď ukázky. Čtení bere ze snímku, zápis ho mění.
 *
 * <b>Neznámá cesta vrací 404, ne prázdno.</b> Appka 404 umí (nepublikovaný
 * ročník se chová, jako by nebyl) a prázdná obrazovka je čitelnější než
 * vymyšlená odpověď, která by v ukázce tvrdila něco, co v ní není.
 */
let klonyUkazky: { tratId: number; rozjizdka: number | null; stav: string }[] = [
  { tratId: 9004, rozjizdka: 4, stav: 'Hotovo' },
  { tratId: 9005, rozjizdka: 5, stav: 'Hotovo' },
];
/** Přesunutá bóje → nová, jako řetěz nahrazení na serveru. */
const presunute = new Map<number, number>();

/**
 * Protesty v ukázce: první rozjížďka je dojetá před čtvrthodinou, takže
 * lhůta běží. Lodě jsou z detailu regaty, podání drží paměť, dokud ukázka
 * běží. Pravidla (lhůta, stažení do rozhodnutí) jsou v API, tady jen tvar.
 */
let protestyUkazky: S['PodaniProtestuDto'][] = [];
const dojetoUkazky = Date.now() - 15 * 60_000;

function protestUkazky(
  serie: string,
  zavod: string,
  metoda: string,
  telo: Record<string, unknown>,
  id: number | null,
): OdpovedSite {
  const z = stav?.[`/serie/${serie}/zavody/${zavod}`] as S['ZavodDetailDto'] | undefined;
  if (!z) return odpoved(404);
  const lode = (z.lode ?? []).map((l, i) => ({ prihlaskaId: i + 1, lod: l.lod, cisloPlachty: l.cisloPlachty ?? null }));
  const [moje, ...ostatni] = lode;
  if (!moje) return odpoved(404);

  if (metoda === 'POST') {
    const proti = (telo.proti as number[]) ?? [];
    const p: S['PodaniProtestuDto'] = {
      id: protestyUkazky.length + 1,
      rozjizdka: Number(telo.rozjizdka),
      protestujici: moje,
      proti: ostatni.filter((l) => proti.includes(l.prihlaskaId)),
      popis: (telo.popis as string | null) ?? null,
      podanoV: new Date().toISOString(),
      stazenoV: null,
      rozhodnuto: false,
      zadaZprosteni: false,
    };
    protestyUkazky.push(p);
    return odpoved(201, p);
  }
  if (metoda === 'DELETE') {
    const p = protestyUkazky.find((x) => x.id === id);
    if (!p) return odpoved(404);
    p.stazenoV = new Date().toISOString();
    return odpoved(200, p);
  }
  const dto: S['ProtestyLodiDto'] = {
    serie,
    zavod,
    lod: moje,
    rozjizdky: [
      {
        cislo: 1,
        lhutaDo: new Date(dojetoUkazky + 2 * 3600_000).toISOString(),
        lzePodat: true,
        procNe: null,
        lode: ostatni,
      },
    ],
    podane: protestyUkazky,
    protestyZapnute: true,
    // Protest proti mé lodi, aby šel předvést i druhý pohled karty.
    protiMne: ostatni[0]
      ? [
          {
            id: 900,
            rozjizdka: 1,
            protestujici: ostatni[0],
            proti: [moje],
            popis: 'ZPJ 18 u návětrné značky',
            podanoV: new Date(dojetoUkazky + 5 * 60_000).toISOString(),
            stazenoV: null,
            rozhodnuto: false,
            zadaZprosteni: false,
          },
        ]
      : [],
  };
  return odpoved(200, dto);
}

export function ukazkaOdpovez(cesta: string, init?: { method?: string; body?: string }): Promise<OdpovedSite> {
  if (!stav) return Promise.resolve(odpoved(503));

  const c = bezDotazu(cesta);
  const metoda = (init?.method ?? 'GET').toUpperCase();
  const telo = init?.body ? (JSON.parse(init.body) as Record<string, unknown>) : {};

  // Klíč k lodi ani registrace zařízení v ukázce nedávají smysl: prohlíží
  // si ji pořadatel bez vlastní lodi a upozornění by chodila z ukázky.
  // Odpovídá se jako bez klíče, ne chybou — appka ten stav umí.
  if (c.startsWith('/klice/') || c === '/zarizeni') return Promise.resolve(odpoved(401));

  // <b>Protest posádky</b> (11. 12. 2026). Jde klíčem, takže ve snímku
  // není; ukázka si ho skládá sama, aby karta „Protest" byla vidět.
  const mprot = /^\/lod\/zavody\/([^/]+)\/([^/]+)\/protesty(?:\/(\d+))?$/.exec(c);
  if (mprot)
    return Promise.resolve(protestUkazky(mprot[1], mprot[2], metoda, telo, mprot[3] ? Number(mprot[3]) : null));

  // <b>Vydané balíčky ukázka nezná</b> — jede z přibalených dat, ne
  // z obchodu. Prázdný seznam je tatáž odpověď, jakou dá server před prvním
  // zápisem z CI; čtyřistačtyřka by v Účtu napsala, že se to „nedá zjistit".
  if (c.startsWith('/appka/vydani/')) return Promise.resolve(odpoved(200, []));

  // <b>Dojezdy z trasování ukázka nemá</b> a je to pravda, ne mezera: ve
  // snímku nevysílá polohu žádná loď. Vrací se proto tatáž věta, jakou by
  // poslal server (`CilZTrasovaniDto.procNe`) — prázdný stav cílové
  // obrazovky tím řekne, proč nic nenavrhuje, místo aby mlčel. Dokud se
  // tahle cesta odbývala čtyřistačtyřkou, nešlo to v ukázce vidět vůbec.
  const mc = /\/rozjizdky\/(\d+)\/(cil-z-trasovani|navrh-ukonceni)$/.exec(c);
  if (mc) {
    const cislo = Number(mc[1]);
    if (telo.ukon === 'JesteNe' && praporekUkazky) praporekUkazky.zatimNe = true;
    const ukonceni = ukonceniUkazky(c, cislo);
    return Promise.resolve(
      odpoved(200, mc[2] === 'navrh-ukonceni' ? ukonceni : {
        procNe: 'Z lodí téhle regaty teď nikdo nevysílá polohu.', prujezdy: [], blizi: [], ukonceni,
      }),
    );
  }

  // <b>Návrhy pomocníka ze startu</b> (ST10). Převzetí jde touž cestou jako
  // velitelovo klepnutí, tady opakovaným voláním ukázky.
  const mn = /^(.*\/rozjizdky\/(\d+))\/navrhy-startu(?:\/(prevzit|nechat))?$/.exec(c);
  if (mn) {
    const cislo = Number(mn[2]);
    const seznam = (): S['NavrhStartuDto'][] =>
      navrhyStartu
        .filter((x) => x.cislo === cislo)
        .map(({ navrh: n, nevzato }) => {
          const kandidati =
            n.co === 'PresCaru'
              ? predcasne
                  .filter((x) => x.cislo === cislo && !x.ukon.vzatoZpetV && x.ukon.prihlaskaId === n.prihlaskaId
                    && (x.ukon.druh === 'PresCaru' || x.ukon.druh === 'Ocs'))
                  .map((x) => ({ kdyV: x.ukon.kdyV, klic: x.ukon.klic ?? null }))
              : tresty
                  .filter((x) => x.cislo === cislo && !x.trest.vzatoZpetV && x.trest.ucastId === n.prihlaskaId
                    && x.trest.druh === 'Otacka360')
                  .map((x) => ({ kdyV: x.trest.ulozenoV, klic: x.trest.klic ?? null }));
          const prevzaty = kandidati.find((k) => k.klic === n.klic);
          const shoda = kandidati[0];
          return {
            ...n,
            muj: jakoPomocnik,
            stav: prevzaty ? 'Prevzato' : shoda ? 'Shoda' : nevzato ? 'Nevzato' : 'Ceka',
            velitelKdyV: (prevzaty ?? shoda)?.kdyV ?? null,
          };
        });
    if (metoda === 'GET') return Promise.resolve(odpoved(200, seznam()));
    if (metoda === 'POST' && !mn[3]) {
      const klic = telo.klic as string;
      if (!navrhyStartu.some((x) => x.navrh.klic === klic)) {
        const zz = regata(c);
        const prihlaska = Number(telo.prihlaska ?? 0);
        const l = zz ? listina(zz).find((x) => x.prihlaskaId === prihlaska) : undefined;
        navrhyStartu.push({
          cislo,
          nevzato: false,
          navrh: {
            klic, autorId: 'pomocnik', kdo: 'Honza', muj: false, prihlaskaId: prihlaska,
            lod: l?.lod ?? 'Lo\u010f', co: (telo.co as S['CoNaStartu']) ?? 'PresCaru',
            prvek: (telo.prvek as string | null) ?? null,
            kdyV: (telo.kdyV as string) ?? new Date().toISOString(), stav: 'Ceka', velitelKdyV: null,
          },
        });
      }
      return Promise.resolve(odpoved(200, seznam().find((n) => n.klic === klic)));
    }
    if (metoda === 'POST') {
      if (jakoPomocnik) return Promise.resolve(odpoved(403));
      const klice = (telo.klice as string[]) ?? [];
      return (async () => {
        for (const x of navrhyStartu.filter((y) => klice.includes(y.navrh.klic))) {
          if (mn[3] === 'nechat') {
            x.nevzato = true;
            continue;
          }
          const n = x.navrh;
          const zz = regata(c);
          const planovana = zz?.rozjizdky.find((r) => r.cislo === cislo)?.stav === 'Planovana';
          const zakladna = mn[1].replace('/vysledky/', '/zastavky/');
          await ukazkaOdpovez(
            n.co === 'PresCaru' ? `${zakladna}/predcasne-starty` : `${zakladna}/tresty`,
            {
              method: 'POST',
              body: JSON.stringify(
                n.co === 'PresCaru'
                  ? { prihlaska: n.prihlaskaId, druh: planovana ? 'PresCaru' : 'Ocs', kdyV: n.kdyV, klic: n.klic }
                  : { prihlaska: n.prihlaskaId, druh: 'Otacka360', ulozenoV: n.kdyV, klic: n.klic },
              ),
            },
          );
        }
        return odpoved(200, seznam());
      })();
    }
  }

  // Pomocníkovi server OCS ani trest nezapíše (ST10).
  if (jakoPomocnik && metoda === 'POST' && /\/rozjizdky\/\d+\/(predcasne-starty|tresty)/.test(c))
    return Promise.resolve(odpoved(403));

  // Tresty za jízdy mají vlastní cestu (`/zastavky/…`, ne `/vysledky/…`)
  // a vlastní úložiště, takže se obslouí dřív než sníměk.
  const mt = /\/rozjizdky\/(\d+)\/tresty(?:\/(\d+)\/vykonan(\/zpet)?|\/(\d+)(\/zpet)?)?$/.exec(c);
  if (mt) {
    const cislo = Number(mt[1]);
    const moje = () => tresty.filter((x) => x.cislo === cislo).map((x) => x.trest);

    if (metoda === 'GET') return Promise.resolve(odpoved(200, moje()));

    // Vykonání a jeho Vrátit (6. 12. 2026) — čas klepnutí z fronty.
    if (mt[2]) {
      const t = tresty.find((x) => x.trest.id === Number(mt[2]));
      if (t && mt[3]) t.trest.vykonanoV = null;
      else if (t && !t.trest.vykonanoV)
        t.trest.vykonanoV = (telo.vykonanoV as string) ?? new Date().toISOString();
      return Promise.resolve(odpoved(204));
    }

    // <b>Vzetí zpět je záznam, ne smazání</b> (Z5) — i v ukázce: trest
    // zůstane v seznamu s časem a pruh ho skryje.
    if (mt[4] && (metoda === 'DELETE' || mt[5])) {
      const t = tresty.find((x) => x.trest.id === Number(mt[4]));
      if (t && !t.trest.vzatoZpetV)
        t.trest.vzatoZpetV = (telo.vzatoZpetV as string) ?? new Date().toISOString();
      return Promise.resolve(odpoved(204));
    }

    if (metoda === 'POST') {
      // Týž klíč z fronty podruhé vrátí uložený trest, jako server.
      const uz = telo.klic ? moje().find((x) => x.klic === telo.klic) : undefined;
      if (uz) return Promise.resolve(odpoved(200, uz));
      const druh = (telo.druh as 'Otacka360' | 'Otacka720') ?? 'Otacka360';
      const zz = regata(c);
      // Ukázka nemá účasti zvlášť: loď je přihláška, ať přišla jako
      // `prihlaska` (od 8. 12. 2026), nebo postaru jako `ucast`.
      const prihlaska = Number(telo.prihlaska ?? telo.ucast ?? 0);
      const l = zz ? listina(zz).find((x) => x.prihlaskaId === prihlaska) : undefined;
      const novy: TrestUkazky = {
        id: dalsiTrestId++,
        ucastId: prihlaska,
        lod: l?.lod ?? 'Lo\u010f',
        druh,
        otacek: druh === 'Otacka360' ? 1 : 2,
        ulozenoV: (telo.ulozenoV as string) ?? new Date().toISOString(),
        vykonanoV: null,
        klic: (telo.klic as string) ?? null,
      };
      tresty.push({ cislo, trest: novy });
      return Promise.resolve(odpoved(200, novy));
    }
  }

  // <b>Předčasné starty</b> (Z5): OCS a odčinění jako úkony, vzetí zpět jako
  // čas. Kód ve výsledcích rozjížďky se odvodí z posledního platného úkonu,
  // jako na serveru (`PredcasneStartySprava`).
  const mp = /\/rozjizdky\/(\d+)\/predcasne-starty(?:\/(\d+)\/zpet)?$/.exec(c);
  if (mp) {
    const cislo = Number(mp[1]);
    const moje = () => predcasne.filter((x) => x.cislo === cislo).map((x) => x.ukon);
    if (metoda === 'GET') return Promise.resolve(odpoved(200, moje()));

    const zz = regata(c);
    const rr = zz?.rozjizdky.find((x) => x.cislo === cislo);
    const promitni = (prihlaska: number) => {
      const l = zz ? listina(zz).find((x) => x.prihlaskaId === prihlaska) : undefined;
      if (!l || !rr || !zz) return;
      const plati = moje().filter((u) => u.prihlaskaId === prihlaska && !u.vzatoZpetV).at(-1);
      const uz = rr.vysledky.find((x) => x.lod === l.lod);
      if (plati?.druh === 'Ocs') {
        const novy = {
          lod: l.lod, kategorie: l.kategorie, kormidelnik: null, poradiVCili: null,
          casSekundy: uz?.casSekundy ?? null, kod: 'Ocs' as S['VysledekDto']['kod'],
        };
        if (uz) Object.assign(uz, novy);
        else rr.vysledky.push(novy);
      } else if (uz?.kod === 'Ocs') {
        rr.vysledky = rr.vysledky.filter((x) => x !== uz);
      }
    };

    if (mp[2]) {
      const u = predcasne.find((x) => x.ukon.id === Number(mp[2]));
      if (u && !u.ukon.vzatoZpetV) {
        u.ukon.vzatoZpetV = (telo.vzatoZpetV as string) ?? new Date().toISOString();
        promitni(u.ukon.prihlaskaId);
      }
      return Promise.resolve(odpoved(204));
    }

    if (metoda === 'POST') {
      const uzOcs = telo.klic ? moje().find((x) => x.klic === telo.klic) : undefined;
      if (uzOcs) return Promise.resolve(odpoved(200, uzOcs));
      const prihlaska = Number(telo.prihlaska ?? 0);
      const l = zz ? listina(zz).find((x) => x.prihlaskaId === prihlaska) : undefined;
      const druh = (telo.druh as S['DruhPredcasnehoStartu']) ?? 'Ocs';
      const plati = moje().filter((u) => u.prihlaskaId === prihlaska && !u.vzatoZpetV).at(-1);
      // Vrátila se jde i nad „přes čáru" (ST9), jako na serveru.
      if (druh === 'Odcineni' && plati?.druh !== 'Ocs' && plati?.druh !== 'PresCaru')
        return Promise.resolve(odpoved(400, { error: 'Ta loď v téhle rozjížďce OCS nemá, není co odčinit.' }));
      const novy: S['UkonPredcasnehoStartuDto'] = {
        id: dalsiOcsId++,
        prihlaskaId: prihlaska,
        lod: l?.lod ?? 'Lo\u010f',
        druh,
        kdyV: (telo.kdyV as string) ?? new Date().toISOString(),
        vzatoZpetV: null,
        klic: (telo.klic as string) ?? null,
      };
      predcasne.push({ cislo, ukon: novy });
      promitni(prihlaska);
      return Promise.resolve(odpoved(200, novy));
    }
  }

  // <b>Kdo velí.</b> Ve snímku to není a být nemůže — velení je stav
  // chvíle, ne zápis regaty. V ukázce velí ten, kdo drží telefon (troubí
  // jen velící, ST3), a pod ním stojí pořadatelka a pomocník.
  if (/\/vysledky\/[^/]+\/(velitel|veleni\/znameni)$/.test(c)) {
    const ted = new Date().toISOString();
    const rano = new Date(Date.now() - 4 * 3_600_000).toISOString();
    const clen = (uzivatelId: string, jmeno: string, vrstva: S['VrstvaVeleni'], posledni: string) => ({
      uzivatelId, jmeno, vrstva, odV: rano, posledniZnameniV: posledni, prevzetiV: null,
      jsemTo: uzivatelId === 'ukazka',
    });
    return Promise.resolve(
      odpoved(200, {
        uzivatelId: 'ukazka', jmeno: 'ty', odV: rano, jsemTo: true, historie: [], ted,
        poradi: [
          clen('ukazka', 'Ty', 'Rozhodci', ted),
          clen('jana', 'Jana Nováková', 'Poradatel', ted),
          clen('honza', 'Honza Linhart', 'Pomocnik', new Date(Date.now() - 6 * 60_000).toISOString()),
        ],
        mezitim: null,
      }),
    );
  }

  // <b>Pokyn lodím a další úkony komise</b> (16. 12. 2026). Bez téhle
  // větve vrátila ukázka 200 {} a vyhlášený pokyn beze stopy zmizel.
  // Posádka v ukázce jede tutéž regatu, takže ho dostane i ona.
  const uk = /\/rozjizdky\/(\d+)\/ukony(?:\/(\d+))?$/.exec(c);
  if (uk) {
    const cislo = Number(uk[1]);
    const dnes = stav['/lod/dnes'] as { pokyny?: (S['PokynDto'] & { ukon?: number })[] } | undefined;
    if (metoda === 'GET')
      return Promise.resolve(odpoved(200, vyhlaseno.filter((u) => u.cislo === cislo).map((u) => u.ukon)));
    if (metoda === 'DELETE') {
      const id = Number(uk[2]);
      vyhlaseno = vyhlaseno.filter((u) => u.ukon.id !== id);
      if (dnes?.pokyny) dnes.pokyny = dnes.pokyny.filter((p) => p.ukon !== id);
      return Promise.resolve(odpoved(204));
    }
    if (metoda === 'POST') {
      const druh = telo.druh as S['UkonDto']['druh'];
      const prvky = (stav[`${c.replace(/\/rozjizdky\/.*$/, '')}/trat/prvky`] ?? []) as S['PrvekDto'][];
      const prvek = prvky.find((p) => p.id === telo.prvek);
      const vlajka = druh === 'ZmenaUseku' ? 'C' : druh === 'ChybejiciZnacka' ? 'M' : telo.vlajkaY ? 'Y' : '';
      // Samotná Y dostane větu jako na serveru (`TextPokynu`).
      const poznamka =
        (telo.poznamka as string | null | undefined) ??
        (druh === 'Pokyn' && telo.vlajkaY ? 'Vlajka Y: záchranné vesty na sebe.' : null);
      const ukon = {
        id: dalsiUkonId++,
        druh,
        vlajka,
        prvekId: prvek?.id ?? 0,
        prvekPoradi: prvek?.poradi ?? 0,
        prvekTyp: prvek?.typ ?? 'OtocnaBoje',
        kurz: (telo.kurz as number | null | undefined) ?? null,
        delka: (telo.delka as S['UkonDto']['delka'] | undefined) ?? 'Beze',
        nahradniSirka: null,
        nahradniDelka: null,
        poznamka,
        vyhlasenoV: (telo.vyhlasenoV as string | undefined) ?? new Date().toISOString(),
        rozsah: (telo.rozsah as S['UkonDto']['rozsah']) ?? 'Rozjizdka',
      } satisfies S['UkonDto'];
      vyhlaseno.push({ cislo, ukon });
      // Věty jako `ZavodnikSprava.VetaPokynu`.
      dnes?.pokyny?.push({
        druh,
        veta:
          druh === 'ZmenaUseku'
            ? 'Změna následujícího úseku dráhy'
            : druh === 'ChybejiciZnacka'
              ? 'Chybějící nebo posunutá značka'
              : (poznamka ?? 'Pokyn komise'),
        vyhlasenoV: ukon.vyhlasenoV,
        vlajka: vlajka || null,
        naCelyDen: ukon.rozsah === 'Den',
        ukon: ukon.id,
      });
      return Promise.resolve(odpoved(200, {}));
    }
  }

  // <b>Přesun bóje</b> (16. 12. 2026). Bez téhle větve ukázka přesun
  // zahodila a detail přitom řekl „je přesunutá v téhle trati". Jako na
  // serveru vznikne nová bóje, prvky trati se na ni přepojí a přijatá
  // trať přesun odmítne.
  if (metoda === 'POST' && /\/boje$/.test(c) && typeof telo.nahrazujeId === 'number') {
    const trat = c.replace(/\/boje$/, '/trat');
    const prvky = (stav[`${trat}/prvky`] ?? []) as S['PrvekDto'][];
    if ((stav[trat] as { stav?: string } | undefined)?.stav === 'Prijato')
      return Promise.resolve(
        odpoved(400, { error: 'Trať je přijatá rozhodčím a zamčená. Na úpravu ji nejdřív odemkni přestavbou.' }),
      );
    const stara = telo.nahrazujeId;
    const konce = prvky.flatMap((p) => (p.b ? [p.a, p.b] : [p.a]));
    if (!konce.some((k) => k.id === stara))
      return Promise.resolve(odpoved(400, { error: 'Taková bóje u téhle regaty není.' }));
    const nova = Math.max(...konce.map((k) => k.id)) + 1;
    const posun = {
      id: nova,
      sirka: telo.sirka as number,
      delka: telo.delka as number,
      zdroj: telo.zdroj as S['PrvekDto']['a']['zdroj'],
    };
    for (const p of prvky) {
      if (p.a.id === stara) p.a = { ...p.a, ...posun };
      if (p.b?.id === stara) p.b = { ...p.b, ...posun };
    }
    presunute.set(stara, nova);
    return Promise.resolve(odpoved(200, { ...posun, nazev: telo.nazev }));
  }

  // <b>Klony na staré bóji</b> (11. 12. 2026). Ukázka má jedinou trať,
  // takže nabídku „přesunout i tam" předvádí na dvou vymyšlených klonech
  // pro 4. a 5. rozjížďku — dokud je stavitel jednou nevyřídí.
  const kb = /\/boje\/(\d+)\/(klony|prepoj)$/.exec(c);
  if (kb) {
    if (kb[2] === 'klony')
      return Promise.resolve(
        odpoved(200, { novaId: presunute.get(Number(kb[1])) ?? null, nazev: 'bóje', trate: klonyUkazky }),
      );
    const vybrane = new Set((telo.trate as number[] | undefined) ?? []);
    const pred = klonyUkazky.length;
    klonyUkazky = klonyUkazky.filter((t) => !vybrane.has(t.tratId));
    return Promise.resolve(odpoved(200, { pocet: pred - klonyUkazky.length }));
  }

  if (metoda === 'GET') {
    if (c in stav) return Promise.resolve(odpoved(200, stav[c]));
    // Rozepsaný zápis se v snímku nedrží — skládá se z veřejného detailu,
    // aby ukázka uměla i cíl.
    const mz = /\/rozjizdky\/(\d+)$/.exec(c);
    const z = regata(c);
    if (mz && z) return Promise.resolve(odpoved(200, zapis(z, Number(mz[1]))));
    return Promise.resolve(odpoved(404));
  }

  // <b>Stav trati</b> (přijetí ve staviteli, 4. 12. 2026). Ukázku si
  // prohlíží pořadatel, který je v ní stavitel i rozhodčí zároveň: po
  // „Hlásit hotovo" proto smí i přijmout, aby šel projít celý kruh.
  const kt = /^(.*\/trat)\/(hotovo|prijeti|vraceni|prestavba)$/.exec(c);
  if (kt && metoda === 'POST' && kt[1] in stav) {
    const t = stav[kt[1]] as Record<string, unknown>;
    if (kt[2] === 'hotovo') Object.assign(t, { stav: 'Hotovo', duvodVraceni: null, smiPrijmout: true });
    if (kt[2] === 'vraceni')
      Object.assign(t, { stav: 'Rozestaveno', duvodVraceni: String(telo.duvod ?? ''), smiPrijmout: false });
    if (kt[2] === 'prijeti')
      Object.assign(t, {
        stav: 'Prijato', prijal: 'ty', prijatoV: new Date().toISOString(),
        smiHlasitHotovo: false, smiPrijmout: false, smiPrestavet: true,
      });
    if (kt[2] === 'prestavba')
      Object.assign(t, {
        stav: 'Rozestaveno', prijal: null, prijatoV: null, duvodVraceni: null,
        smiHlasitHotovo: true, smiPrijmout: false, smiPrestavet: false,
      });
    return Promise.resolve(odpoved(200, t));
  }

  // <b>Smazání, postavení a přerovnání prvku</b> (10. 12. 2026). Bez
  // těchhle větví ukázka vrátila 200 {} a seznam zůstal beze změny —
  // Filip ve staviteli potvrdil „Ano, smaž" a brána pořád stála, takže
  // prvek nešel nahradit jiným. Pravidla jako `PrvkySprava`: přijatá trať
  // je zamčená, smazaný prvek zmizí doopravdy, postavený jde na konec.
  const pp = /^(.*\/trat)\/prvky(?:\/(\d+|postav))?$/.exec(c);
  if (pp && metoda !== 'GET' && Array.isArray(stav[`${pp[1]}/prvky`])) {
    const prvky = stav[`${pp[1]}/prvky`] as Record<string, unknown>[];
    const trat = stav[pp[1]] as { stav?: string } | undefined;
    const serad = () => prvky.sort((x, y) => Number(x.poradi) - Number(y.poradi) || Number(x.id) - Number(y.id));
    if (pp[2] && trat?.stav === 'Prijato')
      return Promise.resolve(
        odpoved(400, {
          error:
            'Trať je přijatá rozhodčím a zamčená. Na úpravu ji nejdřív odemkni přestavbou — veřejně se tím řekne, že se přestavuje.',
        }),
      );

    if (pp[2] && pp[2] !== 'postav' && metoda === 'DELETE') {
      const i = prvky.findIndex((p) => Number(p.id) === Number(pp[2]));
      if (i < 0) return Promise.resolve(odpoved(400, { error: 'Takový prvek na téhle trati není.' }));
      prvky.splice(i, 1);
      return Promise.resolve(odpoved(204));
    }

    if (pp[2] && pp[2] !== 'postav' && metoda === 'PUT') {
      const p = prvky.find((x) => Number(x.id) === Number(pp[2]));
      if (!p) return Promise.resolve(odpoved(400, { error: 'Takový prvek na téhle trati není.' }));
      // Konce podle id, jako server: výměna brány za jednu bóji nechá
      // jen tu, kterou PUT jmenuje, a druhou z prvku vyhodí (vymena.ts).
      const konce = [p.a, p.b].filter(Boolean) as { id?: number }[];
      const konec = (id: unknown) => konce.find((k) => Number(k.id) === Number(id));
      if (telo.bojeAId !== undefined && !konec(telo.bojeAId))
        return Promise.resolve(odpoved(400, { error: 'Taková bóje u téhle regaty není.' }));
      if (telo.bojeAId !== undefined) {
        const a = konec(telo.bojeAId);
        const b = telo.bojeBId == null ? null : (konec(telo.bojeBId) ?? null);
        Object.assign(p, { a, b });
      }
      // Jméno konce patří prvku jako na serveru: nový objekt, ať se
      // nepřejmenuje i v jiném prvku, který by sdílel týž záznam.
      for (const [klic, jmeno] of [['a', telo.nazevA], ['b', telo.nazevB]] as const) {
        const k = p[klic] as Record<string, unknown> | null | undefined;
        if (k && typeof jmeno === 'string' && jmeno.trim()) p[klic] = { ...k, nazev: jmeno.trim() };
      }
      Object.assign(p, {
        typ: telo.typ ?? p.typ,
        poradi: telo.poradi ?? p.poradi,
        strana: telo.strana ?? null,
        smer: telo.smer ?? null,
        druhStartu: telo.druhStartu ?? null,
        poznamka: telo.poznamka ?? null,
      });
      serad();
      return Promise.resolve(odpoved(200, p));
    }

    if (pp[2] === 'postav' && metoda === 'POST') {
      // Týž klíč podruhé vrátí týž prvek, jako server (fronta posílá znovu).
      const uz = postavene.get(String(telo.klic));
      if (uz) return Promise.resolve(odpoved(200, uz));
      const vsechnyBoje = prvky.flatMap((p) => [p.a, p.b]) as ({ id?: number } | null)[];
      let dalsiBoje = Math.max(0, ...vsechnyBoje.map((b) => Number(b?.id ?? 0))) + 1;
      const body = (telo.body as Record<string, unknown>[] | undefined) ?? [];
      const konec = (b: Record<string, unknown> | undefined) =>
        b
          ? {
              id: dalsiBoje++,
              nazev: (b.nazev as string) ?? 'bóje',
              sirka: b.sirka,
              delka: b.delka,
              zdroj: b.zdroj ?? 'Telefon',
              znaceni: b.znaceni ?? null,
              barva: b.barva ?? null,
              tvar: b.tvar ?? null,
              fotek: 0,
            }
          : null;
      const novy = {
        id: Math.max(0, ...prvky.map((p) => Number(p.id))) + 1,
        poradi: Math.max(0, ...prvky.map((p) => Number(p.poradi))) + 1,
        typ: telo.typ,
        a: konec(body[0]),
        b: konec(body[1]),
        strana: telo.strana ?? null,
        smer: telo.smer ?? null,
        druhStartu: telo.druhStartu ?? null,
        poznamka: telo.poznamka ?? null,
      };
      prvky.push(novy);
      postavene.set(String(telo.klic), novy);
      return Promise.resolve(odpoved(201, novy));
    }
  }

  // <b>Nový průjezd po stojící bóji</b> (5. 12. 2026). Bez téhle větve
  // by ukázka vrátila 200 {} a v seznamu by nic nepřibylo.
  if (metoda === 'POST' && /\/trat\/prvky$/.test(c) && Array.isArray(stav[c])) {
    const prvky = stav[c] as Record<string, unknown>[];
    const boje = (id: unknown) =>
      prvky.flatMap((p) => [p.a, p.b]).find((b) => (b as { id?: unknown } | null)?.id === id) ?? null;
    const novy = {
      ...prvky[0],
      id: Math.max(0, ...prvky.map((p) => Number(p.id))) + 1,
      poradi: Math.max(0, ...prvky.map((p) => Number(p.poradi))) + 1,
      typ: telo.typ,
      a: boje(telo.bojeAId),
      b: telo.bojeBId ? boje(telo.bojeBId) : null,
      strana: telo.strana ?? null,
      smer: telo.smer ?? null,
      druhStartu: telo.druhStartu ?? null,
      poznamka: null,
    };
    prvky.push(novy);
    return Promise.resolve(odpoved(201, novy));
  }

  const z = regata(c);
  if (!z) return Promise.resolve(odpoved(200, {}));

  // <b>Jedeme do přístavu</b> (28. 11. 2026). Bez téhle větve by ukázka
  // vrátila 200 {} a nic nezměnila — karta by se po odeslání vrátila do
  // „Pojede se další?“, tatáž past jako dřív u zrušení. Pravidla jsou
  // zjednodušená podle `KonecDne.Roztrid`: jedoucí rozjížďku nebo běžící
  // proceduru odmítne stejnou větou, čekající odloží nebo vyřadí.
  if (/\/konec-dne$/.test(c)) return Promise.resolve(konecDneUkazky(z, metoda, telo));

  // Ohlášení rozjížďky: číslo určuje server, tady tedy ukázka.
  if (/\/rozjizdky$/.test(c)) {
    const cislo = Math.max(0, ...z.rozjizdky.map((r) => r.cislo)) + 1;
    const nova = { cislo, startV: null, stav: 'Planovana', doSerie: true, vysledky: [] };
    z.rozjizdky.push(nova as S['RozjizdkaDto']);
    return Promise.resolve(odpoved(200, nova));
  }

  const mr = /\/rozjizdky\/(\d+)(\/[a-z-]+)?$/.exec(c);
  const r = mr ? z.rozjizdky.find((x) => x.cislo === Number(mr[1])) : undefined;
  if (!mr || !r) return Promise.resolve(odpoved(200, {}));

  switch (mr[2]) {
    case '/procedura': {
      // Čas startu počítá server z okamžiku stisku a délky procedury
      // (ZPJ 26). Ukázka to dělá stejně, jinak by odpočet začal jinde,
      // než kam ho panel nakreslí.
      const zapsanoV = typeof telo.zapsanoV === 'string' ? Date.parse(telo.zapsanoV) : Date.now();
      const delka = (z.delkaProceduryMin ?? 5) * 60_000;

      // <b>Nový čas odvolané rozjížďky dává svěšení opakovače, ne
      // odvolání</b> (ZPJ 29.2: *„jednu minutu poté, co je první
      // opakovač svěšen"*). Odvolání jen vyvěsí opakovač a čas zahodí;
      // ukázka to musí dělat stejně jako `Procedura.NovyStart`, jinak
      // by se v ní okno „visí opakovač" nikdy neukázalo.
      r.startV =
        telo.druh === 'Spustit'
          ? new Date(zapsanoV + delka).toISOString()
          : telo.druh === 'OpakovacDolu'
            ? new Date(zapsanoV + 60_000 + delka).toISOString()
            : // Odklad s novým časem jedním tělem (ST5), jako server.
              telo.druh === 'Odlozit' && typeof telo.novyStartV === 'string'
              ? telo.novyStartV
              : null;

      // Opakovač vyvěsí odvolání a svěsí ho kterýkoliv další úkon.
      r.opakovacOd = telo.druh === 'Odvolat' ? new Date(zapsanoV).toISOString() : null;

      // <b>A všechny tři vracejí rozjížďku mezi plánované</b>
      // (`Procedura.StavPo`): procedura znamená, že se teprve pojede.
      // Bez tohohle řádku zůstala odvolaná rozjížďka v `Probiha`
      // a panel nad ní dál psal „jede" (Filip, 8. 11. 2026: *„spadne
      // to do okna rozjížďka jede"*).
      if (r.stav !== 'Zrusena') r.stav = 'Planovana';
      break;
    }
    case '/start': {
      // <b>Plánovaný start rozjížďku nerozjede.</b> Týmž endpointem se
      // zapisuje čas z rozpravy i skutečné odstartování a rozdíl je
      // jedině v tom, jestli ten čas už přišel — server proto počítá
      // `planovany = Planovana && kdy > ted` a `Probiha` nastaví jen
      // `if (!planovany)` (`ZapisSprava.cs`).
      //
      // Do 8. 11. 2026 tady ukázka nastavovala `Probiha` bezpodmínečně,
      // takže po zapsání času startu panel ohlásil „Rozjížďka jede
      // 0:00" — stav, do kterého se na produkci dostat nedá, a který
      // vypadal, jako by se mezitím spustila procedura.
      const kdy = typeof telo.startV === 'string' ? Date.parse(telo.startV) : Date.now();
      const planovany = r.stav === 'Planovana' && kdy > Date.now();
      if (typeof telo.startV === 'string') r.startV = telo.startV;
      if (!planovany && r.stav !== 'Zrusena') r.stav = 'Probiha';
      break;
    }
    case '/konec':
      r.stav = 'Dokoncena';
      break;
    case '/stav': {
      // <b>Zrušení rozjížďky.</b> Appka ho posílá jako stav výsledku
      // `Eliminovano` — eliminace a zrušení jsou na serveru dvě strany
      // téhož (`VysledkySprava`, nález R13). Do 8. 11. 2026 tahle větev
      // chyběla a `default` vracel prázdné „OK", takže ukázka po výběru
      // důvodu neudělala nic (Filip: *„vyberu důvod a nic se nestane"*).
      if (telo.stav !== 'Eliminovano') break;
      r.stav = 'Zrusena';

      // <b>Posádka to musí vidět taky.</b> `/lod/dnes` je vlastní pohled
      // složený při zapnutí ukázky, ne výřez z rozjížďky — bez tohohle
      // by rozhodčí rozjížďku zrušil a posádce by dál svítilo „Startuje
      // se". Tatáž past jako u posunu startu.
      const dnes = stav['/lod/dnes'] as
        | { rozjizdka?: number | null; stavRozjizdky?: string | null } | undefined;
      if (dnes && dnes.rozjizdka === r.cislo) dnes.stavRozjizdky = 'Zrusena';
      break;
    }
    case '/vysledky': {
      // <b>Zápis se musí uložit, ne jen odpovědět.</b> Do 8. 11. 2026
      // tahle větev vracela nezměněný zápis s revizí 2, takže se
      // v ukázce nic nezapsalo — a předčasný start, který appka posílá
      // právě touhle cestou (`zapisPredcasnyStart` skládá celou sadu),
      // zmizel beze stopy. Server kódy i pořadí ukládá k rozjížďce;
      // tady se tedy propíšou do jejích výsledků.
      const lode = listina(z);
      const radky = Array.isArray(telo.radky) ? telo.radky : [];
      for (const radek of radky as {
        prihlaskaId?: number;
        poradiVCili?: number | null;
        kod?: string | null;
      }[]) {
        const l = lode.find((x) => x.prihlaskaId === radek.prihlaskaId);
        if (!l) continue;
        const uz = r.vysledky.find((x) => x.lod === l.lod);
        const novy = {
          lod: l.lod,
          kategorie: l.kategorie,
          kormidelnik: null,
          poradiVCili: radek.poradiVCili ?? null,
          casSekundy: uz?.casSekundy ?? null,
          kod: (radek.kod ?? null) as S['VysledekDto']['kod'],
        };
        if (uz) Object.assign(uz, novy);
        else r.vysledky.push(novy);
      }
      // Revize roste, jinak by si appka myslela, že zapisuje ještě
      // někdo jiný, a další klepnutí by odmítla.
      const dalsi = (typeof telo.revize === 'number' ? telo.revize : 1) + 1;
      return Promise.resolve(odpoved(200, { ...(zapis(z, r.cislo) as object), revize: dalsi }));
    }
    default:
      break;
  }

  return Promise.resolve(odpoved(200, {}));
}
