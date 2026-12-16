import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiNedostupne, nactiSerii, type ZavodShrnuti } from "@/lib/api";
import { Vypadek } from "@/app/vypadek";
import { Stav } from "@/app/stav";
import { datum } from "@/app/datum";
import { Boky } from "@/app/boky";
import { PrepinacKalendare } from "@/app/kalendar-volba";
import { NadpisSerie, PruhSerie } from "@/app/serie/[slug]/pruh-serie";
import { vyzvaKPrihlasce } from "@/lib/vyzva";
import { dnesVPraze } from "@/lib/terminy";
import { mujPoharProVyzvu } from "@/lib/muj-pohar-sezeni";
import { uzVPoharu } from "@/lib/uz-v-poharu";
import { mojePrihlasky, type MojePrihlaskaApi } from "@/lib/moje-prihlasky";
import { radekKalendare } from "@/lib/radek-kalendare";
import { TELEFONY_NA_LOD } from "@/lib/slovnik-kapitana";
import { pozviKlicemAkce } from "@/app/moje-lode/akce";
import { telefonyNaRegatuAkce } from "@/app/serie/[slug]/zavody/[zavod]/prihlaska/akce";
import { volbaKalendare, zastavkyKalendare, type SAkci, type VolbaKalendare } from "@/lib/kalendar-volba";

// Stránky stojí na databázi, ne na obsahu známém v době buildu. Bez tohohle
// by je Next předrenderoval při sestavení — a build by pak vyžadoval běžící
// API, což je závislost, kterou nikdo nechce.
export const dynamic = "force-dynamic";

type Parametry = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ kalendar?: string }>;
};

// Titulek se nesmí stát důvodem, proč stránka spadne. Chyba z API tady
// končí, aby ji obsloužila až samotná stránka — ta umí rozlišit „neexistuje"
// od „nedaří se načíst", kdežto tohle by skončilo hláškou o titulku.
export async function generateMetadata({ params }: Parametry) {
  const { slug } = await params;
  try {
    const serie = await nactiSerii(slug);
    return { title: serie?.nazev ?? "Ročník" };
  } catch {
    return { title: "Ročník" };
  }
}

export default async function Rocnik({ params, searchParams }: Parametry) {
  const { slug } = await params;
  const { kalendar } = await searchParams;

  // Výpadek API se ošetřuje tady, ne přes `error.tsx` — viz app/vypadek.tsx.
  let serie;
  try {
    serie = await nactiSerii(slug);
  } catch (e) {
    if (e instanceof ApiNedostupne) return <Vypadek co="Ročník" />;
    throw e;
  }
  if (!serie) notFound();

  const odjete = serie.zavody.filter((z: ZavodShrnuti) => z.stav === "Odjety");
  // Starší API akce nevydává — pak prostě žádné nejsou.
  const akce = serie.akce ?? [];
  const volba = await volbaKalendare(kalendar);

  // Odkaz do správy se přestěhoval do pruhu částí (`pruh-serie.tsx`), kde
  // se na roli ptá sám. Mikrocache požadavek s cookie sezení nekešuje,
  // takže se dlaždice nemůže vydat někomu, kdo roli nemá.
  const zastavky = zastavkyKalendare(serie.zavody, akce, volba);
  const vyzva = vyzvaKPrihlasce(serie.zavody, dnesVPraze());


  return (
    // Kalendář je tady ve středu, takže do boků jdou novinky a plakát akce.
    <Boky
      serie={serie.slug}
      vlevo="novinky"
      vpravo="akce"
      vpravoDoplnky={["vodocet"]}
    >
      <PruhSerie slug={slug} aktivni="kalendar" />
      <NadpisSerie
        nazevRocniku={serie.nazev}
        cast="kalendar"
        podtitulek={`${serie.zavody.length} regat · ${odjete.length} odjetých · ${serie.prihlasky.length} přihlášených lodí`}
      />

      {/* Kdo přišel z výzvy „přihlas loď do poháru", přistane tady.
          Samostatná přihláška do poháru zmizela (PL1, 15. 12. 2026):
          loď do poháru přihlásí přihláška na regatu. */}
      {vyzva !== "skoncil" && !uzVPoharu(await mujPoharProVyzvu(), serie.rok) && (
        <p className="poznamka">
          {vyzva === "pred-vypsanim"
            ? `Přihlášky se otevřou s vypsáním první regaty. Loď do poháru ${serie.rok} pak přihlásíš přihláškou na regatu, na kterou jedeš.`
            : `Loď do poháru ${serie.rok} přihlásíš přihláškou na první regatu, na kterou jedeš. Vyber ji v kalendáři.`}
        </p>
      )}

      {/* Kalendář je zároveň rozcestník: každá regata nese svůj stav
          a proklikem se jde na její vlastní stránku. Bez stavu vypadá
          regata, která teprve bude, stejně jako ta, která se nekonala. */}
      {/* Přepínač vedle nadpisu: pohár, vše, nebo akce mimo pohár. Volba
          je v cookie (app/kalendar-volba.tsx), takže platí i v boku a na
          úvodu. Bez akcí nemá co přepínat, a proto chybí. */}
      <div className="kalendar-hlava">
        <h2 id="kalendar">Kalendář</h2>
        {akce.length > 0 && <PrepinacKalendare volba={volba} kotva="kalendar" />}
      </div>

      {zastavky.length === 0 ? (
        <p className="prazdno">Zatím není zveřejněná žádná regata.</p>
      ) : (
        <Kalendar slug={serie.slug} zastavky={zastavky} volba={volba} moje={await mojePrihlasky(serie.slug)} />
      )}

    </Boky>
  );
}

/**
 * <b>Kalendář jako řádky</b> (PL14, VR1, PL4; Filip 14. 12. 2026). Jeden
 * sloupec i na široké obrazovce: vpravo na řádku je *Přihlásit*, nebo věta,
 * proč ještě ne, a pod regatou stav přihlášky každé mé lodi. Název a termín
 * dál vedou na stránku regaty.
 *
 * Kotva `regata-{slug}`: sem vede push i mail o rozhodnutí (API-3).
 */
function Kalendar({
  slug,
  zastavky,
  volba,
  moje,
}: {
  slug: string;
  zastavky: SAkci<ZavodShrnuti>[];
  volba: VolbaKalendare;
  moje: MojePrihlaskaApi[] | null;
}) {
  return (
    <ul className="seznam kalendar-radky">
      {zastavky.map((z) => {
        const r = radekKalendare(z.stav, !!z.akce, moje ? moje.filter((m) => m.zavod === z.slug) : null);
        return (
          // Kotva řádku: sem vede mail o rozhodnutí přihlášky (API-3).
          <li key={z.slug} id={`regata-${z.slug}`} className={`radek-kalendare ${z.stav === "Zruseny" ? "zrusena" : ""}`}>
            <div className="radek-kalendare-hlava">
              <Link className="radek-kalendare-odkaz" href={`/serie/${slug}/zavody/${z.slug}`}>
                <div className="nazev">
                  <span className={z.stav === "Zruseny" ? "skrtnute" : undefined}>{z.nazev}</span>
                  {z.akce && volba === "vse" && <span className="stitek stitek-akce">komunitní akce</span>}
                  <Stav stav={z.stav} akce={z.akce} />
                  {z.typ && <span className="stitek">{z.typ}</span>}
                </div>
                <div className="detail">
                  {datum(z.datum, z.datumKonce)}
                  {z.poradatel && ` · ${z.poradatel}`}
                  {z.puvodniDatum && <span className="presun"> · přesunuto z {datum(z.puvodniDatum)}</span>}
                </div>
              </Link>
              {r.prihlasit && (
                <Link className="tlacitko" href={`/serie/${slug}/zavody/${z.slug}/prihlaska`}>
                  Přihlásit
                </Link>
              )}
              {r.proc && <p className="radek-kalendare-proc">{r.proc}</p>}
            </div>
            {r.stavy.length > 0 && (
              <ul className="radek-kalendare-stavy">
                {r.stavy.map((s) => (
                  <li key={s.lodId}>
                    <span className={`stav-prihlasky ${s.ton}`}>
                      {s.lod} · {s.veta}
                    </span>
                    {s.odeslanoV && s.ton === "ceka" && (
                      <span className="detail">odesláno {denMesic(s.odeslanoV)}</span>
                    )}
                    {s.opravit && (
                      <Link className="tlacitko" href={`/serie/${slug}/zavody/${z.slug}/prihlaska?lod=${s.lodId}`}>
                        Opravit přihlášku
                      </Link>
                    )}
                    {s.upravit && (
                      <Link
                        className="tlacitko druhotne"
                        href={`/serie/${slug}/zavody/${z.slug}/prihlaska?lod=${s.lodId}`}
                      >
                        Upravit
                      </Link>
                    )}
                    {s.telefony && (
                      // Jedno klepnutí vystaví QR (NA8-4): u vlastní lodi stálý
                      // v Mých lodích, u půjčené jen na tuhle regatu ve formuláři.
                      <form action={s.pujcena ? telefonyNaRegatuAkce : pozviKlicemAkce} className="radkove">
                        <input type="hidden" name="lod" value={s.lodId} />
                        <input type="hidden" name="serie" value={slug} />
                        <input type="hidden" name="zavod" value={z.slug} />
                        <button type="submit" className="druhotne">
                          {TELEFONY_NA_LOD}
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** „12. 12.“ v pražském čase: rok je u regaty, tady by jen překážel. */
function denMesic(iso: string) {
  return new Date(iso).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", timeZone: "Europe/Prague" });
}
