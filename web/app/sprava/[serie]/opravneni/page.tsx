import Link from "@/app/sprava/odkaz";
import { ZaznamyUkonu } from "@/app/sprava/zaznamy-ukonu";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { NadpisRocniku, PruhRocniku } from "@/app/sprava/pruh-rocniku";
import { Vypadek } from "@/app/vypadek";
import type { ReactNode } from "react";
import { datumClanku, okamzik } from "@/app/datum";
import { I, SpriteIkon, type Ikona } from "@/app/sprava/ikony";
import { nactiKalendar } from "@/lib/kalendar";
import { dlazdiceData } from "@/lib/karta-regaty";
import { mnozne } from "@/lib/karta-rozjizdky";
import { cekajiNaRoli, mistaOpravneni, pocetLidi, type Misto, type Skupina } from "@/lib/karty-opravneni";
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
import { nactiPamet, type PametRoli } from "./pamet";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Oprávnění" };

type Zpravy = {
  chyba?: string;
  stav?: string;
  /** Právě udělená role (id řádku) — jméno a e-mail se berou ze seznamu. */
  id?: string;
  /** Místo, u kterého se hláška ukáže; prázdné = celý ročník. */
  zavod?: string;
  ucet?: string;
  /** Otevřený formulář: slug regaty, `rocnik`, nebo id čekajícího účtu. */
  pridat?: string;
  komu?: string;
};

type Parametry = {
  params: Promise<{ serie: string }>;
  searchParams: Promise<Zpravy>;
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
          Na správu oprávnění se musíš <Link href={prihlaseniZpet(`/sprava/${serie}/opravneni`)}>přihlásit</Link>.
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
          <Link href={prihlaseniZpet(`/sprava/${serie}/opravneni`)}>Přihlas se znovu</Link>.
        </p>
      </>
    );
  }

  if (stav === "nesmi" || !prehled) {
    return (
      <>
        {hlava}
        <p className="prazdno">
          Role v tomhle ročníku uděluje jeho správce.
        </p>
      </>
    );
  }

  const [pamet, kalendar] = await Promise.all([nactiPamet(serie), nactiKalendar(serie)]);
  // V adrese je jen značka: hláška API cituje e-mail a ten do ní nepatří.
  if (zpravy.chyba === "udeleni")
    zpravy.chyba =
      (pamet?.druh === "rozepsane" && pamet.chyba) || "Roli se nepodařilo udělit. Zkus to znovu.";
  const radky = new Map(kalendar.prehled?.zastavky.map((z) => [z.slug, z]));
  const { rocnik, mista, pas } = mistaOpravneni(
    prehled.opravneni,
    // Seznam míst vydává tahle obrazovka, kalendář k nim doplní jen datum a stav.
    prehled.zastavky.map((z) => ({ ...radky.get(z.slug), slug: z.slug, nazev: z.nazev })),
  );
  const lidi = pocetLidi(prehled.opravneni);
  const cekaji = prehled.ucty ? cekajiNaRoli(prehled.ucty, prehled.opravneni) : [];

  // Rozhodčí přiřazuje jen pořadatele a editora jedné regatě. Nabídka
  // i tlačítka se řídí tím, co API pustí — pravidlo samo žije v `Udeleni`.
  const roleRegaty = ROLE.filter((r) => !r.jenRocnik);
  const smiOdebrat = (r: Radek) =>
    prehled.smiNaRocnik || (Boolean(r.zavod) && roleRegaty.some((x) => x.role === r.role));

  const rozepsane = zpravy.chyba && pamet?.druh === "rozepsane" ? pamet : null;
  const formular = { prehled, rozepsane, chyba: <ChybaUdeleni zpravy={zpravy} ucty={Boolean(prehled.ucty)} /> };
  const otevreny = Boolean(zpravy.pridat || zpravy.komu);
  const zname = new Set(["", ...mista.map((m) => m.slug)]);
  // Hláška patří ke kartě, které se týká; když ta není, nahoru.
  const hlaska = <Hlaska zpravy={zpravy} prehled={prehled} odebrano={pamet?.druh === "odebrano" ? pamet : null} />;
  const uMista = (slug: string) => !otevreny && (zpravy.zavod ?? "") === slug && hlaska;

  return (
    <>
      <SpriteIkon />
      <Drobecky cesta={drobeckySpravy(serie)} />
      <PruhRocniku serie={serie} aktivni="opravneni" />
      <NadpisRocniku
        serie={serie}
        nazevRocniku={prehled.nazev}
        tab="opravneni"
        podtitulek={lidi > 0 ? mnozne(lidi, "člověk", "lidé", "lidí") : undefined}
      />
      {!otevreny && !zname.has(zpravy.zavod ?? "") && hlaska}

      {pas && <PasPoradatelu {...pas} />}

      {!prehled.smiNaRocnik && (
        <p className="poznamka">
          Jako rozhodčí přiřazuješ pořadatele a editora jednotlivým regatám.
          Role na celý ročník a rozhodčího uděluje správce.
        </p>
      )}

      <h2>Celý ročník</h2>
      <ul className="rz-seznam">
        <li id="misto-rocnik">
          {uMista("")}
          <KartaMista
            serie={serie}
            slug="rocnik"
            nazev={prehled.nazev}
            popis="role platí u všech regat"
            dlazdice={{ trida: "odjeta", nahore: "ročník", uprostred: rokZNazvu(prehled.nazev), dole: "celý" }}
            skupiny={rocnik}
            kde="na celý ročník"
            smiOdebrat={smiOdebrat}
            pridat={prehled.smiNaRocnik}
            otevreno={zpravy.pridat === "rocnik"}
          >
            <FormularRole {...formular} role={ROLE} zavod="" />
          </KartaMista>
        </li>
      </ul>

      {mista.length > 0 && (
        <>
          <h2>Jednotlivé regaty</h2>
          <ul className="rz-seznam">
            {mista.map((m) => (
              <li key={m.slug} id={`misto-${m.slug}`}>
                {uMista(m.slug)}
                <KartaMista
                  serie={serie}
                  slug={m.slug}
                  nazev={m.nazev}
                  popis={m.druh === "Akce" ? "komunitní akce" : m.poradatel}
                  dlazdice={dlazdiceRegaty(m)}
                  skupiny={m.skupiny}
                  kde={`na regatě ${m.nazev}`}
                  smiOdebrat={smiOdebrat}
                  pridat
                  otevreno={zpravy.pridat === m.slug}
                  chybi={m.chybi}
                  zRocniku={m.maPoradatele}
                  upozornit={m.upozornit}
                >
                  <FormularRole {...formular} role={roleRegaty} zavod={m.slug} />
                </KartaMista>
              </li>
            ))}
          </ul>
        </>
      )}

      {cekaji.length > 0 && (
        <>
          <h2>Čekají na roli</h2>
          <Cekajici ucty={cekaji.slice(0, CEKA_NEJVIC)} serie={serie} komu={zpravy.komu} formular={formular} />
          {cekaji.length > CEKA_NEJVIC && (
            <details
              className="oddil-regat"
              open={cekaji.slice(CEKA_NEJVIC).some((u) => u.id === zpravy.komu)}
            >
              <summary>Další ({cekaji.length - CEKA_NEJVIC})</summary>
              <Cekajici ucty={cekaji.slice(CEKA_NEJVIC)} serie={serie} komu={zpravy.komu} formular={formular} />
            </details>
          )}
        </>
      )}

      {prehled.ucty && (
        <details className="oddil-regat" id="ucty" open={zpravy.ucet === "neni"}>
          <summary>Všechny přihlášené účty ({prehled.ucty.length})</summary>
          <Ucty ucty={prehled.ucty} opravneni={prehled.opravneni} zastavky={prehled.zastavky} />
        </details>
      )}

      <details className="oddil-regat">
        <summary>Co která role smí</summary>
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
          Roli dostane jen ten, kdo se už aspoň jednou přihlásil. Posledního správce ročníku
          odebrat nejde. <Link href="/napoveda#role">Kdo co smí</Link>.
        </p>
      </details>

      <ZaznamyUkonu kde={{ serie }} />
    </>
  );
}

/** Kolik čekajících se ukáže hned. Účet má i každý závodník, kdo si přihlásil loď. */
const CEKA_NEJVIC = 5;

const rokZNazvu = (nazev: string) => nazev.match(/\d{4}/)?.[0] ?? "—";

type Dlazdice = { trida: string; nahore: string; uprostred: ReactNode; dole: string; rozsah?: boolean };

/** Zelená má pořadatele, čárkovaná ne; zrušená a odjetá bez lidí nic nechybí. */
function dlazdiceRegaty(m: Misto<Radek>): Dlazdice {
  const trida =
    m.stav === "Zruseny" ? "zrus" : m.chybi ? "plan" : m.maPoradatele ? "odjeta" : "platny";
  if (!m.datum) return { trida, nahore: "regata", uprostred: "—", dole: "" };
  const d = dlazdiceData(m.datum, m.datumKonce);
  return { trida, nahore: d.mesic, uprostred: d.den, dole: d.tyden, rozsah: d.rozsah };
}

function Hlaska({
  zpravy,
  prehled,
  odebrano,
}: {
  zpravy: Zpravy;
  prehled: Prehled;
  odebrano: PametRoli | null;
}) {
  if (zpravy.chyba)
    return (
      <p className="hlaska chyba" role="alert">
        {zpravy.chyba}
      </p>
    );

  const kde = (slug?: string | null) => {
    const nazev = slug && (prehled.zastavky.find((z) => z.slug === slug)?.nazev ?? slug);
    return nazev ? `na regatě ${nazev}` : "na celý ročník";
  };

  if (zpravy.stav === "udeleno") {
    const r = prehled.opravneni.find((o) => String(o.id) === zpravy.id);
    return (
      <p className="hlaska hotovo" role="status">
        {r ? `${r.zobrazovane} má roli ${nazevRole(r.role)} ${kde(r.zavod)}.` : "Role je udělená."}
      </p>
    );
  }
  if (zpravy.stav !== "odebrano") return null;

  return (
    <div className="hlaska hotovo" role="status">
      <p>
        {odebrano?.role && odebrano.kdo
          ? `${odebrano.kdo} už nemá roli ${nazevRole(odebrano.role)} ${kde(odebrano.zavod)}.`
          : "Role je odebraná."}
      </p>
      {/* Omyl se vrací tam, kde vznikl (bod 7). Bez e-mailu nejde:
          role se uděluje e-mailu. */}
      {odebrano?.email && odebrano.role && (
        <form action={udelAkce} className="vratit">
          <input type="hidden" name="serie" value={prehled.serie} />
          <input type="hidden" name="email" value={odebrano.email} />
          <input type="hidden" name="role" value={odebrano.role} />
          {odebrano.zavod && <input type="hidden" name="zavod" value={odebrano.zavod} />}
          <button type="submit">Vrátit roli</button>
        </form>
      )}
    </div>
  );
}

/** Chyba ve formuláři, u kterého vznikla. */
function ChybaUdeleni({ zpravy, ucty }: { zpravy: Zpravy; ucty: boolean }) {
  if (!zpravy.chyba) return null;
  return (
    <p className="hlaska chyba" role="alert">
      {zpravy.chyba}
      {/* Kvůli téhle hlášce seznam vznikl: bez něj se „komu se už dá
          roli dát" dohledávalo v databázi. */}
      {zpravy.ucet === "neni" && ucty && (
        <>
          {" "}
          Přihlášené ukazuje <a href="#ucty">seznam účtů</a>.
        </>
      )}
    </p>
  );
}

/** <b>Pás pořadatelů</b>: pořadatel je role, ne klub pod názvem regaty. */
function PasPoradatelu({ maji, celkem }: { maji: number; celkem: number }) {
  const nema = celkem - maji;
  return (
    <section className="pz-pas" aria-label="Pořadatelé regat">
      <p className="pz-pas-h">
        <b>
          Regaty · pořadatele mají {maji} z {celkem}
        </b>
      </p>
      <div className="pz-mira" aria-hidden="true">
        <i className="pz-m-ok" style={{ width: `${(100 * maji) / celkem}%` }} />
        <i className="pz-m-ty" style={{ width: `${(100 * nema) / celkem}%` }} />
      </div>
      <p className="pz-leg">
        <span className="pz-leg-ok">
          {maji} {maji >= 2 && maji <= 4 ? "mají" : "má"} pořadatele
        </span>
        {nema > 0 && (
          <span className="pz-leg-ty">
            {nema} {nema >= 2 && nema <= 4 ? "nikoho nemají" : "nikoho nemá"}
          </span>
        )}
      </p>
    </section>
  );
}

const IKONA_ROLE: Record<Role, Ikona> = {
  Spravce: "zamek",
  Rozhodci: "kladivko",
  Organizator: "ty",
  Editor: "oprava",
  Ctenar: "lupa",
};

/** Dlaždice, jméno a místo; střed a tlačítko dodá, kdo kartu skládá. */
function Obal({
  dlazdice: d,
  nazev,
  popis,
  children,
}: {
  dlazdice: Dlazdice;
  nazev: string;
  popis?: ReactNode;
  children: ReactNode;
}) {
  return (
    <article className="rz-karta kr-karta op-karta" aria-label={nazev}>
      <div className={`rz-dl rz-dl-${d.trida}${d.rozsah || d.nahore === "ročník" ? " kr-rozsah" : ""}`} aria-hidden="true">
        <span className="rz-dl-st">{d.nahore}</span>
        <span className="rz-dl-cis">{d.uprostred}</span>
        <span className="rz-dl-cas">{d.dole}</span>
      </div>
      <div className="kr-jm">
        <h3>{nazev}</h3>
        {popis && <small>{popis}</small>}
      </div>
      {children}
    </article>
  );
}

/** Karta jednoho místa: kdo je v které roli a tlačítko Přidat člověka. */
function KartaMista({
  serie,
  slug,
  nazev,
  popis,
  dlazdice,
  skupiny,
  kde,
  smiOdebrat,
  pridat,
  otevreno,
  chybi = false,
  zRocniku = false,
  upozornit = false,
  children,
}: {
  serie: string;
  slug: string;
  nazev: string;
  popis?: string | null;
  dlazdice: Dlazdice;
  skupiny: Skupina<Radek>[];
  /** „na celý ročník" / „na regatě X" — do věty následku. */
  kde: string;
  smiOdebrat: (r: Radek) => boolean;
  pridat: boolean;
  otevreno: boolean;
  chybi?: boolean;
  /** Regatu bez vlastního pořadatele vede pořadatel celého ročníku. */
  zRocniku?: boolean;
  upozornit?: boolean;
  children: ReactNode;
}) {
  const adresa = `/sprava/${encodeURIComponent(serie)}/opravneni`;
  return (
    <Obal dlazdice={dlazdice} nazev={nazev} popis={popis}>
      <ul className="op-lide">
        {skupiny.map((s) => (
          <li key={s.role} className={chybi && s.role === "Organizator" ? "chybi" : undefined}>
            <I n={IKONA_ROLE[s.role]} />
            <div>
              {s.lide.length === 0 ? (
                <b>{s.role !== "Organizator" ? "—" : chybi ? "nikdo" : zRocniku ? "z celého ročníku" : "—"}</b>
              ) : (
                s.lide.map((r) => <Clovek key={r.id} serie={serie} r={r} kde={kde} smiOdebrat={smiOdebrat(r)} />)
              )}
              <small>{nazevRole(s.role).toLowerCase()}</small>
            </div>
          </li>
        ))}
      </ul>

      <div className="rz-tah-sl">
        {upozornit && (
          <div className="rz-tah ty">
            <span className="rz-kdo">
              <I n="ty" />
            </span>
            <div>
              <b>Chybí pořadatel</b>
              <small>nemá ji kdo vést</small>
            </div>
          </div>
        )}
        {pridat &&
          (otevreno ? (
            <Link className="rz-btn sek" href={`${adresa}#misto-${slug}`}>
              Zavřít
            </Link>
          ) : (
            // Adresou, ne rozbalovačem: formulář je v stránce jednou, ne
            // u každé karty, a předvyplní se i bez javascriptu.
            <Link
              className="rz-btn sek"
              href={`${adresa}?pridat=${encodeURIComponent(slug)}#pridat`}
              aria-label={`Přidat člověka — ${nazev}`}
            >
              <I n="pridat" /> Přidat člověka
            </Link>
          ))}
      </div>

      {pridat && otevreno && children}
    </Obal>
  );
}

/** Jméno se otevře: e-mail a odebrání role s větou následku (bod 7). */
function Clovek({
  serie,
  r,
  kde,
  smiOdebrat,
}: {
  serie: string;
  r: Radek;
  kde: string;
  smiOdebrat: boolean;
}) {
  const role = nazevRole(r.role);
  if (smiOdebrat)
    return (
      <DruheKlepnuti
        trida="op-clovek"
        shrnuti={r.zobrazovane}
        popisek={`${r.zobrazovane} — ${role}, odebrat roli`}
        veta={
          <>
            {r.email && (
              <>
                {r.email}
                <br />
              </>
            )}
            {r.zobrazovane} přijde o roli {role} {kde}. Vrátit ji půjde hned z hlášky u karty.
          </>
        }
        tlacitko={`Opravdu odebrat roli ${role} – ${r.zobrazovane}`}
        akce={odeberAkce}
      >
        <input type="hidden" name="serie" value={serie} />
        <input type="hidden" name="id" value={r.id} />
        <input type="hidden" name="kdo" value={r.zobrazovane} />
        <input type="hidden" name="role" value={r.role} />
        {r.zavod && <input type="hidden" name="zavod" value={r.zavod} />}
        {r.email && <input type="hidden" name="email" value={r.email} />}
      </DruheKlepnuti>
    );
  if (!r.email) return <b>{r.zobrazovane}</b>;
  return (
    <details className="druhe-klepnuti op-clovek">
      <summary>{r.zobrazovane}</summary>
      <p className="poznamka">{r.email}</p>
    </details>
  );
}

type SpolecneFormulare = { prehled: Prehled; rozepsane: PametRoli | null; chyba: ReactNode };

/**
 * Udělení role. Na kartě místa je místo dané a píše se e-mail; u čekajícího
 * účtu je daný člověk a vybírá se místo. Po odmítnutí se vrátí vyplněný.
 */
function FormularRole({
  prehled,
  rozepsane,
  chyba,
  role,
  zavod,
  ucet,
}: SpolecneFormulare & { role: typeof ROLE; zavod?: string; ucet?: Ucet }) {
  return (
    <div className="op-formular" id="pridat">
      {chyba}
      <form className="udeleni" action={udelAkce}>
        <input type="hidden" name="serie" value={prehled.serie} />
        {zavod !== undefined && <input type="hidden" name="zavod" value={zavod} />}
        {ucet ? (
          <>
            <input type="hidden" name="email" value={ucet.email ?? ""} />
            <input type="hidden" name="komu" value={ucet.id} />
          </>
        ) : (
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
              defaultValue={rozepsane?.email}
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
        )}

        <label>
          <span>Role</span>
          <select name="role" defaultValue={rozepsane?.role ?? "Organizator"}>
            {role.map((r) => (
              <option key={r.role} value={r.role}>
                {r.nazev}
              </option>
            ))}
          </select>
        </label>

        {zavod === undefined && (
          <label>
            <span>Kde</span>
            <select name="zavod" defaultValue={rozepsane?.zavod ?? ""}>
              <option value="">Celý ročník</option>
              {prehled.zastavky.map((z) => (
                <option key={z.slug} value={z.slug}>
                  {z.nazev}
                </option>
              ))}
            </select>
          </label>
        )}

        <button type="submit" className="tlacitko">
          Udělit
        </button>
      </form>
      {!ucet && <p className="poznamka">Roli dostane jen ten, kdo se už aspoň jednou přihlásil.</p>}
    </div>
  );
}

/** Přihlásil se, ale roli v ročníku nemá. V adrese je id účtu, ne e-mail. */
function Cekajici({
  ucty,
  serie,
  komu,
  formular,
}: {
  ucty: Ucet[];
  serie: string;
  komu?: string;
  formular: SpolecneFormulare;
}) {
  const adresa = `/sprava/${encodeURIComponent(serie)}/opravneni`;
  return (
    <ul className="rz-seznam">
      {ucty.map((u) => (
        <li key={u.id} id={`ucet-${u.id}`}>
          <Obal
            dlazdice={{ trida: "nova", nahore: "účet", uprostred: <I n="ty" />, dole: "nový" }}
            nazev={u.zobrazovane}
            popis={[u.email, `přihlášen ${datumClanku(u.naposledyPrihlasenV ?? u.zalozenV)}`].filter(Boolean).join(" · ")}
          >
            <p className="op-veta">
              {u.email ? "Přihlásil se, ale roli v ročníku nemá." : "Účet nemá e-mail, roli mu odsud dát nejde."}
            </p>
            <div className="rz-tah-sl">
              {u.email &&
                (komu === u.id ? (
                  <Link className="rz-btn sek" href={`${adresa}#ucet-${u.id}`}>
                    Zavřít
                  </Link>
                ) : (
                  <Link
                    className="rz-btn sek"
                    href={`${adresa}?komu=${encodeURIComponent(u.id)}#pridat`}
                    aria-label={`Dát roli — ${u.zobrazovane}`}
                  >
                    <I n="pridat" /> Dát roli
                  </Link>
                ))}
            </div>
            {u.email && komu === u.id && <FormularRole {...formular} role={ROLE} ucet={u} />}
          </Obal>
        </li>
      ))}
    </ul>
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
    <section className="skupina-opravneni">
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
