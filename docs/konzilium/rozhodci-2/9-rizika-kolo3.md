# Bezpečnostní analytik a risk manager — kolo 3 (druhý běh)

## Rozhodnutí

**A: A2.** Troubit až po potvrzení serverem. Autoritou velení je podle
Rámce 3 server (`OPONENTURA-ROZHODCI.md:600-604`). Telefon, který zatroubí
bez signálu, může dát druhé znamení vedle velitele, o jehož převzetí ještě
nikdo neví. Vysílačka tu mezeru překlene a vlajky platí dál.

**B: B1.** Automatický DNF bez okna v PS je tiché rozhodnutí, které v appce
nejde opravit. „Lodě bez kódu“ jako podmínka uznání přesune rozhodnutí
večer k papíru a trasám. Nic se tím neztratí a nic nezapíše za nikoho.

**C: C1.** Formulář s pěti výsledky bez záznamu protestu by slíbil,
co nikde nebude (pravidlo 5). Upozornění „soudíš vlastní rozhodnutí“
podložená data má, takže jde hned. Podmínka: záznam protestu (strany,
výsledek, komise, kdo a kdy) je **další stavba se jménem v pořadí**, ne
„někdy“, protože do té doby zamítnutý protest nezanechá stopu.

**D: D1.** Vrácení zrušené rozjížďky mění pořadí poháru a ruší rozhodnutí,
které na vodě vzít zpět nešlo. Volba ze dvou důvodů je ten zápis, který
vzor 9 chce, a stojí jedno klepnutí.

**E: E1.** Pozdě doručené přijetí by z platné trati udělalo důvod
k nápravě (ZPJ 27.1). Přímé přijetí s odmítnutím po znamení je jediná
cesta, kde to rozhodčí vidí včas.

**Ke shodám 1–8:** bez námitky. K bodu 5 jen upřesňuju: „zůstane
v záznamu“ znamená `OkolnostRozhodnuti` s časem klepnutí a důvodem
odmítnutí, ne log serveru. Log komise večer neuvidí.

## Co nesmí spadnout pod stůl
1. Server musí krýt, co obrazovka na vodě slibuje: úkony podle času
   klepnutí, pomocník na den jen dojezdy a kódy s `DoV` na serveru,
   ovládání velitele podle práv k *té* regatě a odmítnutí úkonů starého
   velitele po převzetí. Bez toho fronta tiché selhání neodstraní, jen ho
   odsune.
2. Fronta pod jedním druhem na rozjížďku a odklad s časem jako jedno
   tělo (dnes čas dorazí dřív a odklad ho smaže, `Procedura.cs:190`,
   `index.tsx:391-395`). `cekajici-start.ts` s jedním místem musí zmizet
   dřív, než do fronty přibudou zrušení a tresty.

## Výhrada
Podepisuju s podmínkou z kola 2:
- odebrání pořadatele odškrtne jeho pomocníka ve stejné transakci;
- předání (bod 4) a odebrání role se zapíšou (kdo, kdy), dřív než
  obrazovka větu „Zapíše se“ ukáže.

Dokud zápis neexistuje, věta se na obrazovku nedává.
