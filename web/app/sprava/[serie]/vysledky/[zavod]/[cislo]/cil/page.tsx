import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy, drobekRegaty } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import { KODY, nactiCilZTrasovani, nactiZapis, nazevStavu, type ZapisRozjizdky } from "@/lib/vysledky";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";
import { Cil } from "./cil";
import { nactiPoradi } from "@/lib/api";
import { poradiPoharu } from "@/lib/cil-poradi";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Cílová obrazovka — správa" };

type Parametry = { params: Promise<{ serie: string; zavod: string; cislo: string }> };

/**
 * Cílová obrazovka (PLAN.md, oddíl *Zápis z vody*): zápis rozjížďky na
 * vodě, klepáním na loď ve chvíli, kdy projede cílem.
 *
 * <b>Jediné místo správy s javascriptem.</b> Klepání v reálném čase bez
 * něj nejde. Stránka sama je serverová — načte zápis a rozhodne, jestli
 * se smí psát; javascript dostane až hotový stav.
 */
export default async function CilovaObrazovka({ params }: Parametry) {
  const { serie, zavod, cislo } = await params;

  const cisloRozjizdky = Number(cislo);
  if (!Number.isInteger(cisloRozjizdky) || cisloRozjizdky < 1) notFound();

  // Pořadí poháru jde se zápisem (srovnání cíle, bod 5): mřížka stojí
  // v konečném pořadí od prvního vykreslení. Když se nepovede, zůstane
  // pořadí ze serveru.
  const [{ stav, data: zapis }, poradi, trasovani] = await Promise.all([
    nactiZapis(serie, zavod, cisloRozjizdky),
    nactiPoradi(serie).catch(() => null),
    // Kdo smí ukončit (CI5), už pro první vykreslení: pomocníkovi nesmí
    // *Zastavit čas* probliknout.
    nactiCilZTrasovani(serie, zavod, cisloRozjizdky).catch(() => null),
  ]);
  // Kdy server zápis vydal. Stav startu a velení je na webu jen
  // informativní (Z1), takže se u něj píše, jak je starý.
  const nacteno = new Date().toISOString();

  if (stav === "vypadek") return <Vypadek />;
  if (stav === "neni") notFound();

  const zapisAdresa = `/sprava/${serie}/vysledky/${zavod}/${cisloRozjizdky}`;
  const regataAdresa = `/sprava/${serie}/vysledky/${zavod}`;

  const drobecky = (
    <Drobecky
      cesta={drobeckySpravy(serie, [
        drobekRegaty(serie, zavod, zapis?.zavodNazev),
        { text: "Výsledky", kam: regataAdresa },
        { text: `${cisloRozjizdky}. rozjížďka`, kam: zapisAdresa },
        { text: "Cíl" },
      ])}
    />
  );

  if (stav === "neprihlasen" || stav === "odmitnut")
    return (
      <>
        {drobecky}
        <h1>Cíl — {cisloRozjizdky}. rozjížďka</h1>
        <p className="prazdno">
          {stav === "odmitnut" ? "Přihlášení vypršelo. " : "Na zápis výsledků se musíš "}
          <Link href={prihlaseniZpet(`${zapisAdresa}/cil`)}>{stav === "odmitnut" ? "Přihlas se znovu" : "přihlásit"}</Link>.
        </p>
      </>
    );

  if (stav === "nesmi" || !zapis)
    return (
      <>
        {drobecky}
        <h1>Cíl — {cisloRozjizdky}. rozjížďka</h1>
        <p className="prazdno">
          K výsledkům téhle regaty nemáš přístup. Zapisuje je její pořadatel.
        </p>
      </>
    );

  return (
    <>
      {drobecky}
      <h1>Cíl — {zapis.cislo}. rozjížďka</h1>
      <p className="podtitulek">
        {zapis.zavodNazev}
        <span className={`stitek vysledek-${zapis.stavVysledku.toLowerCase()}`}>
          {nazevStavu(zapis.stavVysledku)}
        </span>
        {!zapis.doSerie && <span className="stitek">mimo pohár</span>}
      </p>

      {/* Dva zapisovatelé (krok 4): výsledky jsou jedny, takže se v nich
          drží ta verze, co se uložila naposled. Snímky obou zůstávají
          a porovnávají se po dojezdu. */}
      {zapis.pocetNavrhu > 1 && (
        <p className="hlaska" role="status">
          <b>Zapisuje i někdo další.</b> Každý má svoji verzi; ve výsledcích je ta naposledy
          uložená. Po dojezdu je{" "}
          <Link href={`${zapisAdresa}/porovnani`}>porovnejte a vyberte platnou</Link>.
        </p>
      )}

      {zapis.procNelze ? (
        <>
          <p className="hlaska" role="status">
            {zapis.procNelze}
          </p>
          <p className="poznamka">
            <Link href={zapisAdresa}>Zobrazit zápis</Link>
          </p>
        </>
      ) : zapis.lode.length === 0 ? (
        <p className="prazdno">
          Do poháru zatím není přihlášená žádná loď, takže není komu dojezd
          zapsat.
        </p>
      ) : (
        <Cil
          key={otisk(zapis)}
          serie={serie}
          zavod={zavod}
          zapis={zapis}
          popisyKodu={KODY}
          otisk={otisk(zapis)}
          nacteno={nacteno}
          ukonceniNacteno={trasovani?.data?.ukonceni ?? null}
          poradi={Object.fromEntries(poradiPoharu(poradi))}
        />
      )}

      <p className="poznamka">
        Zápis se ukládá po každém klepnutí a zůstává otevřený. Zamkne ho
        „Jedeme do přístavu" od rozhodčího, nebo uznání na{" "}
        <Link href={regataAdresa}>stránce regaty</Link>.
        Opravit ho jde i doma ve <Link href={zapisAdresa}>formuláři z papíru</Link>.
        Fotka papírového zápisu se přikládá{" "}
        <Link href={`${zapisAdresa}#papir`}>tamtéž</Link>.
      </p>
    </>
  );
}

/**
 * Otisk uloženého zápisu. Jiný otisk znamená, že obrazovka drží zastaralá
 * data a má začít znovu (viz `Cil`).
 */
function otisk(zapis: ZapisRozjizdky) {
  return [
    zapis.startV ?? "",
    ...zapis.lode.map((l) => `${l.prihlaskaId}:${l.poradiVCili ?? ""}:${l.kod ?? ""}:${l.dojezdV ?? ""}`),
  ].join("|");
}
