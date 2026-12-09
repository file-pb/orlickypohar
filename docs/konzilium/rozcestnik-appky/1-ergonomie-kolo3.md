# Ergonomie ovládání — kolo 3

390 × 844 pt, horní okraj 59 (`_layout.tsx:68`), bez proužku spojení a pruhu
nové verze. Řádky textu z `lineHeight`, jinak přirozená výška SF (26 pt ≈ 31,
14 pt ≈ 17), s chybou asi ±3 pt.

## A3 — měření, o které moderátor žádal

**Čtení, řádka pod datem** (`index.tsx:637–672`, `ui.tsx:103`, `:310`):

| prvek | y od–do |
|---|---|
| začátek obsahu (59 + padding 16) | 75 |
| nadpis 26/700, jeden řádek, `marginBottom` 16 | 75–122 |
| datum 14 pt, `marginTop` −8, `marginBottom` 8 | 114–139 |
| **řádka (Ř), `Radek` 44 + linka** | **139–184** |

**Řízení po přepnutí** (hlavička `index.tsx:1344–1350` a pilulka `:1388`,
panel `odpocet.tsx:2020`, `:2087–2114`):

| prvek | y od–do |
|---|---|
| `HlavickaVelitele`, `marginTop` −2, pilulka 44, `marginBottom` 12 | 73–129 |
| panel: okraj 1 + padding 16, obsah od | 146 |
| *Pojede se další?* → tlačítko **Ohlásit rozjížďku** (`odpocet.tsx:620–640`) | **204–260** |
| rozjížďka čeká → tlačítko **Spustit startovní proceduru** (`:1520–1537`) | **228–284** |
| rozjížďka bez času → *Spustit* pod *Zapsat čas startu* | asi 354–410 |

**Verdikt: při krátkém jménu regaty se pásma nepřekrývají, při delším ano.**
- Při nadpisu na jeden řádek a odznaku stavu vedle něj zbývá mezi řádkou (Ř)
  a *Ohlásit* **20 pt** a mezi řádkou a *Spustit* **44 pt**.
- Nadpis a odznak stojí v řádku se zalamováním (`index.tsx:662`, `flexWrap`).
  Na šířku zbývá 358 − 44 = 314 pt (`ui.tsx:103`). Když se jméno s odznakem
  nevejde, spadne odznak na další řádek. Odhaduju to od asi 16 znaků písmem
  26/700, je to odhad šířky, ne měření fontu. Odznak s `marginBottom` 16
  přidá asi 36 pt a řádka se posune na **175–220**. Tím **překryje
  *Ohlásit rozjížďku* (204–260) o 16 pt**. Jméno přes asi 22 znaků se
  zalomí samo, posun je pak +31 až +67 pt a řádka zasáhne i *Spustit*.
- Délku jména píše pořadatel, takže bezpečné rozmístění se u (Ř) zaručit nedá.

*Ohlásit rozjížďku* sice proceduru nespustí, ale je to nevratný zápis:
založí rozjížďku a server to pustí bez horní meze (`9-rizika`, kolo 1).
Podmínka `9-rizika` tak u (Ř) **splněná není** a varianta (Ř) pod datem
podle mě padá. Přesunout ji jinam v horní části nejde. Nad nadpisem by
ležela na 75–119, přesně na pilulce *velíš ty / převzít velení* (73–117).

**Tlačítko dole (T).** Spodní okraj displeje je asi 34 pt, takže
48 pt s odstupem 16 leží na **746–794**. V řízení je na tomhle pásmu:
- rozjížďka čeká: *NA STARTU* 359–552 (`odpocet.tsx:1082`, dlaždice 80 + 10,
  `:2008–2010`), *ZA JÍZDY* od 570 a pás trestů. Kterákoli dlaždice tam otevře výběr lodi nebo
  potvrzení (`odpocet.tsx:1104`), nic nespustí jedním klepnutím;
- *Pojede se další?*: panel končí kolem 420, pod ním prázdno.
- *Spustit* ani *Ohlásit* do pásma 746–794 nezasáhnou v žádném stavu, ani
  při dlouhém jménu, protože hlavička velitele jméno zalamovat nenechá
  (`flexShrink: 1`, jeden řádek 17 pt).

Proto se k (T) vracím: změnilo se měření, ne názor. Podmínky trvají: jen `veliTady` v okně, jedno klepnutí, 48 pt. K výhradě
`2-design` (tlačítko zakryje konec výsledků): `paddingBottom` čtení je dnes
48 (`index.tsx:639`). Pod tlačítkem musí být aspoň 48 + 16 + spodní okraj,
jinak poslední loď ve výsledcích zmizí pod ním.
**Pořadí pro kolo 4: (T), jinak (N).** Bez vstupu stojí návrat ze čtení
do řízení 3 klepnutí (tečky → Domů → Velím), jednou za den, to unesu.

## B6 — řádek s verzí a `stavJs`

Argument `9-rizika` se dá splnit bez řádku: řádek ukazuje řetězec
`verzeKratce` (`kebab.tsx:78`) a do něj už `stavJs` patří
(`verze.ts:322`, `stavJsKratce`). Popis *Účtu a nastavení* tak dostane
**tentýž řetězec**, včetně nouzového startu, chyby kontroly i odmítnuté
aktualizace. Nic se neztratí a je vidět hned po otevření teček, stejně
jako dnes. Je potřeba jedna věc navíc: barva. `Radek` dnes kreslí popis
vždycky v `tlumeny` (`ui.tsx:300`), ale chybový stav má mít `vystraha`.
Rozměry:
- delší řetězec (*Máš balíček č. 18 · v obchodě je č. 19 · …*) se ve 13 pt
  zalomí na 2–3 řádky a řádek *Účtu* bude mít 60–68 pt;
- dnes zabírají řádek s verzí a *Účet* 44 + 45 = 89 pt;
- úspora je tedy 21–29 pt a nepřibude žádné klepnutí.

Zvláštní řádek jen pro chybu není potřeba.

## B7 — posádka s pozvánkou, bez účtu

Klepnutí k naskenování:
- (J) *Přihlásit* (vidět na každé obrazovce, `kebab.tsx:106`) → sken =
  **1 klepnutí**, v tečkách 0 řádků;
- (K) tečky → *Klíč k lodi* → sken = **2 klepnutí**, každému nepřihlášenému
  řádek navíc (45 pt). Je to i fanoušek, tedy největší skupina;
- pod *Moje lodě a posádka* to dnes **nejde**. `app/lode/index.tsx` na
  `/klic` neodkazuje (grep 9. 12., jediný odkaz je `Telefony posádky`, `:126`).
  „Klíč pod Moje lodě" je tedy nová cesta, kterou je třeba postavit.

Cíl je (J): pro náhradníka u mola nejlevnější a nabídku neprodlouží. Patří-li
do navazující práce, beru (K) jako mezikrok. *Klíč k lodi* nesmí
z teček zmizet dřív, než bude hotová jedna ze dvou náhrad.

## B8 — Záznam trasy: ustupuju k „pryč"

Kolik klepnutí stojí vypnutí vysílání z cizí obrazovky:
- s řádkem v tečkách: tečky → Záznam trasy → vypnout = **3**;
- bez něj, posádka s přeskočeným rozcestníkem: tečky → Domů (= `/zavodnik`,
  `nabidka.ts:28–30`) → pozastavit (`zavodnik.tsx:400–420`) = **3**;
- záznam spuštěný z Účtu: tečky → Účet → Záznam trasy = 3 do obrazovky.

Rozdíl je nanejvýš jedno klepnutí. Podmíněný řádek by přidal stav nabídky
a druhé jméno pro vypínač (`4-jazyk`). Ustupuju k `5` a `9`, s podmínkou: `/zavodnik` vypínač nikdy neztratí a *Domů*
vysílající posádku dovede na `/zavodnik`.

## B10

- (a) Po oknech z bodu 4 vidí velitel rozcestník jen ve dny regaty: hlavní
  dlaždice nejvýš (y 137–213), pod dlaždicemi 455 pt prázdna. Drobnost, ale v pravý den.
- (e) `navigate` (uzávěr 1) řeší zásobník, ne délku; skrýt řádek aktuální
  obrazovky ušetří fanouškovi 45 pt (*Domů* = *Sledování* = `/rocniky`).

## Co nesmí spadnout pod stůl

Rozhodne-li se pro (T), čtení potřebuje `paddingBottom` aspoň 48 + 16 +
spodní okraj, jinak tlačítko zakryje poslední loď ve výsledcích. Při
jakékoli změně horní části čtení je potřeba znovu změřit, kam se při
dvouřádkovém nadpisu posune, proti *Ohlásit* (204–260) a *Spustit* (228–284).
