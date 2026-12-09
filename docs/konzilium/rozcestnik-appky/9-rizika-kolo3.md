# Bezpečnost a rizika — kolo 3

## A3

**Měření** proti kódu, 390 × 844 (horní okraj 59 pt), obrazovka regaty
odscrollovaná nahoru. Výšky řádků textu jsou výchozí řádkování iOS
(14 pt ≈ 17, 17 pt ≈ 20, 26 pt ≈ 31), ne změřený font; ostatní je ze stylů.

*Čtení* (`index.tsx:660–672`):

| prvek | odkud | y |
|---|---|---|
| začátek obsahu | okraj 59 + `padding: 16` ScrollView (`index.tsx:639`) | 75 |
| nadpis 26/700 + `marginBottom: 16` (`ui.tsx:97`, `:310`) | řada nadpis + štítek | 75–122 |
| datum, `marginTop: -8`, `marginBottom: 8` | | 114–131 |
| **řádka (Ř) pod datem**, `Radek` 44 + linka 1 (`ui.tsx:348`) | | **139–184** |

*Řízení po přepnutí* (`index.tsx:685–733`, `odpocet.tsx:598–660`, `:1390–1512`):

| prvek | odkud | y |
|---|---|---|
| `HlavickaVelitele`, `marginTop: -2`, pilulka `minHeight: 44`, `marginBottom: 12` | `index.tsx:1342–1389` | 73–117 |
| panel: linka 1 + `padding: 16` (`odpocet.tsx:2020`) | | 129 → obsah 146 |
| *Žádná rozjížďka nečeká* 14/600, *Pojede se další?* `marginTop: 3`, `lineHeight: 24` | `:2087–2088` | 146–190 |
| **Ohlásit rozjížďku**, `marginTop: 14`, `minHeight: 56` (`:2111`) | panel `Ohlaseni` | **204–260** |
| místo toho, rozjížďka čeká: řádek, věta, připomínka `marginTop: 8`, `lineHeight: 16` | `:1391–1405` | 146–214 |
| **Spustit proceduru**, `marginTop: 14`, `minHeight: 56` | panel `Ceka` | **228–284** |
| pilulka „velí X — převzít velení" | v hlavičce, vpravo | 73–117 |

**Výsledek: při nadpisu na jeden řádek se pásma nepřekrývají.** Mezi řádkou
(Ř) a *Ohlásit* je 20 pt, mezi řádkou a *Spustit* 44 pt. Střed řádky
(y 161) leží 43 pt nad horním okrajem *Ohlásit*. Druhé klepnutí na totéž
místo proto tlačítko netrefí.

**Rezerva ale visí na délce nadpisu.** Řada nadpis + štítek má `flexWrap`
(`index.tsx:662`). Když se nadpis nebo štítek zalomí, přibude 31 pt
(druhý řádek nadpisu), případně 33 pt (štítek pod nadpisem). Řádka se pak
posune na **~170–217** a **překryje *Ohlásit rozjížďku* (204–260) o 13 pt**.
Od *Spustit* zůstane 11 pt. Kdy to nastane: dnešní nejdelší jméno regaty
v mocku má 15 znaků (*Radavská regata*, `data/2026-nanecisto.json`). To je
odhadem ~225 pt + 44 pt odsazení pro tečky (`ui.tsx:97`) + štítek ~60 pt,
tedy rezerva ~30 pt do 358. Jméno kolem 17 znaků, nebo delší štítek
(*termín platí*), a řada se zalomí. Jméno regaty určuje pořadatel na webu,
nikoli appka.

Proto **(Ř) jako bezpečné nepodepíšu**. Projde jen tehdy, když řádka bude
mít polohu, která na délce nadpisu nezávisí.

**(T)** tlačítko 48 pt ukotvené dole leží na y ~750–798 (844 − home
indikátor 34 − 48 − okraj). Nejníž položený prvek řízení v tom pásmu,
*Jedeme do přístavu* pod ohlášením, sahá odhadem do y ~380. Rezerva
~370 pt. Měřením projde s velkou rezervou.

**(N)** nemá co měřit, a z rizik je nejbezpečnější: řízení se otevře jen
na obrazovce, která se podle řízení jmenuje.

Pořadí z rizik: **N ≥ T > Ř**. Ať vybere Filip kterékoli, podmínky z kola 2
platí dál: jedním klepnutím, jen při `ridim` předpokladech (`veliTady`
a okno) a vstup nikdy uvnitř panelu nebo hlavičky.

## B6

Odpovídám si na vlastní argument, protože jsem ho dohledal do konce:
**popis *Účtu* chybový stav unese, a ustupuji.** Text řádku verze skládá
`verzeKratce` (`lib/verze.ts:298–326`) a ten už **obsahuje** `stavJsKratce`:
*neověřeno*, *nová verze čeká*, odmítnutá aktualizace (`lib/aktualizace.ts:140–147`).
Nouzový start má v `stavJs` vlastní větev (`aktualizace.ts:84`). Do toho
všeho se *Nejnovější verze* napíše, jen když sedí balíček i čerstvě
ověřený JavaScript (`verze.ts:319`). Diagnostika tedy v textu je, ne
v řádku. **Podmínka sloučení:** popis *Účtu* bere `verzeKratce` **beze
změny**, celý, včetně části za tečkou. Úprava řeči (`4-jazyk`: pryč
„otisk", „balíček č.") smí měnit jen část o balíčku. Když se zkrátí na
„verze 19", ztratí se právě ten stav, kvůli kterému řádek vznikl.

## B7

**Teď (K), (J) jako navazující práce.** (J) mění logiku přihlášení: dva
druhy kódu se stejnou abecedou (`ROZCESTNIK.md`, *Tvar kódu*) a obrazovka,
která musí poznat, kam který patří. Chyba v rozpoznání pošle pozvánku
k lodi jako přihlášení nebo naopak. To je jiná a riskantnější změna než
zeštíhlení nabídky. Nemá se schovat do commitu, který „jen ubírá řádky".
(K) je čisté skrytí řádku podle stavu (B1) a cestu nesebere nikomu.
K tomu levná věta v chybě *Kód neplatí* (`mam-kod.tsx:93`) s odkazem na
klíč (`3-ux`, `4-jazyk`). Je to text, ne logika.

## B8

**Ustupuji k „jen když telefon vysílá polohu"** (`1`, `2`, `3`, `7`).
V kole 2 jsem chtěl řádek pryč, protože vypínač je na `/zavodnik`
(`zavodnik.tsx:400–420`). Jenže vysílání běží i mimo tu obrazovku
a člověk, který z ní odešel, má k vypínači tři kroky. Běžící stav
s únikem na dosah je tentýž vzor jako *Ukončit ukázku*, a ten jsme
podepsali všichni. K `4-jazyk`: když řádek slouží k vypnutí, ať se jmenuje
podle toho (*Vysílá polohu*, cíl tam, kde se vysílání pozastavuje). Jméno
nechám jemu.

## B10

- (d) *Zkouška startu*: z rizik bez námitek. `app/zkouska.tsx` nenačítá
  nic z API (importy `:1–8`), panel dostane jen místní `ukon`
  (`:79`), takže nic neodešle.
- (e) skrýt řádek, který vede na otevřenou obrazovku: z rizik pro, protože
  `push` téže obrazovky (`kebab.tsx:88`) dnes plní zásobník, a gesto zpět
  pak vrací tam, odkud člověk utíkal. U *Sledování* to po uzavřeném bodu 1
  řeší `navigate`.

## Co nesmí spadnout pod stůl

Požadavky na API (bod 8 uzavřených) jsou **jiný repozitářový řez a jiné
nasazení** než změna v appce. Snadno se odloží jako „backend později",
a appka pak bude jen přísnější obrazovka nad serverem, který druhé
*Spustit* pořád posune. Druhá věc: kontrolu `prekazkyRestartu` potřebuje
**vstup do ukázky v Účtu i *Ukončit ukázku* v tečkách**, ne jen jedno z nich.
