# názvosloví a čeština — kolo 2

## Kde ustupuju

- **E, první slovo: beru „předběžné"** (5-jachting, 2-design, návrh).
  Je to ustálený protějšek *provisional*, závodníci ho znají a říká přesně,
  co ta čísla jsou. Můj střet s „průběžným" se dá odstranit z druhé strany:
  **„průběžné" zmizí ze všeho, co se týká jedné regaty**, a zůstane jen
  seriálu, kde platí doslova (sezóna běží). Konkrétně:
  - nadpis tabule *„Průběžné pořadí / Konečné pořadí"*
    (`tabule/vysledky.tsx:119`) se nahradí stavem regaty, viz texty níž;
  - volba procesního děje *„Kdy ukazovat průběžné výsledky"*
    (`sprava/[serie]/kalendar/page.tsx:370`) dostane slovo „předběžné".

  Bez toho by na tabuli stálo „Průběžné pořadí · předběžné".
- **A: tlačítko „Zamknout zápis" stahuju.** Ve variantě, kterou podporuju
  níž, samostatný úkon nad rozjížďkou není, takže nepotřebuje jméno.

## Kde držím

### A. Co zamyká zápis: **žádný zámek do uznání** (3-ux)
Jazykově je to jediná varianta, která do slovníku nepřidá nic:
rozjížďka má „zapisuje se" a pak „uznáno", jeden okamžik, jedno slovo.
- **Proti návrhu:** šesté „uzavření", obrácené proti cílovce (kolo 1, 1).
- **Proti konci dne** (1-ergonomie): zámek se schová do věty, kterou
  rozhodčí čte jako „končíme na vodě". *Jedeme do přístavu* by musel
  dostat druhou větu následku (*„Zápisy dnešních rozjížděk se zamknou"*).
  Konec dne jde navíc vrátit (`DELETE …/konec-dne`,
  `KonecDneEndpoints.cs:91`), a „vrátit konec dne" nikdo nečte jako
  „odemknout zápis", ať by to odemykalo, nebo ne.
- **Když se rozhodne proti mně:** platí varianta konce dne a *Jedeme do
  přístavu* dostane větu o zámku. Uznání pak v souhrnu vyjmenuje, co zamyká
  navíc (1-ergonomie 4): *„Zamknou se i 2. a 3. rozjížďka, které jsou
  otevřené."* Rozhodnutí visí na odpovědi 9-rizika o frontě z telefonu,
  ne na jazyku. Pokud revize sady pozdní frontu nechytí, ustupuju
  ke konci dne.
- **Věta v cílovce se opravuje v každé variantě** (`cil.tsx:770`, dnes
  nepravda): *„Časomíra se zastaví. Dojezdy a kódy jde dál dopisovat."*

### D. Jméno: **„Vzít uznání zpět"**, ne „zrušit"
- 3-ux a 7-psycholog píšou „Zrušit uznání". „Zrušená" je v projektu
  rozjížďka, která se nejela (`vysledky.ts:85`), a regata, která se
  nekonala. Z „zrušeného uznání regaty" se v řeči stane „zrušená regata".
- **Tvar: samostatný úkon nad regatou** (3-ux, 7-psycholog), ne cesta přes
  kartu (2-design). Důvod jazykový: tlačítko pojmenovává svůj předmět.
  „Vrátit k revizi" na kartě 3. rozjížďky jmenuje rozjížďku, takže věta
  následku o celé regatě na něm stojí proti vlastnímu nápisu. Úkon nad
  regatou se jmenuje podle toho, co dělá s regatou.
- Texty: tlačítko **„Vzít uznání zpět"**, věta následku *„Výsledky regaty
  Jarní vítr budou zase předběžné. Důvod se uloží."* Na kartě uznané
  rozjížďky místo revize věta *„Regata je uznaná. Opravit jde až po vzetí
  uznání zpět."*
- **Když se rozhodne proti mně** (tvar podle designu): rozbalovač na kartě
  pak *„Opravit (vezme zpět uznání regaty)"*, ne „Vrátit k revizi".

### E. Druhé slovo: **„uznané"**, ne „oficiální", ne „konečné"
- Jedno slovo od tlačítka po push: rozhodčí *uznal*, divák vidí *uznané*.
  Při „oficiální" by týž fakt nesl dvě slova, každé na jiné straně.
- Uznání se dá vzít zpět (D). „Uznání vzato zpět" je věcná věta.
  „Výsledky přestaly být oficiální" zní jako skandál a k předběžným
  číslům zpětně přilepí nálepku „neoficiální", což nejsou.
- „Konečné" jen konečnému pořadí ročníku (`karusel-poradi.tsx:79`).
- **Když se rozhodne pro „oficiální":** platí všude, na tlačítku taky
  („Vyhlásit výsledky jako oficiální"). Dvě slova pro jeden úkon ne.

**Texty pro dvojici předběžné / uznané** (390 pt, nejdelší řádek ~40 znaků):

| Místo | Předběžné | Uznané |
|---|---|---|
| Pruh webu a appky | **Předběžné výsledky** · Po protestech se ještě mohou změnit. | **Uznané výsledky** · Uznal rozhodčí, so 14. 6. v 18:40 |
| Nadpis tabule | Předběžné výsledky · odjeto 3 rozjížďky | Uznané výsledky · 3 rozjížďky |
| Varování tabule | *„Výsledky ještě nejsou uznané. Čísla se mohou změnit."* (místo „N z M potvrzeno") | — |
| Pořadí seriálu | pod nadpisem *„Počítají se regaty s uznanými výsledky."*, u regaty *„Jarní vítr: výsledky ještě nejsou uznané"* | — |
| Push (titulek = jméno regaty) | žádný (shoda 2) | *„Výsledky jsou uznané. Počítají se do poháru."* |
| Opakované uznání (G) | — | *„Opravené výsledky jsou znovu uznané."* |

Regata bez rozhodčího: *„Uznal rozhodčí ročníku podle hlášení pořadatele
(jméno)."* Oprava po uznání podle C: drží-li seriál uznanou podobu,
*„Výsledky se opravují (3. rozjížďka). V poháru zatím platí uznané ze
so 14. 6."* Při vyndání *„… Do poháru se do nového uznání nepočítají."*
Ve správě tlačítko **„Uznat výsledky regaty"**, ve druhém klepnutí
s předmětem *„Uznat výsledky regaty Jarní vítr"*. Návrh 5-jachting
*„Protesty jsou vyřízené — uznat výsledky regaty"* nebrat: na 390 pt se
zalomí do tří řádků a tvrzení o protestech patří do věty souhrnu
(shoda 3, text 3-ux 8), ne na tlačítko.

## Kde jsme se shodli

- Shody 1–8 potvrzuju. K větám, které v nich stojí, jen jazyk:
  odmítnutí další rozjížďky má znít *„Regata je uznaná. Další rozjížďku jde
  ohlásit až po vzetí uznání zpět."* a regata bez dojezdu *„V regatě nikdo
  nedojel, takže není co uznat. Nekonala-li se, zruš ji v kalendáři."*
- Veřejně dva stavy regaty (2-design 2): předběžné a uznané.
- „Konečné" po uznání ne (kolo 1, nález 3), nikdo neoponoval. G beru.

## Nové, co vylezlo z cizích posudků

- **Při variantě A „žádný zámek" se mění význam štítku `Schvaleno`.**
  Na `Schvaleno` se pak dostane jen uznáním, takže dnešní „zapsáno"
  (`vysledky.ts:67`, `tabule/vysledky.tsx:21`) bude lhát. Štítek musí být
  „uznáno" na obou místech. Starý JS to neohrozí: appka stav nečte
  (7-psycholog 4) a tabule je web.
- **Fakt k B je ověřený.** `Workflow.KdoSmi` dává přechod na `Navrzeno`
  pořadateli (`Workflow.cs:113`) a komentář u `ZrusitSmiIRozhodci` výslovně
  říká, že `Rozhodci` nepokrývá `Organizator`. Rozhodčí, který není
  pořadatelem regaty, tedy zápis po revizi sám neotevře. Jazykově k tomu:
  rozbalovač revize má nadpis *„Co je špatně"*. Ať B dopadne jakkoliv,
  rozhodnutí protestu se tímhle úkonem zapisovat nemá. Při variantě 3-ux
  se zapíše rovnou do zápisu. Při variantě 7-psychologa se úkon jmenuje
  **„Zapsat rozhodnutí protestu"** a slovo „revize" zůstane jen chybám.
- **2-design 5 píše veřejně „Uznání zrušeno 15. 6."** Podle D:
  *„Uznání vzato zpět 15. 6. — opravuje se 3. rozjížďka."*

## Podmínka

1. **Slovník je součást zadání stavby, ne úklid po ní.** Patří do něj
   oprava věty v cílovce (`cil.tsx:770`) a všechna místa z kola 1, nálezu 6.
2. **Dvojice předběžné / uznané platí jen se zmizelým „průběžným" na úrovni
   regaty** (tabule, kalendář). Jinak se „předběžné" brát nemá a platí můj
   původní pár „průběžné / uznané".
