import Link from "@/app/sprava/odkaz";
import { redirect } from "next/navigation";
import { Drobecky, drobeckyWebu } from "@/app/drobecky";
import { NadpisWebu, PruhWebu } from "@/app/sprava/pruh-webu";
import { nactiJa } from "@/lib/ja";
import { polozkyLadeni, prava } from "@/lib/co-smim";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";
import { smiTrenink, TRENINK } from "@/lib/prepnuti-rocniku";
import { nactiTrenink, nactiZobrazeny } from "@/lib/zobrazeny-rocnik";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ladění — správa" };

/**
 * Ladění (NA11): jediné místo, kde se přepíná na testovací pohár. V Archivu
 * ani v seznamech ročníků není. Vidí ho, kdo v něm má roli, nebo má roli na
 * celý web.
 */
export default async function Ladeni() {
  const { ja } = await nactiJa();
  const udelena = prava(ja);

  if (!smiTrenink(udelena)) {
    const jine = polozkyLadeni(udelena);
    if (jine.length > 0) redirect(jine[0].kam);
    return (
      <>
        <Drobecky cesta={drobeckyWebu("Ladění")} />
        <h1>Ladění</h1>
        <p className="prazdno">
          {ja ? (
            "K testovacímu poháru nemáš roli."
          ) : (
            <>
              Musíš se <Link href={prihlaseniZpet("/sprava/ladeni")}>přihlásit</Link>.
            </>
          )}
        </p>
      </>
    );
  }

  const trenink = await nactiTrenink();
  const zapnuty = (await nactiZobrazeny())?.druh === "trenink";

  return (
    <>
      <Drobecky cesta={drobeckyWebu("Ladění", [{ text: "Testovací pohár" }])} />
      <PruhWebu aktivni="ladeni" />
      <NadpisWebu tab="ladeni" podtitulek="Vyzkoušet si závodní den nanečisto. V noci se vynuluje." />
      {!trenink ? (
        <p className="prazdno">Testovací pohár teď na serveru není.</p>
      ) : zapnuty ? (
        <p className="hlaska hotovo" role="status">
          Testovací pohár je zapnutý. <Link href="/sprava">Otevřít jeho správu</Link>
        </p>
      ) : (
        <form method="post" action="/rocnik">
          <input type="hidden" name="na" value={TRENINK} />
          <button className="tlacitko" type="submit">
            Přepnout na testovací pohár
          </button>
          <p className="poznamka">
            Web i správa ukážou testovací pohár, jen tobě a jen v tomhle prohlížeči.
            Zpátky vede tlačítko v pruhu nahoře.
          </p>
        </form>
      )}
    </>
  );
}
