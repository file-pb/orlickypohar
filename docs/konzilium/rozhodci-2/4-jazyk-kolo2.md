# Názvosloví a čeština — kolo 2 (druhý běh)

## Kde ustupuju

**S8 — přijímám syntézu 5 + 1 + 7.** Můj nález 2 řešil pravdivost věty, ne
vlajku; odklad před startem (ZPJ 32.1) je věcně správně a přepínač „Tím
končí i den“ nad tlačítkem, které ho nejmenuje (7, nález 4), pod tlakem
nikdo nepřečte. Jazyková podoba k syntéze:
- **Nápis nese vlajku i její smysl slovy.** Samotné „N nad A“ si člověk
  ve člunu musí přeložit, samotné „jedeme domů“ zase ztratí vazbu na vlajku,
  kterou drží v ruce. Tedy:
  - před startem: *Odložit — AP* · *Odložit — AP nad H, další na břehu* ·
    *Odložit — AP nad A, dnes už nestartujeme*;
  - po startu: *Zrušit 1. rozjížďku — N* · *— N nad H, další na břehu* ·
    *— N nad A, dnes už nestartujeme*.
- **Přepínač konce dne odpadá**: volba „nad A“ *je* konec dne. Tlačítko
  pak zní *Zrušit a jet do přístavu — N nad A*. Ruší se tím i můj nález 11
  o samotném „konci dne“: *Jedeme do přístavu* zůstane jen jako výsledek
  volby nad A, žádné druhé jméno.
- **Chybí:** text pokynu posádkám pro všech šest voleb. Dávám ho do
  tabulky zpráv (pravidlo 4, níž) — jinak si ho autor vymyslí znovu.

**Pravidlo 6 — beru znění 4 + 9, jen s podmětem** (dnes věta nemá kdo/co):
„Výsledky mít nebude. Na vodě to zpět nevezmeš; večer ji na webu vrátit
jde, jen když má dojezdy.“

## Kde držím

**S7 — pohár má vlastní řadu slov. Je to upřesnění bodu 9, ne jeho otevření.**
Bod 9 jmenuje `Pozadavek`, `Prihlasena`, `Potvrzena` — všechno stavy lodi
**na regatě** (`StavUcasti`, `web/lib/prihlasky.ts:31`). O přihlášce do
poháru (`StavPrihlasky`, `prihlasky-rocniku.ts:26`) bod 9 nemluví vůbec,
slovník kapitána ji ale pojmenovává (*schválení / vrácení / odmítnutí*,
ZÁVĚR kapitána bod 6). Makety tuto mezeru zaplnily slovem regaty, takže
R06-M dnes říká v jedné kartě „V poháru *zapsaná*“ i „*čeká na zapsání*“
na regatu. Řada:

| `StavPrihlasky` | Štítek (kapitán, rozhodčí, veřejnost) | Úkon |
|---|---|---|
| `Ceka` | čeká na schválení | *Schválit {loď}* |
| `Schvalena` | v poháru | — |
| `KDoplneni` | vrácená k doplnění | *Vrátit k doplnění…* |
| `Odmitnuta` | odmítnutá | *Odmítnout…* |
| `Deaktivovana` | deaktivovaná (ne *neaktivní*) | *Deaktivovat…* / *Aktivovat* |

K mapě pěti významů od 2-design (jeho nález 4): **slovo je pevné, význam
(a barva) podle toho, kdo se dívá.** *Čeká na schválení* je u rozhodčího
„čeká na tebe“, u kapitána „čeká na druhého“ (s jménem rozhodčího podle
vzoru 4). Totéž už platí u regaty pro *čeká na zapsání*. Dvě řady se tedy
do mapy vejdou bez nové barvy. *Obnova*, *předání* a *host* jsou druh,
ne stav — souhlas s 2-design, bez barvy.
Přesvědčilo by mě: doklad, že kapitán „schválení“ a „zapsání“ nerozlišuje.

**S2 — hlasuji až podle změřeného čísla, jazykovou podmínku mám pro obě varianty.**
- **Když *Jedeme do přístavu* zavírá i sledování** (3-ux): jeden úkon.
  Webové *Uzavřít závodní den* pak zmizí, ne přejmenuje — dvě jména jedné
  věci jsou horší než dva úkony.
- **Když nezavírá** (1, 2, 5): dva úkony, ale druhý se **nejmenuje jako pár**
  k *Otevřít závodní den*. Nápis *Ukončit sledování poloh* s větou „telefony
  přestanou posílat polohu“. Pár *otevřít / uzavřít den* by sliboval, že
  *uzavřít* je konec dne, a ten to není.

**S9 — automatické DNF ne, dokud není okno v PS.** Jazykově: DNF napsané
lodi, která ještě pluje, je věta o faktu („nedokončila“), který neplatí.
Dialog bez okna:
„Ukončit 1. rozjížďku? Časomíra se zastaví. **Vlnka a Tučňák zůstanou bez
dojezdu** — kód (DNF, DNS, DNC) jim dáš večer na webu. Vlnka ještě jede?
Klepni *Zpět, nechat běžet* a zapiš dojezd.“
S oknem v PS (Miloš): „Okno pro dokončení vypršelo v 14:02. Vlnka
a Tučňák dostanou DNF“ + u každé lodi změna jedním klepnutím (5-jachting).

## Kde jsme se shodli
- **Pravidla 1–3, 5 a opravy textů v zápisu** — bez námitky. U pravidla 1 dodávám slovní polovinu:
  na místě prvního klepnutí stojí *Zpět, nechat …* s předmětem (vzor
  autora 3), nikdy holé *Zpět* nebo *Zpátky* (můj nález 5).
- **S1** — slova: *Převzít velení zpět…* místo *Vzít velení zpět*
  a schované v rozbalení s větou „jen po domluvě vysílačkou“ (7). Technickou
  syntézu (b)+(c)+(d) nechávám 3, 5, 9.
- **S3** — jazykově je jedno komu, pokud titulek nese název regaty a první
  věta důvod. Hlasovat budu za 8-pr: stejné publikum jako první uznání,
  jinak zůstane část lidí s neplatným číslem a bez vysvětlení.
- **S4, S5, S6, S10, S11** — mimo obor. **Nové scénáře** — bez námitky.

## Nové, co vylezlo z cizích posudků

**1. Věta v R03 slibuje text, který nemá kde žít** (3-ux: předání zruší
vazby, *Moje lodě* se z nich skládají, `VazbaKLodi.cs:138`). „Má od 13. 5.
nového majitele“ by tedy zmizelo spolu s lodí. Pravdivá varianta, dokud se
nepostaví místo: v druhém klepnutí rozhodčímu „Dosavadní posádce se loď
z Mých lodí ztratí hned, bez vysvětlení. Řekni jim to.“ — stejný vzor jako bod 0.

**2. R32 slibuje zprávu, kterou pevný text uznání neumí** (8-pr,
`Uznani.cs:120`). Spadá pod pravidlo 4: věta „uvidí to v jediné zprávě
s uznáním“ se smí napsat, jen když tabulka zpráv výjimku obsahuje.

**3. Návrh znění pro pravidlo 4 — tabulka zpráv navenek.** Pravidla textu:
titulek = název regaty; první věta = co se stalo a proč (zamčený displej
ukáže zhruba 40 znaků, dojem); čas vždy absolutní; nikdy „závodní komise“
(kapitán zná *rozhodčího*); žádný slib další zprávy, kterou tabulka nemá.

| Událost | Kanál | Text (titulek: název regaty) |
|---|---|---|
| odklad s časem | pokyn v appce + push | „1. rozjížďka odložena, nový start 11:30.“ |
| odklad bez času | pokyn + push | „1. rozjížďka odložena. Nový čas na vodě a v appce.“ |
| AP nad A / N nad A | pokyn + push | „Dnes už nestartujeme: nedostatek větru. Jedeme do přístavu.“ |
| N / N nad H | pokyn | „1. rozjížďka zrušena: {důvod}. Další start na vodě / další signály na břehu.“ |
| všeobecné odvolání | pokyn | „Všeobecné odvolání. Nový start 11:08.“ |
| zkrácení S | pokyn | „Zkráceno u Návětrné 1 — tam je cíl.“ |
| uznání | push | „Výsledky uznané, počítají se do poháru.“ + výjimka: „2. rozjížďka se do poháru nepočítá: trvala 15 minut.“ |
| nové uznání | push | „Opraveno: {důvod}. Výsledky znovu uznané.“ |
| vzetí uznání zpět | nic | (řádek „opravuje se“ s důvodem na webu) |
| nová verze směrnice | push přihlášeným | „Platí směrnice verze 3: {co se mění}. Verze 2 neplatí.“ |
| změna prvního znamení | push (pokud Filip) | „První vyzývací znamení v 10:30 místo 10:00.“ |
| zrušení regaty | push | „Regata {název} se nekoná: {důvod}.“ |

## Podmínka
Jedna mapa stavů **ve dvou řadách** (pohár a regata, S7), ze které čtou
všechny obrazovky, a tabulka zpráv z pravidla 4 ve stejném režimu: obě
hlídané testem, žádný literál stavu ani text zprávy mimo ně. Bez toho
se 84 maket po třech autorech rozejde ve slovech znovu, jako se rozešlo teď.
