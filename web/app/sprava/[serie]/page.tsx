import Link from "@/app/sprava/odkaz";
import { nactiNaTahu } from "@/lib/na-tahu-nacti";
import { ukolyRegaty, ukolyRocniku, vetaNaTahu, type Ukol } from "@/lib/na-tahu";
import { vseUznane } from "@/lib/vse-uznane";
import { notFound, redirect } from "next/navigation";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { Stav, StavVRamu, tridaRamu } from "@/app/stav";
import { Vypadek } from "@/app/vypadek";
import { datum } from "@/app/datum";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { NadpisRocniku, PataOkna, PruhRocniku } from "@/app/sprava/pruh-rocniku";
import { StavRegaty } from "@/app/sprava/stav-regaty";
import { PoleRegaty, UpravaTerminu } from "@/app/sprava/pole-regaty";
import { nactiJa } from "@/lib/ja";
import { nactiRocnik } from "@/lib/rocnik";
import { nactiZastavky, type ZastavkaVysledky } from "@/lib/vysledky";
import {
  jeKrokVpred,
  nactiKalendar,
  nazevPrechodu,
  prechod,
  type DruhZastavky,
  type StavZavodu,
  type ZastavkaRadek,
} from "@/lib/kalendar";
import { jenSveZastavky, polozkyRocniku, polozkyZastavky, prava, roleVRocniku, smi, type Udelena } from "@/lib/co-smim";
import { oddilyRegat } from "@/lib/regaty-k-zapisu";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";
import { publikaceAkce, publikaceRocnikuAkce, stavAkce, zalozAkce } from "./regaty/akce";
import { nactiRozepsany, type Rozepsany } from "./regaty/rozepsany";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Kalendář ročníku" };

type Parametry = {
  params: Promise<{ serie: string }>;
  searchParams: Promise<{
    odkud?: string;
    chyba?: string;
    stav?: string;
    co?: string;
    nastav?: StavZavodu;
    druh?: string;
    kde?: string;
  }>;
};

/**
 * <b>Tab „Kalendář"</b> na adrese ročníku (NA3, Filip 15. 12. 2026). Do té
 * doby se jmenoval *Regaty* a bydlel na `/regaty`; ta adresa sem přesměruje.
 * Přistávají tu všichni stejně (DR9-7); kdo Kalendář nemá (čistý editor),
 * jde na první tab, který má.
 *
 * <b>Úkoly ročníku mimo regaty</b> stojí nad seznamem v jedné kartě
 * „Ročník · na tahu jsi ty" (NA3-3). Bez úkolu karta není.
 *
 * Obsah je z 11. 12. 2026, i se vším, co uměl starý Kalendář
 * (konzilium nad navigací ročníku, 10. 12. 2026,
 * `docs/konzilium/navigace-rocniku/ZAVER.md`, bod 3 a *Rozhodl Filip*).
 *
 * <b>Shora dolů podle toho, jak často se na to sahá:</b> aktuální regata
 * (ta, která se jede, jinak nejbližší; dvě o jednom víkendu), řádek
 * „Minule" jen ke čtení, další regaty rozbalené kvůli lednovému potvrzování
 * termínů a pod zavřeným oddílem odjeté a zrušené. Oprava uzavřené regaty
 * je nestandardní zásah, proto není na ráně (Filip, 10. 12. 2026).
 *
 * <b>Každý úkon má jedno místo</b> (tabulka v bodě 3): založení sbaleně
 * nad dalšími regatami, termín neodjeté regaty sbaleně na řádku,
 * „Potvrdit termín" obrysově na řádku, zveřejnění ročníku v patce s druhým
 * klepnutím. Termín odjeté a zrušené regaty, zrušení, kroky zpět
 * a zveřejnění jedné regaty jsou v patě okna regaty; vypsání v dlaždici
 * *Vypsání závodu*. <b>V seznamu není žádné plné tlačítko.</b>
 *
 * <b>Dvě API, protože každé ví něco jiného:</b> kalendář nese stavy,
 * termíny a co kdo smí (`mozneStavy`), výsledky to, na koho se u regaty
 * čeká. Když výsledky nejdou přečíst, řádek se obejde bez věty o průběhu
 * — kvůli ní se tab neshodí.
 *
 * <b>Celé serverové a bez javascriptu</b> jako zbytek správy. Nabídku
 * tlačítek určuje API, ne tahle stránka.
 */
export default async function KalendarRocniku({ params, searchParams }: Parametry) {
  const { serie } = await params;
  const zpravy = await searchParams;

  const [{ stav, prehled }, { rocnik }, { ja }, vysledky, naTahu] = await Promise.all([
    nactiKalendar(serie),
    nactiRocnik(serie),
    nactiJa(),
    nactiZastavky(serie).catch(() => ({ stav: "vypadek" as const, data: undefined })),
    nactiNaTahu(serie),
  ]);
  const udelena = prava(ja);

  // Výpadek nesmí spolknout výsledek zápisu.
  if (stav === "vypadek")
    return (
      <>
        {zpravy.chyba && (
          <p className="hlaska chyba" role="alert">
            {zpravy.chyba}
          </p>
        )}
        <Vypadek />
      </>
    );
  if (stav === "neni") notFound();

  const hlava = (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <h1>Kalendář ročníku</h1>
    </>
  );
  const sem = `/sprava/${serie}`;

  // Kdo Kalendář nemá, ale něco v ročníku spravuje, přistane na svém tabu.
  if (ja) {
    const taby = polozkyRocniku(udelena, serie);
    if (taby.length > 0 && !taby.some((t) => t.kam === `/sprava/${encodeURIComponent(serie)}`)) redirect(taby[0].kam);
    if (roleVRocniku(udelena, serie).length === 0 || taby.length === 0)
      return (
        <>
          {hlava}
          <p className="prazdno">
            V tomhle ročníku nemáš žádnou roli — dává ji správce ročníku. <Link href="/napoveda#role">Kdo co smí</Link>.
          </p>
        </>
      );
  }

  if (stav === "neprihlasen")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na správu se musíš <Link href={prihlaseniZpet(sem)}>přihlásit</Link>.
        </p>
      </>
    );
  if (stav === "odmitnut")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Přihlášení vypršelo. <Link href={prihlaseniZpet(sem)}>Přihlas se znovu</Link>.
        </p>
      </>
    );
  if (stav === "nesmi" || !prehled)
    return (
      <>
        {hlava}
        <p className="prazdno">
          K regatám ročníku tu nemáš přístup — o roli požádej správce ročníku.{" "}
          <Link href="/napoveda#role">Kdo co smí</Link>.
        </p>
      </>
    );

  // Pořadatel jediné regaty vidí jen svou (`jenSveZastavky`); u cizích by
  // řádky vedly do oken, kam ho server nepustí.
  const jenSve = jenSveZastavky(udelena, serie);
  const viditelne = jenSve ? prehled.zastavky.filter((z) => jenSve.includes(z.slug)) : prehled.zastavky;
  const regaty = viditelne.filter((z) => (z.druh ?? "Pohar") === "Pohar");
  const akce = viditelne.filter((z) => z.druh === "Akce");
  const jsemRozhodci = smi(udelena, { role: "Rozhodci", serie });
  const prubehy = new Map((vysledky.data ?? []).map((v) => [v.zavod, v]));

  const dnes = new Date().toISOString().slice(0, 10);
  const { aktualni, minule, dalsi, odjeteAZrusene } = oddilyRegat(regaty, dnes);
  const dnesSeJede = regaty.some((z) => z.stav === "Vypsany" && z.datum <= dnes && (z.datumKonce ?? z.datum) >= dnes);

  // Odmítnutý formulář se vrátí vyplněný — jen s chybou, jinak je cookie stará.
  const rozepsany = zpravy.chyba ? await nactiRozepsany(serie) : null;
  const chybaU = (slug: string) =>
    rozepsany && rozepsany.zavod === slug && zpravy.kde === slug
      ? { text: zpravy.chyba, pole: rozepsany.pole }
      : undefined;

  // Hláška po zápisu patří k místu, kde se klepnulo (`kde`): k řádku, do
  // zakládání, do patky. Jinak nahoru pod nadpis.
  const hlaskaU = (kde: string) =>
    zpravy.kde === kde ? <Hlaska zpravy={zpravy} druh={akce.some((a) => a.slug === kde) ? "Akce" : "Pohar"} /> : null;
  const znamaMista = new Set([...viditelne.map((z) => z.slug), "zalozeni", "rocnik"]);
  const nahore = !zpravy.kde || !znamaMista.has(zpravy.kde);

  const radek = (z: ZastavkaRadek, upravy: boolean) => (
    <li key={z.slug} id={z.slug}>
      <RadekRegaty
        serie={serie}
        z={z}
        v={prubehy.get(z.slug)}
        udelena={udelena}
        upravy={upravy}
        chyba={chybaU(z.slug)}
        hlaska={hlaskaU(z.slug)}
        naTahu={ukolyRegaty(naTahu, z.slug)}
      />
    </li>
  );

  const naAkcich = zpravy.druh === "akce" || akce.some((a) => a.slug === zpravy.kde);

  return (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <PruhRocniku serie={serie} aktivni="kalendar" />
      <NadpisRocniku
        serie={serie}
        nazevRocniku={prehled.serieNazev}
        tab="kalendar"
        podtitulek={
          <>
            {regaty.length} {tvarRegat(regaty.length)}
            {dnesSeJede && " · dnes se jede"}
            {rocnik && !rocnik.publikovano && " · ročník je skrytý"}
            {/* Fakt z dřívější karty „Všechno uznané" v Co teď (Z6), jen
                pro rozhodčího: uznání je jeho práce. */}
            {jsemRozhodci && vseUznane(prehled.zastavky) !== null && " · všechny uznané"}
          </>
        }
      />

      {/* Jednu sezónu po zrušení tabu Zápis výsledků (konzilium nad navigací
          ročníku, bod 6): kdo přišel ze staré záložky, ať ví, kam to odešlo.
          Věta neříká „přestěhovalo se do Co teď" — nic se nestěhovalo,
          výsledky byly v okně regaty vždycky. */}
      {zpravy.odkud === "vysledky" && (
        <p className="hlaska" role="status">
          Výsledky se zapisují v okně regaty: klepni na regatu a vyber Rozjížďky.
          Co čeká na tebe, ukáže červené číslo u regaty.
        </p>
      )}
      {/* Totéž pro zrušený tab Lodě (NA9, 15. 12. 2026). Odkaz dostane jen
          ten, komu Lodě ročníku tlačítko Detail lodi ukážou. */}
      {zpravy.odkud === "lode" && (
        <p className="hlaska" role="status">
          Přihlášky se vyřizují v okně regaty.{" "}
          {jsemRozhodci ? (
            <>
              Kapitány, přejmenování a deaktivaci najdeš v detailu lodi: vede na něj tlačítko v{" "}
              <Link href={`/serie/${encodeURIComponent(serie)}/lode`}>Lodích ročníku</Link>.
            </>
          ) : (
            "Loď, která čeká na rozhodnutí mimo regatu, stojí tady nahoře."
          )}
        </p>
      )}

      {nahore && <Hlaska zpravy={zpravy} />}

      <KartaRocniku ukoly={ukolyRocniku(naTahu)} />

      {/* <b>Aktuální regata</b> (Filip, 10. 12. 2026: *„my asi nikdy
          neřešíme standardně různé regaty, jenom tu aktuální"*). Prázdný
          stav má větu pro oba případy, kdy nastane — nový ročník bez regat
          a starý ročník, kde je všechno za námi (psycholog, kolo 3). */}
      <section className="regaty-aktualni" aria-labelledby="nadpis-aktualni">
        <h2 id="nadpis-aktualni">
          {aktualni.some((z) => z.stav === "Vypsany" && z.datum <= dnes)
            ? "Jede se"
            : aktualni.length > 1
              ? "Nejbližší regaty"
              : "Nejbližší regata"}
        </h2>
        {aktualni.length > 0 ? (
          <ul className="seznam seznam-regat">{aktualni.map((z) => radek(z, true))}</ul>
        ) : (
          <p className="prazdno">
            {jenSve
              ? regaty.length === 0
                ? "Nemáš roli u žádné regaty tohohle ročníku."
                : "Tvoje regata už je za námi — najdeš ji níž mezi odjetými."
              : regaty.length === 0
                ? prehled.smiZalozit
                  ? "V ročníku zatím žádná regata není. Založíš ji níž, rozbalením Nová regata."
                  : "V ročníku zatím žádná regata není. Zakládá je rozhodčí ročníku."
                : "Žádná regata ročníku už před námi není. Odjeté a zrušené jsou níž."}
          </p>
        )}

        {/* <b>Minule</b> (Filip, 10. 12. 2026: *„může se někdo chtít podívat
            v týdnu, jak se o víkendu jelo, ale pole už se soustředí na regatu
            následující"*). Jen čtecí odkaz do okna; oprava jde dál přes
            uznání a v seznamu nic nemění. */}
        {minule && (
          <p className="regaty-minule">
            <Link href={`/sprava/${encodeURIComponent(serie)}/zavod/${encodeURIComponent(minule.slug)}`}>
              <span className="stitek-minule">Minule</span>{" "}
              <span className="nazev">{minule.nazev}</span>{" "}
              <span className="termin">{datum(minule.datum, minule.datumKonce)}</span>
              {prubehy.get(minule.slug) && (
                <span className="prubeh">
                  {" · "}
                  {prubehy.get(minule.slug)!.publikovanych}{" "}
                  {tvarRozjizdek(prubehy.get(minule.slug)!.publikovanych)} venku
                </span>
              )}
              {/* DR9-3: i odjetá regata může čekat na úkon (vrácené
                  výsledky, uznání) — badge tabu musí mít kam vést. */}
              {ukolyRegaty(naTahu, minule.slug).length > 0 && (
                <>
                  {" "}
                  <span className="odznak" aria-label={`, čeká ${ukolyRegaty(naTahu, minule.slug).length}`}>
                    {ukolyRegaty(naTahu, minule.slug).length}
                  </span>{" "}
                  <span className="na-tahu">{vetaNaTahu(ukolyRegaty(naTahu, minule.slug))}</span>
                </>
              )}
            </Link>
          </p>
        )}
      </section>

      {/* <b>Zakládání se sbaluje</b> (konzilium nad revizí webu, bod 14;
          tabulka v bodě 3 závěru nad navigací ročníku). Rozbalené zůstává,
          dokud ročník nemá jedinou regatu — tehdy je zakládání to jediné,
          proč sem člověk přišel. Stojí nad dalšími regatami, ne nad
          aktuální: ta musí být na telefonu vidět bez posunu (ergonomie,
          *Co se při stavbě zapomene první*). Po chybě se otevírá zpátky
          podle `kde=zalozeni`. */}
      {prehled.smiZalozit && (
        <details
          className="uprava-samostatna"
          id="nova-regata"
          open={regaty.length === 0 || (zpravy.kde === "zalozeni" && zpravy.druh !== "akce")}
        >
          <summary>Nová regata</summary>
          {zpravy.druh !== "akce" && hlaskaU("zalozeni")}
          <FormularZalozeni serie={serie} akce={false} rozepsane={rozepsany?.zavod === "" && zpravy.druh !== "akce" ? rozepsany.pole : undefined} />
        </details>
      )}

      {/* <b>Další regaty rozbalené</b>: v lednu se na nich potvrzují termíny
          (H2, 8 klepnutí místo 32) a zavřený oddíl by z každého udělal dvě. */}
      {dalsi.length > 0 && (
        <>
          <h2>Další regaty</h2>
          <ul className="seznam seznam-regat">{dalsi.map((z) => radek(z, true))}</ul>
        </>
      )}

      {/* <b>Odjeté a zrušené pod zavřeným oddílem s počtem</b> (Filip,
          10. 12. 2026, bod 4). Úprava výsledků minulé uzavřené regaty je
          nestandardní zásah a nemá být na ráně. Řádky jsou jen odkazy do
          okna: termín odjeté a zrušené regaty bydlí v jeho patě (H1). */}
      {odjeteAZrusene.length > 0 && (
        <details
          className="oddil-regat"
          open={odjeteAZrusene.some((z) => z.slug === zpravy.kde || ukolyRegaty(naTahu, z.slug).length > 0)}
        >
          <summary>Odjeté a zrušené regaty ({odjeteAZrusene.length})</summary>
          <ul className="seznam seznam-regat">{odjeteAZrusene.map((z) => radek(z, false))}</ul>
        </details>
      )}

      {/* <b>Komunitní akce</b> — dřív vlastní tab Kalendáře, teď sbalený
          oddíl s větou, čím akce nejsou (tabulka v bodě 3). Akce nemá okno
          regaty, takže její kroky i termín zůstávají na kartě. Formuláře
          nesou `zpet=akce`: bez něj by se akce založila jako regata poháru. */}
      {(akce.length > 0 || prehled.smiZalozit) && (
        <details className="oddil-regat" id="akce" open={naAkcich}>
          <summary>Komunitní akce ({akce.length})</summary>
          <p className="poznamka">
            Akce se do poháru nepočítá a nemá výsledky ani přihlášky lodí; psát se
            k ní dá jako k regatě.
          </p>
          {zpravy.druh === "akce" && hlaskaU("zalozeni")}
          {prehled.smiZalozit && (
            <details
              className="uprava-samostatna"
              open={akce.length === 0 || (zpravy.kde === "zalozeni" && zpravy.druh === "akce")}
            >
              <summary>Nová akce</summary>
              <FormularZalozeni serie={serie} akce rozepsane={rozepsany?.zavod === "" && zpravy.druh === "akce" ? rozepsany.pole : undefined} />
            </details>
          )}
          {akce.length > 0 && (
            <ul className="seznam">
              {akce.map((z) => (
                <li key={z.slug} id={z.slug}>
                  <KartaAkce serie={serie} zastavka={z} chyba={chybaU(z.slug)} hlaska={hlaskaU(z.slug)} />
                </li>
              ))}
            </ul>
          )}
        </details>
      )}

      {/* <b>Patka: zveřejnění ročníku</b> (tabulka v bodě 3). Nepublikovaný
          ročník schová i regaty, které jsou samy publikované — bez téhle
          věty by se hledalo, proč je web prázdný (Filip, 23. 9. 2026).
          <b>Obojí s druhým klepnutím</b>: zveřejnění ukáže veřejnosti celý
          ročník naráz, skrytí ho naráz vezme. `div`, ne `p`: uvnitř odstavce
          nesmí být formulář. */}
      {rocnik && (
        <div className="patka-regat" id="rocnik">
          {hlaskaU("rocnik")}
          <p className={rocnik.publikovano ? "poznamka" : "hlaska chyba"} role="status">
            <b>Ročník je {rocnik.publikovano ? "venku" : "skrytý"}.</b>{" "}
            {rocnik.publikovano
              ? "Veřejné stránky ho ukazují i s publikovanými regatami."
              : "Veřejné stránky ho neukazují vůbec — ani regaty a výsledky, které jsou samy publikované."}{" "}
            {!rocnik.publikovano && !rocnik.smiPublikovat && (
              <Link href="/napoveda#proc-neni-venku">Proč web nic neukazuje</Link>
            )}
          </p>
          {rocnik.smiPublikovat && !rocnik.publikovano && (
            <DruheKlepnuti
              shrnuti="Zveřejnit ročník…"
              veta="Veřejné stránky začnou ukazovat celý ročník — kalendář i regaty a výsledky, které jsou samy zveřejněné. Skrýt ho půjde tímtéž místem."
              tlacitko={`Opravdu zveřejnit ročník ${prehled.serieNazev}`}
              akce={publikaceRocnikuAkce}
              nebezpecne={false}
            >
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="publikovano" value="ano" />
            </DruheKlepnuti>
          )}
          {rocnik.smiPublikovat && rocnik.publikovano && (
            <DruheKlepnuti
              shrnuti="Skrýt ročník…"
              veta="Veřejné stránky přestanou ukazovat celý ročník — kalendář, výsledky i průběžné pořadí, i regaty, které jsou samy zveřejněné. Zpátky ho pustíš tímtéž místem."
              tlacitko={`Opravdu skrýt ročník ${prehled.serieNazev}`}
              akce={publikaceRocnikuAkce}
            >
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="publikovano" value="ne" />
            </DruheKlepnuti>
          )}
        </div>
      )}

      <PataOkna serie={serie} />
    </>
  );
}

/**
 * <b>„Ročník · na tahu jsi ty"</b> (NA3-3): úkoly, které nepatří žádné
 * regatě — zveřejnit ročník, potvrdit termíny a lodě, o kterých v okně
 * regaty rozhodnout nejde. Každá věc je odkaz tam, kde se úkon dělá;
 * tlačítka se tu neopakují, aby měl úkon jedno místo.
 */
function KartaRocniku({ ukoly }: { ukoly: Ukol[] }) {
  if (ukoly.length === 0) return null;
  return (
    <section className="karta-rocniku" aria-labelledby="rocnik-na-tahu">
      <h2 id="rocnik-na-tahu">
        Ročník <span className="detail">· na tahu jsi ty</span>
      </h2>
      <ul>
        {ukoly.map((u) => (
          <li key={u.nazev}>
            <span className="ukon">{u.nazev}</span>
            {u.veci.map((v) => (
              // Obyčejný odkaz: cíl bývá kotva na téže stránce.
              <a key={v.kam} href={v.kam}>
                {v.text}
              </a>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

const tvarRegat = (n: number) => (n === 1 ? "regata" : n > 1 && n < 5 ? "regaty" : "regat");
const tvarRozjizdek = (n: number) => (n === 1 ? "rozjížďka" : n > 1 && n < 5 ? "rozjížďky" : "rozjížděk");

/**
 * Jeden řádek regaty: odkaz do okna a pod ním úkony, které na řádek patří
 * — „Potvrdit termín" a sbalená úprava termínu neodjeté regaty. Odjeté
 * a zrušené (`upravy=false`) jsou jen odkaz.
 */
function RadekRegaty({
  serie,
  z,
  v,
  udelena,
  upravy,
  chyba,
  hlaska,
  naTahu = [],
}: {
  serie: string;
  /** Úkony této regaty, které čekají na toho, kdo se dívá (DR9-3). */
  naTahu?: Ukol[];
  z: ZastavkaRadek;
  v?: ZastavkaVysledky;
  udelena: Udelena[];
  upravy: boolean;
  chyba?: { text?: string; pole: Rozepsany["pole"] };
  hlaska: React.ReactNode;
}) {
  const zrusena = z.stav === "Zruseny";
  // Odkaz dostane jen ten, kdo v okně regaty něco najde.
  const maOkno = polozkyZastavky(udelena, serie, z.slug).length > 0;
  // <b>Potvrdit termín na řádku</b> (H2, 8 : 0). Nabídku určuje API —
  // `mozneStavy` ho nese jen tomu, kdo termín potvrzovat smí.
  const potvrdit = upravy && z.stav === "Planovany" && z.mozneStavy.includes("Potvrzeny");
  const termin = upravy && z.smiUpravit;

  const obsah = (
    <>
      <span className={`nazev${zrusena ? " skrtnute" : ""}`}>{z.nazev}</span>
      <Stav stav={z.stav} />
      {/* DR9-3: druhý stupeň kaskády. Počet a slovesa úkonů, které na
          člověka u téhle regaty čekají; počítá je `lib/na-tahu.ts`. */}
      {naTahu.length > 0 && (
        <>
          <span className="odznak" aria-label={`, čeká ${naTahu.length}`}>
            {naTahu.length}
          </span>
          <span className="na-tahu">{vetaNaTahu(naTahu)}</span>
        </>
      )}
      {/* Nezveřejněná regata není chyba, ale musí být vidět: v kalendáři na
          webu prostě není. */}
      {!z.publikovano && <span className="stitek neverejne">nezveřejněno</span>}
      {/* Zavřel to automat, ne člověk (Filip, 21. 11. 2026). */}
      {z.uzavrenoAutomatemV && (
        <span className="stitek" title="Na konec dne se zapomnělo, server regatu zavřel po dvou dnech.">
          uzavřeno samo
        </span>
      )}
      <span className="prubeh">{prubeh(z, v, udelena, serie, upravy)}</span>
      <span className="termin">
        {datum(z.datum, z.datumKonce)}
        {z.puvodniDatum && <span className="presun"> · přesunuto z {datum(z.puvodniDatum)}</span>}
      </span>
    </>
  );

  return (
    <>
      {maOkno ? (
        <Link className={`radek-regaty${naTahu.length ? " ma-tah" : ""}`} href={`/sprava/${encodeURIComponent(serie)}/zavod/${encodeURIComponent(z.slug)}`}>
          {obsah}
        </Link>
      ) : (
        <div className={`radek-regaty${naTahu.length ? " ma-tah" : ""}`}>{obsah}</div>
      )}
      {hlaska}
      {(potvrdit || termin || (z.poradatel && upravy)) && (
        <div className="radek-ukony">
          {/* Medailonek je u klubu, ne u regaty, ale tady je jediné místo,
              odkud se k pořadateli dá dojít — zůstal, když se Kalendář
              rozpustil v Regatách. */}
          {z.poradatel && upravy && (
            <span className="poradatel">
              {z.poradatel}
              {z.poradatelSlug && z.smiMedailonek && (
                <>
                  {" · "}
                  <Link href={`/sprava/${serie}/poradatele/${z.poradatelSlug}`}>medailonek →</Link>
                </>
              )}
            </span>
          )}
          {potvrdit && (
            <form action={stavAkce}>
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="zavod" value={z.slug} />
              <input type="hidden" name="nazev" value={z.nazev} />
              <input type="hidden" name="stav" value="Potvrzeny" />
              {/* Viditelný text napřed — viz obrazovka přihlášek. */}
              <button
                type="submit"
                className="obrys"
                aria-label={`Potvrdit termín regaty ${z.nazev} — ${prechod("Potvrzeny").popis}`}
              >
                Potvrdit termín
              </button>
            </form>
          )}
          {termin && <UpravaTerminu serie={serie} zastavka={z} chyba={chyba} />}
        </div>
      )}
    </>
  );
}

/**
 * Jedna věta o tom, jak daleko regata je — a <b>vždycky s adresátem</b>,
 * když se čeká.
 *
 * <b>Jmenovatel tu nikdy nestojí.</b> „2 ze 4 rozjížděk" by tvrdilo plán,
 * který neexistuje: počet rozjížděk se rozhoduje na vodě podle větru.
 */
function prubeh(
  z: ZastavkaRadek,
  v: ZastavkaVysledky | undefined,
  udelena: Udelena[],
  serie: string,
  neodjeta: boolean,
): React.ReactNode {
  if (z.stav === "Zruseny") return <span className="klid">nekonala se</span>;
  const jsemPoradatel = smi(udelena, { role: "Organizator", serie, zavod: z.slug });
  const jsemRozhodci = smi(udelena, { role: "Rozhodci", serie });

  if (v && v.kRevizi.length > 0)
    return (
      <span className="ceka">
        {v.kRevizi.length} {tvarRozjizdek(v.kRevizi.length)} k revizi ·{" "}
        {jsemPoradatel ? "čeká na tebe" : "čeká na pořadatele"}
      </span>
    );

  if (v && v.kPodpisu.length > 0)
    return (
      <span className="ceka">
        {v.kPodpisu.length} {tvarRozjizdek(v.kPodpisu.length)}{" "}
        {jsemRozhodci ? "s otevřeným zápisem · zamkne ho tvé uznání" : "s otevřeným zápisem · zamkne ho uznání rozhodčího"}
      </span>
    );

  if (v && v.publikovanych > 0)
    return (
      <span className="klid">
        {v.publikovanych} {tvarRozjizdek(v.publikovanych)} venku
      </span>
    );

  if (z.stav === "Planovany") return <span className="klid">termín zatím nepotvrzený</span>;
  if (z.stav === "Potvrzeny") return <span className="klid">čeká na vypsání závodu</span>;
  if (!neodjeta || z.stav === "Odjety") return <span className="klid">bez zveřejněných výsledků</span>;
  return <span className="klid">zatím bez zapsaných výsledků</span>;
}

/** Formulář nové regaty nebo akce. Tvar polí sdílí s úpravou termínu. */
function FormularZalozeni({
  serie,
  akce,
  rozepsane,
}: {
  serie: string;
  akce: boolean;
  rozepsane?: Rozepsany["pole"];
}) {
  return (
    <form action={zalozAkce} className="formular dvojice">
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zpet" value={akce ? "akce" : ""} />
      <PoleRegaty akce={akce} rozepsane={rozepsane} />
      <button type="submit">{akce ? "Založit akci" : "Založit do předběžného kalendáře"}</button>
      <p className="poznamka">
        {akce
          ? "Akce vznikne jako plánovaná a veřejnost ji zatím neuvidí."
          : "Regata vznikne jako plánovaná a veřejnost ji zatím neuvidí."}{" "}
        <Link href="/napoveda#vypsat-regatu">Co přijde potom</Link>
      </p>
    </form>
  );
}

/**
 * Karta komunitní akce. <b>Akce okno regaty nemá</b>, takže kroky vpřed,
 * zveřejnění, kroky zpět i termín zůstávají na kartě — tytéž, které nesla
 * v Kalendáři. Kroky zpět stojí týmž oddílem jako v okně regaty, ať se dvě
 * podoby téhož nerozejdou.
 */
function KartaAkce({
  serie,
  zastavka,
  chyba,
  hlaska,
}: {
  serie: string;
  zastavka: ZastavkaRadek;
  chyba?: { text?: string; pole: Rozepsany["pole"] };
  hlaska: React.ReactNode;
}) {
  const zrusena = zastavka.stav === "Zruseny";
  const vpred = zastavka.mozneStavy.filter((na) => jeKrokVpred(zastavka.stav, na));
  const zverejnit = zastavka.smiPublikovat && !zastavka.publikovano;

  return (
    <div
      className={`karta ${tridaRamu(zastavka.stav)} ${zrusena ? "zrusena" : ""} ${
        zastavka.publikovano ? "" : "karta-neverejna"
      }`}
    >
      <StavVRamu stav={zastavka.stav} akce />
      <div className="nazev">
        <span className={zrusena ? "skrtnute" : undefined}>{zastavka.nazev}</span>
        {zastavka.typ && <span className="stitek">{zastavka.typ}</span>}
        {!zastavka.publikovano && <span className="stitek neverejne">nezveřejněno</span>}
      </div>
      <div className="detail">
        {datum(zastavka.datum, zastavka.datumKonce)}
        {zastavka.poradatel && ` · ${zastavka.poradatel}`}
        {zastavka.puvodniDatum && <span className="presun"> · přesunuto z {datum(zastavka.puvodniDatum)}</span>}
      </div>
      {hlaska}

      {(vpred.length > 0 || zverejnit) && (
        <div className="stavy">
          {vpred.map((na) => (
            <form key={na} action={stavAkce}>
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="zavod" value={zastavka.slug} />
              <input type="hidden" name="nazev" value={zastavka.nazev} />
              <input type="hidden" name="stav" value={na} />
              <input type="hidden" name="zpet" value="akce" />
              <button
                type="submit"
                title={prechod(na, "Akce").popis}
                aria-label={`${nazevPrechodu(zastavka.stav, na, "Akce")} — ${prechod(na, "Akce").popis}`}
              >
                {nazevPrechodu(zastavka.stav, na, "Akce")}
              </button>
            </form>
          ))}
          {zverejnit && (
            <form action={publikaceAkce}>
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="zavod" value={zastavka.slug} />
              <input type="hidden" name="nazev" value={zastavka.nazev} />
              <input type="hidden" name="publikovano" value="ano" />
              <input type="hidden" name="zpet" value="akce" />
              <button type="submit" title="Objeví se v kalendáři na webu i s tím, v jakém je stavu.">
                Zveřejnit
              </button>
            </form>
          )}
        </div>
      )}

      <StavRegaty
        serie={serie}
        zastavka={zastavka}
        skryta={{ zpet: "akce" }}
        stavAkce={stavAkce}
        publikaceAkce={publikaceAkce}
      />

      {zastavka.smiUpravit && <UpravaTerminu serie={serie} zastavka={zastavka} chyba={chyba} />}
    </div>
  );
}

/** Věta po zápisu. Skládá se tady, protože jména regat zná stránka, ne akce. */
function Hlaska({
  zpravy,
  druh,
}: {
  zpravy: { chyba?: string; stav?: string; co?: string; nastav?: StavZavodu; druh?: string };
  druh?: DruhZastavky;
}) {
  if (zpravy.chyba)
    return (
      <p className="hlaska chyba" role="alert">
        {zpravy.chyba}
      </p>
    );
  if (!zpravy.stav) return null;
  return (
    <p className="hlaska hotovo" role="status">
      {hotovo(zpravy.stav, zpravy.co, zpravy.nastav, druh ?? (zpravy.druh === "akce" ? "Akce" : "Pohar"))}
    </p>
  );
}

function hotovo(stav: string, co?: string, nastav?: StavZavodu, druh?: DruhZastavky) {
  const akce = druh === "Akce";
  // Jméno nese i to podstatné jméno: věty níž jsou v ženském rodě podle
  // „regaty", ale jména regat mají rod svůj — bez něj vyjde „Jarní vítr
  // uložena" (zkouška ovládání, 9. 10. 2026).
  const druhNazev = akce ? "Akce" : "Regata";
  const jmeno = co ? `${druhNazev} „${co}"` : druhNazev;

  switch (stav) {
    case "zalozeno":
      return akce
        ? `${jmeno} je mezi komunitními akcemi. Veřejnost ji zatím nevidí.`
        : `${jmeno} je v předběžném kalendáři. Veřejnost ji zatím nevidí.`;
    case "ulozeno":
      return `${jmeno} uložena.`;
    case "prepnuto":
      return nastav === "Zruseny" && !akce
        ? `${jmeno} zrušena. Do poháru se nepočítá.`
        : `${jmeno} — ${prechod(nastav ?? "Planovany", druh).popis}`;
    case "venku":
      return `${jmeno} je v kalendáři na webu.`;
    case "stazeno":
      return `${jmeno} z webu zmizela. Stav regaty se tím nezměnil.`;
    case "vyndano":
      return "Loď je vyndaná z poháru. Loď sama zůstala, jen už v ročníku není.";
    case "rocnikVenku":
      return "Ročník je venku. Veřejné stránky ho zase ukazují.";
    case "rocnikSkryty":
      return "Ročník je skrytý. Veřejné stránky neukazují ani jeho regaty a výsledky.";
    default:
      return "Hotovo.";
  }
}
