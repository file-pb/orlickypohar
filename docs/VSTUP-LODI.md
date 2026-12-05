# Vstup lodi a kapitána do poháru

Zadání ze 2. 12. 2026. Spojuje dvě Filipovy věty z téhož dne:

> *„Nechci, aby ani jeden z nich byl odkazovaný na Zitadel. Chtěl bych,
> abychom tu agendu měli vyřešenou v rámci našeho webu."*

> *„Jednou přijde ten kapitán, napíše svoje kontaktní údaje, napíše svůj
> přístupový údaj … rozhodčí by ho z druhé strany potvrdil, aby se nám tam
> nemohl zahlásit kde kdo … a jakmile by došlo k potvrzení toho člověka
> v tom poháru, tak už by mohl tu posádku režírovat, zvát lidi, a systém by
> všechno ověřoval přes klíče."*

Cíl tedy: **jeden proces, jednou za loď.** Kapitán se zaregistruje i s lodí
na webu Orlického poháru, rozhodčí nebo pořadatel ho schválí, a od té chvíle
se loď na regaty jen vybírá a posádka chodí přes QR a odkazy.

Upřesnění téhož dne (Filip):

> *„Když vůbec tu loď ani toho kapitána neznáme a on se přihlásí do regaty,
> tak se tím pádem přihlašuje i do toho poháru. Aby to nebyly dva kroky.
> Jakmile je druhá regata … ji můžeme jenom potvrdit, že v té regatě
> zaregistrovaná je. To může dělat pořadatel i rozhodčí … ale rozhodčí má
> vyšší moc."*

---

## Jak to stojí dnes (ověřeno v kódu 2. 12. 2026)

| Co | Kde | V čem to nesedí s cílem |
| --- | --- | --- |
| **Účet** | zakládá a přihlašuje se na `ucty.klihovka.cz` — stránky Zitadelu (v4.16, Login V2) | člověk odchází na cizí web, a to i rozhodčí |
| **Přihláška na regatu** | veřejný formulář bez účtu, `VerejnaPrihlaskaEndpoints.cs:23`; loď se vybere z našeptávače nebo vypíše | přihlásit smí kdokoliv kteroukoliv loď — žádná vazba na kapitána |
| **Celoroční přihláška** (`Prihlaska`, `Serial/Serie.cs:87`) | vzniká mimochodem s první přihláškou na regatu (`PrihlaskySprava.cs:567`) | **nemá stav** — nedá se schválit, odmítnout ani zablokovat |
| **Schvalování** | jen u regaty, na `Ucast.Stav` (požadavek → potvrzená / k doplnění / odmítnutá) | pořadatel schvaluje tutéž loď na každé regatě znovu |
| **Kdo je kapitán** | `Lod.MajitelId` → `Osoba`, a `Osoba.UserId` páruje se účtem — e-mailem, kódem, nebo nárokem (`PLAN.md`, *Jak se z přihlášení stane…*) | tři cesty párování, protože účet a loď vznikají odděleně |
| **Telefon** | klíč k účtu přes QR z profilu (`KlicUctu.cs`), klíč k lodi pro posádku (`KlicLodi.cs`) | **sedí** — zůstává beze změny |

---

## Jak to bude chodit

### 1. První vstup — kapitán, jednou

**Vstoupit jde dvěma dveřmi, za nimi je tentýž formulář.** (Filip,
2. 12.: *„nevzdával bych se možnosti vstupu do poháru"*.)

- **Přímo do poháru**, třeba když Miloš v lednu vyzve kapitány, ať se
  zaregistrují předem. Loď je pak v poháru dřív, než začne první regata,
  a na regatě ji už jen vybereme.
- **Přes regatu**, protože většina lidí poprvé přijde až na regatu a má to
  být jeden krok. Kapitán, kterého neznáme, klikne u regaty **Přihlásit
  loď** a tím je přihlášený na regatu i do poháru zároveň.

Obě cesty vedou na stejný formulář a ke stejnému schválení. Rozdíl je
jen v tom, jestli s celoroční přihláškou vznikne i přihláška na regatu.
Formulář:

- **o sobě:** jméno, příjmení, e-mail, telefon,
- **přístup:** heslo,
- **o lodi:** název, číslo plachty, typ, kategorie.

Odesláním vznikne účet, osoba, loď a celoroční přihláška ve stavu
**čeká na schválení**. Pokud se přišlo přes regatu, vznikne k tomu
i přihláška na ni. Na e-mail přijde odkaz k ověření adresy.

**Ověření e-mailu je podmínka, ne zdvořilost:** bez něj by šel založit účet
na cizí adresu a rozhodčí by schválil podvrh, kterému nic nenasvědčuje.

**Loď, která už v evidenci je** (z minulých ročníků, z importu), se vybere
z nabídky místo vypsání. Přihláška pak znamená *„tahle loď je moje"* a
rozhodčí u ní vidí, komu loď dosud patřila. Tím schválení nahrazuje tři
cesty párování z `PLAN.md` jednou: **rozhodne člověk, který kapitána zná.**

### 2. Schválení — rozhodčí nebo pořadatel

Ve správě ročníku seznam **čekajících lodí**. U každé:

| Úkon | Co se stane |
| --- | --- |
| **Schválit** | celoroční přihláška platí, účet se stane kapitánem té lodi |
| **Vrátit k doplnění** | s důvodem; kapitán opraví a pošle znovu |
| **Odmítnout** | s důvodem; účet zůstane, ale k lodi nic nesmí |
| **Zablokovat** | i dříve schválenou loď; přihlásit na regatu už nejde |

Schvaluje se **loď a kapitán dohromady, jedním úkonem** (Filip potvrdil
2. 12.). Když se přišlo přes regatu, týž úkon schválí i přihlášku na ni.
Loď zaregistrovaná předem přes pohár se na regatě už jen vybere
a potvrdí, jako v bodě 3. Přihlásit se smí kapitán hned po ověření e-mailu a
vidí, jak jeho přihláška stojí; **nic jiného nesmí, dokud není schválený.**

**Schvalovat smí pořadatel i rozhodčí, rozhodčí má vyšší moc.** Prakticky:
co rozhodl rozhodčí, pořadatel nepřepíše; co rozhodl pořadatel, rozhodčí
přepsat smí. Každá změna stavu nese, kdo ji udělal a proč, takže se to dá
hlídat — stejný vzor jako `ZmenaUcasti` u regaty.

### 3. Každá další regata — výběr lodi a potvrzení

Schválený kapitán na stránce regaty klikne **Přihlásit** a vybere svou loď
(má-li jich víc). Pořadatel nebo rozhodčí tu přihlášku **jen potvrdí** —
loď už znají, takže se neprověřuje znovu, potvrzuje se, že na téhle regatě
je. Je to jedno klepnutí v seznamu přihlášek, ne nové schválení. Platí tu
totéž pravidlo vyšší moci rozhodčího. Startovné, nedostavení, vyloučení a
zámek startovky zůstávají, jak jsou.

**Nový ročník:** celoroční přihláška se obnovuje kliknutím, s kategorií
z loňska. Jestli ji má rozhodčí schvalovat znovu, viz *Otevřené*.

### 4. Posádka a telefon — beze změny

Kapitán zve posádku QR kódem a odkazem (`KlicLodi`), sám si páruje telefon
z profilu (`KlicUctu`). Tahle část už je postavená a dělá přesně to, co
Filip popsal.

### 5. Přihlašování — na našem webu, pro všechny

Přihlašovací formulář, zapomenuté heslo i ověření e-mailu jsou stránky
Orlického poháru, s jeho vzhledem. Týká se to i rozhodčích a pořadatelů:
nikdo už na `ucty.klihovka.cz` nechodí.

---

## Technicky

**Zitadel zůstává na pozadí** (Filip: *„na pozadí to Zitadel může
spravovat"*). Hesla, ověřovací odkazy, ochranu proti hádání hesel a
zapomenuté heslo drží dál on — přes rozhraní, ne přes svoje obrazovky.
Vlastní správa hesel by znamenala převzít právě tu část, kterou je
nejsnazší udělat špatně.

**Proč to jde bez přestavby:** naše instance (v4.16) už dnes kreslí
přihlášení samostatnou aplikací *Login V2*, která se Zitadelem mluví přes
rozhraní (`platform/stack/docker-compose.yml`, `LOGINV2_BASEURI`). Náš web
bude dělat totéž pro svou vlastní aplikaci: přihlašovací stránka poháru
převezme roli téhle obrazovky. **Tok tokenů se nemění**, takže API
(`Poskytovatel.cs`) zůstane, jak je, a stávající účty fungují dál.

Ověřeno 2. 12. 2026 ve zdrojích Zitadelu v4.16.0 (značka `v4.16.0`):

1. **Přihlašovací adresu jde přepnout jen pro aplikaci poháru.** Každá OIDC
   aplikace má vlastní `login_version.login_v2.base_uri`
   (`proto/zitadel/app.proto:177`, `:262`). Instance má zapnuté
   `LOGINV2_REQUIRED`, takže každá žádost o přihlášení vzniká ve verzi 2
   (`internal/api/oidc/auth_request.go:60`). Zitadel pak u aplikace s vlastní
   adresou pošle člověka na `{base_uri}/login?authRequest=V2_…`, ostatní dál
   na `ucty.klihovka.cz` (`internal/api/oidc/client_converter.go:54–70`).
   Ostatní projekty platformy se tím nezmění. **Appka je samostatná OIDC
   aplikace** a přepíná se zvlášť. Dokud se nepřepne, přihlašuje se dál
   u Zitadelu.
   **Oprava 5. 12. 2026: u naší instance to neplatí.** S povinným Login V2
   Zitadel adresu aplikace přepíše adresou instance
   (`internal/query/oidc_client.go:88–91`, v4.16.0 i v4.21.0) — uložená
   adresa se neprojevila. Na vlastní stránku proto posílá web sám:
   `/prihlaseni` si autorizační adresu otevře na serveru, vezme z odpovědi
   identifikátor žádosti a pošle člověka na `/prihlaseni/login`
   (`naVlastniStranku` ve `web/lib/prihlaseni-heslem.ts`). Instance ani
   ostatní aplikace se nemění; appka si to udělá stejně, až na ni dojde.
2. **Servisní účet potřebuje roli `IAM_LOGIN_CLIENT`, užší nestačí.**
   Dokončit přihlášení (`CreateCallback`) chce právo `session.link`
   (`internal/command/auth_request.go:99`) a z výchozích rolí ho má jen
   `IAM_LOGIN_CLIENT` (`cmd/defaults.yaml:1858`). Sezení s heslem chce
   `session.write` (`internal/command/session.go:412`). Jde o stejnou roli,
   jakou má dnešní přihlašovací obrazovka (`login-client` v
   `platform/stack/docker-compose.yml:393`).
   **Riziko:** role platí pro celou instanci a obsahuje i `user.write` a
   `user.credential.write`. Unesený token by tedy otevřel každý účet
   platformy, ne jen účty poháru. Je to stejná třída rizika jako u
   `login-client`, jehož token už na stroji leží. Z toho plyne:
   - token jen jako docker secret, nikdy jako proměnná prostředí;
   - token jen na straně serveru webu, nikdy v prohlížeči;
   - vlastní účet (`pohar-prihlaseni`), ne sdílený `login-client`, aby šel
     zneplatnit zvlášť.

   Užší vlastní roli by šlo nadefinovat v `InternalAuthZ`, jenže by to
   znamenalo přepsat celý seznam výchozích rolí v konfiguraci platformy.
   Za to to nestojí.
3. **Založení účtu:** v konzoli Zitadelu jako správce instance (Filip). Jde
   to i přes rozhraní tokenem `login-client`, protože má `user.write` i
   `iam.member.write`. To by ale znamenalo sáhnout na produkční tajemství
   platformy, takže jen s Filipovým výslovným souhlasem.
4. **Ověřovací e-mail:** zda má instance nastavené SMTP, je uložené v její
   databázi a z repozitáře to vyčíst nejde. Pro web to není podmínka:
   `SendEmailCode` umí kód vrátit volajícímu (`return_code`) a ten ho pošle
   sám. Platforma má funkční SMTP přes Gmail (`platform/.env.example:37`).

### Co přibude v modelu

- **stav celoroční přihlášky** (čeká / schválená / k doplnění / odmítnutá /
  zablokovaná), s kým a proč — stejný vzor jako `ZmenaUcasti`;
- vazba schválené přihlášky na **účet kapitána** (přes `Lod.Majitel` →
  `Osoba.UserId`, které už existuje);
- přihláška na regatu od schváleného kapitána vzniká jako **požadavek
  k potvrzení**, které je jedno klepnutí — od neznámé lodi se liší tím, že
  k ní nepatří schvalování kapitána;
- **vyšší moc rozhodčího:** změna stavu zapsaná rozhodčím se pořadateli
  nenabídne k přepsání a API ji od pořadatele odmítne.

---

## Tři cesty dovnitř a kde dnes drhnou

Prověrka ze 2. 12. 2026 podle Filipova popisu téhož dne. Měřítko: každá cesta
má být pro kapitána co nejkratší a Miloš má všechno vidět na jednom místě,
bez bloudění.

### Cesta A — výzva v lednu, kapitán se registruje sám

Miloš pošle na Facebook nebo WhatsApp odkaz *„registrujte se na novou
sezónu"*.

**Jak by to mělo jít:**

1. Odkaz vede na **přihlášku do ročníku**, ne na regatu. Na první obrazovce
   stojí dvě volby: *Moje loď už v poháru jela* a *Jsem tu poprvé*.
2. **Známá loď:** kapitán se přihlásí a uvidí svou loď s údaji, které o ní
   víme. Zkontroluje je, potvrdí kategorii a zaškrtne *přihlásit do ročníku
   2027*. Hotovo, víc nic.
3. **Nový kapitán a nová loď:** jeden formulář (sebe, heslo, loď). Než se
   odešle, systém zkontroluje, jestli loď nebo e-mail už neznáme, a když
   ano, nabídne *tohle je moje loď* nebo *přihlas se*.
4. **Závěr pro oba:** *„Čekáš na schválení."* Hned pod tím odkaz ke stažení
   appky a QR, kterým se do ní přihlásí. Dokud není schválený, appka mu
   ukáže stav přihlášky. Po schválení se mu odemkne loď.

**Co dnes chybí:**

| Mezera | Doklad |
| --- | --- |
| **Přihláška do ročníku neexistuje.** Veřejný formulář je jen u konkrétní regaty | `web/app/serie/[slug]/zavody/[zavod]/prihlaska/page.tsx` |
| **E-mail ve formuláři není povinný** a účet se nezakládá, takže se kapitánovi nedá ozvat a nikdo neví, kdo přihlášku poslal | totéž, pole `email` bez `required` |
| **Loď se páruje jen podle přesného jména.** Z „Far Star 3" a „FAR STAR III" vzniknou dvě lodě, a dvě různé lodě se stejným jménem splynou v jednu | `PrihlaskySprava.cs:536`, `l.Nazev == nazev` |
| **Na konci není appka ani QR.** Stránka jen řekne, že se loď objeví, až ji pořadatel zapíše. Stránka `/appka` i QR v *Moje lodě* přitom existují, jen na ně nic nevede | `prihlaska/page.tsx`, stav `prijato` |

### Cesta B — prezence v klubovně

Miloš nebo pořadatel u stolu v klubovně, ještě před rozpravou.

**Jak by to mělo jít:** na telefonu nebo tabletu **jeden seznam lodí
ročníku** s vyhledáváním podle jména a plachty nahoře. Lodě jsou rozdělené
podle toho, co s nimi zbývá udělat:

1. **přihlášené předem na tuhle regatu** (cesta C): jedno klepnutí
   *Potvrdit*, podají si ruku a jde se dál,
2. **schválené v ročníku, ale na regatu nepřihlášené:** jedno klepnutí
   *Přihlásit a potvrdit*,
3. **nová loď:** celé zprovoznění projde u stolu, viz *Nová loď u stolu*.

#### Nová loď u stolu

Filip, 2. 12.: *„Přijde člověk, který řekne: slyšel jsem, že se jedou
závody, chtěl bych jet taky. … V té klubovně bude spousta času ověřit, jestli
si stáhl aplikaci a jestli mu trackuje."* Takže se nic neodkládá na doma.
Pořadatel nového kapitána provede celým zprovozněním a na konci vidí na
vlastní obrazovce, že poloha chodí.

Vede to jeden průvodce na telefonu nebo tabletu pořadatele, pět kroků.
Každý krok se odškrtne sám, jakmile je hotový:

| Krok | Kdo dělá co | Proč takhle |
| --- | --- | --- |
| **1. Loď** | pořadatel zapíše název, plachtu, typ a kategorii. Systém hned řekne, jestli podobnou loď neznáme | ať nevznikne druhá FAR STAR |
| **2. Kapitán** | pořadatel zapíše jméno, e-mail a telefon | e-mail je klíč k účtu a cesta k zapomenutému heslu |
| **3. Heslo** | pořadatelova obrazovka ukáže QR, kapitán ho načte svým telefonem a **heslo si napíše sám** na stránce poháru s předvyplněným e-mailem | heslo nemá znát nikdo jiný, ani Miloš. *„Zapamatuj si heslo"* nadiktované přes stůl by byl první únik |
| **4. Appka** | na téže stránce v kapitánově telefonu je odkaz do obchodu a pak tlačítko **Otevřít v aplikaci**, které appku rovnou spáruje (appka má vlastní adresu `orlickypohar://`, `app/app.json`) | kapitán nemusí skenovat vlastní obrazovku ani nic opisovat |
| **5. Poloha chodí** | na obrazovce pořadatele se rozsvítí *telefon spárován*, *poloha přišla před 5 s* | tohle je to *„pípnutí"*. Odchází se od stolu s ověřeným trackerem, ne s nadějí |

Na konci je loď **schválená v poháru, přihlášená a potvrzená na tuhle
regatu**, protože ji zapsal pořadatel nebo rozhodčí, a to je schválení
samo. E-mail se ověří odkazem později. Člověka u stolu viděl pořadatel na
vlastní oči, takže ověření e-mailu tu hlídá jen zapomenuté heslo, nikoliv
pravost.

Když něco nejde (kapitán nemá data, iPhone bez appky v obchodě), průvodce
dovolí krok přeskočit a loď je přesto zapsaná. Přeskočený krok zůstane
u lodi vidět jako *nedokončeno* a kapitán ho dokončí sám z *Moje lodě*.

Co z toho už existuje: stav telefonů na palubě i *naposled se ozval*
(`web/app/moje-lode/page.tsx`), QR kreslené na serveru a odkaz na připojení
(`web/lib/pripojeni.ts`). Nový je průvodce, který to spojí, a ostatní kroky
podle zbytku tohoto zadání.

**Co dnes chybí:**

| Mezera | Doklad |
| --- | --- |
| **Rozhodčí před rozpravou do startovky nesmí.** To je v přímém rozporu s tím, že jeho potvrzení má největší váhu | `Prihlasky.cs:79`, `(false, Kdo.Rozhodci) => ListinuVedePoradatel` |
| Seznam regaty umí potvrdit loď jedním klepnutím, ale **schválené lodi ročníku nabízí jen ve výběru** pod tabulkou, ne jako řádky k odškrtnutí | `sprava/[serie]/prihlasky/[zavod]/page.tsx`, sekce *Přihlásit loď* |
| Neukáže, **kdo přihlášku potvrdil** (pořadatel, nebo rozhodčí), takže silnější potvrzení rozhodčího není vidět | tamtéž, řádek přihlášky |

### Cesta C — kapitán se přihlásí z domu, Miloš potvrdí z domu

Regata je v sobotu a kapitán už v pátek ví, že pojede.

**Jak by to mělo jít:** schválený kapitán má v *Moje lodě* u nejbližší regaty
tlačítko **Přihlásit** a to stačí. Miloš doma uvidí na úvodní stránce správy
*„3 nové přihlášky na Jarní vítr"* a potvrdí je. V klubovně je pak loď
v cestě B na prvním místě, už potvrzená.

**Co dnes chybí:**

| Mezera | Doklad |
| --- | --- |
| **Moje lodě neumí přihlásit loď na regatu ani obnovit do ročníku.** Umí jen posádku, klíče a žádosti o připojení | `web/app/moje-lode/akce.ts` (šest akcí, žádná přihláška) |
| **Úvodní stránka správy nové přihlášky neukazuje.** Veřejný formulář slibuje *„pořadatel ji uvidí"*, a nic mu ji neukáže. Revize webu na to upozornila a stav na mainu je pořád stejný | `revize-webu/ZAVER.md:317`, `sprava/[serie]/page.tsx` |

### Přehled pro Miloše a mazání

**Jak by to mělo jít:** jedno místo *Přihlášky ročníku* se dvěma frontami,
*čeká na schválení do poháru* a *čeká na potvrzení na nejbližší regatu*,
a obě s počtem i na úvodní stránce správy. U lodi dvě různé věci:

- **Deaktivovat:** loď není vidět, nedá se přihlásit na regatu a
  **nezapočítává se do oficiálního pořadí**. Data i výsledky zůstanou,
  ve správě se dá najít a aktivovat zpátky, i s výsledky. Jde to i u lodi
  s výsledky (Filip, 2. 12.). Věta následku musí říct, že se tím ostatním
  lodím **přepočítá pořadí**, a aktivací zpátky zase.
- **Vyndat z poháru:** loď z ročníku odejde úplně. Jen loď **bez
  výsledků**. U lodi s výsledky je jediná cesta deaktivace.

Obojí s **potvrzením, které řekne následek**. Revize webu to už rozhodla
(`ZAVER.md`, *Druhé klepnutí*): druhé klepnutí je rozbalovač s větou o tom,
co se stane, a tlačítko nese předmět (*„Opravdu vyndat FAR STAR III
z poháru 2027"*). V administraci bez javascriptu to dělá totéž co modální
okno. *Vyndat z poháru* je v tom seznamu jmenovitě.

**Co dnes chybí:**

| Mezera | Doklad |
| --- | --- |
| **Smazat přihlášku jde jedním klepnutím**, bez potvrzení | `sprava/[serie]/prihlasky/[zavod]/page.tsx:688–697` |
| **Deaktivovat ani vyndat z poháru neexistuje.** Lodě ročníku umí jen kapitána, role a kategorii | `web/app/sprava/[serie]/lode/akce.ts` |
| Přehled čekajících je **jen po regatách**, za celý ročník nikde, protože celoroční přihláška nemá stav (viz výš) | `Serial/Serie.cs:87` |

---

## Otevřené — rozhodne Filip

**Rozhodnuto 2. 12. z prověrky tří cest:**

A. **Rozhodčí smí do listiny vždycky**, i před rozpravou, a pořadatel
   nepřepíše, co rozhodčí rozhodl. Mění pravidlo ze 7. 11.
   (`Prihlasky.cs:79`).
B. **Loď s výsledky se deaktivuje, nemaže.** Je to vratné i s výsledky,
   deaktivovaná loď se nepočítá do oficiálního pořadí. Vyndat z poháru jde
   jen loď bez výsledků.
C. **Nová loď v klubovně se zprovozní celá u stolu**, včetně appky
   a ověření, že poloha chodí. Moje doporučení odložit účet na doma Filip
   odmítl. Řešení je průvodce *Nová loď u stolu* výš.

**Rozhodnuto 5. 12. 2026** (dřív *Pořád otevřené*):

1. **Host na jednu regatu** zapisuje pořadatel ve správě, jako dosud.
   **Veřejný formulář bez účtu zmizel** — z webu i z API
   (`VerejnaPrihlaskaEndpoints` je pryč). Na regatu se loď přihlašuje
   z účtu kapitána (`PrihlaskaKapitana.cs`).
2. **Nový ročník: bez schválení se do něj nedostane žádná loď.** Moje
   doporučení pustit loňské samy Filip odmítl: *„defaultně je přijmout do
   nového ročníku bez schválení nechci"*. Kapitán loď z minulých let
   přihlásí na stránce registrace jedním klepnutím s loňskou kategorií
   (`ObnovaPrihlasky.cs`) a přihláška čeká na rozhodčího.
3. **Kategorie:** kapitán navrhne, rozhodčí při schválení **potvrdí, nebo
   změní** — výběr kategorie stojí přímo u *Schválit* v přihláškách
   ročníku (`ZmenaPrihlaskyVstup.Kategorie`). Schválenou loď dál přeřazuje
   správce v Lodích a kapitánech.

## Mimo rozsah

- přihlášení přes Google nebo Facebook (`PLAN.md` ho zmiňuje jako možnost),
- více kapitánů jedné lodi,
- placení startovného přes web.

## Pořadí prací

**Nejdřív to, co nečeká na nový účet — hotovo 2. 12. 2026:**

- potvrzení s větou následku u *Smazat přihlášku* (`a3290eba`),
- odkaz na appku na konci veřejné přihlášky (`a3290eba`),
- rozhodčí v listině i před rozpravou a pořadatel nepřepíše jeho
  rozhodnutí (bod A, `f523c193`),
- počet nových přihlášek na úvodní stránce správy,
- *„nemyslíš tuhle loď?"* ve veřejné přihlášce i při zakládání nové lodi
  ve správě: jméno bez ohledu na velikost písmen, diakritiku a římskou
  číslovku, a číslo plachty (`web/lib/podobne-lode.ts`).

**Co z toho ještě nejde vidět:** u přihlášky se zatím neukazuje, *kdo* ji
potvrdil (pořadatel, nebo rozhodčí). Příznak se od teď ukládá, ale do
obrazovky ho dostane až rozšíření kontraktu API, a to se dělá až po
nasazení.

Potom účty a schvalování:

1. Ověřit dva technické předpoklady výš (přepnutí přihlášení pro jednu
   aplikaci, servisní účet).
2. API: stav celoroční přihlášky, schvalování, přihláška schváleného
   kapitána na regatu. **Hotovo 3. 12. 2026; přihláška schváleného
   kapitána na regatu z jeho účtu přibyla 5. 12. 2026** (viz krok 4):
   - `Prihlaska.Stav`, tedy schválená, čeká, k doplnění, odmítnutá nebo
     deaktivovaná, s historií `ZmenyPrihlasek`. Pravidla jsou
     v `Features/Serial/PrihlaskyRocniku.cs`.
   - `/sprava/serie/{serie}/prihlasky` vrací přehled s frontami. Přes
     `PUT …/{id}/stav` se loď přepíná, přes `DELETE …/{id}` se vyndává
     z poháru, to jen bez výsledků a trestů. Smí rozhodčí ročníku
     a pořadatel celého ročníku. Co rozhodl rozhodčí, pořadatel nepřepíše.
   - Loď z veřejného formuláře vzniká jako *čeká*. Zapsání nebo potvrzení
     na regatě ji schválí i do poháru. Odmítnutí lodi, která v poháru
     nikdy nebyla, ji odmítne i z poháru.
   - Deaktivovaná loď vypadne z pořadí ročníku, z výsledků regaty
     i z veřejného seznamu lodí a na regatu ji přihlásit nejde.
   - Existující přihlášky zůstávají schválené (výchozí hodnota 0).
3. Web: registrace s lodí, ověření e-mailu, seznam čekajících ve správě.
   **Seznam ve správě hotový 4. 12. 2026**, registrace a e-mail čekají
   na účty:
   - `/sprava/{ročník}/prihlasky` (tab *Přihlášky ročníku*) dělí lodě
     na čekající, vrácené k doplnění, v poháru, deaktivované
     a odmítnuté. Úkony bere ze `moznosti` od serveru, takže pořadatel
     nedostane krok proti rozhodčímu.
   - Odmítnutí, deaktivace a vyndání jsou za druhým klepnutím
     (`druhe-klepnuti.tsx`) s větou následku. Vrácení a odmítnutí
     chtějí důvod.
   - *Co teď* ukazuje úkol *Schválit lodě do poháru* s počtem.
     Druhá fronta ze zadání, *potvrzení na nejbližší regatu*, tam už
     stojí po regatách (*Vyřídit přihlášky — …*). Na nové obrazovce
     je místo ní fronta *k doplnění*, protože ta čeká na kapitána.
4. Web: vlastní přihlašovací stránka a zapomenuté heslo; přepnutí aplikace
   poháru v Zitadelu.
   **Přihlašovací stránka hotová 4. 12. 2026, zatím nezapojená:**
   - `/prihlaseni/login?authRequest=V2_…` (`web/lib/prihlaseni-heslem.ts`):
     jméno nebo e-mail a heslo přes rozhraní sezení, pak `CreateCallback`.
     Neznámé jméno i špatné heslo hlásí stejně.
   - Druhý faktor se tu nedělá: kdo ho má, nebo kdo ho instance vyžaduje,
     dokončí totéž přihlášení na `ucty.klihovka.cz`. Heslo odchází až po
     téhle kontrole. Tam vede i odkaz na zapomenuté heslo a přístupový klíč.
   - Servisní účet `pohar-prihlaseni` (role `IAM_LOGIN_CLIENT`, token do
     4. 12. 2027) je založený; token čte web ze souboru
     `/run/secrets/Identita__LoginToken`. Bez něj stránka posílá na
     `ucty.klihovka.cz`.
   - **Ověřeno 5. 12. 2026 na produkci skutečným účtem** (Filip): přihlášení
     na pohárové stránce dokončené, web přihlášený. Cestou se ukázaly dvě
     pasti Next, obě opravené a popsané v kódu: přednačtení odkazu zakládalo
     pokus navíc (`/prihlaseni` na hlavičku `RSC` vrací 204) a serverová
     akce nenechala prohlížeč uložit cookie (formulář jde obyčejným POSTem
     na `/prihlaseni/login/odeslat`). Rozdělaný pokus platí 30 minut.
   - Zapojeno 5. 12. 2026: token na serveru (vlastník UID 1001, uživatel
     `web`), secret u obou replik webu, a `/prihlaseni` posílá na vlastní
     stránku. Vlastní adresa u aplikace v Zitadelu je uložená, ale nic
     nedělá (viz oprava v bodě 1). Vlastní zapomenuté heslo přijde potom.
   - Co se tím ztrácí: kdo je přihlášený na `ucty.klihovka.cz` (třeba
     v konzoli), musí na webu zadat heslo znovu — vlastní stránka cookie
     poskytovatele nevidí.
   **Registrace s lodí rozestavěná 5. 12. 2026:**
   - `/serie/{ročník}/registrace`: jeden formulář o sobě, přístup (e-mail
     a heslo) a o lodi. Nepřihlášenému web založí účet u Zitadelu
     (`zalozUcet`), hned ho týmž heslem přihlásí a loď mezitím drží
     v cookie; po návratu ji `…/registrace/dokonceni` pošle do API.
     Přihlášený vyplní jen sebe a loď. Konec: „Čekáš na schválení“
     a odkaz na appku.
   - API `POST /ja/serie/{serie}/prihlaska` (`RegistraceLodi.cs`): jen
     nová loď, osoba účtu se nehledá podle jména, vazba Majitel s původem
     Registrace, přihláška čeká na schválení.
   - Párování účtu s loděmi podle e-mailu teď jen s ověřeným e-mailem
     (`/ja`); bez toho by registrace na cizí adresu otevřela cizí lodě.
   - Potvrzení e-mailu: odkaz z e-mailu vede na `/registrace/overeni`,
     potvrzuje se až klepnutím.
   - **Zitadel nemá nastavené SMTP** (5. 12. 2026, `admin/v1/smtp` prázdné):
     ověřovací e-mail ani obnova hesla na `ucty.klihovka.cz` zatím nic
     neposílají. Nastaví Filip (Default settings → SMTP Provider).
   - Ověřeno lokálně proti mocku: registrace přihlášeného, odmítnutí známé
     lodi, chybějící kategorie, dotyk-webu. **Neověřeno:** založení účtu,
     protože to znamená účet v produkčním Zitadelu.
   - **Doplněno 5. 12. 2026:**
     - odkaz na registraci z kalendáře a z Lodí ročníku, dokud ročník
       neskončil (`7174372a`);
     - ve správě přihlášek u lodi z registrace účet majitele a jestli má
       potvrzený e-mail; API si `email_verified` ukládá při každém
       přihlášení (`cce07246`);
     - „nemyslíš tuhle loď?“ před založením účtu: podobné jméno, číslo
       plachty i přesná shoda; dál jen s potvrzením „moje loď je jiná“
       (`53c18626`);
     - **převzetí známé lodi** (`PrevzetiLodi.cs`): u podobné lodi tlačítko
       *Je moje, požádat o převzetí*. Vznikne nárok s příznakem `Prevzeti`
       a, když loď v ročníku ještě není, přihláška, která čeká. Rozhoduje
       rozhodčí nebo pořadatel celého ročníku v přihláškách ročníku
       (*Předat loď žadateli* / *Zamítnout*); přijetí změní majitele lodi
       na osobu žadatele a dá mu vazbu Majitel. Loď, jejíž majitel už účet
       má, se takhle nepřebírá — připojí žadatele sám. Kapitánova fronta
       nároků převzetí nevidí.
     - **přihláška schváleného kapitána na regatu** (`PrihlaskaKapitana.cs`):
       na stránce přihlášky na regatu vidí přihlášený své lodě (majitel nebo
       kapitán). Schválenou loď přihlásí posádkou, poznámkou a souhlasem;
       u ostatních stojí důvod (čeká na schválení, už přihlášená, po
       rozpravě). Vzniká týž požadavek jako z veřejného formuláře, se zapsaným
       účtem v historii; správa regaty ho označí *z účtu kapitána, stačí
       zapsat*. Čekající požadavek se druhým odesláním nepřepisuje.
   - Pozor: opakovaný import ročníku přepíše majitele lodi podle souboru
     (`ImportHandler`, `l.Majitel = majitel`), tedy i po převzetí
     a registraci.
5. Odstranit veřejný formulář bez účtu (podle rozhodnutí 1). **Hotovo
   5. 12. 2026.** Mazání požadavku ve správě už nemaže schválenou
   přihlášku do ročníku ani loď navázanou na účet — dřív by se smazáním
   požadavku od kapitána ztratila celoroční přihláška, u nové lodi i loď.
