# Dodatek k závěru — kapitán v klubovně a v appce (5. 12. 2026)

Stejných osm oborů, tři kola, 24 posudků. Doplňuje `../ZAVER.md`, nic v něm
nemění. Všechna rozhodnutí jsou **shoda**; obě hlasování v kole 3 vyšla
jednomyslně.

**Měřítko** (Filip): *„U stolu v klubovně to musí totálně rychle odsýpat,
bude tam fronta lidí a musí se odbavovat fofrem.“*

## Zjištění o dnešku
- **Stůl dnes:** loď přihlášená předem ~25 s, schválená nepřihlášená ~35 s,
  nová loď 80–100 s (6 polí podle diktátu) a odchází bez účtu i appky
  (odhad 1-ergonomie z `sprava/[serie]/prihlasky/[zavod]/page.tsx`).
- **Plán „Nová loď u stolu“** (pořadatel píše vše, QR, heslo, appka,
  čekání na polohu) = **3–6 min u stolu**; při deseti nováčcích 30–60 min.
  Psaný bez fronty.
- **Fronta stojí na penězích a výjimkách**, ne na známých lodích (80–90 %
  fronty, 5-jachting).
- **Appka:** nepřihlášený o poháru nic neuvidí — s jedinou dlaždicí jde
  rovnou do kalendáře; přihlášení je jen v nabídce a v *Účtu* a vede na
  opsání kódu z webu. Přihlášený kapitán mimo den regaty čte „Zatím nic“.
  Párování na tomtéž telefonu = opsat 8 znaků do 5 minut.

## Rozhodnutí

### 1. Tři pruhy v klubovně
- **Ve frontě, na vlastním telefonu:** cedule A3/A4 s QR u vchodu a na stole
  → přihláška do poháru i na dnešní regatu najednou (`?zavod=`) — loď, znak
  nebo fotka, heslo, souhlas. Známá loď se ve frontě přihlásí sama (A3).
  Konec = lístek **„Ukaž u stolu“**.
- **U stolu jen to, co bez pořadatele nejde:** pohled na člověka a loď,
  kategorie, startovné; **nic se nepíše**.
- **Mimo stůl:** appka, přihlášení appky, první poloha.
- Průvodce *Nová loď u stolu* zůstává jen jako **záloha bez telefonu / bez
  dat**, u druhého kraje stolu nebo u druhého člověka.

### 2. Stůl: sken lístku a jedno tlačítko
- Pořadatel naskenuje lístek systémovým foťákem → otevře se řádek lodi (~2 K).
  Na téže obrazovce záloha: hledání podle plachty/jména a seznam čekajících.
- Lístek nese jen číslo přihlášky / krátký kód na dnešní regatu, **sám nic
  neotevře** (oprávnění dává přihlášení pořadatele) a **nikdy na něm není kód
  k appce**. Řádek ukáže fotku nebo znak lodi a konec telefonu. Tmavé na
  světlém, displej nezhasíná, kód ve stejném písmu jako v řádku pořadatele.
- **Jedno plné tlačítko pro všechny lodě: *Potvrdit prezenci*.** Nad ním
  řádek ze serveru, co klepnutí navíc udělá — nová: „schválíš do poháru 2027
  v [kategorie▾] a zapíšeš“; schválená: „zapíšeš do startovní listiny“;
  přihlášená: jen prezence. *Zaplaceno* ve stejném formuláři, výchozí
  nezaškrtnuté. Kde server nepustí, místo tlačítka věta „rozhoduje rozhodčí
  ({jméno})“ — **žádná chyba ani potvrzovací okno až po klepnutí**.
- **Cíl:** nová loď ≤ 20 s, známá ≤ 8 s, obojí + peníze; pořadatel 4–5 K,
  0 polí. Na ceduli a ve vypsání „Startovné přesně, prosím“.
- Po klepnutí se lístek na kapitánově telefonu sám přepne na **„{loď} —
  zapsaná, prezence potvrzena“**.

### 3. Nová loď, převzetí a zápis bez telefonu u stolu
- **Nová loď:** potvrzením prezence schválená s navrženou kategorií;
  rozhodčí má do rozpravy seznam *nové lodi dnes* a kategorii smí změnit,
  po rozpravě ne.
- **U stolu se majitel lodi nikdy nemění** (S4 ani S5). Loď se zapíše, jak je
  v evidenci, kupec jede jako **kormidelník**, převzetí rozhodne rozhodčí
  mimo stůl. Kupec nic neztratí (body sbírá loď). Lístek mu to řekne:
  „Dnes jedeš na {loď} jako kormidelník. Předání lodi na tebe čeká na
  rozhodčího.“
- **Bez telefonu:** pořadatel zapíše loď a kapitána jako osobu **bez účtu**,
  nikdy nepáruje jménem na osobu s účtem, **nikdy nezakládá účet za
  kapitána**. Doma přihláška loď **přivítá** („LUNU zapsali u stolu 14. 6. —
  je tvoje?“) a vede na převzetí; rozhodčí u žádosti vidí „zapsal u stolu
  {pořadatel} {datum}“. Nikdy „už v evidenci“.
- Kormidelník ve startovní listině i výsledcích je skutečný: přepsatelný ve
  frontě (lístek, A3) i jedním klepnutím u stolu.

### 4. Poloha
Pípnutí kapitánovi „Poloha dorazila ✓“ mimo stůl (primární); rozhodčí má na
rozpravě seznam lodí bez polohy (jako nabídka pomoci). **Stůl na polohu nikdy
nečeká.**

### 5. Appka
- **A1 nepřihlášený:** pozvánka **nahoře na *Sledování*** a na *Mám kód*
  („Jezdíš pohár? Přihlásit loď do poháru 2027“, dokud je ročník otevřený),
  ne dlaždice nad podlahou — fanouškovi by přidala klepnutí při každém
  spuštění (jednomyslně).
- **Přihlášení appky vždy začíná v appce** (jednomyslně, kolo 3 α):
  *Přihlásit se* / pozvánka → systémový prohlížeč (`openAuthSessionAsync`,
  nikdy WebView) → web → návrat s kódem vázaným na tajemství appky (jako
  PKCE). Nováček z klubovny: stáhne appku, *Přihlásit se*, web už zná
  sezení z registrace → *Přihlásit appku jako {jméno}* (2 K, nic se
  neopisuje). Konec webové přihlášky: „Stáhni appku a v ní klepni Přihlásit
  se.“ **Kód k účtu nikdy v holém `orlickypohar://` odkazu, v adrese ani
  na lístku.**
- **A2 přihlášený:** dlaždice *Moje loď* podle stavu (stejný štítek a slova
  jako web), jediná nad podlahou → appka se otevře rovnou na ní (0 K);
  *Účet* bez „Zatím nic“; *Přihlášené telefony* s *Odhlásit*.
- **A3 přihláška na regatu z appky:** *Co teď → Přihlásit {loď} na {regata}* →
  kormidelník předvyplněný, souhlas → 3 K. **Stejná verze souhlasu jako web,
  hlídaná kontrolou.** Po rozpravě táž věta s kontaktem.
- Vrácení, posádka, správa lodi: v appce stav a *Otevřít na webu* (web už zná
  sezení ze systémového prohlížeče; trvalý klíč appky nikdy do adresy).
- Appka dostane **plné tlačítko** a **štítek stavu** jako web.

### 6. iPhone
Do Filipova rozhodnutí o Apple Developer Programu jen varianta **„appka pro
iPhone není“**: na konci přihlášky (ne na ceduli) pravda — „Appka pro iPhone
zatím není. Na regatu tě to nezdrží; polohu pošle telefon s Androidem někoho
z posádky. [Přidat do posádky]“. Nikde „stáhni appku“ bez ohledu na telefon.
Lístek je webová stránka, takže funguje všude.

### 7. Slova
Spojení appky s účtem má na obrazovce jedno jméno: **Přihlásit appku**,
**Přihlášené telefony**, **Odhlásit** (*spárovat, napojit, klíč* jen v kódu;
do slovníku a `slovnik.test.ts`). Online přihláška říká svou výhodu: „Na
regatě u stolu jen ukážeš telefon.“

### 8. Opravy
Fotka lodi do **soukromého** úložiště (`Fotky/Uloziste.cs:18` je veřejné).
Limit na IP **na nárazy** + denní značka regaty v QR (jinak jedna Wi-Fi
zablokuje klubovnu). QR jen na stojánku pod dozorem, pod ním adresa textem
(přelepený QR).

## Před nasazením (podmínky)
1. **Změřit stůl stopkami** na zkušební regatě (dva noví, tři známí).
2. **Ověřit signál / Wi-Fi v klubovně**; do té doby je záloha u druhého kraje
   stolu běžná cesta.
3. **Ceduli a lístek vyzkoušet** třemi telefony ze stanovené vzdálenosti.
4. Texty pro iPhone, `/appka` a ceduli až po Filipově rozhodnutí a po pohár ×
   série.

## Co čeká na Filipa
1. **iPhone** (Apple Developer Program) — mění texty i UC7/A1.
2. **Wi-Fi / signál v klubovnách** na Orlíku.
3. **Plakát a stojánek s QR v klubovně** — smí být?
4. **Push na telefony přihlášené k účtu** (dnes `Zarizeni` účet nezná) —
   malá změna modelu, otevře „Poloha dorazila“ i oznámení o schválení.

## Co čeká na Miloše
Kolik lodí stojí ve špičce u stolu · sedí u stolu rozhodčí · jde startovné
QR platbou.

## Co se při stavbě zapomene první
- **ergonomie:** měřit stůl stopkami vč. skenu a peněz; nic se nesmí objevit
  až po klepnutí na *Potvrdit prezenci*.
- **design:** kód lístku a řádku z jednoho komponentu; lístek a cedule tmavé
  na světlém; QR ze 2 m ≈ 20 cm (A3, nebo A4 blíž frontě) — podle zkoušky.
- **UX:** řádek nad tlačítkem a „rozhoduje rozhodčí“ ze stejného pravidla jako
  API; lístek = karta lodi, po potvrzení se přepne sám.
- **jazyk:** *Přihlásit appku* / *Přihlášené telefony* / *Odhlásit* do
  slovníku a testu; texty u stolu z konstanty, ne z API.
- **jachting:** skutečný kormidelník ve startovce a výsledcích; kategorie
  nové lodi jen do rozpravy.
- **psycholog:** výsledek stolu na kapitánově telefonu hned; loď ze stolu doma
  přivítat; lodě bez polohy jako pomoc, ne vyvolávání.
- **PR:** cedule, lístek, konec přihlášky a appka stejnými slovy, nic
  neslibovat o iPhonu; online přihláška řekne svou výhodu.
- **rizika:** na lístku ani na jeho obrazovce kód k appce; zápis bez telefonu
  jen jako osoba bez účtu.

## Zapsané nesouhlasy
Žádné. 3-ux ustoupil v převzetí u stolu (β), 9-rizika ve startu párování
z webu (α).
