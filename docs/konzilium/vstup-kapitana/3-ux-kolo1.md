# UX (toky po rolích) — kolo 1

Ověřeno v kódu `fronta-a` a curlem na `localhost:3005`, 5. 12. 2026. Cesty k `web/app/` a `…/Api/Features/`.

## Co je dobře
- **Úkony ve správě bere obrazovka ze `moznosti` serveru**
  (`sprava/[serie]/prihlasky/page.tsx:315`). Pořadateli se nenabídne krok
  proti rozhodčímu a místo něj stojí věta proč (`:313`). Práva a nabídka
  se nerozejdou.
- **„Nemyslíš tuhle loď?“ přichází před založením účtu**
  (`registrace/odeslat/route.ts:73–82`) i s tlačítkem převzetí. Údaje se
  po chybě vracejí, heslo ne (`:51–62`).
- **Lodě, které přihlásit nejde, se neschovávají.** Stojí u nich důvod
  (`PrihlaskaKapitana.cs:108–116`, `prihlaska/page.tsx:153–157`). Tak mají
  vypadat všechny zamčené stavy.
- **Rozdělaná registrace přežije přihlášení** (cookie 30 min,
  `odeslat/route.ts:123`); po vypršení se vrátí formulář (`dokonceni/route.ts:28`).

## Co je špatně

1. **Kapitán svůj stav v poháru nikde nevidí (S2, S4, S8, S14).** ⚠️ S2/5
   a S7 **ověřeno: nedozví se nijak.**
   - Push patří zařízení, ne účtu (`Upozorneni/Zarizeni.cs:16`); e-mail nechodí.
   - *Moje lodě* ukazují jen jméno a roli (`moje-lode/page.tsx:177–190`).
   - Registrace vypisuje jen lodě, které v ročníku *nejsou*
     (`ObnovaPrihlasky.cs:66`), takže čekající loď z ní zmizí.
   - Jediné místo je `procNe` na přihlášce na regatu. Ta ale před vypsáním
     regaty skončí dřív, než lodě načte (`prihlaska/page.tsx:61`). V lednu
     (cesta A) tak stav nevidí nikdo.
   - **Proč to vadí:** plán to sliboval (`VSTUP-LODI.md:180`). Po „Čekáš na
     schválení“ (`registrace/page.tsx:89`) najde nováček na registraci
     prázdný formulář a skončí na „už v evidenci“.
   - **Návrh:** v *Moje lodě* u každé lodi řádek *Pohár 2027: čeká /
     vráceno: důvod / v poháru / odmítnuto: důvod*. U schválené lodi odkaz
     na nejbližší vypsanou regatu, u vypsané regaty její stav (S7). Hotová
     registrace pak vede sem.

2. **Vrácená přihláška je slepá ulička (S9).** ⚠️ **Ověřeno: chybí
   obrazovka i krok v API.**
   - Správa slibuje *„Kapitán uvidí důvod a přihlášku opraví“*
     (`sprava/[serie]/prihlasky/page.tsx:29`, `:77`, `:340`).
   - Důvod žádné kapitánovo DTO nenese (`PrihlaskaKapitana.cs:20`). Kapitán
     čte jen *„vrácená k doplnění. Ozvi se rozhodčímu“* (`:113`).
   - Přechod `KDoplneni → Ceka` neexistuje (`PrihlaskyRocniku.cs:54`) a
     kapitán nemá endpoint, kterým by přihlášku opravil.
   - **Proč to vadí:** rozhodčí čeká na opravu, kapitán neví co a kde.
     Loď visí ve frontě, dokud si jeden z nich nezavolá.
   - **Návrh:** kapitán v *Moje lodě* vidí důvod, opraví kategorii, plachtu
     a typ a pošle přihlášku znovu (`KDoplneni → Ceka`). Do té doby úkon
     *Vrátit* ze správy vyndat. Bez opravy je „vrátit“ jen pomalejší
     „odmítnout“.

3. **Převzetí a schválení jsou dva oddělené úkony (S4).** Rozhodčí má zvlášť
   *Předat loď žadateli* (`page.tsx:292`) a zvlášť *Schválit* s větou
   *„Loď i kapitán se schvalují naráz“* (`:71`). Převzetí stav přihlášky
   nemění (`PrevzetiLodi.cs:69`) a schválení zase nemění majitele.
   - Schválí-li rozhodčí před předáním, je loď v poháru se starým majitelem
     a žadatel ji nepřihlásí (`PrihlaskySprava.cs:368–370`).
   - Zamítne-li převzetí, přihláška cizí lodi dál čeká a jde schválit.
   - Žadatel čte *„K tvému účtu nepatří žádná loď… požádáš o převzetí“*
     (`prihlaska/page.tsx:143`), tedy co už udělal. V Moje žádostech má
     *„čeká na kapitána“* (`moje-lode/page.tsx:202`), protože `MojeAsync`
     převzetí neodfiltruje (`NarokNaLod.cs:122`). Rozhoduje ale rozhodčí.
   - Odpověď na kontrolu ve scénáři: **o dvou čekáních neví ani kapitán,
     ani rozhodčí.**
   - **Návrh:** u lodi s čekajícím převzetím jeden úkon *Předat a schválit*
     a jeden *Zamítnout převzetí i přihlášku*. Štítek *čeká na rozhodčího*.

4. **Převod mezi účty (S5): ⚠️ částečně vyvráceno, ale tok se nedá projít.**
   - Kapitánství převést jde: správce umí *Určit kapitánem* libovolný účet
     (`sprava/[serie]/lode/page.tsx:241–296`).
   - Vlastnictví ne: `Kapitanstvi.MajitelNeniRole` posílá do přihlášek
     ročníku, tam ale převzetí loď s majitelem s účtem odmítne
     (`PrevzetiLodi.cs:102`).
   - Kupec dostane *„požádej ho, ať tě připojí“* (`:47`). Připojením se
     stane jen posádkou (`NarokNaLod.cs:154`). Prodávající zůstane majitelem
     se všemi právy.
   - O páce rozhodčího kupec neví a obrazovka mu ji neukáže.
   - **Návrh:** i loď s majitelem s účtem jde převzít žádostí na rozhodčího,
     s upozorněním *„dosavadní majitel má účet“*. Přijetím přejde
     vlastnictví a prodávající spadne na posádku. Do té doby hláška
     `UzMaUcet` → *„napiš rozhodčímu“* s kontaktem.

5. **Do zprovoznění pošty (Rámec 5, S2, S3, S13).**
   - *„E-mail nepotvrzený, účet mohl založit kdokoliv“* (`page.tsx:309`)
     bude stát u každé nové lodi. Varování u všech nic neříká.
   - Telefon, který kapitán píše *„pro rozhodčího“*
     (`registrace/page.tsx:251`), se uloží (`RegistraceLodi.cs:144`), jenže
     ve správě chybí: `UcetMajiteleDto` nese jen e-mail.
   - Zapomenuté heslo vede na `ucty.klihovka.cz`
     (`prihlaseni/login/page.tsx:73`), kam nic nepřijde. *„Účet s tímhle
     e-mailem už existuje. Přihlas se“* (`lib/prihlaseni-heslem.ts:290`) je
     pak pro posádku (S3) konečná.
   - **Návrh do pošty:** v řádku přihlášky telefon jako `tel:` s větou
     *„ověř telefonem“*. Místo odkazu na účty *„Zapomněl jsi heslo? Napiš
     na …“* (správce heslo resetuje v konzoli). Na hotové registraci
     nepsat *„Jestli ti přišel e-mail“* (`:93`).
   - **Až pošta pojede:** posílat schválení, vrácení a odmítnutí přes outbox
     (`DruhOdeslani` e-mail předpokládá, `Odeslani.cs`). Na
     `/registrace/overeni` přidat *Poslat odkaz znovu*, dnes neplatný kód
     končí bez další cesty.

6. **„Ozvi se rozhodčímu“ bez kontaktu (S8, S9, S10, S11).** ⚠️ S8
   **ověřeno: slepá ulička.**
   - Hlášky `PrihlaskaKapitana.cs:113–115`, `PrihlaskyRocniku.cs:44`,
     `PrevzetiLodi.cs:49`, `PrihlaskySprava.cs:392` posílají za rozhodčím,
     jehož kontakt na webu není. `mailto:`/`tel:` má jen pořadatel
     (`medailonek.tsx:125–133`), host (S10) ale dostane jen jméno
     (`prihlaska/page.tsx:189–190`).
   - **Návrh:** u každého „ozvi se“ odkaz na kontakt: rozhodčí ročníku na
     stránce ročníku, pořadatel na medailonek regaty.

7. **Appka říká každému kapitánovi „Zatím nic“ (S12).** ⚠️ **Ověřeno, je
   to širší, než scénář tušil.** `ucet.tsx:108–113` vypisuje jen správní
   rozsahy (`IdentitaEndpoints.cs:9`), takže i schválený kapitán čte
   *„vidíš totéž co nepřihlášený“*. **Návrh:** v appce sekce lodí se stavem
   v poháru, ze stejných dat jako bod 1.

8. **Kde jsou dveře (S1, S14).** ⚠️ S1 **ověřeno.**
   - Výzva je jen v kalendáři (`serie/[slug]/page.tsx:78–81`) a na Lodích
     ročníku. Chybí v úvodu i v menu *Závodím* (`menu.tsx:41–46`).
   - Výzva je pro všechny stejná: schválený kapitán čte „Chceš jet pohár?“
     a loňský kapitán se nedozví, že má loď obnovit (S14).
   - **K Filipově otázce (tok):** výzva podle stavu přihlášeného:
     nepřihlášený *Zaregistruj loď*, loňský *Přihlas {loď} do 2027*,
     čekající *Čeká na schválení*, schválený nic. V menu *Závodím* položka
     *Registrace lodi*, dokud ročník neskončil. Umístění nechávám designu.

9. **Přejmenovaná loď (S6).** Slučování ani přejmenování ve správě jsem
   nenašel. Nové jméno s novou plachtou dá novou loď a rozhodčí to už
   nespraví. **Návrh:** u převzetí pole *„dřívější jméno“*. Jestli chtít
   úkon *Sloučit*, ať řekne jachting.

## Co bych potřeboval vědět
- **Filip:** smí *Vrátit k doplnění* zůstat ve správě, než bude oprava
  (bod 2)? Kdo je na webu „kontakt na rozhodčího“: Miloš, nebo adresa
  poháru?
- **Filip:** push o schválení do appky, než pojede pošta? Váže zařízení
  na účet, dnes schválně ne (`ucet.tsx:149`).
- **9-rizika:** převod vlastnictví jen rozhodnutím rozhodčího, bez souhlasu
  prodávajícího (bod 4). Je to únosné?
- **5-jachting:** jak často se lodě prodávají, přejmenovávají a mění
  plachtu? Podle toho určit, co z bodů 4 a 9 dělat dřív.
- **7-psycholog:** jak dlouho nováček vydrží čekat bez zprávy (stačí bod 1)?

## Čeho se nedotýkám
- Vzhled výzvy a 390 pt (2-design, 1-ergonomie); znění hlášek (4-jazyk);
  bezpečnost převodu a e-mailu (9-rizika, tu jen dopad na tok); SMTP (Filip).
- Průvodce *Nová loď u stolu* (S11). V kódu jsem ho nenašel, scénář ho jen
  jmenuje.
