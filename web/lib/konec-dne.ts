import type { DuvodKonceDne, KonecDne } from "@/lib/api";

/**
 * Konec závodního dne — <b>Jedeme do přístavu</b> (AP nad A) —, jak ho
 * web říká divákovi: v pruhu nad regatou i na tabuli v hospodě.
 *
 * <b>Jedno znění pro pruh, tabuli i appku.</b> Slova jsou dohodnutá
 * napříč klienty (28. 11. 2026); kdyby si pruh a tabule skládaly větu
 * každý po svém, rozešly by se s appkou při první úpravě. Mění se proto
 * jen všude naráz — názvy důvodů drží i `KonecDne.Nazev` v API.
 *
 * <b>Platnost počítá server</b>: detail regaty vydá konec dne jen tehdy,
 * když platí. Klient se ale dívá i na `platiDo`, protože stránka může
 * viset v mikrocache a tabule běží celý den bez načtení — „pro dnešek"
 * by jinak přežilo půlnoc. Konec regaty (`platiDo: null`) půlnocí
 * nevyprší.
 *
 * Pravidla mají testy (`web/testy/konec-dne.test.ts`).
 */

/** Názvy důvodů — stejnými slovy jako dlaždice v appce. */
export const NAZVY_DUVODU: Record<DuvodKonceDne, string> = {
  ProgramOdjety: "Program je odjetý",
  NedostatekVetru: "Nedostatek větru",
  Pocasi: "Počasí",
  Bezpecnost: "Bezpečnost",
  PosledniStart: "Poslední možný start",
};

/**
 * Konec dne, pokud teď platí, jinak `null`.
 *
 * <b>Nečitelné `platiDo` konec neruší.</b> Server ho vydal jako platný
 * a klient nemá čím doložit opak — schovat ho by znamenalo tvrdit, že se
 * pořád závodí.
 */
export function platnyKonecDne(
  konec: KonecDne | null | undefined,
  ted: number,
): KonecDne | null {
  if (!konec) return null;
  const mez = konec.platiDo ? Date.parse(konec.platiDo) : NaN;
  return Number.isFinite(mez) && ted >= mez ? null : konec;
}

/**
 * Kdy se den ukončil, pražským časem „H:MM" — jako `Vypsani.CasVPraze`
 * v API. Zóna je napevno: server jede v UTC a tabule má v hospodě říkat
 * tamní čas, ať ji otevře kdokoliv odkudkoliv.
 */
function vPraze(iso: string): string | null {
  const kdy = Date.parse(iso);
  if (!Number.isFinite(kdy)) return null;
  return new Intl.DateTimeFormat("cs-CZ", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Europe/Prague",
  }).format(kdy);
}

/**
 * Věta o konci dne: „Pro dnešek konec — jedeme do přístavu od 16:42 ·
 * Nedostatek větru", „Regata skončila — jedeme do přístavu od 17:05".
 * Stejně jako appka: „od" patří k přístavu, ne ke skončení. Důvod jen tehdy, když
 * ho rozhodčí řekl; neznámý kód z novějšího API se vynechá, ne vypíše.
 */
export function vetaKonceDne(konec: KonecDne): string {
  const co = `${konec.regataKonci ? "Regata skončila" : "Pro dnešek konec"} — jedeme do přístavu`;
  const od = vPraze(konec.v);
  const duvod = konec.duvod ? NAZVY_DUVODU[konec.duvod] : undefined;
  return [od ? `${co} od ${od}` : co, duvod].filter(Boolean).join(" · ");
}

/**
 * Jízda starší než tohle je zapomenutá — totéž číslo jako server
 * (`KonecDne.NejdelsiJizda`) a appka (`NEJDELSI_JIZDA_S`).
 */
export const NEJDELSI_JIZDA_MS = 30 * 60 * 60 * 1000;

/**
 * <b>Jede ta rozjížďka doopravdy?</b> Před koncem dne má přednost jen
 * jízda mladší třiceti hodin; starší je zapomenutá a vyhrává konec dne
 * (kontrola 29. 11. 2026 — pruh a tabule to do té doby řadily každý jinak).
 */
export function jedeDoopravdy(r: { stav: string; startV?: string | null }, ted: number): boolean {
  if (r.stav !== "Probiha") return false;
  const start = r.startV ? Date.parse(r.startV) : NaN;
  return !Number.isFinite(start) || ted - start <= NEJDELSI_JIZDA_MS;
}
