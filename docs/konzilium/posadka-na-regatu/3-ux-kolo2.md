# 3-ux — kolo 2

## Kde ustupuju

- **A, „klíč nese účet držitele“ → 1-ergonomie a 9-rizika (regatový klíč).**
  Po Filipově odpovědi 1 můj model nepokryje člověka bez účtu, a těch je na
  molu nejvíc. Regatový klíč funguje i bez účtu, protože pozvánka ke klíči
  účet nepotřebuje (`KliceSprava.cs` ř. 110–126). Beru ho jako **jediný
  model**. Navrhuju ho takhle:
  - **Kdo vydá:** kapitán lodi B v dnešním toku *pozvat telefon* volbou
    „jen na regatu X“, nebo pořadatel z karty prezence. Kód do posádky na
    kartě (`karta.tsx` ř. 663–681 podle 1-ergonomie) dnes zakládá trvalou
    roli `Posadka`. Po F4 a F7 ho má na kartě prezence nahradit QR
    regatového klíče, ne doplnit, jinak bude u stolu dvojí párování.
  - **Co telefon udělá:** v okně regaty X posílá jen regatovým klíčem,
    stálý klíč v tu dobu mlčí. Poslední naskenovaný regatový klíč téže
    regaty přepíše předchozí. Tím se vyřeší i přestup (viz C).
  - **Co telefon ukáže (odpověď pro 2-design):** pravdivé je jméno lodi
    **klíče, kterým telefon právě posílá**. Ne loď z přihlášky a ne loď
    účtu. Karta závodníka má velké jméno brát z aktivního klíče. Řádek
    „spárováno trvale s A“ se ukáže jen tehdy, když se liší.
  - **Co udělá server, když se to nesejde:** to je bod E. Nic dalšího.
- **A, 7-psycholog „telefon nikdy nemění loď sám“** v regatovém klíči
  platí: loď se změní jen skenem, tedy úkonem člověka. Jeho tlačítko
  „Dnes jedu jinde“ nemá být druhá cesta. Patří na obrazovku odmítnutí
  z bodu E jako jediná nabízená akce (odepnout stálý klíč na tuto regatu,
  `SledujSamAsync`).

## Kde držím

- **B, přesun osoby dělá pořadatel, potvrzení osobou ne (proti 9-rizika).**
  Potvrzení osobou mělo chránit před dvěma škodami: zablokovanou prezencí
  soupeře a přivlastněným telefonem. Obě po kole 1 zmizely. Prezence projde
  vždy (shoda) a trasa v modelu A patří klíči, ne seznamu osob, takže zápis
  osoby trasu nepřesune. Zbývá jen falešná poznámka o konfliktu u osoby
  s účtem. Potvrzení by naopak přidalo krok člověku, který v tu chvíli
  chystá loď, a pořadatel by u stolu čekal na cizí telefon. Kontrolu udělá
  osoba sama a dodatečně: v appce uvidí, že je zapsaná u lodi B, a jedním
  klepnutím se odhlásí (obdoba `SledujSamAsync`). Výjimku z kola 1 držím:
  když u lodi A naposledy rozhodl rozhodčí, pořadatel ji podle
  `RozhodlRozhodci` (`Prihlasky.cs`) nezmění, takže přesun jde na
  rozhodčího.
  *Rozhodne-li se proti mně:* pořadatel u stolu nezapíše nikoho s účtem,
  protože nemůže čekat. Posádka zůstane prázdná a kontrola z F3 nebude mít
  co hlídat.
- **D, přihláška nese počet osob a jména jen hostů, ne celý seznam (s Filipem
  2 a 5-jachting, proti předvyplnění od 1-ergonomie).** Opsání z minula je
  právě ten mechanismus, kterým vzniká falešný konflikt. Kapitán ze zvyku
  odklepne háčka, který dnes jede jinde. Když přihláška nese jen počet
  a hosty, není co předvyplňovat.
  *Rozhodne-li se proti mně:* stálé jméno se bude každou regatu opisovat
  a konflikt bude hlásit spíš zvyk kapitána A než skutečnost.

## Kde jsme se shodli

- **F1–F7 beru všechny.** K F3 a F5 jedna podmínka: platí, jen pokud se
  pravidlo 3 vůbec staví (viz Nové, bod 3).
- **Pravidlo 5 v původním znění padá**, prezence lodi projde vždy.
- **C:** systém přestup **nesmí zablokovat**. Seznam posádky čas přestupu
  nést nemusí. Pro trasu, která slouží jako podklad k protestu, nese čas
  sám regatový klíč: host na lodi B naskenuje jeho QR a `KlicLodi.VydanV`
  s časem uplatnění řekne, od kdy posílá za B. Volba „systém umí přestup
  zapsat“ tím připadne klíči, ne `Ucast`, a `Ucast` na rozjížďky dělit
  nemusíme. Pro 7-psycholog: věta pro stůl zůstane jedna, „kdo jede jinde,
  dostane QR té lodi“.

## Nové, co vylezlo z cizích posudků

1. **Na otázku 9-rizika „ukáže appka text odmítnutí?“: ne, a lže.**
   `api.ts` ř. 945–947 udělá z každé odpovědi 409 stav `mimo-okno`.
   `nahravani.ts` ř. 120 zahodí `duvod` ze serveru. Tracker pak ukáže
   *„čeká na rozpravu“* (`tracker/stav.ts` ř. 89–91) a po klepnutí na
   Dokončit natvrdo *„Regata zatím nezačala“* (`tracker/[id].tsx`
   ř. 226–233). Scénář z kola 1: kapitán A sedí na B, loď A přihlášená
   není, a jeho telefon v půlce druhé rozjížďky píše „čeká na rozpravu“.
   Kdyby odmítnutí z bodu E přišlo taky jako 409, ukáže se stejná lež
   a body se budou zkoušet poslat donekonečna.
   **K bodu E:** odmítnutý telefon musí ukázat text ze serveru, ne místní
   překlad stavu. Tenhle druh odmítnutí musí mít vlastní stav, který body
   nedrží ve frontě na příště. Na obrazovce trackeru zůstane trvale, ne jen
   v Alertu po klepnutí. Jedinou akcí bude „Dnes jedu jinde“ (odepnout).
   Text nechávám 7-psycholog.
2. **Bod E nepokryje loď, na které je jen špatný telefon.** Majitel půjčí
   A, posádka A telefon nemá a majitel sedí na B se stálým klíčem A. Za A
   posílá jediný telefon, takže pravidlo „dva telefony, dvě místa“ nikdy
   nezabere a na mapě jede A drahou lodi B. To je přesně Filipův úvodní
   scénář. Dojem, neověřeno měřením: znakem je klíč A, který jede trvale
   v řádu desítek metrů od klíče B. Otázku na číslo dávám 9-rizika.
   Bez toho E Filipův scénář neřeší.
3. **V modelu A seznam osob trasu vůbec neovlivní.** Moderátor napsal, že
   seznam je jen prostředek k trase. Regatový klíč trasu řeší bez něj, takže
   pravidlo 3 a kontrola konfliktu z pravidla 1 jsou pro jádro zadání
   zbytné. Navrhuju je odložit, ne stavět spolu s klíčem.
4. **Bod E nesmí rozhodovat podle pořadí.** Odmítnout „druhý telefon“
   znamená odmítnout ten, který se ozval později. To může být ten správný
   na lodi A a pak se opakuje vada pravidla 5. Server má odmítnout ten
   telefon, jehož poloha se neshoduje s většinou bodů lodi. Kde to nejde
   poznat, má odmítnout oba a pořadateli ukázat obě místa.

## Podmínka

1. **Jeden druh klíče navíc, ne dva:** regatový klíč nahradí kód do posádky
   na kartě prezence a server nesmí zavést druhou cestu přes účet držitele.
2. **Žádné odmítnutí trasy bez věty na telefonu:** dokud appka zahazuje
   `duvod` u 409 (`nahravani.ts` ř. 120), nesmí se stavět žádné nové
   odmítnutí na serveru, ani bod E.
