import type { components } from "./schema";

type Kod = NonNullable<components["schemas"]["KodVysledku"]>;

/**
 * Ukončení rozjížďky s kódy (CI2, Filip 15. 12. 2026) — protějšek
 * `radkyPriUkonceni` a `napisUkonceni` v appce (`app/src/lib/cil.ts`).
 *
 * *Zastavit čas* zůstává vedle: zastaví časomíru a papír se dopisuje dál.
 * Tohle k tomu zapíše kód lodím, které nedojely, a nejdřív ukáže komu.
 *
 * Čisté funkce bez `@/` importů, hlídá je `web/testy/ukonceni.test.ts`.
 */

/** Na co jde kód zbylé lodi přepnout. První je předvybraný. */
export const KODY_UKONCENI: readonly Kod[] = ["Dnf", "Dns", "Ret"];

export type VolbyUkonceni = Readonly<Record<number, Kod>>;

export const kodPriUkonceni = (id: number, volby: VolbyUkonceni): Kod => volby[id] ?? KODY_UKONCENI[0];

/** Kódy po ukončení: zbylé lodě dostanou vybraný, cizí kód zůstane. */
export function kodyPoUkonceni(
  kody: Readonly<Record<number, Kod>>,
  zbyle: readonly number[],
  volby: VolbyUkonceni,
): Record<number, Kod> {
  return { ...Object.fromEntries(zbyle.map((id) => [id, kodPriUkonceni(id, volby)])), ...kody };
}

/** „Ukončit 2. rozjížďku · 1× DNF, 1× RET"; bez zbylých lodí bez kódů. */
export function napisUkonceni(cislo: number, zbyle: readonly number[], volby: VolbyUkonceni): string {
  const casti = KODY_UKONCENI.map((k) => [k, zbyle.filter((id) => kodPriUkonceni(id, volby) === k).length] as const)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${n}× ${k.toUpperCase()}`);
  return `Ukončit ${cislo}. rozjížďku${casti.length > 0 ? ` · ${casti.join(", ")}` : ""}`;
}
