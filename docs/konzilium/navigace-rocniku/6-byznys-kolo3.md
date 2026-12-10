# 6-byznys — kolo 3

Bez prohlížeče. Ceny jsou dál dojem (vývojář + agent, s testy a slovníkem).

## Rozhodnutí

- **H1: (a).** Formulář termínu už existuje a jen se přestěhuje do zavřeného
  oddílu. Pata okna (b) je druhá cesta k témuž zápisu, odhadem 2–3 h navíc.
  Push sledujícím po změně termínu odjeté regaty je otázka na Filipa, ne na
  navigaci. Zavřený oddíl ten úkon od ruky odsune dost.
- **H2: (a), ustupuju.** Lednová dávka osmi regat za 8 klepnutí místo 32 je
  jediný úkon, který se dělá hromadně přes celý ročník. Jedno místo zůstane,
  když pata okna potvrzení přestane nabízet. Cena ~1 h, tlačítko už
  v Kalendáři je.
- **H3: (a).** Úkon se jen přestěhuje, ~1 h, a model se nemění. (b) je
  oborově správně, ale je to změna modelu za 4–6 h, o kterou zadavatel
  nežádal. Patří do doby po sezóně, jestli ji Filip bude chtít.
- **H4: (b).** Stojí 0 h a server regatu po dvou dnech zavře sám. Úkon,
  který se dělá ~8× za sezónu a dožene se sám, nestojí za stavbu nového kroku
  v Dni regaty.
- **H5: zdržuji se.** Mezi jmény není rozdíl v ceně. Návrh *Lodě v poháru*
  z kola 1 stahuju, oddíl čekajících lodí by pod ním lhal (4-jazyk, 5-jachting).
- **H6: (a).** Co teď je místo, kde je fronta a kde se člověk se záložkou
  „Výsledky — správa" dočte slova „výsledky". Záložku má jednotka lidí,
  takže cílová adresa je levná volba v obou směrech. Prázdné Co teď je
  vada Co teď (viz níž), ne důvod přesměrovat jinam.

**Přepočet podle shody 1–7 a hlasování:**

| Etapa | Obsah | Cena | Termín |
|---|---|---|---|
| 1 | zrušit Zápis výsledků; kotva `#lod-{id}`; přejmenovat tab přihlášek a přebarvit ho (shoda 6) | ~3 h | prosinec |
| 2 | Regaty: aktuální nahoře, zavřený oddíl, úkony podle shody 3–4 a H1–H3, odkazy, zkouška přesměrování i s dotazem | ~9–11 h | **před lednovou dávkou** potvrzení termínů |
| 3 | Lodě: jeden řádek na loď, detail na API přihlášek, „Co se nedá vrátit" | ~8–12 h (9-rizika: bez plného přepisu jde o 6 h) | do 28. 2. |

Celkem **~20–26 h**, zhruba čtvrtina kapacity do 15. 5. Etapa 2 musí být
hotová před lednovou dávkou potvrzení termínů. Když nebude, dávka
proběhne ve starém Kalendáři a H2 se zaplatí až za rok. Za sezónu se smí
odložit jen etapa 3, protože po etapě 1 je slovo „Přihlášky" pryč i bez ní.

## Co nesmí spadnout pod stůl

Akce se musí po zápisu vracet na nové adresy a stará adresa musí přesměrovat
i s dotazem, a to v témže commitu, který tab ruší. Tichá ztráta hlášky
o odmítnutém zápisu je jediná chyba v celé věci, která stojí víc, než kolik
ušetří. Vada Co teď s druhou regatou téhož víkendu (`page.tsx:271–274`) se
opraví tak jako tak, mimo tuhle práci, ale ne až po sezóně.
