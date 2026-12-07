import { readFile } from "node:fs/promises";

/**
 * <b>Limity zakládání účtů</b> (konzilium vstup návštěvníka, ZAVER bod 7).
 *
 * Počítá API v Postgresu, ne tenhle proces: limit na e-mailovou adresu
 * (jeden mail za 24 h) musí přežít restart webu a strop 30 mailů za hodinu
 * u poskytovatele zahazuje poštu potichu — kdo by ho vyčerpal, tomu by
 * ověřovací mail prostě nepřišel. Proto se ptá **před** `zalozUcet`
 * a zapisuje **po** úspěchu: nepovedený pokus (slabé heslo) adresu nezamkne.
 *
 * Token leží v souboru jako ostatní tajemství webu. Na produkci chybějící
 * token nebo nedostupné API účet nezaloží; ve vývoji bez souboru se limit
 * přeskočí, aby šel formulář zkoušet bez API.
 */

const API = process.env.API_URL ?? "http://localhost:8080";
const SOUBOR_TOKENU = process.env.WEB_TOKEN_FILE ?? "/run/secrets/Web__Token";
const HLAVICKA = "X-Web-Token";

async function token(): Promise<string | null> {
  try {
    const t = (await readFile(SOUBOR_TOKENU, "utf8")).trim();
    return t || null;
  } catch {
    return null;
  }
}

const NEJDE = "Účet se teď založit nedá. Zkus to prosím za chvíli.";

/** Věty pro důvody, které vrací API (`LimitVstupu.RozhodniAsync`). */
export const DUVODY: Record<string, string> = {
  ip: "Z tohohle připojení přišlo moc pokusů. Zkus to za hodinu.",
  email: "Na tuhle adresu jsme mail poslali před chvílí. Podívej se do pošty, i do spamu — další půjde zítra.",
  vsichni: "Teď zakládá účet hodně lidí naráz. Zkus to prosím za hodinu.",
};

async function zavolej(cesta: string, telo: object): Promise<Response | null> {
  const t = await token();
  if (!t) return null;
  try {
    return await fetch(`${API}${cesta}`, {
      method: "POST",
      headers: { "content-type": "application/json", [HLAVICKA]: t },
      body: JSON.stringify(telo),
      cache: "no-store",
    });
  } catch {
    return null;
  }
}

/** `null` = smí; jinak věta, proč ne. */
export async function smiZalozitUcet(ip: string, email: string): Promise<string | null> {
  if (!(await token()) && process.env.NODE_ENV !== "production") return null;
  const odpoved = await zavolej("/vstup/pokus", { ip, email });
  if (!odpoved?.ok) return NEJDE;
  const v = (await odpoved.json()) as { smi: boolean; duvod?: string | null };
  return v.smi ? null : (DUVODY[v.duvod ?? ""] ?? NEJDE);
}

/** Zapíše odeslaný ověřovací mail. Selhání nevadí: účet už je. */
export async function zapisOdeslano(email: string): Promise<void> {
  await zavolej("/vstup/odeslano", { email });
}

/**
 * <b>Zamluví místo v posádce</b> podle kapitánova kódu pro člověka bez účtu
 * (ZAVER bod 4). Chyby mají vlastní pravdivou větu bez viny.
 */
export type Zamluveni = { token: string; lod: string; platiDo: string };

export const CHYBY_KODU: Record<string, string> = {
  vyprsel: "Kód vypršel — platí čtvrt hodiny. Požádej kapitána o nový, je to běžné.",
  vycerpan: "Kód už použil někdo jiný. Požádej kapitána o nový, je to běžné.",
  neplatny: "Takový kód neznáme. Zkontroluj, jestli je opsaný celý — má šest znaků.",
  "bez-uctu":
    "S tímhle kódem účet nevznikne. Máš-li účet, přihlas se a kód zadej znovu; jinak si řekni kapitánovi o kód pro posádku.",
};

export async function zamluvKod(kod: string): Promise<{ zamluveni: Zamluveni } | { chyba: string; duvod?: string }> {
  const odpoved = await zavolej("/vstup/kod", { kod });
  if (!odpoved?.ok) return { chyba: "Kód se teď nedá zkontrolovat. Zkus to prosím za chvíli." };
  const v = (await odpoved.json()) as { zamluveni?: Zamluveni | null; chyba?: string | null };
  if (v.zamluveni) return { zamluveni: v.zamluveni };
  return { chyba: CHYBY_KODU[v.chyba ?? ""] ?? CHYBY_KODU.neplatny, duvod: v.chyba ?? undefined };
}
