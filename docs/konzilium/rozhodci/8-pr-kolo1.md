# PR a marketing — kolo 1

Ověřeno z kódu (:3005 ani :8084 neběžely, curl nešel). Jen co vidí
venku kapitán, fanoušek a veřejnost: web regaty, pořadí, appka, push.

## Co je dobře

1. **Pruh uznání má lidskou tvář.** „Uznal Miloš …, so 14. 6. v 16:41“
   (`web/lib/uznani-pruh.ts:92-100`). Podepisuje člověk, ne aplikace;
   důvěru to buduje víc než nálepka „oficiální“.
2. **Oprava se přiznává, netají.** Po vzetí uznání zpět je veřejně
   „Uznané výsledky se opravují“ a řádek, co se opravuje a co mezitím
   platí (`uznani-pruh.ts:63-77,103-109`). Tentýž řádek je i nad pořadím
   poháru (`serie/[slug]/poradi/page.tsx:9`). Poctivý postup místo
   tichých změn.
3. **Odmítnutá, vrácená a odhlášená loď veřejně není vidět**
   (`web/lib/prihlasky.ts:44-67`). Kapitán se neztrapní před ostatními
   kvůli chybějící fotce nebo kategorii.
4. **Jeden push za regatu při uznání, v transakci s uznáním**
   (`UznaniSprava.cs:199-207`). Push neoznámí, co venku není.
5. **Přesun termínu jde pushem** na `serie:`, kanál, který telefony
   opravdu poslouchají (`KalendarSprava.cs:440-459`).

## Co je špatně

**1. Odložení a odvolání startu jde pushem na kanál, který nikdo
neposlouchá (R9).**
- **Nález:** `ZapisSprava.cs:799-839` zařazuje „start odložen“ a
  „všeobecné odvolání“ na `Odbery.Zavod` (`zavod:<slug>`). Appka se ale
  hlásí jen k `serie:<slug>` (`app/src/components/odber-upozorneni.tsx:21`),
  k `zavod:` nikde v `app/src`. Stejná chyba jako změřená 26. 10. 2026
  (`VysledkySprava.cs:420-428`); `KalendarSprava.cs:449-451` sám píše
  „užší kanál zatím nikdo neposlouchá“. **Ověřeno.**
- **Proč to vadí:** rozhodčí věří, že posádky upozornil (kód mluví
  o „dokladu, co bylo oznámeno“), a nedostal to nikdo. Ve sporu „nic
  nám nepřišlo“ má pravdu kapitán, aplikace tvrdí opak.
- **Návrh:** dokud appka neumí odběr regaty, posílat na `serie:` jako
  přesun termínu, nebo appku k `zavod:` přihlásit automaticky, když má
  uživatel loď na regatě. Ověřit proti skutečnému odběru, ne proti kódu.

**2. Kapitán se o vrácení, odmítnutí ani vyloučení nedozví, ani proč
(R2, R4, R6).**
- **Nález:** `web/app/moje-lode/page.tsx` ani přihláška na regatu
  (`serie/[slug]/zavody/[zavod]/prihlaska/page.tsx`) neukazují důvod.
  `grep duvod` v obou nic nenajde a e-mail ani push na tyhle stavy se
  nikde nezařazuje (všechny `upozorneni.Zarad` jsou výsledky, termín,
  start a počasí). Hláška `PrihlaskyRocniku.cs:44` zní „byla odmítnutá.
  Ozvi se rozhodčímu.“, ale bez jména a kontaktu (proti vzoru 4).
  ⚠️ z R2 **ověřeno**.
- **Proč to vadí:** z každého vrácení je telefonát (R4). Rozhodčí
  působí jako černá skříňka; důvod je uložený, a kapitán stejně cítí
  libovůli.
- **Návrh:** kapitán vidí na své lodi štítek, důvod slovy rozhodčího,
  jméno a telefon rozhodčího a jedno tlačítko „Opravit“. To je
  vrácení s opravou ze závěru kapitána, tady jako podmínka, bez které
  nelze vracení nabízet (vzor 5, žádná slepá cesta).

**3. Vyloučená loď veřejně visí s cejchem a bez důvodu (R6).**
- **Nález:** `sekce-lode.tsx:107-122`: pod nadpisem „Přihlášené, ještě
  ne na listině“ stojí u lodi „vyloučená ze závodu“. Důvod je záměrně
  jen interní (`prihlasky.ts:71-74`). Kapitán přitom podle bodu 2 neví
  nic, takže se o vyloučení dozví z veřejného webu, nejspíš od kamaráda.
- **Proč to vadí:** cejch bez vysvětlení se sdílí a komentuje,
  fanoušek si domyslí nejhorší. Nadpis lže („ještě ne“ — už nebude).
  Rozhodnutí na vodě má kód ve výsledcích (DSQ); vyloučení přihlášky
  veřejnost vidět nepotřebuje.
- **Návrh:** vyloučenou loď veřejně neukazovat, stejně jako odmítnutou.
  Kapitán vidí štítek a důvod u sebe (bod 2).

**4. Deaktivace lodi mění uznané výsledky potichu (R2, R12).**
- **Nález:** deaktivace nad uznanou regatou projde
  (`PrihlaskyRocnikuSprava.cs:112-142`, ZAVER bod 4 jako jediná
  výjimka). Veřejná čísla loď vyfiltrují živě (`ZavodEndpoints.cs:403`)
  a ostatním lodím se posune pořadí, i za odjeté regaty. Záznam jde do
  historie uznání, kterou čte jen správa (`UznaniSprava.cs:320`).
  Veřejný pruh dál ukazuje „Uznané výsledky, Uznal …, so 14. 6.“ bez
  řádku o změně a žádný push neodejde.
- **Proč to vadí:** ZAVER bod 4 odmítl opravu bez vzetí zpět, protože
  „by se uznané měnilo pod nálepkou“. Přesně to tu nastává. Kapitán,
  který byl po uznání čtvrtý a druhý den je třetí (nebo opačně u
  aktivace), napíše na Facebook „výsledky se přepisují“.
- **Návrh:** pruh dostane řádek „Pořadí upraveno <den>: <loď> vyřazena
  z poháru“ ze záznamu `DeaktivaceLodi`, stejným mechanismem jako
  `radekOpravy`. Push není potřeba. Výjimku z rámce neotvírám, jen
  chci, aby ji bylo vidět.

**5. Zrušení regaty: žádný push, žádný důvod (R1).**
- **Nález:** `KalendarSprava.cs:541-550`: zrušení nezařazuje push ani
  neukládá důvod; přesun termínu push má (ř. 440).
- **Proč to vadí:** „nekoná se“ je nejdražší zpráva sezóny (cesta,
  ubytování). Přesun se oznámí, zrušení ne; lidé to zjistí na místě.
- **Návrh:** zrušení s povinnou větou, push na `serie:` a veřejně
  „Zrušeno: nízká voda“.

**6. Push po rozjížďce pořád jde, ačkoli ho ZAVER zrušil (R10, R12).**
- **Nález:** ZAVER bod 6: „Push po rozjížďce není.“ Karta „Pustit ven“
  v Co teď dál existuje (`sprava/[serie]/page.tsx:309-321`) a ruční
  publikace pošle „Výsledky N. rozjížďky jsou venku.“
  (`VysledkySprava.cs:429-433`). **Rozpor se závěrem ověřen.**
- **Proč to vadí:** tři pushe s předběžnými čísly, pak „uznané“. Lidé
  push vypnou a nedojde jim pak ani zrušení. A každá změna předběžných
  čísel, ke kterým je push poslal, vypadá jako chyba rozhodčího.
- **Návrh:** dorovnat podle ZAVER: ruční publikace bez pushe, push jen
  při uznání. Kartu „Pustit ven“ nechá 3-ux posoudit, jestli ještě má smysl.

**7. Appka nerozliší předběžné a uznané a push vede na úvod (R12, R13).**
- **Nález:** výsledky regaty v appce (`app/.../[zavod]/index.tsx:723-750`)
  nemají pruh ani slovo „předběžné“ či „uznané“. `grep` na
  `uznan|předběž` v obrazovkách appky nic nenajde. Push nese
  `data.cesta` (`ExpoPush.cs:79`), ale appka klepnutí nečte (žádný
  `addNotificationResponseReceivedListener`), takže otevře úvod.
  ZAVER přijal, že pruh neuvidí *staré* telefony. Že nemá pruh ani nová
  appka, jsem v něm nenašel.
- **Proč to vadí:** „Opravené výsledky jsou znovu uznané“ otevře úvod
  appky, která neřekne, co se opravilo. Kanál s nejvíc lidmi vysvětluje
  nejmíň.
- **Návrh:** pruh uznání do appky jako jeden komponent se stejnými
  slovy (`uznani-pruh.ts`) a klepnutí na push otevře `cesta`. ⚠️ R13
  **ověřeno**: o opravě se dozví jen ten, kdo otevře web.

**8. Oprava po uznání neříká veřejně proč (R13).**
- **Nález:** API vydává `DuvodVzetiZpet` veřejně
  (`ZavodEndpoints.cs:604`), ale `radekOpravy` ho nepoužívá
  (`uznani-pruh.ts:63-77`). Push `PushZnovu` (`Uznani.cs:121`) nemá
  ani rozjížďku, ani důvod.
- **Proč to vadí:** bez důvodu se spekuluje, kdo si co vylobboval.
  „Špatná plachta v cíli“ to utne a ukáže člověka, který chybu přizná.
- **Návrh:** v pruhu po vzetí zpět ukázat důvod. Rozhodčí musí vědět,
  že je veřejný: u pole stačí „Tohle uvidí všichni“. 4-jazyk ať řekne,
  jestli je to jedna věta navíc, nebo nový řádek.

## Co bych potřeboval vědět

- **Filip:** má být důvod vzetí uznání zpět veřejný? API ho vydává,
  web ho skrývá. Jedno z toho je omyl.
- **5-jachting:** patří vyloučení z regaty (přihláška, ne DSQ v
  rozjížďce) na veřejný web? Jak to dělají ČSJ regaty na Orlíku?
- **7-psycholog:** snese rozhodčí, že jeho důvody čte kapitán či
  veřejnost? Změní to, jak je píše?
- **3-ux:** zbývá po ZAVER bodu 6 karta „Pustit ven“ jako úkol, nebo
  je to pozůstatek?
- **9-rizika:** push na `zavod:` (bod 1) je stejná třída chyby jako
  26. 10. Je někde test, který hlídá, že kanál někdo poslouchá?

## Čeho se nedotýkám

- Pořadí kroků, počty klepnutí, rozložení správy a Co teď (1, 2, 3).
- Jak se rozhoduje na vodě, pyramida autority, odpočet (rámec, bod 3).
- Předání lodi (R3) zvenku nevidím; že starý majitel nedostane zprávu,
  nechávám 9-rizikům. Přesná slova štítků a pushů má 4-jazyk.
