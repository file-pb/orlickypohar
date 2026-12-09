# Vizuální design — kolo 4

## Hlasování

**H1: N.** Když vede do řízení jediný vchod, nese hlavička velitele znak
režimu sama, bez štítku (uzavřeno v kole 2). Plné tlačítko (T) by bylo
nejtěžším prvkem čtenářské obrazovky, čtení by pak zase vypadalo jako pult
a velícímu by trvale zakrylo 48 pt výsledků.

**H2: zdržuji se.** Vizuální argument pro jedno ani druhé sloveso nemám.
Z mého oboru jen tolik, že na `velíš ty` v `HlavickaVelitele` se v žádné
variantě nesahá.

**H3: P+S.** Vychází to z mého kola 3: verze patří do popisu *Účtu*
a nenormální stav potřebuje signál, který se z dálky čte jinak než šedá.
Stavový řádek nahoře u *Nové verze* to dá, a se *Vysíláním polohy*
a *Ukončit ukázku* mají všechny podmíněné řádky jedno místo. Text řádku
ve `vystraha` (6,51:1 světle, 6,03:1 tmavě), ne v `tlumeny`, jinak by
opakoval chybu dnešního řádku s verzí, který „nouzový režim" píše
12 pt šedou (`kebab.tsx:342`).

## Co nesmí spadnout pod stůl

Hlavičku velitele i funkce panelu startu řídí **jedna** hodnota `ridim`,
nikdy dvě podmínky. Podmíněné řádky v tečkách (nová verze, stav appky,
ukázka, vysílání polohy) stojí nahoře jedním vzorem a *Zavřít* je ztlumené
na 16/400 `tlumeny`, jinak se nejtěžším prvkem nabídky zase stane
tlačítko, které nikam nevede.

## Výhrada

Kdyby Filip zvolil (T), podepíšu ho jen jako **obrys** (okraj a text
`voda`, 48 pt), ne jako plnou výplň.
