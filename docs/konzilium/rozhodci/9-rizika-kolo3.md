# Bezpečnostní analytik a risk manager — kolo 3

## Rozhodnutí a hlas
Rozhodnuté A–G beru. B splňuje moji podmínku z kola 2: jedna transakce,
zápis kdo a kdy, věta se jmény a 2 K. To, že předávat smí jen rozhodčí, je
přísnější, než jsem chtěl, a nevadí mi to.

**H1: α (*čeká na zapsání*).** Stav říká, kdo je teď na tahu (pořadatel),
a navazuje na *zapsaná* z E. Je to jediné z obou slov, které brání tichému
čekání „jestli už“. Jazyk je ale věc 4-jazyk, takže je to slabý hlas.

**H2: β (zrušit kapitány a všechny klíče, posádka zůstane k odebrání).**
Skutečné riziko jsou klíče, které posílají polohu za loď, a vazba Kapitán,
se kterou jde loď přihlásit. Obojí β ruší v téže transakci. Je to přesně
závěr kapitána (`vstup-kapitana/ZAVER.md:93-96`). Podmínka: posádka po
dřívějším majiteli nesmí vydat klíč ani loď přihlásit, dokud ji nový
majitel nepotvrdí. Pokud vazba Posádka něco z toho dnes umí, platí α.

**H3: β (potvrzení v obrazovce, hodiny běží dál).** Měnil jsem hlas kvůli
měření od 1-ergonomie: `window.confirm` zastaví překreslování hodin
a `cil.tsx:388,422` jsou úkony u startu (převzít velení, odložit, odvolat).
Startér, kterému během dialogu zamrzne odpočet, může dát další signál ve
špatný čas. Data se tím neztratí, ale přesně tohle pojistka hlídat má.
Musí to zůstat na 2 K a potvrzovací tlačítko na místě prvního klepnutí.

**H4: α (hosta schválit před uznáním).** Uznané pořadí se nesmí hnout
potichu. β by vedle deaktivace otevřela druhou takovou cestu (8-pr).
Host, o kterém se ještě nerozhodlo, má být mezi podmínkami uznání. Pak
rozhodčí na schválení nezapomene a nic nevratného se nestane.

**H5: α (do zpětné revize).** Věcně rozhoduje 5-jachting. Z rizika plyne
jen to, že jedna lhůta a jedno zkrácení za den znamenají méně úkonů s
důvodem, a tedy méně příležitostí k omylu (dnes 3× totéž, R11).

## Co nesmí spadnout pod stůl
1. Zrušení klíčů a vazby Kapitán při předání **v téže transakci** se
   zámkem lodi a zápisem předchozího majitele. Druhé klepnutí bez toho je
   jen pocit bezpečí (`PrevzetiLodi.cs:178-226`, dnes ani jedno).
2. Trest a OCS na vodě do `outbox` s časem klepnutí
   (`app/src/lib/api.ts:354-369` posílá přímo, `index.tsx:565-570`
   při chybě jen „zkus to znovu“). Jinak se trest bez signálu tiše ztratí,
   přestože komentář v kódu slibuje opak.

## Výhrada
Žádná k rozhodnutému. U D podepisuju za předpokladu, že úkon *Zastoupit mě
na této regatě* zůstane přepnutím dvou existujících přepínačů se zápisem
kdo a kdy. Kdyby z něj vznikla role rozhodčího na regatu, je to proti
Rámci 1 a musí se to vrátit konziliu.
