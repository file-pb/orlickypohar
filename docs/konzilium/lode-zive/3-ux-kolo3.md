# 3-ux — kolo 3

## Rozhodnutí

- **H1 — (a) „přestala se hlásit · 6 min".** Slovo „přestala" samo říká
  definici stavu (dřív hlásila, teď ne), takže se nemusí učit; místo
  doplní řádek podle H4, ne jméno stavu.
- **H2 — (a) telefon.** Posádka v appce i pořadatel u klíčů drží v ruce
  telefon; „tracker" je jen dnešní jméno obrazovky a třetí slovo pro tutéž
  věc by tu nepřehlednost jen zvětšilo.
- **H3 — (a) jeden formulář s živými volbami za druhým klepnutím.** Jako
  jediná varianta odstraní příčinu (dva samostatné `<form>`, kde se
  neuložená změna ztratí), ne jen její příznak; bez JS jde přes `details`.
- **H4 — (a) jen u lodí, na které se čeká, vůči trati a se stářím.** U
  zdravé lodi místo ukazuje mapa; u lodi, za kterou se vyjíždí, je
  poslední místo i se stářím to jediné, co z řádku potřebuju.
- **H5 — (a) nahradí verdikt · (x) 2 obnovy, 10 s.** Když pruh stojí nad
  verdiktem, zůstane pod ním zelené „v pořádku" a obrazovka tvrdí dvě
  věci naráz; 10 s je ještě pod jedním odesláním telefonu (60 s), takže
  ani tak se nic nepropase.
- **H6 — (a) tři skupiny komise.** Pás má odpovědět na otázku dne
  (jede / mimo závod / čeká se na ni), ne vyjmenovat sedm stavů; důvod
  čekání (bez telefonu, odepnutý, přestala se hlásit) nese lodička a
  seznam jmen pod pásem.
- **H7 — (a) Lodě na vodě.** Jméno je otázka, na kterou obrazovka po
  revizi odpovídá; „živě" je režim mapy vedle záznamu, ne obsah.

## Co nesmí spadnout pod stůl

Prázdné a chybové stavy podle příčiny: bez trati se pole dál kreslí
a obnovuje, mimo otevřený den hlava říká „dnes se nic nezaznamenává" místo
„zatím se neozvala žádná loď" a spadlá složka snímku ukáže „neznámo" u sebe,
ne prázdno. A maketu před schválením zkusit na člověku, který obrazovku
nikdy neviděl: do 5 s musí říct, ve které fázi je den a jestli se na
něco čeká.

## Výhrada

Pokud vyhraje H5 (b), zapisuji nesouhlas: verdikt „v pořádku" pod pruhem
„data jsou stará" je přesně ten rozpor, kvůli kterému revize vznikla.
