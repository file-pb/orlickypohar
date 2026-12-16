import Link from "@/app/sprava/odkaz";
import { Drobecky, drobeckyWebu } from "@/app/drobecky";
import { NadpisWebu, PruhWebu } from "@/app/sprava/pruh-webu";
import { Vypadek } from "@/app/vypadek";
import { nactiPostu, vetaPosty } from "@/lib/posta";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pošta — správa" };

/**
 * Fronta e-mailů. Firewall pouští na poštovní server 30 spojení za hodinu
 * a nad tím zahazuje potichu, takže API posílá po dávkách a zbytek nechá
 * čekat (Filip 11. 12. 2026: „tím nic neztratíš a všechny maily odejdou").
 * Tahle obrazovka jen říká, kolik čeká a kdy to odejde — ovládat tu nic
 * není. Jen pro správce celého webu.
 */
export default async function Posta() {
  const { stav, posta } = await nactiPostu();

  const hlava = (
    <>
      <Drobecky cesta={drobeckyWebu("Ladění", [{ text: "Pošta" }])} />
      <h1>Pošta</h1>
    </>
  );

  if (stav === "vypadek") return <Vypadek />;
  if (stav === "neprihlasen" || stav === "odmitnut")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Musíš se <Link href={prihlaseniZpet("/sprava/posta")}>přihlásit</Link>.
        </p>
      </>
    );
  if (stav !== "ok" || !posta)
    return (
      <>
        {hlava}
        <p className="prazdno">Poštu vidí jen správce celého webu.</p>
      </>
    );

  return (
    <>
      <Drobecky cesta={drobeckyWebu("Ladění", [{ text: "Pošta" }])} />
      <PruhWebu aktivni="posta" />
      <NadpisWebu
        tab="posta"
        podtitulek={`E-maily odcházejí po dávkách: nejvýš ${posta.davka} za ${posta.oknoMinut} minut, ať zbude místo na maily k přihlášení a k zapomenutému heslu.`}
      />
      <div className="naklady-souhrn">
        <div>
          <span className="popis">Čeká</span>
          <b>{posta.ceka}</b>
        </div>
        <div>
          <span className="popis">Odešlo za {posta.oknoMinut} min</span>
          <b>
            {posta.odeslanoVOkne} z {posta.davka}
          </b>
        </div>
      </div>
      <p className="poznamka">{vetaPosty(posta)}</p>
      {posta.vzdano > 0 && (
        <p className="poznamka">
          {posta.vzdano === 1 ? "Jeden mail se" : `${posta.vzdano} mailů se`} nepodařilo doručit ani na pátý
          pokus — adresa je nejspíš špatně.
        </p>
      )}
    </>
  );
}
