# 1-ergonomie — kolo 1

Web na `:3099` neběžel (curl: spojení odmítnuto), počítám **z kódu
a `PODKLADY.md`**; čísla 390 pt z měření Lodí živě. Modelový den: Filip
pořadatel i rozhodčí, 11 lodí, 3 rozjížďky, počítač → appka → počítač.

## Co je dobře

1. **`kamNaRegate` už dnes volí obrazovku podle fáze** (`web/lib/co-smim.ts`
   ř. ~427–440): před jízdou Přihlášky, po ní Rozjížďky. Je to zárodek
   průvodce, který nestojí ani jedno klepnutí navíc, protože se na něj
   chodí stejným klepnutím jako dnes (drobek regaty, rozcestník).
2. **Server actions vracejí uživatele zpět parametrem `zpet`** (pata
   „Stav regaty“ ho posílá v každém formuláři; viděno v DOM Lodí živě).
   Cesta „průvodce → úkon → zpátky do průvodce“ tedy nemusí stát druhou
   navigaci. Mechanismus existuje, jen ho nikdo nepoužívá jako průvodce.
3. **Karta rozjížďky má jediné tlačítko tahu** (`karta-rozjizdky.ts` ř. 33,
   60). Po návratu z vody je to přesně tvar, který šetří klepnutí: jedna
   karta = jedno klepnutí na rozjížďku, ne hledání ve formulářích.
4. **Brána uznání je jedna obrazovka s dlaždicemi a druhým klepnutím**
   (`brana.tsx`, `uznani.tsx`). Podmínky a úkon stojí na jednom místě; to
   je vzor i pro kontroly před otevřením dne.
## Co je špatně

- **Nález** — *Den nemá adresu, má šest dlaždic.* Pruh úkonů
  (`pruh-ukonu.tsx`, `co-smim.ts` ř. 442–596) jde v pořadí **Rozjížďky ·
  Přihlášky · Vypsání · P. směrnice · Z. trať · Lodě živě**. Den jde
  v pořadí *Vypsání → Směrnice → Přihlášky → Trať → Lodě živě (rozprava) →
  appka → Rozjížďky → uznání*. Pruh je tedy proti dni **téměř obráceně**
  a nenese stav (`PODKLADY`, *Přehledové prvky*). Rozhodčí si pořadí
  i „co už mám hotové“ nese v hlavě.
- **Proč to vadí** — Každá zastávka dne začíná rozhodnutím „kam teď“
  a klepnutím do pruhu. Spočteno pro modelový den: **9 návštěv obrazovek
  na webu** (vstup, Přihlášky, Směrnice, Trať, Lodě živě, Rozjížďky,
  porovnání ≥ 1, znovu Rozjížďky po protestní lhůtě, pata) a **~36 klepnutí**
  (z toho ~11 potvrzení lodí na místě, odhad 1 na loď ze 7 submitů
  v `prihlasky/[zavod]/page.tsx`; ~4 na nastavení a rozpravu; 2–3 na každou
  ze 3 karet rozjížďky; 2 na uznání; 2 na zveřejnění; zbytek navigace).
  Kolem třetiny klepnutí je navigace, ne práce.
- **Návrh** — Průvodce bydlí v **okně regaty** (`sprava/[serie]/zavod/[zavod]`,
  možnost b): tam už vede drobek i rozcestník, takže vstup stojí **0 klepnutí
  navíc**. Místo přesměrování ukáže osu dne a tlačítko tahu. Pruh úkonů
  **nepřeskládávat** (svalová paměť na ostatních obrazovkách regaty).

- **Nález** — *Průvodce, který jen odkazuje, zdvojí navigaci.* Kdyby každá
  fáze jen poslala na stávající obrazovku, je to na krok **tam + zpátky**,
  tj. ~2 navigace navíc na každou z ~6 fází.
- **Proč to vadí** — Z 9 návštěv by bylo ~15, proti „co nejkratší“.
- **Návrh** — Pravidlo pro každý úkon: **jednoformulářový úkon se dělá
  přímo v průvodci** (Otevřít den, Uznat, Uzavřít den, Zveřejnit — všechny
  jsou dnes jeden `POST`), **pracovní obrazovka se jen odkazuje** (listina
  přihlášek, stavba trati, porovnání zápisů) a její akce vrací `zpet` do
  průvodce. Tím se navigace sníží, ne zdvojí.

- **Nález** — *Před otevřením dne se nic nekontroluje a nic se neukáže*
  (`PODKLADY`, Mezery 3). Kdo chce vědět, jestli visí směrnice a je přijatá
  trať, musí projít Směrnice a Trať (2 obrazovky, 2 navigace + 2 zpět).
- **Proč to vadí** — Buď se to nekontroluje (a chybí to až na vodě),
  nebo to stojí 4 navigace jen kvůli pohledu.
- **Návrh** — Kontroly jako **dlaždice nad tlačítkem „Otevřít den“** (vzor
  brány uznání), každá s odkazem tam, kde se vada opravuje. Upozornění
  **nesmí přidat klepnutí** (žádné „Beru na vědomí“): nesplněné položky
  vyjmenuje věta druhého klepnutí, které Otevřít den podle závěru Lodí
  živě už má. Co brání a co jen upozorní, rozhodne 5-jachting/9-rizika.

- **Nález** — *Rozprava a otevření dne jsou jedno tlačítko a Filip chce dvě
  fáze* („otevřu den … pak by se měla rozsvítit rozprava“). Rozprava vlastní
  stav nemá (`PODKLADY`, Mezery 2).
- **Proč to vadí** — Fáze navíc = klepnutí a stav navíc, který nic
  neodemyká: všechny zámky padají na jeden `POST …/okna/rozprava`.
- **Návrh** — Jedna fáze **Rozprava (otevře den)**, jedno tlačítko.
  Rozdělit jen tehdy, když 5-jachting doloží, že čas rozpravy něco řídí
  (protestní lhůta, odpočet), a pak jako záznam času, ne jako další úkon.

- **Nález** — *Předání dne appce a zpět nemá na webu tvar.* Web
  „Jedeme do přístavu“ neukáže (Mezery 6); kdo je u počítače, nevidí, že je
  den v rukou appky, a rozhodčí po návratu nedostane nic jako „tohle na
  tebe čeká“ — jen Rozjížďky přes `kamNaRegate`.
- **Proč to vadí** — Po přistání musí rozhodčí sám poskládat 3 karty,
  lhůtu protestů a bránu uznání; každé „co teď?“ je rozkoukání a klepnutí.
- **Návrh** — Ve fázi *Na vodě* průvodce **nenabízí žádný úkon** (rozhodčí
  tam není), jen řádek „den běží · velí X · 2. rozjížďka běží“ a odkaz na
  Lodě na vodě. Po „Jedeme do přístavu“ se nahoře rozsvítí **fronta „na
  tebe čeká“**: rozjížďky k potvrzení (každá jedním klepnutím přímo z fronty),
  lhůta protestů s časem, uznání (šedé, dokud lhůta běží), uzavření.

- **Nález** — *Tlačítko tahu při 1280 × 800 není zaručeně nad ohybem.*
  Lodě živě: 2 758 px při 390 pt, rozprava na y = 1 258; při 1280 px
  jeden sloupec (`main.obal`), nezkrátí se úměrně (odhad z CSS).
- **Proč to vadí** — Průvodce, jehož další krok je pod ohybem, nevede.
- **Návrh** — Osa dne + tlačítko tahu + kontroly/fronta **do 800 px výšky
  při 1280** a do ~370 px obsahu při 390 pt (rozpočet z Lodí živě: hlava
  končí na y ≈ 290). Vše ostatní pod tím, sbalené, `summary` ≥ 44 px.

- **Nález** — *Start z počítače (rámec 4, proti Z1).* Spočteno klepnutím
  je to stejné (Spustit proceduru je jeden úkon v appce i na webu), ale
  přidává **přechod zařízení uprostřed procedury**: start z počítače, pak
  telefon do ruky na cíl a motorák.
- **Proč to vadí** — Přechod zařízení v nejnapjatější minutě dne, odpočet
  a klakson by se ladily znovu; úspora pro průchod nulová.
- **Návrh** — Doporučuji **Z1 ponechat**; průvodce ve fázi *Start* jen řekne
  „start se pouští v appce“ a ukáže, kdo velí. Rozhodne Filip.

## Můj návrh průvodce

**Kde:** okno regaty `sprava/[serie]/zavod/[zavod]` místo dnešního
přesměrování. Lodě na vodě zůstávají samostatnou obrazovkou, na kterou
průvodce ve fázi *Na vodě* odkazuje; jejich tlačítka Otevřít den a Uzavřít
den se přestěhují do průvodce (na Lodích na vodě jen jako stav).

**Fáze** (5, odvozené z dat bez nového stavu):
1. **Příprava** — dlaždice: vypsáno, směrnice visí, trať přijata, listina
   (N přihlášek, M nevyřízených), telefony. Tah: odkaz na první nesplněnou.
2. **Rozprava** — tlačítko „Otevřít den“ (druhé klepnutí: viditelnost +
   věta s nesplněnými kontrolami). Zdroj: okno neběží → běží.
3. **Na vodě** — bez úkonu: kdo velí, která rozjížďka běží, odkaz Lodě na
   vodě. Zdroj: okno běží, `konec-dne` nezapsán.
4. **Výsledky** — fronta „na tebe čeká“: karty rozjížděk k potvrzení
   (jedno klepnutí na kartu přímo ve frontě), lhůta protestů s časem,
   Uznat (druhé klepnutí). Zdroj: `konec-dne` zapsán nebo vše dojeto.
5. **Uzavření** — Uzavřít den (pořadatel, druhé klepnutí s `zbylo`),
   Zveřejnit. Pak věta „Hotovo. Na zdraví.“ a žádné tlačítko.

**Na tahu:** věta nad osou („na tebe: otevřít den“, „na
appku: 2. rozjížďka běží“, „na protestní lhůtu: do 17:40“).

**Odhad cesty po změně:** 4–5 návštěv obrazovek místo 9 (průvodce,
Přihlášky, porovnání podle potřeby, Lodě na vodě volitelně) a ~25
klepnutí místo ~36; potvrzování lodí na místě zůstane, to je práce.

## Co bych potřeboval vědět

- **Filip**: Otevírá den opravdu na počítači, nebo i telefonem v přístavu?
  Podle toho, jestli průvodce musí fungovat celý při 390 pt, nebo stačí
  fáze *Na vodě* a *Výsledky*.
- **3-ux**: Načte si appka otevřený den sama (dotazem po N s), nebo ji
  musí rozhodčí po otevření dne na počítači restartovat? To je přechod
  web → appka a na něm visí, jestli průvodce musí říct „obnov appku“.
- **5-jachting**: Řídí čas rozpravy něco (lhůtu, odpočet do startu)?
  Jinak trvám na jedné fázi „Rozprava (otevře den)“.
- **5-jachting / 9-rizika**: Které kontroly před otevřením **brání**?
  Za mě: blokovat co nejméně, ať se den nezastaví u počítače, kde chybí
  jedna lodní podpisová kolonka.

## Čeho se nedotýkám

- Co předepisují pravidla a rozpis, a které kontroly brání — 5-jachting.
- Jména fází a sloves — 4-jazyk; podoba osy, barvy, piktogramy — 2-design.
- Nevratnost rozpravy, uzavření, uznání a tichá selhání — 9-rizika.
- Tok po rolích — 3-ux; zátěž — 7-psycholog; appka a tabule beze změny.
