import { MAPA_LEM, MAPA_VYPLN, ZnakBoje } from "@/app/znak-boje";
import type { BarvaBoje, DruhZnaceni, TvarBoje } from "@/lib/boje";
import { NAZVY_SMERU, type SvetovaStrana } from "@/lib/trat";
import type { Stopa, TypStavby } from "@/lib/stavba-prvku";

/** Značka v náhledu. `cekajici` je ta, kterou stavitel teprve pípne. */
export type ZnackaNahledu = {
  barva?: BarvaBoje;
  tvar?: TvarBoje;
  znaceni?: DruhZnaceni;
  /** Jak se té značce říká — do popisku a tím i do `aria-label`. */
  jmeno: string;
  cekajici?: boolean;
};

const STUPNE: Record<NonNullable<SvetovaStrana>, number> = {
  S: 0,
  SV: 45,
  V: 90,
  JV: 135,
  J: 180,
  JZ: 225,
  Z: 270,
  SZ: 315,
};

/** Kde v náhledu značky stojí. Schematicky, ne podle souřadnic. */
function mista(typ: TypStavby, stopa: Stopa | null = null): { x: number; y: number; r: number }[] {
  if (typ.body.length === 1) return [{ x: 170, y: 100, r: 13 }];
  // <b>Odskoková leží na straně, kam se z otočné odskakuje</b> (Filip,
  // video 4. 12. 2026: *„odskok po levoboku… ta větší bojka by měla být
  // vpravo, a odskok je doleva"*). Po pravoboku vpravo, po levoboku
  // zrcadlově vlevo — dřív stála vpravo u obou.
  if (typ.id === "Odskok")
    return stopa === "otocLevobok"
      ? [
          { x: 190, y: 96, r: 12 },
          { x: 144, y: 118, r: 7 },
        ]
      : [
          { x: 150, y: 96, r: 12 },
          { x: 196, y: 118, r: 7 },
        ];
  return [
    { x: 96, y: 100, r: 12 },
    { x: 244, y: 100, r: 12 },
  ];
}

/** Stopa lodi a hrot šipky pro daný předpis. */
function stopaPodle(stopa: Stopa): {
  d: string;
  hrot: string;
  vetve?: [string, string];
  hroty?: [string, string];
} | null {
  switch (stopa) {
    // Levobok a pravobok jsou zrcadlení přes svislou osu náhledu.
    // Zrcadlit se musí: je to právě ta jedna věc, kterou se ty dva
    // předpisy liší, a na obrázku se pozná jedině tím, po které ruce
    // lodi značka zůstane. Příjezd zprava nebo zleva přitom nic netvrdí
    // — směr příjezdu určuje předchozí prvek, ne tenhle.
    case "otocLevobok":
      return {
        d: "M 222 190 L 222 100 Q 222 42 170 42 Q 118 42 118 100 L 118 150",
        hrot: "translate(118,158) rotate(180)",
      };
    case "otocPravobok":
      return {
        d: "M 118 190 L 118 100 Q 118 42 170 42 Q 222 42 222 100 L 222 150",
        hrot: "translate(222,158) rotate(180)",
      };
    case "mineLevobok":
      return {
        d: "M 228 188 Q 250 40 90 55",
        hrot: "translate(90,55) rotate(-95)",
      };
    case "minePravobok":
      return {
        d: "M 112 188 Q 90 40 250 55",
        hrot: "translate(250,55) rotate(95)",
      };
    case "mezi":
      return { d: "M 170 180 L 170 32", hrot: "translate(170,32) rotate(0)" };
    case "branaOtocna":
      return {
        d: "M 170 180 L 170 118",
        hrot: "",
        vetve: ["M 170 118 Q 150 48 96 46 Q 46 46 48 108", "M 170 118 Q 190 48 244 46 Q 294 46 292 108"],
        hroty: ["translate(48,116) rotate(180)", "translate(292,116) rotate(180)"],
      };
    case "dotek":
      return {
        d: "M 106 180 Q 170 132 170 104 Q 170 132 234 180",
        hrot: "translate(234,180) rotate(135)",
      };
    case "startSipka":
      // Šipka vede z poloviny linie ven: start je místo, odkud se vyráží.
      return { d: "M 170 100 L 170 36", hrot: "translate(170,32) rotate(0)" };
    case "cilSipka":
      // Hrotem do poloviny linie: cíl je místo, kam se doplouvá.
      return { d: "M 170 180 L 170 112", hrot: "translate(170,108) rotate(0)" };
    default:
      return null;
  }
}

/**
 * Náhled prvku, který se zrovna zadává (Filip, 10. 10. 2026: *„u toho
 * wizzardu by mohl být takový malý cartoon náhled toho prvku, co
 * zadávám"*).
 *
 * <b>Je to kontrola, ne ozdoba.</b> Ukazuje, co zadání znamená: kterou
 * stranou se to jede a kudy loď projede. Slovy se to plete — hlavně
 * u startu a cíle, kde šipka jednou vede z linie ven a podruhé do ní.
 *
 * <para>
 * <b>Kreslí se schematicky, ne podle souřadnic.</b> Skutečnou polohu
 * ukazuje mapa; tenhle obrázek má ukázat tvar pravidla, a ten je stejný,
 * ať je brána široká deset metrů nebo sto.
 * </para>
 *
 * <para>
 * <b>U otočné brány se nekreslí jedna správná stopa, ale dvě
 * přerušované.</b> Stranu, okolo které se loď otočí, si volí posádka
 * (Filip, 10. 10. 2026) — jedna plná čára by tvrdila něco, co rozhodčí
 * neurčil.
 * </para>
 */
export function NahledPrvku({
  typ,
  stopa,
  znacky,
  smer,
  popisek,
}: {
  typ: TypStavby;
  /** Jak se to jede. `null`, dokud předpis není zvolený. */
  stopa: Stopa | null;
  /** Značky v pořadí, v jakém se pípají. Kratší pole = ještě se staví. */
  znacky: ZnackaNahledu[];
  smer: SvetovaStrana;
  popisek: string;
}) {
  const kde = mista(typ, stopa);
  const dvoubodovy = kde.length === 2;
  const kresba = stopa ? stopaPodle(stopa) : null;
  const otoceni =
    smer && (stopa === "startSipka" || stopa === "cilSipka")
      ? `rotate(${STUPNE[smer]} 170 100)`
      : undefined;

  return (
    <figure className="nahled-prvku">
      <svg viewBox="0 0 340 200" role="img" aria-label={popisek}>
        <rect x="0" y="0" width="340" height="200" className="hladina" />

        {/* Čára mezi značkami. Čárkovaně, protože to není nic ve vodě —
            je to jen spojnice, kterou si loď domyslí. */}
        {dvoubodovy && znacky.length === 2 && (
          <line
            x1={kde[0].x}
            y1={kde[0].y}
            x2={kde[1].x}
            y2={kde[1].y}
            className="linie"
          />
        )}

        {kresba && (
          <g transform={otoceni}>
            <path d={kresba.d} className="stopa" />
            {kresba.hrot && (
              <g transform={kresba.hrot}>
                <path d="M 0 -10 L 7 6 L -7 6 Z" className="hrot" />
              </g>
            )}
            {kresba.vetve?.map((d, i) => (
              <path key={i} d={d} className="stopa vetev" />
            ))}
            {kresba.hroty?.map((t, i) => (
              <g key={i} transform={t}>
                <path d="M 0 -8 L 6 5 L -6 5 Z" className="hrot vetev" />
              </g>
            ))}
          </g>
        )}

        {kde.map((m, i) => {
          const z = znacky[i];
          if (!z) return null;
          return (
            <g key={i} opacity={z.cekajici ? 0.45 : 1}>
              <ZnakBoje
              x={m.x}
              y={m.y}
              r={m.r}
              barva={z.barva}
              tvar={z.tvar}
              znaceni={z.znaceni}
              plasticita="odlesk"
              vychoziVypln={MAPA_VYPLN}
              lem={MAPA_LEM}
            />
            </g>
          );
        })}
      </svg>
      <figcaption>
        {popisek}
        {smer && (stopa === "startSipka" || stopa === "cilSipka") && (
          <> · {NAZVY_SMERU[smer]}</>
        )}
      </figcaption>
    </figure>
  );
}

/**
 * <b>Piktogram průjezdu</b> do řádky seznamu trati — týž obrázek jako
 * v appce (`app/src/components/nahled-prvku.tsx`, varianta A seznamu,
 * Filip, 4. 12. 2026). Malý čtvereček na ose: jen tvar pravidla, bez
 * skutečných značek. Ty stojí v řádce vpravo zvlášť, malé, se svou barvou.
 *
 * Kreslí se z týchž míst a stop jako velký náhled, takže co ukazuje
 * průvodce, to ukazuje i seznam.
 */
export function PiktogramPrvku({ typ, stopa }: { typ: TypStavby; stopa: Stopa | null }) {
  const kde = mista(typ, stopa);
  const kresba = stopa ? stopaPodle(stopa) : null;
  return (
    <svg className="piktogram-prvku" viewBox="0 0 340 200" aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="340" height="200" rx="18" className="hladina" />
      {kde.length === 2 && (
        <line x1={kde[0].x} y1={kde[0].y} x2={kde[1].x} y2={kde[1].y} className="linie" />
      )}
      {kresba && (
        <g>
          <path d={kresba.d} className="stopa" />
          {kresba.hrot && (
            <g transform={kresba.hrot}>
              <path d="M 0 -18 L 13 10 L -13 10 Z" className="hrot" />
            </g>
          )}
          {kresba.vetve?.map((d, i) => (
            <path key={i} d={d} className="stopa vetev" />
          ))}
          {kresba.hroty?.map((h, i) => (
            <g key={i} transform={h}>
              <path d="M 0 -15 L 11 8 L -11 8 Z" className="hrot" />
            </g>
          ))}
        </g>
      )}
      {kde.map((m, i) => (
        <ZnakBoje key={i} x={m.x} y={m.y} r={m.r} vychoziVypln={MAPA_VYPLN} lem={MAPA_LEM} />
      ))}
    </svg>
  );
}
