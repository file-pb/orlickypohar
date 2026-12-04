# bezpečnost a rizika — kolo 3

## Rozhodnutí
- **α — hlas pro 1 (snímek).** Seriál i veřejná stránka regaty čtou po celou
  dobu opravy tentýž snímek. Je to výstup bodování (`BodyVRozjizdce` po
  rozjížďkách a body regaty po lodích), spočítaný stejnou funkcí jako
  pořadí. Podmínka 2-designu tím platí, protože stránka regaty i pořadí
  poháru čtou z jednoho zdroje, a námitka 3-ux odpadá. Rozpracovaná čísla
  vidí jen správa. Varianta 3 by shodila shodu „uznaná regata je zmrazená".
  Moje tabulka (kolo 2, D) by pak neplatila a tichá změna pod nálepkou
  „uznané" by byla zpátky.
- **β — hlas pro 1 (zamyká konec dne rozhodčího, zbytek zamkne uznání).**
  Revize sady pozdní telefon nezastaví (`cil.tsx:313-321`), zámek ano
  (`Zapis.cs:188-195` vrátí 400, `cil.tsx:326-330` přestane posílat). Zámek
  navíc chrání i před zapisovací cestou, která přibude později. Oprava
  cílovky ji neochrání.
- **γ — hlas pro 1 (popisek nad dnešní cestou), s rozšířením pro 2-design.**
  Úkon „Zapsat rozhodnutí protestu" smí v **téže transakci** uložit vedle
  zápisu i poznámku o původu (loď, kód, věta), aby šla ukázat značka
  „po protestu". Body se ale počítají **jen ze zápisu**. Bodování poznámku
  nečte a uznání odmítne, když kód v poznámce nesedí s kódem v zápisu.
  Bez téhle kontroly je samostatný záznam (varianta 2) druhá pravda
  o výsledku.

## Co nesmí spadnout pod stůl
Všechny cesty, které mění sadu regaty, mají nejdřív zamknout `Zavody`
a potom `Rozjizdky`, vždy podle `Id` vzestupně. Seznam je v kole 2, *Kde
jsme se shodli*. Nejsnáz se zapomene na `PrepniStavAsync`, které dnes
nezamyká nic (`VysledkySprava.cs:221`), a na deaktivaci lodi a import,
které zamykají víc regat najednou, takže při jiném pořadí hrozí deadlock.
Seriál se smí přepnout na snímky až tehdy, když je zelený test, že pořadí
nad sešitem rozhodčího vychází před migrací i po ní stejně, a to v obou
místech zároveň (`PoradiEndpoints` a `KalendarSprava.VPoharu`).
