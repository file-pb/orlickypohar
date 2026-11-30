import { popisStavu } from "@/app/stav";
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

type Zapis = (formular: FormData) => Promise<void>;

/** Co se právě povedlo — z adresy po přesměrování (`stav-regaty-akce.ts`). */
export type HlaseniRegaty = "prepnuto" | "venku" | "skryto";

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
}) {
  const { stav, druh, nazev } = zastavka;
  const akce = druh === "Akce";
  const vpred = sVpred ? zastavka.mozneStavy.filter((na) => jeKrokVpred(stav, na)) : [];
  const zpet = zastavka.mozneStavy.filter((na) => !jeKrokVpred(stav, na));
  const zverejnit = sVpred && zastavka.smiPublikovat && !zastavka.publikovano;
  const skryt = zastavka.smiPublikovat && zastavka.publikovano;

  // Kdo tu nemůže nic, nedostane ani záhlaví: stav čte v nadpisu obrazovky
  // a rozbalovač bez obsahu by byl klepnutí naprázdno.
  if (!vpred.length && !zpet.length && !zverejnit && !skryt && !zastavka.procNejdeZpet)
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
    : null;

  return (
    <details className="stav-regaty" id={kotva} open={povedloSe !== null}>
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
    />
  );
}
