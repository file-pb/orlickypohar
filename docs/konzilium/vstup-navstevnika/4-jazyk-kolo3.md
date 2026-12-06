# Názvosloví a čeština — kolo 3

## Rozhodnutí

- **γ — hlas 1 (pravdivá hláška), ustupuji od jedné obrazovky.** Moje
  varianta stála na tom, že rozdíl mezi větvemi prozradí chování. Cenu ale
  nese nováček, tedy nejcennější příchozí, a 9-rizika, který riziko vlastní,
  pravdivou hlášku přijal. Text musí být pravdivý do slova: „Na tenhle
  e-mail už u poháru účet je. Přihlas se svým heslem, vyplněná loď počká
  půl hodiny. Heslo nepamatuješ? Nastav si nové.“ „Půl hodiny“ odpovídá
  cookie (`odeslat/route.ts:175`). Holé „loď počká“ by slibovalo víc, než
  web drží.
- **δ — nápis: přijímám *Přidat se do posádky* od 3-ux místo mého
  *k posádce*.** Česky obstojí obojí, ale *do posádky* je přesně fráze
  kapitána (*Přidat do posádky*, ZAVER vstup-kapitana bod 8). Obě strany
  tak mají jedno sousloví a test hlídá jeden tvar. Platí:
  - tlačítko **Přidat se do posádky {LOĎ}**;
  - menu *Závodím* a nadpis `/pripojeni` **Přidat se do posádky**;
  - účet je věta pod tlačítkem: „S tím ti vznikne účet, jen pro tuhle loď.“
  - O tom, co QR otevře, nehlasuji.
- **ζ — bez námitky.** K bodu 4 jen upřesnění, ne námitka: „jedno znění“ je
  `prihlasitLodDoPoharu(rok, lod?)` ze slovníku. Loňská loď v něm dostane
  své jméno (*Přihlásit FAR STAR III do poháru 2027*, ZAVER vstup-kapitana
  bod 7). Totéž platí pro náhled odkazu: infinitiv jako na tlačítku, ne „Přihlas
  loď“, jak bylo v návrhu 8-pr.

## Co nesmí spadnout pod stůl

Při stavbě se nejsnáz zapomene na staré texty, které z nových obrazovek
nejsou vidět. Jde o věty s holým *přihlásit (se)* bez pole hesla: nápověda
(`napoveda/page.tsx:103`), *Moje lodě* (`:132`) a „na přihlášky se musíš
přihlásit“ ve správě (`prihlasky/page.tsx:142`). Opraví je jedině test
z ζ3, a proto musí test vzniknout dřív než nové věty.

## Výhrada

Žádná. V γ i δ jsem ustoupil vědomě, důvody jsou výš.
