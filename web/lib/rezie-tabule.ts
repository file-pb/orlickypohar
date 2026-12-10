import type { Lod, Znacka } from "@/app/nacrt/mapa/plavba";
import { vzdalenostM } from "./geo.ts";
import { seradNaVode } from "./poradi-na-vode.ts";

/**
 * Co má tabule v kterou chvíli ukázat — pravidla zvlášť od kreslení.
 *
 * Je to tentýž důvod jako u `poradi-na-vode.ts`: kolik času stráví
 * režie na souboji, u bóje a v kolotoči je rozhodnutí, ne vykreslení, a
 * chce to umět změřit bez prohlížeče (`web/testy/rezie.test.ts`). Okem
 * se to z běžící tabule nespočítá — záběr se mění po minutách.
 */

/**
 * <b>Souboj se nevybírá podle pozice, ale podle toho, co mění</b>
 * (Filip, 4. 12. 2026).
 *
 * `SOUBOJ_DO_POZICE = 3` bylo špatné kritérium, ne špatně nastavená
 * hodnota: měřilo, *o kolikáté místo* jde, a to o hodnotě souboje neříká
 * nic. Změřeno na 2. rozjížďce Izolepy proti skutečnému sešitu
 * rozhodčího: ze všech prohození dvou sousedů <b>šestnáct v řadě od čela
 * nezměnilo v poháru vůbec nic</b>, protože se špice tříd pravidelně
 * střídá a prohodit dvě lodě z různých tříd neudělá s body nic. Jediná
 * tři prohození, která něco změnila, ležela mezi 17. a 20. místem — tam,
 * kam se filtr nedíval.
 *
 * Filip k tomu dodal důvod ze své domény: *„je to hobby regata, lodě
 * mají různou výkonnost, takže souboje se odehrávají i uprostřed pole
 * a napříč kategoriemi — pravidelní soupeři se potkávají na bojce, i když
 * v pořadí spolu nefigurují."*
 *
 * <b>Kapacita na to je.</b> Bez filtru vyšlo 33 prohození za rozjížďku;
 * při dnešních `FOCUS_SOUBOJE_S` 40 s je to 1 320 s, tedy 41 % rozjížďky
 * — pod rozpočtem, a reálně míň, protože plán drží jen jeden záběr
 * a prohození se překrývají. Filtr přestal být potřeba ve chvíli, kdy se
 * focus zkrátil na 40 s, a nikdo to nepřepočítal.
 *
 * Místo filtru žebříček: ze všech prohození v okně se bere to, které
 * <b>může</b> něco změnit, tedy uvnitř jedné kategorie — boduje se po
 * nich. Plný žebříček podle dopadu do poháru čeká na pořadí série před
 * dnešní zastávkou v `Snimek` (viz F2 v závěru konzilia).
 */
export const SOUBOJ_VE_TRIDE_NAPRED = true;
/**
 * Největší podíl rozjížďky, který smí zabrat souboj. Zbytek zbude na
 * dav u bóje a na kolotoč, aby se někdy dostalo i na lodě mimo čelo.
 */
export const SOUBOJ_STROP_PODIL = 0.5;
/**
 * Jak dlouho pak drží záběr na té dvojici.
 *
 * <b>Souboj nesmí vyplnit celou rozjížďku.</b> Změřeno 26. 10. 2026:
 * při devadesáti vteřinách a šesti pozicích zabral 69 % času, při
 * třech pozicích a čtyřiceti vteřinách vychází 43 % souboj, 28 % bóje
 * a 29 % kolotoč — a souboj o stupně vítězů zůstává to první, co režie
 * ukáže.
 */
export const FOCUS_SOUBOJE_S = 40;
/** Jak dlouho dostane každá dvojice v kolotoči. */
export const KOLOTOC_S = 60;
/**
 * <b>Dav u bóje</b> (Filip, 25. 10. 2026: *„diváka zajímá, jak jsou tady
 * před bójkou a jakou trasu volili"*). Kolik lodí musí být u téže značky
 * a jak blízko, aby to byla tlačenice a ne náhoda.
 *
 * Šedesát metrů je <b>rádius záběru</b> — vzdálenost, na které se trasy
 * kříží natolik, že to na mapě vypadá jako tlačenice. <b>Není to zóna
 * podle pravidel</b> a dřív to tady tak stálo: zóna je v ZPJ oblast do
 * tří délek trupu, u pole děleného na `Pod7m` a `Nad7m` tedy 21 až ~30 m
 * — třetina až polovina téhle vzdálenosti. A ohledy v ní neplatí plošně:
 * ZPJ 18.1(a) vyjímá lodě na protilehlých halzách na stoupačce, tedy
 * právě u návětrné bóje. Číslo zůstává, odůvodnění ne — z té věty by
 * při každém ladění rostlo špatné rozhodnutí.
 */
export const DAV_M = 60;
export const DAV_LODI = 3;
/**
 * <b>Dvě lodě uvnitř téhle vzdálenosti jsou u obratové značky dav taky.</b>
 * `DAV_LODI = 3` mělo odůvodnění „dvě jsou souboj", jenže souboj platí
 * jen do třetí pozice: dvě lodě překryté u bóje na osmém a devátém místě
 * nedostaly záběr žádný — a přitom je to nejčastější situace, ze které
 * se na vodě protestuje (ZPJ 18, místo u značky).
 */
export const DAV_BLIZKO_M = 30;
/**
 * <b>Do davu jen čerstvé polohy.</b> Dřív se bral poslední bod ≤ t bez
 * ohledu na stáří, takže tlačenici šlo postavit z pěti minut starých
 * poloh (`NEDOSTUPNA_PO_S` platilo jen při řazení pole) — pod plachtami
 * při čtyřech uzlech je to ~600 m a tabule hlásila dav tří lodí, které
 * tam dávno nebyly. Jeden odesílací cyklus telefonu je ~30 s.
 */
export const DAV_CERSTVA_S = 30;
/**
 * Kolik lodí z davu se nakonec ukáže.
 *
 * <b>Tlačenice u bóje bývá půl pole</b> — změřeno na nasazené tabuli:
 * u návětrné se rozsvítilo deset řádků z třiadvaceti, a to je
 * k nerozeznání od rozsvíceného ranku. Záběr proto vezme jen špičku,
 * ty nejdál na trati; na mapě je tím i těsnější.
 */
export const DAV_NEJVIC = 4;
/**
 * Jakmile dav vznikne, drží se, dokud u značky nezbydou míň než dvě lodě
 * ve <b>větším</b> okruhu. Bez téhle hystereze by loď kmitající kolem
 * hranice přepínala záběr sem a tam.
 */
export const DAV_DRZI_M = 110;

export type Duvod = "souboj" | "kolotoc" | "boje";
/**
 * Jeden záběr. <b>`od` a `do` jsou skutečné hranice záběru</b>, ne
 * násobky jeho délky: souboj začíná v čase prohození, což je číslo
 * z dat. Dohasínání se dřív počítalo z `cas % delka`, takže stopa zhasla
 * uprostřed záběru a na samotném střihu svítila naplno — přesně obráceně,
 * než mělo. Našli to nezávisle režie i efekty.
 */
export type Zaber = { lode: number[]; duvod: Duvod; od: number; do: number };
export type Prohozeni = { cas: number; nahoru: number; dolu: number; pozice: number };
export type Dojezd = { index: number; cas: number; postup: number } | null;

/** Po kolika vteřinách mlčení se loď bere jako nedostupná. */
export const NEDOSTUPNA_PO_S = 300;

/**
 * Plán záběrů pro celou rozjížďku, po deseti vteřinách.
 *
 * <b>Počítá se dopředu</b>, ne krok po kroku — jednak je to
 * deterministické (týž čas dá týž záběr), jednak kolotoč musí umět
 * navázat tam, kde ho souboj přerušil. K tomu se počítá čas strávený
 * mimo souboje, ne čas od startu.
 */
export function planRezie({
  lode,
  postupy,
  prohozeni,
  znacky,
  konec,
  dojezdy,
  focusSouboje = FOCUS_SOUBOJE_S,
}: {
  lode: Lod[];
  postupy: number[][];
  prohozeni: Prohozeni[];
  znacky: Znacka[];
  konec: number;
  /** Kdy která loď dojela — bez toho by režie řadila pole jinak než tabule. */
  dojezdy?: Dojezd[];
  /** Ladicí vstup; výchozí hodnota je ta, se kterou tabule běží. */
  focusSouboje?: number;
}): Map<number, Zaber> {

    const tridaLodi = new Map(lode.map((l) => [l.id, l.kategorie]));
    const plan = new Map<number, Zaber>();
    let mimoSouboje = 0;
    /** Kolik vteřin plánu už zabral souboj — kvůli stropu níž. */
    let soubojS = 0;

    const indexV = (i: number, t: number) => {
      const lod = lode[i];
      let idx = -1;
      for (let j = 0; j < lod.body.length; j++) {
        if (lod.body[j].cas > t) break;
        idx = j;
      }
      return Math.min(idx, lod.dosloDo - 1);
    };
    const postupV = (i: number, t: number) => {
      const vid = indexV(i, t);
      return vid >= 0 ? postupy[i][vid] : null;
    };

    /**
     * Pole seřazené tak, jak ho v daném čase ukáže tabule — <b>týmž
     * pravidlem</b>, ne jen podle postupu: dojeté patří nahoru podle času
     * v cíli a mlčící dolů. Dokud si režie řadila pole po svém, ukazovala
     * jako dvojici lodě, které v ranku stály daleko od sebe (změřeno
     * 26. 10. 2026 na nasazené tabuli: osmá s jedenáctou, první se šestou).
     */
    const poradiVCase = (t: number) =>
      seradNaVode(
        lode
          .map((l, i) => {
            const vid = indexV(i, t);
            if (vid < 0) return null;
            const dojezd = dojezdy?.[i] ?? null;
            const dojela = dojezd !== null && vid >= dojezd.index;
            return {
              id: l.id,
              postup: dojela ? dojezd!.postup : postupy[i][vid],
              dojelaV: dojela ? dojezd!.cas : null,
              nedostupna: t - l.body[vid].cas > NEDOSTUPNA_PO_S,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null),
      );

    const polohaV = (i: number, t: number) => {
      const lod = lode[i];
      let idx = -1;
      for (let j = 0; j < lod.body.length; j++) {
        if (lod.body[j].cas > t) break;
        idx = j;
      }
      const vid = Math.min(idx, lod.dosloDo - 1);
      return vid >= 0 ? lod.body[vid] : null;
    };

    /**
     * Start ani cíl se za tlačenici nepočítají: tam stojí celé pole
     * z definice a záběr by na nich visel půl rozjížďky. Dav má smysl
     * u obratových značek, kde se trasy rozcházejí.
     *
     * <b>Podle typu, ne podle pořadí.</b> Dřív to bylo `slice(1, -1)`,
     * tedy předpoklad, že první prvek je start a poslední cíl. `Znacka`
     * přitom typ nese. Trať, která cílí na startovní čáře — na Orlíku
     * u krátkých kruhů běžné — má start i cíl jako jeden prvek, takže
     * `slice(1, -1)` zahodil skutečnou obratovou bóji a tabule u ní
     * nenašla dav, ani když tam bylo půl pole.
     */
    const obratove = [...znacky]
      .sort((a, b) => a.poradi - b.poradi)
      .filter((z) => z.typ !== "Start" && z.typ !== "Cil");

    /** U které značky dav zrovna drží (index do `obratove`). */
    let davU: number | null = null;

    for (let t = 0; t <= konec; t += 10) {
      // Ze všech prohození v okně se bere to, které může něco změnit:
      // uvnitř jedné kategorie se boduje, napříč třídami prohození
      // s body neudělá nic (viz `SOUBOJ_VE_TRIDE_NAPRED`). Teprve když
      // takové není, jde se po nejčerstvějším.
      const vOkne = prohozeni.filter((p) => t - p.cas >= 0 && t - p.cas < focusSouboje);
      const souboj =
        [...vOkne]
          .reverse()
          .find((p) => lode[p.nahoru].kategorie === lode[p.dolu].kategorie) ?? vOkne.at(-1);
      // <b>Strop na souboj</b> (konzilium Režie tabule, S2, otevřená
      // otázka ke spoušti). Blízkost spouští souboj mnohem častěji než
      // potvrzené prohození, a souboj přebíjí všechno ostatní — bez
      // stropu by se na tlačenici u bóje ani na srovnávání sousedů
      // nedostalo vůbec. Je to dolní mez pro zbytek režie, ne měření:
      // skutečné číslo chce rozjížďku na vodě.
      const vejdeSe = soubojS + 10 <= (t + 10) * SOUBOJ_STROP_PODIL;
      if (souboj && vejdeSe) {
        soubojS += 10;
        plan.set(t, {
          lode: [lode[souboj.nahoru].id, lode[souboj.dolu].id],
          duvod: "souboj",
          od: t,
          do: t + 10,
        });
        davU = null;
        continue;
      }

      // Dav u bóje. Drží-li už u jedné, zkouší se napřed ta — jinak by
      // záběr skákal mezi dvěma značkami, u kterých je lodí stejně.
      const uZnacky = (k: number, dosah: number) => {
        const ven: number[] = [];
        for (let i = 0; i < lode.length; i++) {
          const p = polohaV(i, t);
          // Stará poloha dav netvoří — viz `DAV_CERSTVA_S`.
          if (p && t - p.cas <= DAV_CERSTVA_S && vzdalenostM(p, obratove[k]) <= dosah)
            ven.push(lode[i].id);
        }
        return ven;
      };
      let dav: number[] | null = null;
      if (davU !== null) {
        const drzi = uZnacky(davU, DAV_DRZI_M);
        if (drzi.length >= 2) dav = drzi;
        else davU = null;
      }
      if (!dav) {
        for (let k = 0; k < obratove.length; k++) {
          const u = uZnacky(k, DAV_M);
          if (u.length >= DAV_LODI && (!dav || u.length > dav.length)) {
            dav = u;
            davU = k;
          }
        }
      }
      // Dvě lodě těsně u sebe u obratové značky jsou dav taky, i když
      // na `DAV_LODI` nedosáhnou — viz `DAV_BLIZKO_M`.
      if (!dav) {
        for (let k = 0; k < obratove.length; k++) {
          const u = uZnacky(k, DAV_BLIZKO_M);
          if (u.length >= 2 && (!dav || u.length > dav.length)) {
            dav = u;
            davU = k;
          }
        }
      }
      if (dav) {
        // <b>Špička davu je ta nejpozdější na trati, ne ta nejdál.</b>
        // Dřív se brala z čela pořadí, tedy lodě, které bóji už oběhly —
        // tlačenice je ale za nimi, ve frontě, která se teprve cpe
        // dovnitř. Těm se ukazuje záběr.
        const spicka = poradiVCase(t)
          .filter((x) => dav!.includes(x.id))
          .slice(-DAV_NEJVIC)
          .map((x) => x.id);
        plan.set(t, {
          lode: spicka.length ? spicka : dav.slice(0, DAV_NEJVIC),
          duvod: "boje",
          od: t,
          do: t + 10,
        });
        continue;
      }

      /**
       * Kolotoč jde pořadím shora, ale bere <b>dvojici</b>, ne jednu loď
       * (Filip, 25. 10. 2026: *„pro jachtaře je hezké srovnávat lodě,
       * které jsou u sebe blízko na ranku"*). Samotná loď na vodě nic
       * neřekne — teprve soused dá odstupu měřítko.
       */
      const vPoradi = poradiVCase(t);
      if (vPoradi.length === 0) continue;
      const kolikata = Math.floor(mimoSouboje / KOLOTOC_S) % vPoradi.length;
      // U poslední lodi se dvojice bere směrem nahoru, ať nezůstane sama.
      const od = Math.min(kolikata, Math.max(0, vPoradi.length - 2));
      // <b>Soused ze své třídy</b> (konzilium Režie tabule, S3): osm
      // z devíti zastávek ročníku 2027 se vyhodnocuje po kategoriích,
      // takže dvě lodě vedle sebe v celkovém pořadí spolu často
      // nezávodí — Race lodě jsou rychlejší a obsadí špici bez ohledu
      // na to, kdo vyhrává Pod7m. Odstup od lodi z jiné třídy divákovi
      // neřekne nic o tom, kdo koho poráží. Když je loď ve své třídě
      // na vodě sama, bere se soused v celkovém pořadí jako dřív.
      const prvni = vPoradi[od];
      const trida = tridaLodi.get(prvni.id);
      const druhy =
        vPoradi.slice(od + 1).find((x) => tridaLodi.get(x.id) === trida) ??
        [...vPoradi.slice(0, od)].reverse().find((x) => tridaLodi.get(x.id) === trida) ??
        vPoradi[od + 1];
      plan.set(t, {
        lode: [prvni, druhy].filter((x) => x !== undefined).map((x) => x.id),
        duvod: "kolotoc",
        od: t,
        do: t + 10,
      });
      mimoSouboje += 10;
    }

    // Hranice záběrů. Plán je po deseti vteřinách; záběr trvá tak
    // dlouho, dokud se nemění jeho důvod ani lodě.
    const casy = [...plan.keys()].sort((a, b) => a - b);
    let zacatek = casy.length ? casy[0] : 0;
    for (let i = 0; i < casy.length; i++) {
      const z = plan.get(casy[i])!;
      const dalsi = i + 1 < casy.length ? plan.get(casy[i + 1])! : null;
      const pokracuje =
        dalsi !== null &&
        casy[i + 1] === casy[i] + 10 &&
        dalsi.duvod === z.duvod &&
        dalsi.lode.length === z.lode.length &&
        dalsi.lode.every((id, k) => id === z.lode[k]);
      z.od = zacatek;
      if (!pokracuje) {
        const konecZaberu = casy[i] + 10;
        for (let j = i; j >= 0 && plan.get(casy[j])!.od === zacatek; j--)
          plan.get(casy[j])!.do = konecZaberu;
        zacatek = i + 1 < casy.length ? casy[i + 1] : zacatek;
      }
    }
    return plan;
}
