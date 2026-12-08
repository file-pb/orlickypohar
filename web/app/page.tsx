import Link from "next/link";
import {
  ApiNedostupne,
  nactiSerie,
  nactiSerii,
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
import { vyzvaKPrihlasce, type Vyzva } from "@/lib/registrace-lodi";
import { dnesVPraze } from "@/lib/terminy";
import { prihlasitLodDoPoharu } from "@/lib/slovnik-kapitana";
import { mujPoharProVyzvu } from "@/lib/muj-pohar-sezeni";
import { uzVPoharu } from "@/lib/uz-v-poharu";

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
  let stav: {
    odjeto: number;
    celkem: number;
    dalsi?: string;
    dalsiSlug?: string;
    vedou: string[];
  } | null = null;
  // Filip chce novinky na úvodní stránce. Tři poslední: dost na to, aby bylo
  // vidět, že se něco děje, a málo na to, aby odsunuly tlačítka na výsledky.
  let clanky: Novinka[] | null = null;
  // Pořadí tříd pro karusel na úvodu, kde nejsou boky.
  let tridy: PoradiSerie["kategorie"] = [];
  // Odkud obsah je, když ho nový ročník ještě nemá. Musí být vidět u něj —
  // loňské pořadí bez popisku by tvrdilo, že se letos jezdilo.
  let poradiZ: SerieShrnuti | undefined;
  // Výzva kapitánům pod živou větou — podle stavu roku (ZAVER bod 3).
  let vyzva: Vyzva | null = null;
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
        vyzva = vyzvaKPrihlasce(detail.zavody, dnesVPraze());
        // Kapitán se všemi loděmi v ročníku k přihlášce nelákáme (lib/uz-v-poharu.ts).
        if (vyzva !== "skoncil" && uzVPoharu(await mujPoharProVyzvu(), aktualni.rok)) vyzva = null;
        const cekaji = detail.zavody.filter((z) => z.stav === "Planovany" || z.stav === "Vypsany");
        stav = {
          odjeto: detail.zavody.filter((z) => z.stav === "Odjety").length,
          // Zrušená regata se do „z osmi" nepočítá — nekonala se a nebude
          // (konzilium nad revizí webu; 6. 12. 2026).
          celkem: detail.zavody.filter((z) => z.stav !== "Zruseny").length,
          dalsi: cekaji[0] && `${cekaji[0].nazev}, ${denAMesic(cekaji[0].datum)}`,
          dalsiSlug: cekaji[0]?.slug,
          // Jen z letošního pořadí: „Vedou" o loňských vítězích by lhalo.
          vedou: poradi.nahrada
            ? []
            : poradi.data?.kategorie
                .map((k) => k.lode[0]?.lod)
                .filter((l): l is string => Boolean(l)) ?? [],
        };
      }
    } catch {
      // Výpadek řeší blok níž; tahle věta se prostě neukáže.
    }
  }

  const poSezone = Boolean(stav && !stav.dalsi && stav.odjeto > 0 && stav.odjeto === stav.celkem);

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
          {/* Věta je rozcestník (Filip, 16. 9. 2026): odjeto vede na kalendář
              ročníku, vedou na pořadí, další na nadcházející regatu. Odkazy
              se nepodtrhávají, dokud na ně nenajede myš — věta má zůstat
              větou, ne řádkem modrých odkazů. */}
          {/* <b>Po sezóně</b> (konzilium nad revizí webu; 6. 12. 2026): když
              nic nečeká a odjeté je všechno, „Odjeto 8 z 8 · Vedou…" se
              čte jako rozjetý ročník. Věta to řekne a pořadí je konečné
              umístění, ne průběžné vedení. */}
          {stav && aktualni && (
            <p className="hero-zivot">
              {stav.odjeto > 0 && (
                <span>
                  <Link href={`/serie/${aktualni.slug}`}>
                    {poSezone
                      ? `Sezóna ${aktualni.rok} je odjetá, ${stav.odjeto} regat`
                      : `Odjeto ${stav.odjeto} z ${stav.celkem} regat`}
                  </Link>
                </span>
              )}
              {stav.vedou.length > 0 && (
                <span>
                  <Link href={`/serie/${aktualni.slug}/poradi`}>
                    {poSezone ? "Na čele skončili" : "Vedou"} {stav.vedou.join(", ")}
                  </Link>
                </span>
              )}
              {stav.dalsi && (
                <span>
                  {stav.dalsiSlug ? (
                    <Link href={`/serie/${aktualni.slug}/zavody/${stav.dalsiSlug}`}>Další: {stav.dalsi}</Link>
                  ) : (
                    <>Další: {stav.dalsi}</>
                  )}
                </span>
              )}
            </p>
          )}
          {/* <b>Cesta kapitána na úvodu</b> (konzilium vstup návštěvníka,
              7. 12. 2026, ZAVER bod 3). Jedno obrysové tlačítko, ne řádek
              cest: fanouška vede živá věta nad ním a pořadí hned pod fotkou.
              Výrazné jen do první regaty, potom odkaz, v den regaty nic —
              ten den patří úvod mapě. Po sezóně věta, kdy se otevře další rok. */}
          {aktualni && vyzva === "vyrazna" && (
            <p className="hero-vyzva">
              <Link className="tlacitko druhotne" href="/prihlaska">
                {prihlasitLodDoPoharu(aktualni.rok)}
              </Link>
            </p>
          )}
          {aktualni && vyzva === "druhotna" && (
            <p className="hero-vyzva druhotna">
              <Link href="/prihlaska">{prihlasitLodDoPoharu(aktualni.rok)}</Link>
            </p>
          )}
          {aktualni && vyzva === "skoncil" && (
            <p className="hero-vyzva druhotna">
              Přihlášky do poháru {aktualni.rok + 1} se otevřou, až bude vypsaný.
            </p>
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
