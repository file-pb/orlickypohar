import Link from "@/app/sprava/odkaz";
import { ZaznamyUkonu } from "@/app/sprava/zaznamy-ukonu";
import { Drobecky, drobeckyWebu } from "@/app/drobecky";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { NadpisWebu, PruhWebu } from "@/app/sprava/pruh-webu";
import { Vypadek } from "@/app/vypadek";
import { ROLE_WEBU, nactiPrehledWebu, type Radek } from "@/lib/sprava";
import { odeberZWebuAkce, udelNaWebuAkce } from "./akce";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

export const dynamic = "force-dynamic";
export const metadata = { title: "Oprávnění na celý web — správa" };

type Parametry = {
  searchParams: Promise<{ chyba?: string; stav?: string; email?: string; kdo?: string; role?: string }>;
};

const nazev = (role: string) => ROLE_WEBU.find((r) => r.role === role)?.nazev ?? role;

/**
 * Oprávnění po lidech, ne po záznamech. API vydává řádek za každou udělenou
 * roli, takže kdo má editora i správce, stál v tabulce dvakrát — jednou se
 * jménem a jednou s týmž jménem, a nic neříkalo, že je to jeden člověk.
 *
 * Pořadí je to, ve kterém řádky přišly z API; první výskyt člověka určuje,
 * kde v tabulce stojí.
 */
function poLidech(radky: Radek[]) {
  const lide = new Map<string, { zobrazovane: string; email: string | null; role: Radek[] }>();
  for (const r of radky) {
    const clovek = lide.get(r.uzivatelId);
    if (clovek) clovek.role.push(r);
    else lide.set(r.uzivatelId, { zobrazovane: r.zobrazovane, email: r.email, role: [r] });
  }
  return [...lide.entries()];
}

/**
 * Role na celém webu (od 22. 9. 2026). Menší bratr obrazovky oprávnění
 * ročníku: bez regat a jen dvě role, editor a správce webu. Serverová
 * a bez javascriptu jako zbytek správy.
 */
export default async function OpravneniWebu({ searchParams }: Parametry) {
  const zpravy = await searchParams;
  const { stav, prehled } = await nactiPrehledWebu();

  const hlava = (
    <>
      <Drobecky cesta={drobeckyWebu("Web", [{ text: "Oprávnění" }])} />
      <h1>Oprávnění na celý web</h1>
    </>
  );

  if (stav === "vypadek") return <Vypadek />;
  if (stav === "neprihlasen" || stav === "odmitnut")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Musíš se <Link href={prihlaseniZpet("/sprava/opravneni-webu")}>přihlásit</Link>.
        </p>
      </>
    );
  if (stav !== "ok" || !prehled)
    return (
      <>
        {hlava}
        <p className="prazdno">Role na celém webu uděluje jen správce webu.</p>
      </>
    );

  return (
    <>
      <Drobecky cesta={drobeckyWebu("Web", [{ text: "Oprávnění" }])} />
      <PruhWebu aktivni="opravneni-webu" />
      <NadpisWebu tab="opravneni-webu" />
      <p className="poznamka">
        Editor webu píše obecné články mimo ročník. Správce webu smí všechno ve všech
        ročnících. Role v jednom ročníku se udělují v tom ročníku.
      </p>
      {/* Úklid účtů (konzilium vstup návštěvníka, ZAVER bod 8). Zatím
          jen počet: mazat u poskytovatele chce servisní účet s právem
          mazat uživatele. Až to číslo poroste, přijde přestavba pořadí
          „loď dřív než účet". */}
      <p className="poznamka">
        {prehled.uctyBezLodi === 0
          ? "Žádný účet starší týdne není bez lodi."
          : `Účtů starších týdne bez lodi a bez role: ${prehled.uctyBezLodi}.`}
      </p>

      {zpravy.chyba && (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}
      {zpravy.stav === "udeleno" && (
        <p className="hlaska hotovo" role="status">
          Role udělena ({zpravy.email}).
        </p>
      )}
      {zpravy.stav === "odebrano" && (
        <div className="hlaska hotovo" role="status">
          <p>
            {zpravy.role ? `Role ${nazev(zpravy.role)} odebrána` : "Role odebrána"}
            {zpravy.kdo ? ` (${zpravy.kdo})` : ""}.
          </p>
          {/* Omyl se vrací tam, kde vznikl — jedním klepnutím, bez
              vyplňování e-mailu znovu (bod 7). */}
          {zpravy.email && zpravy.role && (
            <form action={udelNaWebuAkce} className="vratit">
              <input type="hidden" name="email" value={zpravy.email} />
              <input type="hidden" name="role" value={zpravy.role} />
              <button type="submit">Vrátit roli</button>
            </form>
          )}
        </div>
      )}

      <h2>Udělit roli</h2>
      <form action={udelNaWebuAkce} className="formular">
        <label>
          E-mail
          <input name="email" type="email" required list="ucty-webu" />
          <datalist id="ucty-webu">
            {prehled.ucty.map((u) => u.email && <option key={u.id} value={u.email} label={u.zobrazovane} />)}
          </datalist>
          <span className="poznamka">Účet vzniká až prvním přihlášením, rolí se pozvat nedá.</span>
        </label>
        <label>
          Role
          <select name="role" defaultValue="Editor">
            {ROLE_WEBU.map((r) => (
              <option key={r.role} value={r.role} title={r.popis}>
                {r.nazev}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Udělit roli</button>
      </form>

      <h2>Kdo má roli na celém webu</h2>
      {prehled.opravneni.length === 0 ? (
        <p className="prazdno">Zatím nikdo.</p>
      ) : (
        <div className="tabulka-obal">
          <table>
            <thead>
              <tr>
                <th className="lod">Kdo</th>
                <th style={{ textAlign: "left" }}>Role</th>
              </tr>
            </thead>
            <tbody>
              {poLidech(prehled.opravneni).map(([uzivatelId, clovek]) => (
                <tr key={uzivatelId}>
                  <td className="lod">
                    {clovek.zobrazovane}
                    {clovek.email && <div className="majitel">{clovek.email}</div>}
                  </td>
                  {/* <b>Klepnutí na roli rozbalí potvrzení</b> (konzilium nad
                      revizí webu, bod 7; Filip 5. 12. 2026 — přepisuje bod 15
                      z 12. 11.). Štítek měl 35 px a 6 px od sousedního, takže
                      se odebíralo omylem, a odebrání nenechává stopu.

                      Po řádku za člověka zůstává: u dvou rolí musí být vidět,
                      kterou se odebírá, a každá má vlastní rozbalovač. */}
                  <td>
                    <div className="role-stitky">
                      {clovek.role.map((o) => (
                        <DruheKlepnuti
                          key={o.id}
                          trida="role-stitek"
                          popisek={`Odebrat roli ${nazev(o.role)} — ${clovek.zobrazovane}`}
                          shrnuti={
                            <span className="stitek stitek-role">
                              {nazev(o.role)} <span aria-hidden="true">×</span>
                            </span>
                          }
                          veta={`${clovek.zobrazovane} přijde o roli ${nazev(o.role)} na celém webu. Vrátit ji půjde hned z hlášky nahoře.`}
                          tlacitko={`Opravdu odebrat roli ${nazev(o.role)} – ${clovek.zobrazovane}`}
                          akce={odeberZWebuAkce}
                        >
                          <input type="hidden" name="id" value={o.id} />
                          <input type="hidden" name="kdo" value={clovek.zobrazovane} />
                          <input type="hidden" name="role" value={o.role} />
                          {clovek.email && <input type="hidden" name="email" value={clovek.email} />}
                        </DruheKlepnuti>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {prehled.opravneni.length > 0 && (
        /* Znění od 4-jazyk, upravené na druhé klepnutí (bod 7). */
        <p className="poznamka">Klepnutím na roli se nabídne její odebrání.</p>
      )}

      <ZaznamyUkonu kde="web" />
    </>
  );
}
