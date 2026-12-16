import Link from "@/app/sprava/odkaz";
import { datumClanku } from "@/app/datum";
import { STAVY, jeWeb, nazevStavu, type ClanekRadek, type PrehledClanku, type StavClanku } from "@/lib/clanky";
import { cestaClanku } from "@/lib/novinky-regaty";
import { stavAkce, zalozAkce } from "./akce";

/**
 * Seznam článků a formulář nového: <b>jediné místo</b> pro Novinky ročníku,
 * obecné články i Novinky regaty (NA12). `regata` znamená, že se píše z okna
 * té regaty — předvybere ji a akce se vracejí tam.
 */
export type ZpravyClanku = { chyba?: string; stav?: string; nastav?: StavClanku };

export function HlaskyClanku({ zpravy }: { zpravy: ZpravyClanku }) {
  return (
    <>
      {zpravy.chyba && (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}
      {zpravy.stav === "zalozeno" && (
        <p className="hlaska hotovo" role="status">
          Článek je založený jako koncept. Dopiš ho a publikuj.
        </p>
      )}
      {zpravy.stav === "ulozeno" && (
        <p className="hlaska hotovo" role="status">
          Uloženo.
        </p>
      )}
      {zpravy.stav === "prepnuto" && zpravy.nastav && (
        <p className="hlaska hotovo" role="status">
          Stav změněn na „{nazevStavu(zpravy.nastav)}".
          {zpravy.nastav === "Smazano" && " Článek je dole mezi smazanými, odtud se vrací jako koncept."}
        </p>
      )}
    </>
  );
}

export function NovyClanek({
  serie,
  prehled,
  regata,
}: {
  serie: string;
  prehled: PrehledClanku;
  regata?: string;
}) {
  const web = jeWeb(serie);

  return (
    <>
      {/* Jen titulek, text a kam patří. Perex a autor se doplní při úpravě —
          na začátku psaní je důležité začít, ne vyplnit formulář. */}
      <form action={zalozAkce} className="formular">
        <input type="hidden" name="serie" value={serie} />
        {regata && <input type="hidden" name="regata" value={regata} />}

        <label>
          Titulek
          <input name="titulek" required maxLength={200} placeholder="Pozvánka na Radavskou regatu" />
        </label>

        {web ? (
          <input type="hidden" name="zavod" value="" />
        ) : (
          <label>
            Kam patří
            <select name="zavod" defaultValue={regata ?? ""}>
              {/* Článek ročníku smí psát jen ten, kdo má právo na celý ročník.
                  Komu patří jen regata, tuhle volbu nedostane. */}
              {prehled.smiNaRocnik && <option value="">Celý ročník</option>}
              {prehled.zastavky.map((z) => (
                <option key={z.slug} value={z.slug}>
                  {z.nazev}
                </option>
              ))}
            </select>
          </label>
        )}

        <label>
          Text
          <textarea name="telo" required rows={6} placeholder={"Odstavce odděl prázdným řádkem."} />
        </label>

        {/* Bez javascriptu, jako zbytek správy: políčko říká serveru, jak
            text číst. Vložený obsah se čistí při uložení — projdou odstavce,
            nadpisy, seznamy, tučné, kurzíva, odkazy a obrázky, zbytek se
            zahodí i s formátováním z Wordu. */}
        <label className="volba">
          <input type="checkbox" name="vlozene" value="1" /> Převzít nadpisy, seznamy a odkazy
          z vloženého textu
        </label>
        <p className="poznamka">
          Zaškrtni, když kopíruješ z Wordu nebo z webu — formátování se zahodí, struktura zůstane.
        </p>

        <button type="submit">Založit jako koncept</button>
        <p className="poznamka">
          Nový článek je vždycky koncept — veřejnost ho uvidí, až ho publikuješ.
        </p>
      </form>
    </>
  );
}

export function SeznamClanku({
  serie,
  clanky,
  regata,
}: {
  serie: string;
  clanky: ClanekRadek[];
  regata?: string;
}) {
  // Starší API smazané nevydávalo vůbec; novější je vydá se stavem a tady
  // se oddělí do koše pod výpisem.
  const zive = clanky.filter((c) => c.stav !== "Smazano");
  const smazane = clanky.filter((c) => c.stav === "Smazano");

  return (
    <>
      {zive.length === 0 ? (
        <p className="prazdno">{regata ? "Regata zatím žádný článek nemá." : "Zatím tu nic není."}</p>
      ) : (
        <ul className="seznam novinky">
          {zive.map((c) => (
            <li key={c.slug}>
              <Radek serie={serie} clanek={c} regata={regata} />
            </li>
          ))}
        </ul>
      )}

      {/* Koš. Smazaný článek dřív z výpisu zmizel a vrátit se dal jen
          podle ručně psané adresy — měkké mazání bez cesty zpět je pro
          uživatele mazání tvrdé (revize webu, 9-rizika nález 8). Sbalené,
          aby se jím nemuselo probírat při každém psaní. */}
      {smazane.length > 0 && (
        <details className="uprava-samostatna">
          <summary>Smazané ({smazane.length})</summary>
          <ul className="seznam">
            {smazane.map((c) => (
              <li key={c.slug} className="karta">
                <div className="nazev">
                  <Link href={cestaClanku(serie, { slug: c.slug, regata })}>{c.titulek}</Link>
                </div>
                <form action={stavAkce}>
                  <input type="hidden" name="serie" value={serie} />
                  {regata && <input type="hidden" name="regata" value={regata} />}
                  <input type="hidden" name="slug" value={c.slug} />
                  <input type="hidden" name="stav" value="Draft" />
                  <button type="submit">Vrátit jako koncept</button>
                </form>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function Radek({ serie, clanek, regata }: { serie: string; clanek: ClanekRadek; regata?: string }) {
  return (
    <div className="karta">
      <div className="nazev">
        <Link href={cestaClanku(serie, { slug: clanek.slug, regata })}>{clanek.titulek}</Link>
        <span className={`stitek clanek-${clanek.stav.toLowerCase()}`}>
          {nazevStavu(clanek.stav)}
        </span>
        {!regata && clanek.zavodNazev && <span className="stitek">{clanek.zavodNazev}</span>}
        {/* Který článek regatu uvádí. Bez štítku by se to muselo zjišťovat
            otevíráním jednoho po druhém. */}
        {clanek.uvodnik && <span className="stitek uvodnik-stitek">úvodník</span>}
      </div>
      <div className="detail">
        {datumClanku(clanek.publikovanoV)}
        {clanek.autor && ` · ${clanek.autor}`}
      </div>

      {/* Přepnutí stavu rovnou ze seznamu: nejčastější úkon je „vydat to",
          a ten nemá stát otevření článku. */}
      <div className="stavy">
        {STAVY.filter((s) => s.stav !== clanek.stav).map((s) => (
          <form key={s.stav} action={stavAkce}>
            <input type="hidden" name="serie" value={serie} />
            {regata && <input type="hidden" name="regata" value={regata} />}
            <input type="hidden" name="slug" value={clanek.slug} />
            <input type="hidden" name="stav" value={s.stav} />
            {/* Viditelný text napřed — viz obrazovka přihlášek. */}
            <button type="submit" title={s.popis} aria-label={`${s.nazev} — ${s.popis}`}>
              {s.nazev}
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
