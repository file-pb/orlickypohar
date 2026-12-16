import Link from "next/link";
import { nactiSerie } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata = { title: "Potvrzení e-mailu" };

/**
 * Sem vede odkaz z ověřovacího e-mailu (`zalozUcet`). <b>Ověřuje se až
 * klepnutím</b>, ne otevřením: poštovní filtry odkazy v e-mailech otevírají
 * samy a kód by spotřebovaly dřív, než ho člověk uvidí.
 */
export default async function Overeni({
  searchParams,
}: {
  searchParams: Promise<{ uzivatel?: string; kod?: string; chyba?: string; hotovo?: string }>;
}) {
  const { uzivatel, kod, chyba, hotovo } = await searchParams;

  if (hotovo) {
    // Jak na tom přihláška je, stojí v kalendáři pod regatou (NA8-3).
    // Bez API vede tlačítko na Moje lodě, ty fungují pro každého.
    const rocnik = (await nactiSerie().catch(() => null))?.[0];
    return (
      <>
        <h1>E-mail je potvrzený</h1>
        <p className="hlaska" role="status">
          Díky. Rozhodčí teď u tvé přihlášky vidí, že účet je opravdu tvůj.
        </p>
        <p className="hero-odkazy">
          <Link className="tlacitko" href={rocnik ? `/serie/${rocnik.slug}#kalendar` : "/moje-lode"}>
            {rocnik ? "Moje přihlášky v kalendáři" : "Moje lodě"}
          </Link>
        </p>
      </>
    );
  }

  if (!uzivatel || !kod) {
    return (
      <>
        <h1>Potvrzení e-mailu</h1>
        <p className="prazdno">Odkaz je neúplný. Otevři ho prosím znovu přímo z e-mailu.</p>
      </>
    );
  }

  return (
    <>
      <h1>Potvrzení e-mailu</h1>
      {chyba && (
        <p className="hlaska chyba" role="alert">
          {chyba}
        </p>
      )}
      <form action="/registrace/overeni/odeslat" method="post" className="formular">
        <input type="hidden" name="uzivatel" value={uzivatel} />
        <input type="hidden" name="kod" value={kod} />
        <button type="submit">Potvrdit e-mail</button>
      </form>
    </>
  );
}
