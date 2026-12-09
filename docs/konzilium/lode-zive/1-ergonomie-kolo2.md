# 1-ergonomie — kolo 2

## Kde ustupuju

- **E. Druhé klepnutí u rozpravy — ustupuji, ale jinak, než navrhuje
  9-rizika.** Můj argument „úkon tahu, v klidu na břehu" neobstál: 5-jachting
  píše, že rozprava se na menších regatách dělá vysílačkou na vodě nebo vůbec
  ne (jeho bod 6), takže klepnutí z člunu je reálné. A 9-rizika našla
  skutečnou ergonomickou past (její nález 9): nastavení má vlastní „Uložit",
  rozprava je jiný formulář, **neuložený checkbox se rozpravou ztratí**
  a zamkne se výchozí. To je chyba dvou kroků, ne chybějícího potvrzení.
  **Návrh:** jeden krok místo tří. První klepnutí na „Otevřít den" rozbalí
  `druhe-klepnuti.tsx`, ve kterém **stojí nastavení viditelnosti jako živé
  volby** (select + dva přepínače, předvyplněné uloženým) a věta následku;
  druhé tlačítko „Otevřít den a zamknout" pošle obojí jedním formulářem
  (webová akce zavolá nastavení a pak okno, API se nemění). Samostatné
  „Uložit" před rozpravou pak není potřeba vůbec. Z cesty
  *nastavit → Uložit → rolovat → Rozprava* (3 klepnutí, 580 px) zbude
  *Otevřít den → (případně volby) → Otevřít a zamknout* (2 klepnutí, 0 px).
- **F. Odebrání klíče z obrazovky dne — ustupuji 9-rizika.** Argument
  o rozsahu (právo na regatu, následek na loď napořád) je silnější než můj
  návrh to jen obalit druhým klepnutím. Ergonomicky je to navíc nejlepší
  řešení: úkon, který na obrazovce není, se nedá trefit omylem.
- **Přepínač živě/záznam selectem — ustupuji** 2-design a 4-jazyk: dva
  segmenty *Živě · Záznam*, každý ≥ 44 × 44. Výběr rozjížďky až uvnitř
  režimu záznamu (tam select smí zůstat, je-li jich víc).

## Kde držím

- **B. Do první obrazovky se vejde jen minimum; držím 7-psycholog proti
  5-jachting.** Přepočet při 390 × 844: hlava (drobečky, pruh úkonů, nadpis)
  končí změřeně na **y ≈ 290**. V Safari s lištami zbývá viditelných
  odhadem ~660 px výšky (odhad, neměřeno na zařízení), tedy **~370 px na
  obsah nad ohybem**. Rozpočet: verdikt s počty 44 · osa dne 48 · flotila
  lodiček (12 na řádek v 350 px; 35 lodí = 3 řádky) ~80 · fronta „na koho se
  čeká" nejvýš 3 jména × 44 = 132 · tlačítko tahu 48 → **~350 px, vejde se
  těsně.** Sedm skupin 5-jachting (každá řádek s počtem a lodičkami, 7 × 44 =
  308 px samy) se nevejde a tlačítko tahu by spadlo pod ohyb.
  **Minimum:** jeden řádek počtů (jen nenulové stavy), fronta jménem
  s „a další 2" za třetím, tlačítko tahu. Skupiny komise patří **do flotily
  jako pořadí lodiček**, ne jako řádky. „V přístavu" bez polohy přístavu
  nejde (otázka 5-jachting na Filipa) — do té doby se nekreslí.
- **Mapa nesmí začínat v zóně palce první obrazovky** (rozšiřuji svůj nález
  z kola 1, odpověď na otázku 3-ux). Plátno má `touch-action: none`
  (`globals.css` ř. 5291). Kdyby mapa začínala v dolní třetině první
  obrazovky — tam, kde palec drží a švihá —, **první pokus odrolovat
  stránku posune mapu**. Souhlas, že souhrn je nad mapou (bod 1 shody);
  dodávám: **mapa začne až pod tlačítkem tahu a uživatel k ní roluje**.
  Kdo chce mapu v první obrazovce, musí změnit gesto (viz *Nové*).
- **Každý nový sbalený řádek je terč.** Shoda bod 3 dělá z nastavení,
  zpráv a telefonů `<details>`. Jejich `summary` musí mít ≥ 44 px a celou
  šířku; dnes nic v `globals.css` výšku `summary` neurčuje
  (`details.odebrat-klic` nemá pravidlo vůbec). Bez toho shoda bod 3
  vyrobí tři 20px terče místo tří formulářů.
- **Potvrzovací tlačítko druhého klepnutí neleží tam, kde bylo první.**
  Platí pro uzavření dne (shoda bod 8) i pro rozpravu výš. Jinak je to
  dvojklik, ne potvrzení.

## Kde jsme se shodli

Všech deset bodů shody beru. Z ergonomie k nim:
- bod 2 (tlačítko tahu) a bod 5 (stav první) jsou totéž, co jsem žádal;
- bod 6 (zamrzlé stáří): pruh „data jsou N min stará" **nahradí řádek
  verdiktu**, nepřidá se nad něj — jinak při výpadku spadne tlačítko tahu
  pod ohyb přesně ve chvíli, kdy je nejvíc potřeba;
- bod 7 (záznam): *Zpět na živě* musí být dosažitelné **u posuvníku**,
  ne jen v hlavě režimu — kdo táhne posuvníkem pod mapou, má hlavu 500 px
  nad sebou a nad mapou, přes kterou se neroluje.

## Nové, co vylezlo z cizích posudků

- **C — tlačítko tahu ze živého zdroje.** 3-ux našla, že stav okna čte
  hlava ze snímku (po 5 s) a oddíl *Závodní den* z jednorázového načtení.
  Pro tlačítko tahu je to ergonomická chyba: po samovolném zavření okna by
  nahoře stálo „Uzavřít den" nad dnem, který už je zavřený — klepnutí
  naprázdno. Fáze dne, a tedy tlačítko tahu, se musí odvodit ze snímku.
  Moderátorův návrh skládat `/snimek` z víc volání podporuji: **v cíli a kód
  frontu zkracují** (méně jmen, na která se čeká), to je pro první obrazovku
  zisk, ne náklad. Baterie jako kostička v řádku lodi, ne vlastní řádek.
- **F — co z Telefonů zůstane:** sbalený řádek se stavem („11 lodí,
  2 bez telefonu, 1 odepnutý"), uvnitř u každého telefonu jen **Odepnout /
  Připnout**, ≥ 44 px, na celou šířku řádku. Odepnutí **za probíhající
  rozjížďky** přes druhé klepnutí s větou 5-jachting („z téhle rozjížďky
  pak nebude stopa"); mimo rozjížďku jedno klepnutí — je vratné.
- **Odpověď 2-design (klepnutí na lodičku):** lodička 20 px terčem není
  a být nemá. Terčem je řádek fronty a počet ve verdiktu (≥ 44 px), kotva
  na řádek listiny bez JS stačí.
- **Gesto mapy na téhle obrazovce.** Kdyby závěr chtěl mapu výš, než píšu,
  jediná cesta je dvouprstý posun mapy a jednoprstý pro stránku
  (`touch-action: pan-y` na obalu, jen v trackeru). Mapa je klientská už
  dnes, takže to JS nezvětší; tabule a výsledky se nemění, pokud se třída
  přidá jen tady. Rozhodnutí pro 2-design (sdílená komponenta).

## Ke sporům, kde nejsem jmenovaný (jednou větou)

- **A:** ergonomicky jeden výstražný stav („ztratila se" podle 9-rizika),
  protože jen jeden se dá zachytit pohledem bez čtení.
- **D:** „Kde" jako druhý řádek pod jménem, ne sloupec; pět sloupců v 390 pt
  nejde, dva řádky ano.
- **G:** jméno se vejde do úzké dlaždice — z mé strany kterékoliv ze tří.

## Podmínka

Úkon tahu a verdikt o poli musí být při 390 pt nad ohybem i s hlavou regaty
a mezi nimi a hlavou nesmí ležet mapa, přes kterou se palcem neodroluje.
