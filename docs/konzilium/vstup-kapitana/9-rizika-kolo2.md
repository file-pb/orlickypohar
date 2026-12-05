# Bezpečnost a rizika — kolo 2

Jištění nesmí přidat kupci krok ani rozhodčímu pojem: místo „počkej / potvrď“ **vratné a zapsané**.

## Kde ustupuju

- **B(1) — lhůta ani souhlas prodávajícího nebudou podmínkou.** Kupec by čekal na člověka,
  kterému je to jedno, a to je přesně proti měřítku. Místo lhůty chci tři levné věci: rozhodčí
  vidí kontakt dosavadního majitele a zavolá mu, když nezná ani jednoho. Dosavadní majitel
  se o předání dozví v Moje lodě („Loď X předal rozhodčí Y na účet Z, 5. 12.“). Úkon jde
  vrátit (viz C). Rozhodne tedy rozhodčí sám, jak chtějí 3-ux a 5-jachting.
- **C — „jen rozhodčí“ netrvám.** Rámec 2 dává schválení pořadateli celého ročníku, a když
  se převzetí a schválení stanou jedním úkonem, převzetí s ním jde taky. Vyšší moc pak dostane
  zadarmo, protože úkon se zapíše do `ZmenyPrihlasek` s příznakem `Rozhodci`
  (`PrihlaskyRocniku.cs:126–135`) a pořadatel rozhodnutí rozhodčího nepřepíše.
- **H — potvrzovací větu u schválení nepotvrzeného e-mailu stahuju.** Do spuštění pošty by
  stála u všech, takže by to byl jen klik navíc. Lepší je návrh 3-ux: telefon kapitána ve správě
  jako `tel:`, který už ukládáme (`RegistraceLodi.cs:144`), jenže DTO ho nenese
  (`UcetMajiteleDto`). Varování „účet mohl založit kdokoliv“ do pošty vypustit.
- **I — slučování a přejmenování do „později“.** S6 projde i bez nich (nová loď); chybné
  sloučení dvou lodí s výsledky se vrací draze.

## Kde držím

- **B(2) — staré vazby a klíče se při předání ruší samy, rozhodčímu se to jen nenabízí.**
  Proti 5-jachting bod 11 a proti „prodávající spadne na posádku“ (3-ux, 5-jachting):
  - **Nový důkaz:** posádka smí vydávat klíče lodi (`Klice/KliceSprava.cs:60–63`
    `SmiVydavatAsync`, včetně `RoleKLodi.Posadka`, použito v `KliceEndpoints.cs:288, 298`).
    Klíč posílá polohu za loď. Prodávající „na posádce“ tedy dál umí vyrobit telefon, který
    se na mapě tváří jako prodaná loď.
  - Nabídka by přidala rozhodnutí, a zabezpečení nesmí stát na zaškrtávátku, které se přehlédne.
  - **Pravidlo bez volby:** předání zruší vazby Majitel a Kapitán všem kromě kupce a zneplatní
    klíče, které vydali. Posádka zůstane v kupcově „kdo se mnou jezdí“ (připomínka 2)
    k pročištění. Prodávající nezůstane ani posádkou; kupec ho případně připojí znovu.
- **C — jištění se nesmí ztratit sloučením do jednoho tlačítka.** Popis úkonu je níž.
  Druhé klepnutí s větou následku je vzor, který správa už má (`druhe-klepnuti.tsx`), takže
  nejde o nový pojem.
- **C — předchozí majitel se musí zapsat.** Dnes `PrevzetiLodi.cs:198` jen přepíše `MajitelId`
  a předchozí majitel nikde nezůstane. Bez toho neopraví podvod ani omyl nikdo, ani ručně
  v databázi. Patří sem i dopad z 5-jachting bod 2: výsledky 2026 by po podvodném převzetí
  ukazovaly jméno podvodníka (`Bodovani/PoradiEndpoints.cs:164`).
- **H — obnova hesla do spuštění pošty jen přes člověka, který kapitána zná.** 7-psycholog
  a 4-jazyk píšou „napiš rozhodčímu, obnoví ti přístup“. Heslo ale obnoví jen Filip v konzoli
  Zitadelu, rozhodčí na to nemá prostředek. Rozhodčí v tom řetězu dělá jen ověření totožnosti:
  zná toho člověka, nebo mu zavolá na telefon z přihlášky, a teprve pak řekne Filipovi.
  Žádost „jsem Pepa, resetni mi heslo“ poslaná e-mailem nebo přes Messenger se nevyřizuje.

## Kde jsme se shodli

- Shody 1–5 beru; k 1: u převzetí **kdo rozhodl** a důvod zamítnutí (`NarokNaLod.cs:122`).
- **J: souhlasím se všemi** (J3 s 5-jachting; J10–J14 jsou moje).
- **E — tvar formuláře (přizván).** Smí nabídka prozradit „majitel má účet“ ještě před
  založením účtu?
  - **Je-li B**, není co prozrazovat: obě lodě dostanou „Loď už v poháru jela. Požádej
    o převzetí, rozhodne rozhodčí.“ Útočník se nedozví, které lodě jsou „bez účtu“.
  - **Není-li B**, smí. Únik je malý (jméno majitele je veřejné, `PoradiEndpoints.cs:164`)
    a horší je zbytečný účet. E-mail ani kontakt majitele se v nabídce neukáže nikdy.
    4-jazyku: hláška smí majitele jmenovat, jen jménem.
  - Dvoukrok (1-ergonomie) podporuju: pro S5 nevznikají osiřelé účty. Krok 1 ale dostane
    stejný limit na IP jako registrace, jinak je to automat na zkoušení názvů.

## Nové, co vylezlo z cizích posudků

1. **Zamítnuté převzetí nechává ve frontě cizí přihlášku** (3-ux bod 3). Ověřeno: žádost
   o převzetí zakládá přihlášku do ročníku (`PrevzetiLodi.cs:116–125`) a zamítnutí s ní nic
   neudělá (`:187–189`). *Scénář:* rozhodčí zamítne převzetí a pak „Schválí“ zbylou přihlášku.
   Loď je v poháru 2027, aniž by o to dosavadní majitel kdy žádal. *Návrh:* zamítnutí převzetí
   zamítne i přihlášku, kterou žádost založila. Je to zrcadlo úkonu z C.
2. **Schválení před předáním** (3-ux bod 3) dá do poháru loď se starým majitelem. Dokud žádost
   o převzetí čeká, samostatné *Schválit* se nenabízí; jen úkon z C.
3. **Kormidelník jako pole** (5-jachting bod 3) nesmí párovat jménem na osobu s účtem, jinak
   se vrací můj bod 5 z kola 1 (`PrihlaskySprava.cs:609`).
4. **Výzva na úvod a do menu** (shoda 4) přivede víc lidí i robotů, viz Podmínka 2.
5. **„Moje / půjčená loď“** (5-jachting bod 5) riziku pomáhá, ale s postaveným B to rozhodčí
   napraví převzetím. Do „později“.

## Úkon pro rozhodčího: *Předat a schválit* (odpověď na C)

- **Kde:** řádek lodi s žádostí o převzetí. Počítá se do *Co teď → Schválit lodě do poháru*,
  i když loď v ročníku už je (dnes se nepočítá, `sprava/[serie]/page.tsx:195`).
- **Co vidí:** žadatele (jméno, `tel:`) a dosavadního majitele (jméno, poslední známý kontakt
  z `KontaktOsoby`). Kategorii navrženou kapitánem, s výběrem pro změnu (Rámec 3).
- **Klepnutí 1:** *Předat a schválit FAR STAR III*. Je to plné `.tlacitko`, proti dnešku
  obráceně (2-design). Rozbalí větu následku.
- **Věta:** „FAR STAR III přejde na účet Jana Nováka a bude v poháru 2027 v kategorii Race.
  Petr Svoboda (dosavadní majitel) a Karel Dvořák (kapitán) k ní ztratí přístup, jejich
  telefony přestanou posílat polohu. Posádka zůstane.“
- **Klepnutí 2:** *Ano, předat FAR STAR III*. V jedné transakci se změní majitel (předchozí se
  zapíše), zruší vazby a klíče z B(2) a stav se přepne na schválený se zápisem kdo, kdy
  a jako kdo. Kupec i prodávající to uvidí v Moje lodě.
- **Druhý úkon:** *Zamítnout převzetí*, s povinným důvodem. Zamítne i přihlášku, kterou
  založila žádost (Nové 1).
- **Kdo:** rozhodčí, nebo pořadatel celého ročníku; rozhodnutí rozhodčího pořadatel nepřepíše.
- **Cesta zpět:** jen rozhodčí, *Vrátit předání* v historii řádku (vzácný úkon, ne v řádku,
  připomínka 1). Obnoví předchozího majitele; vazby si ten přizve znovu sám.

## Use case kapitána z mého oboru

**UC-R1 — Koupil jsem loď od někoho, kdo už má účet (S5)**
- Úvod → *Přihlas loď do poháru 2027* → krok 1: „Far Star 3“ + plachta → „FAR STAR III už
  v poháru jela. Je tvoje? Rozhodčí ji na tebe převede.“ → plné *Ano, žádám o převzetí*
  → krok 2: jméno, telefon, e-mail, heslo → *Odeslat*.
- Konec: Moje lodě „FAR STAR III · čeká na rozhodčího (Miloš K., tel.) od 5. 12. · nic
  nemusíš“, po předání „v poháru 2027 · Race“; prodávající vidí „předáno rozhodčím 6. 12.“.
- Dva kroky, jedno rozhodnutí, žádné čekání na prodávajícího, model schovaný.

**UC-R2 — Zapomněl jsem heslo, pošta ještě nechodí (S13)**
- Přihlášení → *Zapomněl jsem heslo* → „Heslo ti zatím obnoví správce. Ozvi se rozhodčímu
  (Miloš K., tel.), ověří, že jsi to ty.“ Filip nastaví jednorázové heslo (`changeRequired`)
  a rozhodčí ho předá na telefon z přihlášky, ne tam, odkud žádost přišla. Po poště běžný odkaz.

## Podmínka

1. **Převzetí, ať od majitele bez účtu, nebo s účtem, se staví jen jako jeden úkon z C**:
   předchozí majitel zapsaný, staré vazby Majitel a Kapitán zrušené, jejich klíče
   zneplatněné, a cesta zpět. Je-li B schválené bez tohoto, nestavět ho.
2. **Výzva na úvod a do menu (shoda 4) nevyjde dřív, než bude antispam z J14**: limit
   na IP u registrace, přihlášení a kroku 1, past bez JS a strop tří čekajících lodí na účet.
   Jinak výzva přivede roboty, kteří obsadí názvy lodí (kolo 1, bod 1) ve sdílené
   instanci Zitadelu.
