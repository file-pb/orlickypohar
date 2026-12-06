import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { NadpisRocniku, PruhRocniku } from "@/app/sprava/pruh-rocniku";
import { Vypadek } from "@/app/vypadek";
import { okamzik } from "@/app/datum";
import {
  ROLE,
  nactiPrehled,
  nazevRole,
  type Prehled,
  type Radek,
  type Role,
  type Ucet,
  type ZastavkaVolba,
} from "@/lib/sprava";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { udelAkce, odeberAkce } from "./akce";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Oprávnění" };

type Parametry = {
  params: Promise<{ serie: string }>;
  searchParams: Promise<{
    chyba?: string;
    stav?: string;
    email?: string;
    role?: Role;
    zavod?: string;
    kdo?: string;
    ucet?: string;
  }>;
};

/**
 * Kdo co smí v ročníku — a v kterém jeho místě.
 *
 * <b>Rozsah je celý ročník, nebo jedna regata.</b> Proto se oprávnění
 * nevypisují jedním seznamem: pořadatel Radavské regaty a správce celého
 * poháru jsou dvě různé věci a v jednom sloupci by splynuly.
 *
 * Celé je to serverové a bez javascriptu — formulář odešle prohlížeč,
 * odpověď je nová stránka. Administrace se používá zřídka a z telefonu na
 * břehu; hydratovat kvůli dvěma polím celou obrazovku nemá co vrátit.
 */
export default async function Opravneni({ params, searchParams }: Parametry) {
  const { serie } = await params;
  const zpravy = await searchParams;

  const { stav, prehled } = await nactiPrehled(serie);

  // Výpadek nesmí spolknout výsledek zápisu. Když se nepovede načíst
  // seznam, ale akce něco vzkázala — třeba že účet na ten e-mail
  // neexistuje — musí to být vidět nad výpadkem, ne místo něj.
  if (stav === "vypadek") {
    return (
      <>
        {zpravy.chyba && (
          <p className="hlaska chyba" role="alert">
            {zpravy.chyba}
          </p>
        )}
        <Vypadek />
      </>
    );
  }
  if (stav === "neni") notFound();

  const hlava = (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <h1>Oprávnění</h1>
    </>
  );

  // Nepřihlášenému a tomu, kdo nemá práva, se stránka nesmí ukázat prázdná:
  // z prázdné tabulky se nepozná, jestli tam nic není, nebo se to jen
  // neukazuje.
  if (stav === "neprihlasen") {
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na správu oprávnění se musíš <Link href="/prihlaseni">přihlásit</Link>.
        </p>
      </>
    );
  }

  // Sezení existuje, ale token neprošel. Kdyby se tohle vypisovalo stejně
  // jako „přihlas se", vypadalo by vypršené přihlášení jako žádné.
  if (stav === "odmitnut") {
    return (
      <>
        {hlava}
        <p className="prazdno">
          Přihlášení vypršelo — API tvůj token nepřijalo.{" "}
          <Link href="/prihlaseni">Přihlas se znovu</Link>.
        </p>
      </>
    );
  }

  if (stav === "nesmi" || !prehled) {
    return (
      <>
        {hlava}
        <p className="prazdno">
          Role v tomhle ročníku uděluje jeho správce; pořadatele a editora
          regaty i rozhodčí. Práva ti může dát současný správce.
        </p>
      </>
    );
  }

  const zprava = hotovo(zpravy, prehled);
  const naRocnik = prehled.opravneni.filter((o) => !o.zavod);
  const naZastavku = (slug: string) => prehled.opravneni.filter((o) => o.zavod === slug);

  // Rozhodčí přiřazuje jen pořadatele a editora jedné regatě. Nabídka
  // i tlačítka se řídí tím, co API pustí — pravidlo samo žije v `Udeleni`.
  const role = prehled.smiNaRocnik ? ROLE : ROLE.filter((r) => !r.jenRocnik);
  const smiOdebrat = (r: Radek) =>
    prehled.smiNaRocnik || (Boolean(r.zavod) && role.some((x) => x.role === r.role));

  return (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <PruhRocniku serie={serie} aktivni="opravneni" />
      <NadpisRocniku serie={serie} nazevRocniku={prehled.nazev} tab="opravneni" />

      {zpravy.chyba ? (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
          {/* Kvůli téhle hlášce seznam vznikl: bez něj se „komu se už dá
              roli dát" dohledávalo v databázi. */}
          {zpravy.ucet === "neni" && prehled.ucty && (
            <>
              {" "}
              Kdo se už přihlásil, ukazuje <a href="#ucty">seznam účtů</a>.
            </>
          )}
        </p>
      ) : (
        zprava && (
          <div className="hlaska hotovo" role="status">
            <p>{zprava}</p>
            {/* Omyl se vrací tam, kde vznikl (bod 7). Bez e-mailu nejde:
                role se uděluje e-mailu. */}
            {zpravy.stav === "odebrano" && zpravy.email && zpravy.role && (
              <form action={udelAkce} className="vratit">
                <input type="hidden" name="serie" value={prehled.serie} />
                <input type="hidden" name="email" value={zpravy.email} />
                <input type="hidden" name="role" value={zpravy.role} />
                {zpravy.zavod && <input type="hidden" name="zavod" value={zpravy.zavod} />}
                <button type="submit">Vrátit roli</button>
              </form>
            )}
          </div>
        )
      )}

      <form className="udeleni" action={udelAkce}>
        <input type="hidden" name="serie" value={prehled.serie} />

        <label>
          <span>E-mail</span>
          {/* Podle e-mailu, ne podle identifikátoru — ten člověk nikde
              nevidí. Účet ale vzniká až prvním přihlášením, o čemž je
              poznámka pod formulářem. */}
          <input
            type="email"
            name="email"
            required
            placeholder="jan@priklad.cz"
            list={prehled.ucty ? "ucty-emaily" : undefined}
          />
          {/* Našeptávání bez javascriptu: prohlížeč nabídne e-maily účtů,
              kterým roli dát jde. Psát se dá i cokoliv jiného. */}
          {prehled.ucty && (
            <datalist id="ucty-emaily">
              {prehled.ucty.map(
                (u) => u.email && <option key={u.id} value={u.email} label={u.zobrazovane} />,
              )}
            </datalist>
          )}
        </label>

        <label>
          <span>Role</span>
          <select name="role" defaultValue="Organizator">
            {role.map((r) => (
              <option key={r.role} value={r.role}>
                {r.nazev}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Kde</span>
          <select name="zavod" defaultValue="" required={!prehled.smiNaRocnik}>
            {prehled.smiNaRocnik ? (
              <option value="">Celý ročník</option>
            ) : (
              <option value="" disabled>
                Vyber regatu
              </option>
            )}
            {prehled.zastavky.map((z) => (
              <option key={z.slug} value={z.slug}>
                {z.nazev}
              </option>
            ))}
          </select>
        </label>

        <button type="submit" className="tlacitko">
          Udělit
        </button>
      </form>

      {!prehled.smiNaRocnik && (
        <p className="poznamka">
          Jako rozhodčí přiřazuješ pořadatele a editora jednotlivým regatám.
          Role na celý ročník a rozhodčího uděluje správce.
        </p>
      )}

      <dl className="pravidla role-napoveda">
        {ROLE.map((r) => (
          <div key={r.role}>
            <dt>{r.nazev}</dt>
            <dd>
              {r.popis}
              {r.jenRocnik && <span className="poznamka"> Jen na celý ročník.</span>}
            </dd>
          </div>
        ))}
      </dl>

      <p className="poznamka">
        Roli lze dát jen tomu, kdo se už aspoň jednou přihlásil — účet vzniká
        přihlášením, pozvat člověka rolí nejde: pošli mu odkaz na web, ať se
        přihlásí, a pak mu roli udělíš. Posledního správce ročníku odebrat
        nelze. Co která role smí, je v{" "}
        <Link href="/napoveda#role">nápovědě</Link>.
        {prehled.ucty && (
          <>
            {" "}
            Kdo se už přihlásil, ukazuje <a href="#ucty">seznam účtů</a>.
          </>
        )}
      </p>

      <Skupina nadpis="Celý ročník" radky={naRocnik} serie={prehled.serie} smiOdebrat={smiOdebrat} />

      {prehled.zastavky.map((z) => (
        <Skupina
          key={z.slug}
          nadpis={z.nazev}
          radky={naZastavku(z.slug)}
          serie={prehled.serie}
          smiOdebrat={smiOdebrat}
          skryjPrazdnou
        />
      ))}

      {prehled.ucty && (
        <Ucty ucty={prehled.ucty} opravneni={prehled.opravneni} zastavky={prehled.zastavky} />
      )}
    </>
  );
}

/**
 * Věta o tom, co se právě povedlo — složená tady, protože jména regat
 * a rolí zná stránka, kdežto akce jen jejich slugy.
 */
function hotovo(
  z: { stav?: string; email?: string; role?: Role; zavod?: string; kdo?: string },
  prehled: Prehled,
) {
  const kde = z.zavod
    ? prehled.zastavky.find((x) => x.slug === z.zavod)?.nazev ?? z.zavod
    : null;

  if (z.stav === "odebrano")
    return z.role
      ? `${z.kdo} už nemá roli ${nazevRole(z.role)} ${kde ? `na regatě ${kde}` : "na celý ročník"}.`
      : `Oprávnění ${z.kdo} odebráno.`;
  if (z.stav !== "udeleno" || !z.email || !z.role) return null;

  return kde
    ? `${z.email} má roli ${nazevRole(z.role)} na regatě ${kde}.`
    : `${z.email} má roli ${nazevRole(z.role)} na celý ročník.`;
}

/**
 * Jedno místo se svými lidmi. Prázdná regata se schová, prázdný ročník ne:
 * ročník bez jediného oprávnění je stav, který se má vidět, kdežto devět
 * prázdných regat je jen devět prázdných tabulek.
 */
function Skupina({
  nadpis,
  radky,
  serie,
  smiOdebrat,
  skryjPrazdnou,
}: {
  nadpis: string;
  radky: Radek[];
  serie: string;
  smiOdebrat: (r: Radek) => boolean;
  skryjPrazdnou?: boolean;
}) {
  if (radky.length === 0 && skryjPrazdnou) return null;

  return (
    <section className="skupina-opravneni">
      <h2>{nadpis}</h2>

      {radky.length === 0 ? (
        <p className="prazdno">Zatím tu nemá roli nikdo.</p>
      ) : (
        <div className="tabulka-obal">
          <table>
            <thead>
              <tr>
                <th className="lod">Kdo</th>
                <th className="vlevo">Role</th>
              </tr>
            </thead>
            <tbody>
              {radky.map((r) => (
                <tr key={r.id}>
                  <td className="lod">
                    {r.zobrazovane}
                    {r.email && <div className="majitel">{r.email}</div>}
                  </td>
                  {/* Odebrání pod jménem role, ne ve vlastním sloupci: rozbalená
                      věta potřebuje šířku a třetí sloupec ji na telefonu
                      nemá (375 px, ořízlo se to). */}
                  <td className="vlevo">
                    {nazevRole(r.role)}
                    {/* Druhé klepnutí (bod 7, Filip 5. 12. 2026): odebrání
                        nenechává stopu, takže omyl nikdo nedohledá — proto
                        věta s předmětem a „Vrátit roli" v hlášce. */}
                    {smiOdebrat(r) && (
                      <DruheKlepnuti
                        shrnuti="Odebrat…"
                        veta={`${r.zobrazovane} přijde o roli ${nazevRole(r.role)} ${
                          r.zavod ? `na regatě ${nadpis}` : "na celý ročník"
                        }. Vrátit ji půjde hned z hlášky nahoře.`}
                        tlacitko={`Opravdu odebrat roli ${nazevRole(r.role)} – ${r.zobrazovane}`}
                        akce={odeberAkce}
                      >
                        <input type="hidden" name="serie" value={serie} />
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="kdo" value={r.zobrazovane} />
                        <input type="hidden" name="role" value={r.role} />
                        {r.zavod && <input type="hidden" name="zavod" value={r.zavod} />}
                        {r.email && <input type="hidden" name="email" value={r.email} />}
                      </DruheKlepnuti>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/**
 * Kdo se už přihlásil — tedy komu jde roli dát — a kdy naposledy.
 *
 * Vzniklo 15. 9. 2026: role udělená e-mailu, na který se ještě nikdo
 * nepřihlásil, skončila chybou, a proč, šlo zjistit jen v databázi.
 *
 * <b>Role jsou jen z tohoto ročníku.</b> API role z jiných ročníků nevydává;
 * stránka je páruje s oprávněními o kus výš. „Bez role" je tu vidět
 * schválně — je to přesně ten člověk, který se přihlásil a čeká.
 */
function Ucty({
  ucty,
  opravneni,
  zastavky,
}: {
  ucty: Ucet[];
  opravneni: Radek[];
  zastavky: ZastavkaVolba[];
}) {
  const kde = (slug?: string | null) =>
    slug ? (zastavky.find((z) => z.slug === slug)?.nazev ?? slug) : "celý ročník";

  return (
    <section className="skupina-opravneni" id="ucty">
      <h2>Přihlášené účty</h2>
      <p className="poznamka">
        Roli jde dát jen účtu z tohoto seznamu. Naposledy přihlášení jsou nahoře.
      </p>

      {ucty.length === 0 ? (
        <p className="prazdno">Zatím se nepřihlásil nikdo.</p>
      ) : (
        <div className="tabulka-obal">
          <table>
            <thead>
              <tr>
                <th className="lod">Kdo</th>
                <th className="vlevo">Naposledy přihlášen</th>
                <th className="vlevo">Role v ročníku</th>
              </tr>
            </thead>
            <tbody>
              {ucty.map((u) => {
                const role = opravneni.filter((o) => o.uzivatelId === u.id);
                return (
                  <tr key={u.id}>
                    <td className="lod">
                      {u.zobrazovane}
                      {u.email && <div className="majitel">{u.email}</div>}
                    </td>
                    <td className="vlevo">{okamzik(u.naposledyPrihlasenV ?? u.zalozenV)}</td>
                    <td className="vlevo">
                      {role.length === 0 ? (
                        <span className="majitel">bez role</span>
                      ) : (
                        role.map((r) => (
                          <div key={r.id}>
                            {nazevRole(r.role)} <span className="majitel">· {kde(r.zavod)}</span>
                          </div>
                        ))
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
