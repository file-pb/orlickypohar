import type { Metadata } from "next";
import { OBRYS_ORLIKU } from "@/lib/orlik-obrys";
import { ORLIK_YACHT_SERIES } from "@/app/znacka-orlik-yacht-series";
import { cestaProMereni, mrizkaVody } from "@/lib/voda";
import { pole, trat, type Bod, type Lod } from "../mapa/plavba";

/**
 * Náčrt karty regaty ke sdílení (Filip, 13. 12. 2026: *„postav kartu
 * regaty ke sdílení jen zatím jako návrh"*). Nápad je z porovnání se
 * SailTies, `docs/konkurence/sailties.md`, oddíl 5.
 *
 * <b>Není to funkce webu</b>, je to podklad k rozhodnutí, stejně jako
 * `nacrt/mapa`. Trasy jsou vymyšlené ukázkové plavby z `../mapa/plavba.ts`
 * a umístění se z nich jen dopočítává. Karta je celá jedno SVG, takže
 * z ní na ostro udělá obrázek kterýkoliv převod (`next/og`, sharp) a nic
 * se nebude kreslit podruhé.
 */
export const metadata: Metadata = {
  title: "Náčrt karty regaty",
  robots: { index: false, follow: false },
};

const BARVA_TRIDY: Record<Lod["kategorie"], string> = {
  Race: "#c41e3a",
  Nad7m: "#12344e",
  Pod7m: "#708090",
};
const NAZEV_TRIDY: Record<Lod["kategorie"], string> = {
  Race: "Race",
  Nad7m: "Nad 7 m",
  Pod7m: "Pod 7 m",
};

type Poloha = { sirka: number; delka: number };

/** Placatá projekce v metrech kolem středu výřezu; na pár kilometrech stačí. */
function projekce(stred: Poloha) {
  const kos = Math.cos((stred.sirka * Math.PI) / 180);
  return (p: Poloha) => ({
    x: (p.delka - stred.delka) * 111_320 * kos,
    y: -(p.sirka - stred.sirka) * 110_540,
  });
}

function metry(a: Poloha, b: Poloha) {
  const kos = Math.cos((a.sirka * Math.PI) / 180);
  const dx = (b.delka - a.delka) * 111_320 * kos;
  const dy = (b.sirka - a.sirka) * 110_540;
  return Math.hypot(dx, dy);
}

function delka(body: Bod[]) {
  let m = 0;
  for (let i = 1; i < body.length; i++) m += metry(body[i - 1], body[i]);
  return m;
}

function cas(s: number) {
  const h = Math.floor(s / 3600);
  const min = Math.floor((s % 3600) / 60);
  const sek = Math.floor(s % 60);
  return `${h}:${String(min).padStart(2, "0")}:${String(sek).padStart(2, "0")}`;
}

type Udaje = {
  lod: Lod;
  plachta: string;
  ostatni: Lod[];
  znacky: Poloha[];
  mistoVeTride: number;
  veTride: number;
  mistoCelkem: number;
  celkem: number;
  jizda: number;
};

/** Pole, vybraná loď a její umístění — dopočítané z ukázkových plaveb. */
function udaje(plachta: string): Udaje {
  // Plavby po vodě, ne přes břeh: tatáž cesta, jakou dostává tabule.
  const trat0 = trat();
  const mrizka = mrizkaVody(trat0);
  const po: Poloha[] = [];
  for (let i = 0; i < trat0.length - 1; i++) {
    const noha = cestaProMereni(mrizka, trat0[i], trat0[i + 1], 60);
    if (noha) po.push(...(i === 0 ? noha : noha.slice(1)));
  }
  const { znacky, lode } = pole(24, trat0, undefined, po);
  const dojete = lode.filter((l) => l.dosloDo === l.body.length && l.body.length > 1);
  const jizda = (l: Lod) => l.body[l.body.length - 1].cas - l.body[0].cas;
  dojete.sort((a, b) => jizda(a) - jizda(b));
  // Ukázka: druhá loď třídy Nad 7 m, ať karta neukazuje vítěze ani poslední místo.
  const lod = dojete.filter((l) => l.kategorie === "Nad7m")[1] ?? dojete[1];
  const trida = dojete.filter((l) => l.kategorie === lod.kategorie);
  return {
    lod,
    plachta,
    ostatni: dojete.filter((l) => l !== lod),
    znacky,
    mistoVeTride: trida.indexOf(lod) + 1,
    veTride: trida.length,
    mistoCelkem: dojete.indexOf(lod) + 1,
    celkem: dojete.length,
    jizda: jizda(lod),
  };
}

/** Výřez mapy: obal trasy a značek s okrajem, roztažený na poměr okna. */
function vyrez(u: Udaje, pomer: number) {
  const vse: Poloha[] = [...u.lod.body, ...u.znacky, ...u.ostatni.flatMap((l) => l.body)];
  const sirky = vse.map((p) => p.sirka);
  const delky = vse.map((p) => p.delka);
  const stred = {
    sirka: (Math.min(...sirky) + Math.max(...sirky)) / 2,
    delka: (Math.min(...delky) + Math.max(...delky)) / 2,
  };
  const pr = projekce(stred);
  const xy = vse.map(pr);
  let w = (Math.max(...xy.map((p) => p.x)) - Math.min(...xy.map((p) => p.x))) * 1.35;
  let h = (Math.max(...xy.map((p) => p.y)) - Math.min(...xy.map((p) => p.y))) * 1.35;
  if (w / h > pomer) h = w / pomer;
  else w = h * pomer;
  return { pr, viewBox: `${-w / 2} ${-h / 2} ${w} ${h}`, sirkaM: w };
}

function cesta(body: Poloha[], pr: (p: Poloha) => { x: number; y: number }) {
  return body
    .map((p, i) => {
      const { x, y } = pr(p);
      return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join("");
}

function obrys(pr: (p: Poloha) => { x: number; y: number }) {
  return OBRYS_ORLIKU.map(
    (kruh) => cesta(kruh.map(([delka, sirka]) => ({ sirka, delka })), pr) + "Z",
  ).join("");
}

const PISMO = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/**
 * Mapa: voda, trať slabě, ostatní lodě šedě, naše loď v barvě třídy
 * se startem a cílem.
 */
function Mapa(p: { u: Udaje; x: number; y: number; w: number; h: number }) {
  const { pr, viewBox, sirkaM } = vyrez(p.u, p.w / p.h);
  const px = sirkaM / p.w; // metrů na pixel karty
  const barva = BARVA_TRIDY[p.u.lod.kategorie];
  const prvni = pr(p.u.lod.body[0]);
  const posledni = pr(p.u.lod.body[p.u.lod.body.length - 1]);
  return (
    <svg x={p.x} y={p.y} width={p.w} height={p.h} viewBox={viewBox} preserveAspectRatio="xMidYMid slice">
      <rect x="-1e5" y="-1e5" width="2e5" height="2e5" fill="#e8e4dc" />
      <path d={obrys(pr)} fill="#cfe3ea" stroke="#9fc3d0" strokeWidth={2 * px} fillRule="evenodd" />
      {p.u.ostatni.map((l) => (
        <path key={l.id} d={cesta(l.body, pr)} fill="none" stroke="#5d666f" strokeOpacity={0.16} strokeWidth={2.5 * px} strokeLinejoin="round" />
      ))}
      <path d={cesta(p.u.lod.body, pr)} fill="none" stroke="#fff" strokeWidth={13 * px} strokeLinejoin="round" strokeLinecap="round" />
      <path d={cesta(p.u.lod.body, pr)} fill="none" stroke={barva} strokeWidth={7 * px} strokeLinejoin="round" strokeLinecap="round" />
      {p.u.znacky.map((z, i) => {
        const b = pr(z);
        return <circle key={i} cx={b.x} cy={b.y} r={9 * px} fill="#e8900c" stroke="#fff" strokeWidth={3 * px} />;
      })}
      <circle cx={prvni.x} cy={prvni.y} r={11 * px} fill="#fff" stroke={barva} strokeWidth={5 * px} />
      <circle cx={posledni.x} cy={posledni.y} r={11 * px} fill={barva} stroke="#fff" strokeWidth={4 * px} />
    </svg>
  );
}

function Znak(p: { x: number; y: number; s: number; barva: string }) {
  return (
    <svg x={p.x} y={p.y} width={p.s} height={p.s} viewBox={ORLIK_YACHT_SERIES.viewBox} fill={p.barva}>
      <path d={ORLIK_YACHT_SERIES.nonzero} />
      <path d={ORLIK_YACHT_SERIES.evenodd} fillRule="evenodd" />
    </svg>
  );
}

const REGATA = { nazev: "Radavská regata", datum: "sobota 9. 5. 2026", rozjizdka: 2 };

/** Na výšku, 1080 × 1350: příspěvek, status, WhatsApp. */
function KartaNaVysku({ u }: { u: Udaje }) {
  const W = 1080;
  const H = 1350;
  const barva = BARVA_TRIDY[u.lod.kategorie];
  const km = delka(u.lod.body) / 1000;
  const uzly = (delka(u.lod.body) / u.jizda) * 1.943_84;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Karta regaty na výšku" fontFamily={PISMO} style={{ display: "block" }}>
      <rect width={W} height={H} fill="#fbfaf8" />
      <Znak x={64} y={56} s={112} barva="#12344e" />
      <text x={200} y={100} fontSize={30} fill="#5d666f" letterSpacing={3}>ORLICKÁ SÉRIE 2026</text>
      <text x={200} y={152} fontSize={52} fontWeight={700} fill="#1a1d21">{REGATA.nazev}</text>
      <text x={64} y={226} fontSize={30} fill="#5d666f">{REGATA.datum} · rozjížďka {REGATA.rozjizdka}</text>

      <Mapa u={u} x={0} y={260} w={W} h={700} />

      <rect x={0} y={960} width={W} height={12} fill={barva} />
      <text x={64} y={1060} fontSize={80} fontWeight={800} fill="#1a1d21">{u.lod.nazev}</text>
      <text x={64} y={1108} fontSize={30} fill="#5d666f">{u.plachta} · {NAZEV_TRIDY[u.lod.kategorie]}</text>

      <text x={W - 64} y={1070} fontSize={128} fontWeight={800} fill={barva} textAnchor="end">{u.mistoVeTride}.</text>
      <text x={W - 64} y={1108} fontSize={28} fill="#5d666f" textAnchor="end">z {u.veTride} ve třídě · {u.mistoCelkem}. celkově</text>

      <line x1={64} x2={W - 64} y1={1160} y2={1160} stroke="#e2e0dc" strokeWidth={2} />
      {[
        ["čas", cas(u.jizda)],
        ["urazila", `${km.toFixed(1).replace(".", ",")} km`],
        ["průměr", `${uzly.toFixed(1).replace(".", ",")} uzlu`],
      ].map(([popis, hodnota], i) => (
        <g key={popis} transform={`translate(${64 + i * 330} 0)`}>
          <text y={1222} fontSize={46} fontWeight={700} fill="#1a1d21">{hodnota}</text>
          <text y={1262} fontSize={26} fill="#5d666f">{popis}</text>
        </g>
      ))}
      <text x={W - 64} y={1316} fontSize={24} fill="#878c93" textAnchor="end">orlickypohar.klihovka.cz</text>
    </svg>
  );
}

/** Na šířku, 1200 × 630: náhled odkazu (Open Graph) na Facebooku a v chatu. */
function KartaNaSirku({ u }: { u: Udaje }) {
  const W = 1200;
  const H = 630;
  const barva = BARVA_TRIDY[u.lod.kategorie];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Karta regaty na šířku" fontFamily={PISMO} style={{ display: "block" }}>
      <rect width={W} height={H} fill="#fbfaf8" />
      <Mapa u={u} x={560} y={0} w={640} h={H} />
      <rect x={548} y={0} width={12} height={H} fill={barva} />
      <Znak x={56} y={52} s={84} barva="#12344e" />
      <text x={160} y={86} fontSize={24} fill="#5d666f" letterSpacing={3}>ORLICKÁ SÉRIE 2026</text>
      <text x={160} y={124} fontSize={34} fontWeight={700} fill="#1a1d21">{REGATA.nazev}</text>
      <text x={56} y={186} fontSize={24} fill="#5d666f">{REGATA.datum} · rozjížďka {REGATA.rozjizdka}</text>
      <text x={56} y={330} fontSize={72} fontWeight={800} fill="#1a1d21">{u.lod.nazev}</text>
      <text x={56} y={372} fontSize={26} fill="#5d666f">{u.plachta} · {NAZEV_TRIDY[u.lod.kategorie]}</text>
      <text x={56} y={500} fontSize={110} fontWeight={800} fill={barva}>{u.mistoVeTride}.</text>
      <text x={56} y={544} fontSize={26} fill="#5d666f">z {u.veTride} ve třídě · {u.mistoCelkem}. celkově · {cas(u.jizda)}</text>
      <text x={56} y={600} fontSize={20} fill="#878c93">orlickypohar.klihovka.cz</text>
    </svg>
  );
}

export default function Stranka() {
  const u = udaje("CZE 214");

  return (
    <main className="obsah" style={{ maxWidth: "62rem", margin: "0 auto", padding: "1.5rem 1rem 4rem" }}>
      <h1>Náčrt: karta regaty ke sdílení</h1>
      <p>
        <b>Návrh, ne funkce.</b> Trasy jsou vymyšlené ukázkové plavby a umístění se z nich
        jen dopočítává. Karta vznikne pro každou loď s trasou po uzavření rozjížďky a kapitán
        nebo posádka ji pošlou dál. Nápad je z porovnání se SailTies
        (<code>docs/konkurence/sailties.md</code>).
      </p>

      <h2>Na výšku · 1080 × 1350</h2>
      <p>Pro příspěvek, status a WhatsApp. Tohle by sdílelo tlačítko v appce.</p>
      <div style={{ maxWidth: 420, boxShadow: "0 2px 12px rgb(0 0 0 / 0.15)", borderRadius: 8, overflow: "hidden" }}>
        <KartaNaVysku u={u} />
      </div>

      <h2>Na šířku · 1200 × 630</h2>
      <p>Náhled, který Facebook nebo chat ukáže, když někdo pošle odkaz na výsledky lodi.</p>
      <div style={{ maxWidth: 620, boxShadow: "0 2px 12px rgb(0 0 0 / 0.15)", borderRadius: 8, overflow: "hidden" }}>
        <KartaNaSirku u={u} />
      </div>

      <h2>Kde by bydlela</h2>
      <ul>
        <li>
          <b>Appka, Moje lodě → loď</b> (<code>app/src/app/lode/[lod].tsx</code>): u odjeté
          rozjížďky tlačítko <i>Sdílet kartu</i>, které otevře systémové sdílení s obrázkem
          na výšku.
        </li>
        <li>
          <b>Web, výsledky regaty</b>: obrázek na šířku jako <code>opengraph-image</code> u odkazu
          na loď v rozjížďce, takže poslaný odkaz se v chatu ukáže sám.
        </li>
        <li>
          <b>Obrázek dělá server</b> z téhož SVG, které vidíš tady. Trasu a obrys Orlíku už máme
          (<code>Features/Trasy</code>, <code>lib/orlik-obrys.ts</code>).
        </li>
      </ul>

      <h2>K rozhodnutí</h2>
      <ol>
        <li>
          <b>Kdy:</b> až po uznání výsledků (pořadí se nezmění), nebo hned po dojezdu
          s nápisem „předběžně"? Navrhuju až po uznání.
        </li>
        <li>
          <b>Komu:</b> jen lodi s trasou, nebo i bez ní, jen s umístěním a obrysem jezera?
          Navrhuju obojí, aby se nikdo necítil odstrčený.
        </li>
        <li>
          <b>Šedé stopy ostatních lodí:</b> nechat, nebo jen naše loď? Cizí stopy prozradí
          taktiku soupeřů, ale ukazují, že to byl závod.
        </li>
        <li>
          <b>Údaje dole:</b> čas, vzdálenost, průměr. Je průměr v uzlech pro Orlík správně,
          nebo raději km/h?
        </li>
      </ol>
    </main>
  );
}
