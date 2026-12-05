# PR a marketing — kolo 2

## Kde ustupuju

- **J3 „i s body z minulých let“: ustupuji jachtingu.** Chválil jsem tón (historie lodi
  zůstává), ne fakt. Body platí jen v ročníku a nováček by je četl jako náskok. Šlo by tedy
  o nesplněný slib, před kterým sám varuji v kole 1, bod 5. Dobrý pocit zachová i věta
  „Výsledky z minulých let zůstanou u lodi“ (stojí už na `registrace/page.tsx:68`).
- **F, „ročník“ ve výzvě: ustupuji 4-jazyk.** Místo „Přihlas loď do ročníku 2027“ píšu
  **„Přihlas loď do poháru 2027“**. Slovo „ročník“ zná správa, nováček zná rok.

## Kde držím

**E. Registrace ve dvou krocích, loď → účet (s 1-ergonomie, 7-psycholog, 2-design).** První
otázka má být ta, kvůli které člověk přišel: *„Jak se jmenuje tvoje loď?“*, ne heslo.
Dvoukrok nepřidává pole ani pojem, jen je přeskládá a ubere návraty (1-ergonomie: S4 i S5
dnes stojí 12 polí, u S5 bez výsledku).
- **Krok 1, Loď:** název, plachta, typ, kategorie s větou o kritériích → *Pokračovat*.
  Najde-li se podobná loď: *„FAR STAR III už v poháru jela. Je tvoje?“*, plné **Je moje,
  chci ji převzít**, obrysové *Ne, moje loď je jiná* (2-design, bod 5). Jinak rovnou krok 2.
- **Krok 2, O tobě:** jméno, příjmení, telefon, e-mail a heslo, nebo nahoře *Už máš účet?
  Přihlas se* (vyplněná loď se ponese s sebou).
- **K otázce 9-rizika:** **Je-li B ano** (převzetí i od majitele s účtem), nabídka nemusí
  nic prozradit: v obou případech stejné *Je moje* a rozdíl řeší rozhodčí. **Je-li B ne,**
  zazní v kroku 1 jen „předání téhle lodi vyřeší rozhodčí — [kontakt]“, bez slova o účtu.
- Věta pro kupce ojeté lodi se přesune nad krok 1 (dnes `registrace/page.tsx:348–351`).

**F. Krátká stálá adresa: ano.** Výzva jde na FB „Orlik Cup“, do WhatsAppu, na plakát a
říká se u baru. `/registrace` dnes vrací 404 (curl, kolo 1). Podle slovníku navrhuji
**`/prihlaska`** a `/registrace` jako přesměrování, protože lidé budou „registrace“ říkat
dál. Adresa není nový pojem, jen kratší cesta k témuž.

**F. Slovník: přidávám se ke 4-jazyk.**

| Co | Sloveso | Podstatné jméno |
|---|---|---|
| vstup do poháru | přihlásit loď do poháru 2027 | přihláška do poháru 2027 |
| regata | přihlásit loď na regatu | přihláška na regatu |
| úkon pořadatele | zapsat do startovní listiny | — |
| stůl v den regaty | potvrdit prezenci | registrace / prezence (rozhodne 5-jachting) |

Výhrada: titulek **„Chceš jet pohár?“** nechat, jen když 5-jachting potvrdí, že se tak na
Orlíku mluví, jinak „Chceš jezdit Orlický pohár 2027?“. **Pohár × série:** je-li „série“,
padá „jet pohár“ a slovník zní „přihlásit loď do série 2027“. Text výzvy proto držet na
jednom místě, aby šel přepsat najednou.

**G. Jedno pravidlo pro výzvu.** Místa: úvod, v hero pod živou větou (`page.tsx:142`), jako
plné tlačítko, jediné plné na úvodu · menu *Závodím* jako první položka (`menu.tsx:41`) ·
ročník pod podtitulkem, plné · Lodě ročníku: v prázdném stavu plné, jinak obrys (2-design).

| Pro koho (3-ux) | Co uvidí |
|---|---|
| nepřihlášený, nebo bez lodi | **Přihlas loď do poháru 2027** → `/prihlaska` |
| má loňskou loď, letos nepřihlášenou | **Přihlas {loď} do poháru 2027** → obnova |
| loď čeká nebo je vrácená | žádné tlačítko, stav *{loď} čeká na schválení* → stav lodi (shoda 1) |
| loď je v poháru | výzva zmizí, na úvodu zůstává „Další: {regata}“ |

- **Kdy zmizí:** až ročník skončí (`rocnikSkoncil`). Do té doby svítí celý rok, protože
  nováček chodí i uprostřed sezóny. Zeslabení na obrys po první regatě (2-design) mi nevadí.
- **Leden:** úvod i menu berou `rocniky[0]` (`page.tsx:49`), takže se skončeným ročníkem
  výzva nesvítí nikde. Nový pojem netřeba: `rocnikSkoncil` vrací pro ročník bez regat
  `false` (`registrace-lodi.ts:21`, `zavody.length > 0 &&`). Zveřejněný ročník 2027 výzvu
  rozsvítí sám, i když ještě nemá žádnou regatu. Stačí pravidlo **zveřejnit ročník dřív, než
  Miloš pošle výzvu**. Pojistka: `/prihlaska` bez otevřeného ročníku nemá hlásit 404, ale
  *„Přihlášky do poháru 2027 se otevřou se zveřejněním kalendáře. Loňské výsledky →“*.
- **K 2-design (úvod nemá větu):** na úvodu stačí tlačítko. Očekávání patří do první věty
  stránky přihlášky: *„Loď přihlásíš jednou za rok a na každou regatu pak jedním klepnutím.
  Než poprvé pojedeš, rozhodčí přihlášku schválí.“*

**Náhled odkazu na FB (kolo 1, bod 8) držím:** `openGraph` v `layout.tsx:19–25`, hero fotka.

## Kde jsme se shodli

Shoda 1–5 souhlasím (4 je můj bod 1). **J1–J17 souhlasím**, k J3 viz výš; J14 (antispam)
musí být hotový **dřív, než se adresa veřejně vyvěsí**.

## Nové, co vylezlo z cizích posudků

1. **Lednová výzva dnes vede do ticha** (3-ux 1). Dokud regata není vypsaná, přihláška na ni
   skončí dřív, než načte lodě (`prihlaska/page.tsx:61`), takže čekající stav v lednu nevidí
   nikdo nikde. Stovka lidí odešle formulář a nic neuvidí, a ozvou se veřejně pod Milošovým
   příspěvkem. → Shoda 1 musí být hotová **před** výzvou.
2. **Vyvěšená adresa znásobí riziko 9-rizika 7** (obsazování jmen, zahlcení fronty).
3. **Staré výsledky se jménem nového majitele** (5-jachting 2). Z doménových doplňků je to
   pro PR největší past, protože si jí první všimnou staří závodníci, tedy ti, kdo o poháru
   mluví. V bodě I ho podporuji jako „bez toho to nejde“, ale jen pro **zobrazení** jména
   v minulých ročnících.
4. **„Účet s tímhle e-mailem už existuje“** u člověka, který se k poháru nikdy neregistroval,
   protože účty sdílí celá platforma (9-rizika 7). Čte to jako „někdo se za mě registroval“.
   Vlastní organizace (J14) to vyřeší. Do té doby: *„Tenhle e-mail už u nás účet má —
   přihlas se.“*

## Use case kapitána z mého oboru

**UC-PR1 — nováček z Milošovy lednové výzvy.** *Start:* příspěvek na FB s náhledem: *„Jedeš
letos Orlický pohár? Přihlas loď na orlickypohar.cz/prihlaska — rozhodčí ji schválí a na
regaty se pak přihlásíš z mobilu jedním klepnutím.“* *Kroky:* odkaz → *Přihláška do poháru
2027* a první věta o tom, co dostane → krok 1, loď (4 pole) → *Pokračovat* → krok 2,
o sobě (5 polí) → *Založit účet a přihlásit loď* → *„FAR STAR III čeká na schválení
rozhodčím (jméno, telefon) od 12. 1.“* → *Stáhnout appku*. *Konec:* stav vidí v *Moje
lodě* i v appce a po schválení tam má *Přihlásit na {první regatu}*. *Měřítka:* příspěvek,
nadpis i stav říkají totéž slovo (přehlednost); žádná volba mezi registrací a přihláškou
(jednoduchost); 3 klepnutí, 9 polí, žádný návrat (efektivita); jméno a datum místo
„jakmile si ji projde“ (polidštění).

**UC-PR2 — kupec ojeté lodi přijde z vyhledávače.** *Start:* úvod na telefonu. *Kroky:*
tlačítko v hero → nad krokem 1 věta „Koupil jsi loď, která už pohár jela?“ → název →
*Je moje, chci ji převzít* (plné) → krok 2 → *„Žádost o převzetí FAR STAR III a přihláška
do poháru čekají na rozhodčího (jméno, kontakt). Výsledky z minulých let zůstanou u lodi.“*
*Konec:* u lodi jeden řádek se dvěma pojmenovanými čekáními (7-psycholog 2). Slepá ulička
nevznikne ani u lodi, jejíž majitel má účet (podle B).

## Podmínka

1. **Než Miloš pošle výzvu:** musí být zveřejněný ročník 2027 (stačí i bez regat), stav lodi
   v *Moje lodě* (shoda 1) a antispam (J14). Bez toho výzva přivede lidi do ticha
   a nespokojenost se ukáže veřejně.
2. **Pohár × série rozhodnout dřív, než se vyvěsí první výzva.** Je-li „pohár“, platí
   slovník výš; je-li „série“, přepsat najednou výzvu, nadpis přihlášky i náhled na FB.
   Adresa `/prihlaska` platí v obou případech.
