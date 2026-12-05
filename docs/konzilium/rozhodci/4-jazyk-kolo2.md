# Názvosloví a čeština — kolo 2

## Kde ustupuju

**E / `Potvrzena` — od 5-jachting přijímám *prezenci* jako kořen.** Moje
*na místě* bylo nové slovo navíc; slovník kapitána už *prezenci* má
(*Potvrdit prezenci*, *Zrušit prezenci*, `prihlasky.ts:41`,
`prihlasky/[zavod]/page.tsx:890`). Štítek tedy **po prezenci**. Ne
*prezentovaná* — v obecné češtině „prezentovat“ znamená předvádět.

**E / `Pozadavek` — ustupuju od *nová přihláška*.** Funguje jen z pohledu
rozhodčího; kapitán svou přihlášku za „novou“ nepovažuje. Jachtingovu
stavbu „čeká na …“ beru, sloveso ne (viz Kde držím): **čeká na zapsání**.
Jedno slovo pro kapitána i rozhodčího, říká, na koho a na co se čeká (vzor 4).

**E / `Zrusena` — ustupuju od *Loď odřekla*.** Nový pojem kvůli jednomu
tlačítku je proti měřítku jednoduchosti. Štítek zůstává **odhlášená**
(kapitán sám říká „odhlásit loď“), tlačítko **vždy s předmětem**:
*Odhlásit {loď}*. Srážku s *Odhlásit se* z účtu to řeší stejně dobře.

**C — od 5-jachting přijímám *otevření závodního dne*.** Rozprava je jen
jeden z důvodů a druhý den regaty se nekoná; slovo *Rozprava* na tlačítku
by druhý den lhalo. Tlačítko a karta Co teď: **Otevřít závodní den**,
pod ním malým „obvykle na rozpravě“. Karta *Otevřít den rozpravou*
(1-ergonomie) proto ne. Pár k němu je *Jedeme do přístavu*; dnešní
*Uzavřít závodní den* v trackeru přejmenovat na *Přestat zaznamenávat
polohy* (můj nález 10) — jinak budou dva „konce dne“. Jestli smí den
otevřít appka prvním vyzývacím znamením, je věcná otázka, ne moje.

## Kde držím

**E / `Prihlasena`: *zapsaná*, ne *přihlášená* (proti 5-jachting).**
1. *Přihlášená* platí o každém stavu — i loď, která čeká, je přihlášená.
   Štítek, který nerozliší stav od ostatních, nic neříká. Dnešní veřejný
   nadpis „Přihlášené, ještě ne na listině“ (`sekce-lode.tsx`, 8-pr nález 3)
   je přesně ta záměna.
2. Na webu je *Přihlásit se* = vstoupit do účtu (`/prihlaseni`); třetí
   význam téhož slovesa na jedné obrazovce.
3. *Zapsaná* je ze závěru kapitána (bod 6, Rámec 4) a navazuje na úkon
   *Zapsat do startovní listiny* — štítek a sloveso jsou jedno slovo.
Přesvědčilo by mě: doklad, že kapitáni na Orlíku *zapsaná* nechápou
(5-jachting / Miloš), ne obecná oborová zvyklost.

**E / výsledky: dvě slova o platnosti — *předběžné* a *uznané*.**
- Pro kapitána, veřejnost, tabuli i appku jen tahle dvě (+ *zrušená*
  u rozjížďky). *Potvrzeno* a *u rozhodčího* z obrazovky pryč: *potvrzeno*
  se srazí s prezencí a nikdo nepozná, jestli je víc, nebo míň než
  *uznáno*; *u rozhodčího* (`tabule/obrazovka.tsx:864`) zní jako „čeká“.
- Ve správě navíc stav zápisu: *zapisuje se · zamčeno · opravuje se ·
  zrušená*. *V revizi* nahradit *opravuje se* i u chyby v zápisu — 5-jachting
  ji sám pojmenovává jako opravu (ZPJ 90.3(e)), sedí to.
- 8-pr potvrdil, že appka slova *předběžné/uznané* vůbec nezná (grep
  `uznan|předběž` prázdný). Bez nich slovník napříč rolemi neexistuje.
Přesvědčilo by mě: scénář, kde rozhodčí potřebuje odlišit *potvrzeno*
od *uznáno* — v kole 1 ho nikdo nepřinesl.

**E / sloveso *zapsat*, ne *přijmout* (proti 5-jachting „čeká na přijetí“).**
*Přijmout* už nese *Přijmout trať* (`TratEndpoints.cs`, R5) — úkon
rozhodčího s jiným následkem (zamkne a zveřejní). Dvě „přijetí“ v jedné
regatě jsou jazyková past.

**Výsledný návrh k hlasování v kole 3 (E):**

| Stav (model) | Štítek všude | Tlačítko |
|---|---|---|
| `Pozadavek` | čeká na zapsání | — |
| `Prihlasena` | zapsaná | *Zapsat* / *Vrátit mezi zapsané* |
| `Potvrzena` | po prezenci | *Potvrdit prezenci* / *Zrušit prezenci* |
| `KDoplneni` | vrácená k doplnění | *Vrátit k doplnění…* |
| `Zrusena` | odhlášená | *Odhlásit {loď}* |
| `Nedostavila` | nedostavila se (ve výsledku DNC) | *Nedostavila se* |
| `Vyloucena` | vyloučená z regaty | *Vyloučit…* |
| výsledky regaty | předběžné / uznané | *Uznat výsledky regaty* |
| zápis rozjížďky (jen správa) | zapisuje se · zamčeno · opravuje se · zrušená | |

*Vyloučená z regaty*, ne „ze závodu“ — v aplikaci je *závod* = regata jen
v kódu; na obrazovce platí *regata* a *rozjížďka*. Rozlišení vyloučená ≠ DSQ
≠ DNE od 5-jachting beru beze změny.

## Kde jsme se shodli
- **Shoda 1** — moje slovo: věta o druhé straně až s obrazovkou druhé strany;
  do té doby „řekni mu to sám — {jméno, telefon}“. Karta *K doplnění* se
  ve *Vyřídit přihlášky* nepočítá a v Co teď stojí jako „čeká na kapitána“
  (dnešní „K doplnění u kapitánů“, `[serie]/page.tsx:379`, je dobrý základ).
- **Shoda 2–7** — souhlas; u 4 s přejmenováním výš (C).
- **B** — jazyk až po faktu. Věta „z účtu mu nic nezmizí“ (3-ux) i výčet
  ztrát (9-rizika) se smí napsat, až to změří v kódu. Dnešní hláška „Je teď
  její majitel“ je dvojznačná bez ohledu na výsledek: jména, ne *žadatel*.
- **D** — formulace 3-ux „Zapisuje: … · Uznává: …“ v řádku regaty beru;
  je to věta, ne nový pojem. Úkon *Zastoupit na této regatě* by potřeboval
  předmět (koho kým) — *Svěřit regatu {jméno}* je jasnější, rozhodne věcně D.
- **F** — vyloučenou loď veřejně neukazovat (8-pr): dnešní nadpis nad ní
  lže („ještě ne“ — už nebude). Důvod vzetí uznání zpět: kde se ukáže, ať je
  to věta rozhodčího, ne technická poznámka.
- **G** — jazykově jen: *Schválit obnovy ({N}): {jména}* — výčet je
  podmínka, číslo samo je slepé razítko. Zda vůbec, nechávám 1 a 9.
- **H, I** — mimo obor.

## Nové, co vylezlo z cizích posudků
1. **„Trest — nevykonán“ lže posádce** (5-jachting nález 2, `ukazka.ts:191`,
   `api.ts:430-435`): prázdné `vykonanoV` znamená „nikdo nezapsal“, ne
   „neudělal“. Štítek **oznámen**, nikdy *nevykonán*, dokud to nikdo nezapsal.
2. **Push „Opravené výsledky jsou znovu uznané“** (`Uznani.cs:121`, 8-pr
   a 7-psycholog) neříká, co se změnilo. Návrh věty: „{regata}: opravené
   výsledky — {důvod rozhodčího}.“ Kam vede, řeší 3-ux.
3. **„Rozhodčí ročníku“ × „pořadatel jen tam, kde to regata povolí“**
   (`uznani.tsx:120`, 7-psycholog): pořadatel čte zákaz bez jména.
   Věta s osobou: „Uznává {jméno rozhodčího}, {telefon}.“

## Podmínka
**Jedna mapa stavů, ze které čte správa, veřejný web, tabule i appka,
a test, který jiný literál stavu na obrazovce nepustí** (`slovnik.test.ts`
rozšířit o vzory ze závěru kapitána bod 6 a o *Požadav*, *žadatel*,
*potvrzen* mimo prezenci a e-mail). Dnes se stavy jmenují na pěti místech
a každý můj nález z kola 1 vznikl tam, kde si někdo napsal vlastní řetězec.
Bez toho se slovník, o kterém se v kole 3 hlasuje, do měsíce rozejde.
