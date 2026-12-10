import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { NadpisRocniku, PruhRocniku } from "@/app/sprava/pruh-rocniku";
import { Vypadek } from "@/app/vypadek";
import { okamzik } from "@/app/datum";
import { NAZEV_ROLE, NAZEV_ROLE_KOHO } from "@/lib/pripojeni";
import {
  PUVOD,
  nactiLod,
  nactiLode,
  type LodDetail,
  type LodSpravy,
  type RoleKLodi,
  type VazbaSpravy,
  type ZmenaRole,
} from "@/lib/lode-sprava";
import { nactiPrehled, type Ucet } from "@/lib/sprava";
import {
  odeberVazbuAkce,
  potvrdRoliAkce,
  urciKapitanaAkce,
  zmenKategoriiAkce,
  zmenRoliAkce,
} from "./akce";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Kapitáni lodí" };

/** Role, které jde vazbě nastavit. Majitele určuje vlastnictví lodi, ne tahle obrazovka. */
const ROLE_K_NASTAVENI: RoleKLodi[] = ["Kapitan", "Posadka", "Fanousek"];

type Parametry = {
  params: Promise<{ serie: string }>;
  searchParams: Promise<{ lod?: string; chyba?: string; stav?: string }>;
};

const HOTOVO: Record<string, string> = {
  kapitan: "Kapitán je určený.",
  potvrzeno: "Role je potvrzená. Párování podle e-mailu do ní už nesáhne.",
  role: "Role je změněná.",
  odebrano: "Vazba je odebraná. Párování podle e-mailu ji nevrátí.",
  kategorie: "Loď je přeřazená. Pořadí obou kategorií je přepočítané.",
};

/**
 * Kdo patří ke kterým lodím ročníku a kdo je jejich kapitán.
 *
 * <b>Kapitána určuje správce, ne připojovací kód.</b> Do 5. 10. 2026 ho
 * dostal první, kdo kód zadal — posádka má přitom jeden papír, takže
 * kapitánem se stal ten, kdo byl nejrychlejší na telefonu, a opravit to
 * nešlo ničím mimo databázi. Tahle obrazovka je ta oprava.
 *
 * Serverová a bez javascriptu jako zbytek administrace: formulář odešle
 * prohlížeč, odpověď je nová stránka.
 */
export default async function LodeRocniku({ params, searchParams }: Parametry) {
  const { serie } = await params;
  const { lod: vybranaId, chyba, stav: hotovo } = await searchParams;

  const { stav, data: lode } = await nactiLode(serie);

  const hlava = (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <h1>Kapitáni lodí</h1>
    </>
  );

  // Výpadek nesmí spolknout výsledek zápisu: když se nepovede načíst
  // seznam, ale akce něco vzkázala, musí to být vidět nad výpadkem.
  if (stav === "vypadek") {
    return (
      <>
        {hlava}
        {chyba && (
          <p className="hlaska chyba" role="alert">
            {chyba}
          </p>
        )}
        <Vypadek />
      </>
    );
  }

  if (stav === "neni") notFound();

  if (stav === "neprihlasen") {
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na lodě ročníku se musíš <Link href={prihlaseniZpet(`/sprava/${serie}/lode`)}>přihlásit</Link>.
        </p>
      </>
    );
  }

  if (stav === "odmitnut") {
    return (
      <>
        {hlava}
        <p className="prazdno">
          Přihlášení vypršelo — API tvůj token nepřijalo.{" "}
          <Link href={prihlaseniZpet(`/sprava/${serie}/lode`)}>Přihlas se znovu</Link>.
        </p>
      </>
    );
  }

  if (stav === "nesmi" || !lode) {
    return (
      <>
        {hlava}
        <p className="prazdno">
          Kapitány lodí určuje správce ročníku. <Link href="/napoveda#role">Kdo co smí</Link>.
        </p>
      </>
    );
  }

  const vybrana = vybranaId ? lode.find((l) => String(l.lodId) === vybranaId) : undefined;

  // Detail a seznam účtů jen u vybrané lodi — na seznam lodí by to byly dva
  // zbytečné dotazy. Účty vydává přehled oprávnění, protože je chrání
  // tatáž role správce ročníku a vlastní endpoint pro ně není.
  const detail: LodDetail | undefined = vybrana
    ? (await nactiLod(serie, vybrana.lodId)).data
    : undefined;
  const ucty: Ucet[] = vybrana ? ((await nactiPrehled(serie)).prehled?.ucty ?? []) : [];

  const ceka = lode.filter((l) => !l.maKapitana || l.keKontrole);

  return (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <PruhRocniku serie={serie} aktivni="lode" />
      <NadpisRocniku serie={serie} tab="lode" />

      {!(vybrana && detail) && (
        <>
          {chyba && (
            <p className="hlaska chyba" role="alert">
              {chyba}
            </p>
          )}
          {hotovo && HOTOVO[hotovo] && (
            <p className="hlaska" role="status">
              {HOTOVO[hotovo]}
            </p>
          )}
        </>
      )}

      {lode.length === 0 ? (
        <p className="prazdno">
          V ročníku zatím není žádná loď. Lodě se přihlašují samy z webu nebo u regaty v{" "}
            <Link href={`/sprava/${serie}/kalendar`}>kalendáři</Link>.
        </p>
      ) : (
        <>
          <p className="poznamka">
            Kapitána lodi určuje správce ročníku. Připojovací kód přidává
            posádku a loď bez kapitána je normální stav — čeká na určení.
            {ceka.length > 0 && (
              <>
                {" "}
                Čeká {ceka.length === 1 ? "jedna loď" : `${ceka.length} lodí`}.
              </>
            )}
          </p>

          <ul className="seznam">
            {lode.map((l) => (
              <Radek key={l.lodId} lod={l} serie={serie} vybrana={l.lodId === vybrana?.lodId} />
            ))}
          </ul>
        </>
      )}

      {/* <b>Detail má kotvu a hlášku u sebe</b> (konzilium nad navigací
          ročníku, 10. 12. 2026). Leží pod celým seznamem — u 37 lodí 3,3
          obrazovky pod místem klepnutí — a stránka se otevírala nahoře,
          takže klepnutí vypadalo, že nic neudělalo, a hláška o odmítnutí
          zůstala, kde ji nikdo neviděl. */}
      {vybrana && detail && (
        <section id={`lod-${vybrana.lodId}`} className="lod-detail">
          {chyba && (
            <p className="hlaska chyba" role="alert">
              {chyba}
            </p>
          )}
          {hotovo && HOTOVO[hotovo] && (
            <p className="hlaska" role="status">
              {HOTOVO[hotovo]}
            </p>
          )}
          <Detail serie={serie} lod={vybrana} detail={detail} ucty={ucty} />
        </section>
      )}
    </>
  );
}

/** Jedna loď v seznamu. Stav kapitánství je to první, co má být vidět. */
function Radek({
  lod,
  serie,
  vybrana,
}: {
  lod: LodSpravy;
  serie: string;
  vybrana: boolean;
}) {
  const kapitan = lod.vazby.find((v) => v.role === "Kapitan" || v.role === "Majitel");

  return (
    <li>
      <b>{lod.nazev}</b>
      {lod.cisloPlachty && <span className="detail"> {lod.cisloPlachty}</span>}{" "}
      <span className="stitek">{lod.kategorie}</span>{" "}
      {!lod.maKapitana ? (
        <span className="stitek">bez kapitána</span>
      ) : lod.keKontrole ? (
        <span className="stitek">kapitán od kódu, ke kontrole</span>
      ) : (
        <span className="detail">
          {NAZEV_ROLE[kapitan!.role]} {kapitan!.kdo}
        </span>
      )}
      {!vybrana && (
        <>
          {" · "}
          {/* Obyčejný odkaz, ne `next/link`: měkká navigace se změnou jen
              dotazu kotvu nedoskočí (změřeno 10. 12. 2026 na 390 px:
              detail na y 2 750, stránka zůstala nahoře). */}
          <a href={`/sprava/${serie}/lode?lod=${lod.lodId}#lod-${lod.lodId}`}>posádka a kapitán →</a>
        </>
      )}
    </li>
  );
}

/** Vazby jedné lodi, úkony nad nimi a historie změn. */
function Detail({
  serie,
  lod,
  detail,
  ucty,
}: {
  serie: string;
  lod: LodSpravy;
  detail: LodDetail;
  ucty: Ucet[];
}) {
  // Účty, které k lodi ještě nepatří. Kapitánem jde určit i někoho, kdo se
  // nepřipojil kódem — to je ta nouzová páka pro loď bez jediné vazby.
  const uLodi = new Set(detail.lod.vazby.map((v) => v.uzivatelId));
  const ostatni = ucty.filter((u) => !uLodi.has(u.id));

  // Kategorie, ve které loď jede. Seznam lodí nese jméno, nabídka potřebuje
  // číslo — spojí se jménem, protože v ročníku je jméno kategorie unikátní.
  const aktualni = detail.kategorie.find((k) => k.nazev === lod.kategorie);

  return (
    <>
      <h2>{lod.nazev}: kdo k lodi patří</h2>

      {detail.lod.vazby.length === 0 ? (
        <p className="prazdno">
          K lodi nepatří nikdo. Urči kapitána níž, nebo nech posádku připojit
          se kódem, který vystavíš u lodi v{" "}
          <Link href={`/sprava/${serie}/kalendar`}>přihláškách zastávky</Link>.
          Přihlášky jsou u každé regaty v kalendáři — vlastní adresu nemají.
          Jak se posádka připojuje, je v{" "}
          <Link href="/napoveda#posadka">nápovědě</Link>.
        </p>
      ) : (
        <ul className="seznam">
          {detail.lod.vazby.map((v) => (
            <Vazba key={v.id} vazba={v} serie={serie} lodId={lod.lodId} lod={lod.nazev} />
          ))}
        </ul>
      )}

      <h2>Určit kapitána</h2>
      {ostatni.length === 0 ? (
        <p className="prazdno">
          Všechny přihlášené účty už k lodi patří. Kapitána urči u konkrétního
          člověka výš.
        </p>
      ) : (
        <form action={urciKapitanaAkce} className="formular">
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="lod" value={lod.lodId} />
          <label>
            Účet, který k lodi ještě nepatří
            <select name="uzivatel" defaultValue="">
              <option value="">Vyber účet…</option>
              {ostatni.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.zobrazovane}
                  {u.email ? ` · ${u.email}` : ""}
                </option>
              ))}
            </select>
          </label>
          <button type="submit">Určit kapitánem</button>
          <p className="poznamka">
            Vazba vznikne jako určená správcem. Dosavadní kapitán spadne na
            posádku, majitel zůstane majitelem.
          </p>
        </form>
      )}

      <h2>Kategorie</h2>
      {detail.kategorie.length < 2 ? (
        <p className="prazdno">
          Ročník má jedinou kategorii ({lod.kategorie}), takže přeřazovat není
          kam. Kategorie se zakládají nahráním ročníku.
        </p>
      ) : (
        <form action={zmenKategoriiAkce} className="formular">
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="lod" value={lod.lodId} />
          <label>
            Kategorie, ve které loď jede
            <select name="kategorie" defaultValue={String(aktualni?.id ?? "")}>
              {detail.kategorie.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nazev}
                </option>
              ))}
            </select>
          </label>
          <label className="volba">
            <input type="checkbox" name="vim" value="ano" />
            Vím, že se tím přepočítají body i ostatním lodím
          </label>
          <button type="submit">Přeřadit</button>
          <p className="poznamka">
            Loď jede celý rok v jedné kategorii. <b>Přeřazení přepočítá body</b> ve staré i nové
            kategorii — změní pořadí i soupeřům.
          </p>
        </form>
      )}

      {detail.zmeny.length > 0 && (
        <>
          <h2>Historie rolí</h2>
          <ul className="seznam">
            {detail.zmeny.map((z, i) => (
              <li key={i}>
                <Zmena zmena={z} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

/** Jeden člověk u lodi i s tím, odkud se tam vzal a co s ním jde dělat. */
function Vazba({
  vazba,
  serie,
  lodId,
  lod,
}: {
  vazba: VazbaSpravy;
  serie: string;
  lodId: number;
  /** Jméno lodi pro tlačítko druhého klepnutí. */
  lod: string;
}) {
  const skryte = (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="lod" value={lodId} />
      <input type="hidden" name="vazba" value={vazba.id} />
    </>
  );

  const odpovedny = vazba.role === "Kapitan" || vazba.role === "Majitel";

  return (
    <>
      <li>
        <b>{vazba.kdo}</b>
        {vazba.email && <span className="detail"> {vazba.email}</span>}{" "}
        <span className="stitek">{NAZEV_ROLE[vazba.role]}</span>
        {vazba.keKontrole && <span className="stitek">ke kontrole</span>}
        <span className="detail">
          {" "}
          {PUVOD[vazba.puvod]}, {okamzik(vazba.vzniklaV)}
          {vazba.roleUrcenaRucne && vazba.roleUrcenaV && (
            <>
              {" · roli určil "}
              {vazba.roleUrcil ?? "správce"} {okamzik(vazba.roleUrcenaV)}
            </>
          )}
        </span>

        <span className="radkove">
          {/* Potvrzení kapitána, kterého kdysi udělal kód: role se nemění,
              mění se to, že za ni od teď stojí správce. */}
          {vazba.keKontrole && (
            <form action={potvrdRoliAkce} className="radkove">
              {skryte}
              <input type="hidden" name="role" value={vazba.role} />
              <button type="submit">Potvrdit {NAZEV_ROLE_KOHO[vazba.role]}</button>
            </form>
          )}

          {!odpovedny && (
            <form action={urciKapitanaAkce} className="radkove">
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="lod" value={lodId} />
              <input type="hidden" name="uzivatel" value={vazba.uzivatelId} />
              <button type="submit">Určit kapitánem</button>
            </form>
          )}

          <form action={zmenRoliAkce} className="radkove">
            {skryte}
            <label>
              <span className="skryte">Role {vazba.kdo}</span>
              <select name="role" defaultValue={vazba.role}>
                {ROLE_K_NASTAVENI.map((r) => (
                  <option key={r} value={r}>
                    {NAZEV_ROLE[r]}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit">Změnit roli</button>
          </form>

          {/* <b>Druhé klepnutí</b> (konzilium nad revizí webu, bod 6):
              odebranou vazbu párování podle e-mailu nevrátí
              (`KapitanstviEndpoints.OdeberVazbuAsync`), takže omyl na
              téže obrazovce jedním klepnutím nespravíš. */}
          <DruheKlepnuti
            shrnuti="Odebrat…"
            veta={`${vazba.kdo} přestane patřit k lodi a neuvidí ji v Mých lodích. Zpátky ho vrátí jen nový kód nebo nárok — e-mail už ne.`}
            tlacitko={`Opravdu odebrat ${vazba.kdo} od lodi ${lod}`}
            akce={odeberVazbuAkce}
          >
            {skryte}
          </DruheKlepnuti>
        </span>
      </li>
    </>
  );
}

/** Jedna změna v historii. Prázdná role znamená vznik nebo odebrání vazby. */
function Zmena({ zmena }: { zmena: ZmenaRole }) {
  const odkud = zmena.predchozi ? NAZEV_ROLE[zmena.predchozi] : null;
  const kam = zmena.nova ? NAZEV_ROLE[zmena.nova] : null;

  return (
    <>
      <b>{zmena.kdo}</b>{" "}
      <span className="stitek">
        {odkud && kam ? `${odkud} → ${kam}` : kam ? `nově ${kam}` : "vazba odebraná"}
      </span>
      <span className="detail">
        {" "}
        {zmena.zmenil ?? "neznámý účet"}, {okamzik(zmena.zmenenoV)}
      </span>
    </>
  );
}
