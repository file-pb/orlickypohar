# 1-ergonomie — kolo 3

## Rozhodnutí a hlas

- **H1 — (b) bez Přípravy, osa o čtyřech zastávkách.** Ustupuji 2-design:
  Přípravu i Rozpravu odškrtne tentýž doklad (otevřené okno), takže druhý
  kruh nic neříká. Klepnutí to neubere ani nepřidá, ale při 390 pt mají čtyři
  zastávky ~89 px místo ~71 px, a popisky se tak nezalomí.
- **H2 — (a) Uznat v průvodci.** Brána jako samostatné místo stojí za den
  klepnutí tam a *Zpět na den* zpátky. Hlavně ale vrací rozhodování „kam
  teď“ v jediném okamžiku dne, kdy je rozhodčí nejunavenější. Druhá pravda
  nevznikne, když druhé klepnutí vykreslí **tutéž komponentu dlaždic** nad
  týmž `GET …/uznani`. Kopie by to nebyla.
- **H3 — (a) Hotovo každý den.** Kdo večer prvního dne neuvidí konec, vrátí se
  k počítači ověřit, že nic nevisí. To je cesta navíc, kterou má průvodce
  ušetřit; věta „uznání po 2. dni“ řekne zbytek.
- **H4 — (a) web na jednom místě.** Dá se nakreslit hned. Podmínka: formulář
  tahu nese fázi, ze které byl vykreslen (viz níž). O pravdivosti rozhodují
  3-ux a 9-rizika.
- **H5 — (a) věta.** Zaškrtávátko přidá klepnutí ke každému uznání
  a odklikává se naslepo; věta stvrzená samotným úkonem nestojí nic.
- **H6 — (b) „Den je hotový. Nic na tebe nečeká.“** Slovo „uzavřený“ jsme
  z úkonů vyřadili („Uzavřít den“ nevzniká) a nemá se vracet ani ve stavu.

## Co nesmí spadnout pod stůl

Formulář tahu nese fázi, ze které byl vykreslen. Když server vidí jinou,
nic neudělá a vrátí průvodce s aktuální fází: bez toho ukáže počítač,
nechaný otevřený od rána, po návratu z vody „Otevřít den“ na místě tahu.
Tlačítko tahu stojí nad dlaždicemi kontrol a nad ohybem (390 pt i 1280 × 800).
Potvrzení druhého klepnutí se rozbalí pod první, odsazené, ≥ 44 px.

## Výhrada

- Prohraje-li H2 (a): *Zpět na den* z brány se vrací přes `zpet` rovnou na
  aktuální fázi (po uznání tedy na Hotovo). Cesta zpátky nesmí stát další
  rozhodnutí.
- K faktům (co brání otevření dne): z ergonomie bez námitky k seznamu 1–5.
  K bodu 5: když okno už běží, tlačítko se podle uzavřeného pravidla „jen
  tah, který je na řadě“ nevykreslí vůbec. Serverová kontrola pak chytá jen
  souběh dvou počítačů.
