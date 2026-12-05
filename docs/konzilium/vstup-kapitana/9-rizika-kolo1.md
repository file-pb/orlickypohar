# Bezpečnost a rizika — kolo 1

Čteno v kódu 5. 12. 2026. Cesty API od `src/OrlickyPohar.Api/Features/`, webu od `web/`.

## Co je dobře
- **Registrace známou loď nepřevezme.** Přesná shoda názvu končí odkazem na převzetí
  (`Serial/RegistraceLodi.cs:104`). Napsat cizí název tedy k lodi nestačí.
- **Párování podle e-mailu jen s potvrzenou adresou** (`Identita/IdentitaEndpoints.cs:159`).
  Uzavírá to nejlevnější útok: účet na cizí adresu by jinak otevřel cizí lodě.
- **Osoba se v registraci nehledá podle jména** (`RegistraceLodi.cs:111`, `PrevzetiLodi.cs:130`).
  Cizí Jan Novák se k účtu i s loděmi nepřilepí.
- **Úkony v přihláškách ročníku posílá server** (`Serial/PrihlaskyRocniku.cs:66`, `moznosti`).
  Pořadatel nedostane tlačítko proti rozhodčímu. Rozhraní tu nenabízí víc, než API dovolí.
- **Vyndat z poháru jde jen bez výsledků a trestů** (`PrihlaskyRocnikuSprava.cs:175`) a je
  za druhým klepnutím. Heslo se po chybě do formuláře nevrací (`registrace/odeslat/route.ts:52`).

## Co je špatně

**1. Kdo zabere název, zablokuje loď navždy. Převod mezi účty neexistuje (S5, S2, S4).**
- **Nález** — Registrace zakládá `Lod` s majitelem z účtu (`RegistraceLodi.cs:118–138`).
  Odmítnutí ani vyndání loď nesmaže, maže jen přihlášku (`PrihlaskyRocnikuSprava.cs:184`).
  Skutečný majitel pak dostane „už v evidenci je, požádej o převzetí“ (`RegistraceLodi.cs:104`)
  a převzetí odmítne „Loď už má majitele s účtem“ (`PrevzetiLodi.cs:102`, `:194`).
  ⚠️ ze S5 **ověřeno**: převést loď mezi dvěma účty neumí nikdo, rozhodčí ani správce.
  Majitele nejde změnit ani v Lodích a kapitánech (`Lode/Kapitanstvi.cs:50`).
- **Proč to vadí** — *Scénář:* někdo si, ze zlomyslnosti nebo omylem, zaregistruje
  „Modrá Laguna“ dřív než nový majitel. Rozhodčí ho odmítne, název ale zůstane jeho účtu.
  Skutečnému majiteli zbývá jen loď přejmenovat, a tím rozpůlit historii bodů. Totéž potká
  každý poctivý prodej, kde starý majitel účet má. To je nejčastější případ (S5) a jediné
  obejití je půjčit si jeho heslo.
- **Návrh** — Převzetí povolit i od majitele s účtem. Rozhodne rozhodčí, dosavadní majitel
  žádost uvidí v Moje lodě (až pojede pošta, i e-mailem) a předat jde až po lhůtě, nebo
  s jeho souhlasem. Odmítnutí lodi z registrace, která nikdy nejela, smaže i loď a vazbu.

**2. „Předat loď žadateli“ je jedno klepnutí bez věty následku a bez cesty zpět (S4).**
- **Nález** — Tlačítko je holý `<form>` bez `DruheKlepnuti`
  (`app/sprava/[serie]/prihlasky/page.tsx:288–293`). API rozhodne jen čekající nárok
  (`PrevzetiLodi.cs:182`), takže vrátit majitele nejde. Hláška `Kapitanstvi.cs:46–48`
  posílá „oprav v přihláškách ročníku“, a takový úkon neexistuje. Rozhodčí vidí jen jméno
  dosavadního majitele (`page.tsx:284`). Jeho kontakt nevidí, i když ho z dřívějších přihlášek
  máme v `KontaktOsoby`.
- **Proč to vadí** — *Scénář:* cizí člověk s nepotvrzeným e-mailem napíše do poznámky „koupil
  jsem ji v zimě“. Rozhodčí nemá komu zavolat, klepne a loď je převedená. Po omylu ani
  po podvodu se to nedá vzít zpátky.
- **Návrh** — Druhé klepnutí s větou „Loď X přejde na účet Y, dosavadní majitel Z k ní ztratí
  přístup“. U žádosti poslední známý kontakt dosavadního majitele. A úkon *Vrátit převzetí*,
  zapsaný v historii.

**3. Po převzetí zůstává starému kapitánovi a posádce přístup i klíče (S4, S5).**
- **Nález** — Přijetí změní jen `MajitelId` a přidá vazbu žadateli (`PrevzetiLodi.cs:198–213`).
  Ostatní `VazbyKLodim` i vydané klíče zůstanou. Kapitán z dřívějška dál smí loď přihlásit
  na regatu (`Zavody/PrihlaskySprava.cs:412–415`), obnovit ji do ročníku (`ObnovaPrihlasky.cs:52`)
  a vydávat i brát klíče (`Klice/KliceSprava.cs:62, 74`).
- **Proč to vadí** — *Scénář:* loď se prodá, bývalý kapitán ji v sobotu přihlásí na regatu,
  nebo jeho telefon dál posílá polohu za loď, která mu už nepatří. Nový majitel neví, koho odebrat.
- **Návrh** — Při převzetí cizí vazby Majitel a Kapitán zrušit a klíče lodi zneplatnit.
  Posádku nechat, ale ukázat ji novému majiteli k pročištění. Věta následku z bodu 2 to řekne.

**4. Převzetí schválené lodi rozhodne pořadatel sám a ve frontě není vidět (S4).**
- **Nález** — Rozhodnutí o převzetí nehlídá vyšší moc rozhodčího (`PrevzetiLodi.cs:153–170`,
  žádné `RozhodlRozhodci`). U lodi, která v ročníku už je, se stav nemění (`:114–125`), takže
  žádost visí v řádku „v poháru“. *Co teď* počítá jen stav čeká (`app/sprava/[serie]/page.tsx:195`).
  Nárok není vázaný na ročník (`:181` bere první čekající nárok lodi). Spáruje-li se dosavadní
  majitel mezitím e-mailem, žádost už nejde rozhodnout ani zamítnout (`:194` se vrátí dřív,
  než se cokoliv uloží) a visí navždy.
- **Proč to vadí** — Změna vlastníka je silnější úkon než schválení, a udělá ji slabší role
  bez vědomí rozhodčího. Kapitán čeká na něco, co nikdo nevidí, a nic ho na to neupozorní.
- **Návrh** — Převzetí vždy počítat do fronty *čeká*. Rozhodnutí rozhodčího pořadateli
  nenabízet k přepsání, stejně jako u stavu (Rámec 4). Zamítnout musí jít v každém stavu.

**5. Host zapsaný pořadatelem se přilepí na cizí účet podle jména (S10, S11).**
- **Nález** — Nová loď ve správě hledá majitele jménem a příjmením, i mezi osobami s účtem
  (`PrihlaskySprava.cs:609`). Účet té osoby se tím stane majitelem lodi hosta (`:412`,
  `ObnovaPrihlasky.cs:52`).
- **Proč to vadí** — *Scénář:* pořadatel u stolu zapíše hosta „Petr Svoboda“ s lodí Y. Jiný
  Petr Svoboda s účtem pak smí Y přihlašovat, obnovit ji i vydávat k ní klíče. Nikdo to nehlásí.
- **Návrh** — Párování jménem vynechá osoby s `UserId`; při shodě se zeptá „je to on?“.

**6. Opakovaný import přepíše majitele po registraci i převzetí (S4, S14).**
- **Nález** — `Import/ImportHandler.cs:238` `l.Majitel = majitel`. Ověřeno, sedí s poznámkou
  ve `VSTUP-LODI.md`. Vazba Majitel nového účtu přitom zůstane, takže loď má najednou dva
  „majitele“: osobu ze souboru a účet z vazby.
- **Proč to vadí** — Rozhodnutí rozhodčího tiše zmizí a nikdo si toho nevšimne, dokud se
  neozve kapitán. Párování e-mailem navíc může loď nabídnout starému majiteli.
- **Návrh** — Majitele lodi s vazbou z registrace či převzetí import nepřepíše, hlásí konflikt.

**7. Registraci nic nebrzdí a účty vznikají v celé instanci Zitadelu (S2).**
- **Nález** — V API ani ve webu není rate limiter ani CAPTCHA (prohledáno `src/`, `web/lib`,
  `web/app`). Jeden účet založí neomezeně lodí, `RegistraceLodi.cs` nemá strop. `zalozUcet`
  zakládá člověka bez organizace, tokenem `IAM_LOGIN_CLIENT` (`lib/prihlaseni-heslem.ts:278`).
  Účet tak končí ve výchozí organizaci instance, kterou sdílí celá platforma. Hláška 409
  (`:290`) prozradí, kdo má účet kdekoliv na platformě.
- **Proč to vadí** — Skript (bez JS, stačí `curl`) za noc založí tisíce účtů v instanci
  sdílené s cizími projekty a stovky lodí. Obsadí jimi názvy (bod 1) a zahltí frontu rozhodčího.
- **Návrh** — Limit na IP u `registrace/odeslat`, `prihlaseni/login/odeslat`
  a `registrace/overeni/odeslat`, a to na proxy nebo v middleware. Past pro roboty jako skryté
  pole funguje i bez JS (Rámec 6). Strop čekajících lodí na účet, třeba 3. Účty poháru
  zakládat do vlastní organizace.

**8. Neschválený i odmítnutý registrant má k lodi práva majitele (S2, S8).**
- **Nález** — Vazba Majitel vzniká už registrací (`RegistraceLodi.cs:131–138`) a odmítnutím
  nezaniká. S ní smí vydávat a brát klíče a zvát posádku (`KliceSprava.cs:62, 74`,
  `Lode/KodySprava.cs:92, 129`). `VSTUP-LODI.md` přitom říká: *„nic jiného nesmí, dokud není
  schválený“*, a u odmítnutí *„k lodi nic nesmí“*.
- **Proč to vadí** — Odmítnutá loď žije v appce dál, s klíči i posádkou.
- **Návrh** — Klíče a pozvánky jen se schválenou přihláškou; odmítnutí nové lodi vazbu zruší.

**9. Do spuštění pošty je nepotvrzený e-mail u každého a cizí adresu jde obsadit (S2, S13).**
- **Nález** — ⚠️ S2.3 a S13 **ověřeno**: SMTP chybí, takže `email_verified` je u každé registrace
  false. Štítek „účet mohl založit kdokoliv“ (`app/sprava/[serie]/prihlasky/page.tsx:309`) tak
  svítí u všech a rozhodčí ho přestane číst. Kdo založí účet na cizí adresu, zablokuje jejímu
  majiteli registraci (`prihlaseni-heslem.ts:290`). Obnova hesla do té doby nepomůže.
- **Proč to vadí** — Až pošta pojede, nikdo si nevšimne, že štítek konečně něco znamená.
  Zablokovaný člověk se zatím dovolá jedině Filipa.
- **Návrh** — Do pošty: rozhodčí schvaluje jen toho, koho zná nebo komu zavolal, a schválení
  u nepotvrzeného e-mailu chce potvrzovací větu. Ruční obnova hesla jen přes rozhodčího, který
  člověka zná, protože „jsem Pepa, resetni mi heslo“ je přesně ten útok, proti kterému je e-mail.
  Po spuštění pošty pustit schválení až s potvrzeným e-mailem (*„podmínka, ne zdvořilost“*).

**10. Smazání požadavku smaže i odmítnutí, vyndání i historii (S9, S14).**
- **Nález** — Smazání požadavku smaže celoroční přihlášku ve stavu čeká, vráceno nebo
  odmítnuto, když loď nemá jinou účast (`PrihlaskySprava.cs:530–535`). Zmizí s ní i záznam,
  kdo a proč loď odmítl. `VyndejAsync` přihlášku maže přes `ExecuteDelete`
  (`PrihlaskyRocnikuSprava.cs:184`) a zbude jen řádek v logu. Že s ní jdou i `ZmenyPrihlasek`,
  usuzuju z kaskády, neověřoval jsem to.
- **Proč to vadí** — Odmítnutý se přihlásí znovu a nikdo neví, že už jednou ne. Tím končí
  „kdo a proč“, které chce zadání hlídat.
- **Návrh** — Mazat jen účast a odmítnutou přihlášku nechat i s historií. Vyndání zapisovat
  jako stav, ne jako smazání řádku.

**11. Drobné, ale tiché.**
- Po chybě registrace jdou e-mail, jméno a telefon do query stringu přesměrování
  (`registrace/odeslat/route.ts:55–61`, `dokonceni/route.ts:36`). Odtud do logu proxy a historie
  prohlížeče. *Návrh:* nést je v krátké httpOnly cookie jako `COOKIE_REGISTRACE`.
- Když cookie s rozdělanou lodí vyprší (30 min, třeba při druhém faktoru na `ucty.klihovka.cz`),
  dokončení loď zahodí bez hlášky (`dokonceni/route.ts:28`). Účet zůstane, loď ne.
  *Návrh:* hláška „loď se neuložila, vyplň ji znovu“.
- S6: nový název a nové číslo založí novou loď a slučování lodí neexistuje. Rozpůlené body
  nejde vzít zpátky, patří k vratným úkonům z bodu 2.

## Co bych potřeboval vědět
- **Filip:** Bude převod mezi účty (bod 1) před první regatou 2027? Bez něj je S5 slepá ulička.
- **Filip:** Limit žádostí na proxy? Kdo smí zakládat lidi ve výchozí organizaci instance?
- **5-jachting:** Kdo dnes potvrdí změnu majitele? Stačí telefonát starému, nebo doklad z ČSJ?
- **3-ux:** Kde kapitán uvidí zamítnuté převzetí a důvod vrácení? Jinak se ptá mimo systém.
- **Kdokoliv s kódem mapy:** Ukazuje živá mapa polohu lodi bez schválené přihlášky (bod 8)?

## Čeho se nedotýkám
Texty hlášek (4-jazyk), počet kroků a umístění výzvy (1-ergonomie, 2-design, 8-pr), oznámení
o schválení jako zážitek (7-psycholog; ⚠️ S2.5 a S7 jsem v kódu neověřoval), cenu SMTP a limitů.
