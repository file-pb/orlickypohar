import Link from "next/link";
import { notFound } from "next/navigation";
import { nactiSerii, ApiNedostupne } from "@/lib/api";
import { nactiJa } from "@/lib/ja";
import { lodeKObnove } from "@/lib/registrace-lodi";
import { prihlasovaniJde } from "@/lib/oidc";
import { Drobecky } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";

export const dynamic = "force-dynamic";
export const metadata = { title: "Registrace lodi do poháru" };

type Parametry = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
};

/**
 * <b>Registrace lodi do ročníku</b> — dveře „přímo do poháru" z
 * `VSTUP-LODI.md`: kapitán se zaregistruje sám, třeba na lednovou výzvu,
 * a loď je v poháru dřív, než začne první regata. Jeden formulář: o sobě,
 * přístup, o lodi. Odesláním vznikne účet a přihláška, která čeká na
 * schválení rozhodčím.
 *
 * Přihlášený vyplňuje jen sebe a loď — účet už má.
 *
 * <b>Jen nová loď.</b> Loď, která už v poháru jela, se tu nezakládá; tu
 * kapitánovi převede rozhodčí (API to odmítne s vysvětlením).
 */
export default async function Registrace({ params, searchParams }: Parametry) {
  const { slug } = await params;
  const q = await searchParams;

  let rocnik;
  try {
    rocnik = await nactiSerii(slug);
  } catch (e) {
    if (e instanceof ApiNedostupne) return <Vypadek co="Registrace" />;
    throw e;
  }
  if (!rocnik) notFound();

  const { ja } = await nactiJa();

  const hlava = (
    <>
      <Drobecky
        cesta={[
          { text: "Domů", kam: "/" },
          { text: rocnik.nazev, kam: `/serie/${slug}` },
          { text: "Registrace lodi" },
        ]}
      />
      <h1>Registrace lodi do poháru</h1>
      <p className="podtitulek">{rocnik.nazev}</p>
    </>
  );

  if (q.hotovo === "prevzeti") {
    return (
      <>
        {hlava}
        <p className="hlaska" role="status">
          Žádost o převzetí lodi {q.lod} odešla. Rozhodčí ji předá na tvůj účet, jakmile si ji
          projde.
        </p>
        <p>
          Loď je přihlášená do ročníku a čeká na schválení. Výsledky z minulých let zůstávají u lodi
          — převzetím nic nezmizí. Jestli ti přišel e-mail s odkazem k potvrzení adresy, otevři ho:
          rozhodčí pak ví, že účet je opravdu tvůj.
        </p>
        <p className="hero-odkazy">
          <Link className="tlacitko" href="/appka">
            Stáhnout appku
          </Link>
          <Link className="tlacitko druhotne" href="/moje-lode">
            Moje lodě
          </Link>
        </p>
      </>
    );
  }

  if (q.hotovo) {
    return (
      <>
        {hlava}
        <p className="hlaska" role="status">
          Čekáš na schválení. Loď je přihlášená do ročníku a rozhodčí ji schválí, jakmile si ji
          projde.
        </p>
        <p>
          Jestli ti přišel e-mail s odkazem k potvrzení adresy, otevři ho — rozhodčí pak ví, že účet
          je opravdu tvůj. Do schválení se loď ve výsledcích neukazuje.
        </p>
        <p>Na regatách se poloha lodi posílá z appky. Stáhni si ji a přihlas se stejným účtem.</p>
        <p className="hero-odkazy">
          <Link className="tlacitko" href="/appka">
            Stáhnout appku
          </Link>
          <Link className="tlacitko druhotne" href="/moje-lode">
            Moje lodě
          </Link>
        </p>
      </>
    );
  }

  if (!prihlasovaniJde) {
    return (
      <>
        {hlava}
        <p className="prazdno">
          Registrace teď nejde, přihlašování není nastavené. Loď na regatu přihlásíš u konkrétní
          regaty v <Link href={`/serie/${slug}`}>kalendáři ročníku</Link>.
        </p>
      </>
    );
  }

  const kategorie = rocnik.kategorie.map((k) => k.nazev);
  // Lodě z minulých let, které tu ještě nejsou: přihlásí se klepnutím
  // s loňskou kategorií a čekají na schválení (ObnovaPrihlasky.cs).
  const kObnove = ja ? await lodeKObnove(slug) : [];
  // Lodě, které se zadané podobají (`odeslat`). Formulář se pak odešle
  // jen s potvrzením, že jde o jinou loď.
  const podobne = q.podobne ? q.podobne.split("\n").filter(Boolean) : [];

  return (
    <>
      {hlava}
      {q.chyba && (
        <p className="hlaska chyba" role="alert">
          {q.chyba}
        </p>
      )}
      {podobne.length > 0 && (
        <div className="hlaska" role="status">
          <p style={{ margin: 0 }}>
            <b>Nemyslíš loď, která už v poháru jela?</b>
          </p>
          <ul style={{ margin: "0.4rem 0 0" }}>
            {podobne.map((l) => (
              <li key={l}>
                {l}{" "}
                {/* Tlačítko patří k formuláři níž (atribut form), aby s ním
                    odešlo jméno, kontakt i kategorie. Bez kontroly polí:
                    potvrzení „jiná loď" tu nedává smysl, zbytek hlídá server. */}
                <button
                  type="submit"
                  form="registrace-lodi"
                  name="prevzit"
                  value={l}
                  formNoValidate
                  className="tlacitko druhotne"
                >
                  Je moje, požádat o převzetí
                </button>
              </li>
            ))}
          </ul>
          <p className="poznamka" style={{ margin: "0.4rem 0 0" }}>
            Jestli je to tvoje loď, nezakládej ji znovu — požádej o převzetí a rozhodčí ji předá na
            tvůj účet, i s body z minulých let. Jestli je to jiná loď, potvrď to dole ve formuláři a
            odešli ho znovu.
          </p>
        </div>
      )}
      {kObnove.length > 0 && (
        <>
          <h2>Tvoje lodě z minulých let</h2>
          <p className="poznamka">
            Přihlásíš je jedním klepnutím. Přihláška počká, až ji rozhodčí schválí a kategorii
            potvrdí, nebo změní.
          </p>
          {kObnove.map((l) => (
            <form
              key={l.lodId}
              action={`/serie/${slug}/registrace/obnova`}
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
              <button type="submit">Přihlásit {l.lod} do ročníku</button>
            </form>
          ))}
          <h2>Nová loď</h2>
        </>
      )}
      <p>
        Loď se do poháru registruje jednou za ročník. Přihlášku schvaluje rozhodčí — do té doby čeká
        a ve výsledcích není.{" "}
        {ja ? (
          <>Registruješ ji jako {ja.zobrazovane}.</>
        ) : (
          <>
            Už máš účet? <Link href={`/prihlaseni?kam=/serie/${slug}/registrace`}>Přihlas se</Link>{" "}
            a vyplníš jen loď.
          </>
        )}
      </p>

      <form
        id="registrace-lodi"
        action={`/serie/${slug}/registrace/odeslat`}
        method="post"
        className="formular registrace-lodi"
      >
        {q.podobne && <input type="hidden" name="podobne" value={q.podobne} />}
        <h2>O tobě</h2>
        <label>
          Jméno
          <input
            name="jmeno"
            required
            maxLength={80}
            autoComplete="given-name"
            defaultValue={q.jmeno}
          />
        </label>
        <label>
          Příjmení
          <input
            name="prijmeni"
            required
            maxLength={80}
            autoComplete="family-name"
            defaultValue={q.prijmeni}
          />
        </label>
        <label>
          Telefon (nepovinný, pro rozhodčího)
          <input
            name="telefon"
            type="tel"
            maxLength={30}
            autoComplete="tel"
            defaultValue={q.telefon}
          />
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
                defaultValue={q.email}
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
              />
            </label>
            <p className="poznamka">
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

        <h2>Loď</h2>
        <label>
          Název lodi
          <input name="lod" required maxLength={120} defaultValue={q.lod} />
        </label>
        <label>
          Číslo plachty (nepovinné)
          <input name="cisloPlachty" maxLength={20} defaultValue={q.cisloPlachty} />
        </label>
        <label>
          Typ lodi (nepovinný)
          <input name="typ" maxLength={80} defaultValue={q.typ} />
        </label>
        <label>
          Kategorie
          <select name="kategorie" required defaultValue={q.kategorie ?? ""}>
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
        <p className="poznamka">
          Loď jede celý ročník v jedné kategorii. Navrhni ji, rozhodčí ji při schválení potvrdí.
        </p>

        {podobne.length > 0 && (
          <label style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
            <input
              type="checkbox"
              name="jinaLod"
              value="1"
              required
              style={{ width: "auto", marginTop: "0.2rem" }}
            />
            <span>Moje loď je jiná než {podobne.join(", ")}.</span>
          </label>
        )}

        <button type="submit">
          {ja ? "Zaregistrovat loď" : "Založit účet a zaregistrovat loď"}
        </button>
      </form>
      <p className="poznamka">
        Loď už v poháru jela? Napiš její název, jak ho znáš — formulář ji nabídne k převzetí
        a rozhodčí ji předá na tvůj účet.
      </p>
    </>
  );
}
