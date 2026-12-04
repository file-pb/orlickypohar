# psycholog — kolo 2

## Kde ustupuju

- **B, fakt z mého kola 1 — opravuju ho, platí jen zčásti.** Ověřeno:
  přechod `KRevizi → Navrzeno` chce roli pořadatele (`Workflow.KdoSmi`,
  `Workflow.cs:112`, vynucuje to `VysledkyEndpoints.cs:662`) a rozhodčí
  pořadatele nepokrývá (`Prava.cs:82-88`). **Zápis v revizi ale rozhodčí
  opravit smí** (`Pomocnik.cs:158-159`, `Zapis.Otevreny`), jak píše 3-ux.
  Druhého člověka je tedy potřeba jen na jedno klepnutí („vrátit jako
  návrh"), ne na opravu. Miloš má u většiny regat obě role
  (`Workflow.cs:120-124`), takže to v praxi projde; u regaty, kde
  pořadatelem není, uvízne. Věta ve správě „Zápis se vrátí tomu, kdo ho
  pořídil" (`page.tsx:700`) tedy říká víc, než kód dělá. Vada dnešního
  kódu bez ohledu na přestavbu: zůstává.
- **B, tvar — ustupuju 3-ux, pokud A dopadne „žádný zámek do uznání".**
  Pak rozhodčí zapíše DSQ rovnou do zápisu, žádný nový úkon. To moji
  hlavní námitku řeší: zapsání verdiktu přestane být obřadem pro chybu
  a nepotřebuje druhého člověka. Svůj úkon „Zapsat rozhodnutí protestu"
  v té variantě stahuju.
- **Původ změny u lodi (můj nález 4) ze stavby vyndávám jako nutnost.**
  Bez evidence protestů (K2) nemá odkud brát data, a vlastní úkon kvůli
  němu by se vrátil k obřadu. Náhrada je v „Nové", bod 1.
- **D, jméno — 4-jazyk.** „Vzít uznání zpět", ne „zrušit". „Zrušená
  regata" v řeči znamená, že se nekonala, a to by závodník slyšel.

## Kde držím

### B při jiné variantě A
Dopadne-li A jako 1-ergonomie (zamyká konec dne), **držím vlastní úkon
rozhodčího nad zamčenou rozjížďkou** (loď, kód, věta), bez revize a bez
pole „Co je špatně" (`page.tsx:693`). Proti mně: 1-ergonomie počítá ≈ 6
úkonů na protest přes revizi. Rozhodne-li se proti mně, bude se v klubovně
s lidmi u stolu rutinně psát „co je špatně" k verdiktu komise a pod
tlakem se to bude obcházet zkrácením lhůty a uznáním bez zapsaného DSQ.

### C — seriál drží naposled uznanou podobu
Pořadí podle škody na důvěře, od nejmenší: **snímek uznané podoby**
(5-jachting 3), **vyndat s nápisem** (9-rizika 7), **třetí cesta**
moderátora. Proti třetí cestě držím ostře: rozpracovaná oprava by se
propsala do pořadí poháru pod nálepkou „uznané". To je přesně ta tichá
změna, která zničí význam slova „uznané se nemění" — horší než hlasitá
ztráta bodů, protože ji nikdo nečeká a nikdo ji nevysvětlí.
Proti snímku stojí technický argument 9-rizika (druhý zdroj pravdy). Ten
neumím vyvrátit. **Prohraju-li, pak radši vyndat s nápisem než třetí
cesta**: body všem zmizí, ale nahlas a s důvodem. Zmírnění: oprava po
uznání bude vzácná, protože protesty se rozhodnou před uznáním
(5-jachting, Filipův popis) — tedy ať se vybere to, co se líp vysvětlí,
ne to, co se líp staví.

### D — samostatný úkon nad regatou
Proti mně 2-design 4: jediná cesta má být ta, která něco opravuje, s větou
následku v rozbalovači revize. Věta následku pomůže, ale **pravidlo
v hlavě rozhodčího** zůstane složité: podle 9-rizika 2 mění uznání i
`DoSerie`, eliminace, stažení publikace a deaktivace lodi. Kdyby každý
z nich měl vlastní větu „tím zrušíš uznání", rozhodčí si musí pamatovat
tabulku. Se samostatným úkonem si pamatuje jednu větu: **uznaná regata je
zmrazená; kdo chce cokoliv měnit, nejdřív vezme uznání zpět.** Pod tlakem
se drží jednoduché pravidlo, ne tabulka. K tabulce 9-rizika tedy: všechno
**odmítne** s větou „Nejdřív vezmi uznání zpět", jedinou výjimkou je
deaktivace lodi (ročníková, rozhodnutá 2. 12.), ta zapíše řádek do
historie. Rozhodne-li se pro 2-design, ať aspoň každá z cest ukáže tutéž
větu následku slovo od slova.

### E — „předběžné / uznané"
Proti mně 4-jazyk 2: srážka s „průběžným". Srážka je skutečná, ale řeší se
na straně „průběžného", ne „předběžného". Štítek má nést jedno:
**„může se to ještě změnit"**. „Průběžné" říká „ještě se jede" — v
klubovně po dojetí, kde se předběžná čísla čtou nejvíc, je to nepravda,
a závodník z něj nevyčte, že protesty můžou pořadí pohnout. „Předběžné"
to nese samo a závodníci ho znají (5-jachting 3). Druhé slovo
**„uznané"**, ne „oficiální": „oficiální" dělá z předběžných čísel
neoficiální, tedy nedůvěryhodná, a říká to o vyvěšeném výsledku, za
kterým komise stojí. „Uznané" říká, kdo za čísla ručí. „Konečné" ne,
souhlas s 4-jazyk 3. Pro tabuli regaty z toho plyne: nadpis „Průběžné
pořadí" (`tabule/vysledky.tsx:119`) nahradit stavem, ne slovem vedle
něj. Prohraju-li, „průběžné" pro regatu unesu jen s větou „Po protestech
se může změnit" vždy vedle.

### F — předvyplněný důvod s časem ohlášení
Potvrzuju moderátorovo pravidlo (před prvním uznáním 9-rizika 5b, po něm
5-jachting 4). K předvyplněnému důvodu držím jeden detail: věta musí
ukotvit zkrácení k **veřejnému ohlášení**, ne k soukromému rozhodnutí:
*„V klubovně ohlášeno v 16:40: protesty rozhodnuté, další se nehlásí."*
Čas doplní klepnutí. Ohlášení nahlas chrání rozhodčího — za zkrácení
neručí sám, ručí místnost, která slyšela. A sedí to na 5-jachting 5
(směrnice s tímhle oznámením).

## Kde jsme se shodli

- Shodnuté body 1–8 moderátora potvrzuju všechny.
- K bodu 2 (předběžné bez pushe po rozjížďce), na co se ptal 3-ux:
  push po rozjížďce nechybí. Závodníci jsou u vody, předběžná čísla
  čtou z místa. Jeden push při uznání nese váhu právě proto, že je jediný.
- K bodu 3: zaškrtávátko ne. Souhrn ve druhém klepnutí stačí.

## Nové, co vylezlo z cizích posudků

1. **Co se změnilo od konce dne, má být vidět v souhrnu uznání** (k A
   ve variantě 3-ux). Je-li zápis otevřený až do uznání, v klubovně se mění
   čísla, která závodníci už viděli venku. Druhé klepnutí ať vyjmenuje
   rozjížďky, jejichž zápis se změnil po vyvěšení předběžných
   (čas vyvěšení se ukládá, shoda bod 2): „2. rozjížďka změněna po
   vyvěšení v 15:12". Nikdo ani nic nového nezapisuje, jen se to přečte
   nahlas. Rizika: je z čeho to spočítat (čas poslední změny sady proti
   času vyvěšení), aniž by vznikla druhá kopie výsledků?
2. **K otázce 9-rizika na mě:** veřejně „čeká na uznání" se stářím ne.
   „Izolepa · čeká na uznání 5 dní" na veřejném pořadí je veřejné
   zahanbení rozhodčího, a u regaty bez rozhodčího za něco, u čeho nebyl.
   Veřejně stačí pruh „předběžné" bez stáří; stáří jen ve správě ročníku
   (shoda bod 7).

## Podmínka

1. **Uznaná regata je zmrazená.** Nic nesmí změnit čísla pod nálepkou
   „uznané" bez výslovného úkonu „Vzít uznání zpět" — ani vedlejší účinek
   revize, ani rozpracovaná oprava v seriálu (C, třetí cesta).
2. **Rozhodčí zapíše rozhodnutí protestu sám**, bez druhého člověka a bez
   pole „Co je špatně". Ať dopadne A jakkoli — dnešní `KRevizi → Navrzeno`
   jen pro pořadatele to porušuje už teď.
