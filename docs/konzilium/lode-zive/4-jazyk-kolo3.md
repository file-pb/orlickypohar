# 4-jazyk — kolo 3

## Rozhodnutí

- **H1: (a) „přestala se hlásit · 6 min".** Je to jediné jméno, které popisuje
  přesně definici z bodu 1 (hlásila se, teď ne) a netvrdí víc, než data vědí.
  „Mlčí na vodě" tvrdí, že loď na vodě *je*. „Tracker mlčí" dává poplachu
  stejný podmět jako klidným stavům, takže poplach nejde poznat podle
  mluvnice. Místo a stáří patří za jméno podle H4 (a): „přestala se hlásit
  · naposled u 3, před 7 min".
- **H2: (a) telefon.** Obrazovka už říká *Telefony na palubě*, *bez
  telefonu*, *Telefon je odepnutý*. Appka i klíče mluví o telefonu.
  „Tracker mlčí" vedle „bez telefonu" by byla dvě slova pro jednu věc
  na jednom řádku.
- **H3: (b).** Tlačítko má mít jedno sloveso. „Otevřít den a zamknout" jsou
  dvě, a druhé patří do věty následku, ne na tlačítko. Řádek uloženého
  nastavení ať použije slova z formuláře („posádky jen sebe · ven nic").
- **H4: (a).** Text u lodi, na kterou se čeká, je odpověď, se kterou se
  vyjíždí. U zdravé lodi je to šum a mapa ho řekne líp. Tvar je „u 3", nebo
  „mezi 2 a 3" se stářím. Bez trati „1,2 km JZ od startu", vždy s desetinnou
  čárkou.
- **H5: (a), (y).** Dvě věty o stavu téhož pole nad sebou si odporují
  („hlásí se 12" pod „data jsou 6 min stará"), a pak člověk nevěří ani té
  pravdivé (7-psycholog, kolo 2). Práh (y) je dojem: aby se věta neměnila
  při každém zaškobrtnutí sítě.
- **H6: (b), jen nenulové, ve tvaru „štítek číslo".** Skupina „čeká se na
  ni" z (a) slévá výstražný stav s klidnými, a to je přesně to, co bod 1
  zakazuje. U kódů má být štítek **„mimo závod"**, ne „kód". Sedm štítků se
  neukáže nikdy, protože nuly se skrývají.
- **H7: (a) „Lodě na vodě".** Skloňuje se a dá se zapojit do věty. Odpovídá
  otázce dne. Vejde se do úzké dlaždice (2-design: 12 znaků).

## Co nesmí spadnout pod stůl

Jméno se musí změnit všude najednou: `metadata.title` (dnes *Tracker regaty*),
nadpis, `nazev` i `uzky` v `co-smim.ts` a odkaz z karty přihlášek. Stejně
tak slovník stavů v `prihlasky/…/karta.tsx` („na trackeru ji nevidíme"),
jinak vzniknou dvě jména znovu. Věty následku s číslem („na vodě jsou ještě
3 lodě / je ještě 1 loď / je ještě 5 lodí") ať skládá jedna funkce
s tvary 1 / 2–4 / 5+, ne šablona s jedním tvarem.

## Výhrada

Kdyby H2 vyhrál *tracker*, musí to slovo platit všude: oddíl *Telefony na
palubě*, „bez telefonu", věty po odepnutí i appka. Míchat tracker a telefon
na jedné obrazovce zapisuji jako nesouhlas.
