# UX — kolo 3

## Rozhodnutí

- **α — hlas 1 (snímek).** Moje námitka padá, pokud platí podmínka
  2-designu: veřejná stránka regaty po dobu opravy ukazuje tutéž uznanou
  podobu jako pořadí poháru a rozpracovaná čísla vidí jen správa. Pro 3
  nehlasuju, protože by padla shoda „uznaná regata je zmrazená".
- **β — hlas 1 (zamyká konec dne, který klepne rozhodčí; zbytek zamkne
  uznání). Ustupuju.** Moje varianta stála na tom, že revize sady pozdní
  telefon zastaví. V kódu jsem ověřil, že nezastaví: cílovka na 409
  převezme revizi ze serveru a sadu pošle znovu
  (`cil.tsx:313-321`). DSQ, které rozhodčí v klubovně zapíše do
  otevřeného zápisu, by tak telefon pomocníka přepsal, aniž by to kdo
  viděl. Otisk v uznání by to chytil až u uznání, ne při přepsání.
  Pořadatelův konec dne nezamyká (moje podmínka z kola 2, přijatá).
- **γ — hlas 1 (popisek nad dnešní cestou).** Jedna cesta dat do výsledků.
  `KRevizi → Schvaleno` jen uznáním, takže opravu dokončí jeden člověk
  s rolí rozhodčího a pořadatel k tomu není potřeba. Původ změny u lodi ať
  nese volitelná věta u řádku s kódem (kolo 2, B). Je to poznámka
  k řádku, ne druhý záznam výsledku.

## Co nesmí spadnout pod stůl

1. **Oprava cílovky na 409 (`cil.tsx:313-321`) je předpoklad i pro β1/γ1,
   ne jen vada ve frontě.** Rozjížďka v `KRevizi` má otevřený zápis, takže
   bez té opravy pozdní telefon přepíše i DSQ zapsané přes „Zapsat
   rozhodnutí protestu".
2. **Snímek z α musí nést to, co ukazuje veřejná stránka regaty, ne jen
   body seriálu.** Jinak se podmínka 2-designu nedá splnit a stránka
   regaty s pořadím poháru si budou protiřečit (moje námitka z kola 2, C).

## Výhrada

Žádná, kterou by bylo nutné zapsat. Ústup v β je z doloženého důvodu,
ne kompromis.
