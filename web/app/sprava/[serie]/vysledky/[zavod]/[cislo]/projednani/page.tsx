import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy, drobekRegaty } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import {
  nactiPredcasneStarty,
  nactiTrestyZVody,
  nactiZapis,
  type TrestZVody,
  type UkonPredcasnehoStartu,
} from "@/lib/vysledky";
import { dataTrackeru } from "@/app/sprava/[serie]/tracker/[zavod]/panel";
import { MapaZaznamu } from "./mapa";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

export const dynamic = "force-dynamic";

export const metadata = { title: "Projednání protestu — správa" };

type Parametry = {
  params: Promise<{ serie: string; zavod: string; cislo: string }>;
  searchParams: Promise<{ stul?: string }>;
};

/** Čas na Orlíku s vteřinami — spor se vede o okamžik, ne o minutu. */
const hhmmss = (iso: string | null | undefined) =>
  iso
    ? new Intl.DateTimeFormat("cs-CZ", {
        timeZone: "Europe/Prague",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(new Date(iso))
    : "";

/**
 * <b>Stav trestu s časem</b> (ZAVER P1: uložen · vykonán · vzat zpět).
 * Vypisuje se celá stopa, ne jen poslední stav: komise musí poznat omyl
 * (vzat zpět) od trestu, který loď odkroužila, i od vykonání, které
 * rozhodčí vrátil.
 */
function stavTrestu(t: TrestZVody): string {
  const kroky = [`uložen ${hhmmss(t.ulozenoV)}`];
  if (t.vzateVykonaniV && t.vykonaniVzatoZpetV)
    kroky.push(`vykonán ${hhmmss(t.vzateVykonaniV)}, vykonání vzato zpět ${hhmmss(t.vykonaniVzatoZpetV)}`);
  if (t.vykonanoV) kroky.push(`vykonán ${hhmmss(t.vykonanoV)}`);
  if (t.vzatoZpetV) kroky.push(`vzat zpět ${hhmmss(t.vzatoZpetV)}`);
  return kroky.join(" · ");
}

/** OCS a odčinění, i vzaté zpět — omyl a náprava jsou dvě různé věci (Z5). */
function stavUkonu(u: UkonPredcasnehoStartu): string {
  const co = u.druh === "Ocs" ? "OCS" : "odčinila (vrátila se)";
  return u.vzatoZpetV ? `${co} · vzato zpět ${hhmmss(u.vzatoZpetV)}` : co;
}

/**
 * <b>Projednání protestu u stolu</b> (R11). Všechny doklady k jedné
 * rozjížďce na jedné obrazovce, aby protestující i protestovaný viděli
 * totéž: záznam tras, tresty z vody, předčasné starty a pořadí v cíli.
 * Formulář rozhodnutí je až po projednání, odkazem na blok protestu.
 *
 * Poznámka z cíle (R27) tu zatím chybí: appka ji neumí zapsat.
 */
export default async function ProjednaniProtestu({ params, searchParams }: Parametry) {
  const { serie, zavod, cislo } = await params;
  const { stul } = await searchParams;
  const c = Number(cislo);
  if (!Number.isInteger(c) || c < 1) notFound();

  const [zapis, tresty, predcasne, mapa] = await Promise.all([
    nactiZapis(serie, zavod, c),
    nactiTrestyZVody(serie, zavod, c),
    nactiPredcasneStarty(serie, zavod, c),
    dataTrackeru(serie, zavod).catch(() => null),
  ]);

  const hlava = (
    <Drobecky
      cesta={drobeckySpravy(serie, [
        drobekRegaty(serie, zavod),
        { text: "Výsledky", kam: `/sprava/${serie}/vysledky/${zavod}` },
        { text: `${c}. rozjížďka`, kam: `/sprava/${serie}/vysledky/${zavod}/${c}` },
        { text: "Projednání protestu" },
      ])}
    />
  );

  if (zapis.stav === "vypadek") return <Vypadek />;
  if (zapis.stav === "neni") notFound();
  if (zapis.stav === "neprihlasen" || zapis.stav === "odmitnut")
    return (
      <>
        {hlava}
        <p className="prazdno">
          K projednání se musíš <Link href={prihlaseniZpet(`/sprava/${serie}/vysledky/${zavod}/${cislo}/projednani`)}>přihlásit</Link>.
        </p>
      </>
    );
  if (zapis.stav === "nesmi" || !zapis.data)
    return (
      <>
        {hlava}
        <p className="prazdno">K dokladům téhle regaty nemáš přístup.</p>
      </>
    );

  const lode = zapis.data.lode
    .filter((l) => l.poradiVCili !== null || l.kod !== null)
    .sort((a, b) => (a.poradiVCili ?? 999) - (b.poradiVCili ?? 999));
  const trestyVse = tresty.data ?? [];
  const predcasneVse = predcasne.data ?? [];
  const naStul = stul === "1";

  return (
    <div className={`projednani${naStul ? " projednani-stul" : ""}`}>
      {hlava}
      <h1>Projednání protestu · {c}. rozjížďka</h1>
      <p className="projednani-rezim">
        {naStul ? (
          <Link href={`/sprava/${serie}/vysledky/${zavod}/${c}/projednani`}>Běžné písmo</Link>
        ) : (
          <Link href={`/sprava/${serie}/vysledky/${zavod}/${c}/projednani?stul=1`}>
            Režim pro stůl: větší písmo
          </Link>
        )}
      </p>

      <section aria-labelledby="pr-trasy">
        <h2 id="pr-trasy">Záznam tras</h2>
        {mapa && mapa.znacky.length >= 2 ? (
          <MapaZaznamu
            serie={serie}
            zavod={zavod}
            cislo={c}
            znacky={mapa.znacky}
            trasa={mapa.trasa}
            spojnice={mapa.spojnice}
          />
        ) : (
          <p className="prazdno">Trať téhle regaty není postavená, mapa záznamu se nedá nakreslit.</p>
        )}
      </section>

      <section aria-labelledby="pr-tresty">
        <h2 id="pr-tresty">Tresty z vody</h2>
        {tresty.stav !== "ok" ? (
          <p className="prazdno">Tresty se nepodařilo načíst.</p>
        ) : trestyVse.length === 0 ? (
          <p className="prazdno">V téhle rozjížďce rozhodčí na vodě žádný trest neuložil.</p>
        ) : (
          <div className="tabulka-obal">
            <table>
              <thead>
                <tr>
                  <th>Čas</th>
                  <th>Loď</th>
                  <th>Trest</th>
                  <th>Stav</th>
                </tr>
              </thead>
              <tbody>
                {trestyVse.map((t) => (
                  <tr key={t.id} className={t.vzatoZpetV ? "projednani-vzato" : undefined}>
                    <td>{hhmmss(t.ulozenoV)}</td>
                    <td>{t.lod}</td>
                    <td>{t.otacek * 360}°</td>
                    <td>{stavTrestu(t)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="pr-ocs">
        <h2 id="pr-ocs">Předčasné starty</h2>
        {predcasne.stav !== "ok" ? (
          <p className="prazdno">Předčasné starty se nepodařilo načíst.</p>
        ) : predcasneVse.length === 0 ? (
          <p className="prazdno">Na startu rozhodčí žádný předčasný start nezapsal.</p>
        ) : (
          <div className="tabulka-obal">
            <table>
              <thead>
                <tr>
                  <th>Čas</th>
                  <th>Loď</th>
                  <th>Zápis</th>
                </tr>
              </thead>
              <tbody>
                {predcasneVse.map((u) => (
                  <tr key={u.id} className={u.vzatoZpetV ? "projednani-vzato" : undefined}>
                    <td>{hhmmss(u.kdyV)}</td>
                    <td>{u.lod}</td>
                    <td>{stavUkonu(u)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="pr-cil">
        <h2 id="pr-cil">Pořadí v cíli</h2>
        {lode.length === 0 ? (
          <p className="prazdno">Rozjížďka nemá zapsané výsledky.</p>
        ) : (
          <div className="tabulka-obal">
            <table>
              <thead>
                <tr>
                  <th>Pořadí</th>
                  <th>Loď</th>
                  <th>Dojezd</th>
                </tr>
              </thead>
              <tbody>
                {lode.map((l) => (
                  <tr key={l.prihlaskaId}>
                    <td>{l.poradiVCili ?? l.kod?.toUpperCase() ?? "—"}</td>
                    <td>{l.lod}</td>
                    <td>{hhmmss(l.dojezdV)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p>
        <Link
          className="tlacitko"
          href={`/sprava/${serie}/vysledky/${zavod}?protest=${c}#protest`}
        >
          Komise rozhodla — zapsat rozhodnutí
        </Link>
      </p>
    </div>
  );
}
