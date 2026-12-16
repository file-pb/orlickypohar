import { I, SpriteIkon } from "@/app/sprava/ikony";
import { jeWeb, nazevStavu, type ClanekRadek, type PrehledClanku, type StavClanku } from "@/lib/clanky";
import { oddilyClanku } from "@/lib/karta-clanku";
import { mnozne } from "@/lib/karta-rozjizdky";
import { zalozAkce } from "./akce";
import { KartaClanku } from "./karta-clanku";

/**
 * Seznam článků a formulář nového: <b>jediné místo</b> pro Novinky ročníku,
 * obecné články i Novinky regaty (NA12). `regata` znamená, že se píše z okna
 * té regaty — předvybere ji a akce se vracejí tam.
 */
export type ZpravyClanku = { chyba?: string; stav?: string; nastav?: StavClanku; kde?: string };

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

function NovyClanek({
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

/**
 * <b>Novinky v kartách</b> (NA14): pás, tlačítko Napsat článek a oddíly
 * Rozepsané, Venku, Stažené a Smazané. Prázdný oddíl se neukazuje.
 */
export function Novinky({
  serie,
  prehled,
  clanky,
  regata,
  zpravy,
}: {
  serie: string;
  prehled: PrehledClanku;
  clanky: ClanekRadek[];
  regata?: string;
  zpravy: ZpravyClanku;
}) {
  const { rozepsane, venku, starsi, stazene, smazane } = oddilyClanku(clanky);
  const celkemVenku = venku.length + starsi.length;
  const karty = (seznam: ClanekRadek[], plne = false) => (
    <ul className="rz-seznam">
      {seznam.map((c, i) => (
        <li key={c.slug}>
          <KartaClanku serie={serie} clanek={c} regata={regata} hlavni={plne && i === 0} />
        </li>
      ))}
    </ul>
  );
  const oddily = [
    { nazev: "Rozepsané", obsah: rozepsane.length > 0 && karty(rozepsane, true) },
    {
      nazev: "Venku",
      obsah: celkemVenku > 0 && (
        <>
          {karty(venku)}
          {starsi.length > 0 && (
            <details className="oddil-regat">
              <summary>Starší ({starsi.length})</summary>
              {karty(starsi)}
            </details>
          )}
        </>
      ),
    },
    { nazev: "Stažené", obsah: stazene.length > 0 && karty(stazene) },
  ].filter((o) => o.obsah);
  const [prvni, ...dalsi] = oddily;

  return (
    <>
      <SpriteIkon />
      <PasClanku venku={celkemVenku} koncepty={rozepsane.length} stazene={stazene.length} />

      {/* Tlačítko stojí v řádku prvního nadpisu, ať je první kterýkoliv
          oddíl. Po odmítnutém založení zůstane formulář otevřený. */}
      <div className="kr-hlavicka">
        {prvni && <h2>{prvni.nazev}</h2>}
        <details id="novy-clanek" open={zpravy.kde === "novy"}>
          <summary className="rz-btn">
            <I n="pridat" /> Napsat článek
          </summary>
          <NovyClanek serie={serie} prehled={prehled} regata={regata} />
        </details>
      </div>
      {prvni ? (
        prvni.obsah
      ) : (
        <p className="prazdno">{regata ? "Regata zatím žádný článek nemá." : "Zatím tu nic není."}</p>
      )}
      {dalsi.map((o) => (
        <section key={o.nazev}>
          <h2>{o.nazev}</h2>
          {o.obsah}
        </section>
      ))}

      {/* Koš. Smazaný článek dřív z výpisu zmizel a vrátit se dal jen
          podle ručně psané adresy — měkké mazání bez cesty zpět je pro
          uživatele mazání tvrdé (revize webu, 9-rizika nález 8). */}
      {smazane.length > 0 && (
        <details className="oddil-regat">
          <summary>Smazané ({smazane.length})</summary>
          {karty(smazane)}
        </details>
      )}
    </>
  );
}

/** Pás „Články · venku N z M", bez smazaných. Bez článků se neukazuje. */
function PasClanku({ venku, koncepty, stazene }: { venku: number; koncepty: number; stazene: number }) {
  const celkem = venku + koncepty + stazene;
  if (celkem === 0) return null;
  const sirka = (n: number) => ({ width: `${(100 * n) / celkem}%` });
  return (
    <section className="pz-pas" aria-label="Články">
      <p className="pz-pas-h">
        <b>
          Články · venku {venku} z {celkem}
        </b>
      </p>
      <div className="pz-mira" aria-hidden="true">
        <i className="pz-m-ok" style={sirka(venku)} />
        <i className="pz-m-ty" style={sirka(koncepty)} />
        <i className="pz-m-chybi" style={sirka(stazene)} />
      </div>
      <p className="pz-leg">
        <span className="pz-leg-ok">{venku} venku</span>
        {koncepty > 0 && (
          <span className="pz-leg-ty">
            {mnozne(koncepty, "koncept", "koncepty", "konceptů")}
          </span>
        )}
        {stazene > 0 && (
          <span className="pz-leg-chybi">
            {mnozne(stazene, "stažený", "stažené", "stažených")}
          </span>
        )}
      </p>
    </section>
  );
}

/** Konec lana: kolik článků tu je, bez smazaných. */
export const pocetClanku = (clanky: readonly ClanekRadek[]) => {
  const n = clanky.filter((c) => c.stav !== "Smazano").length;
  return n > 0 ? mnozne(n, "článek", "články", "článků") : undefined;
};
