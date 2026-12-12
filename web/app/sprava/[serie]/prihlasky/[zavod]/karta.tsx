import type { CSSProperties } from "react";
import Link from "@/app/sprava/odkaz";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { I, type Ikona } from "@/app/sprava/ikony";
import {
    STAVY_UCASTI,
    potrebujeDuvod,
    skupinaStavu,
    type LodNaZastavce,
    type StavUcasti,
} from "@/lib/prihlasky";
import type { PolohaLodi } from "@/lib/polohy";
import { kodKOpsani } from "@/lib/kod-k-opsani";
import {
    doAppkyAkce,
    qrNaRegatuAkce,
    smazAkce,
    vyradZPosadkyAkce,
    startovneAkce,
    stavLodiAkce,
    zapsatProvereneAkce,
} from "./akce";

/**
 * Karta přihlášek obrazem (Filip, 7. 12. 2026; maketa
 * `docs/makety/karta-prihlasek.html`). Stejný jazyk jako karta rozjížďky:
 * osa se zastávkami, piktogramy s `title` místo odstavců, „na koho se
 * čeká" a tlačítko jen tam, kde má pořadatel úkol.
 *
 * Tři cesty lodi: <b>přihláška → zapsaná → na místě</b>. „Na místě" je
 * v API `Potvrzena` (prezence), „zapsaná" `Prihlasena`. Odbočky jsou dvě:
 * vrácená kapitánovi k doplnění a mimo závod.
 *
 * Tracker a baterie jsou <b>jen stav</b>: tady se neovládají. Klíče
 * vydává kapitán z appky, polohu ukazuje tracker.
 */

/** Telefony lodi z veřejné účasti (to, co kreslí tabule). */
export type Telefony = { telefonu: number; baterie: (number | null)[] };

type Druh = "ty" | "zap" | "ok" | "vr" | "mimo";

/** Kam loď na ose patří. Vyloučená stojí mimo: startovat už nebude. */
export function druh(stav: StavUcasti): Druh {
    if (stav === "Pozadavek") return "ty";
    if (stav === "Prihlasena") return "zap";
    if (stav === "Potvrzena") return "ok";
    if (stav === "KDoplneni") return "vr";
    return "mimo";
}

const POPIS_DRUHU: Record<Druh, string> = {
    ty: "přihláška, čeká na tebe",
    zap: "zapsaná, čeká se na loď",
    ok: "na místě, startuje",
    vr: "u kapitána k doplnění",
    mimo: "mimo závod",
};

const PORADI: Druh[] = ["ty", "zap", "ok", "vr", "mimo"];

/** Lodička ve flotile a v legendě osy. */
function Lodicka({ d, title }: { d: Druh; title?: string }) {
    return (
        <svg
            className={`rz-i rp-l rp-l-${d}`}
            role={title ? "img" : undefined}
            aria-hidden={title ? undefined : true}
        >
            {title && <title>{title}</title>}
            <use href="#rz-lod" />
        </svg>
    );
}

function sklonuj(n: number, jedna: string, dve: string, pet: string) {
    return n === 1 ? jedna : n >= 2 && n <= 4 ? dve : pet;
}

/* ------------------------------------------------------------------ */
/* Schéma: osa, odbočky, flotila po kategoriích, tracker                */
/* ------------------------------------------------------------------ */

export function Schema({
    lode,
    kategorie,
    polohy,
    telefony,
    tracker,
}: {
    lode: LodNaZastavce[];
    kategorie: string[];
    /** Polohy podle id lodi. `null` = tracker se nepodařilo přečíst. */
    polohy: Map<number, PolohaLodi> | null;
    telefony: Map<string, Telefony>;
    tracker: string;
}) {
    const sStavem = lode.filter(
        (l): l is LodNaZastavce & { stav: StavUcasti } => !!l.stav,
    );
    const pocet = (d: Druh) => sStavem.filter((l) => druh(l.stav) === d).length;
    const naMiste = sStavem.filter((l) => l.stav === "Potvrzena");
    const naTrackeru = polohy
        ? naMiste.filter((l) => polohy.get(l.lodId)?.stav === "Cerstva").length
        : 0;
    const slaba = sStavem.filter(
        (l) =>
            skupinaStavu(l.stav) === "jede" &&
            (telefony.get(l.lod)?.baterie ?? []).some(
                (b) => b !== null && b < 15,
            ),
    ).length;

    const zastavky: { d: Druh; b: string; s: string }[] = [
        { d: "ty", b: "přihlášky", s: "čeká na tebe" },
        { d: "zap", b: "zapsané", s: "čeká se na loď" },
        { d: "ok", b: "na místě", s: "startují" },
    ];

    return (
        <section className="rp-schema" aria-label="Kde lodě stojí">
            <h2 className="rp-schema-h">
                Lodě na regatě <span>{sStavem.length}</span>
            </h2>
            <div className="rp-schema-osa">
                <ol className="rz-osa rp-osa">
                    {zastavky.map((z) => (
                        <li key={z.d} className={`rz-z rp-z-${z.d}`}>
                            <span className="rz-kr">{pocet(z.d)}</span>
                            <b>
                                <Lodicka d={z.d} />
                                {z.b}
                            </b>
                            <small>{z.s}</small>
                        </li>
                    ))}
                </ol>
                {(pocet("vr") > 0 || pocet("mimo") > 0) && (
                    <p className="rp-odbocky">
                        {pocet("vr") > 0 && (
                            <span
                                className="vr"
                                title="Vrácené kapitánovi k doplnění — čeká se na něj"
                            >
                                <Lodicka d="vr" />
                                {pocet("vr")} u kapitána
                            </span>
                        )}
                        {pocet("mimo") > 0 && (
                            <span title="Odhlášené, odmítnuté, nedostavené a vyloučené">
                                <Lodicka d="mimo" />
                                {pocet("mimo")} mimo závod
                            </span>
                        )}
                    </p>
                )}
            </div>
            <div className="rp-schema-flotila">
                {kategorie.map((k) => {
                    const vKat = sStavem
                        .filter((l) => l.kategorie === k)
                        .sort(
                            (a, b) =>
                                PORADI.indexOf(druh(a.stav)) -
                                PORADI.indexOf(druh(b.stav)),
                        );
                    if (vKat.length === 0) return null;
                    return (
                        <div key={k} className="rp-kat">
                            <b>{k}</b>
                            <span className="rp-flotila">
                                {vKat.map((l) => (
                                    <Lodicka
                                        key={l.prihlaskaId}
                                        d={druh(l.stav)}
                                        title={`${l.lod} — ${POPIS_DRUHU[druh(l.stav)]}`}
                                    />
                                ))}
                            </span>
                        </div>
                    );
                })}
                {polohy && naMiste.length > 0 && (
                    <div
                        className="rp-radar"
                        title="Lodě na místě, jejichž appka posílá polohu. Čerstvá = do minuty."
                    >
                        <I n="signal" />
                        <span>
                            <b>
                                Na trackeru {naTrackeru} z {naMiste.length}
                            </b>{" "}
                            na místě
                            {slaba > 0 && (
                                <span className="rp-slaba">
                                    {" "}
                                    · {slaba}{" "}
                                    {sklonuj(
                                        slaba,
                                        "telefon",
                                        "telefony",
                                        "telefonů",
                                    )}{" "}
                                    pod 15 %
                                </span>
                            )}
                            <span className="rp-mira" aria-hidden="true">
                                <i
                                    style={{
                                        width: `${Math.round((100 * naTrackeru) / naMiste.length)}%`,
                                    }}
                                />
                            </span>
                        </span>
                        <Link href={tracker}>Lodě na vodě ›</Link>
                    </div>
                )}
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ */
/* Řádek lodi                                                          */
/* ------------------------------------------------------------------ */

type Spolecne = {
    serie: string;
    zavod: string;
    polohy: Map<number, PolohaLodi> | null;
    telefony: Map<string, Telefony>;
    /** Otevřený panel „Trvalý kapitán" a co z něj vyšlo. */
    appka?: Appka;
    /** Název regaty — do pruhu QR na regatu. */
    zavodNazev?: string;
    /** Otevřený panel „QR na regatu" (krok 3b) a co z něj vyšlo. */
    qrRegaty?: QrRegaty;
};

/** Stav panelu „QR na regatu" jedné lodi. QR je tu po vydání pozvánky. */
export type QrRegaty = {
    prihlaskaId: number;
    qr?: string;
    kratky?: string;
    doKdy?: string;
    regataDo?: string;
    komu?: string;
    chyba?: string;
};

/** QR na regatu se dává lodi, která ji jede: zapsané nebo na místě. */
const naRegatuQr = (l: LodNaZastavce) => l.stav === "Prihlasena" || l.stav === "Potvrzena";

/** Krátký kód po trojicích, jako v appce (`kratkyKodProOko`). */
const kratkyKodProOko = (kod: string) => (kod.length === 6 ? `${kod.slice(0, 3)} ${kod.slice(3)}` : kod);

const DNY_KRATCE = ["ne", "po", "út", "st", "čt", "pá", "so"];
/** `2027-08-15` → „ne 15. 8." — jako v appce (`denKratce`). */
const denKratce = (den: string) => {
    const [r, m, d] = den.split("-").map(Number);
    return `${DNY_KRATCE[new Date(Date.UTC(r, m - 1, d)).getUTCDay()]} ${d}. ${m}.`;
};

/**
 * Stav panelu „Trvalý kapitán" jedné lodi. Kód a QR jsou tu po úspěšném
 * založení; chyba, když se nepovedlo — panel pak zůstává otevřený.
 */
export type Appka = {
    prihlaskaId: number;
    kod?: string;
    doKdy?: string;
    qr?: string;
    chyba?: string;
};

/**
 * Smí se u lodi nabídnout „Trvalý kapitán"? Jen loď bez kapitána, která na regatu
 * jede (zapsaná nebo na místě) — API to hlídá znovu (`KapitanUStoluSprava`).
 */
const doAppky = (l: LodNaZastavce) =>
    !l.pujcovni && l.bezKapitana && (l.stav === "Prihlasena" || l.stav === "Potvrzena");

/**
 * <b>QR na regatu jako hlavní úkon řádku</b> (konzilium půjčovní lodi,
 * body 3 a 4). U lodi se značkou vždycky; u lodi bez značky, jejíž majitel
 * není nikdo z přihlášky, místo „Trvalý kapitán" — to by z cizího člověka udělalo
 * trvalého kapitána. Jedno klepnutí vydá QR, bez formuláře, a panel s QR
 * stojí pod řádkem, ne v rozbalovači (1-ergonomie: jinak se 4 klepnutí
 * vrátí na 8). Ostatní lodě mají řádek jako dřív.
 */
const qrVHlavnim = (l: LodNaZastavce) =>
    naRegatuQr(l) && (l.pujcovni || (l.vypadaJakoPujcovni && doAppky(l)));

const adresaAppky = (s: Spolecne, l: LodNaZastavce) =>
    `/sprava/${encodeURIComponent(s.serie)}/prihlasky/${encodeURIComponent(s.zavod)}` +
    `?appka=${l.prihlaskaId}#lod-${l.prihlaskaId}`;

/** Pole, která nese každý formulář u lodi. */
export function Skryte({
    serie,
    zavod,
    lod,
}: {
    serie: string;
    zavod: string;
    lod: LodNaZastavce;
}) {
    return (
        <>
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="prihlaskaId" value={lod.prihlaskaId} />
            <input type="hidden" name="lod" value={lod.lod} />
        </>
    );
}

/**
 * Nápis podle směru. „Vrátit mezi nepotvrzené" u zrušené lodi by lhalo —
 * nepotvrzená nikdy nebyla, obnovuje se.
 */
function tlacitko(ze: StavUcasti | null | undefined, na: StavUcasti) {
    if (ze && skupinaStavu(ze) === "mimo" && na === "Prihlasena")
        return "Vrátit mezi zapsané";
    if (ze === "Potvrzena" && na === "Prihlasena") return "Zrušit prezenci";
    if (na === "Potvrzena") return "Na místě";
    return STAVY_UCASTI[na].tlacitko;
}

/** Tlačítko s důvodem nese předmět: „Vrátit SULA kapitánovi". */
function sPredmetem(na: StavUcasti, lod: string) {
    if (na === "KDoplneni") return `Vrátit ${lod} kapitánovi`;
    if (na === "Odmitnuta") return `Odmítnout ${lod}`;
    return `Vyloučit ${lod}`;
}

/** Hlavní úkon řádku: ten, kvůli kterému pořadatel na řádek přišel. */
function hlavni(l: LodNaZastavce): StavUcasti | null {
    if (l.stav === "Pozadavek" && l.mozneStavy.includes("Prihlasena"))
        return "Prihlasena";
    if (l.stav === "Prihlasena" && l.mozneStavy.includes("Potvrzena"))
        return "Potvrzena";
    return null;
}

const cas = (kdy: string) =>
    new Date(kdy).toLocaleString("cs-CZ", {
        timeZone: "Europe/Prague",
        day: "numeric",
        month: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

/** Fakt jako piktogram; text je na široké vidět, na telefonu je v `title`. */
function Fakt({
    n,
    text,
    title,
    tr,
}: {
    n: Ikona;
    text: string;
    title?: string;
    tr?: string;
}) {
    return (
        <span className={`rp-f${tr ? ` ${tr}` : ""}`} title={title ?? text}>
            <I n={n} />
            <span className="rp-t">{text}</span>
        </span>
    );
}

/** Kostička baterie: výplň zdola podle procent, jako na tabuli. */
function Telefon({ t }: { t: Telefony }) {
    const popis = `Telefony posádky v appce · ${t.baterie
        .map((b) => (b === null ? "baterie nehlášená" : `baterie ${b} %`))
        .join(" · ")}`;
    return (
        <span className="rp-f rp-tels" title={popis}>
            {t.baterie.map((b, i) => (
                <i
                    key={i}
                    className={`rp-bat${b === null ? " bez" : b < 15 ? " doslo" : b < 40 ? " dochazi" : ""}`}
                    style={
                        b === null
                            ? undefined
                            : ({ "--baterie": `${b}%` } as CSSProperties)
                    }
                />
            ))}
            <span className="rp-t">
                {t.baterie
                    .map((b) => (b === null ? "?" : `${b} %`))
                    .join(" · ")}
            </span>
        </span>
    );
}

function Tracker({ p }: { p: PolohaLodi | undefined }) {
    if (!p || p.stav === "Nedostupna")
        return (
            <Fakt
                n="signal"
                text="na trackeru ji nevidíme"
                title="Na trackeru ji nevidíme — appka neposílá polohu"
                tr="ne"
            />
        );
    const pred =
        p.stariMs == null
            ? ""
            : p.stariMs < 60_000
              ? ` · před ${Math.round(p.stariMs / 1000)} s`
              : ` · před ${Math.round(p.stariMs / 60_000)} min`;
    return p.stav === "Cerstva" ? (
        <Fakt
            n="signal"
            text="na trackeru"
            title={`Na trackeru · poloha${pred}`}
            tr="ok"
        />
    ) : (
        <Fakt
            n="signal"
            text="poloha stárne"
            title={`Poloha stárne${pred}`}
            tr="pozor"
        />
    );
}

/** Tři tečky cesty lodi: přihláška · zapsaná · na místě. */
function MiniOsa({ stav }: { stav: StavUcasti }) {
    const d = druh(stav);
    // Kolik zastávek má loď za sebou; další po nich je ta, na kterou se čeká.
    const hotovo = d === "zap" ? 2 : d === "ok" ? 3 : 0;
    return (
        <span className="rp-mo" title={POPIS_DRUHU[d]} aria-hidden="true">
            {[0, 1, 2].map((i) => (
                <i
                    key={i}
                    className={
                        i < hotovo
                            ? "ok"
                            : i === hotovo && d !== "mimo"
                              ? "ted"
                              : ""
                    }
                />
            ))}
        </span>
    );
}

function Fakta({
    l,
    s,
    listina,
}: {
    l: LodNaZastavce;
    s: Spolecne;
    listina: boolean;
}) {
    const t = s.telefony.get(l.lod);
    return (
        <span className="rp-fk">
            {l.zUctuKapitana && l.stav === "Pozadavek" && (
                <Fakt
                    n="hotovo"
                    text="z účtu kapitána"
                    title="Z účtu schváleného kapitána — loď je prověřená, stačí zapsat"
                    tr="ok"
                />
            )}
            {l.pujcovni && (
                <Fakt
                    n="qr"
                    text={`QR na regatu: ${l.qrNaRegatu}`}
                    title={`QR na regatu: ${l.qrNaRegatu} — telefony, které za loď ${l.lod} na téhle regatě vysílají`}
                    tr={l.qrNaRegatu === 0 && naRegatuQr(l) ? "pozor" : undefined}
                />
            )}
            {l.plachtaPujcovni && (
                <Fakt
                    n="plachta"
                    text={`plachta lodi ${l.plachtaPujcovni}`}
                    title={`Plachtu ${l.cisloPlachty ?? ""} nese půjčovní loď ${l.plachtaPujcovni}. Není to ona?`}
                    tr="pozor"
                />
            )}
            {!listina && !l.pujcovni && l.kapitan && (
                <Fakt
                    n="ty"
                    text={l.kapitan}
                    title={l.bezKapitana ? `Kapitán ${l.kapitan} nemá účet ani appku` : `Kapitán ${l.kapitan}`}
                    tr={l.bezKapitana ? "rp-kap-ne" : undefined}
                />
            )}
            {l.zaplaceno ? (
                <Fakt n="penize" text="zaplaceno" title="Startovné zaplaceno" />
            ) : (
                <Fakt
                    n="penize"
                    text="nezaplaceno"
                    title="Startovné nezaplaceno"
                    tr="pozor"
                />
            )}
            {!listina && l.poznamka && (
                <Fakt
                    n="papir"
                    text="poznámka"
                    title={`Poznámka: ${l.poznamka}`}
                />
            )}
            {!listina && !l.souhlasV && (
                <Fakt
                    n="souhlas"
                    text="bez souhlasu"
                    title="Souhlas s pravidly nezaznamenaný"
                    tr="pozor"
                />
            )}
            {/* Konflikt rolí je vidět i ve sbaleném řádku: rozhodčí ho
                má rozseknout, ne objevit náhodou v detailu. */}
            {l.konflikty && l.konflikty.length > 0 && (
                <Fakt
                    n="ty"
                    text="dvě role"
                    title={l.konflikty.map((k) => k.veta).join(" ")}
                    tr="pozor"
                />
            )}
            {l.rozhodlRozhodci && (
                <Fakt
                    n="kladivko"
                    text="rozhodl rozhodčí"
                    title="Rozhodl rozhodčí — pořadatel to nepřepíše"
                />
            )}
            {l.maVysledky && (
                <Fakt n="vysledky" text="má výsledky" title="Má výsledky" />
            )}
            {listina && t && t.telefonu > 0 && <Telefon t={t} />}
            {listina && l.stav === "Potvrzena" && s.polohy && (
                <Tracker p={s.polohy.get(l.lodId)} />
            )}
        </span>
    );
}

/**
 * Jedna loď: řádek, který se rozbalí do detailu přihlášky. Hlavní úkon
 * stojí vpravo mimo rozbalovač, takže se k němu dostane jedno klepnutí
 * bez otevírání.
 */
export function Radek({
    l,
    s,
    listina = false,
}: {
    l: LodNaZastavce;
    s: Spolecne;
    listina?: boolean;
}) {
    if (!l.stav) return null;
    const na = hlavni(l);
    const popisek =
        l.stav === "Potvrzena"
            ? "na místě"
            : l.stav === "Vyloucena"
              ? "vyloučená"
              : skupinaStavu(l.stav) === "mimo"
                ? STAVY_UCASTI[l.stav].stitek
                : null;

    return (
        <li
            id={`lod-${l.prihlaskaId}`}
            className={`rp-r rp-r-${druh(l.stav)}${na || doAppky(l) || qrVHlavnim(l) ? " s-ukonem" : ""}`}
        >
            <details
                className="rp-d"
                open={
                    s.appka?.prihlaskaId === l.prihlaskaId ||
                    (s.qrRegaty?.prihlaskaId === l.prihlaskaId && !qrVHlavnim(l)) ||
                    undefined
                }
            >
                <summary>
                    <span className="rp-jm">
                        <b>{l.lod}</b>
                        <small>
                            {[
                                l.cisloPlachty ?? "bez čísla",
                                l.pujcovni ? "půjčovní" : null,
                                l.typLodi,
                                listina ? null : l.kategorie,
                            ]
                                .filter(Boolean)
                                .join(" · ")}
                        </small>
                    </span>
                    <Fakta l={l} s={s} listina={listina} />
                    {listina && <MiniOsa stav={l.stav} />}
                </summary>
                <Detail l={l} s={s} vynech={na} />
            </details>
            <div className="rp-hl">
                {na ? (
                    <form action={stavLodiAkce}>
                        <Skryte serie={s.serie} zavod={s.zavod} lod={l} />
                        <input type="hidden" name="stav" value={na} />
                        {/* `aria-label` začíná viditelným textem (WCAG 2.5.3), předmět
                nese až za pomlčkou: v seznamu je tlačítek „Zapsat" víc. */}
                        <button
                            type="submit"
                            className="rz-btn sek"
                            title={STAVY_UCASTI[na].popis}
                            aria-label={`${tlacitko(l.stav, na)} — ${l.lod}`}
                        >
                            <I n={na === "Potvrzena" ? "kotva" : "hotovo"} />
                            {tlacitko(l.stav, na)}
                        </button>
                    </form>
                ) : qrVHlavnim(l) ? (
                    <form action={qrNaRegatuAkce}>
                        <Skryte serie={s.serie} zavod={s.zavod} lod={l} />
                        <input type="hidden" name="lodId" value={l.lodId ?? ""} />
                        <button
                            type="submit"
                            className="rz-btn sek rp-qr-hl"
                            title={
                                l.pujcovni
                                    ? `Dočasný kapitán: jen na tuhle regatu dostane QR a z jeho telefonu pak QR i zbytek posádky lodi ${l.lod}`
                                    : `Vydat QR na regatu pro loď ${l.lod}`
                            }
                            aria-label={`${l.pujcovni ? "Dočasný kapitán" : "QR na regatu"} — ${l.lod}`}
                        >
                            <I n="qr" />
                            {/* Filip 12. 12. 2026: pár k „Trvalý kapitán". Jen u půjčovní
                                lodi — klíč kormidelníka dostane jen ta (`KlicLodi.Kormidelnik`);
                                jinde QR na regatu kapitánem nedělá. */}
                            {l.pujcovni ? "Dočasný kapitán" : "QR na regatu"}
                        </button>
                    </form>
                ) : doAppky(l) ? (
                    <Link
                        href={adresaAppky(s, l)}
                        className="rz-btn sek rp-appka"
                        title="Trvalý kapitán: kdo stojí u stolu, dostane účet, bude kapitánem lodi i na dalších regatách a QR do appky"
                        aria-label={`Trvalý kapitán — loď ${l.lod}`}
                    >
                        <I n="ty" />
                        Trvalý kapitán
                    </Link>
                ) : (
                    popisek && (
                        <span className={`rp-stav rp-stav-${druh(l.stav)}`}>
                            {popisek}
                        </span>
                    )
                )}
            </div>
            {l.stav === "KDoplneni" && l.duvod && (
                <p className="rp-duvod">{l.duvod}</p>
            )}
            {qrVHlavnim(l) && <QrNaRegatu l={l} s={s} jednimKlepnutim />}
        </li>
    );
}

/** Rozbalený detail: kdo, kontakt, startovné, úkony, historie. */
function Detail({
    l,
    s,
    vynech,
}: {
    l: LodNaZastavce;
    s: Spolecne;
    vynech: StavUcasti | null;
}) {
    const stav = l.stav!;
    const dalsi = l.mozneStavy.filter(
        (na): na is StavUcasti => na != null && na !== vynech,
    );
    const jede = skupinaStavu(stav) === "jede";

    return (
        <div className="rp-detail">
            <div className="rz-fk rp-fakta">
                {l.kapitan && (
                    <div className="rz-fc">
                        <I n="ty" />
                        <span>
                            <b>{l.kapitan}</b>
                            <small>{l.pujcovni ? "kormidelník" : "kapitán"}</small>
                        </span>
                    </div>
                )}
                {l.telefon && (
                    <div className="rz-fc">
                        <I n="telefon" />
                        <span>
                            <b>
                                <a
                                    href={`tel:${l.telefon.replace(/[^\d+]/g, "")}`}
                                >
                                    {l.telefon}
                                </a>
                            </b>
                            <small>telefon</small>
                        </span>
                    </div>
                )}
                {l.email && (
                    <div className="rz-fc">
                        <I n="obalka" />
                        <span>
                            <b>
                                <a href={`mailto:${l.email}`}>{l.email}</a>
                            </b>
                            <small>e-mail</small>
                        </span>
                    </div>
                )}
                {/* Počet osob na palubě: podle něj se při převržení
                    počítají lidé (posádka na regatu, ZÁVĚR bod 5). */}
                {l.pocetOsob != null && (
                    <div className="rz-fc">
                        <I n="ty" />
                        <span>
                            <b>{l.pocetOsob}</b>
                            <small>osob na palubě</small>
                        </span>
                    </div>
                )}
                {l.posadka && (
                    <div className="rz-fc">
                        <I n="plachta" />
                        <span>
                            <b>{l.posadka}</b>
                            <small>posádka</small>
                        </span>
                    </div>
                )}
                {/* Posádka na regatu jménem: kdo naskenoval QR na regatu
                    nebo koho zapsal pořadatel. Stálá posádka tu není. */}
                {l.clenove && l.clenove.length > 0 && (
                    <div className="rz-fc zalom">
                        <I n="plachta" />
                        <span>
                            <b>{l.clenove.map((c) => c.jmeno).join(", ")}</b>
                            <small>na tuhle regatu</small>
                        </span>
                    </div>
                )}
                {l.podanoV && (
                    <div className="rz-fc">
                        <I n="hodiny" />
                        <span>
                            <b>{cas(l.podanoV)}</b>
                            <small>
                                {l.zUctuKapitana ? "z účtu kapitána" : "z webu"}
                            </small>
                        </span>
                    </div>
                )}
                {/* <b>Píše se i to, že souhlas není</b> (nález R9, 28. 10. 2026):
            prázdno je tady zpráva, ne „nic zvláštního". */}
                <div className={`rz-fc${l.souhlasV ? "" : " chybi"}`}>
                    <I n="souhlas" />
                    <span>
                        <b>{l.souhlasV ? cas(l.souhlasV) : "nezaznamenaný"}</b>
                        <small>souhlas s pravidly</small>
                    </span>
                </div>
                {l.poznamka && (
                    <div className="rz-fc siroky rp-pozn">
                        <I n="papir" />
                        <span>
                            <b>„{l.poznamka}"</b>
                            <small>{l.pujcovni ? "poznámka z přihlášky" : "poznámka kapitána"}</small>
                        </span>
                    </div>
                )}
            </div>

            <form action={startovneAkce} className="rp-startovne">
                <Skryte serie={s.serie} zavod={s.zavod} lod={l} />
                <label title="Startovné zaplaceno">
                    <input
                        type="checkbox"
                        name="zaplaceno"
                        defaultChecked={l.zaplaceno}
                    />
                    <I n="penize" />
                    startovné
                </label>
                <input
                    name="poznamka"
                    maxLength={200}
                    defaultValue={l.startovnePoznamka ?? ""}
                    placeholder="hotově, převodem…"
                    aria-label="Poznámka ke startovnému"
                />
                <button type="submit" className="rz-btn sek">
                    Uložit
                </button>
            </form>

            {/* <b>Kód do posádky tu není</b> (Filip, 9. 12. 2026, konzilium
                posadky-ergonomie, ZAVER „Rozhodl Filip“ bod 3). Tlačítko
                vzniklo 4. 10. pro kapitána u stolu, ale kapitánství mu nedá:
                kód dává jen roli posádky (`Kody.RoleProNoveho`) a pořadatelův
                kód nezaloží účet (`StropUctu` 0). Kapitán má loď z přihlášky lodi,
                ze shody e-mailu, nebo z převzetí přes správce. Na tomtéž místě
                je od kroku 3b QR na regatu. */}
            {doAppky(l) && <DoAppky l={l} s={s} />}
            {/* Kde je QR na regatu hlavním úkonem, panel stojí pod řádkem,
                ne tady v rozbalovači. */}
            {naRegatuQr(l) && !qrVHlavnim(l) && <QrNaRegatu l={l} s={s} />}

            <div className="rp-ukony">
                {dalsi
                    .filter((na) => !potrebujeDuvod(na))
                    .map((na) => (
                        <form key={na} action={stavLodiAkce}>
                            <Skryte serie={s.serie} zavod={s.zavod} lod={l} />
                            <input type="hidden" name="stav" value={na} />
                            <button
                                type="submit"
                                className="rz-btn sek rp-uk"
                                title={STAVY_UCASTI[na].popis}
                                aria-label={`${tlacitko(stav, na)} — ${STAVY_UCASTI[na].popis}`}
                            >
                                <I
                                    n={
                                        na === "Prihlasena"
                                            ? skupinaStavu(stav) === "mimo"
                                                ? "zpet"
                                                : "hotovo"
                                            : na === "Potvrzena"
                                              ? "kotva"
                                              : "zrus"
                                    }
                                />
                                {tlacitko(stav, na)}
                            </button>
                        </form>
                    ))}
                {/* Vrácení, odmítnutí a vyloučení chtějí důvod — kapitán se jinak
            nedozví, co má doplnit. Pole se rozbalí až na klepnutí. */}
                {dalsi.filter(potrebujeDuvod).map((na) => (
                    <details key={na} className="rp-sduvodem">
                        <summary
                            className="rz-btn sek rp-uk"
                            title={STAVY_UCASTI[na].popis}
                        >
                            <I
                                n={
                                    na === "KDoplneni"
                                        ? "zpet"
                                        : na === "Vyloucena"
                                          ? "kladivko"
                                          : "zrus"
                                }
                            />
                            {tlacitko(stav, na)}…
                        </summary>
                        <form action={stavLodiAkce} className="rp-duvod-f">
                            <Skryte serie={s.serie} zavod={s.zavod} lod={l} />
                            <input type="hidden" name="stav" value={na} />
                            <textarea
                                name="duvod"
                                required
                                rows={2}
                                maxLength={500}
                                placeholder={
                                    na === "KDoplneni"
                                        ? "Co má kapitán doplnit"
                                        : "Proč"
                                }
                                aria-label={`Důvod: ${STAVY_UCASTI[na].tlacitko}`}
                            />
                            <button type="submit" className="rz-btn">
                                {sPredmetem(na, l.lod)}
                            </button>
                            <small>kapitán důvod uvidí v přihlášce</small>
                        </form>
                    </details>
                ))}
                {/* <b>Konflikt rolí</b> (Filip, 9. 12. 2026): člen posádky je
                    na téže regatě kapitánem jiné lodi. Rozhodne rozhodčí
                    nebo pořadatel; systém nabídne volbu, sám nevolí. Druhá
                    volba — loď nejede — je odhlášení výš. */}
                {l.konflikty?.map((k) => {
                    const clen = l.clenove?.find((c) => c.id === k.clenId)?.jmeno ?? "";
                    return (
                        <div key={k.clenId} className="rz-fc siroky chybi zalom">
                            <I n="ty" />
                            <span>
                                <b>{k.veta}</b>
                                <DruheKlepnuti
                                    shrnuti="Jede na své lodi…"
                                    veta={`${clen} zmizí z posádky lodi ${l.lod} na tuhle regatu.`}
                                    tlacitko={`Vyřadit z posádky lodi ${l.lod}`}
                                    akce={vyradZPosadkyAkce}
                                >
                                    <Skryte serie={s.serie} zavod={s.zavod} lod={l} />
                                    <input type="hidden" name="clenId" value={k.clenId} />
                                    <input type="hidden" name="clen" value={clen} />
                                </DruheKlepnuti>
                            </span>
                        </div>
                    );
                })}
                {/* <b>Smazání chce druhé klepnutí s větou následku</b> (revize
            webu, `ZAVER.md`, *Druhé klepnutí*): omyl nejde vrátit. */}
                {l.smiSmazat && (
                    <DruheKlepnuti
                        shrnuti="Smazat…"
                        veta="Přihláška zmizí. Když loď a kapitán vznikli jen kvůli ní, zmizí s ní i oni. Vrátit to nejde."
                        tlacitko={`Opravdu smazat přihlášku ${l.lod}`}
                        akce={smazAkce}
                        trida="rp-smazat"
                    >
                        <Skryte serie={s.serie} zavod={s.zavod} lod={l} />
                    </DruheKlepnuti>
                )}
            </div>

            {l.historie && l.historie.length > 0 && (
                <details className="rp-historie">
                    <summary>
                        <I n="hodiny" />
                        Historie · {l.historie.length}{" "}
                        {sklonuj(l.historie.length, "změna", "změny", "změn")}
                    </summary>
                    <ol>
                        {l.historie.map((z, i) => (
                            <li key={i}>
                                {cas(z.kdy)} · {z.kdo ?? "z webu"}
                                {z.rozhodci && " (rozhodčí)"}:{" "}
                                {z.ze ? `${STAVY_UCASTI[z.ze].stitek} → ` : ""}
                                {/* `na` je v kontraktu nulovatelné jen kvůli tvaru výčtu
                    v .NET; změna stavu ho má vždycky. */}
                                {z.na && STAVY_UCASTI[z.na].stitek}
                                {z.duvod && ` — ${z.duvod}`}
                            </li>
                        ))}
                    </ol>
                </details>
            )}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Fronta: na tahu jsi ty, a na koho se čeká                           */
/* ------------------------------------------------------------------ */

export function Fronta({
    lode,
    s,
    smiSpravovat,
}: {
    lode: LodNaZastavce[];
    s: Spolecne;
    smiSpravovat: boolean;
}) {
    const naTobe = lode.filter((l) => l.stav === "Pozadavek");
    const uKapitana = lode.filter((l) => l.stav === "KDoplneni");
    const proverene = naTobe.filter(
        (l) => l.zUctuKapitana && l.mozneStavy.includes("Prihlasena"),
    );
    if (naTobe.length === 0 && uKapitana.length === 0) return null;

    return (
        <section className="rp-fronta" aria-label="Přihlášky k vyřízení">
            {naTobe.length > 0 && (
                <>
                    <div className="rp-tah-h">
                        <div className="rz-tah ty">
                            <span className="rz-kdo">
                                <I n="ty" />
                            </span>
                            <span>
                                <b>
                                    Na tahu jsi ty · {naTobe.length}{" "}
                                    {sklonuj(
                                        naTobe.length,
                                        "přihláška",
                                        "přihlášky",
                                        "přihlášek",
                                    )}
                                </b>
                                <small>
                                    z webu, na veřejné listině ještě nejsou
                                </small>
                            </span>
                        </div>
                        {smiSpravovat && proverene.length > 1 && (
                            <form action={zapsatProvereneAkce}>
                                <input
                                    type="hidden"
                                    name="serie"
                                    value={s.serie}
                                />
                                <input
                                    type="hidden"
                                    name="zavod"
                                    value={s.zavod}
                                />
                                {proverene.map((l) => (
                                    <input
                                        key={l.prihlaskaId}
                                        type="hidden"
                                        name="prihlaskaId"
                                        value={l.prihlaskaId}
                                    />
                                ))}
                                <button
                                    type="submit"
                                    className="rz-btn sek"
                                    title={`Přihlášky z účtů schválených kapitánů: ${proverene.map((l) => l.lod).join(", ")}`}
                                >
                                    <I n="hotovo" />
                                    Zapsat {proverene.length}{" "}
                                    {sklonuj(
                                        proverene.length,
                                        "prověřenou",
                                        "prověřené",
                                        "prověřených",
                                    )}
                                </button>
                            </form>
                        )}
                    </div>
                    <ul className="rp-seznam">
                        {naTobe.map((l) => (
                            <Radek key={l.prihlaskaId} l={l} s={s} />
                        ))}
                    </ul>
                </>
            )}
            {uKapitana.length > 0 && (
                <>
                    <div className="rz-tah klid rp-tah-kap">
                        <span className="rz-kdo">
                            <I n="zpet" />
                        </span>
                        <span>
                            <b>Čeká se na kapitána · {uKapitana.length}</b>
                            <small>vrácené k doplnění</small>
                        </span>
                    </div>
                    <ul className="rp-seznam">
                        {uKapitana.map((l) => (
                            <Radek key={l.prihlaskaId} l={l} s={s} />
                        ))}
                    </ul>
                </>
            )}
        </section>
    );
}

/* ------------------------------------------------------------------ */
/* Startovní listina a mimo závod                                      */
/* ------------------------------------------------------------------ */

export function Listina({
    lode,
    kategorie,
    s,
}: {
    lode: LodNaZastavce[];
    kategorie: string[];
    s: Spolecne;
}) {
    return (
        <>
            {kategorie.map((k) => {
                const vKat = lode.filter((l) => l.kategorie === k);
                if (vKat.length === 0) return null;
                const zap = vKat.filter((l) => l.stav === "Prihlasena").length;
                const ok = vKat.filter((l) => l.stav === "Potvrzena").length;
                return (
                    <section key={k} className="rp-listina" aria-label={k}>
                        <h3 className="rp-listina-h">
                            {k}
                            <span>
                                {[
                                    zap && `${zap} zapsané`,
                                    ok && `${ok} na místě`,
                                ]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </span>
                        </h3>
                        <ul className="rp-seznam">
                            {vKat.map((l) => (
                                <Radek
                                    key={l.prihlaskaId}
                                    l={l}
                                    s={s}
                                    listina
                                />
                            ))}
                        </ul>
                    </section>
                );
            })}
        </>
    );
}

export function MimoZavod({ lode, s }: { lode: LodNaZastavce[]; s: Spolecne }) {
    if (lode.length === 0) return null;
    return (
        <details className="rz-dalsi rp-mimo">
            <summary title="Odhlášené, odmítnuté a nedostavené. Na webu nejsou. Vrátit je jde, dokud přihlášky běží.">
                <span className="rz-tri" aria-hidden="true">
                    ▸
                </span>
                <b>Mimo závod</b>&nbsp;{lode.length}
                <span className="rp-flotila">
                    {lode.map((l) => (
                        <Lodicka key={l.prihlaskaId} d="mimo" />
                    ))}
                </span>
            </summary>
            <ul className="rp-seznam">
                {lode.map((l) => (
                    <Radek key={l.prihlaskaId} l={l} s={s} />
                ))}
            </ul>
        </details>
    );
}

/**
 * <b>Kapitán do appky u stolu</b> (Filip, 9. 12. 2026; maketa
 * `docs/makety/karta-prihlasek.html`, panel Charlotte III). E-mail
 * předvyplněný z přihlášky, jedno klepnutí založí účet, udělá kapitána
 * a ukáže QR. Posádce pak QR vydává kapitán sám z appky.
 */
function DoAppky({ l, s }: { l: LodNaZastavce; s: Spolecne }) {
    const a = s.appka?.prihlaskaId === l.prihlaskaId ? s.appka : undefined;
    const kdo = l.kapitan ?? l.majitel;

    return (
        <div className="rp-stul">
            <h5>
                <I n="ty" />
                Trvalý kapitán · {kdo}
            </h5>
            <div className="rp-krk" aria-hidden="true">
                <I n="obalka" />e-mail<i>›</i>
                <I n="ty" />účet + kapitán<i>›</i>
                <I n="qr" />načte appkou<i>›</i>
                <I n="signal" />posádce vydá QR sám
            </div>
            {a?.qr && a.kod ? (
                <div className="rp-pak">
                    <div className="qr" dangerouslySetInnerHTML={{ __html: a.qr }} />
                    <div>
                        <b>Namiř appkou</b>
                        <small>
                            Appka bude na kapitánově účtu, kapitán lodi {l.lod}. Kód k opsání{" "}
                            <code>{kodKOpsani(a.kod)}</code>
                            {a.doKdy && <> platí do {cas(a.doKdy)}</>}. Na e-mail mu přišel odkaz, kterým
                            potvrdí adresu; heslo k webu si nastaví přes „Zapomenuté heslo“.
                        </small>
                    </div>
                </div>
            ) : (
                <form action={doAppkyAkce} className="rp-stul-f">
                    <Skryte serie={s.serie} zavod={s.zavod} lod={l} />
                    <input type="hidden" name="jmeno" value={kdo} />
                    {a?.chyba && (
                        <p className="hlaska chyba" role="alert">
                            {a.chyba}
                        </p>
                    )}
                    <input
                        type="email"
                        name="email"
                        required
                        autoComplete="off"
                        defaultValue={l.email ?? ""}
                        placeholder="kapitanuv@email.cz"
                        aria-label={`E-mail kapitána lodi ${l.lod}`}
                    />
                    <button type="submit" className="rz-btn">
                        <I n="qr" />
                        Založit a ukázat QR
                    </button>
                </form>
            )}
        </div>
    );
}

/**
 * <b>QR na regatu od stolu</b> (ergonomie posádek, ZÁVĚR bod 8, krok 3b).
 * Záloha za appku kapitána: kdo jede jen dnes a QR od kapitána nemá,
 * dostane ho tady. V rozbalovači, ať se řádek nezmění; náhled 112 px se
 * klepnutím zvětší přes celou obrazovku (`:target`, bez javascriptu).
 * Pruh je uvnitř rámečku, ať je i na snímku (bod 7).
 */
function QrNaRegatu({
    l,
    s,
    jednimKlepnutim = false,
}: {
    l: LodNaZastavce;
    s: Spolecne;
    /**
     * QR na regatu je hlavní úkon řádku (půjčovní loď a loď, která tak
     * vypadá): žádný rozbalovač ani formulář, „Další QR" je tlačítko.
     */
    jednimKlepnutim?: boolean;
}) {
    const q = s.qrRegaty?.prihlaskaId === l.prihlaskaId ? s.qrRegaty : undefined;
    const cela = `qr-cela-${l.prihlaskaId}`;
    const pruh = q?.qr
        ? [
              `Loď ${l.lod}${l.cisloPlachty ? ` · ${l.cisloPlachty}` : ""}`,
              `Vysílá za ni jen na regatu ${s.zavodNazev ?? ""}`.trim(),
              `pro 1 telefon · do ${q.regataDo ? denKratce(q.regataDo) : q.doKdy ? cas(q.doKdy) : ""}`,
          ]
        : [];
    const Ramecek = () => (
        <>
            <div dangerouslySetInnerHTML={{ __html: q?.qr ?? "" }} />
            <p className="qr-pruh">
                {pruh.map((r, i) => (
                    <span key={i}>
                        {i === 0 ? <b>{r}</b> : r}
                        {i < pruh.length - 1 && <br />}
                    </span>
                ))}
            </p>
        </>
    );
    const formular = (tlacitko: string) => (
        <form action={qrNaRegatuAkce} className="rp-stul-f">
            <Skryte serie={s.serie} zavod={s.zavod} lod={l} />
            <input type="hidden" name="lodId" value={l.lodId ?? ""} />
            <label>
                Jméno toho, kdo pojede (nepovinné)
                <input name="jmeno" maxLength={120} autoComplete="off" />
            </label>
            <button type="submit" className="rz-btn">
                <I n="qr" />
                {tlacitko}
            </button>
        </form>
    );

    if (q?.qr)
        return (
            <div className={`rp-stul${jednimKlepnutim ? " rp-qr-mimo" : ""}`}>
                <h5>
                    <I n="qr" />
                    {l.pujcovni ? "Dočasný kapitán" : "QR na regatu"} · loď {l.lod}
                </h5>
                <div className="rp-pak">
                    <a href={`#${cela}`} className="qr s-pruhem" aria-label="Zvětšit QR přes celou obrazovku">
                        <Ramecek />
                    </a>
                    <div>
                        <b>Ať to načte foťákem telefon, který poveze{q.komu ? ` (${q.komu})` : ""}.</b>
                        <small>
                            {l.pujcovni && (
                                <>Z toho telefonu pak dostane QR na regatu i zbytek posádky. </>
                            )}
                            Klepnutím na QR ho zvětšíš.
                            {q.kratky && (
                                <>
                                    {" "}Kdo skenovat nemůže, opíše v appce kód <code>{kratkyKodProOko(q.kratky)}</code>.
                                </>
                            )}
                            {/* U půjčovní lodi věta neplatí: posádka žádnou
                                „svou loď“ mít nemusí (Filip, 11. 12. 2026). */}
                            {!l.pujcovni && <> Po regatě telefon zase vysílá za svou loď.</>}
                        </small>
                    </div>
                </div>
                <div id={cela} className="qr-cela" role="dialog" aria-label={`QR na regatu, loď ${l.lod}`}>
                    <div className="qr s-pruhem">
                        <Ramecek />
                    </div>
                    {q.kratky && <p className="kod-velky">{kratkyKodProOko(q.kratky)}</p>}
                    <a href={`#lod-${l.prihlaskaId}`} className="rz-btn">
                        Zavřít
                    </a>
                </div>
                {jednimKlepnutim ? (
                    <form action={qrNaRegatuAkce} className="rp-dalsi-qr-b">
                        <Skryte serie={s.serie} zavod={s.zavod} lod={l} />
                        <input type="hidden" name="lodId" value={l.lodId ?? ""} />
                        <button type="submit" className="rz-btn sek" aria-label={`Další QR na regatu — ${l.lod}`}>
                            <I n="qr" />
                            Další QR
                        </button>
                    </form>
                ) : (
                    <details className="rp-dalsi-qr">
                        <summary>Další QR na regatu…</summary>
                        {formular("Ukázat další QR")}
                    </details>
                )}
            </div>
        );

    // Hlavní úkon řádku: panel je jen tam, kde je co ukázat — QR, nebo chyba.
    if (jednimKlepnutim)
        return q?.chyba ? (
            <p className="hlaska chyba rp-qr-mimo" role="alert">
                {q.chyba}
            </p>
        ) : null;

    return (
        <details className="rp-stul rp-qr-regata" open={q?.chyba ? true : undefined}>
            <summary>
                <I n="qr" />
                QR na regatu…
            </summary>
            <p className="rp-qr-veta">
                Pro toho, kdo jede s lodí {l.lod} jen dnes a QR od kapitána nemá. Telefon bude
                vysílat za tuhle loď jen na tuhle regatu.
            </p>
            {q?.chyba && (
                <p className="hlaska chyba" role="alert">
                    {q.chyba}
                </p>
            )}
            {formular("Ukázat QR na regatu")}
        </details>
    );
}
