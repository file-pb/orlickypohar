# Tab Oprávnění v kartách

Schválil Filip 16. 12. 2026 (*„Ano, předej"*) nad obrázky v téhle složce.
Staví se po NA14. Lidé a počty na obrázcích jsou vymyšlené.

![Oprávnění](1-opravneni.png)
![Telefon, vpravo Oprávnění](2-telefon.png)

## Teď a návrh

| Teď | Návrh |
|---|---|
| Formulář nahoře, místo se vybírá v seznamu | *Přidat člověka* na kartě, místo je předvyplněné |
| Regata bez lidí se nevypíše | ukáže se a řekne, že nemá pořadatele |
| Tabulka lidí a rolí pro každé místo | karta místa: kdo je v které roli |
| Kdo se přihlásil a roli nemá, je v tabulce účtů | oddíl *Čekají na roli* s tlačítkem *Dát roli* |
| Vysvětlení rolí a účty rozbalené | sbalené dole, i se záznamem úkonů |

1. **Karta celého ročníku** má správce, rozhodčí a editory, případně
   i pořadatele na celý ročník. Karta regaty pořadatele a editory,
   a ukáže i jinou roli, pokud ji u regaty někdo má.
2. **Pás** *Regaty · pořadatele mají N z M*. Pořadatel znamená roli,
   ne jméno pořádajícího klubu pod názvem regaty.
3. **„Chybí pořadatel"** v rámečku má jen nejbližší regata, ostatní jen
   *nikdo*. Do červeného čísla na tabu se to nepočítá.
   Chybějící editor upozornění není.
4. **Odebrání** je po klepnutí na jméno: druhé klepnutí s větou následku,
   pak *Vrátit roli* v hlášce, jako dnes. Na obrázku to není nakreslené.
   E-mail člověka je vidět tamtéž.
5. **Zrušené a odjeté regaty** se do *chybí* nepočítají.

## Co se nemění

Kdo smí udělit a odebrat kterou roli, poslední správce, API. Stránka
nabízí jen to, co server pustí: rozhodčí u celého ročníku nic neudělí.
Oddíly s účty jsou jen pro toho, komu server seznam vydá.

## Na co pozor

- Bez javascriptu: předvyplnění jde adresou (`?zavod=`). E-mail do adresy
  kvůli *Dát roli* nedávej, použij id účtu.
- Hláška po chybě odkazuje na `#ucty`; sbalený oddíl se musí otevřít.
- Po chybě musí zůstat vyplněné, co člověk napsal.

## Hotovo, když

- čistá funkce skládá karty z oprávnění a má testy na regatu bez lidí,
  víc lidí v roli a roli na celý ročník;
- v prohlížeči sedí pohled správce i rozhodčího, udělení, odebrání
  a vrácení, 375 px i šířka, oba vzhledy.
