# Kolo 2 — kde se neshodnete

Moderátorský zápis po prvním kole. **Přečti si šest cizích posudků**
(`docs/konzilium/pujcovni-lod/*-kolo1.md`) a potom tohle.

## Co k tomu říká moderátor (autor návrhu)

- **Bod 2 návrhu („kapitán po regatě sám vyprší“) byl můj omyl, ne záměr.**
  Shodli jste se na tom všichni (1, 3, 4, 7, 9): `VazbaKLodi` konec nemá
  a *Kapitán u stolu* dává kapitánství natrvalo. Nález platí celý — v kódu
  to dnes neexistuje a musí se to postavit, nebo obejít.
- **Filip odpověděl na četnost:** *„je to asi tak 5–7 lodí, co se různě
  v poháru vyskytuje.“* Půjčovní loď tedy **není výjimka**; nález 5-jachting
  1 („možná vzácný případ“) tím padá a rámec 6 se na ni nevztahuje tak, jak
  je napsaný. Milošovi se neposílá nic.
- **Na účet půjčovny a na to, komu jde cena za seriál, Filip zatím
  neodpověděl.** Kde na tom něco visí, rozhodni podmíněně.
- **Bodování na loď je rozhodnuté** a neotvírá se.
- **Čím návrh začal:** *„ta loď jede za rok třeba 5 regat a pokaždé s jiným
  kapitánem a posádkou.“* Řešení, které nechá předchozí posádce přístup,
  nebo zavře u stolu cestu další posádce, je proti zadání.

## Co beru jako shodu (nehlasuje se, ozvi se jen při nesouhlasu)

1. U lodi se značkou **server vydá jen klíč na regatu**, stálý ne; při
   nastavení značky se stálé klíče a nevyužité pozvánky lodi odeberou
   v téže transakci (9 bod 3, 7 bod 4, 3 bod 4).
2. **Majitel (půjčovna) cestu u stolu nezavírá** — test „má odpovědného“
   ho u půjčovní lodi nepočítá (3, 7, 9).
3. **Párování e-mailem podle kormidelníka účasti u půjčovní lodi žádnou
   vazbu nezakládá** (9 bod 2).
4. **O tom, co řádek prezence nabídne, rozhoduje značka lodi**, ne volba
   u stolu; závěr posádky na regatu se nemění, jen se uplatní na řádek,
   kterého se týká (1, 3, 5, 7).
5. **Žádná barva, žádný token.** Značka je slovo; ukazuje se jen v listině
   prezence, na kartě Lodě ve správě, na veřejné stránce Lodě ročníku a ve
   druhé řádce seriálu. Tabule, cíl, start a výsledky regaty beze změny
   (2 body 4–5).
6. **Náhradní loď je jiný problém**, odkládá se jako samostatné zadání;
   tok půjčovní lodi nesmí obsahovat volbu „komu body“ (všichni).
7. **„Půjčená loď“, „pronájem“, „nájemce“, „hostující“ se na obrazovce
   nepoužívají**; slova *půjčovní loď* a *půjčovna {jméno}* (4).

## Sporné body

V posudku projdi **ty, u kterých jsi jmenovaný**: **držím / ustupuji /
jinak** a proč.

### A. Má u půjčovní lodi vůbec vzniknout kapitán?

- **9-rizika, 3-ux (bod 1), 1-ergonomie (bod 1):** ano, **kapitán na regatu**
  — `VazbaKLodi` dostane aditivně `ZavodId` a `PlatiDo` jako klíč na regatu.
  9 k tomu žádá převést ~15 ručně opsaných kontrol „majitel nebo kapitán“
  na jeden predikát platnosti.
- **7-psycholog (bod 1):** ne. Kapitánství nevzniká vůbec; kormidelník účasti
  dostane **na dobu okna regaty jediné právo** — vydávat své posádce klíče
  na regatu. Po regatě nezbude nic k odebrání.
- **1-ergonomie (bod 3):** výchozí je **QR na regatu bez účtu**, kapitán
  s účtem jen pod rozbalovačem. Ptá se 5-jachting, jestli posádka na regatě
  potřebuje něco, co smí jen kapitán.

**Kdo odpovídá:** 1, 3, 7, 9. **Přizván:** 5 — potřebuje odpovědná osoba
podle ZPJ 46 v systému něco víc než telefon s klíčem na regatu (protest,
zápis, start)? Ukažte to na konkrétním právu v kódu.

Rozhodněte jedno: **(a) kapitán na regatu jako vazba s koncem**, nebo
**(b) žádný kapitán, jen úzké právo kormidelníka v okně regaty**. Obojí
naráz znamená dvě cesty k témuž a dvojí kontrolu práv.

### B. Hlavní úkon na řádku půjčovní lodi u prezence

- **1-ergonomie (bod 3–4), 7-psycholog (bod 3):** v hlavním slotu po *Na
  místě* **QR na regatu** (dnes schovaný ve dvou rozbalovačích); *Další QR*
  jedním klepnutím.
- **3-ux (bod 2, 5):** v hlavním slotu **„Kapitán na regatu“** — QR, které
  načte appka přihlášeného člověka, nebo dnešní zakládání účtu.
- **5-jachting (bod 6):** *Kapitán na tuhle regatu* jako hlavní úkon.

**Kdo odpovídá:** 1, 3, 5, 7. Navazuje na A — rozhodne-li se (b), padá
varianta „kapitán“. Napiš **jeden úkon** a kolik klepnutí stojí posádku
o třech telefonech (dnes podle 1 devět).

### C. Co stojí v řádku seriálu pod půjčovní lodí

- **2-design (bod 1–2), 5-jachting (bod 3), 9-rizika (bod 8):** loď
  a **půjčovna** (štítek ve druhé řádce); kormidelníci do seriálu nepatří,
  jsou o klepnutí dál ve výsledcích regaty.
- **7-psycholog (bod 6):** tlumeně **kormidelníci po zastávkách**, jinak
  řádek „slibuje tým, který neexistuje“ a vítězná posádka se nenajde.
- **4-jazyk (bod 6):** je-li jmen, pak s popiskem *„jeli:“*.

**Tohle je spor o číslo, ne o vkus.** **2-design:** změř v prohlížeči na
390 pt proti **skutečnému `globals.css` a `poradi/page.tsx`** (ne odvozeně
z CSS), jestli se do druhé řádky ukotveného sloupce vejde štítek + jméno
půjčovny, a zvlášť jestli tam unese 5 příjmení. Pak **2, 5, 7** rozhodněte.

### D. Čím je půjčovna v evidenci

- **5-jachting (bod 4):** `Osoba` s názvem firmy, **bez účtu** — stůl zůstane
  otevřený.
- **2-design, 4-jazyk:** firma se nesmí tvářit jako člověk — štítek / tvar
  *„loď z půjčovny {jméno}“*.
- **3-ux (bod 7), 7-psycholog (bod 5):** půjčovna smí mít účet **jen pro
  čtení** (loď, kdo ji kdy jel, výsledky).

**Kdo odpovídá:** 2, 3, 4, 5, 7. Filip na účet neodpověděl — rozhodni
podmíněně: co platí, když účet mít nebude, a co, když bude jen pro čtení.
Řekni také, jestli stačí `Osoba` s názvem firmy, nebo je potřeba pole navíc.

### E. Kdo značku nastaví a co když chybí

- **9-rizika:** nastavit i sundat jen správce ročníku, se záznamem;
  sundání vrací stálé klíče.
- **1-ergonomie (bod 5):** chybějící značka se pozná až na druhé regatě —
  první *Do appky* u lodi, jejíž majitel není nikdo z přihlášky, nabídne
  pod formulářem řádku *„Půjčovní loď? Kapitán jen na dnešek“*.
- **5-jachting (otázka 3-ux):** loď může přihlásit nájemce dřív, než ji
  správce označí — nájemce pak skončí jako majitel.

**Kdo odpovídá:** 1, 3, 9. Rozhodněte, **kdo a kde** značku nastaví a co
se stane u první regaty lodi, která ji ještě nemá. Smí ji nastavit i
pořadatel u stolu?

### F. Slévání kormidelníků podle jména — před značkou, nebo zvlášť?

- **9-rizika (bod 7):** opravit **před** značkou — kormidelník bez účtu je
  vždy nová `Osoba` vázaná na účast; jinak dva Jani Novákové splynou a s
  párováním dostane kapitána ten, kdo nejel.

**Tohle nepovažuju za sporné, ale je to samostatná práce.** **3-ux:**
nerozbije to kartu přihlášek, kde se kormidelník vybírá? **9:** platí bod
i v případě, že u půjčovní lodi párování podle kormidelníka vypneme (shoda
3)?

### G. Jméno role a štítku

- **4-jazyk:** *kapitán na regatu* („Kapitán na Izolepu“); *dočasný
  kapitán* zůstává jen pro případ ze ZAVER ř. 243; štítek *půjčovní*
  (8 znaků — 2-design chce nejvýš ~9).
- Padne-li v A varianta (b), role slovo „kapitán“ nenese — **4:** jak se pak
  jmenuje kormidelník s právem vydat QR?

**Kdo odpovídá:** 4. **Přizván:** 7 — zní věta „s koncem regaty u ní tvoje
role skončila“ (4 bod 4) odmítavě?

## Co napsat

Do `docs/konzilium/pujcovni-lod/<tvoje-session>-kolo2.md`, do **120 řádků**:

```markdown
# <obor> — kolo 2

## Kde ustupuju
Bod, komu, proč. Krátce.

## Kde držím
Bod, protiargument, a co se stane, když se rozhodne proti mně.

## Kde jsme se shodli
Jen to, co máš za uzavřené a co může moderátor zapsat jako rozhodnuté.

## Nové, co vylezlo z cizích posudků
Jen když je to doloženo a nikdo to nenapsal. Nepřepisuj kolo 1.

## Podmínka
Nejvýš dvě věci, bez kterých se podle tebe stavět nemá.
```

Pravidla z kola 1 platí dál: podkládej, nepřepisuj kód, necommituj, nesahej
na cizí soubory. Kolo 3 bude **poslední** — s hlasováním.
