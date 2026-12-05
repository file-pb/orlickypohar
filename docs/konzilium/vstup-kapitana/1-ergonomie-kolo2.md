# Ergonomie ovládání — kolo 2

Jednotky z kola 1 (**K** klepnutí, **P** pole, **H** hledání, **N** návrat). Hlavní
cesty dnes stojí **S2 = 2 K + 7 P** a **S7 = 4 K**; návrh, který je zdraží, neprojde.

## Kde ustupuju

**E — dvoukrok pro všechny stahuju.** Každému bez podobné lodi by přidal 1 K
a obrazovku (S2 by stála 3 K + 7 P). Místo toho **jeden formulář, druhý krok jen
při shodě**:
- Pořadí **Loď nahoře, O tobě dole**. Kupec ojeté lodi narazí na shodu dřív,
  než píše hesla (8-pr 5).
- Při shodě se ukáže obrazovka **jen s rozhodnutím**: *Je moje — požádat
  o převzetí* je plné tlačítko (2-design 5), *Moje loď je jiná* obrys. Ostatní
  pole čekají v httpOnly cookie (J9).
- Hesla se píšou až po rozhodnutí, a jen jednou. Tím zmizí past, kdy *Je moje*
  nad prázdnými hesly skončí chybou „Vyplň heslo“ (`odeslat/route.ts:94`).

Cena: S2 se nemění. S4 klesne z 3 K + 12 P (s chybou) na 3 K + 9 P bez scrollu.
**E/S5 — „majitel má účet“ nemusíme prozradit, pokud projde B** (převzetí i od
majitele s účtem). S4 a S5 pak mají stejnou obrazovku a ubude jedna věta
i jedno rozhodování. Pokud B neprojde, rozhodne 9-rizika. Pro ergonomii platí
jen jedno: S5 se musí poznat **před** založením účtu (`odeslat/route.ts:97`).

**D — než bude oprava, *Vrátit* schovat (3-ux).** Věta „kapitánovi nic nepřijde“
(4-jazyk) nechá ve frontě stav bez dalšího kroku. Je to přechod, ne druhá cesta.

## Kde držím

**A — jedno místo, *Moje lodě*, podle úkolů.** „Moje přihlášky“ zvlášť ne:
každá kontrola stavu by stála jedno H navíc a e-mail by měl dvě místa, kam
vést. Kostra stránky:
1. **S jednou lodí rovnou detail.** Dnes vede přes *posádka a kód →*
   (`moje-lode/page.tsx:181`), tedy +1 K. Seznam lodí až od dvou.
2. **„Co teď“ nahoře.** Štítek stavu v poháru (paleta `.stitek-prijeti`), od kdy,
   kdo rozhoduje a jeho `tel:`. Pod tím **jeden hlavní úkon** podle stavu:
   čeká → „nic nemusíš“ · vráceno → důvod a *Opravit a poslat znovu* · v poháru →
   *Přihlásit na {nejbližší regata}* nebo stav přihlášky na ni · loňská →
   *Přihlásit do poháru 2027* · převzetí → „předání: čeká na rozhodčího“.
   Sem patří i cizí žádosti o připojení, protože čekají na kapitána.
3. **Kdo se mnou jezdí** — jeden seznam lidí s účtem i bez. U každého role,
   appka a kdy naposled poslal polohu. Úkony se otevřou klepnutím na jméno
   (`details`), *Odebrat* je mezi nimi poslední.
4. **Pozvat do posádky** — jedno tlačítko, jeden QR. Účet, nebo jen telefon,
   zvolí pozvaný sám, protože on ví, jestli účet má. Kapitánovi zmizí
   rozhodování *Vystavit kód* (`:284`) vs. *Vystavit pozvánku* (`:310`). Jestli
   to jde bez změny modelu, ověří 3-ux.
5. **Výjimky dole:** vypnout sledování, odebrat klíč. **Neschválená loď:**
   oddíl 4 je vidět, ale zamčený s větou proč (9-rizika 8).

Kontrola stavu: 2 K odkudkoli, 0 H. Dnes 2–3 K jen u vypsané regaty, v lednu nikde.

**C — jeden úkon *Předat a schválit*.**
- Je za druhým klepnutím s větou následku od 9-rizika („Loď X přejde na účet Y,
  Z k ní ztratí přístup“). +1 K jen u převzetí, protože to mění majitele.
- Kategorie se volí ve stejném formuláři jako dnes (`page.tsx:325–336`).
- Protějšek: jediné *Zamítnout převzetí i přihlášku*, s důvodem. Dva
  samostatné úkony dnes dovolí nesmyslné kombinace (3-ux 3).
- *Vrátit převzetí* je výjimka v řádku lodi, také za druhým klepnutím.
  Převzetí se počítá do *Co teď*.
- **Smí pořadatel i rozhodčí.** Co rozhodl rozhodčí, pořadatel nepřepíše
  (Rámec 4). Kdyby to smělo jen rozhodčí, loď by v klubovně bez něj nejela.
  Tlačítko `.tlacitko` mimo `.stavy button` (2-design 3), aspoň 44 px.

**D — opravu postavit.** Otevře se z „Co teď“ (2 K) jako předvyplněný formulář
s důvodem nahoře. **Kapitán smí změnit kategorii a typ a doplnit chybějící
plachtu.** Název a už zapsanou plachtu mění rozhodčí (5-jachting 4). Celkem
2 K + 1–2 P + *Poslat znovu*. To pokryje běžný důvod vrácení, chybějící údaj.

**G — pravidlo výzvy.**
- **Kde:** úvod (hero, plné tlačítko), první položka *Závodím* v menu, ročník
  pod podtitulkem. K otázce 2-design: tam je to podle CSS ~400 pt, tedy v první
  obrazovce 390 × 844 a v dosahu palce. Souhlasím.
- **Text podle stavu (3-ux):** nepřihlášený *Přihlásit loď do poháru 2027* ·
  s loňskou lodí *Přihlásit {loď} do 2027* (1 K rovnou do obnovy) · čekající
  *{Loď}: čeká na schválení* → Moje lodě · schválený nic.
- **Kdy:** od zveřejnění do konce ročníku. **V lednu bez zveřejněného ročníku**
  tlačítko na úvodu zmizí. Menu a `/registrace` (8-pr) zůstanou a řeknou
  „Přihlášky do poháru 2027 se otevřou se zveřejněním kalendáře“. Adresa
  z Milošovy výzvy nesmí vést na 404.

**I — cena polí.** *Kormidelník* předvyplněný stojí v běžném případě 0 P:
**hned**, jde o správnost startovky. *Moje / půjčená* je +1 rozhodnutí pro
každého v S2: **později**, a jako odkaz. *Povinný typ* je +1 P všem: **ne**,
stačí věta s kritériem kategorie (0 P). Přejmenování a slučování kapitána nic
nestojí: **později**, kromě zamčení názvu v D.

## Kde jsme se shodli
Body 1–5 moderátora beru. U bodu 4 platí pravidlo G: menu je na mobilu
důležitější než hero (2 K odkudkoli). **S J 1–17 souhlasím.** Pravidlo J5 ať
platí i pro zaškrtávátko souhlasu (`prihlaska/page.tsx:204`).

## Nové, co vylezlo z cizích posudků
- **3-ux:** v lednu je stav neviditelný, takže A blokuje už cestu A.
  **2-design 3:** `.stavy button` přebíjí `.tlacitko`, stejné místo jako můj bod 10.
- **4-jazyk 4:** *Zapomněl jsem heslo* zadarmo odstraní H v S13. **9-rizika 11:**
  po vypršení cookie ~10 P znovu bez vysvětlení; E cestu přes cookie prodlužuje,
  takže J8 je nutné.

## Use case kapitána z mého oboru
**UC-K1 Nová loď poprvé** (start: `/registrace` na mobilu)
1. Formulář: loď nahoře, o sobě dole → *Založit účet a přihlásit loď*:
   **1 K + 7 P**. Při shodě: rozhodnutí → hesla → odeslat (+2 K).
2. Konec v *Moje lodě*: „Pohár 2027: čeká na rozhodčího {jméno, tel} od 5. 12.
   — nic nemusíš“ a *Stáhnout appku*. **0 H.**
3. Po schválení se tamtéž (i v appce) objeví *Přihlásit na {regata}*. **1 N,
   vždy na totéž místo.**

Dnes 2 K + 7 P + návrat bez cíle → **2 K + 7 P + 1 N s cílem.**
**UC-K2 Další regata** (schválený kapitán, odkudkoli)
1. ⋮ → *Moje lodě* (2 K) → *Přihlásit na Jarní vítr 12. 4.* (3 K).
2. Kormidelník je předvyplněný, zaškrtnout souhlas (4 K) → *Přihlásit* (5 K).
3. „Čeká na zapsání“ se ukáže ve stejném řádku, na startovku chodit netřeba.
   Proti cestě přes *Další:* (4 K) o 1 K víc, zato pro kteroukoli vypsanou regatu.

## Podmínka
1. **A musí být hotové dřív, než výzva dostane tlačítko na úvodu a v menu (G).**
   Jinak přivede víc lidí do čekání bez dalšího kroku.
2. **Žádná změna nezdraží hlavní cesty:** S2 nad 2 K + 7 P, S7 nad 5 K. Výjimkou
   je jen krok, bez kterého průchod nejde projít vůbec.
