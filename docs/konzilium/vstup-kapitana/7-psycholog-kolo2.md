# psycholog — kolo 2

Měřítko z kola 1 platí dál: co krok nováčkovi znamená a co udělá, když neví. Z připomínky 3
beru hlavně přehlednost a polidštění: **vím, kde stojím, a mluví se mnou jako s člověkem.**

## Kde ustupuju

- **E — tvar registrace:** přidávám se k dvoukroku 1-ergonomie (loď → účet). Na otázku „je to
  ta loď?“ člověk odpoví dřív, než vymyslí heslo, takže odmítnutí ani oprava nepřijdou po
  investici. Kostra je v UC1.
- **E/9 — prozradit „majitel má účet“ před založením účtu:** ustupuju. B tu větu dělá
  zbytečnou: jde-li převzít i loď, jejíž majitel má účet, dostane kupec tutéž nabídku *Je moje*
  a nic se neprozradí. Otázka na 9-rizika tím odpadá.

## Kde držím

**A — jedna stránka *Moje lodě*, ne další „Moje přihlášky“.** Dvě místa znamenají dvě
kontroly a otázku „kde to bylo?“, a to v době, kdy je člověk nejméně jistý. Kostra odshora:
1. **Kde stojím:** u lodi jeden řádek *„Pohár 2027: čeká na rozhodčího od 5. 12.“*. Stav nese
   text, barva z palety 2-design ho jen podtrhne.
2. **Co mám udělat teď:** nejvýš jeden úkon podle stavu. Vráceno → důvod doslova a *Opravit
   a poslat znovu*. V poháru → *Přihlásit {loď} na {nejbližší regatu}*. Čeká → *„nic nemusíš“*
   a kontakt. Odmítnuto → důvod a kontakt.
3. **Kdo se mnou jezdí:** jeden seznam lidí. U každého, jestli má appku a jestli posílá polohu.
   Pod seznamem jedno *Přidat člověka* a cestu zvolí systém (připomínka 1–2).
4. **Výjimky** až na konci: odebrat, vypnout sledování.

Loď, o kterou žádám převzetím, stojí v témže seznamu s řádkem *„předání: čeká na rozhodčího“*,
ne v oddělených *Moje žádosti*. Kdo loď „koupil“ a nevidí ji mezi svými, myslí si, že se ztratila.

**D — opravu postavit, ne schovat.** Když se *Vrátit* vyndá (3-ux), přijde rozhodčí o nejlidštější
úkon, jaký má („skoro, jen dopiš“), a zbude mu tvrdé *Odmítnout*. Pravdivá věta jen ve správě
(4-jazyk) nechává kapitána dál ve tmě. **Podmíněně:** nebude-li oprava hotová do lednové výzvy,
pak do té doby platí obojí: *Vrátit* pryč a pravdivá věta ve správě.
**Co smí kapitán změnit:** u nové lodi z registrace všechno kromě názvu (kategorie, typ, plachta,
telefon), u známé lodi (převzetí, obnova) jen kategorii a telefon. Název a plachtu známé lodi
mění rozhodčí (5-jachting 4). K tomu nepovinné pole *Vzkaz rozhodčímu*: když kapitán může na
důvod odpovědět, je vrácení rozhovor, ne úřední kolečko.

## Kde jsme se shodli

- **Shoda 1–4 od moderátora:** souhlasím. K bodu 1 přidávám **„od kdy“**. Datum je nejlevnější
  důkaz, že přihláška nezapadla, a model ho už má (`ZmenyPrihlasek`).
- **B (1) — bez souhlasu prodávajícího a bez lhůty jako podmínky.** Kupec nesmí čekat na
  člověka, kterému je to jedno. Pojistkou místo čekání je **vratnost**: prodávající se o předání
  dozví (v *Mých lodích*, po spuštění pošty e-mailem) a rozhodčí má *Vrátit převzetí*
  (9-rizika 2). **Podmíněně:** pokud *Vrátit převzetí* nebude, pak lhůta 7 dní, kterou souhlas
  prodávajícího zkrátí na nulu.
- **B (2) — staré vazby Majitel a Kapitán zrušit a klíče zneplatnit automaticky** (9-rizika 3),
  ne jen nabídnout (5-jachting 11). Nabídka přidá rozhodčímu rozhodnutí a riziko nechá na
  kupci: v sobotu zjistí, že jeho loď přihlásil někdo cizí. Posádku nechat a novému majiteli
  ukázat: *„Posádka po dřívějším majiteli — nech si, koho chceš.“*
- **G — výzva podle stavu přihlášeného (3-ux), silně ano.** Schválený kapitán čte *„Chceš jet
  pohár?“* jako „o tobě nevíme“. Pravidlo pro hero, menu *Závodím* i ročník:

  | Kdo | Text | Vede na |
  |---|---|---|
  | nepřihlášený / bez lodi | *Přihlas loď do poháru 2027* | registrace |
  | loňský kapitán | *Přihlas {loď} do 2027* | obnova |
  | čeká / vráceno | *{loď}: čeká na rozhodčího* / *vráceno — oprav* | Moje lodě |
  | v poháru | *Další regata: {název} — přihlásit {loď}* | přihláška |

  Výzva zmizí, když ročník skončí. **Leden:** když Miloš napíše „registrujte se“, web nesmí
  mlčet (8-pr 3). **Podmínka:** ročník se zveřejní dřív než výzva. Jinak `/registrace` řekne,
  kdy se přihlášky otevřou a kdo je otevírá. Vzhled nechávám 2-design.
- **H — dva režimy.**
  - **Do pošty:** o e-mailu ani slovo. U telefonu *„rozhodčí ti může zavolat, než tě schválí“*.
    Pole tím dostane smysl a neznámé číslo pak nepřekvapí. Rozhodčí má `tel:` (3-ux) a schvaluje
    toho, koho zná nebo komu zavolal (9-rizika 9). U zapomenutého hesla: *„Napiš rozhodčímu
    {jméno, kontakt}, obnoví ti přístup.“*
  - **Po poště:** *„Poslali jsme odkaz na {adresa}. Nepřišel? [Poslat znovu] · [Opravit
    adresu]“*. Je-li schválení podmíněné potvrzeným e-mailem (9-rizika), musí to být vidět
    v řádku stavu: *„Rozhodčí tě schválí, až potvrdíš e-mail.“* Čekání, které má člověk ve
    vlastních rukou, snáší líp než čekání na cizího. E-mail o změně stavu vede do *Mých lodí*.
- **J — souhlasím s 1–16, bod 17 ověří Miloš.** Body 7 a 8 jsou moje. **Výhrada k 12:** klíče
  a pozvánky telefonů až po schválení, ano. **Připojit posádku kódem ale nechat i během
  čekání.** Mít v době čekání co dělat je nejlepší lék na pocit, že se nic neděje, a vazba bez
  klíče polohu neposílá. Pokud 9-rizika trvá na zákazu, ať řádek stavu aspoň řekne *„Po
  schválení pozveš posádku a spáruješ telefony.“*

## Nové, co vylezlo z cizích posudků

- **Čekající loď z registrace zmizí** (3-ux 1, `ObnovaPrihlasky.cs:66`). Kdo se vrátí podívat,
  najde prázdný formulář, zadá loď znovu a dostane *„už v evidenci je“*. Moje obava z kola 1 je
  teď doložený cyklus. Návrh: registrace čekající loď ukáže: *„{loď} už čeká — Moje lodě“*.
- **Registrace zapomene regatu, kvůli které člověk přišel** (1-ergonomie 3). Motivací je regata,
  „pohár“ je abstrakce. Na konci má vidět svou regatu. Podporuji `?zavod=`.
- **„Rozhodčí ji schválí“ slibuje výsledek** (4-jazyk 3b). Slib, který se nesplní, bolí víc
  než žádný. Souhlasím s *„posoudí“*.

## Use case kapitána z mého oboru

**UC1 — Koupil jsem ojetou loď (S4 + S5).** Start: odkaz od Miloše, mobil, bez účtu.
1. *Přihlas loď do poháru 2027* → krok 1 *„Jak se loď jmenuje? Jela už v poháru? Napiš jméno,
   poznáme ji.“* (název, plachta) → *Dál*.
2. *„Je to tvoje FAR STAR III? Výsledky z minulých let zůstanou u lodi.“* → *Je moje* (plné)
   nebo *Moje je jiná* (obrys). Nabídka je stejná, ať majitel účet má, nebo nemá (B).
3. Krok 2: o tobě, heslo, kategorie → *Založit účet a požádat o předání*.
4. *„Rozhodčí {jméno} loď předá na tebe a posoudí přihlášku, obvykle do {X} dnů. Stav uvidíš
   v Mých lodích.“* → *Moje lodě*: *„předání a přihláška: čeká na rozhodčího od 5. 12.“*
   a kontakt.
Konec: *„v poháru · Přihlásit na Jarní vítr“*. Dva kroky, jedno rozhodnutí, žádný návrat a nikde
slovo nárok ani vazba.

**UC2 — Čekám a chci vědět, kde jsem (S2 → S8 → S9 → S7).** Start: registrace před třemi dny.
1. Úvod, výzva podle stavu *„LUNA: čeká na rozhodčího“* → *Moje lodě*: *„od 5. 12. · nic
   nemusíš · {rozhodčí, telefon}“*.
2. Vráceno: důvod → *Opravit a poslat znovu* → předvyplněný formulář a *Vzkaz rozhodčímu* →
   *„Posláno znovu 8. 12.“*
3. Schváleno: *„v poháru · Přihlásit LUNU na Jarní vítr“* → souhlas → *Přihlásit* → *„Až
   pořadatel přihlášku zapíše, uvidíš LUNU ve startovní listině.“* a odkaz.
Stav je odkudkoli na jedno klepnutí, ticho nikdy neznamená „nevím“ a každé čekání má datum
a člověka.

## Podmínka

1. **Řádek stavu v *Mých lodích* (datum, důvod, jeden další úkon) je hotový dřív, než vyjde
   lednová výzva.** Jinak výzva přivede nováčky do čekání naslepo a do cyklu z *Nového*.
2. **Filip určí, kdo je kontakt** v každém „ozvi se“ a „napiš rozhodčímu“: jméno a jedna cesta.
   Bez toho S5, S8–S10 a S13 zůstanou slepými uličkami, před spuštěním pošty i po něm.
