import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiNedostupne, nactiPoradi, type PoradiKategorie, type Zastavka } from "@/lib/api";
import { Vypadek } from "@/app/vypadek";
import { Boky } from "@/app/boky";
import { NadpisSerie, PruhSerie } from "@/app/serie/[slug]/pruh-serie";
import { NadpisTridy, TabyTrid, vyberTridu } from "@/app/tridy";
import { body } from "@/app/body";
import { lodeSeShodou, poKolika, vetyShody, vydano } from "@/lib/hlavicka-poradi";
import { radekOpravy, VETA_PORADI } from "@/lib/uznani-pruh";
import { nactiDetailyLodi } from "@/lib/detail-lodi-nacti";
import { OdkazDetailLodi } from "@/app/odkaz-detail-lodi";
import { kormidelnikRegaty, pujcovna } from "@/lib/slovnik-kapitana";

// Stránky stojí na databázi, ne na obsahu známém v době buildu. Bez tohohle
// by je Next předrenderoval při sestavení — a build by pak vyžadoval běžící
// API, což je závislost, kterou nikdo nechce.
export const dynamic = "force-dynamic";

type Parametry = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ trida?: string }>;
};

// Viz stránka ročníku: titulek nesmí shodit vykreslení.
export async function generateMetadata({ params }: Parametry) {
  const { slug } = await params;
  try {
    const poradi = await nactiPoradi(slug);
    return { title: poradi ? `Průběžné pořadí — ${poradi.nazev}` : "Průběžné pořadí" };
  } catch {
    return { title: "Průběžné pořadí" };
  }
}

export default async function Poradi({ params, searchParams }: Parametry) {
  const { slug } = await params;
  const { trida } = await searchParams;
  let poradi;
  try {
    poradi = await nactiPoradi(slug);
  } catch (e) {
    if (e instanceof ApiNedostupne) return <Vypadek co="Pořadí" />;
    throw e;
  }
  if (!poradi) notFound();
  // Detail lodi jen rozhodčímu a správci ročníku (NA9-2).
  const detaily = await nactiDetailyLodi(slug);

  const nic = poradi.kategorie.every((k) => k.lode.length === 0);
  // Taby jen pro třídy, které v pořadí něco mají — prázdný tab je slepá ulička.
  const tridy = poradi.kategorie.filter((k) => k.lode.length > 0);
  const aktivni = vyberTridu(tridy.map((k) => k.kategorie), trida);
  // Proti které regatě se posun měří. API ji vydá, až je s čím srovnávat.
  const predZastavkou = poradi.zastavky.find((z) => z.slug === poradi.predZastavkou);

  return (
    // Pořadí je tady ve středu, takže do boků jdou novinky a plakát akce.
    <Boky
      serie={slug}
      vlevo="novinky"
      vpravo="akce"
      vpravoDoplnky={["vodocet"]}
    >
      {/* „← zpět na ročník" nahradil pruh částí: zpátky se jde tabem
          Kalendář, a stejným klepnutím kamkoliv jinam. */}
      <PruhSerie slug={slug} aktivni="poradi" />
      <NadpisSerie
        nazevRocniku={poradi.nazev}
        cast="poradi"
        podtitulek={`po ${poradi.zastavky.length} ${
          poradi.zastavky.length === 1 ? "uznané regatě" : "uznaných regatách"
        }`}
      />
      {/* <b>Seriál čte jen uznané výsledky</b> (konzilium 4. 12. 2026).
          Předběžná čísla pořadím nehýbou; regata v opravě se tu přizná
          týmž řádkem jako na své stránce (ZAVER, bod 4). */}
      <p className="poznamka">{VETA_PORADI}</p>
      {poradi.zastavky
        .map((z) => ({ z, radek: radekOpravy(z.uznani) }))
        .filter((x) => x.radek)
        .map(({ z, radek }) => (
          <p key={z.slug} className="pruh-uznani uznane oprava-v-poradi" role="status">
            <b>{z.nazev}</b>
            <span className="radek oprava">{radek}</span>
          </p>
        ))}

      {nic ? (
        <p className="prazdno">Zatím nemá žádná regata uznané výsledky.</p>
      ) : (
        <>
          <TabyTrid
            kategorie={tridy.map((k) => k.kategorie)}
            aktivni={aktivni}
            adresa={(k) => `/serie/${slug}/poradi?trida=${encodeURIComponent(k)}`}
          />
          <NadpisTridy kategorie={tridy.map((k) => k.kategorie)} aktivni={aktivni} />
          <Tabulka
            kategorie={tridy.find((k) => k.kategorie === aktivni)!}
            zastavky={poradi.zastavky}
            slug={slug}
            nazev={poradi.nazev}
            regatCelkem={poradi.regatCelkem}
            detail={detaily?.odkaz}
          />
          {predZastavkou && (
            <p className="poznamka">
              Šipka: posun proti stavu před regatou <b>{predZastavkou.nazev}</b>,
              včetně nového škrtu.
            </p>
          )}
        </>
      )}

      <p className="poznamka">
        Vítěz regaty má 0 bodů, druhý 1 — vyhrává nejnižší součet. V závorce jsou
        škrty; řadí se podle sloupce <b>po škrtu</b>. <code>DNC</code> — loď na regatě
        nebyla a dostala tolik bodů, kolik lodí její kategorie bylo na regatu
        přihlášených, <code>DSQ</code> — diskvalifikace (20 bodů). Ostatní v{" "}
        <Link href={`/serie/${slug}/pravidla#kody`}>tabulce kódů</Link>.{" "}
        <Link href="/pravidla">Jak se body počítají →</Link>
      </p>
    </Boky>
  );
}

function Tabulka({
  kategorie,
  zastavky,
  slug,
  nazev,
  regatCelkem,
  detail,
}: {
  kategorie: PoradiKategorie;
  zastavky: Zastavka[];
  slug: string;
  nazev: string;
  regatCelkem?: number | null;
  detail?: (kategorie: string, lod: string) => string | undefined;
}) {
  if (kategorie.lode.length === 0) return null;
  const seShodou = lodeSeShodou(kategorie.lode);
  const vydani = vydano(zastavky);

  return (
    // Třídu nese tab nad tabulkou, nebo `NadpisTridy`, když je jediná.
    <div style={{ marginBottom: "1.5rem" }}>
      <div className="tabulka-obal">
        <table>
          {/* <b>Co to je, po které regatě a kdo to vydal</b> (VY9). V
              `caption`, aby se to při tisku neodpojilo od tabulky. */}
          <caption className="popisek-poradi">
            <span>
              <b>
                {nazev} · {kategorie.kategorie} · průběžné pořadí
              </b>
              <br />
              {poKolika(zastavky.length, regatCelkem)}
              {vydani && ` ${vydani}.`}
            </span>
          </caption>
          <thead>
            <tr>
              <th className="lod">Loď</th>
              {/* Body hned za jménem, ne na konci řádku: na telefonu se
                  tabulka posouvá vodorovně a tohle je číslo, kvůli kterému
                  se na ni divák dívá. */}
              <th className="body">Po škrtu</th>
              <th>Celkem</th>
              {zastavky.map((z) => (
                <th key={z.slug} title={z.nazev}>
                  {/* Rovnou do výsledků té regaty, ne na její úvod: kdo
                      stojí v tabulce pořadí, chce vidět, odkud ta čísla
                      jsou. */}
                  <Link href={`/serie/${slug}/zavody/${z.slug}/vysledky`}>{zkratka(z.nazev)}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {kategorie.lode.map((l) => (
              <tr key={l.lod}>
                <td className="lod">
                  <span className="poradi-cislo">{l.poradiPoSkrtu}.</span> {l.lod}
                  {seShodou.has(l.lod) && (
                    <span className="shoda-bodu" title="Shoda bodů, vysvětlení je pod tabulkou" aria-label=", shoda bodů">
                      *
                    </span>
                  )}
                  <Posun ted={l.poradiPoSkrtu} pred={l.poradiPred} />
                  {/* <b>Půjčovní loď</b> (konzilium půjčovní lodi, bod 7):
                      „půjčovna {název}“ textem, bez štítku a bez
                      kormidelníků — do ukotveného sloupce se na 390 pt
                      vejde jen 126 px. Delší název zkrátí výpustek, celý
                      je v `title`. Slovo „půjčovna“ skládá obrazovka. */}
                  {l.pujcovni ? (
                    <div className="majitel pujcovna" title={pujcovna(l.majitel)}>
                      {pujcovna(l.majitel)}
                    </div>
                  ) : (
                    l.majitel && <div className="majitel">{l.majitel}</div>
                  )}
                  <OdkazDetailLodi kam={detail?.(kategorie.kategorie, l.lod)} lod={l.lod} />
                </td>
                <td className="body">{body(l.bodyPoSkrtu)}</td>
                <td className="cislo">{body(l.body)}</td>
                {l.zastavky.map((b, i) => {
                  // Kód říká, odkud číslo je, když to není umístění. Starší
                  // API pole `kody` a `skrtnute` nevydávalo, proto `?.`.
                  const kod = l.kody?.[i];
                  const skrtnuto = l.skrtnute?.includes(i);
                  // Kdo jel, je o klepnutí dál (bod 7): u půjčovní lodi nese
                  // buňka kormidelníka té regaty, na šířce nepřidá nic.
                  const kormidelnik = l.pujcovni ? l.kormidelnici?.[i] : null;
                  const popis =
                    [kormidelnik && kormidelnikRegaty(kormidelnik), kod && POPIS_KODU[kod], skrtnuto && "škrtnuto"]
                      .filter(Boolean)
                      .join(", ") || undefined;
                  return (
                    <td
                      key={i}
                      className={skrtnuto ? "cislo skrtnuto" : "cislo"}
                      title={popis}
                      aria-label={
                        kormidelnik ? `${zastavky[i]?.nazev ?? ""}: ${bodu(b)}, ${popis}` : undefined
                      }
                    >
                      {/* Škrt závorkou, kód pod číslem týmž písmem (ZAVER
                          revize webu, bod 13): přeškrtnutý kód nešel přečíst. */}
                      {skrtnuto ? `(${b ?? "—"})` : (b ?? "—")}
                      {kod && <span className={kod === "DNC" ? "kod-pod nebyla" : "kod-pod"}>{kod}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {vetyShody(kategorie.lode, zastavky).map((v) => (
        <p key={v} className="poznamka">
          * {v}
        </p>
      ))}
    </div>
  );
}

/** „2 body“ pro čtečku obrazovky; bez čísla pomlčka. */
function bodu(b: number | null | undefined) {
  if (b == null) return "bez bodů";
  return `${b} ${b === 1 ? "bod" : b >= 2 && b <= 4 ? "body" : "bodů"}`;
}

const POPIS_KODU: Record<string, string> = {
  DNC: "na regatě nebyla: tolik bodů, kolik lodí kategorie bylo přihlášených do závodu",
  DSQ: "diskvalifikace v regatě: 20 bodů",
};

/** Hlavička sloupce musí být úzká — celý název regaty by tabulku roztáhl. */
function zkratka(nazev: string) {
  const slova = nazev.split(" ").filter((s) => s.length > 2);
  return (slova.length > 1 ? slova.map((s) => s[0]).join("") : nazev.slice(0, 4)).toUpperCase();
}

/**
 * <b>Posun v pořadí proti stavu před poslední regatou</b> (přenos poznatků
 * z tabule, F6, 5. 12. 2026). Na prvních místech se celý rok skoro nic
 * nemění; pohyb je uprostřed velké třídy, a ten bez šipky nikdo nenajde.
 * Beze změny a u lodi, která tehdy v pořadí nebyla, nestojí nic.
 */
function Posun({ ted, pred }: { ted: number; pred?: number | null }) {
  if (pred == null || pred === ted) return null;
  const o = Math.abs(pred - ted);
  const mist = o === 1 ? "místo" : o < 5 ? "místa" : "míst";
  const vys = pred > ted;
  return (
    <span
      className={`posun ${vys ? "posun-vys" : "posun-niz"}`}
      title={`Před poslední regatou ${pred}.`}
      aria-label={`o ${o} ${mist} ${vys ? "výš" : "níž"}, předtím ${pred}.`}
    >
      {vys ? "▲" : "▼"}
      {o}
    </span>
  );
}
