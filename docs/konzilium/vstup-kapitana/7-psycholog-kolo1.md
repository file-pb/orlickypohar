# psycholog — kolo 1

Hájím nováčka, který Miloše nezná a u žádného kroku neví, jestli ho udělal
dobře. Co mu krok znamená a co udělá, když neví. Ověřeno v kódu a curlem.

## Co je dobře

1. **„Nemyslíš loď…?“ přichází před založením účtu** (`registrace/odeslat/route.ts:73–82`):
   chyba se zachytí, než člověk něco investuje, takže oprava nebolí.
2. **Konec registrace pojmenuje stav a dá další krok** (`registrace/page.tsx:88–104`):
   nejistotu snižuje hlavně pojmenovaný stav.
3. **Neschválená loď na přihlášce na regatu nezmizí, stojí u ní důvod**
   (`PrihlaskaKapitana.cs:107–116`). Kdo svou loď nevidí, myslí si, že se ztratila.
4. **Po chybě se formulář vrací vyplněný** (`odeslat/route.ts:51–62`). Kdyby
   se ztratilo deset polí, napotřetí by to nováček vzdal.
5. **Obnova jedním klepnutím s loňskou kategorií** (`registrace/page.tsx:169–205`):
   nic si nemusí pamatovat.

## Co je špatně

**1. Čeká se bez zprávy a bez místa, kde by šel stav zjistit (S2, S4, S7, S14).**
- **Nález** — V *Mých lodích* je u lodi jen štítek role, stav v ročníku žádný
  (`moje-lode/page.tsx:177–191`). Stav je vidět jen na přihlášce na konkrétní
  regatu. Appka mu řekne *„Zatím nic … vidíš totéž co nepřihlášený“*
  (`app/src/app/ucet.tsx:110–112`, ⚠️ S12 ověřeno). Upozornění na schválení
  (e-mail, push, štítek) jsem v tocích nenašel: ⚠️ S2/5 a ⚠️ S7 **ověřené**.
- **Proč to vadí** — Čekání, u kterého není vidět žádný průběh, si člověk
  vysvětlí po svém („zapadlo to“, „udělal jsem chybu“, „nestojí o mě“).
  Pak registruje znovu (→ *„Účet s tímhle e-mailem už existuje“*,
  `prihlaseni-heslem.ts:290`), nebo odejde. Web a appka mu tvrdí dvě různé
  věci, a tak nevěří ani jedné.
- **Návrh** — V *Mých lodích* i v appce u každé lodi jeden řádek: stav, kdo
  rozhoduje a **od kdy čeká** (*„Čeká na rozhodčího od 5. 12. · nic nemusíš“*).
  Datum je nejlevnější důkaz, že přihláška nezapadla.

**2. U převzetí čeká „na kapitána“, který neexistuje (S4).**
- **Nález** — `NarokySprava.MojeAsync` (`NarokNaLod.cs:122–129`) vrací
  i nároky s `Prevzeti` a *Moje žádosti* je štítkují *„čeká na kapitána“*
  (`moje-lode/page.tsx:202`). Rozhoduje ale rozhodčí. Loď v *Mých lodích*
  do přijetí chybí. Zamítnutí se ukáže jako holé „zamítnuto“.
- **Proč to vadí** — Čeká na dvě věci a jednu z nich má připsanou špatné
  osobě. Hledá „kapitána“, kterým je on sám. Holé zamítnutí si vyloží jako
  „nevěří mi, že je moje“.
- **Návrh** — Dva pojmenované řádky: *„předání lodi: čeká na rozhodčího“*
  a *„přihláška do ročníku: čeká na schválení“*. Zamítnutí vždy s důvodem.

**3. S5 je slepá ulička, a ukáže se až po založení účtu.**
- **Nález** — *Je moje, požádat o převzetí* nepřihlášenému nejdřív **založí
  účet a přihlásí ho** (`odeslat/route.ts:97–125`). Teprve potom API zjistí
  `UzMaUcet` (`PrevzetiLodi.cs:102`) a poradí *„požádej ho, ať tě připojí“*.
  I kdyby prodávající pomohl, z nového majitele bude jen posádka.
  ⚠️ S5 **ověřené**.
- **Proč to vadí** — Odmítnutí přijde ve chvíli největší investice, po
  tlačítku, které slibovalo opak. Úkol, který dostane, nevede k cíli.
  Zapamatuje si to jako „vodili mě za nos“, a to u nejčastějšího prodeje.
- **Návrh** — Zjistit „majitel má účet“ už při nabídce podobných lodí
  a místo *Je moje* napsat ještě před heslem: *„Loď je vedená na účtu
  předchozího majitele; předání vyřeší rozhodčí — [kontakt]“*.

**4. „Ozvi se rozhodčímu“, ale kontakt chybí (S8, S9, S10, S5).**
- **Nález** — `PrihlaskaKapitana.cs:113, 115`, `PrihlaskyRocniku.cs:44`,
  `PrevzetiLodi.cs:49` (*„Domluv se s ním napřímo“*), poznámka hosta
  v `prihlaska/page.tsx` (jen jméno pořadatele). Telefon ani e-mail nikde,
  nemá je ani nápověda. ⚠️ S8 **ověřené**.
- **Proč to vadí** — Nováček rozhodčího nezná. Kdo neví, komu napsat,
  nenapíše nikomu: na regatu nepřijede, nebo přijede „naslepo“ (S11).
- **Návrh** — Každá věta, která posílá za člověkem, nese jeho jméno a jednu
  cestu, jak se mu ozvat.

**5. Vráceno k doplnění: důvod se nezobrazí a opravit není kde (S9).**
- **Nález** — Kapitán vidí jen obecné *„vrácená k doplnění. Ozvi se
  rozhodčímu“* (`PrihlaskaKapitana.cs:113`), a to jen u přihlášky na regatu.
  Důvod od rozhodčího mu žádná stránka neukáže. Obrazovka „oprav a pošli
  znovu“ z `VSTUP-LODI.md` neexistuje. ⚠️ S9 **ověřené**.
- **Proč to vadí** — Vrácení, u kterého člověk nevidí co ani kde opravit,
  je odmítnutí, které to nemá odvahu říct.
- **Návrh** — V *Mých lodích* doslovný důvod a pod ním předvyplněný formulář
  s *Poslat znovu*.

**6. E-mail: podmíněný slib, který dnes nikdy nepřijde (S2, S14).**
- **Nález** — *„Jestli ti přišel e-mail … otevři ho“* (`registrace/page.tsx:69, 93`).
  Stejnou větu dostane i kapitán po obnově (`obnova/route.ts:20` → `hotovo=1`),
  který žádný e-mail nečeká. *Poslat znovu* v kódu není. Po ověření stránka
  slibuje *„rozhodčí teď vidí“* (`registrace/overeni/page.tsx:23`), jenže
  `EmailOvereno` se zapíše až při dalším `/ja` (`IdentitaEndpoints.cs:130–140`).
  Jestli k němu po návratu dojde, jsem neověřil.
- **Proč to vadí** — „Jestli přišel“ svádí hledat chybu u sebe (spam,
  překlep, nová registrace). Do spuštění SMTP pokaždé.
- **Návrh** — **Do spuštění pošty** e-mail vůbec nezmiňovat. **Až pošta půjde:**
  *„Poslali jsme odkaz na jan@… Nepřišel do 10 minut? [Poslat znovu] ·
  [Opravit adresu]“*. Po obnově bez věty o e-mailu.

**7. Zapomenuté heslo znamená zamčený účet bez východu (S13).**
- **Nález** — Odkaz vede na cizí stránku účtů (`prihlaseni/login/page.tsx:72–80`),
  bez SMTP odtud nic nepřijde. Novou registraci se stejným e-mailem web
  odmítne (`prihlaseni-heslem.ts:290`). ⚠️ S13 **ověřené**.
- **Proč to vadí** — Účet i loď jsou ztracené po jednom zapomenutí a nováček
  nemá, komu napsat.
- **Návrh** — Do spuštění pošty: *„Zapomněl jsi heslo? Napiš rozhodčímu
  [kontakt], obnoví ti přístup.“*

**8. Registrace se může ztratit beze slova (S2).**
- **Nález** — Vyprší cookie s lodí (30 min, `odeslat/route.ts:21`) a
  `dokonceni/route.ts:28` pošle člověka na **prázdný** formulář bez hlášky.
  Účet přitom existuje.
- **Proč to vadí** — Prázdný formulář vypadá jako „nic se nestalo“. Výsledkem
  je duplicita, nebo odchod.
- **Návrh** — *„Účet máš. Loď se ale neodeslala — vyplň ji prosím znovu.“*

**9. Konec přihlášky na regatu slibuje víc, než se splní (S7).**
- **Nález** — *„Pořadatel … ozve se, kdyby něco chybělo“* a *„loď v ní
  najdeš sama“* (`prihlaska/page.tsx`, větev `prijato`). Komentář nad tím
  přitom říká, že s lodí ho spáruje pořadatel kódem.
- **Proč to vadí** — „Ozve se, kdyby“ dělá z ticha dobrou zprávu. Nováček
  ale ticho čte jako nejistotu a v sobotu ráno neví, jestli je na startovce.
- **Návrh** — *„Až pořadatel potvrdí, uvidíš loď ve startovní listině
  [odkaz].“* Jedno místo, kde se podívat, místo slibu, že se někdo ozve.

**10. Kategorie změněná potichu (S2, S14).**
- **Nález** — Registrace píše *„rozhodčí ji potvrdí“* (`registrace/page.tsx:328`),
  obnova *„potvrdí, nebo změní“* (`:173`). O změně kapitánovi nic neřekne.
- **Proč to vadí** — Nečekanou změnu si vyloží jako chybu nebo zásah proti
  sobě a přijde na ni až na první regatě.
- **Návrh** — Všude *„potvrdí, nebo změní“*. Po schválení *„kategorie: Race
  (navrhoval jsi Nad7m)“*.

**K Filipově otázce (S1).** Výzva je šedá poznámka pod nadpisem ročníku
(`serie/[slug]/page.tsx:79–82`) a na úvodu chybí. Nováček z vyhledávače
v kalendáři nehledá. Šedý text čte jako drobné písmo pro zasvěcené (dojem).
Víc než umístění ale váží obsah: věta neříká, co ho čeká. Návrh: výzva na
úvodu i v hlavičce ročníku, s půl větou očekávání: *„Zaregistruj loď —
rozhodčí ji schválí, obvykle do X dnů.“*

## Co bych potřeboval vědět

- **Filip:** Čí kontakt patří do vět „ozvi se“ (rozhodčí ročníku, nebo
  pořadatel regaty)? Veřejně, nebo jen přihlášenému? Za jak dlouho rozhodčí
  obvykle schvaluje?
- **5-jachting:** Jak často kupuje loď někdo od majitele s účtem (S5)?
  Je bod 3 okraj, nebo hlavní případ?
- **9-rizika:** Prozradí věta „loď je vedená na účtu předchozího majitele“
  ještě před založením účtu víc, než je bezpečné?
- **3-ux / 4-jazyk:** *Moje lodě* jako jedno místo pro stav, vrácení
  i převzetí? A jak pojmenovat dvě čekání u převzetí?

## Čeho se nedotýkám

Vzhled, tlačítka a počet kroků (2-design, 1-ergonomie). Konečné znění hlášek,
moje věty jen nesou význam (4-jazyk). Bezpečnost převzetí a e-mailu (9-rizika),
praxe prodeje (5-jachting). Rámec neměním, popisuji jen jeho dopad na nováčka.
