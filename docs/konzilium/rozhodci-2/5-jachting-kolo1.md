# Jachting na Orlíku — kolo 1 (druhý běh)

Věcná správnost vůči ZPJ 2025–2028 a praxi klubové regaty. Makety čtené
jako text; px a rozvržení nechávám oborům 1 a 2.

## Co je dobře
1. **Zkrácení S** (`R09-A-Zkratit`): tři místa cíle přesně podle ZPJ 32.2,
   odlišené od změny úseku C (ZPJ 33). Opravuje dnešní „Kratší“.
2. **N / N nad H / N nad A** (`R24-A-Zruseni`) mají významy podle Závodních
   znamení a N nad A rovnou nabídne konec dne. Viz ale nález 1.
3. **Poznámka o protestu v cíli, ne podání** (`R27-A-Protest`): podání
   a lhůta zůstávají na břehu (ZPJ 61). Poznámka dokládá, že loď komisi
   informovala, pokud to PS žádají.
4. **Projednání: doklady vedle sebe, lhůta pro den** (`R11-M-Projednani`)
   — závěr prvního běhu je v maketě.
5. **Trest se nemaže, opravuje se se stopou** (`R25-A-VzitZpet`): u sporného
   trestu je to jediná obrana rozhodčího.

## Co chybí ve scénářích
- **AP nad H a AP nad A před startem.** Nevystartovaná rozjížďka se ruší
  odkladem (nález 1); `KonecDne.cs:72` to ví, scénáře ne.
- **Volba přípravné vlajky P / I / Z / U / černá (ZPJ 26, 30).** ZFP, UFD
  a BFD na ní závisí, kód ji nevede (`Zavod.cs:256-261`). Stačí výchozí P
  s možností změny.
- **OCS loď se vrátila a odstartovala správně (ZPJ 29.1).** Panel má OCS,
  nemá „vrátila se“; je to nejčastější oprava na startu.
- **Časové okno pro dokončení (ZPJ 35, A5.1)** (nález 2) a **trať
  a kurz nejpozději s vyzývacím znamením (27.1–27.2)** (nález 4).
- **Protest komise a náprava (ZPJ 60.2, 62).** Nevykonaný trest se do
  výsledku dostane jen protestem komise (`TrestZaJizdy.cs:27-35`); kde ho
  rozhodčí založí, ani kde zapíše RDG, žádný scénář neříká.
- **Y (vesty, ZPJ 40):** reálný signál na jarním Orlíku, jeden řádek před
  vyzývacím znamením. **V** bez VHF nedává smysl.

## Co je špatně v návrhu

**1. Zrušení vlajkami N u rozjížďky, která ještě neodstartovala (R24, R9).**
- **Nález** — `R24-A-Odlozeno`: rozjížďka odložena (AP) na 11:30, v 11:02
  `R24-A-Zruseni` nabízí „Zrušit 1. rozjížďku · KTEROU VLAJKOU · ZPJ 32.1“
  s N / N nad H / N nad A. `R09-A-Panel` a `R23-A-*` mají „Zrušit rozjížďku ·
  N“ v pruhu NA STARTU před startem.
- **Proč to vadí** — N podle Závodních znamení znamená, že se ruší
  *odstartované* rozjížďky; ZPJ 32.1 platí po startovním znamení. Před
  startem komise rozjížďku odkládá: AP (znovu), AP nad H (další na břehu),
  AP nad A (dnes už ne). Kdo se na maketě naučí vytáhnout N nad A místo
  AP nad A, ukazuje posádkám signál, který na ně nedopadá.
- **Návrh** — tlačítko podle stavu: před startem *Odložit* s výběrem AP ·
  AP nad H · AP nad A (to poslední = Jedeme do přístavu); po startu
  *Zrušit* s N · N nad H · N nad A. Odkaz na ZPJ 32.1 jen u druhého.

**2. „Ukončit rozjížďku“ dá DNF všem bez dojezdu, i bez časového limitu
a i lodím, které nestartovaly (R10, R26).**
- **Nález** — `R10-A-Ukoncit`, `R10-T-Ukoncit`: „Lodím bez dojezdu se
  zapíše DNF: Vlnka, Tučňák“. Kód: `lib/cil.ts:345-366`; `api.ts:786-787`
  přiznává, že *„časový limit podle ZPJ 35 appka nehlídá a plachetní
  směrnice poháru žádný nevypisuje“*.
- **Proč to vadí** — DNF bez projednání dovoluje jen časové okno vypsané
  v PS (ZPJ 35, A5.1). Bez něj má loď, která ještě pluje, nárok na nápravu
  a DNF neobstojí. Loď, která nepřijela ke startu, má DNC, a ta, co
  nestartovala, DNS. Po DNF zbytečně ztratí body ve prospěch nikoho.
- **Návrh** — jedna věta do PS („lodě, které nedokončí do 30 min po první
  lodi, dostanou DNF bez projednání“), dialog napíše „okno vypršelo 14:02“
  a u každé lodi nabídne DNF → DNS/DNC jedním klepnutím (`Zavod.cs:231`).

**3. Převzetí velení na cílovém člunu, ze kterého pak troubí telefon (R23).**
- **Nález** — `R23-A-Prevzit`: Tomáš na **cílovém člunu** převezme velení
  3 min před startem; „od klepnutí troubí a hlásí tvůj telefon“.
  `R23-A-Prevzato`: „Miloš může troubit taky, dokud převzetí neodejde.“
- **Proč to vadí** — znamení startu jsou vlajky na startovním člunu a čas se
  bere z vizuálního znamení; zvuk jen upozorňuje (Závodní znamení, ZPJ 26).
  Vlajky drží Miloš, i s vybitým telefonem. Dva čluny, které troubí na
  různých místech čáry, jsou pro posádky zavádějící zvukové znamení. A hlas
  „start“ z cílového člunu, zatímco na startovním ještě visí P, je podklad
  pro žádost o nápravu.
- **Návrh** — troubit jen z telefonu na startovním člunu (jedna otázka „Jsi
  na startovním člunu?“), jinak velet tiše. Pyramidu autority neotvírám.

**4. Přestavba a přijetí trati se nehlídají proti vyzývacímu znamení (R22).**
- **Nález** — `R22-A-Prestavba` (vyzývací 12:25) a `R22-A-Prijmout` (12:21)
  přijetí a „posádky uvidí novou trať hned“ k času znamení nijak neváží.
- **Proč to vadí** — trať musí být známá nejpozději s vyzývacím znamením
  (ZPJ 27.1); trať přijatá ve 12:27 je důvod k nápravě.
- **Návrh** — po vyzývacím znamení přijetí pro tu rozjížďku nenabízet; na
  jeho místě *Odložit (AP)*. Do přípravného znamení dovolit jen posun
  startovní značky (27.2).

**5. 720° je na maketách „dotek s lodí“ (R9, R25).**
- **Nález** — `R09-A-Jede`, `R25-A-Vykonano`, `R25-A-Oprava`: „720° · dotek
  s lodí · ZPJ 44.1“ (opsáno z `TrestZaJizdy.cs:17-22`).
- **Proč to vadí** — dvě otáčky jsou za porušení části 2 (přednost, ZPJ
  10–24), **i bez dotyku**; kapitán bude namítat „nedotkli jsme se“.
  360° „dotek bóje · ZPJ 31“ je správně.
- **Návrh** — „porušení přednosti · část 2 · ZPJ 44.1“.

**6. Rozhodnutí protestu zná jen výsledek „změnit pořadí“ (R11).**
- **Nález** — `R11-M-Rozhodnuti`: loď, kód, pravidlo, komise, náhled pořadí.
  Žádná cesta pro „protest neplatný“ ani „zamítnut, beze změny“.
- **Proč to vadí** — komise nejdřív rozhoduje o platnosti (ZPJ 61, 63.5)
  a většina klubových protestů skončí bez trestu; i to se stranám oznamuje
  (ZPJ 65.1). Bez zápisu visí poznámka z cíle jako nevyřízená.
- **Návrh** — první volba ve formuláři: *Trest / Náprava (RDG) / Zamítnut /
  Neplatný*. U posledních dvou bez náhledu pořadí, jen komise a věta.

**7. Odklad bez času stažení AP (R24, `R24-A-Odklad`).** Vyzývací znamení
padá minutu po stažení AP. Startér potřebuje řádek „AP dolů 11:24 ·
vyzývací 11:25“, podle něj jede i odpočet a zvuk.

**8. Loď bez přihlášky „zapsat jako hosta“ z cíle (R28, `R28-M-Duplicita`).**
Přijmout přihlášku po závodě je věc pořadatele (ZPJ 75–78). Věta má říct, že
loď bez přijaté přihlášky nedostane body (DNC), dokud ji pořadatel nepřijme.

**9. Program dne (R17, `R17-M-Vypsani`).** „Po kolikáté se poslední den
nestartuje“ je oborově *nejpozdější vyzývací znamení poslední den*. „Délka
procedury 5 min“ je pevně ZPJ 26 a jiná délka mění pravidlo, což pole neříká.

## Zařízení
Hlavní zařízení sedí (R9, R10, R22–R27 na A; R11, R32 na M). **R11 chybí T:**
na menší regatě sedí komise v klubovně bez notebooku; doklady pod sebou.

## Otázky z maket
- **Den 1** (vzetí trestu zpět zůstává v záznamu): ano, je to doklad pro komisi
  i pro nápravu. **Den 2** (S do fronty): ano, platí vlajka, zápis je záznam.
- **Den 3** (převzetí do fronty, vibrace): ano, s výhradou z nálezu 3.
  **Den 4** (Přestavět jedním úkonem, samopřijetí řádkem): ano, jen před
  vyzývacím znamením (nález 4).
- **Den 5** (dva konce dne): ano, AP nad A × vypnutí sledování jsou dvě věci.
  **Den 6** (N nad A → konec dne): ano po startu, před startem AP nad A
  (nález 1).
- **Den 7** (pomocník neukončuje): ano, DNF je rozhodnutí komise.
  **Den 8** (poznámka, ne podání): ano. **Den 9** (znak i rozhodčí): ano,
  k hostovi viz nález 8.
- **Den 10** (skutečný odklad místo vývěsky): ano. Odklad je AP, mimo start
  AP nad H.
- **Po 1** (opravená rozjížďka posouvá lhůtu pro nápravu?): ano. Počítá se od
  vyvěšení výsledku (ZPJ 62.2), délku ať stanoví PS.
- **Po 4** (správce povinně zaskočí?): ne. Regata podle ZPJ jede i bez
  rozhodčího: otáčky si lodě berou samy (44.1), trať stojí v PS. Pořadatel
  jen musí ráno vědět, že trať v appce nebude.
- **Po 5** (historie trati až po uznání): ano, a až po lhůtě pro změny
  bodování; trasa je doklad pro ZPJ 62 a 66. **Po 6** (Pravidlo nepovinné):
  ano.
- **Před 5** (push při změně prvního znamení): ano jako doplněk. Platná je
  změna PS na vývěsce (ZPJ 90.2(c)).
- **Před 6** (platí po stažení znovu verze 1?): ne. Vydá se nová verze PS
  s datem. **Před 7** (pomocník mimo pořadatele): ano, jmenuje ho komise.

## Čeho se nedotýkám
Px, kontrast, klepnutí, slova mimo oborové pojmy, pushe, práva serveru.
Pyramidu autority, uznání ani závěr prvního běhu neotvírám; nálezy 1–4 ho
nevyvracejí, jen doplňují pravidla.
