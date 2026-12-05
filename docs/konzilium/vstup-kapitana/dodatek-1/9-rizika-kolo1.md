# Bezpečnost a rizika — dodatek 1, kolo 1

Čteno v kódu 5. 12. 2026; časy jsou odhad. Pojistky níž stůl nezpomalí, spíš zrychlí.

## Co je dobře
- **Kód k napojení je jednorázový, 8 znaků, platí 5 minut a vystavením nového zanikne starý**
  (`Klice/KliceUctuSprava.cs:32, 37–40, 69–73`). QR míří na web, ne na `orlickypohar://`
  (`lib/klice-uctu.ts:51–61`).
- **Appka už má systémový prohlížeč** (`app/package.json:10, 37`), takže prohlížeč uvnitř
  appky jde postavit bez WebView.
- **Fotky se přepočítají bez EXIF a GPS** (`Fotky/Zpracovani.cs:99–105`).
- **Zápis u stolu = schválení** (Rámec 3) sedí: rozhodčí člověka vidí.

## Co je špatně

**1. Plánovaný průvodce ukazuje frontě tajemství (UC7, krok 3 a 4).**
- **Nález** — `docs/VSTUP-LODI.md`, *Nová loď u stolu*: „pořadatelova obrazovka ukáže QR,
  kapitán ho načte… heslo si napíše sám“. Ten QR je odkaz, kterým se nastavuje heslo účtu,
  a kdo ho otevře první, má účet. Totéž platí pro QR k napojení appky: komentář
  `KliceUctuSprava.cs:25–31` sám říká „kdokoliv kolem si ho vyfotí přes rameno… na druhé
  straně celý účet“. Pět minut ve frontě je na to dost.
- **Proč to vadí** — *Scénář:* tablet pořadatele stojí čelem k frontě. Druhý v řadě si QR
  vyfotí, otevře ho dřív a nastaví heslo cizímu účtu. Nebo spáruje svůj telefon a bude
  přihlašovat cizí loď.
- **Návrh** — Tajemství smí téct jen **z kapitánova telefonu k pořadateli**, nikdy z obrazovky
  pořadatele k frontě. Účet si kapitán založí sám ve frontě a appku spáruje na vlastním
  telefonu (bod 5). Pořadatel u stolu jen naskenuje QR kapitánovy přihlášky (bod 2). Ten nese
  jen číslo přihlášky, žádné tajemství; oprávnění dává pořadatelovo přihlášení.

**2. U stolu se schvaluje podle jména, a to je pomalé i nebezpečné (UC7).**
- **Nález** — Průvodce v kódu není. Dnešní správa regaty hledá loď výběrem ze seznamu (*Přihlásit
  loď*). Při samoobsluze bude ve frontě víc čekajících přihlášek najednou a zápis u stolu je
  schválení (Rámec 3). Klepnutí na špatný řádek schválí cizí přihlášku.
- **Proč to vadí** — *Scénář:* ve frontě si někdo zaregistruje loď na jméno kapitána, který
  stojí za ním (účet bez potvrzeného e-mailu jde založit na kohokoliv, kolo 1 bod 9). Pořadatel
  hledá „Novák“, klepne na první řádek a schválí podvrh. Hledání jménem stojí odhadem
  10–20 s na kapitána a ve frontě se ta doba násobí.
- **Návrh** — Konec samoobsluhy ukáže velký název lodi a QR přihlášky. Pořadatel ho naskenuje
  fotoaparátem svého telefonu (odhad 3–5 s, 1 klepnutí), otevře se přesně ten řádek a pořadatel
  porovná fotku lodi a člověka. Bez skeneru (vybitý telefon) hledá jménem a řádek ukáže konec
  telefonního čísla. Kapitán ho řekne nahlas.

**3. Limit na IP z antispamu zablokuje frontu v klubovně (UC7).**
- **Nález** — Závěr bod 14 a moje kolo 1 chtějí limit na IP u registrace a mezikroku. Klubovna
  ale sdílí jednu adresu přes Wi-Fi (NAT) a mobilní operátoři taky (CGNAT). Dvacet lidí za deset
  minut z jedné adresy je přesně to, co limit zastaví.
- **Proč to vadí** — Pojistka proti robotům by v sobotu ráno odstavila samoobsluhu a celá fronta
  by skončila u stolu s ručním zápisem. Fofr by se tím obrátil.
- **Návrh** — Limit nastavit na nárazy, ne na tempo jednoho člověka. QR v klubovně ponese
  denní značku regaty (`?zavod=…&den=…`), která limit na ten den a tu regatu zvedne. Strop tří
  čekajících lodí na účet a past bez JS platí dál. Značka je veřejná, a nevadí to, protože
  zvedá jen limit, nic neschvaluje.

**4. Předání lodi u stolu je nejlepší místo pro podvod (UC7 × S4, S5).**
- **Nález** — *Předat a schválit* je jeden úkon s druhým klepnutím, u S5 jen pro rozhodčího
  (závěr bod 5). U stolu na něj tlačí fronta a pojistka „rozhodčí zavolá dosavadnímu majiteli“
  (závěr bod 4) se tam dělá nejhůř.
- **Proč to vadí** — *Scénář:* „Koupil jsem ji od Petra minulý týden, jinak nepojedu.“ Za ním
  čeká deset lidí a rozhodčí klepne. Předání se dá vrátit, ale výsledky téhle regaty už
  ponesou nového majitele.
- **Návrh** — U stolu předat jen tehdy, když dosavadní majitel stojí vedle nebo zvedne telefon.
  Jinak pořadatel loď zapíše **na tuhle regatu jako hosta** (Rámec 1, hlavní závěr) a žádost
  o převzetí rozhodne rozhodčí mimo stůl. Kapitán závodí, stůl jede dál, nic nevratného se
  nestane.

**5. „Otevřít v aplikaci“ s kódem přes `orlickypohar://` může odchytit cizí appka (A1, UC7).**
- **Nález** — Vlastní schéma (`app/app.json:8`) nám nepatří výhradně. Na Androidu si ho
  zaregistruje i jiná appka, na iOS není určené, která appka ho dostane. Kód v odkazu je kód
  k celému účtu. Dnes to nehrozí jen proto, že QR vede na web (`klice-uctu.ts:51–61`).
- **Návrh** — Párování na stejném telefonu začne v appce. Appka vyrobí tajemství a otevře
  `/prihlaska` v auth session s jeho otiskem. Web vydá kód vázaný na otisk a appka ho uplatní
  i s tajemstvím, jako u PKCE. Model se změní o jeden sloupec u `NapojeniUctu`.

**6. Prohlížeč uvnitř appky jen systémový, nikdy WebView (A1, A3).**
- **Nález** — Ve WebView by appka viděla heslo, které kapitán píše, chyběla by adresní řádka
  a správce hesel by nefungoval. Kapitán by se naučil psát heslo do okna bez adresy, a na tom
  stojí phishing.
- **Návrh** — Jen `WebBrowser.openAuthSessionAsync` (Custom Tabs / ASWebAuthenticationSession,
  RFC 8252) a návrat přes bod 5.

**7–10. Menší, ale nevratné.**
- **7. Přelepený QR na zdi** (zadání dodatku) vede na kopii stránky, která sbírá hesla. *Návrh:*
  QR na stojánku u pořadatele, ne na zdi bez dozoru; pod ním krátká adresa textem. Samoobsluha
  se nikam nepřihlašuje, jen zakládá. Kdo se ptá na heslo k existujícímu účtu, je podvrh.
- **8. Fotka lodi by skončila na veřejné adrese** (`Fotky/Uloziste.cs:18`,
  `FotkyNastaveni.VerejnaAdresa :59`), Rámec 2 přitom říká neveřejná. *Návrh:* soukromá
  předpona a vydávání přes API s kontrolou role, nebo krátce platná podepsaná adresa.
- **9. Bez telefonu se u stolu účet nezakládá.** Průvodce dovoluje kroky „přeskočit“. Kdyby
  pořadatel založil účet za kapitána, znal by e-mail i první heslo. *Návrh:* loď zapsat bez účtu,
  jako hosta nebo z importu. Účet si kapitán založí doma a loď převezme cestou S4.
- **10. Ztracený telefon = trvalý přístup k lodi.** Klíč k účtu nemá lhůtu
  (`Klice/KlicUctu.cs:79`) a přihláška z appky (A3) jsou tři klepnutí. *Návrh:* na kartě účtu
  „Spárované telefony“ s časem a *Odpojit*. Lhůta by jen přidala opakované párování.

## Průchody, jak mají vypadat (rizikově)
**UC7 nová loď.** *Ve frontě (kapitánův telefon):* QR na stojánku → `/prihlaska?zavod=…&den=…`
→ loď, znak, fotka, o tobě, heslo → *Odeslat* → „Ukaž u stolu“ (velký název lodi a QR přihlášky)
a pod tím *Stáhnout appku* a *Spárovat tenhle telefon* (bod 5). *U stolu:* sken (3–5 s) →
pohled na člověka a fotku → kategorie → *Zapsat a schválit* → startovné. Odhad 20–30 s a 2–3
klepnutí. S převzetím (bod 4) buď host, nebo telefonát. *Mimo stůl:* appka a první poloha.
**UC7 známá a předem přihlášená loď.** Kapitán ukáže QR z *Moje lodě* nebo z appky → sken
→ *Potvrdit prezenci*. Nic se nepíše a nikdo se neplete s jinou lodí stejného jména.
**A1.** Dlaždice *Jezdím pohár* → systémová auth session na `/prihlaska` → konec → návrat
do appky s vázaným kódem → přihlášený, karta „čeká na rozhodčího“. Žádný QR, nic se neopisuje.
**A2.** Stav jen ke čtení z týchž dat jako *Moje lodě*, plus řádek „Tenhle telefon je spárovaný
s účtem {jméno} · Odpojit“.
**A3.** Loď je vybraná, kormidelník předvyplněný → souhlas → *Přihlásit*. Server ověří totéž
co z webu (`PrihlaskaKapitana.cs`), appka nedostane žádné právo navíc.

## Co bych potřeboval vědět
- **Filip:** Je v klubovně Wi-Fi poháru, nebo jsou všichni na datech? Podle toho se nastaví limit (bod 3).
- **1-ergonomie:** Sedí odhad 3–5 s na sken proti hledání jménem? Má pořadatel telefon s fotoaparátem?
- **5-jachting:** Jak často zazní v klubovně „koupil jsem ji minulý týden“ (bod 4)?

## Čeho se nedotýkám
Rozvržení obrazovek a počet polí (1-ergonomie, 2-design), texty (4-jazyk), celý průvodce
pořadatele (budoucí role rozhodčí/pořadatel; pojmenoval jsem jen sken a směr toku tajemství),
startovné, push a pošta.
