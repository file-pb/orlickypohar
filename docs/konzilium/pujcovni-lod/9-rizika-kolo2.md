# 9-rizika — kolo 2

## Kde ustupuju

**A — ustupuji 7-psychologovi: varianta (b), žádný kapitán.** V kole 1 jsem
navrhl kapitána na regatu jako vazbu s koncem. Moje vlastní podmínka k tomu
byla převést nejméně 15 ručně opsaných kontrol „majitel nebo kapitán“ na
jeden predikát platnosti. Právě to je slabé místo (a): stačí jedno
zapomenuté místo, například `ObnovaPrihlasky.cs` ř. 54 nebo
`OpravaPrihlasky.cs` ř. 89, a vypršelý kapitán tam smí dál. Navenek přitom
nic neselže. U (b) nic nevzniká, není co nechat vypršet.

K otázce sporu A jsem prošel kód. Role kapitána je potřeba jen pro
přihlášku z účtu (`PrihlaskySprava.cs` ř. 486–489), push o odmítnutí
(ř. 401–403), kód do stálé posádky (`KodySprava.cs` ř. 218–221) a správu
klíčů (`KliceSprava.cs` ř. 196–220). Den regaty, start a svolání jdou podle klíče (`GET /lod/dnes`,
`posadka-na-regatu/ZAVER.md` bod 2). Mimo vydávání klíčů posádce tedy
posádka na regatě z role nic nepotřebuje. Přihlášku za ni udělá pořadatel
u prezence. Ukáže-li 5-jachting úkon bez role nemožný, beru (a) s predikátem.

**Podmínka ústupu.** Právo kormidelníka vydávat QR musí obejít pravidlo
`KliceSprava.cs` ř. 186–193 („držitel klíče bez účtu vydávat nesmí: klíč by
uměl vyrobit klíč…“). To pravidlo má dobrý důvod a nejde ho jen vypnout.
U půjčovní lodi je bezpečné tehdy, když platí všechny čtyři meze:
1. vydávat smí **jen klíč, který vydal pořadatel nebo rozhodčí od stolu**
   (`qr-na-regatu`, `KliceEndpoints.cs` ř. 176), tedy první koleno. Klíč,
   který vydal kormidelník, už dál vydávat nesmí;
2. vydá se **jen klíč na tutéž regatu** a `PlatiDo` se zdědí;
3. platí **strop počtu klíčů** na jednu účast. Jako výchozí hodnotu navrhuji
   počet osob na palubě (`Ucast.PocetOsob`);
4. všechno kontroluje **server**, stejně jako dnešní regatový klíč
   (`KliceSprava.cs` ř. 455).

Za řetězcem pak stojí účet pořadatele (`VydalUcetId`) a končí v poledne
po regatě.

**F — ustupuji z „před značkou“ na „zvlášť“.** Když u půjčovní lodi
nevzniká ani vazba, ani účet od stolu, slitý kormidelník už nedá nikomu
právo k půjčovní lodi. Slévání (`PrihlaskySprava.cs` ř. 539–541, 726) ale
zůstává chybou samo o sobě (*Nové*, bod 4) — samostatný úkol, ne podmínka.

## Kde držím

**E — značku nastaví a sundá správce ročníku, ne pořadatel u stolu.**
- **Proč** — Nastavení značky v jedné transakci odebere klíče, pozvánky
  a vazby (shoda 1). Odebraný klíč „zaniká a nedá se oživit“ (`KlicLodi.cs`
  ř. 127). Scénář: pořadatel ve frontě omylem označí soukromou loď. Celá
  její stálá posádka uprostřed sezóny přijde o telefony a musí se párovat
  znovu. Tohle je nevratný zásah do cizí lodi a nepatří k pověření na jednu
  regatu.
- **Co u první regaty bez značky** — Pořadatel u stolu dá **QR na regatu**,
  které už existuje (`qr-na-regatu`), místo *Kapitána u stolu*. Nic trvalého
  tím nevznikne, takže chybějící značka nic nezamkne. Řádka od 1-ergonomie
  („Kapitán jen na dnešek“) je v pořádku, **pokud vede právě sem** a ne
  k zakládání účtu. Pořadatel smí správci nanejvýš poslat podnět.
- **Když se rozhodne proti mně** (značku smí i pořadatel), pak ať pořadatel
  smí jen **nastavit** a odebrání klíčů ať čeká, dokud ho nepotvrdí správce.
  Úklid nesmí proběhnout jedním klepnutím u stolu.
- **Oprava kola 1:** sundání značky zaniklé klíče **nevrátí**, jen je znovu
  půjde vydat. I sundání tedy správce, se záznamem.

**C — nikdy jedno jméno osoby u řádku seriálu.** Loď a půjčovna (2, 5),
nebo všichni kormidelníci po zastávkách s „jeli:“ (7, 4): obojí je z pohledu
rizik v pořádku. Veto mám jen na jedno jméno, protože by neslo body pěti
posádek. Mezi dvěma přijatelnými variantami ať rozhodne měření 2-design.

## Kde jsme se shodli

- Shody 1–7 moderátora beru všechny; ke shodě 1 doplnění v *Nové*, bod 1.
- Bod 2 původního návrhu v kódu neexistuje (1, 3, 7, 9). Rozhodnuto.

## Nové, co vylezlo z cizích posudků

1. **Úklid při nastavení značky musí vzít i vazby a kódy, nejen klíče.**
   Shoda 1 jmenuje stálé klíče a pozvánky. Trvalý přístup ale drží
   i vazby `Kapitan`/`Posadka` (dnešní trvalí kapitáni od stolu, na které se
   ptá 1-ergonomie), připojovací kódy a zamluvení (`KodySprava.cs`)
   a čekající nároky (`NarokNaLod.cs` ř. 167 zakládá `Posadka`). Každé
   odebrání vazby musí zapsat `ZmenaRoleKLodi` s `Nova = null`. Jinak ji
   párování při dalším přihlášení vrátí (`Parovani.cs` ř. 128).
2. **Ochrana patří k zápisu, ne ke čtení.** U varianty (b) se dá hlídat
   na jednom místě: vazba `Kapitan` nebo `Posadka` k půjčovní lodi nesmí
   vzniknout. Dnes vzniká sedmi cestami: `KapitanUStolu.cs` ř. 91,
   `Kapitanstvi.cs` ř. 302–320 (správce), `NarokNaLod.cs` ř. 167, zamluvení
   v `KodySprava.cs`, `Parovani.cs` ř. 136, `RegistraceLodi.cs` ř. 137
   a `PrevzetiLodi.cs` ř. 277 a 348. Sedm míst zápisu se uhlídá líp než patnáct míst čtení. Navrhuji jako
   pojistku databázový trigger z migrace (AGENTS.md pravidlo 4), který
   takový zápis odmítne, a k němu integrační test, který zkusí každou
   z cest.
3. **Převzetí a registrace jsou díra pro nájemce** (k otázce 5-jachting →
   3-ux). Nájemce může půjčovní loď zaregistrovat jako svou
   (`RegistraceLodi.cs` ř. 137, `Majitel`), nebo požádat o převzetí. Pokud to
   rozhodčí schválí, převzetí zruší vazby i klíče půjčovny
   (`PrevzetiLodi.cs` ř. 321–339) a zapíše nájemce jako majitele. U lodi se
   značkou proto převzetí odmítnout větou „Půjčovní loď; o majiteli
   rozhoduje správce ročníku“.
4. **Slitý kormidelník je chyba i mimo půjčovnu** (k F). Slitá `Osoba` nese
   kontakty obou lidí. Kormidelník je navíc v párování zdrojem kapitánství
   **u ostatních lodí** (`Parovani.cs` ř. 81–88). Druhý Jan Novák tak může
   dostat kapitána soukromé lodi prvního. Vypnutí párování u půjčovní lodi
   tohle neřeší.
5. **Pravidlo 2b „pravdu má kapitán“ potřebuje u (b) náhradu.** Kapitánův
   telefon se dnes pozná podle `DrzitelUcetId` a vazby (`ZavodnikSprava.cs`
   ř. 250–252). U půjčovní lodi vazba není. Klíč prvního kolena od stolu
   proto ponese aditivní příznak „klíč kormidelníka“ a 2b ho bude brát jako
   kapitánův. Bez toho by u půjčovní lodi rozhodovala jen shoda telefonů.
6. **Půjčovna s účtem jen pro čtení má hotovou roli** (k D, podmíněně).
   `RoleKLodi.Fanousek` znamená „Jen sleduje. Žádné právo zapisovat.“
   (`VazbaKLodi.cs` ř. 17–18). Když půjčovna účet mít bude, párování jí
   u lodi se značkou dá `Fanousek`, ne `Majitel` (`Parovani.cs` ř. 89).
   (Majitel smí všechno co kapitán.) Bez účtu: `Osoba` s názvem firmy.

## Podmínka

1. **Na lodi se značkou nevznikne trvalý přístup žádnou cestou.** Server
   nevydá stálý klíč a nevznikne vazba `Kapitan` ani `Posadka`. Hlídá to
   trigger plus test sabotáží na každou ze sedmi cest. Nastavení značky
   v téže transakci uklidí, co už existuje (*Nové*, bod 1).
2. **Právo kormidelníka vydávat QR má všechny čtyři meze** z ústupu A:
   první koleno, tatáž regata, strop počtu a kontrola na serveru.
