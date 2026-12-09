# UX — kolo 4

## Hlasování

**H1: N.** Hlasuju podle pravidla, které jsem napsal v kole 3, ještě než
bylo měření známo: řádka pod datem (Ř) jen tehdy, když se nepřekryje s
panelem startu, jinak (N), tlačítko dole (T) v žádném případě. Měření
překryv ukázalo (`1-ergonomie`, `2-design`: o 11–16 pt přes *Ohlásit
rozjížďku*). Proti (T) dál platí, že ze čtení udělá pult a zakryje výsledky.
Návrat do řízení za 3 klepnutí jednou za den je levnější než druhý
vchod do režimu, který se má otevírat jen úmyslně (`7-psycholog`).

**H2: Ř+V.** Měním proti kolu 3, protože `4-jazyk` v kole 3 přinesl
argument, na který jsem neodpověděl. Moje pravidlo „vstup se jmenuje
jako cíl" platí, jenže cílem dlaždice je **řízení komisí**. Velení je
žeton, který z komise drží jen jeden (`index.tsx:1446`, „Hlavní je vždycky
jeden"). Pod (V) klepne pomocník na *Velím regatě* a hned čte *velí Novák*,
takže obrazovka vyvrací dlaždici. Pod (Ř+V) čte „řídím regatu, velí
Novák" a to je správný model. Na kotvu se nesahá v žádné variantě.

**H3: P+S.** Šedý popis pod jménem *Účet a nastavení* poplach nenese,
přestane se číst po prvním otevření (`4-jazyk`, `5-jachting`). Stav, který
chce pozornost, patří nahoru, kde dnes svítí *Nová verze*. Je to stejný vzor
jako *Ukončit ukázku* a *Vysílání polohy*: trvale nic, rozsvítí se jen
stav, se kterým je potřeba něco udělat.

## Co nesmí spadnout pod stůl

Okno dnů regaty musí být **jedno** pro dlaždici řízení (ať se jmenuje
podle H2 jakkoliv) i pro `ridim`; *Stavím trať* má totéž okno plus den
předem. Test v `rozcestnik.test.ts` musí ověřit, že
pořadatel v lednu přistane na Sledování, ne ve staviteli. *Sledování*
z teček otevře dnešní regatu ve čtení i tomu, kdo v ní právě řídí,
a gesto zpět ho nesmí vrátit do řízení (`navigate`, ne `push`,
`kebab.tsx:88`).

## Výhrada

UX nepodepíše jen variantu, ve které se ze *Sledování* dá dostat do řízení,
a ta je uzavřená. Jinak žádná.
