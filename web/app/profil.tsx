import type { Ja } from "@/lib/ja";
import { polozkyLadeni, polozkyWebu, prava } from "@/lib/co-smim";
import { smiTrenink, type Rocnik } from "@/lib/prepnuti-rocniku";
import { minuleRocnikySpravy, nezverejneneRocniky, spravaRocniku } from "@/lib/pristani-spravy";
import { ZavriMimo } from "@/app/zavri-mimo";
import { OdkazJinam } from "@/app/odkaz-jinam";

/**
 * Ikonka přihlášeného člověka s rozbalovací nabídkou.
 *
 * Postavené na `<details>`, ne na javascriptu. Rozbalování je jediná věc,
 * kterou to má umět, a prohlížeč ji zvládá sám — hlavička tak zůstává celá
 * serverová a nic se kvůli jednomu tlačítku nehydratuje. Cena je jediná:
 * nabídka se nezavře klepnutím jinam, jen dalším klepnutím na ikonku.
 *
 * <b>Kruh nese iniciály, ne obrázek.</b> Fotku bychom museli odkud vzít —
 * u poskytovatele nemusí být žádná a tahat ji odtud znamená prozradit mu,
 * kterou stránku si člověk zrovna otevřel.
 */
export function Profil({
  ja,
  duvod,
  mojeLode,
  verejne,
  zobrazeny,
}: {
  ja: Ja | null;
  duvod: string | null;
  /** Kolik mých lodí čeká na mě; `null` = položka Moje lodě v nabídce není. */
  mojeLode: number | null;
  /** Zveřejněné ročníky od nejnovějšího. */
  verejne: readonly Rocnik[];
  /** Ročník, který se ukazuje (`nactiZobrazeny`). */
  zobrazeny: string | undefined;
}) {
  // `null` znamená, že cookie existuje, ale API token odmítlo. Nabídka
  // v tu chvíli musí nabídnout odhlášení — jinak se z toho stavu nedá odejít.
  const jmeno = ja?.zobrazovane;

  // Oprávnění vyhodnocuje `lib/co-smim`, opsané z `Prava` na serveru.
  // Položka, pod kterou by nic nebylo, se nekreslí (NA11, pravidlo 6).
  const udelena = prava(ja);
  const rocnik = spravaRocniku(udelena, verejne, zobrazeny);
  const web = polozkyWebu(udelena);
  const ladeni = smiTrenink(udelena) || polozkyLadeni(udelena).length > 0;
  const archiv = minuleRocnikySpravy(udelena, verejne).length > 0;
  // Rozepsaný příští rok není na webu ani v Archivu; bez vlastního řádku by
  // se k němu nedalo dojít. Když je jediný, vede na něj už Ročník.
  const rozepsane = nezverejneneRocniky(udelena, verejne).filter(
    (slug) => !rocnik?.startsWith(`/sprava/${encodeURIComponent(slug)}`),
  );

  return (
    <details className="profil">
      {/* Zavírání při klepnutí jinam a na Escape. Zbytek nabídky je
          serverový a rozbalování obstará prohlížeč sám. */}
      <ZavriMimo />
      <summary aria-label={jmeno ? `Účet ${jmeno}` : "Účet"} title={jmeno ?? "Účet"}>
        <span className="kruh" aria-hidden="true">
          {iniciály(jmeno)}
        </span>
      </summary>

      <div className="nabidka">
        <div className="hlava">
          {/* Tentýž kruh jako v hlavičce, jen větší. Je to potvrzení, na
              koho se člověk kouká — proto nahoře a na střed. */}
          <span className="kruh velky" aria-hidden="true">
            {iniciály(jmeno)}
          </span>
          {jmeno ? (
            <>
              <b>{jmeno}</b>
              {ja?.email && <span>{ja.email}</span>}
            </>
          ) : (
            <>
              <b>Přihlášení nefunguje</b>
              {/* Důvod z hlavičky API. Bez něj je karta jen konstatování,
                  po kterém se stejně musí hledat v logu. */}
              <span>{duvod ?? "API token odmítlo. Odhlas se a zkus to znovu."}</span>
            </>
          )}
        </div>

        {/* Co člověk podle svých oprávnění spravuje. Proto je to nabídka
            a ne rovnou odkaz na odhlášení. */}
        {/* Obyčejný odkaz, ne <Link>: klientský přechod si stránku drží
            v paměti routeru a administrace pak ukáže starší podobu, dokud
            se stránka nenačte znovu. Hlavička se při něm navíc nepřekresluje
            vůbec, takže vedle sebe skončí jméno z jednoho vykreslení
            a obsah z jiného. Sem se chodí zřídka a celé načtení nic nestojí. */}
        {/* <b>Ročník, Web, Ladění, Archiv</b> (NA11, Filip 16. 12. 2026):
            pracuje se s aktuálním ročníkem, *Ročník* vede rovnou do něj
            a rozcestník nad ročníky už není. */}
        {rocnik && (
          <OdkazJinam obycejny href={rocnik}>
            <b>Ročník</b>
          </OdkazJinam>
        )}
        {rozepsane.map((slug) => (
          <OdkazJinam obycejny key={slug} href={`/sprava/${encodeURIComponent(slug)}`}>
            Ročník {slug}
          </OdkazJinam>
        ))}
        {web.length > 0 && (
          <OdkazJinam obycejny href={web[0].kam}>
            Web
          </OdkazJinam>
        )}
        {ladeni && (
          <OdkazJinam obycejny href="/sprava/ladeni">
            Ladění
          </OdkazJinam>
        )}
        {archiv && (
          <OdkazJinam obycejny href="/historie">
            Archiv
          </OdkazJinam>
        )}
        {/* <b>Moje lodě jen tomu, kdo vede dvě a víc lodí</b> (NA8-1, Filip
            14. 12. 2026; dřív je měl každý přihlášený). S jednou lodí stačí
            kalendář: stav přihlášky, oprava i telefony jsou u regaty. Stránka
            dál funguje pro každého a vede na ni i Můj účet. */}
        {mojeLode !== null && (
          <OdkazJinam obycejny href="/moje-lode">
            Moje lodě
            {mojeLode > 0 && (
              <span className="odznak" title="Přihláška čeká na tebe">
                {mojeLode}
                <span className="jen-pro-ctecku"> na tahu jsi ty</span>
              </span>
            )}
          </OdkazJinam>
        )}
        {/* <b>Můj účet je tu kvůli jediné věci: QR pro appku</b> (Filip,
            26. 11. 2026). Appka se od té doby nepřihlašuje u poskytovatele,
            napojí se kódem odsud — takže tahle položka je jediná cesta,
            jak si telefon s účtem spárovat. */}
        <OdkazJinam obycejny href="/muj-ucet">
          Můj účet
        </OdkazJinam>
        {/* <b>Heslo a e-mail jsou na stránce Můj účet</b> (Filip, 7. 12. 2026:
            „proč je to takto zdvojené?“). Dvě položky „Můj účet“ a „Účet
            a heslo“ se pod sebou četly jako totéž dvakrát; odkaz k
            poskytovateli je teď oddíl na té stránce. */}
        {/* Formulář, ne odkaz. Odhlášení něco mění, takže se nesmí dát
            vyvolat pouhou návštěvou adresy — přednačtením, náhledem odkazu
            nebo firemní kontrolou, která si stránky prochází sama. */}
        <form action="/odhlaseni" method="post">
          <button type="submit">Odhlásit se</button>
        </form>
      </div>
    </details>
  );
}

/**
 * „Jan Novák" → „JN". Z jednoho slova první dvě písmena, protože jedno
 * písmeno v kruhu vypadá jako chyba.
 */
function iniciály(jmeno?: string) {
  if (!jmeno) return "?";

  const slova = jmeno.trim().split(/\s+/).filter(Boolean);
  if (slova.length === 0) return "?";
  if (slova.length === 1) return slova[0].slice(0, 2).toUpperCase();

  return (slova[0][0] + slova[slova.length - 1][0]).toUpperCase();
}
