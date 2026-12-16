import Link from "next/link";
import { ApiNedostupne, nactiSerie, type SerieShrnuti } from "@/lib/api";
import { Boky } from "@/app/boky";
import { prava } from "@/lib/co-smim";
import { nactiJa } from "@/lib/ja";
import { maRoli, minuleRocniky } from "@/lib/prepnuti-rocniku";

export const dynamic = "force-dynamic";
export const metadata = { title: "Archiv" };

/**
 * Archiv: minulé ročníky (NA11; do 16. 12. 2026 Historie série). Aktuální je
 * všude jinde a testovací pohár patří do Ladění.
 *
 * <b>Kdo ročník spravuje, do něj přepne web i správu</b>; všem ostatním nese
 * ročník adresa obyčejným odkazem. Nepřihlášenému přepnutí dát nejde, viz
 * `COOKIE_ROCNIK`.
 */
export default async function Archiv() {
  let minule: SerieShrnuti[];
  try {
    minule = minuleRocniky((await nactiSerie()) ?? []);
  } catch (e) {
    if (!(e instanceof ApiNedostupne)) throw e;
    return (
      <>
        <h1>Archiv</h1>
        <p className="prazdno">Ročníky se teď nedaří načíst. Zkus to za chvíli znovu.</p>
      </>
    );
  }
  const udelena = prava((await nactiJa()).ja);

  return (
    <Boky>
      <h1>Archiv</h1>
      <p className="podtitulek">Minulé ročníky: kalendář, výsledky regat a konečné pořadí.</p>

      {minule.length === 0 ? (
        <p className="prazdno">Zatím tu žádný minulý ročník není.</p>
      ) : (
        <ul className="seznam">
          {minule.map((r) => {
            const obsah = (
              <>
                <div className="nazev">{r.nazev}</div>
                <div className="detail">
                  {r.rok} · {r.pocetZavodu} {zavodu(r.pocetZavodu)}
                </div>
              </>
            );
            return (
              <li key={r.slug}>
                {maRoli(udelena, r.slug) ? (
                  <form method="post" action="/rocnik">
                    <input type="hidden" name="na" value={r.slug} />
                    <button className="karta" type="submit">
                      {obsah}
                    </button>
                  </form>
                ) : (
                  <Link className="karta" href={`/serie/${r.slug}`}>
                    {obsah}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Boky>
  );
}

function zavodu(n: number) {
  if (n === 1) return "regata";
  if (n >= 2 && n <= 4) return "regaty";
  return "regat";
}
