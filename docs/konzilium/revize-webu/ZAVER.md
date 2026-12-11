# Závěr konzilia nad revizí webu (27. 11. 2026)

Osm oborů, tři kola, 2 332 řádků posudků. Tohle je, co z toho platí.
Nesouhlas je zapsaný, ne zahlazený; kde nevyšla shoda, rozhodl moderátor a je
to u toho napsané.

**Podklady:** [`ZADANI.md`](ZADANI.md), [`AUDIT.md`](AUDIT.md), posudky
`<obor>-kolo{1,2,3}.md`, zadání kol [`KOLO2.md`](KOLO2.md)
a [`KOLO3.md`](KOLO3.md).

**Nic z toho není postavené.** Konzilium nesáhlo na kód; závěr je zadání
pro stavbu a čeká na Filipovo slovo.

## Co bylo v podkladu špatně

Tři věci v mém auditu a zadání, které kola opravila:

- **Pevné pruhy na telefonu berou návštěvníkovi 231 px (28 %), ne 124 (15 %).**
  Audit měřil přihlášeného s rolí, kterému layout schová partnery
  (`web/app/layout.tsx:139`). Nezávisle změřili 8-pr a 10-grafik.
- **Kontrast nadpisu okna je 3,13–4,32**, ne 3,99–4,49 (2-design, 12
  kombinací), a světlý vzhled není „jinak čistý": slovo stupně výstrahy
  má 1,92.
- **`milos` není v mocku rozhodčí**, ale pořadatel jedné regaty; rozhodčí je
  `zdenek`.

**Co nikdo z osmi neviděl:** den regaty, nepodepsané výsledky, upravitelný
zápis a cíl v běhu — mock má všechno odjeté a potvrzené. Co se o těch stavech
tvrdí, je z kódu. Je to první podmínka stavby (oddíl *V jakém pořadí*).

## Co se mění — správa

### 1. Karta regaty v kalendáři nese stav, krok vpřed a jeden odkaz

Sedm odkazů, které zdvojují pruh dlaždic, jde pryč. Zůstane termín, název,
stav, **krok vpřed** (má-li regata nějaký), „Otevřít regatu →" přes celý řádek
a úprava termínu. **Shoda 1, 3, 5, 7, 9** (kolo 2).

### 2. Kroky zpět bydlí v patě okna regaty

Sbalený oddíl **„Stav regaty: odjeto · na webu ▸"**, stejný pod všemi
agendami okna. Uvnitř každý krok zpět s větou následku a tlačítkem, které
nese jméno regaty. **Hlasování 3 : 2** (1, 3, 5 pro patu; 7 a 9 pro vlastní
stránku „Termín a stav", 7 s patou jako druhou volbou). V kole 2 se tu
ustupovalo dokola — původní zastánci karty přešli k oknu a naopak; hlasování
to rozseklo.

Proč ne karta: v řadě osmi stejných karet zůstává omyl „správný úkon, špatná
regata" (7) a po úkonu se kalendář vrací nahoru bez kotvy (3). Proč ne nová
stránka: nový cíl v nadpisu okna, který už dnes na 375 px přetéká (1).

### 3. Odjetou regatu s výsledky v poháru server zpět nepustí

`Kalendar.ProcNejde` odmítne krok Odjetá → Vypsaná, dokud je z regaty něco
v poháru. **Hlasování 3 : 2** (3, 5, 9 pro; 1 a 7 chtěli výjimku pro
rozhodčího a správce s důvodem).

Rozhodlo měření 9-rizik proti kódu:

- dnes krok projde každému včetně pořadatele jediné regaty
  (`Kalendar.cs:41–44`, `:84–88`);
- regata vypadne z průběžného pořadí i s body (`PoradiEndpoints.cs:85`,
  `:105`), veřejné výsledky regaty přitom visí dál;
- **automat ji do dne zavře znovu** (`Uzavirani.cs:85–91`) — pohár se
  přepočítá tam a zpět a zbude nepravdivý štítek „uzavřeno samo".

Co má z poháru ven, jde po rozjížďkách: „Vrátit k revizi", „Vyndat
z poháru". 5-jachting svůj návrh výjimky vzal zpět: zápis jde u odjeté regaty
stejně jako u vypsané (`Zapis.cs:53`).

### 4. Řádek přihlášky je karta s jedním krokem

Na 375 px shora dolů:

1. `CZE 434` · **FAR STAR III** tučně, vpravo stav prezence slovem;
2. kormidelník · typ lodi;
3. **jen co chybí**, slovy („nezaplaceno · bez souhlasu"); nechybí-li nic,
   stojí tam „v pořádku" — ticho není stav;
4. „Potvrdit prezenci", 44 px přes šířku, **jen u nepotvrzené lodi**.

Řádky 1–3 jsou `summary` Podrobností; uvnitř kód k připojení, zrušení
prezence, změny stavu, posádka. Odstavec „Bez souhlasu: 16 z 16" se jmény
pryč, nad seznamem jedna věta s počty. **Shoda 1, 3, 5, 7; bod 3 hlasování
4 : 0.** Stav slovem, ne znakem: červená a zelená stavu mají ve světlém mezi
sebou jas 1,16 : 1 (2).

Dvě věci k tomu:

- **Souhlas s pravidly se do řádku nestaví, dokud ho u zapsané lodi nejde
  zaznamenat** — dnes jde jen při zápisu nové lodi
  (`prihlasky/[zavod]/akce.ts:44–46`). Jinak se šestnáct upozornění, se
  kterými nejde nic dělat, jen přestěhuje z hlavičky do řádků (3, 7).

  > **Filip, 27. 11. 2026:** souhlas podmínkou je, ale **stačí napsat, že
  > účastí s pravidly závodník souhlasí.** Sedí to na rozhodnutí z 28. 10.
  > („souhlas je doklad, ne branka", `PLAN.md:9803`). Do řádku přihlášky tedy
  > souhlas **nejde vůbec**, úkon „Zaznamenat souhlas" nevzniká a prezenci
  > nic neblokuje. Kam věta patří a co s výčtem „Bez souhlasu: N z M", je
  > v oddílu *Co čeká na Filipa*, bod 4.
- **„Zrušit prezenci" se lodi s výsledky nenabízí.** Změřeno (9, 3, 5): dnes
  projde (`Prihlasky.cs:114–117`), body nemění (`Bodovani.cs:44–45`), ale loď
  spadne z veřejné listiny mezi nepotvrzené a příští uložení zápisu ji vrátí.

### 5. Zápis rozjížďky ukazuje listinu, ne ročník

Lodě regaty nahoře (dnes 16), zbytek ročníku pod `details` „Lodě mimo
listinu (21)" v témže formuláři — stejně, jako to už dělá cíl; data příznak
`naRegate` nesou. Obrazovka klesne ze 4,1 na asi 2,5 obrazovky (1).
**Shoda 1, 5, 9.**

Důvod, proč zápis nabízel celý ročník, už neplatí (`ZapisSprava.cs:10–12`:
účast tehdy přinášel jen import). A riziko je skutečné: výsledek zapsaný
lodi mimo listinu jí založí a potvrdí účast (`:341–351`) a **vymazáním
výsledku se to nevrátí** (`:373–374`) — třídě zůstane o bod vyšší každý kód.
Věta v rozbalovači to musí říct celé (9, výhrada).

### 6. Druhé klepnutí má jedno pravidlo

> Druhé klepnutí dostane úkon, jehož omyl **(1)** nejde vrátit jedním
> klepnutím na téže obrazovce, nebo **(2)** na téže obrazovce není vidět —
> ubírá něco veřejnosti nebo přepočítá pohár.

Druhým klepnutím je rozbalovač s **větou následku** (ne `title` — ten se na
dotyku neukáže); třetí nikde. Tlačítko nese předmět: „Opravdu skrýt ročník
2026", ne holé „Opravdu". Nevratný úkon nikdy plnou výplní; obrysově
v `--stav-zruseny` (2). **Shoda 1, 3, 7, 9** na jádru; seznam jsem složil
z jejich čtyř.

| Dostane | Nedostane |
|---|---|
| Smazat přihlášku (u stavu *K doplnění* se nenabízí vůbec) | Potvrdit prezenci |
| Odebrat a Nahradit fotku papíru | Zrušit prezenci |
| Odebrat roli, Odebrat vazbu k lodi | Vystavit kód |
| Zrušit regatu | dojezd, přesun pořadí |
| Smazat článek, dokud nemá oddíl smazaných | Zveřejnit a ostatní kroky vpřed |
| Skrýt ročník | Skrýt na webu u neodjeté regaty |
| Skrýt na webu u odjeté regaty a u rozjížďky, která je venku | „Skryté" u článku |
| Vyndat z poháru | |

Už ho mají: zrušení rozjížďky, klíč trackeru, smazání trati, verze směrnice.

**„Pustit výsledky ven" zůstává, kde je — hlasování 3 : 1** (1, 3, 7 proti
dalšímu klepnutí; 9 pro). Ověřil jsem, že úkon už pod „Další úkony" leží
(`vysledky/[zavod]/page.tsx:593–665`), takže druhé klepnutí fakticky má.
Mění se jméno: **„Pustit ven a oznámit do telefonů"** — je to jediný úkon
správy, jehož následek opouští web.

### 7. Role se odebírá rozbalovačem — moderátorské rozhodnutí, ne shoda

**Hlasování 2 : 2** (1 a 9 pro rozbalovač „Opravdu odebrat <role> —
<jméno>"; 3 a 7 pro štítek na jedno klepnutí s „Vrátit roli" v hlášce).
7 a 9 si mezi koly vyměnili strany.

Beru **rozbalovač a k němu „Vrátit roli" v hlášce**. Rozhoduje shoda z bodu
14: pilulka je jen pro štítek, na který se neklepe — a štítek role je
pilulka, na kterou se klepe, s cílem 35 px a mezerou 6 px od sousední role
(`globals.css:6297`). Odebrání navíc nenechává stopu
(`OpravneniSprava.cs:243–261`), takže omyl nikdo nedohledá.

**Mění to bod 15 konzilia z 12. 11.** (štítek role jako ovládací prvek).
Ten bod stál na vadě, která podle poznámky v tamním závěru neexistovala.

### 8. „Stáhnout" znamená jen uložit soubor

**Skrýt na webu** (vratné) · **Sejmout z vývěsky** (zpráva zmizí, záznam
zůstane) · **Smazat soubor** (nevratné). „Schovat ročník" → „Skrýt ročník".
Směrnice dělá obojí: „Sejmout z vývěsky a smazat soubor". **Shoda 5, 7, 9**;
„sejmout" je slovo vývěsky (5: „vyvěšeno dne, sejmuto dne"). Jazykový obor
u stolu neseděl.

## Co se mění — veřejná část

### 9. Úvod má jednu skladbu

Pro 375 × 812, návštěvník:

| # | Co | Jak | Výška |
|---|---|---|---|
| 1 | hlavička | jedna řada | 67 |
| 2 | fotka | na ní **jen stavová věta**, 19,2 px / 700, bílá, nejvýš dva řádky, celá odkazem | 200 |
| 3 | věta pro cizího | 16 px, dva řádky, na čistém pozadí | ~60 |
| 4 | dvě tlačítka | 44 px, plné jen jedno | 60 |
| 5 | pořadí | tři třídy, **stojí** | ~200 |
| 6 | kalendář | popisek a první karta | ~95 |

- **Stavová věta na fotce: hlasování 6 : 0.** Má tři stavy sezóny: „Další:
  Jarní vítr, 15. května" · „Dnes: Radavský pohár, start 10:00" · „Ročník
  2026 vyhráli SEA MOUSE III, PEZI a LUNA" (vítěz jen po třídách — celkové
  pořadí seriál nemá, 5).
- **Velikost 19,2 px je moje rozhodnutí:** 22,4 se nevejde na řádek (338
  v 335 px, změřil 2) a 20 px není na stupnici.
- **Fotka je obraz, ne podklad** (10): vrstva vysoká jen jako pás, závoj jen
  dole pod větou — z fotky je pak vidět 74 % šířky místo dnešních 21 %.
  Poloha výřezu zvlášť pro každý snímek; tentýž výřez slouží `og:image`.
  Monitor unese pás 320 px, je-li nejbližší regata první kartou (1, 3).
- **Tlačítka se jmenují podle cíle a fáze: hlasování 4 : 2** (2, 3, 5, 10
  pro; 7 a 8 pro „Chci závodit" · „Výsledky"). Před regatou „Přihlásit loď"
  · „Vypsání", v den regaty „Výsledky" · „Vypsání", po sezóně „Konečné
  pořadí" · „Kalendář 2027". „Přihlásit loď" jen s otevřenými přihláškami
  (5); tlačítko bez cíle se nevykreslí (3).
- **Pořadí bloků 5 a 6 je moje rozhodnutí** — 3 a 10 chtěli kartu nejbližší
  regaty před pořadím; beru součet, který 2-design změřil (674 px z 688).
- **Vypadne:** podtitul verzálkami, „Vedou…" a „Odjeto N z M" z hrdiny,
  jedoucí řádky pořadí, novinky. Znění věty pro cizího podle 5: „duben až
  září", počty z dat, „přihlásit se může loď, která splní vypsání".

### 10. Pevných zůstane 67 px, v den regaty 124

- **Hlavička návštěvníka na jeden řádek**, „Přihlásit" i přepínač vzhledu
  v nabídce. Shoda 1, 7, 8, 10.
- **Pruh počasí lepí jen v den regaty** — shoda. **Výstraha mimo den regaty
  ho nelepí: hlasování 4 : 0**; 27. 11. svítí „sněhové jevy" a pruh by lepil
  celou zimu.
- **V den regaty lepí na všech veřejných stránkách — moderátorské
  rozhodnutí, hlasování 2 : 2** (7 a 10 pro všude; 1 a 8 jen pro úvod
  a veřejnou regatu; 1 a 7 si vyměnili strany). Beru „všude": je to jedno
  pravidlo místo dvou a pruh, který během dne mizí a vrací se podle stránky,
  vypadá jako chyba. Cena je změřená (1): nápověda má s pruhem 18,7 tahu
  místo 15,8 — osm dní v roce.
- **Partneři podle toho, co je jim slíbeno** (viz otázky níž). Repozitář
  zná slib jen jako „veřejnost je vidí dál" (`SCENARE-OVLADANI.md:702–706`),
  takže výchozí je: na telefonu nepřipínat, na konci úvodu stojící blok osmi
  log se jmény. Dlaždice partnerů v tmavém vzhledu `#e8e6e1` místo bílé.

### 11. Na obrazovce se hýbe nejvýš jedna věc

Na úvodu dnes běží **šest nekonečných animací naráz** (fotka, tři pásy
pořadí, počasí, partneři) a na dotyku nejdou zastavit — pauza je jen na
`:hover` (7; WCAG 2.2.2). Hýbe se fotka; pořadí, počasí i partneři stojí.
Nikdo nenamítl.

### 12. Tabule na malé obrazovce je rozcestník s vývěskou

- **Práh:** `(max-width: 999px), (max-height: 561px)`, tedy písmo tabule pod
  10 px. 2 a 3 k němu došli nezávisle; kryje i telefon naležato. Moje
  rozhodnutí, bez výhrad.
- **Pod prahem** adresa tabule vykreslí rozcestník: **„Vydáno k regatě"
  jako seznam** (data tabule čte už dnes, `tabule/page.tsx:41`) a odkazy
  Výsledky a Startovní listina. **Hlasování 3 : 1** (2, 3, 5; 7 chtěl větu
  vést na Výsledky).
- Věta při běžící rozjížďce pod prahem vede na rozcestník a **neříká „na
  tabuli"**. A ukáže se jen v den regaty — `jedeSeDnes` už existuje
  (`upozorneni.tsx:76`), dnes věta visí jen na stavu rozjížďky a na
  ukázkových datech tvrdí v listopadu, že se jede.

### 13. Kód ve výsledcích stojí pod číslem

Číslo nahoře, **kód pod ním týmž písmem 14,4 px**; DNC tlumeně, kódy, které
jsou rozhodnutí (DSQ, DNF, OCS, RDG), v barvě textu. **Škrt jen závorkou
kolem čísla, přeškrtnutí pryč — hlasování 2 : 0.**

Rozhodlo měření 2-designu: kód vedle čísla přidá tabulce 135 px, pod číslem
17 px. Tabulka pořadí se na telefon nevejde dnes ani potom (664 v 333 px).
5-jachting potvrdil, že „(2)" nad „DNC" čte jako listinu. Věty „přeškrtnuté
číslo" pod pořadím, pod výsledky a v pravidlech se musí přepsat.

## Co se mění — vzhled

### 14. Modrá znamená „dá se klepnout"

`--voda` jen pro odkazy a tlačítka; **hotový stav** (odjeto, potvrzeno,
přijato) v barvě textu s plným okrajem. Barva znaku `#0c4a8c` na tlačítko
nejde — **rozhodlo měření** (2 i 10 shodně): v tmavém vzhledu má 1,87–2,03.
`--znacka` jen na to, na co se neklepe: linka úvodu místo osiřelé červené
a `h1` veřejných stránek. Jachting pro modrou u „odjeto" žádnou konvenci
nemá (5).

### 15. Tokeny: pět velikostí písma, tři poloměry, jedna pilulka

- **Písmo 12,8 · 14,4 · 16 · 19,2 · 28 px a nic mezi tím** — moderátorské
  rozhodnutí, 2 a 10 si vyměnili návrhy; bez výhrad. Dnes je mimo tabuli 34
  různých velikostí. Popisek a metadata 12,8; údaj, podle kterého se
  rozhoduje, nejmíň 14,4 v barvě textu; u vody (cíl, zápis) nejmíň 16.
  Těch 16 je výpočet zorného úhlu, ne měření (1) — potvrdí zkouška venku.
- **Poloměry 4 · 10 · 999 px.** Pilulka (999) **jen pro štítek, na který se
  neklepe**; úkon je obrysové tlačítko r 10 a plné je na obrazovce jedno.
- **Nadpis okna na dva řádky:** kontext drobně a tlumeně, agenda 19,2 / 700
  v barvě textu, barva úkonu na levé hraně. Ruší vadu A1 (nadpis 396 px
  v 335) i kontrast pod 4,5 u 8 z 12 nadpisů.

Shoda 2 a 10.

## Jméno — doporučení, rozhodnutí je Filipovo a Milošovo

**Jedno jméno všude: shoda všech.** Které, hlasovalo všech osm:
**„Orlický pohár" 6 : 2** (1, 2, 3, 7, 9, 10 proti 5 a 8).

- **Pro „Orlický pohár":** nese ho adresa, titulek, appka a vypsání 2026
  složené aplikací — nosiče, které se nedají vzít zpět.
- **Pro „Orlickou sérii"** (5, 8): tak se jmenují tři dokumenty rozhodčího
  (`PLAN.md:6161`, `:6300`, `:6428`); tři z osmi regat mají „pohár" v názvu,
  takže „Orlický pohár" se v kalendáři čte jako devátá regata; a se znakem
  „Orlik Yacht Series" je to totéž jméno ve dvou jazycích.

Ať vyhraje kterékoliv: nápis u znaku plnou výplní, ne šrafou (2), a **totéž
jméno musí nést i papíry rozhodčího** — jedno jméno na webu a druhé na
termínové listině je horší než dnešek, protože vypadá jako rozhodnuté (8).

> **Filip, 27. 11. 2026: jméno zatím zůstává, jak je** — Miloš tomu říká
> oběma názvy, doladí se to. Nic se tedy nepřejmenovává a nápis u znaku se
> nekreslí znovu. Podmínka 6 z pořadí stavby tím zůstává otevřená: co nese
> jméno natrvalo ven (`og:site_name`, věta pro cizího), počká, nebo vezme
> to, co dnes stojí v titulku.

## Opravy, o kterých se nikdo nepřel

Vady A1–A3 a cíle pod 44 px z auditu se opraví tak jako tak (rámec 8).
K nim, bez námitky kteréhokoliv oboru:

- **Úvod a čísla:** zrušená regata se nepočítá do „z osmi" (3, 5, 7) ·
  úvod zná stav „po sezóně".
- **Přihlášení a chyby:** vypršelé sezení vrací tam, kde člověk byl — 35
  odkazů a tři přesměrování bez `kam`, cíl při 401 marně opakuje (3) ·
  jedna podoba odmítnutí a chyby (`error.tsx` říká „Výsledky se nedaří
  načíst" pro cokoliv) · formulář po odmítnutí vrátí vyplněné hodnoty
  a skočí na místo (kalendář, veřejná přihláška; 3, 7).
- **Sliby:** veřejná přihláška se pořadateli ukáže v „Co teď" (dnes slibuje
  „pořadatel ji uvidí" a nic mu ji neukáže) · „Co teď" si neprotiřečí · nad
  cizí regatou věta „Tady jen čteš".
- **Kontrast:** odkaz v textu podtržený (dnes 1,03 : 1 proti okolí) ·
  hranice pole 3 : 1, nový token · `.tlacitko` s písmem `--papir` (dnes
  2,35 v tmavém) · slovo stupně výstrahy v barvě textu · `button` dědí písmo.
- **Navenek:** `noindex` ukázkového ročníku **a teprve potom** `openGraph` ·
  náhled sdílených výsledků nese „předběžné / konečné" · kontakt na seriál
  a tři odstavce „O seriálu" · stránka appky nabízí, místo aby se omlouvala
  · převzatá novinka bez zástupné plochy 159 px a o stupeň tišší.
- **Jachting:** jedna tabulka kódů a s ní tři věcné chyby pravidel ročníku
  (DNC do poháru bez „+ 1", RDG určuje komise, ZFP ven) · „předběžné /
  konečné" nad výsledky · číslo plachty nebo poznávací znak na listině ·
  veřejné vypsání jen vyplněné oddíly.
- **Správa:** „Co je vidět" nad „Závodní den" · „Nová regata" a úprava
  termínu mají tři pole, pravidla regaty vlastní rozbalení (7) · položka
  nabídky nemizí na stránce, na které stojíš · posádka v Mých lodích má
  odkaz na loď · oddíl „Smazané" u článků.
- **Dlouhé stránky:** osobní údaje na telefonu jako seznam, ne tabulka
  1416 px · nápověda s odkazy podle role.
- **Okem** (10): rozsypaný sloupec Novinky na 1280 px (`boky.tsx`) ·
  uříznutý štítek „potvrzená" · vodoznak jen od 1180 px.

## V jakém pořadí — podmínky oborů

> **Stav stavby k 27. 11. 2026.** Krok 1 je hotový: `DEN_REGATY=1
> python3 tools/fake-api.py` přidá *Zkušební regatu* s dnešním datem (tři
> lodě čekají na prezenci, druhá rozjížďka je nepodepsaná, třetí se jede).
> Krok 2 je hotový **zčásti**: tokeny písma a poloměrů jsou v `globals.css`,
> 175 velikostí písma a 118 poloměrů je na ně převedených a
> `tools/kontrola-tokenu.py` hlídá stupnici i páry s barvou zapsanou
> natvrdo. **Zbývá:** 56 velikostí písma, které se převodem pohnou o víc
> než pixel (jdou po obrazovkách), a pravidlo „stav nikdy modrý".
>
> Krok 3 je hotový **na serveru**: `Kalendar.ProcNejde` odmítne Odjetá →
> Vypsaná, dokud se z regaty počítá do poháru aspoň jedna rozjížďka
> (`KalendarSprava.VPoharuAsync` — tatáž podmínka jako dotaz na pořadí).
> Krok se pak nenabízí a kalendář místo něj nese sbalené „Vrátit mezi
> vypsané nejde" s větou ze serveru (`procNejdeZpet`). **Automat** si po
> vrácení měří dva dny znovu, od vrácení (`Zavod.VracenoMeziVypsaneV`) —
> ne „už nikdy sama", protože vrácená a zapomenutá regata by se do poháru
> tiše nepočítala.
>
> **Obrazovka kroku 3 je hotová 28. 11. 2026** (body 1 a 2). Karta
> kalendáře nese stav, krok vpřed, „Otevřít regatu →" a úpravu termínu;
> odkazy na agendy a kroky zpět z ní odešly. Oddíl „Stav regaty: odjeto ·
> na webu" (`web/app/sprava/stav-regaty.tsx`) stojí v patě šesti agend
> okna i na stránce zrušené regaty: krok zpět, zrušení a skrytí na webu,
> každé s větou následku a tlačítkem se jménem regaty; po zápisu se vrací
> na tutéž agendu. Tři věci nad rámec závěru, **rozhodl stavitel, ne
> konzilium**: (1) oddíl nese i krok vpřed a „Zveřejnit" — kdo si přečte
> „vypsáno · nezveřejněno", čeká, že to půjde změnit tamtéž; (2) komunitní
> akce okno nemá, takže tentýž oddíl má na kartě v kalendáři; (3) „Stáhnout
> z webu" se u regaty jmenuje „Skrýt … na webu" (bod 8). **Nezměněno:**
> krok vpřed na kartě má dál 32 px — obecné pravidlo 44 px je krok 4
> a má přijít naráz.
>
> **Krok 4 je hotový 3. 12. 2026.** Obecné pravidlo 44 px stojí
> v `globals.css` v bloku `@media (pointer: coarse)` — na dotyku, ne
> všude, protože správa na monitoru má zůstat hustá; konzilium to
> nerozlišovalo, **rozhodl stavitel**. Hlídá ho `tools/dotyk-webu/`,
> v CI vlastní úloha, na kterou čeká nasazení: Playwright otevře
> 24 stránek správy jako telefon a změří vykreslené terče, ne CSS.
> Před pravidlem jich bylo pod mezí 181 (sabotáž obecného pravidla), teď
> nula. Druhé klepnutí (`app/sprava/druhe-klepnuti.tsx`) dostaly
> z tabulky bodu 6: náhrada a odebrání fotky papíru, odebrání vazby
> k lodi (správa i Moje lodě), skrytí ročníku. Vyndat z poháru
> a skrýt rozjížďku na webu za rozbalovačem „Další úkony" už byly,
> přibyla jim viditelná věta následku a jména podle bodů 6 a 8
> („Pustit ven a oznámit do telefonů"). Smazání přihlášky a zrušení
> regaty to měly z dřívějška. **Nezměněno:** odebrání role čeká na
> rozhodnutí k bodu 7; „Smazat článek" v aplikaci není, takže není co
> potvrzovat.
>
> **Krok 5 je hotový 5. 12. 2026** (bod 5). Zápis rozjížďky ukazuje
> nahoře lodě z listiny regaty (`naRegate`), zbytek ročníku stojí
> v témže formuláři pod „Lodě mimo listinu (N)" i s větou o tom, že
> zapsaný výsledek loď přihlásí a smazání to nevrátí. Rozbalovač je
> otevřený, když v něm už něco je. Nemá-li listinu nikdo, zůstává celý
> ročník jako dřív — stejně jako na cíli. Změřeno na telefonu v mocku:
> Jarní vítr, 1. rozjížďka 11 + 26 lodí, stránka 2,2 obrazovky.
> Ověřeno uložením: kód zapsaný lodi v zavřeném rozbalovači se uložil
> a loď přešla na listinu.
>
> **Krok 6 čeká na jméno** (Filip a Miloš). **Krok 7 je změřený
> 5. 12. 2026:** `tools/dotyk-webu/kontrast-fotky.mjs` vykreslí úvod
> s každou ze tří fotek, v obou vzhledech, na telefonu i monitoru,
> schová písmo a měří nejsvětlejší pixel pod každým řádkem. Před
> opravou bylo pod 4,5:1 24 ze 48 měření, nejhůř nadtitulek nad plachtou
> druhé fotky 1,41:1 — přechod ve vrstvě fotky byl u horního řádku tmavý
> jen asi z třetiny. Teď má text vlastní závoj (`.hero-text`,
> `--zavoj-textu` 0,7): nejhorší 6,38:1. **50 % nestačí** — dvě měření
> zůstala pod mezí, proto 70. Sabotáž: bez závoje znovu 24 ze 48.
> V CI běží v úloze `dotyk-webu`. **Vzhled neposouzen** — jestli fotka
> nad pásem nezanikla, musí říct Filip.
>
> **Krok 2 je dokončený 6. 12. 2026.** Zbylých 47 velikostí v `rem` je na
> stupnici (popisky 10,9–11,5 → 12,8 px, ikonová tlačítka a kód u lodi →
> 19,2, velká čísla počasí a nákladů → 28); dluh v `kontrola-tokenu.py`
> klesl z 56 na 9 — zbylých sedm v `em` drží poměr k textu kolem, dvě
> v px jsou souřadnice SVG. **Stav nikdy modrý:** 14 stavových štítků
> (odjeto, přijato, potvrzeno, publikováno, uznáno, čeká…) je v barvě
> textu s plným okrajem; modrá v grafech vody a u startovní čáry zůstává,
> tam znamená vodu. Na telefonu žádná ze 12 stránek nepřetéká. **Vzhled
> neposouzen** — popisky na panelech počasí jsou o 1–2 px větší.
>
> **Nesporné opravy, 6. 12. 2026** (stav zjištěn v kódu, ne z paměti):
> hotové A1 (nadpis okna se zalomí, dřív 396 px v 331), zrušená regata
> mimo „z osmi", úvod po sezóně, „Co teď" bez „Teď nic nečeká" pod jiným
> úkolem, „Co je vidět" nad „Závodní den", posádka má v Mých lodích odkaz
> na loď, vypsání jen s vyplněnými oddíly, cíl při vypršeném přihlášení
> neopakuje a nabídne přihlášení s návratem, slovo stupně výstrahy v barvě
> textu (žlutá měla 1,92 : 1), `button` dědí písmo. Hotové už dřív:
> přihlášky v „Co teď", `.tlacitko` s `--papir`, „předběžné / konečné",
> cíle 44 px, automat a krok zpět.
> **Nepostaveno, protože to přepisuje Filipovo výslovné rozhodnutí:**
> položka menu mizí na vlastní stránce (Filip 22. 9.) a vodoznak na
> úzkém okně jako proužek (Filip 12. 11.).
> **Čeká na obsah nebo rozhodnutí:** `openGraph` a náhled výsledků
> (jméno), kontakt a „O seriálu" (text), `noindex` (bod 7).
> **Další várka 7. 12.:** hranice pole tokenem `--hranice-pole` (3,25 : 1
> ve světlém, 3,42 : 1 v tmavém; dřív `--linka` 1,3 : 1), holé odkazy
> v odstavci podtržené, opravy v cíli 44 px s mezerou 8 px a *✕* za
> klepnutím na jméno lodi, znak na dlaždici 16 px, tabulka kódů v pravidlech
> ročníku se sloupci *v rozjížďce* a *do poháru* (DNC do poháru bez „+ 1",
> RDG určuje komise, ZFP pryč, přibyly DNF, DNS, OCS, RET, DNE) a převzatý
> titulek na úvodu o stupeň tišší. **Nepostaveno:** převzatá novinka bez
> fotky dál ukazuje vodoznak loga — ten si Filip výslovně vyžádal
> (29. 10. 2026, `nahled-prevzateho.tsx`), konzilium ho chce pryč; čeká na
> jeho slovo.
> **Várka 8. 12.:** číslo plachty na veřejné startovní listině (sloupec
> *Plachta*, `UcastDto.CisloPlachty` aditivně; poznávací znak dál jen
> uvnitř), oddíl „Smazané (n)" pod výpisem článků s „Vrátit jako koncept"
> — API smazané vydává se stavem, a tím zmizela i chyba 500 po přepnutí
> článku na smazaný (`RadekAsync` hledal řádek, který výpis vynechal),
> a věta „Tady jen čteš" nad výsledky regaty pro toho, kdo na ní nemá
> roli ani jediný úkon.
> **Várka 9. 12.:** přihláška z účtu po odmítnutí vrátí kormidelníka,
> posádku a poznámku (httpOnly cookie na 10 minut, ne adresa) a skočí na
> formulář té lodi i s hláškou; osobní údaje jako seznam místo dvou
> tabulek; výsledky regaty a průběžné pořadí odkazují na tabulku kódů
> v pravidlech ročníku (`#kody`).
> **Várka 9.–10. 12.:** texty správy zkrácené (hlášky „nemáš přístup"
> jednou větou s odkazem Kdo co smí); kód pod číslem týmž písmem a škrt
> závorkou (A3, bod 13); kalendář po chybě vrátí formulář vyplněný a otevře
> ho u té regaty; jedna podoba chyby — hlášky bez slova API, `error.tsx`
> „Stránka se teď nedaří načíst", 404 vede do historie a na rozcestník
> správy, okno regaty odmítne místo 404; přihlášení ze správy a Mého účtu
> nese `?kam=` (`lib/prihlaseni-zpet.ts`); nová regata a úprava termínu mají
> na očích název, termín a pořadatele, zbytek v rozbalení; tabule pod prahem
> je rozcestník s vývěskou — práh jen pro telefon (759 × 459), ne
> 999 × 561: televize 960 × 540 by jinak přišla o tabuli (pravidlo 8) — a věta „Právě se jede" visí jen v den regaty
> (A2, bod 12). Nápověda podle role je rozcestník po rolích nahoře, který
> už stál; stránka appky nabízí od várky 8. 12.
> **Zbývá:** `kam` v Mých lodích a na `/prihlaseni` (oblast koordinace
> posádek). Výřez fotek a dvě vady okem chtějí Filipův pohled.
> **Cíl, 10. 12. — rozhodl Filip nad srovnáním appky a webu:** stojící
> dlaždice (1-ergonomie, bod 3) **zamítnuta**. Mizející dlaždice se v praxi
> osvědčila: je vidět, kdo je ještě na trati, a překlep spraví „Vrátit"
> nebo řádek dojetých. Místo toho zbylé lodě na nové místo doklouzají
> (200 ms) a klepnutí potvrdí lehká vibrace, v appce i na webu. Schválené
> a postavené: pruh posledního dojezdu má místo od začátku, takže mřížka
> při prvním dojezdu neposkočí (dřív o 85 pt). Na webu stojí nahoře jako
> v appce. Web má tři sloupce a třídu barevným okrajem. Tři tečky v appce
> nepřekrývají „Vrátit". Poznávací znak je i na dlaždici v appce. Odkaz na
> přihlášení vrací na cíl. „Do ročníku" a opakování při 401 opravily
> dřívější várky (`cfcd3e41`, 6. 12.).
>
> **Upřesněno týž den (Filip):** doklouznutí naráz „nic nepopisuje". Dojetá
> loď **odletí do pruhu posledního dojezdu** a zbylé dlaždice se posunou
> **vlnou, jedna po druhé** od místa klepnutí. Celé to doběhne dřív, než
> palec přejede na další dlaždici: let 280 ms, posun 160 ms, vlna nejvýš
> 150 ms, tedy ~0,3 s. Druhé klepnutí během animace projde. Měří se okem,
> ne na milisekundy, protože cíl se v poháru taky měří okem, ne
> fotobuňkou. Stejnou vlnu má i pruh trestů v appce (`0c4803b3`).
>
> **A ještě týž večer, po hraní v simulátoru (Filip):** mřížka se po
> klepnutí **nepřeskládá vůbec**. Rozhodčí kouká na čáru a dlaždice hledá
> po paměti; tři lodě v těsném závěsu naklepe za zlomek vteřiny. Dojetá
> loď nechá na místě **čárkovaný obrys** (jako vykonaný trest), její
> dlaždice odletí **dolů na první řádek seznamu dojetých** a mřížka se
> přeskládá vlnou až po **pěti vteřinách klidu** (každé klepnutí je počítá
> znovu). Seznam jde **od posledního dojezdu**, aby bylo vidět, jak lodě
> přibývají; šipky míří, kam se řádka pohne. Nahoře zůstává jen řádek
> s „Vrátit". Appka i web stejně.
>
> **Srovnání startu a cíle, všechny body schválené (Filip, 10. 12. 2026:
> *„udělej všechny body"*):**
>
> 1. **OCS ztlumené do startu** — předčasný start vzniká až startovním
>    znamením (ZPJ 29.1); dlaždice svítí od `odstartovano`, nic se
>    nepřesouvá.
> 2. **Popisky fází 12 b.**, běžící fáze tučně, ostatní tlumeně.
> 3. **Čas startu se vteřinami**, když nepadne na celou minutu
>    (`casStartuPresne`); hlas čte dál `casStartu`.
> 5. **Dlaždice cíle podle pořadí poháru** napříč třídami: první ze všech
>    tříd, pak druzí…, body tříd se neporovnávají. Kdo v poháru není, na
>    konec abecedně. Pořadí jde se zápisem, mřížka nepřeskočí.
> 6. **Tracker předřadí loď u cíle** se štítkem „blíží se". Server
>    (`CilZTrasovani.Blizi`) bere čerstvou polohu (do 2 min) na straně
>    příjezdu, do 300 m od čáry, blíž než před půl minutou, a nejdřív
>    5 min po startu. Mřížka se mění po jedné lodi (0,4 s), ne do vteřiny
>    po klepnutí a ne, dokud stojí obrysy. Ukázka v appce polohy nemá,
>    takže tam předřazení neuvidíš; mock webu ho střídá po 20 s.

1. **Mock dostane regatu ve stavu „den regaty"** — nepotvrzenou loď,
   otevřenou rozjížďku, cíl v běhu. Bez ní se řádek přihlášky a cíl staví
   naslepo (1).
2. **Tokeny před obrazovkami** (2, 10): stupnice, poloměry a pravidlo modré
   do `globals.css` a `tools/kontrola-tokenu.py` hlídá páry písmo–podklad
   v obou vzhledech. Jinak každá oprava přidá další hodnotu.
3. **Server před obrazovkou** (3, 9): nejdřív pravidlo z bodu 3, pak
   přestavba kalendáře.
4. **Druhé klepnutí v téže změně jako obecné pravidlo 44 px** (9), a celé
   naráz (7). Opačné pořadí udělá z mazacích tlačítek nejsnáz trefitelné
   cíle. Pravidlo 44 px dostane kontrolu v CI jako appka (1).
5. **Zápis rozjížďky se zvětšuje až po bodu 5** (5) — jinak naroste 21
   řádků, které tam být nemají.
6. **Jméno před `openGraph`, nápisem a větou pro cizího** (8, 10).
7. **Text na fotce má změřený kontrast v obou vzhledech** dřív, než se
   úvod sloučí (2): závoj pod větou aspoň 50 % černé.
8. **„Přihlásit loď" na úvodu až poté, co se přihláška ukáže pořadateli**
   (8).

## Mimo revizi — do plánu

Chtějí nový model nebo API, proto jsem je z kol vyřadil: záznam „kdo to
udělal" u stavu a publikace regaty, ročníku a oprávnění · verze fotek
papíru místo přepisu (držet do vyhlášení ročníku, 5) · mazání přihlášky
v jedné transakci · zpráva do telefonů „výsledky staženy k opravě" ·
rozprava v modelu a na stránce regaty · náhradní termín regaty a automat,
který ji zavírá.

## Co čeká na Filipa

1. ~~Které jméno platí?~~ **Zodpovězeno 27. 11.:** zatím zůstává, jak je;
   doladí se s Milošem.
2. ~~Co je slíbeno partnerům?~~ **Zodpovězeno 27. 11.:** zatím nic, pás je
   návrh. Platí tedy výchozí z bodu 10: na telefonu se nepřipíná a na konci
   úvodu stojí blok log.
3. ~~Bod 7 přepisuje bod 15 z konzilia 12. 11.~~ **Zodpovězeno 5. 12.:**
   varianta a — klepnutí na štítek rozbalí potvrzení s větou „Opravdu odebrat
   roli <role> – <jméno>?", odebere až druhé klepnutí, po odebrání „Vrátit
   roli". Stejně jako ostatní nevratné úkony (`druhe-klepnuti.tsx`).
   Postaveno 5. 12. na obou obrazovkách oprávnění.
4. ~~Je souhlas s pravidly podmínkou startu?~~ **Zodpovězeno 27. 11. a 5. 12.:**
   ano, větou „účastí závodník souhlasí", ne brankou. Věta stojí ve vypsání
   regaty a u veřejné přihlášky; výčet „Bez souhlasu: N z M" na přihláškách
   **zmizí celý**. Postaveno 5. 12.: věta je bod J1.2(12) vypsání
   (`Vypsani.UcastiSouhlasi`), výčet je pryč. Zaškrtávátko v přihlášce
   na regatu (od 5. 12. jen z účtu kapitána) Filip 6. 12. zrušil taky („Zrušit i zaškrtávátko"). Jeho znění
   (`Souhlas.ZneniV3`) ale nese i zaznamenávání polohy a potvrzení VMP,
   technického průkazu a pojištění, které věta o pravidlech nepokrývá —
   proto text nezmizel: stojí celý nad tlačítkem jako „Odesláním přihlášky
   kapitán prohlašuje:" a souhlas dává odeslání (skryté pole). API, verze
   znění i záznam času se nezměnily; `tools/kontrola-souhlasu.py` hlídá
   prohlášení místo zaškrtávátka a chybějící pole hlásí jako „není co
   měřit".
5. ~~Pouštějí se výsledky ven nepodepsané?~~ **Zodpovězeno 5. 12.:** ano —
   štítek „předběžné / konečné" je první v řadě oprav.
6. ~~Mají všechny lodě číslo na plachtě?~~ **Zodpovězeno 5. 12.:** ne, proto
   listina nese řádek s popisem a fotku. Hotové, nic se nestaví.
7. **Kdy jde web ven s ostrými daty a pod jakou adresou?** (8) Filip 5. 12.:
   „zatím nevím". Dokud web nikdo nešíří, `noindex` na ukázkovém ročníku
   nespěchá; jakmile ano, je to první krok.
8. ~~Za jak dlouho umíš ze zálohy vrátit jednu smazanou přihlášku?~~
   **Zjištěno 5. 12. (platform `docs/PROVOZ.md`, `runbooks/RESTORE.md`):**
   záloha jednou za noc, drží se 90 dní; jedna přihláška se vrací ručně
   obnovou do dočasného Postgresu a přenesením řádku (čtvrt hodiny, neměřeno).
   Co vznikne a smaže se týž den, se nevrátí — druhé klepnutí u mazání proto
   zůstává.
9. ~~Zapisuje proxy adresy i s dotazem do logu?~~ **Zjištěno 5. 12.:** ano,
   Traefik `accessLog: {}` (platform `stack/traefik/traefik.yml:88`) píše cestu
   i s dotazem. Připojovací kód jde v adrese (`web/app/pripojeni/page.tsx:14`,
   přes `kam=` z `web/app/pripojeni/akce.ts:19`). Za 72 h v logu žádný, log
   rotuje 3 × 10 MB. ~~Dluh: kód poslat formulářem, ne v adrese.~~
   **Splaceno 6. 12.:** vystavený i rozepsaný kód jezdí v httpOnly cookie
   po dobu platnosti (`web/lib/kod-v-cookie.ts`) a QR nese kód za `#`,
   který prohlížeč serveru neposílá. Totéž by si zasloužil klíč k telefonu
   (`?klic=` v Mých lodích) — ten v revizi nebyl.
10. **Kdo kromě tebe letos správu použil a kvůli čemu ti volal?** (7)
    Přeformulováno 5. 12., čeká na odpověď.

## Co čeká na Miloše

1. **Jméno** — viz výš; jeho dokumenty říkají „Orlická série".
2. **Prezence:** u stolu před rozpravou, nebo i na molu? 5-jachting soudí
   podle zvyku klubových regat, neověřeno.

## Co se při stavbě zapomene první

- **1-ergonomie:** **cíl** — dojetá dlaždice zůstane stát na místě (Filip
  10. 12. zamítl, viz várka 10. 12.: doklouznutí a vibrace), opravy
  44 px s rozestupem 8 px, *✕* mimo řadu; a na dlaždici **poznávací znak**
  nejmíň 16 px (ne číslo plachty, jak sám navrhl v kole 2).
- **2-design:** **kontrola párů písmo–podklad v obou vzhledech** — z vad
  kontrastu byla jedna jen v tmavém a jedna jen ve světlém, nikdo je
  neviděl naráz.
- **3-ux:** **návrat po přihlášení je 35 odkazů**, ne pět bran; a tři
  nálezy bez vlastního bodu — podoba chyby, vyprázdněný kontakt po chybě
  přihlášky, posádka bez odkazu na loď.
- **5-jachting:** s tabulkou kódů **tři věcné chyby pravidel ročníku**;
  a oznámení komise musí mít na telefonu **cestu**, ne jen adresu.
- **7-psycholog:** **formulář po odmítnutí vrátí, co člověk napsal**; a kde
  obrazovka jen čte nebo nic nechce, řekne to větou — ticho si dobrovolník
  vyloží jako vlastní chybu.
- **8-pr:** **kontakt na seriál a stránka appky** — nejsou v žádném sporu,
  a proto hrozí nepostavit.
- **9-rizika:** **automat, který zavírá regaty**, přepíše každý povolený
  krok zpět — ať se pravidlo postaví jakkoliv, musí s ním počítat.
- **10-grafik:** **poloha výřezu zvlášť pro každou fotku** a čtyři vady
  viditelné jen okem.

## Zapsané nesouhlasy

- **7 a 9 k bodu 2:** chtěli vlastní stránku „Termín a stav" — patu šesti
  agend pod tlakem nikdo nenajde (7) a tentýž blok ponese i zápis u vody
  (9). Přijata pata, 3 : 2.
- **1 a 7 k bodu 3:** kdo za pohár ručí, má mít na chybné uzavření nástroj,
  jinak si najde okliku. Přijato odmítnutí všem, 3 : 2; oba svůj hlas
  podmínili tím, že vrácení nepřepíše automat.
- **3 a 7 k bodu 7:** vrácení role na místě chrání líp než otázka předem,
  protože se neodklepává. Rozhodl moderátor při rovnosti.
- **1 a 8 k bodu 10:** v den regaty se na telefonu čte vypsání a směrnice
  a pruh tam jen ubírá. Rozhodl moderátor při rovnosti.
- **9 k bodu 6:** „Pustit ven" je jediný následek, který nejde vzít zpět
  ničím. Přijato 3 : 1 bez dalšího klepnutí; úkon ale za rozbalovačem leží.
- **7 a 8 k bodu 9:** „Vypsání" je slovo zasvěcených a jméno tlačítka, které
  se třikrát do roka změní, se nedá napsat na plakát. Přijato 4 : 2.
- **7 k bodu 12:** rozcestník bez vyvěšené zprávy je klepnutí naprázdno.
  Přijato 3 : 1; rozcestník proto nese i odkazy na výsledky a listinu.
- **5 a 8 k jménu:** viz výš.

### Rozhodl Filip 11. 12. 2026 večer

- **Vodoznak loga u převzaté novinky bez fotky zůstane**, jak si ho Filip
  vyžádal 29. 10. Námitka konzilia (vypadá jako značka pod cizím obsahem)
  se tím uzavírá, ne přehlíží.
- **Ze sedmi věcí, co chtějí nový model dat, se bere jen záznam „kdo to
  udělal"** u stavů a publikací. Dnes při sporu („kdo loď vyloučil?")
  není doklad. Zbytek — verze fotek papíru, mazání přihlášky v jedné
  transakci, zpráva o stažení výsledků, rozprava v modelu, náhradní
  termín regaty — čeká.
