# 1-ergonomie — kolo 2

Počty kroků jsou dál vyčtené z toku v kódu, nenaklepané na zařízení.

## Kde ustupuju

- **D (předvyplnit posádku z minula): ustupuji 3-ux, 7-psycholog a Filipovi.**
  Scénář 3-ux je dobrý a počítá se stejně jako můj: opsaný háček, který dnes
  jede jinde, vyrobí konflikt, a jeho oprava stojí víc klepnutí, než kolik
  předvyplnění ušetřilo. Po Filipově odpovědi 2 se u stolu zapisuje počet,
  ne jména. Přihláška tedy nese **kormidelníka, počet osob na palubě a jménem
  jen hosty** (lidi mimo stálou posádku). Předvyplnit z minula stačí počet:
  jedno číselné pole, v obvyklém případě 0 psaní. Seznam stálé posádky se do
  přihlášky neopisuje vůbec, takže konflikt z opisování nevznikne.
- **B (kdo smí přesunout osobu): ustupuji 9-rizikům u osob s účtem**, protože
  potvrzení osobou nemusí stát krok navíc (viz A níže: potvrzením je
  naskenování regatového klíče). U osob bez účtu, což je po Filipově odpovědi 1
  většina hostů, platí dál jedno klepnutí pořadatele.

## Kde držím

- **A: regatový klíč, jako jediný model.** Držím proti 3-ux (*klíč nese účet
  držitele*) a beru z 7-psychologa jádro (*telefon nemění loď sám*).
  - **Protiargument 3-ux:** pro člověka s účtem je to 0 kroků, jenže Filip 1
    říká, že host účet mít nemusí. Telefon bez účtu by dál posílal za loď
    svého stálého klíče a ochranu by musela dělat jiná cesta. Dvě cesty jsou
    dva druhy klíče a host s účtem by se párovat musel stejně, kdyby jel
    s telefonem bez účtu. Moderátor to v zadání sporu sám vylučuje.
  - **Model, který navrhuji:**
    1. *Kdo vydá:* kapitán lodi B v přihlášce nebo z karty lodi (odhad 3–4
       klepnutí a jméno hosta). Pořadatel jen jako záchrana, z karty prezence
       na místě dnešního tlačítka *Kód do posádky* (`karta.tsx:663–681`),
       ne vedle něj. Na kartě prezence ať je jedna cesta k telefonu, ne dvě.
    2. *Co udělá host:* naskenuje QR, jednou. Tím se v jednom úkonu stane tři
       věci: zápis hosta jménem do přihlášky B, regatový klíč ve druhém slotu
       a u osoby s účtem i potvrzení osobou (spor B). Zpátky se nic nedělá.
       Klíč po okně zanikne a stálý klíč A v telefonu zůstal
       (dnes ho `app/src/lib/klic.ts:92–99` přepíše).
    3. *Co telefon ukáže:* velké jméno lodi, za kterou telefon **právě teď**
       posílá, tedy v okně regatový klíč, jinak stálý. Odpověď na otázku pro
       2-design: u tohoto modelu je pravdivé jméno z klíče, ne z přihlášky.
       Přihláška a klíč se u hosta, který naskenoval, neliší. Když se liší
       (host nenaskenoval), je to přesně případ pro řádek z návrhu 2-design.
       Zobrazí loď z přihlášky a pod ní, za kterou telefon opravdu posílá.
    4. *Co udělá server, když se to nesejde:* ochrana z bodu E. Klíč
       s `ZavodId` má v okně přednost před stálým klíčem téže lodi.
  - **Proč to sedí na 7-psychologa:** loď v telefonu změní jen naskenování,
    tedy úkon člověka, který ví, kde sedí. Otázka „Dnes jedu jinde“ je pak
    potřeba jen u telefonu, který nenaskenoval, a to je stejný případ jako
    odmítnutí v bodě E. Obojí se má řešit jednou větou na jednom místě, ne
    dvakrát.
  - **Když se rozhodne proti mně (pro klíč s účtem):** host bez účtu nemá
    cestu. Kdo účet má, má 0 kroků, ale jen pokud jeho telefon klíč z účtu
    opravdu nese. Klíč posádky vzniká záměrně bez účtu
    (`app/src/lib/klic.ts`, hlavička), takže v praxi bude ochrana chybět
    u většiny telefonů na molu.
- **B, zbytek: jedno klepnutí pořadatele u osoby bez účtu.** Držím
  i s výhradou 3-ux: když u lodi A rozhodl rozhodčí, přesun jde na rozhodčího.
  Je to vzácný případ a dnešní zámek `RozhodlRozhodci` (`Prihlasky.cs:71`)
  ho stejně vynutí. **Odpověď na otázku, jestli potvrzení osobou zužuje
  dost:** ano. Soupeř nezapíše osobu s účtem bez jejího skenu, a osoba bez
  účtu nemá trasu ani konflikt, které by šlo ukrást. Cena v krocích je 0,
  protože sken stejně dělá kvůli telefonu. Kdyby potvrzení bylo samostatné
  klepnutí v appce, odmítl bych ho: host na molu by čekal, až mu pořadatel
  pošle výzvu, a fronta stojí.

## Kde jsme se shodli

- Prezence lodi projde vždy, žádná zeď (moje kolo 1, 3, 5, 7, 9).
- Kód *Přidat se do posádky* dál zakládá stálou posádku, host jde jinou
  cestou (F4, F7).
- Opravy F1–F7 bez námitky. K F5: svislý seznam osob prodlouží jen detail
  řádku, hlavní úkon *Na místě* zůstává mimo rozbalovač (`karta.tsx:466–469`),
  takže prezenci to neprodraží.
- Nezapsaná posádka = telefon jede jako dnes, bez otázky (F2).

## Nové, co vylezlo z cizích posudků

- **Ochrana E v podobě „kdo poslal první, vyhrává“ může zablokovat správný
  telefon.** Scénář: majitel A jede na B a telefon s klíčem A zapne
  v přístavu v 9:00. Posádka A, která loď opravdu veze, zapne telefon v 9:15
  na vodě, víc než 500 m daleko, a dostane odmítnutí (9-rizika, nález 1:
  „server nepřijme trasu za loď, za kterou už posílá jiný telefon“). Napravit
  to musí majitel A na jiné lodi, o odmítnutí ale ví posádka A. Kdo chybu
  udělal, se nic nedozví, a kdo se dozví, nemůže nic udělat. **Návrh:**
  odmítnutí ukázat **oběma** telefonům, a regatový klíč (bod A) vždy
  přednostně před stálým. Kdy přesně odmítnout, nechávám 9-rizikům.
- **Pořadatelova záchrana nesmí přidat třetí tlačítko k telefonům.** Na kartě
  prezence je dnes *Kód do posádky* (`karta.tsx:663–681`) a detail má až pět
  formulářů pod sebou (`karta.tsx:645–760`). Kdyby regatový klíč přibyl vedle
  něj, pořadatel by u každé lodi vybíral mezi dvěma QR, které vypadají
  stejně. *Kód do posádky* patří kapitánovi do správy lodi (stálá posádka),
  na kartu prezence regatový klíč.

## Podmínka

1. **Jeden sken = zápis hosta, klíč na regatu a potvrzení osobou.** Kdyby
   cokoli z toho chtělo samostatný úkon, host na molu udělá jen ten první
   a zbytek chybí v tichosti.
2. **Mezi pořadatele a *Na místě* se nic nového nevloží.** Prezence zůstane
   jedno klepnutí (`karta.tsx:515–528`). Konflikt a přesun se ukazují pod
   řádkem a prezenci nezdrží.
