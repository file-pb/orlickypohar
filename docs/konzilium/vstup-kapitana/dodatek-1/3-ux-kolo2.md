# UX (toky po rolích) — dodatek 1, kolo 2

## Kde ustupuju
- **A — jak pořadatel najde loď.** Hlavní cestou má být sken lístku *Ukaž
  u stolu* (9, 2, 7, 4), seznam *Přišli dnes* s hledáním až zálohou.
  - Sken otevře přesně ten řádek; při hledání jménem jedno klepnutí vedle
    schválí cizí přihlášku. Lístek nese jen číslo přihlášky a platí ten den,
    oprávnění dává pořadatelovo přihlášení.
  - Seznam *Přišli dnes* (nejnovější nahoře, hledání GET) zůstává pro vybitý
    telefon a pro člověka bez lístku. Řádek pak ukáže konec telefonního čísla,
    kapitán ho řekne nahlas (9-rizika 2).
- **C — párování.** Své *Otevřít v appce* s kódem v `orlickypohar://`
  stahuji. 9-rizika má pravdu, že vlastní schéma nám nepatří a kód v něm
  otevírá celý účet. **Jedna cesta, vždy začíná v appce:**
  - *Přihlásit se* nebo *Jezdím pohár* v appce vyrobí tajemství a otevře web
    systémovým `openAuthSessionAsync`.
  - Web vydá kód vázaný na otisk tajemství a vrátí ho appce. Appka ho uplatní
    s tajemstvím.
  - Kapitán, který registraci udělal ve frontě v prohlížeči z QR, si potom
    stáhne appku a klepne *Přihlásit se*. Systémový prohlížeč sdílí sezení
    s tím, ve kterém se registroval, takže web ho už zná a vrátí kód hned.
  - **Cena: 1–2 K, nic se neopisuje**; model přibere sloupec u `NapojeniUctu`
    (9-rizika 5). Konec webu: *Stáhni appku a v ní klepni Přihlásit se*.

## Kde držím
- **B — jedno plné tlačítko pro všechny stavy: *Potvrdit prezenci*** (4-jazyk).
  Nad ním jeden řádek, co to navíc udělá. *Zaplaceno* je ve stejném formuláři.
  Nová loď: *„schválíš ji do poháru 2027 v [Race▾] a zapíšeš na {regata}“*
  (schválení, zápis, prezence). Přihlášená předem: *„zapíšeš ji do startovní
  listiny“* (zápis, prezence). Zapsaná: jen prezence.
  - Kde server nepustí (rozhodl rozhodčí, S5), místo tlačítka věta
    *„rozhoduje rozhodčí ({jméno})“*, ne chyba po klepnutí.
  - Tři slovesa (1-ergonomie) se nepřečtou za vteřinu; dvě slova podle stavu
    (5-jachting) by se pořadatel musel učit.
- **D — hlas pro pozvánku nahoře na *Sledování* a na *Mám kód*
  (1-ergonomie).** Dlaždice *Jezdím pohár* nad podlahou by každému
  nepřihlášenému fanouškovi při každém spuštění vrátila rozcestník, tedy
  +1 K navždy. Pozvánka na *Sledování* stojí fanouška 0 K a kapitána 1 K.
  Je to totéž místo, které jsem navrhl v kole 1 (karta navrch *Sledování*).
- **E — obojí, s rozdělenou rolí.**
  Kapitánovi pípnutí *„Poloha dorazila“* hned po spárování, mimo stůl, bez
  zelené věta s úkolem (7-psycholog 3). Rozhodčímu na rozpravě seznam *lodě
  bez polohy* jako poslední síto (5-jachting 1). U stolu ikonka smí být, stůl
  na ni nikdy nečeká.
- **F — jedno pravidlo pro tři případy.**
  - **Nová loď ze samoobsluhy:** pořadatel ji potvrzením prezence schválí
    s navrženou kategorií. Rozhodčí má do rozpravy seznam *nové lodi dnes*
    a kategorii smí změnit. Vyšší moc platí, po rozpravě už ne (5-jachting 5).
  - **Převzetí u stolu:**
    - S4 (majitel bez účtu) smí pořadatel předat jen tehdy, když dosavadní
      majitel stojí vedle nebo zvedne telefon. Jinak loď **dnes jede jako
      host** a žádost rozhodne rozhodčí mimo stůl (9-rizika 4).
    - S5 nikdy u stolu, jen rozhodčí (hlavní závěr bod 5).
    - Kapitán závodí v obou případech a nic nevratného se pod tlakem fronty
      nestane.
  - **Zápis bez telefonu:**
    - Pořadatel zapíše loď bez účtu a nikdy nezakládá účet za kapitána
      (shoda 3).
    - Doma pak přihláška s týmž názvem lodi vede na převzetí S4. Rozhodčí
      u žádosti vidí *„zapsal u stolu {pořadatel} {datum}“*, takže rozhodne
      jedním klepnutím.
    - Karta kapitána tohle čekání vysvětlí předem: *„loď jsi dostal u stolu,
      na tvůj účet ji převede rozhodčí“*. Druhé čekání je cena výjimky, ne
      hlavní cesty.
- **G — iPhone.**
  - **Je-li appka pro iPhone:** vše jako pro Android, obchod podle telefonu.
  - **Není-li:** cedule beze změny (přihláška, lístek i *Moje lodě* jedou na
    webu).
    - Konec registrace iPhonu **nikdy neukáže *Stáhnout appku***, ale řekne
      pravdu: *„Appka pro iPhone zatím není. Na regatu tě to nezdrží. Polohu
      lodi pošle telefon s Androidem někoho z posádky. [Přidat do posádky]“*
      Pozvánka telefonu na palubě funguje i bez účtu (`KliceSprava.cs`).
    - Lístek je webová stránka; A2 a A3 dělá kapitán s iPhonem na webu.

## Kde jsme se shodli
- **Shoda 1–9 souhlasím.** Bod 3 (pořadatel nezakládá účet) je zároveň můj
  nález 2 z kola 1. Bod 4 a C tvoří jeden celek: systémový prohlížeč
  a návrat vázaný na tajemství.
- K bodu 5: pozvánka z D se přihlášenému kapitánovi neukazuje.

## Nové z cizích posudků
- **Potvrzení po prezenci na kapitánově telefonu** (7-psycholog 5): lístek se
  po klepnutí pořadatele přepne na *„ve startovní listině · prezence
  potvrzena“*. Kapitán tak u stolu nemusí čekat na slovo pořadatele.
  Lístek a karta lodi jsou tentýž stav (hlavní závěr bod 1).
- **Kormidelník** se mění ve frontě, ne u stolu. Kapitán ho přepíše na
  lístku nebo v A3. U stolu řádek kormidelníka jen ukáže a přepsat ho jde
  jedním klepnutím, když kapitán nemá telefon (5-jachting 6).
- **Spárované telefony a *Odpojit*** na kartě účtu i v appce (9-rizika 10),
  jinak je ztracený telefon trvalý přístup k přihláškám (A3).
- **„Otevřít na webu“ z appky** (1-ergonomie 6): s C sdílí systémový
  prohlížeč sezení, takže kdo se přihlásil přes appku, přijde na web
  přihlášený. Jinak by každý takový přechod chtěl heslo.

## Podmínka
1. **U stolu jen úkon, který server pustí.** Tlačítko *Potvrdit prezenci* se
   řídí stejným pravidlem jako API (vyšší moc rozhodčího, S5, převzetí).
   Pořadatel nesmí dostat chybu před frontou.
2. **Párování vždy začíná v appce a návrat je vázaný na tajemství.** Kód
   k účtu nesmí nikdy cestovat v holém `orlickypohar://` odkazu.
