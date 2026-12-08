# 1-ergonomie — kolo 3

## Rozhodnutí

- **α — hlas 3 (přijmout obě, nesloučit).** Svou možnost 1 opouštím: námitka
  7 a 9 platí, při rozhodování podle pořadí může spadnout pravá trasa. Pak by
  nápravu musel udělat člověk na jiné lodi, a to je ergonomicky nejdražší
  cesta. Cena možnosti 3 je v krocích pořadatele, proto podmínka: odepnutí
  špatného klíče musí být **jedno klepnutí přímo z řádku „dva telefony, dvě
  místa“** v přehledu klíčů, bez hledání klíče v jiném seznamu. Oba telefony
  přitom ukážou viditelný stav (shoda A).
- **γ — hlas 3 (věta hned, heuristika až z ostrých dat).** Věta „Dnes posíláš
  za A“ na kartě závodníka stojí 0 kroků a stojí na místě, které už existuje
  (`zavodnik.tsx` ř. 271–290). Heuristiku nelze postavit bez dat a čekat na
  ni nemá nic jiného.
- **δ — souhlas s pořadím 1–4. Bod 5: odložit.** Přesun osoby přidává
  pořadateli úkon u stolu a na trasu nemá vliv (3-ux). Dokud nepřinese
  trasu za správnou loď, je to jen práce navíc v nejrušnější chvíli.

## Co nesmí spadnout pod stůl

QR regatového klíče **nahradí** *Kód do posádky* na kartě prezence
(`karta.tsx:663–681`), takže tam zůstane jedna cesta k telefonu. Hlavní úkon
*Na místě* zůstane jedním klepnutím mimo rozbalovač (`karta.tsx:466–469`,
`515–528`) a nic z bodů 2–4 se mezi něj a pořadatele nevloží.
