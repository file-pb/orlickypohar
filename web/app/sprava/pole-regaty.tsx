import Link from "@/app/sprava/odkaz";
import { VYHODNOCENI, type StavZavodu, type Vyhodnoceni, type ZastavkaRadek } from "@/lib/kalendar";
import type { Rozepsany } from "@/app/sprava/[serie]/regaty/rozepsany";
import { ulozAkce } from "@/app/sprava/[serie]/regaty/akce";

/**
 * Věta o tom, co přesun termínu udělá. <b>Opisuje pravidlo serveru</b>:
 * `Kalendar.JdeOPresun` posílá upozornění při každém posunu regaty, která
 * není plánovaná, a `PuvodniPoPresunu` si zapamatuje původní termín.
 *
 * U odjeté a zrušené regaty to Filip chce (10. 12. 2026, závěr konzilia nad
 * navigací ročníku, *Rozhodl Filip*, bod 2) a věta to musí říct nahlas:
 * upozornění o přesunu závodu, který se už jel, nejde vzít zpět (H1).
 */
export function vetaPresunu(stav: StavZavodu, akce = false): string | null {
  if (stav === "Planovany") return null;
  const co = akce ? "akce" : "regata";
  if (stav === "Odjety" || stav === "Zruseny") {
    const jaka = stav === "Zruseny" ? "zrušená" : akce ? "proběhlá" : "odjetá";
    return `${akce ? "Akce" : "Regata"} je ${jaka}, a přesto změna termínu pošle upozornění do appky všem, kdo ročník sledují. To vzít zpátky nejde. Původní termín se zapamatuje.`;
  }
  return `Změna termínu pošle upozornění do appky všem, kdo ročník sledují — ${co} už má platný termín a lidé se na něj chystali. Původní termín se zapamatuje.`;
}

/**
 * <b>Úprava termínu a údajů jedné regaty</b> — sbalený rozbalovač s celým
 * formulářem. Tentýž na řádku neodjeté regaty v tabu Regaty, na kartě
 * komunitní akce i v patě okna odjeté nebo zrušené regaty (tabulka v bodě 3
 * závěru konzilia nad navigací ročníku; postaveno 11. 12. 2026). Tři místa
 * s jedním formulářem, protože jsou to tytéž údaje a tatáž pravidla
 * serveru — rozdíl je jen v tom, kam se po zápisu vrátit (`okno`).
 *
 * Kotva `termin-{slug}` je ta, na kterou se vrací odmítnutý zápis; formulář
 * se pak otevře vyplněný tím, co člověk napsal (`rozepsany.ts`).
 */
export function UpravaTerminu({
  serie,
  zastavka,
  chyba,
  okno,
  trida = "uprava",
}: {
  serie: string;
  zastavka: ZastavkaRadek;
  /** Odmítnutá úprava téhle regaty: hláška a co v ní bylo napsané. */
  chyba?: { text?: string; pole: Rozepsany["pole"] };
  /** Úsek okna regaty, do kterého se po zápisu vrátit. Bez něj na tab Regaty. */
  okno?: string;
  trida?: string;
}) {
  const akce = zastavka.druh === "Akce";
  const veta = vetaPresunu(zastavka.stav, akce);
  return (
    <details className={trida} id={`termin-${zastavka.slug}`} open={!!chyba}>
      <summary>Upravit termín a údaje</summary>
      {chyba?.text && (
        <p className="hlaska chyba" role="alert">
          {chyba.text}
        </p>
      )}
      <form action={ulozAkce} className="formular dvojice">
        <input type="hidden" name="serie" value={serie} />
        <input type="hidden" name="zavod" value={zastavka.slug} />
        <input type="hidden" name="zpet" value={akce ? "akce" : ""} />
        {okno && <input type="hidden" name="okno" value={okno} />}
        <PoleRegaty zastavka={zastavka} akce={akce} rozepsane={chyba?.pole} />
        {/* <b>Důvod jen tam, kde přesun něco pošle</b> (R46): plánovaná
            regata nemá platný termín, takže se o jejím posunu nikomu nepíše.
            Do upozornění jde věta „Regata {název} se přesouvá na {datum}:
            {důvod}." — bez důvodu končí datem. */}
        {veta && (
          <label className="siroke">
            Důvod přesunu
            <input
              name="duvodPresunu"
              maxLength={200}
              defaultValue={chyba?.pole?.duvodPresunu ?? undefined}
              placeholder="vysoká voda na Orlíku"
            />
            <span className="poznamka">
              Jen když měníš termín. Přijde do upozornění: „{akce ? "Akce" : "Regata"} {zastavka.nazev} se přesouvá
              na …: důvod."
            </span>
          </label>
        )}
        <button type="submit">Uložit</button>
        {veta && <p className="poznamka">{veta}</p>}
      </form>
    </details>
  );
}

/**
 * Pole regaty. Tentýž tvar při zakládání i úpravě — jsou to tytéž údaje
 * a dva různé formuláře by se rozešly v tom, co je povinné.
 */
export function PoleRegaty({
  zastavka,
  akce,
  rozepsane,
}: {
  zastavka?: ZastavkaRadek;
  akce?: boolean;
  /** Co člověk napsal, než to API odmítlo — má přednost před uloženým. */
  rozepsane?: Rozepsany["pole"];
}) {
  const v = <T,>(klic: string, ulozeno: T) => (rozepsane ? rozepsane[klic] : ulozeno);
  return (
    <>
      <label className="siroke">
        Název
        <input
          name="nazev"
          required
          maxLength={120}
          defaultValue={v("nazev", zastavka?.nazev)}
          placeholder={akce ? "Setkání u Radavy" : "Radavská regata"}
        />
        {zastavka && (
          <span className="poznamka">
            Adresa zůstane <code>{zastavka.slug}</code> — odkaz už mohl někam odejít.
          </span>
        )}
      </label>

      <label>
        Termín
        <input type="date" name="datum" required defaultValue={v("datum", zastavka?.datum)} />
      </label>

      <label className="siroke">
        Pořadatel
        <input
          name="poradatel"
          maxLength={120}
          defaultValue={v("poradatel", zastavka?.poradatel ?? undefined)}
          placeholder="YC Písek"
        />
      </label>

      {/* <b>Tři pole na očích, zbytek v rozbalení</b> (revize webu, 7-psycholog
          bod 8): zakládání termínu chtělo deset odpovědí dřív, než bylo na
          co odpovídat, a úprava termínu dávala koeficient pod prst každému,
          kdo jen posouvá datum. Výchozí hodnoty zůstávají; po chybě se
          rozbalení otevře, ať je vidět, co se vrátilo. */}
      <details className="pravidla-regaty" open={!!rozepsane}>
        <summary>{akce ? "Další údaje" : "Další údaje a pravidla regaty"}</summary>
        <div className="pravidla-regaty-pole">
          <label>
            Poslední den
            <input type="date" name="datumKonce" defaultValue={v("datumKonce", zastavka?.datumKonce ?? undefined)} />
            <span className="poznamka">Jen u vícedenní regaty.</span>
          </label>

          <label>
            Typ
            <input
              name="typ"
              maxLength={60}
              defaultValue={v("typ", zastavka?.typ ?? undefined)}
              placeholder="okruhový, vytrvalostní, Izolepa"
            />
          </label>

          {/* Akce se nevyhodnocuje, nemá výsledky — volba by u ní nic
              neznamenala. */}
          {!akce && (
            <label>
              Vyhodnocení
              <select name="vyhodnoceni" defaultValue={v("vyhodnoceni", zastavka?.vyhodnoceni ?? "PoKategoriich")}>
                {(Object.keys(VYHODNOCENI) as Vyhodnoceni[]).map((v) => (
                  <option key={v} value={v} title={VYHODNOCENI[v].popis}>
                    {VYHODNOCENI[v].stitek}
                  </option>
                ))}
              </select>
              <span className="poznamka">
                Do poháru jdou body vždycky po kategoriích. Tohle rozhoduje jen o tom,
                jaké tabulky regata vyhlásí. Jak se body počítají, je{" "}
                <Link href="/pravidla">v pravidlech</Link>.
              </span>
            </label>
          )}

          {/* Počty do poháru. Do 16. 10. 2026 je nesl jen import ročníku, takže
              regata vypsaná klikáním měla navždy škrty 0 a koeficient 1,0 —
              u okruhové regaty je přitom obvyklý jeden škrt. Akce se do poháru
              nepočítá, takže se u ní neptáme. */}
          {!akce && (
            <>
              <label>
                Škrtá se nejhorších rozjížděk
                <input
                  type="number"
                  name="pocetSkrtu"
                  min={0}
                  max={20}
                  step={1}
                  defaultValue={v("pocetSkrtu", zastavka?.pocetSkrtu ?? 0)}
                />
                <span className="poznamka">
                  Kolik nejhorších rozjížděk se lodi škrtá ve výsledku regaty.
                  Okruhový závod typicky 1, vytrvalostní 0.
                </span>
              </label>

              <label>
                Koeficient do poháru
                <input
                  type="number"
                  name="koeficientDoSerie"
                  min={0.1}
                  max={10}
                  step={0.1}
                  defaultValue={v("koeficientDoSerie", zastavka?.koeficientDoSerie ?? 1)}
                />
                <span className="poznamka">
                  Váha regaty v ročníku, běžně 1. Dvojka znamená dvojnásobné body.
                </span>
              </label>

              {/* <b>Výběr, ne zaškrtávátko.</b> Nezaškrtnuté políčko se
                  neodešle vůbec a tenhle formulář má prázdno znamenat
                  „neměnit" — vypnutí procesního děje by tedy nešlo uložit. */}
              {/* <b>Nová regata začíná se zapnutým</b> (Filip, 27. 10. 2026).
                  Tabule v hospodě jinak celý závod v cíli nic neukáže a na
                  konci přijde jediná karta, že jsou výsledky venku — a to je
                  přesně ta chvíle, kvůli které se na tabuli kouká. Existující
                  regata si drží, co má: přepsat pořadateli nastavení při
                  úpravě termínu by bylo horší než konzervativní výchozí
                  hodnota. */}
              <label>
                Kdy ukazovat předběžné výsledky
                <select
                  name="procesniDej"
                  defaultValue={v("procesniDej", (zastavka ? zastavka.procesniDej : true) ? "ano" : "ne")}
                >
                  <option value="ne">Až rozjížďka dojede</option>
                  <option value="ano">Hned, i během rozjížďky</option>
                </select>
                <span className="poznamka">
                  Dojetá rozjížďka jde ven sama jako předběžná. Se zapnutým
                  přepínačem jsou na tabuli a na stránce regaty vidět i dojezdy
                  rozjížďky, která se ještě jede — taky jako předběžné. Do poháru
                  jdou výsledky až uznané.
                </span>
              </label>

              {/* <b>Spor dvou zadání, uzavřený přepínačem</b> (Filip,
                  21. 11. 2026). Miloš: *„úpravu výsledků smí provést pouze
                  rozhodčí"*; Filip 16. 10.: *„pořadatel, dokud je zápis
                  otevřený"*. Výchozí je Milošova věta — u nové i u existující
                  regaty, protože sloupec vznikl s `false`. Platí to na zápis
                  dojezdů odevšad, z webu i z appky; úkony u vody (velení,
                  procedura, start, konec) pořadateli zůstávají. */}
              <label>
                Dojezdy smí zapisovat
                <select
                  name="poradatelZapisujeVysledky"
                  defaultValue={v("poradatelZapisujeVysledky", zastavka?.poradatelZapisujeVysledky ? "ano" : "ne")}
                >
                  <option value="ne">Jen rozhodčí a pomocníci u vody</option>
                  <option value="ano">I pořadatel regaty</option>
                </select>
                <span className="poznamka">
                  Týká se zápisu dojezdů z cíle, z webu i z appky. Velení,
                  startovní proceduru a konec rozjížďky pořadatel smí tak jako
                  tak; správce ročníku a pomocník zaškrtnutý rozhodčím taky.
                </span>
              </label>

              {/* <b>Uznat smí i pořadatel, jen kde se to povolí</b> (Filip,
                  4. 12. 2026: *„Miloš nad tím má rád přehled, takže ne
                  defaultně"*). Výběr, ne zaškrtávátko — ze stejného důvodu jako
                  procesní děj výš. */}
              <label>
                Výsledky smí uznat
                <select
                  name="poradatelUznava"
                  defaultValue={v("poradatelUznava", zastavka?.poradatelUznava ? "ano" : "ne")}
                >
                  <option value="ne">Jen rozhodčí ročníku a správce</option>
                  <option value="ano">Výsledky smí uznat i pořadatel</option>
                </select>
                <span className="poznamka">
                  Uznáním jdou výsledky regaty do pořadí poháru a závodníkům
                  přijde upozornění. Hodí se u regat, které startuje pořadatel
                  bez rozhodčího.
                </span>
              </label>
            </>
          )}
        </div>
      </details>
    </>
  );
}
