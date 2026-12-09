# 2-design — kolo 2

## Kde ustupuju

- **S1 (a) — Příprava a Rozprava nejsou dvě zastávky. Ustupuji 3-ux.**
  Kruh na ose se rozsvítí a vyplní podle dokladu v datech. Přípravu i rozpravu
  ale odškrtne **tentýž doklad**, otevření okna (4-jazyk to připouští, kontroly
  jen upozorňují, viz shoda 4). Dva kruhy, které se pokaždé překlopí naráz,
  jsou jeden kruh navíc, který nic neříká. Zastávka se jmenuje **Rozprava**
  (Filipovo slovo) a kontroly přípravy jsou její obsah: dokud se den neotevře,
  svítí „na řadě" a pod ní stojí dlaždice kontrol a tlačítko *Otevřít den*.
  Filipovo „předtím… jaký je stav, co můžu ovlivnit" je přesně ten obsah.
- **Moje osa o pěti zastávkách padá na čtyři** (viz S1 (b), (c)). Při 390 pt
  vychází ~89 px na zastávku místo 71, takže popisky se vejdou i v `--pismo-drobne`.
- **Pruh úkonů s tečkou stavu** (kolo 1) neprosazuji: moderátor ho v shodě
  nechává jako navigaci a průvodce sám je tím místem stavu. Dvě místa stavu
  by si za týden odporovala (3-ux, *úkon má jedno místo*). Zůstává jen
  požadavek, aby pruh nikdy nepoužil stavové barvy.

## Kde držím

- **S1 (b) — „Do přístavu" není zastávka, ale značka na spojnici.** Tady
  nabízím třetí tvar. Zastávka je **fáze s tahem**, značka je **okamžik
  s časem**. Do přístavu nemá tah na webu (dělá ho appka), ale nese čas,
  důvod a 15 min na vrácení (3-ux, 5-jachting). Na ose ho nakreslím jako
  **malou značku `kotva` na spojnici** mezi *Na vodě* a *Výsledky*, s časem pod ní:
  „do přístavu 15:12 · vrátit do 15:27". Dokud trvá 15 min, má značka obrys
  `--pozor-pismo` (vratné). Pak se vyplní. Předěl je tak vidět, ale nepřidá
  zastávku, která by rozhodčímu tvrdila, že má něco udělat. Stejným tvarem
  (značka, ne zastávka) se ukáže konec záznamu poloh: „záznam do 16:42".
- **S1 (c) — poslední zastávka je *Hotovo* s piktogramem `pohar`.**
  Rozplétání pro 4-jazyk: **„uzavřít den" z kódu zmizí jako úkon.** Okno
  záznamu je jen značka na spojnici (viz výš), tlačítko v Lodích na vodě se
  jmenuje *Ukončit záznam poloh*. Filipův konec dne je odškrtnutí zastávky
  *Hotovo*, a to uznáním (a v posledním dni *Odjeto* v témž kroku). Úkon
  *Uznat* bydlí ve *Výsledcích*. *Hotovo* nemá tlačítko, má souhrn
  (7-psycholog): osa celá plná a jedna věta. Proti 5-jachting (*Uznáno*):
  pojmenovat ho podle úkonu sice jde, jenže pak zastávka svítí „na řadě"
  po celou dobu lhůty a rozhodčí čte, že má uznat, když ještě nesmí.
  *Hotovo* je cíl, ne úkol. Jedno slovo, jeden význam.
  **Osa: Rozprava · Na vodě · Výsledky · Hotovo** + dvě značky na spojnici
  (*do přístavu*, *konec záznamu*).
- **S2 — v průvodci vždy právě jedno nevratné tlačítko, a to to, které je
  na řadě. Ostatní se nevykreslí, ani šedé.** Je to třetí cesta mezi mnou
  a 9-rizika. Ruka nemůže trefit „vedle", když vedle nic není. Riziko zvyku
  ale zůstává, protože tlačítko tahu stojí pokaždé na stejném místě. Proto
  ho tvarově odliším:
  - nese **ikonu a jméno své zastávky** („Otevřít den", „Uznat výsledky"),
    ne obecné „Pokračovat";
  - druhé klepnutí jde přes `druhe-klepnuti.tsx` s větou z dat a tlačítkem
    s předmětem. Potvrzení se rozbalí **pod** první klepnutí, ne na jeho
    místo (1-ergonomie, kolo 1 Lodí živě).

  Na kartách zůstává úkon jako stav s odkazem *Zpět na den* (3-ux). Úkon tak
  má jedno místo.
- **Gramatika stavů**: **plná** = hotovo, **velká s prstencem** = na řadě,
  **obrys `--tlumeny`** = čeká, **čárkovaný obrys s „?"** = neznámo. Barva je
  třetí kanál. Obrys v `--linka` (1,32 : 1) na ose dne nesmí být.

## Kde jsme se shodli

Shoda 1–6 beru. K nim jen tvar:
- **Shoda 5, tři stavy**: „neznámo" potřebuje vlastní tvar **i v dlaždicích
  brány** (`.rz-pd`, `globals.css` ř. 7532–7536 zná jen ok / ceka / ne).
  Dnešní ticho = ✓ (7-psycholog, `brana.tsx` ř. 42–44) se nedá opravit jen
  v datech. Bez čtvrtého tvaru by neznámo vypadalo jako „čeká" nebo jako ✓.
  Navrhuji `.rz-pd.neznamo`: čárkovaný obrys, znak **?**, `--tlumeny`,
  žádná výplň.
- **Shoda 3, Na vodě**: zastávka podle `.rz-z.ted.jede` (plná `--pozor`,
  `#1a1d21`, 6,79 : 1), ikona `plachta`, pod ní řádek
  **„Na tahu: appka na vodě · 2. rozjížďka běží"** (tvar 4-jazyk).
  Tlačítko žádné.
- **S7 — „Den regaty"**, v pruhu úkonů první položka *Den*. Souhlas: jméno
  podle obsahu, a krátké se vejde do úzké dlaždice.

## Nové, co vylezlo z cizích posudků

- **S4 — odkud fáze: dnes web, ve tvaru, jaký by vrátilo API.** Nakreslit se
  to dá hned, pokud `web/lib/den-regaty.ts` (3-ux) vrací pro každou zastávku
  `{stav: hotovo | na_rade | ceka | neznamo, podleCeho, cas}` a pro kontroly
  tvar `podminky` jako uznání. Pak se kreslí jednou komponentou dlaždic,
  stejnou jako brána. Až fázi převezme server (9-rizika), obraz se nezmění.
  Za design se o pravdivosti nerozhoduje: musí ale existovat **čtvrtý stav
  zastávky** pro **rozpor os** (9-rizika, bod 3: „jede se, ale den není
  otevřený"). Bude to jediná červená na ose: zastávka *Na vodě* s obrysem
  `--stav-zruseny` (5,95 : 1) a ikonou `zrus`. Jeden výstražný tvar, jako
  v Lodích na vodě.
- **„Podle čeho" a „stav z 14:02"** (9-rizika, 3-ux) pod osu jako jeden
  řádek `--pismo-popisek` v `--tlumeny`, ne pod každou zastávku. Pod
  zastávkou je místo jen na čas nebo jedno slovo.
- **S6 — vícedenní regata: jedna osa kroužků, dny jako tečky nad ní.** Dvě
  osy kroužků nad sebou (3-ux) by zopakovaly chybu „pět stejných os"
  z mého kola 1. Regata se kreslí **jako řada malých teček** nad osou dne
  („Den 1 ● · Den 2 ◐"), plná = den hotový, prstenec = dnes. Tvar stránkování,
  ne druhá osa. Hlavní obraz je osa dnešního dne. *Hotovo* v nevyhlašovacím
  dni znamená „den hotový: lhůta za den 1 uplynula" (5-jachting), uznání
  a `pohar` jen v posledním.
- **S3 a S5** jednou větou: brání jen omyl (9-rizika) a v obrazu to je ✕
  v dlaždici + tlačítko se nevykreslí, zatímco upozornění **…** tlačítko nechá.
  Vrácení otevřeného dne do 15 min doporučuji ve stejném tvaru jako vrácení
  konce dne (značka s obrysem, dokud jde vrátit).

## Podmínka

Žádná zastávka ani dlaždice se nesmí vyplnit ani dostat ✓ bez výslovného
dokladu v datech. Neznámo musí mít vlastní tvar na ose i v bráně, jinak
průvodce zalže tvarem.
