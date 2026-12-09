# Bezpečnost a rizika — kolo 4

## Hlasování

**H1: N.** Pořadí z rizik bylo od kola 3 N ≥ T > Ř. (T) měřením projde
(~370 pt od panelu startu), ale (N) nemá co měřit ani co pokazit při
příští úpravě čtenářské obrazovky. Řízení se pak otevře jen na místě,
které se podle velení jmenuje, a vstup do nevratných úkonů nepřibude.

**H2: zdržuji se.** Je to věc jazyka. Riziko vidím jen v tom, aby se
nepřejmenovávala pilulka *velíš ty* / *Převzít velení?* v kotvě, a to
nenavrhuje ani jedna varianta.

**H3: P+S.** Chybový stav (nouzové spuštění, chyba kontroly, odmítnutá
aktualizace) je přesně ten, kdy telefon jede na starém JavaScriptu.
Šedý popis pod *Účtem* ho nese, ale nikdo ho tam nečte. Rozsvícený řádek
nahoře je silnější ochrana a mojí podmínce z kola 3 vyhoví, pokud stav
bere z `stavJs` / `verzeKratce`, ne z vlastní kopie pravidel.

## Co nesmí spadnout pod stůl

Požadavky na API (druhé *Spustit* nad běžící procedurou, *Spustit*
a *Pojede se další?* jen ve dnech regaty, odložit a odvolat jen po převzetí
velení) jsou jiný řez a jiné nasazení než appka, a proto se odloží jako
první. Bez nich je celá změna jen přísnější obrazovka nad serverem, který
start pořád posune. Kontrolu `prekazkyRestartu` musí dostat **oba** směry
přepínače ukázky: vstup v Účtu i *Ukončit ukázku* v tečkách.

## Výhrada

Závěr nepodepíšu, pokud požadavek 8a (`Procedura.ProcNejde` odmítne
*Spustit* nad rozjížďkou s běžícím odpočtem, `Procedura.cs:151`) skončí
jen jako „navazující práce" bez vlastního úkolu. Je to chyba, která
existuje už dnes, nezávisle na rozcestníku, a test na ni chybí
(`ProceduraTests.cs:166` hlídá jen stav `Probiha`).
