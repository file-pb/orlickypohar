# UX — kolo 3

## A3

**Kruh přiznávám a rozetnu ho pravidlem, ne další změnou názoru.**
V kole 2 jsem přešel k tlačítku dole kvůli palci. Ten argument ale stáhl
sám jeho autor: vstup se použije jednou za den a nemusí ležet v zóně palce
(`1-ergonomie-kolo2`, A3). Proti tlačítku dole zůstaly dva argumenty
a ani jeden nikdo nevyvrátil:
- **čtení by vypadalo jako pult** (`2-design`). Plné tlačítko 48 pt by
  bylo nejtěžším prvkem čtenářské obrazovky, a to je přesně ten dojem,
  který Filipovi vadí;
- **trvale zakryje 48 pt výsledků** (`1-ergonomie`) velícímu ve chvíli,
  kdy výsledky čte.

Zbývá jen, že je daleko od *Spustit* (`9-rizika`). To je **podmínka na
místo**, ne argument pro tlačítko.

**Moje pozice do kola 4:**
1. **Vstup ze čtení ano** — jen při `veliTady` a v okně (uzavřeno 2, 3),
   jedním klepnutím. Ve čtení ho uvidí jediný člověk: ten, kdo dnes velí
   *téhle* regatě. Na cizí, loňské a mimosezónní regatě nepřibude nic.
2. **Tvar a místo: řádka (Ř), pokud ji měření pustí.** Řádka neleží v pásmu,
   kde se po přepnutí objeví *Spustit* nebo *Pojede se další?*
   (`odpocet.tsx:1536`, `:620`). Tvar podle `2-design`: `Radek` 44 pt,
   `voda`, šipka, bez výplně. Stojí u nadpisu a data, tedy u věty „kde
   jsem", a to je správné místo pro přepínač režimu (`7-psycholog`).
3. **Když se pásma překrývají, beru (N), ne (T).** Posunout řádku níž ji
   zaplete do výsledků a proti (T) platí výš řečené. Bez vstupu stojí
   návrat do řízení 3 klepnutí (`1-ergonomie`). Velitel jde do čtení
   jednou za den a zpátky už nejde (`5-jachting`), takže je to únosné.

Pravidlo: **Ř, když se nepřekrývá, jinak N; (T) v žádném případě.**
K měření (`1`, `9`) jedna podmínka z UX: měřit i **zpětný směr**.
Přepnutí posune obsah pod prstem, a druhé klepnutí v řízení na místo,
kde ve čtení byla řádka, nesmí trefit nevratný úkon. Chci číslo, ne odhad.

## A9

**Velet.** Argument z UX: vstup se má jmenovat stejně jako cíl, do kterého
vede. Shodli jsme se, že znakem řízení bude sama `HlavickaVelitele`
(uzavřeno 2) a její jediné slovo je pilulka *velíš ty* / *velí X*
(`index.tsx:1412`) s dialogem *Převzít velení?* (`:1439`). Kdo klepne na
*Velím regatě* a uvidí *velíš ty*, pozná, že je tam, kam chtěl. Kdo klepne
na *Řídím regatu*, čte uvnitř jiné sloveso a musí si je spojit sám.
Přejmenovat to uvnitř by znamenalo měnit text v kotvě. Pravidlo 7 sice
dovoluje „sjednocovat", ale kvůli slovu se do odladěné obrazovky nesahá,
když jde sjednotit vnějšek. Slovo ČSJ *řídit závod* (`5-jachting`) je
pravda o oboru, ale uživatel ho v appce nikde nečte.

## B6

**Argument `9-rizika` beru**, `stavJs` jsem v kole 2 přehlédl:
nouzový start, chyba kontroly a odmítnutá aktualizace (`kebab.tsx:66–75`).
Do šedého popisu 13 pt pod *Účtem* se chybový stav nevejde. Kdo tam
nečeká poplach, nečte ho. Ztratit ho ale nemusíme, a nepotřebujeme na to
ani dva trvalé řádky:

- **v pořádku** → verze v popisu *Účet a nastavení*
  („Nejnovější verze · balíček č. 19", `verze.ts:320`), tak jak se shodlo
  šest ze sedmi;
- **něco je špatně** (nouzový start, chyba kontroly, odmítnutá
  aktualizace, nebo je nová verze) → **jeden stavový řádek nahoře**
  v místě, kde dnes svítí *Nová verze appky* (`kebab.tsx:168`). Hodnota
  „aktualizovat" nebo „chyba" a věta, co se stalo.

Týž vzor jako *Ukončit ukázku*: **trvale nic, nahoře jen stav, který chce
pozornost**. Nepřibude položka, jen podmínka u té existující.
Splní to Filipův důvod („aby se to nemuselo odhadovat",
`ROZCESTNIK.md:297`) i `9-rizika` (diagnostika se neztratí). Jazyk
(„otisk", „balíček č.") nechám `4-jazyk`.

## B7

**(K) teď, (J) jako navazující práce.** (J) je správný cíl. Posádka
u mola nemá volit mezi třemi vstupy (`5-jachting`) a „Kód neplatí" nad
platným kódem je nejhorší chvíle celé nabídky (`7-psycholog`). Jenže kód
k účtu i pozvánka k lodi mají osm znaků z téže abecedy
(`ROZCESTNIK.md`, *Tvar kódu*), takže je **podle tvaru nerozlišíš**.
Rozlišit je musí server (zkusit obojí, nebo jeden endpoint pro oba druhy),
a to je zásah do logiky přihlášení, ne do nabídky. Nemá to brzdit
zeštíhlení.

Do této změny proto: *Klíč k lodi* v tečkách **jen nepřihlášenému** (K)
a druhá věta v chybě `mam-kod.tsx:93` („Máš pozvánku od kapitána? →
Klíč k lodi", `4-jazyk`). Řádek zmizí, až (J) bude hotové, ne dřív.
Ve vztahu k uzavřenému bodu 7: **ověřit** v `app/lode/index.tsx`, co
*Moje lodě* ukážou telefonu bez účtu s klíčem. Ukážou-li lodě z klíče,
stačí bod 7 a (K) odpadá; jinak nepřihlášený vidí *Klíč* místo *Lodí*.

## B8

**Držím „jen když telefon vysílá polohu"** a beru námitku `4-jazyk`: řádek
se pak **nejmenuje *Záznam trasy***, ale podle stavu, „Vysílá polohu",
a vede tam, kde se vysílání vypíná. Argument `5` a `9` („vypínač je na
`/zavodnik`") pokrývá jen den závodu. Záznam trasy z `/tracker` jede
i mimo něj (`tracker/index.tsx:134`, řádek *Odesílání*) a k jeho vypnutí
by jinak vedly tečky → Účet → Záznam trasy. To je přesně ten
„nevím, jak to vypnout" stav, kvůli kterému `9-rizika` řádek bránil.
Mimo vysílání řádek nesvítí, takže nabídka v průměru nezroste.

## B10

- (a) pro — v okně (uzavřeno 4) uvidí rozcestník velitel přesně ve dny,
  kdy na palci záleží.
- (d) pro — `5-jachting` dal důvod. Bez vstupu je to mrtvý kód (zjištěno
  v kole 1).
- (e) pro — vyřeší i dvojici *Domů* / *Sledování* u fanouška (`8-pr`).
  Pozor jen, aby se po zapnutí ukázky (otevře rozcestník, uzavřeno 6)
  neschoval *Domů*, když na rozcestníku člověk zrovna je. Pak by zbylo
  jen *Sledování* a cesta k ostatním dlaždicím by vedla jen přes ně.

## Co nesmí spadnout pod stůl

Okno je **jedno** pro dlaždici *Velím*, vstup ze čtení i `ridim`
a test v `rozcestnik.test.ts` musí ověřit, že pořadatel v lednu přistane
na Sledování, ne ve staviteli. Druhá věc: *Sledování* z teček otevře
dnešní regatu ve čtení i tomu, kdo právě stojí v řízení téže regaty.
Zásobník a `navigate` ho tam nesmějí vrátit gestem zpět.
