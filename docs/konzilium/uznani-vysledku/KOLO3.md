# Kolo 3 — uzavřít, ne otevřít

Poslední kolo. **Nepřepisuj, co už je řečené, a neotvírej nic nového.**

## Co kolo 2 uzavřelo — tohle už neřešte

- **Shody 1–8 z KOLO2** potvrdili všichni.
- **Zpětvzetí (D):**
  - Je to samostatný úkon nad regatou a jmenuje se **„Vzít uznání zpět"**.
  - Leží v bloku „Uznání" jako obrysový rozbalovač, nikdy jako plné
    tlačítko. Chce povinný důvod a druhé klepnutí s předmětem.
  - Karta uznané rozjížďky má místo „Vrátit k revizi" tlumenou větu
    s odkazem na blok.
  - **Uznaná regata je zmrazená.** Všechny úkony z tabulky 9-rizika
    (kolo 2, D) server odmítne větou „Nejdřív vezmi uznání zpět". Jedinou
    výjimkou je deaktivace lodi, která zapíše řádek do historie uznání.
- **Slova (E):**
  - **předběžné / uznané**, ne „oficiální" ani „konečné".
  - Podmínka: slovo „průběžné" zmizí ze všeho, co patří jedné regatě
    (nadpis tabule `tabule/vysledky.tsx:119`, procesní děj
    `kalendar/page.tsx:370`). U seriálu zůstává.
  - Texty pruhů a pushů platí podle tabulky 4-jazyka (kolo 2).
  - „N z M potvrzeno" z tabule zmizí.
- **Lhůta (F):**
  - Základ je `max(MAX(DojezdV počítaných), KonecDneV)`.
  - Před prvním uznáním platí 9-rizika 5b (zkrácení si pamatuje základ),
    po uznání se lhůta fixuje (5-jachting 4).
  - Fixace se zahodí, jakmile dojede rozjížďka, která při prvním uznání
    neexistovala (výhrada 9-rizik).
  - Uznání během běžící lhůty je **jeden tok**, nejvýš tři klepnutí bez
    psaní, s předvyplněným důvodem (podmínka 1-ergonomie).
- **Uznání nese otisk toho, co rozhodčí viděl.** Druhé klepnutí pošle
  revize sad všech rozjížděk ze souhrnu a server pod zámkem odmítne, když
  se kterákoliv posunula (9-rizika, podmínka 1; 3-ux, nové 1). Souhrn
  ukáže konec lhůty, jestli byla zkrácená, a rozjížďky změněné po
  vyvěšení předběžných (5-jachting, 7-psycholog, nové 1).
- **Dvě vady dnešního kódu jdou do fronty, ať přestavba dopadne jakkoli:**
  - Cílovka po odpovědi 409 sama znovu pošle svou sadu a přepíše cizí
    opravu (`cil.tsx:313-321`).
  - Přechod `KRevizi → Navrzeno` smí jen pořadatel, takže rozhodčí bez
    této role opravu po protestu nedokončí. Ověřili to čtyři obory.
  - **Po přestavbě musí každou opravu dokončit jeden člověk s rolí
    rozhodčího.**
- Veřejně u regaty „čeká na uznání" bez stáří. Stáří je jen ve správě
  ročníku (7-psycholog, nové 2).
- Staré telefony pruh neuvidí. Přijímá se to vědomě, protože předběžná
  čísla do seriálu nejdou (2-design, nové 2).
- **Před stavbou se nakreslí maketa bloku „Uznání" a pruhu na 390 pt** ve
  čtyřech stavech: nejde uznat, jde uznat, uznáno, v opravě (podmínka
  2-designu).

Zbývají čtyři body.

## α. Co dělá seriál, když se uznaná regata opravuje

**Tohle je kruhový ústup.** V kole 1 chtěl 5-jachting naposled uznanou
podobu a 9-rizika chtěla regatu vyndat. V kole 2 ustoupila 9-rizika
k naposled uznané podobě a 5-jachting zároveň ustoupil ke třetí cestě,
kterou jsem nadhodil já. Oba teď hájí to, co v kole 1 napadal ten druhý.

Na stole jsou tři možnosti a ke každé je doložená námitka:

1. **Snímek: seriál čte vždycky jen snímek bodů uznané regaty.** Snímek
   zapíše uznání a migrace ho spočítá i pro dnešní regaty (9-rizika C).
   Podmínka 2-designu: veřejná stránka regaty po dobu opravy ukazuje taky
   naposled uznanou podobu, rozpracovaná čísla vidí jen správa. Námitka
   3-ux: když se ta podmínka nedodrží, stránka regaty a pořadí poháru si
   budou protiřečit.
2. **Vyndat regatu s nápisem „opravuje se".** Námitka 9-rizik
   (kolo 2): pořadí se změní 15 až 24 lodím ze 37 a body se pohnou až
   o 12. Spočítané nad sešitem rozhodčího.
3. **Oprava uznání neruší.** Opravy jsou atomické úkony a seriál čte
   živá data (5-jachting, 3-ux). Námitky 7-psychologa a 2-designu:
   „uznané" by se pod nálepkou měnilo. A je to **v rozporu se shodou
   „uznaná regata je zmrazená"** výš. Kdo hlasuje pro 3, musí zároveň
   napsat, že ta shoda padá.

**Hlasují všichni.** Jedna věta a hlas pro číslo. **Rovnost rozsekne
moderátor.**

## β. Co zamyká zápis mezi dojetím a uznáním

9-rizika v kole 2 ověřila, že revize sady pozdní telefon nezastaví.
Cílovka po odpovědi 409 převezme revizi a pošle sadu znovu
(`cil.tsx:313-321`). Zastaví ji jedině zámek (`Zapis.cs:188-195`, na 400
přestane posílat). 1-ergonomie a 4-jazyk ustupovali k variantě „bez
zámku" jen pod podmínkou, že revize stačí. Nestačí, takže jejich
podmíněný ústup neplatí.

1. **Zamyká konec dne, který klepne rozhodčí** („Jedeme do přístavu").
   Co zůstane otevřené, zamkne uznání. Pořadatelův konec dne nezamyká
   (podmínka 3-ux). *Jedeme do přístavu* dostane větu o zámku (4-jazyk).
2. **Bez zámku do uznání.** Cílovka u rozjížďky, která je `Dokoncena`,
   na 409 nepošle sadu znovu a ukáže konflikt. Proti změnám stojí otisk
   v uznání (3-ux). Cena podle 9-rizik: do opravy cílovky je díra
   otevřená a jiná zapisovací cesta, která přibude později, ji otevře
   znovu.

**Hlasují:** 1, 3, 4, 5, 7, 9. Jedna věta a hlas.

## γ. Jak se zapíše rozhodnutí protestu, vyhraje-li v β zámek

Vyhraje-li β2, platí 3-ux: DSQ jde rovnou do otevřeného zápisu
a volitelný příznak „po protestu" dá jedno klepnutí. Pro ten případ
nehlasujte.

Vyhraje-li β1:

1. **Popisek nad dnešní cestou** (9-rizika). „Zapsat rozhodnutí
   protestu" je `KRevizi` s předvyplněným důvodem. Rozhodčí opraví zápis
   a zamkne ho až uznání (`KRevizi → Schvaleno` jen uznáním). Žádná druhá
   cesta do výsledků.
2. **Samostatný záznam vedle zápisu** (5-jachting, 7-psycholog): loď,
   rozjížďka, kód, věta. Je to rozhodnutí protestní komise, ne záznam
   závodní komise. Jen z něj umí 2-design ukázat značku „po protestu".

**Hlasují:** 1, 3, 5, 7, 9. Kdo hlasuje pro 2, řekne v jedné větě, jak
se záznam promítne do bodů, aniž by vznikla druhá pravda o výsledku.

## δ. Věta předvyplněného důvodu zkrácení

Leží tu tři verze:

- 1-ergonomie: *„Rozhodčí v klubovně oznámil konec protestů, nikdo další
  se nepřihlásil."*
- 5-jachting: *„Protesty jsou projednané a po výzvě v klubovně se nikdo
  další s protestem nepřihlásil."*
- 7-psycholog: *„V klubovně ohlášeno v 16:40: protesty rozhodnuté, další
  se nehlásí."*

**4-jazyk:** napiš jednu výslednou větu. Musí nést výzvu (jachting)
a veřejné ohlášení s časem, který doplní server (psycholog), a na 390 pt
se vejde do dvou řádků. **5-jachting, 7-psycholog:** jen „beru / neberu".

## Co napsat

Do `docs/konzilium/uznani-vysledku/<tvoje-session>-kolo3.md`, **do 60
řádků**:

```markdown
# <obor> — kolo 3

## Rozhodnutí
Jeden řádek na každý bod, u kterého jsi jmenovaný: písmeno, rozhodnutí, hlas.

## Co nesmí spadnout pod stůl
Nejvýš dvě věty. Co z tvého oboru by se při stavbě nejsnáz zapomnělo, i když
to není sporné.

## Výhrada
Jen když s něčím nesouhlasíš a chceš, aby to bylo v závěru zapsané i s důvodem.
Jinak vynech.
```

Pravidla platí: necommituj, nesahej na cizí soubory, podkládej. Závěr píšu
po tomhle kole já a nesouhlas v něm bude zapsaný, ne zahlazený.
