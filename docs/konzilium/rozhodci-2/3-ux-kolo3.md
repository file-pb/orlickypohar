# 3-ux — kolo 3 (druhý běh)

## Rozhodnutí
- **A: A2.** Ustupuji od výjimky pro startovní člun. Když na něm sedí oba,
  domluví se přímo. Platné znamení dávají vlajky, ne klakson (5-jachting),
  takže okamžité troubení skoro nic nepřinese. Za cenu, že by se pootevřel
  Rámec 3, to nestojí.
- **B: B1.** Kódy se v appce zapsat nedají (`web/lib/kody.ts:23`), takže
  slib „změníš u každé lodi“ by na vodě neplatil. Loď bez kódu jako
  podmínka uznání zajistí, že na ni večer nikdo nezapomene.
- **C: C1.** Formulář s pěti výsledky bez samostatného záznamu protestu by
  stranám slíbil oznámení, které by se nikam neuložilo
  (`web/lib/protest.ts:10-13`). Upozornění „soudíš vlastní rozhodnutí“ má
  oporu v datech už teď.
- **D: D1.** Vrácení zrušené rozjížďky mění pořadí všem. Důvod vybraný ze
  dvou je pro protějšek doklad „proč“ a rozhodčího stojí jedno klepnutí,
  nic se nepíše.
- **E: E1.** „Posádky uvidí novou trať hned“ po vyzývacím znamení slibuje
  něco, co pravidla nepustí (ZPJ 27.1). Fronta by navíc přijetí doručila
  ještě později. Lepší je odmítnout to větou hned.
- **Shody 1–8:** bez námitky. Body 3, 6 a 8 jsou naplnění mých nálezů
  z kola 1.

## Co nesmí spadnout pod stůl
Co obrazovka slíbí protějšku nebo co „počká ve frontě“, musí server přijmout
podle času klepnutí, i když rozjížďka mezitím skončila. Odmítnutý úkon
zůstane vidět s větou proč. Zpráva navenek existuje jen tehdy, když je
v tabulce zpráv. Jinak se z „neztratí se“ a „kapitán uvidí“ stane nepravda
na obrazovce, tedy krok 0, který jsme v prvním běhu zrovna mazali.

## Výhrada
Podepisuji s podmínkou: dřív, než se začne stavět, budou mít stav bez
signálu nakreslený makety appky k trati na vodě, jejichž úkon vidí posádky:
přijetí trati (R21), přestavba (R22) a zkrácení (R09-A-Zkratit). Dnes je
mají jen se signálem. Převzetí, odklad, zrušení a nová loď (R23, R24, R28)
ho nakreslený mají.
