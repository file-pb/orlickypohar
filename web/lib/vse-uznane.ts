import type { components } from "./schema";

/**
 * Karta „Všechno uznané" v *Co teď* rozhodčího (ZADANI-ZJEDNODUSENI, Z6;
 * scénář R47). <b>Konec sezóny není průchod rozhodčího</b>: ročník
 * uzavírá správce, rozhodčímu stačí vědět, že z jeho strany nic nevisí.
 *
 * Čistá funkce zvlášť od stránky, ať jde zkoušet bez Next
 * (`testy/vse-uznane.test.ts`).
 */

type S = components["schemas"];
type Radek = Pick<S["ZastavkaRadek"], "stav" | "druh" | "vysledkyUznanoV">;

/**
 * Kolik regat ročníku je uznaných — nebo <c>null</c>, když ještě ne všechny.
 *
 * <b>Počítá se jen kolo poháru, které se jede.</b> Komunitní akce se
 * neuznává a zrušená regata nemá co. Všechno ostatní musí mít uznání,
 * i regata v plánu — ročník s regatou před sebou hotový není. Uznání vzaté
 * zpět je zpátky <c>null</c>, takže kartu sebere samo.
 *
 * Ročník bez jediné regaty k uznání kartu nedostane: „všechno uznané"
 * by tam byla pravda jen formálně.
 */
export function vseUznane(zastavky: readonly Radek[]): number | null {
  const regaty = zastavky.filter((z) => z.druh !== "Akce" && z.stav !== "Zruseny");
  if (regaty.length === 0) return null;
  return regaty.every((z) => z.vysledkyUznanoV != null) ? regaty.length : null;
}
