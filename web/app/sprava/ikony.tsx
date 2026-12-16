/**
 * Piktogramy správy regaty: řízení rozjížděk a karta přihlášek (makety
 * `docs/makety/rizeni-rozjizdek.html` a `karta-prihlasek.html`). Bydlí ve
 * `sprava/`, protože je kreslí dvě obrazovky — třetí kopie by nevznikla.
 * Jeden sprite na stránku, ikony přes `<use>` — bez javascriptu a bez
 * opakování cest v každé kartě.
 */
const CESTY = {
  trat: <><path d="M5 19 12 5l7 14z" strokeDasharray="3 2.5" /><circle cx="12" cy="5" r="2.2" /><circle cx="5" cy="19" r="2.2" /><circle cx="19" cy="19" r="2.2" /></>,
  start: <><path d="M6 21V4" /><path d="M6 4h11l-2.5 4L17 12H6" /></>,
  cil: <><path d="M5 21V4" /><rect x="5" y="4" width="14" height="9" /><path d="M5 8.5h14M9.7 4v9M14.3 4v9" /></>,
  vysledky: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8.5 8h7M8.5 12h7M8.5 16h4" /></>,
  zamek: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  ty: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>,
  hodiny: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  plachta: <><path d="M11 3v15H4z" /><path d="M13 6l6 12h-6z" /><path d="M3 21h18" /></>,
  kladivko: <><path d="m14 4 6 6M11 7l6 6M12.5 5.5l-4 4 6 6 4-4" /><path d="M8.5 12.5 3 18l3 3 5.5-5.5" /></>,
  hotovo: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  lupa: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5M8 10.5h5M10.5 8v5" /></>,
  papir: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5" /></>,
  zrus: <><circle cx="12" cy="12" r="9" /><path d="m8 8 8 8M16 8l-8 8" /></>,
  kotva: <><circle cx="12" cy="5" r="2" /><path d="M12 7v14M8 11h8M5 14a7 7 0 0 0 14 0" /></>,
  oprava: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  pohar: <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9.5 17h5v4h-5z" /></>,
  zpet: <><path d="M4 12a8 8 0 1 0 2.5-5.8" /><path d="M4 4v4h4" /></>,
  odpojit: <><path d="M9 15 15 9" /><path d="M10 6.5 12.5 4a4 4 0 0 1 5.5 5.5L15.5 12M8.5 12 6 14.5A4 4 0 0 0 11.5 20l2.5-2.5" /><path d="M3 3l3 3M18 18l3 3" /></>,
  lod: <><path d="M12 3v13" /><path d="M12 4 5 14h7z" /><path d="M13 7l5 7h-5z" /><path d="M3 17h18l-2.5 3.5h-13z" /></>,
  penize: <><circle cx="12" cy="12" r="9" /><path d="M15 9.2c-.6-.8-1.7-1.2-3-1.2-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.3 0-2.4-.4-3-1.2M12 6v2M12 16v2" /></>,
  telefon: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  qr: <><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4" /></>,
  souhlas: <><path d="M6 3h9l4 4v14H6z" /><path d="m9 14 2 2 4-4" /></>,
  signal: <><circle cx="12" cy="12" r="2" /><path d="M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8" /></>,
  // Lodě na vodě (DR16): stavy lodi piktogramem na řádku.
  "signal-ne": <><circle cx="12" cy="12" r="2" /><path d="M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8" /><path d="M3 3l18 18" /></>,
  "dve-mista": <><path d="M7 21s-4-4.4-4-7.3a4 4 0 0 1 8 0C11 16.6 7 21 7 21z" /><path d="M17 14s-4-4.4-4-7.3a4 4 0 0 1 8 0C21 9.6 17 14 17 14z" /><path d="M9.5 18.5 14.5 14" strokeDasharray="1.5 2" /></>,
  podvrh: <><path d="M12 22s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z" /><path d="M12 6.5v4.5M12 14v.01" /></>,
  "telefon-ne": <><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /><path d="M3 3l18 18" /></>,
  baterie: <><rect x="2" y="7" width="18" height="10" rx="2" /><path d="M22 10.5v3" /><rect x="4.5" y="9.5" width="3" height="5" fill="currentColor" stroke="none" /></>,
  obalka: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  // Osa regaty v Kalendáři (NA13): zastávka Termín.
  kalendar: <><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M4 10h16M8.5 3v4M15.5 3v4" /></>,
  pridat: <path d="M12 5v14M5 12h14" />,
} as const;

export type Ikona = keyof typeof CESTY;

/** Sprite. Stačí jednou na stránce, kdekoliv. */
export function SpriteIkon() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      {Object.entries(CESTY).map(([id, cesta]) => (
        <symbol key={id} id={`rz-${id}`} viewBox="0 0 24 24">
          {cesta}
        </symbol>
      ))}
    </svg>
  );
}

export function I({ n, className }: { n: Ikona; className?: string }) {
  return (
    <svg className={`rz-i${className ? ` ${className}` : ""}`} aria-hidden="true" focusable="false">
      <use href={`#rz-${n}`} />
    </svg>
  );
}
