import Link from "next/link";
import {
  JEDU_NA_LODI_Z_PUJCOVNY,
  JEN_TUHLE_REGATU,
  STITEK_PUJCOVNI,
  prihlasitNaRegatu,
} from "@/lib/slovnik-kapitana";
import { notFound } from "next/navigation";
import { nactiZavod, ApiNedostupne } from "@/lib/api";
import { Drobecky } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import { datum } from "@/app/datum";
import { prihlasZUctuAkce } from "./akce";
import { nactiRozepsanou } from "./rozepsana";
import { nactiJa } from "@/lib/ja";
import { prihlasovaniJde } from "@/lib/oidc";
import { lodeKapitana, lodeZPujcovny, type LodKapitana } from "@/lib/prihlaska-kapitana";

export const dynamic = "force-dynamic";

type Parametry = {
  params: Promise<{ slug: string; zavod: string }>;
  searchParams: Promise<{ lod?: string; chyba?: string; stav?: string }>;
};

export const metadata = { title: "Přihláška lodi" };

/**
 * Přihláška lodi na regatu — z účtu kapitána (`VSTUP-LODI.md`, *Každá
 * další regata*). Přihlášený vidí své lodě a schválenou přihlásí posádkou,
 * poznámkou a souhlasem; pořadatel ji potvrdí.
 *
 * Do 5. 12. 2026 tu byl veřejný formulář bez účtu (od 17. 9. 2026). Filip
 * ho zrušil: kdokoliv jím zahlásil cokoliv. Host na jednu regatu se
 * domluví s pořadatelem a ten ho zapíše ve správě.
 */
export default async function Prihlaska({ params, searchParams }: Parametry) {
  const { slug, zavod: zavodSlug } = await params;
  const { lod: hledana, chyba, stav } = await searchParams;
  // Vyplněné hodnoty po odmítnutí — jen s chybou v adrese, jinak by se
  // stará rozepsaná přihláška vnutila do čistého formuláře.
  const rozepsana = chyba ? await nactiRozepsanou(slug, zavodSlug) : null;

  let zavod;
  try {
    zavod = await nactiZavod(slug, zavodSlug);
  } catch (e) {
    if (e instanceof ApiNedostupne) return <Vypadek co="Přihláška" />;
    throw e;
  }
  if (!zavod) notFound();

  const hlava = (
    <>
      <Drobecky
        cesta={[
          { text: "Domů", kam: "/" },
          { text: "Ročník", kam: `/serie/${slug}` },
          { text: zavod.nazev, kam: `/serie/${slug}/zavody/${zavodSlug}` },
          { text: "Přihláška" },
        ]}
      />
      <h1>Přihláška lodi</h1>
      <p className="podtitulek">
        {zavod.nazev} · {datum(zavod.datum)}
      </p>
    </>
  );

  // Přihlašuje se od vypsání, i po odjetí — kdo dorazil, se ví až večer.
  if (zavod.stav !== "Vypsany" && zavod.stav !== "Odjety")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Regata zatím není vypsaná, takže se na ni nepřihlašuje. Termín je v{" "}
          <Link href={`/serie/${slug}`}>kalendáři ročníku</Link>.
        </p>
      </>
    );

  if (stav === "prijato")
    return (
      <>
        {hlava}
        <p className="hlaska hotovo" role="status">
          Přihláška odeslaná. Pořadatel ji uvidí a ozve se, kdyby něco chybělo.
          {hledana && ` Loď: ${hledana}.`}
        </p>
        <p className="poznamka">
          Ve startovní listině se loď objeví, až ji pořadatel zapíše.{" "}
          <Link href={`/serie/${slug}/zavody/${zavodSlug}`}>Zpátky na regatu →</Link>
        </p>
        {/* <b>Konec přihlášky vede do appky</b> (zadání `VSTUP-LODI.md`,
            2. 12. 2026). Stránka `/appka` i párování QR existovaly, jen na
            ně odsud nic nevedlo — kapitán odešel s tím, že čeká, a appku
            si stahoval až na břehu, kde nejsou data. Slib je jen ten, který
            dnešní stav splní: s lodí ho spáruje pořadatel kódem z přihlášek,
            až loď zapíše. */}
        <h2>Mezitím si stáhni appku</h2>
        <p>
          Appka Orlického poháru ukazuje trať, pořadí a za jízdy posílá polohu
          lodi. <Link href="/appka">Stáhnout appku</Link>
        </p>
        <p className="poznamka">
          Přihlas se v ní stejným účtem jako tady — loď v ní najdeš sama.
        </p>
      </>
    );

  const { ja } = await nactiJa();
  // <b>Schválený kapitán vybírá svou loď</b> (VSTUP-LODI.md, *Každá další
  // regata*): nic nevyplňuje znovu, pořadatel přihlášku jen potvrdí.
  const [mojeLode, zPujcovny] = ja
    ? await Promise.all([lodeKapitana(slug, zavodSlug), lodeZPujcovny(slug, zavodSlug)])
    : [[], []];
  const chybaUPujcovny = !!chyba && zPujcovny.some((l) => !l.procNe && l.lodId === rozepsana?.lodId);
  const zpatky = `/serie/${slug}/zavody/${zavodSlug}/prihlaska`;

  return (
    <>
      {hlava}

      {/* Chyba patří k formuláři lodi, na který se po odmítnutí skočí —
          nahoře by po skoku zůstala mimo obrazovku. Bez rozepsané
          přihlášky (cookie vypršela) stojí tady. */}
      {chyba && !chybaUPujcovny && !mojeLode.some((l) => !l.procNe && l.lodId === rozepsana?.lodId) && (
        <p className="hlaska chyba" role="alert">
          {chyba}
        </p>
      )}

      {/* <b>Veřejný formulář bez účtu zmizel</b> (Filip, 5. 12. 2026).
          Byla to zadní dvířka, kterými se na regatu zahlásil kdokoliv.
          Na regatu se loď přihlašuje z účtu kapitána; loď, která přijede
          jednou a do poháru nechce, domluví s pořadatelem a ten ji
          zapíše ve správě. Slovo „host“ na obrazovce není (Filip, 9. 12. 2026). */}
      {!ja && (
        <>
          <p>
            Loď se na regatu přihlašuje z účtu kapitána. Přihlas se a vybereš svou loď — nic dalšího
            se nevyplňuje. Jedeš na lodi z půjčovny? Po přihlášení ji vybereš ze seznamu.
          </p>
          <p className="hero-odkazy">
            {prihlasovaniJde && (
              <Link className="tlacitko" href={`/prihlaseni?kam=${encodeURIComponent(zpatky)}`}>
                Přihlásit se
              </Link>
            )}
            <Link
              className="tlacitko druhotne"
              href={`/serie/${slug}/prihlaska?zavod=${encodeURIComponent(zavodSlug)}`}
            >
              Přihlásit loď do poháru
            </Link>
          </p>
        </>
      )}

      {ja && mojeLode.length === 0 && (
        <p className="prazdno">
          K tvému účtu zatím nepatří žádná loď.{" "}
          <Link href={`/serie/${slug}/prihlaska?zavod=${encodeURIComponent(zavodSlug)}`}>
            Přihlas ji do poháru
          </Link>
          ; loď, která už v poháru jela, tam napíšeš jménem a požádáš o její převzetí.
        </p>
      )}

      {mojeLode.length > 0 && (
        <>
          <h2>Tvoje lodě</h2>
          {mojeLode.map((l) =>
            l.procNe ? (
              <p key={l.lodId}>
                <b>{l.lod}</b>
                {l.cisloPlachty && ` · ${l.cisloPlachty}`} — {l.procNe}
              </p>
            ) : (
              <form key={l.lodId} id={`lod-${l.lodId}`} action={prihlasZUctuAkce} className="formular">
                <input type="hidden" name="serie" value={slug} />
                <input type="hidden" name="zavod" value={zavodSlug} />
                <input type="hidden" name="lodId" value={l.lodId} />
                <input type="hidden" name="lod" value={l.lod} />
                {chyba && rozepsana?.lodId === l.lodId && (
                  <p className="hlaska chyba" role="alert">
                    {chyba}
                  </p>
                )}
                <p style={{ margin: 0 }}>
                  <b>{l.lod}</b>
                  {l.cisloPlachty && ` · ${l.cisloPlachty}`} — v poháru, stačí přihlásit. Pořadatel
                  ji zapíše do startovní listiny.
                </p>
                {/* Počet osob na palubě (konzilium posadka-na-regatu, ZAVER
                    bod 5): bezpečnostní údaj, podle kterého se při převržení
                    počítají lidé. Předvyplněný z minula, kapitán ho jen
                    potvrdí. */}
                <label>
                  Počet osob na palubě
                  <input
                    name="pocetOsob"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={30}
                    defaultValue={
                      (rozepsana?.lodId === l.lodId ? rozepsana.pocetOsob : l.pocetOsobZMinula) ??
                      undefined
                    }
                  />
                </label>
                {/* Kormidelník (konzilium vstup kapitána, ZAVER bod 10) je
                    předvyplněný přihlášeným a v obvyklém případě se na něj
                    nesahá. Proto pod rozbalovačem: jiný kormidelník —
                    syn, kamarád, kterému majitel loď půjčil — je výjimka
                    a hlavní tok nemá zdržovat (Filip, 9. 12. 2026). Pole
                    v zavřeném rozbalovači se odešle taky. */}
                <details open={rozepsana?.lodId === l.lodId && !!rozepsana.kormidelnik && rozepsana.kormidelnik !== ja?.zobrazovane}>
                  <summary>Kormidluje někdo jiný než ty?</summary>
                  <label>
                    Kormidelník
                    <input
                      name="kormidelnik"
                      maxLength={161}
                      defaultValue={
                        rozepsana?.lodId === l.lodId
                          ? (rozepsana.kormidelnik ?? "")
                          : (ja?.zobrazovane ?? "")
                      }
                      autoComplete="name"
                    />
                  </label>
                  <p className="poznamka">
                    Kdo kormidluje, je na regatě kapitánem lodi. Ty pak smíš jet v posádce jiné.
                  </p>
                </details>
                <label>
                  Posádka
                  <input
                    name="posadka"
                    maxLength={400}
                    placeholder="Kdo pojede s tebou"
                    defaultValue={rozepsana?.lodId === l.lodId ? (rozepsana.posadka ?? "") : ""}
                  />
                </label>
                <label>
                  Poznámka pro pořadatele
                  <textarea
                    name="poznamka"
                    rows={2}
                    maxLength={1000}
                    defaultValue={rozepsana?.lodId === l.lodId ? (rozepsana.poznamka ?? "") : ""}
                  />
                </label>
                <SouhlasPravidel serie={slug} zavod={zavodSlug} />
                <button type="submit">{prihlasitNaRegatu(l.lod, zavod.nazev)}</button>
              </form>
            ),
          )}
          <p className="poznamka">
            Loď tu nemáš?{" "}
            <Link href={`/serie/${slug}/prihlaska?zavod=${encodeURIComponent(zavodSlug)}`}>
              Přihlas ji do poháru
            </Link>
            .
          </p>
        </>
      )}

      {zPujcovny.length > 0 && (
        <LodZPujcovny
          lode={zPujcovny}
          serie={slug}
          zavod={zavodSlug}
          regata={zavod.nazev}
          chyba={chybaUPujcovny ? chyba : undefined}
          rozepsana={chybaUPujcovny ? rozepsana : null}
          kormidelnik={ja?.zobrazovane}
        />
      )}

      <p className="poznamka">
        {JEN_TUHLE_REGATU} Domluv se s pořadatelem
        {zavod.poradatel ? ` (${zavod.poradatel})` : ""}, loď zapíše sám.
      </p>
    </>
  );
}

/**
 * <b>Jedu na lodi z půjčovny</b> (konzilium půjčovní lodi, bod 6 a Filipovo
 * rozhodnutí po konziliu). Loď se vybírá ze seznamu lodí se značkou, ne
 * píše: překlep by založil druhou loď a body jedné lodi rozdělil na dva
 * řádky seriálu. Přihlásí ji kdokoli s účtem a k lodi tím nic trvalého
 * nedostane.
 *
 * <b>Rozhraní reaguje samo:</b> kormidelník je rovnou na očích a povinný —
 * kdo kormidluje, je na tu regatu za loď odpovědný, a majitel (půjčovna)
 * se za něj nedosadí. U lodi s majitelem zůstává jiný kormidelník pod
 * rozbalovačem (výš), tady se neptá.
 */
function LodZPujcovny({
  lode,
  serie,
  zavod,
  regata,
  chyba,
  rozepsana,
  kormidelnik,
}: {
  lode: LodKapitana[];
  serie: string;
  zavod: string;
  regata: string;
  chyba?: string;
  rozepsana: Awaited<ReturnType<typeof nactiRozepsanou>>;
  kormidelnik?: string;
}) {
  const volne = lode.filter((l) => !l.procNe);
  return (
    <>
      <h2 id="lod-z-pujcovny">{JEDU_NA_LODI_Z_PUJCOVNY}</h2>
      {lode
        .filter((l) => l.procNe)
        .map((l) => (
          <p key={l.lodId}>
            <b>{l.lod}</b>
            {l.cisloPlachty && ` · ${l.cisloPlachty}`} — {l.procNe}
          </p>
        ))}
      {volne.length > 0 && (
        <form action={prihlasZUctuAkce} className="formular">
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="zavod" value={zavod} />
          <input type="hidden" name="kotva" value="lod-z-pujcovny" />
          {volne.map((l) => (
            <input key={l.lodId} type="hidden" name={`nazev-${l.lodId}`} value={l.lod} />
          ))}
          {chyba && (
            <p className="hlaska chyba" role="alert">
              {chyba}
            </p>
          )}
          <label>
            Loď
            <select name="lodId" required defaultValue={rozepsana?.lodId ?? (volne.length === 1 ? volne[0].lodId : "")}>
              {volne.length > 1 && (
                <option value="" disabled>
                  Vyber loď
                </option>
              )}
              {volne.map((l) => (
                <option key={l.lodId} value={l.lodId}>
                  {l.lod}
                  {l.cisloPlachty ? ` · ${l.cisloPlachty}` : ""} · {STITEK_PUJCOVNI}
                </option>
              ))}
            </select>
          </label>
          <label>
            Kormidelník
            <input
              name="kormidelnik"
              required
              maxLength={161}
              autoComplete="name"
              defaultValue={rozepsana ? (rozepsana.kormidelnik ?? "") : (kormidelnik ?? "")}
            />
            <span className="poznamka">
              Jménem i příjmením. Stojí ve výsledcích regaty a u prezence dostane QR na regatu.
              Loď zůstává půjčovně, k účtu ti nic nepřibude.
            </span>
          </label>
          <label>
            Počet osob na palubě
            <input
              name="pocetOsob"
              type="number"
              inputMode="numeric"
              min={1}
              max={30}
              defaultValue={rozepsana?.pocetOsob ?? undefined}
            />
          </label>
          <label>
            Posádka
            <input
              name="posadka"
              maxLength={400}
              placeholder="Kdo pojede s kormidelníkem"
              defaultValue={rozepsana?.posadka ?? ""}
            />
          </label>
          <label>
            Poznámka pro pořadatele
            <textarea name="poznamka" rows={2} maxLength={1000} defaultValue={rozepsana?.poznamka ?? ""} />
          </label>
          <SouhlasPravidel serie={serie} zavod={zavod} kdo="kormidelník" />
          <button type="submit">{prihlasitNaRegatu("loď z půjčovny", regata)}</button>
        </form>
      )}
    </>
  );
}

/**
 * Prohlášení, se kterým kapitán odesláním přihlášky souhlasí. Znění musí
 * sedět se `Souhlas.Zneni` v API — hlídá to `tools/kontrola-souhlasu.py`
 * v tomhle souboru.
 */
function SouhlasPravidel({ serie, zavod, kdo = "kapitán" }: { serie: string; zavod: string; kdo?: string }) {
  return (
    <div className="prohlaseni">
      {/* <b>Zaškrtávátko zmizelo 6. 12. 2026</b> (Filip, konzilium nad
          revizí webu, bod 4: *„Zrušit i zaškrtávátko"*). Souhlas dává
          odeslání přihlášky: prohlášení stojí celé nad tlačítkem a skryté
          pole ho pošle s formulářem, takže API dál ukládá čas i verzi
          znění. Věta o pravidlech stojí navíc ve vypsání (J1.2(12)). */}
      <input type="hidden" name="souhlas" value="on" />
      {/* U půjčovní lodi slovo „kapitán“ nepadne (konzilium půjčovní lodi,
          bod 9) — prohlašuje kormidelník; znění v citaci se nemění. */}
      {/* <b>Celé znění pod rozbalovač</b> (Filip, 11. 12. 2026: *„tohle
          dej pod link, škoda dávat takovou hromadu textu na stránku"*).
          Nad tlačítkem zůstává věta se třemi věcmi, kvůli kterým znění
          existuje — pravidla a vlastní nebezpečí, záznam polohy, doklady —
          aby odeslání nebylo souhlasem s ničím viditelným. */}
      <p className="poznamka">
        Odesláním přihlášky {kdo} prohlašuje, že loď jede podle pravidel na
        vlastní nebezpečí, že se zaznamenává její poloha a že posádka i loď
        mají platné doklady.
      </p>
      <details className="prohlaseni-cele">
        <summary>Celé prohlášení</summary>
      <blockquote>
          Souhlasím s tím, že budu vázán Závodními pravidly jachtingu a všemi
          dalšími pravidly, která řídí tento závod, a že se závodu účastním{" "}
          <b>na vlastní nebezpečí</b>. Beru na vědomí, že loď bude ve startovní
          listině a že se pořadatel může ozvat na uvedený kontakt.{" "}
          {/* <b>Sledování přibylo 28. 10. 2026</b> (Filip při ověřování
              fáze 2: *„souhlas závodníka se sledovanim"*). Verze 1 o něm
              nemluvila, přestože appka nahrává polohu každých pět vteřin
              — a je to text v témže zaškrtávátku, ne druhé zaškrtávátko:
              další klepnutí by nic nepřidalo. Znění drží
              `Souhlas.ZneniV2`; verze 1 zůstává v kódu, aby šlo dohledat,
              s čím souhlasil, kdo se přihlásil dřív. */}
          Beru na vědomí, že <b>poloha lodi se během závodního dne
          zaznamenává</b>, že ji vidí pořadatel a rozhodčí, a že podle
          nastavení regaty může být vidět i ostatním lodím, na webu a na
          tabuli.{" "}
          {/* <b>Podmínky účasti přibyly 18. 11. 2026</b> jako verze 3
              (kolize 2 oponentury, rozhodl Filip 29. 10.: *„Zatím nic
              takového nesbíráme, a závodník by měl v podmínkách, na které
              dává souhlas, mít, že toto splňuje a že je to jeho
              odpovědnost."*). Miloš zadal sbírat čísla VMP a technického
              průkazu; sbírat se nebudou, a proto to musí říct tenhle text —
              vypsání ty doklady žádá. Znění drží `Souhlas.ZneniV3` a
              rozchod s ním hlídá `tools/kontrola-souhlasu.py` v CI. */}
          Potvrzuji, že alespoň jeden člen posádky je držitelem platného
          Průkazu způsobilosti vůdce malého plavidla, že loď má{" "}
          <b>platný technický průkaz a platné pojištění</b>, a že za splnění
          těchto podmínek odpovídám já; pořadatel mě o jejich předložení může
          u registrace požádat.{" "}
          <Link href={`/serie/${serie}/zavody/${zavod}/vypsani`}>
            Vypsání závodu
          </Link>{" "}
          · <Link href="/osobni-udaje">co se s údaji děje</Link>.
      </blockquote>
      </details>
    </div>
  );
}
