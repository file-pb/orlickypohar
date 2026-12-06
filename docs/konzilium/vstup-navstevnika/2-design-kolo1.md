# Vizuální design — kolo 1

## Typy příchozích

| Typ | S čím přichází | Co chce (a co mu má nést nejtěžší prvek) | Potřebuje účet? |
|---|---|---|---|
| Fanoušek, rodina | odkaz z WhatsAppu, Google | pořadí, další regata, mapa — nese to obsah sám, tlačítko nepotřebuje | ne |
| Kapitán nováček | Google, doporučení | přihlásit loď — jedno viditelné tlačítko do přihlášky | vznikne s přihláškou |
| Kapitán z loňska | záložka, appka | stav lodi, přihláška na regatu — stačí *Přihlásit* v hlavičce | má |
| Člen posádky | QR z papíru, odkaz od kapitána | připojit se k lodi — přistává rovnou na `/pripojeni`, úvod ho nezajímá | dnes slepá ulička (nález moderátora) |
| Pořadatel, rozhodčí | záložka | správa — stačí *Přihlásit* v hlavičce | má |

## Co je dobře

1. **Kontrast textu drží AA všude, kde jsem měřil** (WCAG, tokeny z
   `globals.css`). Tlumený `--tlumeny`
   `#5d666f` na `--pozadi` 5,60 : 1, odkaz `--voda` `#1f6f8b` na pozadí
   5,43 : 1, bílá na plném tlačítku 5,67 : 1. Problém webu není čitelnost,
   ale **váha** — viz níž.
2. **Terče v hlavičce mají 44 × 44 px** (☾, ⋮, *Přihlásit* 54 × 44,
   odkaz ve větě ročníku 188 × 44). Klepací plocha se tedy nemusí měnit,
   jen to, co nese.
3. **Nabídka ⋮ se na 390 vejde celá:** 176 × 523 px, končí na y = 696,
   pás partnerů začíná na 780. Tři skupiny s nadpisy (12,8 px, 700,
   verzálky, tlumené) se čtou jako rozcestník podle role — oddělení
   *Závodím / Fandím* je vizuálně správný základ, na kterém se dá stavět.
4. **Fotka s ročníkem nad ní říká „co to je" dřív, než se cokoliv načte**
   (`page.tsx`, komentář u `rocniky`) a pod ní hned pořadí a kalendář.
   Pro fanouška je to správná hierarchie: jeho cílem je obsah, a obsah je
   druhé nejtěžší, co vidí.
5. **Záplata `a5de9cbc` dává cestě bez účtu vlastní oddíl s čarou**
   (`.bez-uctu`, `globals.css:1058`) a tlačítko jako obrys
   (`.tlacitko.druhotne`), ne plné. Plné zůstává *Přihlásit se* — kdo
   účet má, nepřeskočí formulář. Pořadí vah je správně.

## Co je špatně

### 1. Úvod nemá na první obrazovce žádné tlačítko a cestu kapitána vůbec
- **Nález** — Produkce (`/verze` = `fb1754ab`), 390 × 844, světlý vzhled: pruh ukázky 46 px, hlavička
  122 px, fotka 200 px, pořadí od y = 409, pás partnerů fixně dole 64 px.
  Nejtěžší prvky jsou **logo (178 × 67 px) a fotka**. Jediná akce v hero je
  `.hero-zivot` „Další: Jarní vítr, 15. května" — 14,4 px, váha 400, bílá
  92 % bez podtržení. Plné tlačítko nad ohybem: **žádné**. Odkazů na
  `/prihlaska` na celé stránce (výška 4 049 px): **0**.
- **Proč to vadí** — Kapitán nováček (typ 2) nevidí, že se do poháru dá
  přihlásit. Jediné slovo, které vypadá jako úkon, je *Přihlásit*
  v hlavičce — a právě to ho zavede k účtu místo k lodi. Vizuální
  hierarchie tak posílá kapitána i zvědavého fanouška do stejných dveří,
  přesně tím, čeho se Filip bojí.
- **Návrh** — Do `.hero-text` pod živou větu **jedno obrysové tlačítko**
  „Přihlásit loď do poháru 2027": bílý obrys 1 px a bílé písmo na závoji
  (`--zavoj-textu`), 44 px vysoké, šířka podle textu. Obrys, ne plné:
  fanoušek je většina a jeho cíl (pořadí) má zůstat druhou nejtěžší věcí;
  tlačítko má být **jediný ohraničený prvek nad pořadím**, a to stačí.
  Svítí jen, když ročník přihlášky přijímá; jinak tam není nic.

### 2. Hlavička na telefonu nese slovem jen *Přihlásit*
- **Nález** — Na 390 se hlavička láme do dvou řádků (logo 50–117, ikony
  121–165; `globals.css:504`). *Ročník 2027* je `jen-siroke`
  (`layout.tsx`), takže na druhém řádku zbývá vlevo **~180 px prázdna**
  (ikony začínají na x = 201) a jediné slovo v celé hlavičce je
  *Přihlásit* (14,4 px, 500, `--tlumeny`). Vedle ☾ a ⋮ je to jediný
  čitelný štítek, takže ho oko bere jako hlavní úkon webu.
- **Proč to vadí** — Hlavička je sticky (`position: sticky`, 122 px =
  14,5 % výšky obrazovky trvale; s pásem partnerů 22 %). Plocha, která
  je vidět na každé stránce, nese jen cestu pro toho, kdo účet **má**.
  Fanouškova cesta (ročník) je o klepnutí dál v ⋮, kapitánova chybí.
- **Návrh** — Na úzkém displeji ukázat *Ročník 2027* vlevo na druhém
  řádku hlavičky, ve stejné váze jako *Přihlásit* (zrušit `jen-siroke`
  pod zlomem, kde se hlavička stejně zalomí). Místo tam je a řádek se tím
  neprodlouží. *Přihlásit* nezesilovat — na tlačítko ho nedělat.

### 3. Výzva do poháru na stránce ročníku je nejlehčí prvek stránky
- **Nález** — `/serie/2027` na 390: „Chceš jet pohár? Přihlásit loď do
  poháru 2027." je `.poznamka` — 14,4 px, šedá `#5d666f`, odkaz váhy 400,
  y = 353. Nad ní pět dlaždic tabů s obrysem (Kalendář, Pravidla ročníku,
  Průběžné pořadí, Lodě ročníku, Novinky), které jsou vizuálně těžší.
  Konzilium *vstup-kapitana* to jmenovalo („výzva do poháru je šedá
  věta"), stav se nezměnil.
- **Proč to vadí** — Jediný vstup kapitána na webu váží míň než navigace
  v ročníku. Kdo přišel přihlásit loď, přečte taby a začne klepat jimi.
- **Návrh** — Větu nahradit komponentou, která už existuje:
  `.tlacitko.druhotne` „Přihlásit loď do poháru 2027", pod řádkem
  „9 regat · 0 odjetých · …", nad nadpisem Kalendář. Stejné tlačítko,
  stejný text jako v bodě 1 — jeden tvar vstupu kapitána na celém webu.

### 4. Blok *Ještě nemáš účet?* je na telefonu pod ohybem
- **Nález** — Na produkci formulář končí na y ≈ 430, poznámka o heslu
  470–516. Přičtu-li `.bez-uctu` (margin 1,5 rem, padding 1 rem, nadpis
  1,2 rem, dva odstavce ≈ 5 řádků, tlačítko 44 px), vychází tlačítko
  *Přihlásit loď a založit účet* na **y ≈ 740–785** — pás partnerů začíná
  na 780. **Odhad, ne měření:** záplata na produkci ještě není a lokálně se stránka
  bez živého `authRequest` nevykreslí.
- **Proč to vadí** — Kdo účet nemá, přišel sem právě kvůli tomuhle bloku,
  a uvidí ho až po posunutí, pod poznámkou o zapomenutém heslu, která ho
  vůbec netýká. Na první obrazovce vidí jen formulář, který vyplnit nemůže.
- **Návrh** — Přesunout `.bez-uctu` **nad** poznámku o heslu (hned pod
  *Přihlásit se*). Vizuálně zůstane oddělený čarou, plné tlačítko zůstane
  nahoře, a na 390 se celý blok vejde nad pás partnerů (≈ 70 px rezervy).
  Ověřit měřením po nasazení.

### 5. Nabídka ⋮ otevírá *Závodím* odkazem pro toho, kdo už účet má
- **Nález** — Pořadí v `menu.tsx`: *Moje lodě · Připojit se k lodi ·
  Appka*. Přihláška lodi ve skupině chybí; první položka (nejvíc vidět)
  je *Moje lodě*, která nepřihlášeného pošle na přihlášení.
- **Proč to vadí** — Skupina *Závodím* je jediné místo, kde se kapitán
  sám identifikuje — a první, co dostane, je opět cesta k účtu.
- **Návrh** — První položka *Závodím*: „Přihlásit loď do poháru 2027"
  (jen když ročník přihlášky přijímá), *Moje lodě* pod ní.

## Co bych potřeboval vědět

- **1-ergonomie:** počítáš tlačítko v hero (bod 1) jako ušetřené klepnutí,
  nebo jako druhou cestu vedle ⋮, která má odejít?
- **8-pr:** snese úvod obrysové tlačítko kapitána nad pořadím celý rok,
  nebo jen v období přihlášek (leden–květen)? Já navrhuji jen tehdy.
- **5-jachting:** kdy v roce přichází nováček s lodí? Na tom visí, jestli
  tlačítko v hero smí kdy zmizet.
- **3-ux:** má posádka (QR) vůbec přistát na úvodu? Pokud ne, nedávám jí
  na úvodu žádnou váhu a nechávám ji `/pripojeni`.
- **Filip:** pruh *Ukázková data* (46 px nad hlavičkou) na produkci
  zůstane i v sezóně 2027? Posouvá celý úvod o 5 % výšky dolů.

## Čeho se nedotýkám

- Znění tlačítek a vět (*Přihlásit loď do poháru 2027* beru ze slovníku
  `web/lib/slovnik-kapitana.ts`, nenavrhuji nové) — **4-jazyk**.
- Počet kroků a klepnutí, zda má být cesta posádky bez účtu — **1-ergonomie,
  3-ux**.
- Kdo smí účet založit a jak se brání zneužití registrace — **9-rizika**.
- Tmavý vzhled a kontrast textu na fotce (bílá na závoji se mění
  s prolínáním tří fotek) — neměřil jsem, v tomhle kole to neřeším.
