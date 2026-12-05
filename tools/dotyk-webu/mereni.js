// Měření klepacích míst na vykreslené stránce. Běží **v prohlížeči**:
// `kontrola.mjs` ho tam posílá přes Playwright a ručně se dá vložit do
// konzole. Vrací seznam terčů menších než mez.
//
// Co je terč (WCAG 2.5.5 a 2.5.8 a jejich výjimky, zúžené na tenhle web):
//
// - `button`, `summary`, `select`, vstupní pole kromě zaškrtávátek (ta se
//   měří přes svůj `label`, protože klepe se na něj) a `role=button`;
// - odkaz, **který nestojí ve větě**. Odkaz uvnitř odstavce je výjimka
//   WCAG („inline") a zvětšit ho by roztrhalo řádky textu. Pozná se podle
//   toho, že vypočtené `display` je `inline` a rodič nese i jiný text.
//
// Neměří se, co není vidět, co je `disabled` a co je schované v zavřeném
// `details` — `kontrola.mjs` rozbalovače před měřením otevře, takže se
// dostane i na úkony za druhým klepnutím.
(mez) => {
  const ZASKRTAVATKA = new Set(["checkbox", "radio"]);
  const vysledek = [];

  const jeVeVete = (a) => {
    if (getComputedStyle(a).display !== "inline") return false;
    const rodic = a.parentElement;
    if (!rodic) return false;
    // Text rodiče bez textu odkazu: zbude-li něco víc než oddělovače,
    // odkaz stojí ve větě.
    const okoli = rodic.textContent.replace(a.textContent, "").replace(/[\s·|,→←—–-]+/g, "");
    return okoli.length > 0;
  };

  const kandidati = document.querySelectorAll(
    "button, summary, select, input, textarea, [role=button], a[href]",
  );
  for (const el of kandidati) {
    if (el.closest("[data-dotyk-mimo]")) continue;
    if (el.disabled) continue;
    let cil = el;
    if (el.tagName === "INPUT") {
      if (el.type === "hidden") continue;
      if (ZASKRTAVATKA.has(el.type)) {
        cil = el.closest("label");
        if (!cil) continue;
      }
    }
    if (el.tagName === "A" && jeVeVete(el)) continue;
    const r = cil.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const s = getComputedStyle(cil);
    if (s.visibility === "hidden") continue;
    if (r.height + 0.5 < mez) {
      vysledek.push({
        co: (cil.tagName.toLowerCase() + (cil.className && typeof cil.className === "string" ? "." + cil.className.trim().split(/\s+/).join(".") : "")),
        text: (cil.innerText || cil.value || cil.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 50),
        vyska: Math.round(r.height),
        sirka: Math.round(r.width),
      });
    }
  }
  return vysledek;
}
