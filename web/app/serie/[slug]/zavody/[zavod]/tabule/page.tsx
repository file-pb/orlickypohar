import { notFound } from "next/navigation";
import { ApiNedostupne, nactiPoradi, nactiVerejnouTrat, nactiZavod, nactiPokyny, nactiZpravy, zpravySPokyny } from "@/lib/api";
import { snimekZavodu } from "@/lib/tabule";
import { spojniceProTabuli, trasaMereni } from "@/lib/trasa-mereni";
import { Vypadek } from "@/app/vypadek";
import { Obrazovka } from "./obrazovka";
import { JenVelka } from "./jen-velka";
import { Rozcestnik } from "./rozcestnik";

export const dynamic = "force-dynamic";

type Parametry = { params: Promise<{ slug: string; zavod: string }> };

export const metadata = { title: "Tabule" };

/**
 * Tabule do hospody (Filip, 9. 10. 2026: *„stránka, která by se dala
 * pustit v hospodě na telku, když se něco pojede"*).
 *
 * <b>Co tu schválně není:</b> mapa, polohy a dráhy lodí. Fáze 8 nezačala
 * a tabule bez ní dává smysl sama — co se zrovna jede, kdo je na startu,
 * jak dopadly rozjížďky a jak to hýbe pohárem. Je to schránka, do které
 * mapa zapadne, až vznikne.
 *
 * <b>Jen publikované výsledky.</b> Plán nechává „procesní děj" (under
 * review, potvrzeno, protest) jako **přepínač u regaty**, ne jako
 * pravidlo — a ten přepínač zatím není. Výchozí stav je ten
 * konzervativní, takže tabule ukazuje to, co je venku.
 *
 * <b>Bez boků a bez navigace.</b> Visí to na telce přes místnost; každý
 * pixel, který není čitelný od vedlejšího stolu, je k ničemu.
 */
export default async function Tabule({ params }: Parametry) {
  const { slug, zavod } = await params;

  try {
    // <b>Pořadí celé série se načítá i sem</b> (Filip, 26. 10. 2026:
    // *„před otevřením rozpravy bych dole v karuselu rotoval kategorie
    // úplně stejně jako na tabuli při rozjížďkách, ale tentokrát pořadí
    // v celkové sérii"*). Dokud tahle regata nemá odjeto, je to jediné
    // pořadí, které existuje — a v hospodě je to zrovna to, o čem se
    // před startem mluví.
    const [detail, trat, serie, zpravyVyvesky, pokyny] = await Promise.all([
      // <b>Bez minutové cache, stejně jako obnovovací cesta</b>
      // (`tabule/data/route.ts`). Dokud se tu četlo s `revalidate: 60`,
      // mohl být první snímek až minutu starý — a protože se alerty
      // počítají proti němu, první obnova pak vyjela kartu za každou
      // změnu z té minuty. Změřeno 26. 10. 2026: načtení tabule po
      // dojeté a publikované rozjížďce vyjelo „1. rozjížďka dojeta"
      // a po ní dvanáct karet „V cíli", jako by se dojíždělo právě teď.
      nactiZavod(slug, zavod, true),
      nactiVerejnouTrat(slug, zavod).catch(() => null),
      nactiPoradi(slug).catch(() => null),
      nactiZpravy(slug, zavod).catch(() => null),
      nactiPokyny(slug, zavod).catch(() => null),
    ]);
    if (!detail) notFound();
    const zpravy = zpravySPokyny(zpravyVyvesky, pokyny);

    return (
      <>
        <Rozcestnik nazev={detail.nazev} serie={slug} zavod={zavod} zpravy={zpravy ?? []} />
        <JenVelka>
          <Obrazovka
            serie={slug}
            zavod={zavod}
            prvni={sTrasou(snimekZavodu(detail, trat, zpravy))}
            poradiSerie={serie?.kategorie ?? null}
            serieNazev={serie ? `${serie.nazev} — průběžné pořadí série` : null}
          />
        </JenVelka>
      </>
    );
  } catch (e) {
    if (e instanceof ApiNedostupne) return <Vypadek co="Tabule" />;
    throw e;
  }
}

/** Doplní snímku měřicí trasu po vodě — stejně jako to dělá `data/route.ts`. */
function sTrasou(snimek: ReturnType<typeof snimekZavodu>) {
  return {
    ...snimek,
    trasa: trasaMereni(snimek.znacky),
    spojnice: spojniceProTabuli(snimek.znacky),
  };
}
