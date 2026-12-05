# Konzilium rozhodčí — kolo 2

Přečti posudky kola 1 všech oborů (`*-kolo1.md` v tomto adresáři).
Pak napiš `<session>-kolo2.md`, **do 120 řádků**, kostra dole.

## Moderátorský zápis

- **Web teď běží** (`http://localhost:3005`, mock `:8084`; přihlášený
  `curl -b op_token=filip`). V kole 1 neběžel — kdo rozvržení odvodil jen
  z kódu, smí ho teď ověřit. Prohlížeč dál neovládej.
- **Čím role začala** (Filip): *přehlednost, jednoduchost, efektivita,
  polidštění*. Řešení, které rozhodčímu přidává úkon, pojem nebo
  rozhodování, je proti zadání, leda by bez něj průchod nešel.
- **Zpoždění stavby ≠ vada návrhu.** Několik nálezů je jen to, že závěr
  uznání (bod 6: bez ruční publikace a bez pushe po rozjížďce) nebo závěr
  kapitána (bod 3: *Vrátit* schovat, než bude oprava; bod 1: stav na kartě
  lodi) ještě nejsou postavené. Ty se **nehlasují** — jdou do závěru jako
  „postavit podle závěru X“. Patří sem: *Pustit ven* a push po rozjížďce,
  „Kapitán uvidí důvod“, `slovnik.test.ts`.
- **Rámec drží.** Kde obor tvrdí, že rozhodnutí z Rámce je věcně špatně
  (jachting k protestní lhůtě, jachting a ergonomie k S5 u stolu), nehlasuje
  se o zrušení — rozhodne se, **jestli to jde do `role/ZPETNE-REVIZE.md`**.

## Shoda už z kola 1 (namítej jen, když nesouhlasíš)

1. **Kapitánská strana vrácení musí existovat dřív, než ji obrazovka
   rozhodčího slíbí.** Do té doby věta pravdivá („řekni mu to sám“) a karta
   *K doplnění* se nepočítá do *Vyřídit přihlášky* (3-ux, 4-jazyk,
   7-psycholog, 8-pr).
2. **Pole „loď, plachta nebo kapitán“** nahoře na přihláškách ročníku
   i regaty, GET bez JS (1, 7, 3). Po úkonu kotva na další čekající kartu.
3. **Co teď napojit na skutečné úkoly:** karta uznání podle `jdeUznat`
   a vždy na `#uznani`; karta revize tomu, kdo ji vrátil; karta dne regaty
   i rozhodčímu bez role pořadatele; karta „trať stojí — přijmout“; žádost
   o předání jako vlastní karta; chyba API ≠ „nic nečeká“ (3, 1).
4. **Uzavřít závodní den** za druhé klepnutí s větou o následku (9, 7, 2).
5. **Úkony na vodě (trest, OCS) do fronty k odeslání** jako konec dne (9).
6. **Push na `zavod:`, který nikdo neposlouchá**, je chyba (8) — opravit,
   ne posuzovat.
7. **Kdo je pořadatel i rozhodčí, dostane popisy rozhodčího** (3).

## Sporné body — drž, nebo ustup

**A. Nová loď a výjimky ráno u stolu.** Závěr kapitána: nová loď a předání
u stolu jen rozhodčí. 5-jachting: rozhodčí u prezence nesedí — pořadatel ji
zapíše na regatu jako hosta, do poháru ji rozhodčí schválí večer, body
zpětně. 7-psycholog: *Odložit k rozhodčímu*, fronta jede dál. Která varianta
— a je to položka do zpětné revize kapitána?

**B. Předání lodi.** 1-ergonomie: druhé klepnutí stačí, nad 2 K ne.
9-rizika: jedna transakce, zneplatnit přístupy a klíče dosavadních kapitánů,
věta s výčtem ztrát. 3-ux: převzetí jde jen u lodi bez účtu majitele, „z účtu
mu nic nezmizí“ — **rozpor ve faktu s 9-rizika** („dosavadní kapitáni si
nechají přístup i klíče“, `PrevzetiLodi.cs:178-226`). **Neověřuj hlasem —
3-ux a 9-rizika: změřte v kódu**, kdo po předání přístup ztratí a kdo ne.
Dál: smí předat pořadatel celého ročníku (server ano, závěr kapitána ne)?

**C. Rozprava a otevření dne.** 5-jachting: rozprava není pravidlový
okamžik, druhý den se nekoná; úkon je „otevření závodního dne“ a má se
spustit i prvním vyzývacím znamením z appky. 1/3: karta *Otevřít den
rozpravou* v Co teď. 2-design: *Rozprava* jediné plné tlačítko stránky.
Jak se úkon jmenuje, kde je a jestli ho smí spustit appka sama?

**D. Zástup za rozhodčího (R14).** 5-jachting: úkon *Zastoupit na této
regatě* (komu). 1-ergonomie: *Zastoupit mě pořadatelem* = oba přepínače
naráz, 2 K. 3-ux: přepínače nechat, ale vypsat „Zapisuje: … uznává: …“
v řádku regaty a kartu dávat podle `smiUznat`. 9-rizika: kdo přepne, když
rozhodčí leží — správce? Rámec: role rozhodčího na regatu neexistuje.

**E. Slovník stavů napříč rolemi.** Jedno slovo na stav pro kapitána,
rozhodčího i veřejnost:
- `Pozadavek`: *nová přihláška* (4) × *přihláška čeká na přijetí* (5);
- `Prihlasena`: *zapsaná* (slovník kapitána, 4) × *přihlášená* (5);
- `Potvrzena`: *na místě* (4) × *po prezenci / prezentovaná* (5);
- výsledky: dnes *zamčeno / u rozhodčího / potvrzeno / uznáno* — 4-jazyk
  chce dvě slova o platnosti; které?
- `Zrusena` / tlačítko *Odhlásit*: *Loď odřekla* (4)?
V kole 3 se o tom hlasuje — napiš svůj návrh a důvod.

**F. Co se dozví veřejnost a kapitán.** 8-pr: vyloučenou loď veřejně
neukazovat; deaktivace nad uznanou regatou jen s řádkem v pruhu; důvod
vzetí uznání zpět veřejně (API ho vydává, web skrývá). 7-psycholog: důvod
opravy jen dotčeným, na stránce kam vede push. 5-jachting: vyloučení podle
ZPJ 69 se oznamuje. Veřejně, dotčeným, nebo nic?

**G. Hromadné schválení obnov.** 1-ergonomie: *Schválit všechny obnovy (N)*
s výčtem jmen. Nikdo jiný se nevyjádřil — je to slepé razítko (riziko),
nebo úleva bez ztráty (obnova = stejný účet, stejná loď, kategorie beze
změny)?

**H. Potvrzení v cíli.** 2-design: `window.confirm` nahradit potvrzením
v obrazovce. 1-ergonomie: nechat, úkony vzácné, web je záloha appky.

**I. Doména proti Rámci — do zpětné revize?** 5-jachting: protestní lhůta
po rozjížďkách (závěr uznání) je na Orlíku věcně špatně → lhůta pro den;
rozhodnutí protestu bez stran, pravidla a komise; otáčky megafonem bez
opory v PS; vypsání slibuje odvolání; lhůta pro změny bodování chybí.
Souhlasíš, že lhůta pro den jde do zpětné revize uznání? Ostatní čtyři jsou
otázky na Filipa a Miloše (jdou do závěru) — namítej, jen když nesouhlasíš.

## Kostra posudku

```markdown
# <obor> — kolo 2

## Kde ustupuju
Bod (A–I), od koho přijímám argument a proč.

## Kde držím
Bod, proč, a co by mě přesvědčilo.

## Kde jsme se shodli
Body, kde s ostatními souhlasím (stačí písmeno a věta).

## Nové, co vylezlo z cizích posudků
Nejvýš tři; podložit. Nic nového neotvírej mimo to.

## Podmínka
Jedna věc, bez které tvůj obor závěr nepodepíše.
```
