import type { components } from "./schema";

/**
 * <b>Stavový pruh uznání</b> — jeden zdroj slov pro web, tabuli i správu
 * (konzilium nad uznáním výsledků, 4. 12. 2026, ZAVER bod 7).
 *
 * Veřejně platí dva stavy: <b>předběžné</b> a <b>uznané</b>. Ne
 * „oficiální" (z předběžných by dělalo neoficiální) a ne „konečné"
 * (uznání jde vzít zpět). Oprava po vzetí uznání zpět je řádek pod
 * pruhem, ne třetí stav. Slova jsou z `4-jazyk-kolo2.md`, oddíl E.
 *
 * Čisté funkce bez Reactu a bez sítě, ať je hlídají testy
 * (`web/testy/uznani.test.ts`).
 */

export type UznaniVerejne = components["schemas"]["UznaniVerejneDto"];

export type DruhPruhu = "predbezne" | "uznane";

export type Pruh = {
  /** Předběžné mají přerušovaný obrys, uznané plný pruh v `--voda`. */
  druh: DruhPruhu;
  titulek: string;
  /** Druhý řádek: kdo uznal, nebo proč se ještě může měnit. */
  radek: string;
  /** Řádek o opravě po vzetí uznání zpět, nebo `null`. */
  oprava: string | null;
  /**
   * Věta rozhodčího pro veřejnost („Uznání čekám do neděle…", Z4), nebo
   * `null`. Jen u neuznaných výsledků — s uznáním zmizí.
   */
  poznamka: string | null;
};

const ZONA = "Europe/Prague";

/** „so 14. 6. v 16:41" — den v týdnu, datum a čas v Praze. */
export function kdyUznano(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const den = d.toLocaleDateString("cs-CZ", { timeZone: ZONA, weekday: "short" });
  const datum = d.toLocaleDateString("cs-CZ", { timeZone: ZONA, day: "numeric", month: "numeric" });
  const cas = d.toLocaleTimeString("cs-CZ", { timeZone: ZONA, hour: "2-digit", minute: "2-digit" });
  // `cs-CZ` píše „14. 6." s mezerou a někde s nezlomitelnou — sjednotit.
  return `${den} ${datum.replace(/\s+/g, " ")} v ${cas}`;
}

/** „so 14. 6." bez času. */
export function denUznani(iso: string): string {
  return kdyUznano(iso).replace(/ v \d{1,2}:\d{2}$/, "");
}

/** „2. rozjížďka", „2. a 3. rozjížďka", „1., 2. a 4. rozjížďka". */
export function rozjizdkyVetou(cisla: number[]): string {
  const c = [...cisla].sort((a, b) => a - b).map((x) => `${x}.`);
  if (c.length === 0) return "";
  if (c.length === 1) return `${c[0]} rozjížďka`;
  return `${c.slice(0, -1).join(", ")} a ${c[c.length - 1]} rozjížďka`;
}

/**
 * Řádek o opravě: „Uznání vzato zpět ne 15. 6. · opravuje se 2. rozjížďka
 * · v poháru zatím platí uznané ze so 14. 6." Tentýž na stránce regaty,
 * na tabuli i v pořadí poháru — obě místa to musí přiznat stejnými slovy
 * (ZAVER, bod 4).
 */
export function radekOpravy(u: UznaniVerejne | null | undefined): string | null {
  if (!u || u.uznano || !u.zeSnimku) return null;
  const casti = [u.vzatoZpetV ? `Uznání vzato zpět ${denUznani(u.vzatoZpetV)}` : "Uznání vzato zpět"];
  if (u.opravuje.length > 0)
    casti.push(`${u.opravuje.length === 1 ? "opravuje" : "opravují"} se ${rozjizdkyVetou(u.opravuje)}`);
  if (u.platiUznaneZ) {
    const den = denUznani(u.platiUznaneZ);
    // „ze so", ale „z ne" i „z po" — předložka se řídí první hláskou.
    const z = /^(s|z|š|ž)/i.test(den) ? "ze" : "z";
    casti.push(`v poháru zatím platí uznané ${z} ${den}`);
  }
  return casti.join(" · ");
}

/**
 * Pruh nad tabulkou výsledků.
 *
 * <b>Veřejně ukazuje regata v opravě naposled uznaná čísla</b> (API je
 * vydává ze snímku), takže pruh je uznaný a oprava je řádek pod ním. Ve
 * správě jsou v kartách živá, rozpracovaná čísla — tam je pruh předběžný
 * (`kde: "sprava"`).
 */
export function pruhUznani(
  u: UznaniVerejne | null | undefined,
  kde: "verejne" | "sprava" = "verejne",
  poznamkaRozhodciho?: string | null,
  /**
   * Regata s vypnutými protesty (12. 12. 2026) o protestech nemluví — ve
   * správě i na veřejné stránce regaty (`protestyZapnute` z detailu).
   * Tabule zatím ne: její změna čeká na schválení (AGENTS.md, pravidlo 8;
   * `docs/konzilium/rezie-tabule/NAVRH-protesty-vypnute.md`).
   */
  protesty = true,
): Pruh {
  const oprava = radekOpravy(u);
  const poznamka = u?.uznano ? null : poznamkaRozhodciho?.trim() || null;

  if (u?.uznano)
    return {
      druh: "uznane",
      titulek: "Uznané výsledky",
      radek: [
        u.uznal ? `Uznal ${u.uznal}` : "Uznáno",
        u.uznanoV ? (u.uznal ? `, ${kdyUznano(u.uznanoV)}` : ` ${kdyUznano(u.uznanoV)}`) : "",
      ].join(""),
      oprava: null,
      poznamka: null,
    };

  if (oprava && kde === "verejne")
    return {
      druh: "uznane",
      titulek: "Uznané výsledky se opravují",
      radek: "Čísla níž jsou naposled uznaná. Oprava se ukáže, až ji rozhodčí znovu uzná.",
      oprava,
      poznamka,
    };

  return {
    druh: "predbezne",
    titulek: "Předběžné výsledky",
    radek: protesty ? "Po protestech se ještě mohou změnit." : "Do uznání se ještě mohou změnit.",
    oprava,
    poznamka,
  };
}

/** Věta nad pořadím poháru. */
export const VETA_PORADI = "Počítají se regaty s uznanými výsledky.";
