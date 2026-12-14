/**
 * <b>Slovník zastaralých slov</b> (konzilium nad uznáním výsledků,
 * 4. 12. 2026, 4-jazyk kolo 1, nález 6; ZAVER „Co se při stavbě zapomene
 * první").
 *
 * Podpis po rozjížďkách zmizel a „ověření" bylo vysloužilé už od nálezu K3.
 * Zápis zamyká „Jedeme do přístavu" od rozhodčího a regatu uznání — slova
 * „podepsat" a „ověřit" by člověka poslala hledat úkon, který neexistuje.
 *
 * Hledá v textech, které člověk uvidí: v souborech `web/` a `app/src`
 * <b>mimo komentáře</b>. Komentáře historii vyprávět smějí. Výjimky jsou
 * výslovné a s důvodem (`VYJIMKY`).
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const KOREN = new URL('../..', import.meta.url).pathname;
const KDE = ['web/app', 'web/lib', 'app/src'];
// Jen na začátku slova: „pověření" (role) ani „neověřeno teploměrem" nejsou
// podpis výsledků a `kPodpisu` je jméno pole z API.
const ZAKAZANE = [/(?<!\p{L})[Pp]odeps/u, /(?<!\p{L})[Pp]odpis/u, /(?<!\p{L})[Oo]věř/u];

/**
 * Soubor → důvod. Jen to, co o podpisu mluví v jiném smyslu než podpis
 * výsledků rozjížďky.
 */
const VYJIMKY: Record<string, string> = {
  // Generované typy z OpenAPI: popisy endpointů jsou z C# a mluví i o jiných
  // podpisech (token, plachetní směrnice).
  'web/lib/schema.d.ts': 'generované',
  'app/src/lib/schema.d.ts': 'generované',
  // Ověřování aktualizace appky a spojení se serverem — jiné „ověřit".
  'app/src/lib/aktualizace.ts': 'kontrola aktualizace',
  'app/src/lib/restart.ts': 'spojení se serverem',
};

/** Vyhodí komentáře `//`, `/* … *\/` a JSX `{/* … *\/}`, řetězce nechá. */
export function bezKomentaru(zdroj: string): string {
  let ven = '';
  let i = 0;
  let retezec: string | null = null;
  while (i < zdroj.length) {
    const c = zdroj[i];
    const d = zdroj[i + 1];
    if (retezec) {
      ven += c;
      if (c === '\\') { ven += d ?? ''; i += 2; continue; }
      if (c === retezec) retezec = null;
      i += 1;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { retezec = c; ven += c; i += 1; continue; }
    if (c === '/' && d === '/') {
      // `//` uvnitř adresy v JSX textu (https://…) není komentář: před ním je `:`.
      if (zdroj[i - 1] === ':') { ven += c; i += 1; continue; }
      while (i < zdroj.length && zdroj[i] !== '\n') i += 1;
      continue;
    }
    if (c === '/' && d === '*') {
      const konec = zdroj.indexOf('*/', i + 2);
      const dalsi = konec === -1 ? zdroj.length : konec + 2;
      // Řádky zůstávají, ať čísla v nálezech sedí se souborem.
      ven += zdroj.slice(i, dalsi).replace(/[^\n]/g, '');
      i = dalsi;
      continue;
    }
    ven += c;
    i += 1;
  }
  return ven;
}

function soubory(adresar: string): string[] {
  return readdirSync(adresar).flatMap((jmeno) => {
    const cesta = join(adresar, jmeno);
    if (jmeno === 'node_modules' || jmeno.startsWith('.')) return [];
    if (statSync(cesta).isDirectory()) return soubory(cesta);
    return /\.(tsx?|mjs)$/.test(jmeno) ? [cesta] : [];
  });
}

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

zkus('komentáře se nepočítají, řetězce ano', () => {
  assert.equal(bezKomentaru('a // podepsal\nb').includes('podepsal'), false);
  assert.equal(bezKomentaru('{/* ověřeno */}x').includes('ověřeno'), false);
  assert.equal(bezKomentaru('"// není komentář podepsal"').includes('podepsal'), true);
  assert.equal(bezKomentaru('<a href="https://x.cz">ověřeno</a>').includes('ověřeno'), true);
});

zkus('v textech webu a appky nezbylo „podepsat" ani „ověřit"', () => {
  const nalezy: string[] = [];
  for (const kde of KDE)
    for (const soubor of soubory(join(KOREN, kde))) {
      const rel = relative(KOREN, soubor);
      if (VYJIMKY[rel]) continue;
      const radky = bezKomentaru(readFileSync(soubor, 'utf8')).split('\n');
      radky.forEach((r, n) => {
        if (ZAKAZANE.some((z) => z.test(r))) nalezy.push(`${rel}:${n + 1}: ${r.trim().slice(0, 100)}`);
      });
    }
  assert.deepEqual(nalezy, []);
});

/**
 * <b>Slovník kapitána</b> (konzilium vstup kapitána, 5. 12. 2026, ZAVER
 * bod 6). Loď se do poháru <i>přihlašuje</i>, ne registruje; píše se rok,
 * ne „ročník“; u regaty ji pořadatel <i>zapíše</i>, ne „potvrdí“; a stav
 * „Požadavek“ je slovo z modelu, ne z obrazovky. Slova drží jedno místo
 * `web/lib/slovnik-kapitana.ts`.
 */
const ZAKAZANE_KAPITAN = [
  /(?<!\p{L})[Zz]aregistr/u,
  /do ročníku/u,
  /(?<!\p{L})Požadavek/u,
  /přihlášku potvrdí/u,
];

zkus('v textech pro kapitána nezbylo „zaregistrovat“, „do ročníku“, „Požadavek“ ani „přihlášku potvrdí“', () => {
  const nalezy: string[] = [];
  for (const kde of KDE)
    for (const soubor of soubory(join(KOREN, kde))) {
      const rel = relative(KOREN, soubor);
      if (VYJIMKY[rel]) continue;
      const radky = bezKomentaru(readFileSync(soubor, 'utf8')).split('\n');
      radky.forEach((r, n) => {
        if (ZAKAZANE_KAPITAN.some((z) => z.test(r))) nalezy.push(`${rel}:${n + 1}: ${r.trim().slice(0, 100)}`);
      });
    }
  assert.deepEqual(nalezy, []);
});

/**
 * <b>Účet × loď</b> (konzilium vstup návštěvníka, 7. 12. 2026, ZAVER
 * bod 1). Slovo „registrace“ na obrazovce není a holé „Přihlásit“ bez
 * předmětu taky ne. Jen web: appka zatím vlastní texty o účtu nemá.
 *
 * „registrac“ se hledá jen jako slovo: ne za lomítkem (cesta, import),
 * ne s velkým písmenem dál (`RegistraceLodiVstup`), ne jako klíč (`Registrace:`
 * je hodnota z API) a ne jako třída (`registrace-lodi`).
 */
const ZAKAZANE_UCET = [/(?<![\p{L}/_.\-])[Rr]egistrac(?!\p{L}*[-:A-Z])/u, />\s*Přihlásit\s*</u];
const VYJIMKY_UCET: Record<string, string> = {
  // Právní znění souhlasu, verzované v `Souhlas.cs` a hlídané
  // `tools/kontrola-souhlasu.py`; mění se jen novou verzí souhlasu.
  'web/app/serie/[slug]/zavody/[zavod]/prihlaska/page.tsx': 'znění souhlasu',
  // Pořadatelova tabulka přihlášek: tlačítko stojí v řádku lodi a předmět
  // nese řádek.
  'web/app/sprava/[serie]/prihlasky/[zavod]/page.tsx': 'řádek lodi',
};

zkus('na webu nezbylo „registrace“ ani holé „Přihlásit“', () => {
  const nalezy: string[] = [];
  for (const soubor of [...soubory(join(KOREN, 'web/app')), ...soubory(join(KOREN, 'web/lib'))]) {
    const rel = relative(KOREN, soubor);
    if (VYJIMKY[rel] || VYJIMKY_UCET[rel]) continue;
    const radky = bezKomentaru(readFileSync(soubor, 'utf8')).split('\n');
    radky.forEach((r, n) => {
      if (ZAKAZANE_UCET.some((z) => z.test(r))) nalezy.push(`${rel}:${n + 1}: ${r.trim().slice(0, 100)}`);
    });
  }
  assert.deepEqual(nalezy, []);
});

/**
 * <b>Posádka a telefony</b> (konzilium posadky-ergonomie, 9. 12. 2026,
 * ZAVER bod 5). Slovo „host“ na obrazovce není vůbec, ani o lodi, ani
 * o člověku (Filip): loď mimo pohár je „Jedeš jen tuhle regatu a do poháru
 * nechceš?“. „Poslat odkaz do telefonu“ nic neposílal, je to „Ukázat QR pro
 * telefon“. „Připojení k lodi“ je „Přidat se do posádky“. Jen web: appku
 * dělá souběžně druhá část kroku 0.
 *
 * „host“ se hledá jako české slovo v textu: ne jako proměnná (`(host)`,
 * `host ===`, `host.endsWith`) ani hlavička (`"host"`). Holé „kód“ test
 * nehlídá — legitimně stojí v „kód do posádky“ rozepsaném přes řádky.
 */
export const HOST =
  /(?<![\p{L}("'`._\-])[Hh]ost(?:a|ovi|em|é|ů|ům|y|ující\p{L}*)?(?![\p{L}"'`)(:]| ===| =|\.\p{L})/u;
// Půjčovní loď (konzilium půjčovní lodi, ZAVER bod 9): ne „půjčená“,
// „pronájem“, „nájemce“. „Půjčovna“ a „půjčovní“ zůstávají.
// Výjimka „půjčená od majitele“ (PL1-2, schválený návrh přihlášky
// 15. 12. 2026): druh lodi vedle „Z půjčovny“ — loď soukromá, ne půjčovní.
export const PUJCENA = /pronaj|pronáj|nájemc|půjčen(?!\p{L}* od majitele)/iu;
const ZAKAZANE_POSADKA = [HOST, /Poslat odkaz do telefonu/u, /Připojení k lodi/u, PUJCENA];

zkus('„půjčen-“ chytí půjčenou loď, ne půjčovnu', () => {
  for (const ano of ['půjčená loď', 'Půjčené lodě', 'pronájem lodi', 'Pronajmout', 'nájemce', 'Nájemci lodi'])
    assert.equal(PUJCENA.test(ano), true, ano);
  for (const ne of ['půjčovna Yacht Point', 'půjčovní loď', 'Z půjčovny', 'loď z půjčovny Orlík', 'půjčil',
    'Půjčená od majitele', 'půjčené od majitele'])
    assert.equal(PUJCENA.test(ne), false, ne);
});

zkus('„host“ chytí text, ne proměnnou', () => {
  for (const ano of ['Host na jednu regatu', 'jako host a do poháru', 'hostující loď', 'host, který přijede', 'je host.'])
    assert.equal(HOST.test(ano), true, ano);
  for (const ne of ['prelozit(host)', '(host) =>', 'if (host === "mapy.cz")', 'host.endsWith(".google.com")',
    'headers.get("host")', 'hostitel', 'localhost', 'x-forwarded-host', 'Preklad = (host: string)'])
    assert.equal(HOST.test(ne), false, ne);
});

zkus('na webu nezbylo „host“, „Poslat odkaz do telefonu“ ani „Připojení k lodi“', () => {
  const nalezy: string[] = [];
  for (const soubor of [...soubory(join(KOREN, 'web/app')), ...soubory(join(KOREN, 'web/lib'))]) {
    const rel = relative(KOREN, soubor);
    if (VYJIMKY[rel]) continue;
    const radky = bezKomentaru(readFileSync(soubor, 'utf8')).split('\n');
    radky.forEach((r, n) => {
      if (ZAKAZANE_POSADKA.some((z) => z.test(r))) nalezy.push(`${rel}:${n + 1}: ${r.trim().slice(0, 100)}`);
    });
  }
  assert.deepEqual(nalezy, []);
});

console.log(`\n${prosly} prošlo`);
