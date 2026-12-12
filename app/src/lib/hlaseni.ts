/**
 * Co appka u startu řekne a kdy zatroubí — partitura, ne přehrávač.
 *
 * <b>Appka je pomocník rozhodčího, dirigent</b> (Filip, 29. 10. 2026): drží
 * takt, zatímco rozhodčí dělá to své. Neurčuje, co platí — to dělá vizuální
 * znamení podle ZPJ 26 (*„Časy musejí být brány podle vizuálních znamení; na
 * nepřítomnost zvukového znamení nesmí být brán zřetel."*) a u poháru
 * plachetní směrnice, která si zvukovou signalizaci vyhlašuje zvlášť.
 *
 * <b>Houká s rozhodčím, ne místo něj</b> (Filip tamtéž: *„Houkat musí Miloš
 * stejně, ale telefon bude houkat s ním. Díky tomu se nemusí koukat na
 * displej, protože uslyší dirigenta, co má dělat."*). Hlášený odpočet je
 * proto <b>signál pro rozhodčího, kdy zmáčknout houkačku</b> — hlášení po
 * něm slyší posádky jako vedlejší účinek, ne jako hlavní účel. Odtud plyne
 * i délka <see cref="ODPOCET_S"/>: musí stačit na reakci ruky, ne jen na
 * přečtení věty.
 *
 * <b>Proto je to tabulka, ne natvrdo zapsaný sled.</b> Směrnice dnes vypisuje
 * jediný zvuk — *„Zrušení rozjížďky: dva dlouhé zvuky"* — a ten se od ZPJ
 * (tři zvuky u vlajky N) liší. Co se troubí, je tedy vlastnost regaty a musí
 * jít změnit, aniž by se sahalo do appky.
 *
 * Pravidla zvlášť od přehrávání: tahle část se dá ověřit bez telefonu
 * i bez reproduktoru (`app/testy/hlaseni.test.ts`).
 */

import { MINUTA_S, PO_STARTU_NERUSIT_S, PRIPRAVNE_S, PROCEDURA_S } from './start';

/** Jak se troubí. */
export type Troubeni = 'kratce' | 'dlouze';

/**
 * Jak dlouho který klakson troubí, v milisekundách.
 *
 * <b>Musí sedět se zvuky v `assets/zvuky/`</b>, protože hlášení po
 * troubení čeká přesně tuhle dobu — kratší číslo pustí větu pod klakson,
 * kde ji nikdo neuslyší. Hlídá to `app/testy/zvuky.test.ts`, který čte
 * délku rovnou ze souborů.
 */
export const DELKA_TROUBENI_MS: Record<Troubeni, number> = {
  kratce: 1720,
  dlouze: 4120,
};

/**
 * Jak dlouho zní <b>ping</b>, kterým se ohlašuje odklad a všeobecné
 * odvolání (`scripts/ping.py`), v milisekundách.
 *
 * <b>Ping není zvukové znamení.</b> Znamení u startu jsou vyhlášená
 * a plachetní směrnice poháru vypisuje jediné — *„Zrušení rozjížďky:
 * dva dlouhé zvuky"* (R23). Odklad ani odvolání v ní nejsou, takže
 * klakson by u nich vyhlašoval něco, co nikdo nevyhlásil, a na vodě by
 * se pletl s tím, co platí (Filip, 8. 11. 2026: *„jinak by se to pletlo
 * s oficiálním signálem"*). Ping je upozornění pro rozhodčího, že úkon
 * prošel — a hlášení po něm říká co.
 *
 * Stejně jako u troubení platí, že se hlášení pouští až po něm: sedět
 * se souborem to musí, a hlídá to `testy/zvuky.test.ts`.
 */
export const DELKA_PINGU_MS = 300;

/**
 * <b>Čas, který jde vyslovit</b> — „15:06" se čte nesrozumitelně
 * (Filip, 8. 11. 2026: *„pak je ten čas nesrozumitelně"*). Dvojtečka
 * není slovo a syntéza si s ní poradí pokaždé jinak; „patnáct hodin
 * šest minut" je jednoznačné i z kapsy.
 *
 * Celá hodina se čte bez minut: *„v patnáct hodin"*. Minuta jedna
 * zůstává jako „1 minut" schválně — čeština by chtěla „minutu", ale
 * syntéza tvar nečasuje a rozhodčí u vody rozumí číslu, ne skloňování.
 *
 * Bere „HH:MM" i „H:MM"; co není čas, vrátí `null` a volající větu
 * o čase vynechá, místo aby přečetl nesmysl.
 */
export function casHlasem(hhmm: string): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const hodin = Number(m[1]);
  const minut = Number(m[2]);
  if (hodin > 23 || minut > 59) return null;
  return minut === 0 ? `${hodin} hodin` : `${hodin} hodin ${minut} minut`;
}

/** Jedna věc, která se má stát v určitý čas před startem. */
export type Znameni = {
  /** Kolik vteřin před startovním znamením; 0 je start. */
  vterinDoStartu: number;
  /** Co se řekne nahlas. Prázdné znamená „jen zatroubit". */
  rekni: string;
  /** Čím se zatroubí, nebo `null`, když se jen mluví. */
  troubi: Troubeni | null;
};

/**
 * Odpočet, který hlas odříká před každým znamením.
 *
 * <b>Začíná pět vteřin předem a končí přesně na znamení</b> — „pět,
 * čtyři, tři, dva, jedna" a v tu vteřinu klakson.
 *
 * <b>Pět vteřin je minimum, ne ozdoba:</b> rozhodčí podle toho mačká
 * houkačku a ruka potřebuje čas na reakci. Kratší odpočet by ho nechal
 * zatroubit pozdě, delší by odvedl pozornost od vody.
 */
/**
 * <b>Co z okamžiku doopravdy zazní</b> podle toho, co má rozhodčí
 * zapnuté (ZPJ 26 říká, co se má stát; tohle říká, co z toho uslyší).
 *
 * <b>Pravidlo zvlášť od přehrávání</b>, jako všude jinde v appce: že
 * s vypnutým klaksonem nesmí zaznít troubení a s vypnutým hlasem ani
 * slovo, se musí dát ověřit bez telefonu (`app/testy/hlaseni.test.ts`).
 * Tichý telefon, který měl troubit, se pozná až na startovní linii.
 */
export function coZazni(
  okamzik: readonly Znameni[],
  zni: { mluvi: boolean; troubi: boolean },
): { troubeni: Troubeni | null; veta: string } {
  return {
    troubeni: (zni.troubi && okamzik.find((z) => z.troubi)?.troubi) || null,
    veta: (zni.mluvi && okamzik.find((z) => z.rekni)?.rekni) || '',
  };
}

/**
 * <b>Čím telefon zavibruje</b> v okamžiku partitury (Filip, 12. 12. 2026:
 * *„na sirénu a odpočet posledních sec"*).
 *
 * Vibrace je třetí volba vedle hlasu a klaksonu a nezávisí na nich:
 * telefon v kapse se dá cítit i tam, kde by klakson přes klubovnu zněl
 * jako znamení, které nikdo nedal. Proto se čte z <b>partitury</b>, ne
 * z toho, co zazní — u vypnutého klaksonu telefon vibrací pořád řekne,
 * kdy zmáčknout houkačku.
 *
 * <ul>
 *   <li><code>kratce</code> / <code>dlouze</code> — znamení procedury,
 *       stejně dlouhé jako klakson, který by zazněl;</li>
 *   <li><code>tik</code> — číslovka odpočtu pět až jedna;</li>
 *   <li><code>null</code> — jen věta (oznámení, předehra), nevibruje se.
 *       Vibrace u každé věty by z ní udělala šum, kterému se přestane
 *       věřit.</li>
 * </ul>
 */
export type Vibrace = Troubeni | 'tik';

export function coZavibruje(okamzik: readonly Znameni[], vibruje: boolean): Vibrace | null {
  if (!vibruje) return null;
  const troubi = okamzik.find((z) => z.troubi)?.troubi;
  if (troubi) return troubi;
  return okamzik.some((z) => CISLOVKY.includes(z.rekni)) ? 'tik' : null;
}

export const ODPOCET_S = 5;

/**
 * Číslovky odpočtu, každá na svou vteřinu.
 *
 * <b>Pět samostatných hlášení, ne jedna věta.</b> Jedna věta se pustí
 * pět vteřin předem a dozní, kdy dozní — podle toho, jak rychle telefon
 * mluví. Takhle padne každé číslo na svou vteřinu a poslední z nich na
 * tu, po které se troubí. To je rozdíl mezi metronomem a odhadem.
 */
const CISLOVKY = ['pět', 'čtyři', 'tři', 'dva', 'jedna'];

/**
 * Jak dlouho před znamením se ohlásí, co přijde a jakým tónem.
 *
 * Filip, 30. 10. 2026: *„jak upozorňuješ, co se bude hlásit, tak tam dodej,
 * když bude tón, tak jaký bude. Tím zajistíš, že Miloš bude vědět, co se
 * hlásí a jakým tónem, a pak 5 4 3 2 1."*
 *
 * <b>Proto je to zvlášť od odpočtu.</b> *„Jedna minuta, dlouhý tón"*
 * a hned nato *„pět, čtyři…"* by se do pěti vteřin nevešlo a odpočet by
 * se opozdil o celou větu. Deset vteřin dá hlasu čas domluvit a rozhodčímu
 * čas chytit houkačku dřív, než začne odpočet.
 */
export const OZNAMENI_S = 10;

/** Jak se v hlášení jmenuje ten který zvuk. */
function jakyTon(troubi: Troubeni): string {
  return troubi === 'dlouze' ? 'dlouhý tón' : 'krátký tón';
}

/** „Pět minut do startu, opakuji, pět minut do startu." */
function opakovane(veta: string): string {
  return `${veta}, opakuji, ${veta}`;
}

/** Minuty slovem; hlas čte číslici jinak než slovo a na vodě se to plete. */
function minut(kolik: number): string {
  const slovem: Record<number, string> = {
    1: 'Jedna minuta',
    2: 'Dvě minuty',
    3: 'Tři minuty',
    4: 'Čtyři minuty',
    5: 'Pět minut',
    6: 'Šest minut',
    10: 'Deset minut',
  };
  return slovem[kolik] ?? `${kolik} minut`;
}

/**
 * Jak dlouho před zahájením procedury si appka řekne o klid.
 *
 * Minutu (Filip, 29. 10. 2026). Ohlásí, že se přepíná do *Nerušit*, pak
 * že procedura začne — a teprve potom jede partitura. Rozhodčí tak ví,
 * že se telefon chystá ztichnout, a nepřekvapí ho to uprostřed hovoru.
 */
export const PREDEHRA_S = 60;

/** Kdy v předehře padne upozornění, že procedura za chvíli začne. */
export const OHLASENI_ZAHAJENI_S = 30;

/**
 * Celá partitura startovní procedury, od zahájení po start.
 *
 * Vrací znamení seřazená od nejranějšího; `vterinDoStartu` klesá k nule.
 * Délka procedury je vlastnost regaty (ZPJ 26 má u vyzývacího znamení
 * hvězdičku), ostatní okamžiky jsou pravidlem přibité ke startu.
 */
export function partitura(delkaS: number = PROCEDURA_S): Znameni[] {
  const znameni: Znameni[] = [];

  // Předehra: telefon řekne, že se chystá ztichnout, a pak že se začíná.
  // Troubí se v ní schválně nic — procedura ještě neběží a zvuk by
  // posádky poslal ke startu dřív, než má.
  znameni.push({
    vterinDoStartu: delkaS + PREDEHRA_S,
    rekni: 'Přepínám se do režimu Nerušit',
    troubi: null,
  });
  znameni.push({
    vterinDoStartu: delkaS + OHLASENI_ZAHAJENI_S,
    rekni: 'Za třicet vteřin bude zahájena startovní procedura',
    troubi: null,
  });

  const pridej = (vterin: number, veta: string, troubi: Troubeni) => {
    // Nejdřív co a jakým tónem, aby rozhodčí věděl, co bude mačkat…
    znameni.push({
      vterinDoStartu: vterin + OZNAMENI_S,
      rekni: `${veta}, ${jakyTon(troubi)}`,
      troubi: null,
    });
    // …pak odpočet po vteřinách, a na nule zvuk.
    CISLOVKY.forEach((cislovka, i) => {
      znameni.push({
        vterinDoStartu: vterin + CISLOVKY.length - i,
        rekni: cislovka,
        troubi: null,
      });
    });
    znameni.push({ vterinDoStartu: vterin, rekni: '', troubi });
  };

  // Vyzývací znamení. Začátek procedury — jediný okamžik, který se posouvá
  // s délkou; proto se do odpočtu hlásí jako „startovní procedura", ne
  // jako konkrétní počet minut.
  pridej(delkaS, 'Vyzývací znamení', 'kratce');
  znameni.push({
    vterinDoStartu: delkaS,
    rekni: opakovane(`${minut(Math.round(delkaS / 60))} do startu`),
    troubi: null,
  });

  // Přípravné znamení, čtyři minuty před startem. U procedury kratší než
  // čtyři minuty by padlo dřív než vyzývací, takže odpadá.
  if (delkaS > PRIPRAVNE_S) {
    pridej(PRIPRAVNE_S, 'Přípravné znamení', 'kratce');
    znameni.push({
      vterinDoStartu: PRIPRAVNE_S,
      rekni: opakovane(`${minut(PRIPRAVNE_S / 60)} do startu`),
      troubi: null,
    });
  }

  // Jedna minuta. Jediné znamení, které se podle ZPJ troubí dlouze —
  // přípravná vlajka jde dolů a od téhle chvíle platí minutové pravidlo.
  if (delkaS > MINUTA_S) {
    pridej(MINUTA_S, 'Jedna minuta', 'dlouze');
    znameni.push({
      vterinDoStartu: MINUTA_S,
      rekni: opakovane('Jedna minuta do startu'),
      troubi: null,
    });
  }

  // Startovní znamení.
  pridej(0, 'Start', 'kratce');
  znameni.push({ vterinDoStartu: 0, rekni: 'Start', troubi: null });

  // Konec okna klidu. Záporný čas znamená „po startu" — a tohle je jediné
  // znamení, které tam leží. Rozhodčí musí vědět, že telefon zase zvoní;
  // tichý návrat do normálu by znamenal, že nepozná zmeškaný hovor od
  // vypnutého telefonu.
  znameni.push({
    vterinDoStartu: -PO_STARTU_NERUSIT_S,
    rekni: 'Vypínám režim Nerušit',
    troubi: null,
  });

  return znameni.sort((a, b) => b.vterinDoStartu - a.vterinDoStartu);
}

/**
 * Co se má přehrát mezi dvěma tiky hodin.
 *
 * <b>Okno, ne rovnost.</b> Tik nepřijde přesně na vteřinu a appka může být
 * chvíli na pozadí; porovnání na rovnost by znamení tiše přeskočilo. Vrací
 * se tedy vše, co leží v (`doStartuPredchozi`, `doStartuTed`] — a pokud
 * appka prospala víc, dostane je všechna najednou a přehrávač si vybere.
 */
export function coPrehrat(
  doStartuPredchoziS: number,
  doStartuTedS: number,
  delkaS: number = PROCEDURA_S,
): Znameni[] {
  return partitura(delkaS).filter(
    (z) => z.vterinDoStartu <= doStartuPredchoziS && z.vterinDoStartu > doStartuTedS,
  );
}

/**
 * Jak pozdě se znamení ještě smí ozvat.
 *
 * <b>Pozdní hlášení je lež, ne zpoždění.</b> Appka může být na pozadí,
 * telefon uspaný, hovor dlouhý — a po návratu by `coPrehrat` vrátila
 * všechno, co se mezitím mělo říct. Odříkat „pět minut do startu" ve
 * chvíli, kdy zbývají tři, by rozhodčího poslalo zatroubit do prázdna.
 *
 * Tři vteřiny jsou tolerance na tik hodin a na rozjezd přehrávače, ne
 * lhůta na doběhnutí: co propadlo víc, propadlo.
 */
/**
 * <b>Nejbližší troubení, které teprve přijde</b> — vrací jeho
 * `vterinDoStartu`, nebo `null`, když už žádné nezbývá.
 *
 * Je to zkratka pro ukázkový režim, ne vlastnost startu: dovoluje
 * přeskočit čekání, aby se simulace dala ladit rychleji (Filip, 7. 11.
 * 2026). U vody se nepřeskakuje nic.
 */
export function dalsiTroubeni(doStartuS: number, delkaS: number = PROCEDURA_S): number | null {
  const hrany = partitura(delkaS)
    .filter((z) => z.troubi !== null)
    .map((z) => z.vterinDoStartu)
    .filter((v) => v < doStartuS);
  return hrany.length > 0 ? Math.max(...hrany) : null;
}

/**
 * <b>Znamení, která posádka slyší</b> — jméno a kolik vteřin před startem
 * padne (ZPJ 26). Odshora dolů, tedy od vyzývacího ke startovnímu.
 *
 * <b>Proč zvlášť od {@link partitura}.</b> Partitura je scénář pro hlas:
 * jméno znamení v ní stojí deset vteřin <i>před</i> troubením, protože se
 * rozhodčímu ohlašuje dopředu („Vyzývací znamení, krátce"), a na samotném
 * troubení je prázdný řetězec. Kdo se ptá „co padlo naposledy", potřebuje
 * dvojici jméno + okamžik, a tu partitura nenese ani v jednom řádku.
 *
 * Jména jsou krátká, jak je kreslí návrh (`Zavodnik-svetly.dc.html`:
 * *„Poslední znamení · Příprava"*). Hlas říká celá — *„přípravné
 * znamení"* —, protože mluví k rozhodčímu; tohle čte posádka na vodě,
 * kde se text do pruhu musí vejít vedle hodiny.
 */
export function znameniStartu(
  delkaS: number = PROCEDURA_S,
): { jmeno: string; vterinDoStartu: number }[] {
  const ven = [{ jmeno: 'Vyzývací', vterinDoStartu: delkaS }];
  // Tytéž dvě podmínky jako v partituře: u procedury kratší než čtyři
  // minuty by přípravné padlo dřív než vyzývací, a pod minutu nezbývá
  // ani minutové znamení.
  if (delkaS > PRIPRAVNE_S) ven.push({ jmeno: 'Příprava', vterinDoStartu: PRIPRAVNE_S });
  if (delkaS > MINUTA_S) ven.push({ jmeno: 'Jedna minuta', vterinDoStartu: MINUTA_S });
  ven.push({ jmeno: 'Start', vterinDoStartu: 0 });
  return ven;
}

/**
 * <b>Které znamení padlo naposledy</b>, nebo `null`, když procedura ještě
 * nezačala.
 *
 * Tohle je ta informace, podle které se posádka na vodě orientuje, když
 * houkačku neslyšela — ne čas, který teprve přijde. Počítá se z času
 * startu, takže nestojí žádný dotaz na server.
 */
export function posledniZnameni(
  doStartuS: number,
  delkaS: number = PROCEDURA_S,
): { jmeno: string; vterinDoStartu: number } | null {
  // Znamení padlo, když už je odpočet za ním; na vteřině samotné se
  // troubí, takže se počítá taky.
  const bylo = znameniStartu(delkaS).filter((z) => z.vterinDoStartu >= doStartuS);
  return bylo.length > 0 ? bylo[bylo.length - 1] : null;
}

/**
 * <b>O kolik vteřin posunout start</b>, aby do nejbližšího troubení
 * zbývalo <see cref="NASKOK_PRED_HRANOU_S"/>. `null`, když není co
 * přeskočit — buď už žádné troubení nezbývá, nebo je blíž než mez.
 */
export function kolikPreskocit(
  doStartuS: number,
  delkaS: number = PROCEDURA_S,
): number | null {
  const hrana = dalsiTroubeni(doStartuS, delkaS);
  if (hrana === null) return null;

  const cekani = doStartuS - hrana;
  // Pod mezí se nenabízí: čekat minutu a půl je součást zkoušky, a
  // bublina, která vyskočí pořád, se přestane číst.
  if (cekani <= NEJDELSI_CEKANI_S) return null;

  return cekani - NASKOK_PRED_HRANOU_S;
}

/**
 * <b>Nejdelší čekání, které se ještě nenabídne přeskočit.</b>
 *
 * Původně dvě minuty, což vynechalo tři ze čtyř čekání v pětiminutové
 * proceduře: výzva→příprava i minuta→start trvají shodou okolností
 * přesně minutu. Filip, 7. 11. 2026: *„do ukázky doplň ty zkracující
 * modaly a to i tam, kde je minuta."* Mez je proto 35 s — nad náskokem
 * (15 s) s rezervou, takže se nabízí jen tam, kde se dá ušetřit aspoň
 * dvacet vteřin, a nevyskakuje u zbytků, které stejně utečou.
 */
export const NEJDELSI_CEKANI_S = 35;

/**
 * Kolik vteřin před troubením se po přeskočení stojí. Patnáct, aby
 * stihlo <b>začít hlášení</b> — to jde deset vteřin předem, takže zbyde
 * pět na nadechnutí.
 */
export const NASKOK_PRED_HRANOU_S = 15;

export const NEJVIC_POZDE_S = 3;

/** Smí se tohle znamení ozvat, když do startu zbývá `doStartuTedS`? */
export function stiha(
  z: Znameni,
  doStartuTedS: number,
  nejvicPozdeS: number = NEJVIC_POZDE_S,
): boolean {
  return z.vterinDoStartu - doStartuTedS <= nejvicPozdeS;
}

/**
 * Co se má doopravdy ozvat mezi dvěma tiky — `coPrehrat` prosité časem.
 *
 * Vrací znamení <b>jednoho okamžiku</b>: toho nejpozdějšího, který ještě
 * stíhá. Když se appka vrátí z pozadí doprostřed procedury, platí to, co
 * platí teď — dohánět propadlá hlášení by rozhodčího poslalo troubit do
 * prázdna.
 *
 * <b>Jeden okamžik, ne jedno znamení,</b> a není to detail: v pátou minutu
 * i na startu má partitura dvě věci zároveň — klakson a větu. Vrátit jen
 * jednu by znamenalo, že se při běžném tiku buď netroubí, nebo nemluví.
 */
export function coOkamzik(
  doStartuPredchoziS: number,
  doStartuTedS: number,
  delkaS: number = PROCEDURA_S,
): Znameni[] {
  const stihaji = coPrehrat(doStartuPredchoziS, doStartuTedS, delkaS).filter((z) =>
    stiha(z, doStartuTedS),
  );
  if (stihaji.length === 0) return [];
  // `coPrehrat` řadí od nejranějšího; poslední je ten nejbližší teď.
  const kdy = stihaji[stihaji.length - 1].vterinDoStartu;
  return stihaji.filter((z) => z.vterinDoStartu === kdy);
}

/**
 * Nejbližší okamžik partitury, který teprve přijde — pokud je do
 * `oknoS` vteřin.
 *
 * <b>Proč se hledá dopředu a ne zpětně.</b> Panel tiká po vteřině, takže
 * znamení nalezené zpětně („co od minulého tiku propadlo") zazní až
 * s tím tikem, tedy až o vteřinu později. U odpočtu, podle kterého
 * rozhodčí mačká houkačku, je to vteřina, o kterou zatroubí pozdě.
 * Takhle se zvuk naplánuje <b>na svůj zlomek vteřiny</b>.
 *
 * Vrací celý okamžik, ne jedno znamení: na startu i v páté minutě leží
 * klakson a věta na témže čase.
 */
export function nejblizsiOkamzik(
  doStartuS: number,
  oknoS: number,
  delkaS: number = PROCEDURA_S,
): Znameni[] {
  // Čas klesá, takže „teprve přijde" znamená menší `vterinDoStartu`.
  const budouci = partitura(delkaS).filter(
    (z) => z.vterinDoStartu < doStartuS && z.vterinDoStartu >= doStartuS - oknoS,
  );
  if (budouci.length === 0) return [];

  const kdy = Math.max(...budouci.map((z) => z.vterinDoStartu));
  return budouci.filter((z) => z.vterinDoStartu === kdy);
}
