# Vizuální design a grafika — dodatek 1, kolo 2

## Kde ustupuju

- **D — dlaždice *Jezdím pohár*: ustupuji 1-ergonomii, hlas pro kartu nahoře
  na *Sledování*.** Argument je měřitelný: dlaždice nad podlahou rozsvítí rozcestník
  každému nepřihlášenému (`rozcestnik.ts:150–156`), takže fanoušek platí +1 K při
  každém spuštění, aby se dostal tam, kam dnes jde rovnou. Můj cíl — nováček pozvánku
  uvidí na první obrazovce — splní i karta, a to bez ceny pro fanouška.
  Vizuálně: karta s plochou `zvyrazneni` a rámečkem `voda` 2 pt (stejný jazyk jako
  hlavní dlaždice, `index.tsx:185–200`), nadpis 17 pt tučně, **jedno plné** *Přihlásit
  loď do poháru 2027* a pod ním textový odkaz *Už mám účet*. Jen dokud je ročník
  otevřený (stejná podmínka jako výzva na webu) a jen nepřihlášenému. Totéž na *Mám kód*.
- **Velikost QR na ceduli: opravuji se.** V kole 1 jsem psal ≥ 15 cm na ~1,5 m.
  Shoda 8 chce čitelnost ze 2 m: podle pravidla „vzdálenost ≈ 10× šířka QR" to je
  **≥ 20 cm**, na A4 (21 cm) se to s tichou zónou nevejde. Buď **A3** (QR 20–22 cm),
  nebo A4 s QR 16 cm a pak platí ~1,6 m — stojánek tedy blíž frontě. Písmo ze 2 m:
  nadpis ≥ 60 pt, řádky ≥ 28 pt (odhad z pravidla ~2,5 mm výšky verzálky na metr).

## Kde držím

- **A — lístek je primární, seznam *Přišli dnes* je táž obrazovka, ne soupeř.**
  Navrhuji spojit oba návrhy jednou grafickou věcí: **kód lístku** (4 znaky) stojí na
  kapitánově telefonu 32 pt a **v řádku seznamu u pořadatele stejným písmem**
  (tabulkové číslice, mezera uprostřed, jako `.kod-velky`, `globals.css:930`).
  - Pořadatel s foťákem lístek naskenuje → otevře se řádek (3–5 s, 9-rizika).
  - Bez foťáku najde řádek **očima podle kódu** v seznamu *Přišli dnes* nahoře
    (nejnovější první, 1-ergonomie) — porovnat čtyři velké znaky je rychlejší
    a bezpečnější než číst jméno, a nic se nepíše.
  - Jméno a hledání (GET) jen jako záloha pro lodě přihlášené předem bez telefonu.
  - Proč nestačí samotný seznam: pořadí odeslání ve frontě ≠ pořadí u stolu
    (kdo vyplňoval déle, je níž), takže „první řádek = ten, kdo stojí přede mnou"
    platí jen u prázdné klubovny. Podvrh na cizí jméno (9-rizika 2) kód odhalí,
    jméno ne.
  - Řádek ukáže vedle kódu fotku/znak lodi; po *jednom plném úkonu* se lístek na
    kapitánově telefonu přebarví (štítek *zapsaná / prezence potvrzena*, barva
    „v poháru") — 7-psycholog chtěl potvrzení u kapitána, tohle je jeho tvar.
  - K otázce na 9: kód platný jen dnes je věc rizik; graficky jen, že lístek nese
    datum regaty 15 pt, aby byl vyfocený včerejší lístek vidět na první pohled.
- **Lístek je vždy tmavé na světlém**, displej nezhasíná, i v tmavém vzhledu
  (skenery a odlesk v klubovně). Platí i pro QR na ceduli.

## Kde jsme se shodli

Souhlasím s body shody 1–9 bez námitky. K nim jen grafické podmínky:
- **7 — plné tlačítko a štítek v appce:** nejvýš jedno plné na obrazovce,
  `papir` na `voda` (5,67 / 7,06); štítek podle `.stitek-prijeti`, ne dnešní
  obrysový `Stitek` 11 pt (`ui.tsx:16–23`).
- **8 — cedule:** jedna věc na ceduli, ne tři stejně velké řádky. Hlavní řádek
  pro nováčka (*Poprvé? Naskenuj a vyplň ve frontě*) + QR; řádek pro známou loď
  (*Už jedeš? Ukaž u stolu lístek*) poloviční velikostí; startovné třetí.
- **1 — u stolu jeden plný úkon:** v řádku pořadatele plné jen to jedno tlačítko,
  *zaplaceno* jako zaškrtávátko v témže formuláři, ne druhé tlačítko.

## Nové z cizích posudků

- **QR na telefonu, kterým se má skenovat** (3-ux 1, 7-psycholog): *Můj účet*
  ukazuje QR i na úzké obrazovce (`muj-ucet/page.tsx:52`). Pravidlo: **QR je
  hlavní jen na širokém displeji**; pod 48 rem hlavní je plné *Otevřít v appce*
  a QR až v rozbalení. Stejně konec registrace.
- **Přelepený QR** (9-rizika 7): pod QR na ceduli vytištěná krátká adresa
  písmem ≥ 28 pt, aby šla porovnat s tím, co telefon otevře; cedule na stojánku
  u pořadatele, ne volně na zdi.
- **Záloha bez telefonu** (shoda 2) potřebuje vlastní vzhled: druhý kraj stolu,
  obrysové tlačítko *Zapsat bez telefonu*, aby se nepletlo s hlavním plným úkonem.

## Podmínka

1. **Kód lístku a kód v řádku pořadatele z jednoho komponentu** (písmo, velikost,
   mezera) — jinak porovnání očima, které nahrazuje psaní, nefunguje.
2. **Cedule a lístek vyzkoušené vytištěné / na displeji** před první regatou:
   načíst ze stanovené vzdálenosti třemi různými telefony v klubovně; dokud to
   nejde, nevěšet.
