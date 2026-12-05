# Konzilia po rolích — živé zadání a zpětné revize

Filip, 5. 12. 2026: *„Zadání pro další role nemusí být kratší, ale spíše bych
rád, abychom s každou další rolí vylepšovali naše zadání pro konzilia rolím
novým, a naopak retrospektivně se dokázali i vracet k vylepšení konzilií
rolí již prošlých. Takže i pro toto chci vytvořit prostor.“*

Cíl celé řady: u každé role (kapitán, rozhodčí, pořadatel, posádka, fanoušek,
správce) **přehlednost, jednoduchost, efektivita a polidštění** průchodů.
Doménu nepřestavujeme.

## Tři soubory, které žijí napříč rolemi

| Soubor | Co v něm je | Kdo ho mění |
|---|---|---|
| `ZADANI-ROLE.md` | Společné zadání pro konzilium nad jednou rolí: měřítka, vzory, slovník, co se už ví. Z něj se kopíruje `ZADANI.md` každého běhu. | moderátor po retrospektivě každé role |
| `RETROSPEKTIVY.md` | Po každé roli: co jsme se naučili o *zadání* a o *postupu*, co fungovalo, co chybělo. Jen se připisuje. | moderátor, po závěru role |
| `ZPETNE-REVIZE.md` | Fronta: co nové poznání znamená pro role, které už prošly. Položka = role, co přehodnotit, proč, stav. | kdokoli; vyřizuje se dávkou |

Každá role má svůj adresář (`../vstup-kapitana/`, později `../rozhodci/` …)
se ZADANI, koly a závěrem — ten se **nepřepisuje**, je to doklad běhu.

## Smyčka jedné role

1. **Zadání:** `ZADANI.md` role vznikne z aktuálního `ZADANI-ROLE.md`
   + specifika role (kdo to je, scénáře).
2. **Konzilium** (3 kola) → závěr → use casy s odsimulovanými průchody.
3. **Retrospektiva** (zápis do `RETROSPEKTIVY.md`):
   - co v zadání chybělo nebo mátlo odborníky,
   - jaké vzory se ukázaly obecné (stav na jednom místě, kontakt u „ozvi se“…),
   - co z toho přepsat do `ZADANI-ROLE.md`.
4. **Zpětný pohled:** projít předchozí role — mění nové poznání jejich závěr?
   Každá taková věc jde do `ZPETNE-REVIZE.md`.
5. **Zpětná revize** (dávkou, ne po kouskách): krátké konzilium nebo
   jedno kolo nad frontou, výsledek jako dodatek k závěru dané role
   (`ZAVER-dodatek-<datum>.md`), původní závěr zůstává.

## Po kapitánovi navíc (připomínka 4)

Dvě kola nad výsledkem kapitána: **zobecnit** do `ZADANI-ROLE.md`
a **ucelit grafiku a UX celé aplikace** (web, správa, appka) do jedné
sady vzorů. Ta sada je další živý soubor: `VZORY.md`.
