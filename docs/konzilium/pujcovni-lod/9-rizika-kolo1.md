# 9-rizika — kolo 1

## Co je dobře

1. **Klíč na regatu už má serverovou expiraci.** `KlicLodi.PlatnyV`
   (`KlicLodi.cs` ř. 148) se kontroluje při každém ověření klíče
   (`KliceSprava.cs` ř. 455) a konec počítá `KonecKliceNaRegatu` (ř. 131).
   Pro posádku půjčovní lodi je to hotový tvar: přístup sám skončí a nezáleží
   na tom, jestli appka přepne slot.
2. **Kapitán u stolu nejde zneužít na cizí účet.** Vydavatel se bere z tokenu
   volajícího (`KapitanUStolu.cs` ř. 147–153) a známá dvojice `(iss, sub)`
   dostane `UzZnamy` (ř. 76–77). Pořadatel si tak nevyrobí QR k cizímu účtu
   ani s jeho rolemi.
3. **Změny rolí mají vlastní záznam a párování ho čte.** Když vazba skončí
   záznamem `Nova = null`, přihlášení ji nevrátí (`Parovani.cs` ř. 102–110
   a 128). Vypršení kapitána se tedy dá zapsat tak, aby drželo.
4. **Trasy se vydávají podle klíče** (`TrasySprava.cs` ř. 245), takže
   předchozí posádka přes `/trasy` trasy nové posádky nevidí.
5. **Body na loď jsou pro rizika neutrální** — nedávají osobě žádné právo.

## Co je špatně

### 1. Kapitán u stolu dává kapitánství natrvalo, ne na regatu
- **Nález** — `KapitanUStolu.cs` ř. 91–101 zakládá `VazbaKLodi` s rolí
  `Kapitan` a `VazbaKLodi` žádný konec platnosti nemá (`VazbaKLodi.cs`
  ř. 68–105). Bod 2 návrhu („po regatě sám vyprší“) dnes **nemá v kódu
  oporu**. Druhá regata pak narazí na `MaKapitana` (ř. 72–74): další posádce
  se cesta u stolu zavře.
- **Proč to vadí** — Scénář: Novák si v červnu půjčí *Racka* a dostane
  kapitána u stolu. V srpnu chce *Racka* Dvořák. Novák má dál tato práva:
  přihlásí *Racka* na srpnovou regatu (`PrihlaskySprava.cs` ř. 486–489),
  a protože loď má na regatě jedinou účast, Dvořák dostane „Loď už je na
  regatu přihlášená.“ (ř. 459) — soupeře jde zablokovat. Dál vydává stálé
  klíče (`KliceSprava.cs` ř. 196–200), dostává push s důvodem odmítnutí
  (`PrihlaskySprava.cs` ř. 401–403), přihlásí loď do dalšího ročníku
  (`ObnovaPrihlasky.cs` ř. 54) a vidí jména, baterie a poslední ozvání
  Dvořákovy posádky (`ZavodnikSprava.cs` ř. 228–252).
 Nic z toho neselže nahlas.
- **Návrh** — Přidat k `VazbaKLodi` aditivně `ZavodId` a `PlatiDo` (stejný
  tvar jako `KlicLodi`). U půjčovní lodi bude Kapitán u stolu zakládat jen
  takovou vazbu, s koncem `KonecKliceNaRegatu`. **A hlavně**: kontrola
  „majitel nebo kapitán“ je dnes ručně opsaná nejméně na 15 místech (`grep
  RoleKLodi.Kapitan`: PrihlaskySprava ×4, KliceSprava ×2, KodySprava ×2,
  ZavodnikSprava, OpravaPrihlasky, ObnovaPrihlasky, PrevzetiLodi …).
  Všechna se musí převést na jeden predikát `VazbyLodi.Plati(ted)`. Bez toho
  zůstane jedno zapomenuté místo, kde vypršelý kapitán pořád smí, a nikdo
  si toho nevšimne.

### 2. Párování e-mailem udělá kapitánem každého kormidelníka, kterého loď kdy měla
- **Nález** — `Parovani.cs` ř. 81–88 dá roli `Kapitan` ke každé lodi, kde je
  osoba `KormidelnikId` **jakékoli** účasti, bez omezení na ročník nebo
  regatu. Ř. 122 navíc roli povyšuje.
- **Proč to vadí** — U půjčovní lodi, která má pět kormidelníků ročně, je to
  pět trvalých kapitánů. Scénář: kormidelník z června si v září poprvé
  ověří e-mail a přihlásí se. Stane se kapitánem, zářijové posádce zavře
  Kapitána u stolu (bod 1) a dostane všechna práva z bodu 1. Vypršení podle
  bodu 1 to neopraví, protože tahle cesta vazbu vytvoří znovu. Výjimkou je
  jen případ, kdy vypršení zapíše `ZmenaRoleKLodi` s `Nova = null` pro
  **tentýž účet**. Kormidelník bez účtu ale v době regaty žádný účet neměl,
  takže záznam o něm vzniknout nemohl.
- **Návrh** — U lodi se značkou půjčovní párování podle kormidelníka účasti
  **nezakládá žádnou vazbu**. Majitel (půjčovna) se páruje dál jako dnes.

### 3. Stálé klíče předchozí posádky posílají trasu za loď i na další regatě
- **Nález** — Stálý klíč platí trvale (`KlicLodi.cs` ř. 17–20 a 141–142)
  a trasa se zakládá podle `klic.LodId` a okna lodi (`TrasySprava.cs`
  ř. 125–126). Zadání tento předpoklad samo zpochybňuje („u půjčovní lodi to
  neplatí“).
- **Proč to vadí** — Scénář: Novák má z června stálý klíč k *Rackovi*.
  V srpnu stojí na Orlíku jako divák nebo jede na jiné lodi. Appka se sama
  zapne v T−20 (`/klice/hlaseni`, `KliceEndpoints.cs` ř. 103) a posílá trasu
  za *Racka*. Podle rozhodnutí 2b (`posadka-na-regatu/ZAVER.md`, „pravdu má
  kapitán“) navíc **vyhraje**, pokud je pořád kapitán: `DrzitelUcetId` plus
  vazba `Kapitan` ho označí za kapitánův telefon (`ZavodnikSprava.cs`
  ř. 250–252). Veřejná mapa a tabule pak ukazují *Racka* tam, kde stojí
  Novák, a podklad k protestu leží pod cizí lodí.
- **Návrh** — K půjčovní lodi server vydá **jen klíč na regatu**: `PozviAsync`
  bez `zavodId` vrátí 409 s větou. Při nastavení značky se existující stálé
  klíče a nevyužité pozvánky lodi odeberou v téže transakci.

### 4. Úklid podle vzoru převzetí lodi nechá klíče vydané posádkou
- **Nález** — Převzetí ruší klíče jen podle `VydalUcetId` odcházejících
  majitelů a kapitánů (`PrevzetiLodi.cs` ř. 321–339). Klíče ale smí vydávat
  i `Posadka` s účtem (`KliceSprava.cs` ř. 196–200).
- **Proč to vadí** — Úklid po půjčovní lodi se nejspíš postaví podle
  existujícího vzoru. Klíče, které vydal člen posádky, přežijí a dál posílají
  podle bodu 3. Selže to potichu a dnes to nehlídá žádný test.
- **Návrh** — U půjčovní lodi úklid **podle `LodId`, ne podle vydavatele**:
  všechny klíče, pozvánky a vazby kromě majitele. Test: posádka vydá klíč,
  regata skončí, klíč neprojde.

### 5. Pravidlo „posledního odpovědného“ vypršení zakazuje
- **Nález** — `Kapitanstvi.cs` ř. 49–58 nedovolí odebrat ani snížit
  posledního kapitána; půjčovní loď bez majitele s účtem má právě jednoho.
- **Proč to vadí** — Ruční cesta ven není; zbývá „správce se určí kapitánem“,
  a `UrciKapitanaAsync` starého jen sníží na `Posadka` (ř. 333–339,
  `PriPrevodu` ř. 71–72) — trasu posílá a klíče vydává dál.
- **Návrh** — Půjčovní loď z invariantu vyjmout: „bez odpovědného“ je u ní
  normální stav mezi regatami a právě ten otevírá Kapitána u stolu.

### 6. Půjčovna s účtem jako majitel zavře Kapitána u stolu
- **Nález** — Podmínka `Majitel || Kapitan` (`KapitanUStolu.cs` ř. 72–73).
- **Proč to vadí** — Půjčovna se přihlásí e-mailem z přihlášky, dostane
  `Majitel` (`Parovani.cs` ř. 76–89) a u stolu kapitán nejde. Náhradou bude
  sdílený účet půjčovny — přesně ten trvalý přístup, kterému se má vyhnout.
- **Návrh** — U půjčovní lodi měřit podmínku na **kapitána s platnou vazbou na
  tuto regatu**, majitele nepočítat.

### 7. Slévání kormidelníků podle jména roste s počtem nájmů
- **Nález** — Kormidelník bez účtu se slije s osobou téhož jména
  (`PrihlaskySprava.cs` ř. 539–541 a ř. 726); předchozí konzilium to odsoudilo.
- **Proč to vadí** — Půjčovní loď má nejvíc kormidelníků. Dva Jani Novákové
  splynou i s kontakty a kdo si ověří e-mail, dostane podle bodu 2 kapitána
  lodi, na které nejel; výsledky stojí pod společnou osobou.
- **Návrh** — Opravit **před** značkou: kormidelník bez účtu je vždy nová
  `Osoba` vázaná na účast.

### 8. Řádek seriálu nesmí nést jedno jméno osoby
- **Nález** — Body sbírá přihláška lodi, ve výsledcích stojí majitel (rámec 1).
- **Proč to vadí** — „Poslední kormidelník“ u řádku by nesl součet bodů pěti
  posádek jako svůj — výsledek pod cizím jménem, po vyhlášení těžko vratný.
- **Návrh** — Jen loď a půjčovna, nebo všichni kormidelníci po zastávkách.

### Náhradní loď (bod 5 návrhu) je jiný problém
Stačí klíč na regatu k půjčené lodi; vlastní loď na regatu přihlášená není,
okno nemá a její stálé klíče nic nezaloží (`TrasySprava.cs` ř. 125–128).
Riziko je tlak „přepsat“ účast pod vlastní loď kvůli bodům — trasa
i výsledek pod lodí, která nejela. Opravu účasti smí jen rozhodčí, se záznamem.

## Co bych potřeboval vědět

- **Filip:** Má předchozí kapitán po vypršení vidět **svou** trasu? Trasy
  jdou podle klíče (`TrasySprava.cs` ř. 245); odebraný klíč = telefon
  o vlastní záznam přijde, data zůstanou.
- **5-jachting:** Jak dlouho po regatě potřebuje kapitán přístup kvůli
  protestu? Klíč na regatu končí v poledne dalšího dne (`KliceSprava.cs`
  ř. 124–136). Stačí, nebo má vazba kapitána žít déle?
- **5-jachting:** Je v `data/2026-poradi-rozhodci.json` půjčovní loď? Podle
  jména jsem ji nenašel, půjčovnu ale nepoznám.
- **3-ux:** Kdo smí značku nastavit a **sundat**? Sundání vrací trvalé klíče
  i kapitány — navrhuji jen správce ročníku, se záznamem.
- **1-ergonomie:** Bez stálého klíče (bod 3) vydává QR na regatu kapitán
  nebo pořadatel u stolu (`KliceEndpoints.cs` ř. 176). Vejde se to do
  Milošovy rychlosti?

## Čeho se nedotýkám

Jméno značky a texty (4-jazyk), vzhled listiny a seriálu (2-design), kroky
u stolu (1-ergonomie), důvěra půjčovny a posádky (7-psycholog), zvyklosti ČSJ
u charterových lodí (5-jachting). Bodování na loď neotvírám.
