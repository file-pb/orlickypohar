import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky } from "@/app/drobecky";
import { NadpisUkonu, PruhUkonuRegaty } from "@/app/sprava/pruh-ukonu";
import { PataRegaty } from "@/app/sprava/stav-regaty";
import { Vypadek } from "@/app/vypadek";
import { nactiPrehled } from "@/lib/clanky";
import { nazevZastavky } from "@/lib/kalendar";
import { clankyRegaty, cestaClanku } from "@/lib/novinky-regaty";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";
import { HlaskyClanku, NovyClanek, SeznamClanku, type ZpravyClanku } from "../../clanky/psani";
import { drobeckyNovinekRegaty } from "../drobecky";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Novinky regaty — správa" };

type Parametry = {
  params: Promise<{ serie: string; zavod: string }>;
  searchParams: Promise<ZpravyClanku & { regata?: string }>;
};

/**
 * Novinky jedné regaty (NA12): články zúžené na ni a psaní s vybranou
 * regatou. Seznam, formulář i akce jsou tytéž jako v Novinkách ročníku
 * (`clanky/psani.tsx`).
 */
export default async function NovinkyRegaty({ params, searchParams }: Parametry) {
  const { serie, zavod } = await params;
  const zpravy = await searchParams;
  const { stav, prehled } = await nactiPrehled(serie);
  if (stav === "neni") notFound();

  // Přehled nese jen regaty, o kterých přihlášený smí psát.
  const moje = prehled?.zastavky.find((z) => z.slug === zavod);
  const nazev = moje?.nazev ?? (await nazevZastavky(serie, zavod));
  if (stav === "ok" && !nazev) notFound();

  return (
    <>
      <Drobecky cesta={await drobeckyNovinekRegaty(serie, zavod, nazev)} />
      <PruhUkonuRegaty serie={serie} zavod={zavod} aktivni="novinky" />
      <NadpisUkonu serie={serie} zavod={zavod} ukon="novinky" regata={nazev} />

      <HlaskyClanku zpravy={zpravy} />

      {stav === "vypadek" ? (
        <Vypadek />
      ) : stav === "neprihlasen" || stav === "odmitnut" ? (
        <p className="prazdno">
          Na psaní novinek se musíš{" "}
          <Link href={prihlaseniZpet(cestaClanku(serie, { regata: zavod }))}>přihlásit</Link>.
        </p>
      ) : !prehled || !moje ? (
        <p className="prazdno">
          Články regaty píše její pořadatel a editor nebo správce ročníku.{" "}
          <Link href="/napoveda#role">Co která role smí</Link>
        </p>
      ) : (
        <>
          <SeznamClanku serie={serie} clanky={clankyRegaty(prehled.clanky, zavod)} regata={zavod} />
          {/* Po odmítnutém zápisu otevřené, ať je vidět, kde opravit. */}
          <details className="uprava-samostatna" open={Boolean(zpravy.chyba)}>
            <summary>Napsat článek</summary>
            <NovyClanek serie={serie} prehled={prehled} regata={zavod} />
          </details>
        </>
      )}

      <PataRegaty serie={serie} zavod={zavod} usek="novinky" hlaseni={zpravy.regata} />
    </>
  );
}
