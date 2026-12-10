/**
 * Startovní procedura, jak ji appka počítá — pravidla zvlášť od vykreslování.
 *
 * Je to tentýž důvod jako u `web/lib/rozjizdky-tabule.ts`, odkud se tahle
 * pravidla berou: kdy procedura běží a kolik zbývá je pravidlo, ne kreslení,
 * a musí to jít ověřit bez telefonu (`app/testy/start.test.ts`). V mocku se
 * to nedá zahlédnout, protože tam žádná rozjížďka na start nečeká.
 *
 * <b>Proč to není sdílený modul s webem.</b> Appka a web nemají společný
 * balíček se zdrojovým kódem — sdílí se jen typy z OpenAPI
 * (`packages/api-client/generuj.sh`). Pravidla jsou tu proto zapsaná
 * znovu a testy obou stran hlídají, že říkají totéž; sdílení by znamenalo
 * nový balíček v buildu appky, a ten se do ní musí dostat přes EAS.
 */

/** Rozjížďka tak, jak ji vydává detail závodu — jen to, co odpočet potřebuje. */
export type RozjizdkaProOdpocet = {
  cislo: number;
  startV: string | null;
  stav: 'Planovana' | 'Probiha' | 'Dokoncena' | 'Zrusena';
  /**
   * Kdy byl vyvěšen první opakovač, pokud ještě visí (ZPJ 29.2).
   * Chybí u starší odpovědi API.
   */
  opakovacOd?: string | null;
};

/**
 * Jak dlouho před startem běží procedura, ve vteřinách, když to regata
 * neřekne jinak.
 *
 * Pětka je obvyklý začátek (výzvové znamení), ale <b>je to jen výchozí
 * hodnota</b>: ZPJ 26 k ní má hvězdičku *„nebo tak, jak je stanoveno ve
 * vypsání závodu nebo v plachetních směrnicích"*, takže délka je parametr
 * regaty (`Zavod.DelkaProceduryMin`, nález R12 oponentury rozhodčího).
 * Detail závodu ji vydává jako `delkaProceduryMin`; tahle konstanta platí
 * jen tam, kde ji API ještě nedalo — tedy u starší odpovědi.
 */
export const PROCEDURA_S = 5 * 60;

/** Kolik vteřin uplynulo od startu; záporné číslo znamená „do startu". */
export function odStartu(startV: string | null, ted: number): number | null {
  if (!startV) return null;
  const t = Date.parse(startV);
  return Number.isFinite(t) ? Math.round((ted - t) / 1000) : null;
}

/** `5:00`, `0:07` — vždy kladně, znaménko si nese význam jinde. */
export function mmss(vterin: number): string {
  const s = Math.abs(Math.round(vterin));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Jak dlouho se jede: `12:38`, a nad hodinu `1:04:11`.
 *
 * <b>Odpočet a trvání nejsou totéž.</b> Odpočet je vždycky krátký, kdežto
 * rozjížďka může jet hodiny — a `mmss` by z toho udělalo `2845:13`, což
 * je číslo, které se ani nevejde do rámečku, ani se nedá přečíst.
 */
export function trvani(vterin: number): string {
  const s = Math.abs(Math.round(vterin));
  const hodin = Math.floor(s / 3600);
  if (hodin === 0) return mmss(s);
  const minut = Math.floor((s % 3600) / 60);
  return `${hodin}:${String(minut).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Co se zrovna děje na startu.
 *
 * <ul>
 *   <li><b>ceka</b> — rozjížďka má čas startu, ale procedura ještě neběží.</li>
 *   <li><b>procedura</b> — odpočet běží, `doStartuS` je kladné.</li>
 *   <li><b>jede</b> — po startu; `odStartuS` říká, jak dlouho se jede.</li>
 *   <li><b>bezCasu</b> — rozjížďka je na programu, ale čas startu nemá.
 *       Takhle v datech vypadá odložená rozjížďka (ZPJ 27.3).</li>
 *   <li><b>opakovac</b> — visí první opakovač po všeobecném odvolání
 *       (ZPJ 29.2). <b>Žádný čas startu neexistuje</b>, a to je správně:
 *       nový běží od okamžiku, kdy komise opakovač svěsí. `visiS` říká,
 *       jak dlouho už visí — jediné číslo, které v tom stavu jde
 *       odpočítávat.</li>
 * </ul>
 */
export type StavStartu =
  | { druh: 'ceka'; cislo: number; startV: string }
  | { druh: 'procedura'; cislo: number; startV: string; doStartuS: number }
  | { druh: 'odstartovano'; cislo: number; odStartuS: number }
  | { druh: 'jede'; cislo: number; odStartuS: number }
  | { druh: 'bezCasu'; cislo: number }
  | { druh: 'opakovac'; cislo: number; opakovacOd: string; visiS: number };

/**
 * Nejdelší jízda, která ještě dává smysl.
 *
 * Dvacetičtyřhodinovka se jede *„klidně 30 h i s tou přípravou a dojezdy"*
 * (Filip, 24. 10. 2026), takže mez musí být velkorysá. Co běží déle,
 * není jízda — je to <b>rozjížďka, kterou nikdo neuzavřel</b>.
 */
export const NEJDELSI_JIZDA_S = 30 * 3600;

/**
 * Běží ta rozjížďka tak dlouho, že to není jízda, ale zapomenutý záznam?
 *
 * <b>Změřeno 29. 10. 2026 na skutečných datech:</b> regata Jarní vítr měla
 * rozjížďku ve stavu „probíhá" od 27. 10., tedy 47 hodin. Odpočet další
 * rozjížďky by se kvůli ní <b>nikdy neukázal</b> — běžící přebíjí
 * plánovanou — a panel místo něj hlásil „Rozjížďka 4 jede 2845:13".
 *
 * Rozjížďka bez času startu se za zapomenutou nepovažuje: o jejím stáří
 * nic nevíme a tvrdit, že je zapomenutá, by bylo domýšlení.
 */
function jeZapomenuta(r: RozjizdkaProOdpocet, ted: number): boolean {
  const od = odStartu(r.startV, ted);
  return od !== null && od > NEJDELSI_JIZDA_S;
}

/**
 * Která rozjížďka je právě na řadě a v jakém je stavu — nebo `null`, když
 * se na startu nic neděje.
 *
 * <b>Běžící rozjížďka přebíjí plánovanou.</b> Kdyby se díval jen na
 * plánované, ukazoval by odpočet další rozjížďky zatímco předchozí jede,
 * a to je na vodě ta horší zpráva: rozhodčí potřebuje vidět, co má pod
 * rukama teď.
 *
 * Z plánovaných se bere ta <b>nejbližší v čase</b>, ne první v seznamu:
 * pořadí v poli je podle čísla rozjížďky a odložená třetí může mít start
 * dřív než čtvrtá.
 */
export function stavStartu(
  rozjizdky: readonly RozjizdkaProOdpocet[],
  ted: number,
  /** Délka procedury té regaty ve vteřinách; bez ní platí pětka. */
  delkaS: number = PROCEDURA_S,
): StavStartu | null {
  // <b>Visící opakovač přebíjí všechno.</b> Je to nejakutnější věc na
  // startu — pole se vrací za čáru a čeká se, až komise opakovač svěsí
  // — a v datech se nepozná ničím jiným: rozjížďka je `Planovana` bez
  // času startu, tedy k nerozeznání od odložené. Bez téhle věty by
  // panel po odvolání hlásil „bez času startu" a nabízel spuštění
  // procedury, které server odmítne.
  const opakovac = rozjizdky.find((r) => r.stav !== 'Zrusena' && r.opakovacOd);
  if (opakovac) {
    const od = Date.parse(opakovac.opakovacOd!);
    return {
      druh: 'opakovac',
      cislo: opakovac.cislo,
      opakovacOd: opakovac.opakovacOd!,
      visiS: Number.isFinite(od) ? Math.max(0, Math.round((ted - od) / 1000)) : 0,
    };
  }

  const bezi = rozjizdky.find(
    (r) => r.stav === 'Probiha' && !jeZapomenuta(r, ted),
  );
  if (bezi) {
    const od = odStartu(bezi.startV, ted);
    return { druh: 'jede', cislo: bezi.cislo, odStartuS: od !== null && od > 0 ? od : 0 };
  }

  let nejblizsi: { r: RozjizdkaProOdpocet; od: number } | null = null;
  for (const r of rozjizdky) {
    if (r.stav !== 'Planovana') continue;
    const od = odStartu(r.startV, ted);
    if (od === null) continue;

    // Start padl, ale rozjížďka je v datech pořád „plánovaná" — appka
    // serveru teprve říká, že se jede, nebo se to zrovna nepovedlo
    // odeslat. Miloš (nahrávka 21): *„pokud ty dlaždice nevyužiju, tak
    // by se měla objevit kolonka start nebo odstartováno."* Panel to
    // drží; po `NEOHLASENY_START_S` to přestává být čerstvý start
    // a stává se zapomenutým časem, na který se nečeká.
    if (od >= 0) {
      if (od <= NEOHLASENY_START_S) {
        return { druh: 'odstartovano', cislo: r.cislo, odStartuS: od };
      }
      continue;
    }
    if (!nejblizsi || od > nejblizsi.od) nejblizsi = { r, od };
  }
  if (!nejblizsi) {
    // <b>Rozjížďka bez času startu — tím končí odložení.</b> ZPJ 27.3 nový
    // čas nedopočítává, takže `Procedura.NovyStart` vrací u odložení
    // `null` a rozjížďka zůstane plánovaná bez času. Dokud tenhle stav
    // nebyl, panel po odložení <b>zmizel celý</b> a rozhodčí neměl čím
    // pokračovat (Filip, 29. 10. 2026).
    //
    // <b>Neříká se tomu „odložená".</b> V datech je odložená rozjížďka
    // nerozeznatelná od té, které čas nikdo nenastavil: obě jsou
    // `Planovana` se `startV: null` a server si odložení nikam nepíše —
    // `Rozjizdka` má jen `OpakovanychStartu`, a to roste při odvolání.
    // Tvrdit „odložená" by tedy bylo domýšlení.
    //
    // Je to <b>poslední možnost</b>, až když žádná rozjížďka nemá
    // použitelný čas: čas v ruce je vždycky ta bližší zpráva.
    const bezCasu = rozjizdky.find((r) => r.stav === 'Planovana' && !r.startV);
    return bezCasu ? { druh: 'bezCasu', cislo: bezCasu.cislo } : null;
  }

  const doStartu = -nejblizsi.od;
  const startV = nejblizsi.r.startV!;
  return doStartu <= delkaS
    ? { druh: 'procedura', cislo: nejblizsi.r.cislo, startV, doStartuS: doStartu }
    : { druh: 'ceka', cislo: nejblizsi.r.cislo, startV };
}

/**
 * Kdy procedura začne, v místním čase.
 *
 * Zóna je napevno pražská, ne telefonova: regata se jede na Orlíku a čas
 * má říkat tamní i tomu, kdo má v telefonu jinou zónu — a test pak dává
 * stejný výsledek kdekoli. Totéž dělá tabule.
 */
export function zacatekProcedury(startV: string, delkaS: number = PROCEDURA_S): string {
  return hodina(Date.parse(startV) - delkaS * 1000);
}

/**
 * <b>Hodina startu</b>, jak ji kreslí návrh — „start ve 14:00" v panelu
 * čekání i „start 14:00" v rohu odpočtu. Odpočet říká, za jak dlouho;
 * tohle říká, na kolik. Rozhodčí to druhé potrřebuje, protože se podle
 * něj domlouvá s ostatními na břehu, ne podle zbývajících vteřin.
 */
export function casStartu(startV: string): string {
  return hodina(Date.parse(startV));
}

/**
 * <b>Čas startu na panel, i se vteřinami</b> (srovnání startu, bod 3,
 * Filip 10. 12. 2026). Procedura spuštěná rukou v 17:16:06 startuje
 * v 17:21:06 a „start 17:21" by posádce, která si podle hlášení do
 * megafonu nařizuje stopky, ujel o vteřiny. Start na celou minutu zůstává
 * bez vteřin. Hlas čte `casStartu` dál — tohle je jen pro oči.
 */
export function casStartuPresne(startV: string): string {
  return hodinaPresne(Date.parse(startV));
}

/**
 * Začátek procedury na nadpis čekacího panelu, i se vteřinami — ze
 * stejného důvodu jako `casStartuPresne` (Filip 10. 12. 2026). Věta
 * pro hlas a upozornění zůstává na minuty (`zacatekProcedury`).
 */
export function zacatekProceduryPresne(startV: string, delkaS: number = PROCEDURA_S): string {
  return hodinaPresne(Date.parse(startV) - delkaS * 1000);
}

function hodinaPresne(kdy: number): string {
  const s = Math.floor(kdy / 1000) % 60;
  if (s === 0) return hodina(kdy);
  return new Intl.DateTimeFormat('cs-CZ', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Prague',
  }).format(new Date(kdy));
}

/**
 * <b>Čas startu z rozpravy</b> (nález K6) — „11:00" na dnešek, v ms.
 *
 * Tohle je ten úkon, kterým rozprava v datech existuje: zapsaný plánovaný
 * čas první rozjížďky. Vlastní kolonku nemá schválně, aby nevznikl druhý
 * úkon o tomtéž, který jde zapomenout (R39).
 *
 * <b>Zóna je pražská, ne telefonova</b>, stejně jako u {@link casStartu}
 * a na tabuli: regata se jede na Orlíku a „jedenáct" znamená jedenáct tam,
 * i když má někdo v telefonu jinou zónu.
 *
 * Vrací `null` u tvaru, který není čas, u hodiny mimo rozsah a u času,
 * který už <b>minul</b>. To poslední je podstatné: plánovaný start je ten,
 * který ještě nenastal — čas v minulosti by server vzal jako skutečné
 * odstartování (`ZapisSprava`: `planovany = kdy > ted`), tedy by pustil
 * lodě na trať, kterou nikdo nepotvrdil.
 *
 * <b>Den se nepřeklápí na zítřek.</b> Kdo ve dvě odpoledne napíše „10:00",
 * se nejspíš přepsal — a tiché přesunutí startu na zítřek je horší odpověď
 * než odmítnutí, protože by se o něm nikdo nedozvěděl.
 */
export function casRozpravy(zadano: string, ted: number): number | null {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(zadano.trim());
  if (!m) return null;

  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh > 23 || mm > 59) return null;

  const dnes = castiPrahy(ted);
  // První odhad: ten den a čas, jako kdyby byla zóna UTC. Pak se dvakrát
  // opraví podle toho, jakou hodinu odhad v Praze opravdu dává — dvě
  // kola stačí, protože posun se během dne mění nejvýš o hodinu a druhé
  // kolo chytá i tu hodinu, kdy se přechází na letní čas.
  let kdy = Date.UTC(dnes.rok, dnes.mesic - 1, dnes.den, hh, mm, 0, 0);
  for (let i = 0; i < 2; i += 1) {
    const vidi = castiPrahy(kdy);
    const rozdil = (vidi.hodina - hh) * 60 + (vidi.minuta - mm);
    if (rozdil === 0) break;
    kdy -= rozdil * 60_000;
  }

  return kdy > ted ? kdy : null;
}

/** Na co se okamžik rozpadne v pražské zóně. */
function castiPrahy(kdy: number): {
  rok: number; mesic: number; den: number; hodina: number; minuta: number;
} {
  const casti = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Prague',
    hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(kdy));

  const kus = (druh: string) => Number(casti.find((c) => c.type === druh)?.value ?? '0');
  return {
    rok: kus('year'),
    mesic: kus('month'),
    den: kus('day'),
    // `hour12: false` dává v některých prostředích „24" místo „00".
    hodina: kus('hour') % 24,
    minuta: kus('minute'),
  };
}

function hodina(kdy: number): string {
  return new Intl.DateTimeFormat('cs-CZ', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Prague',
  }).format(new Date(kdy));
}

/**
 * Fáze startovní procedury podle ZPJ 26.
 *
 * <b>Signály nejsou každou minutu.</b> Pravidlo zná čtyři okamžiky —
 * vyzývací znamení, přípravné znamení, jedna minuta a start — a mezi
 * přípravným znamením a poslední minutou jsou **tři minuty ticha**.
 * Odpočet rozdělený na stejné minuty by tedy sliboval kroky, které se
 * nekonají.
 *
 * <ul>
 *   <li><b>vyzva</b> — od začátku procedury do přípravného znamení.
 *       U pětiminutovky trvá minutu, u delší procedury víc: variabilní
 *       je jen začátek, zbytek pravidlo přibíjí ke startu.</li>
 *   <li><b>priprava</b> — od čtvrté minuty do konce druhé.</li>
 *   <li><b>minuta</b> — poslední minuta, od spuštění přípravné vlajky.</li>
 * </ul>
 */
export type FazeProcedury = 'vyzva' | 'priprava' | 'minuta';

/** Přípravné znamení padne čtyři minuty před startem (ZPJ 26). */
export const PRIPRAVNE_S = 4 * 60;

/** Přípravná vlajka se spouští minutu před startem (ZPJ 26). */
export const MINUTA_S = 60;

/** Ve které fázi procedura je, když do startu zbývá `doStartuS` vteřin. */
export function fazeProcedury(doStartuS: number): FazeProcedury {
  if (doStartuS <= MINUTA_S) return 'minuta';
  if (doStartuS <= PRIPRAVNE_S) return 'priprava';
  return 'vyzva';
}

/** Jeden úsek procedury k vykreslení: jak je dlouhý a kolik z něj uběhlo. */
export type UsekProcedury = {
  faze: FazeProcedury;
  /** Délka úseku ve vteřinách; podle ní se dělí šířka na obrazovce. */
  delkaS: number;
  /** Kolik z úseku uběhlo, 0 až 1. */
  hotovo: number;
};

/**
 * Úseky procedury pro pruh odpočtu — <b>nestejně dlouhé</b>, protože
 * takové jsou i v pravidlech.
 *
 * U pětiminutovky vyjde poměr 1 : 3 : 1. U delší procedury roste jen
 * první úsek; u kratší než čtyři minuty vyzývací fáze zmizí úplně,
 * protože přípravné znamení by padlo dřív než ona.
 */
export function usekyProcedury(
  doStartuS: number,
  delkaS: number = PROCEDURA_S,
): UsekProcedury[] {
  const vyzvaS = Math.max(0, delkaS - PRIPRAVNE_S);
  const pripravaS = Math.max(0, Math.min(delkaS, PRIPRAVNE_S) - MINUTA_S);
  const minutaS = Math.min(delkaS, MINUTA_S);

  const ubehlo = delkaS - doStartuS;
  let zacatek = 0;

  return ([
    { faze: 'vyzva' as const, delkaS: vyzvaS },
    { faze: 'priprava' as const, delkaS: pripravaS },
    { faze: 'minuta' as const, delkaS: minutaS },
  ])
    .filter((u) => u.delkaS > 0)
    .map((u) => {
      const hotovo = Math.max(0, Math.min(1, (ubehlo - zacatek) / u.delkaS));
      zacatek += u.delkaS;
      return { ...u, hotovo };
    });
}

/**
 * Jak dlouho po startu ještě platí klid na práci.
 *
 * Pět minut (Filip, 29. 10. 2026). Není to konec rozhodčího práce, ale
 * konec té části, kde každá vteřina něco znamená: po startu se řeší
 * předčasné starty a případné odvolání, a teprve pak se dá zvednout
 * telefon.
 */
export const PO_STARTU_NERUSIT_S = 5 * 60;

/**
 * O kolik dřív než procedura začíná klid na telefonu.
 *
 * Minutu (Filip, 29. 10. 2026): appka v ní ohlásí, že se přepíná do
 * *Nerušit*, a pak že procedura za chvíli začne. Totéž číslo má partitura
 * jako `PREDEHRA_S` — kdyby se rozešla, telefon by ztichl dřív nebo
 * později, než o tom řekne.
 */
export const PREDEHRA_KLIDU_S = 60;

/**
 * Jak dlouho po padnutí startu platí, že se rozjížďka zrovna rozjela.
 *
 * Patnáct minut. Kratší by panel sebralo rozhodčímu, kterému se ohlášení
 * startu nepovedlo odeslat (na vodě vypadlý signál); delší by z něj
 * udělalo pomník nad rozjížďkou, kterou nikdo nikdy nerozjel.
 */
export const NEOHLASENY_START_S = 15 * 60;

/**
 * Má teď telefon mlčet?
 *
 * <b>Okno od zahájení procedury do pěti minut po startu</b> — tedy přesně
 * ta chvíle, kdy *„Milošovi zavolá manželka a udělá to z něj blbce před
 * celým soutěžním polem"* (Filip, 29. 10. 2026). Mimo ně se režim telefonu
 * nemění: vypnout rozhodčímu vyzvánění na celý den by byla medvědí služba.
 *
 * <b>Je to pravidlo, ne přepínač.</b> Zapnout *Nerušit* umí jen Android;
 * na iPhonu je to systémové nastavení, do kterého aplikace nesmí. Tahle
 * funkce říká jen, kdy by to mělo platit — kdo a jak to provede, je věc
 * platformy (viz `docs/APPKA-PORADI-PRACI.md`).
 */
export function maBytKlid(
  stav: StavStartu | null,
  ted: number = Date.now(),
  /** Délka procedury té regaty ve vteřinách; bez ní platí pětka. */
  delkaS: number = PROCEDURA_S,
): boolean {
  if (!stav) return false;
  // Bez času startu není kdy ztichnout: procedura nemá začátek, od
  // kterého by se okno klidu odměřilo.
  if (stav.druh === 'bezCasu') return false;
  // Visící opakovač taky ne: nový start začne až jeho svěšením, takže
  // žádná procedura se nechystá a telefon nemá proč ztichnout.
  if (stav.druh === 'opakovac') return false;
  if (stav.druh === 'procedura') return true;
  if (stav.druh === 'jede' || stav.druh === 'odstartovano')
    return stav.odStartuS <= PO_STARTU_NERUSIT_S;

  // Čeká se. Klid začíná o minutu dřív než procedura, aby appka stihla
  // ohlásit, že se přepíná (Filip, 29. 10. 2026) — rozhodčí tak ví, že
  // telefon ztichne, a nepřekvapí ho to uprostřed hovoru.
  const od = odStartu(stav.startV, ted);
  if (od === null) return false;
  const doZahajeni = -od - delkaS;
  return doZahajeni <= PREDEHRA_KLIDU_S;
}

/**
 * Jedna věta pod odpočet. <b>Prázdné znamená „jen číslo"</b> — dokud se
 * nestartuje, nemá co dodat.
 */
export function popisStartu(stav: StavStartu | null): string | null {
  if (!stav) return null;
  if (stav.druh === 'jede') return `Rozjížďka ${stav.cislo} jede ${trvani(stav.odStartuS)}`;
  if (stav.druh === 'odstartovano')
    return `Rozjížďka ${stav.cislo} — start padl před ${trvani(stav.odStartuS)}`;
  if (stav.druh === 'procedura') return `Rozjížďka ${stav.cislo} startuje`;
  if (stav.druh === 'bezCasu') return `Rozjížďka ${stav.cislo} — bez času startu`;
  if (stav.druh === 'opakovac')
    return `Rozjížďka ${stav.cislo} — visí první opakovač`;
  return `Rozjížďka ${stav.cislo} — procedura začne ve ${zacatekProcedury(stav.startV)}`;
}

/**
 * <b>Čím se rozjížďka zastaví.</b> Filip, 29. 10. 2026: *„a jak se to
 * zastaví?"* — a odpověď dosud byla „nijak": appka umí jen
 * `Spustit`, takže rozhodčí, kterému se na startovní linii něco pokazí,
 * neměl v telefonu nic než odpočet, který mu běží dál.
 *
 * <b>Dva různé úkony, ne jedno „zrušit".</b> Pravidla je rozlišují podle
 * toho, zda už padl start, a liší se i tím, jaký čas z nich vyjde:
 * <ul>
 *   <li><b>Odložení</b> (ZPJ 27.3, vlajka AP) jde jen <i>před</i> startem
 *       a čas se po něm volí znovu — nedopočítává se.</li>
 *   <li><b>Všeobecné odvolání</b> (ZPJ 29.2, vlajka Prvního zástupce) jde
 *       jen <i>po</i> startu a je to opakování startu podle ZPJ 36.</li>
 * </ul>
 * Kdyby appka nabízela obojí vždycky, startér by si v tlačítkách vybíral
 * podle jména, ne podle toho, co se stalo. Totéž pravidlo hlídá server
 * (`Procedura.ProcNejde`); tady je proto, aby se nenabízelo tlačítko,
 * které server odmítne.
 */
export type UkonStartu = 'Odlozit' | 'Odvolat';

/**
 * Co panel umí poslat: obě dlaždice a <b>svěšení prvního opakovače</b>.
 *
 * Svěšení dlaždice není a nemá být. Není to volba mezi úkony — je to
 * jediné pokračování stavu, do kterého appku dostalo odvolání, a kdyby
 * stálo v mřížce vedle odkladu, vypadalo by jako třetí možnost, kterou
 * si startér vybírá.
 */
export type UkonPanelu = UkonStartu | 'OpakovacDolu';

/** Co se dá s tímhle stavem udělat. Prázdné znamená „nic se nestartuje". */
export function ukonyStartu(stav: StavStartu | null): UkonStartu[] {
  if (!stav) return [];
  // Bez času startu není co odložit ani co odvolat; totéž odpoví server
  // (`Procedura.ProcNejde`: *„Rozjížďka nemá nastavený čas startu, takže
  // není co odložit."*). Odtud se startuje tlačítkem, ne úkonem.
  if (stav.druh === 'bezCasu') return [];
  // <b>Dokud opakovač visí, žádná dlaždice.</b> Odložit nejde (AP se nad
  // visícím opakovačem nevyvěšuje a rozjížďka nemá čas, co by se
  // odkládal) a odvolat už je odvolané. Panel místo nich nabízí jediné
  // pokračování — svěsit. Totéž odmítne server (`Procedura.ProcNejde`).
  if (stav.druh === 'opakovac') return [];
  // Před startem se odkládá — i když procedura ještě nezačala, čas startu
  // už existuje a lodě se k němu chystají.
  if (stav.druh === 'ceka' || stav.druh === 'procedura') return ['Odlozit'];
  // Po startu se odvolává. Zapomenutý čas (stav `jede` po mnoha hodinách)
  // sem patří taky: i takovou rozjížďku je čím vrátit na start.
  return ['Odvolat'];
}

/**
 * <b>Proč se rozjížďka ruší</b> — nabídka, ne volné pole (nález R17:
 * rozhodnuto doplnit nejčastější důvody na výběr, *„aby to nemusel
 * psát"*).
 *
 * Není to vymyšlený seznam: ZPJ 32.1 vyjmenovává, kdy komise smí
 * rozjížďku přerušit, a tyhle čtyři jsou jeho body. Páté *„jiný důvod"*
 * tam je taky — a tady zůstává jako možnost napsat vlastní větu, aby
 * nabídka nenutila vybrat něco, co se nestalo.
 */
export const DUVODY_ZRUSENI = [
  'Nedostatek větru',
  'Počasí',
  'Chybějící nebo posunutá značka',
  'Bezpečnost',
] as const;

/** Jak se ten úkon jmenuje na tlačítku — termínem, který rozhodčí zná. */
export function nazevUkonu(ukon: UkonStartu): string {
  return ukon === 'Odlozit' ? 'Odložit start' : 'Všeobecné odvolání';
}

/**
 * Co se stane, až to zmáčkne. <b>Věta do potvrzení</b>, ne nápověda:
 * Filip, 28. 10. 2026 o nevratných úkonech — *„dej to nějak, aby se do
 * toho nahodou nekleplo a dej tam potvrzení."*
 */
export function dusledekUkonu(ukon: UkonStartu): string {
  return ukon === 'Odlozit'
    ? 'Odpočet se zruší. Nový čas si řekni rovnou, nebo nech pole prázdné '
      + 'a doplň ho, až bude jasno (ZPJ 27.3).'
    : 'Vyvěsí se první opakovač a pole se vrací za startovní čáru. Nový '
      + 'čas zatím žádný není — běží teprve od chvíle, kdy opakovač svěsíš '
      + '(ZPJ 29.2). Počítá se jako opakovaný start (ZPJ 36).';
}

/**
 * Kolik vteřin zbývá do startu podle stavu panelu; záporné je po startu.
 *
 * <b>Jedno číslo pro celé okno, nejen pro proceduru.</b> Partitura začíná
 * minutu před zahájením procedury a končí pět minut po startu
 * (`PREDEHRA_KLIDU_S`, `PO_STARTU_NERUSIT_S`), takže hlas potřebuje čas
 * i ve stavech, které žádný odpočet nekreslí — `ceka` ho má ve `startV`,
 * `odstartovano` a `jede` v `odStartuS` s opačným znaménkem.
 *
 * `bezCasu` nemá od čeho měřit a vrací `null`: po odložení podle ZPJ 27.3
 * žádný start naplánovaný není.
 */
export function kolikDoStartu(stav: StavStartu | null, ted: number = Date.now()): number | null {
  if (!stav) return null;
  switch (stav.druh) {
    case 'ceka':
      return (Date.parse(stav.startV) - ted) / 1000;
    case 'procedura':
      return stav.doStartuS;
    case 'odstartovano':
    case 'jede':
      return -stav.odStartuS;
    case 'bezCasu':
    // Nový start ještě nezačal — běží teprve od svěšení opakovače, takže
    // není od čeho měřit a partitura hlasu nemá co ohlašovat.
    case 'opakovac':
      return null;
  }
}
