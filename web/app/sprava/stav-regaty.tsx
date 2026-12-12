import Link from "@/app/sprava/odkaz";
import { popisStavu } from "@/app/stav";
import { ZaznamyUkonu } from "@/app/sprava/zaznamy-ukonu";
import {
  jeKrokVpred,
  nasledekKroku,
  nasledekSkryti,
  nazevKrokuSeJmenem,
  nazevPrechodu,
  prechod,
  zastavka as nactiZastavku,
  type ZastavkaRadek,
} from "@/lib/kalendar";
import { publikaceRegatyAkce, stavRegatyAkce } from "./stav-regaty-akce";
import { UpravaTerminu } from "./pole-regaty";
import { nactiRozepsany } from "./[serie]/regaty/rozepsany";

type Zapis = (formular: FormData) => Promise<void>;

/** Co se právě povedlo — z adresy po přesměrování (`stav-regaty-akce.ts`). */
export type HlaseniRegaty = "prepnuto" | "venku" | "skryto" | "ulozeno" | "termin";

/**
 * Oddíl <b>„Stav regaty: odjeto · na webu"</b> — jediné místo, kde se stav
 * a zveřejnění jedné regaty vrací zpět (konzilium nad revizí webu,
 * 27. 11. 2026, bod 2; hlasování 3 : 2 pro patu okna proti vlastní stránce).
 *
 * <b>Proč ne na kartě v kalendáři</b>, kde ty kroky stály do teď: v řadě
 * osmi stejných karet zůstává omyl „správný úkon, špatná regata"
 * (7-psycholog). Tady je na obrazovce regata jedna, její jméno stojí
 * v nadpisu a každé tlačítko ho nese znovu.
 *
 * <b>Sbalený je schválně, a je to to druhé klepnutí</b> (bod 6): krok,
 * který ubírá veřejnosti nebo hýbe pohárem, má před sebou rozbalení a větu
 * následku. Třetí klepnutí už nikde není — tlačítko uvnitř rovnou zapisuje.
 *
 * <b>Nabídku určuje API</b>, stejně jako v kalendáři: `mozneStavy` nese jen
 * to, co zápis pustí tomuhle člověku. Krok, který server odmítá všem
 * (`procNejdeZpet`), tu stojí jako věta bez tlačítka.
 *
 * `sVpred` přidá i kroky vpřed. V okně regaty ano — kdo si přečte „vypsáno
 * · nezveřejněno", čeká, že to tamtéž půjde změnit; na kartě komunitní
 * akce ne, tam stojí krok vpřed hned vedle.
 *
 * <b>Potvrdit termín a Vypsat závod pata nenabízí</b> (konzilium nad
 * navigací ročníku, 10. 12. 2026, H2 a H3; postaveno 11. 12. 2026).
 * Potvrzení je obrysové tlačítko na řádku v tabu Regaty, vypsání dlaždice
 * *Vypsání závodu*. Každý úkon má jedno místo — kdyby zůstal i tady,
 * zdvojení by se jen přestěhovalo. Místo tlačítka stojí věta, kde ten krok
 * je, ať zmizelé tlačítko nevypadá jako ztracené právo.
 *
 * <b>Termín odjeté a zrušené regaty bydlí tady</b> (H1, 5 : 3), s větou,
 * že přesun pošle upozornění — vzít zpátky nejde. Termín neodjeté regaty
 * je na jejím řádku v tabu Regaty.
 */
export function StavRegaty({
  serie,
  zastavka,
  skryta,
  stavAkce,
  publikaceAkce,
  hlaseni,
  sVpred = false,
  kotva,
  termin,
  zaznamy,
}: {
  serie: string;
  zastavka: ZastavkaRadek;
  /** Skrytá pole navíc — podle nich akce pozná, kam se po zápisu vrátit. */
  skryta: Record<string, string>;
  stavAkce: Zapis;
  publikaceAkce: Zapis;
  hlaseni?: string;
  sVpred?: boolean;
  /** `id` oddílu. V okně regaty je jeden; na kartách v seznamu žádný. */
  kotva?: string;
  /**
   * Formulář termínu odjeté nebo zrušené regaty — jen v patě okna.
   * `usek` je obrazovka, na kterou se po zápisu vrátit.
   */
  termin?: { usek: string; chyba?: { text?: string; pole: Record<string, string> } };
  /** Kdo co udělal — jen v patě okna, na konci oddílu. */
  zaznamy?: React.ReactNode;
}) {
  const { stav, druh, nazev } = zastavka;
  const akce = druh === "Akce";
  const vsechnyVpred = sVpred ? zastavka.mozneStavy.filter((na) => jeKrokVpred(stav, na)) : [];
  // V patě okna jen Odjeto: potvrzení a vypsání mají svá místa (H2, H3).
  const vpred = vsechnyVpred.filter((na) => na !== "Potvrzeny" && na !== "Vypsany");
  // Na samotné dlaždici vypsání by věta „vypsat jde v dlaždici…" ukazovala
  // na tlačítko o kus výš.
  const jinde = vsechnyVpred.filter(
    (na) => na === "Potvrzeny" || (na === "Vypsany" && termin?.usek !== "vypsani"),
  );
  const smiTermin =
    !!termin && !akce && zastavka.smiUpravit && (stav === "Odjety" || stav === "Zruseny");
  const zpet = zastavka.mozneStavy.filter((na) => !jeKrokVpred(stav, na));
  const zverejnit = sVpred && zastavka.smiPublikovat && !zastavka.publikovano;
  const skryt = zastavka.smiPublikovat && zastavka.publikovano;

  // Kdo tu nemůže nic, nedostane ani záhlaví: stav čte v nadpisu obrazovky
  // a rozbalovač bez obsahu by byl klepnutí naprázdno.
  if (!vpred.length && !jinde.length && !zpet.length && !zverejnit && !skryt && !zastavka.procNejdeZpet && !smiTermin)
    return null;

  const pole = (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zastavka.slug} />
      <input type="hidden" name="nazev" value={nazev} />
      {Object.entries(skryta).map(([klic, hodnota]) => (
        <input key={klic} type="hidden" name={klic} value={hodnota} />
      ))}
    </>
  );

  const jmeno = `${akce ? "Akce" : "Regata"} „${nazev}"`;
  const povedloSe =
    hlaseni === "prepnuto" ? `${jmeno} — ${prechod(stav, druh).popis}`
    : hlaseni === "venku" ? `${jmeno} je v kalendáři na webu.`
    : hlaseni === "skryto" ? `${jmeno} z webu zmizela. Stav se tím nezměnil.`
    : hlaseni === "ulozeno" ? `${jmeno}: termín a údaje uložené.`
    : null;
  const otevrit = povedloSe !== null || (hlaseni === "termin" && smiTermin);

  return (
    <details className="stav-regaty" id={kotva} open={otevrit}>
      <summary>
        Stav {akce ? "akce" : "regaty"}: <b>{popisStavu(stav, akce)}</b> ·{" "}
        {zastavka.publikovano ? "na webu" : "nezveřejněno"}
      </summary>

      {povedloSe && (
        <p className="hlaska hotovo" role="status">
          {povedloSe}
        </p>
      )}

      {(vpred.length > 0 || zverejnit) && (
        <div className="kroky-vpred">
          {vpred.map((na) => (
            <form key={na} action={stavAkce}>
              {pole}
              <input type="hidden" name="stav" value={na} />
              <button type="submit">{nazevPrechodu(stav, na, druh)}</button>
              <span className="poznamka">{prechod(na, druh).popis}</span>
            </form>
          ))}
          {zverejnit && (
            <form action={publikaceAkce}>
              {pole}
              <input type="hidden" name="publikovano" value="ano" />
              <button type="submit">Zveřejnit</button>
              <span className="poznamka">
                Objeví se v kalendáři na webu i s tím, v jakém je stavu.
              </span>
            </form>
          )}
        </div>
      )}

      {jinde.length > 0 && (
        <p className="poznamka">
          {jinde.includes("Potvrzeny") && (
            <>
              Termín se potvrzuje na řádku regaty v tabu{" "}
              <Link href={`/sprava/${encodeURIComponent(serie)}/regaty#${encodeURIComponent(zastavka.slug)}`}>Regaty</Link>.{" "}
            </>
          )}
          {jinde.includes("Vypsany") && (
            <>
              Vypsat závod jde v dlaždici{" "}
              <Link href={`/sprava/${encodeURIComponent(serie)}/vypsani/${encodeURIComponent(zastavka.slug)}#vypsat`}>
                Vypsání závodu
              </Link>
              .
            </>
          )}
        </p>
      )}

      {smiTermin && termin && (
        <UpravaTerminu
          serie={serie}
          zastavka={zastavka}
          okno={termin.usek}
          chyba={hlaseni === "termin" ? termin.chyba : undefined}
          trida="uprava termin-v-pate"
        />
      )}

      {(zpet.length > 0 || skryt || zastavka.procNejdeZpet) && (
        <ul className="kroky-zpet">
          {zpet.map((na) => (
            <li key={na}>
              <p>{nasledekKroku(stav, na, druh, zastavka.publikovano)}</p>
              <form action={stavAkce}>
                {pole}
                <input type="hidden" name="stav" value={na} />
                <button type="submit" className={na === "Zruseny" ? "nebezpecne" : undefined}>
                  {nazevKrokuSeJmenem(stav, na, nazev, druh)}
                </button>
              </form>
            </li>
          ))}

          {/* Krok, který server odmítne, se nenabízí — a místo, kde by
              tlačítko stálo, nesmí zůstat prázdné: zmizelé tlačítko si
              člověk vyloží jako vlastní chybu. Větu posílá server
              (`Kalendar.ProcNejdeZpetZOdjete`), a jen tomu, kdo by krok
              jinak směl. */}
          {zastavka.procNejdeZpet && (
            <li>
              <p>{zastavka.procNejdeZpet}</p>
            </li>
          )}

          {skryt && (
            <li>
              <p>{nasledekSkryti(stav, druh)}</p>
              <form action={publikaceAkce}>
                {pole}
                <input type="hidden" name="publikovano" value="ne" />
                <button type="submit">
                  Skrýt {akce ? "akci" : "regatu"} {nazev} na webu
                </button>
              </form>
            </li>
          )}
        </ul>
      )}

      {zaznamy}
    </details>
  );
}

/**
 * Tentýž oddíl <b>v patě okna regaty</b> — pod každou agendou, která nese
 * pruh úkonů, a na stejném místě, aby se nehledal.
 *
 * Řádek regaty se čte z kalendáře; kdo ho číst nesmí (pomocník u vody),
 * nedostane nic, a kvůli patě se obrazovka neshodí. `usek` je úsek adresy
 * té obrazovky — podle něj se po zápisu vrací tam, kde se klepnulo.
 */
export async function PataRegaty({
  serie,
  zavod,
  usek,
  hlaseni,
}: {
  serie: string;
  zavod: string;
  usek: string;
  hlaseni?: string;
}) {
  const radek = await nactiZastavku(serie, zavod);
  if (!radek) return null;

  // Odmítnutý termín se vrátí vyplněný — jen po chybě a jen u téhle regaty.
  const rozepsany = hlaseni === "termin" ? await nactiRozepsany(serie) : null;
  const chyba = rozepsany?.zavod === zavod ? { text: rozepsany.chyba, pole: rozepsany.pole } : undefined;

  return (
    <StavRegaty
      serie={serie}
      zastavka={radek}
      skryta={{ zpet: usek }}
      stavAkce={stavRegatyAkce}
      publikaceAkce={publikaceRegatyAkce}
      hlaseni={hlaseni}
      sVpred
      kotva="stav-regaty"
      termin={{ usek, chyba }}
      zaznamy={<ZaznamyUkonu kde={{ serie, zavod }} />}
    />
  );
}
