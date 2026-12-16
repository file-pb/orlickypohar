import Link from "@/app/sprava/odkaz";
import { redirect } from "next/navigation";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { nactiSerie } from "@/lib/api";
import { nactiJa } from "@/lib/ja";
import { NAZVY_ROLI, polozkyWebu, prava, roleVRocniku, rocniky } from "@/lib/co-smim";
import { minuleRocnikySpravy, pristaniSpravy } from "@/lib/pristani-spravy";
import { NadpisWebu, PruhWebu } from "@/app/sprava/pruh-webu";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Správa" };

/**
 * Vstup do správy. Jedna adresa, kterou si jde zapamatovat a poslat dál —
 * dřív žádná neexistovala a do správy se dalo jen přes rozbalovací nabídku
 * pod ikonkou účtu (audit, 6. 10. 2026).
 *
 * <b>Kdo má roli v aktuálním ročníku, tu nestojí</b> (NA4): jde do něj,
 * pořadatel jediné regaty rovnou do jejího okna (`lib/pristani-spravy.ts`).
 * Stránka má smysl pro toho, kdo má roli na celý web.
 */
export default async function Sprava() {
  const { ja } = await nactiJa();
  const udelena = prava(ja);

  const hlava = (
    <>
      <Drobecky cesta={drobeckySpravy(null)} />
      <h1>Správa</h1>
    </>
  );

  if (!ja)
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na správu se musíš <Link href={prihlaseniZpet("/sprava")}>přihlásit</Link>.
        </p>
      </>
    );

  // Seznam ročníků je potřeba jen kvůli roli na celý web — ta platí ve všech
  // a z vlastních oprávnění se jejich jména nedozvíme.
  // Trénovací ročník je v seznamu jen tady: kdo má roli na celý web, dostane
  // ročníky odsud, a bez něj by se k tréninku nedoklikal nikdo.
  const vsechny = await nactiSerie(true).catch(() => []);
  // Aktuální ročník je první z veřejného seznamu, tedy bez tréninku.
  const verejne = (await nactiSerie().catch(() => [])) ?? [];
  const minule = minuleRocnikySpravy(udelena, verejne);
  const kam = pristaniSpravy(udelena, verejne);
  if (kam) redirect(kam);

  // Minulé ročníky v přehledu nestojí, jejich správa je v nabídce ⋮ (NA4-5).
  const mam = rocniky(
    udelena,
    (vsechny ?? []).map((s) => s.slug),
  ).filter((serie) => !minule.some((m) => m.slug === serie));
  const web = polozkyWebu(udelena);

  if (mam.length === 0 && web.length === 0)
    return (
      <>
        {hlava}
        <p className="prazdno">
          {minule.length > 0
            ? "V letošním ročníku žádnou roli nemáš. Správu minulých ročníků najdeš v nabídce ⋮ nahoře."
            : "Žádnou roli ve správě nemáš."}{" "}
          {/* Stav přihlášek stojí v kalendáři pod regatou (NA8-3); bez
              seznamu ročníků vede odkaz na Moje lodě, ty fungují pro každého. */}
          Přihlášky svých lodí najdeš{" "}
          {verejne[0] ? (
            <Link href={`/serie/${verejne[0].slug}#kalendar`}>v kalendáři</Link>
          ) : (
            <Link href="/moje-lode">u svých lodí</Link>
          )}
          .
        </p>
      </>
    );

  const nazev = (slug: string) =>
    (vsechny ?? []).find((s) => s.slug === slug)?.nazev ?? slug;

  return (
    <>
      <Drobecky cesta={drobeckySpravy(null)} />
      <PruhWebu aktivni="rocniky" maRocniky={mam.length > 0} />
      <NadpisWebu tab="rocniky" />

      {/* <b>Řádky, ne karty</b> (konzilium, 12. 11. 2026). Karta nesla jméno
          a pod ním větu „Kalendář, výsledky, přihlášky, směrnice." — výčet
          obrazovek, který je o patro níž stejně v pruhu. Řádek nese to, co
          se o ročníku doopravdy ví zvenčí: jak se jmenuje a čím v něm ten
          člověk je. */}
      <ul className="seznam seznam-rocniku">
        {mam.map((serie) => (
          <li key={serie}>
            <Link className="radek-rocniku" href={`/sprava/${serie}`}>
              <span className="nazev">{nazev(serie)}</span>
              <span className="role">
                {roleVRocniku(udelena, serie).map((m, i) => (
                  <span key={`${m.role}-${m.zavod ?? ""}-${i}`} className="stitek">
                    {NAZVY_ROLI[m.role]}
                  </span>
                ))}
              </span>
              <span className="sipka" aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
