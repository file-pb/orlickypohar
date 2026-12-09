# 9-rizika — kolo 1

## Co je dobře
- **Brána uznání stojí na serveru a vrací podmínky jako data** (`Uznani.cs:217-278`,
  `GET …/uznani` → `podminky`, `jdeUznat`). Průvodce nemusí nic počítat sám a nemůže
  slíbit „uznat“, když server řekne ne. Je to vzor pro každou další kontrolu dne.
- **Uznání jde vzít zpět s důvodem a se stopou** (`UznaniSprava.cs:228-242`,
  `UdalostUznani.VzatoZpet`). Nejdražší úkon dne je vratný, takže tlak na rozhodčího
  u uznání je nižší, než vypadá.
- **Konec dne a uzavření regaty běží pod zámkem řádku** (`KonecDneSprava.cs:29-30`,
  `ZamekRegaty`), opakované volání nic nepřidá (`KonecDneEndpoints.cs:92`). Dvojí
  klepnutí z webu i appky naráz nic nerozbije.
- **Automat uzavírá, nepodepisuje, a prázdnou regatu nechá stát** (`Uzavirani.cs:15-28,
  94-104`). Robot nevyrobí „odjeto“ bez výsledků.
- **Start po konci dne server odmítne větou** (`KonecDne.cs:245-258`). Zastaralá obrazovka
  nepustí start, který už neplatí.

## Co je špatně

1. **Nález** — Rozprava je jedno klepnutí bez druhého a **listinu zamyká navždy**.
   `PoRozpraveAsync` je „existuje u regaty jakékoli okno“ (`PrihlaskySprava.cs:719-721`),
   okno se nedá smazat a docstring to říká výslovně: *„Odemknout zpátky to nejde ani jednou
   cestou“* (`PrihlaskySprava.cs:716`). Tlačítko na webu je holý `<button>` bez
   `druhe-klepnuti.tsx` (`tracker/[zavod]/page.tsx:247-261`) a jeho text zmiňuje jen
   „zamkne nastavení“ (`page.tsx:245`), ne listinu. Ani věta následku, kterou navrhly
   Lodě živě (`lode-zive/ZAVER.md:177-178`), listinu nejmenuje.
   **Proč to vadí** — průvodce z rozpravy udělá **velké rozsvícené tlačítko „na řadě“**.
   Pořadatel, který si v pátek večer „zkusí, jestli tracker jede“, tím na sobotu zavře
   prezenci: pozdní loď už zapíše jen rozhodčí, a ten bývá na place (`PrihlaskySprava.cs:398`).
   Druhý následek: počítadlo `Den` (`OknaSprava.cs:95`) poskočí a „Den 2 z 2“ bude lhát.
   **Návrh** — otevření dne v průvodci jen druhým klepnutím a věta následku musí
   jmenovat **všechny tři zámky**: listina (jen rozhodčí), viditelnost, telefony nahrávají.
   K tomu otázka na Filipa níž (vrácení omylem otevřeného dne).

2. **Nález** — Rozprava nekontroluje stav ani datum regaty. `OtevriAsync`
   (`OknaSprava.cs:82-116`) nesáhne na `StavZavodu` ani na `Datum`; otevře okno nad
   plánovanou, zrušenou i loňskou regatou.
   **Proč to vadí** — v průvodci, který je jeden pro celý ročník, je klepnutí na špatnou
   regatu realistický omyl (dvě zastávky téhož víkendu). Následek je bod 1, nevratně,
   u cizí regaty.
   **Návrh** — **brání** jen to, co je skoro jistě omyl: regata zrušená nebo nevypsaná,
   a den mimo `Datum…DatumKonce` (±1 den kvůli 24hodinovce). Rozhodnutí na serveru,
   průvodce jen ukáže větu.

3. **Nález** — Fáze dne odvozená z okna lže, protože **start okno nepotřebuje**.
   `ProcNejdeStartovatAsync` vrací `null`, kdykoliv neplatí konec dne
   (`KonecDneSprava.cs:244-253`); procedura ani padlý start se na okno neptají.
   **Proč to vadí** — den bez rozpravy: rozjížďky `Probiha`, listina zamčená startem
   (`PrihlaskySprava.cs:721`), ale okno žádné → telefony **nenahrávají** a průvodce podle
   `oknoBezi` stojí na „Příprava / otevři den“. Ukazuje špatnou fázi a mlčí o tichém
   selhání trackeru (bez okna server trasu nevezme, `page.tsx:188-190`).
   **Návrh** — fáze se bere z **nejsilnějšího důkazu**, ne z jedné osy (pořadí níž v návrhu),
   a rozpor mezi osami je **vlastní viditelný stav**: „Jede se, ale den není otevřený —
   telefony nezaznamenávají.“ Nikdy tiše nespadnout do dřívější fáze.

4. **Nález** — „Vrátit do 15 min“ vrací jen půlku. `VratAsync` (`KonecDneSprava.cs:184-237`)
   vrátí vyřazené rozjížďky a konec okna, ale **nevrací `Odjety`** (docstring ř. 176-180)
   a **neodemkne rozjížďky**, které rozhodčího konec dne přepnul na `Schvaleno`
   (`ZamkniDojeteAsync`, ř. 318-330). Okno zavřené mezitím webem se znovu neotevře
   (ř. 211-216).
   **Proč to vadí** — průvodce, který po „Jedeme do přístavu“ ukáže „vrátit do 15 min“
   jako plné zpět, slibuje víc, než server udělá. Rozhodčí pokračuje a tracker mlčí
   (zavřené okno), výsledky jsou zamčené.
   **Návrh** — vrácení v průvodci jmenuje, **co se nevrací** („zamčené zápisy zůstanou
   zamčené, regata zůstane odjetá, záznam poloh až novou rozpravou“), z dat odpovědi.

5. **Nález** — Uzavření dne zahazuje `zbylo` (`tracker/[zavod]/akce.ts:58-67`,
   PODKLADY *Mezery 7*) a je taky bez druhého klepnutí (`page.tsx:228-231`).
   **Proč to vadí** — rozjížďka, která pořád „běží“, po uzavření okna nikomu nepípne;
   uznání ji pak drží (`Uznani.cs:233-234`) a večer v hospodě nikdo neví proč.
   **Návrh** — `zbylo` je v průvodci **úkol fáze Výsledky**, ne hláška, která zmizí po redirectu.

6. **Nález** — Uznání smí ve stejném kroku zkrátit protestní lhůtu (`Uznani.cs:270-276`,
   „Zkrátit jde v témž kroku jako uznání“) a protest nemá záznam (PODKLADY *Mezery 8*).
   **Proč to vadí** — průvodce, který dlaždici lhůty obarví „OK, zkrátí se na teď“, tlačí
   rozhodčího pod tlakem k uznání nad protestem, o kterém aplikace neví. Uznání je vratné,
   ale veřejné pořadí mezitím visí.
   **Návrh** — průvodce nikdy neřekne „vše vyřízeno“. Řekne „lhůta uplynula / běží do …;
   **o protestech aplikace neví**“. Zkrácení lhůty jako samostatná řádka v druhém klepnutí.

7. **Nález** — Práva webu jsou **opsaná** ze serveru (`web/lib/co-smim.ts:50-66`, komentáře
   „Opsané z `Prava.Pokryva`“) a už se rozešla: uzavřít okno pustí API rozhodčímu
   (`OknaEndpoints.cs:105-108`), web ne (`page.tsx:202-209`, Z3).
   **Proč to vadí** — průvodce přidá desítku dalších „smíš / nesmíš“. Každá kopie je
   příležitost slíbit úkon, který server odmítne (403 v půlce dne), nebo schovat úkon,
   který je jediná cesta ven.
   **Návrh** — tlačítka průvodce visí **na příznacích z API** (`smi*`, `jdeUznat`), ne na
   `co-smim`. Kde API příznak nemá, doplnit ho tam, ne na webu.

8. **Nález** — Automat po 2 dnech se předem neohlásí (PODKLADY *Mezery 12*), běží bez stopy
   v průvodci.
   **Proč to vadí** — tichá změna stavu regaty mezi dvěma otevřeními počítače.
   **Návrh** — termín automatu je vidět ve fázi Uzavření („zavře se samo v po 14:00“).

9. **Nález** — Souběh rozpravy: `CountAsync + 1` bez zámku (`OknaSprava.cs:87-107`), index
   `(ZavodId, OtevrenoV)` není unikátní (`AppDbContext.cs:672`). Dvě klepnutí z webu
   a z druhého počítače naráz mohou založit dvě okna se stejným `Den`. *Odvozené z kódu,
   neověřené během.* **Návrh** — `ZamekRegaty` jako u konce dne.

## Můj návrh průvodce
Bydlí v **okně regaty** (b) a vede do stávajících obrazovek; nevratné úkony ale zůstávají
**na své obrazovce s druhým klepnutím**, průvodce na ně jen ukazuje. Jedno okno
s nevratnými tlačítky na jednom místě = ruka trefí zvykem špatné.

**Fáze ze snímku dat, nejsilnější důkaz vyhrává** (shora dolů, první pravdivý):
1. *Uzavřeno* — `Odjety` nebo okno zavřené a `KonecDne` platí `regataKonci`.
2. *Výsledky* — konec dne platí, nebo okno vypršelo; úkoly: `zbylo`, `KRevizi`, lhůta, uznání.
3. *Na vodě* — některá rozjížďka `Probiha` nebo má `StartV` dnes. **Bez okna = výstraha.**
4. *Rozprava proběhla* — okno běží, nic neodstartovalo.
5. *Příprava* — nic z toho; kontroly „před rozpravou“.

Pod každou fází řádek **„podle čeho“** (např. „2. rozjížďka běží od 11:04“) a čas snímku.
Kontroly před rozpravou vrací server jako `podminky` stejného tvaru jako uznání:
**brání** jen omyl (bod 2), **upozorní** na zbytek (směrnice, trať nepřijatá, nevyřízené
přihlášky, žádný velitel/pomocník). Blokovat rozpravu chybějící směrnicí nebo souhlasy by
zablokovalo den, který se podle papíru na nástěnce jet smí.

Kdo je na tahu, bere průvodce z příznaků API; když tah patří appce (Na vodě), web nemá
plné tlačítko tahu, jen stav.

**Start z počítače (Z1)** — z hlediska rizik: dva zdroje velení = dvě pravdy o čase startu
a OCS, které z břehu nikdo neposoudí. Pokud ano, pak jen tím, kdo drží velení
(`Velitel`), přes tentýž endpoint jako appka, ne druhou cestou. Doporučuji v první
verzi ne. Rozhoduje Filip.

## Co bych potřeboval vědět
- **Filip:** smí jít omylem otevřený den vzít zpět (např. do 15 min, když nepadl start
  a nepřišla trasa), stejně jako konec dne? Bez toho je rozprava jediný úplně nevratný
  úkon dne a průvodce ji staví na první místo.
- **5-jachting:** co z „před rozpravou“ předepisuje ZPJ/rozpis (vyvěšení směrnic, listina)
  a co je zvyk? Podle toho brání / upozorní.
- **3-ux:** jak průvodce ukáže rozpor os (bod 3), aby to nebyl další šum?
- **7-psycholog:** jaká věta místo „vše v pořádku“ u uznání, když protesty neznáme?
- **1-ergonomie:** kde stojí druhé klepnutí otevření a uzavření dne, aby nebylo na místě
  hlavního tlačítka průvodce?

## Čeho se nedotýkám
Názvy fází a sloves (4-jazyk), vzhled osy a barvy (2-design), počty klepnutí (1-ergonomie),
pravidlový obsah kontrol (5-jachting), rozhodnutí o startu z počítače (Filip), appka
a tabule (pravidla 7 a 8).
