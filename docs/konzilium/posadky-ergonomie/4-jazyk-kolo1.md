# 4-jazyk — kolo 1

## Co je dobře

1. **Slovník má jedno místo a test** (`web/lib/slovnik-kapitana.ts`,
   `web/testy/slovnik.test.ts`). Nová jména stačí zapsat tam a do `ZAKAZANE_*`.
2. **Kapitánova volba se popisuje účelem, ne nástrojem** (vstup kapitána,
   ZAVER bod 8): „Bude loď vidět u sebe v appce“, „Jen poveze telefon, který
   posílá polohu“ (`moje-lode/page.tsx` ř. 570, 595). Kapitán nemusí vědět,
   co je kód a co pozvánka. Tenhle princip má řídit i jméno nového úkonu.
3. **Chybové hlášky říkají, co se stalo, i co dál**, jednotně tykáním a bez
   technických slov: „Místo v posádce už nečeká — zamluvení platí hodinu.
   Zadej kód znovu, nebo si řekni kapitánovi o nový.“ (`pripojeni/ucet/route.ts`
   ř. 30), obdobně `app/src/app/klic.tsx` ř. 52 a 76.
4. **Platnost stojí u výsledku**: „Platí čtvrt hodiny a může ho použít víc
   lidí“, „Platí 48 hodin a jen pro jeden telefon“ (`moje-lode/page.tsx`
   ř. 544, 558).
5. **Odepnutí je odlišené od odchodu** (`klic.tsx` ř. 130). Totéž rozlišení
   host potřebuje mezi stálým klíčem a klíčem na regatu.

## Co je špatně

### 1. „Host“ už znamená loď, ne člověka
- **Nález** — *Host* je dnes **loď nebo kapitán mimo pohár** na jednu regatu:
  „**Host na jednu regatu**, který do poháru nechce, se domluví
  s pořadatelem“ (`web/app/napoveda/page.tsx` ř. 109), „Jedeš jen tuhle regatu
  jako host a do poháru nechceš?“ (`serie/[slug]/zavody/[zavod]/prihlaska/page.tsx`
  ř. 211), vstup kapitána „host přes pořadatele“ (ZAVER, *Co se nemění*).
  Rámec `posadka-na-regatu` (bod 5) zavádí *hosta* jako **člověka v cizí
  posádce**.
- **Proč to vadí** — Na rámcové větě pro kartu prezence „kormidelník, počet
  a hosté“: pořadatel zapisující hostující loď čte „hosté“ jako lodě, kapitán
  hostující lodi jako výzvu vypsat sebe. Dvě úrovně, jedna obrazovka.
- **Návrh** — *Host* zůstává lodi (je starší a je v nápovědě). Člověk je na
  obrazovce **posádka na regatu** proti **stálé posádce**, štítek u jména
  „na regatu“. Obojí se skloňuje pravidelně („do posádky na regatu“).

### 2. Holé „kód“ má čtyři významy a appka posílá člověka do špatného pole
- **Nález** — (a) *kód do posádky*, čtvrt hodiny, víc lidí (`pripojeni/page.tsx`
  ř. 75, `karta.tsx` ř. 680); (b) kód pozvánky ke klíči, 48 h, jednou („kód
  opiš“, `klic/page.tsx` ř. 57; „Kód uvidíš jenom teď“, `app/src/app/lode/[lod].tsx`
  ř. 118); (c) kód účtu, obrazovka **„Mám kód“** (`app/src/app/mam-kod.tsx`
  ř. 192); (d) kód výsledku DNF („Zrušit kód lodi“, `cil.tsx` ř. 796).
- **Proč to vadí** — Appka píše „Jezdíš s někým? Nech si od kapitána ukázat
  kód.“ (`app/src/app/lode/index.tsx` ř. 75). Jediné pole na kód v appce je
  *Mám kód* a bere kód účtu. Kód do posádky tam skončí hláškou „Kód neplatí.
  Vystav si na webu nový — platí jen pár minut a jednou.“ (`mam-kod.tsx`
  ř. 93): pravdivou o jiném kódu, takže člověka pošle vystavovat kód, který
  vystavit nemůže.
- **Návrh** — Do slovníku a testu jako u holého „Přihlásit“: **holé „kód“ se
  na obrazovce nepíše**, vždy *kód do posádky* nebo *kód k účtu*. U (b) slovo
  zmizí (bod 3). `lode/index.tsx` ř. 75: „…ukázat kód do posádky a zadej ho
  na webu v *Přidat se do posádky*.“

### 3. Pozvánka ke klíči má pět jmen a jedno sloveso lže
- **Nález** — Táž jednorázová věc je *pozvánka* (`klic/page.tsx` ř. 61; appka
  „Vystavit pozvánku“, `[lod].tsx` ř. 134), *odkaz* („Poslat odkaz do
  telefonu“, `moje-lode/page.tsx` ř. 601; „vystavit nový odkaz“, ř. 559),
  *kód* (bod 2), *klíč* (nadpis „Klíč k lodi“, `klic/page.tsx` ř. 29) a *QR*.
  „**Poslat** odkaz“ nic neposílá, ukáže QR k načtení foťákem (ř. 553).
- **Proč to vadí** — Po „Poslat“ kapitán čeká zprávu a hledá, komu odešla.
  Web a appka tutéž věc vystavují pod jiným slovesem i jménem.
- **Návrh** — Jednorázová věc je jen **pozvánka**, její výsledek **klíč
  k lodi**. Na webu tlačítko **„Vystavit pozvánku“** jako v appce, *odkaz*
  a *kód* u ní zmizí („nebo opiš pozvánku“).

### 4. Tři slovesa pro vstup do posádky, nápověda odkazuje na mrtvé jméno
- **Nález** — Menu a stránka: *Přidat se do posádky* (`menu.tsx` ř. 61,
  `pripojeni/page.tsx` ř. 52); tamtéž „Požádat o **připojení**“ (ř. 139);
  hláška „k lodi jsi **připojený**“ (`moje-lode/page.tsx` ř. 55); nápověda
  „Jak **připojit** posádku“, „**Připojovací** kód … zadává se na
  **Připojení k lodi**“ (`napoveda/page.tsx` ř. 121–124, 138). Stránka
  „Připojení k lodi“ neexistuje.
- **Proč to vadí** — Kdo jde podle nápovědy, hledá v menu slovo, které tam
  není. *Připojit* navíc sousedí s *napojit / odpojit* telefon k účtu
  (`mam-kod.tsx` ř. 205, 211) a *připnout / odepnout* sledování (`klic.tsx`
  ř. 134): čtyři podobná slovesa pro tři různé věci.
- **Návrh** — Pro člověka jen **přidat (se) do posádky**: „Požádat o místo
  v posádce“, „Hotovo, jsi v posádce lodi {loď}“, nápověda „Jak přidat
  posádku“. *Připojit* zůstane jen v kódu (`PripojovaciKod`).

### 5. „Posádka“ znamená tři skupiny a kapitána od člověka dělí jedno „se“
- **Nález** — Kapitánův oddíl *Přidat do posádky* (`moje-lode/page.tsx`
  ř. 535, 551, 565) proti člověkovu *Přidat se do posádky* (`menu.tsx` ř. 61).
  Pod kapitánovým nadpisem je i pozvánka pro telefon, která roli `Posadka`
  nedá, a držitel pozvánky se jmenuje *posádka* („Telefon posádky se k lodi
  páruje pozvánkou“, `lode/index.tsx` ř. 150). K tomu „Ty jsi posádka“
  (`moje-lode/page.tsx` ř. 327), „Kdo zadá kód, je posádka“
  (`pripojeni/page.tsx` ř. 101, `karta.tsx` ř. 677).
- **Proč to vadí** — S posádkou na regatu bude *posádka* znamenat role,
  držitele telefonu i hosty. Dojem, neměřeno: kapitán hledající svou posádku
  klepne v menu na „Přidat se do posádky“. *Posádka* o jednom člověku zní
  jako strojový překlad role.
- **Návrh** — Kapitánův oddíl **„Posádka a telefony“** (místo, ne úkon),
  tlačítka pod ním podle účelu. Držitel pozvánky je **telefon na lodi**.
  O jednom člověku „jsi v posádce“; štítek role „posádka“ (`lib/pripojeni.ts`
  ř. 23) může zůstat.

### 6. „Posílá se lodi“ proti „posíláš za loď“
- **Nález** — Appka: „Trasy z tohohle telefonu se posílají **téhle lodi**“
  (`klic.tsx` ř. 112, `lode/index.tsx` ř. 151). Rámec: „Dnes posíláš **za A**“
  (bod 8), „Za loď A teď posílá polohu i jiný telefon“ (bod 6).
- **Proč to vadí** — Dativ říká, že trasu dostává loď. Host na B se stálým
  klíčem A čte „téhle lodi“ jako „lodi, na které sedím“, tedy přesně záměnu,
  kterou má karta závodníka odhalit.
- **Návrh** — Jedna vazba všude: **„posílá polohu za loď {jméno}“**.

### 7. Jméno lodi v pádě, který neunese
- **Nález** — „Kdo se mnou jezdí **na {vybrana.nazev}**“ (`moje-lode/page.tsx`
  ř. 324) dá „na Hvězda“; „Přidat se do posádky {z.lod}“ (`pripojeni/page.tsx`
  ř. 166, 204) dá „do posádky Hvězda“; rámcové „za A“ dá „za Hvězda“.
- **Proč to vadí** — Jména lodí se strojově skloňovat nedají a rozbitý pád
  v nadpisu působí jako chyba appky.
- **Návrh** — Pravidlo do hlavičky slovníku: **jméno lodi stojí vždy za
  slovem „loď“**, pád nese *loď* („na lodi Hvězda“, „za loď Hvězda“),
  ve slovníku funkce `zaLod()` a `naLodi()`.

### 8. „Regatový klíč“, „klíč na regatu“ a věta bez podmětu
- **Nález** — Rámec píše *regatový klíč* (bod 2) i „klíč **na regatu**“
  (bod 6). Řádka „Stálý klíč: A, **po regatě se vrátí**“ (bod 2) nemá jasný
  podmět. QR, které na kartě prezence nahradí *Kód do posádky*
  (`karta.tsx` ř. 680), zatím jméno nemá.
- **Proč to vadí** — *Regatový* člověk jinde neslyší. Věta bez podmětu nechá
  hosta hádat, jestli má po regatě něco udělat, a právě to rámec vylučuje.
- **Návrh** — Na obrazovce **„klíč na regatu {regata}“** a **„stálý klíč“**,
  *regatový* jen v kódu. Řádka: „Po regatě zase posílá za loď A.“ Tlačítko
  na kartě prezence **„Klíč na regatu“** s ikonou QR.

### 9. „Odepnout“ dostane druhý význam
- **Nález** — Dnes odepíná držitel sám a klíč zůstává (`klic.tsx` ř. 127–135).
  Rámec: pořadatel špatný klíč „**odepne** jedním klepnutím“ (bod 6).
- **Proč to vadí** — Ruší-li úkon klíč, slovo slíbí „Připnout se zpátky“
  (`klic.tsx` ř. 134), které nepůjde.
- **Návrh** — Ruší-li klíč, **„Odebrat klíč“** (jako nápověda ř. 481); drží-li
  ho jen mimo regatu, **„Odepnout z regaty“** se stejným stavem na telefonu.

## Co bych potřeboval vědět

- **5-jachting:** jak se v praxi říká člověku, který jede jednu regatu na
  cizí lodi? Je-li běžná *výpomoc*, beru ji místo „posádky na regatu“.
- **Filip:** smí *host* zůstat jen lodi mimo pohár (nápověda ř. 109)?
- **3-ux:** pořadatelovo „odepnout“ z bodu 6 rámce klíč ruší, nebo jen
  pozastaví? Na tom stojí můj bod 9.
- **1-ergonomie, 3-ux:** sloučí-li se přidání do posádky a spárování telefonu
  do jednoho úkonu, mění se můj bod 5 a sloveso „přidat se“ pokryje obojí.

## Čeho se nedotýkám

Počtu cest a sloučení úkonů (1, 3), rozvržení a měření na 390 pt (1, 2),
pořadí stavby (6), praxe (5), fungování klíče na regatu (rámec). Vše z kódu.
