# UX — kolo 1

## Co je dobře

- **Jeden úkon nad regatou místo podpisu po rozjížďkách.** Odpovídá tomu,
  jak den doopravdy běží (voda → přístav → klubovna → vyhlášení), a bere
  rozhodčímu úkony z chvíle, kdy na ně nemá ruce.
- **Server u každé nesplněné podmínky řekne větu proč** (vzor
  `Protesty.ProcNejdePodepsat`, `Protesty.cs:96-109`). Uznání má víc
  podmínek než dnešní podpis, takže bez vět by tlačítko bylo hádanka.
- **Uznání ukládá kdo a kdy** (podpis dnes ne, `VysledkySprava.cs:255-256`).
  Bez toho se spor „kdy to platilo" nedá rozhodnout.
- **Automat po dvou dnech dál zavírá a neuznává** (`Uzavirani.cs:14-21`).
  Zavřít z hodin lze, prohlásit „protesty jsou vyřízené" z hodin ne.
- **Konec dne z vody zůstává** a nic se na něj nenabaluje; má hotové
  chybové stavy (`KonecDne.cs:169-180`).

## Co je špatně

1. **Uzavření rozjížďky jako samostatný krok vrací smyčku revize do
   klubovny.**
   - **Nález** — Bod 2 nechává přechod `Navrzeno → Schvaleno` jako krok
     rozhodčího po každé rozjížďce a bod 2 i 4 říkají, že rozhodnutí
     protestu se zapíše „přes revizi". Pro každou rozjížďku dotčenou
     protestem to v klubovně znamená: *Vrátit k revizi* s důvodem →
     upravit zápis → znovu uzavřít → teprve pak uznat regatu. Rozhodčí
     přitom zapisovat smí (`Pomocnik.cs:158-159`, `rozhodci` je
     v podmínce), takže bez zámku by DSQ zapsal rovnou.
   - **Proč to vadí** — Tři úkony navíc na každý vyřízený protest, jeden
     s povinným důvodem, v klubovně pod tlakem lidí u stolu: „úkon navíc",
     jen o hodinu později. A na vodě přibude klepnutí (otázka 2).
   - Důvod pro zámek z návrhu („aby čísla nikdo z vody mezitím
     nepřepsal") už pokrývá kód: pozdní sada z jiného telefonu narazí na
     revizi sady (`Zapis.cs`, `RevizeNesedi`), start po konci dne server
     odmítne (`KonecDne.ProcNejdeStartovat`) a souběh s uznáním zavře
     `FOR UPDATE` (bod 6).
   - **Návrh** — **Uzavření rozjížďky jako úkon pro člověka vypustit.**
     Zápis zůstane otevřený až do uznání; uznání v téže transakci přepne
     všechny počítané rozjížďky na `Schvaleno` (hodnota enumu zůstává,
     API se nemění). Tím odpadá otázka 2 i jedno z pěti „uzavření"
     (otázka 4). `KRevizi` uznání dál blokuje.

2. **Vícedenní regata se dá uznat v sobotu večer.**
   - **Nález** — Podmínky bodu 1 jsou „nic se nejede, nic není otevřené,
     2 h od posledního dojezdu". V sobotu ve 20:00 dvoudenní regaty
     platí všechny tři. Návrh neříká, co se stane, když se v neděli po
     uznání ohlásí další rozjížďka.
   - **Proč to vadí** — Regata vstoupí do seriálu se sobotními čísly a pak
     ji nedělní rozjížďka potichu odzná, nebo se přidá do uznané. Ani jedno
     rozhodčí nevybral.
   - **Návrh** — Podmínkou uznání je **konec regaty**: platný konec dne
     s `KonecDneRegataKonci` (`KonecDne.JePosledniDen`, `Plati`), nebo
     regata už `Odjety`. Ohlášení rozjížďky u uznané regaty server
     odmítne větou „Regata je uznaná. Další rozjížďka jde až po zrušení
     uznání." Lhůty po dnech jsou otázka pro jachting.

3. **Oprava po uznání je skrytý následek obyčejného tlačítka.**
   - **Nález** — Bod 4: vrácení rozjížďky k revizi „zruší uznání regaty".
     Ve správě je *Vrátit k revizi* rozbalovač u každé rozjížďky
     (`web/app/sprava/[serie]/vysledky/[zavod]/page.tsx:683-707`).
   - **Proč to vadí** — Úkon na jedné kartě rozjížďky by tiše vyndal celou
     regatu ze seriálu a vrátil všechny rozjížďky do předběžných. Kdo
     opravuje překlep v jednom čísle, to z tlačítka nevyčte.
   - **Návrh** — Vlastní úkon **Zrušit uznání** nad regatou, s povinným
     důvodem a druhým klepnutím, které řekne následek
     (vzor `app/sprava/druhe-klepnuti.tsx`): „Regata bude zase předběžná,
     do pořadí poháru se počítá naposled uznaná podoba." *Vrátit
     k revizi* je u uznané regaty schované a místo něj stojí věta „Nejdřív
     zruš uznání regaty." Dva kroky schválně: oprava po uznání je
     výjimka, ne běžná cesta.

4. **Uznat jde i regatu, ve které se nic nejelo.**
   - **Nález** — `Protesty.Limit` vrací `null`, když nikdo nedokončil
     (`Protesty.cs:62-64`), a `ProcNejdePodepsat` pak nebrzdí
     (`Protesty.cs:96`). Přeneseno na regatu: všichni DNF, nebo všechny
     rozjížďky zrušené → lhůta „neběží" → uznat jde hned.
   - **Proč to vadí** — Prázdná regata vstoupí do seriálu a obejde ochranu,
     kterou má automat (`Uzavirani.cs:23-30`).
   - **Návrh** — Podmínka „aspoň jedna počítaná rozjížďka s dojezdem".
     Jinak věta: „V regatě se nedojela žádná rozjížďka, takže není co
     uznat. Nekonala-li se, zruš ji v kalendáři."

5. **Regata bez rozhodčího nemá nikoho, kdo by o ní věděl.**
   - **Nález** — Otázka 5: Izolepu a Vánoční uzná rozhodčí ročníku
     dodatečně z webu. Automat neuznává a nikdo neupomíná (bod 5).
   - **Proč to vadí** — Neuznaná regata zůstane mimo seriál natrvalo
     a pozná se to až z pořadí poháru.
   - **Návrh** — Do přehledu ročníku pro rozhodčího řádek **„Čeká na
     uznání"** s regatou a stářím („Izolepa, odjetá před 3 dny"); pořadatel
     místo tlačítka větu „Výsledky uzná rozhodčí ročníku." Není to upomínka
     do telefonu, rámec bod 3 platí dál. Správce uznat smí už teď, protože
     `Rozhodci` pokrývá (`Identita/Prava.cs:82`); ať je to vědomá záloha
     pro Milošovu nepřítomnost, ne náhoda.

6. **Podmínky uznání musí být vidět všechny najednou, ne první chyba.**
   - **Nález** — Bod 1 popisuje vracení věty po podmínkách; dnešní stránka
     ukazuje stav po kartách rozjížděk (968 řádků, každá karta s podpisem,
     lhůtou, publikací, pohárem a revizí).
   - **Proč to vadí** — Na 390 pt: klepnout, přečíst „rozjížďka 3 má
     otevřený zápis", hledat kartu, vrátit se, dostat větu o lhůtě. Každá
     podmínka = jedno kolečko.
   - **Návrh** — Nad kartami rozjížděk jeden blok **Uznání regaty**:
     seznam podmínek se stavem každé (✓ / ✗ s odkazem na rozjížďku),
     lhůta jako čas „do 17:42", zkrácení lhůty hned pod ní a tlačítko,
     které je aktivní až při splnění všeho. Server tytéž věty vrátí jako
     pojistku.

7. **Předběžné výsledky ručně jsou úkon mezi rozjížďkami (otázka 6).**
   - **Nález** — Bod 3 nechává publikaci po rozjížďkách ruční
     (`VysledkySprava.cs:343-388`).
   - **Proč to vadí** — Odporuje měřítku zadání; web zůstane prázdný.
   - **Návrh** — Pustit předběžné automaticky ve chvíli, kdy je rozjížďka
     `Dokoncena` (*Ukončit rozjížďku* v cílovce, `cil.tsx:592-632`),
     **bez pushe**. Push jeden, při uznání. Ruční *Stáhnout z webu*
     zůstává. (Že push po rozjížďce nikomu nechybí, je dojem, ne měření —
     posoudí psycholog.)

8. **Zaškrtávátko „protesty vyřízené" (otázka 7) je obřad.**
   - **Nález** — Aplikace protesty nezná (`Protesty.cs:8-14`), takže
     zaškrtnutí nic neověří.
   - **Proč to vadí** — Vždycky zaškrtnuté políčko je klepnutí bez informace.
   - **Návrh** — Žádné políčko. Věta v druhém klepnutí uznání: „Tím
     prohlašuješ, že protestní lhůta uplynula a podané protesty jsou
     rozhodnuté." Jedno klepnutí s významem místo dvou bez něj.

## Co bych potřeboval vědět

- **Jachting:** Počítá se protestní lhůta u vícedenní regaty od poslední
  rozjížďky dne, nebo celé regaty? A vyhlašuje se u dvoudenní regaty
  v sobotu něco oficiálně?
- **Rizika:** Stačí revize sady a `FOR UPDATE` jako ochrana zápisu mezi
  koncem dne a uznáním, když vypustím uzavření rozjížďky (nález 1)?
  Hlavně pozdě doručená fronta z telefonu pomocníka.
- **Rizika:** Počítat seriál během zrušeného uznání z naposled uznané
  podoby (otázka 3) znamená uložit snímek. Unese to schéma aditivně?
- **Jazyk:** Když „uzavření rozjížďky" zmizí, sedí na úkon nad regatou
  „uznání výsledků", nebo spíš „vyhlášení"?
- **Design:** Jak se na webu a tabuli odliší regata „opravuje se"
  (uznání zrušené, seriál drží starou podobu) od obyčejně předběžné?
- **Filip:** Má rozhodčí ročníku vidět regaty čekající na uznání i mimo
  stránku správy regaty — tedy v přehledu ročníku (nález 5)?

## Čeho se nedotýkám

- Výklad ZPJ, délka a počítání lhůty po dnech — jachting.
- Počet klepnutí a velikost cílů na vodě — ergonomie.
- Vizuální odlišení předběžných a uznaných čísel, barvy, štítky — design.
- Názvy úkonů a vět kromě funkčního obsahu vět v návrzích výš — jazyk.
- Snímek seriálu, outbox pushe, import a otisk ročníku — rizika.
- Jak předběžná čísla a push působí na závodníky — psycholog.
