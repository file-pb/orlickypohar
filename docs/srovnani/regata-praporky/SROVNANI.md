# Regata: praporky částí dne a nový název

> **Zadání ke stavbě.** Filip si 16. 12. 2026 řekl o praporky i o název,
> viděl srovnání a předal ho k realizaci.

Srovnání teď (vlevo) a návrh (vpravo), ze skutečné stránky se zkušebními daty:
[před sezonou](1-pred-sezonou.png), [ráno v den závodu](2-rano-v-den-zavodu.png),
[po závodě](3-po-zavode.png), [světlý vzhled](4-svetly-vzhled.png).

## 1. Praporky

Nadpis části dne (`web/app/sprava/[serie]/zavod/[zavod]/den.tsx`,
`.den-misto-nadpis`) je praporek od levého okraje osy s ikonou a větším
nadpisem, vedle něj stav slovy. Kroky, karty, jejich pořadí, sbalování
hotové části a větné „Teď: …" se nemění.

Stav části, platí první shoda:

| Stav | Kdy | Barva | Text |
|---|---|---|---|
| hotovo | všechny kroky hotové, nebo je hotový celý den (`den.hotovo`) | `--stav-vypsany` | *hotovo* |
| řídí appka | část *Na vodě*, dokud není hotová | šedá | *řídí appka* |
| k doplnění | některý krok je `pozor`, na řadě nebo hotový | `--pozor-pismo` | *k doplnění · 1/3* (hotové kroky z celku) |
| nezačato | jinak | šedá | *nezačato* |

- Hotový den zezelená celý, i když u kroku zůstal vykřičník. Jinak by
  oranžová odporovala větě „Nic na tebe nečeká". Vykřičník u kroku zůstává.
- Modrá patří dál jen kroku na řadě.
- Na 375 px se praporek i se stavem vejde na jeden řádek.

Styly z návrhu (třídy `s-hotovo`, `s-doplnit`, `s-nezacato` na `.den-misto`):

```css
.den-misto { --misto: var(--tlumeny); }
.den-misto.s-hotovo { --misto: var(--stav-vypsany); }
.den-misto.s-doplnit { --misto: var(--pozor-pismo); }
.den-misto-nadpis { display: flex; flex-wrap: wrap; gap: 4px 12px; padding: 18px 0 8px; text-transform: none; letter-spacing: 0; color: var(--text); }
.den-misto:first-child > .den-misto-nadpis { padding-top: 4px; }
.praporek { position: relative; z-index: 1; display: inline-flex; align-items: center; gap: 10px; min-height: 38px; padding: 0 30px 0 8px; font-size: var(--pismo-nadpis); font-weight: 800; line-height: 1.2; background: var(--misto); color: var(--papir); clip-path: polygon(0 0, 100% 0, calc(100% - 14px) 50%, 100% 100%, 0 100%); }
.praporek svg.rz-i { width: 18px; height: 18px; }
.s-nezacato .praporek { background: var(--linka); color: var(--text); }
.misto-stav { white-space: nowrap; font-size: var(--pismo-drobne); font-weight: 700; color: var(--misto); }
```

## 2. „Den regaty" → „Regata"

Přejmenovat všude, kde je to **název stránky**: dlaždice (`web/lib/co-smim.ts`),
titulek a `aria-label` stránky, odkazy a věty typu „Uznání v Dni regaty"
(výsledky, tracker, vypsání, přihlášky) a nápověda.

Nechat „v den regaty", kde jde o **datum**, a tlačítko *Otevřít den regaty*,
protože otevírá den. Názvy souborů, tříd a testů se nemění.
