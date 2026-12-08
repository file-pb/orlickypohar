# 1-ergonomie — kolo 3

Měřeno z kódu, ne na zařízení. Krok = klepnutí, sken, vyplnění pole nebo
přepnutí aplikace.

## Kde ustupuju

**γ. Měření 2-design beru a beru jeho doporučení, tedy rozbalovač.**
Počty sedí s CSS: `padding-right` 132 px pro jedno tlačítko 112 px
(`globals.css` ř. 7862–7863), druhé tlačítko by ze jména ubralo 50 px.
Moje „mimo rozbalovač“ z kola 1 stálo na frontě hostů u stolu. Od kola 2
platí odhad 5-jachting, že host u stolu většinou nestojí a karta je jen
záloha. Pro zálohu se vyměňovat slot `.rp-hl` a stěhovat „na místě“
(`karta.tsx` ř. 531–534) nevyplatí.

Kroky pořadatele: rozbalit řádek (1) → *QR na regatu* (2) → zvětšit QR (3).
Výměna slotu by dala 2 kroky. Rozdíl je jedno klepnutí u cesty, kterou jde
menšina.

Na rozbalovači chci dvě věci, jinak ho nebrat:
- QR se po klepnutí zvětší na celou šířku obrazovky. Dnes má 96 px
  (`globals.css` ř. 7937), na 390 pt asi 16 mm, a to se přes stůl podle
  mého odhadu nenaskenuje;
- stojí přesně tam, kde dnes *Kód do posádky* (`karta.tsx` ř. 663–681).
  Pořadatel to místo zná a hledat nic nemusí.

## Kde držím

**α. Appka napojená na účet kód do posádky uplatní (varianta 1).**
Počítám pro člověka s účtem, který má appku napojenou a na webu
v telefonu přihlášený není. QR naskenuje v appce.

Varianta 1, uplatnit:
1. *Naskenovat QR*
2. sken; appka zavolá `/ja/pripojeni` a ukáže výsledek s tlačítkem z bodu A
3. *Posílat polohu za loď B z tohohle telefonu*
   (+1, když telefon drží stálý klíč jiné lodi: dialog F)

**Celkem 3, nejvýš 4 kroky.** Žádné přepnutí aplikace, žádné heslo.

Varianta 2, přesměrovat. Cesta podle `pripojeni/akce.ts` ř. 23–36
a `pripojeni/page.tsx` (krok účtu):
1. *Naskenovat QR*
2. sken; appka ukáže větu a *Otevřít na webu*
3. *Otevřít na webu* (přepnutí do prohlížeče)
4. `/pripojeni` s předvyplněným kódem → *Přidat se do posádky*
5. bez sezení akce kód zamluví a pošle na krok účtu → odkaz *Přihlásit se*
6. jméno
7. heslo (správce hesel může 6 a 7 sloučit do jednoho kroku)
8. *Přihlásit se* → `/pripojeni/dokonceni` → `/moje-lode?stav=nove`
9. přepnout zpátky do appky
10. nabídka → *Moje lodě a posádka*
11. vybrat loď B
12. *Posílat polohu za loď B z tohohle telefonu* (+1 s dialogem F)

**Celkem 12, se správcem hesel 11, s dialogem F 12–13 kroků a dvě
přepnutí aplikace.** Rozdíl je 8–9 kroků a dvakrát přechod mezi aplikacemi.
U 40–70 lidí za život lodi (6-byznys) to dává asi 350–600 kroků navíc,
navíc se to stane přesně v chvíli, kdy člověk stojí s kapitánem na molu.
Cenu v hodinách nechávám 6-byznys. Varianta 1 volá endpoint, který web
používá už dnes, a výsledek vede rovnou na tlačítko A, které se staví tak
jako tak.

Argument 6-byznys „účet se zakládá na webu“ platí jen pro člověka **bez**
účtu. Pro něj shodně platí přesměrování s kotvou. Varianta 1 se týká jen
appky, která účet už zná.

## Varianty k hlasování

**α. Kód do posádky naskenovaný v appce, která je napojená na účet:**
1. **Uplatnit** voláním `/ja/pripojeni` a hned nabídnout tlačítko A.
   3–4 kroky, bez přepnutí aplikace. Cena: 6-byznys (jde o přírůstek nad
   čtečkou, která se staví tak jako tak).
2. **Přesměrovat** na `/pripojeni#kod=…`. 11–13 kroků, dvě přepnutí
   aplikace a přihlášení na webu. Cena: 0 h nad čtečkou.

Appka bez účtu přesměruje v obou variantách.

**γ:** shoda, rozbalovač se dvěma podmínkami výš. Hlasovat netřeba.

## Podmínka

**η. Pořadí 6-byznys moji podmínku splňuje jen napůl.** Jedna čtečka
s větou je v kroku 0 a klíč na regatu v kroku 3, to sedí. Jenže čtečka
v kroku 0 klíč lodi **uplatní** (6-byznys B), a tím přepíše stálý klíč.
Dialog F je ale v pořadí až u tlačítka 3-ux v kroku 1. **Dialog F musí
přijít ve stejném kroku jako čtečka, tedy v kroku 0.** Jinak krok 0 vyrobí
přesně ten tichý přepis, který F zakazuje (KOLO3, F: „staví se hned“).

Pro γ platí: QR na regatu na kartě se nestaví bez zvětšení po klepnutí.
