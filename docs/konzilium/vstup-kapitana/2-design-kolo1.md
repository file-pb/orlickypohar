# Vizuální design a grafika — kolo 1

Posuzováno z kódu a `web/app/globals.css` na šířce 390 pt (dotyk, `pointer: coarse`),
HTML ověřeno přes curl na `localhost:3005` (ročník `2026-nanecisto`, nepřihlášený
i `op_token=filip`). Kontrasty spočítané vzorcem WCAG 2.x z hex tokenů. Polohy na
obrazovce jsou **odhad z CSS**, ne měření v prohlížeči.

## Co je dobře

1. **Tokeny tlačítek obstojí v obou vzhledech.** `.tlacitko` (`globals.css:1031`):
   `--papir` na `--voda` 5,67 : 1 světle, 7,06 : 1 tmavě; hlídá to
   `tools/kontrola-tokenu.py`. Na tom se dá výzvu postavit bez nové barvy.
2. **Pravidlo „plné tlačítko je na obrazovce jedno"** (`globals.css:679`) je správná
   hierarchie a konec registrace ho drží: *Stáhnout appku* plné, *Moje lodě* obrys
   (`registrace/page.tsx:97–103`).
3. **Nebezpečné úkony ve správě mají jednu barvu a jeden význam** — červená
   `--stav-zruseny` (5,70 : 1) jen u odmítnutí, deaktivace a vyndání, vrácení
   k doplnění červené není (`sprava/[serie]/prihlasky/page.tsx:345`, `globals.css:2234`).
4. **Formulář registrace je jeden sloupec v kartě `.formular`** s nadpisy *O tobě* / *Loď*
   a měrou 46 rem (`globals.css:1900`) — na telefonu čitelný, pole 44 px na dotyku.
5. **Šedá poznámka má sama dost kontrastu**: `--tlumeny` na `--pozadi` 5,60 : 1 světle,
   7,03 : 1 tmavě. Problém není čitelnost textu, ale jeho váha (níž).

## Co je špatně

### 1. Výzva „Chceš jet pohár?" je nejlehčí prvek stránky ročníku (S1, Filipova otázka)
- **Nález** — `serie/[slug]/page.tsx:78–83` a `lode/page.tsx:75–80`: `.poznamka`
  = 0,9 rem (14,4 px), `--tlumeny`, odkaz jen barvou (`globals.css:1038`, `:311`).
  Nad ní na telefonu stojí hlavička (67 px), pět barevných dlaždic částí ve dvou
  sloupcích (3 řádky po ≥ 44 px s barevným proužkem, `globals.css:6818–6830`),
  nadpis 28 px na 2–3 řádky a podtitulek s odstupem 2 rem (`:537`). Odhad: výzva začíná
  kolem 400 px od vrchu, pod šesti vizuálně těžšími věcmi, a odstup 2 rem ji odtrhne
  od nadpisu, takže se čte jako popisek kalendáře pod ní.
- **Proč to vadí** — co na obrazovce váží nejmíň, oko čte naposled nebo vůbec. Pro
  nováčka, kvůli kterému tahle stránka v lednu existuje, je to jediná věc, kterou na
  ní má udělat — a je typograficky na úrovni drobného písma.
- **Proč tam je** (odpověď Filipovi) — z kódu: byla doplněná jako levná věta
  (`7174372a`) do jediného místa, kam šla bez zásahu do `NadpisSerie`
  (`pruh-serie.tsx:83`), a poznámka je komponenta, která nic nerozbije. Není za tím
  rozhodnutí o hierarchii, jen nejkratší cesta.
- **Návrh** — viz samostatný oddíl *Kde má výzva stát* níž.

### 2. Odkaz uvnitř šedé věty se od věty liší jen odstínem — WCAG 1.4.1 (S1, S7, S8, S10)
- **Nález** — `a { text-decoration: none }` (`globals.css:311`). `--voda` proti
  `--tlumeny` má jasový kontrast **1,03 : 1** světle a **1,09 : 1** tmavě. Platí pro
  výzvu na ročníku i Lodích, *Přihlásit loď →* na regatě (`sekce-lode.tsx:40`,
  `:68`), *Zaregistruj ji do poháru* a host u pořadatele (`prihlaska/page.tsx`).
- **Proč to vadí** — WCAG 1.4.1 (úroveň A) chce u odkazu v textu buď 3 : 1 proti
  okolnímu textu, nebo jiný znak než barvu. Při deuteranopii a na slunci na vodě se
  modrošedá a šedá slijí: odkaz zmizí ve větě.
- **Návrh** — v `.poznamka a` (a obecně u odkazu v odstavci) trvalé podtržení
  `text-underline-offset: 0.2em`. Jedno pravidlo, opraví všechna místa najednou.

### 3. Ve schvalování ročníku je hlavní úkon nejslabší a vedlejší nejsilnější (S2, S4)
- **Nález** — *Předat loď žadateli* má `.tlacitko`, *Zamítnout* `.tlacitko druhotne`,
  obojí uvnitř `.stavy` (`prihlasky/page.tsx:287–301`). `.stavy button` (specifičnost
  0,1,1, `globals.css:2008`) přebije `.tlacitko` (0,1,0) → *Předat* je šedá pilulka
  0,8 rem v `--tlumeny`. `.tlacitko.druhotne` (0,2,0, `:680`) ale `.stavy` přebije →
  *Zamítnout* dostane modré písmo a modrý obrys. **Hierarchie je obrácená.**
  Totéž bez kolize: *Schválit* (`:363`) je šedá pilulka stejné váhy jako každý jiný
  přechod stavu; stav lodi i *rozhodl rozhodčí* jsou neutrální `.stitek` (`:259–263`).
- **Proč to vadí** — rozhodčí na telefonu sjíždí frontu a hledá jedno: *Schválit*.
  Když vypadá jako ostatní pilulky a zamítnutí víc „svítí", roste šance na špatné
  klepnutí u úkonu, který mění majitele lodi.
- **Návrh** — v řádku čekající lodi dát *Schválit* / *Předat loď žadateli* jako
  `.tlacitko` mimo `.stavy` (nebo `.stavy .tlacitko` se specifičností 0,2,0), ostatní
  přechody nechat pilulkami. Ověřit vykreslením, ne čtením třídy v JSX.

### 4. „Čeká na schválení" nemá barvu, přestože stav „čeká" barvu na webu má (S2, S8, S12)
- **Nález** — konec registrace: `.hlaska` bez modifikátoru = levý proužek `--linka`,
  tedy neutrální (`registrace/page.tsx:88`, `globals.css:1281`). Na přihlášce na
  regatu je neschválená loď holý odstavec s důvodem v textu (`prihlaska/page.tsx:153`).
  V *Moje lodě* stav schválení lodi chybí úplně (`moje-lode/page.tsx:180` ukazuje jen
  roli) a žádosti *čeká / přijato / zamítnuto* mají jeden šedý `.stitek` (`:202`).
  Přitom web už stavovou paletu má: `.stitek-prijeti.faze-ceka` = `--voda`,
  `faze-vraceno` = `--vystraha`, `faze-prijato` = `--stav-vypsany` (`:1607–1614`).
- **Proč to vadí** — barva má znamenat pořád totéž. Kapitán, který „visí", nemá
  na žádné obrazovce vizuální kotvu, že jde o stav, ne o poučku; schválená a čekající
  loď vypadají v seznamu stejně.
- **Návrh** — jeden štítek stavu přihlášky do ročníku se stejnou paletou jako
  `.stitek-prijeti` (čeká `--voda` 5,43 : 1, k doplnění `--vystraha` 6,24 : 1,
  v poháru `--stav-vypsany` 4,92 : 1, odmítnutá `--stav-zruseny`), použitý shodně
  v *Moje lodě*, na přihlášce na regatu, na konci registrace (`.hlaska` s proužkem
  té barvy) i ve správě (`prihlasky/page.tsx:259`).

### 5. Při podobné lodi vypadá doporučená cesta jako vedlejší (S4, S6)
- **Nález** — *Je moje, požádat o převzetí* je `.tlacitko druhotne` v neutrální
  `.hlasce` (`registrace/page.tsx:138–157`); plné tlačítko na obrazovce je dál
  *Založit účet a zaregistrovat loď* (`:345`), tedy cesta k duplicitě, kterou text
  (`:162`) výslovně nedoporučuje.
- **Proč to vadí** — plné tlačítko říká „tohle je hlavní cesta". Kdo čte tvary a ne
  věty, založí druhou FAR STAR.
- **Návrh** — dokud seznam podobných stojí, má být *převzetí* plné a odeslání
  formuláře obrys; po zaškrtnutí *Moje loď je jiná* se nic měnit nemusí (bez JS).

### 6. Přihlášený s loňskou lodí vidí dvě plná hlavní tlačítka (S14)
- **Nález** — ověřeno curl s `op_token=filip`: *Přihlásit … do ročníku* (`:203`,
  plné přes `.formular > button`, `globals.css:1938`) a o obrazovku níž *Zaregistrovat
  loď* (`:345`), taky plné. Mezi nimi jen `h2 Nová loď`.
- **Proč to vadí** — porušuje vlastní pravidlo jednoho plného tlačítka; pro toho, kdo
  přišel obnovit, je druhý celý formulář šum stejné váhy.
- **Návrh** — u obnovy plné, formulář *Nová loď* sbalit do `details` (funguje bez JS)
  nebo jeho tlačítko dát obrysem, dokud existuje loď k obnově.

## Kde má výzva stát (Filipova otázka)

Pravidlo: výzva stojí tam, kam nováček dorazí jako první, a je to **tlačítko, ne
věta**. Viditelná jen dokud ročník neskončil (`rocnikSkoncil`, beze změny).

- **Úvod (`app/page.tsx`)** — dnes nic; odkaz *appka* je až v patičkové poznámce.
  Výzva patří do bloku hero pod živou větu (`page.tsx:142`): `.tlacitko` *Přihlásit
  loď do poháru 2027*. Na fotce obstojí, protože barvu nese vlastní plocha
  (5,67 : 1), ne fotka. Je to jediné plné tlačítko úvodu. Hero má na úvodu 200 px
  (`globals.css:558`), tlačítko 44 px se vejde; jinak hned pod hero, nad pořadím.
- **Ročník (kalendář)** — plné `.tlacitko` hned pod podtitulek, v řádku nadpisu
  (`NadpisSerie` dostane slot pro akci pod `<p class="podtitulek">`, ne `children`,
  ty jsou uvnitř `h1`). Podtitulek pak bez spodního odstupu 2 rem, ať výzva patří
  k ročníku. Plná, protože jiné plné tlačítko tu není.
- **Lodě ročníku** — při nule lodí výzva **uvnitř** `.prazdno` jako plné tlačítko
  (prázdný stav je tu běžný, komentář `lode/page.tsx:82`); s loděmi obrysové
  `.tlacitko druhotne` nad taby tříd — kdo hledá svou loď, je už zorientovaný.
- **Regata** — *Přihlásit loď →* (`sekce-lode.tsx`, `upozorneni.tsx:205`) je hlavní
  úkon vypsané regaty a má být `.tlacitko`, ne šipkový odkaz v podtitulku.

## Co bych potřeboval vědět

- **Filip:** má výzva na úvodu svítit celý rok, nebo jen do první regaty? Po startu
  sezóny je hlavní věc úvodu pořadí; tlačítko by pak mohlo zeslábnout na obrys.
- **1-ergonomie:** tlačítko pod podtitulkem ročníku vs. nad dlaždicemi částí —
  co je pro palec blíž? Já hájím pod nadpisem (patří k ročníku), ne nad hlavičku.
- **4-jazyk:** text tlačítka. Pracuji s *Přihlásit loď do poháru 2027*; „Zaregistruj"
  a „Přihlásit" se dnes střídají (`page.tsx:81` vs. `prihlaska/page.tsx:135`).
- **3-ux:** má štítek stavu (bod 4) stát v *Moje lodě* u lodi, nebo samostatně jako
  „Moje přihlášky"? Barvu a tvar dodám, místo je tok.
- **8-pr:** úvod dnes nemá jedinou větu, že se do poháru dá přihlásit; tlačítko ji
  nenahradí, jen dá cíl.

## Čeho se nedotýkám

- Počet kroků registrace a schválení, pořadí polí (ergonomie).
- Znění textů, názvy stavů a tlačítek kromě pracovního návrhu výše (jazyk).
- Kontakt na rozhodčího u S8, notifikace o schválení S2/S7, SMTP (UX, rizika).
- Appka `ucet.tsx:111` (S12) — stav ověřuje UX; já jen žádám stejnou paletu stavu.
- Věcná správnost kategorií a převzetí lodí (jachting).
