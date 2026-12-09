# 7-psycholog — kolo 1

Hájím člověka, který tu obrazovku drží v ruce na člunu, s vysílačkou
v druhé ruce a s otázkou *„smíme startovat?"* nebo *„jsou všichni venku
z vody?"*. Měřítko je, kolik si musí pamatovat, čemu může věřit a za co
nakonec ručí podpisem.

## Co je dobře

1. **Poslední dobrý snímek se drží, nemaže** (`zive.tsx` ř. 118–121, 169–171).
   Prázdná obrazovka při výpadku by v člověku vyvolala horší reakci než stará
   data — buď paniku, nebo opakované klepání na obnovení. Princip je správný;
   vadí jen, jak se stáří ukazuje (viz nález 1).
2. **Loď, která mlčí, má být vidět, ne chybět** (`zive.tsx` ř. 323–325,
   `page.tsx` ř. 381–384). Chybějící položku lidé pod tlakem nepostřehnou —
   mozek kontroluje to, co vidí, ne to, co tam není. Řádek „nehlásí se" je
   jediná obrana proti tomu.
3. **Stáří nese i obrys, ne jen text** (`zive.tsx` ř. 338–343, globals.css
   ř. 5234–5238), a práh obrysu leží nad odesílacím oknem (`DLOUHO_MS`,
   ř. 61–76). Tohle je psychologicky přesné: obrys, který bliká u zdravých
   lodí, by člověka do pěti minut naučil ho ignorovat (habituace na planý
   poplach) a pak by přehlédl i skutečný.
4. **Věta po zásahu říká následek** (`page.tsx` ř. 162–183, např. „Telefon je
   odepnutý. Posádka v lodi zůstává."). Uzavírá nejistotu „stalo se to?" a
   nemusí se jít ověřovat jinam.
5. **Odepnout (vratné) a odebrat (nevratné) jsou oddělené** a nevratné je za
   rozbalovačem s větou, co se ztratí (`page.tsx` ř. 441–455).

## Co je špatně

### 1. Při výpadku obnovy stáří zamrzne a obrazovka lže „před 8 s"
- **Nález** — Stáří řádku se počítá proti `snimek.ted` (`zive.tsx` ř. 183,
  336), tedy proti času serveru v posledním **úspěšném** snímku. Když obnova
  selže (ř. 169–171), snímek zůstane i s `ted` — a „Poslední poloha" ukazuje
  pořád stejné „před 8 s", obrys zůstane „hlásí se" a sloupec Stav taky,
  protože `stav` počítal server tehdy (ř. 82–86). Jediný signál je dovětek
  „obnovení se nedaří, data jsou starší" v řádku nad mapou (ř. 236), bez čísla.
  Scénář: člun vjede do hluchého místa pod Zvíkovem, deset minut nic nedojde,
  obrazovka celou dobu tvrdí, že všech 22 lodí se hlásilo před pár vteřinami.
- **Proč to vadí** — Tohle je nejhorší kombinace pro důvěru: data jsou stará
  a **tváří se čerstvá**. Člověk pod tlakem nečte dovětky, čte barvu a čísla
  v řádku. Rozhodne o startu nebo o „všichni jsou venku" nad desetiminutovým
  stavem a nebude vědět, že to udělal. Až to zjistí, přestane věřit celé
  obrazovce, i když zrovna mluví pravdu — a to se vrací těžko.
- **Návrh** — Stáří počítat proti hodinám zařízení posunutým o rozdíl
  zjištěný při posledním úspěšném snímku, takže čísla dál rostou; a když je
  poslední úspěšný snímek starší než dvě obnovy, překrýt celý přehled pole
  jedním nepřehlédnutelným pruhem s číslem: **„Data jsou 4 min stará —
  spojení se nedaří"**. Stará data nechat, ale přestat je kreslit jako živá.

### 2. Odpověď na „hlásí se celé pole?" si člověk skládá v hlavě ze tří míst
- **Nález** — Na tu jednu otázku dnes odpovídají tři kusy, každý jinde
  a z jiného zdroje: tabulka lodí ze snímku (`zive.tsx` ř. 301–318, nahoře),
  věta „X z N lodí má spárovaný aspoň jeden telefon" (`page.tsx` ř. 410–413,
  od 2 306 px) a seznam „Bez spárovaného telefonu" úplně dole (ř. 464–470).
  Souhrnný počet („hlásí se 18 z 22") neexistuje nikde. Navíc seznam telefonů
  se načte jednou při otevření (`SCENARE-OVLADANI.md` ř. ~852–858), tabulka
  každých 5 s — ty dva kusy si mohou odporovat a nic to neřekne.
- **Proč to vadí** — Pracovní paměť pod stresem udrží zhruba tři až čtyři
  položky; tady musí člověk napočítat řádky podle stavu, odrolovat 2 000 px,
  zapamatovat si jména lodí bez telefonu a porovnat. Cestou ho vyruší
  vysílačka a začne znovu. Výsledek: buď to nedělá a odhaduje, nebo se
  splete. Tohle je přesně Filipova „totální nepřehlednost" převedená na
  mechanismus.
- **Návrh** — Úplně nahoře, před mapou, jeden souhrn pole jako jediná
  odpověď: počty po stavech piktogramem (*hlásí se 18 · stárne 1 · nehlásí
  se 2 · bez telefonu 1 · v cíli 0 · vzdal 0*) a pod ním **jen ty lodě, na
  které se čeká**, jménem. Zdravé lodě se nevypisují, dokud o ně někdo
  neklepne. Vzor „na koho se čeká" z karty rozjížďky.

### 3. Nejdůležitější sloupec je mimo obrazovku
- **Nález** — Tabulka má pět sloupců, 574 px v 375 px, posouvá se do strany
  (`zive.tsx` ř. 297–300). Sloupec **Stav** je poslední (ř. 309, 351), takže
  při 390 pt je za okrajem; vidět je loď, třída a začátek „Kde".
- **Proč to vadí** — Co není vidět, neexistuje. Kdo neví, že se má posunout,
  stav nepřečte vůbec; kdo ví, posouvá u každé kontroly znovu. Třída přitom
  pro rozhodnutí na vodě nenese skoro nic a stojí na druhém místě.
- **Návrh** — Řádek lodi podat jako kartu bez vodorovného posunu: piktogram
  stavu a jméno vlevo, stáří a „kde" pod jménem, třída jako drobný štítek.
  Stav je první věc v řádku, ne poslední.

### 4. Uzavřít den jde bez jediného důkazu, že jsou všichni venku
- **Nález** — Komentář říká, že pořadatel smí zavřít den dřív, když *„vidí,
  že jsou všichni v přístavu"* (`page.tsx` ř. 203–207). Obrazovka ale
  přístav nezná: „Kde" měří jen od startu (ř. 32–53). Tlačítko „Uzavřít
  závodní den" (ř. 231) je jedno klepnutí, bez druhého klepnutí, 600 px pod
  tabulkou, a poznámka pod ním mluví jen o tom, že se přestane zaznamenávat.
- **Proč to vadí** — Tady je odpovědnost. Kdo zavře den, tvrdí tím
  „všichni jsou na břehu" — a od té chvíle loď, která na vodě zůstala,
  přestane být vidět přesně tomu, kdo by ji hledal. Člověk to tvrzení podepíše
  podle paměti („viděl jsem je připlouvat"), protože obrazovka mu nedá nic
  lepšího. Po nehodě se pak ptá „proč mi to dovolilo?".
- **Návrh** — Uzavření dne dát přes druhé klepnutí (`druhe-klepnuti.tsx`)
  a do věty následku vložit **stav pole v té chvíli**: „Zavíráš den. 2 lodě se
  naposled hlásily na vodě před 12 min: Vlnka, Albatros. Pak už je neuvidíš."
  Když jsou všichni čistí, věta to řekne taky. Ať rozhodnutí stojí na datech,
  ne na paměti.

### 5. Šest oddílů míchá „teď" s „jednou ráno"
- **Nález** — Pod mapou jdou nastavení viditelnosti (od 394 px), okno dne
  (974), vývěska (1 406), telefony (2 306) (`ZADANI.md`, *Dnešní stav*;
  `page.tsx` ř. 146–154). Nastavení se dělá jednou před rozpravou a pak je
  zamčené, ale za jízdy zabírá místo hned pod tabulkou se třemi formulářovými
  prvky a tlačítkem Uložit.
- **Proč to vadí** — Každý viditelný ovládací prvek je otázka „mám s tím
  něco dělat?". Za jízdy jich člověk vidí deset a úkol nemá u žádného. To
  rozmělní pozornost a zvyšuje šanci, že klepne na něco, co nechtěl.
- **Návrh** — Osa dne nahoře (nastavení → rozprava → jízda → uzavření) a pod
  ní **jen oddíl té fáze**; ostatní sbalené do řádku se stavem („Viditelnost:
  zamčeno 8:40 · posádky jen sebe · ven nic"). Tlačítko tahu jedno: před
  rozpravou Rozprava, za jízdy nic, po návratu Uzavřít den.

### 6. Záznam vypadá stejně jako živá voda
- **Nález** — Přepínač „mapa: živě / záznam N. rozjížďky" je select
  (`zive.tsx` ř. 244–267); po přepnutí přibude jen věta o posuvníku. Tabulka
  pod mapou dál ukazuje **živý** stav (ř. 313), zatímco mapa minulost.
- **Proč to vadí** — Dvě časové roviny na jedné obrazovce bez výrazného
  rozlišení: člověk, který si záznam otevřel kvůli protestu a pak odběhl
  k vysílačce, se vrátí a čte mapu jako současnost. Dojem, ale typický zdroj
  záměny (mode error).
- **Návrh** — V režimu záznamu celou mapu orámovat a nadepsat napořád
  viditelným pruhem **„ZÁZNAM 2. rozjížďky · 14:32 — není to živě"**
  s tlačítkem Zpět na živě, a tabulku živého pole pod ní skrýt.

## Co bych potřeboval vědět

- **3-ux / Filip**: Jsou ve snímku poloh i lodě, které nemají žádný klíč,
  nebo z tabulky prostě chybí? Podle `page.tsx` ř. 381–384 je to důvod
  oddílu Telefony; pokud ve snímku nejsou, nález 2 je horší — tabulka sama
  tvrdí „celé pole" a není.
- **5-jachting**: Kdo za „všichni jsou venku z vody" odpovídá v praxi — ten,
  kdo zavírá den v aplikaci, nebo velitel na vodě vysílačkou? Podle toho
  se mění, jak tvrdá má být věta v nálezu 4.
- **9-rizika**: Rozprava (`page.tsx` ř. 247–262) zamyká nastavení jedním
  klepnutím. Je to podle vás nevratný úkon, který si zaslouží druhé klepnutí?
- **2-design**: Jak udělat pruh „data jsou stará" tak, aby na slunci přebil
  vše ostatní, ale nepřebíjel ho při každém výpadku o pět vteřin?

## Čeho se nedotýkám

- Velikosti terčů, rolování v px a 44 px (`1-ergonomie`).
- Barvy, kontrast, tokeny a konkrétní piktogramy (`2-design`).
- Jméno obrazovky a přesné znění stavů a vět (`4-jazyk`) — mé věty výš jsou
  ilustrace obsahu, ne návrh textu.
- Co rozhodčí na vodě opravdu sleduje a jak se tomu říká (`5-jachting`).
- Osobní polohy ven a oprávnění (`9-rizika`).
- Jak dostat baterii a „v cíli / vzdal" do dat — konstatuji jen, že bez nich
  souhrn pole z nálezu 2 zůstane neúplný.
