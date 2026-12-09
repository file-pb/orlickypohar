# Jachting na Orlíku a ČSJ — kolo 3

Vyjadřuji se k A3, A9, B6–B8, k jedné drobnosti a k bodu 3 uzavřených
(večer předem). Praxi, kterou nemám změřenou, označuji jako praxi.

## Bod 3 uzavřených — večer předem

**Úkon panelu startu, který by se dělal večer předem, neznám.** Večer před
regatou se na klubových regatách ČSJ dělá tohle (praxe):
- vyvěsí se plachetní směrnice a ohlášky. To jsou *Směrnice* a web, ne
  panel startu.
- kontrolují se přihlášky (web, čtení).
- u větší regaty se kladou bóje. To dělá *Stavím trať*, a tu okno den
  předem pouští (uzavřený bod 4).

Čas prvního vyzývacího znamení určují směrnice. Panel startu ho
nevyhlašuje, protože rozjížďku zakládá *Pojede se další?* až ráno na vodě.
U vícedenní regaty se večer prvního dne oznamuje start druhého dne. To ale
spadá do dnů regaty (`jeDenRegaty` s `datumKonce`) a jde to na vývěsku, ne
do panelu. Do kola 4 tedy z mé strany nic.

## A3

**Držím (N): do řízení jen dlaždice *Velím*.** Přidávám dva argumenty
z praxe, měření nechávám `1` a `9`:
1. **Kdo vlastně přijde do čtení své regaty v den regaty a pak chce
   řídit?** Ráno nikdo, to se jde dlaždicí. Po poslední rozjížďce taky
   nikdo, protože se už nestartuje. Zbývá velitel, který si mezi
   rozjížďkami na břehu otevřel pořadí. Na Orlíku se ale mezi rozjížďkami
   zůstává na vodě, na komisní lodi, a pořadí tam nikdo neotvírá
   (`index.tsx:182–204`: „Výsledky na obrazovku rozhodčího nepatří").
   Případ je vzácný a stojí 2 klepnutí (*Domů → Velím*).
2. **Komisní loď se houpe a ruce jsou mokré.** Dvojí klepnutí, kterého se
   bojí moderátor, tam není teoretické. Klepnutí na rozhoupané lodi je
   často dvojí nebo posunuté (praxe). Každý vstup do řízení na stejné
   obrazovce, jako je pozdější *Spustit*, je tedy riziko, které (N) nemá.
   Dlaždice vede na jinou obrazovku a mezi oběma klepnutími je přechod.
Kdyby měření ukázalo, že se pásma nepřekrývají, (T) dole snesu. (Ř) ne.

## A9

**Ustupuji: jedno sloveso, a to *velet*.** Důvody z mého oboru, proti mé
vlastní námitce z kola 2:
- ČSJ sice píše *řídit závod* a *závodní komise*, ale „velet" rozhodčí
  pochopí bez vysvětlování. Není to cizí slovo, jen ne úřední.
- *velíš ty*, *Převzít velení?* a velitelský čas (`OPONENTURA-ROZHODCI.md`)
  už v kotvě jsou. Přepsat je na *řídit* by znamenalo sahat na řetězce
  laděné obrazovky startu jen kvůli souladu s pravidly ČSJ. Na vodě by to
  nikomu nepomohlo.
- *velet* má navíc jednu praktickou výhodu: k velení patří **převzetí**
  (A7, zástup za nemocného kolegu) a „převzít velení" je v češtině pevné
  spojení. „Převzít řízení" by se dalo číst jako převzetí lodi.

Podmínka: **„řídit" ani „řízení" se do textu appky nedostane**. Zůstanou
slovem konzilia (`4-jazyk`, kolo 2, *Nové* bod 2). Jedno riziko pro
`4-jazyk`: na lodi „velí" kapitán. Na rozcestníku to nevadí, protože
*Velím regatě* má předmět, a kapitán v appce velí lodi, ne regatě.

## B6

**Jinak: řádek s verzí ukázat jen tehdy, když stav není v pořádku.**
Argument `9-rizika` se `stavJs` je správný. Řádek nese nouzové spuštění,
chybu kontroly, odmítnutou aktualizaci a **připravenou aktualizaci**
(`pripravena: aktualizace.isUpdatePending`, `kebab.tsx:66–75`). Z praxe:
- Na komisní lodi před první rozjížďkou je právě tohle to, co rozhodčí
  potřebuje vidět. Telefon má staženou opravu a čeká na restart, nebo jede
  nouzově na starém JS.
- Restart uprostřed dne nechce. Chce o tom ale vědět ráno u mola.

Statický popis *Účtu* tohle neunese. Popis se čte jednou a pak se
přestane číst, chybový stav se v něm ztratí. Návrh:
- **Normální stav** (aktuální, nic nečeká): verze jen v popisu *Účet
  a nastavení*, žádný řádek navíc. Tím se plní zadání („zeštíhlit").
- **Nenormální stav**: řádek se rozsvítí lidskou řečí, bez „otisk"
  a „balíček č." (`4-jazyk`). Třeba „Nová verze čeká na restart", „Appka
  jede nouzově", „Kontrola verze selhala".

Je to tentýž princip jako *Nová verze* nahoře: řádek se ukáže, jen když se
dá něco udělat nebo je něco špatně.

## B7

**Ustupuji k (K) v téhle změně, (J) jako navazující práce.** K tomu
připojit text v chybě, jak navrhuje `4-jazyk` (`mam-kod.tsx:93`).
- (J) je zásah do logiky přihlášení. Konzilium o tečkách ho nemá tahat
  s sebou.
- (K) cestu zachová hned a bez rizika.

Pořadí z praxe: náhradník u mola nejdřív klepne na modré *Přihlásit*,
protože je nejvýraznější (`8-pr`, kolo 1). Na *Klíč k lodi* v tečkách se
dostane až po neúspěchu. Proto ten text v chybě: „Máš pozvánku od
kapitána? Otevři *Klíč k lodi*." (jméno nechám `4-jazyk`). Je to jediná
věta, a dokud není (J), dělá z omylu cestu.

## B8

**Ustupuji k „jen když telefon vysílá polohu"** (`1`, `2`, `3`, `7`),
pojmenované podle vypínače (`4-jazyk`): *Vysílání polohy*. Proč opouštím
„pryč": `/zavodnik` je dosažitelné z rozcestníku jen v den regaty (*Jedu
závod* podle dnešního dne, `rozcestnik.ts`). Skutečný případ z praxe:
posádka po regatě nakládá loď na vozík a jede domů, telefon pořád vysílá
a další den už *Jedu závod* na rozcestníku není. Řádek, který svítí jen
při běžícím vysílání, tohle zavře a jinak v tečkách nestojí. Řídí se
stavem, ne rolí, takže sedí s uzavřeným bodem 7.

## B10

- (d) *Zkouška startu* na Účtu u *Zvuku na startu*: trvám na jedné větě.
  Rozhodčí ráno zkouší, jestli je telefon slyšet přes vítr a motor
  komisní lodi. Jiné místo, kde si zvuk zkusí bez skutečné rozjížďky,
  appka nemá (`zkouska.tsx`).

## Co nesmí spadnout pod stůl

`veliTady` musí pustit rozhodčího ročníku na kteroukoli zastávku, jinak
nepůjde zástup za nemocného kolegu; server přitom musí vynutit převzetí
velení (8c), aby cizí rozhodčí nevzal startérovi čas. Ukázková regata musí
být datovaná na dnešek při každém spuštění ukázky, jinak se s oknem dne
regaty ukázce řízení tiše ztratí.
