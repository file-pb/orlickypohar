# 2-design — kolo 3

## Rozhodnutí a hlas

- **H1 — (b), bez Přípravy.** Kruh na ose má smysl, jen když ho vyplní
  vlastní doklad. Kontroly přípravy jen upozorňují (uzavřeno v kole 2), takže
  Přípravu i Rozpravu vyplní tentýž doklad, otevřené okno. Dva kruhy, které
  se překlopí vždy naráz, jsou jeden kruh, který nic neříká. Filipovo
  „předtím, než otevřu den" je obsah zastávky Rozprava, dokud svítí.
- **H2 — (a), v průvodci.** Druhé klepnutí *Uznat* kreslí tytéž dlaždice
  `.rz-pd` jako brána. Úkon má jedno místo, komponenta taky, a odpadne
  klepnutí za den.
- **H3 — (a), každý den.** Osa bez koncového stavu nechá den vizuálně
  otevřený, i když je hotový. V nevyhlašovacím dni má Hotovo ikonu `hotovo`,
  `pohar` dostane až poslední den po uznání. Den regaty je jen hlavička
  („1. den ze 2"), takže druhý kruh pro regatu nevzniká.
- **H4 — (a), web, ale ve tvaru, jaký by vrátilo API.** Každá zastávka
  `{stav: hotovo | na_rade | ceka | neznamo, podleCeho, cas}`, kontroly jako
  `podminky`. Nakreslit to jde hned, a až fázi převezme server, obraz se
  nezmění.
- **H5 — (a), věta.** Zaškrtávátko je další ovládací prvek v druhém klepnutí,
  které má mít jediný: tlačítko s předmětem. Věta to unese bez prvku navíc.
- **H6 — zdržuji se.** Tón je věc 4-jazyk a 7-psycholog. Za design jen:
  věta se má vejít na jeden řádek při 390 pt v `--pismo-nadpis`. Obě varianty
  (~33 a ~34 znaků) se vejdou.

## Co nesmí spadnout pod stůl

Osa dne nesmí převzít obrys čekající zastávky z `.rz-osa` (`--linka`,
1,32 : 1, `globals.css` ř. 7312–7317). Na ose dne patří `--tlumeny`
(5,84 : 1), jinak cesta před rozhodčím na slunci zmizí. A neznámo potřebuje
čtvrtý tvar i v dlaždicích `.rz-pd` (dnes jen ok / ceka / ne, ř. 7532–7536):
čárkovaný obrys, znak **?**, bez výplně. Bez něj se z „neznámo" stane
„čeká" nebo ✓, ať data říkají cokoli.

## Výhrada

- **H1, pokud prohraju:** Příprava se smí vyplnit **jen spolu s Rozpravou**,
  tedy otevřením okna. Nikdy nesmí zůstat nevyplněná za vyplněnou Rozpravou
  jen proto, že visí upozornění. Plný kruh za prázdným by tvrdil, že
  se den otevřel bez přípravy. Upozornění patří do dlaždic, ne do výplně kruhu.
- **Tlačítko tahu nad dlaždicemi kontrol** (1-ergonomie, kolo 2). Pět dlaždic
  pod sebou zabere 220 px a tlačítko pod nimi by při 390 pt spadlo pod ohyb.
  Platí to bez ohledu na H1.
- **Fakta k potvrzení** (pět bránících podmínek): z oboru protiargument nemám.
  Za design jen: ✕ v dlaždici znamená, že se tlačítko nevykreslí; **…** u
  upozornění tlačítko nechá.
