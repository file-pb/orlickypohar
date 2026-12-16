import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy, drobeckyWebu } from "@/app/drobecky";
import { NadpisRocniku, PruhRocniku } from "@/app/sprava/pruh-rocniku";
import { NadpisWebu, PruhWebu } from "@/app/sprava/pruh-webu";
import { Vypadek } from "@/app/vypadek";
import { jeWeb, nactiPrehled } from "@/lib/clanky";
import { HlaskyClanku, Novinky, pocetClanku, type ZpravyClanku } from "./psani";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Novinky — správa" };

type Parametry = {
  params: Promise<{ serie: string }>;
  searchParams: Promise<ZpravyClanku>;
};

/**
 * Psaní novinek. <b>Celé serverové a bez javascriptu</b> — formulář odešle
 * prohlížeč, odpověď je nová stránka. Píše se odsud zřídka a často z
 * telefonu na břehu; hydratovat kvůli dvěma polím celou obrazovku nemá co
 * vrátit.
 *
 * Seznam nese stav, protože bez něj se nepozná rozepsané od staženého —
 * veřejnost nevidí ani jedno, ale pro autora je to rozdíl mezi „dopiš to"
 * a „rozhodni, jestli se to vrátí".
 */
export default async function SpravaClanku({ params, searchParams }: Parametry) {
  const { serie } = await params;
  const zpravy = await searchParams;

  const { stav, prehled } = await nactiPrehled(serie);

  // Výpadek nesmí spolknout výsledek zápisu: když se nepovede načíst
  // seznam, ale akce něco vzkázala, musí to být vidět nad výpadkem.
  if (stav === "vypadek") {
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
  }
  if (stav === "neni") notFound();

  // Obecné články mimo ročník mají tutéž obrazovku, jen bez ročníku
  // a bez volby regaty (viz WEB v lib/clanky.ts).
  const web = jeWeb(serie);

  const hlava = (
    <>
      <Drobecky
        cesta={
          web
            ? drobeckyWebu("Web", [{ text: "Obecné články" }])
            : drobeckySpravy(serie)
        }
      />
      <h1>{web ? "Obecné články — správa" : "Novinky — správa"}</h1>
    </>
  );

  if (stav === "neprihlasen")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na psaní novinek se musíš <Link href={prihlaseniZpet(`/sprava/${serie}/clanky`)}>přihlásit</Link>.
        </p>
      </>
    );

  if (stav === "odmitnut")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Přihlášení vypršelo. <Link href={prihlaseniZpet(`/sprava/${serie}/clanky`)}>Přihlas se znovu</Link>.
        </p>
      </>
    );

  if (stav === "nesmi" || !prehled)
    return (
      <>
        {hlava}
        <p className="prazdno">
          {web
            ? "Obecné články smí psát editor webu. O roli požádej správce webu."
            : "V tomhle ročníku nemáš právo psát. O roli editora požádej správce ročníku."}{" "}
          <Link href="/napoveda#role">Co která role smí</Link>
        </p>
      </>
    );

  return (
    <>
      {/* Obecné články leží mimo ročník, takže pruh ročníku nad nimi
          nestojí — patří o patro výš, ke Správě webu. */}
      {web ? (
        <>
          <Drobecky cesta={drobeckyWebu("Web", [{ text: "Obecné články" }])} />
          <PruhWebu aktivni="clanky" />
          <NadpisWebu tab="clanky" podtitulek={pocetClanku(prehled.clanky)} />
        </>
      ) : (
        <>
          <Drobecky cesta={drobeckySpravy(serie)} />
          <PruhRocniku serie={serie} aktivni="clanky" />
          <NadpisRocniku
            serie={serie}
            nazevRocniku={prehled.serieNazev}
            tab="clanky"
            podtitulek={pocetClanku(prehled.clanky)}
          />
        </>
      )}

      <HlaskyClanku zpravy={zpravy} />

      <Novinky serie={serie} prehled={prehled} clanky={prehled.clanky} zpravy={zpravy} />
    </>
  );
}
