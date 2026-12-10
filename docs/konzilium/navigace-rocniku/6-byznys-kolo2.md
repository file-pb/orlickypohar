# 6-byznys — kolo 2

Bez prohlížeče, nic jsem neměřil na obrazovce. Ceny jsou dál **dojem**
(vývojář + agent, s testy a slovníkem); řádky kódu jsou z `wc -l` v kole 1.

## Kde ustupuju

### D. Tvar seznamu lodí: ustupuju 7-psychologovi, 1-ergonomii a 2-designu
Moje „dvě části pod sebou" je nejlevnější, ale za tu cenu nic nedostaneme.
Rozhodl argument 7-psychologa, se kterým jsem v kole 1 nepočítal: **dvě sekce
na ~11 displejích jsou horší než dva taby**, protože tab aspoň řekne „jsi
jinde". Slepenec ~9 000 px (1-ergonomie: 6 207 + 2 873) by tedy za 6–10 h
zhoršil to, co dnes funguje. To je nejhorší možná investice: platit za regresi.

Beru proto **jeden řádek na loď** (z řádku Lodí, 51 px) a všechny úkony
v detailu lodi (`?lod=` už existuje), nahoře jen lodě, které na někoho čekají.
Nová cena **~10–14 h** místo 6–10: řádek i detail existují, stěhují se do nich
formuláře přihlášek. Patku „Co se nedá vrátit" (9-rizika) beru do téže
práce, karta se stejně přepisuje; navíc to stojí ~2 h.

**Nouzová varianta se mění.** Kdyby se plné sloučení do sezóny nestihlo,
nestavět slepenec, nechat dva taby a udělat jen dvě levné věci:
1. přejmenovat tab „Přihlášky ročníku" podle bodu C (slovo „Přihlášky" pak
   zůstane jen v okně regaty, shoda 3), **~1 h**;
2. kotva `#lod-{id}` u odkazu „posádka a kapitán →" (1-ergonomie nález 4:
   detail se otevře 3,3 obrazovky pod místem klepnutí), **~15 min**.

Na otázku moderátora k 1-ergonomii: **ano, kotva patří do první etapy.**
Je to nejlepší poměr v celé věci, čtvrt hodiny proti 3,3 obrazovky posunu
u každého otevření lodi.

## Kde držím

### A. Jedno místo pro každý úkon (přizván k ceně)
Nový důvod proti kolu 1: **kroky stavu už dnes bydlí na dvou místech.**
Kalendář je kreslí na kartě (`kalendar/page.tsx:546–566`) a okno regaty
v patě pod každou dlaždicí (`stav-regaty.tsx`, `sVpred`, `PataRegaty`).
Přesunout je z Kalendáře na řádek v Regatách znamená **zdvojení zachovat**,
jen ho přestěhovat. Nejlevnější i nejčistší řešení je kroky na seznamu
**smazat**, nic nového nestavět.

Navrhované rozdělení, s cenou:

| Úkon | Jediné místo | Cena |
|---|---|---|
| založit regatu / akci | *Regaty*, sbalené „Nová regata" nad seznamem | stěhování formuláře, v ceně bodu 2 z kola 1 |
| termín a údaje | *Regaty*, `<details>` na kartě té regaty; u uzavřených uvnitř sbaleného oddílu „Odjeté" | totéž, formulář se jen přestěhuje |
| potvrdit termín, vypsat, odjeto, zrušit | okno regaty, oddíl „Stav regaty" (už je) | **0 h**, jen smazat z karty |
| zveřejnit ročník | patka *Regat*, druhé klepnutí (9-rizika nález 6) | ~1 h |

Co to stojí: *Odjeto* a *Potvrdit termín* dostanou o jedno klepnutí víc
(1-ergonomie: 2 → 3). Kolikrát za rok: potvrzení termínu ~8× v předsezóně,
odjeto ~8× za sezónu, to je **~16 klepnutí ročně** pro jednotky lidí. Proti
tomu stojí menší kód, žádný druhý zdroj pravdy a 9-rizika nález 4 (krok vpřed
na sousední kartě je jediná realistická cesta ke špatné regatě) vyřešený bez
práce. Plné tlačítko na řádku aktuální regaty (1, 2) by stálo ~2 h v kódu,
ale hlavně by vrátilo dvě místa pro jeden úkon. Kvůli tomu konzilium vzniklo.

**Proti 2-designu:** úprava termínu odjeté regaty v patě okna regaty je další
formulář na dalším místě, ~2–3 h a druhá cesta ke stejnému zápisu. Sbalený
oddíl „Odjeté" v Regatách výjimku schová stejně dobře a nic nestojí.

**Proti 5-jachtingu, jen v čase:** „vypsat = zveřejnit dokument Vypsání" je
oborově správně, jenže je to **změna modelu** (stav `Vypsany` svázaný
s dokumentem, API, `PLAN.md`, testy), odhadem 4–6 h, a o to zadavatel nežádal.
Teď úkon nechat v „Stav regaty", který stojí i pod dlaždicí *Vypsání*.
Svázání stavu s dokumentem ať je samostatná věc po sezóně, pokud ji Filip chce.

### F. Pět tabů
Držím, nikdo neobhajoval víc ani míň. Peníze to nemění: počet tabů vypadne
z toho, co se ruší, a nic se kvůli němu nestaví.

## Kde jsme se shodli
- Všech šest shod z KOLO2.md podepisuju beze změny.
- Shoda 6 (akce se vracejí na nové adresy v témže commitu, přesměrování
  i s dotazem, 9-rizika nález 1) je **podmínka hotového**, ne vylepšení.
  V ceně bodů 2 a 3 je, k odhadu přidávám ~1 h na zkoušku v `web/testy/`.
- 3-ux nález 5: výpadek jednoho zdroje dat neshodí celou stránku Regat.
  V ceně, jen se nesmí vynechat.
- 7-psycholog nález 5: jedno počítadlo lodí v jedné ose. Nic to nestojí,
  když se seznam staví z jednoho API (shoda 4).

## Nové, co vylezlo z cizích posudků

1. **Otázka z kola 1 na 3-ux (B), zodpovězená z kódu:** pořadatel vidí
   v *Co teď* vrácené výsledky. `[serie]/page.tsx:235–236` pustí úkol
   „Opravit vrácené výsledky" každému, kdo `smi` Organizator k té regatě.
   Rozhodčí má vlastní frontu (`kPodpisu`, ř. ~308). Zrušení *Zápisu
   výsledků* tedy nikomu cestu nevezme, pokud pověření na celý ročník
   v `smi` pokrývá i jednotlivou regatu. **3-ux, potvrď ten předpoklad.**
2. **Přechodová věta po přesměrování** (7-psycholog nález 4) má smysl jen
   na jednu sezónu. Cena ~30 min, ale **musí mít datum konce**, jinak z ní
   bude trvalý proužek, o kterém nikdo neví, proč tam je. Beru ji s podmínkou,
   že se smaže po první regatě 2027.
3. **Opravy textů, které odkazují do Kalendáře** (4-jazyk: 14 míst;
   1-ergonomie nález 6, s kotvami `#termin-…`), patří do téhož commitu jako
   zrušení tabu. Odhadem ~1 h. Odložit je znamená poslat lidi přesměrováním
   na vršek seznamu.
4. **Nedělat teď:** přebarvení stavů (2-design nález 4: odjetá a potvrzená
   mají stejný rám), výměna tokenů tlačítek (2-design nález 2) a hláška
   o lodi bez posádky (4-jazyk nález 6). Všechno jsou platné nálezy, ale ne
   zdvojení. Patří do revize webu, ne sem, jinak práce naroste o třetinu.

### Přepočtené pořadí a cena

| Pořadí | Úkon | Cena | Termín |
|---|---|---|---|
| 1 | zrušit *Zápis výsledků*, přesměrování na *Co teď* | ~2 h | prosinec |
| 1b | kotva `#lod-{id}` + přejmenování tabu přihlášek | ~1,5 h | prosinec |
| 2 | *Kalendář* do *Regat* podle tabulky A, odjeté sbalené, odkazy, zkouška přesměrování | ~8–10 h | do 31. 1. |
| 3 | jeden seznam lodí, úkony v detailu, patka nevratných | ~12–16 h | do 28. 2. |

Celkem **~24–30 h** místo 14–20 z kola 1. Rozdíl dělá bod 3, ze kterého jsem
ustoupil. Pořád to je pod čtvrtinou kapacity do 15. 5. **Bod 3 je jediný,
který se smí odložit za sezónu.** S etapou 1b je zmatek se slovem
„Přihlášky" pryč i bez něj.

## Podmínka
**Nestavět sloučené Lodě jako slepenec dvou stránek pod sebou.** Když na
jeden řádek na loď nezbude čas, zůstanou dva taby s přejmenováním a kotvou.
Slepenec stojí hodiny a výsledek je horší než dnešek.
