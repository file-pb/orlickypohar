# Jeden ročník: navigace bez výběru

Schválil Filip 16. 12. 2026 (*„jo to vypadá fajn"*) nad nákresem tří stavů.
Tohle je zadání ke stavbě.

**Cíl jeho slovy:** *„cilem je zjednodušit a zefektivnit navigaci. Chci se
pohybovat pouze nad jedním aktuálním ročníkem, nechci si vybírat. Když budu
chtít vidět něco z historie, musím si ho v historii přepnout, ale historie
bude vyjimka. … Trénovací/testovací pohár bude jen na ladění."*

## Teď a návrh

| Místo | Teď | Návrh |
|---|---|---|
| Nabídka účtu | Správa, Můj účet, Odhlásit se | **Ročník, Web, Ladění, Archiv**, Můj účet, Odhlásit se |
| `/sprava` | rozcestník: seznam ročníků a šest tabů | jde rovnou do aktuálního ročníku |
| Obecné články, Oprávnění na celý web, Flotila | taby správy | taby pod **Web** |
| Co web stojí, Pošta | taby správy | taby pod **Ladění** |
| Testovací pohár | řádek v seznamu ročníků | přepnutí v **Ladění**, nikde jinde |
| Minulé ročníky | *Správa ročníku 2026* v ⋮, *Historie série* v ⋮ | jedna stránka **Archiv** |
| Pata správy ročníku | odkazy na věci celého webu | zůstanou jen *Otázky k aplikaci* |
| Úvod webu | pořadí a novinky si půjčuje z minulého ročníku | jen aktuální ročník |

## Pravidla

1. **Výchozí je vždy aktuální ročník**, první z veřejného seznamu jako dnes.
   *Ročník* vede rovnou do něj. Pořadatel jediné regaty jde dál rovnou do
   jejího okna (NA4).
2. **Historie a trénink jsou totéž přepnutí.** Přepne se v Archivu nebo
   v Ladění a od té chvíle ukazuje zvolený ročník web i správa: hlavička,
   *Ročník* v nabídce, úvod.
3. **Nad výjimkou stojí pruh** s tlačítkem *Zpět na 2027* (rok aktuálního
   ročníku): historie modře „Díváš se do historie: ročník 2026", trénink
   žlutě „Trénink: testovací pohár, v noci se vynuluje".
4. **Přepnutí nevydrží.** Platí jen pro toho člověka v tom prohlížeči
   a skončí jeho zavřením.
5. **Testovací pohár je jen v Ladění.** Není v Archivu ani v seznamech.
6. **Každý vidí jen to, na co má práva.** Kdo má roli jen v testovacím
   poháru, dostane Ladění s pouhým přepnutím, bez Co web stojí a Pošty.
   Položka, pod kterou by nic nebylo, se nekreslí.
7. **Archiv** vypíše minulé ročníky. *Historie série* v ⋮ se přejmenuje
   na *Archiv* a vede na tutéž stránku; *Správa ročníku …* z ⋮ zmizí.
8. **Úvod** bez pořadí aktuálního ročníku řekne, že pořadí začne po první
   regatě. Prázdný oddíl novinek se nekreslí. Vidí to i návštěvníci.

## Na co pozor

- **Mezipaměť před webem.** `deploy/cache/default.conf` obchází cache jen
  podle cookie sezení; klíčem je adresa a vzhled. Přepnutí uložené v cookie
  by u nepřihlášeného zapsalo stránku s jiným ročníkem všem. Proto přepnutí
  platí **jen přihlášenému**; nepřihlášený z Archivu otevře `/serie/2026`
  obyčejným odkazem, ročník nese adresa.
- **Pruh se řídí tím, co stránka opravdu ukazuje.** Adresa s ročníkem má
  přednost před přepnutím. Kdo má zapnutý trénink a otevře odkaz do ostrého
  ročníku, nesmí nad ním vidět pruh *Trénink*.
- **Přepnout smí jen POST**, jako `/rezim`, a jen na ročník, který existuje
  a na který má člověk právo. Testovací pohár jen s rolí v něm nebo na web.
- **Staré adresy žijí dál** (`/historie`, `/sprava/flotila`, `/sprava/posta`,
  `/sprava/naklady`); přesunou se nebo přesměrují.
- **Pruh *Ukázková data*** nad ročníkem 2026 zůstává; s pruhem historie se
  nesmějí hádat o místo na telefonu.
- **Tabule, appka a laděné obrazovky se nemění.** Tabule přepnutí nečte.

## Hotovo, když

- testy drží: výchozí ročník, přepnutí a návrat, práva, přednost adresy,
  nepřihlášený s podvrženou cookie přepnutí (dostane aktuální ročník);
- v prohlížeči projdou všechny tři stavy na 375 px i na šířku, v tmavém
  i světlém vzhledu;
- AGENTS.md a nápověda mluví o nové navigaci.
