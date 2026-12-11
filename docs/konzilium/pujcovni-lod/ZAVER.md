# Závěr konzilia nad půjčovní lodí (11. 12. 2026)

Sedm oborů (ergonomie, design, UX, jazyk, jachting a ČSJ, psycholog,
rizika), tři kola, přes dva tisíce řádků posudků. Tohle je, co z toho platí.
Všechna tři hlasování kola 3 skončila **7 : 0**; kde rozhodl moderátor, je
to u bodu napsané.

**Podklady:** `ZADANI.md`, posudky `<obor>-kolo{1,2,3}.md`, `KOLO2.md`,
`KOLO3.md`.

**Čím to začalo** (Filip): *„posádka si na regatu půjčí loď z půjčovny…
ta loď jede za rok třeba 5 regat a pokaždé s jiným kapitánem a posádkou.“*
Četnost: *„asi tak 5–7 lodí, co se různě v poháru vyskytuje.“* Pevné
zadání: **body v seriálu jdou na loď** — *„loď nemůže za to, že ji jede
pokaždé někdo jiný.“*

**Hlavní zjištění kola 1** (všech sedm, nezávisle): návrh moderátora,
že kapitán od stolu „po regatě sám vyprší“, v kódu nemá oporu.
`Kapitán u stolu` zakládá `VazbaKLodi` bez konce (`KapitanUStolu.cs`
ř. 91–101), takže druhá posádka půjčovní lodi u stolu narazí na „Loď už
kapitána má“, a předchozí kapitán dál přihlašuje loď, vydává stálé klíče
a vidí cizí posádku (9-rizika, kolo 1 bod 1).

## Filipovo rozhodnutí po konziliu (11. 12. 2026) — má přednost před body níž

Filip: *„Ten, kdo si loď půjčí jako první, ji přihlásí do poháru/regaty,
jako by to byl nový kapitán. Jenom při tom vybere volbu půjčovna/majitel,
to je celé.“* A dál: *„když s tou lodí přijde někdo na jinou regatu, tak ho
to vezme jako dalšího dočasného kapitána. V poháru zůstane jen ta loďka.
Maximálně můžeme u ní držet jako majitele tu půjčovnu, ale to není
nutně.“* Loď od kamaráda zůstává, jak je (dočasný kapitán pod
rozbalovačem).

Co se tím mění:

- **Bod 4 — značku nenastavuje jen správce.** Nastaví ji **ten, kdo loď
  přihlašuje do poháru poprvé**, volbou *moje loď / z půjčovny* ve
  formuláři přihlášky. Obava rizik (značka smaže stálé klíče cizí lodi)
  u nové lodi neplatí — žádné klíče nemá. **Loď, která už v poháru je jako
  soukromá, přepne na půjčovní dál jen správce**, se záznamem a úklidem.
- **Bod 6 — každá další posádka** přihlásí loď na regatu výběrem ze
  seznamu půjčovních lodí a je **dočasný kapitán té regaty**: v systému
  klíč kormidelníka z bodu 2, po regatě nic nezůstane. Na obrazovce to
  vypadá jako přihláška kapitána, pod tím trvalá vazba nevzniká (bod 1 a 5
  platí beze změny).
- **Bod 8 — půjčovna je trvale majitel** (Filip, doplněno týž den: *„půjčovna
  bude trvale majitel a ten, co si půjčuje, bude dočasný kapitán; rozdíl
  proti té výjimce bude ten, že půjčovní loď jede v tom módu vždy a
  u majitele je to schovaná výjimka“*). Model to umí dnes (`Lod.MajitelId`
  povinný), žádná změna schématu. Podmínka z konzilia platí: půjčovna nemá
  majitelská práva — vedená jménem bez účtu, s účtem jen `Fanousek`.
- **Rozhraní reaguje samo** (Filip: *„design musí reagovat na půjčovnu
  automaticky a nabídnout ten mód hned; majitelská pojede, jak je,
  a výjimka bude zašitá, aby neotravovala“*). U půjčovní lodi se dočasný
  kapitán a QR na regatu nabídnou bez ptaní, všude, kde se s lodí
  pracuje — přihláška na regatu i prezence (bod 3). U lodi s majitelem se
  nic nemění a dočasný kapitán zůstává pod rozbalovačem.
- **Bod 9 — jméno:** Filip říká té roli **dočasný kapitán** i u půjčovní
  lodi. Doporučení 4-jazyk vyhradit to slovo jen lodi od kamaráda tím
  padá; holé „kapitán“ dál jen pro trvalou roli.

## Co platí

### 1. Půjčovní loď kapitána nemá; nic, co u ní vznikne, nepřežije regatu

**Hlasování 7 : 0 pro (b).** Žádná vazba `Kapitan` ani `Posadka`, žádný
stálý klíč, žádný účet od stolu. Jachting prošel, co role kapitána v kódu
otvírá: protest zapisuje rozhodčí (`VysledkyEndpoints.cs` ř. 745), start
a dojezdy zapisovatel, den regaty jde podle klíče. Posádka na regatě z role
nepotřebuje nic kromě vydávání klíčů a přihlášky předem (bod 6). Proti
kapitánovi s koncem (a) rozhodlo, že by se musel převést ~15 ručně
opsaných kontrol „majitel nebo kapitán“ na jeden predikát a jediné
zapomenuté místo (`ObnovaPrihlasky.cs` ř. 54) by tiše nechalo vypršelého
kapitána smět dál. U (b) není co nechat vypršet.

V kole 2 si ergonomie a psycholog **vyměnili pozice** (1 přešla k (b),
7 k (a)); kolo 3 to rozsoudilo jednomyslně, 7 se vrátil k (b).

### 2. První QR na regatu od stolu je klíč kormidelníka a smí vydat další

**Hlasování 7 : 0 pro (b2).** Klíč, který vydá pořadatel nebo rozhodčí od
stolu, nese aditivní příznak *klíč kormidelníka*. Ten smí z appky vydat
posádce další klíče na regatu — **ve čtyřech mezích** (9-rizika, kolo 2):

1. jen klíč vydaný od stolu (první koleno), klíč vydaný kormidelníkem dál
   vydávat nesmí;
2. jen klíč na tutéž regatu, `PlatiDo` se dědí;
3. strop počtu na účast, výchozí `Ucast.PocetOsob`;
4. všechno kontroluje server (`KliceSprava.cs`).

Pravidlo 2b („pravdu má kapitán“, ZAVER posádky na regatu) bere klíč
kormidelníka jako kapitánův telefon. **Mění to rozhodnutí
`posadka-na-regatu/ZAVER.md` ř. 40–41** („držitel klíče bez účtu ho
nevydá“) — jen pro lodě se značkou; viz *Co čeká na Filipa*.

### 3. U prezence: QR na regatu jako hlavní úkon řádku

**Shoda kola 2 (1, 3, 5, 7).** U lodi se značkou stojí po *Na místě*
v hlavním slotu **QR na regatu**: jedno klepnutí vydá klíč kormidelníka
a ukáže QR, bez formuláře. *Další QR* je tlačítko pod QR, ne rozbalovač.
**Posádka o třech telefonech: 4 klepnutí, dnes 8** (1-ergonomie, opravené
číslo). Při (b2) stačí od stolu 2, zbytek vydá kormidelník na molu.
*Do appky* (zakládání účtu) z řádku půjčovní lodi **zmizí úplně**.
Závěr posádky na regatu („výjimky pod rozbalovač“) se nemění — o tom, co
řádek nabídne, rozhoduje značka lodi, ne volba u stolu.

V listině prezence nese půjčovní loď slovo *půjčovní* za plachtou a fakt,
co je u stolu potřeba udělat (např. „QR na regatu: 0“), ne stav
kapitánství (2-design, kolo 2).

### 4. Značku nastaví a sundá jen správce ročníku

**Hlasování 7 : 0 pro (e1).** Se záznamem kdo a kdy, druhým klepnutím
s větou následku. Nastavení v téže transakci uklidí stálé klíče, pozvánky,
vazby `Kapitan`/`Posadka`, připojovací kódy a čekající nároky lodi —
**včetně dnešních trvalých kapitánů od stolu**; každé odebrání vazby
zapíše `ZmenaRoleKLodi` s `Nova = null`, jinak ji párování vrátí
(`Parovani.cs` ř. 128). Odebraný klíč se neoživí, ani sundáním značky.

**Loď bez značky na první regatě:** řádek lodi, jejíž majitel není nikdo
z přihlášky, nevede na *Do appky*, ale na **QR na regatu** a správci odejde
podnět „{loď} vypadá jako půjčovní“. Nic trvalého tím nevznikne, takže
chybějící značka nic nezamkne.

### 5. Trvalý přístup k lodi se značkou nevznikne žádnou z cest zápisu

**Shoda 3, 5, 7, 9.** Vazba k půjčovní lodi dnes vzniká sedmi cestami
(`KapitanUStolu`, `Kapitanstvi.UrciKapitana`, `NarokNaLod`, zamluvení kódu,
`Parovani`, `RegistraceLodi`, `PrevzetiLodi`). Na každou patří **test
sabotáží** (u lodi se značkou zkusit vazbu založit — neprojde) a k tomu
**databázová pojistka z migrace**. Ochrana patří k zápisu, ne ke čtení:
sedm míst zápisu se uhlídá líp než patnáct míst čtení (9-rizika).
Párování e-mailem podle kormidelníka u lodi se značkou nezakládá nic.
**Převzetí i registrace lodi nájemcem se odmítnou** větou („Půjčovní loď;
o majiteli rozhoduje správce ročníku“).

### 6. Přihláška půjčovní lodi na regatu: výběr ze seznamu, kormidelník povinný

**Podmínka stavby — výhrada 3-ux, nikdo ji nerozporoval, moderátor ji
přijímá.** Přihláška hledá loď jen podle přesné shody názvu
(`PrihlaskySprava.cs` ř. 703); překlep nájemce tiše založí druhou loď
a body jedné lodi se rozdělí na dva řádky seriálu. Proto:

- veřejná přihláška nabídne lodě se značkou jako **výběr** („Jedu na lodi
  z půjčovny: …“), ne volné pole; podává ji kdokoli, bez kapitána
  (5-jachting: přihláška předem podle ZPJ 75 jinak nemá kdo podat);
- **kormidelník je povinný**, majitel se za něj nedoplní (dnes ř. 520 —
  ve výsledcích by jela půjčovna);
- stůl upozorní na novou loď, která nese plachtu lodi se značkou.

### 7. Seriál: loď a „půjčovna {jméno}“, kormidelníci o klepnutí dál

**Rozhodlo měření** 2-design v prohlížeči na 390 × 844 proti běžícímu webu
s mockem `2026-nanecisto`:

| | šířka |
|---|---|
| obsah ukotveného sloupce lodi | **126 px** |
| pět příjmení kormidelníků | 281 px — body by zakryla o 160 px |
| štítek „půjčovní“ | 68 px |

Ve druhé řádce stojí **text „půjčovna {jméno}“** (bez štítku), delší název
se zkrátí výpustkem a celý je v `title`. Kdo jel, je o klepnutí dál:
hlavička zastávky vede do výsledků regaty a buňka zastávky půjčovní lodi
nese `title`/`aria-label` s kormidelníkem. Seznam *„jeli: …“* po regatách
patří na stránku lodi v Lodích ročníku. Psycholog ustoupil; rizika mají
veto jen na jediné jméno osoby u řádku.

### 8. Půjčovna v evidenci: název firmy, bez účtu

**Shoda 2, 3, 4, 5, 7, 9.** `Osoba` s názvem firmy a bez účtu, zakládá ji
správce jedním polem *Název půjčovny* (veřejný formulář chce jméno
i příjmení, `Prihlasky.cs` ř. 200). Do seriálu jde přes existující
`Prihlaska.MajitelJmeno` — nový sloupec netřeba. **Do dat se ukládá jen
název firmy; slovo „půjčovna“ skládá obrazovka ze značky** (výhrada
4-jazyk, moderátor ji přijímá: jinak „loď z půjčovny Půjčovna Orlík“
a po sundání značky by v datech zůstalo neplatné slovo). Bude-li půjčovna
mít účet, dostane roli **`Fanousek`, nikdy `Majitel`**, i párováním.

### 9. Slova a věty

- Holé „kapitán“ jen pro trvalou roli; u půjčovní lodi slovo nepadne
  vůbec. Právo kormidelníka se nejmenuje rolí, ale úkonem: **„QR na
  regatu pro posádku“**. „Dočasný kapitán“ zůstává jen pro případ ze
  ZAVER posádky ř. 243.
- **Na obrazovce ne:** „půjčená“, „pronájem“, „nájemce“, „hostující“,
  „charter“; `pronaj|nájemc|půjčen` do `ZAKAZANE_POSADKA`
  (`web/testy/slovnik.test.ts`). Slova do `slovnik-kapitana.ts` a appkové
  kopie **dřív**, než vznikne první obrazovka.
- Jména v šablonách v 1. pádě za řídícím slovem („do konce regaty
  {název}“), nikdy ručně skloňovaná. Bez mužského rodu („jsi jel“ by byl
  první takový tvar ve webu i appce).
- **Věty pro telefon** — moderátor vybral znění 4-jazyk, protože drží
  1. pád a říká čas; psychologova otázka s cestou zpátky je v něm:
  - **předem** (pruh QR od stolu a appka po načtení): *„Za loď Ťuk vysíláš
    polohu do konce regaty Izolepa, nejpozději v neděli ve 12:00. Ťuk je
    půjčovní loď: na každou regatu dostane posádka nové QR.“*
  - **po konci** (řádek v appce a v *Můj účet*, odkaz na výsledky): *„Regata
    Izolepa skončila a QR na regatu pro loď Ťuk s ní. Výsledky najdeš ve
    výsledcích regaty. Pojedeš Ťuk znovu? QR ti dá pořadatel u prezence.“*
  - Na telefonu kormidelníka stojí, do kdy smí vydávat a kolik QR ještě
    zbývá ze stropu (3-ux).

### 10. Samostatná zadání, ne podmínky značky

- **Slévání kormidelníků podle jména** (`PrihlaskySprava.cs` ř. 539–541,
  726) je vada i mimo půjčovnu: slitá `Osoba` nese kontakty obou lidí
  a párování z ní dává kapitánství soukromých lodí (9-rizika).
  **Moderátorovo rozhodnutí: jde se do něj první**, protože je to chyba
  dneška.
- **Náhradní loď** (posádka jede jednu regatu na cizí lodi, protože její je
  v opravě) je jiný problém: mění se trup, ne posádka. Výchozí stav: body
  jdou lodi, která jela; převod jen zapsaným rozhodnutím rozhodčího ve
  stejné kategorii (5-jachting, ZPJ a vzorové SŘ).

## Co se nemění

- **Body na loď** — Filipovo rozhodnutí; sešit rozhodčího vede jen lodě
  a `SerieTests` proti němu dál platí.
- **Výsledky regaty** — loď a kormidelník (`Ucast.KormidelnikId`).
- **Tabule, cíl, start a ostatní obrazovky appky** (AGENTS.md 7 a 8):
  značka se ukazuje **jen** v listině prezence, na kartě Lodě ve správě,
  na veřejné stránce Lodě ročníku a ve druhé řádce seriálu. Žádná barva,
  žádný token.
- **Závěr posádky na regatu** kromě ř. 40–41 (bod 2) a vlastní lodě
  beze značky — řádek prezence se jim nemění.

## Co čeká na Filipa

1. **Komu jde cena za seriál**, když půjčovní loď vyhraje kategorii.
   Patří do vypsání seriálu (ZPJ 89–90) dřív, než se loď v ročníku poprvé
   ukáže; appka jen ukáže, co vypsání řekne.
2. **Účet půjčovny.** Výchozí je žádný (bod 8). Kdyby ho chtěla, dostane jen
   sledování.
3. **Klíč kormidelníka mění dřívější rozhodnutí** (ZAVER posádky ř. 40–41,
   jen pro lodě se značkou). Konzilium hlasovalo 7 : 0; potvrzení je na
   Filipovi.
4. **Které lodě značku dostanou** (5–7 lodí) — nastaví správce.

## Co se při stavbě zapomene první

- **1-ergonomie:** QR na regatu vytáhnout z **obou** rozbalovačů
  (`karta.tsx` ř. 773 a 1239–1258), jinak se 4 klepnutí vrátí na 8.
- **2-design:** `title`/`aria-label` s kormidelníkem v buňce zastávky
  a změřit „půjčovna {jméno}“ na 390 pt proti nejdelšímu názvu v evidenci
  (max 126 px).
- **3-ux:** výběr lodi se značkou v přihlášce, jinak se body tiše rozdělí
  na první překlep.
- **4-jazyk:** slova do `slovnik-kapitana.ts` dřív než první obrazovka,
  jména jen v 1. pádě.
- **5-jachting:** komu jde cena, musí stát ve vypsání; přihláška předem
  musí jít podat bez kapitána.
- **7-psycholog:** telefon s propadlým QR nesmí zmizet potichu — řádek
  z bodu 9; 2b musí klíč kormidelníka opravdu brát jako kapitánův.
- **9-rizika:** test sabotáží na každou ze sedmi cest a úklid **dnešních**
  trvalých kapitánů půjčovních lodí se zápisem `Nova = null`.

## Nesouhlas

Žádný otevřený. Obě výhrady kola 3 (3-ux: výběr lodi v přihlášce jako
podmínka; 4-jazyk: „půjčovna“ skládá obrazovka) moderátor přijal do bodů 6
a 8. 9-rizika by snesla i přísnější (b3) a (e2) jen s úklidem čekajícím na
správce — obojí padlo hlasováním.

## Pořadí stavby (návrh moderátora)

1. Slévání kormidelníků (bod 10) — samostatně.
2. Značka u lodi + úklid v transakci + pojistka na sedm cest zápisu
   s testy sabotáží (body 4, 5).
3. Klíč kormidelníka se čtyřmi mezemi a 2b (bod 2).
4. Řádek prezence: QR na regatu, podnět u lodi bez značky (bod 3).
5. Přihláška na regatu s výběrem lodi a povinným kormidelníkem (bod 6).
6. Seriál, evidence půjčovny, slovník a věty (body 7–9).
