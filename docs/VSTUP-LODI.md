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

Co se musí ověřit, než se napíše první řádek:

1. že jde přihlašovací adresu přepnout **jen pro aplikaci poháru**, ne pro
   celou instanci — ostatní projekty platformy mají zůstat, jak jsou;
2. jaký servisní účet a s jakými právy web potřebuje k zakládání uživatelů
   a ověřování hesla. **Založit ho jde jen z konzole Zitadelu** — tedy
   tvým přístupem, nebo administrátorským tokenem platformy, pokud na to
   stačí.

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

## Otevřené — rozhodne Filip

1. **Host na jednu regatu.** Loď, která přijede jednou a do poháru nechce.
   Doporučuju: zapíše ji pořadatel ve správě, jako dnes
   (`PrihlaskyEndpoints.cs`, *„Přihlásí loď na regatu — z ročníku, nebo
   novou"*), a **veřejný formulář bez účtu zmizí** — jinak zůstane zadní
   dvířka, kterými se zahlásí kdokoliv.
2. **Nový ročník:** schvalovat lodi znovu, nebo loňské pustit samy?
   Doporučuju pustit samy a nechat rozhodčímu jen blokování — kapitána, se
   kterým loni souhlasil, letos zná taky.
3. **Kategorie:** smí ji kapitán zvolit sám, nebo ji určuje rozhodčí při
   schválení? Doporučuju: kapitán navrhne, rozhodčí potvrdí — přeřazení
   už existuje (`KategorieLodi.cs`).

## Mimo rozsah

- přihlášení přes Google nebo Facebook (`PLAN.md` ho zmiňuje jako možnost),
- více kapitánů jedné lodi,
- placení startovného přes web.

## Pořadí prací

1. Ověřit dva technické předpoklady výš (přepnutí přihlášení pro jednu
   aplikaci, servisní účet).
2. API: stav celoroční přihlášky, schvalování, přihláška schváleného
   kapitána na regatu.
3. Web: registrace s lodí, ověření e-mailu, seznam čekajících ve správě.
4. Web: vlastní přihlašovací stránka a zapomenuté heslo; přepnutí aplikace
   poháru v Zitadelu.
5. Odstranit veřejný formulář bez účtu (podle rozhodnutí 1).
