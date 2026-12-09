# Ergonomie ovládání — kolo 2

Měřím na 390 × 844 pt, řádek nabídky 45 pt. S `2-design` (605 proti 617 pt)
se lišíme jen horním okrajem (47 proti 59); `8-pr` „přes 650" platí s *Novou verzí*.

## Kde ustupuju

- **B — Moje lodě a posádka zůstává v tečkách, Klíč k lodi pod ni**
  (`2`, `4`, `5`, `8`, `9`). Klíč tím zdraží o 1 klepnutí, ale zadává se
  jednou za sezónu. Nabídka se zkrátí o řádek a druhý řádek nepřibude.
  Do Účtu bych to stěhoval jen kvůli dvojí cestě (`ucet.tsx:143–144`).
  Tu ať řeší Účet, ne tečky.
- **B — řádek s verzí** (zápis bod 2). Řádek zrušit, ale text verze nechat
  pod tečkami jako **popis řádku *Účet a nastavení*** (`9-rizika`). Důvod,
  proč řádek vznikl, se zachová: v tečkách je pořád vidět, na čem appka
  jede, a klepnutí vede tamtéž jako dnes (`kebab.tsx:280`). Stojí to 0 řádků
  místo 44 pt. Dlouhý text (*Balíček č. 19 · …*) se zalomí na dva řádky
  popisu, řádek pak má asi 52 pt. Pořád to vyjde levněji.
- **A3 — kde stojí vstup do řízení.** V kole 1 jsem chtěl tlačítko 48 pt
  ukotvené dole. Ustupuju k řádku pod nadpisem (`3-ux`, `5-jachting`).
  Je to úkon jednou za den, takže nemusí ležet v zóně palce. Ukotvený pruh
  by navíc na 844 pt trvale zakrýval 48 pt výsledků každému velícímu.
- **A4 — návrat z řízení do čtení vede přes *Sledování* v tečkách**
  (`3-ux`). Návrh `5-jachting` dát do řízení řádek *Výsledky a pořadí*
  padá na bodu 4 zápisu, protože ho nekryje žádné rozhodnutí. Řádek
  *Jen sledovat* v tečkách (`9-rizika`) by dělal totéž co *Sledování*
  a nabídku by prodloužil. Cena: tečky → Sledování → karta *Dnes* =
  **3 klepnutí**, první v pravém horním rohu. Je to návrat jednou dvakrát
  za den, takže to unesu.

## Kde držím

- **A1 — okno řízení: den regaty, od `datum` do `datumKonce`, bez večera
  předem.** Tím se z kola 1 posouvám, podmínku dne jsem tehdy neměl. Řízení
  mimo den regaty nemá ergonomickou cenu, protože není co klepat: panel se
  ukáže jen u startu (`index.tsx:693`). Večer předem se staví trať, a ta má
  vlastní dlaždici *Stavím trať* mimo řízení (rámec 4). Uznávání po regatě
  je na webu (rámec 7). Den regaty tedy veliteli nesebere žádné klepnutí,
  které dnes dělá.
- **A2 — jinak, viz *Nové*.** Dlaždici *Velím* omezit na den regaty jen
  spolu se *Stavím trať*. Jinak to zhorší cestu.
- **A3 — vstup ze čtení do řízení chci, ale bez slova Filipa padá.**
  Bez něj: tečky → Domů → Velím = **3 klepnutí**, s řádkem 1. Řádek ale přibude do čtenářské
  větve `index.tsx`. Ten soubor je kotva pravidla 7 a pravidlo tam dovoluje
  jen ubírat. Rámec 5 kryje *kdy a komu*, ne nový prvek, takže to sám za
  kryté nevydávám. Řádek ukázat jen při `veliTady` a v den regaty, ≥ 44 pt,
  jedním klepnutím (druhé klepnutí mají nevratné úkony uvnitř panelu).
  Když Filip neřekne ano, 3 klepnutí jednou za den unesu.
  Odpověď pro `5-jachting`: cesta řízení → pořadí → řízení stojí
  3 + 1 klepnutí s řádkem, 3 + 3 bez něj.
- **A8a — dlaždice zarovnat dolů** držím, ale jen jako drobnost. Po A2 ji
  uvidí velitel jen v den regaty, tedy přesně tehdy, kdy na palci záleží.
- **A8b — *Výsledky dnešní regaty* na `/zavodnik`** držím. Posádka dnes
  potřebuje 3 klepnutí, přes terč v rohu (x 356, y 97). Obrazovka posádky
  není kotva pravidla 7 a řádek nahradí cestu přes tečky, nepřidá cíl.
- **B — web zrušit z teček**, je v Účtu (`ucet.tsx:146`). Patička s ↗
  (`2`, `5`, `7`) je 44 pt pro odkaz, na který se klepne párkrát za sezónu.
- **B — *Mám kód* nepřihlášenému zrušit.** Vedle teček je to tlačítko
  *Přihlásit*: terč 44 pt, vidět na každé obrazovce, o klepnutí blíž než
  řádek v nabídce (`kebab.tsx:106`).
- **B — Domů a Sledování: neukazovat řádek, který vede na obrazovku, kde
  člověk je.** Tím vyhovím `8-pr` bez zvláštního pravidla: fanouškovi vede
  Domů i Sledování na `/rocniky`, takže uvidí jen jeden řádek. Na `/rocniky`
  dnes *Sledování* dělá `push` téže obrazovky (`kebab.tsx:88`).

## Kde jsme se shodli

- Sledování vede vždycky do čtení. Řízení řídí jedno `ridim` z `veliTady`.
- Z teček odchází *Mám kód* pro přihlášené a oba vstupy do ukázky.
  *Ukončit ukázku* zůstává, dokud ukázka běží.
- **B1:** nabídka závisí na stavu (přihlášen, ukázka běží, poloha se
  vysílá), ne na roli. To tvrdím s `9-rizika`.
- **B4 potvrzuji z kódu.** `kebab.tsx` neimportuje nic z `lib/restart.ts`
  (importy `kebab.tsx:1–20`). Obě větve přepínače volají `dismissAll`
  a `replace` bez kontroly překážek (`:237–244`, `:263–264`). Klepnutí
  uprostřed odpočtu nebo cíle tedy zahodí stav, který žije jen v paměti.
- **B2:** ztlumit *Zavřít* nemění dosah, souhlasím. Po zeštíhlení leží
  dole na y ≈ 250–300 a stín pod ním má přes 540 pt. Nechávám ho kvůli
  čtečce (`9-rizika`, `kebab.tsx:158` nemá popisek). Mezera 12 pt má
  smysl až od pěti řádků, při čtyřech je to jen výška navíc.

## Nové, co vylezlo z cizích posudků

- **A2 bez *Stavím trať* pošle pořadatele v lednu rovnou do stavitele.**
  Když *Velím* mimo den regaty zmizí a *Stavím trať* zůstane (zápis bod 1),
  bude nad podlahou jediná dlaždice. `kamRovnou` pak po spuštění otevře
  stavbu (`rozcestnik.ts:152`, testem ověřený případ `rozcestnik.test.ts:90`).
  Ergonomicky je to horší než dnes: z koukání se stane 1 klepnutí navíc
  (tečky → Sledování = 2) a otevírá se obrazovka, která je kotva pravidla 7.
  **Návrh:** obě dlaždice dostanou okno. *Velím* platí v den regaty, *Stavím*
  od dne před regatou do jejího konce (stavba je večer předem nebo ráno,
  `5-jachting`). Mimo okno nemá velitel nad podlahou nic a appka ho pošle
  na Sledování za **0 klepnutí** místo dnešního 1. Jde o zpřesnění
  pravidla jediné možnosti, ne o jeho zrušení (rámec 2).
- **Záznam trasy je cesta k vypnutí polohy** (`9-rizika`). Ten argument
  beru, v kole 1 mi chyběl. Ergonomicky z něj plyne: dokud poloha běží,
  musí jít vypnout do 2 klepnutí odkudkoliv. **Návrh:** řádek *Záznam
  trasy* ukázat v tečkách **jen když se poloha vysílá**, jindy ho najde
  člověk v Účtu (`ucet.tsx:145`). V den regaty má posádka ovládání záznamu
  přímo na `/zavodnik` za 0 klepnutí.
- **Ukázka z Účtu stojí 3–4 klepnutí.** Spouští ji pár lidí za sezónu,
  takže to nevadí. Výlohu v prázdném Sledování (`8-pr`) z ergonomie nebrzdím.

**Tečky po kole 2:**

| | nepodmíněně | podmíněně |
|---|---|---|
| řádky | Domů / Sledování (bez toho, který vede tam, kde člověk je), Moje lodě a posádka, Účet a nastavení (popis = verze), Zavřít | Nová verze, Záznam trasy (poloha běží), Ukončit ukázku |

Fanoušek: 2 řádky + Zavřít ≈ 59 + 8 + 2 × 45 + 48 + 8 = **213 pt (25 %)**.
Přihlášený mimo obrazovku Sledování: 4 řádky + Zavřít ≈ **303 pt (36 %)**,
popis s verzí přidá asi 8 pt. Dnes 617 pt. Každý podmíněný řádek přidá 45 pt.

## Podmínka

**Start zůstane veliteli v den regaty 1 klepnutí od spuštění appky**
(dlaždice *Velím regatě* → regata). Okno, dlaždice, `veliTady` ani nic
jiného v závěru tu cestu nesmí prodloužit. Kdyby kvůli tomu muselo okno
řízení začít dřív, než navrhuju v A1, přijmu delší okno. Delší cestu
ke startu ne.
