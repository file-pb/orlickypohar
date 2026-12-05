# psycholog — kolo 1

## Co je dobře

1. **Úkony v přihláškách ročníku říkají následek, ne mechaniku**
   (`web/app/sprava/[serie]/prihlasky/page.tsx:54-95`). Třeba „Loď zmizí
   z pořadí… body se přepočítají. Výsledky zůstanou uložené a aktivací se
   vrátí.“ Ubírá to nejistotu přesně tam, kde je odpovědnost: rozhodčí ví,
   co udělal, a ví i to, že jde vrátit. Pod únavou je tohle první obrana
   proti chybě.
2. **Štítek „rozhodl rozhodčí“ a věta pořadateli „Změnit to může jen on“**
   (`prihlasky/page.tsx:262-267, 302`). Chrání autoritu rozhodčího
   a zároveň pořadateli říká, že tlačítko nechybí jeho vinou. Zmizelé
   tlačítko by si člověk vyložil jako vlastní chybu, takhle chápe proč.
3. **Uznání jde vzít zpět s povinným důvodem a pohár mezitím počítá ze
   starého snímku** (`vysledky/[zavod]/uznani.tsx:70-95`,
   `UznaniSprava.cs:214-238`). Rozhodčí, který se spletl, opravu
   zvládne, aniž by se mezitím rozsypalo pořadí. Snižuje to strach uznat,
   a ten strach by jinak vedl k odkládání.
4. **Převzetí velení startu jde kdykoli, se zápisem kdo a kdy**
   (`cil.tsx:377-390`). Počítá s krizí a zápis chrání při pozdějším sporu.
5. **Karta „Uznat výsledky“ v Co teď říká proč** (`[serie]/page.tsx:291-301`)
   — rozhodčí nenosí otevřené věci v hlavě a večer nic nezapomene.

## Co je špatně

### 1. Nástroj rozhodčímu slibuje, co kapitán nikdy neuvidí (R2) — ověřeno
- **Nález** — Rozhodčí čte u vrácení „Kapitán uvidí důvod a přihlášku
  opraví“ (`prihlasky/page.tsx:77`), u pole „Důvod (uvidí ho kapitán)“
  (`:340`), v hlášce po úkonu „Kapitán uvidí důvod“ (`:29`) a v Co teď
  „K doplnění u kapitánů: N“ (`[serie]/page.tsx:379`). Na straně kapitána
  ale stav přihlášky do poháru ani důvod nikde nestojí:
  `web/app/moje-lode/page.tsx` nemá stav ročníku ani `duvod`, appka
  (`app/src`) taky ne. Ověřeno grepem na `KDoplneni` a `duvod` mimo
  `sprava`.
- **Proč to vadí** — Oba čekají na toho druhého. Rozhodčí má v Co teď
  napsáno, že je na tahu kapitán, takže je v klidu. Kapitán neví nic,
  po týdnech volá a rozhodčí slyší výčitku za něco, co podle obrazovky
  vyřídil. Pro rozhodčího to znamená dvě ztráty najednou: konflikt, který
  nezpůsobil, a důvěru v nástroj („tvrdil mi, že to kapitán vidí“). Kdo
  jednou zjistí, že nástroj lže, začne si všechno ověřovat po telefonu
  a tím přijde o úsporu, kvůli které nástroj vznikl. Porušuje to vzor 5.
- **Návrh** — Dokud kapitán důvod u své lodi nevidí, ať obrazovka nic
  neslibuje. Jako první úkon kola dodat kapitánovi stav a důvod (závěr
  kapitána, bod 3), teprve pak větu vrátit zpátky.

### 2. Předání lodi: nejtěžší rozhodnutí, nejmenší ochrana (R3) — ověřeno
- **Nález** — *Předat loď žadateli* je plné tlačítko na jedno klepnutí,
  bez věty o následku a bez druhého klepnutí (`prihlasky/page.tsx:285-301`).
  Je to jediný úkon na stránce, který něco bere, a nemá to, co mají
  ostatní (`:46-52` výslovně říká „kroky, které něco berou, stojí za druhým
  klepnutím“). Server mění majitele, ale vazby dosavadního majitele nechává
  (`PrevzetiLodi.cs:193-213`), takže rozhodčí nemá jak poznat, co starému
  majiteli zůstane. *Zamítnout* nemá pole na důvod.
- **Proč to vadí** — Tady rozhodčí rozhoduje spor dvou lidí o majetek. Do
  toho, co dělá s jejich vztahem, nástroj nevidí. Při omylu (špatný řádek,
  večer, dvanáctá loď ve frontě) se nestane jen chyba v datech: rozhodčí
  osobně vzal loď člověku, který ji neprodal. Napravit se to dá jedině
  telefonem a omluvou. Zamítnutý kupec se nedozví proč, a tak volá. Porušuje
  to vzory 6 a 9.
- **Návrh** — Jeden úkon *Předat a schválit* (závěr kapitána, body 4–5)
  s větou psanou jmény: „Loď X přejde od A k B. A ji přestane spravovat,
  výsledky zůstanou lodi.“ K tomu druhé klepnutí a zápis, kdo a kdy.
  *Zamítnout* s důvodem, který žadatel uvidí.

### 3. Telefonát „proč nejsem v poháru“: rozhodčí obhajuje bez podkladu (R4) — ověřeno
- **Nález** — Přihlášky ročníku jsou skupiny podle stavu bez hledání
  (`prihlasky/page.tsx:208-229`), seznam *Lodě a kapitáni* je jen pro
  správce (`KapitanstviEndpoints.cs:81`). Hledat jménem kapitána nejde
  vůbec. Rozhodčí navíc neví, co kapitán zrovna vidí, protože podle nálezu 1
  nevidí nic.
- **Proč to vadí** — Hovor je sociální tlak: na druhé straně je naštvaný
  člověk a ticho při hledání vyznívá jako nejistota nebo vytáčka. Rozhodčí,
  který nenajde důvod do půl minuty, buď improvizuje (a slíbí, co pak
  nesplní), nebo ustoupí, aby měl klid. Obojí mu bere autoritu. Mluví-li
  oba jinými slovy pro tentýž stav, hádají se o slova místo o věc.
- **Návrh** — Jedno pole *Najít loď, plachtu nebo kapitána* nahoře na
  přihláškách ročníku. U řádku věta „Kapitán teď vidí: …“ stejnými slovy,
  jaká má on, ze slovníku (vzor 7).

### 4. Rozhodčí leží, pořadatel neví, komu volat (R14) — ověřeno
- **Nález** — Pořadatel bez práva uznat čte „Výsledky uznává rozhodčí
  ročníku; pořadatel jen tam, kde to regata povolí“ (`uznani.tsx:120`)
  a „uznává rozhodčí ročníku“ (`vysledky/[zavod]/page.tsx:201`). Nikde
  není jméno, telefon ani to, kdo a kde to „povolí“. Přepínače jsou
  v kalendáři (`kalendar/page.tsx:396, 416`), kam pořadatel nevidí.
- **Proč to vadí** — Nemocný rozhodčí dostane v sobotu ráno telefon a musí
  z postele najít přepínač, o kterém neví, kde je. Pocítí vinu, že regata
  stojí kvůli němu. Pořadatel je zase bezmocný před kapitány, kteří chtějí
  výsledky. Napětí vyrábí nástroj, ne lidé. Porušuje vzor 4.
- **Návrh** — Ve větě uvést jméno a telefon rozhodčího a říct, kdo může
  pořadateli zapisování a uznávání povolit. Rozhodčímu dát „předat tuhle
  regatu pořadateli“ jako jeden úkon na kartě regaty v Co teď, aby to
  zvládl z mobilu.

### 5. Úkony pravidlového okamžiku bez věty, jestli jdou vrátit (R8, R10)
- **Nález** — *Rozprava — otevřít den* a *Uzavřít závodní den*
  (`tracker/[zavod]/page.tsx:200-229`) jsou na jedno klepnutí a nikde
  neříkají, jestli a kdo je může vrátit. Na stránce stojí jen
  „Doposlat už nahrané body jde i potom“. *Přijmout trať* zamkne
  a zveřejní, také bez potvrzení (SCENARE R5, `TratEndpoints.cs`,
  podrobně neověřováno).
- **Proč to vadí** — Kdo neví, jestli jde krok vrátit, má dvě možnosti:
  klepnout s obavou, nebo krok odkládat. Ráno u rozpravy, kdy na něj čeká
  celá flotila, je odkládání horší. Přesně takový drobný strach
  z tlačítek pak rozhodčího vrací k papíru. (Dojem, podložený jen tím, že
  vratnost na obrazovce chybí.)
- **Návrh** — Pod každým úkonem, který zamyká, jedna věta ve tvaru
  z nálezu „Co je dobře 1“: co se stane, a jestli a kdo to vrátí.

### 6. Výjimky u stolu se řeší před frontou (R7) — z principu, kód neověřován
- **Nález** — Výjimky ve frontě (loď bez schválení, předání, sporná
  kategorie; dodatek kapitána UC7) se rozhodují u stolu před ostatními.
- **Proč to vadí** — Tlačí rozhodčího k ústupku („ať nezdržuju“)
  a kapitána k ponížení před soupeři; přetrvá to do protestů.
- **Návrh** — *Odložit k rozhodčímu*: loď čeká v pruhu se jménem, fronta
  jde dál, rozhoduje se stranou (vzor 8).

### 7. Oprava po uznání: kapitán dostane výsledek, nedostane důvod (R13) — ověřeno částečně
- **Nález** — Když se uznání vezme zpět, žádný push nejde
  (`UznaniSprava.cs:219-238`). Po novém uznání přijde „Opravené výsledky
  jsou znovu uznané“ (`Uznani.cs:121`), bez toho, co se změnilo. Pruh na
  výsledcích má řádek `oprava` (`pruh-uznani.tsx:24`). Jestli nese důvod,
  jsem neověřil.
- **Proč to vadí** — Kapitán, kterému oprava vzala místo, se to dozví
  z pushe bez vysvětlení a zavolá rozhodčímu večer domů. Důvod už je
  uložený (`HistorieUznani.Duvod`), jen k němu nedojde.
- **Návrh** — Na stránce, kam push vede, ukázat jednu větu „Opraveno:
  <důvod>“ z posledního vzetí zpět.

## Co bych potřeboval vědět

- **Filip / `3-ux`:** Je stav a důvod vrácení u kapitána rozpracovaný
  jinde? Pokud ne, nález 1 blokuje celou frontu lodí.
- **`5-jachting`:** Řeší se na Orlíku výjimky u stolu opravdu veřejně, nebo
  už dnes rozhodčí odchází stranou? Podle toho se mění váha nálezu 6.
- **`9-rizika`:** `PrevzetiLodi.cs:214-219` — `ExecuteUpdateAsync` mimo
  `SaveChangesAsync`; je předání jedna transakce?
- **`8-pr`:** Důvod opravy po uznání veřejně, nebo jen dotčeným?

- **Zpětná revize** (`role/ZPETNE-REVIZE.md`), závěr kapitána bod 3: druhá
  strana musí existovat *dřív*, než obrazovka rozhodčího slib vysloví.

## Čeho se nedotýkám

Počty klepnutí a `window.confirm` na vodě (`1-ergonomie`), vzhled štítků
a kontrast (`2-design`), přesná slova stavů (`4-jazyk`), pravidla protestů
a ZPJ (`5-jachting`), transakce a práva serveru (`9-rizika`). Rozhodnutí
z Rámce (uznání, voda, model rolí) neotvírám.
