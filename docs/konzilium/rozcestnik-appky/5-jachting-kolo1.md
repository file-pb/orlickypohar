# Jachting na Orlíku a ČSJ — kolo 1

Výchozí praxe, ze které soudím (zkušenost z klubových regat ČSJ, ne měření):
seriál má do deseti zastávek, každou řídí jiný pořadatel (klub) a závodní
komise je malá — hlavní rozhodčí, jeden až dva pomocníci na komisní lodi,
stavitel. **Rozhodčí ročníku** (Miloš, `SCENARE-OVLADANI.md:283`) velí jen
části zastávek; na ostatních je divák, často i závodník. **Pořadatel** velí
jedné regatě za rok a zbytek sezóny je fanoušek nebo jachtař. Velet je tedy
výjimka několika dnů v roce, koukat je pravidlo — i pro lidi s rolí.

## A. Sledování vs. řízení

### Co je dobře

- **Velitel u startu nemá výsledky ani startovní listinu** (`index.tsx:182–204`).
  Odpovídá praxi: na komisní lodi se drží signály a čas, ne body. Neměnit.
- **Ukončení dne jen v den regaty** (`index.tsx:437`, `denRegaty`). Přesně
  takhle se to v praxi omezuje: plachta „konec dne" se vyvěšuje jen na vodě
  ten den. Tenhle vzor je potřeba rozšířit, ne vymýšlet nový.
- **Velení přebíjí loď** (`rozcestnik.ts`, komentář u `dlazdice`): rozhodčí
  s vlastní plachetnicí přišel ten den velet. Správně.

### Co je špatně

- **Nález** — režim velitele se zapíná podle `veliNekde(ja)` (`index.tsx:205`,
  `role.ts:48`): stačí jedna role na **jakékoli** regatě kdykoli.
- **Proč to vadí** — skutečné situace, kdy velitel kouká na regatu, které
  nevelí, a za sezónu jich je víc než dnů velení:
  1. rozhodčí ročníku je na zastávce, kterou řídí jiný klub, jako závodník
     nebo divák — chce pořadí a výsledky, dostane hodiny a baterii;
  2. pořadatel příští zastávky se týden předem dívá na **přihlášky a kalendář**
     své regaty (kolik lodí, jaké kategorie — podle toho chystá startovní
     plán a počet bójí);
  3. rozhodčí si před zastávkou otevře **loňskou** regatu na tomtéž místě —
     kolik rozjížděk se stihlo, jak dlouhé byly (vítr na Orlíku je odpoledne
     jiný než ráno);
  4. po regatě, na břehu před vyhlášením, chce velitel **vlastní** regatu
     číst: pořadí po rozjížďkách, kdo má škrt — a v režimu velitele je pořadí
     skryté (`index.tsx:747, 781`). Vyhlašuje se tedy z webu nebo z papíru.
  Bod 4 je nejvážnější: i na **vlastní** regatě v den regaty potřebuje velitel
  obě podoby, jen v jiném čase. „Je to moje regata" tedy samo nestačí.
- **Návrh** — režim velitele = **velí téhle regatě** (oprávnění pokrývá
  `serie`+`zavod`, nebo ročník bez zastávky, nebo správce) **a zároveň den
  regaty** (`jeDenRegaty`, už existuje) **a zároveň člověk přišel cestou
  řízení** (dlaždice *Velím regatě* / `kamRovnou`). Ze Sledování se otevírá
  vždy čtenářská podoba; pokud platí první dvě podmínky, nahoře jediný pruh
  „Velíš této regatě — k řízení". Z řízení zpátky do čtení jeden řádek
  „Výsledky a pořadí" (po poslední rozjížďce to je, co chce). Jak řízení
  vypadá, se nemění (rámec bod 5) — mění se jen, kdy se ukáže.

- **Nález** — `kdeVeli` bere u oprávnění na ročník první v pořadí
  (`role.ts:62–66`) a dlaždice pak vede na `/serie/{s}` k výběru.
- **Proč to vadí** — rozhodčí ročníku v den regaty nechce vybírat ze seznamu;
  dnes se jede jedna zastávka seriálu (dvě souběžné na Orlíku nebývají).
- **Návrh** — u role na ročník vést *Velím regatě* v den regaty rovnou na
  dnešní zastávku; mimo den regaty dlaždici neukazovat vůbec (viz níž).

- **Nález** — dlaždice *Velím regatě* je na rozcestníku **celý rok**
  (`rozcestnik.ts`, `if (veliNekde(ja))`), a díky `kamRovnou` pořadatel jedné
  regaty skončí po spuštění v řízení i v lednu.
- **Proč to vadí** — mimo den regaty není co řídit: start, OCS, tresty, cíl
  dávají smysl jen na vodě. Přihlášky a směrnice jsou správa ročníku, a ta je
  na webu (rámec bod 7).
- **Návrh** — *Velím regatě* nabízet jen v den regaty (případně od večera
  před ní, kvůli kontrole přihlášek a stavby). Mimo něj pořadatel nemá nad
  podlahou nic a pravidlo jediné možnosti ho pošle na Sledování — což je
  přesně to, co by tou dobou dělal. Pravidlo se tím zpřesňuje, neruší.

- **Nález** — ukázkový režim je `Organizator` jednoho závodu, takže v ukázce
  je Sledování = řízení.
- **Proč to vadí** — ukázka slouží hlavně k předvedení rozhodčímu
  (Miloš 27. 10.); po změně výš se v ukázce řízení ukáže jen přes *Velím
  regatě* a jen „v den regaty" ukázkových dat. Ukázková data musí mít dnešek.
- **Návrh** — ukázkový závod datovat na dnešek (asi už je) a ověřit, že
  ukázka vede do řízení dlaždicí, ne Sledováním.

## B. Tři tečky

Odhad použití za sezónu je z praxe, ne z dat (data o klepnutích nemáme).

| Řádek | Verdikt | Proč (kdo a kolikrát za sezónu) |
|---|---|---|
| Přihlásit (vedle teček) | nechat | rámec bod 3 |
| Nová verze appky | nechat | podmíněná, každý pár krát |
| Domů | nechat | velitel z cíle zpět, denně v den regaty |
| Sledování | nechat | jediná cesta k výsledkům tomu, komu se rozcestník přeskakuje — i velitel po regatě |
| Moje lodě a posádka | nechat | kapitán/majitel: před sezónou a při změně posádky, 2–5× |
| Mám kód | přestěhovat do Účtu (přihlášenému), nepřihlášenému ho dělá tlačítko Přihlásit | jednou za telefon; přihlášenému je to šum |
| Klíč k lodi | sloučit do *Moje lodě a posádka* | jednou za sezónu, klíč patří k lodi; jachtař ho hledá u lodi |
| Záznam trasy | přestěhovat na *Jedu závod* (a do Moje lodě) | závodník ho zapíná v den regaty u své lodi; v tečkách ho nikdo nehledá |
| Účet a nastavení | nechat | zvuk na startu, oprávnění; 1–2× |
| Ukázkový režim / ukončit | přestěhovat do Účtu, oddíl *Vyzkoušet* | v sezóně ho použije Filip a nový rozhodčí jednou; ostatní nikdy. *Ukončit ukázku* ale musí být vidět, dokud ukázka běží — ten jediný řádek v tečkách nechat |
| Ukázka pro závodníka | přestěhovat do Účtu, *Vyzkoušet* | totéž, nábor posádek před sezónou |
| orlickypohar.klihovka.cz | nechat dole | fanoušek pro články, pořadatel pro správu; občas |
| Řádek s verzí | zrušit | verze je v Účtu; duplicita |
| Zavřít | nechat | na palubě v rukavicích je klepnutí vedle nejisté (dojem) |

Výsledek: **sedm řádků** místo čtrnácti (Domů, Sledování, Moje lodě a
posádka, Účet a nastavení, web, Zavřít; podmíněně Nová verze / Ukončit ukázku).

Co je na nabídce špatně mimo řádky:

1. **Nabídka nerozlišuje den regaty.** V den regaty potřebuje každá role
   jinou zkratku (velitel *Domů* = řízení, závodník záznam trasy); mimo něj
   nikdo nic z vody. Navrhuju nerozšiřovat tečky podle role, ale nechat to
   rozcestníku — tečky jsou režie.
2. **Ukázky vypadají jako běžné funkce.** Stojí mezi účtem a webem stejným
   písmem; jachtař, který na ně klepne, se odpojí od serveru v den regaty.
3. **Chybí cesta „zpět k řízení"**, až se A zavede — ta ale patří do
   čtenářské podoby regaty (pruh), ne do teček.
4. **Tři položky o lodi** (lodě, klíč, trasa) rozházené mezi pět řádků —
   jachtař je chápe jako jednu věc: moje loď.

## Co bych potřeboval vědět

- **Filip:** smí rozhodčí ročníku velet zastávce, na kterou nemá výslovné
  pověření, jen z role na ročník? (Na Orlíku vždy jen tam, kam ho seriál
  nasadí, nebo kdekoliv?) Podle toho „velí téhle regatě" u role na ročník.
- **Filip:** večer před regatou — chce velitel řízení už tehdy (kontrola
  stavby, přihlášek), nebo až ráno?
- **9-rizika:** stačí čtenářská podoba ze Sledování jako ochrana proti
  omylem spuštěnému startu, nebo chcete i potvrzení v řízení? (Panel startu
  se měnit nesmí — rámec bod 5.)
- **1-ergonomie:** kolik klepnutí stojí velitele cesta řízení → pořadí →
  řízení po poslední rozjížďce, když se pruh zavede?
- **4-jazyk:** jméno pruhu („Velíš této regatě — k řízení") a jestli *Moje
  lodě a posádka* unese i klíč a záznam trasy.

## Čeho se nedotýkám

Vzhledu a ovládání panelu startu, odpočtu, cíle s dojezdy a stavitele trati
(rámec bod 5, `AGENTS.md` pravidlo 7) — navrhuju jen podmínku, kdy se řízení
ukáže. Práv na serveru, webové správy ročníku, ani jmen kromě dotazu výš.
