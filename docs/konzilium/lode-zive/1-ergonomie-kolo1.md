# 1-ergonomie — kolo 1

Měřeno 9. 12. 2026 při 390 × 844 nad mockem, proti `globals.css`. Mock nemá
trať ani klíče: mapu, tabulku a telefony posuzuji z kódu.

## Co je dobře

1. **Velikosti terčů na formulářích drží 44 px.** Změřeno: všechny selecty
   a pole 316 × 44, „Uložit" 79 × 45, „Rozprava — otevřít den" 210 × 45,
   „Vyvěsit" 69 × 44, „Stáhnout" 82 × 44, řádky checkboxů 316 × 46 (klepe se
   na celý label, ne na 13px čtvereček). Na tomhle se nemusí nic stavět znovu.
2. **Odebrání klíče je schované za rozbalovač** (`page.tsx` ř. 443–455).
   Nevratný úkon tedy nestojí jako rovnocenné tlačítko vedle vratného
   „Odepnout" — první klepnutí jen rozbalí.
3. **Tabulka lodí se posouvá v obalu, ne celá stránka** (`zive.tsx`
   ř. 297–301). Stránka do strany neujíždí a palec se při svislém rolování
   nezasekne vodorovně.
4. **Server actions bez JS.** Každý úkon je jeden formulář, jedno odeslání
   a věta po zásahu (`hotovo()`, ř. 162–183). Při slabém signálu na vodě
   nezávisí úkon na tom, jestli se dotáhl klientský bundle.
## Co je špatně

- **Nález** — *Hlavní problém: na první pohled není jasné, o co jde.*
  Měřím to počtem pohledů a švihů, než člověk odpoví na tři otázky dne.
  Při 390 × 844 ukáže první obrazovka (bez rolování) hlavu regaty
  (do y ≈ 290), větu o mapě a pak **formulář „Co je vidět"** (od y = 394)
  — tedy nastavení, které se dělá jednou před rozpravou. Odpovědi:
  *„Hlásí se celé pole?"* — žádný souhrn; s mapou je to přečtení všech
  řádků tabulky plus vodorovný švih ke sloupci „Stav"; počet lodí
  s telefonem („0 z 11 lodí…") stojí až na y ≈ 2 350, **2,8 obrazovky**
  dole. *„Co mám teď udělat?"* — první úkon tahu (rozprava) na y = 1 258.
  *„Běží den?"* — věta v oddílu Závodní den, y ≈ 1 010. Šest oddílů má
  stejnou váhu (h2 31 px, formulář pod ním), takže nic neříká, který je
  teď ten důležitý: čtyři formuláře pod sebou vypadají jako jeden dlouhý.
- **Proč to vadí** — Kdo na obrazovku přijde v den regaty, uvidí jako první
  nastavení a musí si zbytek poskládat rolováním přes tři až čtyři
  obrazovky. To je Filipova „totální nepřehlednost" převedená na čísla:
  tři otázky, tři různá místa, ani jedno v první obrazovce.
- **Návrh** — První obrazovka = jeden souhrnný pás odpovídající na všechny
  tři otázky naráz (fáze dne na ose, „hlásí se 9 z 11, mlčí 2 · bez
  telefonu 0", jediné tlačítko tahu), vše nad y = 844 a nad mapou.
  Nastavení, vývěska a telefony až pod tím a sbalené.

- **Nález** — Úkon dne leží daleko pod ohybem. Stránka měří **2 758 px**
  (3,3 obrazovky při 844). „Rozprava — otevřít den" je na **y = 1 258**
  (1,5 obrazovky rolování), „Uzavřít závodní den" na stejném místě,
  „Vyvěsit" na **y = 1 756** (2,1 obrazovky), „Odepnout ze sledování" až
  pod **y = 2 306** (oddíl začíná tam, tedy ≥ 2,7 obrazovky). To vše **bez
  mapy** — mock místo ní ukazuje větu. Se skutečnou mapou
  (`.nacrt-platno-obal`, `clamp(360px, 62vh, 900px)` = 523 px při 844) a
  tabulkou 11 lodí se každý úkon posune o dalších ~900 px: rozprava na
  ~2 150, odepnutí na ~3 200 px, tj. **téměř čtyři obrazovky**.
- **Proč to vadí** — Rozhodčí na člunu drží telefon jednou rukou a druhou
  se drží. Každé švihnutí palcem je krok, a s mapou uprostřed (viz další
  nález) je to krok, který se může nepovést. Úkon, který se dělá jednou
  denně (nastavení „Co je vidět"), přitom stojí **nad** úkonem tahu
  (rozprava) a přesouvá ho o 580 px dolů.
- **Návrh** — Jedno „tlačítko tahu" podle fáze dne hned pod hlavou, nad
  mapou, jako na kartě rozjížďky: před rozpravou „Rozprava", za jízdy
  nic (tah má appka), po „Jedeme do přístavu" „Uzavřít den". Nastavení
  „Co je vidět" sbalit pod souhrnný řádek (jeden pohled, rozbalí se klepnutím),
  po rozpravě už jen jako stav.

- **Nález** — Mapa je past na rolování. Plátno má `touch-action: none`
  (`globals.css` ř. 5291) a výšku 62vh = **523 px z 844**. Kdo roluje palcem
  k úkonům pod mapou a začne tah na mapě, posune mapu, ne stránku. Na výšku
  telefonu zbývá nad a pod mapou dohromady ~320 px, kde švih stránku vezme.
- **Proč to vadí** — Na palubě se palec trefuje přibližně. Uvíznutí na
  mapě znamená: posunutý výřez (ztracená orientace na mapě) a úkon pořád
  dole. Opakuje se to na každé cestě dolů i nahoru, protože mapa je
  mezi hlavou a všemi úkony.
- **Návrh** — **Mezi hlavou a úkonem tahu nesmí ležet plátno
  s `touch-action: none`**: úkony a přehled pole nad mapu, mapa níž.

- **Nález** — Sloupec „Stav" je pátý ze pěti a při 390 pt je mimo obraz
  (`zive.tsx` ř. 303–311; tabulka 574 px v 375 px podle komentáře ř. 298).
  Na odpověď „hlásí se / nehlásí se" je potřeba vodorovný švih uvnitř
  tabulky, a ten se pere se svislým rolováním stránky.
- **Proč to vadí** — Nejčastější otázka obrazovky („hlásí se celé pole?")
  je za gestem, které se jednou rukou dělá nejhůř (vodorovně, přesně
  v pruhu tabulky). Obrys řádku (ř. 343) to částečně nese, ale text, který
  „jediný přežije ostré slunce" (komentář ř. 338–342), je schovaný.
- **Návrh** — Stav lodi do prvního sloupce jako značka u jména (kostička
  jako na kartě přihlášek, `prihlasky/[zavod]/karta.tsx` ř. ~307–330),
  řádek nejvýš dvou údajů, které se vejdou do 390 pt bez posunu.

- **Nález** — Bez trati zmizí i přehled pole. `panel.tsx` ř. 110–115 vrací
  při < 2 prvcích jen větu, takže tabulka lodí (která na trati nezávisí,
  jen sloupec „Kde") se nevykreslí vůbec. Ověřeno v mocku: z flotily není
  vidět nic, jen „Trať nemá dva prvky".
- **Proč to vadí** — Ergonomicky: rozhodčí, který si chce před rozpravou
  zkontrolovat, kdo se hlásí, musí odejít na jinou obrazovku stavět trať
  — úkon, který s jeho otázkou nesouvisí. Pro 9-rizika je to tiché selhání.
- **Návrh** — Přehled pole kreslit vždy; bez trati chybí jen mapa a „Kde".

- **Nález** — „Odepnout" a „Odebrat natrvalo" stojí u každého telefonu těsně
  pod sebou (`page.tsx` ř. 432–455) a `details.odebrat-klic` nemá v
  `globals.css` žádné pravidlo — výšku `summary` jsem nenašel definovanou
  (v mocku nejsou klíče, takže změřit nešla). Výchozí `summary` je řádek
  textu, ~20–24 px.
- **Proč to vadí** — Malý terč hned pod velkým je místo, kde palec na
  houpajícím se člunu sklouzne. Rozbalení samo nic nezničí, ale „Opravdu
  odebrat" se pak objeví přesně tam, kde palec už je — druhé klepnutí bez
  posunu je „dvojklik", ne potvrzení.
- **Návrh** — Použít `druhe-klepnuti.tsx` (rozbalovač, věta následku,
  tlačítko s předmětem „Odebrat klíč <telefon>") s `summary` ≥ 44 px
  a s potvrzovacím tlačítkem odsazeným od místa rozbalení.

- **Nález** — „Uzavřít závodní den" je jedno klepnutí (`page.tsx`
  ř. 228–231), bez druhého, a stojí sám na místě, kde před rozpravou bylo
  „Rozprava — otevřít den". Rozprava je taky jedno klepnutí a zamyká nastavení.
- **Proč to vadí** — Kdo si zvykne klepat na tlačítko „v oddílu Závodní
  den", klepne po rozpravě na uzavření dne — totéž místo, jiný úkon.
  Uzavření ukončí záznam; zpátky to podle textu nejde.
- **Návrh** — Uzavření dne přes `druhe-klepnuti.tsx` s větou následku
  („Telefony přestanou zaznamenávat"). Rozprava druhé klepnutí nepotřebuje,
  je to úkon tahu a dělá se v klidu na břehu.

- **Nález** — Přepínač „živě / záznam" je nativní `select` v řádku
  s `align-items: baseline` (`globals.css` ř. 5195–5199), výška neurčená;
  v mocku se nevykreslí (nejsou rozjížďky se startem). Posuvník času je
  `input type=range` (`mapa-trackeru.tsx` ř. 1779), krok 10 s, bez tlačítek ±.
- **Proč to vadí** — Range jednou rukou na mokrém displeji neumí trefit
  konkrétní okamžik protestu; každé přesahnutí znamená táhnout znovu.
- **Návrh** — K posuvníku dvě tlačítka 44 × 44 „−10 s / +10 s"; přepínač
  záznamu nechat selectem, ale s výškou 44 px (dnes ji nic nezaručuje).

## Co bych potřeboval vědět

- **Filip**: Používá se tahle obrazovka opravdu na člunu, nebo z břehu /
  od stolu s oběma rukama? Na odpovědi visí, jak tvrdě trvám na úkonech
  nad mapou.
- **5-jachting**: Vyvěšuje se zpráva (odklad, výstraha) z člunu rozhodčího,
  nebo z břehu? Kdyby z člunu, patří formulář vývěsky výš než telefony.
- **3-ux**: Kdy přesně je „Odepnout telefon" úkon tahu — před startem
  (kontrola pole), nebo kdykoliv? Podle toho, jestli patří nahoru.
- **2-design**: Jak velká kostička stavu lodi se vejde do prvního sloupce
  při 390 pt, aby šlo i jméno a číslo plachty bez posunu do strany?
- **9-rizika**: Má být druhé klepnutí i u rozpravy, když zamyká nastavení
  viditelnosti? Já říkám ne (úkon tahu, na břehu), ale riziko je vaše.

## Čeho se nedotýkám

- Barvy, kontrast na slunci, tokeny a vzhled značek stavu — 2-design.
- Pojmenování obrazovky, stavů a sloves — 4-jazyk.
- Co z dat smí obrazovka tvrdit a jak ukázat stáří snímku — 3-ux, 7-psycholog.
- Viditelnost poloh ven a nevratnost změn po rozpravě jako riziko — 9-rizika.
- Co rozhodčí na vodě opravdu sleduje — 5-jachting.
- Mapu samotnou (ovládání přiblížení, vrstvy) jsem neměřil, mock ji
  nevykreslí; posoudím ji v kole 2 nad maketou, pokud bude.
