# 2-design — kolo 3

## Rozhodnutí

- **H1: (b) pata okna regaty.** Měním hlas proti kolu 2. Rozhoduje nový
  podklad od 9-rizik: změna termínu odjeté regaty pošle push, který se nedá
  vzít zpátky (`KalendarSprava.cs:440–467`). To je nevratný úkon a ten patří
  tam, kde už nevratné úkony bydlí s větou následku, do oddílu
  „Stav regaty". Graficky to navíc drží zavřený oddíl uznaných regat jako
  čisté řádky ke čtení, bez `<details>`. Zdvojení to není: každá regata má
  jedno místo podle svého stavu.
- **H2: (a) obrysové tlačítko na řádku plánované regaty.** Je to dávka
  a obrys bez plné výplně nepřebije otázku seznamu, na kom se čeká. Musí
  mít obrys `--hranice-pole`, ne `--linka` (viz výhrada).
- **H3: (a).** Úkon se přestěhuje do dlaždice *Vypsání závodu*, kde je
  jediným plným tlačítkem obrazovky. O svázání stavu s dokumentem
  rozhodují jiné obory, ne vzhled.
- **H4: (a) plné tlačítko jako poslední krok Dne regaty.** Tohle byla moje
  podmínka z kola 2. Kotva do paty na y 2 820 (1-ergonomie) nechává
  nejdůležitější úkon večera v nejslabší pozici obrazovky.
- **H5: zdržuji se.** Za svůj obor jen ověřuji, že se všechny tři varianty
  vejdou na dlaždici 172 px bez zkratky: „Lodě a kapitáni" má dnes 104 px.
- **H6: zdržuji se.** Jde o tok a očekávání, ne o hierarchii.

## Co nesmí spadnout pod stůl

Přejmenování `--ukon-kalendar` na `--ukon-lode` musí projít všemi čtyřmi
místy `globals.css`:
- světlý blok, ř. 6735–6737;
- `prefers-color-scheme: dark`, ř. 6745;
- `:root[data-rezim="tmavy"]`, ř. 6754;
- obě pravidla `li[data-polozka="lode"]`, ř. 2621 a 6765, která dnes nesou
  `--ukon-prihlasky`.

Jinak tab Lodě nese barvu Přihlášek dál a `tools/kontrola-tokenu.py` spadne
na rozchodu režimů.

## Výhrada

K 6-byznysu, bod „Nedělat teď: výměna tokenů tlačítek": u tlačítek, která
na obrazovce už jsou, ať se čeká. Jenže „Potvrdit termín" je **nově
umístěné** obrysové tlačítko na řádku Regat. Kdyby převzalo dnešní
`.stavy button` s obrysem `--linka` (1,26 : 1), vznikne nový prvek pod
WCAG 1.4.11. U něj musí být obrys `--hranice-pole` (3,25 : 1) od prvního
commitu. Je to jedna deklarace, ne přestavba.
