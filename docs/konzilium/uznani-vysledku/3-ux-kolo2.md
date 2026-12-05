# UX — kolo 2

## Kde ustupuju

- **A, okrajově (1-ergonomie 4):** v kole 1 jsem psal, že rozjížďka
  v `KRevizi` uznání blokuje. Ustupuju: uznání ji vyjmenuje v souhrnu
  a zamkne s ostatními, **pokud se od vrácení zápis uložil**. Blokuje jen
  revize, po které nikdo nic neuložil („3. rozjížďka vrácena v 17:05,
  od té doby beze změny"). Uznání je to ověření, kvůli kterému
  `Workflow.ProcNejde` krok `KRevizi → Schvaleno` dnes zakazuje
  (`Workflow.cs`, „Odsud se vrací jako návrh").
- **D (4-jazyk 5, 2-design 4):** jméno „Vzít uznání zpět", ne „zrušit".
  Místo v kartě rozjížďky místo tlačítka nahoře beru, podstatu ne (níž).

## Kde držím

**A. Žádný zámek pro člověka; zápis je otevřený až do uznání, uznání
zamkne všechno.** Proti 1-ergonomii 1 (zámek koncem dne):

- Zámek koncem dne zamkne zápis přesně před tou prací, kvůli které se
  do klubovny jede. Každé DSQ po protestu je pak zase revize, nebo nový
  úkon (B). Ergonomie sama počítá revizi s opravou na ≈ 6 úkonů.
- U regaty bez rozhodčího „Jedeme do přístavu" klepne pořadatel
  (`KonecDne.Smi`). Zámek by mu vzal zápis, a vrátit ho neumí, protože
  `KRevizi` dává jen rozhodčí (`Workflow.KdoSmi`). Papír z druhé lodě
  by pak opravoval Miloš z domova.
- Po „Ukončit rozjížďku" zůstává zápis otevřený záměrně
  (`VysledkyEndpoints.cs:164-171`); zámek koncem dne je týž problém později.
- Proti přepsání podle mě stačí: zámek řádku a revize sady při každém
  uložení (`ZapisSprava.cs:280-293`), odmítnutý start po konci dne
  (`KonecDne.ProcNejdeStartovat`) a zámek regaty při uznání (G). Zbývá
  jedna díra, a tu zavírám v „Nové" 1.
- **Když se rozhodne proti mně** (zámek koncem dne): pak musí platit B
  podle 7-psychologa, jinak je klubovna revize za revizí. K tomu zámek
  koncem dne jen tam, kde ho klepl **rozhodčí**. Pořadatelovo „Jedeme do
  přístavu" nezamyká.

**B. Rozhodnutí protestu se zapíše do otevřeného zápisu. Je to úprava
řádku, ne přechod stavu.** Fakt jsem ověřil: rozhodčí smí zápis uložit
(`Pomocnik.SmiZapsatVysledky`, `Pomocnik.cs:158-159`; `VysledkyEndpoints.cs:530`).
Přepnout `KRevizi → Navrzeno` ale smí jen pořadatel
(`VysledkyEndpoints.cs:662` volá `Workflow.KdoSmi`, kde `na: Navrzeno`
vrací `Role.Organizator`, a `Rozhodci` organizátora nepokrývá,
`Prava.cs:82-88`). **Psycholog má pravdu**, dnešní oprava po revizi
potřebuje druhého člověka. Podle Filipa (3. 12.) má Miloš obě role
„u většiny regat". U zbytku je to slepá ulička, a to je vada dnešního
kódu.

Psychologovi vyjdu vstříc v původu změny: řádek s kódem (DSQ, RDG…)
dostane volitelnou větu „po protestu …", vidět v souhrnu uznání
i veřejně (psycholog 4). Nový úkon ani stav to není. Vyhraje-li v A
zámek, beru jeho „Zapsat rozhodnutí protestu" celé.

**D. Vzít uznání zpět je úkon nad regatou, i když jeho tlačítko stojí
v kartě rozjížďky.** Proti 2-designu 4: rozbalovač „Vrátit k revizi"
s větou o celé regatě znamená, že jeden ovládací prvek dělá podle stavu
regaty dvě různé věci. A vede do `KRevizi`, tedy do slepé uličky z B.
Navrhuju tenhle tvar:

- U uznané regaty má karta rozjížďky místo „Vrátit k revizi"
  rozbalovač **„Vzít uznání zpět a opravit N. rozjížďku"**: povinný důvod
  a druhé klepnutí s větou následku pro celou regatu
  (`druhe-klepnuti.tsx`).
- Úkon zapíše zpětvzetí do historie uznání a otevře zápis té rozjížďky
  **rovnou** (`Navrzeno`, provede rozhodčí), bez `KRevizi` a bez
  pořadatele. Kolo pak končí novým uznáním.
- Úkony z tabulky 9-rizika, které „zruší uznání" (`DoSerie`, eliminace),
  vedou přes **tentýž** rozbalovač. Ty, které se „odmítnou", vrátí větu
  „Regata je uznaná. Nejdřív vezmi uznání zpět u rozjížďky, které se
  to týká."

**Když se rozhodne pro design:** ať po zpětvzetí rozjížďka aspoň
neskončí v `KRevizi` (slepá ulička z B).

**C (přizván): co se po dobu opravy ukáže veřejně.** Z UX vadí nejvíc
snímek naposled uznané podoby. Stránka regaty by ukazovala opravovaná
čísla a pořadí poháru ta stará, takže „na regatě jsem pátý a v poháru mám
body za třetí místo". Dva zdroje pravdy nejsou jen riziko dat (9-rizika 7),
čtenář je uvidí vedle sebe. Proto **třetí cesta moderátora**: seriál
počítá z živých dat a na stránce regaty i v pořadí poháru stojí stejný
pruh „Výsledky se opravují · 3. rozjížďka · od 15. 6. 10:20". Rozpracovaná
změna v seriálu je otázka minut a pruh ji přiznává. Vyndat regatu je druhá
volba: konzistentní, jen hrubší. Výklad 90.3(c) nechávám jachtingu.

## Kde jsme se shodli

Body 1–8 potvrzuju. K bodu 6: „bez dojezdu" = žádný výsledek
s `PoradiVCili` ani `DojezdV`; ta uznat nejde. Pořadí bez časů uznat jde
jen po výslovném zkrácení lhůty (9-rizika 5a, `Protesty.cs:62-64`).

## Nové, co vylezlo z cizích posudků

1. **Uznání musí nést revize sad, které rozhodčí v souhrnu viděl.** Moje
   varianta A nechává jednu díru: fronta z telefonu pomocníka se zpožděním
   **projde**, pokud mezitím nikdo jiný neuložil. Revize, od které vyšla,
   je pak pořád aktuální (`ZapisSprava.cs:293`), takže se čísla změní mezi
   přečtením nahlas a klepnutím. **Návrh:** druhé klepnutí pošle revizi každé rozjížďky ze
   souhrnu. Server pod zámkem regaty odmítne, když se kterákoliv posunula:
   „2. rozjížďka se změnila v 18:12 (zápis z telefonu Jany). Zkontroluj
   souhrn a uznej znovu." Vzor revize u zápisu o patro výš; platí i pro
   zámek koncem dne, fronta dorazí i po něm.
2. **Odpověď 9-rizikům (co uvidí zapisovatel, když sadu odmítne zamčená
   rozjížďka).** V mé variantě se to stane jen po uznání.
   `Zapis.ProcNejdePrepsat` (`ZapisSprava.cs:286`) dnes vrací větu
   o stavu. Po přestavbě musí říct, kdo a kdy zamkl a co dál:
   „Výsledky regaty uznal rozhodčí v 18:40, tenhle zápis se neuložil.
   Zůstává v telefonu, ukaž ho rozhodčímu." Jestli ji `outbox.ts` po
   odmítnutí drží, jsem neověřil — 9-rizika.
3. **Slepá ulička z B platí i bez přestavby**: oprava je `KRevizi →
   Navrzeno` i pro rozhodčího ročníku, jako `ZrusitSmiIRozhodci`.

## Podmínka

1. **Rozhodnout A dřív, než se kreslí obrazovka správy.** Na A visí, jestli
   karta rozjížďky má ještě nějaký úkon kromě oprav (ptala se ergonomie)
   a jestli vznikne úkon z B. Kreslit dřív znamená kreslit dvakrát.
2. **Nikde po přestavbě nesmí oprava vést přes `KRevizi → Navrzeno` jen
   s pořadatelem.** Ať se A rozhodne jakkoli, každá cesta k opravě musí jít
   projít jedním člověkem s rolí rozhodčího. Jinak oprava po protestu
   neprojde u regaty, kterou Miloš vede bez role pořadatele.
