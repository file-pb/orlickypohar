# Kolo 3 — poslední (Průvodce dnem)

Přečti si posudky kola 2 (`*-kolo2.md`). Nic nového neotvírej. Jedinou
výjimkou je rozpor v číslech nebo ve faktech kódu, a ten dolož.
Posudek patří do `<tvoje-session>-kolo3.md`, do 60 řádků. **Rovnost hlasů
rozsekne moderátor** a do závěru se zapíše jako jeho rozhodnutí.

## Uzavřeno v kole 2 (už se neotvírá)

- **Osa dne, regata jen jako hlavička** („2. den ze 2"). Obrazovka se jmenuje
  **Den regaty**, v pruhu úkonů **Den** na prvním místě a bydlí v okně regaty.
- **Rozprava je zastávka.** Úkon v ní je *Otevřít den*, odškrtne ji
  otevřené okno a pod ní stojí čas otevření (6 : 1, 3-ux ustoupil).
- **Jedeme do přístavu není zastávka.** Je to předěl mezi *Na vodě*
  a *Výsledky*: hlava fáze Výsledky s časem, důvodem, větou „vrátit jde
  do …" a s tím, **co vrácení nevrátí** (9-rizika). 2-design ho navíc
  kreslí jako značku na spojnici. **Moderátor: obojí, značka na ose i hlava
  fáze.**
- **„Uzavřít den" jako tlačítko nevzniká.** Zavření okna se jmenuje
  **Ukončit záznam poloh** (jen pořadatel, na Lodích na vodě). V průvodci
  je to stav „záznam poloh skončí 16:42". Tím se mění bod 12 závěru Lodí živě.
  *Odjeto* se k uznání nepřibalí, dělá ho *Jedeme do přístavu* nebo automat.
- **Poslední zastávka je *Hotovo***, bez tlačítka, se souhrnem. Rozsvítí ji
  **data**, ne klepnutí.
- **V průvodci je vždy nejvýš jedno nevratné tlačítko**, to, které je
  na řadě. Ostatní se nevykreslí. Druhé klepnutí se rozbalí pod první
  a jmenuje předmět a **každý zámek**, u rozpravy i listinu. Tlačítka visí
  na příznacích `smi*` z API.
- **Otevření dne brání jen omyl, na serveru**, a kontroly vrací server
  ve tvaru `podminky`. Ostatní (směrnice, trať, přihlášky, velitel,
  souhlasy, telefony) jen upozorní.
- **Omylem otevřený den jde vrátit do 15 min** (doporučení 7 : 0 pro Filipa),
  když nepadl start, nepřišla trasa a nikdo nesáhl do listiny. Vrácení
  odemkne listinu, nastavení i počítadlo dne. Poloviční vrácení ne.
- **Neznámo má vlastní tvar.** Žádné ✓, fáze ani Hotovo z údaje, který
  server výslovně neposlal. Pod fází stojí „podle čeho" a čas.
- **Rozpor os** („jede se, ale den není otevřený") nahradí verdikt fáze
  jednou výstražnou větou s tahem *Otevřít den*.
- **Zkrácení lhůty** smí znít jen jako „všechny lodě se vzdaly protestu"
  (5-jachting, ZPJ). Po uznání stojí řádek o žádosti o nápravu do 24 h.

## Fakta k potvrzení (nehlasuje se)

**Co přesně brání otevření dne.** 5-jachting navrhl „±1 den kvůli
24hodinovce". 9-rizika to vyvrací: 24hodinovka přetéká koncem okna,
ne začátkem. Navržený seznam:

1. regata zrušená;
2. regata nevypsaná;
3. dnešek (Praha) mimo `Datum…DatumKonce`, bez ±1;
4. regata už uznaná (5-jachting);
5. okno už běží, tedy souběh (3-ux).

Kdo má protiargument z kódu nebo pravidel, dolož ho ve *Výhradě*. Jinak to
platí.

## Hlasování

U každého bodu napiš písmeno a jednu větu proč.

**H1 — Je Příprava zastávka?**
- (a) ano, osa **Příprava · Rozprava · Na vodě · Výsledky · Hotovo**
  (1, 3, 4, 5, 7, 9 v kole 2);
- (b) ne, osa **Rozprava · Na vodě · Výsledky · Hotovo** (2-design). Kontroly
  přípravy pak visí jako dlaždice pod zastávkou Rozprava, dokud nesvítí.

**H2 — Kde je tlačítko *Uznat*?**
- (a) v průvodci, jako tah zastávky Výsledky. Druhé klepnutí nese dlaždice
  brány, prohlášení i zkrácení (1, 2);
- (b) zůstává v bráně a průvodce na bránu vede jedním klepnutím. Brána má
  *Zpět na den*, takže úkon má jedno místo (3-ux). Stojí to jedno
  klepnutí za den.

**H3 — Kdy se rozsvítí Hotovo u vícedenní regaty, v den, který není
poslední?**
- (a) **každý den**: nic nevisí a lhůta za ten den uplynula. Hotovo
  regaty (uznáno) jen v posledním dni. Věta „1. den hotový · zítra rozprava
  9:30 · uznání po 2. dni" (4, 7);
- (b) **jen po uznání**: den 1 končí řádkem „den 1 odjetý, lhůta za den 1
  uplynula" a zastávka Hotovo nesvítí (5-jachting).

**H4 — Odkud fáze v první verzi?**
- (a) odvodí ji web na jediném místě (`lib/den-regaty.ts`, pořadí
  „nejsilnější důkaz vyhrává"). Kontroly a `smi*` vrací API (3, 9);
- (b) API vrátí fázi i kontroly jedním polem a web jen kreslí (5, 7).

**H5 — Prohlášení o protestech v druhém klepnutí *Uznat***:
- (a) věta, kterou rozhodčí stvrdí samotným úkonem: „Uznávám. Žádný protest
  ani žádost o nápravu nečeká na projednání." (7);
- (b) zaškrtávátko, bez kterého tlačítko nejde.

**H6 — Věta poslední zastávky**:
- (a) „Den uzavřený · nic na tebe nečeká" (4);
- (b) „Den je hotový. Nic na tebe nečeká." (3, 7).

## Kostra posudku

```markdown
# <obor> — kolo 3

## Rozhodnutí a hlas
H1 … H6: písmeno + věta. Kde nemáš co říct z oboru, napiš „zdržuji se".

## Co nesmí spadnout pod stůl
Nejvýš dvě věty: co se z tvého oboru při stavbě zapomene první.

## Výhrada
Co trvá, i když jsi přehlasovaný. Fakta k potvrzení sem.
```
