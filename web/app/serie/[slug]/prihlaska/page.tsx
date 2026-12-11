import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { nahled, regat } from "@/lib/nahled";
import { nactiSerii, ApiNedostupne } from "@/lib/api";
import { nactiJa } from "@/lib/ja";
import { mujPohar } from "@/lib/pripojeni";
import {
  COOKIE_FORMULAR,
  jmenoZUctu,
  lodeKObnove,
  nactiRozepsanou,
  rocnikSkoncil,
} from "@/lib/registrace-lodi";
import { prihlasovaniJde } from "@/lib/oidc";
import {
  JEDU_NA_LODI_Z_PUJCOVNY,
  MOJE_LOD,
  NAZEV_PUJCOVNY,
  VETA_KATEGORIE,
  VETA_NIC_NEMUSIS,
  VETA_VYSLEDKY,
  Z_PUJCOVNY,
  prihlaskaDoPoharu,
  prihlasitLodDoPoharu,
} from "@/lib/slovnik-kapitana";
import { Drobecky } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";

export const dynamic = "force-dynamic";

type Parametry = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
};

export async function generateMetadata({ params }: Parametry) {
  const { slug } = await params;
  try {
    const r = await nactiSerii(slug);
    if (!r) return { title: "Přihláška do poháru" };
    // Titulek je totéž znění jako tlačítko a výzva (ZAVER bod 3, G10).
    const pocet = r.zavody.filter((z) => z.stav !== "Zruseny").length;
    return nahled(
      prihlasitLodDoPoharu(r.rok),
      `Orlický pohár ${r.rok}: ${regat(pocet)} na Orlické přehradě. Přihlášku lodi posoudí rozhodčí, startovné se platí až u zápisu na regatě.`,
    );
  } catch {
    return { title: "Přihláška do poháru" };
  }
}

/**
 * <b>Přihláška lodi do poháru</b> — dveře „přímo do poháru“ z
 * `VSTUP-LODI.md`, uspořádané podle konzilia vstup kapitána (5. 12. 2026,
 * ZAVER bod 2):
 *
 * - <b>loď nahoře</b>, o tobě dole; přihlášený jméno nevyplňuje;
 * - při podobné lodi <b>samostatná obrazovka</b> jen s rozhodnutím, pole
 *   čekají v httpOnly cookie, hesla se píšou až potom;
 * - loď, která už čeká, se ukáže, místo aby člověk narazil na „už v evidenci“;
 * - příchod z regaty (`?zavod=`) se nese a konec ji nabídne;
 * - <b>do pošty</b> se o e-mailu nemluví (ZAVER bod 13).
 *
 * Dřív `/serie/{slug}/registrace`; stará adresa přesměrovává sem.
 */
export default async function Prihlaska({ params, searchParams }: Parametry) {
  const { slug } = await params;
  const q = await searchParams;

  let rocnik;
  try {
    rocnik = await nactiSerii(slug);
  } catch (e) {
    if (e instanceof ApiNedostupne) return <Vypadek co="Přihláška do poháru" />;
    throw e;
  }
  if (!rocnik) notFound();

  const { ja } = await nactiJa();
  const r = nactiRozepsanou((await cookies()).get(COOKIE_FORMULAR)?.value, slug);
  const zavodSlug = q.zavod ?? r?.zavod;
  const regata = zavodSlug ? rocnik.zavody.find((z) => z.slug === zavodSlug) : undefined;

  const hlava = (
    <>
      <Drobecky
        cesta={[
          { text: "Domů", kam: "/" },
          { text: rocnik.nazev, kam: `/serie/${slug}` },
          { text: "Přihláška do poháru" },
        ]}
      />
      <h1>Přihláška do poháru {rocnik.rok}</h1>
    </>
  );

  // <b>Loď z půjčovny</b> (konzilium půjčovní lodi, Filipovo rozhodnutí):
  // majitelem je půjčovna a k účtu nic nepřibude, takže Moje lodě ji
  // neukážou. Slib je jen ten, který platí.
  if (q.hotovo === "pujcovna") {
    return (
      <>
        {hlava}
        <p className="hlaska" role="status">
          {q.lod ?? "Loď"} čeká na rozhodčího. {VETA_NIC_NEMUSIS}
        </p>
        <p>
          Majitelem lodi je půjčovna, k tvému účtu proto nic nepřibude a v Mých lodích ji
          neuvidíš. Až ji rozhodčí přijme, přihlásí ji na regatu kdokoli z posádky: v přihlášce
          regaty v nabídce „{JEDU_NA_LODI_Z_PUJCOVNY}“.
        </p>
        {q.ucet === "novy" && (
          <p>
            Na tvůj e-mail přišel odkaz k potvrzení. Klepni na něj — rozhodčí pak u přihlášky
            vidí, že účet je opravdu tvůj. Nevidíš ho? Mrkni do spamu.
          </p>
        )}
        {regata && (
          <p>
            <Link href={`/serie/${slug}/zavody/${regata.slug}/prihlaska`}>{regata.nazev}</Link>
          </p>
        )}
      </>
    );
  }

  if (q.hotovo) {
    const prevzeti = q.hotovo === "prevzeti";
    return (
      <>
        {hlava}
        <p className="hlaska" role="status">
          {prevzeti
            ? `Žádost o převzetí lodi ${q.lod} odešla. Předání lodi i ${prihlaskaDoPoharu(rocnik.rok)} posoudí rozhodčí.`
            : `${q.lod ?? "Loď"} čeká na rozhodčího. ${VETA_NIC_NEMUSIS}`}
        </p>
        <p>
          {prevzeti && <>{VETA_VYSLEDKY} </>}
          Rozhodčí ti může zavolat, než přihlášku posoudí. Do té doby loď ve výsledcích není. Kde
          přihláška je, uvidíš v Mých lodích.
        </p>
        {/* `ucet=novy` přidává jen dokončení registrace nového kapitána:
            jen tomu poskytovatel poslal kód k potvrzení e-mailu. */}
        {q.ucet === "novy" && (
          <p>
            Na tvůj e-mail přišel odkaz k potvrzení. Klepni na něj — rozhodčí pak u přihlášky
            vidí, že účet je opravdu tvůj. Nevidíš ho? Mrkni do spamu.
          </p>
        )}
        {regata && (
          <p>
            Až rozhodčí loď přijme, přihlásíš ji na{" "}
            <Link href={`/serie/${slug}/zavody/${regata.slug}/prihlaska`}>{regata.nazev}</Link>.
          </p>
        )}
        <p className="hero-odkazy">
          <Link className="tlacitko" href="/moje-lode">
            Moje lodě
          </Link>
          <Link className="tlacitko druhotne" href="/appka">
            Stáhnout appku
          </Link>
        </p>
      </>
    );
  }

  if (rocnikSkoncil(rocnik.zavody)) {
    return (
      <>
        {hlava}
        <p className="prazdno">
          Pohár {rocnik.rok} skončil. Přihlášky do poháru {rocnik.rok + 1} se otevřou, až bude nový
          rok vypsaný — výzva pak bude na úvodní stránce.
        </p>
      </>
    );
  }

  if (!prihlasovaniJde) {
    return (
      <>
        {hlava}
        <p className="prazdno">
          Přihláška teď nejde, přihlašování není nastavené. Loď na regatu přihlásíš u konkrétní
          regaty v <Link href={`/serie/${slug}`}>kalendáři</Link>.
        </p>
      </>
    );
  }

  // <b>Mezikrok: je to tvoje loď?</b> Jen rozhodnutí, nic dalšího.
  if (q.krok === "shoda") {
    const podobne = r?.podobne ?? [];
    if (!r || podobne.length === 0)
      return (
        <>
          {hlava}
          <p className="hlaska" role="status">
            {ja ? "Účet máš, loď vyplň znovu." : "Formulář vypršel, vyplň ho prosím znovu."}
          </p>
          <p>
            <Link className="tlacitko" href={`/serie/${slug}/prihlaska`}>
              Vyplnit znovu
            </Link>
          </p>
        </>
      );
    // Půjčovní loď se nepřebírá (ZAVER bod 5): je-li to ona, vybere se
    // u regaty ze seznamu, jinak by překlep rozdělil body na dva řádky.
    if (r.lod.pujcovna)
      return (
        <>
          {hlava}
          <h2>Je to tahle loď?</h2>
          <p>
            V poháru už jela loď s podobným jménem jako <b>{r.lod.lod}</b>:{" "}
            {podobne.map((l, i) => (
              <span key={l}>
                {i > 0 && ", "}
                <b>{l}</b>
              </span>
            ))}
            . Jestli je to ona, nezakládej ji znovu. Na regatu ji vybereš v přihlášce regaty
            v nabídce „{JEDU_NA_LODI_Z_PUJCOVNY}“.
          </p>
          <form action={`/serie/${slug}/prihlaska/odeslat`} method="post" className="formular">
            <input type="hidden" name="akce" value="rozhodnuti" />
            <input type="hidden" name="rozhodnuti" value="jina" />
            <button type="submit" className="druhotne">
              Loď je jiná
            </button>
          </form>
        </>
      );
    return (
      <>
        {hlava}
        <h2>Je to tvoje loď?</h2>
        <p>
          V poháru už jela loď s podobným jménem jako <b>{r.lod.lod}</b>. Jestli je to tvoje,
          nezakládej ji znovu — rozhodčí ti ji předá. {VETA_VYSLEDKY}
        </p>
        {podobne.map((l) => (
          <form
            key={l}
            action={`/serie/${slug}/prihlaska/odeslat`}
            method="post"
            className="formular"
          >
            <input type="hidden" name="akce" value="rozhodnuti" />
            <input type="hidden" name="rozhodnuti" value={l} />
            <p style={{ margin: 0 }}>
              <b>{l}</b>
            </p>
            <button type="submit">Je moje, požádat o převzetí</button>
          </form>
        ))}
        <form action={`/serie/${slug}/prihlaska/odeslat`} method="post" className="formular">
          <input type="hidden" name="akce" value="rozhodnuti" />
          <input type="hidden" name="rozhodnuti" value="jina" />
          <button type="submit" className="druhotne">
            Moje loď je jiná
          </button>
        </form>
      </>
    );
  }

  const kategorie = rocnik.kategorie.map((k) => k.nazev);
  // Lodě z minulých let, které tu ještě nejsou: přihlásí se klepnutím
  // s loňskou kategorií (ObnovaPrihlasky.cs).
  const kObnove = ja ? await lodeKObnove(slug) : [];
  // Lodě, které už v tomhle roce čekají — ať se člověk nevrací a nenaráží
  // na „už v evidenci“.
  const pohar = ja ? (await mujPohar()).data : undefined;
  const cekajici =
    pohar?.rocnik?.slug === slug
      ? pohar.lode.filter((l) => l.stav === "Ceka" || l.stav === "KDoplneni").map((l) => l.nazev)
      : [];
  const zUctu = ja ? jmenoZUctu(ja.zobrazovane) : null;
  const v = r?.lod;

  return (
    <>
      {/* Lišty partnerů a počasí tu nejsou (konzilium vstup návštěvníka,
          ZAVER bod 9): formulář je dlouhý a pás zakrýval odeslání. */}
      <span className="formular-bez-list" hidden />
      {hlava}
      {/* Co přihláška znamená (ZAVER G11; pravdu potvrdil 5-jachting). */}
      <p className="poznamka">
        Přihláškou do poháru nic neplatíš. Startovné se platí na každé regatě u zápisu. Nemusíš
        jet všechny regaty; vynechaná se počítá jako neúčast. Licenci svazu nepotřebuješ, jede
        se podle závodních pravidel a na vlastní nebezpečí.
      </p>
      {!ja && (
        <p className="poznamka">
          Už máš účet?{" "}
          <Link href={`/prihlaseni?kam=${encodeURIComponent(`/serie/${slug}/prihlaska`)}`}>
            Přihlas se
          </Link>{" "}
          a loď přihlásíš ze svého účtu.
        </p>
      )}
      {q.chyba && (
        <p className="hlaska chyba" role="alert">
          {q.chyba}
        </p>
      )}
      {q.krok === "ucet" && !q.chyba && (
        <div className="hlaska" role="alert">
          <p style={{ margin: 0 }}>
            Na tenhle e-mail už u poháru účet je — možná jsi přihlášku začal dřív. Přihlas se
            svým heslem, vyplněná loď počká půl hodiny. Heslo nepamatuješ? Nové si nastavíš na
            přihlašovací stránce.
          </p>
          {/* Loď už leží v cookie formuláře — přihlášení ji vrátí sem. */}
          <Link
            className="tlacitko"
            href={`/prihlaseni?kam=${encodeURIComponent(`/serie/${slug}/prihlaska`)}`}
          >
            Přihlásit se
          </Link>
        </div>
      )}
      {q.krok === "heslo" && !q.chyba && (
        <p className="hlaska" role="status">
          Zbývá založit účet: vyplň heslo a odešli.
        </p>
      )}
      {cekajici.length > 0 && (
        <p className="hlaska" role="status">
          {cekajici.join(", ")} už {cekajici.length > 1 ? "čekají" : "čeká"} na rozhodčího →{" "}
          <Link href="/moje-lode">Moje lodě</Link>
        </p>
      )}
      {kObnove.length > 0 && (
        <>
          <h2>Tvoje lodě z minulých let</h2>
          <p className="poznamka">
            Přihlásíš je jedním klepnutím. Kategorii rozhodčí potvrdí, nebo změní.
          </p>
          {kObnove.map((l) => (
            <form
              key={l.lodId}
              action={`/serie/${slug}/prihlaska/obnova`}
              method="post"
              className="formular"
            >
              <input type="hidden" name="lodId" value={l.lodId} />
              <input type="hidden" name="lod" value={l.lod} />
              <p style={{ margin: 0 }}>
                <b>{l.lod}</b>
                {l.cisloPlachty && ` · ${l.cisloPlachty}`}
                {l.naposledyRok && ` · naposledy ${l.naposledyRok}`}
              </p>
              <label>
                Kategorie
                <select name="kategorie" required defaultValue={l.kategorie ?? ""}>
                  <option value="" disabled>
                    Vyber kategorii
                  </option>
                  {kategorie.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit">{prihlasitLodDoPoharu(rocnik.rok, l.lod)}</button>
            </form>
          ))}
          <h2>Nová loď</h2>
        </>
      )}

      <form
        id="prihlaska-lodi"
        action={`/serie/${slug}/prihlaska/odeslat`}
        method="post"
        className="formular registrace-lodi"
      >
        {zavodSlug && <input type="hidden" name="zavod" value={zavodSlug} />}
        {/* Past na skripty: člověk pole nevidí, čtečka ho přeskočí. */}
        <label className="past" aria-hidden="true">
          Web
          <input name="web" tabIndex={-1} autoComplete="off" />
        </label>

        <h2>Loď</h2>
        {/* <b>Moje loď / z půjčovny</b> (konzilium půjčovní lodi, Filipovo
            rozhodnutí): kdo loď přihlašuje poprvé, zvolí, čí je. U půjčovny
            jedno pole s názvem firmy — majitelem bude půjčovna, přihlašující
            nic trvalého nedostane. Pole půjčovny se ukáže jen u volby
            „z půjčovny“ (CSS `:has`, bez javascriptu). */}
        <fieldset className="volba-vlastnika">
          <legend>Čí je loď?</legend>
          <label className="volba">
            <input type="radio" name="vlastnik" value="moje" defaultChecked={v?.pujcovna == null} />
            {MOJE_LOD}
          </label>
          <label className="volba">
            <input type="radio" name="vlastnik" value="pujcovna" defaultChecked={v?.pujcovna != null} />
            {Z_PUJCOVNY}
          </label>
        </fieldset>
        <label className="jen-pujcovna">
          {NAZEV_PUJCOVNY}
          <input name="pujcovna" maxLength={80} defaultValue={v?.pujcovna ?? undefined} />
          <span className="poznamka">
            Majitelem lodi bude půjčovna. K tvému účtu nic nepřibude; na každou regatu loď
            přihlásí posádka, která ji zrovna jede.
          </span>
        </label>
        <p className="poznamka jen-moje" style={{ margin: 0 }}>
          Koupil jsi loď, která už pohár jela? Napiš její jméno, poznáme ji.
        </p>
        <label>
          Název lodi
          <input name="lod" required maxLength={120} defaultValue={v?.lod} />
        </label>
        <label>
          Číslo plachty (nepovinné)
          <input name="cisloPlachty" maxLength={20} defaultValue={v?.cisloPlachty ?? undefined} />
        </label>
        <label>
          Typ lodi (nepovinný)
          <input name="typ" maxLength={80} defaultValue={v?.typ ?? undefined} />
        </label>
        <label>
          Kategorie
          <select name="kategorie" required defaultValue={v?.kategorie ?? ""}>
            <option value="" disabled>
              Vyber kategorii
            </option>
            {kategorie.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <p className="poznamka" style={{ margin: 0 }}>
          Loď jede celý rok v jedné kategorii. {VETA_KATEGORIE}
        </p>

        <h2>O tobě</h2>
        {ja && <p style={{ margin: 0 }}>Přihlašuješ ji jako {ja.zobrazovane}.</p>}
        {!zUctu && (
          <>
            <label>
              Jméno
              <input
                name="jmeno"
                required
                maxLength={80}
                autoComplete="given-name"
                defaultValue={v?.jmeno}
              />
            </label>
            <label>
              Příjmení
              <input
                name="prijmeni"
                required
                maxLength={80}
                autoComplete="family-name"
                defaultValue={v?.prijmeni}
              />
            </label>
          </>
        )}
        <label>
          Telefon (nepovinný)
          <input
            name="telefon"
            type="tel"
            maxLength={30}
            autoComplete="tel"
            defaultValue={v?.telefon ?? undefined}
          />
          <span className="poznamka">Rozhodčí ti může zavolat, než přihlášku posoudí.</span>
        </label>

        {!ja && (
          <>
            <label>
              E-mail
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                defaultValue={r?.email}
              />
            </label>
            <label>
              Heslo
              <input
                name="heslo"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                autoFocus={q.krok === "heslo"}
              />
            </label>
            <p className="poznamka" style={{ margin: 0 }}>
              Aspoň 8 znaků, velké i malé písmeno, číslice a zvláštní znak.
            </p>
            <label>
              Heslo znovu
              <input
                name="heslo2"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </label>
          </>
        )}

        {/* V nápisu je úkon, účet je věta pod ním (konzilium vstup
            návštěvníka, jedno znění všude: ZAVER bod 3). */}
        <button type="submit" name="akce" value="odeslat">
          {prihlasitLodDoPoharu(rocnik.rok)}
        </button>
        {!ja && (
          <p className="poznamka" style={{ margin: 0 }}>
            S přihláškou ti vznikne účet, se kterým loď uvidíš v Mých lodích.
          </p>
        )}
        {!ja && (
          <p className="poznamka" style={{ margin: 0 }}>
            Už máš účet?{" "}
            <button type="submit" name="akce" value="prihlasit" formNoValidate className="odkaz">
              Přihlas se
            </button>{" "}
            — vyplněná loď počká.
          </p>
        )}
      </form>
    </>
  );
}
