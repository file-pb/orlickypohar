# 3-ux — kolo 1 (druhý běh)

Makety čteny jako text, sliby ověřeny v kódu; klepnutí a kontrast neměřeny
(obory 1, 2). `S/` = `src/OrlickyPohar.Api/Features/`, `A/` = `app/src/`.

## Co je dobře
1. **Sloupec „Čeká na druhého“ se jménem a telefonem** (`R00-M-CoTed`:
   vypsání u Pavla R., zveřejnění u správce, doplnění u kapitána). Vzor 4,
   poprvé je vidět i druhá strana čekání.
2. **Výpadek API je řečený**: „Otázky k aplikaci se nenačetly — nevíme,
   jestli něco čeká“ (`R00-M`, `R00-T`).
3. **Kde server nic nepošle, obrazovka to přizná**: „Řekni to Pavlovi sám“
   (`R14-T-Zastoupeno`), „Kapitánům to řekni sám“ (`R11-M-Rozhodnuti`).
   Pořadatel ráno dostane celé `api.md` 1b větami (`R14-T-PoradatelRano`).
4. **Následek se jmenuje**: „Lodím bez dojezdu se zapíše DNF: Vlnka,
   Tučňák“ (`R10-A-Ukoncit`). Odklad a čas jdou jako jeden úkon
   (`R24-A-Odklad`). U ohlášení rozjížďky stojí poctivě „potřebuje signál“
   (`R30-A-Ohlasit`).
5. **Pomocník má vlastní vstup** s větou, co smí a co ne (`R19-A`,
   `R26-A-Rozcestnik`). V prvním běhu tenhle protějšek chyběl.

## Co chybí ve scénářích
Všech 43 dřív nepokrytých řádků `pokryti/api.md` má teď scénář R15–R35.
Chybí ale **situace**, které z endpointu nevyčteš:
- **Vícedenní regata, den 2**: otevření dne 2, lhůta pro den (zpětná revize
  3), konec dne 1 bez uznání a Co teď ráno dne 2. Vlastní scénář nemá.
- **Regata zrušená nebo přesunutá ráno**, když už kapitáni jedou. R1 je
  zima a R24 jen rozjížďka. Zrušení regaty dnes nepošle nic (SCENARE R33).
- **Konec sezóny**: kontrola celkového pořadí před vyhlášením a předání
  správci na *Potvrzeno* a archivní zámek (`S/Zavody/Workflow.cs:114`).
  Rozhodčí neví, kdy má hotovo.
- **Rozhodčí sám závodí nebo soudí loď svého klubu.** Žádnou pojistku jsem
  nenašel (grep `střet|vlastní lod` v `S/`). Pokud stačí věta v protestu
  (bod 11), ať to scénář řekne.
- **Celá rozjížďka za kopcem a přihlášení vyprší v poledne** (`appka.md` H).
  Návrh do sady nepřešel; R20 řeší jen prevenci na molu.

## Co je špatně v návrhu

- **R25 — „vzetí zpět zůstane v záznamu“ server nemá, a z fronty ani
  nedojde.** `R25-A-VzitZpet` slibuje „zapsán 13:21:40, vzat zpět 13:23:55,
  komise uvidí“ a k tomu „Byla to jiná loď — přepíše se“.
  - **Co je v kódu:** server trest smaže
    (`S/Zavody/TrestyZaJizdySprava.cs:103` `Remove`), a to jen při `Probiha`
    (`:100`). Přepis neexistuje (`api.md` ř. 73–76). I uložení trestu chce
    `Probiha` (`:60`).
  - **Proč to vadí:** bod 8 rozhodl „trest a OCS do fronty s časem
    klepnutí“. Trest, který odejde až po ukončení, server odmítne. Fronta to
    ukáže jako „Server úkon odmítl“ (`A/lib/outbox.ts:187-195`), na břehu
    a pozdě. Rozhodnutí tak nemá krytí a omyl na vodě zůstane neopravený.
  - **Návrh:** server přijme trest, OCS i vzetí zpět podle času klepnutí
    (do konce dne). Vzetí zpět je záznam, ne smazání. Přibude přepis lodi.
    Patří to do podmínek bodu 8.

- **R23 — offline převzetí se „znamením z tohoto telefonu hned“ obchází
  pyramidu autority.**
  - **Co je na maketě:** `R23-A-Prevzit` píše „Od klepnutí troubí tvůj
    telefon. Jsi bez signálu: Miloš se to dozví, až převzetí odejde.“
  - **Co říká Rámec 3:** server žádost zapíše a stává se autoritou, takže
    dva hlavní nevzniknou (`docs/OPONENTURA-ROZHODCI.md:600-604`).
  - **Proč to vadí:** maketa (otázka Den 3) dělá opak. Miloš bez signálu
    troubí dál, Tomáš taky, a pole slyší dvě znamení.
  - **Návrh:** fronta ano, troubení až po potvrzení serverem. Do té doby
    věta „domluv se vysílačkou, troubí Miloš“. Troubení hned by znamenalo
    otevřít Rámec 3, a to se musí říct výslovně.

- **R19 — pomocník bez účtu: „vystav mu kód k připojení (jako kapitánovi)“.**
  - **Co je v kódu:** připojovací kód patří lodi a dává vazbu posádky
    (`S/Lode/KodyEndpoints.cs:95`, `PripojovaciKod.cs:101`), účet ani
    přihlášení z něj nevznikne. Zaškrtnout jako pomocníka jde jen pořadatele
    (`S/Zavody/Pomocnik.cs:211`).
  - **Proč to vadí:** věta „Tomáš v appce hned uvidí Pomáháš v cíli“ stojí
    na dvou věcech, které server neumí.
  - **Návrh:** pro pomocníka vlastní cesta k přihlášení. Pomoc mimo
    pořadatele na jeden den jako změna API (otázka agent 1, č. 7).

- **R33 proti R9, R18, R24, R29 — makety slibují víc zpráv, než R33
  spočítal.**
  - **Co je na maketách:** R33 slibuje „3 zprávy místo 6“
    (`R33-A-ZpravyCil`). Jiné makety přidávají další: zkrácení
    (`R09-A-Zkratit`), zrušení rozjížďky (`R24-A-ZruseniPotvrzeni`), novou
    verzi směrnice (`R18-M-NovaVerze`, 15 lodí) a odklad z řádku lodi
    (`R29-A-Polohy`). Dnes nejde žádná z nich a všechny potřebují odběr
    regaty, který appka nemá (`zavod:`, bod 10).
  - **Proč to vadí:** kapitán dostane 7–8 zpráv za den, tedy přesně to, co
    R33 odmítl. „Pokyn v appce posádky“ a „push“ se na maketách slévají.
  - **Návrh:** v R33 jedna tabulka zpráv (co, komu, kanál). Žádná maketa
    nesmí slíbit zprávu mimo ni. C, M, zkrácení a zrušení jsou pokyn
    v appce posádky, ne push.

- **R3 — „co uvidí dosavadní posádka v Mých lodích“ nemá kde žít.**
  `R03-M-PredaniPotvrdit` slibuje větu „má od 13. 5. nového majitele, zmizí
  po 30 dnech“. *Moje lodě* se ale skládají z vazeb (`MojeLodDto`,
  `S/Lode/VazbaKLodi.cs:138`) a předání je podle bodu 4 zruší. Loď tedy
  zmizí hned, i s tou větou.
  - **Návrh:** vzít větu z historie vazeb (`ZmenaRoleKLodi` existuje). Do
    té doby „posádka se nic nedozví, řekni jí to“.

- **Trať na vodě je nakreslená jen se signálem.** `R21-A-Prijmout`,
  `R21-A-Kontrola`, `R22-A-Prestavba`, `R22-A-Prijmout` a `R09-A-Zkratit`
  ukazují všechny „● signál, vše odesláno“. Jsou to přitom úkony, které
  posádky vidí, a dělají se právě na vodě. Odemknout na přestavbu dnes
  frontou nejde (`appka.md` U48).
  - **Návrh:** u každého nakreslit i stav bez signálu: „posádky zatím
    nevidí — odejde samo“, nebo „potřebuje signál“ jako u R30.

- **R28 — nová loď a její dojezd ve frontě bez signálu.** `R28-A-NovaLod`
  ukazuje „čeká na odeslání (5)“ a tlačítko „Přidat a zapsat dojezd“.
  Fronta stojí po druzích (`A/lib/outbox.ts:24-30`), takže dojezd může
  odejít dřív než loď, která ještě nemá id.
  - **Návrh:** loď i dojezd jako jeden úkon, stejně jako odklad s časem
    v R24.

- **R20 — vypršelé přihlášení se tváří jako výpadek signálu.**
  - *Obnovit přihlášení teď* vede přes web (U51), což na molu s jedním
    telefonem znamená přihlásit se na webu, opsat kód a vrátit se do appky.
  - Když přihlášení vyprší na vodě, fronta hlásí „není signál“
    (`outbox.ts:189-191`). `jeVadaPrvku` totiž zná jen 400
    (`stavba/odesilani.ts:46`), takže 401 vypadá jako výpadek signálu.
  - **Návrh:** fronta rozliší „není signál“ od „vypršelo přihlášení“.
    V den regaty se přihlášení prodlouží samo (k ověření pro 9-rizika).

- **R15 — „pomocník zůstane“** (`R15-M-Odebrat`) platí jen pro cizího
  pomocníka. Tomáš pomáhá jinde proto, že je pořadatel (`Pomocnik.cs:211`),
  a odebráním tu podmínku ztratí. Neověřeno, zda se hlídá i při zápisu.

## Zařízení
- **R33** je průřez očima kapitána, ne „A“: výstupem je tabulka zpráv.
- **R21/R22**: chybí T pro rozhodčího, který kontroluje trať z mola.
- **R27 → R11**: řetěz A → M drží, ale poznámka nemá serverovou entitu
  ani stav bez signálu.

## Otázky z maket
**Po regatě:** 2 → všem odběratelům poháru, pořadí se hne všem. 4 → nic
nepřikazovat, pravdivá věta (`R14-T-PoradatelRano`) stačí. 5 → zahodit až
po uznání (doklad k protestu). 7 → oddíl „Mimo pohár“ pod úkoly.
**Den regaty:** 1 → ano, ale bez změny API slib bez krytí (R25). 2 → ano,
čas klepnutí a „posádky zatím nevidí“. 3 → fronta ano, troubení hned ne
(Rámec 3); vibrace ano. 4, 6, 8 → ano. 5 → jeden úkon: konec dne den už
uzavírá (`api.md` ř. 97), dvě tlačítka se pletou. 7 → neukončuje, ale
rozhodčí vidí, kolik lodí chybí. 9 → ano, dojezd převést před smazáním.
10 → ne, odklad je úkon komise. 11 → ano + rozlišit 401 od signálu.
**Před sezónou:** 1, 4, 8 → ano. 2 → jen s historií vazeb (R3). 3 → role
pro e-mail ano (dnes slepá ulička, `opravneni/page.tsx:228-231`). 5 → jako
řádek tabulky R33. 7 → ano, s vlastní cestou k přihlášení (R19).

## Čeho se nedotýkám
Kontrast, cíle a počty klepnutí (obory 1, 2), slova (4), vlajky a lhůta
nápravy (5), obsah zpráv (8). Rámec neotevírám. Výjimkou je R23: troubení
hned bez signálu by Rámec 3 otevřelo a musí se to říct výslovně.
