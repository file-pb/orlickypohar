#!/usr/bin/env node
/**
 * Kontrast textu na fotce úvodu — změřený na vykreslené stránce.
 *
 * Revize webu, krok 7 (ZAVER, „V jakém pořadí"): text na fotce má změřený
 * kontrast v obou vzhledech dřív, než se úvod sloučí. Kontrola nad CSS by
 * zkoumala vstup: o tom, co je pod písmenem, rozhoduje fotka, výřez,
 * závoj i šířka okna naráz. Proto prohlížeč.
 *
 *     WEB=http://localhost:3099 node kontrast-fotky.mjs
 *
 * Pro každou fotku, oba vzhledy a dvě šířky (telefon, monitor): zastaví
 * prolínání na té jedné fotce, změří rámečky textu, text schová, vyfotí
 * jen ty rámečky a vezme <b>nejhorší pixel</b> pod každým řádkem: pod bílým
 * textem nejsvětlejší, pod tmavým nejtmavší. Proti němu spočítá kontrast
 * barvy textu (i s její průhledností) podle WCAG. Nejhorší pixel, ne průměr:
 * písmeno nad světlou plachtou se čte hůř, i když zbytek řádku leží na vodě.
 *
 * <b>Měří i nadpisy oddílů, které leží na fotce</b> (Kalendář, Novinky…,
 * 16. 12. 2026). Fotka pokračuje za obsahem a nadpis stojí rovnou na ní;
 * ve světlém vzhledu byl šedý na tmavém přechodu a kontrola o něm nevěděla.
 *
 * Mez je 4,5:1 (WCAG 1.4.3, běžný text). Návratový kód 0 = projde,
 * 1 = aspoň jeden řádek pod mezí, 2 = není co měřit (web neběží, na
 * úvodu chybí fotky, text nebo nadpis na fotce).
 *
 * <b>Mez téhle kontroly.</b> Měří nejhorší pixel v rámečku řádku, tedy
 * přísněji, než čte oko — tenká mezera mezi písmeny nad bílou plachtou
 * shodí celý řádek. Z obsahu pod pruhem měří jen nadpisy, ne odkazy
 * a texty mezi kartami. A měří jen tři fotky, které úvod dnes má; nová fotka
 * se změří, až bude v `app/page.tsx`.
 */
import { chromium } from "playwright";
import { PNG } from "playwright-core/lib/utilsBundle";

const WEB = (process.env.WEB ?? "http://localhost:3000").replace(/\/$/, "");
const MEZ = 4.5;

const lin = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const jas = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const kontrast = (a, b) => {
  const [x, y] = [jas(a), jas(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
/** Barva textu s průhledností přes podklad. */
const pres = ([r, g, b, a], pod) => [r, g, b].map((c, i) => c * a + pod[i] * (1 - a));

let prohlizec;
try {
  prohlizec = await chromium.launch();
} catch (e) {
  console.error(`Prohlížeč nenaběhl: ${e.message.split("\n")[0]}`);
  process.exit(2);
}

const SIRKY = [
  { jmeno: "telefon", viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true },
  { jmeno: "monitor", viewport: { width: 1280, height: 800 } },
];
const vysledky = [];
let mereno = 0;

for (const sirka of SIRKY) {
  for (const vzhled of ["light", "dark"]) {
    const kontext = await prohlizec.newContext({ ...sirka, colorScheme: vzhled, reducedMotion: "reduce" });
    const stranka = await kontext.newPage();
    const odpoved = await stranka.goto(WEB + "/", { waitUntil: "load", timeout: 30_000 }).catch(() => null);
    if (!odpoved?.ok()) {
      console.error(`Úvod nenaběhl na ${WEB} (${odpoved?.status() ?? "bez odpovědi"}).`);
      process.exit(2);
    }
    const fotek = await stranka.locator(".hero-fotky picture").count();
    if (fotek === 0) {
      console.error("Na úvodu nejsou fotky (.hero-fotky picture) — měřit není co.");
      process.exit(2);
    }
    for (let i = 1; i <= fotek; i++) {
      const jedna = await stranka.addStyleTag({
        content: `.hero-fotky picture{animation:none!important;transform:none!important;opacity:0!important}
                  .hero-fotky picture:nth-child(${i}){opacity:1!important}`,
      });
      // Jen fotky úvodu, a s pojistkou: líně načítaný obrázek mimo
      // obrazovku se nedekóduje nikdy a `decode()` by čekal navždy.
      await stranka.evaluate(() =>
        Promise.race([
          Promise.all([...document.querySelectorAll(".hero-fotky img")].map((im) => im.decode().catch(() => {}))),
          new Promise((hotovo) => setTimeout(hotovo, 5000)),
        ]),
      );
      // Řádky textu na fotce a jejich barva, dokud jsou vidět.
      const radky = await stranka.evaluate(() => {
        const dno = document.querySelector(".hero-fotky").getBoundingClientRect().bottom;
        const naFotce = [...document.querySelectorAll(".hero-text :is(p, span, a)")].filter(
          (el) => el.children.length === 0 || el.matches("p"),
        );
        const nadpisy = [...document.querySelectorAll(".uvod h2")].filter(
          // Sbalený panel počasí v patě má nadpisy taky, na fotce ale neleží.
          (el) => el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().top < dno,
        );
        nadpisy.forEach((el, i) => el.setAttribute("data-mereny-nadpis", i));
        return [...naFotce, ...nadpisy]
          .map((el) => {
            const r = el.getBoundingClientRect();
            const m = getComputedStyle(el).color.match(/[\d.]+/g).map(Number);
            return {
              nadpis: el.getAttribute("data-mereny-nadpis"),
              text: el.textContent.trim().slice(0, 40),
              box: { x: r.x, y: r.y + scrollY, width: r.width, height: r.height },
              barva: [m[0], m[1], m[2], m[3] ?? 1],
            };
          })
          .filter((r) => r.box.width > 0 && r.box.height > 0 && r.text);
      });
      if (!radky.some((r) => r.nadpis !== null)) {
        console.error("Na fotce nestojí žádný nadpis oddílu (.uvod h2) — měřit není co.");
        process.exit(2);
      }
      if (radky.every((r) => r.nadpis !== null)) {
        console.error("Na fotce není žádný text (.hero-text) — měřit není co.");
        process.exit(2);
      }
      // Schová se jen písmo, ne blok: závoj pod textem je jeho pozadím
      // a s `visibility: hidden` by zmizel taky — kontrola by měřila
      // fotku bez závoje, tedy vstup, ne výsledek.
      // Obrys tlačítka (bílý `box-shadow`) taky není podklad písma: bez toho
      // by se bílé písmo měřilo proti vlastnímu bílému rámečku, 1:1.
      // Nadpisy vlastní pozadí nemají, schovají se celé: po zprůhlednění
      // zůstával občas na snímku háček nad „ř“ a měřilo se písmo samo.
      const bezTextu = await stranka.addStyleTag({
        content: `.hero-text, .hero-text *{color:transparent!important;text-decoration-color:transparent!important;outline:none!important;box-shadow:none!important}
                  .hero-text *::before{visibility:hidden!important}
                  .uvod h2, .uvod h2 *{visibility:hidden!important}`,
      });
      // Pruh počasí a partnerů drží u spodní hrany a nadpis by překryl.
      await stranka.evaluate(() => {
        for (const el of document.querySelectorAll("body *"))
          if (getComputedStyle(el).position === "fixed") el.style.setProperty("visibility", "hidden", "important");
      });
      for (const r of radky) {
        // Nadpis může stát pod výřezem okna, proto se k němu odroluje.
        // Snímek celé stránky ne: posune rozvržení a výřez pak míří jinam.
        const clip =
          r.nadpis === null
            ? r.box
            : await stranka.evaluate((i) => {
                const el = document.querySelector(`[data-mereny-nadpis="${i}"]`);
                el.scrollIntoView({ block: "center", behavior: "instant" });
                const b = el.getBoundingClientRect();
                return { x: b.x, y: b.y, width: b.width, height: b.height };
              }, r.nadpis);
        // Dvě překreslení, ať je schované písmo opravdu překreslené.
        await stranka.evaluate(() => new Promise((h) => requestAnimationFrame(() => requestAnimationFrame(h))));
        const png = PNG.sync.read(await stranka.screenshot({ clip, scale: "css" }));
        let k = Infinity;
        for (let p = 0; p < png.data.length; p += 4) {
          const px = [png.data[p], png.data[p + 1], png.data[p + 2]];
          k = Math.min(k, kontrast(pres(r.barva, px), px));
        }
        vysledky.push({ sirka: sirka.jmeno, vzhled, fotka: i, text: r.text, k });
        mereno += 1;
      }
      for (const s of [jedna, bezTextu]) await s.evaluate((e) => e.remove());
      await stranka.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    }
    await kontext.close();
  }
}
await prohlizec.close();

if (mereno === 0) {
  console.error("Kontrola nic nezměřila.");
  process.exit(2);
}
const pod = vysledky.filter((v) => v.k < MEZ);
for (const v of vysledky.sort((a, b) => a.k - b.k).slice(0, process.argv.includes("--vse") ? vysledky.length : 8))
  console.log(`  ${v.k < MEZ ? "MÁLO" : "ok  "} ${v.k.toFixed(2)}:1  ${v.sirka}, ${v.vzhled}, fotka ${v.fotka} — „${v.text}"`);
console.log(
  pod.length
    ? `\nText na fotce: ${pod.length} z ${mereno} měření pod ${MEZ}:1.`
    : `\nText na fotce: ${mereno} měření, nejhorší ${Math.min(...vysledky.map((v) => v.k)).toFixed(2)}:1.`,
);
process.exit(pod.length ? 1 : 0);
