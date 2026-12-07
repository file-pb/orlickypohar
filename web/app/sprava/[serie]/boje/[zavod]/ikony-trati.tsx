/**
 * Piktogramy karty trati (maketa `docs/makety/karta-trati.html`). Stejný
 * jazyk jako karta rozjížďky (`vysledky/[zavod]/ikony.tsx`) a stejná třída
 * `rz-i`, jen vlastní sprite s předponou `tr-`: obrazovka trati potřebuje
 * bóji, hlášení a razítko, rozjížďka ne.
 */
const CESTY = {
  trat: <><path d="M5 19 12 5l7 14z" strokeDasharray="3 2.5" /><circle cx="12" cy="5" r="2.2" /><circle cx="5" cy="19" r="2.2" /><circle cx="19" cy="19" r="2.2" /></>,
  start: <><path d="M6 21V4" /><path d="M6 4h11l-2.5 4L17 12H6" /></>,
  cil: <><path d="M5 21V4" /><rect x="5" y="4" width="14" height="9" /><path d="M5 8.5h14M9.7 4v9M14.3 4v9" /></>,
  boje: <><path d="M8 17a4 4 0 0 1 8 0z" /><path d="M12 13V5M12 5l4 2-4 2" /><path d="M3 20c2-1 4-1 6 0s4 1 6 0 4-1 6 0" /></>,
  hlas: <><path d="M4 10v4h3l7 4V6L7 10z" /><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11" /></>,
  zamek: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  odemceno: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 7.5-2" /></>,
  ty: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>,
  rozhodci: <><circle cx="12" cy="7" r="3.5" /><path d="M5 21c0-3.8 3.1-6.5 7-6.5s7 2.7 7 6.5" /><path d="M15.5 14.8 12 21l-3.5-6.2" /></>,
  plachta: <><path d="M11 3v15H4z" /><path d="M13 6l6 12h-6z" /><path d="M3 21h18" /></>,
  oko: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  okoNe: <><path d="M2 12s3.6-7 10-7c2 0 3.7.7 5.1 1.6M22 12s-3.6 7-10 7c-2 0-3.7-.7-5.1-1.6" /><path d="M3 3l18 18" /></>,
  razitko: <><path d="M9 3h6l-1 7h-4z" /><path d="M5 14h14v4H5zM4 21h16" /></>,
  hotovo: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  vratit: <><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></>,
  odpojit: <><path d="M9 15 15 9" /><path d="M10 6.5 12.5 4a4 4 0 0 1 5.5 5.5L15.5 12M8.5 12 6 14.5A4 4 0 0 0 11.5 20l2.5-2.5" /><path d="M3 3l3 3M18 18l3 3" /></>,
  kos: <path d="M4 7h16M10 7V4h4v3M6 7l1 14h10l1-14" />,
  navazuje: <><path d="M4 7h10M10 3l4 4-4 4" /><path d="M20 17H10M14 13l-4 4 4 4" /></>,
  lupa: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 5 5" /></>,
} as const;

export type IkonaTrati = keyof typeof CESTY;

/** Sprite. Stačí jednou na stránce. */
export function SpriteTrati() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      {Object.entries(CESTY).map(([id, cesta]) => (
        <symbol key={id} id={`tr-${id}`} viewBox="0 0 24 24">
          {cesta}
        </symbol>
      ))}
    </svg>
  );
}

export function IT({ n }: { n: IkonaTrati }) {
  return (
    <svg className="rz-i" aria-hidden="true" focusable="false">
      <use href={`#tr-${n}`} />
    </svg>
  );
}
