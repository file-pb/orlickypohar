/**
 * <b>Úkony startu, které appka drží, dokud je nemá kam odeslat.</b>
 * Jedna fronta pro všechny: spuštění procedury, odklad (i s novým časem),
 * odvolání, svěšení opakovače, ohlášení startu a čas startu z rozpravy.
 * Od ST6 (14. 12. 2026) i zkrácení dráhy a jeho zrušení: rozhodčí klepne
 * na vodě, kde signál přichází a odchází, a posádky se to mají dozvědět
 * v pořadí, v jakém klepal.
 *
 * <b>Proč to vzniklo.</b> Pyramida autority (`docs/SOUPIS-A-PLAN-START.md`)
 * má dvě pravidla, která se bez tohohle dodržet nedají:
 *
 * <ol>
 *   <li><i>Odpočet nikdy nečeká na odpověď serveru.</i></li>
 *   <li><i>Žádná obrazovka startéra se nesmí zablokovat kvůli systému.</i>
 *       Nejvýš „zatím neodeslané", nikdy „nelze, nejsem online".</li>
 * </ol>
 *
 * <b>Proč fronta, a ne jeden soubor</b> (ST5, Filip 14. 12. 2026). Do té
 * doby to držel `cekajici-start.ts` — <b>jediný</b> úkon v jednom souboru.
 * Druhý úkon bez signálu přepsal první: odvolání se ve výpadku sítě ztratilo
 * pod svěšením opakovače a server ho musel dohánět (`dohnaneOdvolani`
 * v `ZapisSprava`). A odklad s novým časem šel dvěma cestami — odklad
 * frontou, čas přímo — takže čas mohl dorazit první a odklad ho pak smazal
 * (`Procedura.NovyStart` u odkladu čas maže). Teď je odklad s časem jedno
 * tělo a všechno ostatní jde za sebou v pořadí klepnutí.
 *
 * <b>Co se drží, je okamžik stisku — ne čas startu.</b> Čas startu z něj
 * plyne podle pravidla (ZPJ 26, resp. 29.2), a to je tatáž funkce, jakou
 * počítá server (`Procedura.NovyStart`). Kdyby se posílal rovnou čas
 * startu, obcházelo by se pravidlo; takhle se posílá jen ten „teď", na
 * který se použije, a server ho ještě zváží (`CasKlienta`). To je zároveň
 * razítko velitelského času (ST3).
 *
 * Ukládá se do obecné fronty (`outbox.ts`), druh `ukon-startu`; odesílá
 * ho jen obrazovka regaty, protože jen ona ví, kdy je čas a co ukázat.
 * Pravidla jsou zvlášť od odesílání: ověřují se na Node
 * (`app/testy/fronta-startu.test.ts`).
 */
import {
  OdmitnutoServerem,
  ohlasStart,
  prevezmiVeleni,
  provedProceduru,
  zkratDrahu,
  zrusZkraceni,
} from './api';
import { cekajici, hotovo, zahod, zapisPotiz, zarad } from './outbox';
import { NEJDELSI_JIZDA_S, type RozjizdkaProOdpocet, type UkonPanelu } from './start';

/** Úkony procedury: spuštění, obě přerušení a svěšení opakovače. */
export type UkonProcedury = 'Spustit' | UkonPanelu;

/**
 * Co se ve frontě drží. Procedura nese okamžik stisku, ohlášení a čas
 * z rozpravy nesou samotný čas startu (`startV`). `Prevzeti` je zástupcovo
 * „Velím já" (ST3-5) a nepatří žádné rozjížďce (`cislo` 0): jde frontou,
 * aby na server dorazilo před úkony, které po něm zástupce klepl.
 */
export type DruhUkonuStartu = UkonProcedury | 'Ohlaseni' | 'Cas' | 'Prevzeti' | UkonZkraceni;

/** Zkrácení dráhy a jeho zrušení (ST6). Nesou trať, zkrácení i prvek. */
export type UkonZkraceni = 'Zkratit' | 'ZrusitZkraceni';

/** Úkon startu, který čeká na odeslání. */
export type UkonStartuVeFronte = {
  serie: string;
  zavod: string;
  cislo: number;
  druh: DruhUkonuStartu;
  /** Kdy to startér zmáčkl, podle hodin telefonu (ms). */
  kdy: number;
  /**
   * Čas startu, ISO. U odkladu nový čas (smí chybět: odklad podle ZPJ 27.3
   * nový čas nepředepisuje), u ohlášení čas, na který odpočet došel, a u
   * `Cas` plánovaný start z rozpravy. U ostatních chybí.
   */
  startV?: string | null;
  /** Jen u zkrácení a jeho zrušení: id trati (`tratId` veřejné trati). */
  trat?: number;
  /** Jen u zkrácení: prvek, u kterého je od teď cíl. */
  prvek?: number;
};

export const DRUH_UKONU_STARTU = 'ukon-startu';

/* ---------- čistá část: dá se testovat na Node ---------- */

/**
 * Jak dlouho po <b>svěšení</b> prvního opakovače padne vyzývací znamení
 * nového startu — ZPJ 29.2 doslova *„jednu minutu poté, co je první
 * opakovač svěšen"*. Totéž číslo má server jako `Procedura.PoOdvolani`.
 */
export const PO_ODVOLANI_S = 60;

/**
 * Čas startu, který z úkonu procedury plyne. `null` znamená „žádný" —
 * tedy odložení bez nového času, po kterém se čas volí znovu (ZPJ 27.3).
 *
 * <b>Je to kopie serverového pravidla</b> (`Procedura.NovyStart`), a to
 * schválně: appka musí odpočítávat dřív, než se server vůbec doví, že se
 * startuje. Kdyby se obě strany rozešly, pozná se to v testech obou.
 */
export function startZUkonu(
  druh: UkonProcedury,
  kdy: number,
  delkaS: number,
  /** Nový čas, se kterým se odkládá (ISO); u jiných úkonů se nepoužije. */
  novyStartV: string | null = null,
): string | null {
  if (druh === 'Odlozit') return novyStartV;
  // <b>Odvolání čas nedává.</b> Opakovač visí a nový start běží od jeho
  // svěšení (ZPJ 29.2) — do té doby žádný neexistuje.
  if (druh === 'Odvolat') return null;
  const zaS = druh === 'OpakovacDolu' ? PO_ODVOLANI_S + delkaS : delkaS;
  return new Date(kdy + zaS * 1000).toISOString();
}

/**
 * Má ten úkon ještě smysl?
 *
 * <b>Stáří je mez, ne ozdoba.</b> Server bere čas z telefonu jen v okně
 * kolem svého (`CasKlienta`); co je starší, zapíše vlastním časem — a tím
 * by z podrženého startu udělal start v okamžiku doručení. Mez je nejdelší
 * rozumná jízda: déle než ta už rozjížďka neběží ani na vodě.
 */
export function jePlatny(u: UkonStartuVeFronte, ted: number): boolean {
  return ted - u.kdy <= NEJDELSI_JIZDA_S * 1000;
}

const jeProcedura = (d: DruhUkonuStartu): d is UkonProcedury =>
  d !== 'Ohlaseni' && d !== 'Cas' && d !== 'Prevzeti' && d !== 'Zkratit' && d !== 'ZrusitZkraceni';

/**
 * Zkrácení dráhy, jak ho má vidět rozhodčí: <b>s čekajícími úkony</b>,
 * takže se mu cíl přesune hned po klepnutí, i bez signálu (ST6-3).
 * Poslední úkon k té trati vyhrává. `ceka` říká, že server (a tedy
 * posádky) o posledním stavu ještě neví.
 */
export function zkraceniSFrontou(
  /** Co o zkrácení ví server: `zkracenoUPrvkuId` veřejné trati. */
  zeServeru: number | null,
  trat: number,
  fronta: readonly UkonStartuVeFronte[],
): { prvek: number | null; ceka: boolean } {
  let prvek = zeServeru;
  let ceka = false;
  for (const u of fronta) {
    if (u.trat !== trat) continue;
    if (u.druh === 'Zkratit' && u.prvek !== undefined) {
      prvek = u.prvek;
      ceka = true;
    } else if (u.druh === 'ZrusitZkraceni') {
      prvek = null;
      ceka = true;
    }
  }
  return { prvek, ceka };
}

/**
 * Rozjížďky s dosazenými čekajícími úkony, v pořadí klepnutí — odpočet
 * z nich pak běží z hodin telefonu, ne z toho, co stihl potvrdit server.
 *
 * <b>Stav se po proceduře vrací mezi plánované</b>, protože to dělají
 * všechny čtyři úkony (`Procedura.StavPo`). U odvolání na tom záleží:
 * rozjížďka je na serveru pořád „probíhá" a bez téhle opravy by appka
 * ukazovala, že se jede, zatímco pole stojí na startu.
 *
 * <b>Ohlášení startu se nedosazuje.</b> Panel start, který padl a server
 * o něm ještě neví, drží sám (`odstartovano` v `stavStartu`); dosadit ho
 * jako „jede" by změnilo, co obrazovka ukazuje, a to tahle fronta nemá.
 */
export function sCekajicimi(
  rozjizdky: readonly RozjizdkaProOdpocet[],
  fronta: readonly UkonStartuVeFronte[],
  delkaS: number,
): readonly RozjizdkaProOdpocet[] {
  if (fronta.length === 0) return rozjizdky;
  let vysledek = rozjizdky;
  for (const u of fronta) {
    if (u.druh === 'Ohlaseni') continue;
    vysledek = vysledek.map((r) => {
      if (r.cislo !== u.cislo) return r;
      if (u.druh === 'Cas') return { ...r, startV: u.startV ?? r.startV };
      if (!jeProcedura(u.druh)) return r;
      return {
        ...r,
        startV: startZUkonu(u.druh, u.kdy, delkaS, u.startV ?? null),
        stav: 'Planovana' as const,
        // <b>Opakovač visí od stisku, ne od doručení.</b> Odvolání ho
        // vyvěsí, každý další úkon svěsí — a dokud se nedoručí, panel
        // ten stav drží sám.
        opakovacOd: u.druh === 'Odvolat' ? new Date(u.kdy).toISOString() : null,
      };
    });
  }
  return vysledek;
}

/**
 * Proč úkon neodešel, rozlišeně podle toho, co s tím rozhodčí může dělat.
 *
 * <ul>
 *   <li>`odmitnuto` — server odpověděl pravidlem (400, 403, 409).
 *       Opakování nepomůže, úkon se zahazuje a věta jde na obrazovku.</li>
 *   <li>`prihlaseni` — přihlášení vypršelo (401; klient API to hlásí
 *       chybou `neprihlasen`). <b>Není to signál</b> (konzilium
 *       `rozhodci-2`, P2): rozhodčí, kterému appka tvrdí „bez signálu",
 *       čeká na síť, která nic nespraví. Úkon zůstává ve frontě, dokud se
 *       nepřihlásí znovu.</li>
 *   <li>`sit` — cokoliv jiného: nedoletělo to. Zkusí se znovu.</li>
 * </ul>
 */
export type ProcNeodeslano = 'odmitnuto' | 'prihlaseni' | 'sit';

export function procNeodeslano(e: unknown): ProcNeodeslano {
  if (e instanceof OdmitnutoServerem) {
    if (e.stav === 401) return 'prihlaseni';
    // Konečná je věta pravidla (400), chybějící právo (403) a konflikt
    // (409). 404, 408 nebo 429 při nasazení je okolnost, 5xx taky — stejně
    // jako u konce dne (`konec-dne-fronta.ts`).
    return e.stav === 400 || e.stav === 403 || e.stav === 409 ? 'odmitnuto' : 'sit';
  }
  if (e instanceof Error && e.message === 'neprihlasen') return 'prihlaseni';
  return 'sit';
}

/* ---------- fronta: přežije i konec appky ---------- */

/** Klíč proti dvojímu zápisu. Ohlášení téhož startu je jedno, ať přijde kolikrát. */
function klic(u: UkonStartuVeFronte): string {
  const zaklad = `${u.serie}/${u.zavod}/${u.cislo}/${u.druh}`;
  return u.druh === 'Ohlaseni' ? `${zaklad}/${u.startV}` : `${zaklad}/${u.kdy}`;
}

const POPIS: Record<DruhUkonuStartu, string> = {
  Spustit: 'Spuštění procedury',
  Odlozit: 'Odklad startu',
  Odvolat: 'Všeobecné odvolání',
  OpakovacDolu: 'Opakovač dolů',
  Ohlaseni: 'Start rozjížďky',
  Cas: 'Čas startu',
  Prevzeti: 'Převzetí velení',
  Zkratit: 'Zkrácení dráhy',
  ZrusitZkraceni: 'Zrušení zkrácení',
};

/** Zařadí úkon na konec fronty. Nikdy nečeká na síť. */
export function zaradUkon(u: UkonStartuVeFronte): void {
  const popis = u.druh === 'Prevzeti' ? POPIS[u.druh] : `${POPIS[u.druh]} · rozjížďka ${u.cislo}`;
  zarad(DRUH_UKONU_STARTU, klic(u), popis, u);
}

/**
 * Čekající úkony téhle regaty v pořadí klepnutí. <b>Prošlé se zahazují</b>
 * (`jePlatny`) — server by je zapsal svým časem.
 */
export function frontaRegaty(serie: string, zavod: string, ted = Date.now()) {
  return cekajici(DRUH_UKONU_STARTU).filter((u) => {
    const t = u.telo as UkonStartuVeFronte;
    if (t.serie !== serie || t.zavod !== zavod) return false;
    if (!jePlatny(t, ted)) {
      zahod(u.id);
      return false;
    }
    return true;
  });
}

/** Úkony téhle regaty, jak je čte obrazovka. */
export function cekajiciUkony(serie: string, zavod: string, ted = Date.now()): UkonStartuVeFronte[] {
  return frontaRegaty(serie, zavod, ted).map((u) => u.telo as UkonStartuVeFronte);
}

/**
 * Zahodí všechno, co čeká u té rozjížďky. Zrušení je rozhodnutí, fronta
 * jen doprava: start spuštěný bez signálu by se po návratu spojení doručil
 * k rozjížďce, kterou rozhodčí mezitím zrušil.
 */
export function zahodRozjizdku(serie: string, zavod: string, cislo: number): void {
  for (const u of frontaRegaty(serie, zavod)) {
    if ((u.telo as UkonStartuVeFronte).cislo === cislo) zahod(u.id);
  }
}

/** Jak dopadlo jedno vyprázdnění fronty. */
export type VysledekFronty = {
  odeslano: number;
  /** Proč se zastavilo, nebo `null`, když prošlo všechno. */
  stoji: Exclude<ProcNeodeslano, 'odmitnuto'> | null;
  /** Věty odmítnutých úkonů, v pořadí. Ty z fronty zmizely. */
  odmitnuto: string[];
};

/** Kdo úkon odešle. Odděleně, aby šla fronta zkoušet bez sítě. */
export type PosliUkon = (u: UkonStartuVeFronte) => Promise<unknown>;

export const posliNaServer: PosliUkon = (u) => {
  if (u.druh === 'Prevzeti') {
    return prevezmiVeleni(u.serie, u.zavod, Math.max(0, Math.round((Date.now() - u.kdy) / 1000)));
  }
  if (u.druh === 'Zkratit') {
    return zkratDrahu(u.serie, u.zavod, u.trat!, u.prvek!, new Date(u.kdy).toISOString());
  }
  if (u.druh === 'ZrusitZkraceni') return zrusZkraceni(u.serie, u.zavod, u.trat!);
  if (u.druh === 'Ohlaseni' || u.druh === 'Cas') {
    return ohlasStart(
      u.serie,
      u.zavod,
      u.cislo,
      u.startV ?? undefined,
      new Date(u.kdy).toISOString(),
    );
  }
  return provedProceduru(
    u.serie,
    u.zavod,
    u.cislo,
    u.druh,
    new Date(u.kdy).toISOString(),
    u.druh === 'Odlozit' ? (u.startV ?? undefined) : undefined,
  );
};

/**
 * Pošle čekající úkony regaty, nejstarší první. <b>Pořadí drží</b>: co
 * neodešlo, zastaví i úkony za sebou — svěšení opakovače před odvoláním,
 * nebo ohlášení startu před spuštěním procedury, by server odmítl nebo
 * zapsal špatně.
 *
 * <b>Odmítnutý úkon bere s sebou úkony téže rozjížďky za ním.</b> Stály
 * na stavu, který nenastal: ohlášení startu po odmítnutém spuštění by
 * rozjelo rozjížďku časem, který server nikdy nedal. Úkony jiných
 * rozjížděk jdou dál.
 */
export async function vyprazdniFrontu(
  serie: string,
  zavod: string,
  posli: PosliUkon = posliNaServer,
  ted = Date.now(),
): Promise<VysledekFronty> {
  // <b>Jedno vyprázdnění naráz v celé appce.</b> Frontu odesílá panel
  // regaty a od ST6 i obrazovka trati, a obě můžou být v zásobníku
  // naživu zároveň. Dvě souběžná vyprázdnění by poslala tentýž úkon
  // dvakrát a pořadí by se rozsypalo.
  if (vyprazdnujeSe) return { odeslano: 0, stoji: null, odmitnuto: [] };
  vyprazdnujeSe = true;
  try {
    return await vyprazdni(serie, zavod, posli, ted);
  } finally {
    vyprazdnujeSe = false;
  }
}

let vyprazdnujeSe = false;

async function vyprazdni(
  serie: string,
  zavod: string,
  posli: PosliUkon,
  ted: number,
): Promise<VysledekFronty> {
  const v: VysledekFronty = { odeslano: 0, stoji: null, odmitnuto: [] };
  const padle = new Set<number>();

  for (const u of frontaRegaty(serie, zavod, ted)) {
    const t = u.telo as UkonStartuVeFronte;
    if (padle.has(t.cislo)) {
      zahod(u.id);
      continue;
    }
    try {
      await posli(t);
      hotovo(u.id);
      v.odeslano += 1;
    } catch (e) {
      const proc = procNeodeslano(e);
      if (proc === 'odmitnuto') {
        zahod(u.id);
        padle.add(t.cislo);
        v.odmitnuto.push((e as OdmitnutoServerem).duvod ?? 'Server úkon odmítl.');
        continue;
      }
      zapisPotiz(
        u.id,
        proc === 'prihlaseni'
          ? 'Přihlášení vypršelo — přihlas se znovu.'
          : 'Zatím se nepodařilo odeslat — není signál.',
        false,
      );
      v.stoji = proc;
      return v;
    }
  }
  return v;
}
