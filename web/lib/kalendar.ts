import { tokenZeSezeni } from "@/lib/oidc";
import type { components } from "./schema";
import type { Stav } from "@/lib/sprava";

/**
 * Volání správy kalendáře. Vedle `lib/clanky.ts` a `lib/sprava.ts` ze
 * stejného důvodu, z jakého jsou oddělené ty dvě: tahle je o termínech
 * a stavech regat. Sdílejí jen typ <c>Stav</c>, protože odpověď
 * „nepřihlášen / odmítnut / nesmí" je u všech tatáž otázka.
 *
 * <b>Token zůstává na serveru.</b> Leží v cookie, kterou prohlížeč jen vozí
 * s sebou; do stránky se nikdy nevypisuje.
 */

const API = process.env.API_URL ?? "http://localhost:8080";

type S = components["schemas"];

export type PrehledZastavek = S["PrehledZastavekDto"];
export type ZastavkaRadek = S["ZastavkaRadek"];
export type ZastavkaVstup = S["ZastavkaVstup"];
export type VypsaniKolonkyVstup = S["VypsaniKolonkyVstup"];
export type StavZavodu = S["StavZavodu"];
export type DruhZastavky = S["DruhZastavky"];
export type Vyhodnoceni = NonNullable<S["Vyhodnoceni"]>;

/**
 * Jak se regata vyhodnocuje. Netýká se bodů do poháru — ty jdou vždycky
 * po kategoriích — jen toho, jaké tabulky regata vyhlásí.
 */
export const VYHODNOCENI: Record<Vyhodnoceni, { stitek: string; popis: string }> = {
  PoKategoriich: {
    stitek: "po kategoriích",
    popis: "Pořadí uvnitř tříd, jako většina regat.",
  },
  CelePole: {
    stitek: "celé pole dohromady",
    popis: "Jedno pořadí přes všechny lodě, třeba 24hodinovka.",
  },
  Oboje: {
    stitek: "celé pole i kategorie",
    popis: "Celkový vítěz i pořadí v kategoriích, obojí vedle sebe.",
  },
};

// Jména kroků, věty následků a dělení na kroky vpřed a zpět jsou čisté
// funkce a žijí vedle, ať se dají zkoušet bez Nextu. Odsud se jen vyvážejí
// dál, aby obrazovky měly kalendář pořád na jedné adrese.
export {
  PRECHODY,
  prechod,
  nazevPrechodu,
  jeKrokVpred,
  nasledekKroku,
  nasledekSkryti,
  nazevKrokuSeJmenem,
} from "./kroky-regaty";

const token = () => tokenZeSezeni();

/** Chybová hláška z API, nebo obecná podle stavu. Nikdy prázdná. */
async function hlaska(odpoved: Response) {
  try {
    const telo = (await odpoved.json()) as { error?: string };
    if (telo?.error) return telo.error;
  } catch {
    // Tělo nemusí být JSON — 401 z ověřování ho nemá vůbec.
  }

  if (odpoved.status === 401) return "Přihlášení vypršelo. Přihlas se prosím znovu.";
  if (odpoved.status === 403) return "Na tuhle změnu v kalendáři nemáš práva.";
  if (odpoved.status === 404) return "Regata nebo ročník neexistuje.";
  return `Nepovedlo se (chyba ${odpoved.status}). Zkus to znovu.`;
}

const kam = (serie: string, cesta = "") =>
  `${API}/sprava/serie/${encodeURIComponent(serie)}/zastavky${cesta}`;

export async function nactiKalendar(
  serie: string,
): Promise<{ stav: Stav; prehled?: PrehledZastavek }> {
  const t = await token();
  if (!t) return { stav: "neprihlasen" };

  let odpoved: Response;
  try {
    odpoved = await fetch(kam(serie), {
      headers: { authorization: `Bearer ${t}`, accept: "application/json" },
      // Odpověď závisí na tom, kdo se ptá, a mění se po každém zápisu.
      cache: "no-store",
    });
  } catch {
    return { stav: "vypadek" };
  }

  if (odpoved.status === 401) return { stav: "odmitnut" };
  if (odpoved.status === 403) return { stav: "nesmi" };
  if (odpoved.status === 404) return { stav: "neni" };
  if (!odpoved.ok) return { stav: "vypadek" };

  return { stav: "ok", prehled: (await odpoved.json()) as PrehledZastavek };
}

/**
 * Jak se ta regata jmenuje. Pro obrazovky, které název neznají a přesto ho
 * mají říct — bóje a směrnice dostávají z API jen svoje záznamy, takže
 * nadpis „Bóje na trati" neprozradil, čí trať se zrovna staví, a drobeček
 * s regatou by neměl co napsat.
 *
 * <b>Čte se kalendář, protože ho ten člověk smí číst.</b>
 * `KalendarEndpoints.PohledAsync` pouští rozhodčího, správce **nebo
 * pořadatele jediné zastávky** — tedy každého, kdo se na bóje a směrnice
 * dostane. Výpadek nebo odmítnutí vrací `null` a obrazovka se obejde bez
 * názvu; kvůli nadpisu se nic neshodí.
 */
export async function nazevZastavky(serie: string, zavod: string): Promise<string | null> {
  const { stav, prehled } = await nactiKalendar(serie);
  if (stav !== "ok" || !prehled) return null;

  return prehled.zastavky.find((z) => z.slug === zavod)?.nazev ?? null;
}

export async function zaloz(serie: string, vstup: ZastavkaVstup): Promise<string | null> {
  return zapis(kam(serie), "POST", vstup);
}

export async function uloz(
  serie: string,
  zavod: string,
  vstup: ZastavkaVstup,
): Promise<string | null> {
  return zapis(kam(serie, `/${encodeURIComponent(zavod)}`), "PUT", vstup);
}

/**
 * Jedna zastávka i s kolonkami vypsání a nápovědami. Bere se z přehledu
 * ročníku, protože nápověda se počítá z celého ročníku a jednu zastávku
 * zvlášť API nevydává.
 */
export async function zastavka(serie: string, zavod: string): Promise<ZastavkaRadek | null> {
  const { stav, prehled } = await nactiKalendar(serie);
  if (stav !== "ok" || !prehled) return null;

  return prehled.zastavky.find((z) => z.slug === zavod) ?? null;
}

/** Uloží kolonky vypsání. Prázdné je prázdné — maže se tím, ne „neměnit". */
export async function ulozVypsani(
  serie: string,
  zavod: string,
  vstup: VypsaniKolonkyVstup,
): Promise<string | null> {
  return zapis(kam(serie, `/${encodeURIComponent(zavod)}/vypsani`), "PUT", vstup);
}

/**
 * Zapne, nebo vypne protesty u regaty (Filip, 12. 12. 2026). Smí pořadatel
 * té regaty, rozhodčí a správce; hlídá to server.
 */
export async function prepniProtesty(
  serie: string,
  zavod: string,
  zapnute: boolean,
): Promise<string | null> {
  return zapis(kam(serie, `/${encodeURIComponent(zavod)}/protesty`), "PUT", { zapnute });
}

/**
 * Dva přepínače pořadatelského týmu (UR9, 14. 12. 2026). Vypnutý první
 * vypne i druhý; to dělá server, tady se jen posílá, co rozhodčí chce.
 */
export async function nastavPoradatelskyTym(
  serie: string,
  zavod: string,
  zvladneSam: boolean,
  smiUznat: boolean,
): Promise<string | null> {
  return zapis(kam(serie, `/${encodeURIComponent(zavod)}/poradatelsky-tym`), "PUT", { zvladneSam, smiUznat });
}

export async function prepniStav(
  serie: string,
  zavod: string,
  stav: StavZavodu,
): Promise<string | null> {
  return zapis(kam(serie, `/${encodeURIComponent(zavod)}/stav`), "POST", { stav });
}

export async function publikuj(
  serie: string,
  zavod: string,
  publikovano: boolean,
): Promise<string | null> {
  return zapis(kam(serie, `/${encodeURIComponent(zavod)}/publikace`), "POST", { publikovano });
}

/** Společné pro zápisy, které vracejí jen „povedlo se, nebo proč ne". */
async function zapis(adresa: string, metoda: string, telo: unknown): Promise<string | null> {
  const t = await token();
  if (!t) return "Přihlášení vypršelo. Přihlas se prosím znovu.";

  try {
    const odpoved = await fetch(adresa, {
      method: metoda,
      headers: {
        authorization: `Bearer ${t}`,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(telo),
      cache: "no-store",
    });

    return odpoved.ok ? null : await hlaska(odpoved);
  } catch {
    return "Server teď neodpovídá. Zkus to znovu.";
  }
}
