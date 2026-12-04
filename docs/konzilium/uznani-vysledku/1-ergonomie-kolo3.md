# ergonomie ovládání — kolo 3

## Rozhodnutí

- **α — hlas 1 (snímek).** Klepnutí stojí všechny tři cesty stejně. Rozhoduje
  zmrazení: karta uznané rozjížďky pak nemá žádný úkon, jen větu s odkazem
  na blok, a rozhodčí v klubovně nemá co omylem stisknout.
- **β — hlas 1 (zamyká konec dne, který klepne rozhodčí, zbytek zamkne
  uznání).** Můj ústup v kole 2 platil jen pod podmínkou, že revize sady
  zastaví pozdní telefon. Nezastaví: cílovka na 409 převezme revizi
  a pošle sadu znovu, až třikrát (`cil.tsx:313-321`, `KONFLIKTU_NEJVIC`).
  Na 400 ze zámku přestane (`Zapis.cs:188-195`). Na vodě to stojí nula
  klepnutí navíc, protože „Jedeme do přístavu" (2 klepnutí) klepne rozhodčí
  tak jako tak.
- **γ — hlas 1 (popisek nad dnešní cestou), s podmínkou jednoho toku.**
  Tlačítko „Zapsat rozhodnutí protestu" na kartě rovnou otevře zápis
  v `KRevizi` s předvyplněným důvodem. Pak loď, kód, uložit, tedy **nejvýš
  4 klepnutí bez psaní a bez návratu do návrhu**. Zamkne až uznání. Kdyby
  zůstala dnešní posloupnost (rozbalovač revize, psaný důvod, odeslat,
  otevřít zápis), je to ≈ 7 úkonů na protest a protest je v klubovně běžný den.
  Volba 2 by ušetřila jedno klepnutí, ale druhá pravda o výsledku za to nestojí.
- **δ — nehlasuju.** Beru větu, kterou napíše 4-jazyk, pokud se vejde do
  dvou řádků na 390 pt, vybírá se jedním klepnutím a čas doplní server.

## Co nesmí spadnout pod stůl

„Jedeme do přístavu" musí po přidání zámku zůstat **dvě klepnutí s frontou
bez signálu** (`index.tsx:446-450`, `konec-dne-fronta.ts`). Žádné potvrzení
zámku navíc a žádné čekání na odpověď serveru. Zámek je vedlejší účinek
úkonu, který rozhodčí dělá tak jako tak, a jeho věta (4-jazyk) se vejde do
dnešní plachty.

## Výhrada

Bez výhrady.
