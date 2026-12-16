import Link from "next/link";
import { Boky } from "@/app/boky";
import { Drobecky } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import { nactiOpravu } from "@/lib/pripojeni";
import { opravPrihlaskuAkce } from "../akce";

export const dynamic = "force-dynamic";
export const metadata = { title: "Doplnit přihlášku" };

type Parametry = { searchParams: Promise<{ lod?: string; chyba?: string }> };

/**
 * <b>Oprava vrácené přihlášky</b> (konzilium vstup kapitána, ZAVER bod 3).
 * Důvod rozhodčího doslova nahoře, pod ním předvyplněný formulář a jedno
 * plné tlačítko *Poslat znovu*. Přihláška se vrátí do fronty rozhodčího.
 *
 * Loď, která už v poháru jela, nemění název ani plachtu — přejmenování by
 * přepsalo i výsledky minulých let. Kapitán je napíše rozhodčímu do vzkazu.
 */
export default async function OpravaPrihlasky({ searchParams }: Parametry) {
  const { lod, chyba } = await searchParams;
  const lodId = Number(lod ?? 0);
  const { stav, data } = await nactiOpravu(lodId);

  const cesta = (
    <Drobecky
      cesta={[
        { text: "Domů", kam: "/" },
        { text: "Moje lodě", kam: `/moje-lode?lod=${lodId}` },
        { text: "Doplnit přihlášku" },
      ]}
    />
  );

  if (stav === "neprihlasen" || stav === "odmitnut")
    return (
      <Boky jenAktualni>
        {cesta}
        <h1>Doplnit přihlášku</h1>
        <p className="prazdno">
          Přihlášku doplníš po{" "}
          <Link href={`/prihlaseni?kam=${encodeURIComponent(`/moje-lode/oprava?lod=${lodId}`)}`}>
            přihlášení
          </Link>
          .
        </p>
      </Boky>
    );

  if (stav === "neni")
    return (
      <Boky jenAktualni>
        {cesta}
        <h1>Doplnit přihlášku</h1>
        <p className="prazdno">
          Tahle přihláška k doplnění vrácená není. Jak na tom loď je, uvidíš v{" "}
          <Link href={`/moje-lode?lod=${lodId}`}>Mých lodích</Link>.
        </p>
      </Boky>
    );

  if (stav !== "ok" || !data)
    return (
      <Boky jenAktualni>
        <Vypadek />
      </Boky>
    );

  return (
    <Boky jenAktualni>
      {cesta}
      <h1>Doplnit přihlášku lodi {data.lod}</h1>
      {data.duvod && (
        <>
          <p>Rozhodčí přihlášku vrátil:</p>
          <p className="duvod-vraceni">„{data.duvod}“</p>
        </>
      )}
      {chyba && (
        <p className="chyba" role="alert">
          {chyba}
        </p>
      )}

      <form action={opravPrihlaskuAkce} className="formular">
        <input type="hidden" name="lod" value={data.lodId} />
        {data.smiNazevAPlachtu ? (
          <>
            <label>
              Název lodi
              <input type="text" name="nazev" defaultValue={data.lod} required maxLength={120} />
            </label>
            <label>
              Číslo plachty <span className="poznamka">(nepovinné)</span>
              <input type="text" name="cisloPlachty" defaultValue={data.cisloPlachty ?? ""} maxLength={20} />
            </label>
          </>
        ) : (
          <>
            <input type="hidden" name="nazev" value={data.lod} />
            <input type="hidden" name="cisloPlachty" value={data.cisloPlachty ?? ""} />
            <p className="poznamka">
              {data.lod}
              {data.cisloPlachty && `, ${data.cisloPlachty}`} už v poháru jela. Název a plachtu
              změní rozhodčí — napiš mu je do vzkazu.
            </p>
          </>
        )}
        <label>
          Kategorie
          <select name="kategorie" defaultValue={data.kategorie}>
            {data.mozneKategorie.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <label>
          Typ lodi <span className="poznamka">(nepovinné)</span>
          <input type="text" name="typ" defaultValue={data.typ ?? ""} maxLength={80} />
        </label>
        <label>
          Telefon <span className="poznamka">(nepovinné)</span>
          <input type="tel" name="telefon" defaultValue={data.telefon ?? ""} maxLength={30} />
        </label>
        <label>
          Vzkaz rozhodčímu <span className="poznamka">(nepovinné)</span>
          <textarea name="vzkaz" rows={3} maxLength={300} />
        </label>
        <button type="submit">Poslat znovu</button>
      </form>
    </Boky>
  );
}
