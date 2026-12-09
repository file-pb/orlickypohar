# Bezpečnost a rizika — kolo 2

## Kde ustupuju

- **Nález 5 z kola 1 (`kamRovnou` pošle velitele do řízení) beru zpátky.**
  `kdeStavi` vrací místo každé roli z `VELI` (`lib/role.ts:183–188`), takže
  velitel má vždycky dvě dlaždice a rozcestník vidí. Riziko trvá jen
  v dnešní cestě *Sledování → regata*, a tu shoda už zavírá.
  **Pozor ale na A2** (níž): kdyby se *Velím regatě* schovávalo mimo den
  regaty a *Stavím trať* zůstalo, zbude nad podlahou jediná dlaždice
  a `kamRovnou` pošle pořadatele v lednu rovnou **do stavitele**.
- **A4 — *Jen sledovat* do hlavičky nedávám**, je to kotva (bod 4 zápisu).
  Do teček taky ne: po shodě vede *Sledování* vždycky do čtení, a tím je
  cesta ven hotová (`3-ux`). *Výsledky a pořadí* uvnitř řízení (`5-jachting`)
  je přidání do kotvy; bez Filipova rozhodnutí padá.
- **Záznam trasy smí z teček odejít.** Hájil jsem ho jako cestu k vypnutí
  vysílání polohy. Jenže pozastavení je na obrazovce posádky, kde vysílání
  běží (`app/zavodnik.tsx:400–420`), a v Účtu je položka taky
  (`ucet.tsx:145`). Podmínka je, aby `/zavodnik` tu cestu nikdy neztratil.

## Kde držím

- **A1 — řízení jen v den regaty, a na serveru.** Jaké okno: **den regaty
  podle `jeDenRegaty(datum, datumKonce)`** (`index.tsx:429`), tedy stejné
  okno, které už hlídá *Jedeme do přístavu* (`index.tsx:437`). Den předem
  nedávám. Námitky proti mají jinou cestu:
  - ranní stavba trati běží přes *Stavím trať* a `smiStavet`, nikoli přes
    řízení (rámec 4);
  - přihlášky a kalendář večer před regatou jsou čtení (Sledování);
  - uznávání po regatě dělá web, appka ukazuje jen pruh uznání ve čtení.
  Úkon panelu startu, který se dělá mimo den regaty, jsem nenašel.
- **A3 — vstup do řízení ze čtení klidně jedním klepnutím** (odpověď
  `1-ergonomie`). Druhé klepnutí nechci, protože uvnitř řízení ho úkony
  mají, až na *Spustit*. A z toho plyne jediná podmínka na **místo**: vstup
  nesmí ležet tam, kde se po přepnutí objeví *Spustit* nebo *Pojede se
  další?*. Jinak dvojí klepnutí rozjede proceduru. Tlačítko dole
  (`1-ergonomie`) tu podmínku splňuje, protože panel startu je nahoře pod
  hlavičkou. Řádka pod nadpisem (`3-ux`) ji splnit nemusí, to je potřeba
  změřit. Vstup se ukáže jen při `veliTady` a v den regaty, jinak ne.
  Je to přidání do čtení, ne do řízení; rozhodne Filip (otázka `2-design`).
- **A7 — server patří do závěru jako požadavek na API.** Ověřil jsem
  v kódu, na co se moderátor ptal, a je to horší, než jsem psal v kole 1:
  - **Druhé *Spustit* během odpočtu server pustí.** `ProcNejde` odmítne
    *Spustit* jen u rozjížďky `Probiha` (`Procedura.cs:151`), jenže
    odpočet rozjížďku ve stavu `Planovana` nechává (`StavPo`, `:211`).
    Druhé spuštění tedy projde a `NovyStart = teď + délka procedury`
    (`:185`) **posune start** o tolik, kolik už odpočet běžel. Komentář
    na `:149` slibuje opak: *„Spustit proceduru dvakrát by posunulo start
    … vzalo minuty"*. Test hlídá jen případ `Probiha`
    (`ProceduraTests.cs:166`). Poslat to může druhý telefon v řízení,
    zastaralá obrazovka, nebo fronta po výpadku sítě. Lodím, které
    najíždějí na první čas, to vezme minuty. To je přesně škoda,
    před kterou ta větev měla chránit.
  - *Spustit* a přidání rozjížďky nemají časové okno (kolo 1, nález 2).
  - Hlavního startéra u procedury server nekontroluje (kolo 1, nález 4).
  K otázce `5-jachting` na zástup za nemocného kolegu: omezení na velitele
  zástup **neblokuje**. Převzetí velení už existuje, se záznamem kdo a kdy
  (`VysledkyEndpoints.cs:466`, *„Slave o velení aktivně požádá"*).
  Zastupující velení převezme a teprve potom startuje.
- **B1 — nabídka podle stavu ano, podle role ne.** Přihlášen a ukázka běží
  jsou stavy, které rozhodují, co je cesta ven. Role patří rozcestníku.
- **B4 — potvrzuji.** `kebab.tsx` nenačítá `lib/restart.ts` (grep 9. 12.:
  `restart` načítají jen `odpocet`, `verze-appky`, `aktualizator`, `stavba`,
  regata a `cil`), a přepínač ukázky zavolá `dismissAll` + `replace`
  (`kebab.tsx:237–244`) bez kontroly překážek. Přesun vstupu do Účtu
  riziko **zmenší, ale nezruší**: z cíle se do Účtu dojde přes tečky a
  zapnutí ukázky tam zahodí skutečné dojezdy, které ještě žijí jen
  v paměti. *Ukončit ukázku* v tečkách zahodí jen ukázková data, to je
  únosné. Požadavek zní: **zapnutí ukázky smí jen tehdy, když
  `prekazkyRestartu` nic nehlásí** (`restart.ts:81`), stejně jako
  `nabidniAktualizaci`.
  K ověření: fronta startu se ukládá (`cekajici-start.ts:151`) a cíl
  požadavku se volí až při odeslání podle `ukazkaBezi()` (`lib/api.ts:27`).
  Zadržený úkon by po zapnutí ukázky mohl odejít do ukázky a ztratit se.

## Jinak

- **Řádek s verzí — nechat, ne sloučit** (opravuji svůj návrh z kola 1).
  Neukazuje jen číslo: nese `stavJs` (`kebab.tsx:67–78`), tedy nouzové
  spuštění, chybu kontroly aktualizací a odmítnutou aktualizaci. To je
  jediné místo, kde člověk bez hledání pozná, že telefon jede na starém
  JavaScriptu, a kvůli tomu se ztratila už půlhodina (`AGENTS.md`, *Instalace
  přes kabel nestačí*). *Nová verze appky* to nenahradí, protože se ukáže,
  jen když je známá novější verze. Chyby kontroly ani nouzový start neukáže.
  Kdo řádek zruší, musí to místo dát jinam, třeba jako jedinou řádku teček,
  která se rozsvítí jen při chybě. Jinak dojde ke ztrátě diagnostiky.
- **Klíč k lodi a B3 — tady zeštíhlení může sebrat cestu.** Posádka
  s QR od kapitána bývá **bez účtu** (`3-ux`). Když *Klíč* odejde pod
  *Moje lodě* a *Moje lodě* se nepřihlášenému schová (`8-pr`), nepřihlášená
  posádka se ke klíči nedostane vůbec. *Mám kód* jí navíc odpoví *Kód neplatí*
  (`mam-kod.tsx:93`). Přijatelné jsou dvě cesty: buď *Klíč k lodi* v tečkách
  **jen nepřihlášenému** (`3-ux`), nebo obrazovka přihlášení pozvánku k lodi
  pozná a pošle ji na klíč (`4-jazyk`, B3). Kterákoli stačí, žádná nejde ne.

## Kde jsme se shodli

- `veliTady` se vstupy serveru a jedna hodnota `ridim` pro hlavičku i funkce
  panelu (`2-design`). Z rizik je to klíčové: když vzhled i moc řídí jedna
  hodnota, nevznikne obrazovka, která vypadá jako čtení a přitom startuje.
- Panel startu bez potvrzení u *Spustit*. Ochrana patří před panel a na
  server, ne do něj (`1`, `5`, `7`, `9`).
- *Ukončit ukázku* v tečkách, dokud ukázka běží.
- **A5** — žádný štítek v hlavičce (`2-design`). **A6** — kam vede ukázka,
  je mi jedno, dokud proužek *UKÁZKA — NIC SE NEODESÍLÁ* zůstane všude.

## Nové, co vylezlo z cizích posudků

- **Převzetí velení na cizí regatě** (`2-design`, `3-ux`): pilulka „velí X —
  převzít velení" (`index.tsx:1382`, `:1478`) je pro rozhodčího ročníku
  na cizí zastávce **skutečné riziko**. Server ho pustí (`SmiUVodyAsync`,
  rozhodčí ročníku, `VysledkyEndpoints.cs:472`) a hlavnímu startérovi tím
  vezme čas. Odpověď pro `3-ux`: server tomu jinak nebrání. `ridim` to
  na obrazovce zavře; na serveru zůstává, a patří to k A7.

## Podmínka

Závěr musí obsahovat **požadavek na API**: server odmítne *Spustit* nad
rozjížďkou, jejíž procedura už běží (`StartV` v budoucnu), a mimo den
regaty. Bez toho jsou všechny ochrany v appce jen přání: druhý telefon,
zastaralá obrazovka i fronta po výpadku je obejdou.
