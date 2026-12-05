# psycholog — kolo 1 (druhý běh)

Měřeno headless Chromem na 390 × 844 (svislá poloha / šířka × výška px).

## Co je dobře

1. **Fronta je vidět i s časem klepnutí** (R09-A-Panel, R24-A-Odlozeno:
   „čeká na odeslání (1) · klepnuto 10:41:12“). Rozhodčí si na vodě
   nemusí pamatovat, co už odešlo, a nikde nevisí „nelze, nejsem online“.
2. **Následek se řekne jmény před těžkým krokem.** R10-A-Ukoncit vypíše,
   komu padne DNF, a zeptá se „Vlnka ještě jede?“, takže chytí chybu
   z únavy ve chvíli, kdy vzniká. R13-M-ZnovuUznat ukáže, komu se pohne
   pořadí. V R32 se důvod (pravidlo 30 minut) píše dřív, než R32-M-Nahled
   ukáže, komu se pořadí pohne, takže rozhodčí rozhoduje podle pravidla,
   ne podle jmen. Tohle pořadí musí stavbu přežít.
3. **Projednání protestu, kde obě strany vidí totéž** (R11-M-Projednani):
   doklady vedle sebe, režim pro stůl, formulář až po projednání. To je
   procedurální spravedlnost: kdo prohraje, přijme rozhodnutí snáz, když
   viděl stejné doklady jako komise.
4. **Panel „Volá kapitán“ s doklady** (R13-M-VzitZpet, záznam tras
   16:58:40 proti 16:58:52). Rozhodčí si tvrzení ověří dřív, než ustoupí.
   Hlasitější hlas tak nemá navrch.
5. **Omyl jde opravit a zůstane po něm stopa** (R25: *Byla to jiná loď*;
   *Zpět* v pruhu hned po *Vykonáno*, 70 × 50 px). Kdo ví, že omyl napraví
   jedním krokem a nebude ho muset zamlčet, klepne včas.

## Co chybí ve scénářích

- **Žádost o nápravu proti vlastnímu rozhodnutí rozhodčího** (ZPJ 62.1(a),
  63.4). R11 (`SCENARE.md:298-308`) počítá jen se sporem lodi proti lodi,
  v R11-M-Rozhodnuti přitom sedí v komisi samotný „Miloš K.“. Na Orlíku se
  typicky napadá OCS nebo zkrácení, tedy rozhodnutí rozhodčího. Ten pak
  soudí sám sebe a nástroj ho na to neupozorní ani mu nenabídne druhé jméno.
  Je to nejtěžší chvíle celé role.
- **„Uznám to zítra.“** R12 (`SCENARE.md:317-322`) nepočítá s rozhodčím,
  který je ve 22:00 vyčerpaný. Chybí věta „uznat můžeš i zítra, kapitáni
  zatím vidí předběžné výsledky“, a tak uznává unavený, jen aby to měl za
  sebou. Přesně z toho pak vzniká R13.
- **Pomocník, který si není jistý** (R19, R26; `SCENARE.md:169-183,
  269-273`). Dvě lodě na čáře nebo nečitelná plachta. Scénáře znají RET
  a shodný dojezd, ale ne nováčka, který neví, co s tím.

## Co je špatně v návrhu

### 1. R23 — obrazovka po ztrátě velení nabízí přetahovanou (R23-A-Ztraceno)
- **Nález** — Čtyři úkony jsou ztlumené (čárkovaný obrys, text #9aa3ac na
  bílé ≈ 2,6 : 1). Jediný aktivní ovladač na obrazovce je *Vzít velení
  zpět…* (601 / 350 × 48 px), nad ohybem a přes celou šířku, 2:38 před
  startem.
- **Proč to vadí** — Ztráta velení je malý šok a člověk v šoku sáhne po
  jediné věci, která jde zmáčknout. Dva rozhodčí si pak velení přehazují
  před flotilou, z různých člunů, jeden třeba bez signálu. Pyramida (jeden
  hlavní) se rozpadne na displeji.
- **Návrh** — *Vzít zpět* schovat do rozbalení s větou „Tomáš velí od
  10:57. Vezmi zpět jen po domluvě vysílačkou.“ Nahoře nechat jen kartu
  „Velí Tomáš“ s kontaktem.

### 2. R23 — dva pokyny pro stejnou minutu a dva klaksony (-Prevzit, -Prevzato)
- **Nález** — Prevzit říká „Řekni mu to vysílačkou“, Prevzato „Řekni mu
  to: 777 111 222“. Jde o tutéž chvíli, 2:51 před startem, a Prevzato
  přiznává, že „jeho telefon může troubit taky“.
- **Proč to vadí** — Tomáš vede proceduru a přitom volí, jakou cestou
  dát vědět. Při dvou klaksonech posádky neví, které znamení platí,
  a večer padne protest proti OCS kvůli špatnému klaksonu.
- **Návrh** — Jeden kanál a jeden úkol: „Řekni Milošovi vysílačkou:
  ztlum telefon.“ Na telefonu, který velení ztratil, vibrace a hlášení
  (otázka Den 3: ano).

### 3. R25 → R11 — komisi se slibuje něco, co její obrazovka neukáže
- **Nález** — R25-A-VzitZpet slibuje: „V záznamu zůstane: zapsán 13:21:40,
  vzat zpět 13:23:55… večer to protestní komise uvidí.“ Tabulka *Tresty
  z vody* v R11-M-Projednani má ale jen sloupce Čas · Loď · Trest · Uložil
  a vzatý zpět nebo přepsaný trest v ní není. Chybí i maketa pro posádku
  Luny 2 po opravě, přestože scénář začíná tím, že „posádka křičí“.
- **Proč to vadí** — Oprava, která se komisi neukáže, vypadá večer jako
  zametená. Poctivý rozhodčí pak působí, jako by něco schovával. Posádka,
  která se o opravě nedozví, podá protest proti omylu, který už neplatí.
- **Návrh** — Přidat do tabulky v R11 sloupec stavu (*uložen · vykonán ·
  přepsán na Lunu 1 · vzat zpět*, s časem). Posádce poslat hned řádek
  „Trest 720° vzat zpět, 13:23, Miloš K.“

### 4. R24 — jedno klepnutí, dvě rozhodnutí (R24-A-ZruseniPotvrzeni)
- **Nález** — V potvrzení je přepínač „Tím končí i den · Jedeme do
  přístavu“, ale červené tlačítko (480 / 350 × 56 px) říká jen *Ano,
  zrušit rozjížďku*.
- **Proč to vadí** — Pod tlakem čte člověk tlačítko, ne přepínač nad ním.
  Snadno pošle flotilu domů, nebo naopak nepošle, a posádky dostanou
  zprávu, kterou nechtěl poslat.
- **Návrh** — Nápis se řídí přepínačem: *Zrušit a jet do přístavu* /
  *Zrušit, startujeme znovu* (otázka Den 6: nabídnout ano, ale vyslovit).

### 5. R27 — že poznámka není podání, ví rozhodčí, ale posádka ne (R27-A-Protest)
- **Nález** — Věta „poznámka k lodi a času, ne podání“ míří jen na
  rozhodčího. Žádná maketa neukazuje, co se o poznámce dozví posádka.
- **Proč to vadí** — Večer zazní „hlásil jsem to rozhodčímu!“ a lhůta je
  pryč. Konflikt vyrobila mezera v nástroji a rozhodčí v něm vypadá jako
  ten, kdo protest neuznal.
- **Návrh** — Posádce hned zpráva: „Rozhodčí si v 13:48 poznamenal váš
  protest. Podejte ho na břehu do {lhůta}.“ (otázka Den 8: ano, s touhle
  zprávou).

### 6. R19 / R26 — nováček ví, co nesmí, ale ne co dělat, když neví
- **Nález** — R19-A-PomocnikCil dobře říká, co nesmí. R26-A-CilPomocnik
  má jen *Vrátit poslední* a *shodně*. Co dělat při nejistotě, není nikde.
- **Proč to vadí** — Nováček buď hádá, nebo zamrzne a lodě projedou bez
  zápisu. Obojí dá rozhodčímu večer víc práce než poctivé „nevím“.
- **Návrh** — Jedna věta na kartě, bez nového pojmu: „Když si nejsi
  jistý, zapiš plachtu a čas na papír a klepni dál. Miloš to porovná.“

### 7. R12 — předvyplněné tvrzení o faktu (dojem)
- **Nález** — R12-M-Souhrn má předvyplněno „V 18:05 po výzvě v klubovně
  se nikdo další nepřihlásil“, kde čas je čas uznání.
- **Proč to vadí** — Unavený rozhodčí podepíše výzvu, kterou možná vůbec
  neudělal. Jeden kapitán, kterého zkrácení připravilo o lhůtu, pak
  zpochybní celé uznání.
- **Návrh** — Předvyplnit jen „Protesty projednané“ a čas výzvy nebrat
  z hodin.

## Zařízení

- **R13:** hovor přijde na telefon, ale panel „Volá kapitán“ je jen na M.
  Na T stačí čtení (stav, důvod, záznam tras, jako R04-T-Lod). Rozhodnutí
  ať zůstane u monitoru: „podívám se a zavolám zpátky“ je zdravé, protože
  kdo rozhoduje s odstupem, ustupuje míň.
- **R11:** chybí T maketa projednání pro klubovnu bez notebooku.
- R23–R27 v appce jsou zvolené správně.

## Otázky z maket

- **Den 1** ano, ale jen s nálezem 3. **Den 3** ano (nálezy 1, 2).
  **Den 6** ano, s nápisem z nálezu 4. **Den 7** ano: DNF je rozhodnutí
  a nováček ho nemá nést. **Den 8** ano, se zprávou posádce.
- **Po 1:** u **změněné** rozjížďky lhůtu znovu otevřít. Změněné číslo,
  které nejde napadnout, se čte jako bezpráví. Věcně rozhodne 5-jachting.
- **Po 2:** jen kapitánům lodí regaty. Oprava rozeslaná všem zesiluje dojem,
  že se rozhodčí plete. Ostatním stačí řádek v pruhu.
- **Po 4:** jestli regata pojede bez trati a trestů, rozhoduje správce nebo
  rozhodčí, ne pořadatel ráno z R14-T-PoradatelRano. Jinak by pořadatel nesl
  odpovědnost za regatu, kterou nemůže celou vést.
- **Po 6:** pravidlo nepovinné jen tehdy, když je povinná *Poznámka pro
  výsledek*. Kdo prohrál, potřebuje vysvětlení, ne číslo pravidla.
- **Po 7:** řádek „Mimo pohár“ a nepočítat do „Co teď · N“. Večerní seznam
  nemá přidávat vinu za práci, která s pohárem nesouvisí.
- **Před 7** ano: „večer pomoc sama skončí“ nováčka uklidní. **Před 8** ano.

## Čeho se nedotýkám

Klepnutí a velikosti cílů tam, kde nemění význam kroku (1). Kontrast
a štítky (2). Slova (4). N, N nad H, N nad A, lhůty a ZPJ (5). Fronty
a transakce (9). Rámec neotvírám, žádný scénář ho nevyvrací.
