# Ergonomie ovládání — kolo 1

Měřeno na stavu worktree `fronta-a` 5. 12. 2026: kód plus HTML z `localhost:3005`
(curl, `op_token=filip`). Šířka 390 pt, tedy pod hranicí `48rem` (`globals.css:1274`).
Jednotky: **K** = klepnutí, **P** = vyplněné pole, **H** = hledání (cíl není
nabídnutý tam, kde člověk stojí), **N** = návrat (musí přijít znovu sám, nic ho nezavolá).

## Cena cest dnes

| Cesta | Kudy | Cena |
|---|---|---|
| S1 z úvodu, mobil | ⋮ → *Fandím* › Ročník → šedá věta → odkaz | 3 K + 1 H |
| S1 z regaty | *Přihlásit loď →* → *Zaregistrovat loď do poháru* | 2 K |
| S2 nová loď, bez účtu | odkaz → 7 povinných + 3 nepovinná pole → odeslat | 2 K + 7–10 P |
| S2 → první regata | po schválení zpět na regatu, nic nepřijde | +1 N (neomezeně) |
| S3 účet má, přihlásí se předem | *Přihlas se* → přihlášení 2 P → jméno a příjmení znovu → loď | 3 K + 2 P + 6 P |
| S3 účet má, přehlédne odkaz | celý formulář → chyba → přihlášení → **celý formulář znovu** | 5 K + ~19 P |
| S4 převzetí, bez účtu | formulář → odeslat → nabídka → **obě hesla znovu** → *Je moje* | 3 K + 12 P |
| S5 majitel má účet | jako S4, pak chyba až po založení účtu | 3 K + 12 P, výsledek nula |
| S7 schválený, regata vypsaná | úvod *Další:* → *Přihlásit loď →* → souhlas → odeslat | 4 K (posádka 0–1 P) |
| S8 čeká na schválení | tatáž cesta, na konci věta „až ji rozhodčí schválí“ | 2 K + N, opakovaně |
| S9 vráceno k doplnění | důvod kapitán nevidí nikde, opravit nemá kde | neprůchozí |
| S13 zapomenuté heslo | Přihlásit → odkaz v šedé poznámce → Zitadel → obnova | 4+ K, odchod z webu, mail nepřijde |
| S14 nový ročník | cesta S1 → kategorie → *Přihlásit X do ročníku* | 4 K + 1 H + N |
| Rozhodčí schválí (S2/4) | *Co teď* › *Schválit lodě do poháru* → *Schválit X* | 2 K (+1 při změně kategorie) |
| Pořadatel potvrdí (S7) | přihlášky regaty → *Zapsat* | 1 K v řádku |

## Co je dobře

- **Schválení jedním klepnutím s kategorií u tlačítka** (`sprava/[serie]/prihlasky/page.tsx:325–336`).
  Rozhodčí nepřepíná obrazovku kvůli změně kategorie; výběr se ukáže jen při víc kategoriích.
- **Úkol v *Co teď* s počtem** (`sprava/[serie]/page.tsx:367–382`): rozhodčí frontu
  nehledá, vede ho na ni jeden odkaz.
- **Schválený kapitán na regatě nic nevypisuje** (`prihlaska/page.tsx:159–179`): loď
  vybraná, jediné povinné je souhlas. 4 K na regatu je cena, která se dá opakovat celou sezónu.
- **Obnova v novém ročníku je jedno klepnutí** s loňskou kategorií předvybranou
  (`registrace/page.tsx:176–204`) — jakmile se člověk na stránku dostane (viz S14).
- **Formulář vrací vyplněné po chybě** (`registrace/odeslat/route.ts:51–63`) — kromě hesel, viz níž.

## Co je špatně

**1. S9 — vrácená přihláška je neprůchozí; obrazovka správy slibuje opak.**
- **Nález** — Správa říká „Kapitán uvidí důvod a přihlášku opraví“ (`sprava/[serie]/prihlasky/page.tsx:77`).
  Kapitán ale důvod nedostane: `LodKapitanaNaRegatuDto` pole důvod nemá (`PrihlaskaKapitana.cs:20–21`),
  text je obecné „Ozvi se rozhodčímu“ (`:113`), *Moje lodě* stav přihlášky vůbec neukazují
  (`moje-lode/page.tsx:174–186`). Opravit nemá kde: obnova nabízí jen lodě bez přihlášky v ročníku
  (`ObnovaPrihlasky.cs:66`), nový formulář známou loď odmítne (`RegistraceLodi.cs:105`).
  ⚠️ ze scénáře **ověřeno**, a horší: chybí i čtení důvodu, nejen oprava.
- **Proč to vadí** — rozhodčí věří, že úkol předal; kapitán netuší, co doplnit. Cesta končí telefonem, o kterém nikdo neví, že je potřeba.
- **Návrh** — u lodi v *Moje lodě* řádek stavu v ročníku s důvodem a tlačítkem *Opravit a poslat znovu*, které otevře formulář lodi předvyplněný.

**2. S2/S7/S8 — o změně stavu se kapitán dozví jen tak, že se vrací a zkouší.**
- **Nález** — po schválení nic nepřijde (SMTP chybí, Rámec 5), a ani web stav neukazuje na místě,
  kam ho po registraci posílá: konec registrace vede na *Moje lodě* (`registrace/page.tsx:101`),
  tam je jen název a role (`moje-lode/page.tsx:177–185`). Stav se dá vyčíst jedině na přihlášce
  na konkrétní regatu (`PrihlaskaKapitana.cs:112`). ⚠️ S2 krok 5 a S8 **ověřeno**.
- **Proč to vadí** — každá kontrola stojí 2–3 K na stránku, kterou nováček nezná; neví, kdy se vrátit. Kdo se nevrátí, na regatu se nepřihlásí.
- **Návrh** — stav přihlášky do ročníku (čeká / schváleno / k doplnění + důvod) jako štítek u lodi v *Moje lodě*, a u schválené lodi odkaz *Přihlásit na nejbližší regatu*. Do doby, než chodí pošta, je to jediné místo, kam se má smysl vracet; až pošta půjde, e-mail míří sem.

**3. S2 přes regatu — registrace zapomene, odkud člověk přišel.**
- **Nález** — z přihlášky na regatu vede *Zaregistrovat loď do poháru* na `/serie/{slug}/registrace`
  bez regaty (`prihlaska/page.tsx:134`, `:144`, `:183`); konec registrace nabízí appku a *Moje lodě*,
  ne návrat na regatu (`registrace/page.tsx:97–104`). Plán počítá s „přes regatu jedním krokem“ (`VSTUP-LODI.md`, *1. První vstup*).
- **Proč to vadí** — po schválení musí kapitán regatu najít znovu (+2–3 K, +1 H) a přihlásit se podruhé; když schválení přijde po rozpravě, regatu ztratil.
- **Návrh** — nést `?zavod=` přes registraci; konec ukáže *Zpátky na regatu* a schválení lodi v ročníku rovnou založí i požadavek na tu regatu.

**4. S4 bez účtu — nabídka „Je moje“ vymaže hesla a tlačítko je nad nimi.**
- **Nález** — první odeslání se vrátí s nabídkou podobných lodí, hesla se nevracejí (`odeslat/route.ts:52`,
  kontrola podobnosti `:73–82` běží před kontrolou hesla `:94`). *Je moje* stojí v rámečku nahoře
  (`registrace/page.tsx:149–158`) s `formNoValidate`, takže prohlížeč prázdná hesla nehlídá; server vrátí „Vyplň heslo.“ (`odeslat/route.ts:94`).
- **Proč to vadí** — nejpřirozenější klepnutí (na tlačítko, které vidí) skončí chybou; teprve pak sjet dolů, dvakrát heslo, vyjet nahoru, znovu *Je moje*. Na 390 pt je to ~2 obrazovky scrollu tam a zpět.
- **Návrh** — u nepřihlášeného ptát se na podobnou loď **před** heslem (krok 1: loď, krok 2: účet), nebo nabídku ukázat bez ztráty hesel; minimálně u *Je moje* věta „vyplň dole heslo“ a tlačítko pod hesly.

**5. S5 — odmítnutí přijde až po založení účtu.**
- **Nález** — u nepřihlášeného `odeslat` nejdřív založí účet (`odeslat/route.ts:97`), převzetí zkusí až `dokonceni` (`dokonceni/route.ts:30`) a API odmítne „Loď už má majitele s účtem“ (`PrevzetiLodi.cs:47`).
- **Proč to vadí** — 12 P a 3 K s výsledkem: účet bez lodi a rada, která u prodané lodi nefunguje (scénář S5 ⚠️ **ověřeno**). Druhý pokus nemá kam vést.
- **Návrh** — v nabídce podobných lodí rovnou rozlišit „majitel má účet“ a místo *Je moje* nabídnout *Požádat rozhodčího o převod* (cesta pro rozhodčího je věc 3-ux/9-rizika).

**6. S3 — přihlášení uprostřed registrace zahodí vyplněné.**
- **Nález** — odkaz *Přihlas se* vrací na holou `/registrace` (`registrace/page.tsx:216`); chyba
  „Účet s tímhle e-mailem už existuje. Přihlas se…“ (`lib/prihlaseni-heslem.ts:290`) odkaz nemá.
  Přihlášenému se jméno a příjmení nepředvyplní z účtu, jen z adresy (`registrace/page.tsx:237`, `:247`).
- **Proč to vadí** — kdo odkaz přehlédne, vyplní loď dvakrát (~19 P místo 8). Jezdil jako posádka, tak účet má — S3 není okrajový případ.
- **Návrh** — `kam=` nést i s vyplněnou lodí; v chybě odkaz *Přihlásit se*; přihlášenému jméno z `ja`.

**7. S1/S14 — na mobilu je výzva 3 klepnutí a jedno hledání daleko.**
- **Nález** — úvod odkaz na registraci nemá (ověřeno v HTML úvodu). Ročník v hlavičce má `jen-siroke`
  (`layout.tsx:105`, skrytý pod 48rem, `globals.css:1275`), v menu je pod *Fandím*, ne pod *Závodím*
  (`menu.tsx:41–46`: Moje lodě, Připojit se, Appka). Na ročníku je výzva šedá drobná věta (`serie/[slug]/page.tsx:79–82`, `.poznamka` 0,9 rem).
- **Proč to vadí** — k Filipově otázce: výzva není „pod ročníkem“ kvůli rozhodnutí, ale protože žádné místo, kam závodník na mobilu klepne (*Závodím*), na ni nevede. Kdo přišel bez Milošova odkazu, platí 3 K + H, a v S14 totéž každý rok.
- **Návrh** — *Zaregistrovat loď* jako první položka *Závodím* v menu, dokud ročník neskončil: 2 K odkudkoli. Umístění na úvodu a vzhled nechávám 2-design.

**8. S8/S10 — „ozvi se rozhodčímu / domluv se s pořadatelem“ bez kontaktu.**
- **Nález** — `PrihlaskaKapitana.cs:113–115` a `prihlaska/page.tsx:188–191` ukazují jen jméno klubu.
- **Proč to vadí** — rada je slepá ulička: další H mimo web.
- **Návrh** — u věty klepací telefon nebo e-mail (odkaz `tel:` = 1 K na mobilu).

**9. S4 — kapitán vidí špatnou frontu, rozhodčí dva úkony.**
- **Nález** — žádost o převzetí se kapitánovi ukáže v *Moje žádosti* jako „čeká na kapitána“
  (`NarokNaLod.cs:122–124` nefiltruje `Prevzeti`, `moje-lode/page.tsx:202`). Rozhodčí má v řádku *Předat loď žadateli* a zvlášť *Schválit X* (`sprava/[serie]/prihlasky/page.tsx:288–301` a `:360–364`).
- **Proč to vadí** — kapitán čeká na někoho, kdo neexistuje; rozhodčí může schválit a předání zapomenout (nebo obráceně) — 2 K, kde Rámec 2 říká jeden úkon.
- **Návrh** — u převzetí jedno tlačítko *Předat a schválit*; v *Moje žádosti* „čeká na rozhodčího“.

**10. Správa na telefonu — tlačítka úkonů pod 44 px.**
- **Nález** — `.stavy button` má padding 0,3 rem a písmo 0,8 rem (`globals.css:2008–2011`), odhad ~30 px výšky; souhlas na přihlášce je nativní checkbox v ~90slovném textu (`prihlaska/page.tsx:203–204`). Odhad z CSS, neměřeno v prohlížeči.
- **Proč to vadí** — u stolu jednou rukou: *Schválit*, *Vrátit*, *Odmítnout* těsně vedle sebe (`gap 0.4rem`), chybné klepnutí na nevratný úkon chrání jen druhé klepnutí.
- **Návrh** — `.stavy button` min-height 44 px; celé `label` souhlasu jako cíl (už je), checkbox zvětšit.

**11. S12, S13 — ověřeno, beze změny ceny.** Appka `ucet.tsx:108–113` stav přihlášky nemá (⚠️ **ověřeno**).
Zapomenuté heslo je odkaz uvnitř šedé věty s textem „přihlásit se na stránce účtů“ (`prihlaseni/login/page.tsx:72–79`) — slovo *heslo* není v odkazu, je to H. S11: průvodce *Nová loď u stolu* v kódu není; zápis jde přes *Přihlásit loď* ve správě regaty.

## Co bych potřeboval vědět

- **Filip:** smí být registrace dvoukroková (loď → účet)? Řeší body 4 a 5 bez JS.
- **3-ux:** je *Moje lodě* to místo stavu přihlášky, nebo chcete samostatnou stránku? Pro mě rozhoduje jen to, aby tam vedl konec registrace i e-mail.
- **2-design:** výzva na úvodu — kde, aby to byl 1 K z první obrazovky na 390 pt?
- **9-rizika:** vadí, když nabídka podobných lodí prozradí „majitel má účet“?
- **5-jachting:** kolik lodí ročně mění majitele? Určuje, jak drahá smí být cesta S5.

## Čeho se nedotýkám

Barvy, kontrast a vzhled výzvy (2-design); zda tok dává smysl rolím a co říkají prázdné stavy (3-ux);
znění hlášek a jména stavů (4-jazyk); bezpečnost převzetí a nepotvrzeného e-mailu (9-rizika);
obsah souhlasu (právní text, rozhodnutý).
