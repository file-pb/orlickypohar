import type { VerejnaTrat } from "@/lib/api";
import {
  dvaBody,
  nazevTypu,
  stranaPatri,
  type StranaPrvku,
  type SvetovaStrana,
  type TypPrvku,
} from "@/lib/trat";
import { spojniceTrati, type UzelTrati } from "@/lib/voda";
import { DLAZDICE, Z_NEJMENE, Z_NEJVIC, doPixelu } from "@/lib/mapa";
import { MAPA_LEM, MAPA_VYPLN, ZnakBoje } from "@/app/znak-boje";
import type { BarvaBoje, DruhZnaceni, TvarBoje } from "@/lib/boje";
import { TahMapky } from "@/app/tah-mapky";
import { odkazPohledu, type PohledMapky } from "@/lib/pohled-mapky";

/**
 * Prvek, jak ho mapka potřebuje. <b>Vlastní tvar schválně</b>: správa a web
 * dostávají z API dva různé tvary prvku (jeden s id a bodem navíc), a kdyby
 * si mapka vybrala jeden z nich, druhý by ji musel obelhat. Takhle oba
 * jenom popíšou, co mají, a mapka kreslí.
 */
export type PrvekNaMape = {
  klic: string | number;
  typ: TypPrvku;
  poradi: number;
  /** Jeden konec u bóje samotné, dva u prvku mezi dvěma konci. */
  konce: {
    nazev: string;
    sirka: number;
    delka: number;
    /** Jak bóje vypadá. U konce, který bóje není, chybí obojí. */
    barva?: BarvaBoje;
    tvar?: TvarBoje;
    /**
     * Čím je značka značená. <b>Bez tohohle kreslí mapa plavidlo jako
     * červenou bóji</b> — barvu ani tvar totiž nemá a kreslení by sáhlo
     * po výchozí. Závodník by pak hledal bóji, která tam neplave.
     */
    znaceni?: DruhZnaceni;
  }[];
  /** Druhý konec není bóje — kreslí se prázdným kolečkem. */
  /** Jen u startu: světová strana, podle které se kreslí šipka průjezdu. */
  smer?: SvetovaStrana;
  /**
   * Na kterém boku loď prvek míjí. Podle toho se spojnice u značky
   * zatočí, takže mapa říká i <b>kudy</b>, ne jen kam. U brány chybí
   * schválně — bok si volí posádka.
   */
  strana?: StranaPrvku;
};

/**
 * Mapka trati: bóje nad mapovým podkladem.
 *
 * <b>Zadání od Filipa (9. 10. 2026):</b> *„ja bych chtel videt mapku trati
 * s bojemi"* — a na dotaz, jestli to může být podklad z Mapy.cz nebo
 * Googlu, padla OpenStreetMap: nechce klíč ani účet s fakturací.
 *
 * <b>Dlaždice jdou přes náš server</b> (`/dlazdice/{z}/{x}/{y}`), stejně
 * jako radar ČHMÚ. Kdyby si je tahal prohlížeč, odešla by IP každého, kdo
 * obrazovku otevře, na cizí server. Zdroj se tím dá vyměnit na jednom
 * místě — přepnutí na Mapy.com je adresa a klíč, ne přepis téhle
 * komponenty.
 *
 * <b>Celé serverové, bez javascriptu.</b> Mapa se neposouvá ani
 * nepřibližuje, protože by to znamenalo mapovou knihovnu v prohlížeči a
 * zbytek správy javascript nemá. Výřez se spočítá z bójí: ukáže právě
 * trať a kus vody kolem.
 *
 * <b>Projekce je Web Mercator</b> (EPSG:3857), tedy tatáž, ve které jsou
 * dlaždice — bez toho by bóje nad podkladem seděly jen náhodou.
 */

/**
 * Šipka průjezdu. <b>Sever nahoře</b>, takže se úhel počítá od svislice
 * po směru hodinových ručiček — stejně jako na kompasu.
 */
function SipkaSmeru({ x, y, smer }: { x: number; y: number; smer: NonNullable<SvetovaStrana> }) {
  const stupne = { S: 0, SV: 45, V: 90, JV: 135, J: 180, JZ: 225, Z: 270, SZ: 315 }[smer];
  const d = 30;

  return (
    <g transform={`translate(${x} ${y}) rotate(${stupne})`}>
      {/* Kreslí se od uzlu ven, tedy odkud kam se startuje. Bílý lem
          jako u všeho ostatního — nad lesem by černá čára zmizela. */}
      <line
        x1={0}
        y1={0}
        x2={0}
        y2={-d}
        stroke="#1a1a1a"
        strokeWidth="3"
        strokeOpacity="0.9"
      />
      <polygon points={`0,${-d - 7} -5,${-d + 3} 5,${-d + 3}`} fill="#1a1a1a" />
    </g>
  );
}

/** Jak velký výřez se kreslí; výška se dopočítá podle tvaru trati. */
const SIRKA = 640;
const NEJVYSSI = 640;

/** Nejmenší plocha kolem trati, aby jedna bóje nebo těsný trojúhelník
 *  nevyšly na maximální přiblížení, kde není vidět nic než voda. */
const NEJMENSI_ROZPETI_M = 250;

const METRU_NA_STUPEN = 111_320;

/**
 * Co se píše k prvku na mapě. U značky jméno bóje, u dvoukoncového prvku
 * jeho druh — „start" říká víc než „start levý – start pravý".
 */
function popisekPrvku(p: PrvekNaMape) {
  // Jednokoncový prvek je ta bóje, takže se píše její jméno. U prvku mezi
  // dvěma konci říká víc jeho druh: „start" místo „start levý – start pravý".
  if (!dvaBody(p.typ)) return p.konce[0].nazev;
  if (p.typ === "Start") return "start";
  if (p.typ === "Cil") return "cíl";
  return nazevTypu(p.typ);
}

/** Hezké číslo pro měřítko: 10, 20, 50, 100, 200, 500 m… */
function kulateMetry(hrube: number) {
  const rad = 10 ** Math.floor(Math.log10(Math.max(hrube, 1)));
  const podil = hrube / rad;
  return (podil >= 5 ? 5 : podil >= 2 ? 2 : 1) * rad;
}

/**
 * Veřejný prvek trati na mapku. Jestli je druhý konec bóje, se ven
 * nevydává. <b>Je to tady, ne u stránky trati</b>, protože totéž
 * potřebuje i snímek tabule — dvě kopie převodu by se rozešly, jakmile
 * mapa začne kreslit něco nového.
 */
export function naMapu(p: VerejnaTrat["prvky"][number], i: number): PrvekNaMape {
  const konec = (k: NonNullable<VerejnaTrat["prvky"][number]["b"]>) => ({
    nazev: k.nazev,
    sirka: k.sirka,
    delka: k.delka,
    barva: k.barva,
    tvar: k.tvar,
    znaceni: k.znaceni,
  });

  const konce = [konec(p.a)];
  if (p.b) konce.push(konec(p.b));

  return { klic: i, typ: p.typ, poradi: p.poradi, konce, smer: p.smer, strana: p.strana };
}

export function MapkaTrati({
  prvky,
  kratce = false,
  pohled,
  zaklad,
}: {
  prvky: PrvekNaMape[];
  /** Jen uvedení zdroje, bez návodu ke čtení — správa trati (7. 12. 2026). */
  kratce?: boolean;
  /**
   * Přiblížení a posun (`?mapa=`). <b>Jen ve správě</b> (7. 12. 2026): s `zaklad` dostane mapka + a −, posun tahem
   * a bez javascriptu šipky. Veřejná trať a tabule ho nemají.
   */
  pohled?: PohledMapky;
  /** Adresa stránky bez `mapa=` — z ní se skládají odkazy přiblížení. */
  zaklad?: string;
}) {
  if (prvky.length === 0) return null;

  const vsechnyKonce = prvky.flatMap((p) => p.konce);
  const sirky = vsechnyKonce.map((b) => b.sirka);
  const delky = vsechnyKonce.map((b) => b.delka);
  const stredSirka = (Math.min(...sirky) + Math.max(...sirky)) / 2;
  const stredDelka = (Math.min(...delky) + Math.max(...delky)) / 2;
  const kosinus = Math.cos((stredSirka * Math.PI) / 180);

  // Rozpětí trati v metrech, s rezervou na popisky a kus vody kolem.
  const rozpetiM = Math.max(
    (Math.max(...sirky) - Math.min(...sirky)) * METRU_NA_STUPEN,
    (Math.max(...delky) - Math.min(...delky)) * METRU_NA_STUPEN * kosinus,
    NEJMENSI_ROZPETI_M,
  ) * 1.4;

  // Přiblížení, při kterém se rozpětí vejde do šířky výřezu. Metrů na pixel
  // je na rovníku 156543 a s šířkou se zmenšuje o kosinus.
  const naPixelPriZ0 = 156_543.03 * kosinus;
  const idealni = Math.log2((naPixelPriZ0 * SIRKA) / rozpetiM);
  const z0 = Math.max(Z_NEJMENE, Math.min(Z_NEJVIC, Math.floor(idealni)));
  // Přiblížení po celých stupních dlaždic, ať mapa zůstane ostrá; nejvýš
  // o tři a nikdy za nejbližší stupeň, který dlaždice mají.
  const priblizitNejvic = zaklad ? Math.min(3, Z_NEJVIC - z0) : 0;
  const pribl = Math.max(0, Math.min(priblizitNejvic, pohled?.pribl ?? 0));
  const z = z0 + pribl;
  const dx = pribl > 0 ? (pohled?.dx ?? 0) : 0;
  const dy = pribl > 0 ? (pohled?.dy ?? 0) : 0;

  // Přiblížení míří na bóji, ne do středu výřezu: střed obdélníku kolem
  // trati padne u zahnuté trati na pevninu (Izolepa, trať 4). Vezme se
  // uzel prvku nejbližší těžišti všech uzlů — vždycky je to místo, kudy
  // vede dráha.
  const uzlyPrvku = prvky.filter((p) => p.konce.length > 0).map((p) => ({
    sirka: p.konce.reduce((s, k) => s + k.sirka, 0) / p.konce.length,
    delka: p.konce.reduce((s, k) => s + k.delka, 0) / p.konce.length,
  }));
  const tezSirka = uzlyPrvku.reduce((s, u) => s + u.sirka, 0) / uzlyPrvku.length;
  const tezDelka = uzlyPrvku.reduce((s, u) => s + u.delka, 0) / uzlyPrvku.length;
  const cilPriblizeni = uzlyPrvku.reduce((a, b) =>
    (a.sirka - tezSirka) ** 2 + ((a.delka - tezDelka) * kosinus) ** 2 <=
    (b.sirka - tezSirka) ** 2 + ((b.delka - tezDelka) * kosinus) ** 2
      ? a
      : b,
  );
  const stredTrati =
    pribl > 0 ? doPixelu(cilPriblizeni.sirka, cilPriblizeni.delka, z) : doPixelu(stredSirka, stredDelka, z);
  const stred = { x: stredTrati.x + dx, y: stredTrati.y + dy };
  const naPlatno = (sirka: number, delka: number) => {
    const p = doPixelu(sirka, delka, z);
    return { x: p.x - stred.x + SIRKA / 2, y: p.y - stred.y };
  };

  // Prvek se kreslí svými konci a **uzlem** — tím místem, kterým vede
  // dráha. U značky je to ona sama, u brány a čáry **střed mezi konci**.
  // Dřív vedla spojnice z konce na konec, takže kreslila start jako nohu
  // trati (Filip, 9. 10. 2026).
  const body = prvky.map((prvek) => {
    const k = prvek.konce.map((x) => ({ ...x, ...naPlatno(x.sirka, x.delka) }));
    const uzel = {
      x: k.reduce((s, x) => s + x.x, 0) / k.length,
      y: k.reduce((s, x) => s + x.y, 0) / k.length,
    };
    return { prvek, konce: k, uzel };
  });

  // Výška podle toho, jak je trať vysoká — ať se nekreslí pás vody navíc.
  // Počítá se z celé trati, ne z přiblíženého výřezu: přiblížení nesmí
  // mapku natáhnout.
  const stred0 = doPixelu(stredSirka, stredDelka, z0);
  const rozpetiY =
    Math.max(...vsechnyKonce.map((k) => Math.abs(doPixelu(k.sirka, k.delka, z0).y - stred0.y))) * 2 + 120;
  const vyska = Math.round(Math.min(NEJVYSSI, Math.max(320, rozpetiY)));
  const posunute = body.map((b) => ({
    ...b,
    konce: b.konce.map((k) => ({ ...k, y: k.y + vyska / 2 })),
    uzel: { ...b.uzel, y: b.uzel.y + vyska / 2 },
  }));

  // Dlaždice, které výřez překrývají. Levý horní roh výřezu ve světě:
  const levo = stred.x - SIRKA / 2;
  const nahore = stred.y - vyska / 2;
  const naSvete = 2 ** z;
  const odX = Math.floor(levo / DLAZDICE);
  const doX = Math.floor((levo + SIRKA) / DLAZDICE);
  const odY = Math.floor(nahore / DLAZDICE);
  const doY = Math.floor((nahore + vyska) / DLAZDICE);

  const dlazdice: { klic: string; cesta: string; x: number; y: number }[] = [];
  for (let tx = odX; tx <= doX; tx++) {
    for (let ty = odY; ty <= doY; ty++) {
      if (tx < 0 || ty < 0 || tx >= naSvete || ty >= naSvete) continue;
      dlazdice.push({
        klic: `${z}-${tx}-${ty}`,
        cesta: `/dlazdice/${z}/${tx}/${ty}`,
        x: tx * DLAZDICE - levo,
        y: ty * DLAZDICE - nahore,
      });
    }
  }

  // <b>Start a cíl bývají tytéž dvě bóje</b> a dřív se jejich popisky
  // kreslily přes sebe, takže na mapě stálo nečitelné „15cíl". Prvky se
  // stejným uzlem se proto kreslí jednou a popisek se spojí: „1. start ·
  // 5. cíl". Je to i pravda o vodě — stojí tam jedna čára, ne dvě.
  const skupiny = [
    ...posunute
      .reduce((m, b) => {
        const klic = `${b.uzel.x.toFixed(0)},${b.uzel.y.toFixed(0)}`;
        return m.set(klic, [...(m.get(klic) ?? []), b]);
      }, new Map<string, typeof posunute>())
      .values(),
  ].map((clenove) => {
    const podlePoradi = [...clenove].sort((a, b) => a.prvek.poradi - b.prvek.poradi);
    return { ...podlePoradi[0], clenove: podlePoradi };
  });

  const vPoradi = [...posunute].sort((a, b) => a.prvek.poradi - b.prvek.poradi);

  const metruNaPixel = naPixelPriZ0 / 2 ** z;

  // <b>Spojnice vede po vodě, ne přímo</b> (Filip, 11. 10. 2026: *„ta rovná
  // spojnice je hloupá, naznak trati působí přirozeněji"*). Orlík je
  // zatopené údolí, takže přímka mezi bójemi vede přes kopec častěji, než
  // by člověk řekl — naměřené podíly jsou v `lib/voda.ts`. Kde se cesta po
  // vodě nenajde, čára chybí: *„pokud by to byl problém, tak raději bez
  // čáry"*.
  const uzly: UzelTrati[] = vPoradi.map((b) => ({
    poloha: {
      sirka: b.konce.reduce((s, k) => s + k.sirka, 0) / b.konce.length,
      delka: b.konce.reduce((s, k) => s + k.delka, 0) / b.konce.length,
    },
    // Bok jen u typů, kterým patří. U brány ho data mít nemají, a kdyby
    // ho přesto přinesla, mapa by kreslila rozhodnutí, které nikdo neudělal.
    bok: stranaPatri(b.prvek.typ) ? b.prvek.strana ?? null : null,
    // Jen u otočné bóje se opravdu točí. Průjezdní se mine a odskok taky.
    otaci: b.prvek.typ === "OtocnaBoje",
  }));
  const tahy = spojniceTrati(uzly, metruNaPixel).map((tah) =>
    tah
      .map((p) => {
        const q = naPlatno(p.sirka, p.delka);
        return `${q.x.toFixed(1)},${(q.y + vyska / 2).toFixed(1)}`;
      })
      .join(" "),
  );
  const meritkoM = kulateMetry((SIRKA / 4) * metruNaPixel);
  const meritkoPx = meritkoM / metruNaPixel;

  const popis = vPoradi
    .map((b) => `${b.prvek.poradi}. ${nazevTypu(b.prvek.typ)} ${b.konce.map((k) => k.nazev).join(" – ")}`)
    .join(", ");

  return (
    <figure className={`mapka-trati${zaklad ? " s-pohledem" : ""}`} id={zaklad ? "mapka" : undefined}>
      {/* Klíč s pohledem: nový výřez ze serveru zahodí posun z tahu. */}
      <TahMapky key={`${pribl},${dx},${dy}`} zaklad={zaklad} pohled={{ pribl, dx, dy }} sirka={SIRKA}>
      <svg
        viewBox={`0 0 ${SIRKA} ${vyska}`}
        role="img"
        aria-labelledby="mapka-nazev mapka-popis"
        className="mapka"
      >
        <title id="mapka-nazev">Mapka trati</title>
        <desc id="mapka-popis">
          {`Bóje v pořadí: ${popis}. Sever je nahoře, měřítko ${meritkoM} m.`}
        </desc>

        {dlazdice.map((d) => (
          <image
            key={d.klic}
            href={d.cesta}
            x={d.x}
            y={d.y}
            width={DLAZDICE}
            height={DLAZDICE}
          />
        ))}

        {/* <b>Kotvy pro odkaz „na mapě" ze seznamu prvků.</b> Jeden
            neviditelný kroužek na prvek; `:target` z něj udělá obroučku a
            prohlížeč na něj odroluje. Bez javascriptu, takže to funguje
            i tam, kde ho stránka nemá. */}
        {posunute.map((b) => (
          <circle
            key={`kotva-${b.prvek.klic}`}
            id={`prvek-${b.prvek.klic}`}
            className="kotva-prvku"
            cx={b.uzel.x}
            cy={b.uzel.y}
            r={18}
            fill="none"
          />
        ))}

        {/* Spojnice v pořadí objíždění, po vodě a u značek s obloučkem na
            tu stranu, kterou se míjí. Čárkovaná a tenká schválně: je to
            pořadí a hrubá cesta, ne vytyčená dráha — loď křižuje a u břehu
            nejede. Tahů je víc než jeden, kdykoli nějaká noha cestu
            nenajde; tam čára prostě chybí. */}
        {tahy.map((body, i) => (
          <polyline
            key={`spojnice-${i}`}
            points={body}
            fill="none"
            stroke="#c1121f"
            strokeWidth="1.75"
            strokeDasharray="7 5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}

        {/* Čára a brána jako **plná úsečka mezi konci**: tohle je ta čára,
            ne noha trati. Dráha výš se jí dotýká uprostřed.
            Šipku směru průjezdu schválně nekreslíme — směr v datech zatím
            není a vymyslet si ho by byla přesně ta lež, kvůli které prvky
            vznikly. */}
        {skupiny
          .filter((b) => b.konce.length === 2)
          .map((b) => (
            <line
              key={`konce-${b.prvek.klic}`}
              x1={b.konce[0].x}
              y1={b.konce[0].y}
              x2={b.konce[1].x}
              y2={b.konce[1].y}
              stroke="#1a1a1a"
              strokeWidth="2.5"
              strokeOpacity="0.85"
            />
          ))}

        {skupiny.map((b) => (
          <g key={b.prvek.klic}>
            {/* Bílý lem, ať je konec vidět nad vodou i nad lesem. */}
            {/* Každý konec je značka, i plavidlo a molo — ty mají svůj
                tvar podle značení. Prázdné kolečko pro „něco, co není
                bóje" tu bývalo do doby, než značení existovalo. */}
            {b.konce.map((k, i) => (
              <ZnakBoje
                key={i}
                x={k.x}
                y={k.y}
                barva={k.barva}
                tvar={k.tvar}
                znaceni={k.znaceni}
                vychoziVypln={MAPA_VYPLN}
                lem={MAPA_LEM}
              />
            ))}
            {/* Šipka průjezdu u startu. Dřív se nekreslila vůbec, protože
                směr v datech nebyl a vymyslet si ho by byla lež; od
                10. 10. 2026 ho prvek nese. */}
            {b.prvek.smer && <SipkaSmeru x={b.uzel.x} y={b.uzel.y} smer={b.prvek.smer} />}
            {/* Popisek u uzlu, tedy tam, kudy se pluje. */}
            <text
              x={b.uzel.x}
              y={b.uzel.y - 15}
              textAnchor="middle"
              fontSize="14"
              fill="#1a1a1a"
              stroke="#fff"
              strokeWidth="3.5"
              paintOrder="stroke"
            >
              {b.clenove.map((c) => `${c.prvek.poradi}. ${popisekPrvku(c.prvek)}`).join(" · ")}
            </text>
          </g>
        ))}

        {/* Měřítko. Bez něj je mapka bez rozměru jen obrázek. */}
        <g stroke="#1a1a1a" strokeWidth="2" fill="#1a1a1a">
          <line x1={16} y1={vyska - 16} x2={16 + meritkoPx} y2={vyska - 16} />
          <line x1={16} y1={vyska - 21} x2={16} y2={vyska - 11} />
          <line x1={16 + meritkoPx} y1={vyska - 21} x2={16 + meritkoPx} y2={vyska - 11} />
          <text
            x={16 + meritkoPx / 2}
            y={vyska - 23}
            textAnchor="middle"
            fontSize="12"
            stroke="#fff"
            strokeWidth="3"
            paintOrder="stroke"
          >
            {meritkoM} m
          </text>
        </g>
      </svg>
      </TahMapky>

      {zaklad && (
        <div className="mapka-ovladani">
          {pribl < priblizitNejvic ? (
            <a href={odkazPohledu(zaklad, { pribl: pribl + 1, dx: dx * 2, dy: dy * 2 })} aria-label="Přiblížit">+</a>
          ) : (
            <span aria-disabled="true">+</span>
          )}
          {pribl > 0 ? (
            <a href={odkazPohledu(zaklad, { pribl: pribl - 1, dx: dx / 2, dy: dy / 2 })} aria-label="Oddálit">−</a>
          ) : (
            <span aria-disabled="true">−</span>
          )}
        </div>
      )}
      {zaklad && pribl > 0 && (
        <>
          <a className="mapka-cela" href={odkazPohledu(zaklad, { pribl: 0, dx: 0, dy: 0 })}>
            celá trať
          </a>
          {/* Šipky jen bez javascriptu; s ním se přiblížená mapa
              posouvá tahem (TahMapky). */}
          <noscript>
            {(
              [
                ["s-n", "▲", 0, -1, "Posunout na sever"],
                ["s-s", "▼", 0, 1, "Posunout na jih"],
                ["s-z", "◀", -1, 0, "Posunout na západ"],
                ["s-v", "▶", 1, 0, "Posunout na východ"],
              ] as const
            ).map(([trida, znak, sx, sy, nazev]) => (
              <a
                key={trida}
                className={`mapka-sipka ${trida}`}
                aria-label={nazev}
                href={odkazPohledu(zaklad, { pribl, dx: dx + (sx * SIRKA) / 3, dy: dy + (sy * vyska) / 3 })}
              >
                {znak}
              </a>
            ))}
          </noscript>
        </>
      )}

      {/* Uvedení zdroje chtějí pravidla OSM a je to i slušnost. */}
      <figcaption className="detail">
        Podklad{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          © přispěvatelé OpenStreetMap
        </a>
        .{" "}
        {/* Návod ke čtení mapy. <b>Vlastní značka</b>, protože na tabuli
            se schovává: televize je pasivní plocha, kde se nečte souvislý
            text a odkaz u bóje stejně nikdo nerozklikne. Uvedení zdroje
            zůstává — to chtějí pravidla OSM. */}
        {!kratce && <span className="navod">
          Sever nahoře. Mapka se neposouvá — ukazuje právě trať a kus vody
          kolem; kde přesně bóje leží, otevře odkaz na mapu u každé z nich.
        </span>}
      </figcaption>
    </figure>
  );
}
