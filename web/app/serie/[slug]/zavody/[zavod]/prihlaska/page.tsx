import Link from "next/link";
import QRCode from "qrcode";
import { notFound } from "next/navigation";
import { nactiZavod, nactiSerii, ApiNedostupne } from "@/lib/api";
import { Drobecky } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import { datum } from "@/app/datum";
import { odeslatPrihlaskuAkce, pozvatClenaAkce } from "./akce";
import { nactiQr, nactiRozepsanou, type QrClena } from "./rozepsana";
import { nactiJa, type Ja } from "@/lib/ja";
import { prihlasovaniJde } from "@/lib/oidc";
import {
  lodeKapitana,
  lodeZPujcovny,
  posadkaLodi,
  type LodKapitana,
  type PosadkaLodi,
  type ShodaLodi,
} from "@/lib/prihlaska-kapitana";
import {
  DRUHY,
  druhZAdresy,
  druhZApi,
  predvyplnenyPocet,
  tlacitkoOdeslani,
  type Druh,
  type Pole,
} from "@/lib/prihlaska-formular";
import { STITEK_PUJCOVNI, TELEFON_NA_LOD, TELEFONY_NA_LOD } from "@/lib/slovnik-kapitana";

export const dynamic = "force-dynamic";

type Parametry = {
  params: Promise<{ slug: string; zavod: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
};

export const metadata = { title: "Přihláška lodi" };

/**
 * <b>Jednotná přihláška na regatu i do poháru</b> (PL1, Filip 15. 12. 2026).
 * Jeden formulář: loď, která v poháru letos ještě není, se do něj přihlásí
 * touž přihláškou a rozhodčí obojí schválí jedním úkonem. Samostatná
 * přihláška do poháru (`/serie/{r}/prihlaska`) zmizela.
 *
 * Nahoře přepínač druhu lodi (PL1-2), loď a kapitán jako hotová karta
 * s rozklepnutím (PL1-3), posádka jako připojení lidé s přepínačem jede /
 * nejede a QR pro nového člena (PL1-4, PL1-10: jen přes QR), počet osob
 * předvyplněný (PL1-6), nová loď se znakem a mezikrokem při shodě jména
 * (PL1-7) a dotaz koupil(a) / půjčil(a), když loď vede jiný (PL1-8).
 *
 * Bez javascriptu: druh a loď se vybírají odkazem (`?druh=`, `?lod=`),
 * mezikrok vrací API jako 409 a stránka ho ukáže z rozepsané přihlášky.
 *
 * Do 5. 12. 2026 tu byl i veřejný formulář bez účtu. Filip ho zrušil:
 * kdokoliv jím zahlásil cokoliv. Host na jednu regatu se domluví
 * s pořadatelem a ten ho zapíše ve správě.
 */
export default async function Prihlaska({ params, searchParams }: Parametry) {
  const { slug, zavod: zavodSlug } = await params;
  const q = await searchParams;

  let zavod, serie;
  try {
    [zavod, serie] = await Promise.all([nactiZavod(slug, zavodSlug), nactiSerii(slug)]);
  } catch (e) {
    if (e instanceof ApiNedostupne) return <Vypadek co="Přihláška" />;
    throw e;
  }
  if (!zavod || !serie) notFound();

  const zde = `/serie/${slug}/zavody/${zavodSlug}/prihlaska`;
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
      <h1>Přihláška na {zavod.nazev}</h1>
      <p className="podtitulek">
        {datum(zavod.datum)}
        {zavod.poradatel && ` · ${zavod.poradatel}`} · přihláškou jede loď i pohár {serie.rok}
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

  if (q.stav === "prijato" || q.stav === "upraveno")
    return (
      <>
        {hlava}
        <p className="hlaska hotovo" role="status">
          {q.stav === "upraveno" ? "Přihláška uložená." : "Přihláška odeslaná."}
          {q.lod && ` Loď: ${q.lod}.`} Projde ji rozhodčí. O výsledku ti přijde upozornění a mail; stav
          uvidíš <Link href={`/serie/${slug}#regata-${zavodSlug}`}>v kalendáři pod regatou</Link>.
        </p>
        {/* <b>Konec přihlášky vede do appky</b> (zadání `VSTUP-LODI.md`,
            2. 12. 2026): kapitán odešel s tím, že čeká, a appku si stahoval
            až na břehu, kde nejsou data. */}
        <h2>Mezitím si stáhni appku</h2>
        <p>
          Appka Orlického poháru ukazuje trať, pořadí a za jízdy posílá polohu lodi.{" "}
          <Link href="/appka">Stáhnout appku</Link>
        </p>
        <p className="poznamka">Přihlas se v ní stejným účtem jako tady — loď v ní najdeš sama.</p>
      </>
    );

  const { ja } = await nactiJa();
  if (!ja)
    return (
      <>
        {hlava}
        {/* <b>Veřejný formulář bez účtu zmizel</b> (Filip, 5. 12. 2026).
            Slovo „host“ na obrazovce není (Filip, 9. 12. 2026). */}
        <p>
          Loď se na regatu přihlašuje z účtu kapitána. Jedním formulářem přihlásíš i loď, která
          v poháru ještě nejela, nebo loď z půjčovny.
        </p>
        {prihlasovaniJde && (
          <p className="hero-odkazy">
            <Link className="tlacitko" href={`/prihlaseni?kam=${encodeURIComponent(zde)}`}>
              Přihlásit se k účtu
            </Link>
          </p>
        )}
      </>
    );

  const sRozepsanou = !!(q.chyba || q.mezikrok || q.qr || q.chybaQr);
  const [mojeLode, zPujcovny, rozepsana, qr] = await Promise.all([
    lodeKapitana(slug, zavodSlug),
    lodeZPujcovny(slug, zavodSlug),
    sRozepsanou ? nactiRozepsanou(slug, zavodSlug) : null,
    q.qr ? nactiQr(slug, zavodSlug) : null,
  ]);
  // „Upravit“ z kalendáře nese jen loď: druh se vezme z podané přihlášky.
  const podanaZAdresy = !q.druh && q.lod ? mojeLode.find((l) => String(l.lodId) === q.lod)?.podana : null;
  const druh = podanaZAdresy ? druhZApi(podanaZAdresy.druh) : druhZAdresy(q.druh);
  const r: Pole = rozepsana?.pole ?? {};
  const shoda = q.mezikrok ? (rozepsana?.shoda ?? null) : null;
  const kategorie = serie.kategorie.map((k) => k.nazev);

  // Lodě podle druhu: přihláška půjčené lodi patří pod „Půjčená od majitele“.
  const podleDruhu = (d: Druh) =>
    mojeLode.filter((l) =>
      l.podana ? druhZApi(l.podana.druh) === d : d === "vlastni" && !l.vedeJiny,
    );
  const podanePujcovni = podleDruhu("pujcovna");
  const lode =
    druh === "pujcovna"
      ? [...podanePujcovni, ...zPujcovny.filter((l) => !podanePujcovni.some((p) => p.lodId === l.lodId))]
      : podleDruhu(druh);
  const vybrana = vyberLod(lode, q.lod, druh);

  return (
    <>
      {hlava}
      <nav className="druh-lodi" aria-label="Druh lodi">
        {DRUHY.map((d) => (
          <Link
            key={d.druh}
            href={`${zde}?druh=${d.druh}`}
            aria-current={d.druh === druh ? "page" : undefined}
            className={d.druh === druh ? "vybrany" : undefined}
          >
            {d.text}
          </Link>
        ))}
      </nav>

      <div id="formular">
        {q.chyba && (
          <p className="hlaska chyba" role="alert">
            {q.chyba}
          </p>
        )}

        {vybrana === "vyber" ? (
          <VyberLodi lode={lode} zde={zde} druh={druh} />
        ) : vybrana === null && druh === "pujcovna" ? (
          <p className="prazdno">Žádná loď z půjčovny teď v poháru volná není. Domluv se s pořadatelem.</p>
        ) : (
          <Formular
            slug={slug}
            zavod={zavodSlug}
            druh={druh}
            lod={vybrana === "nova" ? null : vybrana}
            ja={ja}
            kategorie={kategorie}
            r={r}
            shoda={shoda}
            qr={qr}
            chybaQr={q.chybaQr}
            jinych={lode.length > 1 || (druh === "vlastni" && lode.length > 0)}
            zde={zde}
          />
        )}
      </div>
    </>
  );
}

/** Kterou loď formulář ukáže: vybranou z adresy, jedinou, novou, nebo výběr. */
function vyberLod(lode: LodKapitana[], param: string | undefined, druh: Druh): LodKapitana | "nova" | "vyber" | null {
  if (param === "nova") return druh === "pujcovna" ? "vyber" : "nova";
  const podleId = lode.find((l) => String(l.lodId) === param);
  if (podleId) return podleId;
  // Půjčená od majitele se hledá jménem: formulář s polem pro název.
  if (druh === "majitel") return "nova";
  if (lode.length === 1) return lode[0];
  if (lode.length === 0) return druh === "pujcovna" ? null : "nova";
  return "vyber";
}

/** „Se kterou lodí se hlásíš?“ — jen kdo má dvě a víc lodí. */
function VyberLodi({ lode, zde, druh }: { lode: LodKapitana[]; zde: string; druh: Druh }) {
  return (
    <>
      <h2>Se kterou lodí se hlásíš?</h2>
      <ul className="vyber-lodi">
        {lode.map((l) => (
          <li key={l.lodId}>
            <Link href={`${zde}?druh=${druh}&lod=${l.lodId}`}>
              <b>{l.lod}</b>
              {l.cisloPlachty && ` · ${l.cisloPlachty}`}
              {druh === "pujcovna" && ` · ${STITEK_PUJCOVNI}`}
              {l.podana && <span className="poznamka"> · přihlášená, upravit</span>}
            </Link>
          </li>
        ))}
        {druh === "vlastni" && (
          <li>
            <Link href={`${zde}?druh=vlastni&lod=nova`}>Jiná loď, v poháru poprvé</Link>
          </li>
        )}
      </ul>
    </>
  );
}

async function Formular({
  slug,
  zavod,
  druh,
  lod,
  ja,
  kategorie,
  r,
  shoda,
  qr,
  chybaQr,
  jinych,
  zde,
}: {
  slug: string;
  zavod: string;
  druh: Druh;
  lod: LodKapitana | null;
  ja: Ja;
  kategorie: string[];
  r: Pole;
  shoda: ShodaLodi | null;
  qr: QrClena | null;
  chybaQr?: string;
  jinych: boolean;
  zde: string;
}) {
  const s = (klic: string) => {
    const v = r[klic];
    return Array.isArray(v) ? v[0] : v;
  };
  const podana = lod?.podana ?? null;
  const uprava = !!podana;
  if (lod && lod.procNeJednotne)
    return (
      <p>
        <b>{lod.lod}</b>
        {lod.cisloPlachty && ` · ${lod.cisloPlachty}`} — {lod.procNeJednotne}
      </p>
    );

  // Posádka s přepínači jen u lodi, kterou přihlašující vede (API-4 to hlídá taky).
  const svoje = !!lod && druh === "vlastni" && !lod.vedeJiny;
  const posadka: PosadkaLodi | null = svoje ? await posadkaLodi(lod!.lodId, slug, zavod) : null;
  const zRozepsane = r.posadkaPoslana !== undefined;
  const jedouZRozepsane = new Set([r.jedou ?? []].flat());
  const jede = (klic: string, vychozi: boolean) => (zRozepsane ? jedouZRozepsane.has(klic) : vychozi);
  const zapnuti = posadka ? posadka.lide.filter((c) => c.ja || jede(c.klic, c.jede)).length : 1;
  const { pocet, puvod } = predvyplnenyPocet(zapnuti, {
    rozepsany: s("pocetOsob"),
    podany: podana?.pocetOsob,
    zMinula: lod?.pocetOsobZMinula,
  });

  const nova = !lod;
  const nazevLodi = lod?.lod ?? s("nazev") ?? "";
  const qrSvg =
    qr && lod && qr.lodId === lod.lodId
      ? await QRCode.toString(new URL(qr.pozvanka.adresa, process.env.WEB_URL ?? "https://orlickypohar.klihovka.cz").toString(), {
          type: "svg",
          margin: 1,
        })
      : null;
  const kapitani = posadka?.lide.filter((c) => !c.ja && c.klic.startsWith("u:")) ?? [];
  // Kapitán: rozepsaný, podaný, nebo z minulé regaty lodi (PL11-1) — ten
  // jen když je mezi lidmi lodi, jinak by výběr ukázal něco, co nejde poslat.
  const kapitanNavrh = s("kapitan") ?? podana?.kapitan ?? (podana ? null : lod?.kapitanZMinula) ?? "";
  const kapitanVychozi = kapitani.some((c) => c.klic === kapitanNavrh) ? kapitanNavrh : "";

  const qrBlok = (
    <>
      {chybaQr && (
        <p className="hlaska chyba" role="alert">
          {chybaQr}
        </p>
      )}
      {qrSvg && qr && (
        <div className="qr-clena">
          <h3>{TELEFON_NA_LOD}</h3>
          <p>Ať si to načte foťákem v telefonu, který poveze. Kdo appku nemá, dostane návod, kde ji vzít.</p>
          <div className="qr s-pruhem">
            {/* SVG z knihovny, kreslí se na serveru a nikam se neposílá. */}
            <div dangerouslySetInnerHTML={{ __html: qrSvg }} />
            <p className="qr-pruh">
              loď {lod!.lod}
              <br />
              kód {qr.pozvanka.kratkyKod}
              <br />
              {posadka ? "pro 1 telefon · platí 48 hodin" : "pro 1 telefon · jen na tuhle regatu"}
            </p>
          </div>
          {posadka && (
            <p className="poznamka">Po načtení ho tu uvidíš po obnovení stránky a zapneš mu jede.</p>
          )}
        </div>
      )}
    </>
  );

  return (
    <form action={odeslatPrihlaskuAkce} className="formular">
      <input type="hidden" name="serie" value={slug} />
      <input type="hidden" name="zavod" value={zavod} />
      <input type="hidden" name="druh" value={druh} />
      <input type="hidden" name="lodId" value={lod ? lod.lodId : "nova"} />
      <input type="hidden" name="nazevLodi" value={nazevLodi} />
      {uprava && <input type="hidden" name="uprava" value="1" />}
      {shoda && <input type="hidden" name="shodaLodId" value={shoda.lodId} />}

      {/* ── Loď ── */}
      <h2 className="nadpis-pole">Loď</h2>
      {lod ? (
        <div className="karta-prihlasky">
          <b>{lod.lod}</b>
          {lod.cisloPlachty && ` · ${lod.cisloPlachty}`}
          {lod.kategorie && ` · ${lod.kategorie}`}
          {druh === "pujcovna" && ` · ${STITEK_PUJCOVNI}`}
          {(podana?.poznavaciZnak ?? lod.poznavaciZnak) && (
            <div className="poznamka">Poznávací znak: {podana?.poznavaciZnak ?? lod.poznavaciZnak}</div>
          )}
          {druh === "pujcovna" && (
            <div className="poznamka">
              Přihlašuješ ji ty ({ja.zobrazovane}) a jedeš na ní. Po regatě se posádka a telefony od lodi odpojí,
              příště si ji půjčí někdo jiný.
            </div>
          )}
          {druh === "majitel" && (
            <div className="poznamka">
              Ty jsi na tuhle regatu dočasný kapitán. Rozhodčí uvidí, že loď přihlašuje někdo jiný než majitel.
            </div>
          )}
          {svoje && (
            <details open={!!(s("cisloPlachty") || s("znak")) || !lod.kategorie}>
              <summary>Změnit údaje lodi</summary>
              <label>
                Číslo plachty <span className="poznamka">(když má)</span>
                <input name="cisloPlachty" maxLength={20} defaultValue={s("cisloPlachty") ?? lod.cisloPlachty ?? ""} />
              </label>
              {lod.rocnik !== "Schvalena" ? (
                <label>
                  Kategorie
                  <VyberKategorie kategorie={kategorie} vychozi={s("kategorie") ?? lod.kategorie} />
                </label>
              ) : (
                <p className="poznamka">Kategorii lodi v poháru mění rozhodčí. Napiš mu to do poznámky.</p>
              )}
              <ZnakLodi vychozi={s("znak") ?? podana?.poznavaciZnak ?? lod.poznavaciZnak ?? ""} povinny={false} />
              {podana?.stav && Prihlasena(podana.stav) && (
                <p className="poznamka">Změna plachty nebo kategorie vrátí schválenou přihlášku rozhodčímu.</p>
              )}
            </details>
          )}
          {jinych && !uprava && (
            <div className="poznamka">
              <Link href={`${zde}?druh=${druh}${druh === "vlastni" ? "&lod=nova" : ""}`}>Jiná loď</Link>
            </div>
          )}
        </div>
      ) : (
        <div className="karta-prihlasky">
          <label>
            Název lodi
            <input name="nazev" required maxLength={120} defaultValue={s("nazev") ?? ""} autoComplete="off" />
          </label>
          {shoda && <Mezikrok shoda={shoda} druh={druh} />}
          {druh === "vlastni" && (
            <>
              <label>
                Kategorie
                <VyberKategorie kategorie={kategorie} vychozi={s("kategorie") ?? null} />
              </label>
              <label>
                Číslo plachty <span className="poznamka">(když má)</span>
                <input name="plachtaNove" maxLength={20} defaultValue={s("plachtaNove") ?? ""} />
              </label>
              <ZnakLodi vychozi={s("znak") ?? ""} povinny={!shoda} />
            </>
          )}
          {druh === "majitel" && !shoda && (
            <p className="poznamka">
              Napiš název lodi, jak jede v poháru. Majitel dostane oznámení a rozhodčí uvidí, že loď přihlašuje
              někdo jiný než majitel.
            </p>
          )}
        </div>
      )}
      {lod && shoda && <Mezikrok shoda={shoda} druh={druh} />}
      {lod && podana?.zmenaKapitana === "Koupe" && !shoda && (
        <>
          <input type="hidden" name="zmenaKapitana" value="koupe" />
          <p className="poznamka">Změna kapitána: koupě. Rozhodčí schválením přihlášky potvrdí i předání.</p>
        </>
      )}

      {/* ── Kapitán ── */}
      <h2 className="nadpis-pole">Kapitán</h2>
      <div className="karta-prihlasky">
        {ja.zobrazovane}
        {ja.email && ` · ${ja.email}`}
        {svoje && (
          <details open={kapitanVychozi !== ""}>
            <summary>Kapitán je někdo jiný</summary>
            {kapitani.length > 0 ? (
              <label>
                Kdo je na tuhle regatu kapitánem
                <select name="kapitan" defaultValue={kapitanVychozi}>
                  <option value="">{ja.zobrazovane} (já)</option>
                  {kapitani.map((c) => (
                    <option key={c.klic} value={c.klic}>
                      {c.jmeno}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="poznamka">
                Kapitánem může být jen někdo s účtem připojený k lodi. Přidej ho přes QR níž.
              </p>
            )}
            <p className="poznamka">Kdo je kapitánem, kormidluje a za loď na regatě odpovídá.</p>
          </details>
        )}
      </div>

      {/* ── Kdo jede ── */}
      <h2 className="nadpis-pole" id="posadka">
        Kdo jede
      </h2>
      {posadka ? (
        <div className="karta-prihlasky">
          <input type="hidden" name="posadkaPoslana" value="1" />
          {posadka.lide.map((c) => (
            <label key={c.klic} className="clen-posadky">
              <span className="jmeno">
                {c.jmeno}
                {c.ja && <span className="poznamka"> · kapitán</span>}
                {!c.ja && c.naposledyJel && <span className="poznamka"> · naposledy {c.naposledyJel.slice(0, 4)}</span>}
                {!c.ja && c.maTelefon && <span className="poznamka"> · telefon</span>}
              </span>
              {c.ja ? (
                <>
                  <span className="jede-text">jede</span>
                  <input type="checkbox" className="prepinac-jede" checked disabled aria-label={`${c.jmeno} jede`} />
                </>
              ) : (
                <>
                  <input
                    type="checkbox"
                    name="jedou"
                    value={c.klic}
                    className="prepinac-jede"
                    defaultChecked={jede(c.klic, c.jede)}
                    aria-label={`${c.jmeno} jede`}
                  />
                </>
              )}
            </label>
          ))}
          {posadka.parovatJde ? (
            <button type="submit" formAction={pozvatClenaAkce} formNoValidate className="druhotne qr-tlacitko">
              Přidat člena: ukaž mu QR
            </button>
          ) : (
            <p className="poznamka">
              Telefony se k lodi připojí, až ji rozhodčí do poháru schválí. Do té doby stačí počet osob na palubě.
            </p>
          )}
          {qrBlok}
        </div>
      ) : (
        <>
          <p className="poznamka">
            {nova
              ? "Posádku přidáš přes QR, až rozhodčí loď do poháru schválí. Teď stačí počet osob na palubě."
              : "Posádku na lodi, kterou nevedeš, zapisuje její kapitán. Stačí počet osob na palubě."}
          </p>
          {/* NA8-4 (Filip 15. 12. 2026: „Ano, i půjčená“): telefony posádky
              půjčené lodi dostanou QR jen na tuhle regatu, po schválení. */}
          {lod && podana?.stav && Prihlasena(podana.stav) && (
            <button type="submit" formAction={pozvatClenaAkce} formNoValidate className="druhotne qr-tlacitko">
              {TELEFONY_NA_LOD}: ukaž QR
            </button>
          )}
          {qrBlok}
        </>
      )}

      <label>
        Počet osob na palubě
        <input name="pocetOsob" type="number" inputMode="numeric" min={1} max={30} required defaultValue={pocet} />
        {posadka && (
          <span className="poznamka">
            {puvod === "prepinace"
              ? "Spočítané z přepínačů. Přepiš, když jede i někdo bez appky."
              : puvod === "zMinula"
                ? "Tolik vás jelo minule. Přepiš, když je to dnes jinak."
                : "Počítej i toho, kdo jede bez appky."}
          </span>
        )}
      </label>
      {posadka && puvod === "prepinace" && <input type="hidden" name="pocetPuvodni" value={pocet} />}

      <label>
        Poznámka pro pořadatele <span className="poznamka">(nepovinná)</span>
        <textarea name="poznamka" rows={2} maxLength={1000} defaultValue={s("poznamka") ?? podana?.poznamka ?? ""} />
      </label>

      <SouhlasPravidel serie={slug} zavod={zavod} kdo={druh === "pujcovna" ? "kormidelník" : "kapitán"} />
      <button type="submit">{tlacitkoOdeslani(nazevLodi, uprava)}</button>
      <p className="poznamka">
        Projde ji rozhodčí. O výsledku ti přijde upozornění a mail; stav uvidíš v kalendáři pod regatou.
      </p>
    </form>
  );
}

const Prihlasena = (stav: string) => stav === "Prihlasena" || stav === "Potvrzena";

function VyberKategorie({ kategorie, vychozi }: { kategorie: string[]; vychozi: string | null | undefined }) {
  return (
    <select name="kategorie" required defaultValue={vychozi ?? ""}>
      <option value="" disabled>
        Vyber kategorii
      </option>
      {kategorie.map((k) => (
        <option key={k} value={k}>
          {k}
        </option>
      ))}
    </select>
  );
}

function ZnakLodi({ vychozi, povinny }: { vychozi: string; povinny: boolean }) {
  return (
    <label>
      Poznávací znak
      <input
        name="znak"
        required={povinny}
        maxLength={60}
        placeholder="třeba: červený trup, modrý pruh na plachtě"
        defaultValue={vychozi}
      />
      <span className="poznamka">Podle znaku vás pozná rozhodčí v cíli; číslo plachty má jen asi pětina lodí.</span>
    </label>
  );
}

/**
 * <b>Mezikrok</b> (PL1-7, PL1-8): jméno nové lodi sedí s lodí v poháru,
 * nebo loď vede jiný kapitán. Odpověď je tlačítko téhož formuláře.
 */
function Mezikrok({ shoda, druh }: { shoda: ShodaLodi; druh: Druh }) {
  const lod = `${shoda.lod}${shoda.cisloPlachty ? ` · ${shoda.cisloPlachty}` : ""}`;
  if (shoda.vedeJiny && druh === "vlastni")
    return (
      <div className="mezikrok" role="alert">
        <input type="hidden" name="odpoved" value="ona" />
        <p>
          Kapitánem {shoda.lod} je v poháru <b>{shoda.kapitan}</b>. Proč ji přihlašuješ ty?
        </p>
        <label className="volba">
          <input type="radio" name="zmenaKapitana" value="koupe" required /> Loď jsem koupil(a)
        </label>
        <label className="volba">
          <input type="radio" name="zmenaKapitana" value="pujceni" /> Půjčil(a) jsem si ji od majitele
        </label>
        <p className="poznamka">
          Body zůstávají lodi. Rozhodčí uvidí „změna kapitána: koupě“ a schválením přihlášky potvrdí i předání.
        </p>
        {shoda.lodId > 0 && (
          <button type="submit" name="odpoved" value="jina" formNoValidate className="druhotne">
            Ne, je to jiná loď
          </button>
        )}
      </div>
    );
  if (shoda.vedeJiny)
    return (
      <div className="mezikrok" role="alert">
        <input type="hidden" name="odpoved" value="ona" />
        <p>
          <b>{lod}</b> vede v poháru {shoda.kapitan}. Odesláním ji přihlásíš na tuhle regatu jako loď půjčenou od majitele.
        </p>
      </div>
    );
  return (
    <div className="mezikrok" role="alert">
      <p>
        Není to <b>{lod}</b>, která pohár jela?
      </p>
      <p className="hero-odkazy">
        <button type="submit" name="odpoved" value="ona" formNoValidate className="druhotne">
          Ano, je to ona
        </button>
        {druh === "vlastni" && (
          <button type="submit" name="odpoved" value="jina" className="druhotne">
            Ne, jiná loď
          </button>
        )}
      </p>
    </div>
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
