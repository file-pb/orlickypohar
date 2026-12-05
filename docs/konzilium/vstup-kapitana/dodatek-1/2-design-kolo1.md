# Vizuální design a grafika — dodatek 1, kolo 1

Zdroj: `globals.css`, appka (`theme.ts`, `ui.tsx`, `index.tsx`, `rozcestnik.ts`, `ucet.tsx`,
`mam-kod.tsx`), *Cesta B* ve `VSTUP-LODI.md`. 390 pt. Časy u stolu jsou **odhad**.

## Co je dobře

1. **Appka a web mají jednu paletu, hlídanou v CI** (`theme.ts:1–5`,
   `tools/kontrola-tokenu.py`). Štítek stavu ze závěru (bod 1) jde do appky
   bez nové barvy: čeká `voda`, vráceno `vystraha`, v poháru `stavVypsany`,
   nepřijato `stavZruseny` — kontrasty z kola 2 platí beze změny.
2. **Rozcestník appky zvýrazní nejvýš jednu dlaždici, rámečkem, ne výplní**
   (`index.tsx:185–200`, `rozcestnik.ts:136–140`). Je to přesně pravidlo
   „jedno hlavní na obrazovce" z webu; dlaždice *Jezdím pohár* do něj zapadne.
3. **QR na webu má pevný světlý podklad** (`globals.css:939`, `#fdfbf7`) i v tmavém
   vzhledu — skenery inverzní QR často nečtou. Kód k opsání je 2 rem s mezerami
   (`.kod-velky`, `:930`): čitelný přes stůl.

## Co je špatně

### 1. Plán „Nová loď u stolu" klade nejtěžší práci na stůl (UC7)
- **Nález** — `VSTUP-LODI.md`, *Nová loď u stolu*: pořadatel píše loď (4 pole)
  a kapitána (3 pole), pak QR → heslo, appka, čekání na polohu, vše na pořadatelově
  obrazovce. Odhad: psaní 60–90 s, heslo 45–60 s, stažení appky 60–180 s, poloha
  10–60 s → **3–6 min na novou loď**, z toho 2–5 min čekání, kdy pořadatel nic nedělá.
- **Proč to vadí** — při deseti lodích ve frontě je poslední u stolu za půl hodiny.
- **Návrh** — u stolu jen podívat se, schválit, kategorie, startovné; všechno
  ostatní ve frontě na kapitánově telefonu (průchod UC7 níž). Graficky to stojí na
  dvou věcech, které dnes nejsou: **plakát s QR** a **lístek na kapitánově telefonu**.

### 2. Na stole chybí věc, kterou pořadatel přečte za vteřinu: „lístek" (UC7)
- **Nález** — dnes se loď u stolu hledá ve výběru pod tabulkou (`VSTUP-LODI.md`,
  Cesta B); nic na kapitánově telefonu ji neidentifikuje a jméno se diktuje přes hluk.
- **Proč to vadí** — překlep ve jménu = duplicitní loď, u stolu neodhalená (dojem).
- **Návrh** — po samoobsluze (i u známé lodi z *Moje lodě* / appky) ukáže telefon
  **lístek**: jméno lodi 28 pt tučně, plachta, navržená kategorie, štítek stavu,
  fotka/znak lodi (Rámec 2), a **QR ≥ 40 mm s kódem 4 znaků 32 pt** pod ním.
  Vždy tmavé na bílém (jako `.qr svg`) i v tmavém vzhledu; displej nezhasne. Sken → rovnou řádek lodi.

### 3. Plakát v klubovně neexistuje a jeho čitelnost se dá spočítat (UC7)
- **Nález / proč** — samoobsluha potřebuje QR na zdi či stole; podklad není, a QR,
  který z fronty nejde načíst, vrací lidi ke stolu.
- **Návrh** — A4 plakát, jedna věc: nadpis 48 pt *„Jedeš dnes poprvé? Načti
  a vyplň ve frontě"*, QR **≥ 15 cm** (pravidlo čtení ≈ 10× šířka → ~1,5 m),
  tichá zóna 4 moduly, pod ním čitelná krátká adresa (`/prihlaska`, závěr bod 2)
  pro toho, komu kamera nejde. Druhý řádek menším: *„Už jsi přihlášený? Ukaž
  u stolu lístek z Moje lodě."* Totéž QR na stojánku na stole. Na webu má
  `.qr svg` výplň jen 0,4 rem (`:939`) — u 14rem QR je to asi jeden modul, norma
  ISO/IEC 18004 chce čtyři; pro plakát i lístek zvětšit (počet modulů neověřen).

### 4. Appka nemá plné tlačítko — hlavní úkon nejde odlišit (A1, A3)
- **Nález** — `Akce` je vždy obrys (`ui.tsx:234–262`); *Naskenovat QR* a *Vybrat z galerie*
  mají stejnou váhu (`mam-kod.tsx:213–214`). Výplň `voda` jen u startu (`odpocet.tsx:618`).
- **Proč to vadí** — v A3 je bez plného *Přihlásit {loď}* stejně lehké jako *Zpět*.
- **Návrh** — `Akce` s variantou plná (`papir` na `voda`: 5,67 světle, 7,06 tmavě,
  stejné tokeny jako web), nejvýš jedna na obrazovce, mimo panely startu.

### 5. Štítek v appce je opak toho, co závěr rozhodl (A2)
- **Nález** — `Stitek` je obrysová pilulka 11 pt (`ui.tsx:16–23`); závěr bod 1 chce
  bez obrysu, tučně, na `zvyrazneni`.
- **Proč to vadí** — tentýž stav vypadá na webu a v appce jinak; obrys `voda` se
  plete s `Akce`; 11 pt na slunci je málo (dojem).
- **Návrh** — `StitekStavu` v appce podle webového `.stitek-prijeti`, 13 pt tučně.

### 6. Nepřihlášený rozcestník appky vůbec neuvidí (A1)
- **Nález** — bez rolí a bez dnešní lodi nejsou dlaždice nad podlahou, takže
  `kamRovnou` pošle rovnou na `/rocniky` (`rozcestnik.ts:150–154`). Výzva do poháru
  tam není; jediná cesta k účtu je *Přihlásit se kódem z webu* pod nabídkou (`ucet.tsx:92`).
- **Proč to vadí** — kdo stáhl appku dřív než web, o poháru se nedozví.
- **Návrh** — dokud je ročník otevřený, dlaždice *Jezdím pohár* (hlavní, rámeček)
  nad *Sledováním*; tím se rozcestník ukáže (dvě dlaždice) — vědomá výjimka z
  „pravidla jediné možnosti", stejná podmínka viditelnosti jako výzva na webu.

## Průchody — jak mají vypadat

**UC7 nováček v klubovně, nic předem.** Fronta (jeho telefon): plakát → QR →
`/prihlaska?zavod=dnes` (stejný formulář jako UC1, loď nahoře, foto/znak, heslo
píše sám) → konec = **lístek** + *Stáhnout appku* obrysem. Stůl: pořadatel
naskenuje lístek (~3 s), podívá se na člověka a fotku (~10 s), potvrdí nebo změní
kategorii a jedním plným *Schválit a zapsat* (~5 s), startovné (15–30 s).
**Odhad u stolu 35–50 s místo 3–6 min.** Od stolu: lístek se přebarví na
*v poháru 2027 · zapsaná* (barva „v poháru"); spárování appky a kontrola polohy
na lavici — telefon sám ukáže *poloha chodí* zeleně, pořadatel to vidí v seznamu
později, nečeká.
- Přehlednost: plakát i lístek nesou jednu věc. Jednoduchost: nový pojem jen „lístek".
  Efektivita: 2 klepnutí + startovné, 0 psaní. Polidštění: ví, co ukázat; heslo nikdo nediktuje.
- Bez telefonu / dat: záloha je zápis pořadatelem, ne hlavní cesta.

**UC7b známá loď v poháru / přihlášená předem.** Fronta: *Moje lodě* (web) nebo
appka → **lístek** (1 klepnutí). Stůl: sken, *Zapsat* nebo *Potvrdit prezenci*,
startovné. **Odhad 5–10 s + startovné, 0 psaní.** Bez telefonu: hledání podle
plachty, plachta v řádku největší písmem.

**A1 nováček poprvé v appce.** Rozcestník: *Jezdím pohár* (hlavní) + *Sledování*
→ 1 klepnutí → `/prihlaska` v prohlížeči appky → konec: plné *Vrátit se do appky*
(`orlickypohar://`, spárováno) → rozcestník už s dlaždicí *Moje loď*. 2 klepnutí
mimo formulář.

**A2 přihlášený kapitán čeká / je schválený.** Rozcestník: dlaždice *Moje loď*,
kontext = `StitekStavu` + jedna věta (*čeká na rozhodčího · nic nemusíš*).
Hlavní jen když je co dělat (*vráceno — doplň* → *Otevřít na webu*). V *Účet* místo „Zatím nic… vidíš totéž co nepřihlášený" (`ucet.tsx:108–113`)
tentýž řádek lodi. 0 klepnutí ke stavu.

**A3 přihláška na regatu z appky.** Rozcestník: hlavní dlaždice *Přihlásit {loď}
na {regata}* → obrazovka: loď, kormidelník předvyplněný, souhlas, **jedno plné**
*Přihlásit {loď}* → dlaždice se štítkem *čeká na zapsání*. 3 klepnutí. V den regaty *Jedu závod* + lístek.

## Co bych potřeboval vědět

- **Filip:** smí být v klubovně plakát a stojánek s QR? Bez něj samoobsluha nejede.
- **9-rizika:** stačí lístku kód platný jen dnes, aby fotka cizího nic neotevřela?
- **1-ergonomie:** sedí moje odhady sekund u stolu s vaším měřením klepnutí?
- **3-ux:** kdo vidí *poloha chodí* — jen kapitán, nebo i pořadatel v seznamu?
- **5-jachting:** startovné hotově u stolu? Pak je nejdelší krok a design ho nezkrátí.

## Čeho se nedotýkám

Průvodce pořadatele (budoucí role), počet polí (ergonomie), texty (jazyk), bezpečnost
lístku (rizika), dělba web × appka jako tok (UX) — já jen: appka ukáže stav a jeden
plný úkon, formuláře zůstávají webu.
