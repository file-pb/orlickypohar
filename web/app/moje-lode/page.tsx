import Link from "next/link";
import { Boky } from "@/app/boky";
import { Drobecky } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import { datumClanku } from "@/app/datum";
import { I, SpriteIkon } from "@/app/sprava/ikony";
import { nactiPoradi, nactiSerii } from "@/lib/api";
import { mojePrihlasky } from "@/lib/moje-prihlasky";
import { nejblizsiRegata, radkyLodi, type Skupina as SkupinaLodi } from "@/lib/moje-lode";
import { mojeNaroky, mujPohar } from "@/lib/pripojeni";
import { VETA_NIC_NEMUSIS, jsiVPosadce, kdoRozhoduje } from "@/lib/slovnik-kapitana";
import { dnesVPraze } from "@/lib/terminy";
import { KartaLodi } from "./karta";
import { RadekLode, Skupina, Souhrn } from "./seznam";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Moje lodě" };

type Parametry = {
  searchParams: Promise<{
    lod?: string;
    chyba?: string;
    stav?: string;
  }>;
};

const HLASKY: Record<string, string> = {
  odebrano: "Člověk už v posádce lodi není.",
  prijato: "Žádost je přijatá, člověk je teď v posádce.",
  sledujeme: "Telefon zase vysílá polohu.",
  nesledujeme:
    "Telefon přestal vysílat polohu. U lodi zůstává — až pojede, stačí to zase zapnout.",
  "klic-odebran": "Telefon je odebraný a polohu za loď už nevysílá.",
  zamitnuto: "Žádost je zamítnutá. Znovu o tuhle loď žádat nemůže.",
  opraveno: "Přihláška je opravená a čeká na rozhodčího. Nic dalšího nemusíš.",
};

/**
 * <b>Moje lodě</b> — seznam ve tvaru karty přihlášek (NA8, Filip
 * 14. 12. 2026): souhrn s mřížkou lodě × regaty, skupiny podle toho, co se
 * po kapitánovi chce, a řádek, který se rozbalí do karty lodi.
 *
 * Do nabídky účtu patří jen tomu, kdo vede dvě a víc lodí; stránka sama
 * funguje pro každého, vedou na ni odkazy z odeslaných mailů a QR pro
 * telefon z kalendáře. Slova z modelu (nárok, vazba, klíč, požadavek) tu
 * nejsou.
 *
 * <b>Kód a QR jsou jeden řetězec ve dvou podobách</b> (Filip, 4. 10. 2026)
 * a kreslí se na serveru do SVG, takže stránka zůstává bez javascriptu.
 * Kód stojí v krátké cookie, ne v adrese (`lib/kod-v-cookie.ts`): adresa
 * končí v logu proxy.
 */
export default async function MojeLode({ searchParams }: Parametry) {
  const { lod, chyba, stav } = await searchParams;
  const { stav: nacteno, data: pohar } = await mujPohar();

  if (nacteno === "neprihlasen" || nacteno === "odmitnut")
    return (
      <Boky jenAktualni>
        <Drobecky cesta={[{ text: "Domů", kam: "/" }, { text: "Moje lodě" }]} />
        <h1>Moje lodě</h1>
        {/* Tři cesty místo „musíš se přihlásit“ (konzilium vstup
            návštěvníka, G6): kdo sem přišel bez účtu, má vědět, kudy dál. */}
        <p className="prazdno">
          Svoje lodě uvidíš po <Link href="/prihlaseni?kam=/moje-lode">přihlášení</Link>.
        </p>
        <ul className="seznam-cest">
          <li>
            Účet nemáš a máš loď? <Link href="/prihlaska">Přihlásit loď do poháru</Link> — účet
            vznikne s přihláškou.
          </li>
          <li>
            Jedeš v posádce? <Link href="/pripojeni">Přidat se do posádky</Link> s kódem od
            kapitána.
          </li>
          <li>
            Fandíš? Účet nepotřebuješ — <Link href="/">kalendář, výsledky i mapa</Link> jsou bez
            přihlášení.
          </li>
        </ul>
      </Boky>
    );

  if (nacteno !== "ok" || !pohar)
    return (
      <Boky jenAktualni>
        <Vypadek />
      </Boky>
    );

  const lode = pohar.lode;
  const rok = pohar.rocnik?.rok;
  const serie = pohar.rocnik?.slug;
  const kdo = kdoRozhoduje(pohar.rozhodci, pohar.spravci ?? []);
  const dnes = dnesVPraze();
  // Výpadek kalendáře, pořadí ani přihlášek seznam lodí neshodí: zmizí
  // mřížka a osa, lodě a telefony zůstanou.
  const [detail, poradi, prihlasky, naroky] = await Promise.all([
    serie ? nactiSerii(serie).catch(() => null) : null,
    serie ? nactiPoradi(serie).catch(() => null) : null,
    serie ? mojePrihlasky(serie) : null,
    mojeNaroky(),
  ]);
  const zavody = detail?.zavody ?? [];
  const nejblizsi = nejblizsiRegata(zavody, dnes);
  const radky = radkyLodi(lode, prihlasky ?? [], zavody, dnes);
  // Jediná loď je rozbalená rovnou — výběr z jedné položky je klepnutí navíc.
  const jedina = lode.length === 1;
  const vybrana = jedina ? lode[0] : lode.find((l) => String(l.lodId) === lod);
  const moje = (naroky.data ?? []).filter((n) => !n.prevzeti);

  // Bez lodi a bez rozdělaného převzetí je jediný úkon vstup do poháru.
  const bezLodi = lode.length === 0 && pohar.prevzeti.length === 0;

  const hlaska = (
    <>
      {chyba && (
        <p className="hlaska chyba" role="alert">
          {chyba}
        </p>
      )}
      {stav && HLASKY[stav] && (
        <p className="hlaska" role="status">
          {HLASKY[stav]}
        </p>
      )}
      {/* Po kódu do posádky jen to, co platí: člověk je v posádce, ale
          telefon za loď nevysílá, dokud ho nespáruje v appce (konzilium
          posadky-ergonomie, 4-jazyk kolo 2, tabulka E). */}
      {(stav === "nove" || stav === "uz") && vybrana && (
        <p className="hlaska" role="status">
          {stav === "uz"
            ? `V posádce lodi ${vybrana.nazev} už jsi, nic se nezměnilo.`
            : jsiVPosadce(vybrana.nazev)}{" "}
          Tenhle telefon za ni zatím polohu nevysílá, na to je <Link href="/appka">appka</Link>.
        </p>
      )}
    </>
  );

  const skupina = (s: SkupinaLodi) =>
    radky
      .filter((r) => r.skupina === s)
      .map((r) => {
        const otevrena = vybrana?.lodId === r.lod.lodId;
        return (
          <RadekLode
            key={r.lod.lodId}
            r={r}
            rok={rok}
            kdo={kdo}
            // Typ nese jen veřejný seznam lodí ročníku, jméno je v něm jedinečné.
            typ={detail?.prihlasky.find((p) => p.lod === r.lod.nazev)?.typLodi}
            serie={serie}
            nejblizsi={nejblizsi}
            otevrena={otevrena}
            jedina={jedina}
          >
            {otevrena && (
              <KartaLodi
                lod={r.lod}
                serie={serie}
                rok={rok}
                zavody={zavody}
                nejblizsi={nejblizsi}
                prihlasky={prihlasky ?? []}
                poradi={poradi}
                dnes={dnes}
                hlaska={hlaska}
              />
            )}
          </RadekLode>
        );
      });
  const tah = skupina("tah");
  const jede = skupina("jede");
  const nejede = skupina("nejede");

  return (
    <Boky jenAktualni>
      <SpriteIkon />
      <Drobecky cesta={[{ text: "Domů", kam: "/" }, { text: "Moje lodě" }]} />
      <h1>Moje lodě</h1>

      {/* Výsledek úkonu patří k lodi, u které se stal. */}
      {!vybrana && hlaska}

      {bezLodi && (
        <>
          <p className="prazdno">Zatím u tebe žádná loď není.</p>
          {pohar.rocnik && (
            <p>
              <Link className="tlacitko" href={`/serie/${pohar.rocnik.slug}#kalendar`}>
                Vybrat regatu v kalendáři
              </Link>
            </p>
          )}
          <p className="poznamka">
            Jezdíš s někým pravidelně? Nech si od kapitána ukázat kód do posádky a{" "}
            <Link href="/pripojeni">přidej se do posádky</Link> —{" "}
            <Link href="/napoveda#moje-lod">jak na to</Link>.
          </p>
        </>
      )}

      {lode.length > 0 && (
        <Souhrn
          radky={radky}
          nejblizsi={nejblizsi}
          dnes={dnes}
          zavody={zavody}
          prihlasky={prihlasky ?? []}
          poradi={poradi}
        />
      )}

      <Skupina nadpis="Na tahu jsi ty" pocet={tah.length}>
        {tah}
      </Skupina>
      <Skupina
        nadpis={nejblizsi && nejblizsi.datum > dnes ? `Přihlášené na ${nejblizsi.nazev}` : "Jedou dnes"}
        pocet={jede.length}
      >
        {jede}
      </Skupina>
      {/* Po sezóně není na co se přihlásit, „Nepřihlášené“ by lhalo. */}
      <Skupina nadpis={nejblizsi ? "Nepřihlášené" : "Lodě"} pocet={nejede.length}>
        {nejede}
      </Skupina>

      <Skupina nadpis="Čekají na předání" pocet={pohar.prevzeti.length}>
        {pohar.prevzeti.map((p) => (
          <li key={p.lod} className="ml-r">
            <div className="ml-hlava">
              <span className="ml-znak" aria-hidden="true">
                <I n="lod" />
              </span>
              <span className="ml-jm">
                <b>{p.lod}</b>
                <small>podáno {datumClanku(p.podanV)}</small>
              </span>
              <span className="ml-stav">
                <span className="stitek-prijeti faze-ceka">čeká na rozhodčího</span>
              </span>
            </div>
            <div className="ml-pozn">
              <p className="poznamka">
                Předání lodi a přihláška{rok ? ` do poháru ${rok}` : ""}. Rozhoduje {kdo}. {VETA_NIC_NEMUSIS}
              </p>
            </div>
          </li>
        ))}
      </Skupina>

      {/* Moje žádosti o místo v posádce jinde — bez nich člověk neví, jestli se
          o žádosti ví, nebo zapadla. Převzetí lodi je výš jako řádek. */}
      {moje.length > 0 && (
        <>
          <h2>Moje žádosti o místo v posádce</h2>
          <ul className="seznam">
            {moje.map((n) => (
              <li key={n.id}>
                <b>{n.lod}</b>{" "}
                <span className="stitek">{n.ceka ? "čeká na kapitána" : n.prijat ? "přijato" : "zamítnuto"}</span>
                {n.poznamka && <span className="detail"> {n.poznamka}</span>}
                <span className="detail"> podáno {datumClanku(n.podanV)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* <b>Předané lodě</b> (konzilium vstup kapitána, ZAVER bod 4): loď,
          kterou rozhodčí převedl na kupce, dosavadní majitel nenajde
          v seznamu a bez téhle věty by nevěděl, kam zmizela. */}
      {(pohar.predane ?? []).length > 0 && (
        <section className="ml-predane" aria-label="Předané lodě">
          <h2>Předané</h2>
          <ul>
            {(pohar.predane ?? []).map((p) => (
              <li key={`${p.lod}-${p.kdy}`}>
                <I n="lod" />
                <span>
                  <b>{p.lod}</b>
                  <small>
                    předána {datumClanku(p.kdy)}, nový majitel {p.komu}
                    {p.rozhodl && ` · rozhodčí ${p.rozhodl}`}
                  </small>
                </span>
              </li>
            ))}
          </ul>
          <p className="poznamka">Nesedí to? Ozvi se rozhodčímu, předání umí vrátit.</p>
        </section>
      )}
    </Boky>
  );
}
