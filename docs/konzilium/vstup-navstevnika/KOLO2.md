# Kolo 2 — kde se neshodnete

Moderátorský zápis po prvním kole. **Přečti si sedm cizích posudků**
(`docs/konzilium/vstup-navstevnika/*-kolo1.md`) a potom tohle.

Filip (zadavatel) je k dispozici, ale do kola 2 neodpovídal. Kde na něm něco
visí, rozhodni podmíněně („je-li A, pak B, jinak C") a napiš, co považuješ za
podmínku, bez které se stavět nemá.

## Co k tomu říká moderátor

Abyste neřešili nedbalost podkladu místo návrhu:

- **Záplata `a5de9cbc` nebyla v kole 1 na produkci** (nasazení stálo ve
  frontě za buildem balíčku do Play). Polohy bloku *Ještě nemáš účet?* jsou
  proto u 1-ergonomie a 2-design **odhad, ne měření** — oba to poctivě
  napsali. V kole 2 už na produkci bude (ověř `/verze` = `a5de9cbc…`
  nebo novější); **změřte ji znovu, než budete hájit polohu** (spor C).
- **Texty o poště** („Odkaz e-mailem zatím nechodí") jsou přežitek z doby
  před 7. 12., záplata je odstraňuje. Nález tím padá jen na přihlášení;
  `pozadejOLod` a jiné texty, které lžou, platí dál.
- **Jazyk poskytovatele:** od `a5de9cbc` dostává nový účet `preferredLanguage:
  cs`. Výchozí jazyk celé instance (a tím stránka *Welcome back!* pro
  nepřihlášeného) je nastavení u poskytovatele — **to přepne Filip**,
  nehledejte to v kódu. Nález 4-jazyk bod 5 platí jako požadavek na Filipa.
- **Pruh *Ukázková data*, zkušební lodě „ZKOUŠKA — smazat" a „test3"
  a „Právě se jede 4. rozjížďka" na Jarním větru v prosinci** (ověřil jsem
  na produkci) jsou **vady dat a stavu produkce, ne návrhu vstupu**. Nálezy
  3-ux, 5-jachting, 7-psycholog a 8-pr tím **nepadají**: kdo přijde v lednu
  z výzvy, uvidí přesně tohle. Zapíšu je do závěru jako úklid před výzvou;
  v kole 2 o nich nevedeme spor.
- **Jméno značky** (pohár × série × Orlik Yacht Series, 8-pr bod 2) se řeší
  jinde (revize webu, rozhodnutí Miloše). Tady neotvírat.
- **Čím zadání začalo:** Filip nenašel cestu k registraci z tlačítka
  *Přihlásit*, a řekl: *„Mělo by to i odlišit člověka, co chce přihlásit loď,
  a nebo jen fandit, aby se nám neregistrovali lidé, co nakonec nemají
  loď."* Každé řešení, které otevírá **obecnou registraci bez lodi**, je proti
  zadání.

## Sporné body

V posudku kola 2 projdi **ty, u kterých jsi jmenovaný**, a u každého napiš:
**držím / ustupuji / jinak** — a proč.

### A. Posádka: založit účet s platným kódem, nebo účet posádce vůbec nedávat?

- **1-ergonomie (1, 6), 3-ux (1), 9-rizika (6):** platný kód = pozvánka
  k lodi; na `/pripojeni` nepřihlášenému s platným kódem ukázat jméno,
  e-mail, heslo a *Připojit se a založit účet*. Bez kódu žádný formulář
  účtu. 3-ux tím čte rámec 1 jako „účet jen s lodí".
- **5-jachting (3):** posádka účet skoro nikdy nepotřebuje — výsledky jsou
  veřejné, trasu posílá telefon pozvánkou bez účtu. QR u stolu ať vede na
  **pozvánku telefonu**, ne na přihlášení; připojení s účtem jen pro stálé
  jádro, které si kapitán vybere sám (*Přidat do posádky*).
- **7-psycholog (2, 6):** 15 minut platnosti kódu žene člověka ke klikání;
  jakákoliv cesta přes účet a ověřovací mail se do nich nemusí vejít.

**Kdo odpovídá:** 1, 3, 5, 9. **Přizván:** 7 — snese člověk pod časem tři
pole navíc? **Přizván:** 4 — jak se ten úkon jmenuje z obou stran (kapitán
má *Přidat do posádky*).

Rozhodněte, **co QR z papíru u prezence otevírá** a **komu účet posádky
vůbec vzniká**. Obě varianty se dají kombinovat (přibraný → telefon,
stálé jádro → účet kódem) — pak řekněte, kudy se ti dva rozdělí na první
obrazovce. Bez odpovědi zůstane posádka ve slepé uličce i po stavbě.

### B. Slovo v hlavičce: *Přihlásit se*, nebo jiné slovo?

- **4-jazyk (1):** *Přihlásit **se*** = jen účet, *přihlásit loď* = jen
  pohár; holé *přihlásit* se nepíše. Do slovníku a testu.
- **5-jachting (1):** jachtař čte *přihlásit (se)* jako přihlášku do závodu;
  v hlavičce smí slovem *přihlásit* jmenovat jen loď. Pro účet *Účet*,
  *Můj profil*, *Vstup*.
- **7-psycholog (3):** ptá se po slově, které nebude slibovat přihlášku lodi.

**Kdo odpovídá:** 4, 5, 7. **Přizván:** 2 — co se vejde na 390 pt vedle
značky (logo končí na x 202, navigace začíná na 201).

Vyberte **jedno slovo** pro účet v hlavičce. Když zůstanou dvě, rozhodne se
hlasováním v kole 3.

### C. Kde stojí rozcestník — a kolik má cest

Tři místa, tři názory:

- **Přihlašovací stránka:** **1-ergonomie (3) a 7-psycholog (3)** — jednu
  řádku **nad** formulář. **2-design (4)** — pod *Přihlásit se*, ale **nad**
  poznámku o heslu; plné tlačítko formuláře musí zůstat nejtěžší.
  Moderátor: záplata dnes dává poznámku o heslu nad blok — rozhodněte pořadí.
- **Úvod:** **2-design (1)** — jedno obrysové tlačítko *Přihlásit loď do
  poháru 2027* v hero; **8-pr (4)** — řádek se **dvěma** cestami (fandit ·
  máš loď); **3-ux (2)** — řádek se **třemi** (fandit · mám loď · mám kód).
  **2, 5, 8** chtějí výzvu jen v době přihlášek; **1** ji počítá celoročně.
- **Kolik identit v rozcestníku:** dnes dvě (fanoušek, loď). Navrženo
  přidat **posádku** (3, 7) a **hosta na jednu regatu** (5, bod 4).
  7-psycholog sám upozorňuje na pracovní paměť.

**Kdo odpovídá:** 1, 2, 3, 7, 8. **Přizván:** 5 — v kterých měsících se
přihláška vyplatí ukazovat, a jestli host patří na úvod, nebo jen
k přihlášce na regatu.

U přihlašovací stránky **nejdřív změřte** (produkce, 390 × 844, po nasazení
`a5de9cbc`), kde je tlačítko bloku proti liště partnerů — o číslu se
nehlasuje. Pak jedno rozhodnutí na každé místo a **nejvýš kolik identit**.

### D. Účet vzniká dřív než loď

**9-rizika (1):** účet se zakládá u poskytovatele, loď čeká v cookie
a do API jde až po přihlášení; přerušení = účet bez lodi, a nikdo ho
neuklízí. Návrh: loď nejdřív do API jako čekající s jednorázovým tokenem,
účet si ji převezme; jinak aspoň úklid neověřených účtů bez lodi po 7 dnech.

**Tohle nepovažuju za sporné — je to oprava.** Co po vás chci:

- **9-rizika:** který z obou návrhů je podmínka a který stačí do té doby.
- **3-ux:** co uvidí člověk, kterému se přihlášení po založení účtu
  nepovedlo (`odeslat/route.ts:170–172`) — dnes dostane přihlášení bez
  vysvětlení.

### E. Hláška „účet s tímhle e-mailem už existuje"

- **9-rizika (4):** je to výčet kapitánů (přihlášení to naopak tají);
  odpovídat stejně jako u nové adresy a majiteli adresy poslat mail.
- Přitom **3-ux a 7-psycholog** hájí, aby obrazovka nelhala a řekla, co
  dělat dál — loňský kapitán, který zapomněl, že účet má, potřebuje slyšet
  „přihlas se".

**Kdo odpovídá:** 3, 7, 9. **Přizván:** 4 — znění, které nevyzradí účet
a nevyděsí, když mail nepřijde.

Jedno řešení. Pokud zvítězí „neříkat", musí existovat mail, který to
majiteli řekne — jinak loňský kapitán uvízne.

### F. Lišty počasí a partnerů na formulářích

**1-ergonomie (5):** na `/prihlaseni`, `/prihlaska`, `/pripojeni` lišty
nevykreslovat — okno obsahu z ~600 na ~720 pt, pole se při psaní
neschovávají.

**Kdo odpovídá:** 2, 8. **8-pr:** obstojí slib partnerům bez lišty na
třech formulářích? Jedna věta, ano/ne a proč.

### G. Opravy bez sporu — jen potvrďte, nebo vznes námitku

Tohle zapíšu jako rozhodnuté, pokud nikdo nevznese námitku s důvodem:

1. *Přihlásit* v hlavičce nese `?kam=` aktuální stránky; z úvodu vede na
   *Moje lodě* (1, bod 4).
2. Úvod dostane cestu k přihlášce lodi a menu *Závodím* ji má jako první
   položku (1, 2, 3, 5, 8 — liší se jen tvar, viz C).
3. Výzva na `/serie/2027` přestane být šedá věta (2, bod 3).
4. `pozadejOLod` nepřihlášenému nelže „Přihlášení vypršelo"
   (3, 7) a *Kód nemáš?* se mu nenabízí, dokud nemá jak projít.
5. Obrazovky neslibují „výzvu na úvodní stránce", dokud tam není (3, bod 3).
6. *Moje lodě* nepřihlášenému: tři cesty místo „musíš se přihlásit" (3, 4).
7. Na `/pripojeni` pryč *registrace* a *potvrdit* (kapitán žádost
   **přijme**); slovo *registrace* nikde na obrazovce, test rozšířit
   (4, 5).
8. Slovesa ve vlastních textech podle pravidla z B (4, bod 2).
9. Česká stránka pro 429 s *Zkusit znovu* (3, bod 6).
10. Náhled sdíleného odkazu (`og:*`) s fotkou a vlastním popisem regaty,
    přihlášky a pořadí (8, bod 1).
11. Před přihláškou jedna věta, k čemu člověka zavazuje — **jen pokud ji
    5-jachting potvrdí jako pravdu** (7, bod 4). **5-jachting:** platí se
    něco, je to závazek jet všechny regaty, chce se licence ČSJ?

## Co napsat

Do `docs/konzilium/vstup-navstevnika/<tvoje-session>-kolo2.md`, do
**120 řádků**:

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

Pravidla z kola 1 platí dál: podkládej, měř na 390 pt, nepřepisuj kód,
na produkci nic neodesílej, necommituj, nesahej na cizí soubory.
