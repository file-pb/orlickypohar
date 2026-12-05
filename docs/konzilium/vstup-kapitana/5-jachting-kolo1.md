# jachting na Orlíku — kolo 1

## Co je dobře
- **Body sbírá loď, ne posádka, a loď jede celý ročník v jedné kategorii** (`Serial/Serie.cs:84–85`,
  `PLAN.md:83`). Na Orlíku to tak chodí: kormidelník se mezi regatami mění, loď a její zařazení ne.
- **Známá loď se nezakládá znovu, ale přebírá** (`PrevzetiLodi.cs:28`, výsledky zůstávají u lodi).
  Přesně tak se loď po koupi chová v sešitu rozhodčího: je to tatáž loď s novým majitelem, ne nový
  účastník.
- **Kategorii navrhne kapitán a rozhodčí ji potvrdí** (registrace `page.tsx:328`). Odpovídá
  prezenci: závodník řekne, kde jezdí, rozhodčí zařazení potvrdí.
- **Souhlas s pravidly je záznam s verzí** (`Zavod.cs`, `Ucast.SouhlasV`). Bez členství v ČSJ a bez
  licence ho na pravidla váže jen to, co odklikl v přihlášce.
- **Host na jednu regatu přes pořadatele** (`prihlaska/page.tsx:188–191`) odpovídá praxi zápisu u
  stolu při prezenci.

## Co je špatně

**1. S5 — prodej lodi, jejíž majitel už má účet, nejde provést vůbec.**
- **Nález** — `PrevzetiLodi.cs:102` převzetí odmítne (`UzMaUcet`, `:46–47`) a pošle kupce za
  prodávajícím. Ten ale může kupce přidat jen jako posádku. Předat loď neumí nikdo, a to ani
  rozhodčí, ani správce. `VazbaKLodi.cs:8` přitom majiteli slibuje, že smí „předat loď dál“. Úkon,
  který by to dělal, neexistuje (grep `predat|prodej` v `moje-lode` i v `Features/Lode` je prázdný).
  ⚠️ ze scénáře **ověřeno**.
- **Proč to vadí** — s přibývajícími účty to bude nejčastější případ prodeje. Kupec loď registrovat
  nesmí (`RegistraceLodi.cs:104`), převzít také ne, takže nemá jak závodit. Prodávající už o pohár
  nestojí a nemá důvod něco dělat.
- **Návrh** — žádost o převzetí povolit i u lodi, jejíž majitel má účet. Rozhodne rozhodčí jako dnes
  (rámec 2) a dosavadní majitel se stane „dřívějším majitelem“.

**2. S4/S5 — po převzetí ukazují staré ročníky jako majitele nového člověka.**
- **Nález** — pořadí ročníku i seznam přihlášek berou jméno majitele z dnešního `Lod.Majitel`
  (`Bodovani/PoradiEndpoints.cs:164`, `Serial/SerieEndpoints.cs:158`). Převzetí přepíše
  `lod.MajitelId` (`PrevzetiLodi.cs:198`). Totéž platí pro název: `Lod.Nazev` je jediné pole a
  snímky výsledků berou název až při čtení (`PoradiEndpoints.cs:129`).
- **Proč to vadí** — výsledky ročníku 2026 by tvrdily, že loď vlastnil kupec z roku 2027. Pro
  výsledkovou listinu je to nepravda a staří závodníci si toho všimnou první.
- **Návrh** — jméno majitele (a lodi) ve výsledcích má platit pro ročník, ve kterém loď jela, ne pro
  dnešek.

**3. S7 — kormidelník je automaticky ten, kdo přihlášku odeslal.**
- **Nález** — `PrihlaskySprava.cs:444–448`: „Kormidelník je kapitán sám — jeho osoba z účtu, jinak
  majitel lodi.“ Formulář (`prihlaska/page.tsx:169–176`) má jen volný text Posádka, pole pro
  kormidelníka chybí.
- **Proč to vadí** — majitel často loď přihlásí a kormidluje syn, kamarád nebo nájemce. Do listiny
  se pak zapíše nesprávný kormidelník. ZPJ 46 chce na palubě odpovědnou osobu, kterou určí
  přihlašovatel. Přihlašovatel a kormidelník tedy nemusí být jeden člověk.
- **Návrh** — přidat pole *Kormidelník*, předvyplněné přihlášeným a přepsatelné.

**4. S6 — loď nejde přejmenovat ani jí změnit číslo plachty. Web navíc radí zkreslit její jméno.**
- **Nález** — název, plachtu a typ mění jen import (`ImportHandler.cs:236–237`), žádný úkon správy
  ani kapitána. Loď se pozná jen podle přesného názvu (`RegistraceLodi.cs:104`). Pro druhou loď
  stejného jména hláška radí: „odliš ji v názvu, třeba číslem plachty“ (`:105–107`).
- **Proč to vadí** — na Orlíku se přejmenovává po koupi běžně. Jména se opakují (Anička, Bára…), dvě
  různé lodě stejného jména jsou realita. Jméno napsané na trupu a v technickém průkazu nemá web
  měnit. Kdo loď přejmenuje, musí dnes buď založit novou loď (a ztratí historii), nebo jezdit pod
  starým jménem.
- **Návrh** — přejmenování a změnu plachty svěřit rozhodčímu, s historií („dříve …“), a dát mu
  slučování dvou záznamů téže lodi. Loď poznávat podle jména **a** plachty, ne podle jména
  samotného.

**5. S2/S3 — kdo loď zaregistruje, stane se jejím majitelem. Půjčená loď a spolumajitelé chybí.**
- **Nález** — `RegistraceLodi.cs:118–123` vždy zapíše `Majitel = osoba` účtu. Lod má jediného
  majitele (`Lod.cs:70`). Formulář se neptá, komu loď patří.
- **Proč to vadí** — na sezónu půjčená nebo pronajatá loď a lodě dvou rodin jsou na Orlíku běžné.
  Kdo si loď půjčil, bude ve výsledcích jako majitel. Skutečný majitel pak při převzetí narazí na
  „loď už má majitele s účtem“ (viz bod 1). Více kapitánů je mimo rozsah (`VSTUP-LODI.md:369`),
  podle mě ale ne vztah *majitel ≠ ten, kdo jezdí*.
- **Návrh** — ve formuláři jedna otázka: *Loď je moje / mám ji půjčenou (majitel: jméno)*. U půjčené
  zapsat registrujícího jako kapitána, ne jako majitele.

**6. S2 — kategorii má navrhnout nováček, a neví podle čeho.**
- **Nález** — výběr kategorie bez kritérií (registrace `page.tsx:314–329`). Kategorie jsou Race /
  Nad7m / Pod7m (`PLAN.md:75`), tedy podle délky a úpravy lodi. Typ je nepovinný (`:310–312`) a
  délka se nevyplňuje vůbec.
- **Proč to vadí** — nováček se trefí náhodou. Rozhodčí pak bez typu a délky nemá z čeho kategorii
  potvrdit a bude volat, nebo vracet k doplnění (S9).
- **Návrh** — u výběru jedna věta s kritériem každé kategorie. Typ lodi povinný, případně délka
  trupu.

**7. Kategorie po přeměření a nápověda, která neplatí.**
- **Nález** — `napoveda/page.tsx:752–753`: kategorii i majitele „dál mění jen import“. Podle
  `VSTUP-LODI.md:363–364` ale kategorii přeřazuje správce a majitele dnes mění převzetí. Co se při
  přeřazení uprostřed ročníku stane s body už získanými, neříká nikde.
- **Proč to vadí** — přeměření nebo úprava lodi během sezóny se stává. Bez pravidla o bodech
  rozhoduje náhoda kódu, ne rozhodčí. Nápověda navíc tvrdí neplatný stav.
- **Návrh** — rozhodnout pravidlo (Miloš) a napsat ho do nápovědy i k úkonu přeřazení.

**8. S9 — vrácenou přihlášku kapitán neuvidí a nemá v ní co opravit.**
- **Nález** — stav k doplnění kapitán nikde nevidí (grep `KDoplneni|k doplnění` v `moje-lode`,
  `registrace` i v appce je prázdný). Obnova nabízí jen lodě, které v ročníku nejsou
  (`ObnovaPrihlasky.cs:38`). Údaje lodi kapitán nezmění (bod 4). U regaty zbyde jen „Ozvi se
  rozhodčímu“ (`PrihlaskaKapitana.cs:113`). ⚠️ **ověřeno**.
- **Proč to vadí** — v praxi rozhodčí vrací kvůli chybějící plachtě, nejasnému typu a kategorii nebo
  kvůli dokladu. Nic z toho kapitán sám nespraví.
- **Návrh** — vrácená přihláška otevře registrační formulář předvyplněný, nahoře s důvodem od
  rozhodčího.

**9. S4 — „i s body z minulých let“ slibuje něco, co pohár nedělá.**
- **Nález** — registrace `page.tsx:163–165`.
- **Proč to vadí** — pohárové body platí jen v ročníku, ve kterém je loď získala, do nového se
  nepřenášejí. Nováček to může číst jako náskok.
- **Návrh** — „výsledky z minulých let zůstanou u lodi“ (tak to už stojí na `:68`).

**10. S4/S6 — podobnost plachty nechytí národní předponu.**
- **Nález** — `podobne-lode.ts:37–39` z „CZE 434“ udělá „CZE434“; zápis „434“ se s ním nespáruje.
- **Proč to vadí** — na Orlíku se plachta píše s předponou i bez ní, podle toho, kdo píše. Podobnost
  tak propustí tutéž loď jako novou.
- **Návrh** — při porovnání odříznout úvodní písmena země.

**11. S5 — po předání mají k lodi dál přístup kapitán a posádka předchozího majitele.**
- **Nález** — `PrevzetiLodi.cs:191–213` jen přidá vazbu žadateli, ostatní vazby nechá. Přihlásit loď
  smí každý s vazbou Kapitán (`PrihlaskySprava.cs:412–414`, `ObnovaPrihlasky.cs:52–54`).
- **Proč to vadí** — prodaná loď by šla přihlásit lidmi prodávajícího.
- **Návrh** — při předání nabídnout rozhodčímu zrušení dosavadních vazeb kapitána a posádky.

**12. S8/S10 — „ozvi se“ bez kontaktu.**
- **Nález** — `prihlaska/page.tsx:189–190` ukazuje název pořadatele, tedy oddílu, ne kontakt.
  `PrihlaskaKapitana.cs:113,115` píše „Ozvi se rozhodčímu“ bez telefonu.
- **Proč to vadí** — kontakt pro přihlášky je v oboru součástí vypsání; bez něj nováček skončí.
- **Návrh** — odkázat na vypsání závodu nebo tam ukázat kontakt pro přihlášky.

**13. S7 — souhlas tvrdí povinnosti, které malé lodě možná nemají (nejisté).**
- **Nález** — `prihlaska/page.tsx:229–233`: každý potvrzuje průkaz VMP, technický průkaz a
  pojištění.
- **Proč to vadí** — podle mé znalosti (neověřeno) vzniká povinnost VMP u plachetnic až nad 12 m²
  plachet a malé plachetnice nepodléhají registraci ani technickému průkazu. Kapitán lodi Pod7m by
  pak potvrzoval doklad, který mít nemusí. Úřední název je „průkaz způsobilosti k vedení malého
  plavidla“.
- **Návrh** — doplnit „je-li pro loď vyžadován“. Ověří Miloš.

**⚠️ ze scénářů:** S5 ověřeno (bod 1) · S6 ověřeno a horší: přejmenovat nejde vůbec (bod 4) · S9
ověřeno (bod 8). S2/5, S7, S12 a S13 jsem neověřoval, patří k UX a rizikům.

## Co bych potřeboval vědět
- **Filip / Miloš:** body při přeřazení do jiné kategorie uprostřed ročníku. Zůstanou v původní
  kategorii, přejdou s lodí, nebo propadnou?
- **Filip / Miloš:** má být ve výsledcích poháru majitel, nebo kormidelník? Sešit rozhodčího uvádí
  majitele, výsledkové listiny ČSJ obvykle kormidelníka.
- **Miloš:** VMP a technický průkaz u nejmenších lodí, viz bod 13.
- **Filip:** spolumajitelé jsou „mimo rozsah“ záměrně, nebo jen zatím?
- **9-rizika:** předání lodi bez souhlasu prodávajícího (bod 1) a vazby po předání (bod 11). Jak to
  postavit, aby nevzniklo převzetí cizí lodi.
- **3-ux:** kde kapitán uvidí vrácenou přihlášku a předání lodi.

## Čeho se nedotýkám
Pojmenování stavů a tlačítek v aplikaci (4-jazyk; uvádím jen oborové názvy: kormidelník, odpovědná
osoba, prezence, vypsání, přeměření). Rozvržení a viditelnost výzvy „Chceš jet pohár?“ (1-ergonomie,
2-design, 8-pr). Upozornění na schválení a pošta bez SMTP (3-ux, 9-rizika). Appka (`ucet.tsx`).
Technické provedení všech návrhů.
