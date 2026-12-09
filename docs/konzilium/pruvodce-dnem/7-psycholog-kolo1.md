# 7-psycholog — kolo 1

## Co je dobře

1. **Lodě na vodě už umí přestat lhát.** Pruh „Stav z 11:42 · před 6 min…
   nevíme, jestli se někdo přestal hlásit“ a věta „Zelená ani červená se
   nekreslí“ (`docs/makety/lode-na-vode.html:262-267`, závěr `lode-zive`
   bod 8). To je správný princip pro celý průvodce: **neznámo je vlastní
   stav, ne zelená.**
2. **Verdikt nahoře jako věta** („1 loď se přestala hlásit: LUNA“,
   maketa :180). Člověk pod tlakem čte jednu větu, ne tabulku. Průvodce by
   měl mít jednu takovou větu za celý den.
3. **Druhé klepnutí s větou z dat** před uzavřením („Podle telefonů jsou na
   vodě ještě 2 lodě…“, maketa :291). Zastaví ruku, která jede ze zvyku,
   a řekne proč — ne „Opravdu?“.
4. **Brána uznání rozlišuje tři stavy**: ✓ / ◷ čeká / ✗
   (`brana.tsx:39-46,74`). „Čeká“ je pro psychiku zásadní: lhůta, která
   běží, není chyba, kterou rozhodčí udělal.
5. **Filipovo měřítko** (zadání, „co nejkratší… co nejvíc jasné“) je i moje:
   každý krok navíc je jedna příležitost k pocitu, že něco přehlédl.

## Co je špatně

1. **Nález** — **Ticho v bráně je zelená.** `brana.tsx:42-44`: když server
   pro skupinu nepošle žádnou podmínku, dlaždice je `ok` (✓) a započte se do
   skóre „X z 5“ (`uznani.tsx:73,85`). Komentář nad tím mluví jen o opravách
   („Ticho znamená splněno“), ale pravidlo platí pro **všech pět** skupin,
   i „Lhůta uplynula“ a „Regata skončila“. Dnes server ty skupiny posílá
   vždy (`Uznani.cs:226-278`), takže je to latentní, ne pozorovaná chyba.
   - **Proč to vadí** — průvodce bude skládat svou zelenou z téhle brány a
     z dalších os. Jedna vynechaná podmínka (změna API, nová skupina, chyba
     složení) se ukáže jako „hotovo“. Zelená, která jednou zalže, zničí
     důvěru ve všechny ostatní: rozhodčí si začne všechno kontrolovat ručně
     a průvodce tím ztratí smysl. Důvěra se ztrácí jedním případem, buduje
     stovkou.
   - **Návrh** — v průvodci platí: ✓ jen z podmínky, kterou server **výslovně
     poslal jako splněnou**; chybějící = „neznámo“ (šedá, bez fajfky).
     Výjimku pro opravy pojmenovat jen u oprav. 9-rizika ať k tomu dá
     sabotážní zkoušku (vynechaná skupina nesmí dát ✓).

2. **Nález** — **Otevření dne je jedno klepnutí bez jediné kontroly.**
   `tracker/[zavod]/page.tsx:247-261` („Rozprava — otevřít den“), mezera 3
   v `PODKLADY.md:53-55`. Zamyká přitom listinu, okno i viditelnost
   (`PLAN.md:10789`).
   - **Proč to vadí** — ráno na slipu je nejvyšší zátěž dne: lodě, vítr,
     lidé se ptají. Nevratný úkon bez připomenutí v té chvíli je přesně
     místo, kde se dělá chyba, za kterou se pak člověk stydí před
     posádkami. Opačný extrém (deset povinných zaškrtávátek) udělá
     z průvodce poručníka a lidé ho začnou proklikávat bez čtení.
   - **Návrh** — před rozpravou **jedna věta „na koho se čeká“** z dat
     (směrnice nevisí, trať nepřijatá, 2 přihlášky nevyřízené) a tlačítko
     zůstává. Blokovat jen to, co pravidla opravdu vyžadují (to určí
     5-jachting); zbytek upozorní a **nechá rozhodnutí člověku**.

3. **Nález** — **Konec dne nemá okamžik „hotovo“.** Po uzavření stojí jen
   „Závodní den uzavřený. Mezi dny se nesleduje.“ (`page.tsx:166`); co
   zbylo, web zahodí (`tracker/akce.ts` `uzavriAkce`, mezera 7). Rozhodčí
   bez role pořadatele tlačítko vůbec nemá (`page.tsx:202,227-238`),
   a regatu nakonec může potichu zavřít robot po 2 dnech
   (`Uzavirani.cs:34`, mezera 12).
   - **Proč to vadí** — Filip chce na konci „do hospody na pivko“. K tomu
     potřebuje **uzavřenost**: vědět, že nic nevisí, a vědět to od systému,
     ne z hlavy. Bez ní si rozhodčí odnáší neurčitý pocit „snad je to
     všechno“, v hospodě kontroluje telefon a večer se k počítači vrací.
     Robot, který zavře regatu bez ohlášení, mu navíc bere vlastnictví
     konce: nevíš, jestli jsi to dodělal ty, nebo to za tebe udělal stroj.
   - **Návrh** — závěrečná zastávka průvodce je **souhrn dne**, ne tlačítko:
     uznáno ✓, protesty projednány / lhůta uplynula, zveřejněno, okno
     zavřené (kdo, kdy). Když něco visí, jedna věta co a kdo je na tahu.
     Když nevisí nic, jedna klidná věta „Den je hotový. Nic na tebe nečeká.“
     Automat ohlásit předem („zavře se samo v pátek 18:00, pokud…“).

4. **Nález** — **„Jedeme do přístavu“ web neukáže** (`PODKLADY.md:40,58-59`).
   - **Proč to vadí** — rozhodčí přijde ke stolu po hodinách na vodě,
     unavený, a první otázka je „vzal to systém?“. Když web nic neukáže,
     pochybuje o vlastním klepnutí, a s offline frontou appky
     (`index.tsx:425-470`) má k tomu důvod.
   - **Návrh** — první věc u počítače: „Den ukončený z vody v 15:12 (Jan,
     regata končí). Vrátit jde do 15:27.“ Potvrzení vlastního úkonu, ne
     nová práce.

5. **Nález** — **Riziko poručníka.** Filipova slova „ověřovat stavy…
   jestli to legislativně držím“ svádějí k průvodci, který hlídá a kárá.
   Dojem, ne měření.
   - **Proč to vadí** — rozhodčí je odborník a hlavní autorita dne. Nástroj,
     který mu na každém kroku hlásí ✗, mu bere sebedůvěru před lidmi
     a vede k ignorování (únava z alarmů). Červená má být vzácná, aby
     znamenala něco.
   - **Návrh** — tón vět „na koho se čeká“, nikdy „chyba / nesplněno“ tam,
     kde jde o běžný průběh. Červená jen pro to, co opravdu brání nebo
     ohrožuje (loď mlčí, nevratný úkon nad neúplnými daty).

6. **Nález** — **Rozhodčí na vodě nevidí web, ale web vidí jeho.** Kdo zůstal
   u počítače (pořadatel), uvidí průvodce „Na vodě“ — a může mít chuť do
   dne zasahovat. Dojem.
   - **Proč to vadí** — dvě autority nad jedním dnem = pocit, že ti někdo
     mluví do řízení. Rozhodčí na motoráku nesmí mít strach, co se mezitím
     překlikalo na břehu.
   - **Návrh** — ve fázi „Na vodě“ průvodce **jen ukazuje** (tah má appka,
     shodně se závěrem `lode-zive` bod 7) a nic z toho, co řídí den, tu
     nenabízí.

## Můj návrh průvodce

Bydlí v **okně regaty** (b): jedno místo, kam se rozhodčí vrací, a odkud
vede do stávajících obrazovek a zpátky. Jedna věta nahoře, osa pod ní.

| Fáze | Věta nahoře (vzor) | Na tahu |
|---|---|---|
| Příprava | „Do rozpravy chybí: trať nepřijatá.“ / „Vše připravené k rozpravě.“ | pořadatel, rozhodčí přijímá trať |
| Rozprava | „Rozprava zamkne listinu (11 lodí). Otevřít den?“ | kdo otevírá |
| Na vodě | verdikt z Lodí na vodě; „Řídí appka — tady se jen dívá.“ | appka |
| U počítače | „Den ukončený z vody v 15:12. Čeká: 2. rozjížďka papír, lhůta do 17:12.“ | rozhodčí |
| Uzavření | souhrn dne; „Den je hotový. Nic na tebe nečeká.“ | nikdo |

Zásady pro můj obor:
- **Tři stavy všude: hotovo / čeká / neznámo.** Neznámo není zelená.
- **„Vše v pořádku“ smí zaznít jen tehdy, když to průvodce umí dokázat
  z poslaných dat**, a vždy se stářím („stav z 15:40“).
- **Upozornit víc, blokovat míň.** Blok jen tam, kde to říká pravidlo.
- **Konec je zážitek, ne tlačítko**: souhrn, jedna klidná věta, žádná
  akce navíc.
- **Jeden tah naráz.** Rozhodčí vidí jednu nejbližší věc, ne seznam deseti.

## Co bych potřeboval vědět

- **5-jachting:** které kontroly před rozpravou a před uznáním opravdu
  předepisují pravidla nebo rozpis (blokovat), a které jsou zvyk
  (upozornit)?
- **9-rizika:** může průvodce složit zelenou z neúplných dat jinde než
  v bráně? Sabotáž „chybějící podmínka ≠ ✓“.
- **3-ux:** jak se pozná, že rozhodčí přišel z vody (první otevření po
  `konec-dne`), aby se mu ukázalo potvrzení „vzal to systém“?
- **4-jazyk:** věta pro hotový den — „Den je hotový“ vs. „Uzavřeno“;
  chci teplou, krátkou, bez vykřičníku.
- **Filip:** start z počítače (rámec bod 4) — psychicky vidím jednu
  výhodu (rozhodčí u stolu nemusí běžet k telefonu) a jedno riziko (dvě
  místa, odkud jde startovat, = nejistota, kdo právě velí). Nerozhoduji.
  Je pro tebe konec dne uznání, nebo zavřené okno?

## Čeho se nedotýkám

- Počty klepnutí a obrazovek (1-ergonomie), barvy, tokeny a kontrasty
  (2-design), přesná jména fází (4-jazyk).
- Co pravidla ZPJ/ČSJ předepisují a start z počítače věcně (5-jachting).
- Nevratnost, práva rolí a tichá selhání technicky (9-rizika); já říkám
  jen, co dělají s důvěrou.
- Laděné obrazovky appky a tabule (pravidla 7 a 8) — nesahám.
