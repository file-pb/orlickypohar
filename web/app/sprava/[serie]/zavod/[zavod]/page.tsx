import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import { Stav } from "@/app/stav";
import { datum } from "@/app/datum";
import { nactiJa } from "@/lib/ja";
import { nactiKalendar } from "@/lib/kalendar";
import { kamNaRegate, polozkyZastavky, prava } from "@/lib/co-smim";
import { nactiRozjizdky } from "@/lib/vysledky";
import { PruhUkonuRegaty } from "@/app/sprava/pruh-ukonu";
import { PataRegaty } from "@/app/sprava/stav-regaty";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Regata — správa" };

/**
 * <b>Regata ve správě má konečně vlastní stránku</b> (Filip, 29. 10. 2026).
 * Do teď byla jen `<li>` v seznamu na rozcestníku ročníku — karta s kotvou,
 * u které si to tehdejší komentář sám přiznával: *„«regata ve správě»
 * vlastní stránku nemá a tahle karta je ona"*. Pracovní obrazovky pak
 * neměly kam vést zpátky než do seznamu všech regat.
 *
 * <b>Úkony jsou dlaždice, ne řádek odkazů</b> (Filip: *„no a nebo dlaždice
 * místo tabů co?"*). Řádek `výsledky · přihlášky · směrnice · trať · polohy`
 * unese jen jména, kdežto položky nesou i `popis` — větu, co se na té
 * obrazovce dělá — a ta se do dneška nikde neukazovala. Čerstvý pořadatel
 * přitom z „bóje" nepozná, že tam jde pípnout polohu a sebrat ji z vody.
 *
 * <b>Dlaždice jsou vstup, ne navigace mezi sekcemi.</b> Uvnitř sekcí bude
 * pruh (`app/prepinac-sekci.tsx`) — šest karet nad každou pracovní
 * obrazovkou by obsah pokaždé odtlačilo o tři řádky (změřeno: ve středu
 * stránky vyjdou dva sloupce i na 1920 px).
 */
export default async function RegataVeSprave({
  params,
  searchParams,
}: {
  params: Promise<{ serie: string; zavod: string }>;
  /** Výsledek zápisu z oddílu „Stav regaty" (`stav-regaty-akce.ts`). */
  searchParams: Promise<{ chyba?: string; regata?: string }>;
}) {
  const { serie, zavod } = await params;
  const zpravy = await searchParams;
  const { ja } = await nactiJa();
  if (!ja) redirect(prihlaseniZpet(`/sprava/${serie}/zavod/${zavod}`));

  // Název, termín a stav regaty. Čte se kalendář, protože ho smí číst každý,
  // kdo se na úkony regaty dostane — rozhodčí, správce i pořadatel jediné
  // zastávky (`KalendarEndpoints.PohledAsync`).
  const { stav, prehled } = await nactiKalendar(serie);
  if (stav === "vypadek") return <Vypadek co="Regata" />;
  if (stav === "neni") notFound();
  // Nesmíš není „neexistuje": odmítnutí stejným tvarem jako jinde ve správě.
  if (stav === "nesmi")
    return (
      <p className="prazdno">
        K regatám tohoto ročníku nemáš přístup — o roli požádej správce ročníku.{" "}
        <Link href="/napoveda#role">Kdo co smí</Link>.
      </p>
    );

  const radek = prehled?.zastavky.find((z) => z.slug === zavod);
  if (!radek) notFound();

  const udelena = prava(ja);
  const ukony = polozkyZastavky(udelena, serie, zavod);

  // <b>Rozcestník regaty nemá na co koukat.</b> Dlaždice se mezitím staly
  // pruhem nad obsahem a pod ním nezbyl než nadpis a datum (Filip, 30. 10.
  // 2026: *„tady jsi mluvil o prázdné landing obrazovce u správce"*).
  // Stránka proto vede rovnou tam, kde se na té regatě zrovna pracuje.
  //
  // <b>Zrušená regata a pořadatel bez jediného úkonu zůstávají tady</b> —
  // není kam je poslat a věta pod nadpisem je celá odpověď.
  if (radek.stav !== "Zruseny" && ukony.length > 0) {
    const kam = await kamNaRegate(ukony, serie, zavod, async () => {
      // <b>„Odjetá" se čte i z rozjížďky, která zrovna jede.</b> Jakmile
      // se jednou odstartovalo, těžiště práce je ve výsledcích — a
      // přihlášky, na které by obrazovka vedla mezi startem a cílem, by
      // byly krok zpátky. Když se rozjížďky nepodaří načíst, nejblíž
      // pravdě zůstává, že se ještě nejelo.
      const { data } = await nactiRozjizdky(serie, zavod);
      return (data?.rozjizdky ?? []).some(
        (r) => r.stav === "Probiha" || r.stav === "Dokoncena",
      );
    });
    // <b>Zpráva o zápisu jde s sebou.</b> Zrušená regata se z téhle
    // stránky vrací do plánu a hned nato odsud odchází na agendu —
    // bez tohohle by věta „co se stalo" zůstala na stránce, kterou nikdo
    // neuvidí.
    if (kam) {
      const dotaz = new URLSearchParams();
      if (zpravy.chyba) dotaz.set("chyba", zpravy.chyba);
      if (zpravy.regata) dotaz.set("regata", zpravy.regata);
      redirect(
        `${kam}${dotaz.size ? `?${dotaz}` : ""}${zpravy.regata && !zpravy.chyba ? "#stav-regaty" : ""}`,
      );
    }
  }

  return (
    <>
      <Drobecky cesta={drobeckySpravy(serie, [{ text: radek.nazev }])} />

      {/* I tady stojí pruh hned pod drobečky, ať je na všech obrazovkách
          regaty na témže místě. Zrušená regata nemá výsledky ani přihlášky
          a API je odmítne — dlaždice na ně by byly slib naprázdno. */}
      {radek.stav === "Zruseny" ? null : ukony.length === 0 ? null : (
        <PruhUkonuRegaty serie={serie} zavod={zavod} />
      )}

      {zpravy.chyba && (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}

      <div className="radek-nadpisu">
        <h1>
          <span className={radek.stav === "Zruseny" ? "skrtnute" : undefined}>{radek.nazev}</span>{" "}
          <Stav stav={radek.stav} />
        </h1>
        <p className="podtitulek">
          {datum(radek.datum, radek.datumKonce)}
          {radek.poradatel && ` · pořádá ${radek.poradatel}`}
          {radek.puvodniDatum && (
            <span className="presun"> · přesunuto z {datum(radek.puvodniDatum)}</span>
          )}
        </p>
      </div>

      {radek.stav === "Zruseny" ? (
        <p className="prazdno">Zrušeno. Nic se tu nezapisuje.</p>
      ) : (
        ukony.length === 0 && (
          <p className="prazdno">
            U téhle regaty nemáš žádný úkon — o roli požádej správce ročníku.{" "}
            <Link href="/napoveda#role">Kdo co smí</Link>.
          </p>
        )
      )}

      {/* Zrušená regata nemá agendy, ale stav má — a tady je jediné místo,
          odkud se dá vrátit do plánu. */}
      <PataRegaty serie={serie} zavod={zavod} usek="zavod" hlaseni={zpravy.regata} />
    </>
  );
}
