# 5-jachting — kolo 1

Úhel: co závodní komise a pořadatel na vodě doopravdy sledují a jak se tomu
říká. Na vodě se nesledují *polohy*, sleduje se **pole**: kdo vyplul, kdo je
u startu, kdo je na trati, kdo dojel, kdo odstoupil, kdo je zpátky v přístavu.
Komise neopouští vodu, dokud nejsou všichni „odškrtnutí". Tohle je otázka, na
kterou má obrazovka odpovědět první, a dnes ji nikde neříká.

## Co je dobře

1. **Loď, která mlčí, ve výpisu je, nechybí** (`zive.tsx` ř. 323–325,
   `page.tsx` ř. 381–385 a 464–470). To je přesně logika kontrolní listiny
   vyplutí a návratu: nebezpečná je loď, která *chybí*, ne ta, která *mlčí*.
2. **Drží poslední dobrý snímek a řekne jeho stáří** (`zive.tsx` ř. 118–121,
   170–171). Rozhodnutí o odkladu (vlajka AP) nebo o zrušení pro bezpečnost
   (N, pravidlo 32.1) se dělá i se starou informací; prázdná mapa by komisi
   vzala jediné vodítko.
3. **„U startu" do 50 m bez směru** (`zive.tsx` ř. 46–48). Poctivé k přesnosti
   GPS; rozhodčí směr u startovní lodi nepotřebuje.
4. **Živě × záznam jako dvě různé otázky** (`zive.tsx` ř. 185–191). Odpovídá
   praxi: na vodě „kde je", u projednání protestu (pravidlo 63.6, důkazy)
   „kudy jel" a k jakému okamžiku. Záznam od startovní procedury je správný
   začátek.
5. **Odebrání klíče za rozbalovačem s následkem** (`page.tsx` ř. 441–455).
   Ztráta stopy je ztráta důkazu pro protest — nevratnost tu má váhu.

## Co je špatně

### 1. Obrazovka nepočítá pole, jen vypisuje lodě
- **Nález** — Nikde není součet „kolik z kolika". Tabulka (`zive.tsx`
  ř. 296–318) dá řádky, `TelefonyNaPalube` (`page.tsx` ř. 410–413) dá jediné
  číslo, ale o párování, ne o vodě. Na otázku *„je celé pole u startu, můžu
  vytáhnout výstražný signál?"* musí rozhodčí projít 35 řádků v tabulce, která
  se na 390 pt posouvá do strany.
- **Proč to vadí** — Komise se před výstražným signálem (pravidlo 26) ptá
  právě na počet: odkládá se, když část pole ještě není ve startovním prostoru.
  Totéž za bouřky: *„kolik lodí je ještě venku"* je číslo, ne seznam.
- **Návrh** — Nahoru, nad mapu, jeden řádek pole po skupinách, které komise
  používá: **u startu · na trati · v cíli · odstoupila · v přístavu · tracker
  mlčí · bez telefonu**, každá s počtem a lodičkami jako na kartě přihlášek;
  klepnutí rozbalí jména. Mapa až pod tím.

### 2. „Kdo je v cíli a kdo vzdal" na obrazovku nedoteče
- **Nález** — Snímek poloh nese jen `Cerstva | Starne | Nedostupna`
  (`ZADANI.md` ř. 49–51, 58–59); dojezdy a kódy (DNF, RET, DNS) zná rozjížďka.
  Loď, která dojela a pluje domů, vypadá na mapě i v tabulce stejně jako loď,
  která závodí.
- **Proč to vadí** — Bezpečnostní seznam komise je *pole minus dojeté minus
  odstoupivší*. Plachetní směrnice běžně ukládají lodi, která odstoupí, oznámit
  to komisi co nejdřív (vzor World Sailing pro SI, oddíl o bezpečnosti) —
  právě proto, aby ji nikdo nehledal. Když to obrazovka nespojí, hledá ji
  rozhodčí v hlavě. A pro zkrácení trati (S, pravidlo 32.2) nebo konec časového
  limitu je podstatné jen to, kdo **ještě jede**.
- **Návrh** — Ke každé lodi stav v probíhající rozjížďce (jede / v cíli / kód)
  z dat rozjížďky, ne z GPS; „v cíli" a kódy mají přednost před stavem trackeru.

### 3. „Nehlásí se" na vodě znamená poplach, tady jen tichý telefon
- **Nález** — `NAZVY_STAVU` (`zive.tsx` ř. 55–59): *hlásí se / stárne /
  nehlásí se*.
- **Proč to vadí** — V bezpečnostní praxi „loď se nehlásí" znamená, že se
  neodškrtla při návratu nebo neodpovídá na vysílačce — spouští pátrání
  (pravidlo 37 ve vzoru SI). Tady je to vybitý nebo v kapse zapomenutý telefon.
  Plané poplachy otupí, a pak se přehlédne skutečný.
- **Návrh** — Stav pojmenovat podle zařízení, ne lodi: **„tracker mlčí 4 min"**
  (a „tracker zatím nic"), aby bylo jasné, že nevíme, ne že je problém.
  Konkrétní slovo nechávám 4-jazyk, princip ne.

### 4. Poloha se měří od startu i tam, kde se ptá na cíl a na přístav
- **Nález** — `kdeJe` (`zive.tsx` ř. 39–53) a `start` (ř. 154) — vždy
  „1,2 km na jihozápad od startu".
- **Proč to vadí** — Světová strana od startovní lodi rozhodčímu nic neřekne;
  na vodě se mluví vůči trati: „u návětrné", „na zadní větvi", „před cílem",
  „mimo trať", „u břehu". Startovní loď se navíc po startu často přesouvá
  na cíl nebo kotví jinde, takže „od startu" za jízdy ztrácí smysl.
- **Návrh** — Místo azimutu **vztah k nejbližšímu prvku trati** („u 2", „mezi
  2 a 3", „u cíle") — znaky trati obrazovka už má (`znacky`); mimo trať vzdálenost
  k nejbližšímu prvku. Před startem zůstává „u startu / X m od startu".

### 5. Uzavřít den jde ve chvíli, kdy jsou lodě ještě venku
- **Nález** — `ZavodniDen`, tlačítko `Uzavřít závodní den` (`page.tsx`
  ř. 227–235) má větu jen o záznamu, ne o lodích.
- **Proč to vadí** — Konec trackingu je přesně okamžik, kdy komise potřebuje
  vědět, že jsou všichni doma. Pořadatel, který uzavře den se třemi loděmi
  na vodě, si vypne jediný nástroj, kterým by je našel za šera.
- **Návrh** — Uzavření přes druhé klepnutí (`druhe-klepnuti.tsx`) s větou
  následku z dat: **„Na vodě jsou ještě 3 lodě: Kos, Racek, Albatros. Uzavřením
  je přestaneš vidět."** Bez lodí venku stačí jedno klepnutí.

### 6. Rozprava jako jediná brána záznamu předpokládá, že se koná
- **Nález** — `page.tsx` ř. 186–190 a 243–265: bez rozpravy server trasu nevezme;
  doc komentář tvrdí, že se rozprava „dělá tak jako tak".
- **Proč to vadí** — Na menších regatách se rozprava kormidelníků často nekoná
  vůbec nebo jen vysílačkou na vodě; ve druhém dni bývá zrušená. Pak se
  nezaznamenává nic a nikdo to nepozná, dokud není pozdě (žádný důkaz k protestu,
  žádná mapa za bouřky).
- **Návrh** — Pojmenovat úkon podle účinku, ne podle porady: **„Otevřít závodní
  den"**, s poznámkou, že se to obvykle dělá při rozpravě. Plus varování v hlavě
  obrazovky, když je den regaty a okno neběží.

### 7. „Vývěska" a „změna programu" tvrdí úřední váhu, kterou nemají
- **Nález** — `Vyveska` (`page.tsx` ř. 485–592), druh `Program` = „změna
  programu" (ř. 527–531); zpráva míří na tabuli v hospodě.
- **Proč to vadí** — V jachtingu je **oficiální vývěska** pojem s právním účinkem:
  změny plachetních směrnic, časy projednání a seznamy protestů platí, až když
  na ní visí (Pravidla, Definice a pravidlo 90.2(c)). Repo už „vývěsku"
  používá u směrnic (appka je vývěska). Zpráva „start se odkládá o 45 min"
  na tabuli není odklad — ten dává jen vlajka AP na vodě. Pořadatel, který ji
  vyvěsí místo změny směrnic, si myslí, že něco oznámil úředně.
- **Návrh** — Přejmenovat oddíl na **„Zprávy na tabuli"** a u druhu „změna
  programu" poznámka *„neúřední; změnu směrnic vyvěs u směrnic"*. Oddíl pod čáru,
  není to otázka mapy.

### 8. Odepnout telefon za jízdy jde bez varování o důkazu
- **Nález** — `Odepnout ze sledování` (`page.tsx` ř. 432–440) jedním klepnutím,
  i během probíhající rozjížďky.
- **Proč to vadí** — Odepnutá loď nemá stopu pro projednání protestu ani pro
  žádost o nápravu (pravidlo 62) — a z pole „zmizí" stejně jako loď bez
  telefonu.
- **Návrh** — Během probíhající rozjížďky věta následku u tlačítka: *„Z téhle
  rozjížďky pak nebude stopa."* Odepnutá loď zůstává v souhrnu pole jako
  vlastní skupina.

## Co bych potřeboval vědět

- **Filip:** Má regata v datech polohu přístavu / slipu? Bez ní nejde „v přístavu"
  ani „všichni doma" — a to je bezpečnostně nejcennější skupina z bodu 1.
- **Filip:** Kotví na Orlíku cíl jinde než start, a přesouvá se startovní loď
  za jízdy? Rozhoduje, od čeho měřit (bod 4).
- **Filip:** Zapisuje se RET / DNF v appce z vody živě (zápis z vody),
  nebo až večer? Jinak bod 2 nedoteče včas.
- **3-ux:** Jak obrazovka vypadá pro rozhodčího, který není pořadatelem a nesmí
  uzavřít den — vidí aspoň, kdo je ještě venku?
- **9-rizika:** Souhlasíte, že „tracker mlčí" nesmí v součtu splynout s „bez
  telefonu" ani s „odepnuto"? Pro komisi jsou to tři různé úkoly.
- **7-psycholog:** Unese pořadatel větu „všichni v přístavu" od GPS, nebo má
  obrazovka vždy psát „podle trackeru", protože kontrolní listinu nenahrazuje?

## Čeho se nedotýkám

- Rozvržení, 44 px a rolování při 390 pt (1-ergonomie); hierarchie, barvy,
  kontrast a tvar lodiček (2-design).
- Konkrétní slova stavů a číslovky (4-jazyk) — hájím jen význam: nezaměnit
  tichý telefon za loď v nouzi a neúřední zprávu za oficiální vývěsku.
- Pořadí oddílů a osa dne jako celek (3-ux); mám jen požadavek, aby souhrn pole
  stál nad mapou a nastavení „Co je vidět" nebylo v jízdě nad ním.
- Start, velitelský čas a vlajky — řídí appka (rámec 2), web je jen ukazuje.
- Tabule (rámec 5) a osobní polohy ven (9-rizika).
