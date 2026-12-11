import Link from "@/app/sprava/odkaz";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import { datum } from "@/app/datum";
import { NadpisRocniku, PataOkna, PruhRocniku } from "@/app/sprava/pruh-rocniku";
import { nactiJa } from "@/lib/ja";
import { nactiSerie } from "@/lib/api";
import { nactiSady } from "@/lib/oponentura";
import { nactiZastavky, type ZastavkaVysledky } from "@/lib/vysledky";
import { nactiPrihlasky, skupinaStavu } from "@/lib/prihlasky";
import { nactiPrihlaskyRocniku } from "@/lib/prihlasky-rocniku";
import { nactiKalendar } from "@/lib/kalendar";
import { vseUznane } from "@/lib/vse-uznane";
import { regatyKZapisu } from "@/lib/regaty-k-zapisu";
import {
  jenSveZastavky,
  NAZVY_ROLI,
  polozkaOponentury,
  prava,
  roleVRocniku,
  smi,
  type Polozka,
  type Udelena,
} from "@/lib/co-smim";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Správa ročníku" };

/**
 * Rozcestník ročníku: co můžu dělat a co čeká zrovna teď.
 *
 * <b>Proč vznikl.</b> Správa neměla rozcestník — jedinou navigací byla
 * rozbalovací nabídka pod ikonkou účtu, přihlášky a směrnice v ní vůbec
 * nebyly a šlo se na ně oklikou z kalendáře (audit, 6. 10. 2026). Kdo se
 * přihlásil, viděl seznam odkazů pojmenovaných slugem ročníku a musel vědět,
 * za kterým z nich je jeho práce.
 *
 * <b>Vede se úkolem, ne obrazovkou.</b> Nahoře stojí „co teď" spočítané
 * z dat — vrácené výsledky, nejbližší regata, rozjížďky, které nejsou venku.
 * Teprve pod tím je rozpis všeho ostatního. Pořadatel, který přijde zapsat
 * dojezdy, má svůj úkol na prvním řádku a nemusí hádat, že se na něj jde
 * přes „Výsledky".
 *
 * <b>U každé skupiny stojí role, ze které plyne.</b> Právě tu větu si člověk
 * nemá kde přečíst: role se uděluje na obrazovce oprávnění a pak už je vidět
 * jen podle toho, co se někde objeví nebo neobjeví.
 */
export default async function RozcestnikRocniku({
  params,
}: {
  params: Promise<{ serie: string }>;
}) {
  const { serie } = await params;

  const { ja } = await nactiJa();
  const udelena = prava(ja);

  const hlava = (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <h1>Správa ročníku</h1>
    </>
  );

  if (!ja)
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na správu se musíš <Link href={prihlaseniZpet(`/sprava/${serie}`)}>přihlásit</Link>.
        </p>
      </>
    );

  const moje = roleVRocniku(udelena, serie);
  if (moje.length === 0)
    return (
      <>
        {hlava}
        <p className="prazdno">
          V tomhle ročníku nemáš žádnou roli — dává ji správce ročníku. <Link href="/napoveda#role">Kdo co smí</Link>.
        </p>
      </>
    );

  // Zastávky jsou tu kvůli „co teď" i kvůli odkazům na přihlášky a směrnice.
  // Kdo je nesmí číst (čistý editor), dostane rozcestník bez nich — výpadek
  // jedné části nemá sebrat celou stránku.
  const { stav, data } = await nactiZastavky(serie);
  if (stav === "vypadek") return <Vypadek />;

  const zastavky = data ?? [];
  const jenSve = jenSveZastavky(udelena, serie);
  const mojeZastavky = jenSve
    ? zastavky.filter((z) => jenSve.includes(z.zavod))
    : zastavky;

  const cekaji = await cekajiciPrihlasky(udelena, serie, mojeZastavky);
  const uznane = await uznaneRegaty(serie);
  const ukoly = coTeď(udelena, serie, mojeZastavky, cekaji, uznane);

  // <b>Závodní práce rozhoduje, jestli je prázdno</b>, ne celý seznam.
  // Otázky k aplikaci visí týdny a jsou úkol jiného druhu: kdyby se
  // počítaly, nejbližší regata by se neukázala skoro nikdy — a právě ta
  // je tím, co drží landing neprázdný mimo závodní den.
  const zavodnich = ukoly.length;

  // Otázky k aplikaci jsou fronta, ne agenda — v pruhu nestojí a připomenou
  // se tady (konzilium, 12. 11. 2026). Výpadek téhle části nemá sebrat
  // obrazovku, takže se na ni jen nečeká.
  // Fronta přihlášek ročníku stojí mezi frontami taky — kapitán po
  // přihlášce z webu čeká na schválení a nic jiného ho nepřipomene.
  const rocnik = await ukolPrihlaskyRocniku(udelena, serie);
  if (rocnik) ukoly.push(rocnik);

  const otazky = await ukolOponentury(udelena, serie);
  if (otazky) ukoly.push(otazky);

  const uznanych = await uznanychRegat(udelena, serie);

  const nazevRocniku =
    (await nactiSerie().catch(() => []))?.find((s) => s.slug === serie)?.nazev ?? serie;

  return (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <PruhRocniku serie={serie} aktivni="coted" />
      <NadpisRocniku
        serie={serie}
        nazevRocniku={nazevRocniku}
        tab="coted"
        podtitulek={moje.map((m, i) => (
          <span key={`${m.role}-${m.zavod ?? ""}-${i}`} className="stitek">
            {NAZVY_ROLI[m.role]}
            {m.zavod ? ` — ${nazevZastavky(zastavky, m.zavod)}` : " ročníku"}
          </span>
        ))}
      />

      <ul className="seznam ukoly-ted">
        {ukoly.map((u) => (
          <li key={`${u.nazev}|${u.kam}`}>
            <Link className="karta" href={u.kam}>
              <div className="nazev">{u.nazev}</div>
              <div className="detail">{u.popis}</div>
            </Link>
          </li>
        ))}
        {/* <b>Co teď nesmí být prázdné</b> (konzilium, 12. 11. 2026): mimo
            závodní den nevydá `coTeď` nic, a to je většina roku — sedm regat
            z osmi je plánovaných. Prázdná obrazovka by na nejčastější cestě
            roku přidala klepnutí, které měla přestavba ušetřit. */}
        {uznanych !== null ? (
          <VseUznane serie={serie} pocet={uznanych} />
        ) : (
          zavodnich === 0 && (
            <NejblizsiRegata serie={serie} zastavky={mojeZastavky} jineUkoly={ukoly.length > 0} />
          )
        )}
      </ul>

      <PataOkna serie={serie} />
    </>
  );
}

/**
 * Co čeká zrovna teď, od nejpozdnějšího. Tři věci, kvůli kterých se do správy
 * chodí: výsledky se vrátily k revizi, jede se, a co je hotové ještě není ven.
 */
/**
 * Kolik přihlášek čeká na vyřízení u regat, které se teprve pojedou.
 *
 * <b>Veřejná přihláška slibovala „pořadatel ji uvidí"</b>, a nic mu ji
 * neukázalo — kdo nešel sám do přihlášek té regaty, nedozvěděl se o ní
 * (revize webu, `ZAVER.md`, *Sliby*; zadání `VSTUP-LODI.md`, cesta C).
 * Čte se týmž voláním jako obrazovka přihlášek a týmž dělením stavů
 * (`skupinaStavu`), takže počet na úvodní stránce a seznam „Čekají na
 * vyřízení" se nemůžou rozejít.
 *
 * Jen vypsané regaty od dneška dál a jen ty, kde se ten člověk smí
 * přihláškám věnovat — obvykle jedna dvě, takže pár volání navíc.
 * Výpadek jedné regaty úvodní stránku neshodí, jen se u ní nic neukáže.
 */
async function cekajiciPrihlasky(
  udelena: Udelena[],
  serie: string,
  zastavky: ZastavkaVysledky[],
): Promise<Map<string, number>> {
  const dnes = new Date().toISOString().slice(0, 10);
  const kandidati = zastavky.filter(
    (z) =>
      z.stav === "Vypsany" &&
      z.datum >= dnes &&
      (smi(udelena, { role: "Organizator", serie, zavod: z.zavod }) ||
        smi(udelena, { role: "Rozhodci", serie })),
  );

  const pocty = await Promise.all(
    kandidati.map(async (z) => {
      const { data } = await nactiPrihlasky(serie, z.zavod).catch(() => ({ data: undefined }));
      const n = data?.lode.filter((l) => l.stav && skupinaStavu(l.stav) === "ceka").length ?? 0;
      return [z.zavod, n] as const;
    }),
  );

  return new Map(pocty.filter(([, n]) => n > 0));
}

function coTeď(
  udelena: Udelena[],
  serie: string,
  zastavky: ZastavkaVysledky[],
  cekaji: Map<string, number>,
  uznane: ReadonlySet<string> | null,
): Polozka[] {
  const kam = (zavod: string, cesta = "/vysledky") =>
    `/sprava/${encodeURIComponent(serie)}${cesta}/${encodeURIComponent(zavod)}`;

  /**
   * Kam dlaždici poslat, když čekají tyhle rozjížďky.
   *
   * <b>Jedna čekající znamená jít rovnou do ní</b> (Filip, 20. 10. 2026:
   * *„tyhle tři tlačítka vypadá že dělají asi to samé"*). Vypadala tak,
   * protože to dělala: všechny vedly na `/vysledky/{zavod}`, takže po
   * kliknutí člověk stál před seznamem a znovu hledal, co šel dělat.
   * U víc čekajících seznam zůstává — tam je výběr na místě.
   */
  const kRozjizdkam = (zavod: string, cisla: readonly number[]) =>
    cisla.length === 1
      ? `${kam(zavod)}/${cisla[0]}`
      : kam(zavod);

  const ukoly: Polozka[] = [];

  // 1. Vrácené výsledky. Někdo na ně čeká a sám se to nedozví — rozhodčí
  //    napsal důvod a dokud se to neopraví, čísla nejdou dál.
  for (const z of zastavky.filter((z) => z.kRevizi.length > 0)) {
    if (!smi(udelena, { role: "Organizator", serie, zavod: z.zavod })) continue;
    ukoly.push({
      nazev: `Opravit vrácené výsledky — ${z.nazev}`,
      popis:
        z.kRevizi.length === 1
          ? `${z.kRevizi[0]}. rozjížďka. Rozhodčí napsal, co je špatně.`
          : `${z.kRevizi.length} rozjížďky k revizi. Rozhodčí napsal, co je špatně.`,
      kam: kRozjizdkam(z.zavod, z.kRevizi),
      role: "Organizator",
    });
  }

  // 1b. Nové přihlášky. Kapitán čeká na odpověď a z formuláře odešel
  //     se slibem, že ji pořadatel uvidí — tady ji uvidí.
  for (const z of zastavky.filter((z) => cekaji.has(z.zavod))) {
    const n = cekaji.get(z.zavod)!;
    ukoly.push({
      nazev: `Vyřídit přihlášky — ${z.nazev}`,
      popis:
        n === 1
          ? "Jedna přihláška čeká na vyřízení."
          : n < 5
            ? `${n} přihlášky čekají na vyřízení.`
            : `${n} přihlášek čeká na vyřízení.`,
      kam: kam(z.zavod, "/prihlasky"),
      role: smi(udelena, { role: "Organizator", serie, zavod: z.zavod }) ? "Organizator" : "Rozhodci",
    });
  }

  // 2. Regaty, které se jedou, čekají na uznání, nebo se pojedou nejblíž.
  //    Zápis z cíle je jediná práce, kde zdržení znamená ztracený výsledek,
  //    takže stojí nejvýš. <b>Každá regata vlastní úkol</b>: dřív jen první
  //    vypsaná od dneška, takže druhá regata víkendu úkol nedostala a po
  //    Odjeto zmizel i u první (konzilium nad navigací ročníku, bod 7).
  //
  //    <b>Dvě různé práce, dvě různá místa.</b> V den závodu se zapisuje
  //    v cíli, takže výsledky; předtím se sbírají přihlášky (Filip,
  //    20. 10. 2026).
  const dnes = new Date().toISOString().slice(0, 10);
  const smiZavod = (zavod: string) => smi(udelena, { role: "Organizator", serie, zavod });
  const { jede, cekaNaUznani, chystaSe } = regatyKZapisu(zastavky, uznane, dnes);

  for (const z of jede.filter((z) => smiZavod(z.zavod))) {
    ukoly.push({
      nazev: `Zapsat dojezdy — ${z.nazev}`,
      popis:
        z.datum === dnes
          ? "Dnes. Start a klepání v cíli."
          : `${datum(z.datum)}. Regata ještě není odjetá.`,
      kam: kam(z.zavod),
      role: "Organizator",
    });
  }

  // Odjetá a neuznaná: pořadateli zbývá dopsat a opravit, než rozhodčí
  // uzná. Rozhodčí má vlastní úkol „Uznat výsledky" níž.
  for (const z of cekaNaUznani.filter((z) => smiZavod(z.zavod) && z.kRevizi.length === 0)) {
    ukoly.push({
      nazev: `Výsledky čekají na uznání — ${z.nazev}`,
      popis: `Odjeto ${datum(z.datum)}. Dokud to rozhodčí neuzná, dojezdy jdou dopsat a opravit.`,
      kam: kam(z.zavod),
      role: "Organizator",
    });
  }

  for (const z of chystaSe.filter((z) => smiZavod(z.zavod))) {
    ukoly.push({
      nazev: `Chystá se ${z.nazev}`,
      popis: `${datum(z.datum)}. Kdo je přihlášený a kdo chybí.`,
      kam: kam(z.zavod, "/prihlasky"),
      role: "Organizator",
    });
  }

  // 3. Otevřený zápis, který zamkne až uznání regaty (konzilium nad
  //    uznáním, 4. 12. 2026 — podpis po rozjížďkách zmizel). Dřív „čeká
  //    na podpis rozhodčího". Nikde jinde se to nepřipomíná — a dřív
  //    se to počítalo z publikace, takže rozjížďka, která už venku byla
  //    a jen prošla revizí, rozhodčímu nenaskočila vůbec: pořadatel mu ji
  //    předal a on se to nedozvěděl (průchod scénářem D3, 8. 10. 2026).
  for (const z of zastavky.filter((z) => z.kPodpisu.length > 0)) {
    if (!smi(udelena, { role: "Rozhodci", serie })) continue;
    ukoly.push({
      nazev: `Uznat výsledky — ${z.nazev}`,
      popis:
        z.kPodpisu.length === 1
          ? `${z.kPodpisu[0]}. rozjížďka má otevřený zápis. Zamkne ho uznání regaty.`
          : `${z.kPodpisu.length} z ${z.pocetRozjizdek} rozjížděk mají otevřený zápis. Zamkne ho uznání regaty.`,
      kam: kRozjizdkam(z.zavod, z.kPodpisu),
      role: "Rozhodci",
    });
  }

  // „Pustit ven" tu stávalo. Od revize průchodů (Z2, 6. 12. 2026) je
  // dojetá rozjížďka venku sama jako předběžná a ručně se nepouští.

  return ukoly;
}

/**
 * Otázky k aplikaci jako <b>položka fronty</b>, ne jako tab.
 *
 * Objeví se, jen když něco visí — sada, která není dokončená. Trvalá cesta
 * k nim je v patě okna; tohle je připomínka, ne navigace.
 *
 * <b>Výpadek téhle části nesmí sebrat obrazovku.</b> Je to doplněk nad
 * úkoly, které se počítají z přehledu zastávek, takže při jakémkoliv jiném
 * stavu než `ok` se prostě nic nepřipomene.
 */
async function ukolOponentury(udelena: Udelena[], serie: string): Promise<Polozka | null> {
  const polozka = polozkaOponentury(udelena, serie);
  if (!polozka) return null;

  const { stav, data } = await nactiSady(serie);
  if (stav !== "ok" || !data) return null;

  const visi = data.filter((s) => s.stav !== "Odpovezeno");
  if (visi.length === 0) return null;

  const cekaOtazek = visi.reduce((n, s) => n + (s.pocetOtazek - s.odpovezeno), 0);
  const prorozhodciho = smi(udelena, { role: "Rozhodci", serie });

  return {
    ...polozka,
    nazev: "Odpovědět na otázky k aplikaci",
    popis: prorozhodciho
      ? `${cekaOtazek} ${tvarOtazek(cekaOtazek)} čeká na tvou odpověď.`
      : `${cekaOtazek} ${tvarOtazek(cekaOtazek)} čeká na rozhodčího.`,
  };
}

/**
 * Lodě, které čekají na schválení do poháru (`VSTUP-LODI.md`).
 *
 * Čte se týmž voláním jako obrazovka přihlášek ročníku, takže počet tady
 * a fronta tam se nerozejdou. Vrácené k doplnění čekají na kapitána, ne na
 * správu — počítají se jen do popisu. Výpadek obrazovku nesebere.
 */
async function ukolPrihlaskyRocniku(udelena: Udelena[], serie: string): Promise<Polozka | null> {
  const rozhodci = smi(udelena, { role: "Rozhodci", serie });
  if (!rozhodci && !smi(udelena, { role: "Organizator", serie })) return null;

  const { stav, data } = await nactiPrihlaskyRocniku(serie);
  if (stav !== "ok" || !data || data.ceka === 0) return null;

  const n = data.ceka;
  return {
    nazev: "Schválit lodě do poháru",
    popis:
      (n === 1 ? "Jedna loď čeká" : n < 5 ? `${n} lodě čekají` : `${n} lodí čeká`) +
      " na schválení." +
      (data.kDoplneni > 0 ? ` K doplnění u kapitánů: ${data.kDoplneni}.` : ""),
    kam: `/sprava/${encodeURIComponent(serie)}/prihlasky`,
    role: rozhodci ? "Rozhodci" : "Organizator",
  };
}

/**
 * Kolik regat ročníku je uznaných, když jsou uznané všechny — jinak
 * <c>null</c> (ZADANI-ZJEDNODUSENI, Z6; scénář R47). Jen pro rozhodčího:
 * uznání je jeho práce a konec sezóny potvrzuje správce, ne on.
 *
 * Čte se kalendář, protože nese u každé regaty čas uznání. Výpadek kartu
 * jen neukáže.
 */
/**
 * Slugy uznaných regat, pro úkoly k zápisu výsledků. Čte se kalendář,
 * protože jen ten nese čas uznání. Výpadek vrátí <c>null</c> a úkol
 * „čeká na uznání" se pak neukáže, místo aby lhal.
 */
async function uznaneRegaty(serie: string): Promise<ReadonlySet<string> | null> {
  const { stav, prehled } = await nactiKalendar(serie).catch(() => ({ stav: "vypadek", prehled: undefined }));
  if (stav !== "ok" || !prehled) return null;
  return new Set(prehled.zastavky.filter((z) => z.vysledkyUznanoV != null).map((z) => z.slug));
}

async function uznanychRegat(udelena: Udelena[], serie: string): Promise<number | null> {
  if (!smi(udelena, { role: "Rozhodci", serie })) return null;
  const { stav, prehled } = await nactiKalendar(serie).catch(() => ({ stav: "vypadek", prehled: undefined }));
  if (stav !== "ok" || !prehled) return null;
  return vseUznane(prehled.zastavky);
}

/**
 * <b>Všechno uznané</b> — fakt, ne úkol, proto bez rozkazovacího způsobu
 * a se stylem karty nejbližší regaty. Stojí místo ní: když je uznané
 * všechno, žádná další regata v ročníku není. Vede do Regat, kde je
 * ročník pohromadě.
 */
function VseUznane({ serie, pocet }: { serie: string; pocet: number }) {
  return (
    <li>
      <Link className="karta fakt" href={`/sprava/${encodeURIComponent(serie)}/regaty`}>
        <div className="nazev">Všechno uznané</div>
        <div className="detail">
          {pocet === 1
            ? "Jediná regata ročníku je uznaná."
            : pocet < 5
              ? `Všechny ${pocet} regaty ročníku jsou uznané.`
              : `Všech ${pocet} regat ročníku je uznaných.`}{" "}
          Konec sezóny potvrdí správce ročníku.
        </div>
      </Link>
    </li>
  );
}

/** „1 otázka · 2 otázky · 5 otázek" — číslovka řídí tvar, ne naopak. */
const tvarOtazek = (n: number) => (n === 1 ? "otázka" : n < 5 ? "otázky" : "otázek");

/**
 * Když nic nečeká, stojí tu <b>nejbližší regata</b> — fakt, ne úkol.
 *
 * Jméno proto není rozkazovací způsob: rozkaz si drží skutečné úkoly
 * (*Zapsat dojezdy*, *Pustit ven*), a fakt mezi nimi s vlastním slovesem by
 * se četl jako další práce. Karta vede do okna té regaty, takže i z prázdné
 * obrazovky je práce na jedno klepnutí.
 *
 * <b>Ve druhé fázi</b> se detail vymění za první chybějící dokument řady
 * vypsání → směrnice → trať → startovní listina. Dneska na to nejsou data:
 * `ZastavkaVysledkyDto` nese termín a stav zápisu, o vyvěšení nic.
 */
function NejblizsiRegata({
  serie,
  zastavky,
  jineUkoly = false,
}: {
  serie: string;
  zastavky: ZastavkaVysledky[];
  /**
   * Nad kartou stojí úkol jiného druhu (otázky, přihlášky ročníku). Pak
   * „Teď nic nečeká" lže — nečeká jen nic na regatách (konzilium nad
   * revizí webu, *„Co teď" si neprotiřečí*; 6. 12. 2026).
   */
  jineUkoly?: boolean;
}) {
  const dnes = new Date().toISOString().slice(0, 10);
  const dalsi = zastavky
    .filter((z) => z.stav !== "Zruseny" && z.datum >= dnes)
    .sort((a, b) => a.datum.localeCompare(b.datum))[0];

  if (!dalsi)
    return (
      <li>
        <p className="prazdno">
          {jineUkoly ? "Na regatách nic nečeká" : "Teď nic nečeká"} a žádná
          další regata v ročníku není. Co je odjeté,
          najdeš v <Link href={`/sprava/${encodeURIComponent(serie)}/regaty`}>Regatách</Link>.
        </p>
      </li>
    );

  return (
    <li>
      <Link
        className="karta fakt"
        href={`/sprava/${encodeURIComponent(serie)}/zavod/${encodeURIComponent(dalsi.zavod)}`}
      >
        <div className="cim">
          {dalsi.nazev} · {datum(dalsi.datum)} · {STAV_SLOVEM[dalsi.stav] ?? dalsi.stav}
        </div>
        <div className="nazev">Nejbližší regata</div>
        <div className="detail">{jineUkoly ? "Na regatách teď nic nečeká." : "Teď nic nečeká."}</div>
      </Link>
    </li>
  );
}

const STAV_SLOVEM: Record<string, string> = {
  Planovany: "plánováno",
  Vypsany: "vypsáno",
  Odjety: "odjeto",
  Zruseny: "zrušeno",
};

const nazevZastavky = (zastavky: ZastavkaVysledky[], zavod: string) =>
  zastavky.find((z) => z.zavod === zavod)?.nazev ?? zavod;
