# 3-ux — kolo 2

## Kde ustupuju

**C. Co čeká na API — ustupuji, s podmínkou.** V kole 1 jsem chtěl baterii
a cíl/vzdal odložit, protože jsem je bral jako jednorázově načtené. Moderátor
má pravdu: webová `/snimek` (`snimek/route.ts`) je náš route a smí skládat
polohy + klíče (s baterií a `sleduje`) + dojezdy a kódy běžící rozjížďky do
**jednoho** pětisekundového snímku bez změny kontraktu API. Tím odpadá můj
důvod a beru to do první stavby, včetně „v cíli · kód" (5-jachting má pravdu,
že bez nich obrazovka neodpoví na „kdo je venku").
Podmínka, bez které ustoupit nejde: **každá složka snímku nese svůj čas**
a selhání jedné složky se ukáže u ní („baterie z 10:31", „výsledky se
nedaří načíst"), ne tiše prázdným polem. Jinak jsme jen přestěhovali
zamrzlá data z patky stránky do souhrnu nahoře. A „v cíli" se bere **jen
ze zapsaného dojezdu**, nikdy z polohy u cílové čáry.

**E. Druhé klepnutí u rozpravy — přidávám se k 9-rizika, z jiného důvodu.**
Nejde mi o nevratnost, ale o srozumitelnost: rozprava je jediná chvíle, kdy
člověk potvrzuje nastavení, které dnes stojí jako samostatný formulář
s vlastním *Uložit* — a neuložená změna se rozpravou tiše ztratí (9-rizika,
nález 9). Druhé klepnutí s větou z **uloženého** stavu („Zamkne se: posádky
uvidí jen sebe, ven nic. Změnit") ukáže, co se právě zamyká. Na břehu to
stojí jedno klepnutí navíc jednou denně; 1-ergonomie to unese.

## Kde držím

**B. Pořadí a seskupení — držím minimum bez geometrie.** První obrazovka při
390 pt: (1) verdikt jednou větou, (2) pás počtů po stavech s piktogramem,
(3) jménem jen lodě, na které se čeká, seřazené od nejhoršího. Zdravé lodě
jménem ne (souhlas se 7-psycholog), ale celá listina je hned pod mapou —
komise je někdy potřebuje „odškrtat" všechny.
Skupiny *u startu · na trati · v přístavu* z první stavby **vyřadit**:
přístav regata nezná (otázka 5-jachting na Filipa) a „na trati" bez trati
nejde spočítat — právě v tom stavu, který jsme se v bodě 4 shody zavázali
podporovat. Obrazovka by pak nahoře tvrdila skupinu, kterou nemá z čeho
počítat. Stav lodi = trackerový stav × stav v rozjížďce; geometrie až
s přístavem v datech.
Flotila lodiček (2-design) ano, ale **pod** větou a počty, ne místo nich:
lodička 20 px nic neřekne bez legendy, číslo ano.

**F. Telefony — držím přesun do řádku lodi, odebrání pryč.** Z oddílu na
obrazovce dne zůstane jen **stav** v přehledu pole (bez telefonu,
odepnuto — kým a kdy, baterie) a **odepnout / připnout** v rozbaleném řádku
lodi. Odebrání vypustit (souhlas s 9-rizika): úkon, jehož následek sahá za
hranici obrazovky (loď, další regaty), je přesně ten, který uživatel
z obrazovky „dne regaty" nečeká. K 1-ergonomie (otázka z kola 1):
odepnutí **není tlačítko tahu nikdy** — je to oprava (cizí telefon, telefon
z jiné lodi), dělá se kdykoli, proto patří do detailu lodi, ne nahoru.
Za jízdy s větou 5-jachting „z téhle rozjížďky pak nebude stopa" a s textem,
že platí i pro další regaty, dokud ho nikdo nepřipne (9-rizika, nález 5).

**G. Jméno — hlasuji „Lodě na vodě", jedno všude.** Jméno má být otázka,
na kterou obrazovka odpovídá; po revizi je to „kdo je venku a hlásí se".
„Lodě živě" je podivná tvarem i významem (živě je režim mapy, ne obsah).
Trvám na jednom jménu i v `metadata.title` (dnes „Tracker regaty").

**A.** Jeden výstražný stav, ne víc; dokud server nedá příznak „v okně už
hlásila", „mlčí" výstražné není, jen stojí ve frontě první.

**D.** „Kde" z řádku vypustit; mapa ho nese, a bez trati se řádek obejde
bez něj. Jestli zůstane, jen vůči prvku trati (5-jachting).

## Kde jsme se shodli

Všech deset bodů shody beru, zvlášť 1, 4, 6, 7 a 10 — to byly moje nálezy
kola 1 a ostatní je našli nezávisle. K bodu 2 doplňuji fázi, kterou nikdo
nepojmenoval: **den regaty, den neběží, je po čase rozpravy** — to je stav
„na tebe se čeká: otevřít den" v hlavě obrazovky (varování 5-jachting,
nález 6), ne věta v oddílu na 974 px.

## Nové, co vylezlo z cizích posudků

1. **Zamrzlé stáří** (7-psycholog, 9-rizika) jsem v kole 1 přehlédl, ač
   jsem chválil „poslední dobrý snímek". Odpověď na otázku 9-rizika „jak
   to přebije zelenou flotilu": při selhání obnovy se **verdikt nahoře
   nahradí** větou „Data z 10:42 — před 6 min, spojení se nedaří", počty
   v pásu zešednou na „neznámo" a lodičky ztratí výplň. Ne dovětek vedle
   zelené — zelená zmizí. Práh: dvě nepovedené obnovy (10 s), aby jedno
   zaváhání neblikalo (otázka 2-design).
2. **„X z N má telefon" počítá odepnuté klíče** (9-rizika, nález 7) — jen
   potvrzuje, že ten oddíl má zaniknout a počet se brát ze snímku.
3. **`zbylo` z uzavření se zahazuje** (9-rizika, nález 4). Po přesměrování
   ho vypsat jako „na koho se čeká" fáze *uzavřeno* — rozjížďka zůstala
   otevřená je úkol, ne poznámka.
4. **Lodě bez klíče ve snímku jsou** (otázka 7-psycholog): `LodeAsync`
   (`PolohySprava.cs` ř. 489–500) vrací všechny účasti `Prihlasena|Potvrzena`.
   Tabulka tedy pole netvrdí falešně — jen nerozliší „bez telefonu".
5. **Rozhodčí, který není pořadatelem** (otázka 5-jachting): vidí totéž
   pole i mapu; na ose místo tlačítka *Uzavřít den* stav „uzavře pořadatel,
   nebo samo do 90 min po *Jedeme do přístavu*". Nemá na obrazovce prázdné
   místo po skrytém tlačítku.
6. **Vývěska a nastavení zůstanou** (otázka 4-jazyk), sbalené pod čarou
   jako řádek se stavem — proto „Lodě na vodě" sedí: nahoře je pole, ostatní
   jsou nástroje.

## Podmínka

Revize neobstojí, pokud horní souhrn kdykoli ukáže „v pořádku" z dat, která
nejsou čerstvá nebo se nepodařilo načíst — každé číslo nahoře musí mít čas
a při výpadku přestat být zelené.
