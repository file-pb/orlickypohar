import { notFound, redirect } from "next/navigation";
import { nactiNaTahu } from "@/lib/na-tahu-nacti";
import { ukolyRegaty } from "@/lib/na-tahu";
import Link from "next/link";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import { Stav } from "@/app/stav";
import { datum } from "@/app/datum";
import { nactiJa } from "@/lib/ja";
import { nactiKalendar, type ZastavkaRadek } from "@/lib/kalendar";
import { polozkyZastavky, prava, smi } from "@/lib/co-smim";
import { nactiRozjizdky, nactiZapis } from "@/lib/vysledky";
import { BlokUznani } from "../../vysledky/[zavod]/uznani";
import { nactiPrihlasky } from "@/lib/prihlasky";
import { nactiSmernice, visi } from "@/lib/smernice";
import { nactiKliceRegaty, nactiNastaveni, nactiOkna, NAZVY_VIDENI } from "@/lib/tracker";
import { nactiTrate } from "@/lib/trat";
import { nactiUznani } from "@/lib/uznani";
import { oknoLodiNaVode } from "@/lib/okno-lnv";
import { nactiVypsani, nactiZavod } from "@/lib/api";
import { denRegaty, hodiny, protestuKRozhodnuti } from "@/lib/den-regaty";
import { DenRegaty } from "./den";
import { PruhUkonuRegaty } from "@/app/sprava/pruh-ukonu";
import { PataRegaty } from "@/app/sprava/stav-regaty";
import { PoradatelskyTym, vetaTymu } from "./poradatelsky-tym";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Den regaty — správa" };

/**
 * <b>Regata ve správě má konečně vlastní stránku</b> (Filip, 29. 10. 2026).
 * Do teď byla jen `<li>` v seznamu na rozcestníku ročníku — karta s kotvou,
 * u které si to tehdejší komentář sám přiznával: *„«regata ve správě»
 * vlastní stránku nemá a tahle karta je ona"*. Pracovní obrazovky pak
 * neměly kam vést zpátky než do seznamu všech regat.
 *
 * <b>Úkony jsou dlaždice, ne řádek odkazů</b> (Filip: *„no a nebo dlaždice
 * místo tabů co?"*). Řádek `výsledky · přihlášky · směrnice · trať · polohy`
 * unese jen jména, kdežto položky nesou i `popis` — větu, co se na té
 * obrazovce dělá — a ta se do dneška nikde neukazovala. Čerstvý pořadatel
 * přitom z „bóje" nepozná, že tam jde pípnout polohu a sebrat ji z vody.
 *
 * <b>Dlaždice jsou vstup, ne navigace mezi sekcemi.</b> Uvnitř sekcí bude
 * pruh (`app/prepinac-sekci.tsx`) — šest karet nad každou pracovní
 * obrazovkou by obsah pokaždé odtlačilo o tři řádky (změřeno: ve středu
 * stránky vyjdou dva sloupce i na 1920 px).
 */
export default async function RegataVeSprave({
  params,
  searchParams,
}: {
  params: Promise<{ serie: string; zavod: string }>;
  /** Výsledek zápisu z oddílu „Stav regaty" (`stav-regaty-akce.ts`). */
  /** Brána uznání v kroku 13: `uznat`, `jiny`, `zpet`, `protest`, `cislo`. */
  searchParams: Promise<{
    chyba?: string;
    regata?: string;
    stav?: string;
    cislo?: string;
    uznat?: string;
    jiny?: string;
    zpet?: string;
    protest?: string;
  }>;
}) {
  const { serie, zavod } = await params;
  const zpravy = await searchParams;
  const { ja } = await nactiJa();
  if (!ja) redirect(prihlaseniZpet(`/sprava/${serie}/zavod/${zavod}`));

  // Název, termín a stav regaty. Čte se kalendář, protože ho smí číst každý,
  // kdo se na úkony regaty dostane — rozhodčí, správce i pořadatel jediné
  // zastávky (`KalendarEndpoints.PohledAsync`).
  const { stav, prehled } = await nactiKalendar(serie);
  if (stav === "vypadek") return <Vypadek co="Regata" />;
  if (stav === "neni") notFound();
  // Nesmíš není „neexistuje": odmítnutí stejným tvarem jako jinde ve správě.
  if (stav === "nesmi")
    return (
      <p className="prazdno">
        K regatám tohoto ročníku nemáš přístup — o roli požádej správce ročníku.{" "}
        <Link href="/napoveda#role">Kdo co smí</Link>.
      </p>
    );

  const radek = prehled?.zastavky.find((z) => z.slug === zavod);
  if (!radek) notFound();

  const udelena = prava(ja);
  const ukony = polozkyZastavky(udelena, serie, zavod);

  // <b>Okno regaty je Den regaty</b> (Filip, 9. 12. 2026: *„ať mě provází
  // tím dnem, jak to jde za sebou"*). Dřív stránka hned přesměrovala na
  // přihlášky nebo výsledky, protože pod nadpisem nic nebylo; teď je tu
  // jízdní řád dne a ostatní obrazovky jsou místa, kam posílá.
  const den =
    radek.stav !== "Zruseny" && ukony.length > 0
      ? await nactiDen(serie, zavod, radek, udelena, zpravy)
      : null;

  return (
    <>
      <Drobecky cesta={drobeckySpravy(serie, [{ text: radek.nazev }])} />

      {/* I tady stojí pruh hned pod drobečky, ať je na všech obrazovkách
          regaty na témže místě. Zrušená regata nemá výsledky ani přihlášky
          a API je odmítne — dlaždice na ně by byly slib naprázdno. */}
      {radek.stav === "Zruseny" ? null : ukony.length === 0 ? null : (
        <PruhUkonuRegaty serie={serie} zavod={zavod} aktivni="zavod" />
      )}

      {zpravy.chyba && (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}

      <div className="radek-nadpisu">
        <h1>
          <span className={radek.stav === "Zruseny" ? "skrtnute" : undefined}>{radek.nazev}</span>{" "}
          <Stav stav={radek.stav} />
        </h1>
        <p className="podtitulek">
          {datum(radek.datum, radek.datumKonce)}
          {radek.poradatel && ` · pořádá ${radek.poradatel}`}
          {radek.puvodniDatum && (
            <span className="presun"> · přesunuto z {datum(radek.puvodniDatum)}</span>
          )}
        </p>
        {/* UR9-4: kdo dnes schvaluje a uznává, na první pohled. */}
        {radek.stav !== "Zruseny" && (
          <p className="veta-tymu">{vetaTymu(!!radek.poradatelZapisujeVysledky, !!radek.poradatelUznava)}</p>
        )}
      </div>

      {zpravy.stav && !zpravy.chyba && (
        <p className="hlaska hotovo" role="status">
          {HLASKY[zpravy.stav]?.(zpravy.cislo) ?? "Uloženo."}
        </p>
      )}

      {den && <DenRegaty den={den.den} k={den.kontext} />}

      {radek.stav === "Zruseny" ? (
        <p className="prazdno">Zrušeno. Nic se tu nezapisuje.</p>
      ) : (
        ukony.length === 0 && (
          <p className="prazdno">
            U téhle regaty nemáš žádný úkon — o roli požádej správce ročníku.{" "}
            <Link href="/napoveda#role">Kdo co smí</Link>.
          </p>
        )
      )}

      {/* Přepínače pořadatelského týmu (UR9) jen rozhodčímu: pořadatel si
          právo sám nepřidá, API ho odmítne. */}
      {radek.stav !== "Zruseny" && smi(udelena, { role: "Rozhodci", serie, zavod }) && (
        <PoradatelskyTym
          serie={serie}
          zavod={zavod}
          poradatel={radek.poradatel}
          zvladneSam={!!radek.poradatelZapisujeVysledky}
          smiUznat={!!radek.poradatelUznava}
        />
      )}

      {/* Zrušená regata nemá agendy, ale stav má — a tady je jediné místo,
          odkud se dá vrátit do plánu. */}
      <PataRegaty serie={serie} zavod={zavod} usek="zavod" hlaseni={zpravy.regata} />
    </>
  );
}

/** Dnešek v Praze jako „YYYY-MM-DD". Server jede v UTC, Orlík ne. */
/**
 * Do kdy jde omylem otevřený den vrátit: běžící okno mladší 15 minut, po
 * jehož otevření nepadl start. Rozhoduje server; tohle jen říká, kdy má
 * smysl nabídku ukázat.
 */
function vratitDo(
  okna: { otevrenoV: string; bezi: boolean }[] | undefined,
  rozjizdky: { startV?: string | null }[] | undefined,
  ted: number,
): string | null {
  const okno = okna?.filter((o) => o.bezi).sort((a, b) => b.otevrenoV.localeCompare(a.otevrenoV))[0];
  if (!okno) return null;
  const od = Date.parse(okno.otevrenoV);
  const doKdy = od + 15 * 60_000;
  if (ted >= doKdy) return null;
  if ((rozjizdky ?? []).some((r) => r.startV && Date.parse(r.startV) >= od)) return null;
  return hodiny(new Date(doKdy).toISOString());
}

/** Věta po zápisu z Dne — rozprava a brána uznání v kroku 13. */
const HLASKY: Record<string, (cislo?: string) => string> = {
  otevreno: () => "Den otevřen. Listina je zamčená a telefony zaznamenávají.",
  vraceno: () => "Otevření dne je vrácené. Listina i nastavení poloh jsou zase odemčené.",
  protest: (c) => `${c ? `${c}. rozjížďka` : "Rozjížďka"}: rozhodnutí protestu je v zápisu. Rozjížďku zamkne uznání.`,
  uznano: () => "Výsledky regaty jsou uznané. Počítají se do poháru a závodníkům odešlo upozornění.",
  poznamka: () => "Věta pro veřejnost je uložená. Ukáže se nad předběžnými výsledky.",
  poznamkaSmazana: () => "Věta pro veřejnost je smazaná.",
  tym: () => "Uloženo. Co zvládne pořadatelský tým, platí hned.",
  vzatoZpet: () => "Uznání je vzaté zpět. V poháru do nového uznání platí naposled uznané výsledky.",
};

function dnesVPraze(ted: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague" }).format(ted);
}

/**
 * Všechno, z čeho se Den regaty skládá. Čte se naráz; co se nenačte,
 * zůstane `undefined` a krok bude „neznámo", nikdy ✓.
 */
async function nactiDen(
  serie: string,
  zavod: string,
  radek: ZastavkaRadek,
  udelena: ReturnType<typeof prava>,
  zpravy: { uznat?: string; jiny?: string; zpet?: string; protest?: string },
) {
  const ted = Date.now();
  const [vypsani, prihlasky, smernice, klice, nastaveni, okna, trate, rozjizdky, detail, uznani] =
    await Promise.all([
      nactiVypsani(serie, zavod),
      nactiPrihlasky(serie, zavod),
      nactiSmernice(serie, zavod),
      nactiKliceRegaty(serie, zavod),
      nactiNastaveni(serie, zavod),
      nactiOkna(serie, zavod),
      nactiTrate(serie, zavod),
      nactiRozjizdky(serie, zavod),
      nactiZavod(serie, zavod, true),
      nactiUznani(serie, zavod),
    ]);

  // Zápis protestu v bráně uznání: jen rozhodčí ročníku (API to hlídá taky),
  // a jen u regaty, která protesty vede (12. 12. 2026).
  const protestyVypnute = radek.protestyZapnute === false;
  const smiProtest = !protestyVypnute && smi(udelena, { role: "Rozhodci", serie });
  const protestVybrana = zpravy.protest && /^\d+$/.test(zpravy.protest) ? Number(zpravy.protest) : null;
  const protestZapis =
    smiProtest && protestVybrana !== null ? ((await nactiZapis(serie, zavod, protestVybrana)).data ?? null) : null;

  const lode = prihlasky.data?.lode;
  const naZavode = new Set(
    (lode ?? []).filter((l) => l.stav === "Prihlasena" || l.stav === "Potvrzena").map((l) => l.lodId),
  );
  const pole = klice.data?.filter((l) => naZavode.size === 0 || naZavode.has(l.lodId));
  const sTelefonem = pole?.filter((l) => l.klice.some((x) => !x.odebran)) ?? [];
  const rj = rozjizdky.data?.rozjizdky;

  const dnes = dnesVPraze(ted);
  const od = radek.datum.slice(0, 10);
  const doDne = (radek.datumKonce ?? radek.datum).slice(0, 10);

  // <b>Číslo dne z kalendáře</b>, ne z počtu oken (konzilium Průvodce dnem,
  // bod 3): okno zavřené a znovu otevřené týž den by počítadlo posunulo.
  const dnuCelkem = Math.round((Date.parse(doDne) - Date.parse(od)) / 86_400_000) + 1;
  const kolikaty = Math.round((Date.parse(dnes) - Date.parse(od)) / 86_400_000) + 1;
  const vicedenni =
    dnuCelkem > 1 && kolikaty >= 1 && kolikaty <= dnuCelkem ? { den: kolikaty, z: dnuCelkem } : undefined;

  // Lhůta: z uznání, když na něj přihlášený má; jinak z rozjížděk —
  // rozhoduje ta, která skončí nejpozději. <b>I u vícedenní regaty</b>
  // (DR5, 14. 12. 2026): lhůta je po rozjížďkách, 2 h od dojezdu poslední
  // lodi (O5), a krok 12 ukáže nejpozdější konec z odjetých — stejně jako
  // server (`Uznani.Lhuta`). Dřív web mimo poslední den počítal jen dnešní
  // rozjížďky a s uznáním se rozcházel.
  const limity = (rj ?? []).filter((r) => r.protestniLimit).map((r) => r.protestniLimit!);
  const lhuta = uznani.data
    ? { do: uznani.data.lhuta.do, uplynula: uznani.data.lhuta.uplynula }
    : rj === undefined
      ? undefined
      : limity.length === 0
        ? null
        : {
            do: limity.reduce((a, b) => (a > b ? a : b)),
            uplynula: (rj ?? []).filter((r) => r.protestniLimit).every((r) => r.limitUplynul),
          };

  const verejneUznano = detail?.uznani?.uznanoV ?? radek.vysledkyUznanoV ?? null;
  const vyzva = hodiny(radek.prvniVyzyvaciZnameni) || null;


  const den = denRegaty({
    ted,
    stavZavodu: radek.stav,
    jeDenRegaty: dnes >= od && dnes <= doDne,
    chybiVeVypsani: vypsani?.chybi,
    uzaverkaPrihlasek: radek.uzaverkaPrihlasek,
    prvniVyzyvaciZnameni: vyzva,
    lode: lode?.map((l) => ({ lod: l.lod, stav: l.stav, zaplaceno: l.zaplaceno })),
    smerniceVisi: smernice.data ? smernice.data.filter(visi).length : detail?.smernice?.length,
    telefony: pole && {
      sTelefonem: sTelefonem.length,
      lodi: pole.length,
      bez: pole.filter((l) => !sTelefonem.includes(l)).map((l) => l.lod),
    },
    videni: nastaveni.data && {
      zamceno: nastaveni.data.zamceno,
      zamcenoV: nastaveni.data.zamcenoV,
      popis: `posádky vidí ${NAZVY_VIDENI[nastaveni.data.coVidiPosadky].split(" — ")[0]}${
        nastaveni.data.zivyPrenosVen ? ", živě ven" : ", ven nic"
      }`,
    },
    okna: okna.data,
    trate: trate ?? undefined,
    rozjizdky: rj,
    konecDne: detail ? (detail.konecDne ?? null) : undefined,
    lhuta,
    // Protesty podané z telefonů, bez stažených a rozhodnutých (DR15).
    protestu: protestuKRozhodnuti(rj),
    // Vypnuté protesty: krok lhůty se nepřidá (12. 12. 2026).
    protestyVypnute,
    vicedenni,
    uznani: uznani.data
      ? {
          uznano: uznani.data.uznano,
          uznanoV: uznani.data.uznanoV,
          jdeUznat: uznani.data.jdeUznat && uznani.data.smiUznat,
          jdeUznatSeZkracenim: uznani.data.jdeUznatSeZkracenim && uznani.data.smiUznat,
        }
      : detail
        ? { uznano: !!verejneUznano, uznanoV: verejneUznano, jdeUznat: false }
        : undefined,
  });

  // Otevřít den jde jen ve dnech regaty a jen u vypsané nebo odjeté (závěr
  // konzilia, bod 5). Uznaná regata se znovu neotevírá.
  const procNeotevrit =
    radek.stav !== "Vypsany" && radek.stav !== "Odjety"
      ? "Den jde otevřít, až bude regata vypsaná."
      : dnes < od || dnes > doDne
        ? `Den jde otevřít jen v den regaty${od === doDne ? "" : "; regata trvá do " + doDne}.`
        : verejneUznano
          ? "Regata je uznaná, den se už neotevírá."
          : null;

  return {
    den,
    kontext: {
      serie,
      zavod,
      nazev: radek.nazev,
      lode: lode ?? [],
      rozjizdky: rj ?? [],
      nastaveni: nastaveni.data,
      smiRozpravu:
        smi(udelena, { role: "Organizator", serie, zavod }) || smi(udelena, { role: "Rozhodci", serie }),
      procNeotevrit,
      prvniVyzyvaciZnameni: vyzva,
      datumDne: new Intl.DateTimeFormat("cs-CZ", {
        timeZone: "Europe/Prague",
        weekday: "long",
        day: "numeric",
        month: "numeric",
      }).format(ted),
      upozorneni: den.kroky
        .filter((x) => (x.misto === "pred" || x.misto === "rano") && x.stav === "pozor" && x.id !== "rozprava")
        .map((x) => x.nazev.toLowerCase()),
      vratitDo: vratitDo(okna.data, rj, ted),
      lnvVidet: oknoLodiNaVode(radek, ted).vidi,
      // DR9-4: třetí stupeň kaskády — kroky, kde čeká úkon toho, kdo se dívá.
      naTahu: ukolyRegaty(await nactiNaTahu(serie), zavod).flatMap((u) => (u.krok ? [u.krok] : [])),
      brana:
        uznani.data && rj && rj.length > 0 ? (
          <BlokUznani
            serie={serie}
            zavod={zavod}
            uznani={uznani.data}
            souhrn={zpravy.uznat === "souhrn"}
            jinyDuvod={zpravy.jiny === "ano"}
            otevriZpet={zpravy.zpet === "ano"}
            rozjizdky={rj}
            smiProtest={smiProtest}
            protestVybrana={protestVybrana}
            protestZapis={protestZapis}
            ted={ted}
          />
        ) : null,
    },
  };
}
