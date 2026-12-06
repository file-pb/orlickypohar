/**
 * <b>Limit odeslání na IP adresu</b> — antispam přihlášky do poháru bez
 * javascriptu (konzilium vstup kapitána, ZAVER bod 14). Spolu s pastí
 * (skryté pole) a stropem tří čekajících lodí na účet v API.
 *
 * V paměti procesu, ne v databázi: web běží jako jedna instance a limit má
 * zastavit skript, který formulář sype dokola, ne člověka. Po restartu se
 * počítá znovu, a to nevadí.
 *
 * Mezikrok „je to tvoje loď?“ se počítá stejně jako odeslání (ZAVER bod 2),
 * jinak by šel evidenci lodí prohledávat bez limitu.
 */

const OKNO_MS = 10 * 60 * 1000;
const NEJVIC = 10;

const pokusy = new Map<string, number[]>();

/**
 * Adresa klienta: `cf-connecting-ip`, stejně jako Traefik a nginx.
 *
 * Dřív tu byla první položka `x-forwarded-for`, jenže tu píše klient:
 * Cloudflare jeho hlavičku nechá a svou adresu připojí za ni, Traefik věří
 * rozsahům Cloudflaru a nechá ji taky. Skript s vymyšlenou hlavičkou tak
 * limit obcházel (konzilium vstup návštěvníka, 9-rizika kolo 3, ε).
 * `cf-connecting-ip` nastavuje Cloudflare sám a přepíše, co poslal klient.
 */
export function ipZPozadavku(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const pres = request.headers.get("x-forwarded-for");
  if (pres) return pres.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "neznama";
}

/** Zapíše pokus a vrátí `true`, když je adresa přes limit. */
export function prilisCasto(ip: string, ted = Date.now()): boolean {
  const cerstve = (pokusy.get(ip) ?? []).filter((t) => ted - t < OKNO_MS);
  cerstve.push(ted);
  pokusy.set(ip, cerstve);
  // Občas uklidit, ať mapa neroste s každou adresou, co kdy přišla.
  if (pokusy.size > 5000)
    for (const [k, v] of pokusy) if (v.every((t) => ted - t >= OKNO_MS)) pokusy.delete(k);
  return cerstve.length > NEJVIC;
}

export const PRILIS_CASTO = "Odesíláš to moc často. Počkej pár minut a zkus to znovu.";
