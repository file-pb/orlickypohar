#!/usr/bin/env node
/**
 * Velikost klepacích míst na webu — měřená na vykreslené stránce, ne v CSS.
 *
 * Sestra `tools/kontrola-dotyku.py`, která totéž hlídá v appce. Tam se dá
 * číst deklarovaná geometrie, protože styl stojí u prvku; na webu ne —
 * výšku tlačítka tu skládá kaskáda z deseti pravidel a kontrola nad CSS by
 * zkoumala vstup, ne výsledek. Proto prohlížeč.
 *
 *     node kontrola.mjs                       # proti http://localhost:3000
 *     WEB=http://localhost:3099 node kontrola.mjs
 *     node kontrola.mjs --vse                 # vypíše i počty, co prošlo
 *
 * Potřebuje běžící web proti mocku **dne regaty** (`DEN_REGATY=1
 * python3 tools/fake-api.py`) — jen ten má přihlášky čekající na prezenci
 * a rozjížďku, která se jede, tedy úkony, které jinak nejsou vidět.
 * Přihlásí se cookie `op_token=filip`, jako správce ročníku z mocku.
 *
 * <b>Telefon, ne úzké okno.</b> Stránka se otevírá s dotykem a mobilním
 * zobrazením, takže platí `@media (pointer: coarse)` — tam pravidlo 44 px
 * v `globals.css` žije. Úzké okno s myší by ho neukázalo a kontrola by
 * hlásila terče, které na telefonu velké jsou.
 *
 * <b>Rozbalovače se otevřou</b>, aby se změřily i úkony za druhým klepnutím
 * — právě ty bývají nevratné a na ty se nesmí minout.
 *
 * Návratový kód 0 = projde, 1 = aspoň jeden terč je malý, 2 = kontrola sama
 * nemá co měřit (některá stránka nenaběhla, nenašel se jediný terč). Ten
 * třetí kód je tu proto, aby se kontrola nedala utišit tím, že web neběží
 * — a aby přejmenovaná cesta nevypadla z měření potichu.
 *
 * <b>Mez téhle kontroly.</b> Měří výšku, ne šířku: úzký terč je na webu
 * vzácný (ikona v hlavičce, a ta je hlídaná) a šířka by hlásila každé
 * krátké slovo v řádku tlačítek. A měří jen stránky ze seznamu níž — nová
 * obrazovka do něj musí přibýt, jinak ji kontrola nevidí.
 *
 * <b>Čím se pozná, že je porušená</b>: sabotáží, ne přečtením. Smazat
 * `min-height: var(--dotyk)` z obecného pravidla v `globals.css` — musí
 * spadnout s kódem 1. Pustit ji bez webu — musí přijít kód 2.
 */
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const WEB = (process.env.WEB ?? "http://localhost:3000").replace(/\/$/, "");
const MEZ = 44;
const VSE = process.argv.includes("--vse");

// Obrazovky, které se drží v ruce: správa ročníku a regaty a osobní
// stránky. Ročník a regata jsou z mocku (`data/2026-nanecisto.json`).
const R = "/sprava/2026-nanecisto";
const STRANKY = [
  "/sprava",
  R,
  // Kalendář se 11. 12. 2026 rozpustil v Regatách (konzilium nad navigací
  // ročníku). Druhý řádek otevře oddíl komunitních akcí, třetí zakládání
  // po odmítnutí — oba za rozbalením, které se níž stejně otevře.
  `${R}/regaty`,
  `${R}/regaty?druh=akce`,
  // Tab Lodě: řádky, Schválit na řádku; detail lodi s kapitány a oddílem
  // „Co se nedá vrátit" (etapa 3 navigace ročníku, 10. 12. 2026). Stará
  // adresa `/lode` jen přesměruje, měřit ji zvlášť nemá smysl.
  `${R}/prihlasky`,
  `${R}/prihlasky?lod=2`, // SENDY: v mocku má vazbu, kterou jde odebrat
  "/prihlaseni/login?authRequest=V2_1", // vlastní přihlašovací stránka
  // Jednotná přihláška na regatu i do poháru (PL1, 15. 12. 2026). Samostatná
  // přihláška do poháru `/serie/…/prihlaska` už jen přesměruje do kalendáře.
  // Měří se přepínač druhu lodi, karty lodi a kapitána, přepínače posádky,
  // nová loď s mezikrokem a výběr z půjčovny.
  "/serie/2026-nanecisto/zavody/zkusebni-regata/prihlaska",
  "/serie/2026-nanecisto/zavody/zkusebni-regata/prihlaska?druh=vlastni&lod=nova",
  "/serie/2026-nanecisto/zavody/zkusebni-regata/prihlaska?druh=pujcovna",
  `${R}/clanky`,
  `${R}/opravneni`,
  `${R}/zavod/radavska-regata`,
  `${R}/zavod/zkusebni-regata`, // DEN_REGATY: Den regaty na vodě, karta rozjížděk
  `${R}/zavod/izolepa`, // Den regaty po návratu: výsledky čekají na zamčení
  `${R}/prihlasky/jarni-vitr`,
  `${R}/prihlasky/zkusebni-regata`, // DEN_REGATY: nepotvrzené lodě, Smazat…
  `${R}/prihlasky/zkusebni-regata?appka=8`, // panel „Kapitán do appky" otevřený: e-mail a Založit
  `${R}/prihlasky/zkusebni-regata?appka=8&kod=ABCD2345&doKdy=2026-12-10T10:05:00Z`, // a po založení QR
  `${R}/vysledky/zkusebni-regata`, // DEN_REGATY: nepodepsaná a jedoucí rozjížďka
  `${R}/vysledky/jarni-vitr`, // uznaná: sbalené karty, „Vzít uznání zpět…"
  `${R}/vysledky/izolepa`, // uznání vzaté zpět: podmínky, rozhodnutí protestu
  `${R}/vysledky/jarni-vitr/1`,
  `${R}/vypsani/jarni-vitr`,
  `${R}/smernice/jarni-vitr`,
  `${R}/boje/jarni-vitr`,
  // Tratě regaty jako řádky, rozbalená karta a lišta rozhodnutí (7. 12. 2026).
  `${R}/boje/izolepa`,
  `${R}/boje/izolepa?trat=3`,
  `${R}/boje/izolepa?trat=4&mapa=1,0,0`,
  `${R}/tracker/jarni-vitr`,
  "/sprava/opravneni-webu",
  "/sprava/flotila",
  "/sprava/posta",
  "/moje-lode",
  // Otevřená loď (NA8-8): dlaždice, úkony a posádka v rozbalení.
  "/moje-lode?lod=1",
  "/klic?kod=K7Q2-M4PX", // cíl QR pro telefon: otevřít v appce, stáhnout z Play
  "/muj-ucet",
];

const mereni = readFileSync(new URL("./mereni.js", import.meta.url), "utf8");

// Bez prohlížeče se nedá měřit nic — to je kód 2, ne „malý terč".
let prohlizec;
try {
  prohlizec = await chromium.launch();
} catch (e) {
  console.error(`Prohlížeč nenaběhl: ${e.message.split("\n")[0]}`);
  console.error("Chybí-li, stáhne ho: npx playwright install chromium-headless-shell");
  process.exit(2);
}
const kontext = await prohlizec.newContext({
  viewport: { width: 375, height: 812 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: "cs-CZ",
});
await kontext.addCookies([{ name: "op_token", value: "filip", url: WEB }]);
const stranka = await kontext.newPage();

let naslo = 0;
const nenabehlo = [];
let tercu = 0;
const nalezy = [];
for (const cesta of STRANKY) {
  let odpoved;
  try {
    odpoved = await stranka.goto(WEB + cesta, { waitUntil: "networkidle", timeout: 30_000 });
  } catch (e) {
    console.log(`  NENABĚHLO ${cesta}: ${e.message.split("\n")[0]}`);
    nenabehlo.push(cesta);
    continue;
  }
  if (!odpoved || !odpoved.ok()) {
    console.log(`  NENABĚHLO ${cesta}: HTTP ${odpoved?.status()}`);
    nenabehlo.push(cesta);
    continue;
  }
  // Přesměrování (třeba na přihlášení) není ta stránka, i když skončí 200.
  // Výjimka je cíl, který sám stojí v seznamu: `/sprava` s jediným ročníkem
  // vede rovnou do něj.
  const kam = new URL(stranka.url()).pathname;
  if (kam !== new URL(WEB + cesta).pathname && !STRANKY.some((s) => new URL(WEB + s).pathname === kam)) {
    console.log(`  NENABĚHLO ${cesta}: přesměrováno na ${kam}`);
    nenabehlo.push(cesta);
    continue;
  }
  // Strážcem přihlášení je hlavně regata (`zavod/radavska-regata`): bez
  // načteného uživatele přesměruje na přihlášení a spadne na kontrole výš.
  // Bez přihlášeného se správa vykreslí ořezaná — bez nabídky a úkonů —
  // a kontrola by změřila jinou stránku, než jakou vidí správce. Stalo se
  // 4. 12. 2026: web v CI neměl proměnné OIDC, `prihlasovaniJde` byl false
  // a cookie se vůbec nečetla.
  if (!(await stranka.locator(".profil").count())) {
    console.error(`Na ${cesta} není přihlášený uživatel (chybí .profil) — má web proměnné IDENTITA_* a WEB_URL?`);
    process.exit(2);
  }
  naslo += 1;

  // Mobilní zobrazení se musí opravdu chovat jako dotyk, jinak kontrola
  // měří desktop a pravidlo z `pointer: coarse` se neuplatní vůbec.
  if (!(await stranka.evaluate(() => matchMedia("(pointer: coarse)").matches))) {
    console.error("Prohlížeč nehlásí (pointer: coarse) — kontrola by měřila desktop.");
    process.exit(2);
  }

  // <b>První řádek aktuální regaty bez posunu</b> (ergonomie, závěr
  // konzilia nad navigací ročníku, *Co se při stavbě zapomene první*).
  // Měří se před otevřením rozbalovačů, tedy tak, jak stránka naběhne.
  // Hlídá se první řádek, ne celý oddíl: v lednu bude nahoře i pod ním
  // víc regat (nesouhlas 1 ke shodě 2).
  if (cesta === `${R}/regaty`) {
    const prvni = await stranka.evaluate(() => {
      const r = document.querySelector(".regaty-aktualni .seznam-regat > li:first-child .radek-regaty");
      return r ? { spodek: Math.round(r.getBoundingClientRect().bottom), vyska: innerHeight } : null;
    });
    if (!prvni) {
      console.error(`Na ${cesta} chybí řádek aktuální regaty — mock bez DEN_REGATY=1?`);
      process.exit(2);
    }
    if (prvni.spodek > prvni.vyska)
      nalezy.push({ cesta, co: "první řádek Regat pod ohybem", vyska: prvni.spodek, text: `spodek ${prvni.spodek} px > ${prvni.vyska} px` });
  }

  await stranka.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
  const { male, vsech } = await stranka.evaluate(
    `(() => { const m = (${mereni})(${MEZ});
       const v = document.querySelectorAll("button, summary, select, input, a[href]").length;
       return { male: m, vsech: v }; })()`,
  );
  tercu += vsech;
  for (const t of male) nalezy.push({ cesta, ...t });
  if (VSE) console.log(`  ${male.length ? "MALÉ" : "ok  "} ${cesta} (${male.length} z ${vsech})`);
}
await prohlizec.close();

if (nenabehlo.length > 0 && naslo > 0) {
  console.error(`Nenaběhlo ${nenabehlo.length} z ${STRANKY.length} stránek — přejmenovaná cesta, nebo mock bez DEN_REGATY=1?`);
  process.exit(2);
}
if (naslo === 0 || tercu === 0) {
  console.error(`Kontrola nemá co měřit: naběhlo ${naslo} stránek, terčů ${tercu}. Běží web proti mocku na ${WEB}?`);
  process.exit(2);
}

// Výpis po druzích: tentýž terč na deseti stránkách je jedna oprava, ne deset.
const druhy = new Map();
for (const n of nalezy) {
  const klic = `${n.co} ${n.vyska} px`;
  const d = druhy.get(klic) ?? { pocet: 0, ukazky: new Set(), stranky: new Set() };
  d.pocet += 1;
  if (n.text) d.ukazky.add(n.text);
  d.stranky.add(n.cesta);
  druhy.set(klic, d);
}

if (nalezy.length === 0) {
  console.log(`Klepací místa webu: ${naslo} stránek, žádný terč pod ${MEZ} px.`);
  process.exit(0);
}

console.log(`Klepací místa webu: ${nalezy.length} terčů pod ${MEZ} px na ${naslo} stránkách.\n`);
for (const [klic, d] of [...druhy].sort((a, b) => b[1].pocet - a[1].pocet)) {
  const ukazky = [...d.ukazky].slice(0, 3).map((u) => `„${u}"`).join(", ");
  const stranky = [...d.stranky].slice(0, 2).join(", ") + (d.stranky.size > 2 ? ` a ${d.stranky.size - 2} dalších` : "");
  console.log(`  ${String(d.pocet).padStart(3)}× ${klic} — ${ukazky}\n        ${stranky}`);
}
process.exit(1);
