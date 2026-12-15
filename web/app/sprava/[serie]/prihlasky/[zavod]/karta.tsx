import type { CSSProperties, ReactNode } from "react";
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
import { telefonyNaRegate, type StavTelefonu } from "@/lib/telefony-lodi";
import {
    dluzi,
    hotove,
    odbavena,
    bezTelefonu,
    osaLodi,
    pasPrezence,
    skupina,
    slovoKroku,
    vysila,
    zbyva,
    type Krok,
    type Skupina,
    type StavKroku,
    type VstupLodi,
} from "@/lib/prezence-lodi";
import {
    doAppkyAkce,
    qrNaRegatuAkce,
    smazAkce,
    souhlasAkce,
    vyradZPosadkyAkce,
    startovneAkce,
    stavLodiAkce,
    zapsatProvereneAkce,
} from "./akce";

/**
 * <b>Prezence jako průvodce lodí</b> (varianta A, Filip 12. 12. 2026;
 * maketa `docs/makety/prezence-pruvodce.html`, změny Z1–Z12). Nahoře pás
 * celé prezence, pod ním fronta lodí podle toho, co blokuje start. Klepnutí
 * na loď ji rozbalí do svislé osy kroků v jazyce Dne regaty: hotové zelené,
 * krok na řadě modrý s volbami, zbývající šedé, odložený doklad oranžově.
 *
 * Otevřená loď žije v adrese (`?lod=ID#lod-ID`) a každý úkon se na ni
 * vrátí — bez javascriptu. Co je hotové a kdy je loď odbavená, počítá
 * `lib/prezence-lodi.ts`; tady se to jen kreslí.
 *
 * Tracker a baterie jsou <b>jen stav</b>: klíče vydává kapitán z appky,
 * stůl dává jen QR na regatu, když nic nevysílá.
 */

/** Telefony lodi, které ji sledují, a jejich baterie (`lib/telefony-lodi.ts`). */
export type Telefony = { stav: StavTelefonu; telefonu: number; baterie: (number | null)[] };

/** Lodička ve flotile podle toho, kde loď u stolu stojí. */
function Lodicka({ d, title }: { d: Skupina; title?: string }) {
    return (
        <svg
            className={`rz-i rp-l rp-l-${d === "vyl" ? "mimo" : d}`}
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

const POPIS_SKUPINY: Record<Skupina, string> = {
    ty: "přihláška, čeká na tebe",
    vr: "u kapitána k doplnění",
    ceka: "zapsaná, nepřijela",
    chybi: "dorazila, něco chybí",
    ok: "na místě",
    vyl: "vyloučená",
    mimo: "mimo závod",
};

/** Co prezence o lodi potřebuje, složené z přehledu, telefonů a trackeru. */
function vstup(l: LodNaZastavce, s: Pick<Spolecne, "telefony" | "polohy">): VstupLodi {
    return {
        stav: l.stav,
        zaplaceno: l.zaplaceno,
        souhlasV: l.souhlasV,
        bezKapitana: l.bezKapitana,
        docasnyKapitan: l.docasnyKapitan,
        pujcovni: l.pujcovni,
        telefonu: s.telefony ? (s.telefony.get(l.lodId)?.telefonu ?? 0) : null,
        // Tracker nepřečtený = `undefined`, pak stačí spárovaný telefon.
        poloha: s.polohy ? (s.polohy.get(l.lodId)?.stav ?? "Nedostupna") : undefined,
    };
}

/* ------------------------------------------------------------------ */
/* Pás prezence (Z1): odbaveno N z M, míra, flotila, tracker            */
/* ------------------------------------------------------------------ */

export function Schema({
    lode,
    kategorie,
    polohy,
    telefony,
    tracker,
    zavodNazev,
}: {
    lode: LodNaZastavce[];
    kategorie: string[];
    /** Polohy podle id lodi. `null` = tracker se nepodařilo přečíst. */
    polohy: Map<number, PolohaLodi> | null;
    /** Telefony podle id lodi. `null` = nepodařilo se je přečíst. */
    telefony: Map<number, Telefony> | null;
    /** `null` mimo okno Lodí na vodě (od prezence do uznání, LV-17). */
    tracker: string | null;
    zavodNazev?: string;
}) {
    const sStavem = lode.filter(
        (l): l is LodNaZastavce & { stav: StavUcasti } => !!l.stav,
    );
    const sk = (l: LodNaZastavce) => skupina(vstup(l, { telefony, polohy }));
    const p = pasPrezence(sStavem.map((l) => vstup(l, { telefony, polohy })));
    const vr = sStavem.filter((l) => sk(l) === "vr").length;
    const mimo = sStavem.filter((l) => sk(l) === "mimo" || sk(l) === "vyl").length;
    // Totéž číslo jako krok 5 Dne regaty (DR15-4, DR15-6).
    const tel = telefony && telefonyNaRegate(sStavem, (id) => telefony.get(id)?.stav ?? "nema");
    const slaba = sStavem.filter(
        (l) =>
            skupinaStavu(l.stav) === "jede" &&
            (telefony?.get(l.lodId)?.baterie ?? []).some(
                (b) => b !== null && b < 15,
            ),
    ).length;
    const podil = (n: number) => (p.celkem ? `${(100 * n) / p.celkem}%` : "0");
    const casti: { d: Skupina; n: number; text: string }[] = [
        { d: "ok", n: p.ok, text: `${p.ok} na místě` },
        { d: "chybi", n: p.chybi, text: `${p.chybi} ${sklonuj(p.chybi, "dorazila", "dorazily", "dorazilo")}, něco chybí` },
        { d: "ceka", n: p.ceka, text: `${p.ceka} ${sklonuj(p.ceka, "nepřijela", "nepřijely", "nepřijelo")}` },
        { d: "ty", n: p.ty, text: `${p.ty} ${sklonuj(p.ty, "přihláška", "přihlášky", "přihlášek")} na tobě` },
    ];

    return (
        <section className="pz-pas" aria-label="Prezence">
            <p className="pz-pas-h">
                <b>
                    Prezence · na místě {p.ok} z {p.celkem}
                </b>
                {/* DR2-3: telefon nebrzdí, ale má být vidět, kolik lodí nevysílá. */}
                {p.bezTelefonu > 0 && (
                    <span className="pz-beztel">
                        <I n="telefon-ne" />
                        {p.bezTelefonu} {sklonuj(p.bezTelefonu, "loď", "lodě", "lodí")} bez telefonu
                    </span>
                )}
                {zavodNazev && <span>{zavodNazev}</span>}
            </p>
            <div className="pz-mira" aria-hidden="true">
                {casti.map(
                    (c) =>
                        c.n > 0 && (
                            <i key={c.d} className={`pz-m-${c.d}`} style={{ width: podil(c.n) }} />
                        ),
                )}
            </div>
            <p className="pz-leg">
                {casti.map(
                    (c) =>
                        c.n > 0 && (
                            <span key={c.d} className={`pz-leg-${c.d}`}>
                                {c.text}
                            </span>
                        ),
                )}
                {vr > 0 && (
                    <span className="pz-leg-vr" title="Vrácené kapitánovi k doplnění — čeká se na něj">
                        {vr} u kapitána
                    </span>
                )}
                {mimo > 0 && (
                    <span className="pz-leg-mimo" title="Odhlášené, odmítnuté, nedostavené a vyloučené">
                        {mimo} mimo závod
                    </span>
                )}
            </p>
            <div className="rp-schema-flotila">
                {kategorie.map((k) => {
                    const poradi: Skupina[] = ["ok", "chybi", "ceka", "ty", "vr", "vyl", "mimo"];
                    const vKat = sStavem
                        .filter((l) => l.kategorie === k)
                        .sort((a, b) => poradi.indexOf(sk(a)) - poradi.indexOf(sk(b)));
                    if (vKat.length === 0) return null;
                    return (
                        <div key={k} className="rp-kat">
                            <b>{k}</b>
                            <span className="rp-flotila">
                                {vKat.map((l) => (
                                    <Lodicka
                                        key={l.prihlaskaId}
                                        d={sk(l)}
                                        title={`${l.lod} — ${POPIS_SKUPINY[sk(l)]}`}
                                    />
                                ))}
                            </span>
                        </div>
                    );
                })}
                {tel && tel.lodi > 0 && (
                    <div
                        className="rp-radar"
                        title="Přihlášené a potvrzené lodě se spárovaným telefonem zapnutým ke sledování. Stejné číslo má Den regaty."
                    >
                        <I n="signal" />
                        <span>
                            <b>
                                Na trackeru {tel.sTelefonem} z {tel.lodi}
                            </b>
                            {slaba > 0 && (
                                <span className="rp-slaba">
                                    {" "}
                                    · {slaba}{" "}
                                    {sklonuj(slaba, "telefon", "telefony", "telefonů")}{" "}
                                    pod 15 %
                                </span>
                            )}
                            <span className="rp-mira" aria-hidden="true">
                                <i
                                    style={{
                                        width: `${Math.round((100 * tel.sTelefonem) / tel.lodi)}%`,
                                    }}
                                />
                            </span>
                        </span>
                        {tracker && <Link href={tracker}>Lodě na vodě ›</Link>}
                    </div>
                )}
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ */
/* Společný kontext řádků                                              */
/* ------------------------------------------------------------------ */

export type Spolecne = {
    serie: string;
    zavod: string;
    polohy: Map<number, PolohaLodi> | null;
    telefony: Map<number, Telefony> | null;
    /** Otevřený panel „Trvalý kapitán" a co z něj vyšlo. */
    appka?: Appka;
    /** Název regaty — do pruhu QR na regatu. */
    zavodNazev?: string;
    /** Otevřený panel „QR na regatu" a co z něj vyšlo. */
    qrRegaty?: QrRegaty;
    /** Otevřená loď z adresy (`?lod=ID`): id přihlášky. */
    otevrena?: number;
    /** Doklady, které pořadatel u otevřené lodi odložil „Později". */
    preskoc: Krok[];
    /**
     * Krok otevřené lodi, ke kterému se pořadatel vrátil (`?znovu=`): hotový
     * nebo ještě ne na řadě. Dostane volby jako krok na řadě, aby šlo opravit
     * překliknutí (Filip, 12. 12. 2026). Formuláře ho nenesou, takže po úkonu
     * osa zase ukáže, co je na řadě doopravdy.
     */
    znovu?: Krok;
    /**
     * Plné znění souhlasu za kapitána (`page.tsx`, konstanta `SOUHLAS`).
     * Nese ho tlačítko „Kapitán souhlasí"; shodu se `Souhlas.ZaKapitana`
     * hlídá `tools/kontrola-souhlasu.py`.
     */
    souhlasZneni: string;
    /** Co dopadl poslední úkon u otevřené lodi — kreslí se u ní. */
    hlaska?: { chyba: boolean; text: string };
    /**
     * Smí zapsat startovné? Server ho pouští jen pořadateli regaty
     * (`PrihlaskyEndpoints.StartovneAsync`); rozhodčímu se tlačítka
     * nenabízejí (DR14). Chybí = smí.
     */
    smiStartovne?: boolean;
};

/** Kroky, které ten, kdo se dívá, udělat nesmí. */
const nesmiKroky = (s: Spolecne): Krok[] => (s.smiStartovne === false ? ["startovne"] : []);

/** Stav panelu „QR na regatu" jedné lodi. QR je tu po vydání pozvánky. */
export type QrRegaty = {
    prihlaskaId: number;
    qr?: string;
    kratky?: string;
    doKdy?: string;
    regataDo?: string;
    komu?: string;
    chyba?: string;
    /** Vydaný klíč je kormidelníka: dočasný kapitán. */
    docasny?: boolean;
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
 * Smí se u lodi nabídnout „Trvalý kapitán"? Jen loď bez kapitána, která na regatu
 * jede (zapsaná nebo na místě) — API to hlídá znovu (`KapitanUStoluSprava`).
 */
const doAppky = (l: LodNaZastavce) =>
    !l.pujcovni && l.bezKapitana && (l.stav === "Prihlasena" || l.stav === "Potvrzena");

const adresa = (s: Spolecne, l: LodNaZastavce, dalsi: Record<string, string> = {}) => {
    const dotaz = new URLSearchParams({ lod: String(l.prihlaskaId), ...dalsi });
    return (
        `/sprava/${encodeURIComponent(s.serie)}/prihlasky/${encodeURIComponent(s.zavod)}` +
        `?${dotaz}#lod-${l.prihlaskaId}`
    );
};

/** Pole, která nese každý formulář u lodi. */
export function Skryte({
    serie,
    zavod,
    lod,
    preskoc,
}: {
    serie: string;
    zavod: string;
    lod: LodNaZastavce;
    /** Odložené doklady, ať se po úkonu nevrátí na řadu. */
    preskoc?: readonly Krok[];
}) {
    return (
        <>
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="prihlaskaId" value={lod.prihlaskaId} />
            <input type="hidden" name="lod" value={lod.lod} />
            {preskoc && preskoc.length > 0 && (
                <input type="hidden" name="preskoc" value={preskoc.join(",")} />
            )}
        </>
    );
}

/**
 * Nápis podle směru. „Vrátit mezi nepotvrzené" u zrušené lodi by lhalo —
 * nepotvrzená nikdy nebyla, obnovuje se. Prezence se jmenuje „Přijela"
 * všude (Z7), dřív „Na místě" i „Potvrdit prezenci".
 */
function tlacitko(ze: StavUcasti | null | undefined, na: StavUcasti) {
    if (ze && skupinaStavu(ze) === "mimo" && na === "Prihlasena")
        return "Vrátit mezi zapsané";
    if (ze === "Potvrzena" && na === "Prihlasena") return "Zrušit prezenci";
    if (na === "Potvrzena") return "Přijela";
    return STAVY_UCASTI[na].tlacitko;
}

/** Tlačítko s důvodem nese předmět: „Vrátit SULA kapitánovi". */
function sPredmetem(na: StavUcasti, lod: string) {
    if (na === "KDoplneni") return `Vrátit ${lod} kapitánovi`;
    if (na === "Odmitnuta") return `Odmítnout ${lod}`;
    return `Vyloučit ${lod}`;
}

const cas = (kdy: string) =>
    new Date(kdy).toLocaleString("cs-CZ", {
        timeZone: "Europe/Prague",
        day: "numeric",
        month: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

const hodina = (kdy: string) =>
    new Date(kdy).toLocaleTimeString("cs-CZ", {
        timeZone: "Europe/Prague",
        hour: "numeric",
        minute: "2-digit",
    });

/** Fakt jako piktogram se slovem — v řádku jen to, co osa neřekne. */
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
function Baterie({ t }: { t: Telefony }) {
    return (
        <span className="rp-tels" aria-hidden="true">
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
        </span>
    );
}

/** Stav telefonů slovy: kolik, baterie, poloha. */
function telefonyVeta(t: Telefony | undefined, p: PolohaLodi | undefined, sPolohou: boolean) {
    if (!t || t.telefonu === 0) return "zatím žádný";
    const kolik = `${t.telefonu} ${sklonuj(t.telefonu, "telefon", "telefony", "telefonů")}`;
    const baterie = t.baterie.map((b) => (b === null ? "?" : `${b} %`)).join(" · ");
    const poloha = !sPolohou
        ? ""
        : !p || p.stav === "Nedostupna"
          ? " · na trackeru ji nevidíme"
          : p.stav === "Starne"
            ? " · poloha stárne"
            : " · na trackeru";
    return `${kolik} · ${baterie}${poloha}`;
}

/* ------------------------------------------------------------------ */
/* Řádek lodi (Z3, Z4) a osa kroků (Z5–Z11)                            */
/* ------------------------------------------------------------------ */

/** Stav lodi slovem — vždy, na vlastním místě, nikdy místo tlačítka (Z3). */
function slovoStavu(l: LodNaZastavce, v: VstupLodi): string {
    switch (l.stav) {
        case "Pozadavek":
            return "přihláška";
        case "KDoplneni":
            return "k doplnění";
        case "Prihlasena":
            return "nepřijela";
        case "Potvrzena":
            return odbavena(v) ? "na místě" : "dorazila";
        case "Vyloucena":
            return "vyloučená";
        default:
            return l.stav ? STAVY_UCASTI[l.stav].stitek : "";
    }
}

/**
 * Jedna loď: řádek se stavem slovem a „zbývá: …" (Z3, Z4), po klepnutí
 * osa kroků (Z5) a pod ní sbalený zbytek — kontakt, poznámka, historie
 * a všechny další přechody stavu, ať z dneška nic nezmizí.
 */
export function Radek({ l, s }: { l: LodNaZastavce; s: Spolecne }) {
    if (!l.stav) return null;
    const v = vstup(l, s);
    const sk = skupina(v);
    const vHre = sk !== "mimo" && sk !== "vyl";
    const zb = vHre && sk !== "ok" ? zbyva(v) : [];
    const dluh = sk === "ok" ? dluzi(v) : [];
    const t = s.telefony?.get(l.lodId);
    const otevrena =
        s.otevrena === l.prihlaskaId ||
        s.appka?.prihlaskaId === l.prihlaskaId ||
        s.qrRegaty?.prihlaskaId === l.prihlaskaId;

    return (
        <li id={`lod-${l.prihlaskaId}`} className={`rp-r pz-r pz-r-${sk}`}>
            <details className="pz-d" open={otevrena || undefined}>
                <summary className="pz-rh">
                    <span className="rp-jm">
                        <b>{l.lod}</b>
                        <small>
                            {[l.cisloPlachty ?? "bez čísla", l.pujcovni ? "půjčovní" : null, l.typLodi, l.kategorie]
                                .filter(Boolean)
                                .join(" · ")}
                        </small>
                    </span>
                    <span className={`pz-stav pz-s-${sk}`}>{slovoStavu(l, v)}</span>
                    {(zb.length > 0 || dluh.length > 0 || l.stav === "Potvrzena") && (
                        <span className="pz-zb">
                            {zb.length > 0 && (
                                <>
                                    zbývá:{" "}
                                    {zb.map((k) => (
                                        <em key={k}>{slovoKroku(k, l.pujcovni)}</em>
                                    ))}
                                </>
                            )}
                            {/* Odbavená s dlužným dokladem (rozhodnutí 2): oranžová
                                značka slovem, dokud se to nedořeší. */}
                            {dluh.length > 0 && (
                                <em className="chybi">chybí: {dluh.map((k) => slovoKroku(k)).join(", ")}</em>
                            )}
                            {l.stav === "Potvrzena" && vysila(v) && t && (
                                <em className="hot">
                                    {sklonuj(t.telefonu, "telefon", "telefony", "telefonů")} ✓ {t.telefonu}
                                </em>
                            )}
                        </span>
                    )}
                    <Znacky l={l} bezTel={bezTelefonu(v)} odepnuty={t?.stav === "odepnuty"} />
                </summary>
                {s.hlaska && s.otevrena === l.prihlaskaId && (
                    <p
                        className={`hlaska ${s.hlaska.chyba ? "chyba" : "hotovo"} pz-hlaska`}
                        role={s.hlaska.chyba ? "alert" : "status"}
                    >
                        {s.hlaska.text}
                    </p>
                )}
                {(l.stav === "Pozadavek" || l.stav === "KDoplneni") && l.profil && <Profil l={l} />}
                {vHre ? <Osa l={l} s={s} v={v} /> : <Detail l={l} s={s} />}
                {vHre && <QrNaRegatu l={l} s={s} />}
                {vHre && (
                    <details className="pz-zbytek">
                        <summary>Kontakt · poznámka · historie · další přechody</summary>
                        <Detail l={l} s={s} />
                    </details>
                )}
            </details>
            {l.stav === "KDoplneni" && l.duvod && <p className="rp-duvod">{l.duvod}</p>}
        </li>
    );
}

/** Co osa neřekne a pořadatel to má vidět hned: role, plachta, rozhodčí. */
function Znacky({ l, bezTel, odepnuty }: { l: LodNaZastavce; bezTel?: boolean; odepnuty?: boolean }) {
    const znacky = [
        // DR2-3: loď bez telefonu na vodu jde, jen je to vidět.
        bezTel && (
            <Fakt
                key="beztel"
                n="telefon-ne"
                text={odepnuty ? "odepnutý telefon" : "bez telefonu"}
                title={odepnuty ? "Telefon lodi je odepnutý ze sledování" : "Loď nemá spárovaný telefon"}
                tr="pozor"
            />
        ),
        l.zUctuKapitana && l.stav === "Pozadavek" && (
            <Fakt
                key="ucet"
                n="hotovo"
                text="z účtu kapitána"
                title="Z účtu schváleného kapitána — loď je prověřená, stačí zapsat"
                tr="ok"
            />
        ),
        // PL6-3, PL6-4: co rozhodčí musí vědět dřív, než schválí.
        (l.stav === "Pozadavek" || l.stav === "KDoplneni") && l.profil?.novaLod && (
            <Nove key="nova" text="nová loď" title="Loď pohár ještě nejela: nové je všechno" />
        ),
        (l.stav === "Pozadavek" || l.stav === "KDoplneni") && l.pujcovni && (
            <Nove key="pujcovna" text="z půjčovny" pozor title="Loď z půjčovny: kormidelník je ten, kdo ji přihlásil" />
        ),
        (l.stav === "Pozadavek" || l.stav === "KDoplneni") && l.profil?.prihlasujeJiny && (
            <Nove
                key="jiny"
                text="přihlašuje jiný než majitel"
                pozor
                title="Přihlášku poslal účet, který u lodi není majitel ani kapitán"
            />
        ),
        // PL5, PL1-8: kapitán sám řekl, proč loď přihlašuje on.
        (l.stav === "Pozadavek" || l.stav === "KDoplneni") && l.profil?.zmenaKapitana === "Koupe" && (
            <Nove
                key="koupe"
                text="změna kapitána: koupě"
                pozor
                title="Kapitán napsal, že loď koupil. Schválením přihlášky potvrdíš předání; stará posádka a telefony se od lodi odpojí"
            />
        ),
        (l.stav === "Pozadavek" || l.stav === "KDoplneni") && l.profil?.zmenaKapitana === "Pujceni" && (
            <Nove key="pujceni" text="půjčená od majitele" title="Loď si na tuhle regatu půjčil od majitele; nic se nepředává" />
        ),
        (l.stav === "Pozadavek" || l.stav === "KDoplneni") && l.profil?.nove.includes("kapitan") && (
            <Nove key="kapitan" text="nový kapitán" pozor title="Na minulé regatě lodi kormidloval někdo jiný" />
        ),
        l.plachtaPujcovni && (
            <Fakt
                key="plachta"
                n="plachta"
                text={`plachta lodi ${l.plachtaPujcovni}`}
                title={`Plachtu ${l.cisloPlachty ?? ""} nese půjčovní loď ${l.plachtaPujcovni}. Není to ona?`}
                tr="pozor"
            />
        ),
        // Konflikt rolí je vidět i ve sbaleném řádku: rozhodčí ho má
        // rozseknout, ne objevit náhodou v detailu.
        l.konflikty && l.konflikty.length > 0 && (
            <Fakt
                key="role"
                n="ty"
                text="dvě role"
                title={l.konflikty.map((k) => k.veta).join(" ")}
                tr="pozor"
            />
        ),
        l.rozhodlRozhodci && (
            <Fakt key="rozhodci" n="kladivko" text="rozhodl rozhodčí" title="Rozhodl rozhodčí — pořadatel to nepřepíše" />
        ),
        l.maVysledky && <Fakt key="vysledky" n="vysledky" text="má výsledky" title="Má výsledky" />,
    ].filter(Boolean);
    return znacky.length > 0 ? <span className="rp-fk pz-znacky">{znacky}</span> : null;
}

/** Štítek „nové“ (PL6-3): slovo, ne barva, ať je čitelné i černobíle. */
function Nove({ text, title, pozor }: { text: string; title: string; pozor?: boolean }) {
    return (
        <span className={`pz-nove${pozor ? " pozor" : ""}`} title={title}>
            {text}
        </span>
    );
}

/**
 * <b>Profil lodi ve čtyřech dlaždicích</b> (PL6-2, Filip 14. 12. 2026):
 * loď se znakem, kapitán, kdo jede, a jak loď jela v poháru. Rozhodčí vidí
 * všechno, ne jen změny, a nemusí odcházet jinam. Co je proti minulé regatě
 * nové, nese štítek u údaje.
 */
function Profil({ l }: { l: LodNaZastavce }) {
    const p = l.profil!;
    const nove = (co: string) => !p.novaLod && p.nove.includes(co) && <span className="pz-nove">nový</span>;
    const clenove = l.clenove ?? [];
    return (
        <div className="pz-profil" aria-label={`Profil lodi ${l.lod}`}>
            <div>
                <b>Loď</b>
                {l.lod} · {l.cisloPlachty ?? "bez čísla"}
                <br />
                {[l.typLodi, l.kategorie].filter(Boolean).join(" · ")}
                <br />
                Znak: {p.poznavaciZnak ?? <em>chybí</em>}{" "}
                {!p.novaLod && p.nove.includes("znak") && <span className="pz-nove">nový</span>}
            </div>
            <div>
                <b>Kapitán</b>
                {l.kapitan ?? l.majitel} {nove("kapitan")}
                <br />
                {[l.telefon, l.zUctuKapitana ? "s účtem" : null].filter(Boolean).join(" · ") || <em>bez kontaktu</em>}
                {p.zmenaKapitana === "Koupe" && (
                    <>
                        <br />
                        <small>změna kapitána: koupě, schválením potvrdíš předání</small>
                    </>
                )}
            </div>
            <div>
                <b>Jede{l.pocetOsob ? ` · ${l.pocetOsob} ${l.pocetOsob === 1 ? "osoba" : l.pocetOsob < 5 ? "osoby" : "osob"}` : ""}</b>
                {clenove.length > 0
                    ? clenove.map((c) => (
                          <span key={c.id} className="pz-clen">
                              {c.jmeno}
                          </span>
                      ))
                    : (l.posadka ?? <em>posádku nenapsal</em>)}
            </div>
            <div>
                <b>V poháru</b>
                {p.novaLod
                    ? "první regata v poháru"
                    : `letos ${p.regatVRocniku} ${p.regatVRocniku === 1 ? "regata" : p.regatVRocniku > 1 && p.regatVRocniku < 5 ? "regaty" : "regat"}`}
                <br />
                <small>body zůstávají lodi</small>
            </div>
        </div>
    );
}

/** Kroky, ke kterým se dá vrátit (`?znovu=`). Souhlas je záznam toho, co
 *  kapitán potvrdil, a příjezd vrací „Zrušit prezenci" v detailu. */
export const ZNOVU: readonly Krok[] = ["startovne", "kapitan", "telefony"];

const IKONA_KROKU: Record<Krok, Ikona> = {
    zapis: "hotovo",
    prijezd: "kotva",
    startovne: "penize",
    souhlas: "souhlas",
    kapitan: "ty",
    telefony: "signal",
    odbavena: "hotovo",
};

/** Jedna volba pod krokem na řadě: tlačítko a pod ním věta následku. */
function Volba({ children, veta }: { children: ReactNode; veta?: ReactNode }) {
    return (
        <span className="pz-volba">
            {children}
            {veta && <small>{veta}</small>}
        </span>
    );
}

/**
 * Svislá osa kroků lodi (Z5). Volby jsou jen pod krokem na řadě; co teď
 * nejde, se nenabízí. Každý formulář nese loď a odložené doklady, takže
 * se stránka vrátí na tutéž loď s dalším krokem na řadě (Z6).
 */
function Osa({ l, s, v }: { l: LodNaZastavce; s: Spolecne; v: VstupLodi }) {
    const nesmi = nesmiKroky(s);
    const osa = osaLodi(v, s.otevrena === l.prihlaskaId ? s.preskoc : [], nesmi);
    const h = hotove(v);
    const preskoc = s.otevrena === l.prihlaskaId ? s.preskoc : [];
    const znovu = s.otevrena === l.prihlaskaId && s.znovu && !nesmi.includes(s.znovu) ? s.znovu : undefined;
    const sk = (k: Krok): StavKroku => (k === znovu ? "na-rade" : osa.find((o) => o.krok === k)!.stav);
    const skryte = <Skryte serie={s.serie} zavod={s.zavod} lod={l} preskoc={preskoc} />;
    const odloz = (k: Krok) => adresa(s, l, { preskoc: [...preskoc, k].join(",") });
    const vratit = (k: Krok) => {
        const zbyle = preskoc.filter((p) => p !== k);
        return adresa(s, l, zbyle.length ? { preskoc: zbyle.join(",") } : {});
    };
    const prijela = [...(l.historie ?? [])].reverse().find((z) => z.na === "Potvrzena");
    const t = s.telefony?.get(l.lodId);
    const p = s.polohy?.get(l.lodId);
    const smi = (na: StavUcasti) => l.mozneStavy.includes(na);

    const krok = (k: Krok): { nazev: string; drobne?: ReactNode; volby?: ReactNode } => {
        const stav = sk(k);
        switch (k) {
            case "zapis":
                if (stav === "ok")
                    return {
                        nazev: "Zapsaná",
                        drobne: l.podanoV
                            ? `${l.zUctuKapitana ? "z účtu kapitána" : "z webu"} ${cas(l.podanoV)}`
                            : undefined,
                    };
                return {
                    nazev: l.stav === "KDoplneni" ? "Vrácená k doplnění" : "Přihláška z webu",
                    drobne:
                        l.stav === "KDoplneni"
                            ? "kapitán doplní u stolu ústně"
                            : l.zUctuKapitana
                              ? "z účtu kapitána — prověřená"
                              : "na veřejné listině ještě není",
                    volby: stav === "na-rade" && (
                        <span className="pz-volby">
                            {smi("Prihlasena") && (
                                <Volba veta="Na veřejné listině. Pak čeká, až přijede.">
                                    <form action={stavLodiAkce}>
                                        {skryte}
                                        <input type="hidden" name="stav" value="Prihlasena" />
                                        <button type="submit" className="rz-btn">
                                            <I n="hotovo" />
                                            {l.stav === "KDoplneni" ? `Schválit ${l.lod} i tak` : `Schválit ${l.lod}`}
                                        </button>
                                    </form>
                                </Volba>
                            )}
                            {smi("Potvrzena") && (
                                <Volba veta="Stojí u stolu: zapsaná a rovnou na místě.">
                                    <form action={stavLodiAkce}>
                                        {skryte}
                                        <input type="hidden" name="stav" value="Potvrzena" />
                                        <button type="submit" className="rz-btn sek" aria-label={`Schválit, přijela — ${l.lod}`}>
                                            <I n="kotva" />
                                            Schválit, přijela
                                        </button>
                                    </form>
                                </Volba>
                            )}
                            {/* PL6-5: vrácení je u přihlášky z webu stejně časté
                                jako schválení, tak stojí hned vedle, ne v „dalších
                                přechodech". Důvod je povinný: kapitán ho dostane
                                pushem i mailem a uvidí ho v kalendáři. */}
                            {l.stav === "Pozadavek" && smi("KDoplneni") && (
                                <Volba veta="Kapitán dostane otázku a přihlášku opraví.">
                                    <details className="rp-sduvodem">
                                        <summary className="rz-btn sek">
                                            <I n="zpet" />
                                            Doptat se
                                        </summary>
                                        <form action={stavLodiAkce} className="rp-duvod-f">
                                            {skryte}
                                            <input type="hidden" name="stav" value="KDoplneni" />
                                            <textarea
                                                name="duvod"
                                                required
                                                rows={2}
                                                maxLength={500}
                                                placeholder="Co má kapitán doplnit?"
                                                aria-label={`Co má kapitán lodi ${l.lod} doplnit`}
                                            />
                                            <button type="submit" className="rz-btn">
                                                Vrátit {l.lod} kapitánovi
                                            </button>
                                        </form>
                                    </details>
                                </Volba>
                            )}
                        </span>
                    ),
                };
            case "prijezd":
                if (stav === "ok")
                    return {
                        nazev: "Přijela",
                        drobne: `${prijela ? `${hodina(prijela.kdy)} · ` : ""}vrátit: „Zrušit prezenci" níž`,
                    };
                return {
                    nazev: stav === "na-rade" ? "Přijela?" : "Příjezd",
                    drobne: stav === "na-rade" ? (l.pujcovni ? "kormidelník u stolu" : "kapitán u stolu") : undefined,
                    volby: stav === "na-rade" && (
                        <span className="pz-volby">
                            {smi("Potvrzena") && (
                                <Volba veta="Na webu bez poznámky, startuje.">
                                    <form action={stavLodiAkce}>
                                        {skryte}
                                        <input type="hidden" name="stav" value="Potvrzena" />
                                        <button type="submit" className="rz-btn" aria-label={`Přijela — ${l.lod}`}>
                                            <I n="kotva" />
                                            Přijela
                                        </button>
                                    </form>
                                </Volba>
                            )}
                            {smi("Nedostavila") && (
                                <Volba veta="Druhé klepnutí. Body za neúčast.">
                                    <DruheKlepnuti
                                        shrnuti={
                                            <>
                                                <I n="zrus" />
                                                Nepřijede…
                                            </>
                                        }
                                        veta={`${l.lod} se nedostavila: zmizí z listiny a za regatu dostane body za neúčast. Vrátit to jde, dokud přihlášky běží.`}
                                        tlacitko={`Nepřijede — ${l.lod}`}
                                        akce={stavLodiAkce}
                                        trida="pz-neprijede"
                                        popisek={`Nepřijede — ${l.lod}`}
                                    >
                                        {skryte}
                                        <input type="hidden" name="stav" value="Nedostavila" />
                                    </DruheKlepnuti>
                                </Volba>
                            )}
                        </span>
                    ),
                };
            case "startovne": {
                if (stav === "ok")
                    return { nazev: "Startovné zaplacené", drobne: l.startovnePoznamka ?? undefined };
                if (nesmi.includes("startovne")) return { nazev: "Startovné", drobne: "vybírá pořadatel regaty" };
                const platba = (zpusob: string, hlavni: boolean) => (
                    <form action={startovneAkce}>
                        {skryte}
                        <input type="hidden" name="zaplaceno" value="on" />
                        <input type="hidden" name="poznamka" value={zpusob} />
                        <button
                            type="submit"
                            className={`rz-btn${hlavni ? "" : " sek"}`}
                            aria-label={`Startovné ${zpusob} — ${l.lod}`}
                        >
                            <I n="penize" />
                            {zpusob === "hotově" ? "Hotově" : "Převodem"}
                        </button>
                    </form>
                );
                if (stav === "chybi")
                    return {
                        nazev: "Startovné nezaplacené",
                        drobne: (
                            <>
                                odložené — loď na místo pustí, s oranžovou značkou ·{" "}
                                <Link href={vratit("startovne")}>vrátit se k němu</Link>
                            </>
                        ),
                    };
                return {
                    nazev: "Startovné",
                    drobne: stav === "zbyva" ? "hotově / převodem — jedno klepnutí" : undefined,
                    volby: stav === "na-rade" && (
                        <>
                            <span className="pz-volby">
                                <Volba>{platba("hotově", true)}</Volba>
                                <Volba>{platba("převodem", false)}</Volba>
                            </span>
                            <span className="pz-preskoc">
                                {l.zaplaceno ? (
                                    // Návrat k zaplacenému (`?znovu=`): překliknutí se vrací
                                    // tímhle, „Později" by tu nic neznamenalo.
                                    <form action={startovneAkce}>
                                        {skryte}
                                        <input type="hidden" name="poznamka" value={l.startovnePoznamka ?? ""} />
                                        <button type="submit" className="pz-odkaz">
                                            Nezaplaceno
                                        </button>
                                    </form>
                                ) : (
                                    <Link href={odloz("startovne")}>Později</Link>
                                )}
                                <details className="pz-jinak">
                                    <summary>jinak (poznámka)…</summary>
                                    <form action={startovneAkce} className="rp-startovne">
                                        {skryte}
                                        <label title="Startovné zaplaceno">
                                            <input type="checkbox" name="zaplaceno" defaultChecked={l.zaplaceno} />
                                            zaplaceno
                                        </label>
                                        <input
                                            name="poznamka"
                                            maxLength={200}
                                            defaultValue={l.startovnePoznamka ?? ""}
                                            placeholder="kartou, zaplatí po regatě…"
                                            aria-label="Poznámka ke startovnému"
                                        />
                                        <button type="submit" className="rz-btn sek">
                                            Uložit
                                        </button>
                                    </form>
                                </details>
                            </span>
                        </>
                    ),
                };
            }
            case "souhlas": {
                const kdo = l.pujcovni ? "kormidelníka" : "kapitána";
                if (stav === "ok")
                    return {
                        nazev: `Souhlas ${kdo}`,
                        // Přihláška z účtu nese souhlas sama (od 5. 12. 2026).
                        drobne: `${l.podanoV && l.souhlasV === l.podanoV ? "z přihlášky " : ""}${cas(l.souhlasV!)}`,
                    };
                if (stav === "chybi")
                    return {
                        nazev: `Souhlas ${kdo} chybí`,
                        drobne: (
                            <>
                                odložený — loď na místo pustí, s oranžovou značkou ·{" "}
                                <Link href={vratit("souhlas")}>vrátit se k němu</Link>
                            </>
                        ),
                    };
                return {
                    nazev: `Souhlas ${kdo}`,
                    drobne: stav === "na-rade" ? "pravidla, vlastní nebezpečí, záznam polohy" : undefined,
                    volby: stav === "na-rade" && (
                        <>
                            <span className="pz-volby jedna">
                                <Volba veta="Zaznamenáš, co ti potvrdil. Plné znění je v nápovědě pole.">
                                    {/* DR2-2: zaškrtávací pole říká přesněji, co se
                                        zaznamenává; bez javascriptu se odešle tlačítkem. */}
                                    {/* Tvar `<form action={souhlasAkce}>` čte
                                        tools/kontrola-souhlasu.py; třída je proto na obalu. */}
                                    <form action={souhlasAkce}>
                                        {skryte}
                                        <span className="pz-souhlas-f">
                                            <label title={s.souhlasZneni}>
                                                <input
                                                    type="checkbox"
                                                    name="souhlas"
                                                    value="ano"
                                                    required
                                                    aria-description={s.souhlasZneni}
                                                />
                                                {l.pujcovni ? "Kormidelník" : "Kapitán"} souhlasí s pravidly
                                            </label>
                                            <button type="submit" className="rz-btn" aria-label={`Zaznamenat souhlas — ${l.lod}`}>
                                                <I n="souhlas" />
                                                Zaznamenat
                                            </button>
                                        </span>
                                    </form>
                                </Volba>
                            </span>
                            <span className="pz-preskoc">
                                <Link href={odloz("souhlas")}>Později</Link>
                            </span>
                        </>
                    ),
                };
            }
            case "kapitan": {
                if (stav === "ok")
                    return l.docasnyKapitan
                        ? { nazev: "Dočasný kapitán", drobne: "jen na tuhle regatu" }
                        : { nazev: "Kapitán", drobne: l.kapitan ? `${l.kapitan} · s účtem` : "s účtem" };
                const docasny = (hlavni: boolean) => (
                    <form action={qrNaRegatuAkce}>
                        {skryte}
                        <input type="hidden" name="lodId" value={l.lodId ?? ""} />
                        <input type="hidden" name="docasnyKapitan" value="ano" />
                        <button
                            type="submit"
                            className={`rz-btn${hlavni ? "" : " sek"}`}
                            aria-label={`Dočasný kapitán — ${l.lod}`}
                        >
                            <I n="qr" />
                            Dočasný kapitán
                        </button>
                    </form>
                );
                const vetaDocasny = (
                    <>
                        <b>Jen dnes.</b> QR do telefonu na tuhle regatu, nic trvalého.
                    </>
                );
                if (l.pujcovni)
                    return {
                        nazev: "Dočasný kapitán",
                        drobne: "půjčovní loď: trvalý kapitán se nenabízí",
                        volby: stav === "na-rade" && naRegatuQr(l) && (
                            <span className="pz-volby jedna">
                                <Volba veta={vetaDocasny}>{docasny(true)}</Volba>
                            </span>
                        ),
                    };
                const trvaly = doAppky(l) && (
                    <Volba
                        veta={
                            <>
                                <b>Natrvalo.</b> Účet a kapitán lodi i na dalších regatách.
                            </>
                        }
                    >
                        <Link
                            href={adresa(s, l, { appka: String(l.prihlaskaId), ...(preskoc.length ? { preskoc: preskoc.join(",") } : {}) })}
                            className="rz-btn sek"
                            aria-label={`Trvalý kapitán — ${l.lod}`}
                        >
                            <I n="ty" />
                            Trvalý kapitán
                        </Link>
                    </Volba>
                );
                // Loď bez značky, jejíž majitel není nikdo z přihlášky: cizí
                // člověk u stolu má být spíš dočasný (konzilium půjčovní lodi).
                const docasnyPrvni = l.vypadaJakoPujcovni;
                return {
                    nazev: "Kapitán",
                    drobne:
                        stav !== "na-rade"
                            ? undefined
                            : znovu === "kapitan" && !doAppky(l) && !l.docasnyKapitan
                              ? // Návrat k hotovému kapitánovi s účtem: ten zůstává,
                                // měnit ho smí správce ročníku. U stolu jde jen
                                // přidat, kdo dnes kormidluje místo něj.
                                `${l.kapitan ? `${l.kapitan} — ` : ""}kapitán s účtem zůstává, mění ho správce ročníku. Kormidluje dnes někdo jiný?`
                              : znovu === "kapitan" && l.docasnyKapitan
                                ? "dnes dočasný · natrvalo, nebo nové QR na dnešek"
                                : `${l.kapitan ?? l.majitel ?? "kdo stojí u stolu"}, účet nemá · vyber jednu cestu`,
                    volby: stav === "na-rade" && naRegatuQr(l) && (
                        <>
                            <span className="pz-volby">
                                {docasnyPrvni ? (
                                    <>
                                        <Volba veta={vetaDocasny}>{docasny(true)}</Volba>
                                        {trvaly}
                                    </>
                                ) : (
                                    <>
                                        {trvaly}
                                        <Volba veta={vetaDocasny}>{docasny(false)}</Volba>
                                    </>
                                )}
                            </span>
                            {s.appka?.prihlaskaId === l.prihlaskaId && doAppky(l) && <DoAppky l={l} s={s} preskoc={preskoc} />}
                        </>
                    ),
                };
            }
            case "telefony":
                return {
                    nazev: stav === "ok" ? "Telefony na trackeru" : "Telefony",
                    drobne: (
                        <>
                            {t && t.telefonu > 0 && <Baterie t={t} />}
                            {telefonyVeta(t, p, !!s.polohy)}
                        </>
                    ),
                    volby: stav === "na-rade" && naRegatuQr(l) && (
                        <span className="pz-volby jedna">
                            <Volba veta="Telefony dál vydává kapitán z appky. Tohle je záloha: telefon vysílá za loď jen na tuhle regatu.">
                                <form action={qrNaRegatuAkce} className="pz-qr-f">
                                    {skryte}
                                    <input type="hidden" name="lodId" value={l.lodId ?? ""} />
                                    <input
                                        name="jmeno"
                                        maxLength={120}
                                        autoComplete="off"
                                        placeholder="jméno (nepovinné)"
                                        aria-label="Jméno toho, kdo pojede (nepovinné)"
                                    />
                                    <button type="submit" className="rz-btn sek" aria-label={`Další QR na regatu — ${l.lod}`}>
                                        <I n="qr" />
                                        Další QR na regatu
                                    </button>
                                </form>
                            </Volba>
                        </span>
                    ),
                };
            case "odbavena":
                return {
                    nazev: stav === "chybi" ? "Na místě, s dluhem" : "Na místě",
                    drobne:
                        stav === "chybi"
                            ? `chybí: ${dluzi(v).map((d) => slovoKroku(d)).join(", ")}`
                            : stav === "ok"
                              ? "startuje"
                              : h.prijezd
                                ? "až bude kapitán"
                                : undefined,
                };
        }
    };

    return (
        <ol className="pz-osa" aria-label={`Kroky lodi ${l.lod}`}>
            {osa.map(({ krok: k, stav: puvodni }: { krok: Krok; stav: StavKroku }) => {
                const stav = sk(k);
                const { nazev, drobne, volby } = krok(k);
                // Ke každému kroku s volbami se dá vrátit i po překliknutí
                // a sáhnout i na ten, který ještě na řadě není.
                const zmenit =
                    k !== znovu && ZNOVU.includes(k) && !nesmi.includes(k) && (puvodni === "ok" || puvodni === "zbyva") && (k !== "kapitan" && k !== "telefony" || naRegatuQr(l));
                return (
                    <li key={k} className={`pz-krok ${stav}`}>
                        <span className="pz-uzel">
                            <I n={IKONA_KROKU[k]} />
                        </span>
                        <span className="pz-kt">
                            <b>{nazev}</b>
                            {drobne && <small>{drobne}</small>}
                            {zmenit && (
                                <small className="pz-znovu">
                                    <Link href={adresa(s, l, { znovu: k, ...(preskoc.length ? { preskoc: preskoc.join(",") } : {}) })}>
                                        {puvodni === "ok" ? "změnit" : "udělat teď"}
                                    </Link>
                                </small>
                            )}
                            {volby}
                            {k === znovu && (
                                <small className="pz-znovu">
                                    <Link href={adresa(s, l, preskoc.length ? { preskoc: preskoc.join(",") } : {})}>
                                        nechat, jak je
                                    </Link>
                                </small>
                            )}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}

/** Kontakt, poznámka, startovné s poznámkou, všechny přechody a historie. */
function Detail({ l, s }: { l: LodNaZastavce; s: Spolecne }) {
    const stav = l.stav!;
    const dalsi = l.mozneStavy.filter((na): na is StavUcasti => na != null);
    const preskoc = s.otevrena === l.prihlaskaId ? s.preskoc : [];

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
                                <a href={`tel:${l.telefon.replace(/[^\d+]/g, "")}`}>{l.telefon}</a>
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
                {l.pujcovni && (
                    <div className="rz-fc">
                        <I n="qr" />
                        <span>
                            <b>{l.qrNaRegatu}</b>
                            <small>QR na regatu vydaných</small>
                        </span>
                    </div>
                )}
                {l.podanoV && (
                    <div className="rz-fc">
                        <I n="hodiny" />
                        <span>
                            <b>{cas(l.podanoV)}</b>
                            <small>{l.zUctuKapitana ? "z účtu kapitána" : "z webu"}</small>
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

            {skupinaStavu(stav) !== "mimo" && s.smiStartovne !== false && (
                <form action={startovneAkce} className="rp-startovne">
                    <Skryte serie={s.serie} zavod={s.zavod} lod={l} preskoc={preskoc} />
                    <label title="Startovné zaplaceno">
                        <input type="checkbox" name="zaplaceno" defaultChecked={l.zaplaceno} />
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
            )}

            <div className="rp-ukony">
                {dalsi
                    .filter((na) => !potrebujeDuvod(na))
                    .map((na) => (
                        <form key={na} action={stavLodiAkce}>
                            <Skryte serie={s.serie} zavod={s.zavod} lod={l} preskoc={preskoc} />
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
                        <summary className="rz-btn sek rp-uk" title={STAVY_UCASTI[na].popis}>
                            <I n={na === "KDoplneni" ? "zpet" : na === "Vyloucena" ? "kladivko" : "zrus"} />
                            {tlacitko(stav, na)}…
                        </summary>
                        <form action={stavLodiAkce} className="rp-duvod-f">
                            <Skryte serie={s.serie} zavod={s.zavod} lod={l} preskoc={preskoc} />
                            <input type="hidden" name="stav" value={na} />
                            <textarea
                                name="duvod"
                                required
                                rows={2}
                                maxLength={500}
                                placeholder={na === "KDoplneni" ? "Co má kapitán doplnit" : "Proč"}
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
                                    <Skryte serie={s.serie} zavod={s.zavod} lod={l} preskoc={preskoc} />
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
                        Historie · {l.historie.length} {sklonuj(l.historie.length, "změna", "změny", "změn")}
                    </summary>
                    <ol>
                        {l.historie.map((z, i) => (
                            <li key={i}>
                                {cas(z.kdy)} · {z.kdo ?? "z webu"}
                                {z.rozhodci && " (rozhodčí)"}: {z.ze ? `${STAVY_UCASTI[z.ze].stitek} → ` : ""}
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
/* Fronta podle toho, co blokuje start (Z2)                            */
/* ------------------------------------------------------------------ */

/** Nadpis skupiny fronty: barevný čtvereček, slovo, počet. */
function Nadpis({ d, text, pocet, drobne }: { d: Skupina; text: string; pocet: number; drobne?: string }) {
    return (
        <h3 className={`pz-sk pz-sk-${d}`}>
            <i aria-hidden="true" />
            {text} · {pocet}
            {drobne && <small>{drobne}</small>}
        </h3>
    );
}

function Seznam({ lode, s }: { lode: LodNaZastavce[]; s: Spolecne }) {
    return (
        <ul className="rp-seznam">
            {lode.map((l) => (
                <Radek key={l.prihlaskaId} l={l} s={s} />
            ))}
        </ul>
    );
}

/**
 * Fronta u stolu (Z2): přihlásit loď na místě · na tahu jsi ty · čeká se
 * na kapitána · nepřijely · na místě, něco chybí · odbavené (sbalené) ·
 * vyloučené. Loď, která právě přišla, je mezi „nepřijely", ne v kategorii.
 * Když nikdo nečeká, vrátí se listina po kategoriích.
 */
export function Fronta({
    lode,
    kategorie,
    s,
    smiSpravovat,
    pridat,
}: {
    lode: LodNaZastavce[];
    kategorie: string[];
    s: Spolecne;
    smiSpravovat: boolean;
    /** „Přihlásit loď na místě" — první řádek fronty. */
    pridat?: ReactNode;
}) {
    const sk = (l: LodNaZastavce) => skupina(vstup(l, s));
    const v = (d: Skupina) => lode.filter((l) => sk(l) === d);
    const ty = v("ty"), vr = v("vr"), ceka = v("ceka"), chybi = v("chybi"), ok = v("ok"), vyl = v("vyl");
    const proverene = ty.filter((l) => l.zUctuKapitana && l.mozneStavy.includes("Prihlasena"));
    const nikdoNeceka = ty.length + vr.length + ceka.length + chybi.length === 0;

    return (
        <section className="pz-fronta" aria-label="Lodě u stolu">
            {pridat}
            {ty.length > 0 && (
                <>
                    <div className="rp-tah-h">
                        {/* Na tahu je jen ten, komu server u lodi nějaký úkon pustí (DR14). */}
                        <Nadpis
                            d="ty"
                            text={ty.some((l) => l.mozneStavy.length > 0) ? "Na tahu jsi ty" : "Čeká na rozhodčího"}
                            pocet={ty.length}
                            drobne="z webu, na veřejné listině ještě nejsou"
                        />
                        {smiSpravovat && proverene.length > 1 && (
                            <form action={zapsatProvereneAkce}>
                                <input type="hidden" name="serie" value={s.serie} />
                                <input type="hidden" name="zavod" value={s.zavod} />
                                {proverene.map((l) => (
                                    <input key={l.prihlaskaId} type="hidden" name="prihlaskaId" value={l.prihlaskaId} />
                                ))}
                                <button
                                    type="submit"
                                    className="rz-btn sek"
                                    title={`Přihlášky z účtů schválených kapitánů: ${proverene.map((l) => l.lod).join(", ")}`}
                                >
                                    <I n="hotovo" />
                                    Schválit {proverene.length}{" "}
                                    {sklonuj(proverene.length, "prověřenou", "prověřené", "prověřených")}
                                </button>
                            </form>
                        )}
                    </div>
                    <Seznam lode={ty} s={s} />
                </>
            )}
            {vr.length > 0 && (
                <>
                    <Nadpis d="vr" text="Čeká na kapitána" pocet={vr.length} drobne="vrácené k doplnění" />
                    <Seznam lode={vr} s={s} />
                </>
            )}
            {ceka.length > 0 && (
                <>
                    <Nadpis d="ceka" text="Schválené" pocet={ceka.length} drobne="nepřijely, čeká se na loď" />
                    <Seznam lode={ceka} s={s} />
                </>
            )}
            {chybi.length > 0 && (
                <>
                    <Nadpis d="chybi" text="Dorazily, něco chybí" pocet={chybi.length} />
                    <Seznam lode={chybi} s={s} />
                </>
            )}
            {nikdoNeceka ? (
                <Listina lode={[...ok, ...vyl]} kategorie={kategorie} s={s} />
            ) : (
                <>
                    {ok.length > 0 && (
                        <details
                            className="pz-sbal"
                            open={ok.some((l) => l.prihlaskaId === s.otevrena) || undefined}
                        >
                            <summary>
                                <Nadpis d="ok" text="Na místě" pocet={ok.length} drobne="sbalené" />
                            </summary>
                            <Seznam lode={ok} s={s} />
                        </details>
                    )}
                    {vyl.length > 0 && (
                        <>
                            <Nadpis d="vyl" text="Vyloučené" pocet={vyl.length} />
                            <Seznam lode={vyl} s={s} />
                        </>
                    )}
                </>
            )}
        </section>
    );
}

/* ------------------------------------------------------------------ */
/* Listina po kategoriích (po prezenci) a mimo závod                   */
/* ------------------------------------------------------------------ */

function Listina({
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
                const ok = vKat.filter((l) => l.stav === "Potvrzena").length;
                return (
                    <section key={k} className="rp-listina" aria-label={k}>
                        <h3 className="rp-listina-h">
                            {k}
                            <span>{ok ? `${ok} na místě` : ""}</span>
                        </h3>
                        <Seznam lode={vKat} s={s} />
                    </section>
                );
            })}
        </>
    );
}

export function MimoZavod({ lode, s }: { lode: LodNaZastavce[]; s: Spolecne }) {
    if (lode.length === 0) return null;
    return (
        <details
            className="rz-dalsi rp-mimo"
            open={lode.some((l) => l.prihlaskaId === s.otevrena) || undefined}
        >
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
            <Seznam lode={lode} s={s} />
        </details>
    );
}

/* ------------------------------------------------------------------ */
/* Panely kroku Kapitán a Telefony                                     */
/* ------------------------------------------------------------------ */

/**
 * <b>Trvalý kapitán u stolu</b> (Filip, 9. 12. 2026). E-mail předvyplněný
 * z přihlášky, jedno klepnutí založí účet, udělá kapitána a ukáže QR.
 * Posádce pak QR vydává kapitán sám z appky.
 */
function DoAppky({ l, s, preskoc }: { l: LodNaZastavce; s: Spolecne; preskoc: readonly Krok[] }) {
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
                    <Skryte serie={s.serie} zavod={s.zavod} lod={l} preskoc={preskoc} />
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
 * <b>QR na regatu od stolu</b> — výsledek kroku Kapitán (dočasný kapitán)
 * nebo Telefony (záloha za appku kapitána). Panel stojí pod osou lodi;
 * náhled se klepnutím zvětší přes celou obrazovku (`:target`, bez
 * javascriptu). Pruh je uvnitř rámečku, ať je i na snímku.
 */
function QrNaRegatu({ l, s }: { l: LodNaZastavce; s: Spolecne }) {
    const q = s.qrRegaty?.prihlaskaId === l.prihlaskaId ? s.qrRegaty : undefined;
    if (!q) return null;
    if (!q.qr)
        return q.chyba ? (
            <p className="hlaska chyba rp-qr-mimo" role="alert">
                {q.chyba}
            </p>
        ) : null;

    const docasny = q.docasny || l.pujcovni;
    const preskoc = s.otevrena === l.prihlaskaId ? s.preskoc : [];
    const cela = `qr-cela-${l.prihlaskaId}`;
    const pruh = [
        `Loď ${l.lod}${l.cisloPlachty ? ` · ${l.cisloPlachty}` : ""}`,
        `${docasny ? "Kapitán" : "Vysílá za ni"} jen na regatu ${s.zavodNazev ?? ""}`.trim(),
        `pro 1 telefon · do ${q.regataDo ? denKratce(q.regataDo) : q.doKdy ? cas(q.doKdy) : ""}`,
    ];
    const Ramecek = () => (
        <>
            <div dangerouslySetInnerHTML={{ __html: q.qr ?? "" }} />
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

    return (
        <div className="rp-stul rp-qr-mimo">
            <h5>
                <I n="qr" />
                {docasny ? "Dočasný kapitán" : "QR na regatu"} · loď {l.lod}
            </h5>
            <div className="rp-pak">
                <a href={`#${cela}`} className="qr s-pruhem" aria-label="Zvětšit QR přes celou obrazovku">
                    <Ramecek />
                </a>
                <div>
                    <b>Ať to načte foťákem telefon, který poveze{q.komu ? ` (${q.komu})` : ""}.</b>
                    <small>
                        {docasny && <>Z toho telefonu pak dostane QR na regatu i zbytek posádky. </>}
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
            <details className="rp-dalsi-qr">
                <summary>Další QR na regatu…</summary>
                <form action={qrNaRegatuAkce} className="rp-stul-f">
                    <Skryte serie={s.serie} zavod={s.zavod} lod={l} preskoc={preskoc} />
                    <input type="hidden" name="lodId" value={l.lodId ?? ""} />
                    <label>
                        Jméno toho, kdo pojede (nepovinné)
                        <input name="jmeno" maxLength={120} autoComplete="off" />
                    </label>
                    <button type="submit" className="rz-btn">
                        <I n="qr" />
                        Ukázat další QR
                    </button>
                </form>
            </details>
        </div>
    );
}
