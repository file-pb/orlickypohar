import Link from "next/link";
import { notFound } from "next/navigation";
import { nactiSerii, nactiZavod, ApiNedostupne } from "@/lib/api";
import { najdiLod, napoveda } from "@/lib/verejna-prihlaska";
import { podobneLode } from "@/lib/podobne-lode";
import { Drobecky } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import { datum } from "@/app/datum";
import { prihlasAkce, prihlasZUctuAkce } from "./akce";
import { lodeKapitana } from "@/lib/prihlaska-kapitana";

export const dynamic = "force-dynamic";

type Parametry = {
  params: Promise<{ slug: string; zavod: string }>;
  searchParams: Promise<{ lod?: string; chyba?: string; stav?: string }>;
};

export const metadata = { title: "Přihláška lodi" };

/**
 * Veřejná přihláška lodi na regatu (Filip, 17. 9. 2026).
 *
 * <b>Ve dvou krocích, protože web nemá javascript.</b> Nejdřív se vybere
 * loď z nabídky prohlížeče (`datalist` se všemi loděmi poháru), stránka se
 * znovu načte a formulář je předvyplněný tím, co se o lodi ví z minulých
 * ročníků. Loď, která v seznamu není, se prostě vypíše.
 *
 * <b>Kontakty se nikdy nepředvyplňují</b> — našeptávač je veřejný a jinak
 * by z něj šel vylovit cizí e-mail napsáním jména lodi.
 */
export default async function Prihlaska({ params, searchParams }: Parametry) {
  const { slug, zavod: zavodSlug } = await params;
  const { lod: hledana, chyba, stav } = await searchParams;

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
          S lodí tě v ní spáruje pořadatel QR kódem, až přihlášku zapíše.
          V klubovně to zabere chvilku, když budeš mít appku už v telefonu.
        </p>
      </>
    );

  // <b>Schválený kapitán vybírá svou loď</b> (VSTUP-LODI.md, *Každá další
  // regata*): nic nevyplňuje znovu, pořadatel přihlášku jen potvrdí.
  // Nepřihlášený dostane prázdný seznam a vidí jen veřejný formulář.
  const mojeLode = await lodeKapitana(slug, zavodSlug);

  const [vsechny, nalezena, rocnik] = await Promise.all([
    napoveda(slug, { vse: true }),
    hledana ? najdiLod(slug, hledana) : Promise.resolve(null),
    // Kategorie ročníku do výběru. Když se nenačtou, formulář je nenabídne
    // a API vezme první kategorii ročníku.
    nactiSerii(slug).catch(() => null),
  ]);

  const kategorie = rocnik?.kategorie.map((k) => k.nazev) ?? null;

  // <b>Nemyslíš tuhle?</b> Loď, kterou našeptávač nenašel přesně, může být
  // jen napsaná jinak — „Far Star 3" místo „FAR STAR III". Bez otázky by
  // vznikla druhá loď a body by se rozpadly mezi obě (`podobne-lode.ts`).
  const podobne = hledana && !nalezena ? podobneLode(hledana, null, vsechny) : [];

  return (
    <>
      {hlava}

      {chyba && (
        <p className="hlaska chyba" role="alert">
          {chyba}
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
              <form key={l.lodId} action={prihlasZUctuAkce} className="formular">
                <input type="hidden" name="serie" value={slug} />
                <input type="hidden" name="zavod" value={zavodSlug} />
                <input type="hidden" name="lodId" value={l.lodId} />
                <input type="hidden" name="lod" value={l.lod} />
                <p style={{ margin: 0 }}>
                  <b>{l.lod}</b>
                  {l.cisloPlachty && ` · ${l.cisloPlachty}`} — v poháru, stačí přihlásit. Pořadatel
                  přihlášku potvrdí.
                </p>
                <label>
                  Posádka
                  <input name="posadka" maxLength={400} placeholder="Kdo pojede s tebou" />
                </label>
                <label>
                  Poznámka pro pořadatele
                  <textarea name="poznamka" rows={2} maxLength={1000} />
                </label>
                <SouhlasPravidel serie={slug} zavod={zavodSlug} />
                <button type="submit">Přihlásit {l.lod}</button>
              </form>
            ),
          )}
          <h2>Jiná loď</h2>
        </>
      )}

      <form method="get" className="formular">
        <label>
          Jméno lodi
          <input
            name="lod"
            list="lode-poharu"
            required
            maxLength={120}
            defaultValue={hledana ?? ""}
            placeholder="Začni psát jméno nebo číslo plachty"
          />
          <span className="poznamka">
            Loď, která už v poháru jela, najdeš v nabídce a údaje se předvyplní. Novou prostě napiš.
          </span>
        </label>
        {/* Kormidelník, ne majitel: nabídka je veřejná a jméno majitele
            patří jen do správy (9. 10. 2026). Loď se podle plachty a typu
            pozná stejně dobře. */}
        <datalist id="lode-poharu">
          {vsechny.map((l) => (
            <option key={l.lod} value={l.lod}>
              {[l.cisloPlachty, l.typ, l.kormidelnik].filter(Boolean).join(" · ")}
            </option>
          ))}
        </datalist>
        <button type="submit">Vyplnit přihlášku</button>
      </form>

      {hledana && (
        <>
          <h2>{nalezena ? `Loď ${nalezena.lod}` : `Nová loď ${hledana}`}</h2>
          <p className="poznamka" style={{ marginTop: 0 }}>
            {nalezena
              ? nalezena.vRocniku
                // Dřív tu stálo „kategorii nemění formulář, ale správce".
                // Kategorii přihlášky nemění v aplikaci nikdo: `KategorieId`
                // se zapíše při založení (`PrihlaskySprava.cs:456`) a dál ji
                // přepíše jen import. Oprava 9. 10. 2026.
                ? "Loď v tomhle ročníku jede, takže kategorii tenhle formulář nemění — platí ta z přihlášky do ročníku."
                : `Loď jsme našli v poháru${nalezena.posledniRok ? ` (naposledy ${nalezena.posledniRok})` : ""}. Zkontroluj údaje a doplň kontakt.`
              : "Tuhle loď zatím neznáme. Vyplň, co o ní má pořadatel vědět."}
          </p>

          {podobne.length > 0 && (
            <div className="hlaska" role="status">
              <p style={{ margin: 0 }}>
                <b>Nemyslíš loď, která už v poháru jela?</b>
              </p>
              <ul style={{ margin: "0.4rem 0 0" }}>
                {podobne.map((l) => (
                  <li key={l.lod}>
                    <Link href={`?lod=${encodeURIComponent(l.lod)}`}>
                      {l.lod}
                      {l.cisloPlachty ? ` · ${l.cisloPlachty}` : ""}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="poznamka" style={{ margin: "0.4rem 0 0" }}>
                Jestli je to jiná loď, vyplň formulář níž.
              </p>
            </div>
          )}

          <Formular
            serie={slug}
            zavod={zavodSlug}
            lod={nalezena}
            jmeno={hledana}
            kategorie={kategorie}
          />
        </>
      )}
    </>
  );
}

/**
 * Vlastní přihláška. Kontakt se nikdy nepředvyplňuje; kapitán se mění
 * a jeho e-mail není veřejný údaj.
 */
function Formular({
  serie,
  zavod,
  lod,
  jmeno,
  kategorie,
}: {
  serie: string;
  zavod: string;
  lod: Awaited<ReturnType<typeof najdiLod>>;
  jmeno: string;
  kategorie: string[] | null;
}) {
  return (
    <form action={prihlasAkce} className="formular">
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      {/* Kdy se formulář otevřel: robot ho odešle hned, člověk ne. */}
      <input type="hidden" name="zobrazenoV" value={new Date().toISOString()} />
      {/* Past na roboty: pole je skryté a člověk ho nevyplní. */}
      <input
        type="text"
        name="web"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px" }}
      />

      <label>
        Jméno lodi
        <input name="lod" required maxLength={120} defaultValue={lod?.lod ?? jmeno} />
      </label>

      <label>
        Číslo plachty
        <input name="cisloPlachty" maxLength={20} defaultValue={lod?.cisloPlachty ?? ""} />
      </label>

      <label>
        Typ lodi
        <input name="typ" maxLength={80} defaultValue={lod?.typ ?? ""} placeholder="Pirát, Fireball…" />
      </label>

      {kategorie && !lod?.vRocniku && (
        <label>
          Kategorie
          <select name="kategorie" defaultValue={lod?.kategorie ?? ""}>
            {kategorie.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <span className="poznamka">
            Loď jede celý ročník v jedné kategorii — vybírá se jednou a{" "}
            <Link href="/napoveda#co-neumime">zpátky to vzít nejde</Link>.
          </span>
        </label>
      )}

      <h2>Kapitán</h2>
      <p className="poznamka" style={{ marginTop: 0 }}>
        Kdo loď řídí a s kým se pořadatel domluví. Kontakt veřejně nikde není.
        Podle téhle adresy se účet při příštím přihlášení{" "}
        <Link href="/napoveda#moje-lod">sám spáruje s lodí</Link>, takže sem
        patří adresa toho, kdo má loď spravovat — ne sdílená schránka klubu.
      </p>

      <label>
        Jméno
        <input name="jmeno" required maxLength={80} defaultValue={lod?.kormidelnik?.split(" ")[0] ?? ""} />
      </label>

      <label>
        Příjmení
        <input
          name="prijmeni"
          required
          maxLength={80}
          defaultValue={lod?.kormidelnik?.split(" ").slice(1).join(" ") ?? ""}
        />
      </label>

      <label>
        E-mail
        <input name="email" type="email" maxLength={320} placeholder="kapitan@example.cz" />
      </label>

      <label>
        Telefon
        <input name="telefon" type="tel" maxLength={40} pattern="[0-9 \+\(\)\/\-]+" placeholder="+420 777 123 456" />
        <span className="poznamka">Stačí jedno z dvojice, ať se ti pořadatel může ozvat.</span>
      </label>

      <label>
        Číslo člena ČSJ
        <input name="cisloCsj" maxLength={20} />
        <span className="poznamka">Nepovinné, pro Orlický pohár se nevyžaduje.</span>
      </label>

      <label>
        Posádka
        <input name="posadka" maxLength={400} placeholder="Kdo pojede s tebou" />
      </label>

      <label>
        Poznámka pro pořadatele
        <textarea name="poznamka" rows={3} maxLength={1000} placeholder="Přijedeme až v pátek večer…" />
      </label>

      {/* <b>Souhlas je u tohohle poháru jediná vazba závodníka na
          pravidla</b> (nález R9 oponentury rozhodčího, 28. 10. 2026). Pohár
          pořadatelsky ofiko není, takže závodníka neváže členství ani
          licence — váže ho jen tohle zaškrtnutí (ZPJ 4.1(a); J1.2(12) na
          to má jmenovitě sousloví). Do 28. 10. 2026 tu stálo jen, že loď
          smí být ve startovní listině a že se pořadatel může ozvat, tedy
          souhlas se zveřejněním a kontaktem — o pravidlech ani o vlastním
          nebezpečí ani slovo, zatímco kód o sobě tvrdil, že souhlas
          s pravidly sbírá. Znění drží `Features/Zavody/Souhlas.cs` a
          k přihlášce se ukládá i s číslem verze. */}
      <SouhlasPravidel serie={serie} zavod={zavod} />

      <button type="submit">Odeslat přihlášku</button>
      <p className="poznamka">
        Přihlášku uvidí pořadatel regaty. Ve startovní listině bude loď, až ji
        zapíše — <Link href="/napoveda#prihlasit-lod">co se s přihláškou děje</Link>.
      </p>
    </form>
  );
}

/**
 * Zaškrtávátko souhlasu. Stojí ve vlastní funkci, protože ho mají dva
 * formuláře — veřejný i přihláška z účtu kapitána — a znění musí být
 * jedno (hlídá ho `tools/kontrola-souhlasu.py` v tomhle souboru).
 */
function SouhlasPravidel({ serie, zavod }: { serie: string; zavod: string }) {
  return (
      <label style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
        <input name="souhlas" type="checkbox" required style={{ width: "auto", marginTop: "0.2rem" }} />
        <span>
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
        </span>
      </label>
  );
}
