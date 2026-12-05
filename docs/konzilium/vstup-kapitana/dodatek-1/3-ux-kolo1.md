# UX (toky po rolích) — dodatek 1, kolo 1

Kód `fronta-a`, 5. 12. 2026 (appka `app/src/`). Časy u stolu jsou **odhad**.

## Co je dobře
- **Appka nikdy nekončí u přihlašovací zdi** (`lib/rozcestnik.ts:47–53`).
- **Páruje se kódem z webu, ne heslem v appce**, a to třemi cestami: foťák,
  galerie, opsání (`mam-kod.tsx:32–48`). QR míří na web, takže telefon bez
  appky neskončí v prázdnu (`web/app/napojeni/page.tsx`).
- **Appka smí s klíčem účtu totéž co člověk** (`web/lib/klice-uctu.ts`).
  A3 tedy potřebuje jen obrazovku nad existujícím
  `POST /ja/serie/{s}/zavody/{z}/prihlaska`, ne nové API.
- **Pořadatel u stolu umí zapsat loď a vystavit kód** (`prihlasky/[zavod]/page.tsx:633–645`).

## Co je špatně

1. **Párování počítá se dvěma přístroji, kapitán ve frontě má jen telefon
   (UC7, A1).**
   - **Nález:** QR v *Můj účet* (`muj-ucet/page.tsx:52`) svítí na telefonu,
     kterým by se měl skenovat; zbývá galerie, nebo opsat 8 znaků do 5 minut
     (`Klice/KliceUctuSprava.cs:32`). `/napojeni` nemá tlačítko do appky jako
     `/klic` (`klic/page.tsx:49`); `mam-kod.tsx` odkaz nečte, `klic.tsx:30`
     ano. Krok *Otevřít v aplikaci* z plánu pro účet neexistuje.
   - **Proč to vadí:** je to nejpomalejší krok vstupu a člověk ho dělá před
     frontou.
   - **Návrh:** `orlickypohar://napojeni?kod=` s plným *Otevřít v appce* na
     konci přihlášky, v *Můj účet* i na `/napojeni`. Appka kód uplatní sama.
     Model se nemění (týž `KlicUctu`).

2. **Účet bez lodi nevznikne a loď zapsanou u stolu si kapitán doma nepřihlásí
   (UC7, slepá smyčka).**
   - **Nález:** účet vzniká jen s lodí (`registrace/odeslat/route.ts:97`).
     Doma tak kapitán u lodi ze stolu dostane „už v evidenci“, převzetí
     a druhé čekání. Kód od stolu bez účtu nepomůže (`pripojeni/akce.ts:19`),
     pozvánku telefonu pořadatel vydat nesmí (`KliceSprava.cs:59–63`).
   - **Proč to vadí:** plán končí „dokončí doma“, a doma je zeď.
   - **Návrh:** nováček ve frontě založí účet i loď sám (UC7). Zápis hosta
     zůstane jen výjimkou bez telefonu, pak převzetí S4, které smí předat
     i pořadatel (`ZAVER.md` bod 5).

3. **Nepřihlášený v appce o poháru nic nevidí (A1). ⚠️ Zadání tvrdí, že vidí
   dlaždici a *Přihlásit se kódem*; rozcestník ve skutečnosti nevidí vůbec.**
   S jedinou dlaždicí jde rovnou do kalendáře (`rozcestnik.ts:154–156`,
   `index.tsx:74`); přihlášení je jen v nabídce (`nabidka.ts:42`) a v *Účtu*
   (`ucet.tsx:82–90`). *Moje lodě* píšou „po přihlášení na obrazovce Účet“
   (`app/lode/index.tsx:52`) a bez lodi „Vazba vzniká z přihlášky… nebo
   nárokem“ (`:61`): model, a nepravda (přihláška bez účtu je zrušená).

4. **Přihlášený kapitán mimo den regaty má v appce zase jen sledování (A2).**
   Dlaždice lodi se řídí `/lod/dnes` (`rozcestnik.ts:110–120`); jinak
   kalendář, „Zatím nic“ (`ucet.tsx:108–113`) a jen role (`lode/index.tsx:69–73`).

5. **U stolu musí nabídka odpovídat právům.** Pořadatel zápisem loď schválí
   (Rámec 3), ale přes vrácení nebo odmítnutí rozhodčího neprojde
   (`Serial/PrihlaskyRocniku.cs:116–119`). **Návrh:** řádek ukáže *„rozhoduje
   rozhodčí ({jméno})“* místo tlačítka, ne chybu po klepnutí. Fronta chybu
   nesnese.

## Průchody

**UC7 — nováček rovnou v klubovně.** Plánovaného průvodce (pořadatel píše
loď, kapitána, QR, heslo, appku, čeká na polohu) odhaduji na 4–6 min u stolu.
Většina z toho pořadatele nepotřebuje.
- **Ve frontě, na vlastním telefonu, 2–3 min:** QR na zdi „Jedeš dnes
  poprvé? Přihlas loď tady“ → `/prihlaska?zavod={dnešní}` → konec *„Ukaž
  u stolu tuhle obrazovku“* se jménem lodi a *Otevřít v appce* (bod 1).
  Appka se spáruje a posílá polohu ještě ve frontě.
- **U stolu, cíl ≤ 30 s a 2–3 K:** nahoře seznamu skupina *Z klubovny,
  čekají na tebe*. Pořadatel se podívá na člověka a loď, ověří kategorii,
  *Zapsat a schválit* (jeden úkon), startovné. Nic nepíše.
- **Mimo stůl:** řádek i karta kapitána ukážou *telefon posílá polohu · před
  5 s*. Kdo nemá appku nebo data, odejde zapsaný a pořadatel to vidí.
  U stolu se na pípnutí nečeká.
- **Známá loď:** přihlášená předem → najít, *Potvrdit prezenci*, 1–2 K, ~5 s.
  Schválená, ale nepřihlášená → ve frontě *Přihlásit {loď} na {regata}*
  (A3), u stolu pak totéž.
- **Měřítka:** přehlednost (obrazovka „ukaž u stolu“), jednoduchost
  (pořadatel nic nepíše), efektivita (psaní a čekání ve frontě), polidštění
  (kapitán ví, co ukázat, a nic nedodělává).

**A1 — nováček poprvé v appce.**
V *Sledování* navrch karta *„Jezdíš pohár? Přihlásit loď do poháru 2027“*
(dokud ročník neskončil) a malé *Už máš účet? Přihlásit se* → `/prihlaska`
jako přihlašovací relace prohlížeče s návratem → formulář jen na webu → web
vystaví kód a vrátí `orlickypohar://napojeni?kod=` → appka přihlášená,
karta *čeká na rozhodčího*.

Celkem 1 K + formulář + 0 K na návrat. *Přihlásit se* jde stejnou cestou,
*Mám kód* zůstane pro dva přístroje.

**A2 — přihlášený kapitán.**
Dlaždice *Moje loď* podle **stavu**, ne dneška: štítek (komponent a slova
jako web) a *Co teď*; sama se otevře rovnou (`rozcestnik.ts:139–141`).
Vráceno: důvod a *Doplnit na webu*. *Účet* odkáže sem, ne „Zatím nic“.

**A3 — přihláška na regatu z appky.**
- *Co teď: Přihlásit {loď} na {regata}* → jedna obrazovka (loď vybraná,
  kormidelník předvyplněný, souhlas) → *Přihlásit*. 3 K.
- Karta pak *čeká na zapsání* → *ve startovní listině*.
- Souhlas musí mít **stejnou verzi znění** jako web. Kontrola
  `tools/kontrola-souhlasu.py` hlídá jen webový soubor, appka musí pod ni.
- Po rozpravě táž věta jako na webu (`PrihlaskySprava.cs:391–392`)
  s kontaktem.

**Dělba web × appka:** souhlasím. Návrat do appky přes kód vystavený na
konci (cookie prohlížeče se do appky nepřenese); posádka, oprava a správa
lodi jen na webu s *Otevřít na webu* — jedna obrazovka na úkol.

## Co bych potřeboval vědět
- **Filip:** smí web na konci přihlášky sám vystavit kód k napojení a předat
  ho appce odkazem (5 min, jednou)?
- **9-rizika:** QR na zdi vede na veřejnou přihlášku. Stačí J14, nebo ho
  omezit na den regaty?
- **1-ergonomie:** ověřit ≤ 30 s u stolu proti skutečné frontě.
- **Filip:** push na telefony napojené na účet? `Zarizeni` účet nezná
  (`Upozorneni/Zarizeni.cs:16`), šlo by o malou změnu modelu.

## Čeho se nedotýkám
Vzhled karty a QR na zdi (2-design), znění (4-jazyk), průvodce pořadatele
jako celek (budoucí role rozhodčí/pořadatel), startovné.
