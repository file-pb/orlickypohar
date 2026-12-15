import Link from "next/link";
import {
  ApiNedostupne,
  nactiSerie,
  nactiSerii,
  nactiZavod,
  novinkySNahradou,
  poradiSNahradou,
  type Novinka,
  type PoradiSerie,
  type SerieShrnuti,
} from "@/lib/api";
import { denAMesic } from "@/app/datum";
import { VypisNovinek } from "@/app/novinky";
import { Boky, BokKalendar } from "@/app/boky";
import { PoradiRadky } from "@/app/karusel-poradi";
import { dnesVPraze } from "@/lib/terminy";
import { dnesniRegata, uvodRocniku, type Uvod } from "@/lib/uvod";

// Stránky stojí na databázi, ne na obsahu známém v době buildu.
export const dynamic = "force-dynamic";

/** Jak dlouho svítí jedna fotka, než se prolne do další. */
const DELKA = 7;

const FOTKY = [
  { src: "/foto/hero.jpg", popis: "Závodní plachetnice v náklonu na Orlické přehradě" },
  { src: "/foto/hero-2.jpg", popis: "Lodě před zámkem Orlík" },
  { src: "/foto/hero-3.jpg", popis: "Loď s červeným spinakrem" },
];

export default async function Rozcestnik({
  searchParams,
}: {
  searchParams: Promise<{ kalendar?: string }>;
}) {
  // Odkaz na úvod s `?kalendar=` ukáže daný pohled v kalendáři pod pořadím
  // i v pravém boku; bez parametru rozhodne uložená volba.
  const { kalendar } = await searchParams;
  // Fotka a nadpis se vykreslí vždycky, i když API nejede. Úvodní stránka
  // má říct, co to je, dřív než cokoliv načte — a výpadek se pak přizná
  // jen na místě, kde měly být ročníky.
  let rocniky: SerieShrnuti[] | null = null;
  let vypadek = false;
  try {
    rocniky = await nactiSerie();
  } catch (e) {
    if (!(e instanceof ApiNedostupne)) throw e;
    vypadek = true;
  }

  const aktualni = rocniky?.[0];

  // Živá věta nad fotkou. Fotka udělá dojem, ale tohle řekne, že se něco
  // děje — a je to spočítané z dat, ne napsané natvrdo. Když se to nepovede
  // načíst, prostě tam není; kvůli jedné větě nemá padat úvodní stránka.
  let uvod: Uvod | null = null;
  // Filip chce novinky na úvodní stránce. Tři poslední: dost na to, aby bylo
  // vidět, že se něco děje, a málo na to, aby odsunuly tlačítka na výsledky.
  let clanky: Novinka[] | null = null;
  // Pořadí tříd pro karusel na úvodu, kde nejsou boky.
  let tridy: PoradiSerie["kategorie"] = [];
  // Odkud obsah je, když ho nový ročník ještě nemá. Musí být vidět u něj —
  // loňské pořadí bez popisku by tvrdilo, že se letos jezdilo.
  let poradiZ: SerieShrnuti | undefined;
  let novinkyZ: SerieShrnuti | undefined;
  if (aktualni) {
    try {
      const [detail, poradi, novinky] = await Promise.all([
        nactiSerii(aktualni.slug),
        poradiSNahradou(aktualni.slug),
        // Čtyři: velký a tři vedle něj nebo pod ním (Filip, 17. 9. 2026).
        // Obecné články mimo ročník se vmíchají mezi novinky ročníku.
        novinkySNahradou(aktualni.slug, 4),
      ]);
      clanky = novinky.data;
      novinkyZ = novinky.nahrada;
      poradiZ = poradi.nahrada;
      tridy = poradi.data?.kategorie.filter((k) => k.lode.length > 0) ?? [];
      if (detail) {
        const dnes = dnesVPraze();
        // V den regaty se čte totéž co na tabuli, taky bez minutové cache:
        // úvod nesmí hlásit první rozjížďku, když tabule ukazuje druhou.
        // Výpadek toho čtení nechá větu bez rozjížďky.
        const dnesni = dnesniRegata(detail.zavody, dnes);
        const regata = dnesni ? await nactiZavod(aktualni.slug, dnesni.slug, true).catch(() => null) : null;
        uvod = uvodRocniku({
          slug: aktualni.slug,
          rok: aktualni.rok,
          zavody: detail.zavody,
          // Jen z letošního pořadí: „vedou" o loňských vítězích by lhalo.
          vedouci: poradi.nahrada
            ? []
            : poradi.data?.kategorie.map((k) => k.lode[0]?.lod).filter((l): l is string => Boolean(l)) ?? [],
          rozjizdky: regata?.rozjizdky ?? [],
          dnes,
          ted: Date.now(),
          denAMesic,
        });
      }
    } catch {
      // Výpadek řeší blok níž; tahle věta se prostě neukáže.
    }
  }

  return (
    <>
      {/* Fotky se prolínají čistě v CSS — žádný javascript, žádná hydratace.
          Kdo má v systému vypnuté animace, uvidí první a nic se nehýbe.

          Fotka leží ve vrstvě pod celým úvodem, ne jen pod pruhem s nadpisem
          (Filip, 15. 9. 2026: velký obrázek na pozadí, za obsahem ztmavený
          jako na svém spodku). Proto je mimo <section> a obal úvodu drží
          hero i boky pohromadě. */}
      <div className="uvod">
        <div className="hero-fotky" aria-hidden="true">
          {FOTKY.map((f, i) => (
            <picture key={f.src} style={{ animationDelay: `${i * DELKA}s` }}>
              {/* Prohlížeč si vezme AVIF ve velikosti podle displeje —
                  telefon 800px za desetinu toho, co by stáhl v JPEG.
                  JPEG zůstává jako záloha pro ty, co AVIF neumí. */}
              <source
                type="image/avif"
                sizes="100vw"
                srcSet={[800, 1200, 1600]
                  .map((w) => `${f.src.replace(".jpg", "")}-${w}.avif ${w}w`)
                  .join(", ")}
              />
              <img src={f.src} alt={f.popis} fetchPriority={i === 0 ? "high" : "low"} />
            </picture>
          ))}
        </div>
      <section className="hero">
        <div className="hero-text">
          {/* Nahoře jen dva řádky, vlevo dole (Filip, 15. 9. 2026). Název
              nese logo v hlavičce; nadpis stránky zůstává pro čtečky
              a vyhledávače, jen není vidět. */}
          <h1 className="skryte">Orlický pohár</h1>
          <p className="hero-kicker">Seriál závodů plachetnic · Orlická přehrada</p>
          {/* <b>Věta o stavu ročníku a jedno tlačítko podle fáze</b> (NA7,
              Filip 14. 12. 2026): před sezónou přihlásit loď, v den regaty
              tabule, mezi regatami pořadí, po sezóně výsledky. Co a kdy,
              rozhoduje `lib/uvod.ts`. Věta zůstává rozcestník (Filip,
              16. 9. 2026): odkazy se nepodtrhávají, dokud na ně nenajede myš. */}
          {uvod && (
            <>
              <p className="hero-zivot">
                {uvod.veta.map((c) => (
                  <span key={c.text}>{c.kam ? <Link href={c.kam}>{c.text}</Link> : c.text}</span>
                ))}
              </p>
              <p className="hero-vyzva">
                <Link className="tlacitko druhotne" href={uvod.tlacitko.kam}>
                  {uvod.tlacitko.text}
                </Link>
              </p>
              {uvod.pod && <p className="hero-vyzva druhotna">{uvod.pod}</p>}
            </>
          )}
          {/* Tlačítka Ročník a Průběžné pořadí jsou v hlavičce na každé
              stránce (Filip, 15. 9. 2026). */}
        </div>
        <p className="kredit">Foto Jiří Tašl</p>
      </section>

      {/* Pořadí jako karusel tam, kde boky nejsou (Filip, 15. 9. 2026). Stojí
          mimo boky schválně: s boky ho CSS schová, a kdyby byl uvnitř středu,
          přestaly by novinky začínat v rovině s boky. */}
      {aktualni && (
        <PoradiRadky slug={(poradiZ ?? aktualni).slug} tridy={tridy} zRocniku={poradiZ?.rok} />
      )}

      {/* Kalendář hned pod pořadím tam, kde boky nejsou (Filip, 18. 9. 2026):
          obojí je hlavní informace, widgety pod novinkami ji jen doplňují.
          S boky ho CSS schová, kalendář je v pravém boku. */}
      {aktualni && <div className="kalendar-uvod">{await BokKalendar({ slug: aktualni.slug, kalendar, kotva: "kalendar" })}</div>}

      {/* Fotka jde přes celou šířku okna, boky až pod ní. */}
      {/* Vlevo pořadí a pod ním počasí, vpravo kalendář a pod ním voda
          (Filip, 18. 9. 2026). */}
      <Boky serie={aktualni?.slug} kalendar={kalendar}>
      {/* Bez seznamu ročníků by výpadek ani prázdný stav nebyly nikde vidět —
          návštěvník by koukal na fotku bez tlačítek a nevěděl proč. */}
      {vypadek ? (
        <p className="prazdno">
          Data se teď nedaří načíst. Je to výpadek na naší straně, zkus to za
          chvíli znovu.
        </p>
      ) : !aktualni ? (
        <p className="prazdno">Zatím není zveřejněný žádný ročník.</p>
      ) : null}

      {aktualni && clanky && clanky.length > 0 && (
        <section className="novinky-blok">
          <h2>Novinky</h2>
          {/* Když jsou novinky z loňska, musí to být vidět nad nimi —
              jinak by se stará pozvánka tvářila jako letošní.
              <b>Věta se řídí tím, co je doopravdy ve výpisu.</b> Po
              seřazení podle data může výpis vyjít celý ze svazu a loňské
              se do něj nevejdou; „z ročníku 2026" by pak ukazovalo na
              něco, co tam není. */}
          {novinkyZ && (
            <p className="poznamka">
              {clanky.some((c) => !c.vnejsi)
                ? `Z ročníku ${novinkyZ.rok}; letos ještě žádná novinka nevyšla.`
                : "Letos ještě žádná novinka nevyšla, tohle je od svazu."}
            </p>
          )}
          <VypisNovinek serie={(novinkyZ ?? aktualni).slug} clanky={clanky} hlavni />
          <p className="poznamka">
            <Link href={`/serie/${(novinkyZ ?? aktualni).slug}/novinky`}>
              Všechny novinky ročníku {novinkyZ ? novinkyZ.rok : ""} →
            </Link>
          </p>
        </section>
      )}

      <p className="poznamka">
        Nevíš, proč má loď zrovna takové číslo?{" "}
        <Link href="/pravidla">Podívej se, jak se počítají body</Link>. Starší
        ročníky najdeš v <Link href="/historie">historii série</Link> a výsledky
        nosí do telefonu i <Link href="/appka">appka</Link>.
      </p>
      </Boky>
      </div>
    </>
  );
}

function zavodu(n: number) {
  if (n === 1) return "regata";
  if (n >= 2 && n <= 4) return "regaty";
  return "regat";
}
