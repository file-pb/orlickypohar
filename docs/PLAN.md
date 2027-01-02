# Orlický pohár — plán

Pilotní projekt platformy. Seriál závodů plachetnic na Orlíku: web, veřejné
výsledky, administrace a mobilní přístup.

**Jméno projektu:** `orlickypohar` → `orlickypohar.klihovka.cz`
(bez pomlčky a podtržítka — jméno slouží zároveň jako databáze, role i subdoména).

**Stav k 20. 10. 2026: fáze 0 až 4 a fáze 6 hotové; ve fázi 5 zbývají
protesty a penalizace; fáze 7 a 9 nezačaté; z fáze 8 stojí bóje na trati
i s mapkou, trať se staví průvodcem, dá se smazat, odepnout od rozjížďky
a veřejně se mezi tratěmi přepíná záložkami. Konec rozjížďky je od
20. 10. rozhodnutí pořadatele, ne dopočet ze zápisu.** Co je rozdělané
a co na koho čeká, je v oddílu *Fronta k 20. 10. 2026* úplně dole — ten
je ze všech nejčerstvější. Co přesně chybí, rozepisuje *Co ještě chybí
(audit 8. 10. 2026)*; v jakém pořadí to dělat, *Pořadí po 11. 10. 2026*
na jeho konci.

**Stav k 30. 10. 2026:** za deset dní se posunula hlavně **appka** — z čtecího
klienta se stala nástrojem rozhodčího. Stojí rozhraní startu i cíle, appka
u startu mluví a troubí, ohlásí další rozjížďku a aktualizuje se po síti sama.
Na **webu** se přestavěla stránka regaty (dlaždice místo tabů, nadpis spojující
regatu s agendou, rozcestník jako řádky) a přibyly ghost řádky dojezdu
z trasování. Tahle hlavička zůstává jinak ke 20. 10.: fáze se od té doby
nepřerovnávaly, přibývalo uvnitř nich.

**Dokumenty, které jsou čerstvější než tenhle plán** a berou si každý svůj
řez; tenhle oddíl je nepřepisuje:

| Dokument | Co vede |
|---|---|
| `STAV-RESENI.md` | co chce Miloš × co z toho stojí, seřazené podle dne závodu |
| `SOUPIS-A-PLAN-START.md` | ovládání startu: pyramida autority, pořadí kroků, celá fronta 41 nálezů |
| `APPKA-PORADI-PRACI.md` | v jakém pořadí se appka staví, co u startu a cíle **ne**stojí, nativní dávka |
| `OPONENTURA-ROZHODCI.md` | nálezy R1–R40 a K1–K7 ze sezení s rozhodčím |
| `PRUCHODY.md` | **priority po schůzce s Milošem 14. 12. 2026** a use casy pro průchody a testy — teď se dotahují základy |
| `konkurence/K-PROJEDNANI.md` | zásobník nápadů od konkurence (14. 12. 2026), nic nerozhodnuto — sem se jde pro inspiraci |

Oddíl *Co přišlo 28.–30. 10. 2026* na konci tohohle souboru je z oddílů plánu
nejčerstvější; *Fronta k 20. 10. 2026* nad ním platí pro všechno ostatní.

| | |
|---|---|
| `orlickypohar.klihovka.cz` | veřejný web (Next.js), běží |
| `orlickypohar-api.klihovka.cz` | API, běží |
| V databázi | dva ročníky: **2026 (nanečisto)** — 37 lodí, 8 zastávek (7 odjetých, 1 zrušená), 13 rozjížděk, 226 výsledků; jména, kategorie a pořadí v kategoriích jsou ze sešitu rozhodčího, rozjížďky vymyšlené (`data/2026-nanecisto.json`); **2027** — 9 plánovaných zastávek z termínové listiny rozhodčího, bez lodí a bez výsledků |
| Publikováno | **oba ročníky** (ověřeno na produkci 8. 10. 2026) — `/serie` vrací jen publikované (`SeznamAsync` ve `Features/Serial/SerieEndpoints.cs`) a vrací oba. Dřív tu stálo „ne, proto web hlásí zatím žádný ročník"; prázdný stav v kódu zůstává (`web/app/page.tsx`), jen ho produkce nepotkává. Soubor `data/2026-nanecisto.json` je nepublikovaný schválně, na produkci se nahrává `tools/gen-mock.py --publikovat` |
| Appka | **nástroj rozhodčího i čtecí klient.** Přihlášení, sledování polohy, rozhraní startu (odpočet podle ZPJ 26, hlas, klakson, odložení, odvolání), rozhraní cíle (klepání na lodě, návrh dojezdu z trasování, ukončení rozjížďky), ohlášení rozjížďky, bóje, ročníky a výsledky (`app/src/app/`, `app/src/lib/`). V CI se kontrolují typy proti API, běží testy záznamu trasy a verze a hlásí se změna nativního otisku (úloha `appka`); aktualizace se publikují po síti (úloha `aktualizace-appky`). Vydané APK drží `app/vydane-apk.json`. Dřív tu stálo „čtecí, bez přihlášení" — to platilo do 20. 10. 2026 |
| Nasazení | automatické: push do `main` → build → háček → server |
| Verze na produkci | API i web běží na tom, co je v `main`. Soudí se to podle `/verze` **obou** služeb, ne podle barvy běhu — konkrétní SHA se sem nepíše, zastará každým nasazením |

Bodovací pravidla jsou rozluštěná ze skutečných tabulek rozhodčího a ověřená
proti výsledkové listině závodu (viz *Co říkají skutečná data*). ~~Otevřená
zůstává jediná otázka — bonus u 24hodinovky.~~ **Bonus u 24hodinovky
potvrdil rozhodčí 22. 9. 2026** (oddíl *Pravidla seriálu od rozhodčího*)
a je naprogramovaný: hodnotu nese `Zavod.PosunDoSerie`
(`Features/Zavody/Zavod.cs`), `SerieBodovani.BodyDoSerie` ji přičítá
k umístění (`Features/Bodovani/Serie.cs`) a drží to `BodovaniTests`.
Otevřená zůstává dvacítka za diskvalifikaci a hodnocení trestů — na nich
visí protesty a penalizace z fáze 5 (8. 10. 2026).

---

## Proč zrovna tenhle projekt jako první

Není to nejmenší možný projekt, ale je to **dobrý test platformy**, protože
poprvé narazí na věci, které telemetrie neřeší: skuteční uživatelé, role,
schvalovací proces a veřejný obsah. Tedy přesně to, kde se pozná, jestli je
platforma použitelná, nebo jen postavená.

## Doménový model

Upřesněno podle Filipových odpovědí 6. 9. 2026.

```
Serie (Orlický pohár 2026)
 ├── Kategorie          Race / Nad7m / Pod7m — konfigurovatelné
 ├── Prihlaska          loď + kategorie na CELÝ ROČNÍK  ← nositel bodů
 └── Zavod              jedno z ~12 zastavení, vlastní typ a bodování
      ├── Ucast         která loď na tenhle závod přijela, s kým za kormidlem
      └── Rozjizdka
           └── Vysledek  účast × rozjížďka
```

**Loď jede celý rok v jedné kategorii**, takže kategorie patří k celoroční
přihlášce, ne k jednotlivému závodu. Body v seriálu sbírá **loď**, ve
výsledcích se vedle ní uvádí jméno majitele.

Účast na jednotlivém závodě je pořád potřeba — loď nejede všech dvanáct
zastavení a kormidelník se mezi závody mění. Ale kategorii už nenese.

### Entity

**Tabulka je doménový model, ne stav kódu.** `Zarizeni` (fáze 7) ani
`Trasa` (fáze 8) zatím neexistují — stojí tu proto, že s nimi model počítá
a ostatní rozhodnutí se o ně opírají. Co je doopravdy napsané, říká oddíl
*Fáze*. Oponent 9. 10. 2026 z té tabulky vyčetl, že `Trasa` hotová je.

| Entita | K čemu | Poznámka |
|---|---|---|
| `Serie` | ročník poháru | |
| `Kategorie` | Race / Nad7m / Pod7m | patří sérii, dá se přidat i přejmenovat |
| `Lod` | loď | jméno, číslo plachty, typ, **majitel** (odkaz na osobu) |
| `Osoba` | závodník, majitel, rozhodčí | |
| `Prihlaska` | loď do ročníku, v jedné kategorii | **nositel bodů v seriálu** |
| `Zavod` | jedno zastavení | pořadatel, datum, typ, pravidla bodování |
| `Ucast` | loď na konkrétním závodě | kormidelník a posádka pro ten závod |
| `Rozjizdka` | jedna rozjížďka závodu | číslo, čas startu, stav |
| `Vysledek` | účast v rozjížďce | pořadí, časy, kód, body |
| `Clanek` | blog série i jednotlivých závodů | |
| `Zarizeni` | push token, platforma, odběry | veřejný odběr bez přihlášení |
| `Osoba.UserId` | volitelné napojení na účet | většina osob účet mít nebude |
| `Trasa` | metadata trasy lodi v závodě | body samotné leží v R2, ne v databázi |

## Bodování ve dvou úrovních

Závody nejsou stejné — jsou vytrvalostní, okruhové, na 4,5 hodiny, každý
má své jméno a svá pravidla. U okruhových se škrtá jedna rozjížďka,
u Izolepy se do poháru počítá jen jedna. **Na tohle nepotřebujeme engine.**

Jsou to dvě oddělené otázky a každá má odpověď v datech, ne v kódu:

### 1. Rozjížďky → výsledek závodu

| Pole na `Zavod` | Co znamená | Příklad |
|---|---|---|
| `PocetSkrtu` | kolik nejhorších rozjížděk se škrtá | okruhový se čtyřmi a více: `1`, jinak `0` |
| `Vyhodnoceni` | `CelePole` nebo `PoKategoriich` | 24 h: `CelePole` |

**Pravidlo pro škrt:** okruhový závod, který odjel **čtyři a více rozjížděk**,
škrtá jeden nejhorší výsledek. Se třemi a méně se neškrtá nic.

Počet rozjížděk se ale rozhoduje **na vodě podle větru**, ne při vypisování
závodu. Škrt proto nejde nastavit dopředu — hodnota se odvodí, teprve až je
jasné, kolik se jich odjelo. Aplikace ji předvyplní podle pravidla a rozhodčí
ji smí přepsat; uloženo zůstává číslo na závodě, protože ono je tou pravdou.

### 2. Výsledek závodu → body do seriálu

| Pole na `Zavod` | Co znamená | Příklad |
|---|---|---|
| `Rozjizdka.DoSerie` | počítá se tahle rozjížďka do poháru? | Izolepa: jen některé |
| `KoeficientDoSerie` | váha závodu v seriálu | běžně `1.0` |

**Příznak je na rozjížďce, ne počet na závodě.** Původně tu stálo
`PocetRozjizdekDoSerie` a bylo to špatně: rozhoduje se, **které** rozjížďky
se počítají, a posuzuje se to na vodě podle podmínek. Číslo „jedna" neřekne,
jestli je to první, poslední, nebo nejlepší.

Izolepa je fun závod, kde je část rozjížděk **mimo vodu** — třeba běh pro
míčky z kopce. Je to schválně: zamíchá pořadím a vnese do závodu prvek
nezávislý na výkonnosti lodi. Do závodu se počítá, do poháru nesmí — a to
počtem vyjádřit nejde vůbec.

Pro model je běh pro míčky pořadí jako každé jiné. Rozjížďka nemusí být plavba.

**Do seriálu se boduje vždycky po kategoriích**, i když se závod vyhodnocoval
jako celé pole. Potvrzeno na 24hodinovce ročníku 2026: závod se jede jako
jeden celek, ale v seriálové tabulce má každá ze tří kategorií vlastní řadu
začínající u vítěze. U 24hodinovky se tedy zveřejní jedno pořadí přes všechny lodě,
ale do poháru se z něj vytáhne pořadí uvnitř kategorie: když v `Nad7m` skončily
lodě celkově třetí, sedmá a devátá, do seriálu jdou jako první, druhá a třetí.

Proto má seriál **tři průběžná pořadí, ne jedno** — jedno na kategorii.

**Hotové 22. 9. 2026.** API vydává u regaty vedle pořadí po kategoriích
i `PoradiCelkem` — celé pole spočítané tímtéž výpočtem, jen s jednou
kategorií pro všechny. Je to **jen k zobrazení**: do poháru jde dál pořadí
v kategorii, jak stojí výš. Co se ukáže, řídí `Vyhodnoceni` na regatě:
*celé pole* jen celkovou tabulku, *po kategoriích* jen kategorie, *obojí*
obě jako záložky (celkové první, se starou značkou Orlického poháru).
Nastavuje se zatím **jen importem ročníku** — kalendář pravidla bodování
schválně nemá.

**Rozjížďka jde do poháru zařadit i vyndat** po jejím založení
(`POST .../rozjizdky/{cislo}/pohar`, tlačítko na stránce regaty). Dokud
jsou čísla rozepsaná, smí to pořadatel; u podepsaných je to zásah do
poháru a patří rozhodčímu. Výsledek regaty se tím nemění.

### Co je pravda a co se dopočítává

V `Vysledek` se ukládá jen to, co se skutečně stalo: **pořadí v cíli, časy
a kód**. Body se **počítají**, neukládají jako pravda.

Je to schválně. Pravidla se mění mezi ročníky, škrty se doladí až podle
loňských dat a přepočet celého seriálu musí jít kdykoliv spustit znovu.
Kdyby byly body uložené jako fakt, každá změna pravidla by znamenala
migraci dat místo přepočtu.

Tři čísla na závodě pokrývají všechny tři příklady, které jsi uvedl. Kdyby
někdy přišel závod se **skutečně jiným vzorcem**, přibude jedna funkce —
až tehdy, ne teď. Tohle je přesně to místo, kde se lidem rodí pravidlové
enginy, a je to špatně: engine se píše dřív, než je známo, co má počítat.

### Nízkobodový systém — dvě různé stupnice

Ověřeno proti výsledkové listině FxCK Cancer regaty 2026 a proti seriálové
tabulce téhož ročníku. Sedí na každém řádku obou kategorií.

**V závodě: vítěz má 1 bod.** Loď dostane v každé rozjížďce **pořadí ve své
kategorii** a body závodu jsou jejich součet. Sea Mouse III byla v obou
rozjížďkách první v RACE → 1 + 1 = 2 body a celkové vítězství.

> **Od 22. 9. 2026 neplatí.** Kódy se bodují podle ZPJ A5.2: přihlášených do
> závodu + 1, všechny stejně (rozhodčí: „zadej si závodní pravidla… počet
> přihlášených lodí ve třídě plus 1"). Odstupňování níž je vyčtené
> z tehdejší listiny FxCK Cancer a nechávám ho tu jako doklad, proč se kód
> kdysi choval jinak.

**Kódy mají pořadí mezi sebou.** Za dokončivšími následuje `DNF` — loď, která
startovala a odstoupila — a teprve za ním `DNS`, která vůbec nevyjela.

V první rozjížďce nad 7 m má Caprice `DNF` a dostává 13, Thea `DNS` a dostává
14. Ve druhé rozjížďce žádný `DNF` nebyl, takže všechny tři lodě s `DNS`
spadly shodně na 12. Není to tedy pevné „+1" ani „+2": je to **další místo
v řadě za posledním, kdo dojel**, a kódy se do té řady staví v pořadí podle
závažnosti.

Caprice má proto za závod 13 + 12 = 25 bodů — každá rozjížďka se počítá zvlášť.

**Do seriálu: vítěz má 0 bodů.** Do ročníkové tabulky nejde součet bodů
závodu, ale **pořadí v kategorii mínus jedna**. V kategorii nad 7 m skončila
Mamba první a v seriálu má za tenhle závod 0, Pezi druhá má 1, Depresso
šesté má 5. Kdo na zastávce nebyl, dostává **počet lodí své kategorie
přihlášených do toho závodu** — i těch, které se nakonec nedostavily. Od
22. 9. 2026 to takhle upřesnil rozhodčí, viz *Pravidla seriálu od rozhodčího*.

**Proč to takhle je:** obě stupnice vznikly nezávisle a obě jsou nízkobodové,
jen jedna počítá od jedné a druhá od nuly. Kdo to naprogramuje jako jedno
pravidlo, dostane všude posun o jedničku — a ten se v seriálu projeví až
u lodí se stejným součtem.

**Kódy** v praxi: `DNF` a `DNS` jsou vidět přímo ve výsledkové listině.

Kódy, bez kterých se výsledky nedají zadat: `DNF` (nedokončil), `DNS`
(nestartoval), `DNC` (nezúčastnil se), `OCS` (předčasný start), `DSQ`
(diskvalifikace), `RET` (odstoupil), `RDG` (náprava).

Tohle je jediné místo projektu, kde na správnosti opravdu záleží — špatně
spočítané pořadí je viditelná ostuda. Píše se to jako **čisté funkce
s testy**, ne rozeseté po endpointech.

## Handicap

Dnes se jede bez přepočtu (line honours) ve třech kategoriích. Yardstick
nebo ORC můžou přijít.

**Neděláme na to engine.** Do přihlášky přijde `HandicapKoeficient`, do
série údaj, jaký systém se používá, a přepočet je jedna funkce na systém.
Druhá vznikne, až druhý systém skutečně nastane — ne dřív.

## Životní cyklus zastávky

Ročník nezačíná závody, ale **předběžným kalendářem**. Teprve pak pořadatel
závod vypíše, a nakonec se odjede — nebo zruší, nebo přesune.

| Stav | Kdo do něj dostane | Co znamená |
|---|---|---|
| `Planovany` | rozhodčí | termín v předběžném kalendáři, nic víc |
| `Potvrzeny` | rozhodčí | **termín je jistý.** Pořadatel ještě závod nevypsal |
| `Vypsany` | organizátor | vypsání závodu a plachetní směrnice; přihlášky se potvrzují |
| `Odjety` | organizátor | proběhl; teprve tenhle stav dává výsledkům smysl |
| `Zruseny` | rozhodčí | nekonal se, do poháru se nepočítá vůbec |

**`Potvrzeny` přibyl podle Filipova zadání 9. 9. 2026.** Je to rozdíl, který
závodník potřebuje a kalendář ho dosud neumel říct: „počítáme s tímhle
termínem, ale ještě si neberte dovolenou" versus „termín platí". Bez něj by
se muselo čekat s celým kalendářem na vypsání prvního závodu, nebo tvrdit
o nejistém termínu, že je vypsaný.

**Přesun není stav.** Přesunutá zastávka je pořád plánovaná, jen jindy —
zůstává po ní jen `PuvodniDatum`, protože termín, na který se lidé chystali,
nemá smysl zahodit.

Bez těchhle stavů se nedá rozlišit „zastávka, která teprve bude" od
„zastávky, která se nekonala". V sešitu rozhodčího je ten rozdíl vidět
a stojí za otázku: nadcházející zastávky (O pohár Vltavy, Pohár Slunce) mají
sloupec **prázdný**, kdežto Radavská a Vánoční regata mají u všech lodí
**nuly**. Co ty nuly znamenají, zatím nevíme.

## Průběh závodu

Zastávka není jen datum a výsledky — má den, který někde začíná a někam
spěje. Filip, 8. 9. 2026:

| Krok | Co to je |
|---|---|
| **Rozprava** | sraz kormidelníků před závodem; pořadatel řekne, co se pojede |
| **Startovní procedura rozjížďky** | vyzývací a přípravné znamení, pak start |
| Rozjížďka | jede se |
| Cíl | lodě projíždějí cílem, zapisuje se pořadí |
| Vyhlášení | výsledky a ceny |

**Pro model to skoro nic neznamená, pro upozornění všechno.** Rozjížďka už
má `StartV`; startovní procedura je čas před ním, ne vlastní záznam — počítá
se, neukládá. Přibude nanejvýš čas rozpravy na závodě, a to teprve až bude
co zobrazovat.

Zato je to **první konkrétní obsah pro push z fáze 7**: rozprava za deset
minut, startovní procedura třetí rozjížďky běží, start odložen. Do té doby,
než appka existuje, je průběh věc vývěsky na břehu a do webu nepatří —
zpráva, která dorazí pozdě, je horší než žádná.

## Penalizace a protesty

Filipovo zadání: penalizace se budou evidovat a protesty taky. Pro Orlickou
sérii je to novinka, takže se hledá vzor.

**Vzor existuje a je světový** — Závodní pravidla jachtingu (World Sailing),
vydání 2025–2028. Nevymýšlí se tu nic vlastního; čísla pravidel ale ověř
proti aktuálnímu vydání, mezi vydáními se posouvají.

### Tři různé věci, které se snadno slijí do jedné

| Věc | Kdy vzniká | Co dělá s výsledkem |
|---|---|---|
| **Trest odjetý na vodě** | loď se přizná hned a udělá otočky | **nic** — trest je vykonaný, loď dojede normálně |
| **Trest z rozhodnutí** | protestní komise po projednání | změní výsledek: `DSQ`, nebo bodová penalizace |
| **Náprava** | komise uzná, že loď poškodil někdo jiný | `RDG` a **náhradní body** místo dojetého pořadí |

Tohle je celé jádro. Kdo to naprogramuje jako jeden „trest", dostane model,
ve kterém se otočky na vodě evidují (zbytečně) a náprava se nedá zapsat
(protože nemá pořadí ani prostý kód).

### Co náš model už umí a co ne

**Umí:** tresty, které se projeví jako kód. `Vysledek.Kod` je přesně na to
a `DSQ`, `OCS`, `RET`, `RDG` v číselníku `KodVysledku`
(`Features/Zavody/Zavod.cs`) jsou, vedle `DNF`, `DNS` a `DNC`. Chybí
jen další kódy ze standardu — `DNE` (diskvalifikace nezahrnutá do škrtů),
`UFD` a `BFD` (vlajkové starty), `ZFP` (dvacetiprocentní penalizace).
Je to řádek do výčtu, ne změna modelu — v databázi je `Kod` prostý `int?`,
takže migrace není potřeba. Propsat se to ale musí i do klienta: popisky
drží `KODY` ve `web/lib/vysledky.ts` jako vyčerpávající `Record<KodVysledku,
string>`, takže jakmile se přegeneruje `schema.d.ts` (`generuj.sh` ho píše
webu i appce), web bez nového řádku v `KODY` neprojde překladem
(8. 10. 2026).

**Neumí dvě věci:**

1. **Kód bez čísla nestačí.** Bodová penalizace přičítá body a náprava je
   naopak přiděluje (typicky průměr z ostatních rozjížděk, nebo body podle
   pořadí, které by loď získala). Obojí potřebuje u výsledku **číslo**, ne
   jen značku. Dnes není kam ho zapsat: `Vysledek` nese pořadí, dojezd, čas
   a kód, a **body se tam záměrně neukládají** — počítají se
   (doc u `Vysledek` ve `Features/Zavody/Zavod.cs`). Rozhodnutí komise tedy
   potřebuje vlastní místo, ne jen další číslo u výsledku, a **blokuje to
   dokončení fáze 5** (ne její začátek — oprávnění, workflow a zápis
   výsledků hotové jsou).

   `DNE` navíc mění chování škrtu: nesmí se škrtnout. To je příznak
   u kódu, ne u výsledku.

2. **Protest je vlastní záznam s vlastním životním cyklem**, ne pole
   u výsledku. Podá ho loď nebo rozhodčí, má svůj čas podání a lhůtu, může
   být odmítnut jako neplatný dřív, než se vůbec projedná, a jedno
   rozhodnutí může potrestat i loď, která protest nepodala.

   Tvar, který standardu odpovídá:

   ```
   Protest
    ├── rozjížďka (kde se to stalo) a čas incidentu
    ├── kdo podává: loď, pořadatel, nebo protestní komise
    ├── proti komu: jedna nebo víc lodí
    ├── stav: podán → platný/neplatný → projednán → rozhodnuto → stažen
    ├── popis incidentu a dotčená pravidla
    └── rozhodnutí: zjištěné skutečnosti, závěr, a trest nebo náprava
         └── promítne se do Vysledek: kód, nebo body navíc
   ```

   **Stav se vede na protestu, ne na výsledku** — ze stejného důvodu, proč
   se workflow vede na rozjížďce a ne na jednotlivém řádku: projednává se
   incident jako celek.

### Proč to jednou bude stát za to

Filip, 8. 9. 2026: *„mají v tom bordel, ale bylo by fajn to jednou dát
dokupy, hodně lidí si stěžuje."*

To je jediný důvod, který u téhle funkce rozhoduje. **Cena není v modelu,
ale v tom, že je vidět, co se rozhodlo a proč** — kdo protestoval, jak to
komise uzavřela a podle kterého pravidla. Dneska je to ústní domluva na
břehu, a co si každý odnese, se rozchází; odtud ty stížnosti.

Plyne z toho i to, co se **nesmí** postavit: evidence, do které se zapíše
jen výsledek trestu. Tím by se z nepřehledného procesu stal nepřehledný
proces se záznamem. Užitečné je zjištění skutečností, závěr a odkaz na
pravidlo — tedy přesně to, co po komisi chtějí i závodní pravidla.

Je to zároveň částečná odpověď na otázku, jestli má být protest veřejný:
když si lidé stěžují na neprůhlednost, je zveřejněné rozhodnutí ta hodnota.
Potvrdit to ale musí rozhodčí, ne my.

### Kdy to stavět

**Ne teď — jen s tím počítat.** Filipovo rozhodnutí z 8. 9. 2026. ~~Protest
bez administrace a bez identity nemá kdo zapsat~~ — **ten důvod odpadl**:
identita je hotová od 9. 9. 2026 a administrace mezi 9. a 14. 9. 2026
(`Features/Sprava/Rozsahy.cs`, `Features/Zavody/Workflow.cs`,
`Features/Zavody/Zapis.cs`). Odklad dnes drží dvě jiné věci: chybějící místo
pro číslo u výsledku (výš) a nezodpovězené otázky rozhodčího. Protest —
patří do fáze 5, kde vzniká zadávání a schvalování, a rozhodnutí komise je
přesně ten druh zápisu, u kterého musí být vidět, kdo ho udělal.

Do té doby se penalizace zapíše tak, jak se dnes zapisuje všechno ostatní:
kódem u výsledku; jediná stopa po projednaném protestu je stav `Schvaleno`
— „protesty vyřízené, pořadí platí" (`StavVysledku.Schvaleno`
ve `Features/Zavody/Zavod.cs`). Rozhodnutí, které se nedá vyjádřit kódem,
je ta chvíle, kdy je potřeba číslo — a teprve tehdy má smysl migrace toho
pole u výsledku.

**Hodnoty trestů jsou ale od 5. 10. 2026 verzované na ročníku** (oddíl
*Verze bodovacích pravidel*). Dvacítku za diskvalifikaci i přirážku za
nápravu drží `PravidlaBodovani.V1`
(`Features/Bodovani/PravidlaBodovani.cs`), ročník si nese číslo verze
(`Serie.VerzePravidel`, `Features/Serial/Serie.cs`) a obě čtecí cesty
si pravidla vyzvednou podle něj (`PravidlaBodovani.Podle` v `PoradiAsync`
a v `ZavodEndpoints.DetailAsync`). **Pro fázi 5 z toho plyne
postup:** až rozhodčí čísla upřesní — „na příští rok upravíme", 22. 9. 2026,
body za tresty se mají upravit na ročník 2027 — přidá se `V2` a ročníku se
přepne `VerzePravidel`. `V1` se neopravuje, protože podle ní se vyhlašovalo
(dnes 2026 i 2027). Vyhlášený ročník se nesmí pohnout.

Co z toho dnes počítá kód: náprava dostává místo hned za posledním
dokončivším (`BodyRozjizdky` ve `Features/Bodovani/Bodovani.cs`),
diskvalifikace pevných 20 bodů do seriálu (`BodyZaDiskvalifikaci`
v `BodyDoSerie`), ale **jen loď, která nemá v žádné rozjížďce nic jiného
než `DSQ`** (`diskvalifikovane` ve `VysledkyZavodu`) — jednotlivý `DSQ`
se boduje jako každý jiný kód, tedy přihlášených do závodu plus jedna.
Příznak diskvalifikace na účasti by byl přesnější a čeká na rozhodčího;
dokud není, je to odvozenina z kódů, ne zápis rozhodnutí komise.

**Co potřebuje odpověď od rozhodčího dřív, než se to postaví:**

1. Vede se dnes protest vůbec písemně, nebo se řeší domluvou na břehu?
2. Používá se bodová penalizace (procentní), nebo jen diskvalifikace?
3. Jak se dnes počítá náprava — průměr, nebo přidělené pořadí? Než odpověď
   přijde, dává kód místo hned za posledním dokončivším
   (`PrirazkaZaNapravu` v `Features/Bodovani/PravidlaBodovani.cs`) —
   provizorium, ne pravidlo (8. 10. 2026).
4. Má se protest zveřejňovat, nebo je to interní věc komise? Na tom stojí,
   jestli se to vůbec dostane na veřejné stránky.

## Workflow výsledků

Ze zadání: výsledek se dá **navrhnout, ověřit, schválit, potvrdit, vrátit
k revizi, publikovat nebo eliminovat**. Stavy tedy nejsou volba, jsou zadané.

| Stav | Kdo do něj dostane | Co znamená |
|---|---|---|
| `Navrzeno` | editor | zapsáno, nikdo to ještě nekontroloval |
| `Overeno` | rozhodčí | čísla sedí s papírem z vody |
| `Schvaleno` | rozhodčí | protesty vyřízené, pořadí platí |
| `Potvrzeno` | správce | konečné, dál se needituje |
| `Publikovano` | **rozhodčí** (od 27. 10. 2026, dřív správce — viz níž) | vidí veřejnost |
| `KRevizi` | rozhodčí i správce | vráceno zpátky s důvodem |
| `Eliminovano` | správce | rozjížďka se nepočítá (zrušená, neplatná) |

Dvě rozhodnutí, která je potřeba udělat dřív, než se to začne psát:

**Stav se vede na rozjížďce, ne na jednotlivém výsledku.** Rozhodčí schvaluje
sadu výsledků jako celek — pořadí dává smysl jen dohromady. Stav na řádku by
znamenal, že rozjížďka může být zpola schválená, což neodpovídá ničemu ve
skutečnosti.

**Publikováno je vlastní příznak, ne poslední stav v řadě.** Potvrzený výsledek
smí zůstat neveřejný a publikovaný se smí vrátit k revizi, aniž by se
publikace ztratila. Kdyby to byl jeden sloupec, jedno by přepisovalo druhé.

Přechody hlídá jedna funkce s testy, ne rozeseté podmínky po endpointech.
Správce smí přeskočit dopředu — to už v plánu bylo a platí dál.

### Pouští ven rozhodčí (Filip, 27. 10. 2026)

**Změna proti odvození níž** (*Odvozeno: publikuje správce*), a proti tomu, co
tu stálo od začátku. Důvod je z provozu, ne z úvahy: audit obsazení prošel
regatu v pěti sestavách lidí, které k vodě doopravdy jezdí, a **v žádné
z nich není správce** (`docs/AUDIT-OBSAZENI.md`, nález O3). Poslední krok po
každé regatě tedy dělal někdo, kdo u ní nebyl, a veřejnost čekala, až si
doma otevře notebook.

**Dvojice očí se tím neztrácí, posouvá se o stupeň.** Čísla pořád zapisuje
pořadatel a ven je pouští někdo jiný — ověřeno testem
`Ven_pousti_rozhodci_ne_zapisovatel`: pořadatel regaty na publikaci nedosáhne
ani po tom, co ji sám zapsal.

**Co zůstává správci:** `Potvrzeno` („konečné, dál se needituje"),
`Eliminovano` u podepsaných čísel, zveřejnění samotné regaty v kalendáři,
publikace celého ročníku, udělování rolí a lodě s kapitány. Nezveřejněná
regata pořád schová i puštěné výsledky, takže nový závod se bez správce ven
nedostane — jen už to není otázka každého závodního dne.

**Co se tím ztratilo:** schválenou rozjížďku, která už venku je a čeká jen na
správcovo `Potvrzeno`, nikdo nepřipomíná. Je to archivní zámek, ne práce,
kvůli které se spěchá, a na obrazovce výsledků ji správce vidí — ale v „co
teď" na ni řádek není. **Tak to má zůstat** (Filip, 28. 10. 2026): je to
rozhodnutí, ne nedodělek, takže se k němu nemá vracet ani dopisovat
správci vlastní dlaždici.

Pravidlo i s důvodem bydlí v `Workflow.KdoSmiPublikovat`, takže se na ně dá
zeptat bez databáze a obrazovka ho počítá z téhož místa jako endpoint.

## Role a oprávnění

Upřesněno podle Filipova zadání 9. 9. 2026. Co řekl výslovně je označené,
zbytek je **odvozený** — a odvození je vidět, aby se dalo opravit.

Práva jsou **rozsahová**: platí buď pro celou sérii, nebo pro jeden závod.
Pořadatel zastávky spravuje svůj závod, ne cizí. **Rozsah série pokrývá její
zastávky, ne naopak.**

| Role | Rozsah | Smí |
|---|---|---|
| Čtenář | — | vidí publikované; neuděluje se, je to každý |
| Editor | série i závod | píše na blog svého rozsahu *(zadáno)* |
| Organizátor | série i závod | vypisuje závod, spravuje přihlášené lodě, rozjížďky a výsledky, píše na blog *(zadáno)* |
| Rozhodčí | série | kalendář a stavy zastávek, přiřazuje organizátora a editora *(zadáno)*; ověřuje a schvaluje výsledky *(z dřívějšího plánu)* |
| Správce | série | vše ve svém rozsahu, včetně publikace a udělování rolí |

**Série má tytéž role jako zastávka a vlastní blog** *(zadáno)*. Organizátor
celého ročníku tedy může to samé na kterékoliv jeho zastávce; organizátor
jedné zastávky jen na ní.

### Co z toho plyne a co jsem odvodil

**Rozhodčí vládne kalendáři, organizátor závodu.** Rozhodčí zakládá zastávky,
posouvá je z `Planovany` do `Potvrzeny` a smí je zrušit; teprve pak si závod
přebírá jeho organizátor, vypíše ho a odjede. Je to rozdělení podle toho, kdo
o čem skutečně rozhoduje: termín v seriálu je věc rozhodčího, průběh závodu
věc pořadatele.

**Rozhodčí není stupeň oprávnění, ale funkce v procesu** — proto samostatná
role, ne úroveň mezi editorem a správcem. Editor nesmí schvalovat a rozhodčí
sám o sobě nesmí zapisovat výsledky; obojí má jen správce. Hlídá to
`PravaTests`.

**Editor je podmnožina organizátora, ne jeho předstupeň.** Ze zadání píše
blog a nic dalšího. Je to role pro toho, kdo umí psát o závodě, ale nemá do
něj zasahovat — typicky někdo z klubu pořadatele.

**Odvozeno: výsledky zapisuje organizátor, schvaluje rozhodčí.** Ze zadání
organizátor „zapisuje výsledky"; z dřívějšího plánu rozhodčí „ověřuje
a schvaluje". Sedí to na sebe: zapsat a schválit nemá dělat tentýž člověk,
jinak je schválení jen druhé kliknutí téhož.

~~**Odvozeno: publikuje správce.** Zůstává z dřívějšího plánu. Rozhodčí říká
„čísla platí", správce „ať to vidí veřejnost" — a to je jiné rozhodnutí,
zejména u ročníku s vymyšlenými daty.~~ **Přepsáno 27. 10. 2026: výsledky
rozjížďky pouští ven rozhodčí** — ta úvaha platila, dokud se nezměřilo, že
správce není v žádné sestavě lidí, která k vodě jezdí. Celé zdůvodnění je
výš v *Pouští ven rozhodčí*; zveřejnění **regaty** a **ročníku** zůstalo
správci, takže jeho „ať to vidí veřejnost" nezmizelo, jen se posunulo
o patro výš.

**Odvozeno: role udělují správci.** Rozhodčí přiřazuje organizátora a editora
**konkrétní zastávce** *(zadáno)*; udělit někomu právo na celý ročník, nebo
udělat z někoho rozhodčího, může jen správce. Bez toho by si rozhodčí mohl
rozšířit vlastní rozsah.

### Příspěvky na blogu se dají psát dopředu

*(zadáno)* Článek se dá skrýt a zobrazit, aby se pozvánka nebo souhrn napsaly
předem a vyšly, až mají. Model to už umí — `Clanek.Publikovano` je právě
tenhle příznak a veřejné čtení ho respektuje. Chybí jen obrazovka, která ho
přepne.

**Nepublikovaná zastávka schová i svůj blog**, takže článek k zastávce, která
ještě není venku, se nedá přečíst ani odkazem. To platí už dnes.

### Tělo článku: formát je od 23. 9. 2026 zapsaný, ne předpokládaný

**Zadání (Filip).** Pořadatelé budou tělo regaty stavět jako svou propagaci
a podle všeho vezmou Word nebo HTML a vloží ho. Náležitosti článku jim
předepíšeme formulářem — titulek, perex, datum, fotka, autor — ale do těla
si mají dát svůj obsah.

**Krok 1 z pěti, hotový:** sloupec `Clanek.Format` (`FormatClanku`).
Přesně to, co tu dřív stálo jako záměr — *„až bude potřeba víc než odstavce,
je to aditivní sloupec s formátem, ne přepis toho, co je uložené"*. Nic se
nepřepsalo: `Text` je nula i výchozí hodnota, takže stará těla, starší
importní soubory i klienti, kteří o sloupci nevědí, znamenají dál totéž co
doteď. Kolej vede z konce na konec — soubor → import → databáze → veřejné
čtení → web — a ověřuje to `ClankyTests`.

**`Html` je zatím připravená kolej bez čističky.** Nikdo ho nevytváří a web
tělo v tomhle formátu **vypisuje jako text, ne jako značky**. Není to
nedodělek, ale pořadí prací:

- Schránka z Wordu nenese text, nese balast — `mso-*` styly, vlastní fonty,
  pevné velikosti v bodech, tabulky místo rozvržení. Uložené tak, jak přišlo,
  rozbije stránku a na mobilu přeteče.
- **Nevyčištěné HTML z databáze je XSS.** Pořadatel není útočník, ale jeho
  schránka může nést cokoliv a jeho účet se dá ukrást. Obrana je whitelist
  značek a atributů **při ukládání**, ne až při zobrazení.

Dokud čistička není, je vypsat zdrojový text bezpečnější než ho pustit do
stránky. Ověřeno: tělo `<p>…</p><script>alert("xss")</script>` se vykreslí
jako text a žádný `<script>` na stránce nevznikne.

**Kroky 2 a 3 hotové (23. 9. 2026): čistička a vykreslování.** Přišly
spolu schválně — čistička, jejíž výsledek web neumí zobrazit, by dodala
horší stav než žádná.

**Čistička nevrací HTML, ale strukturu.** Obvyklá cesta je whitelist značek
a pak `dangerouslySetInnerHTML`; bezpečnost pak stojí na tom, že whitelist
nemá díru. Tady se vrací bloky (`Features/Clanky/Bloky.cs`), které web
vykresluje vlastními komponentami — **surové HTML se do stránky nedostane
nikdy**. Chyba v rozboru pak znamená špatně zobrazený text, ne XSS. Je to
bezpečné konstrukcí, ne úplností seznamu.

Do bloků se vejde: odstavec, nadpis (H2 a H3), seznam (číslovaný i ne),
odkaz, obrázek, tučné a kurzíva. H1 se srovná na H2, protože H1 je titulek
článku. Co se nevejde, zmizí; u `script`, `style`, `iframe` a spol. i s
textem uvnitř, aby se do článku nevysypal javascript jako text.

**Čistí se při zápisu, ne při zobrazení.** V databázi tak nezůstane HTML,
na které by si někdo mohl sáhnout bez očisty. `FormatClanku.Html` je proto
**jen vstupní hodnota** — import ji převede a uloží `Bloky`.

**Vlastní rozbor, ne knihovna.** Pracovní stroj se na nuget.org nedostane
(`Socket is not connected`), takže `HtmlSanitizer` ani `AngleSharp` přidat
nešlo. Pro tenhle účel to nevadí: nepotřebujeme plnou specifikaci HTML5, ale
rozpoznat hrstku značek a zbytek zahodit — a protože se výstupem nevrací
HTML, chyba v rozboru není bezpečnostní. Kdyby se knihovna jednou přidala,
nahradí jen ten jeden soubor; tvar bloků zůstane.

**Krok 4 hotový (23. 9. 2026): vkládací pole v administraci.** U nového
i upravovaného článku je políčko *„Text je vložený z Wordu nebo z webu"* —
zaškrtnuté znamená `Html`, server text vyčistí a uloží jako bloky. Bez
javascriptu, jako zbytek správy: je to `<input type="checkbox">`, o zbytek
se stará server.

**Autor vidí, co se doopravdy uložilo.** Uložené bloky se do pole vracejí
jako HTML (`Bloky.DoHtml`), ne jako původní vložený text — co čistička
zahodila, je pryč, a autor to má vidět hned, ne až na webu. Druhé uložení
proto nic nemění: `ZHtml(DoHtml(bloky))` dá tytéž bloky a hlídá to test.
Políčko u takového článku zůstává zaškrtnuté; odškrtnutím by se z HTML
staly odstavce plné značek.

**Adresy nesmějí nést uvozovky, špičky ani bílé znaky.** Vyplavalo to
z testu zápisu do HTML: `Uri.TryCreate` takovou adresu překvapivě přijme,
a i když ji zápis escapuje, nemá smysl ji vůbec ukládat — do `src` se pak
nedostane nic, co by se muselo hlídat až na výstupu.

**`tools/fake-api.py` vložený text nečistí**, jen si formát pamatuje.
Opisovat parser HTML do Pythonu by znamenalo mít dvě různá pravidla; jak
bude článek vypadat, se pozná proti skutečnému API. Falešné API tedy vrací
`Html`, a to web vypisuje jako text, takže se při zkoušení nic nerozbije.

**Krok 5 hotový (23. 9. 2026): obrázky v těle — a hlavně jejich meze.**

Zadání (Filip): *„pokusme se je upravit tak, aby nám nezbouraly web… nenecháme
si to sestřelit obsahem, nejsem Onassis."* Rozpadá se to na tři různé věci
a každá se řeší jinde:

| Čeho se bát | Čím je to ošetřené |
|---|---|
| obrázek rozhodí rozvržení | CSS `object-fit: cover` s pevnou výškou — platí už dřív, ať má obrázek jakékoli rozměry |
| nahraná fotka je obrovská | přepočet na WebP nejvýš 1600 px, vstup do 15 MB a 60 Mpx (`Nahravani`, `Zpracovani`) |
| **odkaz na cizí obrázek** | **nově: v těle projde jen obrázek z našeho úložiště** |

Třetí řádek je ten podstatný a předtím chyběl. U fotky nahrané k nám velikost
srazí přepočet; **u cizí adresy ji neřídíme nijak** a zaplatí ji každý, kdo
článek otevře. `Bloky.ZHtml` proto bere adresu našeho úložiště a obrázek
odjinud zahodí. Kdo chce mít v textu fotku, nahraje ji.

**Nahrání do těla** je `POST /sprava/serie/{serie}/clanky/{clanek}/obrazky`
a ve správě vlastní sekce *Obrázky v textu* — bez javascriptu, jako zbytek
správy. Nic nenahrazuje, na rozdíl od hlavního obrázku jich může být víc;
autor dostane hotovou značku `<img …>` k vložení do textu. Fotky nesou
`Fotka.VTeleClankuId`, takže jdou autorovi vypsat a jednou i uklidit.

**Limity na tělo** (`Bloky.NejvicBloku`, `NejvicZnaku`, `NejvicObrazku`):
300 bloků, 40 000 znaků, 20 obrázků. Správa je hlídá **před** uložením
a vrací větu — autor má vědět, že se text nevejde, ne dostat tiše oříznutý
článek. `ZHtml` je dodrží i sám, jako pojistka pro import, kde by chyba
shodila celou dávku kvůli jednomu článku.

**Falešné API umí od 23. 9. 2026 i správu obecných článků** — přehled,
detail, založení, úpravu, stav a obrázky v těle. Do té doby je neznalo
a obrazovka `/sprava/web/clanky` se nedala otevřít, takže se ta polovina
administrace zkoušela jedině proti nasazenému API. Zakládání i úprava
článku jsou teď parametrizované seznamem, ne napsané dvakrát.

**Platí to i pro obecné články mimo ročník** (`/sprava/web/clanky/{clanek}/obrazky`).
Nejdřív to byly jen články ročníku — vzniklo to kvůli pořadatelům — ale mít
dvě různá pravidla podle toho, kde článek leží, by si musel pamatovat každý,
kdo se toho příště dotkne.

### Otevřené: přihlášení lodi na jednu zastávku

*(zadáno)* „Na každou akci se může přihlásit do kategorie loď" a organizátor
ji pak „zapisuje, potvrzuje, nebo ruší ve vyhlášeném závodě". Účast tedy
přestává být jen záznam o tom, kdo přijel, a dostává stav:
přihlášená → potvrzená → zrušená.

**Tady se to potkává s rozhodnutím, které už padlo:** kategorii nese
**celoroční přihláška**, ne účast — protože loď jede celý rok v jedné
kategorii. Přihlásit se na zastávku „do kategorie" tedy nejspíš znamená
přihlásit se na zastávku a kategorii si přinést z ročníku.

**Zodpovězeno 10. 9. 2026: ano, smí.** *(zadáno)* Filip: „ano, tím pádem se
doplní její neúčast v uplynulých podnicích."

**Rozhodnutí o celoroční kategorii to nenabourává** — a to je na té odpovědi
to podstatné. Loď se přihlášením na zastávku **stává účastníkem ročníku**:
založí se jí celoroční přihláška s kategorií, jako by přijela od začátku,
a zastávky před tím se jí zapíšou jako neúčast. Účast tedy vlastní kategorii
nepotřebuje a model zůstává, jak je.

**Neúčast ale musela dostat číslo, a v době psaní ho neměla.** Do součtu
se nepočítala vůbec. V nízkobodovém systému je chybějící zastávka **výhoda**:
kdo nejel, nemá co přičíst. Dokud se to nedoplnilo, vyhrála by ročník loď,
která přijede na poslední zastávku — a platilo to i bez téhle změny, jen se
dosud nemělo jak stát.

Obvyklé řešení v plachtění je **DNC = počet přihlášených v kategorii plus
jedna**, což na téhle stupnici (vítěz nula, tedy pořadí mínus jedna) vychází
na **počet lodí v kategorii**. Škrt nejhorší zastávky jednu neúčast schová,
druhou už ne — což je přesně ten účinek, který se od škrtu čeká.

**Vyřešeno 22. 9. 2026** — platná verze je v oddílu *Pravidla seriálu od
rozhodčího*. Rozhodčí odvození upřesnil: neúčast je tolik bodů, kolik lodí
kategorie bylo do toho závodu přihlášeno — ne kolik jich jelo. Loď, která se
přihlásila a nepřijela, číslo zvedá. Dopočet je v
[PoradiEndpoints.cs](../src/OrlickyPohar.Api/Features/Bodovani/PoradiEndpoints.cs)
hotový a jede přes všechny zastávky ročníku; kdo neúčast dostane, určují
přihlášky do ročníku, a ty žádné datum nemají — loď přihlášená uprostřed
ročníku má DNC i na zastávkách před svým přihlášením. Nikam se nezapisuje,
protože pořadí je odvozené, ne uložené.

#### Co k tomu říkají závodní pravidla (ověřeno 11. 9. 2026)

Zdroj: [Závodní pravidla jachtingu 2025–2028](https://rules.sailing.cz/#dodatek-a),
Dodatek A — český překlad ČSJ. **Filip, 22. 9. 2026: tohle je základní
set pravidel;** od rozhodčího mohou přijít upřesnění pro seriál. Odkaz je
i na veřejné stránce `/pravidla`.

**A5.2 dává tvar, který jsme odvodili.** „Loď, která neproplula dráhu,
vzdala nebo byla diskvalifikována, musí být bodována za cílové umístění
**o jedno vyšší, než je počet lodí přihlášených do závodu**." Na naší
stupnici, kde do seriálu jde *pořadí mínus jedna*, to vychází přesně na
**počet lodí v kategorii**. Odvození v plánu tedy pravidla potvrzují.

**A10 potvrzuje i význam zkratky:** `DNC` = „Neodstartovala, nepřiplula do
startovního prostoru".

**Co pravidla ale neřeší, je seriál.** Dodatek A boduje **závod** z jeho
rozjížděk (A2.1: součet bodů z rozjížděk s vyškrtnutím nejhoršího) a
„počet přihlášených" v A5.2 je počet přihlášených **do toho závodu**.
Pohár z dvanácti samostatných závodů žádné pravidlo WS neupravuje — je to
věc vypsání seriálu, tedy rozhodčího. **Zbývají na něj tedy dvě otázky, ne
jedna:**

1. Počítá se DNC z lodí přihlášených **do ročníku**, nebo z těch, co
   přijely **na tu zastávku**? Odpověď z 10. 9. („loď se smí přihlásit
   i mimo ročník a neúčast se doplní") mluví pro ročník, ale nevylučuje
   druhé čtení.
2. **Zrušená zastávka:** v sešitu mají Radavská a Vánoční regata u všech
   lodí nuly, kdežto nadcházející zastávky prázdno. Znamenají ty nuly, že
   se zrušená zastávka boduje nulou všem, nebo je to jen zápis „nic se
   nejelo"?

**A ještě jedna věc, která vyplavala:** náš výpočet dává kódům různé body
podle závažnosti — při dvanácti dokončivších `DNF` třináct a `DNS`
čtrnáct, doloženo výsledkovou listinou FxCK Cancer 2026. **A5.2 by dala
oběma totéž** (přihlášených + 1). Pravidla to připouštějí — A4 platí, jen
„pokud vypsání závodu nebo plachetní směrnice nestanoví jiný systém" —
takže buď má seriál vlastní úpravu, nebo se v sešitu boduje po svém.
Neměníme nic: kód stojí na skutečné listině. Je to ale **třetí otázka na
rozhodčího** a teď se dá položit i s odkazem na pravidlo.

**Odpovědi dorazily 22. 9. 2026**, viz *Pravidla seriálu od rozhodčího*:
DNC se počítá ze zastávky, zrušené zastávky jsou jen zápis a kódy v závodě
se bodují podle A5.2 — DNF i DNS stejně, přihlášených + 1.

## Novinky ze svazu a náš vlastní kanál (23. 9. 2026)

**Zadání (Filip).** Pohár má od Českého svazu jachtingu povolení čerpat
z jeho článků — **s podmínkou, že uvedeme zdroj s odkazem**. Když nám nic
nevyjde, mají výpis novinek plnit svazové: drží se **osm nejnovějších**
a novější vytlačují starší. **Naše články se nemažou nikdy.** Smyslem je
rozmanitost a plnost obsahu, ne archiv. Vedeme je jako kategorii
*Novinky ze svazu* a míchají se mezi naše podle data — v zimě, kdy se nic
nejede, je právě tam ta díra, kterou mají zaplnit.

**Zdroj je RSS, ne stránka.** `https://www.sailing.cz/rss/clanky`, na který
odkazuje hlavička jejich webu. Kanál dává titulek, odkaz, datum a perex
v HTML; **plný text ne**, takže se ani nepřebírá — karta u nás vede rovnou
na originál (`target="_blank" rel="noopener noreferrer"`). Vlastní stránku
u nás přejatý článek nemá, protože by neměla co zobrazit. Perex se čistí od
značek a entit a zkracuje na 400 znaků na hranici slova: do výpisu patří
upoutávka, ne cizí článek. Kanál sám dává až 575 znaků, takže nejdelší se
zkrátí.

| Kus | Kde |
|---|---|
| rozbor RSS a `og:image` — čisté funkce, žádná síť | `Features/Prevzate/Kanal.cs` |
| stahování, rotace na osm | `Features/Prevzate/SberPrevzatych.cs` |
| veřejné čtení | `GET /prevzate-clanky` |
| snímek kanálu k testům | `data/csj/clanky-2026-09-23.xml` |
| skutečné stránky a obrázky k testům | `data/csj/stranky-2026-10-26/`, `data/csj/obrazky-2026-10-26/` |
| plochost obrázku | `Varianty.Plochost` ve `Features/Fotky/Zpracovani.cs` |
| zdroje jako data | `Features/Prevzate/Zdroje.cs` |
| fotky u nás | `Features/Prevzate/PrevzateFotky.cs`, fronta `Features/Fotky/SouborKeSmazani.cs` |

**Zdroj je záznam, ne konstanta v kódu** (Filip, 2. 10. 2026): *„tohle je
model, který budeme používat i u jiných zdrojů, časem pokud se dohodne Miloš
i s jinými organizacemi, nebo jednotlivci."* Přidat další zdroj znamená
přidat řádek do `Zdroje.Vsechny` — jméno, odkaz, RSS, kolik článků se drží,
**s kým a kdy je to domluvené**, logo do štítku a případná zvyklost zdroje
na větší variantu obrázku. Rotace je **na zdroj**, ne dohromady: se společným
stropem by jeden hodně píšící zdroj vytlačil všechny ostatní.

**Fotka je ta od zdroje, ne naše náhradní.** Karta bez fotky být nemá
(Filip, 23. 9. 2026), a naše fotka lodi u článku o windsurfingu na Weymouthu
souvisí s textem jen tím, že je to voda. RSS obrázky nevydává, takže se bere
`og:image` ze stránky článku — u svazu ho má každý článek, a kde nemají
fotku, dají tam svoje logo. Když chybí i to, nastoupí náhradní sada jako
u našeho článku bez obrázku.

**Od 2. 10. 2026 si fotku ukládáme k sobě** (Filip): *„Raději bych to měl
u nás, aby nám to nebouralo web, když oni nepojedou."* Souhlas s tím svaz
dal; kdyby přestal platit, vypne se to proměnnou `Prevzate__Fotky` a uložené
fotky se při dalším běhu samy smažou. Předtím se držel jen odkaz na jejich
server — to zápis níž popisuje jako stav do 2. 10.

| Krok | Co se děje |
|---|---|
| výběr adresy | `og:image`, a je-li u zdroje zvyklost na větší variantu, zkusí se napřed (u sailing.cz `uploads_thumbs` → `uploads`, 1920 px místo 500) |
| strop | 8 MB na soubor, hlídá se i bez `Content-Length` |
| přepočet | tentýž jako u nahraných fotek: WebP 480 a 1600 px, pryč s metadaty včetně polohy |
| dolní mez | pod 600 px se fotka nebere — bývá to logo, a to vypadá hůř než naše náhradní fotka |
| loga | pozná je zvyklost zdroje (`NeniFotka`), ne velikost: logo ČSJ má v originále 711 × 800 px a prahem projde. U sailing.cz je knihovna log `/uploads/ikony-loga/`, ale rozhoduje až **podsložka** v ní (`loga_csj`, `kluby`, `lodni_tridy`, `ksj`, `ostatni`) — volně položený soubor je zpravidla fotka k článku |
| nápis místo fotky | když je `og:image` **plochý** (deset nejčastějších barev zabírá ≥ 75 % plochy) a zdroj má k článku vlastní obrázek ve složce `/uploads/clanky/<hash>/`, vezme se ten. Podle plochosti se nikdy nic nezahazuje, jen se dá přednost |
| selhání | článek vyjde bez fotky; cizí server, který neodpovídá, není důvod novinku neukázat |
| mazání | při vytlačení z rotace jdou klíče do fronty `SouboryKeSmazani` **v téže transakci**, ve které mizí řádek |

**Pravidlo pro loga se 26. 10. 2026 upřesnilo podle měření.** Do té doby
zahazovalo obrázek podle složky, ve které u zdroje leží — jenže svaz do
`ikony-loga` ukládá i obyčejné fotky k článkům. Na 292 článcích, které
kanálem prošly od února 2025 do října 2026 (populace se poskládala
z 21 zachycení RSS ve Wayback plus aktuálního kanálu), jich v té složce leží
128 a **17 z nich byla fotka, o kterou karta přišla**; od srpna 2026 toho
přibývá, v říjnu to bylo 8 z 20 článků. Ze 106 obrázků v podsložkách je
105 logo nebo grafika, z 22 volně položených je 16 fotka — proto rozhoduje
podsložka a chyb zbývá sedm z 292 místo sedmnácti.

**Zálohu z těla článku to měření naopak vyvrátilo.** Nabízelo se vzít první
obrázek z textu, když zdroj fotku nedal. Z 58 takových obrázků je ale 33
tabulka rozpočtu, plakát nebo parte, a právě tam, kde by byla potřeba (zdroj
dal logo), je to 26 z 38. Zápis z jednání výkonného výboru by tak dostal na
kartu snímek tabulky. Logem zdroj říká „fotku nemám" a má se mu věřit.

**Plochost rozhoduje jen tam, kde `og:image` leží volně v knihovně.** Zdroj
tam občas dá samotný nápis, zatímco celý plakát i s fotkou nahraje do složky
článku — tak vypadalo „Mistrovství ČR na moři 2027" (Filip, 26. 10. 2026).
Na 22 takových článcích mají nápisy plochost 0,82 až 0,94 a fotky nejvýš
0,66, takže práh 0,75 padne do mezery mezi ně. **Obecně to neplatí**: mezi
fotkami od zdroje se nad práh dostanou tři ze šedesáti (fotka na bílém
pozadí). Proto se podle plochosti nikdy nezahazuje — jen se sáhne po obrázku
ze složky článku, a ten je ve 13 z 22 případů tatáž fotka, takže ani omyl nic
nezkazí. Vlastní složku zdroj zakládá každému článku, kdežto `ikony-loga` je
sdílená přes všechny; tím zároveň odpadne logo v hlavičce, ikonka PDF
i náhledy v postranním panelu.

**Co zdroj dal, se nemaže** (`PrevzatyClanek.OdZdroje`, od 26. 10. 2026).
`Obrazek` je rozhodnutí „tohle se smí ukázat", `OdZdroje` pozorování „tohle
tam bylo". Dokud se mazalo obojí, byla oprava pravidla k ničemu: článek,
který fotku ztratil neprávem, zůstal prázdný, protože se fotka dohledává jen
u nových. Teď se dá rozhodnout znovu ze záznamu, bez jediného dotazu na cizí
server (`SberPrevzatych.SrovnejAsync`). Prázdné `OdZdroje` znamená „neptali
jsme se" a je to jediný důvod, proč sběr sáhne na stránku staršího článku;
proto si upřesnění pravidla umí jedno přehodnocení vyžádat migrací, která ho
dotčeným článkům vynuluje.

**Fronta, ne okamžité mazání.** Řádek v databázi a soubor v R2 se nedají
smazat jednou transakcí; kdyby se mazalo rovnou, stačí jedno zaškobrtnutí
úložiště a v bucketu zůstane soubor, ke kterému už nevede žádný záznam.
Fronta je obecná a smí ji použít i cokoliv dalšího, co maže soubory.

**Velká karta na úvodu bere naši kopii** (od 2. 10. 2026). Dřív uměla jen
naši nahranou fotku, takže u přejatého článku spadla na náhradní sadu —
Filip to viděl na produkci jako „naše fotky u cizích článků". Když kopii
nemáme, použije se adresa u zdroje; měkčí obrázek je pořád lepší než fotka
lodi u článku o windsurfingu.

**Fotky se dobírají i zpětně.** Při každém běhu se zkusí stáhnout obrázek
k článkům, které kopii nemají a adresu u zdroje ano — jinak by po zapnutí
vypínače zůstaly staré články navždy na cizím serveru. Článek, u kterého se
sběr zdroje nikdy neptal, projde touž úvahou jako nový
(`SberPrevzatych.ZeStrankyAsync`), aby karta nevypadala jinak podle toho,
kdy článek přišel.

**Štítek zdroje nese jeho malé logo** (`ZdrojKanalu.Logo`, soubory ve
`web/public/zdroje/`). S víc zdroji je na první pohled vidět, odkud článek
je; jméno zůstává textem kvůli čtečkám. Logo ČSJ je oříznuté na samotnou
značku bez nápisu — v 15 px by byl nečitelný — a v tmavém režimu dostane
světlý kroužek, protože tmavě modrá značka by jinak splynula s pozadím.

**Kredit u naší kopie je jméno zdroje.** Fotografa od nich neznáme a vymýšlet
si ho nebudeme. Štítek zdroje a odkaz na originál zůstávají — to je podmínka,
za které se smí přebírat.

Adresa fotky u zdroje (`Obrazek`) v datech zůstává jako záloha pro případ,
že kopii nemáme.

**Stránka článku se stahuje jen u nováčků.** U článku, který už v databázi
leží, se fotka nemění; ptát se znovu by znamenalo osm dotazů každých šest
hodin místo zhruba jednoho denně. Proto se z kanálu rovnou bere jen osm
nejnovějších — padesát stažených stránek, z nichž se 42 hned smaže, by bylo
nezdvořilé.

**Vlastní tabulka, ne druh `Clanek`.** Přejatý článek má jiný životní
cyklus — rotuje se, kdežto naše zůstávají — a nemá koncept, sérii, zastávku,
tělo ani fotku v našem úložišti. Ve sdílené tabulce by zbyla řada sloupců,
které u něj nic neznamenají. Oddělení má ještě jeden důsledek, a ten je
záměr: **náš RSS kanál se skládá jen z našich článků**. Přeposílat cizí
obsah dál nám nikdo nedovolil a s oddělenou tabulkou to není otázka filtru,
na který se dá zapomenout, ale jiného zdroje dat (`nactiVlastniNovinky`).

**Náš kanál je na `/rss.xml` a vydává ho web, ne API.** Odkazy musejí mířit
na stránky, které si čtenář otevře, a čtečky feed hledají na doméně webu;
odkaz na něj je v hlavičce každé stránky. API vydává data, web z nich dělá
stránky — a kanál je stránka jako každá jiná.

**Sběr se zapíná proměnnou `Prevzate__Sber=true`**, jako u vodočtu, takže
testy ani vývojový stroj na cizí server nesahají. Interval je šest hodin:
svaz vydá článek zhruba obden, takže novinka je u nás do půl dne a jsou to
čtyři dotazy denně. Platí tu totéž co u vodočtu — **je to úloha pro jednu
repliku**; druhá by nic nerozbila (klíčem je odkaz, zápis je upsert), jen by
se svazu ptala dvakrát.

**Cizí server se nesmí stát naší poruchou.** Nečitelná odpověď vrátí prázdný
seznam místo výjimky (chybová stránka s kódem 200 se stává), výpadek
stahování jen zaloguje a zkusí to příští takt, a výpadek `/prevzate-clanky`
při vykreslování nesmí shodit výpis našich novinek — jsou to doplněk, ne
obsah, kvůli kterému čtenář přišel.

## Úvodní stránka

Filipův záměr, upřesněný 9. 9. 2026: landing má udělat dojem, kdežto
výsledkové stránky mají zůstat utilitární. Nejsou to protiklady — slouží
dvěma různým lidem. Kdo přijde poprvé, potřebuje za dvě vteřiny pochopit,
že tohle je skutečný seriál; kdo se vrací, chce číslo.

Rozpor mizí jediným pravidlem: **wau se nesmí postavit do cesty.** Velká
fotka ano, úvodní obrazovka k odkliknutí ne — ta odradí toho, kdo chodí
každý týden, a rozbije sdílení odkazů.

**Dojem nedělá hezká fotka, ale aktuálnost.** Ukázalo se to na seriálech
jiných sportů (Diamond League, Ski Classics): hero je vždycky *co se právě
stalo* nebo *co bude*. Proto je nad fotkou **věta spočítaná z dat** — odjeté
zastávky, kdo vede, další termín. Statická fotka zestárne za měsíc, tahle
věta se mění sama.

Obojí má i strukturální oporu: oba ty weby drží **výsledky zastávky
a průběžné pořadí odděleně**, přesně jak to má náš model, a **pořadí dávají
na úvodní stránku**, protože je to číslo, kvůli kterému lidé chodí.

Zkoušená a **zamítnutá** varianta: připnutá fotka, po které obsah přejíždí.
Vypadá dobře jen tehdy, když sedne práce s vrstvami — hlavička přes fotku
a neprůhledné pozadí obsahu. Když to nesedne, vypadá to jako chyba, ne jako
efekt. Odloženo, ne zavrženo.

**Samostatná „wau" stránka** je Filipův nápad, jak to mít obojí: landing
zůstane rychlý a efektní prezentace bude vedle. Až na ni dojde, počítá se
s karuselem z vybraných fotek.

## Web a mobil

| Část | Čím | Proč |
|---|---|---|
| API | .NET 10, vertikální řezy | standard platformy, kontrakt `http-service` |
| Web | React (Next.js) — veřejné stránky serverem, administrace v prohlížeči | blog a výsledky potřebují SEO, administrace ne |
| Mobil | **Expo / React Native, nativní na iOS i Android** | Filipovo rozhodnutí, viz níž |
| Fotky | R2 přes S3 API | pravidlo platformy — na disku nesmí být nic autoritativního |

Klient API je generovaný z OpenAPI v TypeScriptu a **sdílí ho web i appka**.
To je platformové rozhodnutí, ne volba projektu.

### Fotky — co na nich má být

Filipovo doporučení, ne pravidlo. Když se vybírá fotka na web, hledá se jedno
ze tří:

1. **Detail lodi** — takový, kde jsou na plachetnici vidět podrobnosti.
2. **Velká skupina lodí na startu.**
3. **Lodě pod plnými plachtami v náklonu.**

Pozadí typické pro Orlík fotku vylepší, nejlepší jsou záběry se zámkem; obecná
voda bez rozpoznatelného břehu může být odkudkoliv.

**Co nebrat: drobné cílové fotky**, kde jsou lodě jen tečky na hladině. Na
webu z nich není nic vidět a stránku ničím neobohatí.

Je to volba obsahu, ne technické rozhodnutí — píše se sem proto, že fotky bude
vybírat kdokoliv, kdo zrovna staví stránku, a bez tohohle odstavce vybere
první použitelnou.

**Odkud vzít první sadu:** Filipova vlastní galerie na Rajčeti. Fotil je sám,
takže u nich otázka práv odpadá a dají se použít bez ptaní.

To ale platí **jen pro tuhle sadu**. U fotek od pořadatelů a diváků, které
přibudou později, musí být u snímku vidět autor a souhlas se zveřejněním.
Je to jedno pole u fotky; doplňovat ho zpětně ke dvěma stům snímků je práce,
kterou nikdo neudělá.

**Druhá sada: Izolepa 2026, autor Jiří Tašl.** Album *2026.08.01 orlik
izolepa* na Zoneramě; **autor dal Filipovi svolení** (9. 9. 2026). U snímků
se uvede jeho jméno. Je to zároveň první doklad, že to pole u fotky musí
vzniknout hned s prvním nahráním, ne až bude potřeba.

Fotky se **nelinkují z cizí služby**, ale stáhnou a uloží do R2. Sdílené
album může zmizet nebo změnit adresu a web by měl díry na místech, kde je
nikdo nehlídá.

### Odkud se dají vzít a jak

Jiřího alba z Izolepy na Zoneramě, uživatel `TaslJiri` — **materiál je
k dispozici, kdykoliv bude potřeba**:

| album | ročník | fotek |
|---|---|---|
| `16038455` | 2026 | 18 |
| `13692344` | 2025 | 48 |
| `11853646` | 2024 | 87 |
| `10158399` | 2023 | 100 |
| `8732253` | 2022 | 100 |

Plus album *2026.08.01 orlik izolepa* dostupné jen sdíleným odkazem — ten
má Filip; do repozitáře nepatří.

**Jak z toho vybírat, aniž bys klikal po jedné.** Stránka alba
(`eu.zonerama.com/TaslJiri/Album/<id>`) obsahuje odkazy `Photo/<album>/<foto>`,
z nichž se vytáhnou identifikátory. Obrázek se pak složí přímo:

```
https://eu.zonerama.com/photos/<foto>_<šířka>x<výška>.jpg
```

Rozměry jdou libovolné, server dopočítá — `_360x360` je náhled, `_1600x1600`
tisk na obrazovku. Z náhledů se slepí kontaktní list (mřížka s popisky) a
projde se **tři sta fotek na pár obrázcích** místo tří set kliknutí. Vybrané
se pak stáhnou ve velkém.

Kritéria výběru jsou výš: detail lodi, velká skupina na startu, náklon pod
plnými plachtami. **Zámek Orlík v pozadí je nejcennější** — obecná voda může
být odkudkoliv, zámek fotku usadí na Orlík.

### Fotky lodi v přihlášce — nápad (Filip, 10. 10. 2026)

K lodi se mají dát nahrát *„třeba 3 fotečky"* a **uložit komprimovaně**.
Není to nový podsystém: mechanismus na fotky stojí (`Fotky`, `ObrazekDto`,
přepočet do WebP, úložiště R2) a používají ho bóje, články i pořadatelé.
Chybí tedy **místo** — fotky u lodi, ne u bóje — a **limit**, protože
přihlášek je řádově víc než bójí a nahrávání bez stropu je pozvánka
k zaplnění úložiště.

Otevřené zůstává, kdo je smí nahrát (kapitán lodi, nebo i pořadatel) a
jestli jsou veřejné. Nestaví se, dokud na to nepřijde řada; zapsané je to
proto, aby se u prvních skutečných přihlášek nevymýšlelo znovu.

### Administrace i na mobilu

Zadání chce administraci **na webu i na mobilu**, ne jen na webu. To mění
tvar mobilní linky: appka z fáze 3 je jen čtecí a nepotřebuje přihlášení,
ale administrační appka ho potřebuje — tedy **fázi 4**.

Znamená to dvě vydání appky, ne jedno: nejdřív čtecí, později se do ní
přidá přihlášení a zadávání. Není to zdržení, je to pořadí — učit se Expo
současně s OAuth tokem na mobilu jsou dva problémy najednou.

~~Kdy přesně přijde mobilní administrace, se rozhodne až podle toho, jestli
pořadatelé skutečně zadávají výsledky od vody.~~ **Rozhodnuto 11. 10. 2026**
seznamem toho, co má appka umět — viz *Co je v appce důležité*. Čekat na
provoz nemá smysl, když zadavatel řekl, co chce; zůstává ale pravda, kvůli
které ta věta vznikla: **co appka přidá, je offline, ne obrazovky.**

### Proč nativní a ne PWA

Navrhoval jsem PWA a Filip to odmítl. Důvod: chce si obojí zkusit postavit,
a hračkárna je přesně od toho. Rozhodnutí zůstává jeho.

Zapisuju to i s protiargumenty, aby bylo za rok jasné, co se vědělo:

- appka je druhý klient — druhý toolchain, buildy, podepisování, verzování
- žádný ze scénářů (číst výsledky, číst blog, zadat výsledky) nativní nutně
  nepotřebuje
- účet u Applu stojí ročně víc než celý provoz platformy

Proti tomu stojí, že se to Filip chce naučit. To je legitimní důvod
a v hobby projektu dokonce ten hlavní.

### Co to stojí a kdy

Ověřeno 6. 9. 2026 v dokumentaci Expo.

| | Vývoj | Rozdat lidem |
|---|---|---|
| **Android** | zdarma | zdarma (APK), Play Store 25 $ jednorázově |
| **iOS** | zdarma přes Expo Go na vlastním iPhonu | **99 $ ročně** — bez placeného účtu nejde nainstalovat na žádný iPhone |

**EAS staví iOS v cloudu na macOS strojích Expo**, takže na pracovní Mac
se neinstaluje Xcode ani nic dalšího. To je pro tenhle projekt zásadní —
stopa na firemním stroji zůstává stejná jako dnes (viz
[PRACOVNI-STROJ.md](https://github.com/file-pb/platform/blob/main/docs/PRACOVNI-STROJ.md)).

Free tier je 15 iOS a 15 Android buildů měsíčně, výslovně určený pro
hobby projekty jednotlivců.

**Pozor na Expo Go.** Push notifikace se v něm vyzkoušet **nedají** —
potřebují development build, a ten na iOS vyžaduje placený účet u Applu
kvůli APNs klíči. Expo Go tedy pokryje vývoj obrazovek, ne upozornění.

**Pořadí, které to nejlevněji umožňuje:** obrazovky i push vyvíjet na
Androidu, kde je všechno zdarma (FCM i instalace APK). Applu zaplatit ve
chvíli, kdy má appka poprvé fungovat na iPhonu včetně upozornění.
Protože push je jádro funkce, přijde ta chvíle **dřív**, než jsem odhadoval
před doplněním o upozornění.

## Jak se po webu chodí

Ročník má **kalendář** — a ten je zároveň rozcestníkem. Každá zastávka v něm
ukazuje svůj stav (plánovaná, vypsaná, odjetá, zrušená) a proklikem se jde
na její vlastní stránku.

**Blog je na dvou úrovních a není to totéž.**

| Úroveň | Kdo píše | Co tam patří |
|---|---|---|
| Série | organizátor poháru | pozvánky na sezónu, zajímavosti, souhrny |
| Zastávka | **pořadatel té zastávky** | pozvánka na svůj závod, jeho příběh, aktuality |

Zastávku pořádá jiný subjekt, takže její stránka je jeho: kromě základních
informací, stavu a výsledků tam patří i jeho vlastní blog.

**Pořadatel není jméno, ale subjekt.** Zastávky pořádají kluby, mariny
a provozovatelé služeb na Orlíku, ale taky agentura pro charter na moři nebo
charitativní organizace. Většina z nich má vlastní web a sociální sítě a bude
je chtít na své stránce mít — je to pro ně důvod, proč do poháru jít.

Dřív byl `Zavod.Poradatel` volný text a pro fázi 1 to stačilo. **Od 15. 9.
2026 je pořadatel vlastní záznam** a text zůstal jako jeho jméno — viz
*Pořadatel jako záznam* ve fázi 6. Byla to hranice, ne odklad: odkaz na
Facebook se do textového pole vecpat dá, ale pak se z něj nikdy nedostane ven.

**Má to důsledek pro oprávnění, ne jen pro vzhled.** Pořadatel Radavské
regaty smí psát na stránku Radavské regaty a nikam jinam. Je to přesně ten
rozsah, který plán popisuje u rolí — článek proto nese vazbu buď na sérii,
nebo na zastávku, a právo se odvozuje od ní.

### Jak se chodí po správě (Filip, 9. 10. 2026)

Vzniklo z první chybky při zkoušce ovládání: *„do editace bójí nejde vlézt
z kalendáře a detailu zastávky. Většinou jdu přes správa, pak ročník a pak
na zastávce tlačítko — nahoře se mi cesta nějak přehodí a je tam ročník
a pak správa, a to neodpovídá realitě."*

**Drobeček je adresa.** Cesta nahoře neříká, odkud kdo přišel, ale kde
v adresách stojí — jinak se u každé obrazovky hádá, co je „nad" ní.
Dřív to u ročníku bylo *Domů » Ročník » Správa* s odkazem na **veřejnou**
stránku ročníku, takže krok nahoru vedl ze správy ven, a u bójí a směrnic
*Domů » Kalendář » …*, ačkoliv se na ně chodí z rozcestníku ročníku.

| Adresa | Cesta nahoře |
|---|---|
| `/sprava` | Domů » Správa |
| `/sprava/{ročník}` | Domů » Správa » Ročník |
| `/sprava/{ročník}/kalendar` (a `vysledky`, `lode`, `opravneni`, `clanky`) | … » Ročník » Kalendář |
| `/sprava/{ročník}/boje/{regata}` (a `prihlasky`, `smernice`) | … » Ročník » **{regata}** » Závodní trať |
| `/sprava/{ročník}/vysledky/{regata}/{n}/cil` | … » Ročník » **{regata}** » Výsledky » {n}. rozjížďka » Cíl |

**Drobeček regaty míří na její kartu na rozcestníku ročníku**
(`/sprava/{ročník}#{regata}`). Vlastní stránka „regata ve správě"
neexistuje a nepotřebuje být: ta karta je ona — má u sebe všechno, co se
k jedné regatě dělá. Odtud se na to chodí, takže tam drobečky vedou
zpátky; totéž dělá odkaz *Zpátky na regatu* místo dřívějšího *Zpátky na
kalendář*. Kalendář zůstává tam, kde je doopravdy nad věcí: u medailonku
pořadatele, protože ten patří klubu, ne regatě.

**Od 29. 10. 2026 to druhé už neplatí a tahle věta je tu jen jako stopa:**
regata ve správě **vlastní stránku má** (`/sprava/{ročník}/zavod/{regata}`,
commit 29c49a7) a je to sjednocené okno s dlaždicemi úkonů nad obsahem.
Rozcestník ročníku vypisuje regaty jako **řádky**, které na ni vedou
(79d980a), a drobeček regaty míří tam, ne na kotvu v rozcestníku. Co z toho
plyne dál, je v oddílu *Ergonomie správy: jedno okno ve čtyřech patrech*.

**Poslední drobeček nikdy není odkaz** a zahazuje se to v `Drobecky`, ne
u každé stránky: půlka obrazovek správy má „hlavu", která se vykreslí i ve
stavu „nemáš práva", a nesla by tentýž seznam dvakrát.

**Co se u regaty nabízí, říká `web/lib/co-smim.ts` a nikdo jiný.** Kalendář
si ten výpis dřív skládal sám — tři odkazy ručně, všem stejně. Rozešlo se
to při prvním přírůstku: bóje se přidaly na rozcestník a v kalendáři na ně
odkaz nebyl. A protože kalendář vidí i pořadatel jediné zastávky, nabízel
mu odkazy na cizí regaty, které API odmítne.

**Do správy se dá i z veřejné stránky**, když na to člověk má práva: na
stránce regaty rámeček s odkazy na tu regatu, na stránce ročníku odkaz na
rozcestník. Na cachování to vliv nemá — mikrocache před webem pouští
požadavek s cookie sezení mimo cache (`deploy/cache/default.conf`, mapa
`$sezeni`), takže se rámeček nemůže uložit a vydat někomu jinému.

## Stránka zastávky — cílový tvar

Filipův záměr do budoucna, ne úkol na teď. Zapsané, aby se model nevyvíjel
proti němu.

Každá zastávka má **vlastní prezentační stránku**, protože ji pořádá jiný
subjekt a má svůj příběh. Obsahuje:

| Část | Co to je | Odhad |
|---|---|---|
| Blog závodu | příběh zastávky, aktuality před závodem i po něm | levné, `Clanek` s vazbou na závod |
| Oficiality | vypsání závodu, plachetní směrnice, pravidla | levné, soubory v R2 s popisem |
| Výsledky | to, co staví fáze 1 a 2 | hotové |
| Mapka | trať, místo startu, marina | střední — statická mapa levná, interaktivní ne |
| Registrace do závodu | přihlášení lodi na konkrétní zastávku | střední, ale viz níž |
| Chat | diskuse u závodu | **drahé, viz níž** |
| Napojení na sociální sítě | sdílení ven | levné ven, drahé dovnitř |

### Tři místa, kde je cena jinde, než se čeká

**Chat není technický problém, ale provozní.** Napsat ho je práce na dva
večery; udržet ho je práce navždy. Potřebuje moderaci, řešení sporů mezi
závodníky, mazání a někoho, kdo to dělá — na Facebooku to dnes obstarává
skupina zdarma. Než se bude psát, patří odpovědět: kdo bude moderovat?

**Registrace do závodu má neviditelnou část.** Přihlášení lodi je jedna
tabulka. Ale ve směrnici stojí startovné 500 Kč a požadavek na průkaz
způsobilosti — takže jakmile bude registrace ostrá, přijde otázka plateb
a evidence dokladů. To je jiná velikost úlohy než formulář.

**Stav přihlášek se nemodeluje — nese ho `Vypsany`.** Nabízelo se u zastávky
ukazovat, jestli jsou přihlášky otevřené. Užitečná je na tom jen jedna
polovina: závodník chce vědět, **že se už může hlásit**. A to je přesně to,
co znamená stav `Vypsany` — pořadatel vydal vypsání závodu a plachetní
směrnice. Není potřeba nový příznak, jen to musí stránka říct nahlas.

Druhá polovina, tedy uzavření seznamu, cenu nemá: kdo přijde pět minut před
startem, toho dopíšou. Uzavřeno by byl nápis, který neplatí — udržoval by se
a nic by nevynucoval. Uzávěrka dostane smysl, teprve až bude registrace ostrá
a poveze s sebou startovné a průkazy způsobilosti, protože tehdy bude něco
skutečně zakazovat. (Filip, 8. 9. 2026.)

**Sociální sítě jdou snadno ven, ne dovnitř.** Sdílet článek na Facebook je
odkaz s náhledem. Číst obsah ze skupiny zpátky do webu prakticky nejde —
skupiny jsou zavřené a Facebook to API nedává. Počítej s jednosměrným tokem.

### Úvodník a taby (Filip, 9. 10. 2026)

Návrh stránky regaty měl dvě nerozhodnuté otázky a do plánu se proto
nezapisoval. **Obě jsou rozhodnuté.**

**Úvodník je článek s příznakem, ne pole na regatě.** `Clanek` s vazbou na
závod a příznakem „úvodník", nejvýš jeden na regatu. **Hotové 20. 10.
2026** (`Clanek.Uvodnik`, migrace `UvodnikClanku`): zaškrtávátko v editoru
článku, štítek ve výpisu správy a na úvodu regaty stojí nad ostatními
novinkami. Dvě věci u toho byly rozhodnuté — **nejvýš jeden se vymáhá
přepsáním, ne chybou** (kdo označuje nový úvodník, chce právě to; hláška
„regata už úvodník má" by ho poslala hledat ten starý a mezitím by regata
neměla žádný), a **příznak bez regaty se odmítne větou**, protože článek
ročníku se na stránce regaty neobjeví a zaškrtnutý příznak by byl tichý
nesmysl. Zdědí tím všechno
hotové: editor strukturovaných bloků, čištění při zápisu (oddíl *Tělo
článku*), fotky v R2 a psaní dopředu s datem vydání. Pole na regatě by
vyrobilo druhý editor vedle článků, nedalo by se naplánovat a fotky by v něm
nebyly — a dovybavovalo by se to zpátky.

**Každá část má vlastní adresu; na úzké obrazovce se vykreslí jako akordeon.**
Dnes je závod jedna stránka (`web/app/serie/[slug]/zavody/[zavod]`). Části
dostanou vlastní cesty pod ní, a to ze dvou důvodů: posílají se na ně odkazy
— směrnice se vyvěšuje právě proto, aby šel poslat odkaz — a **mikrocache
drží každou adresu zvlášť**, takže tabule v hospodě i telefon u vody dostanou
jen svůj kus, ne celou stránku.

Na mobilu je z týchž adres akordeon otevřený na sekci, která odpovídá adrese.
**Má to jednu past:** akordeon nesmí natáhnout data všech částí, jinak je to
druhý tvar stránky s jinou cenou a mobil zaplatí i za to, co nerozbalil.
Načítá se tedy jen otevřená sekce a rozbalení jiné je navigace na její
adresu, ne nové vykreslení celku.

**Akordeon hotový 24. 10. 2026**, o čtrnáct dní po tabech — ty se nasadily
samy a na úzkém displeji zůstal pruh, který se tam nevejde. Filip to našel
sám (*„u malých rozměrů bych raději tab předělal něco jako akordeon"*).
Změřeno na `jarni-vitr` při 375 px: pruh měl **551 px obsahu v 335 px
místa, vidět byly tři sekce z pěti** a posuvník je schovaný, takže na Lodě
a Výsledky nevedla cesta. Pod 40 rem (640 px, kde se pruh ještě vejde) je
teď jeden řádek s otevřenou sekcí a „a 4 další"; rozbalí se na celý seznam
a klepnutí je navigace, přesně jak past výš žádá. Dělá to `<details>`, takže
bez javascriptu — jediný skript je `ZavriMimo` na Escape a klepnutí jinam.

## Stránka regaty: postavená (11.–12. 10. 2026)

Filip: *„udělat konečně tu stránku té regaty, je nepřehledná a spaghetti."*
Hotové sedmi PR (#229, #230, #231, #233, #234, #238, #240). Jeden soubor
o 572 řádcích s hlavní komponentou o 333 řádcích v kuse se rozdělil na
šest; obsah se nezměnil, ověřeno na pixel. Pak přišly **sekce místo
svitku** — Úvod · Směrnice · Trať · Lodě · Výsledky, každá s vlastní
adresou a vlastními daty — a stránka na telefonu spadla z 3985 na
1013 px.

Nad taby je **pruh upozornění z polí, která API vydávalo a web je nikde
neukazoval**: `StavRozjizdky.Probiha` → „Právě se jede 1. rozjížďka",
`RozjizdkaDto.startV` → „Start 2. rozjížďky v 14:30", k tomu přestavba
trati, nová směrnice do 7 dní, otevřené přihlášky a zrušení. Nejvýš tři
naráz. Vlajky u tabů jsou podle Závodních signálů (Směrnice L, Trať M,
Lodě P, Výsledky modrá); Úvod nese značku poháru, protože „celá regata"
žádný signál není.

### Tři věci, které z toho plynou pro další práci

**Pás partnerů je `position: fixed` se `z-index: 15`.** Cokoliv dalšího
u spodku okna s ním musí počítat — lišta počasí sedí nad ním a zajíždí za
něj, tlačítko „nahoru" jde o lištu výš.

**Tab se ukazuje i pro prázdnou sekci** (ročník se skrytými výsledky).
Taby nejsou nabídka odkazů, ale obsah stránky; sekce s vysvětlením, na
kterou nevede cesta, je přesně ta vada, kterou Filip našel u tabule
10. 10. 2026.

**Styly se v projektu nedělají výhradně třídami**, jak tvrdilo zadání,
které jsem na tu práci psal. Změřeno 12. 10. 2026: `style={{` je
v 15 souborech, z toho 9 ve správě. Na stránce zastávky se uklidily,
jinde ne — a tvrzení v zadání bylo moje, nepodložené.

### Co se vědomě neudělalo

Prezentace regaty jako na `cyc.cz/izolepa-cup` (program, časy,
představení) — Úvod dnes ukazuje články pořadatele, což je většina efektu
bez zásahu do API. (Úvodník jako příznak `Clanek` **od 20. 10. 2026 má**,
viz *Úvodník a taby*.) Rozprava a pokyny
rozhodčího v upozorněních — nemají datový typ. (Graf tlaku s historií je
**hotový 20. 10. 2026**; tady stálo, že „chce vlastní sbírání dat z ČHMÚ
v čase", a to od 18. 9. 2026 neplatilo — widget větru stahuje včerejší
i dnešní soubor stanice, takže 24 hodin měření po deseti minutách tam
leží. Byl to jediný důvod, proč se graf nedělal.) Alerty jako widget v bočním
panelu na širokém monitoru (Filipův nápad z 11. 10.).

**A jeden nález mimo rozsah:** `Boky` vykreslují widgety do DOM vícekrát
a CSS pak kopie schovává, takže se data načítají několikrát. Je to napříč
webem, ne jen na téhle stránce.

## Upozornění (push)

Appka má závodním lodím nosit informace — během závodu (odložený start,
změna trati, zkrácení) i v rámci poháru (přihlášky, výsledky, termíny).

Tohle je ta funkce, kvůli které nativní appka dává smysl. Web ani PWA by
to na iPhonu spolehlivě neuměly.

### Jak to bude postavené

| Vrstva | Čím |
|---|---|
| Odeslání | Expo Push Notification Service — obálka nad APNs a FCM |
| iOS transport | APNs (Apple) |
| Android transport | FCM (Firebase, zdarma) |
| Evidence příjemců | tabulka `Zarizeni` — token, platforma, odběry |

**Serverová část hotová 21. 10. 2026.** Do té doby to byl celý plán, ne
rozdělaná práce (audit 8. 10. 2026). Teď v kódu je:

| Co | Kde |
|---|---|
| Outbox | `Features/Upozorneni/Odeslani.cs`, migrace `Upozorneni` |
| Evidence příjemců | `Zarizeni` — token, platforma, odběry |
| Zápis do fronty | `UpozorneniSprava.Zarad` — **neukládá**, volá se v téže transakci jako změna |
| Odesílání | `ExpoPush` + úloha `OdesilaniUloha` (`Upozorneni__Odesilat`) |
| Registrace | `PUT /zarizeni`, **bez přihlášení** |
| První zpráva | publikace výsledků rozjížďky (`VysledkySprava.PublikujAsync`) |

**Co zbývá: appka.** `expo-notifications` v `app/package.json` není, takže
zatím není komu posílat — úkol pro odběr, který nikdo nemá, se odbaví jako
hotový. **Appka se k odběru hlásí od 24. 10.** (`app/src/lib/upozorneni.ts`,
přepínač na obrazovce ročníku): vyžádá oprávnění až u tlačítka, kde je
napsané, co bude chodit, a pošle token na `PUT /zarizeni`. Ověřeno proti
produkci jen tvarem požadavku — **push v Expo Go nefunguje** (od SDK 53),
doručení se musí vyzkoušet v APK na telefonu.

**Účastnická upozornění zůstávají nezačatá, ale už nestojí na identitě.**
Odložený start a změna trati potřebují vědět, které zařízení patří které
lodi — a tu vazbu od 21. 10. nese **mobilní klíč** (`Features/Klice/KlicLodi.cs`,
viz *Telefon jako mobilní klíč k lodi*). Druhé párování telefonu k lodi se
proto stavět nemá. Chybí jen spojit adresu doručení s klíčem: tabulka
`Zarizeni` dnes zná jen token a odběry, `PUT /zarizeni` je veřejný a klíč
neví. Je to jeden sloupec, ne nový mechanismus.

### Dvě úrovně upozornění

| Komu | Příklad | Přihlášení |
|---|---|---|
| **Veřejná** | výsledky publikovány, nový článek, termín závodu | **ne** — zařízení se přihlásí k odběru série nebo závodu |
| **Jen účastníkům** | odložený start, změna trati, informace pro lodě právě v závodě | **ano** |

Veřejná upozornění nesmějí vyžadovat účet — divák ani fanoušek nemá kvůli
termínu závodu nic zakládat.

Účastnická jsou jiný případ: musí se dát určit, **komu se posílají**. Cíl
je odvoditelný z dat — lodě, které mají `Ucast` na právě běžícím závodě —
ale k doručení je potřeba vědět, které zařízení patří které lodi. A to bez
identity nejde.

**Důsledek pro pořadí fází:** veřejná upozornění jsou hotová (fáze 7).
Účastnická původně stála na identitě (fáze 4); od mobilního klíče stojí na
něm, a ten účet nepotřebuje — klíč dává kapitán.

### Jak se z přihlášení stane „kormidelník lodi Anička"

Tohle je vlastní návrhový problém, ne detail. Uživatel se přihlásí přes
Zitadel a tím je to celé — systém pořád neví, ke které lodi patří.

**Rozhodnuto (Filip, 3. 10. 2026): tři cesty za sebou, od té, která nikoho
nestojí práci.**

| Pořadí | Cesta | Jak to chodí |
|---|---|---|
| 1 | **Shoda s kontaktem na přihlášce** | Účet s ověřeným e-mailem, který sedí s kontaktem lodi, dostane roli podle dat ročníku sám |
| 2 | **Kód z přihlášky** | Když e-mail nesedí: krátký kód, který pořadatel dává u registrace na papíře |
| 3 | **Nárok a potvrzení** | Zbytek posádky si řekne o loď, kapitán potvrdí — pořadatele to nezatíží |

**Ruční přiřazení správcem zůstává jako nouzová páka**, ne jako hlavní cesta.

Na co si dát pozor u každé: sdílená klubová adresa by cestou 1 spárovala
cizího člověka, proto se páruje jen **ověřený** e-mail a jen na kontakt té
jedné lodi. Kód z cesty 2 se dá přeposlat, proto má krátkou platnost —
a **kapitánem nedělá nikoho** (viz *Kapitána určuje správce* níž).

**Role vůči lodi: majitel, kapitán, posádka, fanoušek.** Trasu smí odeslat
jen kapitán nebo posádka, a jen za loď, se kterou jsou na té zastávce
přihlášení.

**Hotová první cesta (4. 10. 2026):** vazba `VazbaKLodi` (účet × loď × role
× původ) a párování podle e-mailu při každém přihlášení
(`Features/Lode/Parovani.cs`). Lodě účtu vydává `GET /ja/lode`.

| Pravidlo | Proč |
|---|---|
| páruje se jen e-mail, který vede k **právě jedné** osobě | sdílená klubová adresa by jinak připojila kdokoliv z klubu |
| osoba, která už patří jinému účtu, se nepřebírá | není to spor o kontakt, ale o to, kdo je ten člověk |
| majitel lodi → role majitel, kormidelník účasti → kapitán | silnější role vyhrává |
| role se **nesnižuje** | druhé přihlášení nesmí sebrat práva, která někdo vědomě udělil |
| unikátní index `(LodId, UzivatelId)` | bez něj by párování e-mailem i kódem vyrobilo dvě vazby |
| selhání párování neshodí přihlášení | `/ja` je od identity, ne od lodí |

**Hotová druhá cesta (4. 10. 2026):** připojovací kód (`PripojovaciKod`,
`Features/Lode/KodySprava.cs`) a web k němu.

| Věc | Jak |
|---|---|
| vystaví | pořadatel ročníku, rozhodčí, nebo kapitán či majitel lodi |
| platnost | 15 minut, použít smí víc lidí — posádka se připojuje z jednoho papíru |
| podoby | šest znaků k opsání a QR nad adresou `/pripojeni?kod=…`; QR kreslí **web** do SVG, API svou adresu vědět nemusí |
| abeceda | bez `0`, `1`, `I` a `O` — opisuje se z papíru u vody |
| role | **vždy posádka**; kdo roli má, o ni nepřijde (od 5. 10. 2026, dřív byl první kapitán) |
| neplatný kód | propadlý i vymyšlený dávají **tutéž** odpověď — ať z ní nejde vyčíst, že loď existuje |
| odebrání | kapitán, majitel, nebo správce ročníku; **posledního kapitána odebrat nejde** — pod zámkem lodi |

Stránky webu: `/pripojeni` (cíl QR, funguje i bez appky) a `/moje-lode`
(lodě účtu, posádka, vystavení kódu s QR). Odkaz je v profilové nabídce
každého přihlášeného — vazba k lodi není role ve správě.

**Kód i v přihláškách** (4. 10. 2026): v obrazovce pořadatele má každá loď
tlačítko *Vystavit kód k připojení* a kód se ukáže rovnou u ní, velkým
písmem i jako QR. Je to místo, kde pořadatel loď u registrace před sebou
skutečně má. Kvůli tomu vydává `LodNaZastavceDto` i `LodId` — kód se
vystavuje lodi, která žije napříč ročníky, ne přihlášce.

**Hotová třetí cesta (4. 10. 2026):** nárok na loď
(`Features/Lode/NarokNaLod.cs`) pro toho, na koho nesedl e-mail a kdo nemá
kód. Uživatel si o loď řekne, kapitán nebo majitel potvrdí.

| Pravidlo | Proč |
|---|---|
| nárok sám o sobě nedává **nic** | dokud ho někdo nepotvrdí, je to žádost, ne role |
| přijetí dělá **posádku**, ne kapitána | kapitána uděluje správce ročníku, žádná z cest párování |
| zamítnutí platí a nejde o loď žádat znovu | druhá žádost by byla obcházení kapitánova „ne" |
| o rozhodnutém nároku se podruhé nerozhoduje | jinak by šlo zamítnutí po čase tiše otočit |
| rozhodovat smí ten, kdo smí vystavit kód | kdo může někoho přivést, může i rozhodnout o tom, kdo se hlásí sám |

Endpointy: `POST /ja/naroky`, `GET /ja/naroky`, `GET /ja/lode/{lod}/naroky`
a `POST /ja/lode/{lod}/naroky/{narok}`.

**Web k nárokům** (4. 10. 2026): na `/pripojeni` je pod kódem blok *Kód
nemáš?* s výběrem lodi a poznámkou pro kapitána; na `/moje-lode` vidí
kapitán frontu žádostí u své lodi a vedle každé tlačítka *Přijmout jako
posádku* a *Zamítnout*, žadatel pak svoje žádosti i s tím, jak dopadly.
Výběr lodí bere `GET /serie/{slug}/lode`, a když aktuální ročník ještě
nikoho přihlášeného nemá, nabídne lodě z předchozího — ročník se publikuje
s kalendářem dřív, než se kdokoliv přihlásí.

**Zbývá:** čtečka QR v appce.

### Kapitána určuje správce

**Oprava nálezu A z oponentury (5. 10. 2026).** Do té doby dával kapitánství
připojovací kód prvnímu, kdo ho zadal, a žádná cesta pak roli existující
vazby neměnila. Scénář, který to rozbil, je běžný: pořadatel vystaví kód
u registrace, posádka má jeden papír, kapitánem se stane ten, kdo byl
nejrychlejší na telefonu. Opravit to nešlo — posledního kapitána nejde
odebrat, jiného nebylo jak přidat, takže loď zůstala se špatným kapitánem
a jedinou cestou zpět byl zápis do databáze. `PuvodVazby.Rucne` sice popisoval
nouzovou páku, ale nikde v kódu nebyl.

| Věc | Jak |
|---|---|
| kód, nárok ani párování kapitána **neudělují** | pořadí u stolu nemá rozhodovat o pravomoci |
| kapitána určuje **správce ročníku** | vazba platí celý rok a napříč zastávkami, pověření k jedné regatě na ni nemá dosáhnout |
| loď bez kapitána je **normální stav** | čeká na určení, není to chyba |
| převod je **jeden úkon v jedné transakci** | mezi dvěma požadavky by loď měla dva kapitány, nebo žádného |
| dosavadní kapitán → posádka, **majitel zůstává** | vlastnictví je fakt o ročníku, ne pravomoc k předání |
| majitele tudy nastavit nejde | patří k vlastnictví lodi, oprava je v přihláškách |
| každá změna běží **pod `FOR UPDATE` na řádku lodi** | bez zámku si dva souběžné požadavky přečtou tentýž stav a pravidlo o posledním kapitánovi je jen zdání |
| každá změna nechá **záznam** (`ZmenaRoleKLodi`) | kdo, komu, odkud kam a kdy; pravomoc, kterou nejde dohledat, není pravomoc |
| ručně určenou roli **párování nepřepíše** | jinak by příští přihlášení opravu zrušilo; rozhoduje `RoleUrcenaRucne`, ne jen původ vazby |
| odebranou vazbu **párování nevrací** | jinak by stačilo se přihlásit a člověk je u lodi zpátky |
| kapitáni z doby před opravou se **nepřepisují** | migrace by jim roli buď nechala bez prověření, nebo sebrala i tam, kde je správná — správce je dostane na obrazovku po jedné jako *ke kontrole* |

Endpointy (správce ročníku, loď musí být v jeho ročníku):
`GET /sprava/serie/{serie}/lode`, `GET …/lode/{lod}`,
`PUT …/lode/{lod}/kapitan`, `PUT …/lode/{lod}/vazby/{vazba}/role`
a `DELETE …/lode/{lod}/vazby/{vazba}`.

**Obrazovka správce** je na `/sprava/{serie}/lode`: lodě ročníku, nahoře ty
bez kapitána a s kapitánem od kódu *ke kontrole*, u vybrané lodi posádka
i s tím, odkud se tam vzala a kdo jí roli určil, k tomu určení kapitána,
potvrzení role, změna role, odebrání a historie změn. Odkaz v nabídce
profilu má jen správce ročníku, ne rozhodčí.

**Zbývá:** projít ji v prohlížeči. Testy i tvary odpovědí proti produkci
sedí, ale obrazovku samotnou nikdo neviděl — `tools/fake-api.py` k ní
endpointy má, takže jde rozjet bez databáze.

Platí pravidlo platformy č. 5: `Osoba` má **volitelné** napojení na interní
`UserId`. Většina osob v systému žádný účet mít nebude — figurují jen jako
majitelé a členové posádek.

### Co to znamená pro přenositelnost

`FCM` obejít nejde — na Androidu je to jediná cesta, jak doručit push.
Závislost na **Expo** je naproti tomu tenká: je to odesílací služba, kterou
lze nahradit vlastním odesíláním přes APNs a FCM. Lock-in je tedy v Googlu
a Applu, ne v Expu, a ten se z podstaty platformy vzít nedá.

### Spouští Outbox

Odložená položka platformy **Outbox** má spoušť „první commit, po kterém
nesmí být ztracena externí akce". Zpráva rozhodčího lodím na vodě je přesně
ona: když se uloží „start odložen" a odeslání selže, nikdo se to nedozví.

Řeší se to ve fázi, kdy vzniká odesílání — ne dřív.

**Data pro „změnu trati" už ale leží hotová** (8. 10. 2026): přenastavení
bóje zakládá nový záznam a ten nese `NahrazujeId` na svého předchůdce
(`PipniAsync` ve `Features/Boje/BojeSprava.cs`), zatímco **starému** se
zapíše `NahrazenaV` (týž `PipniAsync`, popsané u `Boje.NahrazenaV`). Je tedy z čeho
zprávu postavit i čím doložit, jak trať stála předtím. Chybí jedině
odeslání — a s ním právě ten Outbox.

### Appka je oficiální vývěska (Filip, 3. 10. 2026)

Rozhodnuto: **appka je oficiální vývěskou závodu.** Tři důsledky, bez
kterých to neplatí:

1. **Musí to říct plachetní směrnice** té zastávky. Bez věty ve směrnici je
   appka jen pohodlí navíc, ať v ní stojí cokoliv.
2. **Vyvěšení má čas, autora a historii.** Co bylo vyvěšeno, kdy a kým —
   a nesmí to jít tiše přepsat. Oprava je nové vyvěšení, ne přepis.
3. **Push není doručení.** Vývěska je místo, kam se chodí dívat; upozornění
   je služba navíc. Jinak by neúspěšné doručení zpochybnilo start.

Web a appka ukazují totéž a ze stejného zdroje — dvě vývěsky, které se
rozcházejí, jsou horší než jedna.

### Vývěska v telefonu: megafon a cíl zprávy — nápad (Filip, 9. 11. 2026)

Filip přinesl pruh hlášení z webu Vendée Globe — *„hezké znázornění alertu
pro posádky (jen inspirace)"* — a po upřesnění z něj zbyly dvě věci.

<b>Megafon s počtem nepřečtených.</b> Vývěska dnes míří jen na tabuli:
`Vyveska` ve správě trackeru má strop délky textu právě proto, že *„delší
text by se na televizi stejně nepřečetl"*. Kdo zrovna není u břehu před
tabulí, o zprávě neví. Značka v hlavičce appky to spraví, a <b>megafon je
lepší než zvoneček</b>: zvoneček znamená „aplikace má novinku", megafon
„pořadatel mluví" — a na vodě je tohle to jediné, co rozhoduje, jestli se
posádka vůbec podívá. Číslo vedle něj řekne, kolik toho je, takže se dá
odejít a vrátit se a vědět, že nic neuteklo.

Sedí to k rozhodnutí <i>push není doručení</i> výš: značka je pasivní a čeká,
až se posádka podívá. Je to ta „služba navíc", ne doručení, takže vývěsku
jako místo, kam se chodí dívat, nijak nezpochybňuje.

<b>Cíl zprávy jako příznak, ne odkaz v textu.</b> U nich je „Find out more"
součástí věty. U nás by měl pořadatel vybrat, k čemu se zpráva váže
(směrnice, trať, rozjížďka, program), a odkaz si z toho appka poskládá sama.
Dva důvody: píše se to na vodě na telefonu, kde je lepení adresy to poslední,
co jde zvládnout — a hlavně <b>na tabuli je odkaz k ničemu</b>, televizi
nikdo neproklepne. Z téhož příznaku tam místo odkazu vyjde věta („nová verze
směrnice visí na vývěsce"), takže obě místa dál říkají totéž ze stejného
zdroje.

<b>Co se nebere.</b> Barva — oranžová a červená už u druhů zprávy význam
nesou, takže megafon ať si ji bere od nejvážnější nepřečtené, jinak vznikne
čtvrtý barevný slovník. Běžící text — na tabuli se nedá dočíst, když se na
něj člověk podívá v půlce, a na telefonu za jízdy je pohyblivý text nejhorší
možná volba. Ikonky uvnitř textu (u nich medaile za umístění) — za měsíc jsou
v hlášeních tři způsoby, jak se napíše totéž; když má mít zpráva značku, ať
plyne z druhu, ne z toho, co kdo napsal do pole.

<b>Pořadí:</b> megafon první, příznak s ním. Dokud je vývěska jen na tabuli,
nemá odkaz kde fungovat.

## Tracker

Appka zaznamenává trasu lodi během závodu; po dojezdu si ji každý prohlédne
a porovná. Tohle je funkce, kterou web neumí a nikdy umět nebude.

Zároveň je to **samostatný projekt velikosti zbytku appky.** Mapa je ta
snadná část, těžké je všechno kolem ní.

### Živá mapa visí i pod výsledky (Filip, 24. 10. 2026)

*„Řekl bych, že se hodí tracking dolů na stránku výsledků."* Sedí to:
**kdo zapisuje cíl, je právě ten, koho zajímá, kdo je ještě na vodě** —
tatáž osoba ve stejnou chvíli, takže ptát se o obrazovku vedle je zbytečná
cesta. Mapa je proto panel (`tracker/[zavod]/panel.tsx`), který stojí na
obou obrazovkách; načítání i geometrie jsou v něm, aby druhé místo nebylo
druhá pravda.

**Vlastní stránka trackeru zůstává.** Na telefonu u cíle je mapa přes celý
displej něco jiného než mapa pod seznamem rozjížděk, a člověk tam jde kvůli
ní — kreslí se proto vždycky. Pod výsledky se mimo závod ukáže jen řádek
s odkazem: prázdná mapa by byla velká díra, která nic neříká, a klientská
část by se každých pět vteřin ptala na nic.

**Cestou se našly dvě vady na telefonu**, obě změřené při 375 px a obě
starší než tahle změna:

| Co | Změřeno | Oprava |
|---|---|---|
| tabulka lodí posouvala celou obrazovku | 574 px v 375 px, stránka ujížděla o 219 px do strany | `.tabulka-obal`, tedy domácí obal s vlastním posuvem |
| na trackeru zbylo na mapu 19 px | žebříček držel `flex: 0 0 300px` | pod 900 px se skládá pod sebe |

Ta druhá je poučná: `.nacrt` má pod 900 px pravidlo na jeden sloupec, jenže
tracker si `.nacrt` přepisuje na `flex` kvůli stropu 16 : 9 na ultrawide —
a **`grid-template-columns` flexbox ignoruje**. Pravidlo tedy existovalo
a nedělalo nic.

**Dodělané 24. 10. 2026 (Filip: *„udělej ty tři zbylé věci"*).** Tracker byl
hotová funkce, na kterou nevedla cesta — tatáž vada jako u tabule 10. 10.:

| Co | Jak to je teď |
|---|---|
| chyběl v rozcestníku | `polozkyZastavky` má *Živé polohy lodí* vedle bójí, pro pořadatele regaty i rozhodčího ročníku |
| z veřejné regaty nevedl odkaz na mapu mimo závodní den | v sekci *Trať* stojí odkaz na tabuli regaty vždycky, ne jen v upozornění „právě se jede rozjížďka" |
| stránka trackeru nehlídala roli | ptá se na **tutéž podmínku jako API** a říká větu místo prázdné mapy |

U toho třetího byl první pokus špatně a měření to ukázalo: větvit se dalo
podle `stav` z `nactiTrat`, jenže **trať smí číst i ten, kdo na polohy
nemá** — účet bez role v ročníku prošel a mapu dostal. Správná podmínka je
opsaná z `PolohyEndpoints`: pořadatel téhle regaty, nebo rozhodčí ročníku.
Rozhodnutí zůstává na API; tohle je jen to, aby obrazovka řekla pravdu.

**Co zůstalo mimo:** ostatní obrazovky správy taky nevracejí 404, ale větu
(ověřeno na bójích, směrnicích, přihláškách) — dřívější poznámka o 404 byla
nepřesná a tracker se teď chová jako zbytek.

### Pilot do května 2027, ne celý tracker (Filip, 9. 10. 2026)

Dvě nezávislé oponentury se shodly, že celý popsaný tracker se do sezóny
2027 nevejde — rozpočet je kolem **155 hodin** a zbývá v něm i fronta
z auditu a nedodělaná fáze 5. Rozešly se v tom, jestli se vejde aspoň
pilot. **Filip rozhodl, že ano.**

**Co pilot je:** jeden telefon na loď, záznam a odesílání polohy, nahrání
po dojezdu. Sezóna se s ním dá zahájit **i bez veřejné živé mapy** — první
hodnota je v tom, že trasy vůbec vzniknou a dá se na nich zjistit, co
z téhle kapitoly stojí za doděláni.

**Co do pilotu nepatří** (obě oponentury se na tom shodly): automatické
slučování víc telefonů, zhušťování podle kurzu, pořadí na vodě, přehrávání
s grafem rychlosti, porovnání dvou lodí, režim Expert. Všechno to snese
rok odkladu a nic z toho se bez skutečných tras stejně nedá ověřit.

**Scénáře přijetí, opravené 9. 10. 2026 po druhém kole oponentury.** Původní
pětice obsahovala dva, které zkoušejí funkce, jež pilot **nemá** — odvolání
souhlasu při zahřáté cache a přestavbu trati při přehrávání. Podmínka přijetí
pro něco, co neexistuje, se nedá splnit; obojí patří k veřejné živé mapě,
respektive k přehrávání, a zůstává tam. Na tom se shodly obě oponentury
nezávisle.

Pilot se přejímá na tomhle:

1. **Zamčený telefon** — záznam běží po celou deklarovanou dobu, měří se
   i spotřeba.
2. **Systém zabil appku v půlce závodu.** Zamčený telefon není ten těžký
   případ, zabitý proces je. Zapsaná část musí přežít a záznam pokračovat.
   **Tohle je nejpravděpodobnější skutečná porucha** a jediná, která
   z pilotu udělá nulu.
3. **Výpadek a doposlání** — žádné duplicity ani ztracený potvrzený úsek.
4. **Přerušené nahrání** se dá dokončit.
5. **Posádka zapomene záznam ukončit** — trasa jinak pokračuje přes hospodu
   domů a appka zaznamená, kde kdo bydlí. Chce to ostříhání na okno závodu
   a dotaz po dojezdu. **Je to věc soukromí, ne pohodlí.**
6. **Telefon přiřazený ke špatné lodi** — potvrzení jména lodi při startu
   záznamu.

**V pilotu musí být i způsob, jak se na výsledek podívat.** „Trasy vůbec
vzniknou" je hodnota jen tehdy, když někdo řekne „vzorkování je moc hrubé"
nebo „baterka umřela v šesté hodině". Stačí stažení trasy, počet bodů
a časový rozsah — bez toho vzniknou soubory, které nikdo neotevře.

**Čas je z telefonu, a ten se dá přestavit.** Trasa nahraná po dojezdu nese
výhradně časy z telefonu, takže se musí rozhodnout, co s body v budoucnosti
a s telefonem, kterému skočily hodiny. Jinak se první dlouhá trasa nedá
přiložit ke stavu trati — a to je jediný důvod, proč se historie trati vede.

**Pilot musí jít opustit.** Regata, přijetí trati ani výsledky nesmějí
vyžadovat zapnutý tracker a už nahrané záznamy zůstávají. K tomu patří
**termín rozhodnutí**: nesplněná přejímka znamená neveřejnou zkoušku nebo
vypnutí pilotu, ne opravy mezi dvěma rozjížďkami.

**Míří na konkrétní regatu, ne „na sezónu".** Pilot, který smí debutovat na
druhém nebo třetím závodě 2027, nemusí být hotový k 15. květnu a přestane
soupeřit o hodiny se stavy trati.

**Vyvíjí se pro obě platformy, iOS se zkouší v simulátoru, účet u Applu se
nekupuje** (Filip, 9. 10. 2026: *„postav to i pro Apple, já to zatím budu
spouštět v simulátoru, ale vyvinuté to mít budeme pro obě platformy"*). Dev
build pro simulátor se nepodepisuje, takže na něj účet potřeba není.
Oddíl `ios` s `bundleIdentifier` (`cz.klihovka.orlickypohar`) appka od
20. 10. 2026 má.

**Co tím ale neodpadlo.** Simulátor neprokáže přejímací podmínky 1 a 2, tedy
zamčený telefon se spotřebou a appku zabitou systémem v půlce závodu — a to
je právě ta „nejpravděpodobnější skutečná porucha". Na ně je potřeba fyzický
telefon. Volné Apple ID dev build z Xcode podepíše, ale profil platí sedm
dní, takže na **cizí** iPhone se tím appka rozumně nedostane; k tomu vede
EAS Build s interní distribucí nebo TestFlight, a ty ten zaplacený účet
chtějí. **Přejímka pilotu na iOSu tedy zůstává za rozhodnutím o 99 $** a ten
termín je kalendář, ne hodiny. Na Androidu nic z toho neplatí — `npm run apk`
staví interní APK (`eas build --profile preview`) už dnes.

### Kdy smí záznam vůbec běžet (Filip, 21. 10. 2026)

Filip doplnil pravidla, která z trackeru dělají nástroj regaty, a ne sledovací
zařízení. **Záznam smí běžet, jen když platí všechno z toho:**

1. loď je přihlášená do té regaty,
2. telefon patří někomu z posádky nebo kapitánovi,
3. běží **okno** té regaty.

**Okno, ne kalendářní den.** Den by nestačil: dvacetičtyřhodinovka startuje
9. 7. 2027 v 19:00 a končí až druhý den večer, FxCK CANCER je dvoudenní
(14.–15. 8.). Telefon si proto stáhne **seznam oken dopředu** a řídí se jím
i bez signálu — tentýž mechanismus, jaký plán používá pro frekvenci
vzorkování. Změna od pořadatele se projeví, až telefon chytí signál.

**Mezi dny se nesleduje.** *„Nechceme sledovat závodníky, jak nám lezou po
hospodě a areálu mariny ve svém volném čase."* Pořadatel okno na konci
prvního dne zavře a ráno otevře znovu. Každé okno má navíc **tvrdý konec**,
který platí, i když pořadatel zapomene cokoli vypnout — jinak se vrátíme
k trase přes hospodu domů, tedy k přejímací podmínce č. 5.

**Ráno to chce jedno ťuknutí a nejde to obejít.** iOS appku, které se záznam
ukončil, sám neprobudí — spustí ji na pozadí jedině tehdy, když má aktivní
odběr polohy. Obejít by to šlo jen tím, že GPS poběží celou noc a appka
nebude zapisovat; to je ale přesně to sledování po hospodě, jen s výmluvou,
a proto se to **nedělá**. Po ranním zatroubení tedy někdo na lodi appku
otevře a ťukne *Pokračovat*; z plánu je vidět, že jde o druhý den téže
regaty, takže se na loď neptá znovu a připojí k téže trase.

**Telefon jde odpojit od lodi — a smí to kdokoli z těch tří:** pořadatel,
kapitán, nebo **sám ten člen posádky**. Ta poslední cesta je důležitější,
než vypadá: kdo odjede na druhý den domů, vypne si to sám a není odkázaný na
to, že na něj někdo nezapomene. Plán tutéž past (*„telefon, který zůstal
v autě"*) dosud řešil automatikou — ignorovat zdroj vzdálený od ostatních
víc než pár set metrů. **Vědomé odpojení je lepší:** u lodi v marině
a člena posádky na parkovišti by automatika sáhla vedle. Automatika smí
zůstat jako záchrana, ne jako jediné řešení.

**V pilotu je to bezpředmětné** — jeden telefon na loď nemá co odpojovat.
Patří to ke slučování víc telefonů, tedy za pilot.

### Okno závodního dne se věší na rozpravu (Filip, 21. 10. 2026)

Okno nesmí viset jen na termínové listině: start se posouvá podle větru.
Pořadatel ho proto otevírá a zavírá sám — a **úkonem, kterým se otevírá, je
rozprava**. Dělá se tak jako tak, jsou při ní všichni pohromadě a je dost
dlouho před startem. Druhý den regaty má rozpravu taky.

**Proč navěsit na existující úkon a nedělat nové tlačítko:** každé
samostatné tlačítko je tlačítko, na které se dá zapomenout — a zapomenutý
konec dne znamená přesně to sledování po hospodě. Pro konec dne platí totéž:
má to být úkon, který se stejně odehraje (vyhlášení, uzavření poslední
rozjížďky), ne zvláštní krok navíc.

Rozprava má i lidskou stránku: je to okamžik, kdy rozhodčí k posádkám mluví,
takže *„zapněte si trackery"* tam zapadne přirozeně a systém ve stejné
chvíli otevře okno.

**Start a cíl je příliš těsný ořez** (Filip, 21. 10. 2026). Okno musí mít
rezervu na obou stranách:

- **Před startem je procedura** — pět minut varování, manévrování u linie,
  hledání místa. Takticky je z toho na trase vidět víc než z celého zbytku
  rozjížďky; ořez na výstřel by zahodil to nejcennější.
- **Po dojezdu je dobré vědět, kde loď je.** To je bezpečnostní rozměr,
  který plán dosud nikde neměl: **poslední známá poloha lodi, která se
  nevrátila**, je věc, kterou chcete mít na přehradě za šera nebo ve
  zhoršeném počasí, i kdyby tracker nikdy nikomu neukázal jedinou
  rozjížďku. Je to samostatný důvod pro celou tuhle kapitolu.

**Tracker běží celý blok na vodě, uchovává se jen okno rozjížďky**
(Filip, 21. 10. 2026). To jsou dvě různé věci a je dobré je nemíchat:

| | Jak dlouho |
|---|---|
| **tracker zaznamenává** | celý blok na vodě, od rozpravy po konec dne |
| **trasa se uchovává** | od začátku startovní procedury do **10 minut po dojezdu** každé rozjížďky |
| **poslední známá poloha** | drží se do uzavření dne pořadatelem, pak se zahodí |

**Proč ořez:** *„Trasa bude hezká a nebude se do ní motat to klikování při
balení plachet nebo koupání v zátoce mezi rozjížďkami."* Je to zároveň
čitelnost i soukromí — kde se kdo mezi rozjížďkami koupal, do výsledků
regaty nepatří.

**Proč samostatná poslední poloha:** ořez na +10 minut skončí někde na vodě,
takže návrat do mariny v uchované trase není. Na otázku *„kde je LUNA?"* ale
stačí **jediný bod**, ne celá trasa návratu. Drží se proto odděleně a jen do
chvíle, než pořadatel den uzavře.

**Používá se během celého dne, ne až po dojezdu** (Filip, 21. 10. 2026):

- **Před zahájením procedury**, když se na loď čeká — *„kde je, ještě
  nedorazila na pole?"*. Rozhodčí se podle toho rozhodne, jestli start
  odložit, nebo ne.
- **Když loď shání závodní výbor** kdykoli během dne.
- **Po dojezdu**, dokud nejsou všichni zpátky.

Patří proto do pořadatelského přehledu u každé lodi — ne jako mapa, ale jako
údaj typu *„před 2 min, 1,2 km od startovní linie"*. Na mapu se dá kliknout,
ale odpověď na otázku *„čekáme, nebo startujeme?"* musí být vidět hned.

**Appka tím zůstává hloupá a tedy odolná:** zaznamenává a neřeší, co je
závod a co čekání. ~~Ořez přijde až při zpracování — v telefonu, před
nahráním, aby se nenahrávalo nic, co se stejně má zahodit.~~

**Ořez v telefonu padl s průběžným přenosem** (24. 10. 2026). Obojí najednou
nejde: ořez na okno rozjížďky potřebuje vědět, kdy rozjížďka skončila, a to
se telefon dozví až po dojezdu — kdežto průběžně se odesílá dávno předtím.
A odesílat se musí i mimo rozjížďku, protože *„kde je LUNA?"* a *„čekáme,
nebo startujeme?"* jsou otázky z doby, kdy žádná rozjížďka neběží.

Ořez se tím stěhuje **na server a mění se z nevysílání na mazání**: server
dostane celý blok na vodě a po uzavření rozjížďky zahodí, co je mimo
uchovávané okno. Appka zůstává hloupá, jen hloupější, než plán počítal.

**Cena je v soukromí, ne v datech.** Mezi uzavřením rozjížďky a smazáním má
server chvíli i to, co se má zahodit — tedy přesně to koupání v zátoce,
kvůli kterému ořez vznikl. Dvě věci to drží: mazat **hned při uzavření
rozjížďky** (ne nočním úklidem) a do té doby ta data nikomu nevydávat
kromě rozhodčího, který je stejně vidí živě. Tvrdý konec okna platí dál
a je poslední pojistkou pro den, který nikdo neuzavřel.

**Ořezává se i při vydávání ven, ne jen při mazání** (Filip, 24. 10. 2026:
*„to, do čeho nikomu nic není, nebudeme live vysílat veřejně, i když loď
svoji pozici oznamovat bude"*). Oponentura 24. 10. 2026 ukázala, že bez
toho odůvodnění ořezu nedrží: přepínač *živý přenos ven* by veřejnosti
posílal průběžný tok z **celého bloku na vodě**, tedy přesně to, co se po
uzavření rozjížďky maže, a mazání by z ochrany udělalo úklid archivu.

| | Co vidí |
|---|---|
| **rozhodčí a pořadatel** | celý blok na vodě, průběžně |
| **veřejnost** | jen to, co je uvnitř okna rozjížďky |
| **telefon** | hlásí pořád, bez ohledu na obojí |

**Loď hlásí dál i mimo okno** — jinak by zmizela z pořadatelského přehledu
zrovna ve chvílích, kvůli kterým ten přehled vznikl (*„kde je LUNA?"*,
*„čekáme, nebo startujeme?"*). Veřejný výdej se jen zavře.

**Prakticky to znamená, že veřejný tok běží od začátku startovní procedury
do dojezdu**, a pak se zastaví. Ořez zezadu se nedá udělat dopředu — kdy
rozjížďka skončí, se server dozví až potom —, takže se vydávání vypíná,
ne dodatečně maže.

**Poslední známá poloha ven nepatří vůbec.** Je to bezpečnostní údaj pro
závodní výbor a drží se mimo uchovávané okno schválně; veřejnosti by
odpovídala na otázku, kterou si nemá klást.

**Den se dělí na bloky, ne na jeden kus.** U Radavy se po třech rozjížďkách
jde na oběd a odpoledne se pokračuje. **Přes oběd se tracker nevypíná**
(Filip: *„na obědě asi nemusíme tracker vypínat"*) — pauza je krátká, lodě
zůstávají u mola a vypnutí by znamenalo, že po obědě musí čtyřicet posádek
ručně ťuknout *Pokračovat*, protože iOS appku sám neprobudí. Půlka by na to
zapomněla a odpolední rozjížďky by zůstaly bez trasy. Vypíná se až na konci
dne; polední pauza v marině není večer v hospodě.

### Kontrola trackerů před procedurou (Filip, 21. 10. 2026)

Filip navrhl proceduru, ne funkci — a to je na tom to cenné, protože se dá
nacvičit a opakovat každou regatu stejně:

1. Od pořadatele přijde **„all ships tracker check"**.
2. Posádky zkontrolují, že trackují; **appka to umí sama a při problému
   pípne**.
3. Až v seznamu **všichni zezelenají**, pořadatel zahájí proceduru.

*(Filip pro ten okamžik navrhl název „smoke on" podle Red Bull Air Race.)*

**Zelená nemusí být odpověď na dotaz.** Když appky posílají polohy, stačí
pořadateli **čerstvost**: zelená = poslední bod mladší než minuta. Žádná
obousměrná komunikace, která by na vodě stejně padala. Aktivní check má ale
jednu výhodu navíc — **donutí telefon zkusit to teď** místo čekání na další
interval. Patří tam proto obojí: seznam svítí sám podle čerstvosti a
tlačítko *tracker check* pošle pobídku.

**Pípnutí při problému je to podstatné.** Posádka se na vodě na telefon
nedívá. Když tracker přestane posílat, musí si o pozornost říct sám — jinak
se na to přijde až ve chvíli, kdy pořadatel vidí červenou a shání loď
vysílačkou. Je to tentýž údaj jako ve stavovém panelu, jen přednesený, aniž
by se někdo musel dívat.

**Dává to procedurálně smysl i proti zapomenutí:** kontrola proběhne před
zahájením procedury, tedy ve chvíli, kdy se s tím ještě dá něco dělat. Po
startu už je pozdě.

**Totéž patří na rozpravu, jako check-in** (Filip, 21. 10. 2026) — *„my
i oni"*, tedy oboustranně: pořadatel vidí, kdo dorazil, posádka vidí, že je
odbavená. Jsou to dvě kontroly v různých okamžicích a každá odpovídá na
jinou otázku:

| Kdy | Co se ptá | Proč tam |
|---|---|---|
| **rozprava — check-in** | „jsme tu a máme funkční tracker" | organizační; je **čas problém vyřešit** — doinstalovat appku, zapnout oprávnění, půjčit telefon |
| **před procedurou — tracker check** | „posílá to teď" | provozní, vteřinová záležitost těsně před startem |

Check-in na rozpravě má hodnotu i mimo tracker: **je to prezence**, která se
dnes dělá na papíře nebo podle toho, koho rozhodčí vidí. Tím se z něj stává
úkon, který pořadatel dělá kvůli sobě, a kontrola trackeru se na něj jen
sveze — což je přesně ten druh návrhu, který přežije, protože nikoho nestojí
krok navíc.

### Vlastní trackery: jednou možná, teď ne (Filip, 21. 10. 2026)

*„V budoucnu bychom mohli používat naše trackery a nějaké jednoduché GPS
mobilní, které připneme k lodi, ale to je drahé a není to na pořadu dne."*

**Co by to řešilo:** vlastní krabička je nezávislá na posádce — nemá vybitou
baterku od navigace, nezapomene se zapnout, nikdo si u ní neuklepne
oprávnění na *Povolit jednou*. Data by byla konzistentní napříč celým polem.

**Proč kupovaná řešení nesedí:** profesionální jachtařské trackery jsou
drahé hlavně proto, že jsou **satelitní** — dělají se pro moře. Orlík má
normální pokrytí, takže celá ta kategorie odpadá. Levné GSM trackery zase
vznikly proti krádeži lodí, takže šetří baterii a hlásí se **po minutách**;
plán přitom u hlavního zdroje chce 5–10 s, protože minutový interval
neukáže obrátku.

**Vlastní krabička z ESP32 je ale v jiné cenové třídě** (Filip, 21. 10.
2026). ESP32 ~100–200 Kč, GPS modul NEO-6M/8M ~150–300 Kč, článek, krabička
— **řádově 500–1000 Kč za kus**. Klíčová vlastnost: **ESP32 má WiFi**, takže
zapisuje celý závod offline a po návratu do mariny trasu sám nahraje. Žádná
SIM, žádný tarif, žádný měsíční poplatek — a přesně to, co pilot potřebuje,
protože **živou mapu nemá**. Spotřeba vychází kolem 80 mA (GPS ~40, ESP32
bez WiFi podobně), tedy necelé 2 Ah na dvacetičtyřhodinovku; jeden článek
18650 to utáhne s rezervou a nejede u toho displej ani rádio.

**Čeho se bát: není to nákup, je to výroba.** Čtyřicet kusů znamená pájení,
firmware, vodotěsnost a pak trvalou údržbu — někdo je bude nabíjet, opravovat
a hledat. To je přesně ten druh věci, která se po druhé sezóně rozpadne,
když visí na jednom člověku.

**Rozumné pořadí:** postavit **jeden nebo dva kusy** a vzít je na regatu
vedle telefonů. Porovnat trasy ze stejné lodi — z telefonu a z krabičky.
Z toho se pozná, jestli je rozdíl v kvalitě dat takový, aby se do série
vyplatilo jít. Víkendová práce, ne projekt.

**Živá mapa by nechtěla GSM, ale LoRa.** SIM a tarif v každé krabičce je
donekonečna placený účet; LoRa modul stojí ~300 Kč navíc a gateway na břehu
stačí **jedna pro celou regatu**. Tři věci se musí spočítat dopředu:
**duty cycle** (v pásmu 868 MHz smí zařízení vysílat 1 % času — jedna loď se
vejde pohodlně, čtyřicet na jednom kanálu zahltí éter), **dosah v údolí**
(Orlík je zaříznutý mezi kopce; pro vymezené závodní pole by jedna gateway
u startovní linie stačila, pro dálkovou plavbu přes půl nádrže ne) a
**kdo to postaví**. Je to ale odpověď na otázku „chceme vidět lodě v reálném
čase", a ta přijde na řadu až po pilotu.

**A proč je pilot správné pořadí:** je to levný způsob, jak zjistit, jestli
se do hardwaru vyplatí jít. Když si po sezóně trasy nikdo neotevře, ušetřilo
se za čtyřicet krabiček. Když naopak posádky budou nadávat, že jim telefon
na dvacetičtyřhodinovce umřel v šesté hodině, je to změřený argument, který
se dá někomu předložit — a to je přesně ten druh odpovědi, kvůli kterému
plán pilot zavedl.

### Stříhání se nesmí trefovat naslepo (Filip, 21. 10. 2026)

Dnešní tlačítka *−15 / −30 / −60 min* jsou slepá: posádka nevidí, do kterého
času sáhnou. *„Ten střih bych ještě vyladil, aby nám nestřihli do jízdy."*
Na houpající se lodi po závodě je to knoflík, kterým si někdo ustřihne
poslední rozjížďku.

- **Správné řešení je okno závodu:** ostříhat na *start první rozjížďky až
  dojezd poslední* (plus rezerva výš). Appka ten údaj zná ze serveru a nikdo
  se nemusí trefovat. Je to tentýž údaj jako pro tvrdý konec záznamu —
  postaví se jednou, použije dvakrát.
- **Dokud ho nemá, musí být ruční stříhání čitelné:** místo *−15 min*
  ukázat konkrétní čas a následek — *„ostříhat vše po 14:32 — smaže 180
  bodů, trasa skončí u mola"*. Člověk pak vidí, co dělá.

### Appka musí ukazovat, že to jede (Filip, 21. 10. 2026)

*„V appce je potřeba signalizovat, že máme funkční GPS, že jsme sledováni
a že komunikujeme se serverem."* Posádka na vodě potřebuje vidět stav, ne
doufat. Tři řádky, každý s **čerstvým** údajem, ne s kontrolkou:

| Co | Co ukazuje | Jde vypnout? |
|---|---|---|
| GPS | kdy přišel poslední bod a s jakou přesností | ne (systémové) — ale jde odskočit do Nastavení |
| záznam | běží od kdy, kolik bodů | **ano**, to je ten hlavní knoflík |
| server | kolik bodů odesláno a kdy, kolik čeká | ano — bez signálu nemá smysl žrát baterku |

**„Poslední bod před 4 s, přesnost 6 m" říká víc než zelená kontrolka.**
Příznak „poslední bod před třemi minutami" je varování, i když je formálně
všechno zapnuté.

**Propíchnout a vypnout jsou dvě různá tlačítka.** *Propíchnout* zkusí
**teď hned** získat polohu a dotknout se serveru a ukáže výsledek — nic
nerozbije, dá se mačkat libovolně. *Vypnout záznam* je zásah do trasy:
po opětovném zapnutí si iOS k první poloze chvíli hledá družice a vznikne
přesně ta díra, které se posádka bojí. V UI proto patří odděleně, ať se
jedno neťukne místo druhého na houpající se lodi.

**Stav serveru pilot zatím nemá co ukazovat**, protože nahrávání nemá;
zbylé dva řádky dávají smysl hned.

### Pořadatel vidí, které lodě posílají (Filip, 21. 10. 2026)

*„Appku si nahodí sami a jedou dál. My jen uvidíme, že máme polohy lodí,
nebo ne."* Pořadatel tedy nemá nic spouštět ani nastavovat na cizích
telefonech — má jen **přehled, od kterých lodí chodí polohy**.

Proč to stojí za postavení hned, jak bude nahrávání: porucha se jinak zjistí
až po dojezdu nad prázdnou trasou. Stačí seznam přihlášených lodí a u každé
poslední přijatý bod — *„LUNA: před 8 s"*, *„PEZI: nic"*. Z toho se před
startem pozná loď, která zapomněla spustit záznam nebo nemá oprávnění, a dá
se to vyřešit na břehu.

Je to tentýž druh údaje jako ve stavovém panelu v appce, jen z druhé strany:
posádka vidí svůj telefon, pořadatel celé pole.

**Nepatří to na vlastní obrazovku**, ale do **seznamů lodí, které už
existují** — přihlášených i v závodě (Filip, 21. 10. 2026). U každé lodi
malá ikonka stavu, po ťuknutí popup s detailem trackingu. Pořadatel tak
nemusí nikam odbíhat: prochází startovní listinu, kterou by procházel
stejně.

**A ukazuje i včerejšek.** *„Tady jste měli včera tři mobily a teď máte
dva."* U vícedenní regaty je rozdíl proti předchozímu dni informace, kterou
samotný počet nedá — posádka o ten telefon nemusí vědět, že přišla. Dá se to
říct dřív, než odrazí od mola.

### Pozastavení a kde je stav vidět (Filip, 21. 10. 2026)

**Posádka musí umět sledování pozastavit.** *„Je to jako informace o funkčním
trekování s možností pozastavení — někdy je potřeba soukromí vynutit."*

Je to **jiná věc než ukončení**: trasa pokračuje, jen v ní vznikne díra, a po
obnovení se pokračuje v téže trase. A je to **jediná páka kolem záznamu,
kterou neřídí pořadatel** — okna, tvrdý konec i ostříhání jsou v rukou
organizace, tohle patří tomu, koho se to týká nejvíc.

Při pauze se zastaví **i odběr polohy**, takže telefon polohu ani nedostává.
Není to „zaznamenáváme, jen to neukazujeme" — to by byla ta výmluva, kterou
plán odmítá u nočního běhu GPS.

**Kde se stav zapíná a kde je vidět:**

- **Při rozpravě** se udělá prezence a pozapínají se trackery; tím se panel
  v appce rozsvítí a posádka vidí, jak to jede.
- **Na rozcestníku** je krátký řádek se stavem, aby se obrazovka Trasa nemusela
  hledat — a když neběží nic, řádek tam není.
- **Plný panel** je na obrazovce Trasa jako samostatný oddíl *Sledování*:
  trasa je výsledek, sledování je stav tady a teď.


### Jak se trackování zobrazuje (Filip, 24. 10. 2026)

Rozprava o tom, co se z trackeru komu ukáže. Vznikla nad hotovým záznamem,
tedy ve chvíli, kdy polohy existují a není je kde vidět: **zobrazení polohy
na mapě dnes není nikde** — ani ve webu, ani v appce. Trasa jde z telefonu
ven jen jako GPX (`app/src/lib/tracker/gpx.ts`) a jako textový přehled.

**Rozhodnutí: pro diváka se trackování zobrazuje jako stav, mapa je až
záznam — pořadatel a výš ale mapu dostanou živě** (upřesněno Filipem
24. 10. 2026, viz *Pořadatel chce mapu, a živě* níž).

Důvod je v tom, co se kolem trackeru skutečně ptá:

| Otázka | Kdo | Potřebuje mapu? |
|---|---|---|
| „trackuje nám celé pole?" | pořadatel před procedurou | ne — stačí čerstvost |
| „čekáme, nebo startujeme?" | rozhodčí | ne — *„před 2 min, 1,2 km od linie"* |
| „kde je LUNA?" | závodní výbor | skoro ne — bod, směr, stáří |
| „kdo vede?" | divák | ne — pořadí, které bez trati nemáme |
| „kde jsem ztratil čas?" | posádka po dojezdu | **ano** |

Mapu si vynutí jediná z nich, a je to ta jediná, která se neptá živě.
Druhý důvod je čitelnost: čtyřicet plachetnic při pěti uzlech je na zoomu 15
**zhruba pixel za pět sekund**, takže živá mapa je čtyřicet teček, které se
nehýbou.

#### Pořadatel chce mapu, a živě (Filip, 24. 10. 2026)

*„Pořadatel a výše musí mít k dispozici mapu, na které bude tracking, i moci
zoomovat a koukat na lodě a jejich detaily."* Tabulka výš tedy platí pro
diváka, ne pro závodní výbor: **tam, kde se podle polohy jedná, mapa je
nutná.** Text *„1,2 km jihozápadně"* odpoví na *„startujeme?"*, ale
neodpoví na *„je ještě na vodě, nebo už u břehu?"* — a to je otázka za šera
a ve zhoršeném počasí, tedy ten bezpečnostní rozměr, kvůli kterému podle
plánu celá kapitola existuje i bez jediné zveřejněné rozjížďky.

**Je to jedna mapa, ne dvě** (Filip, 24. 10. 2026: *„resp. v případě, že to
bude povolené i pro veřejnost, tak všichni"*). Staví se jednou a kdo ji
vidí, rozhoduje přepínač *živý přenos ven*. Veřejná živá mapa tím přestává
být samostatný kus práce a zůstává z ní rozhodnutí o přístupu.

**Co to stojí: interaktivní mapa je nová komponenta.** Dnešní `MapkaTrati`
(`web/app/mapka-trati.tsx:151`) bere jen prvky, nemá stav a nic v ní nejde
posouvat ani rozkliknout — kreslí se na serveru a používá ji správa bójí
a tabule. Zoom, posun, výběr lodi a karta s detailem jsou proto práce navíc.
Použitelné zůstává všechno pod tím: dlaždice přes náš server, projekce
z `web/lib/mapa.ts` i kreslení bójí.

**V pořadí práce se tím mapa stěhuje z kroku 5 do kroku 2.** Pro diváka
zůstává pozdě; pro rozhodčího je to součást přehledu, ne nadstavba nad ním.

**Kam ji dát: divákovi další tab, pořadateli vrstva do mapky, kterou už
má** (Filip, 24. 10. 2026: *„asi bych to dal jako další tab? To si nejsem
jistý, ale pro začátek bychom mohli, ne?"*).

Pro **diváka** ano, tab vedle trati — je to nejlevnější a nejmíň invazivní
krok a od #386 je z tabů regaty na úzkém displeji akordeon, takže jeden
navíc nic nerozbije. Patří k tomu ale výhrada: **trať a živá mapa jsou
skoro tatáž obrazovka**, jedna s bójemi a druhá s bójemi a loděmi. Až bude
mapa interaktivní, nejspíš se slijí do jedné s přepínačem vrstvy *ukázat
lodě*. Jako tab se to kdykoli sloučit dá; rozmotat sloučenou obrazovku zpět
je dražší, a proto tudy.

Pro **pořadatele to není tab, ale vrstva**: mapku téhož závodu už má
u stavby trati (`web/app/sprava/[serie]/boje/[zavod]/page.tsx`), takže tam
lodě přibydou. Je to tentýž postup, jaký plán rozhodl u čerstvosti — nedělat
novou obrazovku, přidat to tam, kam se stejně dívá.

**Důvod, proč se ty dvě cesty liší:** divák mezi tabem *trať* a tabem *mapa*
vybírá podle toho, co chce vidět. Rozhodčí si nevybírá — on **potřebuje
obojí naráz**, bóje i lodě mezi nimi, protože se dívá na vztah mezi nimi.

#### Mapa v appce je jiná disciplína (Filip, 24. 10. 2026)

*„Na appce bude také potřeba nějaké kvalitní zobrazení, mají-li to vidět."*
Platí, ale nejde o tutéž práci ještě jednou — v appce se mapa potká s třemi
věcmi, které web nemá:

**Na vodě není signál, takže dlaždice se musí předstáhnout.** Web si je tahá
průběžně přes `/dlazdice`; v appce by stejná mapa byla uprostřed přehrady
prázdná plocha. Závodní pole je ale pár desítek dlaždic (zoom 10–17, pár
kilometrů čtverečních), takže se stáhnou dopředu — spolu s plánem regaty,
který si telefon stahuje tak jako tak.

**Mapa stojí víc baterky než celý tracking, a to je měřené.** Záznam se
zhasnutým displejem baterkou za 12 minut nehnul; *„při běžném používání"*
to bylo 12,6 % za hodinu, a v tom čísle je hlavně displej. Posádka, která
bude půl dne koukat na mapu, si vybije telefon, který měl nahrávat. Mapa
proto musí mít **úsporné chování** — tmavé pozadí, žádná animace, zhasínat
a nedržet obrazovku rozsvícenou.

**Kreslí se jinak než na webu.** Rozhodnutí *ostatní šedě a tence* je pro
notebook na břehu; na telefonu na houpající se lodi a v ostrém slunci je
tenká šedá čára neviditelná. V appce tedy silnější čáry, vyšší kontrast
a větší terče k ťuknutí — tentýž zákon (vybraná loď vede), jiné hodnoty.

**Co se sdílí, je matematika, ne komponenta.** `web/lib/mapa.ts` je čistý
modul bez Reactu a DOM právě proto; jeho vlastní dokumentace říká, že až
bude appka ukazovat trať, musí počítat totéž. Kreslení je v React Native
vlastní, projekce a dlaždice společné.

**Živě a záznam jsou dva sloupce u každé role, ne dvě fáze projektu**
(Filip, 24. 10. 2026):

| Kdo | Živě | Záznam |
|---|---|---|
| pořadatel, rozhodčí | čerstvost, vzdálenost a směr v seznamu lodí | podklad k protestu — kdo byl kde v okamžiku incidentu |
| kapitán | totéž co posádka, navíc klíče k lodi | stopa lodi za celou regatu |
| posádka | v appce vlastní poloha nad tratí a stav záznamu; cizí lodě podle nastavení | vlastní stopa, kde se ztratil čas |
| divák na webu | přehled: kdo je na vodě, jak daleko, co se jede | stopy po regatě |
| divák u telky | režie: souboj, celek, let po trati | tatáž režie, jen přehraná |

**Přenos je automatický a průběžný, ne úkon posádky** (Filip, 24. 10. 2026:
*„všechno se musí přenášet automaticky a průběžně. Organizátor, resp.
rozhodčí musí mít přehled o tom, jak lodě jedou a kde jsou"*). Dnešní stav —
nahrání spustí až ruka po dojezdu — je tím zrušený: kdo neťukne, toho stopa
by neexistovala, takže by chyběl v sestřihu, v přehledu pro diváka
i v podkladu k protestu. **Na posádce nesmí viset nic než spuštění
záznamu.**

Tím se mění pořadí práce proti prvnímu nástřelu z téhle rozpravy, kde stála
stopa po dojezdu první. **Průběžné odesílání je podmínka všeho ostatního**,
protože teprve z něj data na serveru vznikají:

| | Krok | Proč tam |
|---|---|---|
| **1** | průběžné odesílání z úlohy na pozadí, kdykoli je signál | bez něj nemá server co ukazovat ani co archivovat |
| **2** | přehled pro rozhodčího: **kde jsou** (čerstvost, vzdálenost, směr), **jak jedou** (postup po trati) a **mapa** se zoomem a detailem lodi | to, co si Filip vyžádal; obsluhuje tracker check, odklad startu i shánění lodi za šera |
| **3** | stopa po dojezdu v appce a po regatě na webu | vzniká skoro zadarmo, data už na serveru jsou |
| **4** | posty a sestřih regaty na tabuli | režie se nacvičí na záznamu |
| **5** | živě pro diváka | až když se na 3 a 4 ukáže, že to stojí za dívání |

**„Jak jedou" smí být pro rozhodčího dohad, pro diváka ne.** Plán právem
odmítá vydávat vzdálenost k bóji za pořadí; u rozhodčího ale ten údaj čte
člověk, který ví, co s ním, a nerozhoduje podle něj závod. Proto postup po
trati v kroku 2 ano, veřejný žebříček pořád ne.

#### Televize je režie, ne mapa

*„U telky může být detail na souboj, když si dvě lodi prohodí místa (nějaký
pomyslný post na trati), a pak celkový pohled, nebo jednotlivé přesunování
po trati, jako když ukazují v Evropě počasí."*

Tabule v hospodě se neovládá — když se neumí střihat sama, nikdo ji
nespraví. Tím pádem pro ni neplatí námitka o čtyřiceti nehybných tečkách:
divák se nedívá na mapu, dívá se na záběr.

**Režie se ale nacvičí na záznamu, ne živě.** Souboj je dvojice lodí, která
si mezi dvěma posty prohodila pořadí — a ten výpočet je ze záznamu
**přesnější než živě**: živě se šetří baterka a dávky chodí po minutě,
v záznamu je bod po pěti sekundách, takže průjezd postem se interpoluje na
vteřinu. Navíc sedí na okamžik: lidi jsou v hospodě večer po závodě, ne
během rozjížďky.

#### Co je post (Filip, 24. 10. 2026)

*„Post je pomyslné pořadí na trati počítané k nějakému bodu, např. cíli.
Jasně, lodě křižují a volí různé dráhy, ale toto je prostě tolerovaná věc.
Je to pro atraktivitu sledování. Lodě se mohou měnit v pořadí zrovna jak
křižují a tato akce udrží diváky u sledování závodu."*

**Je to spojitá veličina, ne měřicí čára.** První nástřel z téhle rozpravy
mířil jinam — post jako čára uprostřed úseku, průjezd jako událost. Filipovo
pojetí je jednodušší a pro diváka lepší: pořadí se přepočítává pořád a
prohození je okamžik, kdy se dvě lodě v tom pořadí vymění.

**Křižování pořadím hází, a je to obsah, ne chyba.** Loď na kříž se
k návětrné značce vzdušnou čarou přibližuje pomalu, takže po každém obratu
může v pomyslném pořadí přeskočit. Právě to je ta akce, která drží diváka
u obrazovky. Tolerovat se to tedy nemá jen proto, že to jinak nejde — ono to
tak **má** vypadat.

**Měřit se ale nesmí k cíli vzdušnou čarou.** U trojúhelníku se loď na
odvětrné noze od cíle vzdaluje, i když jede správně, a pomyslné pořadí by ji
řadilo poslední.

**Měří se podél trasy, kterou mapa už kreslí** (Filip, 24. 10. 2026: *„na
mapě jsi stejně už navrhl trasu, a ta je pěkná, tak např. kolmicí k ní by se
daly počítat ta pořadí, ne?"*). Loď se kolmo promítne na trasu a řadí se
podle toho, **jak daleko po trase ten průmět leží**. Je to lepší než dvojice
*zbývající prvky + vzdálenost k dalšímu*, kterou tenhle oddíl nesl první
hodinu: ta má skok pokaždé, když loď odbyde prvek, takže pořadí dvou lodí
u bóje blikalo podle toho, která už protnula poloměr. Průmět na trasu je
spojitý a odvětrnou nohu zvládne sám — loď po trase postupuje, i když se od
cíle vzdaluje.

**Počítá se z `cestaPoVode`, ne ze `spojniceTrati`.** To je ta past: funkce,
která kreslí hezkou čárkovanou trasu, bere `metruNaPixel`
(`web/lib/voda.ts:712`) — podle měřítka zvětšuje obloučky obeplutí a
`rozestupNoh` nohy navíc odsazuje stranou, ať se nepřekrývají. Pořadí
počítané z ní by záviselo na zoomu mapy. Vrstva níž je ale tatáž trasa bez
ozdob: nohy z `cestaPoVode`, v metrech. **Divák tedy vidí právě tu čáru,
podle které se řadí**, jen v hezčí podobě.

**Kola zůstávají na poloměrech prvků** (start 100 m, cíl 50 m, otočné bóje
30 m — plán je rozhodl kvůli zhuštění vzorkování). Na okruhu je průmět
dvojznačný, protože druhé kolo má tytéž souřadnice jako první; kolo se proto
počítá zvlášť, z průjezdu poloměrem. Je to mnohem bezpečnější použití téže
detekce než předtím: chyba stojí jednu událost za kolo, ne neustálé blikání
pořadí.

**Průmět musí být monotónní, ne absolutně nejbližší.** U bóje se trasa láme,
takže loď blízko vrcholu má dvě skoro stejně dobré kolmice — jednu na
příchozí nohu, jednu na odchozí — a pořadí by mezi nimi skákalo dopředu
a zpět. Bere se proto ten průmět, který je nejblíž tomu předchozímu.

**Zůstává se u kolmice k trase, i na návětrné noze** (Filip, 24. 10. 2026:
*„musíme zůstat u kolmice a všichni to pochopí"*). V rozpravě se zvažovala
**příčka kolmá ke směru větru** — v jachtařském vysílání *ladder rung* —,
protože na kříži je vepředu ten, kdo je dál po větrné ose, bez ohledu na
bok. Filip ji odmítl a rozhodující je ten druhý důvod: **kolmice k trase se
vysvětlí jednou větou**, žebříček po větru ne. U čísla, které má bavit
diváka a nic nerozhoduje, je srozumitelnost víc než přesnost.

**Věcně by to navíc stálo na starém větru.** Vítr se neměl brát z lodí —
mobily ho neměří a NMEA 2000 tu nikdo nemá — ale odvodit z trati, ze
světové strany průjezdu startem, kterou rozhodčí zadává při stavbě. Jenže
ta platí k okamžiku stavby trati, a vítr se v údolí Orlíku stáčí. Žebříček
by tedy mezi dvěma přestavbami trati měřil podle větru, který už nefouká,
a dělal by to tiše.

**Cena rozhodnutí: křižování se vyhladí.** Průmět na trasu postupuje při
obratech klidněji než měření po větrné ose, takže prohození budou méně
divoká. Nezmizí — při obratu se průmět skoro nehýbe a na dlouhé noze se
rozjede —, ale *plenty of swapping for the lead* bude mírnější, než kdyby
se měřilo po větru. **Kolik toho zbude, se pozná až na první skutečné
rozjížďce**; je to první věc, kterou na pomyslném pořadí ověřit.

**Kategorie startují společně** (Filip, 24. 10. 2026), takže pomyslné pořadí
je **jeden seznam za celé pole** — tak, jak to divák na vodě vidí. Kategorie
je u lodi štítek a dá se jím filtrovat, protože boduje se po kategoriích;
štítkem je **značka třídy** z `web/public/tridy/`, ne slovo — loď se pozná
podle siluety rychleji — a filtruje se taby nad žebříčkem.
Pro režii to znamená, že souboj uvnitř kategorie má přednost, ale souboj
napříč se nezahazuje: fyzicky se stal.

**Přepínač celkově / po kategoriích je filtr při zobrazení** (Filip,
24. 10. 2026: *„to stačí počítat až při zobrazení jako filtr, ne?"*). Ano —
a drží to proto, že **uloženou veličinou je postup po trati, ne pořadí.**
Postup je jedno číslo na loď a okamžik a nezávisí na tom, kdo je zrovna
v seznamu; pořadí celkové, pořadí v kategorii i prohození dvojice jsou nad
ním dopočty. Uložené pořadí by se naopak muselo ukládat zvlášť pro každý
filtr a při změně startovní listiny by zestárlo.

**Postup se počítá při příjmu dávky a ukládá se k bodu.** Tím je zadarmo
i historie, kterou režie potřebuje: *„na druhé bóji si to prohodily"* je
otázka na postup v čase, ne na okamžitý stav. Jedno číslo navíc u bodu je
proti souřadnicím zanedbatelné.

**Loď, která nehlásí, se ukáže jako nedostupná a propadne nakonec** (Filip,
24. 10. 2026: *„když na trackeru nebude, tak ji zobrazíme jako nedostupnou,
to se zatím nedá nic dělat, a z pořadí vypadne nakonec. Jakmile se loď do
trackeru přihlásí, tak jí zase na pozici zobrazíme"*). Je to lepší než ji
vynechat: seznam, ze kterého loď tiše zmizí, tvrdí, že vede někdo jiný, a
divák nepozná rozdíl mezi *„je třetí"* a *„nevíme, kde je"*.

**Propadnout ale nesmí hned, jinak lže obráceně.** Loď, která vede a na
minutu ztratí signál, by spadla na konec a za chvíli vyskočila zpět — to je
horší než nic. Drží se proto **tři stavy podle stáří polohy**, ne dva:

| Stav | Co se stane s pozicí |
|---|---|
| **čerstvá** | pořadí podle postupu |
| **stárnoucí** | pozici si drží, ale je označená stářím (*„před 2 min"*) |
| **nedostupná** | propadne nakonec |

Je to tentýž údaj, jaký plán žádá u pořadatele (*„před 8 s", červeně „před
6 minutami"*), jen použitý k řazení. Práh se vyladí na skutečných datech;
na vodě signál padá běžně a sesouvat loď po každém výpadku by seznamem jen
třáslo.

**Návrat na pozici je zadarmo**, protože se ukládá postup, ne pořadí: nová
poloha dá nový postup a loď se zařadí správně sama, i když mezitím ujela půl
kola. **Jediné, co se z díry nezotaví, je počítadlo kol** — kolo se počítá
z průjezdu poloměrem prvku a ten se během výpadku nestal. Loď se pak může
vrátit zařazená o kolo níž. Odhadnout kolo ze skoku v postupu jde, ale je to
dohad nad dohadem; čistější je nechat to opravit rozhodčímu, který stejně
vidí, kolikáté kolo se jede.

**Odstoupená loď je jiná věc než nedostupná.** Nedostupnost je stav
trackeru — technika, dočasná, loď se vrátí. Odstoupení je závodní fakt ze
zápisu rozhodčího a je trvalé. Vypadají podobně (obě jsou „mimo pořadí")
a nesmějí se sloučit do jednoho řádku: *„nehlásí se"* je výzva shánět loď,
*„odstoupila"* je uzavřená věc. Patří k tomu totéž, co plán rozhodl u tabule
— **každý řádek nese svůj stav**, místo aby se zamlčel.

**V začátcích nebude trackovat celé pole, a je to v pořádku** (Filip,
24. 10. 2026: *„možná v začátcích se nebude zapínat zobrazení trackingu
u všech, to je holt daň za ty začátky"*). Rozhodnutí zobrazovat nedostupné
lodě tu daň unese samo: **seznam zůstane úplný, jen část řádků nemá
pozici.** Divák vidí, že deset lodí hlásí a zbytek ne, a to je poctivé.

**Pozor ale na pořadová čísla.** Když většina pole pozici nemá, nesmí se
u trackujících psát *1., 2., 3.* jako pořadí závodu — je to pořadí mezi
těmi, kdo hlásí, a musí to tak být napsané. Je to rozdíl ve slovech
a velký rozdíl ve čtení.

**Pro pořadí práce z toho plyne tvrdá hranice.** Přehled pro rozhodčího
(krok 2) dává smysl i s polovinou pole — ten ví, kdo trackuje, a hledá
konkrétní loď. **Sestřih a divácké pořadí (kroky 4 a 5) s polovinou pole
nefungují**, protože zrovna vedoucí loď v nich nemusí být. Pokrytí tedy
není jen provozní detail pilotu: je to podmínka, kdy se smí pustit divácká
část.

**Pro režii potřebuje práh, jinak to bliká.** Při křižování se pořadí mezi
dvojicí lodí mění klidně každou minutu; kdyby sestřih stříhal každou výměnu,
nestříhá nic. Souboj je tedy prohození, které **vydrží** — řádově půl minuty
nebo rozdíl nad pár desítek metrů. Hodnota se vyladí na prvních skutečných
datech, protože odhadnout ji bez nich je věštění.

**Pomyslné pořadí je nejlevnější divácká obrazovka, jakou máme.** Je to
seznam, ne mapa: žádné dlaždice, žádné stopy, čitelné na telefonu u vody.
Tím se zařazuje dřív než sestřih, který potřebuje tentýž výpočet a navíc
režii.

**Musí se tvářit jako dohad, protože jím je.** Plán odmítá vydávat
vzdálenost k bóji za pořadí a to platí dál — proto u čísla stojí, že je
pomyslné a že o výsledku rozhoduje cíl. Filipovo rozhodnutí tu větu
nepopírá, jen říká, že dohad se ukázat smí, když se jako dohad tváří.

**Post není pořadí v závodě**, a to je jeho hodnota. Sestřih tak smí říct
*„na druhé bóji si to LUNA s PEZI prohodily"*, aniž by kdy tvrdil, kdo vede.

#### Režie tabule: kolotoč přerušovaný souboji (Filip, 24. 10. 2026)

*„Pokud se nic nebude dít na tabuli, tak budeme postupně přepínat focus
pořadím, aby byly vidět dráhy a nebyl to guláš. Jakmile se někde změní
pořadí, tak dostanou chvilku focus ty dvě lodě a pak to zase naváže na ten
kolotoč a pojede dál."*

To je celá režie, a stojí na jedné myšlence: **tabule nikdy neukazuje
všechno.** Dráhy čtyřiceti lodí jsou guláš, ať se kreslí jakkoli; smysl
dává jedna loď, nebo dvojice, která se právě pere.

| Co se děje | Co tabule ukazuje |
|---|---|
| nic zvláštního | **kolotoč** — jedna loď po pořadí shora, každá chvíli |
| prohození v pořadí | **obě lodě**, na chvíli, pak dráhy vyhasnou |
| po souboji | **kolotoč pokračuje tam, kde přestal** |

**Navázat znamená navázat.** Kolotoč se nesmí řídit časem od startu, ale
časem stráveným mimo souboje — jinak po každém souboji přeskočí několik
lodí a některé se na tabuli nedostanou vůbec.

**Zoom je taky režie** (Filip, 24. 10. 2026): tabule drží **celé pole**,
ne trať, takže se záběr přizpůsobuje tomu, kde lodě zrovna jsou. Jakmile
se pole roztáhne a začnou dojíždět první lodě, střídá se **celek a čelo**
— pět prvních, pak na chvíli zase celek. **Lodě, které dojely, do záběru
nepatří**; výřez počítaný i s nimi by se roztáhl na prázdnou vodu u cíle.
Na čelo se přepíná jen tehdy, když se oba záběry liší aspoň o stupeň
přiblížení — jinak je to týž obrázek a střídání by blikalo.

**Pravý panel je jediné místo pro pořadí** a taby se v něm střídají samy.
**Když se někde něco stane, přepne se na to:** prohození uvnitř jedné
třídy přepne na tu třídu, souboj napříč třídami patří celému poli.
Odpočet střídání se tím pokaždé rozbíhá znovu, aby tab, na který se právě
přepnulo, hned nezmizel.

**Tohle všechno patří do stávající tabule, ne vedle ní.** Tabule už
existuje (`serie/[slug]/zavody/[zavod]/tabule/`) a náčrt na `/nacrt/tabule`
je jen ukázka rozvržení — používá dokonce její `Karusel`. Zkloubit to
znamená: mapa jako pozadí pod dosavadní panely, panely zmenšit a položit
na ni, a karusel nechat jak je. Mapa ale musí být **stálá**, ne jeden
z panelů: karusel střídá po devíti vteřinách, kdežto režie mapy má takty
desítek vteřin a do devítisekundového okna by se nevešel ani jeden celý
záběr.

**Hláška o prohození říká směr, ne jen jména** (Filip, 24. 10. 2026):
zelená šipka nahoru u lodi, která jde dopředu, červená dolů u té druhé,
a celé to přijede, ať si toho divák všimne. Bez šipek je to jen dvojice
jmen a musí se domýšlet, kdo koho.

**Totéž se odehraje i v žebříčku** (Filip, 24. 10. 2026) — pořadí se čte
v seznamu, takže tam ta událost patří stejně jako na mapu. Upřesněno týž
večer do téhle podoby:

- **vždycky jen dvě lodě vedle sebe.** Loď, která klesá o několik míst, to
  odehraje jako **řadu výměn se sousedem**, dokud nedosedne — skokové
  přeskládání seznamu vypadá jako porucha, kdežto tohle jde sledovat očima;
- **postupující vyjede rovně vzhůru** a drží stopu, **ustupující uhne
  stranou, zajede za ni a klesne**; na tu chvíli ztransparentní a po
  dosednutí se zase rozsvítí;
- **jména jedou rovně**, ať se dají číst;
- **šipka svítí dvě vteřiny** a zhasne, zatímco se pod ní rozsvítí
  pořadové číslo — obojí v téže buňce mřížky, takže řádek nepodskočí;
- **seznam odroluje doprostřed mezi dvojici.** Bez toho se předjetí
  odehraje mimo výřez: žebříček má čtyřiadvacet řádků a vidět je jich devět.

**Hláška na mapě svítí osm vteřin, nebo dvě, když za ní jede další souboj.**
Když se prohození řetězí, nemá cenu držet staré; když je klid, ať si to
divák stihne přečíst.

**Bez výběru se nekreslí žádná dráha** (Filip, 24. 10. 2026: *„když nebudu
mít nic zaškrtnuto, tak nezobrazuj dráhy všech"*). Mapa začíná tečkami;
dráhu dostane jen to, co si někdo zaškrtl, nebo na co ukázala režie. Náčrt
předtím ukázal, že čtyřicet drah je koberec, ať se kreslí jakkoli
průhledně — a při prvním pokusu o režii svítilo 23 drah z 24, protože
doznívala všechna stará prohození naráz. Hoří proto jen to, co je právě
v záběru.

**Odsud plyne i to, jak se vybírá, co je souboj.** Náčrt
(`web/app/nacrt/mapa`) to má postavené a hned ukázal, že bez filtrů je
tabule k ničemu:

| Pravidlo | Podíl času v souboji |
|---|---|
| každé prohození, které vydrží minutu | **93 %** — tabule hoří pořád, tedy nikdy |
| + jen prohození do 6. pozice | 73 % |
| + až když nový vedoucí vede o kus, ne o délku trupu | **73 %**, ale o čtvrtinu míň různých soubojů |

**Dvě páky, a každá filtruje něco jiného:** čas (vydrželo to) a odstup
(stalo se to doopravdy). Odstup je ten důležitější — dvě lodě bok po boku
se přehazují o délku trupu a vydrží to klidně minutu, takže samotný čas je
nepozná.

**Čísla jsou ale z vymyšlené rozjížďky a nadsazují.** Generátor mění
rychlost každých deset sekund nezávisle, kdežto skutečná loď má
setrvačnost, takže prohození bude ve skutečnosti míň. Hodnoty prahů se
proto vyladí až na prvních skutečných datech — jak u *Pro režii potřebuje
práh*, tady to platí dvojnásob.

#### Vybraná loď barevně, ostatní šedě a krátce

*„Asi bych ukazoval track právě vybrané lodi víc a tracky ostatních lodí
dost transparentně."* (Filip, 24. 10. 2026)

Samotná průhlednost to ale neudělá: **alfa se při překryvu sčítá.** Stopa
s krytím 15 % vypadá slabě, dokud je jedna; deset stop přes sebe dá 80 %
krytí, tedy skoro plnou čáru — a sejdou se přesně u startovní linie a na
bóji, kde se pole stahuje do stovky metrů. Zprůhledněním by se zamazalo to
nejzajímavější.

**Opraveno 24. 10. 2026 podle náčrtu.** Původně tu stálo *ostatní šedě
a jen poslední dvě minuty*, s odůvodněním, že barva při čtyřiceti lodích
nerozliší nic. Náčrt (`web/app/nacrt/mapa`) ukázal opak: šedé ocasy jsou
na mapě nerozlišitelná kaše, kdežto **barevné dráhy se čtou**, protože oko
sleduje barvu, ne tvar. Filip to řekl rovnou (*„dráhy lodí bych asi fakt
měl různobarevné a velice transparentní"*) a na obrazovce to platí.

| | Čára | Barva | Kolik stopy |
|---|---|---|---|
| **loď, na které je focus** | plná, silnější, s bílým lemem | vlastní | celá |
| **poslední dvě předtím** | o něco slabší | vlastní | celá, **doznívá** |
| **ostatní** | — | vlastní | jen tečka polohy |

**Stopa nemizí hned, když focus odejde** (Filip, 24. 10. 2026: *„klidně
můžeš zobrazit trošku transparentně jen ty lodě, o kterých byla poslední
řeč — třeba 3 poslední a postupně je mizet"*). Tím je vidět **souboj, ne
jen jeho vítěz** — a je to zároveň odpověď na to, co náčrt odhalil: pole
čtyřiceti drah je i barevně hustý koberec, kdežto tři dráhy nad tečkami
ostatních jsou čitelné.

**Barva je vlastní, ne podle kategorie**, a drží se lodi napořád — jinak by
loď při každém prohození v pořadí změnila barvu a oko by ji ztratilo.
K tomu patří druhý stupeň, který plán má jako tlačítko *Jen tuhle stopu*:
ostatní úplně pryč. Jedno je pro přehled, druhé pro „ukaž mi, co jsem jel".

#### Měřicí trasa se nekreslí (Filip, 24. 10. 2026)

*„Ta trať, podle které měříš pořadí, fakt určitě nesmí být vidět a nesmí
jít mimo vodu a např. tam, kde z logiky věci je mělko."*

**Neviditelná**, protože je to podklad výpočtu, ne část trati. Nakreslená
by tvrdila, že se po ní jede — a závodník, který by se podle ní řídil, by
jel hůř, než kdyby ji neviděl. V náčrtu jde zapnout, protože bez ní se nedá
posoudit, jestli měří rozumně; na ostro ne.

**Mimo vodu nejde už dnes.** `cestaPoVode` hledá nejdřív v masce `plavna`,
což je voda zmenšená o `ODSTUP_OD_BREHU_M = 30` (`web/lib/voda.ts:67`),
a teprve když to nejde — v úzké zátoce —, zkusí to těsně kolem břehu.

**Mělčiny ale neumíme**, a je dobré to přiznat: batymetrii nádrže nemáme
a z obrysu se nevyčte. Třicet metrů je odstup zvolený pro **kreslení**,
ne pro ponor plachetnice; pro měřicí trasu bude malý. Pravou hodnotu
nemáme z čeho odvodit.

**Po první sezóně ji ale budeme mít zadarmo.** Kde za celou regatu neplula
ani jedna ze čtyřiceti lodí, je mělčina nebo kopec — stopy samy nakreslí,
kudy se dá jet. Měřicí trasa se tím dá po sezóně opravit podle skutečnosti,
a je to další důvod, proč trasy sbírat i v roce, kdy je nikdo neuvidí.

**Spojnice z návrháře je něco jiného a ukazovat se smí** (Filip, 24. 10.
2026: *„trasa, co už v návrháři, a prvky na vodě to máme vyladěné, to tam
může být optionally k zobrazení"*). Jsou to dvě různé čáry a je dobré je
nemíchat:

| | Co to je | Vidět? |
|---|---|---|
| **spojnice trati** (`spojniceTrati`) | kudy se jede, s obloučky obeplutí a rozestupem noh; vyladěná od 11. 10. 2026 | **volitelně ano** |
| **prvky trati** (`ZnakBoje`) | bóje s barvou, tvarem a značením, čáry mezi konci startu a cíle | **volitelně ano** |
| **měřicí trasa** (`cestaProMereni`) | podklad pro postup po trati | **nikdy, ani v náčrtu** |

Spojnice a prvky říkají závodníkovi pravdu o trati, kterou stejně zná z GPX,
a kreslí se tak, jak je kreslí návrhář — ne náhražkou. Měřicí trasa by
tvrdila, že se jede po ní.

**Zobrazit ji nejde nikde** (Filip, 24. 10. 2026: *„měřicí trasu bych vůbec
neumožnil zobrazit, ta je jen pro výpočet"*). Náčrt ji nejdřív uměl zapnout
jako ladicí pomůcku; i to je pryč, aby na ní nikdo nestavěl.

**Hotové v náčrtu** (`web/app/nacrt/mapa`): měřicí trasa se počítá na
serveru přes `cestaProMereni` s odstupem 60 m a pomyslné pořadí se měří
podle ní, ne podle přímek mezi značkami. Na vymyšlené trati vyšla
na 2 407 m po vodě proti 2 349 m přímo. Spojnice z návrháře se počítá pro
každé přiblížení zvlášť, protože `spojniceTrati` bere metry na pixel.

Na tabuli nikdo neklikne, takže „vybranou loď" tam vybírá **režie** —
tentýž vizuální zákon obsluhuje i televizní záběr.

#### Tři přepínače na regatu, ne matice režimů

Plán měl dva režimy (*trať a vlastní poloha*, *jen mezi rozjížďkami*). Ty
ale míchají **kdy** se smí dívat s **koho** je vidět; Filip 24. 10. 2026
otevřel druhou osu (*„organizátor a výše rozhoduje o tom, zda mají vidět
pouze sebe, nebo i ostatní lodě"*). Drží se zvlášť a stačí na to tři
přepínače:

| Přepínač | Hodnoty | Zamyká se? |
|---|---|---|
| co vidí posádky za jízdy | jen sebe / i ostatní / nic | **ano** |
| živý přenos ven (web i telka) | ano / ne | **ano** |
| jízdy po regatě veřejně | ano / ne | **ne** |

Rozhodčí vidí vždycky všechno — to je rozhodnuté v *Kdo trasy vidí* a do
nastavení nepatří. Kapitán vidí totéž co jeho posádka; kapitánství je
o správě lodi, ne o lepším výhledu.

#### Setup trackeru se zamyká rozpravou (Filip, 24. 10. 2026)

*„Po odstartování první rozjížďky bych už nedovolil organizátorům měnit to
nastavení zobrazení trackingu."* Po rozpravě se tedy nastavení **zamkne
pro organizátora**.

**Kotvou je rozprava, ne start.** Tracker běží od rozpravy, takže mezi
rozpravou a startem už polohy chodí — a to je přesně okno, ve kterém by
šlo nastavení překlopit podle toho, co je na mapě vidět. Zámek má zavírat
dřív, než je z čeho vyvozovat.

**Rozprava tím nese tři věci naráz:** otevře okno, zamkne nastavení, udělá
check-in a prezenci. Je to dobře, protože se nedá udělat půlka — a když se
neodklikne vůbec, neotevře se okno, tracker neběží a není co zobrazovat.
Zůstane odemčené nastavení, které nemá na co působit. **Selže to na
bezpečnou stranu.**

**U vícedenní regaty zamyká ta první rozprava.** Druhý den otevírá nové
okno, ale zámek už nelomí — jinak by se mezi dny dalo překlopit vidění
ostatních podle toho, jak to komu vyšlo první den, a to je přesně ta změna
pravidel, které má zámek bránit.

**Zpřísnit smí rozhodčí pořád, rozšířit nikdo.** Vypnutí je v plánu
rozhodnuté už dřív a má důvod: může se ukázat, že se živá data používají
způsobem, který se nelíbí. Zapnout *„i ostatní"* uprostřed regaty ale nesmí
ani on. Každý takový zásah se zapíše s důvodem, jinak se po regatě nedá
rozhodnout, proč se to vypnulo.

**Zamrzne i to, co nikdo nenastavil**, takže výchozí hodnota musí být
bezpečná (posádky jen sebe, ven nic) a pořadatel ji musí vidět dřív, než
zaklapne. Patří to na rozpravu, kde se stejně říká *„zapněte si trackery"*.

**Zamčené nastavení je zároveň doklad.** Spor *„vy jste nás viděli a my vás
ne"* dnes nemá podle čeho rozhodnout; zámek s časem a s tím, kdo ho
nastavil, ho rozhoduje sám.

**Důsledek pro pořadí práce:** zámek nejde postavit dřív než okna regaty,
protože rozprava jako okamžik v systému neexistuje. Nevadí to — bez oken se
tracking stejně nerozjede. Je to poslední řádek v tom, co postaví okna.

#### Co k tomu ukázal kód (24. 10. 2026)

| Zjištění | Kde |
|---|---|
| **Živý kanál neběží.** Nahrávání spouští jen ruka z obrazovky trasy; úloha na pozadí neodesílá nic — **to je ta věc, kterou ruší rozhodnutí o průběžném přenosu** | `app/src/lib/tracker/uloha.ts`, `tracker/[id].tsx` |
| Dávka je **200 bodů ≈ čtvrt hodiny** — správně pro nahrání po dojezdu, špatně pro průběžný přenos; ten chce dávku po minutě, jak ji počítá *Co se odesílá živě* | `app/src/lib/tracker/nahravani.ts:35` |
| Body trasy jsou **v Postgresu**, ne v R2, jak navrhuje *Kam trasy ukládat* | `AppDbContext.cs:49` |
| `Trasa` visí na **`ZavodId`**, ne na rozjížďce | `Features/Trasy/Trasa.cs:71` |
| `Rozjizdka.StartV` existuje, okno regaty ne — proto to pořadí práce výš | `Features/Zavody/Zavod.cs:421` |
| Mapová matematika je hotová a bez Reactu schválně, aby ji mohla použít i appka | `web/lib/mapa.ts` |

**Co stojí živá mapa, a co ne.** Na přenos je levná a je dobré to nesvádět
na data: dávka jednou za minutu je ~120 kB/hod/loď, snapshot čtyřiceti poloh
pro diváka je po gzipu kolem kilobajtu a se společnou cache stačí jeden
dotaz do databáze bez ohledu na počet diváků. Dlaždice ji utáhnou taky —
závodní pole je pár desítek dlaždic cachovaných na den. **Drahá je na
rozhodnutí** (souhlas organizátora i rozhodčího, režim na palubě) a na
baterku, o které zatím **nemáme měření**.

**Lámání trasy po rozjížďkách dělá server, ne telefon** — telefon nemá
vědět, která rozjížďka běží.

**K závodu se ale trasa váže přes rozjížďku** (Filip, 24. 10. 2026). Oddíl
tu do 24. 10. tvrdil, že *„dnešní `ZavodId` na `Trase` je správně"*;
oponentura ukázala, že ten sloupec **nikdo nezapisuje** —
`TrasySprava.ZalozAsync` plní klíč, loď, jméno lodi, jméno regaty, zdroj
a začátek, `ZavodId` ne. Jméno regaty je přitom volný text, takže dnes
trasa k závodu nevede vůbec.

Co z Filipova rozhodnutí plyne pro tvar dat:

| Vrstva | Co to je | Kdy vzniká |
|---|---|---|
| **`Trasa`** | záznam z jednoho telefonu, nahrávací jednotka | při prvním spojení, pozná se podle `LokalniId` |
| **úsek rozjížďky** | kus trasy, který padá do okna jedné rozjížďky | při uzavření rozjížďky |
| **závod** | odvozuje se z rozjížďky, nikde se neukládá podruhé | — |

**Proč nerozřezat rovnou na víc Tras:** idempotentní nahrávání stojí na
tom, že trasa má jedno `LokalniId` z telefonu a bod své pořadové číslo
(*Nahrávání je hotové na obou stranách*). Rozdělení jedné nahrávky na čtyři
záznamy by tu jedinečnost rozbilo a doposílání po výpadku by přestalo
platit. Úsek je proto pohled na rozsah bodů, ne kopie dat.

**Provozní vazbu na regatu ale potřebuje i samotná `Trasa`**, a hned při
založení: pořadatelský přehled musí vědět, u které regaty záznam ukázat,
a okno regaty rozhoduje, jestli se vůbec smí zapisovat. Vyplňuje se z klíče
k lodi a z běžícího okna, ne z textu, který pošle telefon. Vazba na závod
tím zůstává dvojí, ale každá na jinou otázku: **`Trasa` → regata** říká
*čí to je a kdy to smělo vzniknout*, **úsek → rozjížďka → závod** říká
*co z toho patří do závodu*.

**Trasa bez rozjížďky nesmí ztratit regatu** (Filip, 24. 10. 2026).
Záznam, který k žádné rozjížďce nepatří — celý padl do čekání na vodě,
rozjížďka se zrušila, posádka spustila záznam a nevyjela —, **pořád patří
té regatě** a pořadatel ho u ní musí vidět. Právě proto je ta vazba na
`Trase`, a ne jen na úseku: kdyby viselo všechno na rozjížďce, tyhle
záznamy by se staly sirotky a zmizely by z přehledu zrovna ve dnech, kdy
se něco nepovedlo.

**Mazání se tím má o co opřít.** Dokud není úsek, není co nechat; ořez
a mazání z oddílu *Tracker běží celý blok na vodě* jsou právě rozdíl mezi
trasou a jejími úseky. U trasy, která žádný úsek nedostane, to znamená, že
se smaže celá — zůstane jen záznam, že vznikla.
### Okno regaty je postavené (24. 10. 2026)

První kus z pořadí práce výš. `OknoRegaty` visí na závodu, otevírá ho
rozprava (`POST …/okna/rozprava`), zavírá konec dne (`POST …/okna/uzavrit`)
a telefon si je čte klíčem k lodi (`GET /okna`). Rozhodnutí, která u toho
padla:

| Rozhodnutí | Proč |
|---|---|
| **tvrdý konec je 14 hodin od rozpravy, nejvíc 36** | běžný závodní den i s rezervou na pozdní dojezd; dvacetičtyřhodinovka si o delší řekne při rozpravě, nad 36 h už to není závod, ale zapomenuté okno |
| **druhá rozprava nezaloží druhé okno** | na vodě se klikne dvakrát spíš než vůbec; vrátí se to běžící |
| **uzavřít zavřené není chyba** | totéž z druhé strany; chybová hláška by pořadateli v tu chvíli nijak nepomohla |
| **den se počítá z pořadí rozprav, ne z kalendáře** | dvacetičtyřhodinovka má jedno okno přes dva kalendářní dny |

**Trasa se váže na regatu ze serveru.** `TrasySprava.ZalozAsync` dohledá
okno, které v okamžiku začátku záznamu běželo u regaty, kde je **ta loď
přihlášená** (stav zapsaná nebo potvrzená), a zapíše `ZavodId` i `OknoId`.
Jméno regaty z telefonu zůstává volným textem a nerozhoduje o ničem.

**Bez okna trasa nevznikne** — `POST /trasy` vrátí 409. To je ta hranice
mezi trackerem a sledovacím zařízením; dosud nebyla nikde.

**Doposílat jde i po uzavření dne.** Okno se ptá jen při zakládání trasy;
dávky ani uzavření nahrávání už ho nekontrolují. Výpadek sítě na vodě je
normál, ne porucha, a trasa nahraná večer v hospodě je pořád záznam z toho
dne.

**Okno se hledá nejdřív k začátku záznamu, teprve pak k „teď".** Pořadí je
schválně takové: záznam patří dni, ve kterém začal. Záloha na „teď" je tam
kvůli telefonu s přestavenými hodinami — jinak by loď, která skutečně jede
v okně, přišla o celý záznam kvůli špatně nastavenému času.

**Co tím ještě není:** ořez trasy na okno rozjížďky a mazání toho, co je
mimo (to čeká na úseky rozjížděk), a zámek nastavení zobrazení, který na
rozpravu patří taky — zámek je poslední řádek v tom, co okna postaví.

### Celý závodní den má obrazovku (25. 10. 2026)

Poslední kus pořadí práce, a ten, bez kterého zbytek nejel: API okna
i nastavení zobrazení umělo od 24. 10., jenže **pořadatel neměl odkud
udělat rozpravu**, takže se tracking nerozjel a ven nešlo nic (oponentura,
nález N6). Všechno tři visí na obrazovce trackeru
(`/sprava/<serie>/tracker/<zavod>`), ne na třech vlastních:

| Sekce | Co se tam dělá |
|---|---|
| **Závodní den** | rozprava otevře okno (volitelně na kolik hodin), konec dne ho zavře; výpis dnů |
| **Co je vidět** | tři přepínače, zámek od rozpravy, po něm jen rozhodčí, jen zpřísnění a s důvodem |
| **Telefony na palubě** | kdo z pole má spárovaný telefon, odepnutí ze sledování a odebrání klíče |

**Je to jeden den a tři otázky téhož člověka** — *jede se?*, *kdo to
uvidí?*, *hlásí se všichni?* — a chodit kvůli nim po obrazovkách by
znamenalo odejít od mapy, nad kterou se rozhoduje.

**Pořadatel na klíč dosáhne** (Filip, 25. 10. 2026). Past *„telefon, který
zůstal v autě"* vidí z vody právě on; kapitán o ní neví. Vlastní cesta
`/sprava/serie/{serie}/zastavky/{zavod}/klice` s týmž rozsahem jako polohy
a okna, a sáhne jen na klíče lodí, které tu regatu jedou.

**Ven se vydává, jen když běží i závodní den.** Konec rozjížďky je
rozhodnutí rozhodčího, ne dopočet, takže zapomenutá rozjížďka znamenala, že
tabule vysílá i večer, kdy se pole vrací k molu.

Odjeto celým řetězem proti mocku (Izolepa): zapnout přenos ven → rozprava →
nastavení zamčené, pořadatel už na ně nesmí a rozhodčí bez důvodu taky ne →
odstartovaná rozjížďka → tabule vysílá 17 lodí bez přihlášení → uzavřít den
→ přestane.

**Co tím ještě není:** posádka má `GET /polohy`, ale appka jí to zatím
neukazuje; a *mimo okno trasa nevznikne* se dá ověřit jen testy API, mock to
pravidlo nemá.

### Živý kanál v appce je postavený (24. 10. 2026)

Druhý kus pořadí práce. Odesílání už nevisí na ruce posádky: úloha na
pozadí po každém zápisu zkusí odeslat, nejvýš jednou za minutu
(`ZIVE_MS`). Dvě stě bodů v dávce zůstává jako strop jednoho volání —
otázka nebyla velikost dávky, ale jak často se rádio zapne.

| Rozhodnutí | Proč |
|---|---|
| **minuta, ne pět sekund** | zelená v seznamu trackerů je „poslední bod mladší než minuta", a co žere baterku, je zapínání rádia, ne velikost dávky |
| **čas pokusu se zapisuje před odesláním** | zabitý proces by ho jinak ztratil a po probuzení by poslal dávku hned znovu |
| **výpadek sítě se spolkne** | výjimka z handleru úlohy znamená, že systém úlohu odregistruje a záznam skončí bez varování v půlce závodu |
| **ukončený záznam živý kanál neposílá** | po dojezdu se dokončuje ručně a je u toho vidět, co se děje |

**Tři důvody, proč se neodesílá, ne jedna červená** (`zaznam.potiz`):
`bez-klice` je věc, se kterou musí posádka za kapitánem, `sit` je stav vody
a `mimo-okno` je stav závodu — server trasu nevezme, dokud nebyla rozprava.
Stavový panel to říká slovy (*„čeká na rozpravu · 42 bodů čeká"*), protože
appka musí ukazovat, že to jede, a stejně tak proč nejede.

**Nahrávání po dojezdu zůstalo celé.** Fronta, hranice potvrzeného
i dokončení nahrávání se nezměnily; živý kanál je jen druhý spouštěč téhož
odesílání. Výpadek sítě na vodě je normál, ne porucha.

### Snímek poloh pro mapu (24. 10. 2026)

Třetí kus. `GET /sprava/serie/{serie}/zastavky/{zavod}/polohy` vrací
poslední známou polohu **každé lodi v regatě**, i té, která se ještě
neozvala — otázka před procedurou zní *„trackuje nám celé pole?"* a na tu
loď chybějící ve výpisu neodpovídá.

| | Hodnota |
|---|---|
| **čerstvá** | do minuty; tohle je zelená z *tracker checku* |
| **stárne** | do pěti minut — loď tam je, rádio vynechalo |
| **nedostupná** | přes pět minut, nebo vůbec nic |

**Poloha nemizí ani u nedostupné lodi.** *„Kde byla naposledy"* je ta
otázka, kvůli které celá kapitola existuje i bez jediné zveřejněné
rozjížďky.

**Jeden dotaz bez ohledu na počet diváků.** Snímek se drží ve společné
cache pět sekund: telefony posílají po minutě, takže čerstvější data
stejně neexistují, a čtyřicet otevřených obrazovek nesmí znamenat čtyřicet
dotazů. Odpověď nese **čas serveru**, aby si stáří počítal klient proti
němu — na tabuli v hospodě může běžet stroj s hodinami o minuty vedle.

**Bere se jen od otevření běžícího okna.** Včerejší poloha není poslední
známá, je to záznam z jiného dne.

**Zatím jen pro pořadatele a rozhodčího.** Veřejný výdej patří
k přepínači *živý přenos ven*, který zamyká rozprava; dokud ho systém
nemá, platí bezpečná výchozí hodnota — ven nic.

### Nastavení trackingu a zámek rozpravou (24. 10. 2026)

Poslední řádek v tom, co postavila okna. `NastaveniTrackeru` drží tři
přepínače z plánu a rozprava ho zamyká — `OknaSprava.OtevriAsync` volá
`ZamkniAsync` hned po otevření okna, takže se nedá udělat půlka.

| | Výchozí | Po zámku |
|---|---|---|
| co vidí posádky za jízdy | **jen sebe** | jen zpřísnit (`IOstatni` → `JenSebe` → `Nic`) |
| živý přenos ven | **ne** | jen vypnout |
| jízdy po regatě veřejně | **ne** | mění se dál, zámek se jich netýká |

**Hodnoty `CoVidiPosadky` jdou od nejpřísnější k nejvolnější** (`Nic`=0,
`JenSebe`=1, `IOstatni`=2) schválně: „zpřísnit" je pak porovnání čísel, ne
tabulka výjimek.

**Zamyká se i nastavení, které nikdo nezaložil.** Záznam vznikne až
v okamžiku zámku, s výchozími hodnotami — a ty jsou proto bezpečné.

**Po zámku je to věc rozhodčího**, ne organizátora regaty: ten nastavení
dál vidí, ale nehýbe s ním. Každý zásah po zámku vyžaduje důvod a zapíše se
do `ZmenaNastaveniTrackeru` s tím, kdo a kdy — to je ten doklad ke sporu
*„vy jste nás viděli a my vás ne"*. Uložení beze změny hodnot důvod
nepotřebuje; přeťuknutí formuláře není zásah do pravidel.

**Co z toho ještě neplyne:** veřejný výdej poloh. Přepínač *živý přenos
ven* existuje, ale snímek poloh se zatím vydává jen pořadateli a rozhodčímu
— napojení veřejné mapy a tabule na něj je další krok.

### Mapa jede na skutečných polohách (24. 10. 2026)

Čtvrtý kus. `/sprava/{rocnik}/tracker/{regata}` je **živá mapa regaty pro
pořadatele a rozhodčího**: tytéž bóje a tatáž komponenta jako v náčrtu, jen
lodě jsou ze snímku poloh. Pod mapou je seznam celého pole s čerstvostí —
to je ta odpověď na *„trackuje nám celé pole?"*.

| Rozhodnutí | Proč |
|---|---|
| **vlastní obrazovka, ne vrstva do mapky u bójí** | plán chtěl vrstvu, jenže `MapkaTrati` se kreslí na serveru a nedá se v ní posouvat ani rozkliknout loď; sloučit se dají, až bude interaktivní |
| **dráhy se skládají z došlých snímků** | server posílá poslední polohu, prohlížeč si z nich staví stopu sám — nepřenáší se nic navíc a mapa přesto kreslí, kudy loď jela |
| **stopa drží posledních 240 bodů** | asi hodina provozu; na co se rozhodčí dívá, ne celý den. Po obnovení stránky začíná znovu — celá trasa je v záznamu |
| **mapa dostala režim `zive`** | čas se drží na konci došlých dat a posuvník mizí: odskočit v živém přenosu dozadu znamená dívat se na starou polohu a nevědět o tom |

**Tabule zůstává na ukázkových plavbách.** Vydávat polohy ven se smí jen
při zapnutém *živém přenosu ven*, a ten výdej zatím neexistuje — snímek je
pořád jen pro přihlášené. Proužek „Ukázková data" tím platí dál a tabule
nelže.

**Mock to umí taky** (`tools/fake-api.py`): simulované polohy po prvcích
trati, část lodí schválně stárne a mlčí. Bez toho se obrazovka nedala
vyzkoušet jinak než na vodě.

**Past, která stála půl hodiny:** dev server webu otevřený přes
`127.0.0.1` **nehydratuje klientské komponenty** — Next 16 blokuje
cross-origin dev prostředky a v konzoli je z toho jen chyba HMR
websocketu. Přes `localhost` to jede. Stránka přitom vypadala správně,
protože serverový render proběhl; nefungovalo jen to, co se děje potom.

### Veřejný výdej poloh a tabule na skutečných datech (24. 10. 2026)

Pátý kus a poslední, který plán z téhle rozpravy popisoval. `GET
/serie/{rocnik}/zavody/{regata}/polohy` je veřejná cesta vedle
pořadatelské a vydává **jen za jízdy**:

| Podmínka | Proč |
|---|---|
| rozhodčí povolil *živý přenos ven* | výchozí hodnota je „ne" a zamyká ji rozprava |
| **zrovna běží rozjížďka** | ořez zezadu se nedá udělat dopředu, takže se vydávání vypíná, ne dodatečně maže |
| začíná o pět minut dřív | startovní procedura patří do okna; ořez na výstřel by zahodil to takticky nejcennější |

**Loď bez polohy a poslední známá poloha mimo rozjížďku ven nejdou
vůbec.** Divák nepotřebuje seznam nehlásících se lodí — to je otázka pro
závodní výbor, a právě na ni se poslední známá poloha drží.

**`vysila: false` neříká proč.** Jestli to rozhodčí nepustil, nebo jen
neběží rozjížďka, je rozdíl, po kterém divákovi nic není; tabuli stačí, že
se nevysílá.

**Tabule se tím napojila.** Když polohy chodí, kreslí skutečné lodě nad
**skutečnou tratí regaty** a proužek „ukázková data" zmizí. Když ne,
vrací se ukázkové plavby po vlastní delší trati a proužek se vrátí taky.
Skutečné lodě se nikdy nekreslí nad tratí ukázky: to by byl obrázek, který
nic neznamená.

**Stopy si skládá prohlížeč** — `lib/stopy.ts` je sdílený mezi tabulí
a pořadatelskou mapou, takže obě kreslí dráhy ze stejných dat stejně.

### Kde loď je, slovy (24. 10. 2026)

Doplněk k pořadatelské mapě: v seznamu lodí přibyl sloupec **Kde** —
*„830 m na jihovýchod"*, měřeno od startovního prvku. Plán to žádá
výslovně: odpověď na *„čekáme, nebo startujeme?"* musí být vidět hned,
ne až po kliknutí do mapy.

**Do padesáti metrů se píše „u startu".** Rozdíl pod přesností GPS je
šum a směr by si vymýšlel stranu. **Bez startovního prvku se sloupec
nevypisuje** — měřit od náhodné bóje by byl údaj, který nic neznamená.

### Tabule se uklidila, a co dál (Filip, 25. 10. 2026)

Po třech kolech fotek ze skutečné televize — ne ze simulace v prohlížeči —
došlo na tři věci, které spolu souvisí víc, než se zdálo.

**Co televize dělá jinak než monitor.** Dopočítává mezisnímky, takže co se
na ní hýbe, to rozdvojí. Karta dojezdu, která naletěla ze `scale(0.6)`,
ukázala jméno lodi **dvakrát přes sebe**. Na tabuli proto nic nelétá, jen
prolíná. V prohlížeči se tohle nedá najít, protože ten nic nedopočítává;
jediná cesta k nálezu vedla přes fotku z obýváku.

**Pruh nahoře bude kratší** (Filip): *„vlastně nám stačí informace
o aktuální regatě. Pak nějaká malá informace o rozjížďce a jejím stavu,
nebo aktuálním statusu, např. Probíhá rozprava."*

Je to obrat proti 24. 10., kdy se do pruhu naopak všechno slučovalo — a
stojí za tím zkušenost: přeplněný pruh byl příčinou překryvů. Čím míň
v něm je, tím míň se má co o co přetlačovat. Počet rozjížděk a lodí na
startu se dá přečíst z pořadí pod tím; do pruhu patří **jméno regaty
a co se zrovna děje**.

**Před tratí teaser, ne prázdná mapa** (Filip): *„tracker a tabule nemusí
být vidět jen po rozpravě, ale před tím, než dává smysl zobrazovat mapu
s tratí, by se dala zobrazovat nějaká grafika nebo teaser probíhající
regaty, aby všichni věděli, co bude následovat."*

Dokud není trať postavená a nikdo nehlásí polohu, nemá mapa co ukazovat.
Místo ní má tabule říct, **co se chystá**: která regata, kolik lodí je
přihlášeno, kdy je rozprava, co se jede. Je to tentýž princip jako
u ukázkových plaveb — raději přiznaný zástup než prázdno, které vypadá
jako porucha.

**Mezičasy po nohách trati** (nápad z F1, Filip: *„pokud máme data a je to
levně vyrobitelné, tak proč ne"*). Televizní přenosy Formule dělí okruh na
sektory a ukazují, kdo byl na kterém rychlejší; u nás je přirozený úsek
**noha mezi dvěma prvky trati**. Data na to máme obě: trasu po bodech
a trať rozdělenou na nohy.

Na plachetnici to dává větší smysl než v autě — pořadí se láme na návětrné
noze a z celkového času to není poznat. **Do pilotu to nepatří** (ten má
jeden telefon na loď a žádné srovnávání), ale jakmile budou trasy
z regaty, je to první věc, která se z nich dá postavit.

Co F1 dělá navíc a my zatím ne: ukazuje **odstup** (+1.744), kdežto naše
„před 3 s" je stáří dat, ne vzdálenost mezi loděmi. Odstup je zajímavější
číslo, ale potřebuje postup po trati u obou lodí — tedy totéž, co mezičasy.

### Tabule má čtyři fáze dne, ne jednu (Filip, 26. 10. 2026)

Mapa je jen jedna z nich a **komponenta musí být vidět pořád** — prázdná
plocha na televizi vypadá jako porucha. Všechny čtyři jsou hotové a dají
se projít kebabem v demu.

| kdy | co ukazuje | stav |
|---|---|---|
| před zahájením dne | kdo se přihlašuje, kolika telefony ho vidíme | hotovo |
| po rozpravě | mapa s polohami | hotovo |
| mezi rozjížďkami | průběžné výsledky, za nimi mírně rozmazaná mapa trasy | hotovo |
| po dojetí regaty | jak to dopadlo — a v jakém je to stavu | hotovo |

**Zrychlené review** (Filip, 26. 10. 2026: *„po dojetí rozjížděk by se tento
infopanel mohl na chvíli prohodit s mapkou, která nám ukáže záznam závodu
z trekru a jak se jel — takové zrychlené review — a pak zase delší dobu ten
seznam"*). Mezi rozjížďkami i po regatě se na půl minuty místo pořadí ukáže,
jak se poslední rozjížďka jela; pak se na pětasedmdesát vteřin vrátí seznam.
Poměr je schválně nerovný — výsledky jsou to, kvůli čemu se divák dívá.

Záznam vydává `GET /serie/{serie}/zavody/{zavod}/rozjizdky/{cislo}/zaznam` za
**týchž podmínek jako živý přenos** (přepínač *živý přenos ven*) a navíc až po
dojetí: dokud rozjížďka běží, byl by záznam živým přenosem zadními vrátky.
Body jsou prořídlé na patnáct vteřin a na čtyři sta na loď. Mapa se nemění —
dostane tytéž plavby a jiný čas (`prehravkaMs`), takže se neopravují dvě
komponenty místo jedné.

Kterou podobu tabule ukáže, se rozhoduje **na jednom místě**
(`obrazovka.tsx`, `rezim`) v pořadí dne: lodě na vodě přebijí všechno, pak
rozhoduje, jestli je po regatě, jestli se už jelo, a nakonec zbyde
startovní listina. Pruhy dole mezitím přepnou z pořadí regaty na **pořadí
série** a dostanou nadpis, aby si to divák nepletl.

**Po dojezdu je nejhorší chvíle, ne nejlepší** (Filip): *„když všichni
dojedou, tak chtějí vidět, jak dopadli, ale v tu chvíli organizace maká
naplno a upravují se dojezdy, schvalují a uzavírají a počítají se
výsledky."* Tabule v tu chvíli nesmí ukazovat čísla, jako by platila —
ale nesmí ani mlčet, protože právě tehdy se na ni dívá celá hospoda.

Řešením je **oznamovat stav, ne jen výsledek**: zápis prochází řadou
`Navrzeno → Overeno → Schvaleno → Potvrzeno` (`Workflow.Rada`) a ta řada
už ve snímku je, u každé rozjížďky zvlášť (`stavVysledku`). Divák tím
dostane odpověď na obě otázky naráz: *kdo vyhrál* a *jak moc je to
jisté*. Nehotové pořadí s poctivou cedulkou je lepší než prázdná tabule
i než hotově vypadající čísla, která se za deset minut změní — je to
tentýž princip jako u ukázkových plaveb, jen obrácený: tehdy chyběla
data, teď chybí jejich platnost.

Pruhy dole se v žádné fázi nemění, mění se jen jejich náplň: **běží mapa
→ pořadí v regatě, mapa neběží → pořadí v celé sérii**.

### Co se dovysvětlilo při fotkách z televize (25. 10. 2026)

**Barva nerozliší velké pole, a nemusí.** Lodí bývá 35 i víc. Změřeno
v OKLab: do prostoru, který je na mapě čitelný, se při prahu
rozeznatelnosti 0,10 vejde **32 barev**, pohodlně 26 — takže 35 lodí
barvou nerozliší žádné schéma, ani zlatý úhel (ten je při 24 lodích
dokonce horší než paleta: 35 nerozeznatelných dvojic z 276 proti 13).
Jenže porovnávají se **sousedi v pořadí**, ne libovolná dvojice (Filip:
*„pro jachtaře je hezké srovnávat lodě, které jsou u sebe blízko na
ranku"*), a tam je při 35 lodích jen 2 z 99 dvojic pod prahem. Paleta
šestnácti proto stačí; pole o 35+ lodích by se stejně nezobrazovalo
celé — *„byl by to guláš"*.

**Režie dostala dva nové záběry.** Dosud byla jediným kritériem výměna
pozic v první šestce; kolotoč mezitím ukazoval jednu loď samotnou. Nově
bere **dvojici** — samotná loď na vodě nic neřekne, teprve soused dá
odstupu měřítko — a zabírá **dav u bóje**: tři lodě do šedesáti metrů od
téže obratové značky (start a cíl se nepočítají, tam stojí pole
z definice). Mapa se na dav podívá místo na čelo pole, protože čelo je
pořád totéž, kdežto volba trasy u značky se z celku nepozná. Plán režie
proto přesídlil do `web/lib/rezie-tabule.ts` — okem se z běžící tabule
nespočítá, čemu kolik času dá.

**Časomíra dne** má dvě fáze, protože to jsou dvě otázky: „kdy se zase
pojede" (hodina) a „za jak dlouho" (odpočet posledních pět minut).
Červená na ni nepatří — ta na tabuli znamená zrušeno. Fáze jsou vedle
sebe na `/nacrt/casomira`; na živé tabuli by se na ně čekalo hodiny.

**Indikátory nerostou s obrazovkou** (`--znacka`): na větší ploše má
růst to, co se čte z druhého konce hospody, ne značky. Změřeno na
2560×1440 — kolečko 49,4 px místo 66,6, písmo pořadí roste dál.

**Dvě chyby, které se tím našly.** Pravidla pro stavy panýlků měla
v selektoru `.tabule .tabule`, takže nikdy nesedla: žádný panýlek neměl
barevný rámeček a plánovaná se netlumila. A tlačítko v řádku pořadí
sedělo jen v prvním sloupci mřížky, takže `width: 100 %` bylo sto
procent úzké buňky a časy nedošly k pravému okraji — na to se Filip ptal
pětkrát, než se změřilo, že se to neděje v tom prvku, na kterém se to
opravovalo.

### Tabule na širokém monitoru (Filip, 24. 10. 2026)

První pohled na nasazenou tabuli přes ultrawide ukázal čtyři věci naráz.
Všechny mají společného jmenovatele: **rozměry byly v `vw`**, a to je na
16:9 rozumné jen proto, že tam šířka s výškou souvisí.

| Co se dělo | Proč | Co s tím |
|---|---|---|
| velká písmena a prvky „na úkor mapy" | při 3440×820 vyšel jeden `vw` na 34 px, pásy tříd zabraly 368 px z 820 a na mapu zbylo **25 px** (změřeno) | jednotka `--tv: min(1vw, 1.78vh)`; na 16:9 je to týž rozměr jako dřív, na širším monitoru drží velikosti výška |
| pásy tříd přerostly mapu | tři řádky × `vw` | strop `max-height: 24vh` |
| **první dvě pozice v pořadí nebyly vidět** | žebříček se „točil" CSS animací o posun odhadnutý z `vh`; při jiném poměru obrazovky schovala horní lodě a nechala nad nimi díru | točení dělá scroll v komponentě, který zná skutečné přetečení — a je to tentýž mechanismus, jakým se seznam posouvá na prohazovanou dvojici |
| **při dojezdu se rozhodila mapa** | režie v tu chvíli přepíná záběr celek/čelo, takže se vymění **celá** sada dlaždic a nové se teprve stahují | hrubý podklad na pevné úrovni (`PODKLAD_Z = 13`), který se se zoomem nemění a drží se v cache: pod novými dlaždicemi je pořád mapa, jen rozmazaná |

**Cílová karta dostala rámeček** (Filip: *„nemá okraje, takže vypadá
amatérsky"*). Tenký proužek u horní hrany, který po ní zbyl z dřívějška,
nahradil celý rámeček v barvě druhu.

**A nebyla na ní dvakrát táž věta.** Karta má nadpisek „V cíli" a pod
jménem nesla detail „v cíli"; detail teď nese třídu lodi.

### Co ukázal průchod po nasazení (24. 10. 2026)

Tři věci, které se našly, až když tabule a tracker běžely naostro
a na širokém monitoru.

**Rozsypaná mapa nebyla o zoomu, ale o dlaždicích.** Mapa si při otevření
řekne o celý výřez — na ultrawide 68 dlaždic v jedné vlně. Prohlížeč je
přes HTTP/2 pustí naráz, náš server je naráz přepošle a OpenStreetMap,
jehož pravidla mluví o **dvou souběžných stahováních**, část odmítne:
změřeno **16 z 68** na produkci. Na obrazovce z toho byla mozaika
rozbitých obrázků. Proxy má proto frontu (dvě naráz, čekání se stropem),
jedno opakování při odmítnutí a místo chyby vrací **průhlednou
dlaždici** — pod ní leží hrubý podklad, takže z výpadku zbyde rozmazané
místo, ne bílý čtverec s ikonou.

**Plátno mapy rostlo samo.** Komponenta si plochu měří a podle ní nastaví
`viewBox`; dokud měl obal výšku podle obsahu, byla ta výška daná zase
`viewBox`em. Každé přeměření plátno natáhlo a po změně velikosti okna se
smyčka rozjela — naměřeno 3 793 px na náčrtu a 15 397 px na trackeru,
obojí na stránce vysoké 1 080. Obal má teď výšku z CSS.

**Na tabuli se plocha neměřila vůbec.** Plátno tam vzniká rovnou
v konečné velikosti, takže `ResizeObserver` poslal jediný záznam — a ten
ještě s nulou, protože rodič v tu chvíli rozměry neměl. Mapa proto jela
na náhradním výřezu 1600×900, který se do plochy jen doškáloval
(naměřeno 1447×754). Měří se proto hned při připojení, ne až na první
změnu.

**Ukázka to říká i u pořadí.** Jména v žebříčku a v pásech tříd jsou ze
startovní listiny, takže vymyšlené pořadí vypadá z hospody jako výsledek;
proužek nahoře je od něj přes celou obrazovku daleko. Štítek *ukázka*
proto stojí přímo u nadpisu pořadí a u každého pásu — a zmizí, jakmile
začnou chodit skutečné polohy.

**Zapomenutá rozjížďka: napřed logická akce, teprve pak hodiny**
(Filip, 24. 10. 2026: *„u 24h je to více než okno dne"*, *„maratony
zavírej po 40 hodinách, pokud nedojde k nějaké jasné logické akci jako
vyhodnocení nebo dojezdu všech lodí"*). Stopky na tabuli běžely
donekonečna u rozjížďky, kterou nikdo neuzavřel — na mocku *„od startu
3020:59:39"*. Pořadí otázek je teď tohle:

| Pořadí | Co se ptá | Co tabule řekne |
|---|---|---|
| 1. | mají všechny lodě dojezd nebo kód? | *rozjížďka čeká na uzavření* |
| 2. | je po tvrdém konci okna té regaty? | *rozjížďka neuzavřená* |
| 3. | regata okno nemá (do první rozpravy) a běží to přes 40 h | *rozjížďka neuzavřená* |

**Mez se nevymýšlí, bere se z okna.** Okno si pořadatel nastavuje při
rozpravě, takže na dvacetičtyřhodinovce je dlouhé a na odpolední regatě
krátké; za jeho tvrdým koncem tracker nic nezapisuje, a co „běží" i potom,
neběží doopravdy. Kulaté číslo by jedné regatě lhalo vždycky — proto se
`ZavodDetailDto` rozšířil o `OknoDo`.

**A tracker dostal šířku.** Obsahový sloupec je míra pro čtení textu;
mapa, ve které rozhodčí hledá lodě, je ta výjimka — kolem ní zbývalo na
ultrawide přes dva tisíce pixelů prázdna. Strop na 16 : 9 brání tomu, aby
z mapy byl pruh, ve kterém je pole bod uprostřed. Výchozí přiblížení se
navíc přepočítá, až je plocha naměřená: do té doby se počítalo
z náhradních rozměrů a mapa zůstala zbytečně odzoomovaná.

### Pojistky proti zapomenutému stavu (Filip, 24. 10. 2026)

*„Logické pojistky, aby nám tam nezůstávaly takové věci."* Vzor v systému
už byl — **tvrdý konec okna** platí, i když pořadatel zapomene cokoli
vypnout. Zobecněno: *co se otevře, musí se zavřít, a kde o zavření
rozhoduje člověk, musí se systém ozvat.*

| Co zůstane otevřené | Smí to zavřít automat? | Co s tím |
|---|---|---|
| **rozjížďka ve stavu „probíhá"** | ne — konec rozjížďky je rozhodnutí rozhodčího, ne dopočet | uzavření dne vypíše, které pořád běží |
| **rozdělaná trasa** | po tvrdém konci okna už do ní nikdo nic nepošle | uzavření dne je spočítá |
| **okno dne** | ano | tvrdý konec, platí už dřív |

**Kontrola visí na uzavření dne**, protože ten úkon pořadatel dělá tak jako
tak — stejně jako rozprava nese otevření okna i zámek nastavení. Odpověď
nese `zbylo`: čísla běžících rozjížděk a počet nedokončených tras.
**Nic se tím nezavírá**; systém jen řekne, co zbylo, a nechá to na
člověku.

**Co zbývá:** obrazovka pro okna ve správě. Dnes se rozprava i uzavření dne
dají zavolat jen přes API, takže kontrola nemá kde promluvit k pořadateli.

### Jedeme do přístavu: konec dne z vody (Filip, 28. 11. 2026)

*„Nedává mi rozhraní rozhodčího jinou šanci při zrušení rozjížďky, než
ohlásit další rozjížďku. Ale co když třeba počasí nedovoluje ohlásit další
rozjížďku a zkrátka regata se končí."* Název a místo padly 29. 10.
(`APPKA-PORADI-PRACI.md`), postavené to nebylo a z jednotné fronty to
vypadlo. Návrh prošel oponenturou ze čtyř oborů, která ho v šesti bodech
změnila; pravidla jsou v `Features/Zavody/KonecDne.cs`.

**Pravidlově je to AP nad A**: rozjížďky, které neodstartovaly, se
odkládají a ten den se už nezávodí. **Odkládají, neruší** — odložená
rozjížďka se další závodní den vrátí pod svým číslem (u vícedenní regaty
by jinak druhý den začal o číslo výš, než komise vyhlásí na vodě).
**Vyřadí se jen s koncem regaty** — poslední vypsaný den samo, u vícedenní
regaty na výslovné „Regata tím končí — zítra se nejede“ — a to jako
„Nejela“, ne jako zrušení podle 32.1.

| Otázka | Rozhodnutí | Proč |
|---|---|---|
| Kde | na kartě *Pojede se další?* vedle *Ohlásit rozjížďku*, a u odložené rozjížďky bez času | tam se mezi těmi dvěma rozhoduje; odklad „čekáme na vítr" jinak neměl konec |
| Co s rozjížďkou, která jede nebo startuje | konec dne ji **nepřejede** — odmítne se větou, co udělat | konec rozjížďky je rozhodnutí rozhodčího (cíl, nebo 32.1) |
| Co s nedořešenou (zapomenutá jízda, nepotvrzený start, přepis papíru) | nesahá se, jen se vypíše | panel ji nenajde, takže by blokovat znamenalo slepou uličku |
| Okno dne | **zkrátí se** na teď + 90 min, nezavře | lodě teprve jedou do přístavu; v počasí, kvůli kterému se končí, je poslední poloha nejcennější. Dřív okno uzavře web, až jsou všichni zpátky |
| Jak dlouho platí | „pro dnešek" do pražské půlnoci, konec regaty napořád; obojí přebije nová rozprava | den se počítá z rozprav, ne z kalendáře |
| Uzavření regaty | s jejími **prvními zveřejněnými výsledky**, ne hned | odjetá regata bez veřejných výsledků by v pořadí ukázala všem DNC; nepřijdou-li, platí dvoudenní automat |
| Regata, kde nikdo nedojel do cíle | zůstane vypsaná, rozhodne člověk na webu: zrušit, nebo náhradní termín | automat ji úmyslně nechává člověku; den bez větru (všichni DNF) není platná rozjížďka |
| Vrácení | samostatný úkon, **jen 15 minut** | AP nad A vzít zpět nejde — start po něm dá odjetým lodím DNC; ohlášení konec dne nevrací, jinak by večerní přepis papíru na webu znovu pustil záznam |
| Start po konci dne | server odmítne spuštění procedury i padlý start | starší appka nebo zastaralá obrazovka o konci neví |
| Kdo | pořadatel zastávky, nebo rozhodčí ročníku | totéž síto jako okno dne; vyřazení neodstartované rozjížďky je pojmenovaná výjimka z `Workflow.KdoSmi` |
| Zvuk | ping a věta, ne klakson; v téže obnově netroubí zrušení vyřazených rozjížděk | směrnice konec dne nevyhlašuje; dva dlouhé znamenají zrušení |
| Bez signálu | appka ho drží ve frontě (`outbox.ts`) a karta naskočí hned s „Zatím neodesláno" | zapomenutý konec dne je přesně to, čemu se plán brání |

**Veřejně** jde jen kód důvodu a platnost počítá server: detail regaty
i `/lod/dnes` mají `konecDne`, jen když platí. Posádka místo *Čeká se*
uvidí *Do přístavu*, web a tabule *Pro dnešek konec* / *Regata skončila*.
Obrazovka regaty se veliteli tiše obnovuje (30 s a při návratu), posádce
po minutě — dřív se po cizí akci neobnovila nikdy. Cílovka po *Ukončit
rozjížďku* řekne, že je kompletní, a vrátí na panel, kde volba je.

**Pokračovat týž den po čtvrthodině** jde jen novou rozpravou. Ta nové
okno založí, až to zkrácené doběhne, nebo po *Uzavřít den* na webu.

**Vědomě se nedělá:** *zrušit a dnes konec* (N nad A) jedním klepnutím
v plachtě zrušení — dva kroky stačí; AP nad H a N nad H (na břeh,
pokračuje se); push posádkám; vypnutí hlášení v telefonech posádek;
protestní lhůta od konce dne; nabídka podle času posledního startu
(`PosledniStartV`).

**Ohlásit i zrušit rozepsanou rozjížďku smí od 3. 12. 2026 i rozhodčí
ročníku** (Filip: *„V praxi Miloš většinou řídí celý pohár. Až na Izolepu
a možná Vánoční … to všechno startuje rozhodčí"*; *„takhle by to musel mít
v rolích rozhodčí i pořadatel u většiny regat"*). Do té doby dostal bez
role pořadatele u první rozjížďky 403. Pořadatel nepřichází o nic;
pomocník u cíle rozjížďky dál nezakládá. Pravidla jsou
`Workflow.SmiOhlasitRozjizdku` a `Workflow.ZrusitSmiIRozhodci`.

### Co z toho čeká na přihlášení

Všechna tři pravidla výš (loď v regatě, telefon u posádky, okno regaty)
potřebují **identitu a kontext ze serveru**. Pilot dnes nemá ani jedno:
jméno lodi je volný text, který nikdo nekontroluje, a okno závodu neexistuje.

| Jde postavit hned | Čeká na vyzkoušené přihlášení |
|---|---|
| tvrdý konec záznamu podle okna staženého dopředu | kontrola, že loď je v regatě a telefon patří posádce |
| stavový panel: GPS a záznam, propíchnutí polohy | řádek o serveru, odesílání, odpojení telefonu od lodi |
| tlačítko, které otevře Nastavení u chybějícího oprávnění | pozastavení okna pořadatelem |

### Přejímací podmínka 2 zní na iOSu jinak (21. 10. 2026)

Zkouška na telefonu odhalila, že **„odsuň appku z přehledu úloh" je na iOSu
špatný test.** Když appku odsune **uživatel**, iOS ji pro polohové události
nespustí, a to ani s oprávněním „Vždy" — je to záměr Applu. Obnovit appku
umí jedině tehdy, když ji zabil **systém**, typicky kvůli paměti. Test by
tedy vyšel falešně negativně a vypadalo by to, že pilot neprošel.

| Platforma | Jak podmínku 2 zkoušet |
|---|---|
| Android | odsunout z přehledu úloh — služba na popředí to přežít **má** |
| iOS | appku **neodsouvat**: nechat na pozadí, telefon zamknout a nechat ležet hodiny, pak ověřit, že body přibývaly souvisle |

**Oprávnění „Vždy" je proto na iOSu nutné** a nejde ho nahradit mírnějším
„Při používání": s ním umí iOS polohu na pozadí jen jako dočasný viditelný
režim a appku po ukončení systémem nespustí vůbec. Povolení ale není
sledování — appka se o polohu přihlásí teprve tehdy, když posádka ručně
spustí záznam.

### Účet u Applu je podmínka pilotu, ne volba (21. 10. 2026)

Rozhodnutí o 99 $ plán dosud odkládal. Filip 21. 10. 2026 doplnil, co ho
uzavírá: **posádky mají hlavně iPhony** (*„jsou to jachtaři, je tam hodně
bohatších lidí"*). Tím přestává jít o pohodlí — bez zaplaceného účtu se
appka na telefony většiny lodí nedostane vůbec a pilot nemá na čem běžet.

**Co je zdarma a co ne:**

| Cesta | Kolik telefonů | Co to chce |
|---|---|---|
| APK (Android) | bez omezení | nic, funguje dnes |
| dev build z Xcode | **3 zařízení, profil 7 dní** | volné Apple ID; jen vlastní telefony |
| TestFlight | až 10 000 testerů | zaplacený účet, první build projde beta review |
| ad hoc (EAS internal) | 100 zařízení za rok | zaplacený účet **a UDID každého telefonu** |

**TestFlight je pro posádky výrazně lepší než ad hoc:** nepotřebuje od lidí
identifikátor telefonu. U posádek, které pořadatel vidí dvakrát za sezónu,
je to rozdíl mezi „pošlu ti odkaz" a „najdi mi prosím UDID svého iPhonu".

**Otevřená zůstává jedna věc, a má vlastní termín:** účet na **jednotlivce**
se zřídí rychle a zaplatit ho může kdokoli, ale appka je vydaná pod jménem
člověka. Účet na **organizaci** potřebuje právnickou osobu a číslo D-U-N-S,
jehož přidělení je samostatná žádost na dny až týdny — zato appka pak patří
poháru a nevisí na jednom člověku. U věci, kterou má používat celý seriál,
stojí za to to rozhodnout **předem**; převod appky mezi účty je později
otrava.

**Termín:** při debutu na jaře 2027 má být účet živý nejpozději v březnu,
s rezervou na beta review a na to, že se zřízení zasekne. Do té doby smí
pilot zkoušet jen majitel vývojového Macu (tři vlastní zařízení, profil
sedm dní) a kdokoli s Androidem.

**Rozpočet:** 99 $ ročně je zhruba 8 $ měsíčně, tedy víc než celý provoz
hračkárny (~5 €/měsíc). Není to důvod to nedělat, ale je to položka, která
patří do plánu, ne až do dubnového překvapení.

**Expo Go na pilota nestačí ani na jedné platformě.** Jeho nativní binárka je
pevná, takže se do ní nedá deklarovat `UIBackgroundModes: location` ani
foreground service; `expo-location` proto v Expo Go polohu na pozadí neumí
a flagy `isIosBackgroundLocationEnabled` a `isAndroidBackgroundLocationEnabled`
jsou config-plugin flagy, které mění nativní konfiguraci (dokumentace Expa
k `Location` a `TaskManager`, ověřeno 9. 10. 2026). Na všechno ostatní Expo Go
dost je — přihlášení, moje lodě, bóje, obrazovky —, jen ne na záznam polohy.

### Licence rozhodnuty: Play hned, Apple v březnu (10. 11. 2026)

Oddíl výš nechával rozhodnutí o 99 $ otevřené s termínem „živý účet nejpozději
v březnu". Tenhle ho uzavírá a přidává druhou položku, o které se dosud
nemluvilo, protože do roku 2026 neexistovala.

**Google Play — 25 $ jednorázově, kupuje se hned.** Ne kvůli obchodu. Android
zavádí *developer verification*: od 30. 9. 2026 v Brazílii, Indonésii,
Singapuru a Thajsku, a `developer.android.com/developer-verification` slibuje
*„Verification capability will be expanded globally for all apps on certified
Android devices in 2027"*. Neregistrovaná appka pak na certifikovaném zařízení
půjde nainstalovat jen přes ADB nebo „advanced flow" — jednodenní čekací lhůta,
developer mode a klepnutí na *Install Anyway*. **Dnešní rozdávání APK z `/appka`
má tedy datum spotřeby.** Účet v Play Console to řeší i pro appky mimo Play:
*„If you have a Play Console account, use it to complete the verification
requirements"* (`developer-verification/guides`).

Bezplatná náhrada existuje — *limited distribution account*, bez poplatku a bez
občanky — ale u nás má háček: *„You can only register new package names that
have never been seen before on Android"*
(`support.google.com/android-developer-console/answer/17131204`).
`cz.klihovka.orlickypohar` koluje jako APK od 8. 11. 2026 a přenos z účtu Play
na limited účet podporovaný není. Ta stránka si navíc protiřečí s přehledem
verifikace v limitu zařízení — nápověda uvádí 50, přehled 20.

**Apple — 99 $ ročně, kupuje se až v březnu 2027.** Platí se za rok od nákupu
(*„99 USD per membership year"*, `developer.apple.com/programs/enroll/`), takže
koupit to v listopadu znamená spálit čtvrtinu platnosti na dobu, kdy appka
k posádkám nejde. Debut je jaro 2027, termín z oddílu výš platí.

**Do produkce v Play se zatím nemusí.** Pravidlo *„a minimum of 12 testers who
have been opted in continuously for at least 14 days"* (`answer/14151465`) je
podmínkou **přístupu k produkci** a váže se na closed testing. Tabulka na té
samé stránce má u internal testingu *„Requirements to access track: None"*,
track zvládne 100 testerů, jde spustit před dokončením app setupu a je vyňatý
z formuláře Data safety (*„Apps that are exclusively active on this track do
not need to complete the Data safety form"*, `answer/10787469`). Pro pořadatele
a rozhodčí je to hotová odpověď: appka z Play, bez produkce, bez
čtrnáctidenního okna.

**Cenovka:**

| | 2026 | 2027 | dál |
|---|---|---|---|
| Google Play | 25 $ jednorázově | — | — |
| Apple Developer Program | — | 99 $ (od března) | 99 $ ročně |
| Expo Build | 0 $ — free plán nese *„Up to 15 Android and 15 iOS builds"* | 0 $ | 0 $ |

Korunovou cenu nezveřejňuje ani jeden; Apple výslovně *„Prices may vary by
region and are listed in local currency during the enrollment process"*, česká
varianta té stránky vrací 404. Google nebere předplacené karty a chce kartu na
jméno majitele účtu.

**Volné Apple ID je poprvé ověřené z primárního zdroje, ne ze vzpomínky**
(`developer.apple.com/support/compare-memberships/`, přesměruje na *Developer
account overview*): *„up to 10 App IDs, which expire after 7 days"*, *„up to 3
devices, which expire after 7 days"*, *„up to 3 apps per device"*, a výslovně
*„To build more advanced app capabilities and distribute apps, you'll need to be
an Apple Developer Program member."* Chybějící push entitlement z 8. 11. 2026
do toho zapadá.

**Jedna věc, kterou plán zatím nezmiňoval:** App Review Guidelines 2.2 žádá, aby
appka v TestFlightu byla *„intended for public distribution"*, a úvod guidelines
přímo radí, že na appku pro rodinu a přátele App Store nejlepší cesta není.
Orlický pohár je veřejný seriál s veřejným webem, takže se to obhájí — ale je to
riziko, které se má znát dřív než v březnu.

### Co z licencí plyne za práci (10. 11. 2026)

Nic z toho neblokuje nic ve frontě. Dvě položky jsou ale skutečná práce, ne
formalita:

1. ~~**Zásady o poloze na webu chybí.**~~ **hotovo 10. 11. 2026** —
   `web/app/osobni-udaje/page.tsx` má oddíl *Poloha lodi při závodě*, tabulku
   *Kdo trasu vidí* a větu o tom, že se trasy nemažou samy. Play žádá privacy
   policy na veřejné HTTPS adrese, v appce i na listingu, a prominentní
   disclosure k poloze na pozadí se na ni odvolává — odkazuje na ni.
2. **Video pro deklaraci polohy na pozadí.**
   `support.google.com/googleplay/android-developer/answer/9799150` chce
   deklarační formulář, video (doporučeno do 30 s, musí ukázat aktivaci funkce
   z pozadí, disclosure dialog i runtime prompt), disclosure v appce **před**
   runtime promptem a tu privacy policy. Dvě pasti: formulář smí popsat **jen
   jednu** funkci (*„The inclusion of multiple features will result in an app's
   rejection"*), a služba na popředí to neobejde — *„If an app's use of device
   location via foreground service is equivalent to `ACCESS_BACKGROUND_LOCATION`
   ... the app will be subject to location in the background permissions
   requirements."* Záznam trasy lodi se obhajuje přes *„significant user
   benefits include physical safety, perceived safety, and health/fitness"*.
3. **V repu samotném je práce malá.** Profil `production` už staví AAB,
   `appVersionSource: remote` a package jsou správně; dodělat se má
   `submit.production` s cestou ke klíči a `eas credentials`.

**Target API je v pořádku a nemusí se řešit.** Play žádá u nových appek
a aktualizací API 36; tabulka *Support for Android and iOS versions* na
`docs.expo.dev/versions/v57.0.0/` dává SDK 57 `compileSdkVersion` i
`targetSdkVersion` **36**. (SDK 58 vyšlo 15. 10. 2026 a nekontroloval jsem ho.)

**Nedořešené:** jestli deklaraci polohy na pozadí chce Play i u appky, která je
**jen** na internal tracku. Stránky to neříkají: `answer/9799150` váže výzvu na
manifest (*„contains `ACCESS_BACKGROUND_LOCATION` permission in the manifest,
you'll be directed to complete details on location usage"*) a u tracků jmenuje
jen *„closed and open"*; `answer/9845334` k internal testingu dodává opatrné
*„Internal tests might not be subject to standard Play policy or security
reviews."* Výjimka pro Data safety se na deklaraci oprávnění svým vlastním
textem nevztahuje. Pozná se to při prvním uploadu do internal tracku — a dokud
to není jasné, počítej s tím, že video bude potřeba.

### Sdělení o poloze je v appce (10. 11. 2026)

Z těch dvou položek, které byly skutečná práce, zbývá video. Zásady jsou na
webu od téhož dne a **sdělení v appce je hotové**.

**Kde to leží.** Text a rozhodování v `app/src/lib/tracker/sdeleni.ts`,
kreslení v `app/src/components/sdeleni-o-poloze.tsx`, host v korzeni
zásobníku (`app/src/app/_layout.tsx`). Dialog se ukáže ze `zadejOpravneni`
v `uloha.ts` — a to je **jediná cesta** v appce, kterou se k systémovému
dotazu na polohu dá dojít, takže se sdělení nedá obejít tím, že někdo
napíše novou obrazovku.

**Text má tři povinné části** (`answer/9799150`, *Disclosure statement
requirements*): slovo *poloha*, zmínku, že se sbírá i když je appka zavřená
nebo se nepoužívá, a **výčet všech funkcí**, které polohu na pozadí berou —
dnes tři: záznam trasy, živý přenos a hlášení s baterií. Reklamní věta,
kterou tatáž stránka žádá navíc, se nepřidává: appka reklamu nemá.

**Souhlas se v dialogu nesbírá** a je to tak správně. Google k témuž
dialogu: *„Doesn't need explicit user consent such as an 'accept' or 'I
understand.' This is done in the runtime prompt that immediately follows."*
Opačným směrem je pravidlo tvrdé — zavření zpět ani klepnutí mimo se nesmí
brát jako souhlas (`answer/10144311`), takže každá jiná cesta z dialogu než
tlačítko *Rozumím* vrací nesouhlas a systémový dotaz nepřijde.

**Co to hlídá.** `app/testy/sdeleni.test.ts` měří text (povinné části,
úplnost výčtu, odkaz na zásady), `app/testy/opravneni.test.ts` **pořadí** —
že dokud posádka sdělení nepřečte, žádný `request…PermissionsAsync` se
nezavolá. Obojí prošlo sabotáží: vyhozená zmínka o zavřené appce, vyhozený
účel z výčtu, odkaz svedený na domovskou stránku a obrácené pořadí
v `zadejOpravneni` pokaždé rozsvítí chybu. Kvůli tomu druhému testu mají
`app/testy/nahrady/` poprvé i `expo-location`, `expo-task-manager`
a `react-native` — bez náhrady se ta část appky na Node nenačte vůbec.

**Neověřené:** jak dialog vypadá na telefonu. Vývojový Mac nemá Xcode ani
Android SDK, takže to musí projít oko v APK (`npm run apk`) — a tenže APK
je potřeba i na to video, protože Play chce vidět disclosure, runtime
prompt a funkci běžící na pozadí.

### Lokální záznam hotový, na pozadí nevyzkoušený (20. 10. 2026)

Pilot se začal stavět od lokálního záznamu, protože přejímací podmínka č. 2
je podle plánu ta jediná, která z pilotu udělá nulu — a protože **lokální
záznam nepotřebuje přihlášení**, které je k 20. 10. 2026 napsané, ale
nevyzkoušené.

**Co je hotové** (`app/src/lib/tracker/`, obrazovky `app/src/app/tracker/`):

| Část | Kde | Co dělá |
|---|---|---|
| úložiště | `db.ts` | SQLite ve WAL, schéma `zaznam` + `bod` |
| operace | `zaznam.ts` | zakládání, zápis dávky, ukončení, ostříhání, přehled |
| úloha na pozadí | `uloha.ts` | `expo-location` + `expo-task-manager`, služba na popředí |
| simulovaná plavba | `simulace.ts` | syntetický zdroj do **téhož** zápisu jako GPS |
| vývoz | `gpx.ts` | GPX ke sdílení — tehdy jediná cesta, jak se trasa dostala z telefonu. **Dnes už to neplatí:** appka ji průběžně posílá na server (`nahravani.ts`, dávka po minutě a doposlání po dojezdu) a veřejně ji vydává `Features/Polohy`. Opraveno 13. 11. 2026, když se podle téhle věty psaly zásady o poloze |

Tři rozhodnutí, která z toho stojí za zapsání:

1. **Stav záznamu leží v databázi, ne v paměti.** Když systém proces zabije,
   probudí se jen úloha na pozadí v samostatném JS kontextu — bez jediné
   obrazovky a bez paměti předchozího běhu. Jediné místo, kde se o běžícím
   záznamu dá dozvědět, je disk.
2. **Zápis je synchronní a před prvním `await`.** Zabitý proces `await`
   nedokončí; po návratu z handleru je dávka na disku.
3. **Identifikátor trasy je lokální, ne serverový.** Ročník 2027 se podle
   Filipova plánu v dubnu smaže a naimportuje znovu, takže serverová ID
   regaty a lodě se změní. Trasa zapsaná v telefonu to musí přežít.

**Co je prokázané, a čím** — `npm run testy` v `app/`, deset kontrol
a jedna dvoufázová (`app/testy/README.md` rozepisuje obojí):

| Podmínka | Stav |
|---|---|
| 2 — zabitá appka | **zapsaná část a stav „běží" přežijí konec procesu** (dva samostatné procesy nad jedním souborem). Druhá polovina — že záznam *pokračuje* — testem na Node prokázat nelze |
| 5 — zapomenutý záznam | ostříhání maže body po hranici a dřívější nechá; smazané jsou fyzicky pryč, ne skryté |
| 6 — špatná loď | jméno lodi je povinné a potvrzuje se při startu záznamu |
| čas z telefonu | skok hodin se pozná z rozptylu proti času z polohy a **žádný bod se nezahodí** |
| „podívat se na výsledek" | přehled dá počet, rozsah, délku, vzorkování, nejhorší přesnost; GPX nic nedomýšlí |

Dvacetičtyřhodinovka po 5 s je 17 280 bodů; zápis i přehled nad nimi jsou
v desítkách milisekund. Je to číslo o našem SQL, ne o výkonu na telefonu.

**Co prokázané není** (stav k 21. 10. 2026): zbývá **podmínka 1** — zamčený
telefon a spotřeba. Ta se nezměří jinak než hodinou až dvěma se zamčeným
telefonem na skutečné trase.

Zbytek se 21. 10. pohnul; viz *Pilot k 21. 10. 2026* níž.

**Nativně se appka na vývojovém Macu nespustí vůbec** (ověřeno 20. 10.
2026): `xcode-select -p` ukazuje jen `/Library/Developer/CommandLineTools`,
takže Xcode a s ním `simctl` chybí, a `~/Library/Android/sdk` není. Zkouška
v iOS simulátoru, se kterou plán počítá místo zaplaceného účtu u Applu, tedy
není dnes dostupná — odemkla by ji instalace Xcode. Jediná cesta k vyzkoušení
appky je zatím APK z EAS na telefonu, i pro simulovanou plavbu.

**Simulovaná plavba je součást pilotu, ne pomůcka.** Krmí týž zápis jako
GPS, takže se zkouší skutečná cesta dat. Záznam má `zdroj = 'simulace'`
a každý bod příznak podvrženého, takže se nemá jak vydávat za skutečnou
trasu. Zrychlený běh (`zhusteni`) udělá z dvacetičtyřhodinovky minuty — bez
toho by se chování dlouhého záznamu neodladilo nikdy.

### Dvě otevřené věci z plánu, rozhodnuté 20. 10. 2026

**Čas z telefonu:** každý bod nese dva časy — `cas_gps` z polohy
a `cas_zarizeni` z hodin telefonu v okamžiku zápisu. Hodiny se dají
přestavit, čas z polohy ne, takže jejich **rozdíl je měřitelná stopa**, kterou
po sobě skok hodin nechá; appka ji ukazuje na detailu trasy. Při nahrání se
trasa srovná na jednu osu podle serverového času příjmu. **Žádný bod se
kvůli času nezahazuje** — ani ten s časem v budoucnosti.

**Posun se ukládá, ne zahlazuje** (Filip, 20. 10. 2026: *„když se rozchází
čas serveru a mobilu, tak ten posun je potřeba s tím časem držet"*).
Srovnat trasu na jednu osu a označit ji příznakem „čas opraven" nestačí —
příznak říká jen, že se něco opravilo, ne o kolik. Uložit se musí **samotný
posun** a čas, kdy se změřil, a to ze dvou důvodů:

- trasa se dá kdykoli vrátit na původní měření a je z ní poznat, co je
  měření a co korekce;
- bez toho je původní údaj navždy pryč. Trasa se přikládá ke stavu trati,
  takže by se chybná korekce tiše šířila dál a nikdo by na ni nepřišel.

**Posun navíc není konstanta.** Telefon si může hodiny srovnat přes síť
uprostřed závodu a posun se skokem změní. Proto ho appka drží **u každého
bodu** (`cas_gps` i `cas_zarizeni`), ne jeden na celou trasu — a právě tenhle
skok ukazuje na detailu trasy. Posun proti **serveru** v pilotu zatím není,
protože nahrávání není; až bude, platí pro něj totéž.

**Termín přejímky se neváže na Jarní vítr** (Filip, 20. 10. 2026:
*„pokud se nám podaří otestovat už udělaný tracker, tak se nemusí čekat až
na Jarní vítr. A testovací simulace budou probíhat, musíme to odladit"*).
Pilot se ladí simulacemi průběžně a datum debutu se určí podle toho, co
simulace a první skutečný záznam ukážou — ne naopak. **V dubnu 2027 se
ročník 2027 smaže a naimportuje znovu** jako při importu, aby se do debutu
šlo s čistými daty; proto to třetí rozhodnutí o lokálních identifikátorech
výš.

### Pilot k 21. 10. 2026

Den, ve kterém se pilot posunul z „lokálního záznamu" na „čtyři z šesti
přejímacích podmínek".

**Záznam na pozadí je změřený.** iPhone, Release build, zhasnutý displej:
**148 bodů za 12,1 minuty** při nastavených 5 s. Očekávaných bylo zhruba
145, takže záznam běžel **souvisle a bez díry** — kdyby iOS GPS uspal nebo
appku přiškrtil, bylo by to v tom čísle vidět. Baterka se za tu dobu
nehnula.

**Přihlášení funguje** (podrobně v *Přihlášení v appce funguje*). Tím padla
blokace nahrávání.

**Nahrávání je hotové na obou stranách.** Server (`Features/Trasy/`) i appka
(`app/src/lib/tracker/nahravani.ts`). Celé stojí na jedné větě: **nic není
odeslané, dokud to server nepotvrdí.** Trasa se pozná podle identifikátoru
z telefonu, bod podle pořadového čísla, a obojí hlídá **jedinečný index
v databázi** — ne rozvaha v kódu, protože dvě souběžná nahrání by ji
obešla. Hranice potvrzeného se posouvá jen podle odpovědi serveru, nikdy
podle toho, co se odeslalo.

| Podmínka | Stav k 21. 10. 2026 |
|---|---|
| 1 — zamčený telefon, spotřeba | **chybí měření**; 12 minut je pod rozlišením ukazatele |
| 2 — zabitá appka | zapsaná část přežije konec procesu (test); záznam na pozadí jede souvisle (změřeno) |
| 3 — výpadek a doposlání | **hotovo** — idempotentní nahrávání, ověřeno testem s výpadkem uprostřed |
| 4 — přerušené nahrání | **hotovo** — stav v SQLite, dokončí se i po restartu appky |
| 5 — zapomenutý záznam | ostříhání maže doopravdy; tlačítka ukazují cílový čas a kolik bodů zmizí |
| 6 — špatná loď | jméno lodi povinné a potvrzené při startu |

**Co appka umí navíc proti ránu:** stavový panel s čerstvostí místo
kontrolky, propíchnutí (skutečný pokus o polohu s dobou odpovědi),
pozastavení sledování posádkou, stav i na rozcestníku.

**Co zbývá do přejímky:** změřit spotřebu. A pak to, co není technické —
účet u Applu, bez kterého se appka na telefony posádek nedostane.

### Na iOSu si vzorkování musíme hlídat sami (21. 10. 2026)

**Změřeno na Filipově iPhonu:** 5885 bodů za 3 hodiny 35 minut, tedy **bod
každé 2,2 sekundy** — při nastavených pěti. Appka zapisovala
**dvaapůlkrát hustěji**, než měla.

**Příčina je v dokumentaci a dala se přečíst dopředu:** `timeInterval`
u `expo-location` je **Android only**. Na iOSu se ignoruje, takže systém
dodává polohy vlastním tempem a my jsme je všechny zapisovali. Vzorkování
na iPhonu se tím vůbec neřídilo.

**Oprava:** interval se hlídá ještě jednou **při zápisu** — bod, který
přijde dřív než nastavený odstup od posledního zapsaného, se zahodí. Měří se
podle **času z polohy**, ne podle hodin telefonu: ty se dají přestavit a
vzorkování by se tím rozsypalo. Na Androidu se nic nemění, tam `timeInterval`
funguje a šetří práci už na úrovni systému.

**Co to dělalo:**

| | Bylo | Má být |
|---|---|---|
| bod každých | 2,2 s | 5 s |
| dvacetičtyřhodinovka | ~39 000 bodů | ~17 000 |

**O spotřebě to zatím nic neříká.** Úbytek vyšel 45 % za 3,58 hodiny, tedy
~12,6 % za hodinu — ale *„při běžném používání"*, takže v tom je displej
i všechno ostatní. **Podmínka 1 zůstává nezměřená**; chce to telefon
zamčený a nepoužívaný. Až se to bude měřit znovu, bude to už s opraveným
vzorkováním.

#### Co ukázal patnáctihodinový záznam (22. 10. 2026)

Filip nechal záznam běžet přes noc a ráno s ním jel autem do práce po
dálnici. Databázi jsem si z telefonu stáhl a změřil (`tools/prehled-trasy.py`),
takže tohle nejsou dojmy z obrazovky:

| | |
|---|---|
| trvání | **15:52:10** v kuse |
| bodů | **20 923** |
| délka | 70,21 km |
| nejvyšší rychlost | 146 km/h (dálnice) |
| největší mezera | 4 817 s (≈ 80 min) |
| na disku | 2,5 MB + 4 MB žurnálu |

**Přejímací podmínka 2 tím prošla v provozu**, ne jen v testu: po
osmdesátiminutové mezeře přes noc se záznam zase rozjel a pokračoval do
rána. Dvě patnáctiminutové zkoušky z téhož dne přežily taky.

**Ověřeno 23. 10. 2026: oprava funguje.** První záznam z telefonu s opraveným
vzorkováním (*Saddens*, 2 h 50 min, 1 080 bodů) proti tomu předchozímu:

| | před opravou | po opravě |
|---|---|---|
| prostřední rozestup | 1,0 s | **6,0 s** |
| bodů do 1,5 s | 72 % | **0 %** |
| bodů za hodinu | ~1 320 | **~380** |

Nula procent pod půldruhou sekundou znamená, že filtr při zápisu chytá
všechno, co iOS posílá navíc. Šest sekund místo pěti je očekávané: systém
dodává polohy po zhruba sekundě, takže první, která projde pětisekundovou
hranicí, přijde typicky až v šesté.

**Spotřeba se zhasnutým displejem: 1,96 % za hodinu** (24. 10. 2026).
Záznam *TEST ZHASNUTI* běžel **9 hodin 16 minut v kuse**, telefon ležel
zhasnutý a mimo nabíječku, baterie klesla ze 71 % na 53 %.

| | |
|---|---|
| spotřeba | **1,96 % / h** |
| z plné baterie | ~51 hodin |
| závodní den (8 h) | 16 % |
| dvacetičtyřhodinovka | 47 % |

**Přejímací podmínka 1 je tím splněná** — ale jen pro telefon, který leží.
Pro závod to není totéž a plán by si tím neměl lhát: viz níž.

**iOS si v klidu zpomalí sám.** Rozestup vyšel **15 s**, ne pět, které si
appka hlídá — 92 % mezer padlo mezi jedenáct a šestnáct sekund. Pro
srovnání týž den a tatáž verze appky v pohybu (*Saddens*): **6,0 s**. Když
se telefon nehýbe, systém polohy posílá zhruba dvaapůlkrát řidčeji, takže
se appka tolikrát méně budí.

**Z toho plyne, co to číslo je a co není.** Je to **spodní hranice**:
tolik to vezme, když se nic neděje. Na vodě se telefon hýbe, systém posílá
polohy častěji a mění se i viditelnost družic, takže spotřeba poroste —
o kolik, **nevíme a nemá smysl to odhadovat**. Chce to měření v pohybu:
pustit záznam, odpojit, zapsat procenta, po pár hodinách zase.

Dvacetičtyřhodinovka na 47 % je tedy optimistický konec rozsahu, ne
předpověď. Powerbanka (*výš*) platí dál.

**Na dvacetičtyřhodinovku se stejně bude doporučovat powerbanka** (Filip,
24. 10. 2026) — jeden telefon na lodi, zapojený. Žádná optimalizace
nevyrobí z telefonu zařízení, co den a noc drží GPS ze svého. Tím se ale
mění, co od měření chceme: ne *„vydrží to?"*, ale **kolik to bere za
hodinu**, aby šlo posádce říct, jakou powerbanku si má vzít a kdy ji
zapojit.

Pro běžnou regatu — blok na vodě, šest až osm hodin — má úspora pořád
smysl; tam jde o to, aby telefon dojel do večera použitelný.

**A jeden omyl, kterého se musíme vyvarovat:** oprava vzorkování (*Na
iOSu si vzorkování musíme hlídat sami*) **o spotřebě neříká nic**. Filtr
je až při zápisu, takže iOS polohy posílá pořád stejně často a appka se
budí stejně; ušetřilo se místo, data a práce s databází, ne baterie.
Skutečný systémový šroub je `distanceInterval`, který dnes stojí na nule.
Co udělá, se ale musí **změřit**, ne odhadnout.

**Před opravou to vypadalo takhle: 75 % bodů přišlo do 1,5 sekundy od předchozího** — a to i
v klidu, nejen za jízdy. Oprava z *Na iOSu si vzorkování musíme hlídat
sami* na tom telefonu **ještě nebyla**: schéma stažené databáze nemá
sloupce z nahrávání (#371), takže ten build je starší. Měření tedy
potvrzuje diagnózu, ale **opravu samotnou neověřuje** — to půjde až
z dalšího záznamu.

**Dvě třetiny bodů nemají rychlost.** iOS u 13 752 z 20 923 bodů vrátil
`-1`, tedy *neumím určit*. Pro plán je to podstatné, protože rychlost má
být jedním z hlasů při rozhodování, kdo není na lodi (*Jak se pozná, kdo
na lodi není*): ten hlas má díry a nesmí se na něm stavět sám. Zajímavé
je, kde nechybí — u bodů nad 36 km/h rychlost byla. Systém ji dává, když
se něco zřetelně hýbe, což je přesně ten případ, kdy ji potřebujeme.

Nástroj kvůli tomu počítá body bez rychlosti zvlášť: brát `-1` jako
naměřenou hodnotu by vyrobilo nesmysl *„nejvyšší rychlost −1,9 uzlu"*,
a ten by se někam zapsal jako fakt.

### Telefon jako mobilní klíč k lodi (Filip, 21. 10. 2026)

Filip upřesnil, co od koho chce — a je toho **míň, než plán předpokládal**:

| | Co o něm systém ví |
|---|---|
| **kapitán** | jméno, mail, telefon — odpovědná osoba a zároveň komunikační záloha |
| **posádka** | **jen QR**, nanejvýš jméno, aby se vědělo, kdo je kdo |

**Identitu posádce potvrzuje kapitán tím, že jí dá QR.** Systém nemusí
ověřovat, kdo ten člověk je; stačí, že za něj ručí kapitán. Je to delegovaná
důvěra, stejná jako když někdo dá klíč od loděnice.

**Telefon se tím stane mobilním klíčem** k lodi — v appce i na webu. Není to
přihlášení, je to oprávnění: *tenhle telefon patří k téhle lodi*.

**Klíč říká kdo, okno říká kdy.** Klíč platí k lodi **trvale** — dokud
člověk neodejde nebo ho kapitán nevyndá. Posádka se přes sezónu nemění
každý závod a párovat se před každou regatou by byl přesně ten opruz,
kterému se máme vyhnout. Kdy se smí zaznamenávat, řeší okna regaty (viz
*Okno závodního dne se věší na rozpravu*).

**Vydat klíč smí i posádka** (Filip, 23. 10. 2026). Kapitán nemusí stát
u každého párování; kdo pozvánku vystavil, se ukládá (`VydalUcetId`), takže
stopa zůstane. Platí to ale jen pro členy posádky **s účtem** — držitel
klíče bez účtu vydávat nesmí, jinak by klíč uměl vyrobit klíč, ten zase
další, a za žádným by nestál účet, který to má na svědomí.

**Vydat klíč smí víc lidí než ho vzít.** Odebrání a vypnutí sledování je
zásah do cizího telefonu a za posádku odpovídá kapitán:

| | Majitel | Kapitán | Posádka | Fanoušek |
|---|---|---|---|---|
| vydat pozvánku | ano | ano | **ano** | ne |
| vidět spárované telefony | ano | ano | ano | ne |
| vypnout sledování, odebrat klíč | ano | ano | **ne** | ne |

**Odepnutí si držitel udělá sám** (hotovo 25. 10. 2026). `POST
/klice/sledovani` se prokazuje klíčem, ne účtem — držitel žádný nemá —, a
appka to má na obrazovce *Klíč k lodi*. Odepnutý klíč se smí ptát sám na
sebe a připnout se zpátky; pro nahrávání dopadne jako neexistující. Odebrat
se sám nemůže: to je odchod z posádky a zůstává kapitánovi. Oponentura
24. 10. ukázala, že ta věta níž do té doby platila jen na papíře — a na lodi
bez majitele i kapitána neodebral klíč vůbec nikdo.

**Odebrat jde ve dvou krocích, a to je podstatné** (Filip, 21. 10. 2026):

| | Co to udělá | Kdy |
|---|---|---|
| **odepnout z trackingu** | telefon přestane posílat, člověk v posádce zůstane | tuhle regatu nejede, nebo odjel po prvním dni domů |
| **odebrat z posádky** | klíč zaniká | odešel nadobro |

To dočasné je důležitější, než vypadá: řeší past *„telefon, který zůstal
v autě"*, aniž by se musel někdo příští závod párovat znovu. A sám člen
posádky se smí odepnout taky — kdo odjíždí, vypne si to sám a není odkázaný
na to, že na něj někdo nezapomene.

**Účet má hodnotu jen pro komunikaci a identitu** (Filip): bez něj není kam
poslat *„start se odkládá o hodinu"* a nedá se rozlišit, kdo je na které
lodi. Z pohledu posádky je to ale vedlejší produkt toho, že kapitán nahlásil
posádku — ne něco, co by vyplňovala.

**Změna kapitána je jediný okamžik, kdy se musí dodat data.** Je to zároveň
okamžik, kdy se mění, kdo za loď odpovídá — takže k tomu patří i to, že
dosavadní kapitán práva ztratí.

**Přes token chodí i kapitán** (Filip, 21. 10. 2026). Nahrávání trasy jde
**vždycky** přes token zařízení, ať telefon drží kdokoli; kapitánův účet
slouží ke správě lodi, k webu a ke komunikaci, ne k nahrávání.

| | Čím se prokazuje |
|---|---|
| nahrávání trasy | **token zařízení**, vždy |
| správa lodi, web, komunikace | **účet**, jen kapitán |

Je to tentýž argument, jakým plán zdůvodňuje společný tok přihlášení pro web
i appku: **dvě různé cesty k témuž znamenají dvě místa, kde se dá udělat
chyba v bezpečnosti.** Kdyby kapitánův telefon nahrával přes účet a
posádčin přes token, musely by se obě větve ověřovat zvlášť a jedna by se
časem rozešla.

**Hotovo (#375).** Trasa se už váže na **klíč a loď**, ne na přihlášeného
uživatele. Telefon posílá klíč v hlavičce `X-Klic-Lodi` a účet k nahrávání
nepotřebuje; že to tak skutečně je, hlídá test *telefon se prokazuje klíčem
k lodi, ne tokenem účtu* — s autorizační hlavičkou místo klíče padá.

Posádka klíč dostane jednorázovou pozvánkou: QR vede na
`orlickypohar://klic?kod=…`, systémová kamera appku otevře a ta pozvánku
vymění za klíč sama. Číst QR vlastní kamerou nemusíme, takže appka
nepotřebuje přístup ke kameře ani další oprávnění. Ruční zadání kódu je
záloha, kdyby QR nešlo naskenovat. Kód z odkazu se uplatňuje **jednou** —
pozvánka je jednorázová a druhý pokus by posádce ohlásil, že neplatí.

Obrazovka klíče zároveň rozlišuje dvě věci, které vypadají stejně:
*zapomenout klíč* smaže tajemství z telefonu, ale **na lodi zůstává
platný**; odebrat ho umí jen kapitán.

~~**Zbývá vydávání pozvánek.**~~ **Hotové**: appka je vystavuje na obrazovce
lodi a rovnou ukáže QR (`app/src/app/lode/[lod].tsx`), web na *Moje lodě*,
a stránka `/klic`, na kterou QR vede, pozvánku uplatní i bez appky. Do
25. 10. 2026 tu stálo, že to nejde odnikud — neplatilo to od 23. 10.

### Co je na tom skutečně těžké

| Věc | Proč |
|---|---|
| **GPS na pozadí** | iOS vyžaduje oprávnění „Vždy" a deklarované background modes, Android trvale běžící službu s viditelným oznámením |
| **Baterie** | 24hodinovka na telefonu je jiná disciplína než hodinový okruh. Frekvence vzorkování se bude muset dát nastavit |
| **Offline** | Na vodě signál není. Appka musí zapisovat lokálně a nahrát trasu po návratu do dosahu — není to volitelné |
| **Schvalování v obchodě** | Apple se u polohy na pozadí ptá, k čemu to je. Musí to být v popisu appky obhájené |

### Několik telefonů na jedné lodi (Filip, 4. 10. 2026)

*„Na lodi bude několik mobilů, jestli nemá smysl je připojit všechny s tím,
že je seřadíme podle priority. A když se například vybije baterka
skipperovi, automaticky převezmeme polohu od dalšího."*

**Ano — ale slučováním, ne předáváním.** Každý přihlášený telefon je zdroj
polohy; loď má u zastávky **pořadí zdrojů** a server z nich skládá jednu
trasu: v každém okamžiku bere bod od nejvýš postaveného zdroje, který data
má. Vybitá baterka je pak jen díra, kterou vyplní další v pořadí.

**Proč ne volba aktivního telefonu:** ta by potřebovala, aby se telefony se
serverem domluvily přes signál, který na vodě padá. Fungovala by nejhůř
přesně ve chvíli, kdy je potřeba nejvíc.

| Věc | Jak |
|---|---|
| živě | hlavní zdroj po 5–10 s, ostatní po minutě — záložní poloha stačí hrubá |
| lokálně | **všechny** telefony zapisují na plné frekvenci a po dojezdu nahrají, co mají; výsledná trasa je celá, i když živě byly díry |
| povýšení | když hlavní mlčí déle než minutu, server bere další v pořadí; jeho appka zrychlí, až chytí signál |
| pořadí | určuje kapitán; výchozí je pořadí, v jakém se telefony přihlásily |

**Jak se pozná, kdo na lodi není** (Filip, 21. 10. 2026)

Původní pravidlo — *ignorovat zdroj vzdálený od ostatních víc než pár set
metrů* — potřebuje upřesnit, proti čemu se ta vzdálenost měří.

**Referencí je shluk, ne kapitán.** Těžiště se počítá jako **medián** poloh
telefonů té lodi, aby jeden ulítlý bod netáhl výsledek. Kdo je od něj dál
než pár set metrů **souvisle několik minut**, přestane se započítávat.
Kapitán má hlas jako ostatní: *„i kapitán může mít výpadky nebo chyby"* —
kdyby byl jedinou referencí, jeho vybitá baterka by vyhodila celou posádku.

**Mlčení není vzdálenost.** Telefon, který nehlásí, není mimo loď — jen
mlčí. Když přestane posílat celá loď, je to výpadek signálu, ne rozprchlá
posádka. Vyhodnocuje se jen to, co přišlo.

**Dva zdroje se medián rozsoudit nepokusí**, protože leží mezi nimi a oba
jsou od něj stejně daleko. Rozhodne až **obrys nádrže**: zdroj mimo zátopu
není na lodi, ať ho drží kdokoli. Filipův případ *„jeden na vodě a kapitán
na suchu"* tím padá sám. Obrys už v repu je (`tools/obrys-nadrze.py` →
`web/lib/orlik-obrys.ts`), protože se nemění.

**Pohyb je třetí hlas.** Plachetnice jede dvě až pět uzlů a mění kurz; auto
drží směr a dělá padesát, člověk v hospodě stojí. Rychlost i kurz se u bodu
ukládají.

**Obrys ale není tvrdá hranice:** mola a startovní linie jsou u břehu, takže
to chce toleranci desítek metrů, a hladina kolísá. Je to hlas do
vyhodnocení, ne rozsudek.

**A automatika nesmí nic zrušit.** Jsou to dvě různé věci, které vypadají
stejně:

| | Kdo | Vratné |
|---|---|---|
| **nezapočítat zdroj do trasy** | systém, automaticky | ano — vrátí se do shluku a zase se počítá |
| **odepnout ze sledování** | kapitán, pořadatel, nebo sám člen | ne, dokud to někdo nezapne |

Automatika tedy jen přestane věřit poloze při skládání trasy. Klíč nechá
být, nic nemaže. Za touhle hranicí by se z pomocníka stal rozhodčí — a smysl
je opačný: **nevytvářet falešné pozice o lodi**.

**Při jednom telefonu se nevyhodnocuje vůbec**, což je případ celého pilotu.
Čísla výš (pár set metrů, několik minut, desítky metrů tolerance) jsou
výchozí odhad **k ověření na prvních skutečných trasách**.

**Dvě pasti:**

1. **Telefon, který zůstal v autě.** Posílá se jen z telefonu, kde posádka
   závod ručně spustí, a slučování ignoruje zdroj vzdálený od ostatních víc
   než pár set metrů.
2. **Stáří polohy patří k tomu bodu, který je vidět**, ne k poslednímu
   čemukoliv. Jinak by mapa tvrdila, že je čerstvá, protože se ozval záložní
   telefon.

### Jak často se zapisuje a odesílá (Filip, 4. 10. 2026)

Filip: *„Pokud je komunikace s telefony oboustranná, tak bych jim sdělil:
ty mi dávej polohu po pěti minutách, ty po deseti… a u startu a dojezdu by
se dal nastavit kratší interval."* A k tomu okno u bóje, ve kterém se
provoz zhustí.

**Ano, ale jako plán, ne jako povel.** Telefon si před startem stáhne plán
závodu — svůj interval podle priority, časová okna u startu a dojezdu
a souřadnice bójí s poloměrem — a dál se rozhoduje sám. Povel „zhusti"
odeslaný ve chvíli startu je k ničemu, když zrovna není signál; plán stažený
dopředu funguje i bez něj. Změna plánu se projeví, až telefon chytí signál.

**Zápis a odesílání jsou dva různé knoflíky** a pletou se:

| | Jak často | Proč |
|---|---|---|
| **zápis do telefonu** | vteřiny, u všech zdrojů | GPS stejně běží, místo je zadarmo a po dojezdu se nahraje celý záznam |
| **odesílání živě** | hlavní zdroj 5–10 s, záložní minuty | tohle žere baterku a data |

**Minutový interval neukáže obrátku.** Pro živou mapu je u hlavního zdroje
potřeba 5–10 s, jinak loď skáče a z manévru na bóji není vidět nic.

**Zhuštění bez trati:** kromě oken u bójí se zapisuje hustěji při změně
kurzu o víc než ~15° nebo při větší změně rychlosti. Chytí to každou
obrátku, i mimo bóji, a na rovině se naopak posílá málo.

### Co se odesílá živě: filtr a poloměry prvků (Filip, 21. 10. 2026)

**Zastřešující zásada:** *„Prostě co nejvíce šetřit baterku a data."*
Všechno v téhle sekci z ní plyne. Šetří je ale **různé věci** a plete se to:

| Co šetří | Čím |
|---|---|
| **data** | filtr minimální změny a poloměry kolem prvků — každý neodeslaný bod je ušetřený bajt |
| **baterku** | **dávkování**, ne filtr |

**Proč dávkování a ne filtr:** GPS přijímač musí běžet pořád, aby držel fix
— vypínat ho mezi vzorky se nevyplatí, protože nové hledání družic stojí víc
energie, než se ušetří. Zápis po vteřinách je proto skoro zadarmo. Co
baterku skutečně žere, je **rádio**, a tam je rozdíl mezi *zapnout vysílač
šestkrát za minutu* a *jednou za minutu poslat dávku šesti poloh*.
Dávkování tím ušetří obojí naráz a je důležitější než filtrování.

**Vysílač jede naplno jen chvíli** (Filip, 21. 10. 2026): *„Vysílač
potřebuji nejvíce na startu a cíli a u obrátek jen chvilku."* Časově
dominuje **start** — procedura trvá minuty, zatímco obrátka je pár sekund.
Na dvacetičtyřhodinovce je start jediný za celý závod, takže z pohledu
baterky je špička zanedbatelná; u okruhového závodu se čtyřmi rozjížďkami
jsou čtyři. Mimo okna prvků se posílá řídce v dávkách, což je většina času
na vodě.


Plán zná *okno u bóje, ve kterém se provoz zhustí*, a zhušťování při změně
kurzu o víc než ~15°. Chybí k tomu dvě konkrétní věci.

**Filtr minimální změny.** Poloha, která se od předchozí liší o méně než
**~5 m**, se živě neposílá — pod přesností GPS je to stejně spíš šum
přijímače než loď. Dá se přibalit do příští dávky.

**Poloměry kolem prvků dráhy nejsou stejné** — každý prvek má jiný význam:

| Prvek | Poloměr plné frekvence | Proč |
|---|---|---|
| **start** | **100 m** | lodě se shlukují a manévrují na velké ploše; takticky je to nejcennější část |
| **cíl** | **50 m** | dojezd, míň manévrování |
| ostatní prvky (otočné bóje) | **30 m** | celá obrátka, ne jen její vrchol |

**Proč u otočné bóje 30 a ne 15 m:** obrátka je oblouk, který bývá širší než
bóje — loď na ni najíždí a vyjíždí v křivce o poloměru klidně deseti dvaceti
metrů. Patnáct metrů by zachytilo vrchol manévru, ale ne jeho konec, a při
přesnosti GPS 5–10 m by to bylo těsné. Filip hodnotu po téhle úvaze
**zvýšil na 30 m** (21. 10. 2026).

**Filtruje se odesílání, ne zápis.** Místo v telefonu je zadarmo, takže se
zapisuje po vteřinách a po dojezdu se nahraje všechno — filtr patří jen na
to, co jde živě přes drahé rádio. Jinak by se ta data ztratila natrvalo.

**A musí tam být tep i bez pohybu.** Loď, která v bezvětří stojí, by
s filtrem neposlala nic a pořadatel by v seznamu viděl *„nehlásí se"* místo
*„stojí na místě"*. Kvůli takovému falešnému poplachu by výbor sháněl loď,
která nikam nezmizela. Proto i bez pohybu odeslat aspoň jednou za minutu
nebo dvě.

### Trať staví pořadatel, pípnutím u bóje (Filip, 4. 10. 2026)

*„Musíme udělat verzi v appce pro pořadatele, který staví bójky, aby pípnul
GPS, když postaví bójku, nebo přenastaví."*

Nikdo nemá přesnější polohu než ten, kdo bóji staví. Trať je zároveň
podmínka pro tři věci, které už v plánu jsou: okna pro zhuštění záznamu,
pořadí na vodě a čitelnou mapu.

- **Pípnutí je záznam s časem a přesností z GPS.** Přenastavení je nový
  záznam, ne přepis — během dne se trať mění a trasa musí jít porovnat se
  stavem, který zrovna platil. Je to totéž pravidlo jako u směrnice.
- **Bóje patří k zastávce a mají pořadí**, aby z nich šla složit trať a kola.
- **Jde to i bez signálu:** appka pípnutí podrží a odešle později.
  ~~**Tohle dnešní API neunese** (8. 10. 2026): `PipnutiVstup` čas nenese.~~
  **Vyřešené** — `PipnutiVstup.PostavenaV` existuje (`Boje.cs:343`)
  a `PipniAsync` ho zváží přes `CasKlienta.Kdy` (`BojeSprava.cs:71`):
  dvě minuty dopředu a dva dny zpět se přijmou, jinak platí serverový čas
  a `Posun` řekne proč. **Podržet jedno pípnutí tedy jde; podržet celý
  prvek pořád ne**, a to z úplně jiného důvodu — viz *Stavitel trati
  v appce* níž.
- **Smí organizátor té regaty nebo rozhodčí**, stejně jako u směrnice.

**Hotové API (5. 10. 2026):** `Features/Boje/` — pípnutí, seznam, sebrání;
zapojené přes `MapBoje` v `Program.cs`, migrace `20261005193300_Boje`, testy
`BojeTests.cs` a `PipnutiTests.cs`. Smí organizátor regaty nebo rozhodčí,
stejně jako u směrnice; veřejné čtení zatím není, protože kdy se trať smí
ukázat divákům, patří rozhodčímu.

**Obrazovka je na webu od 9. 10. 2026**, ne v appce — appka nemá
přihlášení ani polohu, a plán ji vede jako rychlejší cestu až po něm.
`/sprava/{ročník}/boje/{regata}` pípne polohu, přenastaví a sebere;
pořadatel dostane souřadnice i **přesnost, kterou telefon hlásí**, a
tlačítko se odemkne, až je poloha k něčemu. Historie stojí pod tratí,
aby bylo vidět, že přenastavením nic nezmizelo.

**Co obrazovka vědomě neumí:** pípnout bez signálu. Není to už tím, že by
API nemělo kam zapsat čas z telefonu (odrážka výš) — je to tím, že
**prohlížeč nemá kde pípnutí podržet**, jakmile se stránka zavře. To je
přesně ta hranice, za kterou začíná appka. Mapka trati nad seznamem je od 9. 10. 2026,
stejně jako zadání polohy z mapy a fotky u bóje. Mock bóje umí včetně
pravidel a role, takže se dá zkoušet lokálně i ve zkoušce s pořadatelem.

| Pravidlo | Proč |
|---|---|
| přenastavení je **nový záznam**, starý se označí za nahrazený | trasa se k trati vztahuje tak, jak stála tehdy |
| sebrání je razítko, ne smazání | bez bóje se trasa z té doby nedá přečíst |
| přesnost z telefonu se ukládá | iPhone s vypnutou přesnou polohou hlásí i 65 m a bez čísla by to vypadalo stejně jako 5 m |
| nad 100 m se pípnutí odmítne | to už není poloha z družic, ale ze sítě |
| poloha mimo Česko se odmítne | prohozená šířka a délka je nejčastější překlep a postavila by bóji v Africe (do 16. 11. 2026 to byl Orlík — viz níž) |
| u polohy **z mapy** nesmí přijít přesnost | mapa nic neměří; číslo u ní by bylo vymyšlené |

#### Když pípnout nejde (Filip, 9. 10. 2026)

*„Potřeboval bych mít možnost bóji pípnout nejen tak, jak funguje nyní, ale
také tím, že zadám manuálně souřadnice, nebo vyfotím QR, nebo URL z map."*
A k tomu důvody: *„tuhle definici z mapy využije někdo u počítače v případě,
že ten, kdo staví bóje, nebude zdatný je pípnout z telefonu"* a *„pokud
dojde k posunu a rozhodčí si zavolá s někým úplně mimo proces — ukotvi mi
to tam a pošli mi odkaz v mapě"*.

**Z mobilu se pípá dál tak, jak to je** (Filip tamtéž). Tohle je cesta pro
nestandardní řešení, ne náhrada: zapisuje ji někdo **jiný, než kdo tu bóji
viděl**, a jeho zdrojem je mapa, ne měření.

**Proto má bóje `zdroj`** (`ZdrojPolohy`: `Telefon`, `Mapa`, `Qr`). Dokud
ho neměla, slilo se „telefon přesnost nehlásí" a „opsáno z mapy" do jednoho
prázdného `presnostM` a záznam o tom rozdílu mlčel. Chybějící `zdroj`
znamená `Telefon`, protože jinudy to dřív nešlo — starší záznamy jsou tedy
pravdivé bez dopisování.

**Co se dá přečíst** (ověřeno 9. 10. 2026 na tvarech, které Filip poslal):

| Vstup | Kde je poloha |
|---|---|
| `49.4957253N, 14.1841419E` i holá dvojice | šířka v Česku je 48,5–51,1 a délka 12,0–18,9; intervaly se nepřekrývají, takže se nedají prohodit |
| `mapy.com/…?source=coor&id=14.1841,49.4957` | `id` je ten bod a má **délku první**; `x`/`y` je jen střed mapy |
| `mapy.com/s/lasupogahe` (i z QR) | zkratka, rozbalí se až na serveru |
| `maps.app.goo.gl/nUMo8…` | rozbalí se na `google.com/maps/search/49.495688,+14.183463` — **šířku první** |

**Zkratky se musí rozbalit na serveru**, protože v QR ani ve zprávě od
kamaráda nic jiného není. Jde to jen na známé hostitele a jen po http(s) —
rozbalování cizí adresy je požadavek, který posílá náš server, ne
prohlížeč. Čte se **jen hlavička `location`**, tělo cílové stránky ne:
stačí adresa, na kterou to vede. Jeden neúspěch se zopakuje, protože
dlouho běžící server drží spojení otevřená a to první po pauze spadne
hned (změřeno 9. 10. 2026: úspěch za 275 ms, pak pád za 64 ms).

**QR se čte z obrázku, ne z kamery** — u stolu ho stejně dostaneš jako
screenshot. Knihovna (`jsqr`) se stahuje **až když někdo fotku vybere**,
takže pípání u vody o ni nezakopne. Kreslí se na bílý podklad s okrajem:
QR potřebuje kolem sebe klidovou zónu a fotka obrazovky ji často nemá —
bez okraje se Filipův kód z Mapy.com nepřečetl ani vestavěnou čtečkou
macOS.

**Obrazovka napřed ukáže, čemu rozumí, a staví se až potom.** Špatně
přečtená souřadnice posune celou trať a poznalo by se to až na vodě;
jedno klepnutí navíc je proti tomu nic. U zkratky se vypíše i adresa,
na kterou vedla.

#### Fotky bóje: víc než jedna (Filip, 9. 10. 2026)

*„Je potřeba ty fotky komprimovat na velikost webu, jsou pouze
informativní."* Komprese tu je od začátku a žádná zvláštní být nemusí:
fotka projde `Zpracovani.ZpracujAsync`, uloží se jako **WebP v kvalitě 80
ve dvou šířkách — 480 a 1600 px** — a originál z telefonu se nikam
neukládá. Je to tatáž cesta jako u fotek na web, takže se nemá co rozejít.

**Jedna fotka nestačí.** Snímek zblízka neukáže, co je za bójí na břehu,
a teprve obojí dohromady říká, kde to je. Vazba proto vede **od fotky
k bóji** (`Fotka.UBojeId`), stejně jako u obrázků v těle článku, a ne
opačně jako u medailonku.

#### Co je pokus a co historie (Filip, 9. 10. 2026)

*„Všechno, co neprošlo rozjížďkou, jsou pokusy. Sebrání bóje ještě před
tím, než se trasa schválí, je jen nějaký log, ale nemá z hlediska závodu
hodnotu. Jakmile ale podle toho lodě pojedou nebo jely, to už historickou
hodnotu má, a velmi — může se podle toho v budoucnu třeba počítat
hendikep."*

**Tohle je dělicí čára, ne odstín.** Stejný záznam o bóji znamená před
schválením trati a po odjetí rozjížďky něco úplně jiného, a plyne z toho
dvojí:

1. **Sebrání bóje fotky nemaže.** Záznam o poloze zůstává a fotka je jeho
   doklad; u trati, podle které se jelo, je to podklad, který už nikdo
   nevyrobí znovu.
2. **Úklid na konci ročníku** (Filip tamtéž: *„když budeme přecházet na
   nový ročník, je potřeba vymyslet nějaký úklid toho, co už nikdy
   potřebovat nebudem — takže i takovéto soubory"*) **smí sáhnout jen na
   to, podle čeho nikdo nejel.** Bóje z trati, kterou projela rozjížďka,
   se nemaže nikdy. Pravidlo retence tedy nezní „starší než rok", ale
   „nikdy nesloužila odjeté rozjížďce".

**Rozhodnout to jde teprve se stavy trati** — dnes bóje visí na zastávce,
ne na rozjížďce, takže se „podle téhle trati se jelo" nemá z čeho přečíst.
Je to další důvod, proč stavy trati (akceptace rozhodčím, zámek,
přestavba) patří před úklid, ne za něj.

**Na webu to jde taky** (Filip se ptal 4. 10.): prohlížeč na telefonu umí
přes HTTPS sáhnout na GPS se stejnou přesností, dokud je stránka v popředí.
Dvě ceny: byl by to **první kousek administrace s javascriptem** a bez
signálu se pípnutí odešle, jen dokud je stránka otevřená. Appka obojí řeší
líp, ale web je rychlejší cesta, jak to mít.

**Appka bude nástroj pořadatele** (Filip, 5. 10. 2026): bóje i cílová
obrazovka. Předpokladem je **přihlášení v appce**, které dnes nemá vůbec —
a které stejně potřebujeme pro upozornění posádce i pro tracker.

> **Pozor na dvě kopie cílové obrazovky.** Je to nejchoulostivější kus webu
> (pořadí dojezdů, kódy, časy u míst, fronta bez signálu) a v appce vznikne
> podruhé. Sdílený balíček tu schválně nemáme — Next a Metro by si se
> symlinky v workspace neporadily, proto se i typy generují jako kopie.
> Drží to tedy jediné pravidlo: **rozhodování zůstává na serveru a klient
> posílá celou sadu**, jak to web dělá dnes. Co se do klienta přesune,
> rozejde se.

**Co na webu nepůjde nikdy:** samotné sledování trasy. Hodiny běžící GPS na
pozadí prohlížeč neumí, na iPhonu obzvlášť. To je důvod, proč appka existuje.

#### Historie bójí začíná tam, kde na záznamu něco visí (Filip, 9. 10. 2026)

Filip: *„Historii smazaných bójí chci až po tom, co na nich něco závisí.
Když se překlepnem, nebo rozhodneme to přendat při stavbě, před schválením,
tak nám ten údaj k ničemu není a ani na něm nic nevisí. A ty fotky nemá
taky cenu držet."*

**Záznamy bóje se dál nepřepisují** — mění se jen to, které vůbec vzniknou
jako historie. Překlep v pořadí a hned opravené pípnutí nejsou dvě verze
pravdy, jsou to dva pokusy o totéž, a v seznamu pak překáží tomu, co platí.

**Záviset na záznamu může dvojí:**

1. **Prvek trati** na něj ukazuje. Pak je to rozhodnutí o trati a smazáním
   by se rozbilo.
2. **Bóje stála ve vodě, když rozhodčí nějakou trať přijal.** V tu chvíli
   šla ven ve veřejné trati, takže ji někdo mohl vidět — a co bylo veřejné,
   se zpětně nepřepisuje. Platí i pro bóji, kterou žádný prvek nepoužívá:
   veřejná trať vydává i seznam stojících bójí.

Jinak se záznam při přenastavení nebo sebrání **zahodí i s fotkami**. Fotka
je u bóje doklad k poloze a u polohy, kterou nikdo neviděl a na které nic
nestojí, není co dokládat — a na rozdíl od řádku stojí místo na disku.

**Dvě věci, které z toho plynou:**

- **Bez úložiště se nemaže nic.** Smazat řádek a nechat soubory fotek viset
  by bylo horší než neuklidit vůbec.
- **Přestavba přestala mazat `PrijatoV`.** Dřív se nulovalo, „aby
  neukazovalo na stav, který neplatí" — jenže co platí teď, říká `Stav`,
  a smazáním času se ztrácel **doklad, že trať chvíli byla veřejná**. Právě
  na něm tohle pravidlo stojí: bez něj by zmizela i bóje, kterou si někdo
  stáhl v GPX. `PrijatoV` tedy znamená „kdy ji rozhodčí naposledy přijal".

Nástupce v řetězu přenastavení se napojí na předchůdce zahozeného záznamu,
ať řetěz nekončí v prázdnu.

**Jednorázový úklid toho, co vzniklo dřív** (Filip, 10. 10. 2026: *„vymaž
tu historii bójí, ať tam nestraší"*). Pravidlo výš platí dopředu, ale
záznamy z doby před ním zůstaly. Obrazovka bójí proto nabídne úklid —
a **nabídne ho jen tehdy, když je co uklidit, a vždycky řekne kolik**.

**Proč akce a ne migrace:** je to mazání, které nejde vzít zpátky.
Migrace by proběhla potichu při nasazení a nikdo by neviděl, co zmizelo.
Takhle to člověk napřed uvidí a pak klikne. Rozsudek je tentýž jako při
pípnutí a sebrání — jedno pravidlo na třech místech, ne tři výklady.

#### Na vodě se staví prvek, ne bóje (Filip, 10. 10. 2026)

*„Stavitel bude potřebovat kliknout na typ prvku, dostat se do obrazovky
pro daný typ a tam to jen pípnout, zvolit atributy, popojet, pípnout."*
A k tomu: *„Jede a tahá se se závažím a lany na motoráku, není dobré ho
zatěžovat formem a textíky. Ono i takové kombo je docela zátěž."*

**Jednotkou práce je prvek.** Stavitel nemyslí „pokládám bóji 1 a bóji 2
a potom z nich složím start" — myslí „pokládám start". Obrazovka proto
začíná výběrem typu a dál se jen pípá: po posledním bodu vznikne prvek
sám.

**Jména se nezadávají**, plynou z typu a pořadí („start levobok",
„otočná 3"). Psaní zůstává jen pro zvláštní případ, schované.

**Poloha se bere při každém doteku znovu** — mezi dvěma body se popojede,
takže držet jedno měření by druhou bóji položilo tam, kde stála první.

**Pravidla průvodce jsou čistý modul bez Reactu a DOM**
(`web/lib/stavba-prvku.ts`), protože **tentýž průvodce má jít do appky**
(Filip tamtéž). Appka je React Native, takže z webové obrazovky se tam
nepřenese nic — ale kolik bodů který typ potřebuje, jak se pojmenují
a jaké atributy dávají smysl, ano. ~~Až appka začne zapisovat, přestěhuje
se ten soubor do balíčku sdíleného oběma klienty, jako dnes
`schema.d.ts`.~~

**Přestěhované 16. 11. 2026**, a to dřív, než appka začala zapisovat:
zdrojem je `packages/stavba/`, v obou klientech leží kopie a drží je
kontrola v CI. **Balíček to ale není** — `schema.d.ts` taky žádný není,
je to generovaná kopie do obou stromů, a je to tak schválně. Podrobně
v *Stavitel trati v appce* níž, oddíl 1.

Co platí dál: **do sdíleného modulu se nesmí dostat nic, co zná jen
jeden klient.** Dřív to byla kázeň, dnes to pozná překlad druhého
klienta — ale až u něj, takže na kázni pořád záleží.

**Pípnutí jedné bóje zůstává**, ale jako cesta pro zvláštní případ —
přenastavení, bóje mimo prvek, zápis za někoho od počítače.

##### Výběr bodu z mapy (Filip, 10. 10. 2026)

*„U startu, když je mezi molem na břehu a bójí plavební dráhy, je vybrání
z mapy rychlejší než pípnutí. U průjezdních bójí a bran, kde se to staví,
je pípnutí mocný nástroj. Ale teď musím jít jinam na web a vzít si
souřadnice a kopírovat to do textu."*

**Pípnutí a mapa jsou dva nástroje na dvě situace** a mají mít stejně
blízko. Průvodce proto u každého bodu nabízí obojí.

- **Křížek stojí uprostřed a hýbe se mapou pod ním**, ne prstem po mapě.
  Na houpající se palubě se do bodu netrefíš; posunout podklad jde
  i jednou rukou.
- **Přibližuje se tlačítky, ne štípnutím** — dvěma prsty v rukavicích
  nikdo nic nezvětší.
- **Poloha z mapy nemá přesnost.** Není to měření, takže vymyslet k ní
  metry by byla lež v datech; zdroj se ukládá jako `Mapa`.

**Bez mapové knihovny.** Leaflet by pro „táhni podklad a přečti střed"
znamenal sto čtyřicet kilobajtů, vlastní CSS a tanec kolem vykreslování
na serveru. Projekce se vytáhla do `web/lib/mapa.ts` — čistého modulu,
ze kterého počítá mapka trati i výběr bodu, takže se matematika nemůže
na dvou místech rozejít. Dlaždice jdou přes náš server jako všude jinde.

**Kotva tahu patří do `ref`, ne do stavu.** Stav se projeví až po
překreslení, takže při svižném tahu dorazí `pointermove` dřív, než se
`pointerdown` stihne zapsat, a mapa přeskočí. Vyšlo to najevo při
zkoušení a je to skutečná vada, ne jen vada zkoušky.

##### Chyba, kterou to odhalilo

`pipniAkce` barvu a tvar v typu přijímala, ale **nepředávala je dál** do
`pipni`, takže výběr ve formuláři se tiše zahazoval. Vzniklo to
9. 10. 2026 spolu s barvami a prošlo to proto, že se barvy ověřovaly
přímo proti API, ne přes formulář. **Ověřovat cestu, kterou jde uživatel,
ne tu, která se ověřuje snadněji.**

#### Trať není seznam bójí, ale řada prvků (Filip, 9. 10. 2026)

*„Dokázali bychom bóje rozšířit i o definici cílové čáry? Nebo to, že musí
být průjezdní brána, jako u závodů optíků, kdy polovina točí pravou
a polovina levou bóji?"*

**Cílová čára i brána jsou tatáž věc: dvě polohy, které spolu tvoří jeden
prvek trati.** Nechybí nový druh bóje, chybí **prvek** — a ten dnes
neexistuje vůbec. Pořadatel ho vyjadřuje jménem („start levý", „start
pravý"), takže dvojice žije v jeho hlavě, ne v datech, a mapka kreslí dva
puntíky tam, kde je čára.

**Tenhle oddíl je přepsaný 9. 10. 2026 po dvou nezávislých oponenturách.**
Původní znění doporučovalo uložit vazbu **na bóji** a zdůvodňovalo to
historií. Oba oponenti to zamítli, nezávisle a z různých důvodů, a mají
pravdu — viz *Proč ne pole na bóji* níž.

##### Co prvek je

**Prvek nese rozhodnutí, bóje zůstane měřením.** To je celé pravidlo
a plyne z něj zbytek.

| Na prvku | Na bóji |
|---|---|
| typ (značka, brána, čára, odskok) | poloha, čas, přesnost, zdroj, fotky |
| pořadí v trati a opakování | řetěz přenastavení (`NahrazujeId`) |
| strana a směr průjezdu | sebrání |
| které polohy k němu patří | — |

**Prvek ukazuje na polohy, ne naopak.** Odkazuje na jeden nebo dva
**konkrétní záznamy `Boje`**, a protože ty se nikdy nepřepisují, je odkaz
zároveň odkazem na *polohu v konkrétní čas*. Přenastavení půlky brány
založí novou polohu i nový prvek; ten starý dál ukazuje, kde to stálo
tehdy. Historie tím vzniká sama a prvek žádný vlastní mechanismus
nepotřebuje.

##### Proč ne pole na bóji

Původní zdůvodnění znělo, že prvek by musel mít vlastní historii. **Neplatí
to:** odkaz na nepřepisovaný záznam polohy minulost přepsat nemůže.
Zdůvodnění si pletlo „ukazuje na bóji" s „ukazuje na aktuální polohu bóje".

Rozhodující je ale něco jiného, co našla až oponentura:

1. **Identita, typ, pořadí a strana jsou rozhodnutí rozhodčího, ne
   měření.** Na nepřepisovaném záznamu měření je lze změnit jedině zápisem
   nového záznamu — tedy vyrobením pípnutí, které se nestalo, s falešným
   časem, autorem a přesností. Záznam, který je nepřepisovaný *protože je
   to měření*, by se stal nosičem rozhodnutí. (Platí to i na samotnou
   `Strana`, kterou druhý oponent na bóji ponechával — jeho vlastní
   argument mluví proti ní.)
2. **`Poradi` na bóji neunese opakování.** Trať `start → A → brána → A →
   brána → cíl` potřebuje tutéž značku dvakrát; na bóji by to šlo jen
   vyrobením falešné druhé bóje. Přitom u toho pole v modelu stojí
   *„Podle něj se skládá trať a kola"* — kola se čekala od začátku a tenhle
   tvar je neunese. **Tohle samo o sobě stačí** a s historií nemá nic
   společného.
3. **Klient by musel přenášet čtyři pole při každém přenastavení.** Dnes
   server nepřebírá po staré bóji ani jméno — `ProcNejde` ho vyžaduje
   u každého pípnutí a web to zachraňuje předvyplněním v prohlížeči,
   ačkoliv doc komentář u `PipniAsync` tvrdí opak. Vzor, který se měl
   rozšířit, je na úrovni API rozbitý už dnes a maskuje ho jediný klient.

##### Typy a co k nim patří

| Typ | Poloh | Co o něm musí být vidět |
|---|---|---|
| značka | 1 | kterou stranou se **ponechává** |
| odskok | 2 | obě se ponechávají touž pevnou stranou, jedno místo v řadě |
| brána | 2 | projíždí se mezi nimi, stranu si volí loď, ale **směr je daný** |
| čára — start | 2 | překonává se **jedním směrem** |
| čára — cíl | 2 | totéž, a opačný průjezd se nepočítá |

**Start a cíl jsou dvě různé funkce**, ne jedna „čára": tytéž dvě polohy
můžou být ráno start a odpoledne cíl.

**Konec čáry nemusí být bóje.** Start i cíl se běžně vytyčí mezi bójí
a **plavidlem komise**, nebo bójí a bodem na břehu. Prvek proto musí umět
konec, který je jen souřadnice bez záznamu bóje. Bez toho pořadatel pípne
neexistující bóji na pozici lodi — tedy přesně to kódování do jména, které
tenhle oddíl ruší.

**Strana se jmenuje „ponechat po levé / po pravé".** „Objíždí se levou" si
půlka lidí přečte jako „ponechat po levé" a druhá jako „točit doleva", a to
jsou protikladné věci.

##### Co to vyvolá

- ~~**Spojnice v mapce** vede dnes z bodu do bodu~~ — **hotovo 9. 10. 2026.**
  Mapka kreslí podle prvků: čára a brána jako **plná úsečka mezi konci**,
  dráha jejich **středem**, popisek u středu. Dřív se seřadily bóje podle
  `poradi` a spojily lomenou čárou, takže dvě bóje se stejným číslem — tedy
  start — se nakreslily jako noha trati.
  **Šipka směru průjezdu se nekreslí**, protože směr v datech není; vymyslet
  si ho by byla ta lež, kvůli které prvky vznikly. Naznačí ho dráha.
  Seznam prvků má u každého **tutéž ikonku**, jaký je tvar na mapě (Filip:
  *„ať je to veselejší a přehlednější"*), takže seznam a mapa mluví stejně.

  **Seznam je od 11. 10. 2026 seznam, ne formulář.** Filip: *„čekal bych,
  že zde bude list umístěných prvků, které třeba budu moci posouvat jako
  prvky trasy v navigaci… ten list by mohl být kompaktní a vpravo by mohla
  být možnost rozbalit detail a upravit"*. Řádek je jedna věta — tvar,
  číslo, co to je, kterou značkou, kterým bokem a jak to jet —, všechno
  ostatní je v detailu, který se rozklepne: úprava předpisu, posun
  v pořadí, opakovaný průjezd a smazání.

  **Starý formulář pod seznamem je pryč.** Od #208 prvky staví průvodce
  nahoře, ale pole „Co to je" pod seznamem tu zůstalo a Filip **dvakrát**
  hlásil, že neví, co edituje; sekce měřila 1 316 px a většinu z toho
  zabíralo to, co se dalo udělat o kus výš. Dvě cesty k témuž nejsou
  výběr, jen nejistota. Po odstranění má sekce 276 px.

  **Odkaz „v mapce"** na konci řádku skočí na tutéž značku v mapce dole a
  obkrouží ji. Dělá to `:target` nad neviditelným kroužkem, ne javascript,
  a `scroll-margin-top` ho posadí doprostřed výřezu — bez něj prohlížeč
  odroluje tak, že značka je úplně nahoře a zbytek mapky zůstane nad
  obrazovkou. Jmenuje se jinak než **„Ukázat na mapě"** o kus níž: to
  otevírá OpenStreetMap, tohle zůstává na stránce.

  **„Projet to znovu jinak"** je tlačítko na prvku (Filip, 11. 10. 2026:
  *„fyzika toho prvku už definována byla"*). Přidá na konec trati další
  průjezd týchž značek bez poznámky a rovnou mu otevře detail — jiný je
  jen způsob jetí. Protože API při zakládání vrací jen chybu, ne id, pozná
  se nový prvek tím, že je poslední (`?otevrit=posledni`).

  **Posun v pořadí přečísluje celou trať**, ne jen prohodí dvě čísla:
  pořadí se smí opakovat a mezi stejnými čísly rozhoduje id, takže
  prohození hodnot by u takové dvojice neudělalo nic a tlačítko by
  vypadalo rozbitě.

  **Detail mění jen předpis** — jak to jet, kterým bokem, kterým směrem se
  startuje. Typ a značky bere akce ze serveru, ne ze skrytých políček ve
  formuláři: fyzika prvku je daná tím, jak se postavil, a skrytá políčka
  by z toho udělala něco, co jde podstrčit.

  **Značky prvku jsou v detailu taky** — fotka, sebrání z vody,
  přenastavení (Filip: *„až v detailu dej možnost takové editace"*). Dřív
  se za tím muselo scrollovat pod mapku a hledat tutéž bóji podle jména.
  Kreslí to **tatáž komponenta** jako seznam pod mapkou
  (`znacka-na-trati.tsx`), ne druhá podobná: fotka nahraná odsud i
  odtamtud je tatáž fotka u téže bóje. Pod mapkou seznam zůstává, protože
  bóje, kterou žádný prvek nepoužívá, žádný detail prvku nemá — a právě na
  ni upozorňuje hláška „stojí mimo trať".

  **Když značku používá víc prvků, řekne se to** („tatáž značka je i
  v prvku 4. průjezdní bóje"). Sebrání je údaj o **bóji**, ne o prvku —
  bóje je buď ve vodě, nebo ne. Bez té věty by to ze seznamu vypadalo, že
  se tlačítko týká jen tohohle průjezdu, a to je přesně ta záměna, kvůli
  které prvky vznikly.

  **Spojnice vede po vodě, ne přímo** (Filip, 11. 10. 2026: *„ta rovná
  spojnice je hloupá, naznak trati působí přirozeněji… pokud by to byl
  problém, tak raději bez čáry"*). Orlík je zatopené údolí, takže přímka
  mezi bójemi vede přes kopec častěji, než by člověk řekl: na náhodných
  párech vodních bodů přetíná suchou zem noha 200–600 m ve **24 %**
  případů, 600–1 200 m v **65 %** a 1,2–2,5 km v **89 %**. Náhodné páry
  nadsazují — opravdová trať leží v jednom úseku zátopy —, ale na dlouhé
  trati je přímka prostě lež.

  Obrys nádrže je **statický soubor** `web/lib/orlik-obrys.ts`,
  vygenerovaný `tools/obrys-nadrze.py` z OSM (relace 11092220, ODbL):
  jeden kruh o 1 365 bodech, 26 kB. Za běhu se na Overpassu neviselo
  schválně — ze tří zrcadel odpovídalo při psaní jedno. Cesta se hledá
  A\* po mřížce 25 m, napne se jako provázek a rohy se zaoblí; celé
  **v serverovém renderu**, takže obrys do prohlížeče nejde a na mobilu
  to nestojí nic. Měřeno: trať mocku 2–6 ms, trať přes celou zátopu
  o šesti uzlech 5–11 ms.

  **U značky, kde se ví, kterým bokem se míjí, spojnice zatočí** — mapa
  tím říká i *kudy*, ne jen kam. Oblouk se zmenšuje, dokud se na vodu
  nevejde; u bóje padesát metrů od břehu zbyde malý, u brány žádný,
  protože bok si tam volí posádka. Cesta se drží **30 m od břehu**, jinak
  by se napnutá čára opírala o výběžek a zaoblení rohu by uhýbalo do
  kopce. Kde cesta po vodě není, **čára chybí**; rovnou přes kopec se
  nekreslí, to je přesně to, co se tím rušilo.

  **Nohy, které jedou týmž korytem, se rozestoupí do pruhů** (Filip,
  11. 10. 2026: *„pokud dráha vede stejnou cestou tam i zpět, hrozí
  překrývání a nepřehlednost… u maratonů se jezdí kola, kde jedno je
  veliké a uvnitř je např. menší okruh"*). Pořadí pruhů je pořadí jetí,
  takže dřívější kolo leží pořád na téže straně a dá se očima sledovat;
  rozestup je 8 px, při menším se dvě čárkované čáry čtou jako jedna
  silnější. **Ne „každý doprava"** — to rozdělí cestu tam a zpět, ale dvě
  kola stejným směrem, tedy přesně ten maraton, by zůstala přes sebe;
  pruh se proto bere ze seznamu noh v okolí, ne ze směru. U konců se
  rozestup vytrácí, aby se tahy sešly v bóji a ne vedle ní, a každý
  posunutý bod se ověřuje — rozestup nikdy nevytlačí čáru na břeh.
  Ověřeno na trati se sedmi prvky (velké kolo, malé uvnitř, velké znovu):
  451 bodů, žádný mimo vodu, 7–17 ms; maraton o patnácti uzlech přes
  celou zátopu 15–22 ms.

  Zkouška je `web/lib/voda.zkouska.ts`, pouští se ručně
  (`node web/lib/voda.zkouska.ts`, bez balíčků) — v CI ne, minuty Actions
  jsou nejbližší zeď. Hlídá hlavně **bok**: tam se dá splést znaménko tak,
  že obrázek vypadá hezky a říká opak. Jeden takový nález už tam je — u
  průjezdu, kde se směr skoro nemění, vycházelo geometricky obkroužení
  o 353° místo nuly, a obojí je „správně"; co z toho je pravda, říká
  teprve typ prvku. Druhý: po navzorkování kvůli rozestupu zůstával u
  značky kus původní čáry, která vede doprostřed, zatímco oblouk začíná
  na straně — mezi nimi čára přeskočila **rovnou přes bóji**. Konec nohy
  se proto ořezává na trojnásobek poloměru a do oblouku se naklání.
- **GPX bránu jako bránu neumí** a dřívější slib v tomhle oddíle byl
  přehnaný: formát zná body, trasy a stopy, závodní bránu ne. Dosažitelné
  je vyvézt oba konce jako body a do trasy dát pojmenovaný střed — ale
  **nenahrazuje to pravidlo průjezdu**. Dnes se každá bóje píše jako bod
  i jako uzel trasy, takže plotter vede k jednomu konci čáry a pak k druhému.
- **`Poradi: 0` přestane fungovat tak, jak je popsané.** „Za poslední" dnes
  bere `max(Poradi)+1` přes **všechny** bóje závodu včetně nahrazených
  a sebraných, takže dvě půlky brány pípnuté zvlášť dostanou různá čísla.
- **Prvek a jeho polohy se musí uložit jednou transakcí** a neúplný prvek
  nesmí projít přijetím trati. Měřit oba konce může pořadatel postupně —
  pípnutí se uloží jako podklad a dvojici potvrdí až potom, takže se
  nemusí předstírat měření druhého konce.
- **`BojeDto` musí nést prvek v témže kroku.** Dnes nenese ani `nahrazenaV`,
  proto web čte seznam dvakrát a dělá rozdíl; bez prvku v odpovědi by
  obrazovka půlky nespárovala a kontrakt by se měnil dvakrát.

##### Čím prvek vlastní

~~**Nullable `RozjizdkaId` od prvního dne.**~~ **Přepsáno 9. 10. 2026:
prvek patří trati.** Ten původní odstavec je starší než entita `Trat`
a řešil, čím prvek vlastnit, když trať jako záznam neexistuje. Dnes
existuje, nese `RozjizdkaId` sama, a prvek ji tím dědí — jeden cizí klíč
místo dvou.

##### Historie je řetěz tratí, ne řetěz uvnitř prvku

Tady si plán odporoval a stojí za to říct jak: *„prvek ukazuje na jeden
nebo dva konkrétní záznamy bóje"* proti *„celý řetěz přenastavení dostane
jedno `PrvekId`"*. To druhé předpokládalo, že prvek žije přes přestavby,
protože nic jiného, co by je oddělilo, neexistovalo.

**Platí to první.** Prvek patří jedné trati a ukazuje na konkrétní bóje,
které se nemění; přestavba zakládá novou trať a její prvky ukazují na to,
co v tu chvíli stojí. „Týž prvek v čase" se tedy čte jako řetěz tratí
(`Trat.NahrazujeId`), ne jako vazba uvnitř prvku. Klonování trati je pak
přesně to, co chtěl Filip: zkopírují se prvky a ukazují na tytéž záznamy
bójí, které pořád stojí ve vodě — **žádná vyrobená pípnutí**.

##### Převod toho, co už je

**Hotovo 9. 10. 2026.** Z každé **stojící** bóje se stala jednobójová
značka s pořadím z bóje a **bez strany** — tu z názvu domyslet nejde
a `null` musí znamenat „neuvedeno". Nahrazené a sebrané bóje prvek
nedostaly: nepatřily k žádné přijaté trati, protože přijetí do dneška
neexistovalo, a vyrábět jim prvek by bylo tvrzení, které se nedá doložit.

##### Dvě chyby, které se přitom našly

Obě jsou v dnešním kódu a s tímhle návrhem nesouvisí, ale u brány by
zlobily dvojnásob:

1. **Sebranou bóji jde přenastavit.** `PipniAsync` kontroluje `NahrazenaV`,
   nikoli `SebranaV`, takže se sebraná bóje dá přenastavením „oživit".
   U brány by vznikla půlka, která je sebraná a zároveň stojí. Patří k tomu
   rozhodnutí, co je napůl sebraná dvojice — nejspíš že sebrání jedné půlky
   sebere celý prvek.
2. **`Poradi: 0` počítá přes nahrazené i sebrané** (viz výš), takže číslo
   roste s každým přenastavením.

##### Poznámka, jak to jet (Filip, 9. 10. 2026)

*„Poznámka pro pořadatele a závodníky, jak to mají jet."*

Vzniklo to z otázky, kam dát **„po proudu / proti proudu"** u otočné bóje.
Odpověď: **nikam do polí.** Proud pravidlo není — rozhoduje strana a směr —,
ale věta *„první brána se projíždí po proudu"* se vymodelovat nedá a napsat
musí jít. Prvek má proto `Poznamka`, volný text, který **vidí pořadatel
i závodník**.

**Potvrzeno 10. 10. 2026, otázka je uzavřená.** Filip: *„U otočné bóje —
stačí nová průjezdní bóje, je to to samé, akorát se točí 180. Asi na to
stačí nějaký popis."* Tedy **žádné pole pro proud nepřibude**. Rozdíl mezi
„obepluješ ji" a „projedeš kolem" už nesou dva různé typy — otočná
a průjezdní bóje —, a právě těch 180 stupňů je to, co je odlišuje. Zbytek
je popis, protože je to věta pro člověka, ne pravidlo pro stroj.

**Je to doplněk, ne náhrada.** Co jde vyjádřit polem, do poznámky nepatří;
obrazovka by pak ukazovala dvě pravdy a při sporu by nebylo jasné, která
platí. Krátká schválně (200 znaků): čte se na vodě z telefonu a na delší
vysvětlení je plachetní směrnice.

##### Názvosloví a typy prvku (Filip, 9. 10. 2026 večer)

Filip prošel hotovou obrazovku a opravil slovník. **Je to oprava zadání, ne
kosmetika:** půlka jmen, která jsem vymyslel, popisovala tvar místo věci.

**Hotové v kódu:**

- **Strana je `levobok` a `pravobok`**, ne „ponechat po levé". Opis měl
  zabránit tomu, aby si někdo „objíždí se levou" přečetl jako „točit
  doleva" — řešil to ale za cenu toho, že to nebylo námořnicky.

  **Bok je vždycky bok lodi, ne strana značky** (Filip, 12. 10. 2026:
  *„pravobok nebo levobok vždy hovoří o tom, čím míjím daný objekt — to
  je takové názvosloví, aby se to právě nepletlo"*). `PoLeve` tedy
  znamená značku po levoboku lodi, a loď proto jede **vpravo od ní**.
  Kdo to kreslí, musí stopu odsadit na opačnou stranu, než se bok
  jmenuje; ikonka prvku v seznamu to měla do 12. 10. 2026 zrcadlově,
  zatímco mapka i náhled prvku správně. Nestačí tedy pravidlo znát —
  každé nové místo, které stranu kreslí, se musí ověřit obrázkem.
- **Start je start a cíl je cíl.** „Startovní čára" a „cílová čára"
  popisovaly tvar.
- **Slovo „konec" z obrazovky zmizelo** — čte se jako cíl. Bóje prvku se
  jmenují bóje, u startu a cíle levobok a pravobok.
- **„Jak to jet" začíná světovou stranou** (*„na jih, startujeme na
  zámek"*). Na vodě se člověk řídí rozhledem, ne stupni.

**Postavené v API 10. 10. 2026** (jména výčtu, směr startu a druh startu;
barva a tvar bóje jsou další krok):

`TypPrvku` se přejmenoval a rozšířil. **Čísla zůstala**, protože se výčet
ukládá jako celé číslo — migraci to nepotřebuje. Jde ven ale v JSON jako
jméno, takže je to změna kontraktu: `Znacka → OtocnaBoje`,
`CaraStart → Start`, `CaraCil → Cil`, nové `PrujezdniBoje` a `OtocnaZona`.
Přibyl `Smer` (osm světových stran) a `DruhStartu`, obojí **jen u startu**.

Dvoukoncové jsou start, cíl, brána, odskok a otočná zóna; jednokoncové
**jen otočná a průjezdní bóje**. Odskok má dva konce schválně — je to
otočná a hned za ní odskoková, dohromady jedno místo v řadě. (Při psaní
jsem ho omylem udělal jednokoncovým a shodily to vlastní testy; zadání
znělo „nech ho tam", ne „předělej ho".)

Strana se uvádí u otočné bóje, průjezdní bóje a odskoku. U brány si ji
volí loď, u startu, cíle a otočné zóny rozhoduje směr průjezdu.

Web čte jména přes `nazevTypu`/`nazevStrany`, které u neznámé hodnoty
vrátí syrové jméno. **Změna kontraktu je dvoukroková**, takže mezi
nasazením API a webu chodí jména, která klient nezná — prázdné místo
v tabulce vypadá jako porucha, syrové jméno je ošklivé, ale pravdivé.

**Rozhodnuté, ještě nepostavené:**

| Typ prvku | Co nese | Pozn. |
|---|---|---|
| **Start** | levobok, pravobok, **směr** (světová strana) | může být pevná linie, **nebo otevírající se brána** za jedoucí startovací lodí po linii startu |
| **Cíl** | levá, pravá | |
| **Otočná bóje** | strana (levobok/pravobok) | barvu nese bóje, ne prvek |
| **Průjezdní bóje** | strana | **nemusí to být jen plavební dráha** — i bóje, kterou jsme postavili |
| **Brána** | | zůstává, Filip: *„ta je dobrá a může být i otočná"* |
| **Otočná zóna / linie** | dva objekty | spojnice; **i dráty vysokého napětí nad vodou** |
| **Odskok** | strana | zůstává — viz níž |

**Odskok zůstává, a obrazovka ho musí vysvětlit.** Nejdřív jsem ho chtěl
zrušit s tím, že ho Filip nezná, takže se nejezdí. Filip to zarazil:
*„odskok nevyhazuj, protože ho neznám — když je standardem, tak ho tam
nechej."* Má pravdu a je to pravidlo i do budoucna: **neznalost jednoho
pořadatele není důkaz, že se věc nepoužívá.** Odskok je malá bójka kousek
za návětrnou značkou; obeplouvá se hned po ní a je tam proto, aby se u ní
lodě netlačily při ostrém obratu. Když tomu jméno nic neříká, patří
vysvětlení do nápovědy u pole, ne do zahození typu.

**Strana závisí na směru průjezdu**, ne na bóji: *„může být např. pravobok
po proudu a levobok proti, nebo ve směru jiném"*. Model to umí bez nového
pole — táž bóje je ve dvou prvcích s různým pořadím a různou stranou, a to
`Poradi` schválně připouští.

**Konce nemusí být bóje, a to oba.** Start, cíl i otočná zóna se běžně
vytyčí proti **molu, objektu na břehu nebo plavidlu komise**. Dnes to umí
jen druhý konec; musí to umět i první.

##### Barva a tvar bóje (Filip, 9. 10. 2026)

**Patří to na bóji, ne na prvek** (Filipova volba): barva je vlastnost toho
kusu plastu ve vodě, ne rozhodnutí o trati — a pak se ukáže všude,
v seznamu bójí, v prvku i na mapce.

**Dvě pole, ne jeden výčet znaků.** Nejdřív jsem z vyhlášky chtěl udělat
čtyři hotové druhy (červená válcová, zelená kuželová, žlutá vyhrazená,
závodní). Filip doplnil paletu: *„asi přidáme ještě modrou, zelenou, bílou,
červenou, žlutou a oranžovou barvu."* Tím to padá — bóje, které stavíme my,
mají barvu, jakou zrovna máme, a výčet hotových znaků by je neuměl zapsat.

| Pole | Hodnoty |
|---|---|
| **Barva** | modrá, zelená, bílá, červená, žlutá, oranžová (+ neuvedeno) |
| **Tvar** | válcová, kuželová, kulová, sférický vršek, plovatka, jiný (+ neuvedeno) |

**Postavené v API 10. 10. 2026.** `Boje.Barva` a `Boje.Tvar`, obojí
nepovinné. **Přenastavená bóje si je přebírá** po té staré, když je
pípnutí neuvede — je to tentýž kus plastu, jen jinde. Jméno se takhle
nepřebírá, protože to API chce vždycky. Barva i tvar jdou **ven i
veřejně**: na rozdíl od jména stavitele a přesnosti měření to není údaj
o tom, kdo a jak měřil, ale o bóji, a mapka ji podle nich umí nakreslit
tak, jak vypadá.

**Znaky z vyhlášky jsou pak kombinace**, ne zvláštní kategorie — a mapka je
podle nich umí pojmenovat:

| Barva + tvar | Co to je podle vyhlášky |
|---|---|
| červená + válcová | **pravá** strana plavební dráhy; vrcholový znak červený válec |
| zelená + kuželová | **levá** strana plavební dráhy; vrcholový znak zelený kužel vrcholem vzhůru |
| žlutá + jiný než znaky vodní cesty | zakázaná nebo vyhrazená vodní plocha; vrcholový znak žluté „X" |
| žlutá + sférický vršek | sportovní bóje, kterou stavíme my |

**Pozor na záměnu, kterou jsem udělal:** červená je **pravá** strana
plavební dráhy, ne levá. Zelená je levá. Kdyby to mapka kreslila obráceně,
posílala by lodě na špatnou stranu dráhy.

**Na obrazovkách od 10. 10. 2026.** Barva a tvar se vybírají při pípnutí
(u přenastavení prázdné znamená „převezme se po staré bóji"), ukazují se
v seznamu bójí a kreslí je mapka i veřejná stránka — všechno z jednoho
místa, `web/app/znak-boje.tsx`. Formulář u kombinace rovnou napíše, co
znamená podle vyhlášky, takže si pořadatel ověří, že vybral správně.

**Mapka konečně kreslí šipku směru startu.** Dosud ji nekreslila schválně,
protože směr v datech nebyl a vymyslet si ho by byla lež; od `Smer`
na prvku ho má.

Ve správě si barvu dohledá stránka ze svého seznamu bójí — `KonecBojeDto`
ji nenese a kvůli jednomu poli by se měnil kontrakt a čekalo na další
nasazení. Veřejné DTO ji má, protože tam žádný seznam bójí k ruce není.

Barva se kreslí vždycky, tvar jen když je vyplněný — červený válec a zelený
kužel pozná každý, kdo na Vltavě jezdí, i bez legendy. **Tvar je proto
nepovinný:** na vodě se pípá jednou rukou a barva sama nese nejvíc.

##### Co to nepřinese

**Automatické pořadí v cíli.** K tomu je kromě čáry potřeba ještě kolo,
čas a rozhodnutí o hendikepu — a před tím varovaly obě oponentury.

Je to **změna kontraktu**, takže dvoukroková: nejdřív API a nasazení, pak
přegenerovat klienta a teprve pak web.

#### Trať je veřejná, jakmile ji rozhodčí přijme (Filip, 9. 10. 2026)

*„Bóje, mapka, GPX — to bych, když už to bude schválené a před startem,
zveřejnil taky."*

**Zveřejnění není samostatný knoflík, je to důsledek akceptace.** Dnes leží
celá trať pod `/sprava/` a veřejná cesta k bójím neexistuje, protože *kdy se
trať smí ukázat divákům, patří rozhodčímu* (viz *Kdo trasy vidí*). Jakmile
bude existovat stav „rozhodčí trať přijal", je tím ta otázka zodpovězená
a trať se zveřejní sama.

**Komu to slouží.** Nejvíc závodníkovi: GPX si před startem natáhne do
chartplotteru. Pak divákovi a médiím. A protože to dostanou všichni
najednou, není to výhoda pro nikoho — dnešní stav, kdy trať vidí jen
pořadatel a rozhodčí, je k závodníkům přísnější, ne spravedlivější.

**Záložky mezi veřejnými tratěmi** (Filip, 20. 10. 2026): *„tady se
zobrazuje pouze jedna trať, i když je veřejná trať i ke druhé rozjížďce.
Tam bych dal tab, aby se dalo přepínat mezi veřejnými tratěmi."* Stránka
vydávala jen trať rozjížďky na řadě (`NaRadeAsync`) a o ostatních divák
neměl jak zjistit, že vůbec jsou — přitom u vícerozjížďkové regaty je
plují tytéž lodě a chtějí si je porovnat předem.

Hotové 20. 10. 2026. `VerejnaTratDto` nese `rozjizdky` — čísla rozjížděk
s přijatou tratí — a endpoint bere `?rozjizdka=N`. Tři věci, které u toho
byly rozhodnuté:

- **Neznámé číslo vrací 404, ne náhradu.** Vydat místo vybrané trati jinou
  by diváka tiše poslalo na špatnou vodu.
- **Stránka přesto zůstane průchodná.** Když vybraná rozjížďka trať nemá,
  web si dotáhne výčet druhým voláním a záložky nechá stát; bez toho byla
  adresa s překlepem slepá ulička a hláška *„trať zatím není vyvěšená"*
  lhala u regaty, která jich má dvě.
- **Přestavba zamlčí jen trať na řadě.** Kdo si vybral konkrétní
  rozjížďku, dostane její trať — ta se nepřestavuje a ve vodě stojí.

A poznámka k mocku: dvě přijaté tratě má od 20. 10. 2026 i
`tools/fake-api.py`. Do té doby měl jedinou, a tu rozestavěnou, takže
veřejná stránka trati lokálně vracela 404 — tenhle stav se nedal
vyzkoušet vůbec.

**Dvě pasti, obě o tom, že obrazovka nesmí lhát:**

1. **Odemčení kvůli přestavbě.** Veřejná stránka v tu chvíli nesmí dál
   ukazovat starou trať jako platnou — někdo už má GPX v plotteru a popluje
   k bóji, která se mezitím posunula. Odemčená trať proto veřejně znamená
   **„trať se přestavuje, počkej"**: ne tiché zmizení (vypadá to jako chyba)
   a rozhodně ne starý obrázek.
2. **Která trať.** U vícerozjížďkového závodu může mít každá rozjížďka
   jinou, a dnes bóje visí na regatě, ne na rozjížďce. Dokud je trať jedna,
   je zveřejnění triviální; jakmile budou dvě, musí veřejná stránka říct,
   ke které rozjížďce patří — jinak si lidi stáhnou GPX od té včerejší.

**Pořadí prací z toho plyne samo: stavy trati jsou první.** Bez akceptace
není co zveřejnit; publikovat něco, co nikdo nepotvrdil, by bylo horší než
nepublikovat nic.

**Hotové 9. 10. 2026.** `GET /serie/{serie}/zavody/{zavod}/trat` leží mimo
`/sprava/`, takže ho nekryje práh přihlášení a rozhodnutí drží endpoint sám:
nepřijatou trať nevydá vůbec, u přestavby vrátí jen příznak a bóje zamlčí.
Veřejná bóje nese **jen jméno, pořadí a polohu** — jméno stavitele, přesnost
měření ani fotky ven nejdou, protože to jsou údaje o tom, kdo a jak měřil.

**Od 9. 10. 2026 vydává veřejná cesta trať jako řadu prvků**, ne jen bóje.
Napsala se dřív, než prvky existovaly, a kdyby u toho zůstalo, web by si
z dvojice bójí složil nohu trati — ta chyba, kvůli které prvky vznikly.
Bóje v odpovědi zůstávají vedle prvků: starší klient o prvcích neví a bez
nich by mu trať zmizela úplně. Poznámka „jak to jet" jde ven taky, je psaná
pro závodníky.

Bóje se berou **k okamžiku přijetí**, ne „jak stojí teď". U přijaté trati to
vyjde nastejno (do zamčené se nedá pípnout), ale podle času je to správně
i pro historické tratě a nic to nestojí: záznam o bóji se nepřepisuje a časy
nese.

**Na skrytých výsledcích ročníku to nezávisí.** Trať je informace o tom, kudy
se pluje, ne výsledek — ročník, který výsledky regat nevydává, trať vydat
může a má.

##### Stránka trati na webu (9. 10. 2026)

`/serie/{serie}/zavody/{zavod}/trat` — **vlastní adresa, ne odstavec na
stránce regaty**. Je to to, co si závodník otevře před startem a pošle dál,
a hlavně se **čte bez cache**: ostatní veřejná čtení se mění po závodě,
trať při přestavbě, tedy za provozu. Mikrocache před webem ji stejně podrží
deset vteřin pro všechny naráz, takže se API neuvaří.

Stránka má tři stavy a žádný z nich není prázdno: nepřijatá trať říká
„zatím není vyvěšená", přestavba říká **„počkej"** a přijatá ukazuje mapku,
soupis prvků a poznámky „jak to jet". Odkaz ze stránky regaty je **jen
tehdy, když je co ukázat**, a při přestavbě hlásí přestavbu už tam —
rozcestník nemá tajit, že se trať zrovna mění.

**Bóje, která stojí na vodě a není v žádném prvku**, se na obou stranách
pojmenuje: veřejně větou „na vodě stojí i …, není součástí trati" (závodník
ji uvidí a bez toho by hádal, jestli ji má obeplout) a ve správě
upozorněním „udělej z ní prvek, nebo ji seber". Chyba to není — zbylá bóje
po přestavbě je legitimní — jen se o ní venku jinak neví.

**Tvar prvku kreslí jedno místo** (`web/app/ikona-prvku.tsx`) pro správu
i pro web, a **prvky se stejným uzlem mají jeden popisek**: start a cíl
bývají tytéž dvě bóje a dřív se jejich popisky na mapě kreslily přes sebe.
Spojený popisek „1. start · 5. cíl" je zároveň pravda o vodě — stojí tam
jedna čára, ne dvě.

##### `OchranaCteniTests` ten slib nesplňoval

Test měl u `VedomeVerejne` napsáno, že *„až přibude veřejná mapa a živé
polohy, patří rozhodnutí sem"*. **Nešlo to.** Seznam se porovnával jen
s endpointy pod chráněnými předponami, takže zápis o veřejné cestě shodil
závěrečné tvrzení jako „mrtvou výjimku" — tedy přesně ten zápis, ke kterému
komentář vyzýval.

Opraveno 9. 10. 2026: k existujícím cestám se nově počítají **všechny** GET
endpointy, zatímco odmítnutí se dál vymáhá jen pod `/sprava/` a `/ja/`. Pro
cestu mimo správu je tím záznam tím, čím má být — **zapsaným rozhodnutím
s důvodem**, ne povolením. První takový zápis je právě veřejná trať.

#### Stavy trati (Filip, 9. 10. 2026)

**Postavené 9. 10. 2026** — entita `Trat`, stavy, pravidla a endpointy pod
`/sprava/serie/{serie}/zastavky/{zavod}/trat`, veřejná cesta
`GET /serie/{serie}/zavody/{zavod}/trat` i **obrazovka ve správě**: panel
stavu stojí nad pípnutím, protože rozhoduje, jestli se vůbec smí pípat,
a u zamčené trati se formulář pípnutí neukazuje vůbec. Dozvědět se o zámku
až z chyby API je na vodě o dvě klepnutí navíc.

| Stav | Co znamená | Kdo do něj pustí |
|---|---|---|
| `Rozestaveno` | staví se, veřejně nic | vzniká prvním pípnutím |
| `Hotovo` | stavitelé hlásí, že trať stojí | organizátor regaty i rozhodčí |
| `Prijato` | **zamčeno a veřejné** | jen rozhodčí |
| `Prestavba` | veřejně „trať se přestavuje, počkej" | organizátor regaty i rozhodčí |

**Zámek něco znamená.** Do přijaté trati nejde pípnout ani sebrat bóji
(`TratSprava.ProcNejdeStavetAsync` volá `BojeSprava` u pípnutí i sebrání).
Bez toho by „zamčeno" byl jen nápis a veřejně vydaná trať by se dala tiše
změnit pod lodí, která podle ní pluje.

**Stavba začíná první bójí**, ne zvláštním knoflíkem, který by nikdo nestiskl.
Regata bez bóje trať nemá a `GET` vrací 404.

**Odemknout smí pořadatel i rozhodčí** (Filip): trať přestavuje pořadatel a na
vodě nemá jak shánět rozhodčího. Bezpečné je to proto, že odemčení **je
vidět** — veřejně okamžitě znamená „počkej". Zpátky k přijetí vede jen přes
rozhodčího.

**Přestavba přijaté trati je výjimka, ne režim** (Filip: *„systémově to nechci,
ale může se to stát"*) — vítr odfoukne bójku nebo ji někdo ukradne, a to se
stane i v průběhu rozjížďky. Proto:

- Podle **odjeté** trati se už jelo, takže se nepřepisuje: vznikne nová
  s `NahrazujeId` na starou a stará zůstane přijatá navždy. Historie je řetěz,
  stejně jako u bóje.
- **„Odjelo se podle ní" se nikam neukládá** — pozná se tak, že po přijetí
  odstartovala rozjížďka (`StartV`). Je to dopočet z toho, co v datech už je,
  takže start rozjížďky o trati nemusí vědět.
- Odemčení **neodjeté** trati žádnou historii nevyrábí, jen ji odemkne a smaže
  přijetí, aby `PrijatoV` neukazovalo na stav, který neplatí.

**Členství bójí v trati se zatím neukládá.** Dokud se trať nevybírá
a neklonuje, je to „co zrovna stojí u téhle regaty", a to už vrací
`BojeEndpoints`. Výslovné členství přijde s výběrem a klonováním (níž)
a nahradí ho pak prvky trati.

**Zkrácení trati není přestavba.** Když rozhodčí zkrátí trať, přijatá trať se
nemění — mění se to, kde se dojelo. Nic se tedy neodemyká a veřejně se nehlásí
„přestavuje se, počkej" uprostřed závodu. Zapíše se to na rozjížďku, až budou
prvky (*zkráceno u prvku X v čase T*).

##### Výběr a klonování trati (Filip, 9. 10. 2026)

Filip: *„Jakmile založím novou rozjížďku, můžu si vybrat již postavenou trať
a ta se mi naklonuje z té, co se odjela."*

**Klon nesmí znamenat nová pípnutí.** Vyrobila by se tím měření, která se
nestala, s falešným časem a přesností — přesně to, co zakazuje oddíl *Trať
není seznam bójí, ale řada prvků*. Klon kopíruje **definici trati**
a ukazuje na tytéž záznamy bójí, které pořád stojí ve vodě.

**Členství se ukládat nemusí — ukládá ho prvek.** Dřív tu stálo, že ho bude
potřeba vymyslet zvlášť; to bylo napsané, než prvky existovaly. Prvek patří
trati a ukazuje na konkrétní záznamy bójí, takže klon je kopie prvků na
tytéž bóje a nic dalšího k tomu není třeba.

**Trať při založení rozjížďky povinná není.** Filip: *„Většinou se nejdřív
staví trať a pak se na ni založí rozjížďka. Ale u některých závodů, jako
maraton nebo dálková plavba, je jasná první rozjížďka a teprve pak se staví
trať."* Obě pořadí tedy musí jít a **rozjížďka bez trati je legitimní stav**,
ne rozdělaná práce.

**Klon začíná v `Hotovo` a stav jde vybrat.** Filip: *„Asi bych to nechal ve
stavu hotovo, nebo umožnil u klonu zaškrtnout, v jakém stavu má trať být,
a pak to akceptovat při další rozjížďce."* Výchozí je `Hotovo`, protože klon
je tvrzení stavitele („stojí to, co minule"), ne rozhodnutí rozhodčího.
**`Prijato` smí při klonování zvolit jen rozhodčí** — jinak by se zámek dal
obejít knoflíkem na stavitelské obrazovce.

**Přiřadit, nebo naklonovat, jsou dvě různé věci:**

| Zdrojová trať | Co se stane | Proč |
|---|---|---|
| ještě nepatří žádné rozjížďce | **přiřadí se** | obvyklý postup „postav, pak založ rozjížďku"; vyrábět kopii hned po přijetí by znamenalo přijímat dvakrát totéž |
| už patří rozjížďce | **naklonuje se** | podle ní se jelo nebo pojede; odebrat ji té rozjížďce by přepsalo historii |

**Obrazovka od 10. 10. 2026** je na stránce bójí pod stavem trati: seznam
tratí regaty se stavem, rozjížďkou, počtem prvků a tím, jestli se podle ní
jelo. U volné trati nabídne **přiřazení**, u obsazené **klonování** —
podle `jdePriradit` ze serveru, ne podle odhadu obrazovky.

**Číslo rozjížďky se nepíše — vybírá se ze zaškrtávátek** (Filip,
11. 10. 2026: *„tratě regaty s nějakým číslem je taky věc, co to
znepřehledňuje"*, a 12. 10. 2026: *„rozjížďce se musí nabídnout výběr
tratí k přiřazení a trati se musí nabídnout výběr z rozjížděk"*). Do té
doby tu stálo, že ho pořadatel napíše ručně; na nasazené obrazovce se
ukázalo, že políčko na číslo je uprostřed seznamu tratí šum.

**Vypsat rozjížďky smí jedině server.** Obrazovka vidí tratě, ne
rozjížďky, takže by neuměla rozlišit „rozjížďka 3 ještě není založená" od
„rozjížďka 3 je volná" — a nabídla by knoflík, který hned selže na
*„taková rozjížďka u téhle regaty není"*. Nabídku proto vydává
`GET …/trat/rozjizdky` jako `RozjizdkaNaVyberDto`: číslo, trať která jí
patří, a jestli se podle ní už jelo.

##### Klon je kopie, ne vazba (Filip, 12. 10. 2026)

Filip: *„rozjížďka má jednu trať, trať může mít z pohledu uživatele více
rozjížděk, ale v datech bych to vedl jako klony, protože může dojít
k rychlému posunu a změně trati a data na to musí být připravena tak, že
se nic nestane, jen najednou ty rozjížďky budou mít odlišné trati."*
A dál: *„datově by klon měl být jen kopie a jinak by měl prostě
samostatnou instanci. Není to vazba. Jen to usnadňuje editaci, že se
nemusí kreslit znovu."*

Scénář, který to vynutil, je jeho vlastní: postaví se trať, jede se na ní
první a druhá rozjížďka, pak se přestaví a jede třetí a čtvrtá. **Po
odstartování čtvrté přestane foukat a rozhodčí přesune cíl.** Upraví se
trať u čtvrté rozjížďky — i když byla klonovaná z té pro třetí, a ta se
tím měnit nesmí.

**Model se tedy nemění: trať patří rozjížďce, jedna ku jedné.** Sdružení
„tyhle rozjížďky jedou totéž" je **pohled, ne data**.

**Ten pohled se počítá z obsahu, ne z původu.** Kdyby obrazovka skládala
skupiny podle toho, odkud klon vznikl, tvrdila by po přesunu cíle dál, že
se ve třetí a čtvrté jede stejně. Proto `TratNaVyberDto.Otisk`: složený
řetězec ze všeho, co je na trati předpisem — pořadí, typ, obě značky,
strana, směr, druh startu a poznámka „jak to jet". Shodný otisk znamená
jeden řádek s více zaškrtnutými rozjížďkami; první úprava jedné instance
skupinu rozpadne sama a v datech k tomu není potřeba nic. Trať bez prvků
otisk nemá (`null`) — prázdno není předpis.

Otisk je schválně **čitelný řetězec, ne hash**: porovnává se jen sám se
sebou, je kratší než trať a při ladění je na něm vidět, čím se dvě tratě
liší.

**Odškrtnutí u rozjížďky smaže instanci jen tehdy, když stejná zbyde
jinde** (Filip, 12. 10. 2026: *„pokud není jediná taková, protože to by
se pak nedala upravovat a změnit"*). Poslední trať toho předpisu se od
rozjížďky jen odváže a zůstane v seznamu „na stole". Jinak by odškrtnutí
zahodilo práci, kterou nikdo zahodit nechtěl. Rozhoduje o tom server:
shodu otisků ověří jedině ten, kdo vidí prvky všech tratí naráz.
Zahození nadobro je zvláštní knoflík v listu tratí a tak se i jmenuje.

**Odjetá trať se nezamyká, jen se na ni ptá** (Filip, 12. 10. 2026:
*„odjetou bych jen pojistil proti úpravám nějakým alertem… ale pokud se
v tom někdo chce hrabat i po dojetí, tak bych to asi neblokoval; jen to
celé pak vrátí workflow schvalování výsledků"*). Server ji napoprvé
odmítne s 409 a `potvrdit: true`; s `?potvrzeno=true` ji pustí. Zámek by
nutil obcházet cestou, kterou nikdo nevidí, kdežto otázka nechá
rozhodnutí na tom, kdo ví, co dělá.

**Na odjetou trať se ptáme dřív, než zamykáme přijetí** — a není to
pořádkumilovnost. Odjetá je trať jedině tehdy, když má `PrijatoV`
a nějaká rozjížďka podle ní startovala, takže **každá odjetá trať je
zároveň přijatá**. V opačném pořadí by zámek přijetí zaskočil vždycky
první a potvrzení by nešlo použít nikdy: mrtvý kód, který vypadá jako
hotová funkce. Napsané to tak bylo a chytily to až integrační testy,
které lokálně neběží.

**Přijatá, ale ještě neodjetá trať zamčená zůstává** — to není historie,
ale zámek rozhodčího. Cesta ven je **přestavba**, ne vrácení: vrácení
umí jen trať, která teprve čeká na přijetí (`ProcNejdeVratit`).

**Umístění potvrzené 10. 10. 2026, zatím beze změny.** Filip to popisoval
od okamžiku zakládání rozjížďky, tedy z obrazovky výsledků; obrazovka
vznikla u bójí, kde trať žije a kde pořadatel stojí, když ji staví.
Filip: *„To je asi ok. Čas ukáže, kdyžtak to změníme, ale teď ne."*

**Ukazatel ve výsledcích se ale dělá** (Filip tamtéž: *„to je dobré,
ukazatel udělej"*). U rozjížďky bude stát, jestli trať má, a odkaz sem.
**Nic nenastavuje, jen to říká** — jinak by vznikly dvě místa, kde se dá
trať přiřadit, a ta se dřív nebo později rozejdou.

Důvod je provozní: obrazovka výsledků je tam, kde se rozjížďka zakládá,
a bez téhle věty nic nepřipomene, že třetí rozjížďka ještě trať nemá.
Zjistilo by se to až tím, že se tam člověk podívá — nebo u vody.

**Kterou trať vidí veřejnost, se tím mění.** Dokud byla trať jedna, stačilo
„nejnovější, pokud je přijatá". S tratěmi po rozjížďkách by čerstvý klon ve
stavu `Hotovo` veřejně shodil trať, podle které se zrovna pluje. Veřejně se
proto vydává **nejnovější přijatá** trať — a když se nejnovější zrovna
přestavuje, má přednost „počkej", protože to je ta, která se mění ve vodě.

Na pípnutí a zámek to nesahá: `AktualniAsync` je dál „nejnovější trať
regaty", tedy ta, na které se pracuje. Mezi rozjížďkami je to nově klon
v `Hotovo`, takže se smí pípat — a to je správně, bóje se mezi rozjížďkami
běžně posouvají.

##### Odložené: sebraný dojezd a hendikep

Filip, 9. 10. 2026: *„Pokud by se jelo na hendikep, jak bychom řešili zkrácení
trati při nepříznivém větru — rozhodčí jede proti lodím a pípá je do cíle?"*

**Řádné zkrácení u bóje hendikepu nevadí:** všichni dojedou přes tutéž čáru,
takže přepočet zůstává „čas × koeficient" a na délce trati nezáleží.
**Sebraný dojezd ano** — každá loď urazila jinou vzdálenost za jiný čas, takže
poměr nemá co porovnávat. Hendikep by se musel počítat z rychlosti po trati,
a k tomu je potřeba vědět, kolik která loď ujela.

Tři cesty, žádná zatím nezvolená:

1. **Pravidlo místo dat, zadarmo:** směrnice řekne, že sebraná rozjížďka se
   boduje pořadím bez přepočtu. Platí hned a protest má podle čeho rozhodnout.
2. **Zapisovat polohu dojezdu**, aby se to dalo spočítat později. Dnes se
   u dojezdu ukládá jen čas. Chtělo by to polohu a přesnost z telefonu
   rozhodčího (který jede proti poli, takže je to poloha jeho — na desítky
   metrů, a koeficient je mnohem hrubší) a příznak na rozjížďce, že skončila
   sebráním.
3. **Trasy z trackeru**, které jediné dají skutečně uplutou dráhu.

I s polohami zbývá rozhodnout, co je „ujetá vzdálenost": po trati k tomu bodu
(spočitatelné hned, ale zvýhodní toho, kdo jel špatně), nebo skutečně uplutá
(jen z tras). **Kdo nezapíše polohu, zavře si obě dveře** — proto je bod 2
levná pojistka, i když se nikdy nepoužije.

**Odloženo (Filip, 10. 10. 2026):** *„Nechej na jindy, musíme to vymyslet
pořádně."* Není to zapomenuté ani zamítnuté — je to rozhodnutí o pravidlech
závodu, ne o kódu, a udělat ho mezi dvěma commity by znamenalo zvolit
nejlevnější cestu a tvářit se, že je to návrh.

**Co z toho plyne pro mezidobí:** nic se nestaví a **nic se ani nerozbíjí**.
Bod 2 (polohu dojezdu zapisovat) zůstává levnou pojistkou, kterou lze přidat
kdykoliv; dokud se nezvolí cesta, nemá smysl ho dělat na slepo. Kdyby se
hendikepová regata se sebraným dojezdem objevila dřív, než se rozhodne, platí
cesta 1 jako nouzová — pořadí bez přepočtu a věta ve směrnici.

#### Stavitel trati v appce (návrh, 13. 11. 2026)

Filip: *„pojďme tedy využít zkušenosti z webu a pojďme postavit Stavitel
trati v appce."*

**Jedna věta, ze které plyne zbytek:** appka nepřidá nad prohlížeč
obrazovky, přidá **offline**. Pípání v prohlížeči na telefonu dnes jede —
`stavba.tsx` bere polohu přes `navigator.geolocation` (řádek 701) a fotku
přes výběr souboru. Přenést tutéž obrazovku do React Native bez fronty by
vyrobilo druhou implementaci téhož, jen hůř udržovanou; je to tatáž věta,
která v plánu stojí od 11. 10. 2026 v oddílu *Co je v appce důležité*.

**A jedna překážka, kterou to celé drží.** Prvek se dnes skládá ze
**serverových id**: `PrvekVstup.BojeAId` (`PrvkySprava.cs:38`) je číslo,
které vrátí až zápis bóje. Web proto volá třikrát za sebou — pípnutí
(`stavba.tsx:211`), druhé pípnutí, pak složení prvku (`:292`) — a každé
další volání potřebuje odpověď toho předchozího. **Taková sekvence se do
fronty uložit nedá.** Příklad už v repozitáři je a je popsaný stejnými
slovy: `ohlasRozjizdku` (`app/src/lib/api.ts:777`) — *„Číslo určuje server,
ne appka, a proto tohle jediné z úkonů startu nejde podržet ve frontě."*

Návrh je tedy z větší části o tomhle, ne o obrazovce.

##### 1. Co se přenese: `stavba-prvku.ts` jako kopie, ne jako balíček

**Doporučení: jeden zdroj a rozkopírování skriptem, ne `npm workspaces`.**

Plán to od 10. 10. 2026 popisuje jako *„přestěhuje se do balíčku sdíleného
oběma klienty, jako dnes `schema.d.ts`"*. Jenže `schema.d.ts` **žádný
sdílený balíček není** — `packages/api-client/generuj.sh` píše dvě kopie
a v komentáři u toho stojí proč: *„workspace se symlinky by musel obsloužit
Next i Metro a zatím by to byla složitost navíc."* Ten důvod platí beze
změny a dnes je dokonce silnější: `app/` má **vlastní `package-lock.json`**,
v kořeni repozitáře žádný `package.json` není a úloha `appka` v CI dělá
`npm ci` a `npx tsc --noEmit` s `working-directory: app`
(`build-deploy.yml:260`). Workspace by znamenal přepsat instalaci, cache
balíčků i `watchFolders` Metra — kvůli jednomu souboru o 479 řádcích.

**Co se udělá konkrétně:**

| Krok | Co to je |
|---|---|
| zdroj | `packages/stavba/stavba-prvku.ts` |
| rozkopírování | krok v `packages/api-client/generuj.sh`, nebo vlastní `rozkopiruj.sh` |
| cíle | `web/lib/stavba-prvku.ts`, `app/src/lib/stavba-prvku.ts` |
| kontrola | krok v CI: pustit skript a `git diff --exit-code` |

**Soubor se přitom mění na třech místech a pak je v obou stromech
bajt po bajtu stejný:**

1. Typy se berou ze `./schema` místo z `@/lib/boje` a `@/lib/trat`. Jsou to
   pouhé aliasy nad vygenerovaným schématem (`web/lib/trat.ts:158`,
   `web/lib/boje.ts:29`) a **`schema.d.ts` leží v obou klientech jako
   sourozenec** — `web/lib/` i `app/src/lib/`. Relativní cesta tedy vyjde
   stejně v Next i v Metru.
2. `vzdalenostM` jde dovnitř, nebo vedle jako druhý kopírovaný soubor.
   `web/lib/geo.ts` má 22 řádků a žádné závislosti; jeho vlastní komentář
   říká, že existuje právě proto, aby šel spustit v holém Node.
3. `dvaBody` je dvouřádková funkce (`web/lib/trat.ts:193`) a patří k typům
   prvku, ne k webu.

**Relativní import není detail.** Zavaděč testů appky
(`app/testy/hook.mjs`) domýšlí `.ts` jen u importů začínajících tečkou
a alias `@/` neřeší vůbec — sdílený soubor adresovaný přes `@/` by v CI
appky neprošel.

**Co se nepřenáší:** všechno, co kreslí. `ikona-prvku.tsx`,
`nahled-prvku.tsx` a `znak-boje.tsx` jsou SVG v DOM a v React Native se
nepoužijí. Cartoon náhled prvku se v appce musí nakreslit znovu
(`react-native-svg`, nebo `View` s okraji); **rozhodování o tom, co se
kreslí, zůstává v `Stopa` ve sdíleném modulu** — překreslí se obrázek, ne
pravidlo.

**Co to udělá s buildem:** nic. Ani jeden klient nedostane novou závislost
a otisk nativní části appky se nehne, takže `runtimeVersion` zůstává
a vydané APK se dál aktualizuje samo.

**Postavené 16. 11. 2026.** Zdroj je `packages/stavba/`
(`stavba-prvku.ts` a `geo.ts`), rozkopírovává `rozkopiruj.sh` do
`web/lib/` a `app/src/lib/`, kontrolu dělá krok *Sedí kopie sdílených
pravidel?* v úloze `appka`. Čtyři věci, které u toho padly jinak, než
jak to stálo výš:

- **`geo.ts` se kopíruje taky, místo aby se vzdálenost vtáhla dovnitř.**
  Důvod je `web/lib/rezie-tabule.ts`, který ji importuje jako `./geo.ts`
  a běží v holém Node (`web/testy/rezie.test.ts`). Kdyby `vzdalenostM`
  seděla ve `stavba-prvku.ts`, přitáhl by si ten test celý modul —
  přesně to, před čím varuje komentář v `geo.ts` od začátku.
- **Hlavičku „needituj" přidává až skript**, ne zdroj. Ve zdroji by to
  byla věta, která posílá sama k sobě.
- **Seznam souborů se bere z adresáře.** Vypsaný v ruce by znamenal, že
  nové pravidlo ve zdroji se tiše nerozkopíruje; takhle o něm kontrola ví.
  Co to naopak nepozná, je **smazání** ze zdroje — kopie po něm v obou
  klientech zůstanou viset. Je to napsané ve skriptu, ne spolehnuto.
- **`dvaBody` vyváží `lib/trat` dál.** Pět webových obrazovek ho tam
  čeká a měnit jim import kvůli stěhování by byla změna za změnu.

**Kontrola je vyzkoušená porouchaná, ne jen zelená.** Tři sabotáže, každá
zvlášť: ruční zásah do kopie v appce, změna jen ve zdroji (kopie zastará)
a nový soubor ve zdroji, který se nerozkopíroval. Všechny tři skončily
návratovým kódem 1 a pojmenovaly soubor.

##### 2. Co musí být na telefonu jinak

**Poloha se bere při každém doteku, a to je past, ne odrážka.**
`Location.getCurrentPositionAsync` odpoví podle toho, jestli má GPS družice
— v appce se to už měří a doba odpovědi je sama o sobě údaj (`propichni()`
v `app/src/lib/tracker/uloha.ts:228`, komentář: *„když GPS odpoví za dvě
sekundy, má družice; když za třicet, hledá je"*). Jenže systém umí vrátit
i **uloženou polohu z minulé chvíle**, a protože se mezi dvěma body
popojede, položila by druhou značku tam, kde stála první. Nic na obrazovce
by o tom neřeklo.

**Doporučení:** po dobu, co je obrazovka průvodce otevřená, držet odběr
(`watchPositionAsync`, `Accuracy.High`) a při doteku vzít poslední fix
**s kontrolou jeho `timestamp`**. Starší než pár vteřin se nebere —
obrazovka řekne „čekám na polohu" a zapíše následující. Odběr zároveň řeší
to, co obrazovka stejně potřebuje: ukazovat přesnost **před** dotekem, ne
po něm.

**Přesnost.** Server odmítne nad 100 m (`Pipnuti.NejhorsiPresnostM`,
`Boje.cs:368`) a to pravidlo zůstává. Na telefonu k němu přibývá rozdíl,
který web nemá: **stavitel nemůže zkusit znovu od stolu.** Obrazovka proto
přesnost ukazuje velkým číslem a barvou, ale pod sto metry **nic
neblokuje** — bóje se čtyřicetimetrovou přesností je pořád k něčemu, kdežto
zamčené tlačítko by znamenalo odjet bez záznamu. Je to tatáž lekce jako
*Zamčená tlačítka vypadají jako chybějící funkce* z 11. 10. 2026.

**Rukavice, mokré prsty, ostré slunce, jedna ruka.** Z toho plynou čtyři
věci, všechny už jednou rozhodnuté na webu a tady jen zpřísněné:

- **Jedno velké tlačítko dole**, na dosah palce. Pípnutí je jediná akce,
  která se na vodě dělá často.
- **Žádná gesta.** Na webu už platí, že se přibližuje tlačítky, protože
  *„dvěma prsty v rukavicích nikdo nic nezvětší"*. V appce to platí na celou
  obrazovku: žádné tažení, žádné přejetí, žádné dlouhé podržení.
- **Kontrast.** Appka na to má `lib/kontrast.ts` a vlastní test
  (`app/testy/kontrast.test.ts`); na slunci je to rozdíl mezi čitelným
  a nečitelným.
- **Krok průvodce je celá obrazovka**, ne sekce na dlouhé stránce. Typ →
  předpis → pípat je pořadí z `TYPY` a `VOLBY`; sdílený modul ho určuje
  a appka ho jen vykreslí po jednom.

**Výběr bodu z mapy se nepřenáší.** Na webu vznikl výslovně pro někoho
**u počítače** — *„ten, kdo staví bóje, nebude zdatný je pípnout
z telefonu"*. Na vodě telefon měří, takže mapa by byla druhá cesta k témuž
a navíc ta horší. Místo ní řeší appka ten jediný případ, kvůli kterému by
mapa na vodě chyběla: **konec, který není bóje** — start mezi plavidlem
komise a molem. Předvolby `Plavidlo` a `ObjektNaBrehu` ve sdíleném modulu
už existují, takže se k molu dojede a pípne se. Je to to jediné, co
telefon umí líp než stůl.

**Fotky u bóje v první verzi nebudou.** Appka dnes nemá ani výběr obrázku,
ani kameru, ani odeslání `multipart` — v `app/src/` není jediný `FormData`.
Přidat je znamená **novou nativní závislost**, tedy posun `runtimeVersion`,
a ten podle hlídky v CI (`build-deploy.yml:307`) znamená, že se vydané APK
**přestane aktualizovat a nikdo si toho nevšimne**, dokud se nepřeinstaluje
ručně. Na fotku u bóje to není cena, kterou stojí za to zaplatit; fotka je
podle plánu doklad navíc, ne podmínka, a pořadatel má telefon s foťákem
tak jako tak.

##### 3. Zápis a autorizace

**Žádný zvláštní endpoint pro telefon.** Appka volá tytéž cesty jako web:
`POST /sprava/serie/{serie}/zastavky/{zavod}/boje` a
`…/trat/prvky`. Je to tatáž úvaha, podle které appka čte trať veřejnou
cestou (`app/src/app/serie/[slug]/zavody/[zavod]/trat.tsx`): *„zvláštní
endpoint pro telefon by znamenal, že rozhodčí může vidět jinou trať než ta,
podle které se pluje"*. U stavby je to stejné — stavitel nesmí postavit
trať, kterou web neumí přečíst.

**Práva se nikam nepřidávají.** Server už rozhoduje
(`BojeEndpoints.cs:237–240`): organizátor **té regaty**, nebo rozhodčí
ročníku. Appka přitom tytéž dvě role zná — `role.ts:23` má
`VELI = {Rozhodci, Organizator}` a `kdeVeli()` umí najít, kde ten člověk
velí. Obrazovka se tedy ukáže tomu, kdo `veliNekde`, a **rozhoduje dál
server**; appka jen neukazuje tlačítko tomu, komu nepatří — tatáž věta jako
u procedury startu.

**Čím se to liší od webu:** web jde přes serverové akce (`akce.ts`), appka
volá API přímo přes `posliZaSebe` (`app/src/lib/api.ts:129`), které už
Bearer token i rozlišení „odmítnuto serverem" versus „nedoletělo" umí
(`OdmitnutoServerem`, `:110`). Nic nového.

**Appka musí posílat `PostavenaV`.** Pole existuje
(`Boje.cs:343`) a server ho zváží přes `CasKlienta.Kdy`
(`BojeSprava.cs:71`): přijme ho dvě minuty dopředu a dva dny zpět, jinak
platí serverový čas. **Tím je překážka z 8. 10. 2026 vyřešená** — odstavec
výš v tomhle oddílu, který říká, že *„dnešní API tohle neunese"*, platil do
doby, než `CasKlienta` vznikl. Web pole neposílá a nemusí; pro appku je to
celý smysl věci.

##### 4. Offline: nepotřebuje outbox, potřebuje jeden atomický zápis

**Bez fronty je stavitel v appce k ničemu** — a není to o pohodlí. Když
dojde signál uprostřed prvku, zapíše se bóje A a bóje B se ztratí. Na vodě
pak stojí značka, kterou žádný prvek nepoužívá; veřejná trať ji hlásí větou
*„na vodě stojí i …, není součástí trati"* a stavitel je mezitím o kilometr
dál. Web to snese, protože staví od stolu se signálem.

**Řešení není obecný outbox** (ten zůstává „velké, nezačaté"), ale **jeden
nový koncový bod**:

```
POST /sprava/serie/{serie}/zastavky/{zavod}/trat/prvky/postav
```

Vezme prvek **i s jeho jedním nebo dvěma body** — poloha, přesnost, zdroj,
značení, barva, tvar, `PostavenaV` u každého — uloží je **jednou
transakcí** a vrátí `PrvekDto`. Prvek tím přestane být sekvencí tří volání
a stane se **jedním požadavkem, který jde podržet**.

**Postavené 13. 11. 2026.** `PrvkySprava.PostavAsync`, vstupy
`PostavPrvekVstup` a `BodPrvkuVstup`, endpoint v `TratEndpoints`, migrace
`KlicPrvku`. Čtyři věci, které u toho padly:

- **Pravidla se nečtou dvakrát.** Každý bod projde `Pipnuti.ProcNejde`
  jako obyčejné pípnutí — přesnost nad sto metrů, poloha mimo meze,
  barva u plavidla. Prvek sám projde `Prvky.ProcNejdePostavit`, a to je
  tatáž `ProcNejde` se zástupným id druhého konce: ta funkce se u něj ptá
  jen na to, **jestli** nějaký bude, ne které bóji patří.
- **Kolik bodů který typ má, říká server.** `Prvky.KolikBodu` je táž
  odpověď, jakou dává `TYPY` v průvodci. Kdyby se rozešly, appka by
  stavěla prvky, které server odmítne, a poznalo by se to u vody.
- **Pořadí značek se počítá jednou a zvyšuje.** Dotaz na každou zvlášť by
  oběma koncům brány dal totéž číslo — ani jeden z nich v tu chvíli ještě
  není uložený.
- **Zamčená trať nenechá po pokusu ani značky.** Transakce se zahodí
  celá; kdyby se bóje zapsaly a prvek ne, stály by ve vodě záznamy, které
  si nikdo neobjednal.

**Mock a klienti zatím ne.** `tools/fake-api.py` tuhle cestu nemá, protože
ji nikdo nevolá, a `schema.d.ts` se generuje z **běžícího** API — tvary
tedy přibudou do klientů až po nasazení. Je to ta dvoukroková změna
kontraktu, co platí u každé jiné.

**Proč tohle a ne fronta nad dnešním API:** fronta by musela umět
„počkej na id z předchozího volání a dosaď ho do dalšího". To je malý
orchestrátor v telefonu, který se musí chovat správně i po zabití procesu,
a odměnou je přesně ten polovičatý prvek, kterému se chceme vyhnout.
Transakce na serveru je proti tomu pár řádků — `PrvkySprava` už dnes
kontroluje, že obě bóje stojí u téhle regaty (`:234`), a plán to ostatně
**už jednou rozhodl**: *„Prvek a jeho polohy se musí uložit jednou
transakcí a neúplný prvek nesmí projít přijetím trati."*

**K požadavku patří klíč od klienta** (`Guid` vyrobený v telefonu)
a unikátní index nad ním. Bez něj by opakované odeslání po ztracené
odpovědi postavilo prvek dvakrát. Je to tentýž vzor, na kterém stojí
nahrávání trasy: *„nic se nemaže, dokud to server nepotvrdí … protože je
server idempotentní, druhé poslání nic nezdvojí"*
(`app/src/lib/tracker/nahravani.ts`).

**Co z toho appka potřebuje postavit:**

- **Úložiště na disku, ne v paměti.** Appka už SQLite má a má ho
  vyzkoušené na zabití procesu — `expo-sqlite`, WAL, synchronní zápis
  (`app/src/lib/tracker/db.ts:23` a přejímací podmínka č. 2). Fronta prvků
  je další tabulka, ne nová technologie.
- **Odesílání striktně po jednom a v pořadí.** Pořadí prvku na trati
  počítá server (`Poradi: 0` znamená „za poslední"), takže dvě paralelní
  odeslání by trať zamíchala. Jeden požadavek v letu, FIFO.
- **Odmítnutí není důvod k opakování.** Rozdíl už je v kódu
  (`OdmitnutoServerem`): nedoletělo → zkoušej dál, odmítl server → ukaž
  větu a přestaň. Je to tu důležitější než u startu, protože nejpravděpodobnější
  odmítnutí je **zámek trati** — rozhodčí ji mezitím přijal
  (`TratSprava.ProcNejdeStavetAsync`) a telefon drží prvky, které už se
  nikam nevejdou. To se musí říct, ne tiše opakovat.
- **Na obrazovce je vidět, kolik čeká.** Proužek spojení appka má
  (`components/prouzek-spojeni.tsx`, stav z `sit.ts`), počet nedoručených
  taky umí ukázat (`nedoslano` u odpočtu startu).

**Kudy se do stavitele vejde.** Dnešní vstupy komise u vody visí na panelu
odpočtu (`zavody/[zavod]/index.tsx:507` a `:512`) a ten se ukazuje, jen
když se startuje nebo jede. **Trať se staví předtím**, takže vchod musí být
na stránce regaty samotné, ne v panelu.

##### Obrazovka v appce je postavená (16. 11. 2026)

`app/src/app/serie/[slug]/zavody/[zavod]/stavba.tsx`, fronta
`lib/stavba/fronta.ts`, odesílání `lib/stavba/odesilani.ts`, pravidla
polohy `lib/stavba/poloha.ts`, odběr `hooks/use-poloha.ts`. Vchod je
dlaždice na stránce regaty, viditelná tomu, kdo velí.

**Stavěla se dřív, než doporučoval oddíl 5** — ten říká „až po
upozorněních a až změření ukáže, jestli je v místě stavby signál". Filip
řekl stavět, tak se staví; měření tím ale nezmizelo z fronty, jen už
nerozhoduje o tom, **jestli** obrazovka bude, ale o tom, jak moc na ní
bude záležet.

**Vchod nemůže být v panelu odpočtu.** Cíl i trať za jízdy tam visí,
protože se dělají za jízdy; panel se ukazuje, jen když se startuje nebo
jede. Značky se staví ráno, kdy panel nekreslí nic — dlaždice proto
stojí na stránce regaty samotné.

**Pět věcí, které se rozhodly až u psaní:**

- **Zámek se ukazuje nahoře, ne až jako chyba od serveru.** Do přijaté
  trati se stavět nesmí a appka to ví z `GET …/trat`. Dozvědět se to
  z odmítnutého prvku by znamenalo, že ten prvek do té doby sedí ve
  frontě a **drží ji celou**.
- **Meze polohy jsou opsané ze serveru** (`Pipnuti.NejhorsiPresnostM`,
  hranice území). Je to kopie, a vědomá: prvek, který by server odmítl,
  by frontu zastavil, takže je lepší ho neuložit. Když se čísla rozejdou,
  rozhoduje server. Hranice samy se 16. 11. 2026 přestěhovaly do
  sdíleného modulu a rozvolnily na Česko — oddíl *Hranice hlídají
  překlep, ne území* níž.
- **Stáří fixu se posuzuje dřív než poloha.** Jinak by stará poloha
  z ciziny hlásila „nejsi v Česku" — pravda o špatné věci, po které
  stavitel čeká na signál družic, co má.
- **Jméno značky se počítá i z fronty**, ne jen z prvků na serveru. Bez
  toho by dvě značky postavené bez signálu dostaly totéž jméno.
- **Druh startu přestal být porovnáním jmen.** Web si ho odvozoval jako
  `volba.jmeno === "Otevírající se brána"`; se dvěma klienty by
  přejmenování volby ten výběr tiše obrátilo na pevnou linii a nic by
  nespadlo. Je to teď pole `druhStartu` na `Volba` ve sdíleném modulu
  a web čte totéž. Tamtéž se přestěhovaly `SMERY` a `NAZVY_SMERU` —
  osm řetězců opsaných na dvou místech je kopie, která se rozejde.

**Co obrazovka vědomě neumí**, a proč, stojí v oddílech 2 a 5: fotku
u značky (nativní závislost → posunutý otisk → ruční přeinstalace APK),
výběr bodu z mapy (vznikl pro člověka u počítače) a přenastavení či
sebrání značky (cesta pro zvláštní případ, zůstává na webu). Značení se
vybírá jedním dotykem z předvoleb, ale **barva a tvar se u „naší bóje"
nedají přebrat** jako na webu — předvolba dá žlutou se sférickým vrškem
a kdo chce růžového plameňáka, přepíše to od stolu.

**Čím je to ověřené.** Dvacet dva kontrol navíc v `app/testy/`
(`poloha.test.ts`, `fronta.test.ts`) a obě měří to, co se dá splést tak,
že se to pozná až na vodě: že se za zaseknutým prvkem nepokračuje, že
nedoručení není odmítnutí, a že uložená poloha neprojde, i když vypadá
platně. Odesílací smyčka bere posílání jako parametr právě proto, aby
šla zkusit bez sítě. **Otisk nativní části se nehnul**
(`0759d5bd…`, změřeno 16. 11.), takže obrazovka dojede do telefonů
aktualizací po síti a nikdo nic neinstaluje.

**Co tím pořád není hotové:** obrazovka neběžela na skutečném telefonu
u vody. Zkoušelo se to na Node a překladem, ne na motoráku — a `tracker`
má přejímací podmínky napsané právě proto, že tyhle dvě věci nejsou
totéž. Co na telefonu projít stojí v [docs/ZKOUSKA-STAVITELE.md](ZKOUSKA-STAVITELE.md).

##### Hranice hlídají překlep, ne území (16. 11. 2026)

Psaní toho checklistu narazilo na pravidlo, které **nikdo nezadal, ale
chovalo se jako zákaz**: pípnutí se odmítalo mimo obdélník 49,2–49,8 /
14,0–14,5, tedy Orlík s rezervou. Stavitele trati tím nebylo kde
vyzkoušet — průvodce došel ke kroku *Pípni* a odmítl polohu, protože
telefon byl v Praze. Zkouška na suchu je přitom jediné, co jde udělat
dřív, než se vypluje.

**Odkud se to vzalo.** Commit `474c78a` (5. 10. 2026, pípnutí bóje) ho
zavedl s jediným cílem: chytit prohozenou šířku a délku. Mapy.com dávají
v `id` délku první, Google šířku — a bóje z prohozené dvojice leží
v Africe, kde si jí nikdo nevšimne, protože na mapě trati prostě není.
V tabulce pravidel výš to tak stálo od začátku; obdélník kolem přehrady
byl jen mnohem přísnější, než ten úkol potřebuje.

**Rozvolněno na Česko** (48,5–51,1 / 12,0–18,9), a to kontrolu
nezeslabuje: **ty dva intervaly se nepřekrývají**, takže žádné číslo
nemůže být zároveň platnou šířkou i platnou délkou a prohozená dvojice
se pozná stejně jednoznačně jako dřív. Na téhle vlastnosti stojí čtení
dvojice bez udaného pořadí (`podleCeska` ve webu), takže ji hlídá vlastní
test na obou stranách — `Rozsah_sirky_a_delky_se_neprekryva` a tentýž
v `web/testy/souradnice.test.ts`. **Kdyby se hranice rozšiřovaly dál,
tohle je to, co se zlomí jako první** — a ne hlučně, ale tak, že se bod
tiše přečte naruby.

**Čtvrtá kopie se přitom zrušila.** Tatáž čtyři čísla ležela v API, ve
webu, v appce a v mocku. Web s appkou je teď berou z
`packages/stavba/hranice.ts`, který se rozkopírovává jako zbytek
sdíleného modulu; server a mock zůstávají vlastní (jiné jazyky) a server
je autorita. Klientská kopie tu je proto, aby prvek, který by server
odmítl, v appce vůbec nevznikl — ve frontě by **zastavil celou stavbu**,
dokud by ho někdo ručně nezahodil.

##### 5. Co do 15. 5. 2027

**Pořadí, ve kterém to dává smysl dělat, a proč.**

1. ~~**Sdílený modul a kontrola kopií v CI.**~~ **Hotové 16. 11. 2026**
   (viz výš). Mělo se to udělat **i kdyby obrazovka nakonec nebyla**:
   `stavba-prvku.ts` na webu dál rostl a čím déle byl sám, tím spíš do
   něj něco webového proteče — a přesně proti tomu ho jeho vlastní doc
   komentář chrání. Kontrola v CI je ta část, která to udrží.
2. ~~**Atomický `prvky/postav` s klíčem od klienta.**~~ **Hotové
   13. 11. 2026** (viz výš). Dá se nasadit samostatně a **prospěje i
   webu**: tři volání se můžou změnit v jedno a polovičatý prvek přestane
   být možný i tam. **Web se na něj ale zatím nepřepojuje** — jeho
   průvodce funguje a přepsat ho bez důvodu by byla změna za změnu;
   přijde to, až se bude ta obrazovka stejně otevírat.
3. ~~**Obrazovka průvodce v appce** s frontou, bez fotek a bez mapy.~~
   **Hotová 16. 11. 2026** (viz výš) — dřív, než tenhle oddíl radil.

**Doporučení: 1 a 2 do května ano, 3 jen tehdy, když budou hotová
upozornění a zbude týden.** Důvod není opatrnost, ale pořadí, které Filip
sám určil 11. 10. 2026: *„nejdůležitější věci v app je tracker, pushky,
stavy rozjížděk, rychlé protesty, přihlášky, posádky a správa lodi,
startování rozjížděk, cílová funkcionalita a stavění trati"* — **stavění
trati je na tom seznamu poslední.** A pípání z prohlížeče na telefonu
mezitím funguje, takže nejde o to, že by stavitel 15. 5. neměl čím pípnout;
jde jen o to, že bez signálu přijde o rozdělaný prvek.

**Jedno měření rozhodne víc než tahle úvaha.** Jestli je na Orlíku v místě
stavby signál, nikdo neověřil. Appka to umí změřit bez jediného řádku navíc:
`stavSite()` zapisuje, jestli dotaz doletěl, a tracker zapisuje body
s časem. **Jedna jízda s běžícím záznamem** při stavbě odpoví, jestli je
fronta nutnost, nebo pojistka — a tím, jestli bod 3 má jít před
upozornění, nebo za ně.

**Co vědomě počká, a proč:**

| Odloženo | Důvod |
|---|---|
| fotka u bóje z appky | nativní závislost → `runtimeVersion` → ruční přeinstalace APK |
| výběr bodu z mapy | vznikl pro člověka u počítače; na vodě telefon měří |
| přenastavení a sebrání z appky | plán je vede jako cestu pro zvláštní případ, ne pro stavbu |
| stavy trati a přijetí z appky | přijetí je rozhodnutí rozhodčího a dělá se u obrazovky, ne na motoráku |
| klonování a výběr trati | *„úkoly od stolu"*, rozhodnuté 11. 10. 2026 |

**Pevné datum, aby se o tom nerozhodovalo na poslední chvíli:** když bod 3
nezačne do **1. 4. 2027**, před závodem už se nezačíná. Obrazovka stavitele
vyzkoušená poprvé ráno 15. 5. je horší než prohlížeč, o kterém aspoň víme,
jak se chová.

### Připojení k lodi přes QR (Filip, 4. 10. 2026)

*„Co to přihlašování zjednodušit tím, že po rozkliknutí lodi se zobrazí
stránka s QR, které se appkou načte."*

**Je to druhá podoba kódu z přihlášky, ne další mechanismus.** Jeden
krátkodobý token, dvě podoby: šestiznakový kód k opsání a QR k načtení.

- **Kde se ukáže:** po rozkliknutí lodi ve správě (pořadatel při registraci)
  a kapitánovi v appce, aby si posádku připojil sám.
- **Platnost pár minut.** QR na displeji si kdokoliv vyfotí přes rameno;
  krátká platnost to riziko skoro maže.
- **Kód připojuje posádku, kapitána určuje správce ročníku** (oprava
  z 5. 10. 2026). Kdo je na lodi připojený, musí být vidět a kapitán,
  pořadatel i správce to musí umět zrušit.
- **Bez signálu zůstává opsání kódu** — načtení QR potřebuje zavolat server.

Zobrazení QR na webu je hotová věc (knihovnu už web používá u odkazu na
appku). **Načítání QR kamerou v prohlížeči je naopak nespolehlivé** napříč
telefony, proto čtečka patří do appky a na webu musí vedle QR vždycky stát
i kód k opsání.

### Kam trasy ukládat

**Návrh: body trasy jako komprimovaný soubor v R2, metadata v Postgresu.**

Trasa se zapíše jednou a čte se celá — nikdy se nedotazuje po jednotlivých
bodech. Ukládat statisíce řádků do databáze kvůli tomu, aby se vždycky
načetly všechny najednou, je zbytečné.

Co to **neznamená**: nesaháme po PostGIS ani po telemetrické službě.

- **PostGIS** by dával smysl u prostorových dotazů („kdo byl nejblíž bóji").
  Ty zatím nejsou. Přidat ho jde kdykoliv později.
- **Telemetrická služba** je stavěná na skalární veličiny se zdrojem a metrikou.
  Poloha je dvojice, ne skalár. Ohýbat kvůli tomu její model by bylo horší
  než soubor v R2.

### Kdo trasy vidí (Filip, 3. 10. 2026)

| Kdo | Co vidí |
|---|---|
| organizátor, správce, rozhodčí | **živě vždycky**, bez ohledu na nastavení |
| závodník | svou trasu vždycky |
| veřejnost | živou mapu, **když to organizátor zapne a rozhodčí schválí** |

**Upřesněno 9. 10. 2026 po oponentuře**, protože se to v tomhle oddíle
dalo číst dvěma způsoby. Tabulka říkala *„a rozhodčí to nezamítne"*, tedy
zveřejněno, dokud někdo nevetuje; odstavec pod ní *„organizátor
o zveřejnění požádá"*, tedy čekání na souhlas. Naprogramovat se dá obojí
a každé dává jiný výchozí stav. **Platí souhlas:** bez rozhodčího se
veřejně nic neukáže.

**Zveřejnění je atribut konkrétní regaty** (Filip, 9. 10. 2026), ne
ročníku a ne rozjížďky. Další regata tím nic nedědí a nikdo nemusí po
závodě nic vypínat — což je ta chyba, kterou by zdědění vyrobilo.

V datech to zůstávají **dvě věci** — co chce organizátor a jak rozhodl
rozhodčí —, ne jeden sloupec: po odvolání souhlasu se má vrátit to, co
nastavil organizátor, ne nic. K tomu patří záznam **kdo a kdy** rozhodl,
jinak se spor po závodě nedá rozhodnout.

**Odvolání souhlasu nepůsobí zpětně** a nemá předstírat, že ano: tabule
i telefony už data mají. Patří to do hlášky, ne do kódu.

**Oprávnění se kontroluje při vydání, ne až u mapy.** Pro trať je to
dodržené od 5. 10. 2026: roli prověří endpoint, než cokoliv vydá
(`Features/Boje/BojeEndpoints.cs`), a veřejná cesta k bójím neexistuje —
celá skupina leží pod `/sprava/`.

**Od 8. 10. 2026 to hlídá test, ne jen kázeň.** Vyšlo najevo, že handlery
správy nejdřív přeloží adresu na rozsah a teprve pak se ptají na právo —
jinak to u nich ani nejde, protože na právo se ptá *pro ten rozsah*.
Nepřihlášený tím dostal 404 místo 403 a z toho rozdílu si přečetl, které
ročníky a zastávky existují. Celá skupina `/sprava/` proto vyžaduje
přihlášení (`Features/Sprava/SkupinaSpravy.cs`) a `OchranaCteniTests`
prochází endpointy sám, takže se to u nového endpointu nedá zapomenout.

**Otevřené to zůstává pro vlastní trasu a živé polohy**: ty se budou
vydávat i divákům, tedy *mimo* `/sprava/`, kde práh přihlášení neplatí.
Dvojí zámek tam musí držet endpoint, ne teprve vrstva mapy — a rozhodnutí
patří do seznamu výjimek v tom testu, i s důvodem.

**Totéž platí pro pořadí na vodě.** Ukazovat se smí za stejných podmínek.
Pozor ale na to, co se ukazuje: pořadí v závodě rozhoduje cíl, ne vzdálenost
k bóji. Dokud není zadaná trať, je každé „pořadí na vodě" dohad a nesmí se
tak tvářit.

**Živé neznamená spolehlivé.** Na Orlíku signál padá, takže u každé lodi musí
být vidět **stáří polohy** („před 8 s", červeně „před 6 minutami"). Mapa,
která ukazuje starou polohu jako aktuální, je horší než žádná.

### Živá data na palubě: režim nastavuje regata (Filip, 9. 10. 2026)

*„Tohle je o tom, co nastaví organizátor a rozhodčí do zastávky."*

Oponentura chtěla do plachetní směrnice 2027 **jednu větu** o tom, jestli se
živá data smějí používat na palubě, a tvrdila, že musí být dřív, než se vydá
první veřejná poloha. Ta naléhavost platí; jedna věta ne. **Je to nastavení
regaty, ne pravidlo seriálu** — totéž rozhodnutí jako u tabule (*„co já vím,
jakou budou mít rozhodčí, organizátoři a lidi náladu — prostě se to musí
nechat nastavit"*). Režimy jsou dva:

| Režim | Co smí posádka za jízdy |
|---|---|
| **trať a vlastní poloha** | trať a vlastní polohu ano; polohy cizích lodí a pořadí na vodě ne |
| **jen mezi rozjížďkami** | během rozjížďky nic živého, mezi nimi a po dojezdu ano |

**Směrnice pak neříká pravidlo, říká zvolený režim** — a tady je past:
nastavení v aplikaci a věta v PDF jsou dvě různá místa a nic je nedrží
u sebe. Když se rozejdou, protest nemá podle čeho rozhodnout, tedy přesně to,
čemu ta věta měla zabránit. **Stránka regaty proto musí režim říct slovy**,
vygenerovaně z nastavení, a směrnice na ni má odkázat místo opisování.

Co tím není dotčené: **GPX do plotteru** (trať je veřejná, jakmile ji rozhodčí
přijme) a **telefon, který jen nahrává**. Pilot se žádného režimu netýká —
nahrává po dojezdu a za jízdy neukazuje nic.

#### Trasa se láme startem rozjížďky

*„Dráhy lodí se zaznamenávají a zobrazují historicky po rozjížďkách, aby v tom
nebyl maglajz; jakmile se zahájí další rozjížďka, začne se kreslit dráha lodě
znovu."*

**`Trasa` tedy visí na rozjížďce, ne na závodě** — stejně jako prvek trati
dostal nullable `RozjizdkaId` od prvního dne. Bez toho by se celý závodní den
slil do jedné čáry a nešlo by říct, co se jelo kdy.

**Zpětná animace jízd** je tím zároveň zadaná jako přehrávání *jednoho
segmentu*, ne rozsekávání dlouhé trasy podle časů. Do pilotu nepatří (shodly
se obě oponentury), ale tvar dat se rozhoduje teď, protože pozdější rozdělení
by bylo migrace nad daty, podle kterých se už jelo.

#### Kdo co vidí

| Kdo | Kdy |
|---|---|
| rozhodčí | **vždycky**, bez ohledu na nastavení |
| veřejnost živě | jen když to nevypnul organizátor ani rozhodčí |
| veřejnost zpětně | **organizátor smí jízdy zveřejnit na vyžádání, až po uzavření regaty** |

**Vypnout smí kterýkoliv z nich.** Není to obrat proti souhlasu z oddílu *Kdo
trasy vidí*, je to upřesnění: souhlas obou dál platí, jen je výslovné, že
organizátor není pouhý žadatel. V datech to zůstávají dvě věci, ne jeden
sloupec.

**Zveřejnění po regatě je třetí stav, ne tentýž knoflík.** Regata mohla jet
s vypnutým živým přenosem a jízdy se stejně hodí vydat potom, až o pořadí
nejde — a obráceně, zavřený archiv nemá zhasnout to, co lidi viděli živě.
Odvolání souhlasu nepůsobí zpětně a nemá předstírat, že ano.

### Plachetní směrnice u zastávky (Filip, 3. 10. 2026)

*„To je nutnost u regaty."* A s rozhodnutím, že **appka je oficiální
vývěska**, to platí dvakrát: právě ve směrnici musí stát, že se vyvěšuje
v appce.

| Věc | Jak |
|---|---|
| Co to je | Soubor u zastávky, zpravidla PDF od pořadatele |
| Kam | Objektové úložiště pod předponou `smernice/`, v databázi záznam |
| Verze | **Nová směrnice je nový záznam, ne přepis.** Oprava se vyvěšuje, nepřepisuje se — vývěska musí jít doložit zpětně |
| Kdo vyvěšuje | Organizátor zastávky nebo rozhodčí; u záznamu je kdo a kdy |
| Odvolání | **Záznam se nemaže, obsah se dá stáhnout.** Stažená verze zmizí z úložiště i z veřejného čtení, řádek i důvod zůstanou |
| Kde je vidět | Stránka zastávky na webu, táž obrazovka v appce, odkaz v kalendáři |
| Kontrola | Zastávka ve stavu *vypsaná* bez směrnice **má být** ve správě vidět jako nedodělek — regata bez směrnice se nejede. **Zbývá k 8. 10. 2026:** správa k ní vede jen odkaz (položka *Plachetní směrnice* v `polozkyZastavky`) a API žádný příznak o chybějící směrnici nevydává |

**Formát je soubor, ne text v databázi.** Směrnice je dokument, který
pořadatel píše ve Wordu a vydává jako PDF; převádět ho na bloky by znamenalo
přepisovat cizí úřední text a riskovat, že se naše verze rozejde s tou,
podle které se jede. Z téhož důvodu se soubor po vyvěšení nemění.

**Nahrávání není fotka.** Dnešní cesta (`Features/Fotky`) obrázek dekóduje
a překóduje, což u PDF nedává smysl. Má proto vlastní kus: strop velikosti,
kontrola, že soubor opravdu začíná `%PDF`, a uložení beze změny obsahu.

**Hotové a nasazené 4. 10. 2026** (PR #103 API, #104 web).

| Kde | Co |
|---|---|
| model a pravidla | `Features/Smernice/PlachetniSmernice.cs` — klíč `smernice/{id}.pdf`, strop 20 MB, `JePdf` podle obsahu |
| vyvěšení | `Features/Smernice/SmerniceSprava.cs` — nejdřív soubor, pak záznam; při chybě zápisu se soubor uklidí |
| endpointy | `POST`/`GET` `/sprava/serie/{serie}/zastavky/{zavod}/smernice`; veřejně v detailu zastávky jako pole `smernice` |
| web, čtenář | sekce na stránce regaty: platná verze, starší v rozbalení |
| web, správa | `/sprava/{serie}/smernice/{zavod}`, odkaz z kalendáře |

**Verze se čísluje v rámci zastávky** (1, 2, 3…) a platná je ta nejvyšší.
Mazací endpoint na *záznam* schválně neexistuje — ani pro správce.

#### Základní obrazy ze zrcadla, ne z Docker Hubu (9. 10. 2026)

**Anonymní stahování z Docker Hubu má limit na IP runneru**, a tu GitHub
sdílí se všemi ostatními uživateli. Osmnáct nasazení za den ho vyčerpalo
a shodilo `build` (`nginxinc/nginx-unprivileged`) i `integrace`
(`postgres:17-alpine`) naráz. Hláška je `429 Too Many Requests`
a `toomanyrequests: unauthenticated pull rate limit` — **není to chyba
kódu** a rerun hned po sobě padá na totéž, protože okno je šestihodinové.
`mcr.microsoft.com` (obrazy .NET) limit nemá, ty nespadly nikdy.

Volba padla na **zrcadlo v GHCR** (`.github/workflows/zrcadlo.yml`) místo
přihlášení k Docker Hubu. Přihlášení by bylo menší zásah — limit se pak
počítá na účet, který nikdo jiný nevyčerpává —, ale nechává Docker Hub
v cestě každého buildu. Zrcadlo ho odtamtud odstraní úplně.

**Dvě věci, které z toho plynou a nejsou samozřejmé:**

1. **Balíček v GHCR je po pushi soukromý** (anonymní dotaz na manifest
   `ghcr.io/file-pb/orlickypohar*` vrací 403). Přihlášení v `build` se
   proto přesunulo **nad** první krok, který obraz tahá, a přestalo mít
   `if: github.event_name != 'pull_request'`. Dřív se přihlašovalo jen
   kvůli pushi; teď je potřeba i ke čtení. Co se kam pushuje, dál hlídá
   `push:` u `build-push-action`.
2. **Kopie zastarává.** Proto je úloha měsíčně plánovaná. Kopíruje se
   značka, ne otisk, takže každý běh přinese, co je pod značkou nového.

**Pořadí při zavádění je podstatné:** nejdřív se úloha jednou spustí
a zrcadlo naplní, teprve pak smí `FROM` ukazovat na zrcadlo. Obráceně by
se build rozbil na prázdném registru.

Lokálně se nic nemění: `ARG ZRCADLO` má výchozí hodnotu a `PostgresFixture`
bez proměnné `POSTGRES_IMAGE` sáhne na Hub jako dřív — jeden vývojářský
stroj limit nevyčerpá. V CI se navíc vypíná Ryuk (uklízeč kontejnerů
Testcontainers, taky z Hubu): na runneru, který se po běhu zahodí celý,
není co uklízet.

**Dvě místa zrcadlo minulo a 16. 12. 2026 na nich build spadl:** falešný web
v testu cache (`deploy/cache/test/test.sh`, Python) a **BuildKit**, který si
stahuje akce `setup-buildx-action`. Hub přitom hlásil střídavě `429`
a `authentication required - incorrect username or password`; obojí je týž
limit, ne špatné heslo. Oba obrazy už jdou ze zrcadla.

#### Stažení z vývěsky (oponentura, 5. 10. 2026)

Do 6. 10. 2026 platilo „vyvěšené zůstává" na záznam **i na obsah** — a to
byla díra. Pořadatel, který nahrál nesprávné PDF s telefony a adresami
posádky, to neměl jak vzít zpět: kontrola formátu soubor pustí, nová verze
chybnou neodvolá a **všechny verze se vydávaly veřejně**, i u ročníku se
skrytými výsledky. Oponent k tomu dodal to podstatné: *příznak v databázi
veřejnou R2 adresu nezastaví.*

| Věc | Jak | Proč |
|---|---|---|
| Co stažení dělá | Zapíše `StazenoV`, kdo a **povinný důvod**; soubor smaže z úložiště | Oddělit záznam o dokumentu od dostupnosti jeho obsahu |
| Pořadí kroků | Nejdřív záznam, pak soubor — **obráceně než u vyvěšení** | Tady je cílem zbavit se obsahu; řádek tvrdící „visí" nad smazaným souborem by na vývěsce ukazoval mrtvý odkaz |
| Když R2 zaškobrtne | Klíč jde v téže transakci do fronty úklidu a mazání se opakuje | Záznam a cizí službu nejde smazat jednou transakcí |
| Veřejné čtení | Staženou verzi **nevydá vůbec**, ne jen bez adresy | Appka zůstává lidem na telefonech; starší klient by o stažení nevěděl a odkaz na odvolaný dokument je to jediné, co se stát nesmí |
| Cache | Směrnice se ukládá s `no-store`, ne s roční `immutable` jako fotky | S roční cache by Cloudflare vydával kopii smazaného souboru ještě rok po odvolání |
| Co vzít zpět nejde | Kopie, které si už někdo stáhl | Platí vždycky a je to tak napsané i v hlášce |

**Zbytek po starých verzích.** Směrnice vyvěšené před 6. 10. 2026 v 00:57
(nasazení `6e1d2d0`) mají v hlavičce roční `immutable`, takže po stažení
může Cloudflare ještě chvíli vydávat kopii z edge cache. Jistotu u nich dá
jen ruční *Purge by URL*; obrazovka proto u takové verze ukáže přesnou
adresu souboru.

**Platí to jen pro ně.** `Vyveseni.MohlaUvaznoutVCache` porovná okamžik
vyvěšení s `CacheVypnutaOd` a novějším souborům se purge nepřipomíná —
u nich je stažení účinné hned a připomínka by byla jen šum. Konstanta je
o hodinu po nasazení, aby hraniční soubor spadl na bezpečnou stranu.

**Ke 6. 10. 2026 není na produkci vyvěšená ani jedna směrnice** (ověřeno
přes veřejné čtení všech zastávek obou ročníků), takže starou cache nemá
co držet a pročišťovat není co. Mechanismus je tu pro případ, že se nějaká
najde na nepublikované zastávce.

**Co zbývá:** upozornění ve správě u vypsané regaty bez směrnice a zobrazení
v appce. Appka dnes směrnici nenese, i když ji API vydává.

### Revize sady výsledků (oponentura, 5. 10. 2026)

Uložení zápisu přichází jako **celá sada** a maže, co v ní není — bez toho
by se omylem zapsaný řádek nedal odstranit. Druhá strana téže mince je díra:
telefon bez signálu, který drží sadu A–B, po připojení smaže C doplněné
mezitím na webu. **Server ten konflikt sám nepozná**, obě sady jsou platná
data.

| Věc | Jak | Proč |
|---|---|---|
| Co klient posílá | `revize` — podobu sady, ze které vycházel | Číslo stačí: nejde o to vědět, co se změnilo, ale že se změnilo |
| Bez revize | **Neprojde** | Není to „tak tedy bez kontroly" — sada naslepo umí smazat opravu, o které klient nevěděl |
| Při nesouladu | `409 Conflict` i se současným stavem; klient si **svou sadu nechává** | Zahodit rozepsaný zápis z cíle je horší než konflikt |
| Souběh | Uložení drží `FOR UPDATE` na řádku rozjížďky | Bez zámku si dvě uložení přečtou tutéž revizi, obě projdou a druhé přepíše první |
| Po uložení | `Revize` se zvýší | Starší klient už neprojde |
| Použití cizího snímku | Posílá právě platnou revizi | Snímek se bere z databáze, takže kontrola by tu neměla co hlídat |

**Další idempotence se nepřidává.** Opakované odeslání téže sady je bez
následku samo: je to úplná podoba výsledků, ne přírůstek.

**Zavádí se po krocích** („rozšiř a stáhni"), protože jinak by nasazení API
zastavilo zápis z vody:

1. API revizi vydává a hlídá ji **tomu, kdo ji pošle**; sada bez revize
   projde a zaloguje se. *(hotovo)*
2. Cílová obrazovka i formulář z papíru revizi posílají. Na `409` cílová
   obrazovka **přestane opakovat** — sada vychází ze starší podoby a každý
   další pokus skončí stejně — klepnutí nechá v telefonu a odkáže na
   porovnání zápisů. *(hotovo)*
3. Sada bez revize se odmítne. *(hotovo)*

### Mapa na webu i v appce

Web má vlastní stránku s polohami (Filip, 3. 10. 2026), ne jen appka —
na břehu se lidi dívají na telefon i na notebook.

**Kdy vůbec přijde na řadu, rozhoduje oddíl *Jak se trackování zobrazuje***
(24. 10. 2026): živá mapa je až čtvrtá v pořadí a první tři kroky mapu
nepotřebují. Tam je i rozhodnutý vzhled stop — **zkracovat, ne ztlumovat**,
protože alfa se při překryvu sčítá.

**Návrhy k dořešení** (Filip je otevřel 3. 10. 2026):

- **Po kliknutí na loď** karta zespodu: jméno a kategorie, stáří polohy,
  rychlost a kurz, tlačítka *Sledovat* a *Jen tuhle stopu*.
- ~~**Ostatní stopy ustupují ve třech úrovních**~~ — **rozhodnuto 24. 10.
  2026** na dva stupně: vybraná barevně a celá, ostatní šedě a jen poslední
  dvě minuty. Viz *Vybraná loď barevně, ostatní šedě a krátce*.
- **Řazení lodí**: dokud není trať, podle kategorie a průběžného pořadí
  v seriálu, s popiskem, že je to pořadí seriálu; po dojezdu podle výsledku.
- **Historie plavby**: stopa s přehráváním (1×, 10×, 60×), graf rychlosti
  propojený s mapou a barva stopy podle rychlosti. Porovnání dvou lodí
  a stažení GPX až na skutečných datech.

### Tabule do hospody (Filip, 9. 10. 2026)

*„Stránka, která by se dala pustit v hospodě na telku, když se něco pojede —
aktuální data rozjížděk, lokace a dráhy lodí, stav regaty a rozjížděk.
Prostě map / LiveRanking / dashboard pro diváky a případně média."*

**Rozpadá se to na dvě části a ta efektní stojí na nenapsaném.** Stav
k 9. 10. 2026:

| Co by na tabuli bylo | Stav |
|---|---|
| stav regaty a jednotlivých rozjížděk | hotové |
| startovní listina | hotové |
| výsledky rozjížděk | hotové, ale **jen publikované** |
| průběžné pořadí poháru | hotové |
| trať — bóje, mapka, GPX | **hotové** (9. 10. 2026): `/serie/{serie}/zavody/{zavod}/trat`, viz *Trať je veřejná, jakmile ji rozhodčí přijme* |
| polohy a dráhy lodí | **neexistuje nic** — fáze 8, trasa jako entita ani poloha v appce nezačaté |

**Tabule bez trackeru dává smysl sama** — co se zrovna jede, kdo je
přihlášený, jak dopadly odjeté rozjížďky, jak to hýbe pohárem — a je to
schránka, do které mapa a živé pořadí jen zapadnou, až fáze 8 vznikne.

**Stav u každého čísla, a dá se to nastavit** (Filip, 9. 10. 2026). Oba
oponenti radili ukazovat **jen publikované výsledky**. Filip zvolil třetí
cestu: tabule nahoře řekne, že **hodnoty jsou informativní a jejich
platnost potvrzuje, případně mění rozhodčí**, a u každého výsledku ukáže,
v jakém je stavu — *under review* jako ve vodním slalomu, *potvrzeno* se
zazelená, protest a jeho vyhodnocení taky. *„Alespoň to bude mít procesní
děj."*

Tím se spor o nepotvrzená čísla neřeší zamlčením, ale tím, že číslo nese
svůj stav. **Má to dvě ceny.** Za prvé se stav výsledku stává součástí
veřejného kontraktu, ne jen vnitřkem administrace. Za druhé se tím na
tabuli dostanou **protesty**, a ty jsou právě ta nedodělaná část fáze 5 —
u výsledku není kam zapsat číslo a `RDG` zatím dostává místo za posledním
dokončivším.

**Proto je to přepínač u regaty, ne pravidlo** (Filip tamtéž: *„co já vím,
jakou budou mít rozhodčí, organizátoři a lidi náladu — prostě se to musí
nechat nastavit"*). Výchozí stav je ten konzervativní, tedy **jen
publikované**; kdo chce procesní děj, zapne si ho. Rozhodnutí tím nepadá
na nás ani napevno do kódu.

**Postavená 10. 10. 2026** na `/serie/{serie}/zavody/{zavod}/tabule`.
Bez boků a bez navigace — visí to přes místnost, takže pixel, který není
čitelný od vedlejšího stolu, je k ničemu; velikosti jsou ve `vw`.

**Přestavěná 15. 10. 2026 na livescore** (Filip: *„je to emotivní
divácký dashboard ze závodů… prostě livescore"*). Nahoře logo vlevo,
název závodu uprostřed v téže proužkované Inter Black jako nápis
„Orlická série" (živý `<text>` v podmnožině písma, protože název se
mění s každou regatou a nejde předgenerovat jako křivky), stav vpravo.
Pod tím pás atributů, pak dva karusely a pravý sloupec.

**Karusel je jeden obecný, dvě sady panelů.** Vlevo se střídají
rozjížďky (jen stavy) a lodě na startu — tím odpadla jedna tabulka.
Uprostřed pořadí: jeden panel na třídu, plus celkové, když se počítá.
<b>Co je panel, rozhoduje `vyhodnoceni` závodu</b>, ne co je v datech:
celkové pořadí API spočítá vždycky, i u závodu jetého jen po
kategoriích, takže podle jeho přítomnosti by tabule vyhlašovala pořadí,
které se v tom závodě nevyhlašuje. Tečky neukazují, kam klepnout — na
televizi není čím; jsou tam, aby divák věděl, že u jedné třídy nevidí
všechno.

**Vpravo semafor rozjížďky**, stopky od startu nebo odpočet do
vyhlášeného startu, a „X v cíli, čeká se na Y". Lodě s kódem (DNF, DNS)
se počítají mezi vyřízené, jinak by tabule do večera čekala na loď,
která nevyjela. Pod semaforem mapka trati a poslední tři v cíli —
poslední <b>podle pořadí v cíli</b>, protože výsledek nese uplynulý čas,
ne hodinu dojezdu.

**Jen publikované výsledky.** Přepínač „procesní děj" (under review,
potvrzeno, protest) zatím není, takže platí ten konzervativní výchozí
stav. Skryté výsledky ročníku se nevydávají ani do snímku — tabule je
veřejná plocha, ne obcházka workflow.

**Obě provozní poznámky níž jsou splněné, ne jen zapsané.** Snímek se
tahá vlastní cestou `tabule/data`, obnovuje se po dvaceti vteřinách
a **výpadek nevrací 200** (503), takže si ho mikrocache neuloží jako
platnou odpověď. Prohlížeč si při neúspěchu **drží poslední dobrý
snímek** a jen u něj roste stáří, které si počítá sám z `kdy`. Ověřeno
vypnutím mocku: tabule držela data a stáří rostlo 0 → 13 → 18 → 29 s, po
návratu spadlo na 8 bez načtení stránky.

**Tři rozhodnutí, která si to vyrobí, ať je uděláme předem:**

1. **Živé dojezdy versus workflow.** Hospoda chce čísla hned, jenže zápis
   schválně čeká na rozhodčího a publikaci dělá správce. Tabule
   s nepotvrzenými dojezdy vyrobí u piva „změněné výsledky", které se jen
   poprvé ukázaly moc brzy. Buď jen publikované — někdy i o půl hodiny
   pozadu —, nebo výslovně **předběžné, nepotvrzené**, a to zasáhne do
   workflow výsledků, ne jen do zobrazení.
2. **Pořadí na vodě je dohad.** Pořadí v závodě rozhoduje cíl, ne vzdálenost
   k bóji (*Kdo trasy vidí*). LiveRanking se tak musí i tvářit, jinak tabule
   vyrobí výsledek, který neplatí.
3. **Dvojí zámek u živé mapy.** Organizátor o zveřejnění požádá, rozhodčí má
   veto, a držet to musí **endpoint**, ne až vrstva mapy — veřejné živé cesty
   povedou mimo `/sprava/`. Tabule je první věc, která tenhle návrh donutí
   doopravdy postavit.

**Dvě provozní, obě opravené po oponentuře 9. 10. 2026** — původní znění
tvrdilo u obou pravý opak toho, co kód dělá.

**Stáří polohy se nesmí vykreslit na serveru.** Mikrocache stojí **před
webem** a drží odpověď 10 s (`proxy_cache_valid 200 404 10s`
v `deploy/cache/default.conf`), takže serverem vykreslené „před 8 s" v ní
zmrzne a bude lhát o deset vteřin plus dobu jednoho vykreslení. Posílat se
proto musí **čas zdroje** a stáří si spočítá prohlížeč. Tím se cache
z překážky stává výhodou: jeden snímek obslouží celou hospodu.

**Alerty vyjedou z porovnání snímků, ne z API** (Filip, 15. 10. 2026:
*„alerty, které vyjedou při změnách, typicky: schválení trati, rozjížďky
nebo nějaké rozhodnutí, a nebo právě starty a dojezdy"*). Tabule poslední
snímek drží, takže změnu pozná sama; posílat navíc proud událostí by
znamenalo druhou cestu k týmž datům a dvě místa, kde se dá splést, co je
nového. Bez předchozího snímku se nevyhlašuje nic — kdo přijde k televizi
v půlce závodu, nemá dostat salvu alertů o všem, co se stalo před ním.
Hlásí se starty, dojezdy, dojetá rozjížďka, dojetá regata a trať.

**U trati se hlásí přechod, ne změna razítka.** Veřejný endpoint vydává
trať, která je *na řadě*, takže po dojezdu rozjížďky se `prijatoV` změní
samo — a alert zavěšený na razítku by vyhlásil „Trať schválena" ve chvíli,
kdy rozhodčí nic neudělal, jen se posunula rozjížďka na svou, ráno už
schválenou trať. Podmínka je proto `jedeSe()` = přijato a neprobíhá
přestavba; opačný směr dává „Trať se přestavuje" nebo „Čeká se na trať".

**Alert může přijít až o deset sekund později** a to je v pořádku:
`proxy_cache_valid 200 404 10s` platí i pro `tabule/data`, takže celá
hospoda dostane tentýž snímek. Nic se neztratí — porovnání běží proti
poslednímu snímku, který prohlížeč drží, ne proti času.

**Fronta alertů se zasekávala a byla to tichá vada** (15. 10. 2026):
události se počítaly uvnitř updateru `setSnimek` a volalo se v něm
`setFronta` — vedlejší efekt ve stavové funkci. React updater spouští
i víckrát, takže se každá událost zařadila dvakrát; druhá kopie měla
tentýž klíč, React element recykloval, CSS animace se nespustila znovu
a karta zůstala v DOM neviditelná. A protože se fronta nehnula, nevyjel
od té chvíle <b>žádný další alert</b>. Změřeno v prohlížeči: hlava
fronty stála 37 s, zatímco zbytek obrazovky se dál obnovoval. Porovnání
proto běží mimo updater, proti snímku v `useRef`, a fronta zahazuje
duplicitní klíče.

**Výpadek API dnešní web nepřežije.** `Vypadek` se vykresluje jako součást
stránky, která vrací **200**, takže ho nginx uloží jako platnou odpověď —
a `proxy_cache_use_stale updating` chyby nepokrývá, takže starou dobrou
stránku při výpadku nevydá. Tabule tedy dneska ukáže „nedaří se načíst",
ne „data stará šest minut". Je to **požadavek, ne vlastnost**: buď výpadek
nevracet se stavem 200, nebo nechat tabuli držet poslední dobrá data
v prohlížeči.

### Nezávislost

Tracker nestojí na bodování, workflow ani administraci. Potřebuje jen
identitu a kontext závodu. Dá se tedy postavit **vedle** hlavní linky —
nebo dřív, když bude větší chuť.

## Kde co bydlí

**Monorepo — API, web i appka v tomhle repozitáři.**

```
src/OrlickyPohar.Api/     API (.NET 10)
web/                      veřejné stránky a administrace (Next.js)
app/                      mobilní appka (Expo)
packages/api-client/      TypeScript klient generovaný z OpenAPI
```

Rozhoduje o tom generovaný klient. Ve třech repozitářích by se musel
publikovat jako balíček a každá změna kontraktu by znamenala tři pull requesty
za sebou. Při pěti hodinách týdně je to celý večer režie na změnu, která je
jinak patnáctiminutová.

Cena monorepa je, že se buildy musí filtrovat podle cest, aby změna ve `web/`
nepřestavovala API image. To je jeden `paths:` filtr ve workflow, ne
architektonický problém.

**Kdy to přestane platit:** až bude mít appka vlastní release cyklus a verze
v obchodech se rozejdou s verzemi backendu. Tehdy se `app/` odštěpí — je to
přesun složky a jedno workflow, ne přepis.

## Pojmenování v kódu

**Na webu a v appce „regata", ne „zastávka"** (Filip, 22. 9. 2026: „jako
je v jachtingu obvyklé"). Týká se textů pro lidi — v kódu zůstává `Zavod`
a v adresách `/zavody/…`, přejmenovat je by rozbilo odkazy i API. Plán
a starší komentáře slovo „zastávka" místy drží; znamená totéž.

**Doménové entity česky bez diakritiky, všechno ostatní anglicky.**

Rozjížďka není *heat* ani *race*, přihláška do ročníku není *entry* ani
*registration*. Přesný anglický protějšek neexistuje, takže by ho každý
překládal jinak a pokaždé znovu — a s pořadatelem i rozhodčím se stejně mluví
česky. Termíny závodních pravidel jsou navíc kódy (`DNF`, `OCS`), které se
nepřekládají tak jako tak.

Handlery, sufixy DTO, infrastruktura a testy zůstávají anglicky jako v šabloně:
`CreateZavodHandler`, `ZavodResponse`. Hranice vede u doménového pojmu, ne
u souboru.

Nezavádí se tím výjimka z pravidla o `Source` — to platí pro telemetrii, která
tady po první fázi nezůstane.

## Jak se dovnitř dostanou loňská data

**Import ze souboru přes chráněný endpoint** — ne seed v migraci a ne čekání
na administraci.

`POST /import/serie` přijme jeden JSON s celým ročníkem (závody, lodě,
přihlášky, výsledky) a je **idempotentní**: druhé odeslání téhož souboru nic
nezduplikuje. Chrání ho token ze souboru v `/run/secrets`, protože do fáze 4
neexistuje žádná identita.

Proč ne migrace: migrace je schéma, ne obsah. Překlep v loňském výsledku by se
opravoval další migrací a jednou spuštěná migrace se nepřehraje.

Proč ne počkat na administraci: fáze 1 existuje právě proto, aby se model
prověřil o skutečná data dřív, než se na něj něco postaví. Bez dat je to fáze
bez smyslu.

Vedlejší efekt je, že tentýž endpoint zvládne i každý další ročník a poslouží
jako záchrana, kdyby administrace ve fázi 5 nestíhala.

## Zdroje a inspirace

| Co | Kde | K čemu |
|---|---|---|
| Fotky | [galerie na Rajčeti](https://rajce.net/jitkaorlik/album/fuck-cancer-regatta-empatie) | první sada, Filipovy vlastní |
| Existující obsah | Facebook | něco z historie závodů se dá najít tam |
| Inspirace obsahem | [Česká námořní rallye](https://www.ceskanamornirallye.cz/) | co má český web závodu obsahovat a v jakém jazyce |
| Inspirace formou | [Vendée Globe](https://www.vendeeglobe.org/), [Rolex Middle Sea Race](https://www.rolexmiddlesearace.com/), [Barcolana](https://www.barcolana.it/en) | moderní responzivní podání výsledků a průběhu |
| **Pravidla jachtingu** | [rules.sailing.cz](https://rules.sailing.cz/) | závodní pravidla česky — kódy výsledků, škrty, protesty |
| **Český svaz jachtingu** | [sailing.cz](https://www.sailing.cz/) | ukázkové výsledkové listiny, lodní třídy a jejich weby |

**Svaz je nejbližší zdroj pravdy k otevřeným otázkám.** Filip, 11. 9. 2026:
s Českým svazem jachtingu je pohár úzce spojený a rozhodčí je jeho člen.
Znamená to, že část otázek, které dosud čekají na rozhodčího, má nejspíš
**napsanou odpověď v závodních pravidlech** — hodnota za neúčast, pořadí
kódů za `DNF` a `DNS`, chování škrtu. Než se na ně bude ptát člověk, patří
se podívat do [rules.sailing.cz](https://rules.sailing.cz/); dotaz na
rozhodčího má pak cenu jen tam, kde se pohár od pravidel vědomě liší.

Kontakt na rozhodčího je na jeho profilu u svazu. **Do repozitáře se
nekopíruje** — je to profil konkrétního člověka a osobní údaje nemají
v gitu co dělat; odkaz stačí a je vždycky aktuální.

**ČNR se drž obsahem, ne formou.** Je to nejbližší srovnatelný český web
a dobře ukazuje, co takový web má mít, ale jeho podání je zastaralé.
Vizuální vzor patří hledat mezi moderními responzivními weby — těch je
spousta a nemusí to být zrovna weby plachetnic.

**Vzor se hledá v celém sportu, ne u plachtařů.** Nejtěžší kus veřejného webu
je jediný: dvacet lodí krát osm rozjížděk na displeji telefonu. Weby závodů
tenhle problém většinou neřeší dobře — líp ho mají vyřešený sportovní
výsledkové servisy a finanční tabulky, kde se na tabulce vydělává.

Plyne z toho i to, že model **není o plachtění**. Seriál, zastávka, rozjížďka,
kategorie a průběžné pořadí platí pro cyklistiku i pro šipky. Stránky
libovolného seriálu z toho tedy jednou být můžou.

**Nestaví se na to teď.** Zobecňovat model podle jednoho seriálu znamená
trefit špatnou hranici — pravidlo o třetí kopii platí i tady. Až přijde druhý
seriál, ukáže, co je společné doopravdy; do té doby je to poznámka, ne úkol.

Inspirace jsou k tomu, jak se výsledky a průběh **podávají**, ne k tomu, kolik
to stojí. Vendée Globe má rozpočet, který tenhle projekt nemá, a živý tracking
celé flotily je tam samostatný produkt.

## Hranice rozšiřitelnosti

Ne co se postaví, ale **kde by pozdější rozšíření bolelo**. Cílem je dojít
k funkční verzi, ne stavět dopředu — tahle tabulka jen hlídá, aby cesta
k cíli nezavřela dveře.

| Rozšíření | Co by stálo | Stav |
|---|---|---|
| Další kategorie, přejmenování | řádek v tabulce | otevřené |
| Změna bodovacích pravidel | přepočet, žádná migrace — body se neukládají | otevřené |
| Jiný typ závodu | volný text, žádný číselník | otevřené |
| Handicap (Yardstick, ORC) | pole na přihlášce + jedna funkce na systém | otevřené |
| Výměna poskytovatele identity | tabulka `(issuer, subject) → UserId` | otevřené |
| Další ročník | tentýž importní soubor | otevřené |
| Jiný sport se stejným tvarem | sdílí se všechno kromě `Vysledek` | čistá hranice |
| **Kategorie na jednotlivý závod** | sloupec na `Ucast`, s výchozí hodnotou z přihlášky | levné, ale je to migrace |
| **Posádka jako lidé, ne text** | nová vazební tabulka **a ruční přepis historie** | ⚠ viz níž |
| **Druhý seriál jiného pořadatele** | `Lod` a `Osoba` jsou dnes globální | ⚠ viz níž |

### Dvě místa, která se pozdějším odkladem zdraží

**Posádka.** Dneska je to volný text, protože se jen vypisuje. Jakmile bude
potřeba posílat upozornění posádce nebo jí dát práva, musí to být odkaz na
osoby — jenže do té doby vznikne několik set závodů s texty, které nikdo
automaticky nerozseká. Převod bude ruční práce úměrná tomu, jak dlouho se
čekalo.

Nedělá se teď, protože pro veřejné čtení a bodování je text dost. Ale je to
rozhodnutí s rostoucí cenou, ne odložený detail.

**Globální lodě a osoby.** `Serie` je kořen skoro všeho, takže druhý seriál
by se přidal snadno — kromě `Lod` a `Osoba`, které leží mimo něj. To je
schválně: jedna loď jezdí víc ročníků a rozdělit ji podle seriálů by
znamenalo duplikáty.

Problém by nastal až u seriálu **jiného pořadatele**, který nemá vidět cizí
rejstřík. Tehdy přibude vlastník k lodi a osobě. Odhad: jedna aditivní
migrace a filtry v dotazech — nepříjemné, ne dramatické. Dřív to řešit nemá
smysl, protože dneska žádný druhý pořadatel neexistuje.

**Zastávka ve dvou seriálech.** `Zavod` patří přesně jedné `Serie`. U
[melges24.com](https://www.melges24.com/Worlds2026) je tentýž závod současně
světovým šampionátem a zastávkou americké série — a to náš model neumí:
znamenalo by to vazební tabulku mezi závodem a sérií a počítání pořadí pro
každý seriál zvlášť, protože koeficient i škrty jsou vlastnost seriálu, ne
závodu.

Dneska je jeden seriál, takže se to řešit nemá. Patří to ale sem, do téže
kategorie jako druhý pořadatel: **cena roste s odkladem** a poznat se to dá
jen tím, že si toho někdo všimne dřív, než to bude potřeba.

### Co ještě ukázaly cizí weby

Prohlédnuté 9. 9. 2026: [Diamond League](https://www.diamondleague.com/) a
[melges24.com](https://www.melges24.com/Worlds2026). Druhý je tvarem skoro
totéž co my — seriál a v něm zastávky s vlastní stránkou — takže hlavně
potvrzuje *Stránku zastávky* výš, položku za položkou. Nové jsou dvě věci:

**Místo a pořadatel jako blok, ne řádek.** Adresa, hostující klub, jmenovaný
kontakt. Potvrzuje to, co je u `Zavod.Poradatel` napsané jako hranice: pro
pořadatele je jeho vlastní blok na té stránce důvod, proč do seriálu jít.

**Archiv novinek po letech.** Dnes se vypisují jen novinky aktuálního
ročníku. Levné doplnění, které se vyplatí ve druhé sezóně — stejně jako
`/historie` u ročníků.

A z Diamond League **drobečková navigace**, která je od 9. 9. 2026 nasazená,
a **články s obrázky**. To druhé je odložené vědomě: obrázek u článku
potřebuje R2, protože fotky dnes leží zabalené v image webu a to na jednu
fotku ke každému článku nestačí. Až na to dojde, začne se **jedním hlavním
obrázkem na článek** — z něj náhled do výpisu i velká fotka do detailu.
Galerie a obrázky uvnitř textu jsou pětkrát víc práce za zlomek užitku.

**A jedna věc, která není o kódu:** u Diamond League ten vzhled funguje
proto, že mají na každém mítinku fotografa. Devět článků ročně s vlastní
fotkou je pravidelná práce pro člověka. Karta proto musí vypadat dobře
i **bez** obrázku, jinak bude blog vypadat rozbitě zrovna u zastávky, ze
které nikdo nic nevyfotil.

## Fáze

Počítáno na pět hodin týdně.

| # | Co | Odhad | Proč v tomhle pořadí |
|---|---|---|---|
| 0 | ~~Kostra: repozitář, databáze, DNS, nasazení, `/health`~~ | **hotovo** | |
| 1 | ~~**Veřejné čtení** — model, import, stránky série a závodů~~ | **hotovo 7. 9. 2026** | Model se o skutečná data prověřil dřív, než se na něj něco postavilo — a našel dvě chyby v bodování |
| 2 | ~~**Bodování** — nízkobodový systém, kódy, škrty, pořadí po kategoriích~~ | **hotovo** | Čisté funkce **ověřené proti skutečnému sešitu rozhodčího**, vydané endpointem a vidět na webu |
| 3 | ~~**Mobilní appka, jen čtení**~~ | **hotovo 8. 9. 2026** | Nepotřebovala přihlášení, takže vznikla dřív než identita. Běží na telefonu, typy si bere z OpenAPI a jde poslat jako APK |
| 4 | ~~**Identita a role** — Zitadel, mapování `(issuer, subject) → UserId`~~ | **hotovo 9. 9. 2026** | Zitadel na vlastním stroji, přihlášení na webu, API ověřuje tokeny. Odblokovalo odloženou položku platformy |
| 5 | **Administrace a workflow** — zadávání, stavy, publikace, protesty a penalizace | skoro hotovo | Oprávnění, kalendář a workflow výsledků hotové 11. 9. 2026; zápis výsledků, přihlášky lodí a role od rozhodčího 14. 9. Zbývají protesty a penalizace — vedle odpovědí rozhodčího k nim chybí u výsledku pole pro číslo (`Vysledek` ve `Features/Zavody/Zavod.cs`), takže ZFP ani náprava nemají kam; `RDG` proto zatím dostává místo za posledním dokončivším (doc u `BodyRozjizdky`) |
| 6 | ~~**Blog a fotky** — model, import, veřejné čtení, novinky na webu~~ | **hotovo 16. 9. 2026** | Psaní článků i fotky v kartách hotové 11. 9. 2026; nahrávání do R2 i bucket s vlastní doménou 16. 9. 2026 (viz *Fotky v R2*). Úložiště se zapne jen při úplném nastavení (`FotkyNastaveni.Uplne`) a vydává `immutable` cache (`UlozAsync` ve `Features/Fotky/Uloziste.cs`); ověřeno 8. 10. 2026, že produkce fotky z `orlickypohar-foto.klihovka.cz` doopravdy servíruje |
| 7 | **Upozornění** — veřejná i účastnická, odesílání, Outbox | 2–3 týdny, **nezačatá** | Oba předpoklady jsou hotové: identita z fáze 4 (9. 9. 2026) i napojení osoby k lodi (4. 10. 2026, `Features/Lode/VazbaKLodi.cs`, kapitánství upravené 5. 10. 2026). K 8. 10. 2026 v kódu přesto není Outbox, tabulka `Zarizeni` ani odesílací úloha. Data pro upozornění „změna trati" už jsou — přenastavená bóje se nepřepisuje (`Boje.NahrazujeId` a `NahrazenaV`); chybí odeslání, ne záznam |
| 8 | **Tracker** — ~~bóje na trati~~, záznam trasy, offline, nahrání, prohlížení | bóje **hotové 9. 10. 2026** (API 5. 10., obrazovka 9. 10.), zbytek 4–6 týdnů | Samostatná linka; potřebuje jen identitu a kontext závodu. Bóje mají API (`Features/Boje/`), migraci `20261005193300_Boje`, deset testů a od 9. 10. 2026 i obrazovku na webu (`/sprava/{ročník}/boje/{regata}`) a podporu v mocku. Trasa jako entita a mapa nezačaté; **lokální záznam polohy v appce hotový 20. 10. 2026** (`app/src/lib/tracker/`) — podrobně v oddílu *Tracker* |
| 9 | Handicap | až bude potřeba | |

Realisticky **čtyři měsíce** do použitelné verze. Fáze 1 dá něco, co jde
ukázat pořadatelům — a to je nejrychlejší způsob, jak zjistit, co je
v modelu špatně.

Fáze 3 je schválně brzy: čtecí appka nepotřebuje přihlášení ani
administraci, takže se dá postavit proti hotovému veřejnému API. Učit se
Expo současně s řešením OAuth toků na mobilu by byly dva problémy najednou.

### Fáze 1 krok za krokem — hotovo

Pořadí je zvolené tak, aby se po každém kroku dalo přestat a mít funkční
repozitář.

| # | Krok | Hotovo, když |
|---|---|---|
| 1.1 + 1.2 | ~~Smazat šablonový řez, entity a migrace~~ | hotovo; `ModelPoharu` tabulky měření zahazuje, `InitialCreate` zůstala |
| 1.3 | ~~`POST /import/serie`~~ | hotovo; idempotence ověřená **proti produkční databázi**, druhý běh vrátil samé nuly |
| 1.4 | ~~Ročník jako soubor v `data/`~~ | hotovo, ale **vymyšlený** — skutečná data zatím nejsou |
| 1.5 | ~~Veřejné čtecí endpointy~~ | hotovo; nepublikované vrací 404, ne 403 |
| 1.6 | ~~`web/` — stránka ročníku a zastávky~~ | hotovo a nasazené; odkaz poslat jde, ale ukáže prázdno, dokud se nepublikuje ročník |

**Body se ve fázi 1 nepočítaly.** Výsledky se ukazují tak, jak přišly
z importu. Počítání je fáze 2 a chce vlastní testy — míchat obojí znamená
ladit model a bodovací pravidla najednou.

Zlaté payloady ze šablony smazáním `Measurements` pozbývají smysl, ale
mechanismus ne: `ContractTests` se překlopí na tvar importu a veřejného API.
Producent, ke kterému se nedostaneš, je tady mobilní appka na cizím telefonu —
a platí pro ni totéž co pro firmware na lodi.

## Co to spouští v platformě

| Odložená položka | Spoušť | Stav |
|---|---|---|
| **Zitadel** | druhá aplikace se skutečnými uživateli | **nastala**, hotovo 9. 9. 2026 — řešila fáze 4, běží na `ucty.klihovka.cz` |
| **Outbox** | akce, která nesmí být ztracena | **nastane s fází 7** — push rozhodčího lodím; k 8. 10. 2026 v kódu žádné odesílání, Outbox ani `Zarizeni` není |
| Stavy životního cyklu projektů | čtvrtý projekt | tohle je druhý |

Platí pravidlo platformy č. 5: **vlastní interní `UserId`** a tabulka
`(issuer, subject) → UserId`. Nikdy `sub` z tokenu jako primární klíč.

## Zodpovězeno

| Otázka | Odpověď |
|---|---|
| Z čeho se počítá DNC | **z lodí přihlášených do závodu** (na tu zastávku) v kategorii, rozhodčí 22. 9. 2026. Ne z přihlášených do ročníku |
| Shodně špatné výsledky při škrtu | škrtá se **dřívější** — ZPJ A2.1, potvrdil rozhodčí 22. 9. 2026 |
| Nuly u zrušených zastávek | jen zápis „nejelo se", do bodů ani rozstřelu nevstupují |
| Proč má DNF jiné body než DNS | nemá mít: **ZPJ A5.2**, všechny kódy = přihlášených do závodu + 1 (rozhodčí, 22. 9. 2026); `RDG` zatím za posledním |
| 24hodinovka | **bonus**: 1. místo −1, 2. místo 0, 3. místo 1; neúčast bez bonusu |
| Diskvalifikace | **20 bodů** do seriálu, dá se škrtnout; hodnota je zatím pracovní |
| Škrty v závodě | 4 odjeté rozjížďky = 1 škrtačka (potvrzeno) |
| Škrty v seriálu | při 9 zastávkách **2** (číslo na ročníku) |
| Shoda bodů | počet 1., 2., … míst po škrtech, pak poslední společně dokončená regata |
| Nositel bodů v seriálu | **loď**, ve výsledcích se uvádí jméno majitele |
| Kategorie | **loď jede celý rok v jedné** → kategorie patří celoroční přihlášce |
| Škrty | liší se závod od závodu → pole na `Zavod`, ne na sérii |
| Rozhodčí | rozsahová role, na závod i na sérii týmž mechanismem |
| Workflow | všechny stavy, správce smí přeskočit dopředu |
| Různá pravidla závodů | čísla a přepínač na `Zavod`, viz bodování výš |
| Vyhodnocení 24h | celé pole dohromady, ale **do seriálu po kategoriích** |

## Pravidla seriálu od rozhodčího (22. 9. 2026)

Zdroj: Miloš Zvonař (YC Písek), *Pravidla pro výpočet pořadí po kategoriích
v Orlické sérii* (PDF), sešit *Pořadí Orlická série 2026-2.xlsx* po Poháru
Slunce a jeho zprávy Filipovi z 22. 9. 2026. V PDF jsou navíc dvě fotky
ručních listin Race Champagne 2024 (Colins YC) jako ukázka škrtání — pro
výpočet z nich nic neplyne.

**Co pravidla říkají:**

- Tři kategorie: do 7 m, nad 7 m, Race. **Regaty se bodují podle svých
  vlastních pravidel** (po kategoriích, celkově, dřevěné lodě…), do série se
  vždy dopočte pořadí v kategorii.
- Nízkobodový systém: 1. místo 0, 2. místo 1, …
- **Neúčast: tolik bodů, kolik je lodí ve třídě** — v sešitu to znamená lodí
  kategorie, které na zastávce byly. Sedí na všech zastávkách.
  Miloš to později upřesnil: „počet přihlášených lodí ve třídě plus 1". Je to
  **místo** za posledním jako v A5.2. Na seriálové stupnici, kde se od místa
  odečítá jedna, vychází přesně počet lodí, takže výpočet zůstává.
- **Diskvalifikace v regatě 20 bodů** (závažné porušení pravidel, nesplnění
  alternativního trestu nebo splnění bez svědka, dál podle ZPJ). Miloš k tomu:
  tresty dávají ZPJ, **body si „nějak vymyslel" a může to být špatně**.
  Filip: varianty si necháme navrhnout později. Do té doby platí 20.
- **24hodinovka: bonus** −1 / 0 / 1 / … Neúčast na ní bonus nemá (sešit:
  nad 7 m jelo osm lodí, nepřítomní mají 8).
- **Shoda po škrtech:** 1. počet prvních, druhých, … míst; 2. lepší umístění
  v poslední regatě, kterou obě lodě dokončily na bodovaném místě a žádné
  z nich se neškrtá.
- **Škrty** (zprávy): „4 odjeté rozjížďky – 1 škrtačka" potvrzuje pravidlo
  pro závod; „9 odjetých – 2 škrtačky" platí pro ročník.

**Jak je to v kódu:**

| Pravidlo | Kde |
|---|---|
| neúčast = lodí kategorie přihlášených do závodu | `SerieBodovani.BodyDoSerie`; kdo neúčast dostane, určují přihlášky do ročníku, počet účasti na zastávce |
| bonus 24hodinovky | `Zavod.PosunDoSerie` (−1), nový sloupec; nastavuje se importem |
| DSQ = 20 | `DSQ` ve **všech** rozjížďkách zastávky; příznak na účasti doplníme s rozhodčím (Filip, 22. 9.) |
| počet škrtů | `Serie.PocetSkrtu`, nový sloupec, výchozí 1, ročník 2026 má 2 |
| kódy v rozjížďce = přihlášených do závodu v kategorii + 1 (A5.2) | `Bodovani.BodyRozjizdky`; přihlášená je loď s jakýmkoliv výsledkem v závodě |
| rozstřel | `SerieBodovani.Rozstrel`: porovnává **umístění, ne body** — −1 ze 24hodinovky je první místo stejně jako 0 jinde |

API pořadí vydává navíc `kody` (DNC, DSQ) a `skrtnute` (indexy zastávek),
aditivně. Web škrtnuté zastávky přeškrtne a kód ukáže u čísla.

**Ověření:** `SerieTests` proti sešitu po Poháru Slunce. Součet sedí u všech
37 lodí, dva škrty u 34, pořadí po škrtu všude kromě pěti řádků:

- LUNA (−1, sešit 0), DEPRESSO (10, sešit 13), MICHELLE (32, sešit 36) —
  aritmetika v sešitu; CASSIOPEIA a SPRUNZEL se posunou za MICHELLE.
- **JOY a Charlotte III** mají po škrtech obě 7. Charlotte má jedno první
  místo, JOY žádné, takže podle pravidla vede Charlotte; sešit má JOY před ní.

Opravy dat od rozhodčího: JOY na FxCK Cancer má 2 (v sešitu prázdná buňka,
je to neúčast). Pohár Slunce nad 7 m má u neúčasti 15, správně 13 — „dvě
lodě přijely jen teď, už jsem je nechtěl ručně propisovat". Náš výpočet dává 13.

**Listina FxCK Cancer převedená do dat (22. 9. 2026).** Jediná zastávka,
kde máme obě strany skutečné: výsledkovou listinu rozjížděk
(`data/2026-fxck-cancer.json`) i sloupec v sešitu. `SerieTests` ji prožene
celým výpočtem a všech 19 lodí dá do seriálu přesně čísla ze sešitu.
Vyplavala přitom chyba: shodu v závodě rozhodoval nejlepší jednotlivý
výsledek a pak abeceda. SOCKA a FAR STAR III mají v Race obě 3 + 4, listina
i sešit dávají přednost SOCKA (lepší v poslední rozjížďce). Rozstřel
v závodě je teď podle ZPJ A8.1 a A8.2. Generátor bere u FxCK Cancer
rozjížďky z listiny, ostatní zastávky zůstávají vymyšlené.

**Ročník nanečisto** (`tools/gen-mock.py`) od 22. 9. skládá rozjížďky tak,
aby pořadí v kategorii na každé odjeté zastávce bylo **skutečné ze sešitu**
— rozhodčí na webu vidí svá čísla. Rozjížďky, časy a posádky zůstávají
vymyšlené. Radavská regata je zrušená, Pohár Slunce odjetý, loď SANDY
(v pozdějších sešitech není) vypadla.

**Dotaz na soulad se ZPJ (22. 9. 2026, odpoledne).** Miloš se ptal, kolik
dát za neúčast, aby to bylo v souladu s pravidly ČSJ. Navrhl jsem číst ročník
jako jeden závod a zastávky jako rozjížďky; pak by neúčast (DNC, ne DNS —
A10) měla podle A5.2 počet lodí přihlášených do ročníku, nad 7 m tedy 25.
Odpověď: **„přihlášených lodí ve třídě ne"** — ne do ročníku. Upřesněno
hned potom: **„musí to být podle přihlášených lodí do závodu"** — tedy počet
lodí kategorie přihlášených na tu zastávku, včetně těch, které nepřijely
(stavy zapsaná, potvrzená, nedostavila se, vyloučená; `Bodovani.PrihlasenaDoZavodu`).
Stejné číslo platí pro kódy v rozjížďce (A5.2). Sešit bral lodě, které
na zastávce byly; bez přihlášek na zastávku to jinak nešlo. **„Škrtání ano"** — při shodně špatných výsledcích se škrtá
dřívější (A2.1), v závodě i v seriálu. Rozstřel zůstává podle jeho znění,
ne podle A8.2 (to by bralo i škrtnutou poslední rozjížďku).

**Odpovědi rozhodčího na doplňující otázky (22. 9. 2026, WhatsApp):**

| Otázka | Odpověď |
|---|---|
| JOY před Charlotte III | „asi moje chyba" — platí výpočet, Charlotte je třetí |
| Zephyr na 24hodinovce | „asi nejel, moje chyba" — neúčast podle pravidla |
| ČERVENÉ CAFE, 20 bodů | „je podle platných pravidel, na příští rok upravíme" — diskvalifikace 20 platí pro 2026 |
| Od kolika zastávek dva škrty | „od devíti, co bylo dřív, neřešit" — `Serie.PocetSkrtu` = 2 |
| Vánoční regata | zrušená a od 23. 9. 2026 **v ukázkových datech vůbec není**: termín nikde zapsaný není a vymýšlet ho nebudeme — viz *Termínová listina 2027* |
| LUNA −1, DEPRESSO 10, MICHELLE 32 | platí výpočet, v sešitu chyba |

**Zbývá:** seznam lodí přihlášených na zastávky, které nepřijely, a dvě nové
lodě z Poháru Slunce (které, jaká kategorie). Miloš na to teď nemá čas;
Filip: „až budeš vědět, napiš a necháme to dojet". Body za tresty se upraví na ročník 2027.

## Co ukázala první skutečná směrnice

Zdroj: *Speciální plachetní směrnice — O pohár Vltavy 2026*, Marina Orlík,
5. 9. 2026. Pořadatel Plachtič z Vltavy, hlavní rozhodčí Miloš Zvonař.
První doklad z provozu, ne z doslechu.

**Potvrzuje, co plán předpokládal:**

- Nízkobodový systém, výslovně jmenovaný.
- Zastávku pořádá cizí subjekt a má vlastní ředitele závodu.
- Vytrvalostní závod je „dálková plavba" — jedna rozjížďka, žádné škrty.
- Dvě úrovně vyhodnocení. Směrnice říká doslova, že *„pořadí do Orlické série
  bude dopočteno"* — závod má vlastní výsledek a do poháru se z něj teprve
  odvozuje. Přesně proto jsou na `Zavod` dvě sady polí.

**Co je nové a plán to nepokrýval:**

1. **Závod má vlastní kategorie, které se sérii nerovnají.** Tenhle má
   „celkové pořadí" a „dřevěné lodě" — dřevěná loď není kategorie seriálu,
   je to skupina pro ceny na téhle jedné zastávce. Přesouvá to položku
   *Kategorie na jednotlivý závod* z hypotézy mezi pozorované potřeby.

   Nedělá se teď: pro veřejné čtení i bodování stačí kategorie ze série
   a závodní skupiny jsou zatím věc vyhlašování cen, ne dat.

2. **Ředitel závodu není rozhodčí.** Směrnici podepisují oba a je to jiný
   člověk. Plán má roli `Rozhodčí`, ale pořadatele bere jako text na závodě.
   Až budou role ostré, jsou to dvě různé funkce v rozsahu jedné zastávky.

3. **Oficiální vývěska je dnes fyzická tabule.** Směrnice odkazuje na
   „informační tabuli ZK". To je částečná odpověď na otevřenou otázku, jestli
   má být appka oficiální vývěskou: dnes není a nic na ní nestojí. Změnit to
   může jedině plachetní směrnice, ne my.

4. **Zdrojové dokumenty jsou lidské a chybují.** Tenhle má v hlavičce termín
   5. 9. 2026 a v časovém programu „Sobota 6.9.2025" — jiný rok i den.
   Import proto nesmí data tiše dopočítávat ani opravovat; co je v rozporu,
   patří ukázat člověku.

## Termínová listina 2027 (23. 9. 2026)

Zdroj: *Orlická série 2027 — Termínová listina* (PDF od rozhodčího, jedna
strana). Spolu s ní dorazila znovu *Pravidla pro výpočet pořadí po
kategoriích v Orlické sérii* — **tentýž dokument, který plán zaznamenal
22. 9. 2026**, beze změny. Nové je jen to, že obě fotky ručních listen Race
Champagne 2024 (Colins YC, 26. 9. 2024) jsou vedené **po třídách lodí**
(BAVARIA 41S, ELAN E4) a mají sloupce `1.R`–`8.R`, `body celkem`, `body
úprava`, `Pořadí`. Je to nezávislý doklad, že i cizí pořadatel vede listinu
jako rozjížďky, součet, úpravu o škrt a teprve pak pořadí — tedy přesně
tvar, který drží `Zavod`.

**Kalendář 2027:**

| # | Regata | Termín | Start | Typ | Pořadatel |
|---|---|---|---|---|---|
| 1 | Jarní vítr | 15. 5. | Marina Orlík | dálková plavba | Marina Orlík |
| 2 | Radavská regata | 26. 6. | YCPK Radava | okruhový | Yacht club Písek YCPK |
| 3 | Dvacetičtyřhodinovka | 9. 7., 19:00 | Marina Orlík | maraton 24 h | Jacht servis Novák s podporou YC Corona |
| 4 | Vánoční regata | 24. 7. | Surf & Ski Trhovky | dálková plavba | Jacht servis & Wake-surf.cz |
| 5 | Izolepa cup | 31. 7. | Marina Orlík | okruhový, „počítá se první rozjížďka" | Colins yacht club CYC |
| 6 | FxCK CANCER regata | 14.–15. 8. | Marina Orlík | okruhový | Sport Eli & Cancer team |
| 7 | Radavský pohár | 28. 8. | YCPK Radava | okruhový | Yacht club Písek YCPK |
| 8 | O pohár Vltavy | 4. 9. | Marina Orlík | dálková plavba | Roman Vagenknecht & plachtiči z Vltavy |
| 9 | Pohár Slunce | 18. 9., 10:00 | Marina Orlík | maraton 8 h | Jacht servis Novák s podporou YC Corona |

**Co potvrzuje:**

- **Devět zastávek a tatáž sestava jako 2026**, ve **stejném pořadí**.
  Seriál má stabilní kostru, ročník se nepřeskládává.
- **Sezóna je jedno léto**, tady 15. 5. – 18. 9. Termíny 2027 jsou proti
  2026 posunuté o tři až osm týdnů později, takže datum zastávky je vlastnost
  ročníku, ne seriálu — kalendář se musí zadávat po ročnících, což model
  dělá.
- **Pořadatel je cizí subjekt a mění se.** Tři různí pořadatelé jedné
  zastávky napříč dvěma roky nejsou výjimka, jsou pravidlo. Potvrzuje to
  `Poradatele` jako samostatný řez a ne text v závodě.
- **Závod má jednu ze čtyř podob** — okruhový, dálková plavba, maraton 24 h,
  maraton 8 h. Typ řídí počet rozjížděk a tím i škrt.

**V čem se rozešla s tím, co o ročníku 2026 tvrdil `tools/gen-mock.py`**
(stav před 23. 9. 2026; co se z toho opravilo, je hned pod tabulkou):

| Regata | Mock 2026 tehdy | Listina 2027 |
|---|---|---|
| Jarní vítr | YC Orlík, okruhový, 4 rozjížďky | Marina Orlík, **dálková plavba** |
| Radavská regata | LK Radava | **Yacht club Písek YCPK** |
| 24hodinovka | YC Orlík | **Jacht servis Novák + YC Corona**, start v 19 h |
| Vánoční regata | YC Orlík, **12. 12.**, fun, devátá | **24. 7.**, dálková plavba, **čtvrtá** |
| Izolepa | YC Orlík, do poháru jde **druhá** rozjížďka | Colins YC, „počítá se **první** rozjížďka" |
| FxCK Cancer | Marina Orlík, jednodenní | **Sport Eli & Cancer team**, **dvoudenní** |
| Radavský pohár | Yacht Club Písek ✓ | Yacht club Písek YCPK ✓ |
| O pohár Vltavy | Plachtič z Vltavy ✓ | Roman Vagenknecht & plachtiči z Vltavy ✓ |
| Pohár Slunce | SK Popovice, okruhový, 4 rozjížďky | **Jacht servis Novák + YC Corona**, **maraton 8 h** |

**Ukázkový ročník 2026 se tím přepsal na třech místech.** Listina sama
o roce 2026 nevypovídá, ale Filip k ní doplnil, co platí:

| Zastávka | Bylo | Je | Proč |
|---|---|---|---|
| Jarní vítr | okruhový, 4 rozjížďky, škrt 1 | `dálková plavba`, 1 rozjížďka, škrt 0 | Filip potvrdil typ z listiny |
| Pohár Slunce | okruhový, 4 rozjížďky, škrt 1 | `maraton 8 h`, 1 rozjížďka, škrt 0 | maraton jede jednu rozjížďku |
| Vánoční regata | 12. 12., `fun`, devátá | **v mocku není** | termín nikde zapsaný není |

Obě opravy ruší škrt v závodě, kde není z čeho škrtat — dálková plavba
i maraton jedou jednu rozjížďku. Pořadí v kategorii ze sešitu tím zůstává
nedotčené: s jednou rozjížďkou se pořadí v cíli rovná pořadí v kategorii.

**Vánoční regata z ukázkových dat vypadla.** Sešit ji mezi devíti zastávkami
ročníku 2026 vede, ale její termín neexistuje nikde: prosinec byl odhad podle
názvu (listina 2027 ji má 24. 7., takže vánoční není) a červen zase odhad
podle pořadí v sešitu. „Někdy v létě, ale jestli v plánu není, tak ji tam
nedávej" — Filip, 23. 9. 2026. **Ukázkový ročník má proto osm zastávek, ne
devět**, a `KontraktTests` to říkají i s důvodem. Devět zastávek dál platí
o ročníku 2026 jako takovém; rozdíl je v tom, co si smíme dovolit zobrazit.

**Dálková plavba má jedno jméno.** Mock jí u O poháru Vltavy říkal
`vytrvalostní`, jenže jeho vlastní směrnice i listina 2027 píšou „dálková
plavba". Se třemi zastávkami téhož typu by web ukazoval dva různé štítky
pro tutéž věc, tak je sjednocený.

**Úvodní článek si počet regat bere z kalendáře.** Tvrdil „devět regat od
dubna do prosince" a že ročník „končí Vánoční regatou" — po jejím vyřazení
by to byla nepravda v textu vedle správné tabulky. Teď se počet i krajní
zastávky dopočítají; věty jsou přestavěné na první pád, protože „končí
Vánoční regatou" se u každého názvu skloňuje jinak.

**Odpovědi (Filip, 23. 9. 2026):**

| Otázka | Odpověď | Co z toho v kódu |
|---|---|---|
| Platily typy z listiny i v roce 2026? | **Jarní vítr je dálková plavba**; **maratony jedou jednu rozjížďku** | Jarní vítr a Pohár Slunce přepsané, obojí jedna rozjížďka a škrt 0 |
| Izolepa: první, nebo druhá rozjížďka? | **„První" znamená první na vodě**, běh pro míčky jde napřed a nepočítá se | beze změny — `doSerie` na druhé v pořadí je totéž pravidlo |
| Kdy se v roce 2026 jela Vánoční regata? | „někdy v létě, ale jestli v plánu není, tak ji tam nedávej" | zastávka z mocku vyřazená |

**Zbývá:** pořadatelé. Sedm z devíti se mezi mockem a listinou liší a žádný
z nich potvrzený není — u ročníku 2026 zůstávají tak, jak byli.

### Ročník 2027 jako kalendář

`data/2027-kalendar.json` je listina přepsaná do importního tvaru: devět
zastávek ve stavu `Planovany`, tři kategorie, dva škrty a **prázdné seznamy
lodí, osob a přihlášek**. Nahrává se přes `POST /import/serie` jako každý
jiný ročník; `2027` je jiný slug než `2026-nanecisto`, takže si ročníky
nesahají. Ročník je v souboru **publikovaný** — na rozdíl od mocku jsou to
skutečná data a kalendář má být vidět dřív, než sezóna začne. Hlídají ho
`KontraktTests`: platný vstup, nic než termíny, chronologie a pořadí.

**Co se do modelu nevešlo** — tři údaje z listiny nemají kam:

| Údaj | Proč ne |
|---|---|
| místo startu (Marina Orlík, YCPK Radava, Surf & Ski Trhovky) | `Zavod` pole pro místo nemá |
| čas startu (24hodinovka v 19:00, Pohár Slunce v 10:00) | čas je na rozjížďce a ta vzniká až na vodě |
| „u Izolepy se počítá první rozjížďka" | je to `DoSerie` na rozjížďce, tedy taky až po závodě |

Místo startu je z nich jediné, co je vlastnost zastávky a ne jejího průběhu.
Zatím to nestaví za sloupec navíc: pořadatel bývá tentýž subjekt a jinde než
na Orlíku se nejede. Až přibude druhá marina u téhož pořadatele, je to
jednořádková migrace.

**Kalendář bez lodí byl pro web nový stav.** Stránka ročníku ukazovala
samotný nadpis *Přihlášené lodě* a pod ním nic, protože každý dosavadní
ročník lodě měl. Doplněný prázdný stav je stejný jako u kalendáře.
`tools/fake-api.py` proto bere ročník argumentem — jinak se soubor, který
ještě není v databázi, nedá na webu vidět (`.claude/launch.json`, cíl
`fake-api-2027`).

## Co říkají skutečná data

Zdroj: dva sešity *Pořadí Orlická série 2026* od rozhodčího, zachycující
tutéž sezónu po šesti a po sedmi závodech. Rozdíl mezi nimi prozradí víc
než jeden sešit sám.

**Potvrzeno:**

- **Tři kategorie**, ne čtyři: `pořadí do 7m`, `pořadí nad 7m`, `RACE`.
  Neověřená stopa z článku o čtyřech kategoriích tedy neplatí.
- **Devět zastávek v ročníku 2026:** Jarní vítr, Radavská regata,
  24hodinovka, Vánoční regata, Izolepa, FxCK Cancer, Radavský pohár,
  O pohár Vltavy, Pohár Slunce. Ne dvanáct.
- **Lodě se vedou jménem**, bez čísla plachty. Import páruje stejně —
  odpovídá to tomu, jak s daty zachází rozhodčí.
- **Rozjížďky se zapisují po kategoriích.** Ruční zápis z vody má tři
  sloupce (DO 7M, NAD 7M, RACE), každý s vlastním pořadím a víc rozjížďkami.

**Závod se vyhodnocuje dvakrát najednou.** Výsledková listina má sloupce
*Celkové pořadí* i *Pořadí kategorie*, a to pro každou rozjížďku zvlášť.
Nejde tedy o volbu mezi celým polem a kategoriemi — počítá se obojí a každé
slouží k něčemu jinému: celkové pořadí pro vyhlášení závodu, pořadí
v kategorii pro seriál.

**Škrtá se jeden nejhorší závod** (stav sešitu po pěti odjetých; od 22. 9. 2026 jsou škrty dva). Tím je zodpovězená první otevřená otázka.
Sloupec „Body přepočet" odpovídá součtu bez nejhoršího výsledku: PEZI má
0+12+1 = 13 a přepočet 1, tedy bez dvanáctky; M1 má 44 a přepočet 31, tedy
bez třináctky.

**Co z dat čistě nevycházelo a bylo potřeba se zeptat** — všechny tři body
zodpovězené 22. 9. 2026, viz *Pravidla seriálu od rozhodčího* a *Zodpovězeno*:

1. **24hodinovka je bonusová, ne násobená.** *Potvrzeno 22. 9. 2026
   pravidly rozhodčího.* Filip slyšel, že „se počítá dvakrát". Data ale ukazují posun celého pole o jedničku dolů, ne násobek:
   vítěz −1, druhý 0, třetí 1 — a stejně ve všech třech kategoriích.

   Koeficient 2 by dal druhému 2 body a osmému 14; bonus mu dá 0 a 6.
   V seriálu je to propastný rozdíl, takže se čekalo na rozhodčího — bonus
   **potvrdil 22. 9. 2026** (viz *Pravidla seriálu od rozhodčího*).

   Není to `KoeficientDoSerie` — to pole násobí. Je to samostatný posun na
   závodě, **naprogramovaný 22. 9. 2026**: `Zavod.PosunDoSerie`
   (`Features/Zavody/Zavod.cs`, migrace `PravidlaSerialu`), výpočet ho
   přičítá k místu (`BodyDoSerie`) a endpoint pořadí ho předává
   (`PoradiAsync`). Neúčast bonus nemá; obojí drží `BodovaniTests` —
   `Na_24hodinovce_ma_vitez_minus_jedna` a `Neucast_na_24hodinovce_bonus_nema`.
2. **Několik řádků škrtu neodpovídá.** LUNA i MAMBA mají přepočet vyšší,
   než by drhnutí nejhoršího dalo. Je na −1 zvláštní pravidlo, nebo je to
   překlep? *Vysvětleno 22. 9. 2026:* ročník škrtá **dva** závody, ne jeden.
   S dvěma škrty sedí MAMBA, SULA i FILOZEP; zbylé neshody jsou překlepy
   v sešitu (viz *Pravidla seriálu od rozhodčího*).
3. ~~**ČERVENÉ CAFE má ve 24hodinovce 20.**~~ **Vysvětleno 22. 9. 2026,
   a jinak, než stojí níž:** podle pravidel rozhodčího je to **diskvalifikace
   v regatě za pevných 20 bodů**. SPRUNZEL má stejnou dvacítku z Poháru
   Slunce. Úvaha níž (místo za posledním z celého pole) je tím vyvrácená;
   nechávám ji tu jako doklad, jak snadno se ze samotného čísla vyčte špatný
   původ. **Dořešeno 22. 9. 2026:** Filip 8. 9. slyšel, že ČERVENÉ CAFE
   „odstoupila", sešit ji ale vede jako diskvalifikovanou — a rozhodčí
   dvacítku potvrdil jako „podle platných pravidel" (viz *Odpovědi rozhodčího
   na doplňující otázky*), takže platí sešit. Kód s ní tak zachází: v sešitu
   rozhodčího je ta zastávka `DSQ` za 20 bodů
   (`data/2026-poradi-rozhodci.json`, záznam ČERVENÉ CAFE) a prožene ji test
   `SerieTests.Dvacitka_za_diskvalifikaci_se_da_skrtnout`.

   Původní úvaha:
   24hodinovka se jede a vyhodnocuje jako **jeden celek přes celé pole**
   (Filip, s výhradou „tuším"). Odstoupivší loď proto dostala místo za
   posledním z celé flotily, ne ze své kategorie — odtud dvacítka.

   Do seriálového sloupce se pak to číslo opsalo tak, jak bylo, protože loď
   s kódem žádné **pořadí v kategorii** nemá a nebylo co přepočítat. Není to
   trest ani překlep: je to místo, kde ruční přepočet nemá pravidlo.

   **Rozhodnutí, které z toho plyne pro počítání:** i u závodu hodnoceného
   jako celé pole musí lodě s kódem dostat do seriálu hodnotu odvozenou
   z **jejich kategorie**, ne z celkového pořadí. Jinak jeden odstup zničí
   celý ročník — dvacítka v seriálu je víc než součet čtyř běžných závodů.
   **Takhle to kód počítá**: pořadí se dělá uvnitř kategorie
   (`VysledkyZavodu` ve `Features/Bodovani/Bodovani.cs`) a do seriálu jde
   pořadí mínus jedna (`BodyDoSerie`); drží to test
   `Lod_s_kodem_dostane_do_serie_poradi_ze_sve_kategorie` v `BodovaniTests`.

   **A je to nejlepší doklad, proč tabulka nestačí.** V Excelu není kam
   napsat, že loď *odstoupila*; zbylo po ní jen číslo a jeho původ se musí
   luštit zpětně. Model drží `PoradiVCili` a `Kod` odděleně, takže „RET"
   zůstane zapsaný jako fakt a body se z něj počítají. Za rok se nikdo
   nebude ptát, odkud se vzala dvacítka.

**A hlavní důvod, proč tenhle projekt vzniká:** v sešitu má vzorec **jediný
sloupec** — `Body` jako `SUM(B:J)`. `Pořadí`, `Body přepočet` i `Pořadí
přepočet` jsou psané rukou. Škrt i seřazení tedy dnes dělá člověk v Excelu
u každé změny znovu, pro tři kategorie zvlášť. To je přesně ta práce, kterou
**počítání z fáze 2 převzalo** — viz *Fáze 2 krok za krokem — hotovo* níž.

### Fáze 3 — co stojí a co zbývá

Kostra appky v `app/` (Expo, expo-router) a čtyři obrazovky: ročníky,
kalendář, průběžné pořadí, zastávka s výsledky nebo se seznamem přihlášených
lodí. Barvy má appka stejné jako web, protože je to jeden produkt.

| Zbývá | Proč to ještě není |
|---|---|
| ~~Vyzkoušet na skutečném telefonu~~ | hotovo 8. 9. 2026 — `npm run telefon` |
| ~~Sdílený klient z OpenAPI~~ | hotovo 8. 9. 2026 — `packages/api-client/generuj.sh` |
| ~~Ikona a splash~~ | hotovo 8. 9. 2026 — vlastní ikona místo šablony („Ikona je značka závodu"); logo v křivkách 15. 9. 2026, `app/assets/images/` a `app/app.json` |
| ~~Vydání (APK)~~ | hotovo 8. 9. 2026 — `npm run apk`; iOS odloženo, viz níž |

**Podoba tabulek čeká na rozhodčího, neladí se dopředu.** Filip, 8. 9. 2026:
až dorazí, jak se pořadí doopravdy počítá, bude se doplňovat počítání
i to, co se kde zobrazuje. Ladit rozložení dřív znamená stavět na pěti
dohadech (bonus u 24hodinovky, pořadí kódů, škrt, neúčast, koeficient) —
a překreslovat pak obojí, jen podruhé dráž.

**Čtyři z těch pěti rozhodčí 22. 9. 2026 zodpověděl a jsou v kódu:** bonus
u 24hodinovky (`Zavod.PosunDoSerie`), kódy podle ZPJ A5.2 — s výhradou, že
`RDG` zůstává za posledním (`BodyRozjizdky`) —, škrty jako
číslo na ročníku (`Serie.PocetSkrtu`, výchozí 1, ročník 2026 má 2) a neúčast
z přihlášených do závodu. **Nejistý zůstává koeficient**, a kromě něj hodnota
20 za diskvalifikaci, kterou si rozhodčí podle vlastních slov „nějak vymyslel"
a která se upraví na ročník 2027.

Co je hotové, tedy **stačí, že je čitelné a pravdivé**; hezké bude, až bude
co ukazovat. Otevřené u bodování zůstávají **koeficient** a **dvacítka za
diskvalifikaci** (pracovní hodnota, upraví se na ročník 2027); u protestů
čekají odpovědi rozhodčího a místo pro číslo u výsledku.

**Účet u Applu se zatím neplatí.** Filip, 8. 9. 2026: 99 $ ročně je moc na
to, aby si člověk jen hrál. Appka tedy zůstává v Expo Go na vlastním telefonu
a pro ostatní se počítá s Androidem, kde je instalace APK zdarma. Zaplatí se
to ve chvíli, kdy o appku bude zájem — tehdy to bude výdaj proti něčemu,
ne do prázdna.

Co z toho plyne pro pořadí prací: **push upozornění se dají vyvíjet jen na
Androidu**, protože na iOSu potřebují development build a ten bez placeného
účtu nevznikne. Fáze 7 se tím nezastaví, jen začne na druhé platformě, než
bylo v plánu.

**Datum se v appce formátuje ručně.** `toLocaleDateString` závisí na tom,
co má telefon v sobě, a Hermes nemusí mít plné Intl — je to tatáž past jako
alpine bez ICU na serveru. Deset názvů měsíců je levnější než závislost na
prostředí.

### Fáze 2 krok za krokem — hotovo

| # | Krok | Hotovo, když |
|---|---|---|
| 2.1 | ~~Body závodu a pořadí seriálu jako čisté funkce~~ | hotovo; `Bodovani.cs` a `Serie.cs` |
| 2.2 | ~~Testy proti sešitu rozhodčího~~ | hotovo; součet sedí na 37 lodích z 37, `SerieTests` |
| 2.3 | ~~Testy pravidla pro kódy a škrtů~~ | hotovo; `BodovaniTests` proti listině FxCK Cancer 2026 |
| 2.4 | ~~`GET /serie/{slug}/poradi`~~ | hotovo; obě čísla, jen publikovaná kola poháru ve stavu `Odjety` (`PoradiAsync`) |
| 2.5 | ~~Body závodu počítá server~~ | hotovo; web je už nesčítá, jen ukazuje |
| 2.6 | ~~Stránka průběžného pořadí~~ | hotovo; jméno lodi a body ukotvené i na telefonu |

**Co zůstávalo na rozhodčím** — bonus u 24hodinovky, pořadí kódů za `DNF`
a `DNS`, řádky, které sešitu neodpovídaly, a co znamená neúčast na zastávce —
**zodpověděl 22. 9. 2026** (oddíl *Pravidla seriálu od rozhodčího*); u
neodpovídajících řádků platí výpočet a chyba je v sešitu. Na rozhodčím dnes
zůstává hodnota 20 za diskvalifikaci, seznam lodí přihlášených na zastávky,
kam nepřijely, a dvě nové lodě z Poháru Slunce. Nic z toho se nedopočítává —
počítá se podle pravidla a rozdíl se drží na očích.

### Fáze 6 — blog a novinky

Hotové 9. 9. 2026: model `Clanek`, rozšíření importu, veřejné čtení a stránky
na webu. Co zbývá, je **psaní** — na to je potřeba administrace z fáze 5.
Do té doby se články nahrávají importem stejně jako výsledky a demo obsah
vyrábí `tools/gen-mock.py`.

**Jedna entita, dvě úrovně.** Článek má vždycky `SerieId` a volitelně
`ZavodId`. Vypadá to jako duplicita — závod svou sérii zná — ale je to
jediné místo, odkud se odvodí právo psát: pořadatel Radavské regaty smí psát
na stránku Radavské regaty a nikam jinam. Novinky ročníku se navíc načtou
jedním dotazem bez spojení přes závody.

**Adresa je vždycky `/serie/{serie}/novinky/{clanek}`**, i u článku zastávky.
Slug je unikátní v rámci ročníku, ne závodu, takže odkaz přežije, když se
článek k zastávce dodatečně připne nebo od ní odpojí.

**Tělo je prostý text**, odstavce oddělené prázdným řádkem. Markdown by
znamenal renderer na webu i v appce a rozhodnutí, co z něj povolit; HTML
sanitizaci cizího vstupu. Až bude potřeba víc, je to aditivní sloupec
s formátem — ne přepis toho, co je uložené.

**Články se importem nemažou**, na rozdíl od výsledků a účastí. Uvnitř
závodu je soubor úplná pravda, u blogu ne: až bude psát pořadatel
v administraci, import ročníku o jeho článcích vědět nebude a smazal by je.

**Nepublikovaná zastávka schová i svůj blog.** Bez toho by pozvánka
prozradila závod, který ročník ještě nezveřejnil.

| Zbývá | Proč to ještě není |
|---|---|
| ~~Psaní článků v administraci~~ | hotovo 11. 9. 2026 — `/sprava/{serie}/clanky` |
| ~~Fotky v článku~~ | hotovo 16. 9. 2026 — jeden hlavní obrázek na článek, viz *Fotky v R2* |
| ~~Pořadatel jako záznam, ne text~~ | hotovo 15. 9. 2026, viz *Pořadatel jako záznam* níž; vlastní obrázek 16. 9. 2026 |

### Pořadatel jako záznam

**Hotové 15. 9. 2026.** Filip chtěl u zastávky odkaz na web pořadatele
(v nové kartě) a medailonek: kontakt, mapku, popis a obrázek. Příklad:
Yacht Club Písek, `https://yachtclubpisek.cz/`.

| Kus | Kde |
|---|---|
| Entita, pravidla (web, kontakt, souřadnice, kdo smí) — čisté funkce | `Features/Poradatele/Poradatel.cs` (`Medailonek`) |
| Přiřazení podle jména, čtení a zápis | `Features/Poradatele/PoradateleSprava.cs` |
| `GET`/`PUT /sprava/serie/{serie}/poradatele/{poradatel}` | `Features/Poradatele/PoradateleEndpoints.cs` |
| Medailonek na stránce zastávky i akce | `web/app/medailonek.tsx` |
| Obrazovka `/sprava/{serie}/poradatele/{poradatel}`, odkaz z kalendáře | `web/app/sprava/[serie]/poradatele/` |

Rozhodnutí (Filip, 15. 9. 2026):

1. **Vlastní záznam, společný všem ročníkům.** YC Orlík pořádá čtyři
   zastávky a medailonek se píše jednou. `Zavod.PoradatelId` vede na
   záznam, `Zavod.Poradatel` zůstává jako kopie jména kvůli appce na
   telefonech a importu.
2. **Upravuje rozhodčí ročníku, nebo organizátor zastávky, kterou klub
   pořádá** (správce pokrývá obojí). Záznam je sdílený, takže organizátor
   Izolepy upraví medailonek YC Orlík i u Jarního větru — vědomá cena;
   obrazovka vypisuje, kde všude se změna projeví.
3. **Mapka je odkaz, ne vložená mapa.** Ukládají se souřadnice, web z nich
   skládá odkaz na Mapy.com a OpenStreetMap. Žádné cizí požadavky, žádný
   souhlas, žádný javascript.
4. **Kontakt: jméno, e-mail, telefon, adresa — jen vyplněné.** Jméno
   a telefon jsou osobní údaje; obrazovka to u polí říká.
5. **Obrázek.** Bez vlastního je u medailonku kurátorská fotka z Orlíku
   od Jiřího Tašla, vybraná podle klíče klubu a jen s kreditem (není to
   fotka klubu). Vlastní obrázek se nahrává od 16. 9. 2026, viz *Fotky
   v R2*; medailonek jen s ním už se na webu ukáže.

**Pořadatel vzniká ze jména, ne vlastním formulářem.** Kalendář i import
posílají text jako dřív a `PoradateleSprava.PriradAsync` k němu najde, nebo
založí záznam. **Páruje se podle slugu**, takže „YC Písek" a „yc pisek" jsou
týž klub a text na zastávce dostane jméno záznamu. Jiné jméno v kalendáři
přiřadí jiného pořadatele; **přejmenovat klub jde jen v medailonku** — a to
přepíše jméno na všech jeho zastávkách a změní slug. Přejmenovat na jméno
existujícího klubu nejde: sloučení je rozhodnutí o zastávkách, dělá se
v kalendáři.

**Adresu webu hlídá API, ne web.** Jde do `href`, takže se ukládá jen
`http`/`https`; `javascript:` a spol. neprojdou, bez schématu se doplní
`https://`. Web to kontroluje ještě jednou, než odkaz vypíše.

**Import medailonek nenese ani nepřepisuje.** Píše se v administraci
a nahrání ročníku by ho jinak smazalo — stejný důvod, proč import nemaže
články.

**Migrace naplnila záznamy ze stávajících jmen.** Slug v SQL (`translate`
s českými znaky, protože `unaccent` na serveru být nemusí) musí vycházet
stejně jako `Medailonek.Slug`; ověřeno na produkci, zastávky mají záznam.

**Medailonek se ukáže, jen když má co říct nad rámec jména.** Samotné jméno
stojí v podtitulku; když medailonek obsah má, jméno vede na něj (`#poradatel`).

**Radavský pohár pořádá Yacht Club Písek**, ne LK Radava (Filip, 15. 9.
2026). Opraveno v `tools/gen-mock.py`; Radavská regata zůstává u LK Radava.
Na produkci se to projeví přiřazením v kalendáři, nebo dalším importem
ročníku.

**Radavský pohár se jel 29. 8. 2026 a měl čtyři rozjížďky** (ruční startovní
listina od rozhodčího, CTL 260001, ředitel Štěpán Záruba; potvrzeno
23. 9. 2026). V datech byl 15. 8. a tři rozjížďky — a právě ty tři byly
důvod, proč sešit vypadal, že škrtá v rozporu s pravidlem „škrtá se od
čtyř". Škrt byl správně, chyběla rozjížďka. Pořadí z listiny se se sešitem
shoduje ve všech třech třídách, včetně ručně dopsané Sendy; u kajutových
lodí sedí i body 0 / 2 / 6, které dávají smysl jen se čtyřmi rozjížďkami
a jedním škrtem.

Zbytek listiny (čísla plachet, jména kormidelníků) do mocku nejde: ročník
„nanečisto" je veřejný a jsou to skutečná jména lidí. Pořadí v jednotlivých
rozjížďkách u tříd Race a nad 7 m je na fotce přepisované a nečitelné;
kdyby se přečetlo, patří do `data/` jako výsledková listina vedle
`2026-fxck-cancer.json`, ne do generátoru.

**Demo obsah je vymyšlený, ale nehádá.** Zpráva ze zastávky si bere vítěze
z vygenerovaných výsledků, aby si text s tabulkou neodporoval — rozpor mezi
článkem a čísly vypadá jako chyba webu, ne jako ukázka. Nejsou v něm žádné
citace ani jména lidí: jména zastávek a pořadatelů skutečná jsou, takže by
se text dal číst jako tvrzení o tom, co se doopravdy stalo.

### Fáze 4 — identita a role

**Zitadel poběží na vlastním stroji.** Filip, 9. 9. 2026. Nic neodtéká ven
a nad rámec CX23 to nic nestojí; cenou je půl až jeden gigabajt paměti na
stroji, kde už běží Traefik, Postgres, Seq, uptime a dvě aplikace, a to,
že upgrady Zitadelu jsou naše starost.

Hotové 9. 9. 2026, **všechno nezávislé na poskytovateli**:

| Co | Kde |
|---|---|
| `Uzivatel` s vlastním `Guid` | nikdy `sub` z tokenu, pravidlo platformy č. 5 |
| `UcetVazba` — `(issuer, subject) → UserId` | unikátní index nad **dvojicí**, ne nad subjektem |
| `Opravneni` — role v rozsahu | tvar shodný s `Clanek`: série vždy, závod volitelně |
| `Prava.Smi` | čistá funkce, sedm testů bez databáze |
| `Uzivatele` | překlad přihlášení na interní účet, pět integračních testů |

**Vazeb může být na uživatele víc.** Po přechodu na jiného poskytovatele se
přidá nová k témuž `UzivatelId` a stará se nechá být — historie oprávnění
i osob zůstane nedotčená. To je celý smysl té tabulky.

**Účet vzniká při prvním přihlášení.** Pozvat člověka znamená dát mu roli,
ne vyrobit mu předem účet, o kterém neví. Uživatel bez jediného oprávnění
nesmí nic nad rámec nepřihlášeného čtenáře, takže samo založení nic neotevírá.

**Rozhodčí není stupeň mezi editorem a správcem.** Editor nesmí schvalovat
a rozhodčí sám o sobě nesmí zadávat; správce má obojí, protože ve svém
rozsahu smí všechno. Kdyby rozhodčího pokrývala „vyšší" role, znamenalo by
schválení výsledku jen to, že ho někdo smí zapsat — a kontrola by ztratila
smysl. Hlídá to `PravaTests`.

**Čtenář se neuděluje.** Je to každý, i nepřihlášený, takže odpověď na něj
nesmí záviset na obsahu tabulky. Napsané to bylo nejdřív obráceně a našel
to test: prázdný seznam práv znamenal „nesmí ani číst".

**Dokončeno 9. 9. 2026.** Zitadel běží na `ucty.klihovka.cz` jako součást
stacku platformy, web má přihlášení a API ověřuje podpisy tokenů.

| Kus | Kde |
|---|---|
| Zitadel ve stacku | `platform/stack/docker-compose.yml`, postup v [ZITADEL.md](https://github.com/file-pb/platform/blob/main/runbooks/ZITADEL.md) |
| Ověřování tokenu | `Features/Identita/Poskytovatel.cs` |
| `GET /ja` | kdo jsem a co smím; při prvním přihlášení účet založí |
| Přihlášení na webu | `web/lib/oidc.ts`, cesty `/prihlaseni`, `/prihlaseni/zpet`, `/odhlaseni` |
| Profil v hlavičce | `web/app/profil.tsx`, na `<details>` — bez javascriptu |

**Dvě věci, které se budou opakovat u každé další aplikace** a stály čtyři
kola nasazení (rozbor je v [POUCENI.md](https://github.com/file-pb/platform/blob/main/docs/POUCENI.md), poučení 36):

1. **Aplikace musí mít *Auth Token Type* `JWT`.** Výchozí `Bearer Token` je
   neprůhledný řetězec, který se nedá ověřit podpisem.
2. **Profil se čte z `userinfo`, ne z tokenu.** Přístupový token jméno ani
   e-mail nenese; jsou v ID tokenu, a ten patří klientovi, ne API.

| Zbývá | Proč to ještě není |
|---|---|
| Udělování rolí | fáze 5, viz níž |
| Přihlášení v appce | tentýž tok s PKCE, ale s obnovovacím tokenem; na telefonu se sezení nedrží v cookie |

### Čím pokračovat ve fázi 5

**První krok je kuře a vejce a má navržené řešení.** Nikdo nemá jediné
oprávnění, takže se za přihlášení nikdo nedostane — a obrazovka, která
oprávnění uděluje, sama roli správce vyžaduje.

Návrh: endpointy `/sprava/serie/{slug}/opravneni` (výpis, udělení, odebrání)
vyžadují `Spravce` v té sérii, **s jednou výjimkou**. Udělení prvního
správce projde i na importní token — ale **jen dokud v té sérii žádný
správce není**. Bootstrap se tím sám zavře: první správce tu cestu zamkne
za sebou.

Proč importní token a ne nové tajemství: nové by se muselo vyrobit na
serveru, a tenhle už existuje a chrání zápis srovnatelné váhy (přepsání
celého ročníku). Je to vědomé rozšíření jeho významu, ne nedopatření —
proto ta podmínka, která ho po prvním použití vypne.

**Uděluje se podle e-mailu, ne podle identifikátoru.** Účet ale vzniká až
prvním přihlášením, takže komu se ještě nikdy nepřihlásil, roli dát nejde
a endpoint to řekne. Zvací tok je vlastní věc a dělat ho teď by znamenalo
řešit rozesílání pošty dřív než administraci samotnou.

**Hotové a zapojené 9. 9. 2026.** Endpointy `/sprava/serie/{slug}/opravneni`
běží — výpis, udělení, odebrání — a s nimi i bootstrap na importní token.

| Kus | Kde |
|---|---|
| Překlad slugů na rozsah, jediné místo s otázkou na právo | `Features/Sprava/Rozsahy.cs` |
| Pravidla udělení a bootstrapu, čisté funkce | `Features/Sprava/Udeleni.cs` |
| Čtení a zápis oprávnění | `Features/Sprava/OpravneniSprava.cs` |
| Endpointy a rozhodnutí, kdo smí | `Features/Sprava/OpravneniEndpoints.cs` |
| Ověření importního tokenu pro oba jeho účely | `Features/Import/ImportniToken.cs` |

`Uzivatele.PodleUctuAsync` najde uživatele bez toho, aby ho zakládal: kontrola
práv je čtení a čtení nemá měnit databázi.

**Čtyři rozhodnutí, která k tomu při psaní přibyla:**

1. **Posledního správce ročníku odebrat nejde.** Jinak se dá ročník zamknout
   ven jedním kliknutím a zpátky vede jen cesta přes tajemství na serveru.
2. **Rozhodčí ani správce nejdou udělit na jednu zastávku.** V tabulce rolí
   mají rozsah série; kdyby to endpoint pustil, vznikl by rozsah, o kterém
   plán mlčí a `Prava` ho tiše uznají.
3. **Druhé udělení téže role vrací týž řádek a 200.** Není to chyba, jen se
   nic nezměnilo — a unikátní index by z toho udělal pád na půl cesty.
4. **Týž e-mail u dvou účtů odmítne.** Vznikne to po výměně poskytovatele.
   Hádat, komu roli dát, je horší než odmítnout: špatný tip nikdo nepozná.

**Bez nakonfigurovaného poskytovatele se endpointy neregistrují vůbec**, ani
pro bootstrap. Role se dává existujícímu účtu a ten vzniká až přihlášením,
takže administrace bez identity nemá komu co udělit.

**Rozhodčí přiřazuje pořadatele a editora zastávce.** Filip potvrdil
14. 9. 2026. Víc ne: právo na celý ročník a roli rozhodčího uděluje jen
správce, jinak by si rozhodčí mohl rozšířit vlastní rozsah. Odebrat smí
rozhodčí jen to, co smí udělit. Pravidlo je `Udeleni.RozhodciSmiUdelit`,
obrazovka oprávnění podle `SmiNaRocnik` nabídne jen zastávkové role.

**Obrazovka je hotová** — `/sprava/{serie}/opravneni`, odkaz na ni je
v profilové nabídce u ročníků, kde je člověk správcem.

Celá je serverová a bez javascriptu: formulář odešle prohlížeč, serverová
akce zavolá API a stránka se překreslí s hláškou. Administrace se používá
zřídka a často z telefonu na břehu, takže hydratovat kvůli dvěma polím
nemá co vrátit. Token přitom zůstává na serveru — v prohlížeči je jen
cookie, kterou nikdo nečte.

**Oprávnění se vypisují po místech, ne jedním seznamem.** Správce ročníku
a pořadatel Radavské regaty jsou dvě různé věci a v jednom sloupci by
splynuly. Prázdná zastávka se schová, prázdný ročník ne: ročník bez
jediného oprávnění je stav, který se má vidět, kdežto devět prázdných
tabulek je jen šum.

**Výsledek se předává v adrese, ne hotovou větou.** Serverová akce zná jen
slugy, jména zastávek a rolí zná stránka — a „na zastávce radavska-regata"
je věta pro stroj. Přesměrování po zápisu tam musí být tak jako tak: bez
něj by obnovení stránky udělilo roli podruhé.

Falešné API (`tools/fake-api.py`) umí `/sprava` taky, takže obrazovka jde
vyvíjet a zkoušet bez databáze — včetně chybových stavů, které se na
skutečných datech vyrábějí špatně.

**Seznam přihlášených účtů přibyl 15. 9. 2026.** Filip dal tři role
e-mailu, na který se ten člověk ještě nepřihlásil. Všechna tři udělení
skončila „účet neexistuje“ a účet po přihlášení žádnou roli neměl, takže to
vypadalo jako „nemám možnost žádné editace“. Dohledávalo se to v databázi.

| Kus | Kde |
|---|---|
| `UcetDto`, `OpravneniSprava.UctyAsync` — účty, naposledy přihlášené nahoře | `Features/Sprava/OpravneniSprava.cs` |
| `PrehledOpravneniDto.Ucty` — volitelné, jen správci | `Features/Sprava/OpravneniEndpoints.cs` |
| Tabulka „Přihlášené účty“, našeptávání e-mailu, odkaz z hlášky | `web/app/sprava/[serie]/opravneni/page.tsx` |

Tři rozhodnutí (Filip, 15. 9. 2026):

1. **Seznam vidí jen správce.** Jsou v něm e-maily všech, kdo se kdy
   přihlásili, i lidí z jiných ročníků. Rozhodčí přiřazuje pořadatele
   zastávkám a obejde se bez něj: `Ucty` je u něj `null` a na neexistující
   účet ho upozorní udělení.
2. **Tabulka i našeptávání.** Našeptávání je `<datalist>` u pole e-mail,
   takže funguje bez javascriptu. Jen na něm by ale poslední přihlášení
   vidět nebylo, a o to šlo.
3. **Role jen v tomhle ročníku.** API je u účtu nevydává vůbec. Stránka je
   páruje přes `uzivatelId` s oprávněními, která v přehledu už jsou, takže
   role z cizích ročníků nejdou ven ani omylem. „Bez role“ je v tabulce
   schválně: je to přesně ten, kdo se přihlásil a čeká.

Změna API je aditivní (nové volitelné pole). Hláška „účet neexistuje“ pozná
web podle 404 z udělení a přidá k ní odkaz na seznam.

**Balíček JwtBearer šel přidat až po vypnutí VPN.** `dotnet restore` padal
na `NU1301: Socket is not connected`, zatímco `curl` na tutéž adresu vracel
200. Vypadalo to jako nedostupný NuGet — po vzoru nedostupného Docker Hubu —
a chvíli to tak stálo i tady v plánu. **Nebyla to pravda:** za vším byla VPN
do práce a s vypnutou VPN se stáhne i balíček, který není v cache. Celý
rozbor je v [POUCENI.md](https://github.com/file-pb/platform/blob/main/docs/POUCENI.md),
poučení 33.

Zůstává z toho jedna věc, která platí bez ohledu na příčinu: **ověřování
tokenu je v samostatném souboru** a model ani oprávnění na balíčku nezávisí.
Vzniklo to jako obcházení domnělé překážky, ale dává to smysl samo o sobě —
poskytovatel identity má být na jednom místě.

### Správa zastávek — kalendář

**Hotové a zapojené 11. 9. 2026.** Endpointy
`/sprava/serie/{slug}/zastavky` — výpis, založení, úprava termínu, posun
stavu a publikace — a obrazovka `/sprava/{serie}/kalendar`, odkaz na ni je
v profilové nabídce u ročníků, kde je člověk rozhodčí nebo organizátor.

| Kus | Kde |
|---|---|
| Přechody, termíny, adresa, řazení — čisté funkce | `Features/Zavody/Kalendar.cs` |
| Čtení a zápis kalendáře | `Features/Zavody/KalendarSprava.cs` |
| Endpointy a rozhodnutí, kdo smí | `Features/Zavody/KalendarEndpoints.cs` |

**Rozhoduje cílový stav, ne směr.** Do potvrzeného a zrušeného se zastávka
dostane přes rozhodčího, do vypsaného a odjetého přes organizátora — přesně
podle tabulky životního cyklu. Plyne z toho jedna věc, která není na první
pohled vidět: **stáhnout vypsaný závod zpátky smí rozhodčí, ne pořadatel.**
Vypsání už vidělo publikum a vzít ho zpět je zásah do kalendáře.

**Po jednom kroku, oběma směry.** Přeskočit dopředu nejde: vypsat závod na
termín, který rozhodčí nepotvrdil, by znamenalo, že si organizátor
odsouhlasil termín sám. Krok zpátky jde, protože překlep se musí dát vzít
zpět a stav zastávky je o kalendáři, ne o datech v ní. **Odjetý závod se
zrušit nedá** — jsou v něm výsledky, které se počítají do poháru. Zrušená
zastávka se vrací jako plánovaná, ne rovnou jako vypsaná.

**Pořadí zastávky se přepočítává podle data.** Kalendář se řadí časem a
pořadí je jen jeho zápis; bez přepočtu by zastávka doplněná dodatečně
skončila v ročníku až za Vánoční regatou, protože dostala nejvyšší číslo.
Shodné datum rozhoduje dosavadní pořadí, aby se dvoudenní víkend
nepřehazoval při každém uložení.

**Přesun si pamatuje první termín, ne předposlední** — ten, na který se lidé
chystali. **U plánované zastávky se nepamatuje vůbec:** předběžný kalendář
je návrh a hlásit u něj „přesunuto z" by znamenalo tvrdit, že něco platilo,
když nic neplatilo.

**Nabídku stavů posílá server.** Každý řádek nese seznam stavů, do kterých
ho ten konkrétní člověk může posunout. Kdyby si ho obrazovka počítala sama,
rozejde se to při první změně pravidla a člověk dostane „nemáš práva" na
tlačítko, které mu web sám nabídl.

**Kalendář se vypisuje celý, i pořadateli jedné zastávky.** Půlka kalendáře
není kalendář — pořadatel potřebuje vidět, co je kolem jeho termínu. Co smí
změnit, říká každý řádek.

**Publikace je vlastní příznak, ne stav, a přepíná ji správce.** Plánovaná
zastávka má být v kalendáři vidět dřív, než se cokoliv vypíše, a odjetá se
smí stáhnout, aniž by se odjetou přestala být. Že publikuje správce, je
*odvozené* — zůstává z dřívějšího plánu; bez toho by ale založená zastávka
zůstala navždycky neviditelná.

**Obrazovka je celá serverová a bez javascriptu**, stejně jako oprávnění
a blog: formulář odešle prohlížeč, serverová akce zavolá API a stránka se
překreslí s hláškou. Úprava termínu se rozbaluje přímo v kartě zastávky —
mění se zřídka a kvůli pěti polím není proč odcházet z kalendáře.

**Nápis na tlačítku se mění podle směru.** „Vypsat závod" u odjeté zastávky
by znamenalo, že se vypisuje znovu, přitom se jen opravuje překlep — proto
„Vrátit mezi vypsané". Že jde o návrat, ví jen ten, kdo zná dosavadní stav,
takže se to rozhoduje ve webu, ne v API.

**Pořadatel se v kalendáři přiřazuje jménem** (od 15. 9. 2026): text
najde, nebo založí záznam pořadatele a karta zastávky nabídne odkaz na jeho
medailonek — viz *Pořadatel jako záznam* ve fázi 6. Roli organizátora
zastávce dál uděluje obrazovka oprávnění; pořadatel není účet v systému.

### Workflow výsledků — jak je postavené

**Hotové a zapojené 11. 9. 2026.** Endpointy
`/sprava/serie/{slug}/vysledky` — rozcestník po zastávkách, rozjížďky jedné
zastávky, posun stavu a publikace — a obrazovky `/sprava/{serie}/vysledky`
a `.../vysledky/{zavod}`. Odkaz je v profilové nabídce a u každé zastávky
v kalendáři.

| Kus | Kde |
|---|---|
| Přechody, kdo smí, povinný důvod — čisté funkce | `Features/Zavody/Workflow.cs` |
| Čtení a zápis | `Features/Zavody/VysledkySprava.cs` |
| Endpointy a rozhodnutí, kdo smí | `Features/Zavody/VysledkyEndpoints.cs` |

**Zapisuje pořadatel, ověřuje, schvaluje a pouští ven rozhodčí, potvrzuje
správce.** Tabulka workflow výš má u `Navrzeno` napsáno „editor" — je to
starší zápis téhož. Podle novějšího zadání rolí píše editor **jen na blog**,
kdežto rozjížďky a výsledky spravuje organizátor, takže platí ten. Hlídá to
`WorkflowTests`. Publikace přešla na rozhodčího 27. 10. 2026 (*Pouští ven
rozhodčí* výš); test `Ven_pousti_rozhodci_ne_zapisovatel` hlídá to
podstatné — pořadatel, který čísla napsal, je ven nepustí.

**Zpátky se chodí přes revizi, ne krokem vedle.** Couvnout o stupeň nejde
ani správci: vrácení má povinný důvod a ten by se dal potichu obejít.
Z revize i z eliminace se vrací **jako návrh** — opravený zápis musí projít
ověřením znovu, jinak je revize jen zdržení.

**Správce smí přeskočit dopředu**, ostatním je každý stupeň něčí podpis.
Zůstává to z plánu a dává to smysl u ročníku, který si projde jeden člověk.

**Eliminováno není totéž co `DoSerie`.** `DoSerie` říká, že se rozjížďka
nepočítá do poháru, ale ve výsledku závodu platí — typicky běh pro míčky
z kopce na Izolepě. Eliminovaná neplatí nikde a na veřejné stránce po ní
nezůstane ani řádek.

**Veřejné čtení se od téhle změny ptá na publikaci rozjížďky.** Zastávka
ukáže rozjížďku i bez čísel, protože „jelo se" je pravda; nepotvrzené
pořadí pravda být nemusí. Do průběžného pořadí jde jen to, co je venku
a platí.

**Import přináší výsledky jako potvrzené a veřejné.** Je to zápis ze sešitu
rozhodčího, ne návrh — čísla prošla jeho rukama dřív, než soubor vznikl.
Kdyby přicházela jako nezveřejněná, nahrání ročníku by web vyprázdnilo;
a starší soubory, které o workflow nevědí, se kvůli tomu nemusí přepisovat.
Ze stejného důvodu migrace **dorovná i řádky, které v databázi už jsou**.

**Vrácení k revizi se rozbaluje v kartě, ostatní kroky jsou tlačítka.**
Důvod je povinný, takže se mezi úkony na jedno kliknutí nevejde — a psát ho
na vlastní stránce by znamenalo odejít od seznamu kvůli dvěma větám. Důvod
pak zůstává v kartě i po návratu do návrhu: kdo zápis opravuje, potřebuje
ho vidět právě tehdy.

**Import přepíše i publikaci ročníku, a to bolí** (23. 9. 2026). Soubor
`data/2026-nanecisto.json` je schválně nepublikovaný, aby se vymyšlená data
nedostala ven; na produkci byl ročník publikovaný ručně. Nahrání souboru ho
tedy potichu schovalo — veřejné čtení přestalo vydávat ročník, regaty
i výsledky naráz. Import je autoritativní a tohle je jeho smysl, chybí ale
druhá půlka: publikaci ročníku nešlo zapnout jinak než dalším importem,
protože ve správě byla jen publikace zastávky a rozjížďky. Doplněno
(`POST /sprava/serie/{serie}/publikace`, smí správce). Poučení nad rámec
toho endpointu: **před importem se dívej i na příznaky, které v souboru
vypadají nevinně** — ne jen na data, kvůli kterým ho nahráváš.

**Nepublikovaná zastávka schová i publikovanou rozjížďku**, a obrazovka to
říká nahlas. Bez té věty by správce pouštěl čísla ven a divil se, že na
webu nejsou.

### Ročník bez veřejných výsledků regat (23. 9. 2026)

**Zadání (Filip).** Ročník 2026 je dojetý a slouží jako trenažér, ale jsou
v něm doložené nesrovnalosti — zveřejnit výsledky jednotlivých regat by
otevřelo zpětné spory o odjeté závody, a to je nežádoucí. Správci ho vidí
celý, protože právě na kontrolu a trénink je dobrý. Běžný návštěvník má
vidět kalendář a **konečné pořadí seriálu**, ne výsledky v jednotlivých
regatách. **Není to obecný koncept:** ročníky vedené od začátku v aplikaci
zůstanou otevřené tak jako dnes.

**Je to vlastnost ročníku, ne režim aplikace.** `Serie.VysledkyZavoduVerejne`
s výchozí hodnotou `true` — v entitě i v databázi (`HasDefaultValue(true)`).
Výchozí hodnota patří do obou: bez ní by migrace doplnila stávajícím ročníkům
`false` a schovala jim výsledky, aniž o to kdo požádal. **Mlčení se zapíná
vědomě.**

| Co | Kde |
|---|---|
| příznak a jeho výchozí hodnota | `Serie.VysledkyZavoduVerejne`, `AppDbContext` |
| veřejné čtení zastávky vrátí prázdno a příznak | `ZavodEndpoints.DetailAsync` |
| přepínač pro správce | `POST /sprava/serie/{serie}/vysledky-zavodu` |
| nastavení souborem | `SerieVstup.VysledkyZavoduVerejne` |

**Co se skrývá a co ne:**

- **Skryté:** rozjížďky, výsledky v nich, pořadí závodu i pořadí celého pole.
  Web navíc schová „Pravidla závodu" — vydávají se proto, aby šlo výsledky
  zkontrolovat, a „Do poháru" by muselo buď prozradit počet rozjížděk, nebo
  tvrdit, že se žádná nejela. A **články navázané na zastávku**
  (Filip, 23. 9. 2026: „články ať taky mlčí"): zpráva ze závodu je výsledek
  napsaný větou — „PEZI bere kategorii nad 7 m" říká totéž co tabulka,
  kterou jsme právě schovali.
- **Zůstává:** ročník, kalendář, termín, pořadatel, kdo na zastávku přijel,
  **články celého ročníku** a **pořadí seriálu i se sloupci po zastávkách**
  (Filip, 23. 9. 2026). Článek ročníku není o jedné regatě a konečné pořadí
  je veřejné tak jako tak.

**Články mlčí na jednom místě, ne na každé obrazovce zvlášť.** Pravidlo je
v `ClanekEndpoints.Publikovane` vedle staršího „článek zastávky je vidět, jen
když je vidět zastávka", takže platí najednou pro stránku regaty, výpis
novinek ročníku, bok s novinkami i úvodní stránku — a pro appku stejně jako
pro web.

**Zkratka je nahoře v endpointu, ne filtr v dotazech.** Kdyby se čísla
načetla a teprve pak zahodila, stačilo by jedno nedopatření v projekci
a byla by venku.

**Klient dostane `vysledkySkryte`, ne jen prázdný seznam.** Bez příznaku
vypadá odjetá regata stejně jako ta, co se nejela — a čtenář nemá jak
rozdíl poznat. Web i appka na něm říkají, proč čísla nejsou, a odkazují na
pořadí seriálu. Pole je aditivní, výchozí `false`; starší klienti o něm
nevědí a nic se jim nemění.

**Proč to není `Zavod.Publikovano = false` u všech zastávek:** pořadí
seriálu se počítá jen z publikovaných zastávek, takže by vyšlo prázdné
a ročník by vypadal jako neodjetý. Právě tohle hlídá
`CteniTests.Bez_verejnych_vysledku_zustava_poradi_serialu`.

### Zápis výsledků

**Hotové 14. 9. 2026.** Endpointy `/sprava/serie/{slug}/vysledky/{zavod}/rozjizdky`
— přidání rozjížďky, čtení zápisu a uložení celé sady — a obrazovka
`/sprava/{serie}/vysledky/{zavod}/{cislo}`, odkaz na ni je u každé rozjížďky.

| Kus | Kde |
|---|---|
| Kdy se smí přepsat, co musí sada splnit — čisté funkce | `Features/Zavody/Zapis.cs` |
| Čtení, uložení, nová rozjížďka | `Features/Zavody/ZapisSprava.cs` |
| Endpointy a kdo smí | `Features/Zavody/VysledkyEndpoints.cs` |

**Zapisuje pořadatel zastávky, rozhodčí zápis jen vidí.** Kdyby ho směl
i měnit, ověřoval by sám sebe. Správce ho pokrývá jako všude.

**Přepsat jde jen návrh a vrácený zápis.** Od ověření čísla někdo podepsal
a cesta k opravě vede přes revizi s důvodem. Uložení vráceného zápisu ho
**do návrhu samo nevrací** — je to vědomý krok ve workflow a obrazovka po
uložení připomene, že ho má pořadatel udělat.

**Zapisuje se od vypsání, ne až po odjetí.** Výsledky se píšou na břehu
v den závodu a přepnout zastávku na odjetou je krok, na který se v tu
chvíli snadno zapomene. Do poháru jde tak jako tak jen odjetá zastávka.

**Ukládá se celá sada rozjížďky.** Loď, která v ní nemá pořadí ani kód,
výsledek nemá — tak se dá smazat i řádek zapsaný omylem. Uložení je jedno
`SaveChanges`, takže se nestane, že loď přijela a výsledek jí chybí.

**Formulář nabízí celý ročník, ne jen lodě s účastí.** Účast dnes přináší
jen import, takže na nové zastávce by nebylo co zapsat. Loď, která dostane
výsledek, dostane i účast — a ta je potvrzená, i když ji pořadatel předtím
jen přihlásil. **Smazáním výsledku účast nezmizí**, v jiné rozjížďce ho mít
může.

### Přihlášky lodí na zastávku

**Hotové 14. 9. 2026.** Endpointy `/sprava/serie/{slug}/zastavky/{zavod}/lode`
a obrazovka `/sprava/{serie}/prihlasky/{zavod}`, odkaz z kalendáře
i z výsledků zastávky.

| Kus | Kde |
|---|---|
| Kdy se přihlašuje, přechody, nová loď — čisté funkce | `Features/Zavody/Prihlasky.cs` |
| Čtení, přihlášení, přepnutí stavu | `Features/Zavody/PrihlaskySprava.cs` |
| Endpointy a kdo smí | `Features/Zavody/PrihlaskyEndpoints.cs` |

**Přihlašuje pořadatel, loď sama ne.** Filip, 14. 9. 2026: veřejný formulář
by znamenal sbírat kontakty, souhlas a ochranu proti spamu dřív, než je
o co stát. Samoobsluha jde přidat později. Rozhodčí přihlášky vidí, nemění.

**Stav je na účasti:** přihlášená → potvrzená, nebo zrušená, a oběma směry,
protože překlep se musí dát vzít zpět. Existující účasti migrace označila
za potvrzené — přišly ze sešitu rozhodčího. **Loď s výsledky zrušit nejde**:
zmizela by ze seznamu a výsledky by dál platily.

**Přihlašuje se od vypsání**, i po odjetí (kdo přijel, se ví až večer).

**Nová loď se stává účastníkem ročníku** v zadané kategorii, i s majitelem.
Loď se páruje podle názvu a osoba podle jména jako v importu. Loď, která
v ročníku je, v jiné kategorii přihlásit nejde — změna kategorie je
rozhodnutí správce, ne vedlejší účinek přihlášky. **Neúčast na dřívějších
zastávkách se dopočítává** v průběžném pořadí z přihlášky do ročníku (viz
*Pravidla seriálu od rozhodčího*); sama přihláška na zastávku nic takového
nezapisuje, protože pořadí je odvozené.

**Import přihlášky pořadatele nemaže.** Soubor je úplná pravda o tom, kdo
jel, ne o tom, kdo se přihlásil — maže proto jen potvrzené účasti, které
v něm nejsou. Loď, kterou soubor má, je po importu potvrzená.

**Veřejně:** zrušená loď na stránce zastávky není, přihlášená nese
„čeká na potvrzení" (`UcastDto.Potvrzena`, aditivně).

**Pořadí, nebo kód, ne obojí.** Bodování by pořadí vedle kódu nevzalo
a zůstalo by číslo, které vypadá, že platí. **Stejné pořadí se hlídá
uvnitř kategorie**, ne přes celé pole: v cíli se čísluje přes všechny lodě
(v kategorii pak zbydou mezery), ale pořadatel, který čísluje každou
kategorii zvlášť, nesmí dostat chybu. Mrtvý dojezd se tím zapsat nedá;
až se objeví, je to otázka na rozhodčího.

**Čas se v zápisu nemění.** Formulář ho nemá a výsledek z importu ho nést
může — prázdná hodnota z obrazovky by ho tiše smazala.

**Při chybě se rozepsaná čísla vracejí v adrese.** Vzor „POST, pak
přesměruj" by formulář vyprázdnil a pořadatel by po jednom překlepu opisoval
třicet lodí znovu.

**Nová rozjížďka je návrh a na webu není** — stejně jako nový článek je
koncept. Číslo je o jedno vyšší než nejvyšší, ne počet.

### Appka se rozešla s modelem, protože není v CI

Zjištěno 11. 9. 2026. `app/src/components/ui.tsx` měl slovník stavů jako
`Record<StavZavodu, string>` bez `Potvrzeny` — tedy **chybu překladu, která
se nikdy nespustila**: CI staví obraz API a webu, ale `app/` se nedotkne.
Na webu tentýž slovník tutéž chybu chytil, protože `next build` typy
kontroluje.

Projevit by se to začalo právě teď: `Potvrzeny` na produkci zatím žádná
zastávka nemá, ale kalendář ho konečně umí nastavit — a appka by u ní
ukázala prázdný štítek. Doplněno i s barvou a s větou do „proč nejsou
výsledky".

**Zavřeno 11. 9. 2026**: úloha `appka` v CI pouští `npx tsc --noEmit` nad
`app/`, takže se další rozchod s modelem pozná na pull requestu, ne na
telefonu.

## Podněty z 14. 9. 2026

Filip, během dotahování fáze 5. Design přijde **až po funkční části**;
komunitní akce jsou ale funkce a mění model, takže jdou dřív.

### Komunitní akce v kalendáři (funkce)

*(zadáno)* Do kalendáře se mají dát zadat i akce, které s pohárem nesouvisí
— komunitní setkání a podobně. Zobrazují se **na druhém tabu kalendáře**
a dají se k nim psát články a upoutávky.

**Hotové 15. 9. 2026.** Akce je **zastávka jiného druhu** (`Zavod.Druh`:
`Pohar`, `Akce`), ne vlastní tabulka. Kalendář, stavy, publikace i články
přes `Clanek.ZavodId` tak platí beze změny; zakládá je rozhodčí a pořadatele
jim přiřazuje on, stejně jako u zastávek poháru.

Cenou je, že **každé místo, které počítá pohár, se ptá na druh**, ne jen
na stav — a to je celý seznam, který se musí hlídat:

| Místo | Co dělá s akcí |
|---|---|
| `GET /serie/{slug}` | `Zavody` jen kola poháru, akce zvlášť v `Akce` — appka o druhu neví |
| `GET /serie` | `PocetZavodu` počítá jen kola |
| průběžné pořadí | akci nebere, ani odjetou |
| číslování v kalendáři | každý druh zvlášť, akce neposune číslo kola |
| správa výsledků | akce v rozcestníku není, její stránka vrací 404 |
| rozjížďky, přihlášky lodí | `Kalendar.ProcNejdePoharove` odmítne |
| import | akce s rozjížďkami nebo účastmi neprojde |

**Druh se určuje při založení a nemění se.** Pohárová zastávka může mít
výsledky a přehodit ji na akci by je tiše vyřadilo z poháru.

Na webu mají kalendář ročníku i kalendář ve správě **taby Pohár / Komunitní
akce** — odkazy s parametrem v adrese, bez javascriptu. Stránka akce nemá
výsledky ani pravidla, jen novinky; štítky stavu jí říkají „oznámeno"
a „proběhlo".

### Design (až po funkcích)

**Hotové 15. 9. 2026**, všechno bez javascriptu:

- **Boky širokého monitoru** (`web/app/boky.tsx`), od 1500 px (dnes od
  1280 px a s widgety, viz *Widgety s cizími daty*), na všech
  veřejných stránkách: vlevo vedoucí tři lodě každé třídy, vpravo
  nadcházející zastávky a akce. Kde by se to se středem zdvojilo (průběžné
  pořadí, stránka ročníku), jsou v bocích novinky a plakát nejbližší akce
  — Filipova volba. Obal se o boky rozšíří, takže střed o místo nepřijde.
- **Taby lodních tříd** v průběžném pořadí, ve výsledcích zastávky
  a u přihlášených lodí — na zastávce, která se teprve pojede, i na stránce
  ročníku. Výchozí první třída, třída v adrese (`?trida=Pod7m`); jediná
  třída taby nemá a dostane nadpis.
- **Logo:** pata šedé plachty je za přední plachtou; šedý klín pod
  červenou už nevykukuje.
- **Znaky tříd** kreslí `app/scripts/ikona.py` z tvarů hlavního loga:
  jedna plachta v barvě třídy a písmeno jako vodoznak přes celý znak.
  Barvy určil Filip: Race červená, Nad7m tmavě modrá, Pod7m šedomodrá
  (šedá z loga by na bílém zmizela). Web znak **kreslí přímo do stránky**
  z dat, která skript zapíše do `web/app/znaky-trid.ts` — ne přes `<img>`:
  jen tak má průhledné pozadí a v tmavém režimu mu CSS dá světlejší
  odstíny. V tabu je velký 2,6 rem, dvakrát víc než první verze (Filip).
- **Pás partnerů** nad koncem stránky, posun v CSS, najetím se zastaví.
  **Loga jsou ukázková** a nakreslená jako zjevné zástupné značky — cizí
  logo skutečné organizace by na veřejném webu tvrdilo, že nás podporuje.
  Skutečná se vymění v `web/app/partneri.tsx` a `web/public/partneri/`.

**Otevřené:** v tmavém režimu tmavě modré plachty hlavního loga v hlavičce
skoro zanikají.

## Schéma řešení

Vykreslené schéma celého řešení — nasazení, vnitřek API a datový model —
leží v [docs/schemata/](schemata/). Je to **snímek k datu, ne živý zdroj
pravdy**: nic ho nepřegeneruje, když se kód změní. Když se rozejde s kódem,
platí kód.

## Fotky v R2

**Hotové v kódu 16. 9. 2026.** Jeden hlavní obrázek na článek a jeden na
medailonek pořadatele. Filip k ceně: R2 má 10 GB zdarma, zálohy z nich
berou 3,3 MB; pro pohár to vychází na nulu.

| Kus | Kde |
|---|---|
| Záznam o fotce, pravidla, adresy | `Features/Fotky/Fotka.cs` (`Nahravani`) |
| Přepočet do WebP, zahození EXIF | `Features/Fotky/Zpracovani.cs` |
| S3 klient a náhrada, když není nastavený | `Features/Fotky/Uloziste.cs` |
| Výměna a odebrání, úklid souborů | `Features/Fotky/FotkySprava.cs` |
| `PUT`/`DELETE …/clanky/{clanek}/obrazek` a `…/poradatele/{poradatel}/obrazek` | endpointy obou řezů |
| Formulář v administraci | `web/app/sprava/obrazek.tsx`, akce vedle |

Rozhodnutí:

1. **Soubor jde přes server webu a API, ne z prohlížeče rovnou do R2.**
   Přímé nahrání by chtělo podepsané adresy a javascript; takhle stačí
   obyčejný formulář a API soubor přepočítá dřív, než se cokoliv uloží.
2. **Každá fotka se přepočítá** na dvě varianty ve WebP (480 a 1600 px,
   nikdy se nezvětšuje). Tím zmizí EXIF s polohou a zároveň se ověří, že
   soubor je obrázek. Bere se JPEG, PNG a WebP do 15 MB a 60 Mpx;
   formulář HEIC nenabízí, takže iPhone fotku sám převede na JPEG.
3. **Autor a souhlas jsou povinné při každém nahrání.** Souhlas se ukládá
   jako to, kdo fotku nahrál a kdy (`Fotka.NahralId`).
4. **Nová fotka = nový klíč** (`fotky/{id}-{šířka}.webp`), takže soubor se
   pod jednou adresou nikdy nemění a má `immutable` cache.
5. **Odebraná nebo nahrazená fotka se maže i z R2.** Kdo fotku stahuje
   kvůli odvolanému souhlasu, čeká, že zmizí. Cena: obnova databáze ze
   starší zálohy může ukazovat na smazaný soubor — web pak ukáže prázdné
   místo, ne chybu.
6. **Bez nastavení aplikace naběhne** a jen nahrávání vrací 503. Web bez
   fotek je pořád web.
7. **Přepočet vždy jen jeden naráz** — rozbalená fotka zabere až 240 MB
   a API má limit 512 MB.
8. **ImageSharp 4.1.3** — tady dřív stálo „3.1, ne 4" a „Dependabot má
   major verzi vypnutou". **Obojí od commitu `8c3e808` neplatí**
   (*Vlastní fotky k článkům a pořadatelům v R2*): čtyřka v repozitáři
   je, major vypnutý není. Čtyřka chce při buildu licenční klíč —
   v Debugu je to varování, **v Release chyba**, takže bez klíče
   nepostaví API ani neprojdou testy.

   Klíč čte `OrlickyPohar.Api.csproj` z proměnné
   `SIXLABORS_LICENSE_KEY`; na GitHubu musí být **dvakrát**, protože
   Dependabot má vlastní úložiště a k těm pro Actions nedosáhne — bez
   toho padal každý jeho PR na `No Six Labors license found` (vyřešeno
   19. 10. 2026). Sám klíč je podepsaný řetězec, ne krátké *License ID*:
   na stroji je v klíčence (`security find-generic-password -s sixlabors
   -a licence -w`), ověřit se dá Release buildem API za půl vteřiny.
   Licence je pro jednotlivce s obratem pod milion dolarů Apache 2.0,
   bezplatná *community* se žádá na `licensing.sixlabors.com` a klíč
   chodí mailem.

**Co je potřeba, aby to na serveru běželo** (jednou, v Cloudflaru):

1. R2 → bucket `orlickypohar-fotky`, **EU jurisdikce**, Standard. Token
   se vydává pro jurisdikci zvlášť — token k bucketu bez EU na EU bucket
   nesáhne. Se špatným endpointem nebo tokenem vrací R2 `AccessDenied`,
   ne „bucket neexistuje". Smazáním bucketu se odpojí i vlastní doména.
2. Bucket → *Custom Domains* → `orlickypohar-foto.klihovka.cz`. Veřejný
   přístup jen přes tuhle doménu, `r2.dev` vypnuté.
3. Account API token *Object Read & Write* **jen na tenhle bucket**.
4. Na serveru: endpoint do `/opt/apps/orlickypohar/.env` jako
   `FOTKY_ENDPOINT=https://<účet>.eu.r2.cloudflarestorage.com` a klíče do
   `secrets/Fotky__KlicId` a `secrets/Fotky__Klic` (vlastník UID 1654),
   pak `docker compose up -d app`. **Hotové 16. 9. 2026**, zápis i čtení
   přes doménu ověřené. Access Key ID má 32 znaků, Secret 64 — R2 na
   prohozené hodnoty odpoví „Credential access key has length 64".

## Teplota vody

**Ze satelitu Landsat, v nádrži** (od 18. 9. 2026). Úloha `jobs/landsat`
počítá povrchovou teplotu v deseti oblastech, kde se plachtí, a posílá ji
do API (`POST /vodocet/teplota-hladiny`, tabulka `TeplotyHladiny`). Metoda,
místa a pasti jsou v [jobs/landsat/README.md](../jobs/landsat/README.md).
Web (`web/lib/satelit.ts`, `web/app/teplota.tsx`) ukazuje tři centra —
Radavu velkým číslem, Trhovky a Žďákov menším, každé jako medián se
sousedy — změnu proti předchozímu snímku v okně 14 dní a graf Radavy
a Trhovek za 60 dní. Starší snímek než 30 dní widget schová.

**Je to odhad, ne měření:** horní vrstva kolem poledne, neověřená
teploměrem, a widget to tak píše. Kalibraci udělá Filip ručním měřením
z konce mola (hráz, Radava, zámek, marina Orlík, Salaš) v termínech
přeletů Landsatu.

**Přítoky z ČHMÚ byly do 18. 9. 2026** (Lužnice, Lomnice, Skalice) a Filip
je vypnul: řeka o šest stupňů studenější než nádrž jachtaři nic neřekne.
`web/lib/teplota.ts` je smazaný.

**Nedělat:** teplotavody.cz je model, ne měření, a podmínky zakazují
stahování. Povodí Vltavy měří v nádrži jen po týdnech a vydává to jen jako
graf na mapě.

## Mikrocache před webem (22. 9. 2026)

Web unese ~4 stránky za vteřinu (zátěžový test 21. 9., platform
ARCHITEKTURA.md *Cache a očekávaná zátěž*), špička po rozjížďce je ~160
lidí. **Filip zvolil nginx před webem**, ne přestavbu na `"use cache"`:
aplikace se nemění a dá se vyřadit vrácením labelů Traefiku na web.

- Služba `cache` v compose, image z `deploy/cache/`. Veřejná adresa vede
  na ni; web už není v síti `edge`.
- Nepřihlášený dostane stránku nejvýš 10 s starou; klíč je adresa
  a platná hodnota cookie vzhledu `op_rezim`.
- Mimo cache: cookie sezení (`op_token`, `op_token.N`, `op_tok`), hlavička
  `RSC`, jiné metody než GET/HEAD, `/health`, přihlašování, správa,
  odpovědi se `Set-Cookie` a chyby.
- `deploy/cache/test/test.sh` to v CI ověřuje proti falešnému webu
  a **při selhání blokuje nasazení**.
- Zvažovaný systemd restart řeší `restart: unless-stopped`; zdvojení
  s Keepalived ne — web, API i databáze běží v jedné kopii na jednom
  stroji, druhý nginx by neměl kam posílat.

**Zátěžový test** jde teď na nginx, ne na web: `http://orlickypohar-cache-1:8080/`
v síti `edge`. Web sám už v `edge` není; kdo chce měřit web bez cache,
pustí `hey` v síti `orlickypohar_interni` na `http://orlickypohar-web:8080/`.
Hlavička `X-Cache` (`HIT`, `MISS`, `BYPASS`, `STALE`, `UPDATING`) ukáže,
co se stalo, a log nginxu ji má v poli `cache`.

**Co cache neřeší:** vymyšlená cookie sezení nebo náhodný parametr
v adrese ji obejdou a vynutí vykreslení. To je případ „hodně požadavků od
jednoho klienta" a patří k limitu rychlosti (S11 v platformě).

### Dvě repliky webu, rozdělené cookie sezení (9. 10. 2026)

Limity z 9. 10. (`limit_req` 2/s mimo cache, `limit_conn 8`) zaškrtily útok
přes vymyšlenou cookie, ale **flood na stále nové adresy (`?x=N`) ne** —
takový požadavek je *cachovatelný*, takže do zóny `render` nespadne, a osm
souběžných vykreslení jednovláknový web vytíží naplno.

Změřeno (platform `scripts/zatez.sh`, pět cest): z pěti zátěží selhává
jediná, a přihlášený při ní čeká **2,22 s** místo 0,15 s. Pořadatel
zapisující z vody je přihlášený, takže kritérium S11 splněné není.

**Přidat kapacitu by nepomohlo.** Čekání přihlášeného není nedostatek
výkonu, je to **fronta za útočníkem**: dvojnásobná kapacita ji zkrátí na
polovinu, neodstraní. Ověřeno přípravkem na vlastním aliasu (poučení 54):
při tomtéž floodu měl přihlášený na společné replice **1,9 s**, na vlastní
replice **0,20 s**, tedy stejně jako v klidu, a replice to vytížilo **4 %**
procesoru.

**Řešení:** druhá replika webu (`web-sezeni`) a nginx rozhoduje podle jediné
věci — má klient cookie sezení? Kdo ji má, jde na vlastní repliku; všechno
ostatní na anonymní. Flood je anonymní, takže se celý zavře do anonymní
repliky a procesor pořadatelovy repliky nechá na pokoji.

- Pravidlo je schválně **jedno a podle cookie, ne seznam cest** — seznam
  cest je přesně to, na čem padlo poučení 53.
- Druhá replika dědí prostředí a limity **přes kotvu v compose**, ne
  opsáním: vynechaná proměnná je u druhé kopie webu nejčastější chyba.
- `/health-sezeni` v cache, aby dohled druhou repliku viděl. Bez toho by
  spadlá replika sezení znamenala 502 pro každého přihlášeného, a `/health`
  by přitom hlásil klid. **Zbývá přidat dohled v Uptime Kumě** — to je
  změna u nástroje, ne v repozitáři.
- Test cache staví **dva** falešné weby, každý se hlásí jménem, a ověřuje
  oba směry i to, že se stránka jedné nedostane přes cache k druhé.

**Vědomá mez:** kdo ještě cookie sezení nemá, jde na anonymní repliku —
během floodu je tedy pomalé i samo přihlášení. Pořadatel, který je už
přihlášený, je v pořádku; ten, kdo se přihlašuje právě v tu chvíli, čeká.

## Radar na příští hodinu

**Pod výstrahami ČHMÚ** (`web/lib/radar.ts`, 18. 9. 2026): jestli nad
Orlíkem prší, nebo kdy začne, a pás sedmi políček (teď, +10 … +60 min).
Zdroj je radarová extrapolace ČHMÚ na opendata (`composite/fct_maxz/png`,
po 5 minutách, venku zhruba do minuty) a měření `composite/maxz/png`.
Z PNG se čtou indexy palety v okruhu 8 km kolem bodu mezi Radavou
a Velkým vírem, žádný obrázek se neukládá ani nevykresluje.

- **Prahy podle stupnice ČHMÚ:** od 24 dBZ déšť (~1 mm/h), od 40 silný
  (~10 mm/h), od 52 přívalový, zpravidla bouřka.
- **Co radar neumí:** předpověď jen posouvá srážky, které už padají.
  Bouřku, která teprve vznikne, neukáže — widget to říká přímo.
- **Dál:** push v appce „déšť do hodiny", až bude Outbox (krok 7
  přihlášek).

## Vodočet Orlíku

**Přítok a odtok za 24 h z dat, ne okamžitý průtok krát den** (Filip,
16. 9. 2026). Povodí Vltavy vydává po hodinách jen hladinu a odtok,
přítok a objem ukazuje jen aktuální. Proto si je API sbírá samo:
`SberVodocetu` každých 10 minut uloží stránku do `MereniNadrze` a smaže
měření starší 3 dnů (tabulka nepřeroste ~430 řádků). Zapíná se proměnnou
`Vodocet__Sber`, jen v nasazení.

- **Odtok** se sčítá z hodinové řady Povodí. Elektrárna pouští vodu
  nárazově, desetiminutový vzorek by špičku minul.
- **Přítok** se dopočítává jako změna objemu nádrže + odtok (28. 12. 2026).
  Do té doby se integroval údaj Povodí a za týden z něj vyšlo o 0,6 mil. m³
  víc odtoku než přítoku, i když nádrž o 3,16 mil. m³ přibrala.
- **Věta widgetu** se řídí změnou objemu.
- **Odtok nad dva týdny** se bere z tabulky `DenniOdtoky`. Sběr do ní součet
  za den uloží, než se měření prořídnou; ze vzorků po šesti hodinách vyšel
  na prosincových datech průměr 17 m³/s místo 40. Zpětně jde dopočítat jen
  posledních 30 dnů, takže 3 měsíce budou mít průtoky až koncem února 2027.
- **Naplnění zásobního prostoru** = (objem − 280) / 343,078 mil. m³.
- Srovnání: <https://github.com/benaa/vltavska-kaskada>.
- Přirovnání k olympijským bazénům Filip nechce.

Web už stránku Povodí nečte, bere `GET /vodocet/orlik`.

## Widgety s cizími daty

Doplňky stránky s daty odjinud (Filip, 16.–18. 9. 2026). Každý se načítá
na serveru s vlastní cache, **výpadek zdroje widget jen schová** —
stránka kvůli němu nespadne a ostatní widgety zůstanou (`doplnky()`
v `web/app/boky.tsx`, každý zvlášť v `try`).

| Widget | Soubor | Zdroj | Cache | Past |
|---|---|---|---|---|
| Vodočet | `app/vodocet.tsx` | vlastní API `GET /vodocet/orlik` (sběr z Povodí Vltavy, oddíl *Vodočet Orlíku*) | 5 min | Povodí posílá neúplný řetězec certifikátů, mezilehlý přibaluje API (`Features/Vodocet/Pvl.cs`) |
| Teplota vody | `app/teplota.tsx` | vlastní API, Landsat (oddíl *Teplota vody*) | 1 h | odhad, ne měření |
| Kvalita ke koupání | `app/koupani.tsx` | `geoportal.mzcr.cz`, `KoupaciVody_View` | 6 h | jen v sezóně, odběry starší 45 dní se nezobrazí; teplotu služba nemá |
| Vítr | `app/vitr.tsx`, `lib/vitr.ts` | opendata.chmi.cz `meteorology/climate/now/data`, 10min data | 10 min | zpoždění ~45 min; stanice Orlík a Kamýk měří jen srážky |
| Výstrahy ČHMÚ | `app/vystrahy.tsx`, `lib/chmi.ts` | CAP na opendata.chmi.cz, obvody Milevsko a Písek | 15 min | kódy ORP ověřené, některé přehledy je mají posunuté o jedna |
| Radar na hodinu | `app/vystrahy.tsx`, `lib/radar.ts` | opendata.chmi.cz `radar/composite`, extrapolace `fct_maxz` a měření `maxz` (PNG) | 5 min | předpověď jen posouvá, co už prší — novou bouřku neukáže; paleta a georeference z `radar_popis_cz.pdf` (oddíl *Radar na příští hodinu*) |
| Blesky | `lib/blesky.ts` | WMS EUMETSATu, vrstva `mtg_fd:li_afa` (PNG) | 5 min | **není v boku** — je to řádek v pruhu upozornění na stránce regaty, a jen v den regaty (oddíl *Blesky z družice*) |
| Počasí | `app/pocasi.tsx` | vložená mapa Windy, bod mezi Radavou a Velkým vírem | — | pás předpovědi jen 5 dní, `calendar` mapu neposune, tmavý režim nemá |

**Vítr** (18. 9. 2026): nahoře Vráž (16 km, nejbližší stanice s větrem),
pod ní Nadějkov, Příbram, Kocelovice a Temelín. Stahují se jen prvky
`F` (rychlost), `Fmax` (náraz) a `D` (odkud fouká) z dnešního
a včerejšího souboru stanice. Rukáv v kompasu míří po větru, pět pruhů
po 3 uzlech jako skutečný. Barva nárazů: do 5 m/s klid, do 8 čerstvý, do
11 silný, nad to prudký. Upozornění na stočení o víc než 90° za 30 minut,
jen při větru aspoň 2 m/s.

**Tlak z Kocelovic** (PR #26) — jediná synoptická stanice v okolí. ČHMÚ dává tlak
na stanici (519 m), widget ho přepočítá na hladinu moře, aby seděl
s barometrem na lodi. Trend je změna za 3 hodiny, počítaná z tlaku na
stanici (přepočet kolísá s teplotou), a slovy podle stupnice Met Office
z námořní předpovědi. Od poklesu 3,6 hPa za 3 h („rychle klesá") widget
varuje stejně jako u stočení.

**Windy v tmavém režimu** je ztlumené na `brightness(0.82)`. Windy tmavý
režim nemá (skript vloženého okna žádný parametr vzhledu nečte) a do
cizího iframe styl nesáhne; invertovat barvy nejde, přestaly by odpovídat
stupnici.

### Blesky z družice

**Hotové a nasazené 24. 10. 2026** (`web/lib/blesky.ts`, PR #387). Zdroj je
Lightning Imager na Meteosatu třetí generace — optický přístroj, který se na
bouřky dívá shora. EUMETSAT ho vydává jako vrstvu `mtg_fd:li_afa` na svém
WMS; kolekce `EO:EUM:DAT:0686` má v katalogu *free and unrestricted,
CC-BY-4.0* a `GetCapabilities` služby uvádí `Fees: none` i
`AccessConstraints: none`. **Registrace ani klíč nejsou potřeba** a výřez se
žádá rovnou v EPSG:4326, takže reprojekci z geostacionární projekce dělá
server — u nás zbývá stáhnout PNG a přečíst neprůhledné pixely, stejně jako
u radaru.

**Proč družice, a ne ČHMÚ.** ČHMÚ blesky **má** a kreslí je na
`produkty.chmi.cz/radar/input_data/blesk/` v témže rastru `pacz2gmaps3`
a rozměru 680 × 460, jaký už dekóduje `lib/radar.ts` — bylo by to levnější
i přesnější (poloha pod 1 km). Jenže ČHMÚ sám uvádí, že *síť detekce
neprovozuje a data bere na základě komerční smlouvy od externí společnosti*,
a na opendata.chmi.cz je — na rozdíl od radaru — nedal. Licenční stránka
ČHMÚ přitom výjimku neuvádí a mluví o CC-BY 4.0. **Ta nejasnost je jediný
důvod, proč se nepoužily**; dotaz na `chmi@chmi.cz`, jestli se CC-BY
vztahuje i na vrstvu blesků, zatím nikdo neposlal.

**Co se netvrdí.** Přesnost je řádu deseti kilometrů, ne jednoho: ATBD
přístroje žádá vzorkování 10 km na 45° šířky a Orlík je výš, mřížka 2 km je
tedy jemnější než data sama. K tomu parallax — družice se na Orlík dívá pod
zenitovým úhlem 58°, takže vrchol bouřky v 10 km leží na snímku o 16 km
jinde; ATBD říká, že se korekce dělá na úrovni L2 (a tohle L2 je), ale jakou
výškou, verze v6 neuvádí. Proto se **nedopočítává počet výbojů** zpětně
z barvy pixelu, ačkoliv legenda vrstvy ho nese — byla by to falešná
přesnost. Odpovídá se jen na to, jak daleko a kterým směrem je nejbližší
aktivita, a plocha pod 2 km² se ignoruje, protože ATBD připouští falešné
výboje.

**Kde se to ukáže.** Řádek v pruhu upozornění na stránce regaty
(`upozorneni.tsx`), **jen v den regaty** — mimo něj by to bylo volání ven
u každé stránky otevřené kvůli loňským výsledkům. Pod 30 km je upozornění
naléhavé, dál je to prostá věta. Při výpadku zdroje řádek chybí a pruh nikdy
netvrdí, že je klid, takže z jeho mlčení nejde nic vyčíst — na rozdíl od
widgetu výstrah, který to říct musí.

**Dvě pasti.** Bez parametru `time` odpovídá WMS s `cache-control:
max-age=604800`, takže by se týden vracel týž snímek; termín se proto zadává
vždycky, zaokrouhlený dolů na pět minut a o deset minut dozadu (změřené
zpoždění). A `unstable_cache` v dev přežívá i restart serveru — po změně
`BLESKY_TERMIN` je potřeba smazat celé `web/.next`.

**Archiv sahá k 30. 5. 2025** a chodí po pěti minutách, takže se dá ověřovat
na skutečných bouřkách i mimo sezónu: `BLESKY_TERMIN` v `web/.env.local`
(README, oddíl *Web*). Bez toho by to nešlo zobrazit osm měsíců v roce.

**Co by šlo dál.** Z několika po sobě jdoucích snímků se dá spočítat, jak
rychle se aktivita blíží („za hodinu z 90 km na 45 km"). Totéž ze stanic
ČHMÚ nevyjde: desetiminutová data mají zpoždění ~45 minut, takže čelo bouřky
urazí 16 km od Vráže dřív, než o něm přijde zpráva. Družice má zpoždění
kolem deseti minut.

**Windy API ne** (18. 9. 2026): upozornění z Windy jsou jen v appce pro
jednoho uživatele, API na ně není. Point Forecast API zdarma vrací
„randomly shuffled" data jen pro vývoj, ostrý tarif stojí 990 € ročně.

### Rozložení

Widgety nikdy nerostou přes celou šířku středu — velké byly „špalky"
(Filip, 18. 9. 2026). Místo toho se se šířkou okna přesouvají
(`web/app/boky.tsx`, `globals.css`):

| Šířka | Boky | Pod obsahem |
|---|---|---|
| od 1920 px | pořadí a kalendář; pravý bok drží své widgety | 5 sloupců |
| 1600–1920 px | totéž | sloupce po 18 rem |
| 1280–1600 px | pořadí a kalendář s widgety | dva sloupce (`stredDoplnky`) |
| pod 1280 px | nejsou | všechny widgety ve sloupcích, na telefonu pod sebou |

Stránka si rozdělení určí parametry `vlevoDoplnky`, `vpravoDoplnky`
a `stredDoplnky`. Pravidla: **boky mají vyjít zhruba stejně vysoké**
(měří se na 1440 a 2000 px), pravý bok pod krátkým kalendářem nesmí zet
prázdný, a **meteo stojí pohromadě** — teplota, vítr, výstrahy a počasí
za sebou, výstrahy vždy vedle počasí.

**Pojmenované oblasti mřížky jen tam, kde je mřížka definuje** (PR #25,
18. 9. 2026). Přiřazení `grid-area` platilo na všech stránkách, oblasti
ale definuje jen úvod; stránka pořadí a ročníku dostala nedefinovanou
oblast, prohlížeč přidal skryté sloupce a widgety se rozstřelily. Oblasti
platí jen do 1600 px — výš by vyšší specificita přebila reset řady.

## Veřejné přihlášky lodí (plán 17. 9. 2026)

Filip chce, aby loď na zastávku přihlásil kdokoliv z veřejnosti, s našeptávačem
podle lodí z dřívějších zastávek a ročníků, s workflow stavů a s kontakty
kapitánů. Navazuje na *Přihlášky lodí na zastávku* (dnes přihlašuje jen
pořadatel). Inspirace: Manage2Sail (profil lodi, přihláška oddělená od
prezence), vypsání závodů ČSJ (přihlášku podepisuje kapitán, souhlas
s pravidly).

### Rozhodnutí (Filip, 17. 9. 2026)

1. **Bez účtu a bez hesla.** Lidi se nemají otravovat. Přihláška je na
   důvěře, pořadatel nebo rozhodčí ji před zapsáním zkontroluje a nesmysl
   smaže. Proti robotům Cloudflare Turnstile a omezení počtu požadavků.
   Dobrovolné přihlášení přes Google/Facebook (Zitadel) může přijít
   později kvůli přehledu „moje přihlášky".
2. **Kapitán a kormidelník je jedna role.** Přihlásit smí kapitán
   i majitel; kontakt se vede u toho, kdo je uvedený.
3. **Kontakty jen e-mail a telefon.**
4. **Žádná uzávěrka ani kapacita.** Loď se běžně domluví po telefonu na
   startu 24hodinovky a pořadatel ji zapíše dodatečně — přihlašuje se
   od vypsání až po odjetí, jako dnes.
5. **Startovné je součást přihlášky, ale nic neblokuje** — jen příznak
   zaplaceno a poznámka.
6. **Číslo člena ČSJ volitelně.**
7. **Kontakty se drží do konce následující sezóny** (pozvánky na další
   ročník), pak se smažou.

### Stavy přihlášky

Stav říká, *jestli loď na závodě je*. Kódy výsledků (DNS, DSQ…) zůstávají
na rozjížďkách.

| Stav | Kdo | Význam |
|---|---|---|
| Požadavek | veřejnost | přišla, pořadatel ji neviděl |
| K doplnění | pořadatel | vráceno, něco chybí nebo nesedí |
| Zapsaná | pořadatel | přijato (dnešní `Prihlasena`) |
| Potvrzená | pořadatel | prezence, loď startuje (dnešní `Potvrzena`) |
| Odmítnutá | pořadatel | nepřijato, s důvodem; nesmysl se místo toho smaže |
| Odhlášená | kapitán přes pořadatele | předem odřekla (dnešní `Zrusena`) |
| Nedostavila se | pořadatel | byla zapsaná, nepřijela |
| Vyloučená | rozhodčí | diskvalifikace z celého závodu |

Každá změna jde do historie (kdo, kdy, důvod; důvod povinný u vrácení,
odmítnutí a vyloučení). **Propsání „nedostavila se" a „vyloučená" do
výsledků (DNC, DNE) čeká na rozhodčího** — stejné otázky jako dopočet
neúčasti.

### Našeptávač

Veřejné hledání podle názvu nebo čísla plachty přes lodě všech ročníků.
Předvyplní jen to, co je už veřejné: název, plachta, typ, poslední
kategorie, majitel, poslední kormidelník. **Kontakty nikdy** — jinak by
kdokoliv vylovil cizí e-mail napsáním názvu lodi.

### Kontakty

U osoby s historií: nový e-mail nebo telefon z přihlášky přibude jako nový
záznam s datem, starý se nepřepíše. Přihláška si drží kopii toho, co kapitán
zadal. Vidí je jen pořadatel zastávky, rozhodčí a správce ročníku.

### Kroky

1. Model: stavy, historie, kontakty s historií, kopie kontaktu, startovné,
   ČSJ; migrace dnešních stavů.
2. Veřejné hledání lodí (našeptávač).
3. Veřejný formulář na stránce vypsané zastávky, Turnstile, omezení.
4. Obrazovka pořadatele: fronta požadavků, zapsání, vrácení, odmítnutí,
   smazání, prezence, startovné, kontakty.
5. Úklid kontaktů po sezóně (plánovaná úloha).
6. Propsání do výsledků — po odpovědi rozhodčího.
7. E-maily kapitánovi při změně stavu — s Outboxem z fáze 7.

**Kroky 1–5 hotové 18. 9. 2026** (model, našeptávač, veřejný formulář,
obrazovka pořadatele, úklid kontaktů). Zbývá propsání do výsledků
(čeká na rozhodčího) a e-maily (s Outboxem).

**Obrazovka pořadatele** ukazuje u každé přihlášky sbalené podrobnosti:
kapitána, kontakt (kopie z přihlášky, jinak poslední známý), posádku,
poznámku, kdy přišla, historii změn a startovné (zaplaceno + poznámka).
Přechody s důvodem se rozbalí až na kliknutí. **Smazat** jde jen požadavek,
vrácenou nebo odmítnutou přihlášku bez výsledků — a smaže se i loď,
přihláška do ročníku a osoby, které vznikly jen kvůli ní, aby se spam
neusadil v našeptávači. Zapsaná loď se odhlašuje, ne maže.

**Úklid kontaktů** (`UklidKontaktu`, zapíná `Kontakty__Uklid`) běží denně:
kontakt zadaný v roce R a kopie na přihláškách ze zastávek roku R zmizí
1. 1. roku R+2. Přihláška sama zůstává.

**Kroky 1–3:** (model, našeptávač, veřejný formulář).

**Našeptávač** je `GET /lode/napoveda` (`Features/Lode/Napoveda.cs`):
hledá přes všechny ročníky podle jména i čísla plachty, bez ohledu na
diakritiku a velikost písmen. Filtruje se **v paměti**, ne v SQL —
databáze nemusí mít `unaccent` (tatáž past jako u slugu pořadatelů)
a lodí jsou nižší stovky. Vydává jen veřejné údaje; kontakty nikdy,
což hlídá i test nad tvarem DTO.

**Veřejný formulář** je `/serie/{serie}/zavody/{zavod}/prihlaska`
a `POST /serie/{serie}/zavody/{zavod}/prihlasky`.

- **Dva kroky, protože web nemá javascript.** Nejdřív se vybere loď
  z nabídky prohlížeče (`datalist` se všemi loděmi poháru), pak se
  formulář zobrazí předvyplněný. Novou loď stačí napsat.
- **Kontakt se nikdy nepředvyplňuje** a je povinný (e-mail nebo telefon),
  jinak nemá pořadatel jak přihlášku doplnit. Povinný je i souhlas.
- **Vzniká požadavek**, ne zapsaná loď: na webu není, dokud ho pořadatel
  nezapíše. Loď, která na zastávce už jede, formulář podruhé nepřijme.
- **Proti robotům zatím jen past ve formuláři** (skryté pole a odeslání
  do tří vteřin) a strop 30 přihlášek na zastávku za hodinu. Turnstile se
  přidá, až spam skutečně přijde — nezakládá se kvůli němu nic dopředu.
- Kategorii lodi, která v ročníku jede, formulář nenabízí: mění ji správce.

**Krok 1 hotový 17. 9. 2026.** Stavy jsou aditivní: původní `Prihlasena`,
`Potvrzena`, `Zrusena` zůstaly pod svými jmény (appka je zná) a web je
jmenuje „zapsaná", „potvrzená", „odhlášená". Nové: `Pozadavek`,
`KDoplneni`, `Odmitnuta`, `Nedostavila`, `Vyloucena`. Historie v
`ZmenyUcasti`, kontakty v `KontaktyOsob`, kopie kontaktu, poznámka
a startovné na `Ucast`, číslo ČSJ na `Osoba`. Rozhodčí smí přepínat jen
vyloučení, pořadatel všechno ostatní. Zápis výsledků vyloučenou loď
nepřepne zpět na potvrzenou.

### Dál: účty a role vůči lodi, akcím a poháru

Filip, 17. 9. 2026 — výhled, ne teď. Přihlášený uživatel bude mít kromě
dnešních rolí (editor, organizátor, rozhodčí, správce) i role **vůči
lodi** — posádka, kapitán, majitel, fanoušek — a **vůči akcím a poháru**.
Dnešní model tomu nestojí v cestě: `Osoba.UserId` už existuje, historie
změn ukládá účet a kontakty visí na osobě. Přibude vazba účet × loď
s rolí (a obdobně pro akci a ročník); z ní pak „moje přihlášky",
odhlášení bez pořadatele a upozornění fanouškům.

## Obecné články a rozsah „celý web“ (22. 9. 2026)

Filip: články, které se nevztahují k poháru ani k žádné akci — a psát je
smí i **editor webu**. Dosud každý článek i každé právo patřily ročníku.

- **Obecný článek** má `Clanek.SerieId` prázdné. Veřejně `/clanky`
  a `/clanky/{slug}`, ve správě `/sprava/web/clanky`. Adresa je unikátní
  mezi obecnými (vlastní filtrovaný index — Postgres bere NULL jako pokaždé
  jiné).
- **Rozsah celý web**: `Opravneni.SerieId` prázdné. Pokrývá všechno pod
  sebou, stejně jako ročník své zastávky; na web samotný naopak nestačí
  žádné právo na ročník. Na web jde udělit jen **editor** a **správce** —
  rozhodčí a pořadatel jsou funkce v ročníku. Uděluje správce webu,
  prvního pustí importní token (týž bootstrap jako u ročníku).
- `/ja` vydává role na webu v novém poli `Web` — aditivně, `Opravneni`
  zůstává, jak bylo (appka ho má povinné).

**Web (22. 9. 2026, hotovo):**

- Správa obecných článků je tatáž obrazovka jako u ročníku, jen se slovem
  `web` místo slugu ročníku (`/sprava/web/clanky`, konstanta `WEB`
  v `lib/clanky.ts`) — bez volby zastávky a bez ročníku v drobečkové navigaci.
- Role na celý web uděluje `/sprava/opravneni-webu` (jen editor a správce).
- Veřejně `/novinky/{slug}`. Obecné články se **vmíchávají** mezi novinky
  ročníku na úvodu, v boku i na stránce novinek (`nactiNovinky`
  v `lib/api.ts`) — samostatná stránka jen pro ně by se nenašla.
- V profilovém menu přibyly odkazy „Obecné články" a „Oprávnění na celý
  web" podle pole `Web` z `/ja`.
- První správce webu (Filip) udělen 22. 9. 2026 přes importní token;
  bootstrap je tím zavřený.

## Kalendář: přepínač Pohár / Vše / Mimo pohár (22. 9. 2026)

Filip: „malý přepínač, který si nastavuji". Nahradil taby „Pohár /
Komunitní akce" — taby na stránce už přepínají třídy lodí.

- Tři polohy, volba se pamatuje v cookie `op_kalendar` na rok (stejný vzor
  jako tmavý vzhled: formulář na `/kalendar-volba`, server přesměruje zpět).
  Parametr `?kalendar=pohar|vse|mimo` ji přebije, aby šlo poslat odkaz;
  staré `?kalendar=akce` vede na „Mimo pohár".
- Platí všude, kde je kalendář: stránka ročníku, bok i úvod. Výchozí je
  „Pohár" — bok proto bez nastavení komunitní akce neukazuje, dřív ano.
- Ročník bez akcí přepínač nemá a ukazuje pohár i s uloženým „Mimo pohár".

## Výsledek akce a pořadí do poháru (22. 9. 2026)

U zastávky jsou dvě různá pořadí a dnes je vidět jen jedno. Liší se ve
třech věcech:

| | Výsledek akce | Do poháru |
|---|---|---|
| rozjížďky | všechny | jen s `DoSerie` |
| seskupení | podle akce: celé pole, po kategoriích, vlastní skupiny | vždy tři kategorie série |
| stupnice | body závodu, vítěz 1 | body do seriálu, vítěz 0, 24hodinovka −1 |

Izolepa se liší v rozjížďkách (běh pro míčky do poháru nejde), Pohár
Slunce a 24hodinovka v seskupení (vyhodnocují se jako celé pole).

**Hotovo od 23. 9. 2026:** `Zavod.Vyhodnoceni` už není jen popisek —
regata s `CelePole` nebo `Oboje` vydává i pořadí celého pole (záložka
*Celkem*) a **nastavuje se ve formuláři kalendáře** ve správě. Body do
poháru to nemění; rozhoduje jen o tom, jaké tabulky regata vyhlásí.

**Rozhodnuto (Filip, 22. 9. 2026):**

1. **Ukázat obojí.** Ne jako další záložky — ty už na stránce přepínají
   kategorie. Přepínač pohledu musí být jinde a „elegantně", třeba
   dvoupolohový přepínač „Výsledek akce / Do poháru" nad tabulkou, nebo
   nabídka pod ⋮. Pohled „Do poháru" se nabízí jen tam, kde se od
   výsledku akce liší.
2. **Celé pole bez přepočtu.** Handicap ani časy se zatím nejedou; celé
   pole je pořadí v cíli přes všechny lodě, kódy podle A5.2 z počtu lodí
   přihlášených do celého závodu.
3. **Vlastní skupiny akce na webu** (celkové pořadí, dřevěné lodě…) by
   bylo fajn vidět taky — jako další volba ve výsledku akce. Znamená to
   skupiny na závodě, které se nerovnají kategoriím série (viz *Co ukázala
   první skutečná směrnice*, bod 1).

**Ještě s Milošem:** jak přesně to zobrazovat — Filip to s ním doladí,
stavět až potom. Počítat se musí stejnými funkcemi jako průběžné pořadí,
aby stránka zastávky a seriál nemohly ukazovat něco jiného. Číslo zastávky
v průběžném pořadí má vést rovnou na pohled „Do poháru".

## Zápis z vody (plán 22. 9. 2026)

Dnešní zápis (`/sprava/{rocnik}/vysledky/{regata}/{cislo}`) je přepis
papíru po závodě: u každé lodi se vepíše pořadí nebo kód. Na vodě, když
lodě projíždějí cílem, se tak zapisovat nedá. Plán je **cílová obrazovka
na telefonu**.

**Jak to na vodě chodí (Filip, 22. 9. 2026):**

- Většinou **jeden hlídá a druhý zapisuje**. Někdy stojí dva na obou
  koncích cílové čáry, píšou na papír a pak se musí shodnout.
- **Startuje se najednou**, všechny kategorie jednou startovní procedurou.
- Lodě se poznávají **podle jména** a pak podle znaků, na kterých se domluví
  při zápisu (poznámka k lodi).
- Kolik rozjížděk se jede, rozhoduje počasí. **Loď se smí zapsat i po
  startu**, když přijede pozdě.
- U cíle je **mobilní signál**. Zápis jde rovnou na server; bez připojení
  si telefon klepnutí jen podrží, dokud se neuloží.

**Cílová obrazovka:**

1. **Nová rozjížďka.** Číslo se doplní samo, „do poháru" je zaškrtnuté,
   odškrtne se třeba u běhu pro míčky na Izolepě.
2. **Start.** Jedno tlačítko pro všechny kategorie uloží čas startu.
3. **Cíl.** Hlídač volá jméno, zapisovatel klepne na tlačítko lodi. Loď
   dostane další pořadí a čas. Na tlačítku je jméno a domluvený
   poznávací znak. Kdo dojel, přesune se do seznamu pod tlačítky.
4. **Opravy.** Vrátit poslední klepnutí, prohodit dvě lodě, přetáhnout
   loď na jiné místo.
5. **Po dojezdu.** Zbylým lodím jedním klepnutím kód (DNF, RET, DNS, OCS,
   DSQ). Pořadí v kategoriích se spočítá samo. Zápis odejde jako
   **návrh** a dál běží dnešní workflow (ověřit, schválit, potvrdit,
   publikovat).

**Pozdní loď:** „Přidat loď" přímo na cílové obrazovce — výběr z lodí
ročníku, nebo založení nové (jméno, kategorie). Tím se zároveň přihlásí
na regatu.

**Dva zapisovatelé:** každý zapisuje do téže rozjížďky na svém telefonu.
Aplikace zápisy porovná a zvýrazní rozdíly (prohozené lodě, loď, kterou
jeden nemá); zapisovatelé vyberou správné pořadí. S jedním zapisovatelem
se krok přeskočí.

**Papír zůstává:** k rozjížďce jde přiložit fotku papírového zápisu jako
doklad. Kdo telefon na vodě nepoužije, přepíše papír doma do dnešního
formuláře; ten se zjednoduší (lodě po kategoriích).

**Časy se ukládají vždycky**, i když se podle nich zatím nepočítá: až
přijde přepočet na handicap, budou data, a pomůžou i u protestů.

**Technicky:** cílová obrazovka je jediné místo správy s javascriptem —
klepání v reálném čase bez něj nejde. Zbytek správy zůstává bez něj.

**Pořadí stavby:**

1. ~~Cílová obrazovka: start, klepání s časem, opravy, kódy, odeslání jako
   návrh.~~ **Hotové 22. 9. 2026** (`/sprava/{rocnik}/vysledky/{regata}/{cislo}/cil`).
   Ukládá se po každém klepnutí celá sada, takže „odeslání" není zvláštní
   krok — rozjížďka je od založení v návrhu. Přetahování je zatím šipkami
   o místo; čas zůstává u místa v pořadí, ne u lodi.
2. ~~Poznávací znak na účasti a pozdní přihláška z cílové obrazovky.~~
   **Hotové 22. 9. 2026.** Znak je na účasti (platí pro celou regatu) a
   stojí na tlačítku lodi. Tlačítka mají lodě na regatě, zbytek ročníku je
   v „Dalších lodích" — klepnutí je zapíše a přihlásí. Nová loď jde přidat
   přímo z obrazovky; **majitele vyžaduje**, protože loď ho v modelu mít
   musí a stojí ve výsledcích vedle ní.
3. ~~Fotka papíru u rozjížďky (R2, jako fotky článků).~~ **Hotové
   22. 9. 2026.** Přikládá se u zápisu rozjížďky, nahrát ji smí pořadatel
   i u podepsaných čísel — doklad není zásah do zápisu. Veřejně nikde není,
   autora doplní API z přihlášeného a na souhlas se neptá.
4. ~~Dva zapisovatelé a porovnání.~~ **Hotové 22. 9. 2026.** Každé uložení
   zápisu zakládá **snímek toho, kdo ukládal** (`ZapisyNavrhu`). Výsledky
   zůstávají jedny — drží se v nich poslední uložená verze — ale starší
   nezmizí a obrazovka *Porovnání zápisů* je postaví vedle sebe po místech
   v cíli, zvýrazní rozdíly a nechá vybrat platnou. S jedním zapisovatelem
   je snímek jeden a porovnávat se nemá s čím.
5. ~~Podržení klepnutí bez připojení (jen pojistka, signál je).~~
   **Hotové 23. 9. 2026.** Neuložený stav leží v úložišti prohlížeče, takže
   přežije zhasnutou kartu i vybitý telefon, a odešle se sám — hned po
   návratu signálu, jinak co půl minuty. Záloha se pozná podle **otisku
   zápisu**, ze kterého vznikla: když se zápis mezitím změnil (uložil druhý
   telefon), nic se nepřepíše potichu a obrazovka nabídne odeslat, nebo
   zahodit.

## Výpadek zdroje není klid (oponentura, 5. 10. 2026)

**U výstrahy je ticho samo o sobě tvrzení.** Widget ČHMÚ při výpadku zdroje
zmizel a čtenář si z prázdného místa odvodil, že nic neplatí — „žádná
výstraha" a „zdroj se nepodařilo ověřit" se od sebe nedaly poznat.

Blok proto zůstává vždycky a místo klidné věty se zelenou tečkou ukáže
dutou šedou a větu, že se výstrahy nedaří načíst a že to neznamená, že
žádná neplatí. Odkaz na ČHMÚ platí i tehdy — při výpadku dvojnásob, je to
jediná cesta, jak se k výstrahám dostat.

**Ostatní widgety mizet smějí.** Teplota vody ani vodočet nic netvrdí tím,
že tam nejsou; výstraha ano. Teplota navíc stáří měření ukazuje sama
(„Snímek 3. 10., před 2 dny“), takže denní běh úlohy se nedá splést
s dnešním snímkem.

## Verze bodovacích pravidel (oponentura, 5. 10. 2026)

**Body se neukládají, počítají se při čtení** — a to je správně, protože
přepočet celého seriálu musí jít kdykoliv spustit znovu. Má to ale druhou
stranu: dokud byla pravidla konstanty v kódu, změnila oprava výpočtu body
i u ročníku, který se vyhlásil loni. Z uložených pořadí a kódů se pak nedá
zjistit, podle čeho se vyhlašovalo.

Co už v datech bylo, tam zůstává: **počet škrtů** na ročníku a závodě,
**koeficient** a **bonus** 24hodinovky. Tyhle hodnoty jsou věc ročníku, ne
pravidlo v kódu, a komentář u nich to říkal od začátku.

Co bylo v kódu a přitom to rozhodčí může upřesnit, drží teď
`Features/Bodovani/PravidlaBodovani.cs`:

| Pravidlo | V1 | Odkud |
|---|---|---|
| Diskvalifikace v regatě do seriálu | 20 bodů | podklady rozhodčího, 22. 9. 2026 |
| Přirážka za kód k počtu přihlášených | +1 | ZPJ 2025–2028, A5.2 |
| Náprava (`RDG`) za posledním dokončivším | +1 | provizorium, než to umí fáze 5 |

**Ročník nese číslo verze** (`Serie.VerzePravidel`, výchozí 1) a výpočet si
podle něj pravidla vyzvedne. Neznámá verze je **chyba, ne tichý návrat
k poslední**: ročník se nesmí spočítat podle něčeho jiného, než podle čeho
se vyhlašoval.

**Nová verze nikdy nemění starší.** Až rozhodčí něco upřesní, přidá se `V2`
a ročníky s jedničkou dál počítají podle jedničky. Že refaktoring nic
nepohnul, drží `SerieTests` — pořadí proti skutečnému sešitu rozhodčího.

Verzi vydávají i veřejné odpovědi (detail zastávky, průběžné pořadí), ze
stejného důvodu jako počet škrtů: bez ní se tabulka nedá zkontrolovat.

**Hranice, které oponent připomněl, už pokryté jsou:** shoda bodů proti
sešitu (`SerieTests`), neúčast jako počet lodí kategorie
(`PoradiTests.Lod_ktera_nestartovala_dostane_pocet_lodi_kategorie`)
a zrušený či neodjetý závod
(`PoradiTests.Poradi_se_pocita_jen_z_odjetych_a_publikovanych_zastavek`).

## Zastaralý soubor ročníku (oponentura, 5. 10. 2026)

**Idempotence chrání před opakováním téhož souboru, ne před jeho
zastaralostí.** Soubor ročníku se připraví jednou, během sezóny vzniknou
nové výsledky a publikace — a pozdější nahrání toho původního souboru je
přepíše. Obojí jsou platná data, takže to import sám nepozná. Přepsání
provozních výsledků proto nesmí být vedlejší účinek nahrání kalendáře.

Import má tři režimy (`rezim`):

| Režim | Co dělá |
|---|---|
| `nahled` | **Nic neuloží.** Projde celým importem a vrátí ho zpátky, takže v odpovědi stojí přesně to, co by se stalo, i s kolizemi a otiskem ročníku |
| `bezpecny` (výchozí) | Uloží, ale **odmítne celou dávku**, kdyby přepsala výsledky zapsané v aplikaci, stáhla publikaci nebo vrátila stav zápisu |
| `oprava` | Přepíše i je. **Vyžaduje otisk** z náhledu, takže se nedá pustit naslepo |

**Rozdíl se nepočítá zvlášť, počítá se skutečným průchodem.** Náhled jede
týmž kódem jako import a pak se vrátí; odhad vedle kódu by se s ním dřív
nebo později rozešel.

**Otisk** je kontrolní součet toho, co import umí přepsat: revize sad
výsledků, stav zápisu a publikace. Náhled ho vydá, oprava ho musí poslat
zpátky — mezi náhledem a potvrzením mohl někdo zapsat výsledky a rozdíl,
který člověk viděl, už neplatí. Jméno lodi v otisku není: to se měnit může
a náhled kvůli němu zneplatňovat nemá smysl.

Co se jako kolize hlásí (`Features/Import/Prepis.cs`):

- přepsalo by výsledky zapsané v aplikaci (`Rozjizdka.Revize > 0`),
- smazalo by takovou rozjížďku, protože v souboru není,
- stáhlo by publikaci regaty nebo výsledků,
- vrátilo by stav zápisu zpátky v řadě,
- **založilo by nový závod na termín, kde už jeden je** a soubor ho
  nepojmenoval.

### Rozdvojení přejmenováním (nález D)

Slug je přirozený klíč importu **a zároveň adresa**, a to je past: rozhodčí
přejmenuje regatu v sešitu, generátor z nového názvu vyrobí jiný slug,
import ho vezme jako nový závod a ten původní zůstane — závody se nemažou.
Jedné události pak patří dvě řady výsledků, příloh a odběrů. V administraci
se slug nemění (`KalendarSprava.UpravAsync`), takže jediná cesta vede
souborem.

Řeší to **`puvodniSlug` v souboru** (6. 10. 2026): regata smí říct „tahle
je ta, co u vás leží pod adresou X", a import ji přejmenuje místo toho, aby
založil druhou.

| Věc | Jak | Proč |
|---|---|---|
| Co se mění | **Jméno. Adresa zůstává** | Odkaz na zastávku už mohl někam odejít — totéž pravidlo drží administrace (`KalendarSprava.UpravAsync`) |
| Opakované nahrání | Páruje se zas přes `puvodniSlug` | Slug v databázi se nezměnil, takže nový slug ze souboru nesedí — a zůstává to idempotentní |
| Sám na sebe | Odmítne se | Přejmenování se vyplňuje jen tehdy, když se adresa liší |
| Na adresu, která v ročníku není | **Odmítne se** | Mlčky založit nový závod je přesně to rozdvojení, kterému má bránit; překlep by se poznal až podle dvou řad výsledků |
| Řetěz A → B → C | `puvodniSlug` ukazuje pořád na **A** | Slug se při přejmenování nemění, takže adresa B u nás nikdy nevznikla |
| První import do prázdna | Projde i s `puvodniSlug` na nic | Do prázdna se nedá nic rozdvojit a soubor musí zůstat nahratelný při obnově ze zálohy |
| Na adresu jiné regaty ze souboru | Odmítne se | Dvě regaty jednu adresu sdílet nemůžou, jinak si soubor sám určí, která tu druhou přepíše |
| Kolize podle termínu | U přiznaného přejmenování mlčí | Kdo řekne, že přejmenovává, rozdvojení nedělá |

**Není to umělý importní identifikátor**, který oponent doporučoval a který
jde proti rozhodnutí zapsanému v `CLAUDE.md` i v `ImportHandler` (*sloupec
„externí id" by do schématu propsal tvar zdrojového souboru*). Klíčem
zůstává slug; soubor k němu umí jen přidat větu o přejmenování. Řeší to
navíc i případ, na který vodítko podle termínu nestačí — přejmenování
**spolu se změnou data**.

## Rozcestník správy (6. 10. 2026)

**Zadání od Filipa:** *„potřebuji zpřehlednit menu tak, aby bylo na první
pohled jasné, co mám za možnosti pod jakou rolí"* a *„po přihlášení chci, aby
mě systém intuitivně navedl k zadání podle toho, kdo jsem"*.

**Co bylo špatně.** Jedinou cestou do správy byla rozbalovací nabídka pod
ikonkou účtu: deset odkazů pojmenovaných slugem ročníku („Kalendář
2026-nanecisto"). Kdo přišel zapsat dojezdy, musel vědět, že se na to jde přes
Výsledky. Přihlášky, směrnice a medailonek pořadatele v nabídce nebyly vůbec
a chodilo se na ně oklikou z kalendáře. Rozcestník neexistoval — ani `/sprava`,
ani `/sprava/{ročník}`.

**Co s tím.** `/sprava` a `/sprava/{ročník}` jsou rozcestníky:

1. **Co teď** — spočítané z dat, ne seznam obrazovek. Vrácené výsledky („1×
   k revizi, rozhodčí napsal, co je špatně"), nejbližší vypsaná regata (v den
   závodu rovnou „Zapsat dojezdy"), hotové rozjížďky, které nejsou venku.
2. **Regaty** — u každé výsledky, přihlášky i směrnice pohromadě. Pořadatel
   jedné zastávky vidí jen tu svoji.
3. **Celý ročník** a **mimo ročník** — u každé položky stojí **role, ze které
   plyne**: Kalendář *rozhodčí*, Lodě a kapitáni *správce*, Novinky *editor*.

Nabídka vede na rozcestník jedinou položkou **Správa** a zbytek pouští; kdo má
roli ve víc ročnících, dostane zkratky přímo na ně. Kdo má jediný ročník a nic
nad ním, je z `/sprava` přesměrovaný rovnou do něj.

**Oprávnění počítá jedno místo** — `web/lib/co-smim.ts`, **doslovný přepis
`Prava.Smi`** ze serveru včetně toho, že rozhodčí není stupeň. Nabídka si je
dřív odvozovala sama a **jen z rolí na ročník**, takže kdo měl roli na celý web
a žádnou v ročníku, neviděl ročníkové položky, ačkoliv na ty obrazovky smí
a po zadání adresy ho pustily. Dvě místa s vlastní pravdou o právech se
rozejdou; proto je jedno. Ze stejného důvodu zrušená zastávka nenabízí odkazy,
které API odmítne — slib naprázdno je horší než chybějící odkaz.

## Ergonomie správy: jedno okno ve čtyřech patrech (12. 11. 2026)

Sezení nad ergonomií, patnáct Filipových postřehů nad snímky obrazovek.
**Rozhodnuto není nic než směr** — návrh čeká na revizi a teprve po ní se
staví. Zapsáno proto, aby se zítra nezačínalo od chatu.

Návrh k posouzení, osm obrazovek:
<https://claude.ai/artifact/C4EacNtk9FyjL7fimg6baP>

### Co Filip řekl

1. Okno veřejné regaty se osvědčilo (*„líbí se mi, jak jsme udělali toto
   okno"*) — **týž tvar chce pro ročník**: taby Kalendář, Průběžné pořadí,
   Přihlášené lodě.
2. Tím se **horní menu zkrátí na Ročník** a *Domů* se nakonec schová pod
   tlačítko ročníku.
3. **Okno Správy stejně** — z karet rozcestníku se stanou taby a obsah se
   vykreslí rovnou pod nimi: *„ušetřili bychom jeden krok."*
4. Obecné články jsou obsah tabu, ne vlastní stránka.
5. Oprávnění na celý web totéž.
6. **Pravidlo se čte z drobečků:** co visí pod *Správa*, je tab Správy; co
   pod *Ročník*, je tab Ročníku. Taby se vypisují podle práv, takže pruh je
   zároveň odpověď „co můžu spravovat".
7. Veřejnou navigaci strukturovat podle toho, kdo přišel — **Závodím /
   Fandím** — a vedle toho **Legislativa** (Pravidla, Nápověda, Osobní
   údaje). Do plánu, ne na teď: tabule na televizi **ve dvou provedeních**
   (pasivní automat, který sám vybírá zajímavé souboje a důležité momenty,
   a aktivní s pohybem v mapě a fokusem na závodníka), učení toho automatu
   z toho, jak diváci doopravdy sledují, a appka pro závodníka a posádku co
   nejdřív.
8. **Pruh partnerů nevidí správce ani rozhodčí.** (Rozbor i vzorec jsou
   v `docs/SCENARE-OVLADANI.md`, *Pruh partnerů ve správě*; otevřená otázka
   „jen `/sprava/**`, nebo i veřejné stránky" je tímhle zodpovězená na
   druhou možnost — váže se to na roli, ne na adresu.)
9. Když se značka v záhlaví překryje s nadpisem, **zmenšit ji do proužku**.
10. Karty regat v kalendáři chtějí lepší design.
11. **Mapa se občas nevykreslí celá** — chybí dlaždice podkladu, trať
    a značky se kreslí. Vada, ne ergonomie; vlastní stopa.
12. Tab **Výsledky ve správě má zavádějící jméno** a nese rozjížďky,
    workflow, trať, kdo je na vodě i lodě pohromadě. Celé obsahové okno chce
    revizi; kandidát je master–detail nad rozjížďkami po vzoru prvků trati.
13. **Zápis rozjížďky** chce přesuny pořadí, shodný čas a kódy přímo
    v tabulce (když to stav dovolí) a **rozpoznání papírového zápisu
    z fotky, které navrhne změny** jako asistent, ne jen uloží doklad.
14. Kalendář je taky tab, i se svými vnitřními taby Pohár / Komunitní akce.
15. **Design se schvaluje první**, pak se podle něj sjednocuje zbytek.

### Čtyři patra, jeden komponent

Není to nová navigace. `DlazdiceSekci` (`web/app/prepinac-sekci.tsx`) je
obecná a dnes ji plní `polozkyZastavky`; `polozkyRocniku` (ř. 181
v `web/lib/co-smim.ts`) a `polozkyWebu` (ř. 455) jsou hotové seznamy
odvozené z týchž práv. Patra jsou pak tahle:

| Patro | Taby | Stav |
|---|---|---|
| Veřejný ročník | Úvod · Kalendář · Pravidla ročníku · Průběžné pořadí · Lodě ročníku · Novinky | nové |
| Veřejná regata | Úvod · Vypsání · Směrnice · Trať · Startovka · Výsledky | stojí |
| Správa webu | Ročníky · Obecné články · Oprávnění · Co web stojí | nové |
| Správa ročníku | Co teď · Regaty · Kalendář · Zápis výsledků · Lodě a kapitáni · Novinky · Oprávnění | nové |
| Správa regaty | dlaždice úkonů (*Výsledky* se jmenují *Rozjížďky*) | stojí |

Složení tabů je po konziliu (níž), ne z prvního návrhu: *Otázky k aplikaci*
z pruhu ročníku vypadly, veřejnému ročníku přibyla *Pravidla ročníku*.

**Jeden pruh naráz.** Na pracovní obrazovce stojí pruh jejího patra a nic
víc; nadřazená patra nese drobeček. Jinak by nad výsledky regaty byly tři
pruhy pod sebou a u kalendáře čtvrtý.

**Vnitřní přepínač má jiný tvar** — segmentovaná pilulka (Pohár / Komunitní
akce, kategorie u pořadí), menší a bez barevné hrany. Dva stejné pruhy nad
sebou splynou v jeden.

**„Co teď" zůstává, jako první tab ročníku.** Vzniklo jako oprava tiché
předávky zápisu rozhodčímu (8. 10. 2026) a je to jediné místo, které
rozhodčímu s osmi regatami řekne, u které něco visí. Tím se zároveň
rozhoduje otevřený *Návrh zrušit rozcestník ročníku* (27. 10.,
`docs/SCENARE-OVLADANI.md`): rozcestník **nezaniká, mění tvar**, a všechny
tři námitky proti jeho zrušení padají — stránka nezveřejněné regaty není
potřeba, „Co teď" zůstává přehledem napříč regatami a věci celého ročníku
mají pořád kam patřit.

**Co teď a Regaty jsou dva taby, ne jeden slepenec** — jedno jméno nad dvěma
různými věcmi je přesně vada z postřehu 12.

**Barva patří agendě, ne patru.** Výsledky mají `--ukon-vysledky` v ročníku
i u regaty, Lodě dědí barvu přihlášek. Nové agendy dostanou vlastní tokeny
ve stejné sytosti. Výjimka je *Co teď*: teplá cihlová, jediná teplá barva na
webu, protože to není agenda, ale upomínka.

**Žádná adresa se nemění.** `/sprava/{ročník}/kalendar`, `/vysledky`,
`/lode`, `/opravneni`, `/clanky` adresy mají; mění se jim hlava, ne cesta.
Drobečky, odkazy i mikrocache zůstávají, jak jsou.

### Pořadí

1. **Návrh a jeho schválení** — bez kódu (postřeh 15).
2. **Pilot: okno správy ročníku.** Patro mezi Správou a regatou, takže na
   něm vyjde najevo, jestli „jeden pruh naráz" drží. Ověřit na rolích
   pořadatel / rozhodčí / správce.
3. **Okno správy webu.** Otevřené: dnešní přesměrování při jediném ročníku
   a žádné roli na web (`web/app/sprava/page.tsx:65`) — doporučeno nechat.
4. **Veřejný ročník.** Jediná skutečně nová věc v celé řadě je **veřejný
   seznam přihlášených lodí ročníku** — u regaty existuje, u ročníku ne,
   takže je to práce i v API.
5. **Drobnosti** (8, 9, 10) — nezávislé; karty regat až podle schváleného
   designu.
6. **Vada mapy** (11) — vlastní stopa, nejdřív reprodukce.
7. **Velká přestavba obsahu** (12, 13) až po sjednocení navigace, jinak se
   na tytéž obrazovky sahá dvakrát. Rozpoznání papíru z fotky je samostatná
   úloha s jinou cenou i nejistotou, ne součást té fáze.
8. **Veřejné menu** (2 a 7) — dvě řešení téhož řádku, rozhodnout najednou.

### Konzilium pěti oborů (12. 11. 2026)

Návrh prošel třemi koly oponentury — ergonomie ovládání, vizuální design, UX,
názvosloví a čeština, jachting a ČSJ. **Celý závěr je v
`docs/konzilium/ZAVER.md`**, posudky vedle něj; tady je jen to, co mění plán.

**Patnáct rozhodnutí**, z nichž tři jsou věcné opravy, ne vylepšení:

- **Tabulka průběžného pořadí byla věcně špatně** a přepíše se celá: počítala
  závodovou stupnicí (vítěz 1 místo 0), ve sloupcích zastávek stály kódy
  jedné rozjížďky (`DNF`, `OCS`) a **škrtnuté číslo se sčítalo**. Seriál navíc
  nezná pořadí napříč kategoriemi — kdyby se zobrazilo, někdo podle něj vyhlásí.
- **Lano nesmí být šrafa.** Šrafa je obsazená publikací a ta druhý kanál nemá.
- **Dvě barvy úkonů se kryly na hex** (*Oprávnění* = *Směrnice*, *Co web stojí*
  = *Trať*), takže pravidlo „barva patří agendě" v návrhu samo neplatilo.

Dál: pruh ročníku má **sedm** tabů (*Otázky k aplikaci* se staly úkolem
v *Co teď*), jména tabů zůstávají **plná** (změřeno: zkrácená mřížka se láme
dřív než plná), barvu nese **jen vybraná dlaždice** a nevybraná 45 % do
`--tlumeny`, `--ukon-coted` se ruší a upomínku nese tečka, dotykový cíl je
**44 px** a práh mřížky **6,6 rem** (jinak má pruh na telefonu čtyři řady
a 196 px), drobeček **končí patrem, nikdy tabem**, a *Co teď* **nesmí být
prázdné** — v pilotu nejbližší zastávkou podle data, ve druhé fázi první
chybějící položkou řady vypsání → směrnice → trať → startovní listina.

### Co zbývá rozhodnout

**Filip:**

- Pořadatel jediné zastávky — landing okno ročníku, nebo rovnou okno jeho
  regaty? (Přesměrování ušetří klepnutí v den regaty a přidá ho po celou
  předsezónu, protože vypsat regatu jde jen z kalendáře ročníku.)
- Zůstává tab *Co teď* v pruhu i tomu, komu nikdy nic nevydá?
- *Legislativa* ve veřejném menu — jazyk navrhuje **Pravidla**.

**Rozhodčí Miloš** (bez jeho odpovědi se tabulka pořadí publikovat nemá):

- Od kolika odjetých zastávek se v ročníku škrtá a kolik škrtů má ročník
  s osmi? Do odpovědi se **škrt nekreslí vůbec**.
- Smí průběžné pořadí vyjít jako listina s datem, kategorií a jeho jménem?
- Platí od 2027 čtyři třídy, a píše se u shody veřejně, co rozhodlo?

## Koncept z telefonu u zápisu z vody (6. 10. 2026)

Z vlastního průchodu scénáře C7 (`docs/SCENARE-OVLADANI.md`) vyšla dvě místa,
kde se **ztrácel dojezd**. Obě jsou opravená.

**Porovnání neukazovalo, co leží v telefonu.** Staví vedle sebe snímky ze
serveru — jenže klepnutí, které kvůli konfliktu neprošlo, žádný snímek nemá.
Kdo sestavoval společný výsledek podle porovnání, o ně přišel a nic ho na to
neupozornilo. Porovnání teď koncept ukáže a vyjmenuje, co má navíc proti
uloženému zápisu.

**Po ruční opravě koncept zůstával ležet.** Při návratu na cíl se nabídl
k odeslání, čímž by právě dokončenou opravu přepsal. Ve formuláři zápisu jde
teď z konceptu **doplnit jedním klepnutím** a uložení ho **vyřeší**: co uložené
pokrývá, se zahodí, o zbytku se rozhoduje vědomě. Hláška na cíli navíc
vyjmenuje, které lodě by odeslání přepsalo — „Přesto odeslat" samo o sobě
neříkalo, že přepíše uložený zápis.

Klíč a tvar konceptu žijí v jednom modulu
(`web/app/sprava/[serie]/vysledky/[zavod]/[cislo]/koncept.ts`). Sahají na něj
tři obrazovky — cíl ho vyrábí, porovnání ho ukazuje, formulář ho řeší —
a rozdíl mezi třemi kopiemi by se poznal až ztraceným dojezdem.

**Ověřeno celým průchodem se dvěma účty:** konflikt → porovnání s konceptem →
doplnění do formuláře → uložení → návrat na cíl → přenačtení stránky. Pořadí
zůstalo správné a nic se nenabídlo k přepsání.

## Co ještě chybí (audit 8. 10. 2026)

Audit devíti oblastí: appka, bóje, upozornění, tracker, zbytky fáze 5, provoz,
zkouška ovládání, data a obsah, testy. Každá mezera se ověřovala **proti kódu,
ne proti tomuhle dokumentu** — a to byl dobrý nápad: na **33 místech vedl
dokument jako nehotové něco, co v kódu hotové je** (bonus 24hodinovky, rozstřel,
verze bodovacích pravidel, bucket na fotky, bóje, rozcestník správy). Všechna
jsou týmž dnem opravená. **Pracovat podle plánu bez kontroly v kódu tedy nejde**
a tenhle oddíl na tom nic nemění: i on zastará.

Podrobný výpis všech nálezů v repozitáři není — je to jednorázový běh. Tady je
to, co má následek.

### Co blokuje nejvíc

**Appka neumí přihlášení.** Je to pořád čtecí klient z fáze 3: čtyři obrazovky,
`app/src/lib/api.ts` posílá jen `accept: application/json` a v závislostech není
`expo-auth-session`, `expo-secure-store`, `expo-notifications` ani
`expo-location`. Blokuje to pět oblastí z devíti — bóje a cíl v appce, moje
lodě, účastnická upozornění i tracker, protože všechno visí na `/sprava/*`
nebo `/ja/*`. Web tok má hotový a `web/lib/oidc.ts` s appkou počítá.

**Fáze 7 není rozdělaná, je nezačatá.** Outbox nemá entitu ani migraci, tabulka
`Zarizeni` v modelu neexistuje, odesílací úloha žádná a e-maily nemají čím jít.
Jedna věc je ale napřed: data pro upozornění „změna trati" existují, protože
bóje se přenastavením nepřepisuje (`Boje.NahrazujeId` a `NahrazenaV`). Chybí odeslání,
ne záznam.

**Z fáze 8 stojí jen bóje.** Trasa jako entita neexistuje, mapa v projektu není
ani rozestavěná, appka neumí polohu. Nález G je u bójí už dodržený — roli
kontroluje `BojeEndpoints.SmiAsync`, ne až obrazovka — takže zbývá pro vlastní
trasu a živé polohy.

**Protesty stojí na jednom chybějícím poli.** U výsledku není kam zapsat číslo
(`Features/Zavody/Zavod.cs`), takže ZFP ani náprava nemají kde být. Dokud to
pole nevznikne, nejde fáze 5 dokončit ani s odpověďmi rozhodčího.

~~**Bóje mají API, ale nikdo je nepoužívá.**~~ **Hotové 9. 10. 2026** —
`/sprava/{ročník}/boje/{regata}` pípne polohu z telefonu, přenastaví
a sebere; `tools/fake-api.py` bóje umí včetně pravidel a role, takže se
dají zkoušet lokálně. **Zbývá appka** (nemá přihlášení ani polohu)
a **mapa** — obrazovka zatím vypisuje souřadnice.

### Co by bolelo při závodu

**Migrace jdou při startu a není k nim záloha.** `Program.cs` pouští
`MigrateAsync()` při každém náběhu a nejbližší bod obnovy je noční záloha
z platformy, tedy až 24 hodin stará. O závodním víkendu je to den zápisů.
Mechanismus z toho být nemusí a není: **ruční dump před nasazením je od
9. 10. 2026 zapsaný postup** (*Den závodu*), ne něco, co si někdo musí
pamatovat.

~~**Obsahový bucket nemá druhou kopii.**~~ **Opraveno 11. 10. 2026** —
`platform/scripts/backup.sh` zrcadlí i obsahový bucket. Při stavbě se
ukázalo, že **žádný token R2 nedosáhne na oba buckety**, i když jsou
v témže účtu: skript proto čte klíčem aplikace a zapisuje klíčem
platformy. Je to bezpečnější než jeden token na obojí — kompromitovaná
aplikace se k zálohám nedostane.

~~**Zelené nasazení, které nic nenasadilo.**~~ **Opraveno 9. 10. 2026.** Krok
`Deploy` i krok `Ověřit, co doopravdy běží` byly podmíněné
`vars.DEPLOY_WEBHOOK != ''`, takže prázdná proměnná dávala úspěšný běh,
nedotčenou produkci a nulovou stopu. Ochrana ze 6. 10. na to mlčí právem —
hlídá, *co* se nasazuje, ne *jestli* se nasazuje.

Úloha `nasazeni` teď začíná krokem **Je kam nasadit**, který při prázdné
proměnné skončí chybou dřív, než se vůbec přečte produkce; obě podmínky na
prázdnou proměnnou zmizely, protože to byly ony, kdo tu poruchu vyráběl.

~~**Pro den závodu neexistuje postup.**~~ **Napsaný 9. 10. 2026:**
[DEN-ZAVODU.md](DEN-ZAVODU.md). Dump před nasazením, pořadí kroků při výpadku
(a jak podle odpovědi poznat, jestli leží API, kontejner, nebo celý server),
proč **nasadit starší commit nejde a `obnova` to neřeší** — ta pouští jen
případ nečitelné `/verze` a rozchod háčku s produkcí, cesta zpět je `git
revert`. A to, co u vody rozhoduje: rozdělaný zápis v `localStorage` přežije,
načtení stránky bez signálu ne.

**Zátěžový test nikdy neproběhl a míří mimo cache.** Postup v
`platform/docs/PROVOZ.md` jde na kontejner `orlickypohar-web-1`, tedy mimo
nginx, který se kvůli špičce postavil.

~~**Hláška u konfliktu tvrdí nepravdu, když je telefon sdílený.**~~
**Opraveno 9. 10. 2026.** `RevizeNesedi` říkala „Rozjížďku mezitím uložil
někdo jiný" i tehdy, když to byl tentýž účet na druhém telefonu — a to je
u vody pravděpodobné (zkouška C7).

Nebylo to jen přeformulování: **autora poslední revize jde dohledat.**
`UlozAsync` zapisuje ke každému uložení snímek (`ZapisyNavrhu` s
`UzivatelId`), takže při konfliktu stačí porovnat jeho autora s tím, kdo
ukládá, a vybrat mezi `RevizeNesedi` a novým `RevizeNesediTentyzUcet`.
Dotaz jde **jen při konfliktu**, ne při každém uložení. Jeden integrační
test zkouší obě větve naráz: druhý telefon téhož účtu a cizí účet.

### Co se zapne prvními skutečnými přihláškami

~~**Veřejný našeptávač vydává jména majitelů.**~~ **Opraveno 9. 10. 2026.**
`GET /lode/napoveda?vse=true` odpovídal bez tokenu celým seznamem včetně
`majitel`, ačkoliv veřejná startovní listina vydává jen kormidelníka a majitel
je jinak jen pod `/sprava/`. Smysl to má i u vygenerovaných jmen: první
skutečná přihláška z nich udělá skutečná, protože formulář bez vyplněného
majitele zapíše jako majitele kapitána.

**Jeden řádek v projekci to ale nebyl.** Jména majitelů vypisoval i veřejný
formulář přihlášky, v nabídce lodí (`datalist` s `lode-poharu` na stránce
`prihlaska`) — tedy ne jen API, ale i stránka. Pole z `NapovedaLodiDto`
zmizelo, nabídka ukazuje kormidelníka a drží to `NapovedaTests`: pojistka na
tvar DTO nově zakazuje `majitel`, ne jen kontakty. Integrační test se navíc
ptá **syrového těla** odpovědi, protože tvrzení nad typem, který to pole už
nemá, by nehlídalo nic.

Klient se přegeneruje **až po nasazení** (`packages/api-client/generuj.sh`
stahuje dokument z běžícího API), takže `schema.d.ts` nese majitele ještě
o jedno PR dýl; web ho mezitím nečte.

~~**O zpracování osobních údajů není nikde nic.**~~ **Stránka `/osobni-udaje`
hotová 9. 10. 2026**, odkazuje na ni zaškrtávátko v přihlášce i kebab v menu.
Rozhodnutí, která si to vyžádalo (Filip, 9. 10. 2026): **správci jsou dva** —
provozovatel webu za web a databázi, pořadatel za přihlášky na svou zastávku;
**žádost jde na obě strany**, na adresu provozovatele i pořadateli regaty;
**retence zůstává ta, kterou dělá kód**. Stránka pokrývá přihlášky, výsledky
a startovní listiny, účty i fotky.

**Adresa provozovatele je v konfiguraci** (`KONTAKT_UDAJE`), ne v kódu — a
dokud je prázdná, stránka o ní mlčí a pošle čtenáře za pořadatelem. Doplnit ji
je jeden řádek v compose.

Zbývá na tom jediné, co stránka přiznává nahlas: **smazat se pořád nedá
tlačítkem**, mazací endpoint nad lodí, osobou ani ročníkem neexistuje. Minimalizace a retence hotové jsou a jsou dobré
(`UklidKontaktu.cs` maže kontakty starší než začátek předloňského roku),
jen se netýkají jmen posádky ani záznamu osoby, a **smazat se nedá nic**:
mazací endpoint nad lodí, osobou ani ročníkem neexistuje. Žádost „smažte mě"
se dnes vyřídí jedině ručním SQL na produkci.

~~**Pruh ukázkových dat nerozlišuje ročník.**~~ **Opraveno 9. 10. 2026** — a
nebylo to „jakmile se vypíše 2027", jak tu stálo: **lhalo to už tehdy.** Ročník
2027 je publikovaný od 8. 10. 2026, `nactiSerie` ho vrací první (ověřeno na
produkci dotazem na `/serie`) a úvodní stránka ho bere jako aktuální, takže pruh
visel nad termínovou listinou od rozhodčího a tvrdil o ní, že je vymyšlená.

Pruh se teď váže na ročník, o kterém stránka je (`patriPruh`
v `web/app/ukazka.tsx`): `/serie/{slug}` a `/sprava/{slug}` podle slugu, **úvod
podle toho, jestli je ukázkový některý publikovaný ročník** — úvod je smíšený,
pořadí a novinky bere z předchozího ročníku, dokud je ten nejnovější nemá, takže
se ukázková data objeví i nad neukázkovým ročníkem. Jinde pruh není. Seznam
ročníků čte server (`web/lib/ukazka.ts`) a posílá ho v props; v klientském
balíku by z `process.env` zbylo prázdno, tedy pruh, který nikdy není.

**Ročník 2027 je devětkrát `Planovany`.** Celý řetěz veřejných přihlášek
a vývěsky — vedený jako hotový — nikdy neběžel na skutečných datech. Dokud se
aspoň jedna zastávka nepřepne na `Vypsany`, je to nevyzkoušené.

### Druhá vrstva, která chybí

Žádné **bezpečnostní hlavičky**: `Content-Security-Policy`,
`Strict-Transport-Security`, `X-Frame-Options` ani `Referrer-Policy` nejsou ani
ve webu, ani v nginxu, ani v Traefiku. Není to otevřená díra — tělo článku se
vykresluje strukturovanými bloky a `dangerouslySetInnerHTML` je v celém webu
třikrát, vždy nad QR kódem vyrobeným na serveru — ale je to chybějící druhá
vrstva.

Web **nemá service worker ani manifest**, takže jedno obnovení bez signálu
cílovou obrazovku sebere (rozdělaný zápis přežije, leží v `localStorage`).
Appka se šíří jako interní APK přes QR, takže pořadatel s iPhonem ji nedostane
vůbec.

**Testy.** Správcovské endpointy se testují přes službu, ne přes HTTP, a je to
zdůvodněné rozhodnutí: testovací hostitel nemá poskytovatele identity, takže se
k endpointu s platným tokenem nedostaneš (doc u `ClankySpravaTests`). Cena toho
rozhodnutí je, že **zapomenutá kontrola práv** na jednom z 23 souborů endpointů
by neprasknula — a rozsahy oprávnění nemají ani jeden test. **Jedna polovina
té ceny je od 8. 10. 2026 zaplacená**: `OchranaCteniTests` si endpointy
prochází samy a vynucují, že každý GET pod `/sprava/` a `/ja/` bez přihlášení
odmítne; `OchranaZapisuTests` dělají totéž pro zápisy. Nehlídají ale **roli**,
jen ten práh. Web a appka nemají
test žádný, takže změnu práv na serveru nikdo nehlídá proti
`web/lib/co-smim.ts`, který je má doslova přepsané. Věta, že Dependabot
nesleduje npm, tu stála omylem: `.github/dependabot.yml` má npm pro `/web`
i `/app`, jen s vypnutými majory u `expo`, `expo-router` a `react-native`.
Co z toho plyne pro otevřená upozornění, je v oddílu *Zranitelnosti v appce*.

### Zkouška ovládání

Sezení s pořadatelem **neproběhlo.** Tvrzení, že na mocku neběží šest
scénářů, ale **z větší části neplatilo už v době, kdy se psalo** — prověřeno
proti kódu 9. 10. 2026:

| Scénář | Audit tvrdil | Jak to je |
|---|---|---|
| C3 vyvěsit směrnici | neběží | platilo; **hotovo 9. 10. 2026** — mock přijímá `POST .../zastavky/{zavod}/smernice` |
| skupina D | není účet rozhodčího | **neplatilo** — `zdenek` je rozhodčí celého ročníku (`OPRAVNENI` ve `fake-api.py`) |
| A5 skryté výsledky | neběží | příznak mock číst uměl; **hotovo 9. 10. 2026** — správce ho přepíná za běhu jako v API |
| A7, E5 dva ročníky | neběží | **E5 běží** nad `data/2027-kalendar.json`; **A7 zbývá** |
| C5 25–30 lodí | mock jich má 22 | **neplatilo** — 22 je *účastí na izolepě* z 37 lodí ročníku a scénáře říkají, že to stačí |

**Zbývá tedy A7 a sezení se skutečným pořadatelem.** Dva ročníky naráz jsou
přestavba mocku, ne přílepek: `D` je jeden globální ročník, na kterém stojí
celý soubor. Scénáře samy jsou v `docs/SCENARE-OVLADANI.md`.

### Co z toho vědomě nedělat

Stav 503 u výpadkové stránky (zdůvodněno v *Zbývá doladit*), historie kategorie
lodi, protesty do odpovědí rozhodčího, handicap do doby, kdy bude potřeba.
To nejsou mezery, to jsou rozhodnutí.

### Pořadí

1. ~~**Přegenerovat klienta z OpenAPI**~~ — **hotovo 8. 10. 2026**, a na
   něm postavená ~~**obrazovka bójí**~~ **9. 10. 2026**.
2. ~~**Pruh ukázky podle ročníku.**~~ **Hotovo 9. 10. 2026.** Mělo to být dřív
   než vypsaná zastávka — a ukázalo se, že pozdě to bylo už tak: pruh nad
   skutečným 2027 nevisel „až se vypíše", ale od jeho publikace 8. 10. 2026.
3. ~~**Majitel z našeptávače a stránka o osobních údajích**~~ — před otevřením
   přihlášek, ne po. **Obojí hotové 9. 10. 2026.** Majitel nebyl jeden řádek,
   jména vypisoval i veřejný formulář; stránka stojí na Filipových
   rozhodnutích o správcích, kontaktu a retenci a adresu bere z konfigurace.
4. **Vypsat jednu zastávku 2027** a vyvěsit u ní směrnici. Obsah, ne kód,
   a teprve tím se celý řetěz přihlášek a vývěsky zkusí na skutečných datech.
   **Je to až čtvrtý bod, ne druhý** (opraveno 9. 10. 2026). `Vypsany`
   znamená, že se lodě smějí hlásit, takže ho nesmí předběhnout ani únik
   majitele z našeptávače, ani chybějící stránka o osobních údajích. Původní
   pořadí si odporovalo samo: bod o přihláškách u sebe měl „před otevřením
   přihlášek, ne po" a stál za vypsáním.
5. ~~**Zelené nasazení bez nasazení** a **postup pro den závodu** včetně dumpu
   před migrací.~~ **Obojí hotové 9. 10. 2026** (*DEN-ZAVODU.md*).
6. ~~**Hláška u konfliktu**~~ **hotová 9. 10. 2026**, a s ní i **doplnění
   mocku** — až na A7. Mock umí vyvěsit směrnici (C3) i přepnout skryté
   výsledky (A5); tři z pěti nálezů auditu přitom neplatily, viz *Zkouška
   ovládání*.

~~Appka, upozornění a tracker až potom: jsou to největší kusy, ale na první
závod (15. 5. 2027) nemají vliv.~~ **Přepsáno 11. 10. 2026** — pro tracker to
platí dál, pro upozornění ne. Viz *Pořadí po 11. 10. 2026* níž.

### Co je v appce důležité (Filip, 11. 10. 2026)

Doslova: *„nejdůležitější věci v app je tracker, pushky, stavy rozjížděk,
rychlé protesty, přihlášky, posádky a správa lodi, startování rozjížděk,
cílová funkcionalita a stavění trati."* K tomu: *„tohle je zrovna
funkcionalita, kterou by appka měla mít… proto i API apod."*

<b>Stavění trati je na tom seznamu poslední</b> a čtení trati na něm není
vůbec — nabízel jsem ho jako levný první krok a je to vedle.

Ten seznam se dělí podle toho, co které položce chybí:

| Co | Stav |
|---|---|
| přihlášky, posádky, správa lodi, stavy rozjížděk, cílová funkcionalita, stavění trati | **je v API i na webu**, v appce chybí jen obrazovka |
| rychlé protesty | **neexistuje nikde** — v API je jediná zmínka, komentář u stavu závodu „Protesty vyřízené"; je to zbytek fáze 5 a stojí na chybějícím poli pro číslo pravidla |
| startování rozjížděk | neověřeno, nejspíš taky nic |
| tracker, pushky | **nativní, jinde se udělat nedají** |

<b>Osm z deseti jsou zápisy, takže stojí na přihlášení v appce.</b> To je
jedna brána pro skoro celý seznam, a appka ho nemá vůbec.

<b>Co appka přidá nad prohlížeč na telefonu, je offline — ne obrazovky.</b>
Pípnutí v prohlížeči dnes funguje: `pipani.tsx` používá
`navigator.geolocation.watchPosition` a fotka jede přes
`capture="environment"`. Přenést obrazovky bez fronty by vyrobilo druhou
implementaci téhož, jen hůř udržovanou. Fronta v kódu nikde není
(`grep` na outbox/offline nenajde nic ve `web/` ani v `app/`).

### Pořadí po 11. 10. 2026

0. ~~**Vyvěšení směrnice nefunguje.**~~ **Spravené 12. 10. 2026** ve
   dvou krocích: Cloudflare odmítal požadavek s hlavičkou serverové akce,
   a pod tím se skrývala druhá příčina — `IFormFile` uvnitř záznamu
   s `[FromForm]` se nenaveze, což lámalo **všech osm** nahrávacích
   koncových bodů. Celé v oddílu *Nahrávání souborů*.

   ~~**Zbylá nahrávání převést na koncové body.**~~ **Odpadlo 12. 10.
   2026.** Nahrávání fotky bóje na produkci změřeno ostrým souborem
   a **prochází**; blokaci se nepodařilo reprodukovat ani s PDF. Stačila
   oprava vazby, která je nasazená. Podrobnosti i s měřením tamtéž.

1. ~~**Zálohy obsahového bucketu.**~~ **Hotové 11. 10. 2026**, commit
   `88f6b44` v repozitáři `platform`. Zálohuje se celý bucket
   `orlickypohar-fotky`, tedy `fotky/`, `prevzate/` i `smernice/` —
   vyvěšené směrnice jdou do téhož bucketu (`PlachetniSmernice.cs` skládá
   klíč `smernice/{id}.pdf`). Zrcadlí se přírůstkově, ověřeno obnovou a
   kontrolními součty, ne pohledem do logu.

   **Co z toho plyne pro pohár:** záloha běží v 3:30, takže **fotka
   nahraná po třetí hodině a smazaná před další nocí je pryč**. Fotky
   nahrává pořadatel, který má originál v telefonu, takže to snese — ale
   je to napsané v `platform/runbooks/RESTORE.md`, ne předpokládané.
2. **Přihlášení v appce.** Brána pro osm z deseti položek Filipova seznamu
   a podle auditu to, co blokuje nejvíc. Fáze 4 to předpokládá; dnešní věta
   *„rozhodne se až podle toho, jestli pořadatelé skutečně zadávají výsledky
   od vody"* v *Administrace i na mobilu* je tím rozhodnutá a neplatí.
3. **Fáze 7, upozornění.** Odhad 2–3 týdny. <b>Důvod, proč to jde nahoru:</b>
   3. 10. 2026 padlo, že **appka je oficiální vývěska závodu** — a vývěska,
   která neumí říct „start se odkládá", tu roli neplní. Broadcast navíc
   nepotřebuje účty, jen registraci zařízení, takže kus hodnoty jde udělat
   dřív než zbytek.
4. **Vypsat zbylé zastávky 2027 a vyvěsit směrnice.** Obsah, ne kód. Jarní
   vítr (15. 5. 2027) je `Vypsany` od 11. 10. 2026, zbylých osm je
   `Planovany` (ověřeno na produkci). **Blokuje to bod 0** — směrnici
   dneska vyvěsit nejde.
5. **Protesty a penalizace** — zbytek fáze 5, až po závodě. Chybí pole pro
   číslo pravidla u výsledku.
6. **Tracker.** Pro něj ta původní věta platí dál: je to samostatný projekt
   velikosti zbytku appky a na první závod nemá vliv.

Mimo pořadí visí dál: zátěžový test (míří mimo nginx), A7 v mocku, sezení
se skutečným pořadatelem a testy správy přes HTTP místo přes službu.

## Nahrávání souborů (12. 10. 2026)

Filip hlásil, že **nejde vyvěsit plachetní směrnici**. Hledalo se to dlouho
a stálo to tři mylné závěry, tak ať je tu celé — platí to pro všechna
nahrávání, ne jen pro směrnici.

### Co to bylo: Cloudflare, ne my

Požadavek **vůbec nedorazil k našemu nginxu**, takže v logu nebyl. Odmítal
ho Cloudflare stavem **403** a prohlížeč z té blokační stránky udělal
`An unexpected response was received from the server`; chybová hranice to
vykreslila jako výpadek, takže to vypadalo na naši poruchu.

Zúženo třemi pokusy, které se lišily jedinou věcí:

| požadavek | výsledek |
|---|---|
| multipart s PDF, **bez** hlavičky `Next-Action` | projde až k nám |
| hlavička `Next-Action` **bez** souboru | projde až k nám |
| **obojí naráz** | **403**, blokační stránka Cloudflare |

Pravidlo WAF se tedy chytá na kombinaci *„nahrávaný soubor v požadavku,
který nese hlavičku serverové akce"*.

**Opraveno tím, že nahrávání směrnice není serverová akce, ale vlastní
koncový bod** (`sprava/[serie]/smernice/[zavod]/nahrat/route.ts`).
Obyčejný formulářový POST hlavičku akce nenese, takže pravidlo nemá na co
reagovat — a navíc to funguje bez javascriptu.

**Proč ne výjimka ve WAF:** je v účtu, na který nedosáhneme, a plošné
*Skip* by vyplo managed pravidla pro celou správu. Filip: *„přijde mi to
bezpečnější než skipovat bezpečnostní pravidla"*. Souhlas — tohle
nevypíná nic.

**Co z toho plyne pro zbytek — a co se z toho ukázalo jako nepravda.**
Tady původně stálo, že fotky bójí, fotky lodí a obrázky k článkům jdou
stejnou cestou, takže je *„nejspíš postihuje totéž"*. **Změřeno 12. 10.
2026: nepostihuje.**

Nahrávání fotky bóje na produkci **projde** — ověřeno ostrým souborem ve
správě: `POST` na `/sprava/2027/boje/jarni-vitr` vrátil 200, fotka se
přepočítala a stáhla se z `orlickypohar-foto.klihovka.cz` jako
`…-480.webp`; zkušební fotka pak zase smazaná. Předtím devět variant
zvenčí (JPEG i PDF, 331 B až 900 kB, s `Next-Action`, s velkou cookie,
s `Origin`/`Referer` i s hlavičkami Nextu) — **ani jedna nedostala 403**,
všechny dorazily až k Nextu, který odpověděl svým `Server action not
found.`

Blokaci se tedy **nepodařilo reprodukovat ani s PDF**, tedy ani s tím,
co směrnici shazovalo. Co se mezitím na straně Cloudflare změnilo, nevíme
— do toho účtu nevidíme.

**Pro práci z toho plyne:** zbylá nahrávání se na koncové body převádět
nemusí, stačila oprava vazby, která je nasazená. Kdyby se 403 vrátilo,
vzor je u směrnice a převod je pak přímočarý.

**A poučení:** ta původní věta byla dohad označený jako *„neověřeno"*
a stejně se z něj v zadání další session stala práce k udělání. Dohad
patří buď změřit, nebo nepsat do pořadí úkolů.

### Dvě chyby, které u toho vylezly

**Přesměrování se skládalo z `pozadavek.url`** a prohlížeč skončil na
`https://0.0.0.0:8080/…` — v kontejneru je to vnitřní adresa, na které
Next poslouchá. Platforma to má mezi poučeními; `Location` je proto
relativní, prohlížeč si ji doplní sám a není co poskládat špatně.

**Hláška z API se zahazovala.** `hlaska` ve `web/lib/smernice.ts` četla
tělo rovnou jako JSON a sahala jen po našem poli `error`; bez něj zbylo
„API odpovědělo 400." a nešlo zjistit proč ani z logu. Teď se tělo čte
jako text a co z něj zbude, jde zkráceně do hlášky.

### Druhá příčina: `IFormFile` uvnitř záznamu se nenaveze

Po opravě Cloudflare dorazil požadavek až do API — a to odpovědělo
**400 s prázdným tělem**. Všechny čtyřistovky, které si `VyvesAsync`
vyrábí sám, nesou vysvětlení, takže prázdná znamenala selhání **před
handlerem**. Anonymní požadavek přitom dostal 401, tedy je to **za**
autorizací: zbyla vazba parametrů.

Reprodukováno 12. 10. 2026 bez databáze a bez Dockeru — drobná aplikace
se dvěma tvary parametru a týmž multipartem:

| tvar parametru | výsledek |
|---|---|
| `[FromForm] SmerniceFormular` s `IFormFile` uvnitř | **400, prázdné tělo** |
| `IFormFile? soubor` jako samostatný parametr | 200, soubor se naveze |

**Postihovalo to všech osm nahrávacích koncových bodů**, ne jen směrnici:
fotka bóje, fotka pořadatele, čtyři obrázky k článkům a papírový zápis
výsledků. Nahrávání souborů do API tedy nikdy nefungovalo; proti mocku
ano, protože ten vazbu neřeší.

Opraveno tím, že `IFormFile` je všude **samostatný parametr** a záznam
(`SmerniceFormular`, `FotkaFormular`, …) se skládá až v handleru — vrstva
služeb a její testy se tím nemění.

**Proč to nikdo nechytil:** nález auditu z 8. 10. 2026 — *správcovské
endpointy se testují přes službu, ne přes HTTP*. Zrovna ta vrstva, která
selhávala, nebyla pokrytá vůbec. Teď ji hlídá `VazbaNahraniTests`: jeden
test na tvar, který používáme, a jeden na ten, který to rozbil. Ten druhý
je schválně test cizího chování — až ho příští .NET spraví, spadne a bude
to pokyn, že se podpisy dají zjednodušit zpátky.

### Mimochodem, mikrocache

Při hledání se našlo nesouvisející: zóna `sprava` vrací **429** na
předběžná načtení Nextu (`?_rsc=`). Má `rate=10r/s burst=30 nodelay`
a v logu stálo `excess: 30.450` — Next při vykreslení seznamu odkazů ve
správě vystřelí desítky RSC požadavků naráz a do té dávky se nevejde.
Rychlost je pro ustálený provoz v pořádku, dávka je malá.

**Změřeno 12. 10. 2026** v prohlížeči na `/sprava/2027`, kde to Filip
viděl: jedno otevření té stránky vystřelí **66 požadavků `?_rsc=`**
a **19 z nich dostane 429**.

To číslo ale mění, co s tím dělat. Těch 66 nejsou levné požadavky —
každý je **plné serverové vykreslení stránky správy i s voláním API**.
Next si dopředu načítá všech devět regat krát čtyři odkazy (výsledky,
přihlášky, směrnice, bóje), celý ročník a věci mimo ročník; člověk si
pak otevře jednu.

Dvě cesty, a ta první řeší jen příznak:

- **Zvednout `burst`** (`deploy/cache/default.conf:208`) 429 odstraní,
  ale pustí těch 66 drahých vykreslení dovnitř. Web zvládne ~4,9
  vykreslení za vteřinu (změřeno 8. 10.), takže se fronta jen přesune
  z nginxu do webu.
- **Vypnout prefetch** na odkazech ve správě (`prefetch={false}`) řeší
  příčinu: správa není rozcestník, kde se bloudí, a předvykreslovat 66
  stránek dopředu je plýtvání i bez limitu.

Druhá cesta je ta správná, případně obojí. Bylo to **rozhodnutí pro
Filipa**, ne věc k tichému udělání — mění se tím, jak rychle obrazovky
správy naskakují po kliknutí. **Rozhodl 14. 10. 2026: vypnout prefetch**,
`burst` zůstává.

**Jak je to udělané:** ne atributem na devadesáti místech, ale jednou
komponentou `web/app/sprava/odkaz.tsx`, kterou správa importuje místo
`next/link`. Rozsypaný `prefetch={false}` by znamenal, že první nově
přidaný odkaz ho mít nebude a nikdo si toho nevšimne. Předvolba se dá pro
jednotlivý odkaz přebít, kdyby se někde předběžné načtení vyplatilo.

**Doloženo na nasazené obrazovce (15. 10. 2026).** Tentýž prohlížeč, tentýž
přihlášený účet, táž adresa `/sprava/2027`, jen jiná nasazená verze:

| | požadavků `?_rsc=` | 429 |
|---|---|---|
| před (`b8e73c1`) | **66** | 8 |
| po (`fba82e0`) | **8** | **0** |

Že to není cache prohlížeče, je ověřené tím, že v tomtéž tabu `/verze`
vrátilo `fba82e0`. Obrazovka se chová normálně — kliknutí na „Přihlášky"
u Jarního větru otevřelo `/sprava/2027/prihlasky/jarni-vitr`.

**Těch 8, co zůstalo, nejsou odkazy správy:** jsou to `/`, `/serie/2027`,
`/serie/2027/poradi` a `/sprava`, tedy hlavička a menu účtu, každý dvakrát.
Jdou mimo `sprava/odkaz.tsx`, vedou na veřejné stránky a mikrocache je
obsluhuje z cache, takže zůstávají.

Tři **503** z prvního měření padly přesně do okamžiku, kdy dobíhalo
nasazení — podporuje to domněnku, že 503 je výměna kontejneru, ne vada.

**Kolik to čekání doopravdy je (změřeno 14. 10. 2026):** čas do prvního
bajtu na veřejné stránce s voláním API a s vynechanou cache je ustáleně
**0,42–0,73 s**, ale **první požadavek po chvíli nečinnosti 1,2–2,8 s**
(`/serie/2027` 2,80 s, `/serie/2027/zavody/jarni-vitr` 1,18 s). Bez
prefetche se tedy nejvíc pozná **první** kliknutí po otevření správy, ne
každé. Stránky správy chtějí přihlášení, takže je to náhrada za ně, ne
ony samy — řádově ale totéž, protože sahají do téhož API.

Pozor na adresu: **`/2027` je 404**, ročník je `/serie/2027`. První
měření šlo omylem na `/2027`, takže měřilo rychlost chybové stránky —
rozdíl proti skutečnosti je ten chvost u prvního požadavku.

Dva požadavky z toho měření vrátily **503** a při opakování 200. Časově
to padlo do nasazení #257, takže to nejspíš byl výměnný okamžik
kontejneru, ne vada — jistota to ale není.

### Objem a hladina spolu nesedí (15. 10. 2026)

**Oprava 28. 12. 2026:** sedí, jen ne v krátkém okně. Povodí počítá objem
z hladiny, 0,15 mil. m³ na centimetr, tedy plocha kolem 15 km². Aktuální
objem se za hladinou o pár desítek minut opožďuje, a proto níž vycházela
pokaždé jiná plocha.

Widget ukazuje vedle sebe změnu hladiny a změnu objemu nádrže. **Jejich
poměr nevychází** a hledat v tom chybu nemá smysl — je to vlastnost zdroje.

Změřeno na denní řadě z produkce: Povodí mění **hladinu 57× za den**,
obvykle po centimetru, kdežto **objem jen 16×**, a to skoky od 0,15 do
0,9 mil. m³. Objem tedy za hladinou zaostává. Kdo z těch dvou čísel
dopočítá plochu nádrže, dostane pokaždé jinou: naměřeno 23,7, 16,7
a 13,1 km², přičemž Orlík má kolem 26.

Prošlo se při tom dvěma mylnými závěry, ať je po nich stopa:

- že si čísla protiřečí kvůli různým okrajům okna. Hladina se brala od
  prvního měření **uvnitř** okna, objem od měření nejbližšího jeho
  **hraně**. Sjednotilo se to (#278) a je to správně samo o sobě, ale
  nesoulad to nevyřešilo;
- že se každé počítá z jiné podmnožiny měření. Ověřeno po #279, kdy řada
  začala vydávat i objem: ze 143 bodů za den jich má objem 139, API i ruční
  výpočet ze stejných bodů dávají totéž. Hypotéza padla.

**Nedopočítávat tedy jedno z druhého.** Obojí je měření a každé má svou
přesnost; widget je ukazuje vedle sebe, ne jako kontrolu jednoho druhým.

### Nasazení ruší jedno druhé

Merge do `main` spustí nasazení a **novější běh ten rozdělaný ukončí**
(souběh ve workflow). Večer 11. 10. se tím zahodila dvě nasazení. Nic se
neztratí, protože novější build veze i starší commity, ale mezi
„smergnuto" a „venku" může být deset minut a dvě zrušené fronty — na to
myslet, když se něco zkouší hned po nasazení.

## Loďka u přihlášky (Filip, 9. 10. 2026)

*„Přihlášky by mohly mít loďku podle kategorie a stavu."*

**Hotové 9. 10. 2026** (`web/app/lodka.tsx`): tvar nese kategorii, barva
a výplň stav — vybarvená jede, prázdná čeká na pořadatele, tlumená je mimo
závod, červená je vyloučená. Dělení stavů je totéž, jaké obrazovka používá
na rozdělení seznamu (`skupinaStavu`), aby ikona a sloupce neříkaly každý
něco jiného.

**Je to jediné místo v kódu, které sahá na jména kategorií.** Kategorie
nejsou výčet, jsou to řádky v databázi a nic v nich neříká, jak je loď
velká; ročník 2026 má `Pod7m`, `Nad7m` a `Race` ze sešitu rozhodčího.
Tvar se proto přiřazuje podle jména a **co se netrefí, dostane neutrální
loďku** — jiný ročník tím nerozbije obrazovku, jen nedostane rozlišení.

**Rozdíl tvarů je při dvaceti pixelech jemný** a stojí za to to vědět: první
pokus se slil do jednoho trojúhelníku a musel se překreslit s mezerami mezi
plachtami. I tak nese ikona v tabulce přihlášek hlavně **stav**, protože
kategorie je stejně v záhlaví skupiny nad řádky. Hlasitější tvar by chtěl
větší ikonu nebo barvu podle kategorie — a ta se pere s barvou stavu.

## Nápověda a prokliky (9. 10. 2026)

**Zadání od Filipa:** *„budeme tam muset udělat help s návody jak co založit
a ty informační věty (např. o založení lodi) udělat s proklikem, ať je to
user friendly."*

**Co bylo špatně.** Aplikace na spoustě míst říkala, co se dá nebo nedá
udělat — a nechala člověka stát. „Lodě se přihlašují od vypsání" neřekne,
kde se vypisuje; „kapitána určuje správce ročníku" neřekne, kdo to je ani
kde se o to říct. Inventura webu našla **154 takových vět**: u 73 cílová
adresa v aplikaci existuje a jen tam nevedl odkaz, 55 potřebuje návod
a **26 nevede nikam, protože ta funkce není**.

**Co vzniklo.** Stránka `/napoveda`, veřejná a bez přihlášení, rozdělená
podle toho, kdo ji čte: *pro závodníky* (přihlásit loď, dostat se ke své
lodi, připojit posádku), *pro pořadatele* (v jakém pořadí to jde, vypsat
regatu, přihlášky, směrnice, bóje, výsledky, kdo co smí) a *když něco
nejde* (proč regata není venku, co aplikace neumí).

**Píše se podle kódu, ne podle představy.** Role jsou opsané z
`Kalendar.KdoSmi`, `Workflow.KdoSmi` a `Prava.Smi`, stavy z `RADA`.
Při psaní se tím našla **nepravda na obrazovce**: `/pripojeni` tvrdilo, že
první připojený k lodi je kapitán a že kapitán mění role. Kód dělá
z každého posádku (`Kody.RoleProNoveho`) a role mění jen správce ročníku
(`KapitanstviEndpoints.SpravceAsync`). Věta je opravená.

**Oddíl „Co aplikace neumí" je tam schválně.** Nejdražší je hledání
funkce, která neexistuje — založit ročník z webu, zapsat posádku ve
správě, změnit kategorii lodi, pozvat člověka rolí. Krátký seznam ušetří
víc času než kterýkoliv návod nad ním.

**Kotvy jsou součást kontraktu.** Odkazy do nápovědy míří na `#role`,
`#po-sobe`, `#vypsat-regatu`, `#prihlasky`, `#smernice`, `#boje`,
`#vysledky`, `#moje-lod`, `#posadka`, `#prihlasit-lod`, `#proc-neni-venku`
a `#co-neumime` z deseti míst ve správě i na veřejném webu. Přejmenovat je
jde jen s projitím odkazů.

**Propojeno je zhruba třicet pět míst** napříč správou i veřejným webem
(9. 10. 2026): prázdné stavy, odmítnutí podle role, hlášky z API (u těch
stojí odkaz vedle textu, protože do něj nejde), kód pro posádku, stavy
regaty a zápisu, bodování a veřejná přihláška.

**Druhá nepravda, kterou to odhalilo:** veřejná přihláška tvrdila, že
kategorii lodi v ročníku změní správce. Nezmění ji nikdo —
`Prihlaska.KategorieId` se zapíše při založení (`PrihlaskaNoveLodiAsync`
v `PrihlaskySprava.cs`) a dál ji přepíše jen import. Věta je opravená.

**Zbytek je fronta, ne hotovo.** Ze 154 vět zůstává přes sto takových, kde
by odkaz byl spíš ozdoba — výpadky, prázdné seznamy s formulářem hned pod
nimi, štítky stavů. Sahat na ně má smysl až po zkoušce ovládání
s pořadatelem: ta řekne, které doopravdy zdržují, a hlavně kolik dalších
tvrzení je nepřesných jako ta dvě výše.

## Zranitelnosti v appce: žádné overrides (10. 10. 2026)

> **Nadpis už neplatí (9. 11. 2026).** Overrides v `app/package.json` jsou:
> čtyři kvůli zranitelnostem — `node-forge`, `decode-uri-component`, `glob`
> a `minimatch@^10`, všechny ze 7. 11. 2026 (`60bf57a` a `35a348a`) — a pátý,
> `react-native-worklets` pod `expo-modules-core`, který s hlášeními
> nesouvisí. Oddíl zůstává jako záznam rozhodnutí z 10. 10. 2026: platí z něj
> úvaha, ne stav. Dnešní stav čti z `app/package.json` a z
> `gh api repos/file-pb/orlickypohar/dependabot/alerts`, ne odsud.

Dependabot měl na `app/package-lock.json` **čtyři otevřená upozornění** a žádné
z nich se nezavírá overridem. Balík PR #160 je nezavřel a žádný další balík je
nezavře, protože **ani jedno z nich se v řadě Expa 57 opravit nedá**.

**Stav po rozhodnutí z 10. 10. 2026:** `braces` (#7) a `node-forge` (#6) jsou
odmítnuté jako `tolerable_risk`, `uuid` (#1) jako `not_used`. **Otevřený
zůstává schválně jen `decode-uri-component` (#2)** — je to jediné ze čtyř, kde
oprava existuje a jednou přijde, takže slouží jako připomínka k přechodu na
Expo 58. Neodmítá se proto, že by byl nebezpečnější než ostatní.

> **Opraveno 10. 11. 2026:** poslední dvě věty **neplatí**. Upozornění #2 už
> otevřené není — commit 60bf57a z 7. 11. 2026 ho zavřel overridem
> `decode-uri-component: ^0.5.1` a `gh api .../dependabot/alerts?state=open`
> vrací 10. 11. 2026 prázdný seznam. Připomínkou k přechodu na Expo 58 je od
> té doby oddíl *Tlumené majory v appce, a co tím odkládáme* — schválně text
> v plánu, ne stav u Dependabota, protože ten se zavře, aniž by se ta věc
> vyřešila.

Že to není jen zastaralý strom, je potřeba říct přesně: `package.json` sice píše
`expo ~57.0.21`, ale lockfile drží **to nejnovější, co v řadě vyšlo** — `expo
57.0.27`, `expo-router 57.0.25`, `@expo/cli 57.0.28`, `metro 0.84.5` (ověřeno
10. 10. 2026). Expo se tedy posunulo a tranzitivní závislosti s ním, a všechna
čtyři upozornění přesto zůstala. Čekat na další patch v téhle řadě nemá smysl.

| Balík | Máme | Visí na | Oprava | Proč nic neděláme |
|---|---|---|---|---|
| `braces` (high, CVE-2026-93687) | 3.0.3 | `metro` → `metro-file-map` → `micromatch ^4.0.4` → `braces ^3.0.3` | **neexistuje** | není kam overridovat |
| `node-forge` (high, CVE-2026-85393) | 1.4.0 | `expo` → `@expo/cli` → `node-forge ^1.3.3`, a týž CLI ještě přes `@expo/code-signing-certificates` | **neexistuje** | není kam overridovat |
| `decode-uri-component` (medium, CVE-2026-45822) | 0.2.2 | **`expo-router`** → `query-string ^7.1.3` → `decode-uri-component ^0.2.2` | 0.5.0, ale dosažitelná jen přes Expo 58 | override rozbije `require` — **vyvráceno 9. 11. 2026, viz níž** |
| `uuid` (medium, CVE-2026-41907) | 7.0.3 | `@expo/config-plugins` → `xcode ^3.0.1` → `uuid ^7.0.3` | 11.1.1 | zranitelná funkce se nevolá |

**U braces a node-forge není co rozhodovat.** Obě advisory mají
`first_patched_version: null` — záplata neexistuje v žádné verzi, není to tak,
že by ji Expo jen nepovytáhlo. Čekání je jediná možnost a override není kam
namířit. Obě přitom běží jen při buildu: `braces` ve sledování souborů Metra,
`node-forge` v `@expo/cli` (dev server a podepisování `expo-updates`). Do
telefonu ani na server se nedostanou.

> **Opraveno 7. 11. 2026, oba řádky.** U `node-forge` ta věta platila do
> **27. 10. 2026**: ten den vyšla 1.4.1 a opravila i CVE-2026-85393, tedy
> #6. Overridovat nebylo kam a nebylo potřeba — rozsah `^1.3.3`, který si
> `@expo/cli` žádá, novou verzi pouští sám. Doloženo v oddílu *Třináct
> hlášení vedle #27*, včetně toho, proč o tom deset dní nikdo nevěděl.
> U `braces` není co řešit jinak: hlášení #7 GitHub **stáhl**
> (`gh api …/dependabot/alerts/7` vrací 7. 11. 2026 `410 has been
> withdrawn`), stejně jako #11–#15.

**U uuid vůbec nejde o nás.** Advisory GHSA-w5hq-g745-h8pq je *„missing buffer
bounds check in v3/v5/v6 when `buf` is provided"*. `xcode` volá uuid na jednom
jediném místě, `uuid.v4()` v `node_modules/xcode/lib/pbxProject.js:90`; v3, v5
ani v6 nepoužívá nikde a `buf` nepředává. **Zranitelná funkce se v téhle
závislosti nevolá**, takže override přes čtyři majory by neopravil nic — a cenu
by měl, protože Xcode na stroji není a generování iOS projektu by se buildem
ověřit nedalo. Není kam jít ani legitimně: `xcode@latest` je pořád 3.0.1
s `uuid ^7.0.3`.

**U decode-uri-component je potřeba opravit naši vlastní úvahu.** Neplatí u něj,
že „neběží na serveru ani se nepublikuje". `query-string` je v runtime buildu
`expo-router` — `build/fork/getStateFromPath.js` a `getPathFromState.js`,
tedy parsování deep linků — takže **decode-uri-component se do telefonu
publikuje.** Dopad je ale malý a ohraničený: DoS exponenciálním dekódováním
rozbitého percent-encodingu, čili appka zatuhne na škodlivém odkazu, na který
uživatel sám klikne. Žádný server, žádná data, žádná cizí loď.

> **Opraveno 6. 11. 2026:** ta věta o zatuhnutí na odkazu **neplatí**, a tady
> je čím se to vyvrátilo — bez toho by to za rok nebylo k rozeznání od dojmu.
>
> **Sabotáž.** `query-string@7.1.3` v čistém Node s
> `decode-uri-component/index.js` přepsaným na `throw` (6. 11. 2026):
> `stringify` a `extract` projdou bez dotyku, `parse` a `parseUrl` vyhodí.
> Zranitelný kód je tedy jen za `parse`/`parseUrl`.
>
> **A živá volání query-stringu v `expo-routeru 57.0.28` jsou jen
> `stringify`** — `build/fork/getPathFromState.js:273` a
> `build/react-navigation/core/getPathFromState.js:212`. Jediné
> `queryString.parse` (`build/react-navigation/core/getStateFromPath.js:499`)
> leží za zálohou, kterou `build/getLinkingConfig.js:90` bezpodmínečným
> nastavením `getStateFromPath` nikdy nepustí ke slovu; živá cesta deep linků
> parsuje `URLSearchParams` (`build/fork/getStateFromPath-forks.js:370`).
> Balíček se do bundlu dostane, **zranitelná funkce v appce ale nemá
> volajícího.** Celé trasování je v oddílu *Nové hlášení na
> decode-uri-component (#27, 6. 11. 2026)*.
>
> **Co ověřené není:** že si `query-string.parse` nevolá sám za sebe jiný
> balíček v bundlu — trasoval se `expo-router`, ne celý graf. A nic z toho
> neběželo v appce: `app/testy/` pokrývají záznam trasy, klíče, role, zvuky
> a start, routing ne. Tvrzení stojí na statickém call grafu a na sabotáži
> knihovny mimo React Native.

> **Vyvráceno 9. 11. 2026.** Override jde a od 7. 11. 2026 je nasazený
> (`"decode-uri-component": "^0.5.1"` v `app/package.json`). Následující
> odstavec platí jen pod Node — appku bunduje Metro, které `exports` přečte
> a ESM přeloží. Čím se to změřilo, stojí v oddílu *Override
> `decode-uri-component` drží*.

Override na 0.5.0 **technicky nejde.** Verze 0.5.0 je `"type": "module"`
s jediným vstupem `exports.default`, zatímco `query-string@7.1.3` je CJS a dělá
`require('decode-uri-component')` (`node_modules/query-string/index.js:3`).
Override by ten `require` rozbil. Verze 0.3.0 a 0.4.x jsou pořád v rozsahu
`<= 0.4.2`, takže nepomůžou.

Skutečná oprava je **`expo-router` 58.0.13 a výš, kde `query-string` ze
závislostí úplně vypadl** — ne že by se povytáhl. To je major Expa a ten se
podle `.github/dependabot.yml` zvedá s celým SDK, ne zvlášť. `expo-router@57.0.25`,
nejnovější v naší řadě, má `query-string ^7.1.3` pořád. Vrátit se k tomu má
tedy u přechodu na Expo 58, kde to spadne samo.

> **Opraveno 10. 11. 2026:** tady stálo, že „upozornění #2 se nechává otevřené
> právě proto", aby ta připomínka nezmizela. **Nezmizela proto, že #2 je od
> 7. 11. 2026 `fixed`** (override na 0.5.1, commit 60bf57a) — stav
> u Dependabota se zavřel, odložený přechod zůstal. Připomínku drží oddíl
> *Tlumené majory v appce, a co tím odkládáme*, který na žádném upozornění
> nestojí.

**Pozor na `npm audit` v tomhle repu.** U tří ze čtyř nabízí `fixAvailable:
expo 44.0.6`, u Metra `react-native 0.72.17` — to je downgrade o třináct
majorů do pravěku, ne oprava. Správně míří jedině u `decode-uri-component`,
kde ukazuje na `expo-router 58.0.17`. Řídit se tu dá tedy jen Dependabotem
a rozsahy z advisory, ne `fixAvailable`.


## Tlumené majory v appce, a co tím odkládáme (10. 11. 2026)

<b>Tenhle oddíl je ta stopa, kterou platforma u tlumení majorů vyžaduje</b>
(`platform/docs/NOVY-PROJEKT.md`, oddíl *Když projekt přidává npm ekosystém*,
a bod S13 bezpečnostního plánu). Je tu schválně jako vlastní oddíl, a ne jako
věta v tabulce zranitelností: **stopa nesmí stát na stavu upozornění
Dependabotu.** Do 7. 11. 2026 stála — stopou bylo „vědomě otevřené upozornění
#2" — a ten den commit 60bf57a zavřel #2 i #27 overridem
`decode-uri-component: ^0.5.1`, ne přechodem na SDK. Změřeno 10. 11. 2026:
`gh api repos/file-pb/orlickypohar/dependabot/alerts?state=open` vrací prázdný
seznam, #2 i #27 jsou `fixed`. Připomínka tedy zmizela, zrovna když přestala
být pravdivá, a nikdo si toho nevšiml.

### Co se tlumí a ve třech různých tvarech

`.github/dependabot.yml`, sekce npm `/app`, řádky 58–107. Tvar tlumení není
u všech stejný, a ten rozdíl je to podstatné:

| Rodina | Co je utlumené | Co zůstává povolené |
|---|---|---|
| `expo*` | major | minor i patch v řadě 57 |
| `react-native` | major + minor (na nule je minor fakticky řada vedle) | patch |
| `react-native-screens` | major + minor | patch |
| `@types/react` | major + minor | patch |
| `react` | **všechno, i patch** | nic |
| `react-dom` | **všechno, i patch** | nic |

U `react` a `react-dom` je tedy zavřená i cesta v rámci řady. To je vědomé
(SDK 57 jmenuje jednu konkrétní verzi, viz důvod přímo v `dependabot.yml`),
ale znamená to, že **u těch dvou nepřijde ani bezpečnostní patch sám** — musí
ho poslat člověk. Jsou to přímé závislosti `app/package.json`, takže cesta
existuje a je krátká; jen není automatická.

<b>Vedlejší nález, nezměřený na dopadu:</b> glob `expo*` matchne i
`exponential-backoff` (3.1.3 v zámku, a 3.1.3 je zároveň `latest`, takže
dnes nic netlumí). Kdyby na něm major vyšel, utlumil by se taky, aniž by to
někdo zamýšlel.

### Co se tím odkládá

Jediná věc: **přechod na Expo 58.** Konkrétně a měřitelně `expo-router` 58,
kde `query-string` ze závislostí vypadl — ověřeno 10. 11. 2026
(`npm view expo-router@58.0.30 dependencies` ho neobsahuje, `57.0.28` z našeho
zámku má `query-string ^7.1.3`). Tím odpadne celá kapitola kolem
`decode-uri-component`, která dnes drží na overridu a na trasování, že
zranitelná funkce nemá v appce živé volání.

Dnešní rozestup, 10. 11. 2026: zámek drží `expo 57.0.31`, `latest` je
`58.0.23`, tag `sdk-57` je `57.0.32`. **Řada 57 je tedy pořád živá a patche
v ní chodí**, což je ten důvod, proč tlumení majorů nic bezpečnostního
nezadržuje — dokud to platí.

### Spoušť k přehodnocení

Tlumení se vrací na stůl, jakmile nastane jedno z toho — a žádná z těch
spouští nezávisí na tom, jestli má Dependabot otevřené upozornění:

1. **Tag `sdk-57` přestane dostávat patche.** Pak už záplata do naší řady
   nemá kudy přijít a major je jediná cesta k čemukoliv.
2. **Advisory míří jmenovitě na kteroukoliv z těch šesti rodin** v drženém
   rozsahu. Dnes žádné takové není (změřeno níž); jde o stav, ne o pravdu.
3. **Záplata existuje jen v řadě 58.** To je přesně ten případ, který
   `platform/docs/BEZPECNOST-PLAN.md` v bodu S13 popisuje.
4. **`react` nebo `react-dom` dostane bezpečnostní patch v řadě 19.2.** Ten
   PR nepřijde, protože u nich je utlumený i patch. Tuhle jednu spoušť
   **hlídá od 10. 11. 2026 stroj** — pátá kontrola v
   `tools/hlidka-zranitelnosti.py` čte, které rodiny mají `ignore` bez
   `update-types`, a u každé se ptá advisory API, jestli se drženou verzi
   něco netýká. Rozlišuje přitom záplatu v držené řadě (zvedne ji člověk
   ručně) od záplaty mimo ni (to je rozhodnutí o přechodu na SDK, tedy
   bod S13). Zkouší se šesti sabotážemi při každém běhu; co ani tak
   nevidí, stojí v hlavičce `tools/hlidka-zranitelnosti.test.py`.

### Změřeno 10. 11. 2026: žádná z šesti rodin dnes zranitelnost nedrží

Doklad stojí na dvou nezávislých zdrojích — na upozorněních repozitáře
(`gh api .../dependabot/alerts`, všech 33 napříč stavy) a na globální databázi
GitHubu (`gh api /advisories?ecosystem=npm&affects=<balík>`), která o tomhle
repozitáři ani o tlumení nic neví. Druhý zdroj je tam právě proto, aby závěr
nestál na Dependabotu:

| Rodina | V zámku | Co říká advisory | Jiná cesta než major |
|---|---|---|---|
| `expo*` | `expo 57.0.31` a 37 dalších balíčků řady 57 | jen GHSA-wr5g-q49g-548w (`< 48.0.0`) a GHSA-rwx9-wqj8-vr77 (`< 9.1.0`) — devět majorů pod námi | ano: patch v řadě 57 povolený, `sdk-57` = `57.0.32` |
| `react-native` | 0.86.3 (= nejnovější v 0.86.x) | jen GHSA-7f53-fmmv-mfjv (`< 0.64.1`) | ano: patch povolený, řada vyčerpaná |
| `react` | 19.2.3, v řadě existují až 19.2.9 | jen CVE-2013-7035 a GHSA-hg79-j56m-fxgv (`< 0.14.0`) | ano, ale **ruční**: přímá závislost v `app/package.json`, PR nepřijde |
| `react-dom` | 19.2.3, v řadě existují až 19.2.9 | jen CVE-2018-6341 (`< 16.4.2`) | ano, ale **ruční**, a jen spolu s `react` — chce svou verzi |
| `react-native-screens` | 4.26.2 (= nejnovější v 4.26.x) | žádné advisory | ano: patch povolený, řada vyčerpaná |
| `@types/react` | 19.2.18 (= nejnovější v 19.2.x) | žádné advisory | ano: patch povolený; typy navíc neběží, do APK nejdou |

**Skryté tlumením nic není.** Upozornění míří na jméno zranitelného balíčku,
ne na jméno rodiče, a všech 33 upozornění v tomhle repozitáři míří na jiná
jména než ta šestice (`node-forge`, `decode-uri-component`, `uuid`,
`brace-expansion`, `zod`, `deepmerge`, `glob`, `minimatch`, `shell-quote`,
`compression`, `source-map-js`, `next`, `sharp`). Tlumení brání PR, ne
upozornění — a druhý zdroj výš ho obchází úplně.

**Žádná ze šesti rodin tedy dnes nedrží zranitelnost dosažitelnou jedině přes
SDK 58.** Co dnes zůstává, je jediná odložená věc: `decode-uri-component`
mimo tuhle šestici, kde override 0.5.1 drží místo přechodu na `expo-router` 58.

## Lint appky je mrtvý a nikdo si toho nevšiml (16. 11. 2026)

`npm run lint` v appce **nezkontroluje ani jeden soubor** — spadne dřív, než
k tomu dojde. Vyšlo to z otázky, co s PR #532 (`eslint-config-expo` 57 → 58),
a je to větší nález než ta otázka: ten PR nemá co rozbít ani co spravit,
protože lint neběží tak ani tak.

### Změřeno čtyřmi kombinacemi proti sobě

Vždycky `npm install --no-save` v `app/` a čistý `npm ci` zpátky:

| typescript | eslint | eslint-config-expo | `npm run lint` |
|---|---|---|---|
| 6.0.3 | 9.39.5 | 57.0.2 | **projde** — 340 nálezů |
| 6.0.3 | 10.13.0 | 58.0.4 | padá: `contextOrFilename.getFilename is not a function` |
| 7.0.2 | 9.39.5 | 57.0.2 | padá: `Cannot read properties of undefined (reading 'Intrinsic')` |
| 7.0.2 | 10.13.0 | 57.0.2 i 58.0.4 | padá: totéž |

První řádek je kontrola, že lint sám dávno funkční byl. Druhý a třetí dělí
**dva nezávislé blokátory** — každý z jednoho majoru, který do
`app/package.json` dojel:

1. **ESLint 10** (PR #518, `9.39.5` → `10.13.0`). ESLint 10 zrušil starou
   podobu `context` a `eslint-plugin-react`, který si `eslint-config-expo`
   přibaluje do vlastního `node_modules`, s ní pořád pracuje. Z appky se to
   přebít nedá: tu verzi drží konfigurace, ne náš zámek.
2. **TypeScript 7** (`~6.0.3` → `~7.0.2`). `ts-api-utils` 2.5.0 čte z `ts.*`
   věc, kterou TypeScript 7 nemá; TS 7 umí teprve `3.0.0-rc.1`, tedy
   prerelease. Tohle platí **bez ohledu na ESLint** — třetí řádek tabulky je
   právě to oddělení.

Z těch 340 nálezů na prvním řádku je 250 `import/no-unresolved`
a `import/namespace`, tedy nefunkční resolver, ne nálezy o kódu. Zbytek
(`react-hooks/refs`, `react-hooks/purity`, `react-hooks/set-state-in-effect`,
`@typescript-eslint/no-unused-vars`) vypadá na skutečné věci. **Lint tady
tedy nikdy nebyl zelený** — i před oběma majory byl hlučný a nikdo ho nečetl.

### Proč to prošlo bez povšimnutí

**`eslint` neběžel v CI vůbec** — před tímhle commitem nevracel
`grep -rn lint .github/workflows/` ani jeden výskyt. Web se tím netrefí: ten
`eslint` nemá vůbec (žádný skript, žádná závislost, žádná konfigurace), takže
tam není co pouštět ani co pokazit — jediná stopa je vzor `eslint-config-next`
ve skupině `next` v `dependabot.yml`, který nematchuje nic. V appce ale skript
je, pouštěl se ručně nebo vůbec, a Dependabot mu mezitím zvedal závislosti
dál. Je to týž
vzorec jako u oddílu *Appka se rozešla s modelem, protože není v CI* výš:
nástroj bez kontroly v CI se rozbije potichu a pozná se to náhodou.

### Co s tím teď

**Past v jobu `appka`**, krok *Jde už lint appky?* — pustí lint a hlídá, až
ten pád přestane. Tři větve, každá ověřená sabotáží (16. 11. 2026, skript
vytažený přímo z workflow, ne jeho kopie):

| stav | co krok udělá |
|---|---|
| padá na `Intrinsic` nebo `getFilename` | `notice` s příčinou, nic víc |
| lint se rozběhne | `warning` + souhrn: zapnout naostro, zahodit past |
| padá něčím jiným | `warning` + souhrn: **tenhle oddíl je zastaralý** |

Třetí větev je ta podstatná. Bez ní by past potvrzovala záznam, který už
neplatí — a to je přesně ta chyba, kterou oddíl *Tlumené majory v appce*
popisuje na připomínce, co zmizela, zrovna když přestala být pravdivá.
`continue-on-error`, stejně jako krok o ruční instalaci pod ním: mrtvý lint
nemá co brzdit nasazení.

**Ignore pravidlo na `eslint-config-expo` se nepřidalo.** Nabízelo se,
protože se jmenuje jako řada vedle — ale důvod, který tlumí `expo*`, tady
neplatí: `npm view` ukazuje, že na `expo` nemá peer závislost žádnou
(`peerDependencies = { eslint: '>=8.10' }` u 57.0.2 i 58.0.4) a mezi
57.0.2 a 58.0.4 se v závislostech mění jediná věc, `eslint-plugin-expo`
`^1.1.0` → `^1.2.1`. Je to devDependency, do APK nejde a za běhu neexistuje.
Pravidlo napsané na jméno, a ne na to, co verzi doopravdy drží, je zrovna ta
vada, která tenhle týden stála dva PR (#544 → #549).

### Spoušť

1. **`ts-api-utils` 3.0.0 vyjde stabilně.** Pak padá jen blokátor ESLintu.
2. **`eslint-config-expo` přibalí `eslint-plugin-react`, který umí ESLint 10.**
3. **Past hlásí `warning`.** Obě předchozí spouště hlídá ta past sama, takže
   ruční kontrola verzí není potřeba; tenhle bod je ten skutečný signál.

Až lint obživne, zbude rozhodnutí, co s těmi ~90 nálezy o kódu a s rozbitým
resolverem — teprve pak má smysl ho zapínat naostro.

## PR od Dependabota nemůžou být zelené (14. 10. 2026)

Všech osm otevřených PR (#247–#254) mělo `build` i `integrace` červené —
**včetně bumpu `actions/setup-node`, který build rozbít neumí.** Příznak
tedy nebyl o obsahu těch PR a posuzovat je podle barvy nešlo.

Příčina: `dotnet test -c Release` potřebuje licenci ImageSharpu
(`build-deploy.yml:99-103`) a `OrlickyPohar.Api.csproj:9` ji nastaví jen
tehdy, když proměnná není prázdná. Klíč chodí ze `secrets`. **Actions
secrets ale pro PR od Dependabota nejsou dostupné** — Dependabot má
vlastní trezor a ten je prázdný (`gh api .../dependabot/secrets` vrátil
prázdný seznam). Klíč proto dojde prázdný, vlastnost se nenastaví a build
spadne na „No Six Labors license found" bez ohledu na to, co PR mění.

Dvě cesty, obě platné:

- **Dávka přes vlastní větev** (#261, #262, #263). Tam klíč je, takže řetěz
  změnu doopravdy posoudí. Je to zároveň zavedený postup z `82b2d95` —
  jedna dávka místo mnoha merge, protože každý merge je nasazení a minuty
  Actions jsou nejbližší kvóta (`platform/docs/KVOTY.md`).
- **Přidat tentýž klíč do Dependabot secrets.** Spraví to natrvalo a ty PR
  začnou být hodnotitelné samy. Hodnotu klíče z repozitáře přečíst nejde,
  takže to musí naklikat Filip.

**`@types/node` 26 (#252) je zavřené, ne zapomenuté.** Je to podruhé:
v `82b2d95` Dependabot navrhoval 20 → 26 a zůstalo `^22`, protože typy mají
sledovat runtime. Node je pořád **22** — `node:22-alpine` v obou fázích
`web/Dockerfile` (14 a 24) a `node-version: '22'` v řetězu. Typy pro Node 26
by popisovaly API, které v tom běhu není, tedy by kontrola schválila kód,
co za běhu spadne. Zvedne se, až se zvedne Node.

**Co u TypeScriptu 7 riziko zmenšuje:** nepřekládá vydaný kód ani v jednom
projektu. Web překládá Turbopack — v logu buildu jsou to dvě oddělené fáze,
`Compiled successfully` a zvlášť `Finished TypeScript` — a v appce je
`typescript` v devDependencies, kód tam překládá Metro. TS 7 tedy může
rozbít jedině kontrolu typů při buildu, a ta padne v řetězu, ne na produkci.

## Kvóty CI (audit hračkárny, 10. 10. 2026)

Hračkárna si 10. 10. 2026 změřila, na kterých bezplatných hladinách visí
(`platform/docs/KVOTY.md`), a nejdražší nález byl v poháru: **4 707
fakturovatelných minut Actions za třicet dní** ze 4 780 za všechny
repozitáře, proti hladině **2 000 na celý účet**. Job `build` z toho udělal
2 874 minut — 558 běhů po 5,2 minuty. Actions cache repozitáře zároveň stála
na 10,2–10,5 GB při limitu 10 GB **na repozitář**, tedy se trvale vytloukala.

Důležité je, **na co je která kvóta počítaná**. Jen kvóty na IP nám může
vyčerpat cizí provoz — a to pouze tam, kde je IP sdílená, tedy na runneru
GitHubu. Přesně to byl 9. 10. 2026 Docker Hub (`429`, osmnáct nasazení) a za
ním stojí ve stejné řadě `api.nuget.org` a `registry.npmjs.org`.

**Opravy jsou převzaté ze šablony `service-template`**, ne vymyšlené tady:
platí pravidlo toku z `platform/docs/ARCHITEKTURA.md` — oprava patří tam,
odkud chyba přišla, a odtud se kopíruje do projektů.

| Nález | Co se změnilo | Proč |
|---|---|---|
| K2 | `scope=api/web/landsat/cache` u každé vrstvy cache | Bez `scope` jdou všechny čtyři obrazy do klíče `buildkit` a **přepisují se** — zdokumentované chování buildx. Index pro `main` měl verzi #1151 při 37 živých záznamech, tedy přepsaný tisíckrát; platilo se 10,6 GB blobů za cache, kterou mohl použít jen poslední ze čtyř obrazů (poučení o jedné cache pro čtyři obrazy). |
| K3 | cache `~/.nuget/packages` v `build` i `integrace`, `cache: 'npm'` u `setup-node` v `appka` | Oba registry škrtí **po IP, a tu runner sdílí s cizími projekty** — 9. 10. 2026 na tom jeden build spadl na `Connection reset by peer`. Tatáž zeď jako limit Docker Hubu, o vrstvu dál a s horší hláškou: resetnuté spojení vypadá na chybu sítě a hledá se špatně. |
| K4 | skupina souběhu na celém workflow | Druhý push do téže větve ten předchozí **zruší**. Na `main` se neruší nic — tam je každý běh nasazení. Skupina `nasazeni-produkce` u jobu `nasazeni` zůstává; řeší jinou věc (jedno nasazení naráz přes všechny cesty do produkce, ruční spuštění včetně). |
| K5 | `.github/workflows/uklid-balicku.yml` | Každý push do `main` poslal do GHCR novou verzi obrazu a **nic ji nikdy nemazalo** — čtyři obrazy po 90–450 MB a 260 pushů za měsíc. Maže podle věku (starší 30 dnů), vždy nechá 10 nejnovějších a vše se značkou `latest`; zrcadlo vynechává. Ruční spuštění je nanečisto. |
| K7 | datovaná značka zrcadla | Pohyblivá značka znamenala, že přesyn tiše změní základ: tentýž commit se před ním a po něm postavil z jiného obrazu. A `FROM ${ZRCADLO}/...` složený z `ARG` **přestal být čitelný pro Dependabota**, takže o posunu nevěděl nikdo. Zrcadlo teď dává dvě značky — pohyblivou pro ruční práci, datovanou pro Dockerfily — a posun samo ohlásí `::notice::` se seznamem souborů, kde se datum přepisuje. |

**Čím se ta oprava měří, až se o ní bude pochybovat.** Čísla jsou z běhů
10. 10. 2026 a každé jde dohledat:

- `gh api /repos/file-pb/orlickypohar/actions/caches` — dřív **jediný** index
  `index-buildkit-1-f921bd05` s verzí #1151 pro `main`, dnes **čtyři**
  (`index-api-`, `index-web-`, `index-landsat-`, `index-cache-`), každý
  od verze #1. Verze už neroste o čtyři na běh.
- Krok `Testy bez Dockeru` v jobu `build`: **61 s → 35 s** (cache NuGetu se
  obnoví za 4 s místo stahování).
- Job `appka`: **38 s → 16 s**, job `integrace`: **1 m 43 s → 1 m 15 s**.
- Obrazy `landsat` a `cache`, kde se nic neměnilo: **26 s → 3 s** a
  **7 s → 4 s**. To je ten rozdíl mezi cache, která se přepsala, a cache,
  která se trefila.

Výpis balíčků v GHCR `GITHUB_TOKEN` **neumí** — `/users/{owner}/packages`
vrací `400 Invalid argument`, protože je to instalační token a endpoint chce
uživatelský (změřeno sondou, běh 38010860433). Čtení balíčku a jeho verzí
umí, takže se jména balíčků v `uklid-balicku.yml` nezjišťují, ale píšou
a před úklidem se ověřují. **Neověřené zůstává samotné smazání:** když
skončí na 403, je potřeba osobní token s `delete:packages` v tajemství
`GHCR_UKLID_TOKEN`. Balíček `orlickypohar` měl v tu chvíli **1 122 verzí**.

## Značení značky (Filip, 10. 10. 2026)

Z prokopávání ergonomie průvodce (náhledy:
`claude.ai/artifact/K1cEU3gM7M9R1seveeKnRQ`). **Značení patří bodu, ne
prvku**, a nese význam, barvu i tvar v jednom dotyku: dřív se barva
klikala zvlášť, tvar se v průvodci nezadával vůbec a význam se dohadoval
z jejich kombinace.

`DruhZnaceni` je **nepovinné**. Starším záznamům se nic nedoplňuje:
rozhodčí mohl stejně dobře pípnout znak plavební dráhy, protože
průjezdní bóje je pokrývá schválně obojí — „naše bóje“ by tedy byl
výmysl. Tím se to liší od `ZdrojPolohy`, kde nula byla pravda, protože
jinudy než pípnutím to tehdy nešlo.

**Plavidlo a objekt na břehu jsou druhy značení**, aby bod prvku nemusel
být bóje. Filip: *„cíl mezi lodí a molem je dost pravděpodobný“*, a totéž
u startu. Měření polohy to je pořád, takže patří do téže tabulky — a molo
i loď komise tím dostanou fotku i historii. **Fotka mola je zrovna ten
doklad, kde linie končila.** Barvu ani tvar nemají a server to odmítne:
jinak by mapka u lodi komise nakreslila červený válec a závodník by
hledal bóji, která tam není.

**Vyhláškové kombinace se schválně nevynucují.** Předvolba v obrazovce je
nabídka, ne zákon — server nemá odmítat zápis toho, co rozhodčí na vodě
skutečně vidí.

`Popis` je poznámka ke značce (Filip: *„občas tam potřebuju napsat
poznámku“*). Jméno je krátký štítek do seznamu a na mapku; sem patří, co
se do jména nevejde. **Na hlavní cestu průvodce nepatří** — Filip:
*„přednost má ergonomie klikacího zadávání, nechci aby se to tam cpalo
a ničilo to kompaktnost“*. Píše se jen občas, takže obrazovka ji má mít
schovanou: ve formuláři jedné bóje jako běžné pole, v průvodci nejvýš
jako druhotné tlačítko.

Značení i poznámka se přenastavením **přebírají**, stejně jako barva
a tvar. U plavidla to platí nejvíc: loď komise se za dopoledne posune
několikrát a vybírat pokaždé „plavidlo“ je práce, kterou stavitel na vodě
nemá dělat.

**Fotky jsou u bodu, ne u celého prvku** (Filip, 10. 10. 2026). U prvku se
dvěma body by společná fotka neřekla, které značky patří. **„Jako minule"
si pamatuje značení zvlášť po typech:** regata má jiný slovník u otočných
než u brány a jedno naposled použité by po každé změně typu nabídlo
špatnou předvolbu.

### Bod prvku je záznam značky

Nebójový konec se přestěhoval do záznamů a zápisová cesta od té chvíle
žádný bod do `KonecB*` nezapisuje. **Sloupce zůstávají jako záložní
cesta** a zruší se až dalším krokem, nad daty, o kterých už bude
ověřeno, že jsou přestěhovaná — kdyby přesun nějaký řádek minul, veřejná
stránka trati ho pořád přečte. Produkce v tu chvíli neměla ani jednu
přijatou trať, takže řádků k přesunu je nejspíš nula, ale **dokázat to
nešlo**: produkční databáze se odsud nečte a CI ověří jen průběh nad
prázdnou tabulkou.

Co migrace nedokáže odvodit, **nevymýšlí**: značení zůstane prázdné,
protože z popisu „plavidlo komise" by se dalo jen hádat. Autora bere
z bóje na prvním konci téhož prvku — v SQL není přihlášený uživatel
a ten člověk to tehdy zapisoval. Zdroj je `Mapa` a přesnost prázdná,
protože to byly opsané souřadnice, které nikdo neměřil. V živém kódu
autora předává endpoint, protože prvek může zakládat někdo jiný, než
kdo tu bóji pípal.

`UpravAsync` s bodem na prvku, který už značku na druhém konci má,
**odmítne nahlas**. Tiché zdvojení by nechalo v seznamu značku, kterou
nikdo nepostavil; tiché zahození bodu by zapřelo, co volající poslal.
Web tuhle cestu nevolá — prvky jen zakládá a maže.

### Otočná brána

Brána, ve které se otáčí: vjede se mezi bóje, otočí se a **branou se už
v tom průjezdu nevrací**. Od průjezdní brány se liší tím, **že** se v ní
otáčí, ne kde — a proto je to vlastní hodnota výčtu, ne pole na bráně.

**Strana se u ní nezapisuje**, a to je celé jádro. Filip, 10. 10. 2026:
*„u brány se tam branou vjede, ale stranu, okolo které točí — jestli si
nakonec vybere tu levou bóji nebo pravou — volí loď. Prostě tou branou
projede."* `Prvky.StranaPatri` tedy bránu vylučuje **správně** a nic se
neuvolňuje; dřívější návrh „projet a otočit u levé / u pravé" byl chybný
a zapisoval by rozhodnutí posádky jako pravidlo trati.

Migraci to nestojí: sloupec `Typ` je `integer` a nikde na něm není check
constraint (ověřeno v `AppDbContextModelSnapshot.cs`). Jde ven v JSON
jako jméno, takže je to změna kontraktu a klient se musí přegenerovat.

**Zbývá z téhož zadání:** zrušit `KonecB*` sloupce; přegenerovat klienta;
sdružené typy, předvolby značení, růžice, cartoon náhled a „projet to
znovu jinak“ v obrazovce; výběr značky místo zadávání bodu ve formuláři
prvku.

Pozor na souběh: mez Orlíku je od PR #207 vytažená jako `naOrliku`
v `web/lib/souradnice.ts` a `MapkaVyber` má prop `cekam`, který zamkne
tlačítko během zápisu — průvodce má použít obojí, ne si to psát znovu.

## Obrazovka průvodce (11. 10. 2026)

Sdružené typy, předvolby značení a růžice jsou v obrazovce.

**Typ říká, kolik bodů se pípá.** Pět tlačítek: jedna značka, dvě
značky, start, cíl, odskok. Čím prvek je, rozhodne až předpis — věta
z vody, ne jméno z databáze: *„otočit levobokem"* uloží `OtocnaBoje`,
*„nechat po levoboku"* `PrujezdniBoje`, *„projet a otočit se"*
`OtocnaBrana`, *„stačí se jí dotknout"* otočnou linii.

**Předpis se volí před pípáním, ne po něm**, a plyne to ze sdružení:
dokud se neví, jestli se u značky otáčí nebo projíždí, nejde ji
pojmenovat — a jméno se po zápisu nepřepisuje, protože záznam značky je
měření. Pořadí kroků je tedy *kolik bodů → jak se to jede → pípat*.
Jména tím zůstanou mluvící („otočná 3", „brána 3 vlevo").

**Růžice nabízí dvě možnosti, ne osm.** Azimut linie plyne z obou
pípnutých poloh a šipka je na ni vždycky kolmá. Azimut se počítá
s **kosinem zeměpisné šířky** — bez té opravy vychází stočený k východu
a u šikmé linie by růžice ukázala vedle (stejný přírůstek ve stupních
dává 33°, ne 45°). Dva body blíž než pět metrů linii netvoří: růžice
se nedohaduje, ale řekne to.

**Značení se mezi body nepředvyplňuje.** Druhý konec brány bývá tentýž
znak, ale u startu je to klidně molo proti lodi. Na jeden dotyk je
„jako minule", zvlášť pro každý typ.

Ověřeno proklikáním proti mocku: `Start` mezi `Plavidlo` a
`ObjektNaBrehu`, směr `S`, druh `PevnaLinie`, bez strany — tedy přesně
to, co šlo včera zapsat jen přes chybu.

### Náhled prvku a kreslení značení

**Cartoon náhled** visí nad obsahem průvodce (Filip, 10. 10. 2026:
*„mohl by tam být takový malý cartoon náhled toho prvku, co zadávám"*).
Je to kontrola zadání, ne ozdoba: ukazuje, kterou stranou se jede a kudy
loď projede. Kreslí se **schematicky**, ne podle souřadnic — skutečnou
polohu ukazuje mapa, tohle má ukázat tvar pravidla. U **otočné brány**
se nekreslí jedna plná stopa, ale dvě přerušované větve: stranu si volí
posádka, takže jedna čára by tvrdila něco, co rozhodčí neurčil.

**`ZnakBoje` zná značení**, a to byla skutečná vada, ne jen chybějící
funkce náhledu: od #209 je plavidlo záznam bez barvy a tvaru, takže se
kreslilo jako **červené kolečko** — tedy jako bóje, která tam neplave.
Totéž platilo na mapě trati a v seznamech. Nově má plavidlo lodičku
a objekt na břehu kapku, a značení se předává i do mapky ve správě
a na veřejnou stránku trati.

**Sportovní bóje je poklop, ne válec s koulí** (Filip, 11. 10. 2026:
*„u té bójky sport to vypadá spíš jako polokoule poklop a uprostřed je
nápis sport"* — u Orlíku se jí říká **Mimoň**). Nápis se nekreslí: při
osmnácti pixelech by z něj byla šmouha a tvar sám stačí.

### Projet to znovu jinak

Tlačítko nad nabídkou typů, které postaví **další položku trati nad
týmiž značkami**: nepípá se a nevybírá značení, jen se řekne nový
předpis. Filip, 10. 10. 2026: *„brána i bóje můžou být v jedné
rozjížďce jeté několikrát a pokaždé může být předpis jak to jet jiný —
po proudu, pak otočit a okolo stejných bójí proti proudu zpět."*

Přibyl kvůli tomu **čtvrtý krok průvodce**: u typů bez růžice prvek
jinak vzniká posledním pípnutím, jenže tady se nepípá, takže se musí
dokončit tlačítkem. V běžné cestě se neukáže — ptát se podruhé by bylo
klepnutí navíc.

Ověřeno proklikáním: nad bójemi #8 a #9 vznikla `Brana` a hned po ní
`OtocnaBrana`, obojí na týchž záznamech, a počet značek se nezměnil.

### Fotka a poznámka u bodu

Obojí je **mimo hlavní cestu** (Filip, 10. 10. 2026: *„přednost má
ergonomie klikacího zadávání, nechci, aby se to tam cpalo a ničilo to
kompaktnost"*): dvě malá tlačítka vedle „Vybrat z mapy", a poznámka se
rozbalí teprve po kliknutí. Hlavní cesta zůstává předvolba → pípnout.

**Fotky jsou u bodu, ne u celého prvku** (Filip): u prvku se dvěma body
by společná fotka neřekla, které značky patří. Drží se do pípnutí —
dřív značka nemá id, na které by se dala pověsit — a nahrává se hned po
něm. Když se nepovede, **značka zůstane**: fotka je doklad navíc, ne
podmínka, a stavbu na vodě kvůli ní nemá smysl zastavovat.

Průvodce má na fotku **vlastní akci**, která nepřesměrovává: ta od
formuláře jedné bóje po nahrání skočí na stránku a uprostřed stavby
prvku by zahodila rozdělanou práci.

### Druhý bod ve formuláři je značka

Formulář prvku si druhý konec vybírá **ze seznamu značek**, ne jako
souřadnice. Molo i plavidlo komise jsou od #209 plnohodnotné značky se
značením, fotkou a historií — zadávat je tu znovu ručně by vyrobilo
druhý zápis téhož místa, který by o sobě navzájem nevěděl.

Chybí-li ta značka, pípne se výš jako každá jiná: předvolby *plavidlo*
a *objekt na břehu* jsou na to v obrazovce a polohu si vezme z mapy,
takže tam nikdo jezdit nemusí. Je to o krok víc než napsat souřadnice,
ale ten krok je ten, který molu dá doklad a historii.

`web/lib/poloha.ts` tím ztratil posledního odběratele a **je smazaný**;
jednořádkové zadávání polohy zůstává u pípnutí jedné bóje, kde se čte
odkaz nebo QR (`lib/souradnice.ts`).

### Sloupce KonecB* zrušené

Od #218 do nich nikdo nepsal a data byla přestěhovaná (#209), takže
zmizely i se záložní čtecí cestou a s výstupním `BodB` v DTO prvku —
to by po zrušení sloupců nikdy nemohlo být vyplněné.

**Migrace napřed přesun dožene, teprve pak ruší.** Přesun v #209 bral
jen řádky, které měly obě souřadnice a prázdné `BojeBId`; kdyby nějaký
minul, zahodily by se tu jeho jediné údaje o tom, kde ten konec byl.
Proti produkčním datům to vyzkoušet nejde, takže se to radši udělá
znovu — nad přestěhovanými daty je to prázdný běh.

**Vstupní cesta zůstává:** `PrvekVstup.KonecB*` dál umí říct „druhý
konec je tady" a server z toho vyrobí záznam značky
(`ZaznamBoduAsync`). Není to mrtvý kód — má test a je to jediný způsob,
jak založit prvek s nebójovým koncem jedním voláním.

Z mapky zmizelo prázdné kolečko pro „konec, co není bóje": každý konec
je dnes značka a plavidlo i molo mají vlastní tvar podle značení.

**Tím je celé zadání průvodce hotové.**

## Ergonomie obrazovky bójí (Filip, 11. 10. 2026)

*„Stránka Bóje na trati je stále uživatelsky nepřehledná."* Tři věci,
všechny naše chyby v uspořádání:

**Pořadí.** *„Proč mám Pípnout bóji jako úvodní možnost, když to stavím
od prvku?"* Komentář v kódu přitom říkal, že průvodce má být první
a pípnutí jedné bóje níž — provedení tomu neodpovídalo. Nově: stav
trati → **postavit prvek** → pípnutí jedné bóje v rozbalovátku (otevře
se samo při přenastavení) → prvky → mapka → tratě regaty. „Tratě
regaty" šly dolů, protože výběr a klonování jsou úkoly od stolu.

**Zamčená tlačítka vypadají jako chybějící funkce.** *„Levá strana
startu nejde nastavit z mapy."* Šla, ale až po výběru značení — a do té
doby stálo na tlačítku „Nejdřív vyber značení". Zadání přitom říká, že
výchozí je *naše bóje, žlutá se sférickým vrškem*; čekat na volbu, která
má rozumný výchozí stav, bylo zbytečné. Předvolba je teď předvybraná
a nic není zamčené.

**Mapa.** Ovládání leží v rohu mapy, ne pod ní — pod mapou ho člověk
hledá a mezitím ztratí, kam koukal. Přibyl **přepínač na satelit**:
mola, ostrůvky a břehy jsou na snímku vidět tak, jak je člověk uvidí
z lodi.

Satelitní podklad je **Esri World Imagery** — bez klíče, s uvedením
zdroje. **Ortofoto ČÚZK by bylo nad Orlíkem ostřejší**, ale jeho WMTS
11. 10. 2026 neběželo (`arcgis1` hlásilo „Service not started",
`arcgis2` čtyřistačtyřku). Zdroj je v proxy na jednom místě, takže
výměna je jeden řádek, až se vrátí.

**Mapa je přes celou šířku** (Filip, 11. 10. 2026). Mřížka dlaždic se
počítá ze **změřené** šířky, ne z odhadu: kdyby se hádalo, zbyl by
u kraje prázdný pruh nebo by se tahaly dlaždice, které nejsou vidět.
Výška plyne ze šířky, se stropem — na telefonu by čtverec sežral
obrazovku i s tlačítky, u stolu by pruh přes celé okno byl k ničemu.

Měří se **při připojení přes `getBoundingClientRect`**, ne
`ResizeObserver`em: ten se při připojení nespouštěl spolehlivě a mapa
zůstávala na náhradním rozměru. Otočení telefonu pokrývá posluchač na
okno.

## Zamrzlé pípnutí (Filip, 11. 10. 2026)

*„Zapisování startu z mapy po přiřazení bodu zamrzne."* Tlačítko
zůstalo na „Zapisuji…" a nešlo s tím nic dělat.

**Na mocku se to zopakovat nedalo**, takže příčina není v logice
průvodce. Zamrznout na „Zapisuji…" jde ale jen dvěma způsoby a oba byly
v kódu možné:

1. **Volání se nikdy nevrátí.** `web/lib/boje.ts` ani `trat.ts` neměly
   na žádném z dvanácti volání časový limit, zatímco `radar.ts`,
   `vitr.ts` i `zkratky.ts` ho mají. Visící API tedy znamenalo čekání
   bez konce. Nově `AbortSignal.timeout(CEKAT_MS)` u všech a hláška
   rozliší **vypršení od nedostupnosti** — „nedaří se zavolat" u pomalého
   API lže a pořadatel pak neví, jestli se zápis možná povedl.
2. **Výjimka, kterou nikdo nechytá.** `zapis` i `slozPrvek` nastavovaly
   `delam` na true a vracely ho jen po úspěšných cestách; odmítnutý slib
   ze serverové akce by ho nechal zapnutý. Nově je tělo obou v
   `try`/`finally`.

Ověřeno vyrobením obou případů: proti odmítnutému spojení se obrazovka
vrátí do vteřiny, proti serveru, který spojení přijme a neodpoví, do
šestnácti — dřív nikdy.

**Zůstává nejisté, která z těch dvou příčin to byla.** Produkční konzoli
odsud nepřečtu. Obě jsou ale zavřené a příště bude místo zamrznutí vidět
věta, proč.

## Růžová a plameňák (Filip, 11. 10. 2026)

*„Někam ještě napasuj k barvám bójí růžovou a tvar plameňák — to je jen
taková specialita pro Izolepu."* A později: *„no je to jasný plameňák
a růžová je fórek."*

Je to **fórek, který ve vodě opravdu plave**, takže patří do výčtu jako
každá jiná barva a tvar. Obojí je nová hodnota výčtu, tedy **bez
migrace** — jen změna kontraktu a přegenerování klienta.

Jediná poctivost, kterou to chce: **vyhláška plameňáka nezná**, takže se
za její znak nevydává. `znakPodleVyhlasky` na něj proto nesmí nic vracet,
i kdyby byl žlutý — dnes totiž každá žlutá bóje hlásí „zakázaná nebo
vyhrazená vodní plocha".

## Fotky lodi v přihlášce (Filip, 10. 10. 2026)

*„Nahrát třeba 3 fotečky k lodi v přihlášce a uložit to komprimovaně.“*
Mechanismus na fotky už je (`Fotky`, `ObrazekDto`, komprese u bójí),
takže jde o nové místo a limit, ne o nový podsystém. Nezačato.

## Kde se pokračuje

Kdo sem přijde z jiného stroje, potřebuje vědět tohle:

1. **Rozjezd** — [JINY-STROJ.md](https://github.com/file-pb/platform/blob/main/docs/JINY-STROJ.md)
   v platformě. Na pracovním Macu je nedostupný Docker Hub, takže integrační
   testy běží jen v CI a lokální databáze nejede vůbec.
2. **Web bez databáze** — `tools/fake-api.py` servíruje mock ročník
   ve tvarech skutečného API, včetně přihlášení (identita podle tokenu)
   a osobních cest `/ja/*`. Jména účtů a pravidla jsou v README, oddíl Web.
3. **Nasazení** — nic ručního. Push do `main` postaví čtyři image (API,
   web, úloha `landsat`, nginx `cache`) a po zelených testech je háček
   vymění na serveru i s `docker-compose.yml`. Nasazení už neběží vedle
   integračních testů: úloha `nasazeni` čeká na `build`, `appka`
   i `integrace` (`needs` u úlohy `nasazeni`). Háček přenáší **jen
   compose** — cokoliv dalšího, co služba potřebuje (třeba konfigurace
   nginxu), musí jet v image.

   **Červená úloha `nasazeni` u staršího běhu není porucha.** Když jdou
   commity rychle za sebou, běhy se potkají: ten starší po odeslání přečte
   `/verze` a najde novější SHA, než posílal — a skončí chybou, místo aby
   tvrdil úspěch. Je to ta kontrola, co mluví (6. 10. 2026 se to stalo
   dvakrát). **Soudit se má podle `/verze` obou služeb**, ne podle barvy
   běhu; dokud sedí s `main`, je produkce v pořádku. **`platform#7` je od
   8. 10. 2026 zavřený** (`e0f867b` v platformě): háček pod jedním zámkem
   (`zamek` v `deploy-hook/hook.py`) přečte, co naposled nasadil, porovná to
   s hlavičkami `X-Deploy-Sha` a `X-Deploy-Poradi` (čas commitu) a starší
   build odmítne `409` (`proc_nenasazovat`); stav zapisuje taky pod zámkem.
   Je to tedy **záruka, ne zúžení okna** — ověřeno 9. 10. 2026 přečtením
   háčku, zkoušku obou pořadí má platforma ve `deploy-hook/zkouska.py`.
4. **Pravidla seriálu jsou od 22. 9. 2026 v kódu** (oddíl *Pravidla
   seriálu od rozhodčího*): neúčast, bonus 24hodinovky, dvacítka za
   diskvalifikaci, dva škrty, rozstřel. Zbývají drobné otázky vypsané
   tamtéž; na dvacítce a hodnocení trestů visí fáze 5 (protesty
   a penalizace) — Filip, 22. 9.: varianty si necháme navrhnout později.
5. **Zápis z vody je hotový celý** (22.–23. 9. 2026; koncept z telefonu
   dotažený 6. 10. 2026, oddíl *Koncept z telefonu u zápisu z vody*),
   kroky 1 až 5:
   cílová obrazovka s pozdní lodí a poznávacími znaky, fotka papíru,
   porovnání dvou zapisovatelů a podržení klepnutí bez signálu. K tomu
   přepínání rozjížďky do poháru a celkové pořadí regaty napříč
   kategoriemi (volí se v kalendáři; „obojí" mají maratony). Co zbývá,
   je zkusit to **na vodě se skutečným telefonem** — nic z toho zatím
   neproběhlo jinde než v prohlížeči proti mocku.
6. **Fáze 5 je skoro hotová** (stav k 14. 9. 2026). Hotové: udělování
   oprávnění (i rozhodčím na zastávku), kalendář zastávek, přihlášky lodí,
   workflow a zápis výsledků, psaní novinek. Protesty a penalizace čekají
   na odpovědi rozhodčího. Komunitní akce v kalendáři hotové 15. 9.
   ~~Další na řadě je **design**~~ — **hotový 15. 9. 2026** (oddíl
   *Podněty z 14. 9. 2026*, pododdíl *Design (až po funkcích)*).
   Pořadatel jako
   záznam s medailonkem hotový 15. 9.; vlastní obrázek pořadatele i fotky
   k článkům běží na R2 od 18. 9. (*Fotky v R2*). Seznam přihlášených účtů
   na obrazovce oprávnění hotový 15. 9. (oddíl *Čím pokračovat ve fázi 5*).
   Veřejné přihlášky lodí kroky 1–5 hotové 18. 9.; krok 6 čeká na
   rozhodčího, krok 7 je Outbox.
7. **Skutečná data už částečně dorazila.** `data/2025-mock.json` od
   8. 9. 2026 neexistuje; nahradil ho `data/2026-nanecisto.json`, který
   vyrábí `tools/gen-mock.py` a který v repozitáři zůstává nepublikovaný.
   Vymyšlené v něm jsou jen rozjížďky, a ani ty všechny — jména lodí,
   kategorie, regaty a pořadí v kategoriích jsou ze sešitu rozhodčího
   a u FxCK Cancer jsou skutečné i rozjížďky. Ročníkové soubory se
   skutečnými daty jsou tři: sešit rozhodčího
   `data/2026-poradi-rozhodci.json`, výsledková listina
   `data/2026-fxck-cancer.json` a termínová listina `data/2027-kalendar.json`
   — ta je naimportovaná a publikovaná, produkce ji v `GET /serie` vrací
   jako ročník `2027` (ověřeno 8. 10. 2026). Zbývají výsledkové listiny
   ostatních zastávek 2026; až dorazí, nahradí mock a nahrají se importem.
   Struktura zůstane.
8. **Widgety na webu jsou hotové** (stav k 6. 10. 2026, oddíl *Widgety
   s cizími daty*). Tlakový trend (#26) a radar na hodinu (#27, oddíl
   *Radar na příští hodinu*) hotové 18. 9.; na opendata.chmi.cz stojí vítr
   (`web/lib/vitr.ts`), výstrahy (`web/lib/chmi.ts`) a radar
   (`web/lib/radar.ts`, kreslí se uvnitř výstrah). Výstrahy od 6. 10. 2026
   nemlčí ani při výpadku zdroje. Zbývá push „déšť do hodiny" v appce,
   a ten **čeká na Outbox**, který neexistuje. **Blesky volný zdroj mají**
   (24. 10. 2026, oddíl *Blesky z družice*) — do 24. 10. tu stálo, že
   nemají, což platilo jen o pozemních sítích.
9. **Zátěž** (stav k 22. 9. 2026, oddíl *Mikrocache před webem*).
   Timeouty kontrol zdraví (#32) a nginx cache (#34) nasazené 22. 9.
   Na produkci ověřeno hlavičkou `X-Cache`: druhý požadavek HIT, tmavý
   vzhled vlastní položka, s cookie sezení BYPASS. **Zbývá zátěžový test
   na serveru** na tempu 40 — termín před prvním závodem se skutečnými
   daty. **Postup v platform/docs/PROVOZ.md ale takhle nepoběží**: pouští
   `hey` v síti `edge` proti `orlickypohar-web-1`, a web v `edge` od
   22. 9. 2026 není (služba `web` v `deploy/docker-compose.yml`). Správné
   adresy má oddíl *Mikrocache před webem* — měřit se má `cache` v `edge`.
   Opravit to chce i v platformě (8. 10. 2026).

## Zbývá doladit

~~Nic z toho nebrání založit projekt a napsat první migraci.~~ **Projekt
běží od 6. 9. 2026** (první commit `e4e909b`, „Orlický pohár ze šablony
služby"; migrací je dnes 35) a produkce jede na `main`. Z bodů níž jsou
tři zodpovězené a otevřený zůstává jen čtvrtý.

1. ~~**Škrtají se v seriálu celé závody?**~~ **Zodpovězeno:** ano. Při
   devíti zastávkách dva (rozhodčí, 22. 9. 2026); počet je číslo na ročníku
   (`Serie.PocetSkrtu`). Škrtnout se dá i −1 ze 24hodinovky a dvacítka za
   diskvalifikaci.
2. ~~**Seznam závodů a jejich typy.**~~ **Zodpovězeno daty:** sešit
   rozhodčího vede v roce 2026 devět zastávek — Jarní vítr, Radavská
   regata, 24hodinovka, Vánoční regata, Izolepa, FxCK Cancer, Radavský
   pohár, O pohár Vltavy, Pohár Slunce — a tři kategorie: do 7 m,
   nad 7 m, RACE. Stopa z článku o čtyřech kategoriích neplatila.
   **V ročníku jich je osm, odjetých sedm:** Vánoční regata z dat
   23. 9. 2026 vypadla („někdy v létě, ale jestli v plánu není, tak ji tam
   nedávej", komentář u `ZAVODY` v `tools/gen-mock.py`) a Radavská regata
   v nich zůstává ve stavu `Zruseny`, protože se nejela (rozhodčí,
   22. 9. 2026, `ZRUSENE` v `tools/gen-mock.py`). Produkce
   u `2026-nanecisto` hlásí `pocetZavodu: 8`; devět zastávek má až
   termínová listina 2027 (ověřeno 8. 10. 2026).

   Seriál se na Facebooku jmenuje **ORLÍK CUP** (skupina `148250098639632`),
   výsledky tam dává Miloš Zvonař z YC Písek. Skupina je zavřená: obsah se
   veřejně přečíst nedá a stahování příloh přes `facebook.com/download`
   vrací přihlašovací stránku. Odkazy přes `lookaside.fbsbx.com` fungují.
3. ~~**Výpadek API vypadá jako neexistující stránka.**~~ **Opraveno
   9. 9. 2026.** Výpadek se ošetřuje přímo ve stránce (`ApiNedostupne` →
   komponenta `Vypadek`), ne přes `error.tsx` — Next u výjimky v serverové
   komponentě dynamické cesty ukazoval stránku „nenalezeno".

   **Stav 503 zůstává neudělaný, a je to rozhodnutí, ne odklad.** Stránka
   výpadku vrací 200; správnější by bylo 503 s `Retry-After`. Next 16 na to
   nemá API — serverová komponenta stav odpovědi nastavit neumí (ověřeno
   9. 9. 2026 v nainstalované verzi 16.3.4) a jediná cesta je middleware,
   který si sám ověří zdraví API a při výpadku vrátí vlastní odpověď.

   Ta cena je vyšší než užitek: middleware nemá layout ani CSS stránky,
   takže výpadková stránka by přestala vypadat jako web, a ke každému
   načtení by přibyl dotaz na `/health/ready`. Stav 503 přitom čtenář
   nevidí — je pro roboty a monitoring, a ty na výpadek upozorní z
   `/health` samy. Zůstává tedy 200 a správná stránka; přehodnotit se to
   má, až bude web mít middleware z jiného důvodu.
4. ~~**Co když loď kategorii přece jen změní**~~ — **hotovo 22. 11. 2026.**
   Správce ročníku loď přeřadí u ní na obrazovce lodí
   (`PUT …/lode/{lod}/kategorie`, `Features/Lode/KategorieLodi.cs`);
   historie se nevede, jak návrh chtěl, a zůstává tedy i v *Co z toho
   vědomě nedělat*.

   **Jedna věc vyšla jinak, než jak to tam bylo napsané.** „Pořadí se
   přepočítá" zní jako že si loď odnese body a jen se zařadí jinam —
   jenže body v rozjížďce vznikají **uvnitř kategorie** a vítěz má 1
   (`Bodovani.BodyRozjizdky`, seskupení podle kategorie je
   `Bodovani.cs:209`). Přeřazení proto přepočítá **obě** kategorie: změní
   body i lodím, které s přeřazenou lodí celý rok soupeřily a na vodě se
   ničeho nedopustily. Ověřeno na mocku: přesun SOCKY z Race do Pod7m
   posunul MODRÉ CAFE z 10 na 9 bodů a JOY z 12 na 15. Proto je úkon na
   webu za zaškrtnutím, ne za holým tlačítkem.

## Konec rozjížďky je rozhodnutí (Filip, 20. 10. 2026)

*„Hodilo by se mít možnost zastavit časomíru a říci, že rozjížďka je
odjetá. Teď je to závislé pouze na zápisu všech lodí… lodě bez cíle
dopíšeme, ale čas už zastav."*

**Dokud o konci rozhodoval zápis, pořadí úkonů bylo obrácené.** Rozjížďka
se uzavřela sama, teprve když měla **každá loď na vodě** dojezd nebo kód
(`Zapis.StavPoZapisu`). Na vodě se ale nejdřív zastaví čas a teprve pak se
dopisuje — takže rozjížďka, kde dvě lodě nedojely a kódy se psaly až na
břehu, zůstávala „jede se".

Hotové 20. 10. 2026. `Rozjizdka.KonecV` je okamžik, kdy pořadatel zastavil
časomíru; endpoint `POST …/rozjizdky/{cislo}/konec`, na cílové obrazovce
tlačítko **Zastavit čas**. Co u toho bylo rozhodnuté:

- **Není to stav.** Stav říká, co se s rozjížďkou děje; `KonecV` je
  okamžik, od kterého už nikdo nedojede. Zápis zůstává otevřený
  (`StavVysledku` se nemění) a lodě se dopisují dál — ověřeno: rozjížďka
  je `Dokoncena` s nula zapsanými výsledky.
- **Zastavit jde jen odstartovanou.** Jinak by vznikla „dojetá"
  rozjížďka, která se nikdy nejela; na to je zrušení. Konec před startem
  se odmítne jako špatně nastavený čas.
- **Nový start zastavení zruší** — to je *opakování startu*, které Filip
  jmenoval mezi stavy. Bez toho by rozjížďka, co se právě rozjela znovu,
  zůstala viset jako dojetá.
- **Puštění zpátky** (`pustit: true`) vrátí rozhodování zápisu, takže
  rozjížďka s nedopsanou lodí se zase jede.

Z Filipova výčtu *„časomíra zastavena, rozjížďka pozastavena/dojetá,
zrušená, opakování startu"* zůstává **nerozebrané „pozastavení"** — tedy
přerušení rozjížďky, která pak pokračuje. Zrušení i opakování startu
existují, dojetí teď taky; pozastavení by byl pátý stav.

**Odloženo rozhodnutím, ne opomenutím** (Filip, 20. 10. 2026:
*„pozastavení zatím dělat nebudem, je to sporné a musí se to
promyslet"*). Kdo sem přijde později: tohle není nedodělek k dokončení.

## Z oponentury rozhodčího: fáze 1 (28. 10. 2026)

První tři věci z plánu v `docs/OPONENTURA-ROZHODCI.md`, který vznikl ze
schůzky s rozhodčím Milošem Zvonařem. **Mění chování, proto sem.** Co se
u každé rozhodlo a čím se to měřilo, je u jejích nálezů; tady je jen to,
co se od teď chová jinak.

**Plánovaný čas startu** *(nález K6; nález 7 v `docs/TABULE-DIVAK.md`)*.
`POST …/rozjizdky/{cislo}/start` s časem **v budoucnu** rozjížďku
**nerozjede** — zapíše jí `StartV` a nechá ji `Planovana`. Do té doby
znamenalo zapsat čas startu totéž co odstartovat, takže stav *plánovaná
s časem* nešel vyrobit a odpočet na tabuli, který ho vyžaduje, byl mrtvý.
Čas v minulosti i start bez času se chovají jako dřív. U **běžící**
rozjížďky se čas jen přepíše; tam je oprava dopředu „klepl jsem pozdě".
Cílová obrazovka má proto tři stavy: bez startu (tlačítko *Start* a pole
*plánovaný čas*), plánovaný start s odpočtem, a běžící jako dřív.

Dvě věci k tomu, protože se jich dotkne každý, kdo bude sahat na stav
rozjížďky:

- **„má zapsaný start" už neznamená „jede"**. Na to je nová čistá funkce
  `Zapis.Odstartovala(startV, ted)` a používá ji všechno, co stav
  dopočítává (`StavPoZapisu` a jeho tři volající). `VysledkySprava` kvůli
  tomu dostala `TimeProvider`.
- **Plánovaný start nežádá přijatou trať**, skutečný dál ano. Plánovaný
  čas žádnou loď na trať nepouští a na rozpravě, kde vzniká, trať podle
  ZPJ 27.1 přijatá být nemusí.

**Start přežije výpadek spojení** *(nález R19, bod 1 — ta vada, která
podle Filipa pokazila skutečný start)*. Klepnutí na *Start* se už
nezahazuje: čas jde nejdřív do úložiště prohlížeče a odesílá se po půl
minutě a při události `online`, dokud neprojde — stejně jako dojezdy od
23. 9. 2026. Opakuje se i po odmítnutí ze serveru, protože pak se uloží
**původní** čas klepnutí. Leží vedle konceptu zápisu, ne v něm: koncept je
rozdíl proti serverovému zápisu a jeho `otisk` se počítá i ze `startV`,
takže by si start měnil vlastní podmínku použitelnosti. Jiný start na
serveru se nepřepisuje potichu — obrazovka nabídne volbu, protože **čí
hodiny platí, projekt ještě nerozhodl** (fáze 3.2 téhož plánu).

**Dvě věty, které tvrdily víc, než aplikace ví** *(nálezy K2 a R10)*. Stav
*Schváleno* se už neohání protesty, o kterých aplikace nic neví; zní
*„Pořadí v cíli sedí, rozhodčí ho podepsal."* a je to změněné na obou
místech naráz (`web/lib/vysledky.ts`, `StavVysledku` v `Zavod.cs`). Tab
`Lodě` na stránce regaty se jmenuje **Startovní listina** a **změnil se
s ním i obsah**: nahoře potvrzené lodě, pod nimi *Přihlášené, ještě ne na
listině* (čekající na potvrzení a vyloučené). Nadpis nad seznamem, kde
stojí „čeká na potvrzení", by byl slib naprázdno. Adresa zůstala `/lode`
a ve správě zůstaly *Přihlášky*.

**Fáze 2 až 4 jsou nezačaté** — vypsání závodu jako dokument, startovní
procedura a zbytek. Pořadí a rozsah drží plán v oponentuře.

## Z oponentury rozhodčího: fáze 2 (28. 10. 2026)

Vypsání závodu a souhlas závodníka — druhá fáze plánu v
`docs/OPONENTURA-ROZHODCI.md`. **Mění chování, proto sem.** Rozhodnutí
o návrhu jsou u nálezů R1, R8 a R9, tady je jen to, co se od teď chová
jinak.

**Vypsání závodu je dokument, ne stav v kalendáři** *(nálezy R1 a R8)*.
Rozhodčí: *„Vypsání závodu … Forma je dokument."* Veřejná cesta
`GET /serie/{serie}/zavody/{zavod}/vypsani` vydá dokument sestavený podle
osnovy Dodatku J1 ZPJ, a na stránce regaty je druhým tabem hned za Úvodem —
pro přihlášené i nepřihlášené, protože podle vypsání se člověk rozhoduje,
jestli pojede (ZPJ 25.1).

**U tohohle poháru to drží víc než formu.** Pohár pořadatelsky ofiko není,
takže ZPJ pro něj neplatí z titulu členství ve svazu — platí jen proto, že
si je závod vezme, a prohlašuje se to podle ZPJ 89.2(a) právě ve vypsání,
bodem J1.1(2). Dvacet bodů za diskvalifikaci, škrty a koeficienty jsou
vlastní pravidla poháru a jediné místo, kde smějí být napsaná, je vypsání
a plachetní směrnice.

Co z toho plyne pro kód:

- **dokument se generuje, nepíše** — `Features/Zavody/Vypsani.cs`, čistá
  funkce bez databáze se čtrnácti testy. Bodování se tiskne z **týchž
  čísel, podle kterých se počítá** (`PocetSkrtu`, `KoeficientDoSerie`,
  `PosunDoSerie`, `Vyhodnoceni`, `PravidlaBodovani`), takže se s výpočtem
  nemůže rozejít;
- **tři nové kolonky regaty**, všechny nepovinné: `UzaverkaPrihlasek`,
  `Startovne` (text — bývá to předpis, ne jedna částka) a
  `PrvniVyzyvaciZnameni` (T−5 podle ZPJ 26, **ne** čas startu; plánovaný
  start rozjížďky je pořád `Rozjizdka.StartV` z fáze 1);
- **co aplikace neví, dokument nedosazuje** a vypíše to nahoře jako
  *„Vypsání zatím není úplné"*. Místo konání tam bude vždycky: `Zavod` ho
  nevede nikde;
- **úkon „uznání vypsání" rozhodčím se nestavěl.** Dokument se hlásí jako
  vygenerovaný návrh, protože co přesně rozhodčí uznává, je v R1
  nezodpovězená otázka.

**Souhlas závodníka je doklad, ne branka** *(nález R9)*. Miloš: *„Jede se to
na vlastní nebezpečí."* Formulář dřív sbíral souhlas se **zveřejněním
a kontaktem**, zatímco dokumentace toho parametru tvrdila, že sbírá souhlas
s pravidly — a ať znělo jakkoliv, **neukládalo se nic**. Teď:

- znění je v `Features/Zavody/Souhlas.cs`, **verzuje se** a starší verze se
  nemění (stejné pravidlo jako u `PravidlaBodovani`);
- k přihlášce se ukládá `Ucast.SouhlasV` a `SouhlasVerze`, a zaškrtávátko
  odkazuje na **vypsání** té regaty;
- ptají se na něj všechny tři cesty: veřejný formulář **povinně**, pořadatel
  a import **nepovinně** — tam ho zaznamenávají za kapitána a loď domluvenou
  telefonem na startu musí jít zapsat i bez něj;
- souhlas se jen **přidává**, nikdy nemaže: odškrtnutí ani opakovaný import
  doklad nesmažou;
- na obrazovce přihlášek je vidět, **které lodě ho nemají** — tatáž otázka
  jako u telefonů v bodu 11 návodu, jen o patro níž.

**Migrace `VypsaniZavoduASouhlas`** přidává pět nullable sloupců a nic
nepřepisuje. **Na stroji neběžela** — Docker ani Postgres tu nejsou, takže
testy proti databázi (335 z 938) se nepustily; prošlo 603 testů bez
databáze a oba buildy.

**Fáze 3 a 4 jsou nezačaté** — startovní procedura a zbytek. Pořadí drží
plán v oponentuře.

## Barvy a kontrast mají kontrolu (28. 10. 2026)

Platforma rozhodla polemiku o designu, ergonomii a přístupnosti
(`platform/docs/KRAJINA-2026.md`, oddíl *Design, ergonomie a přístupnost*):
**závazný standard se nebere, dvě kontroly ano.** Odmítnuté zůstává
odmítnuté — design systém (shadcn a spol. chce Tailwind, web má šest
závislostí a žádný CSS framework), Storybook v CI (minuty Actions jsou
nejbližší zeď) a příručka jako pravidla pro agenty (dokument nic neměří).
Provedení patří sem.

Obě kontroly jsou v jednom souboru, `tools/kontrola-tokenu.py`, bez
závislostí. **Jeden soubor schválně:** obě čtou tytéž tři bloky
z `globals.css`, takže dva skripty by ten parser kopírovaly — a kopie bez
kontroly je právě to, co první z nich hlídá.

    python3 tools/kontrola-tokenu.py              # obojí
    python3 tools/kontrola-tokenu.py --shoda      # jen první
    python3 tools/kontrola-tokenu.py --kontrast   # jen druhá

V CI je to **krok v jobu `build`**, hned za testem cache a před buildem
image. Ne vlastní úloha: nový job by platil celý svůj start kvůli pár
desítkám milisekund počítání, a běh před buildem znamená, že se rozchod
barev pozná dřív, než se postaví čtyři obrazy.

### Co hlídá první: hodnoty, které existují dvakrát

Appka drží v `app/src/constants/theme.ts` vlastní kopii části barev webu —
**15 k 31. 10. 2026**, a to číslo roste (28. 10. jich bylo devět, pak přibyly
barvy startovní procedury). Čísla v tomhle oddílu jsou proto u data a
**aktuální stav říká výstup skriptu, ne tenhle odstavec**; první zápis je
zastaral za tři dny. Dosud to držel komentář *„zdroj je `web/app/globals.css`; když se změní tam,
patří změnit i tady"* — tedy pravidlo bez kontroly.

Kontrola **čte skutečné hodnoty z obou souborů** a porovnává je; žádný
seznam očekávaných barev uprostřed není, ten by byl třetí kopií téhož
problému. Jediné, co o jménech ví, je převod `stavVypsany` → `--stav-vypsany`,
a to je pravidlo, ne tabulka.

**Kterému bloku appka odpovídá, je přečtené, ne odhadnuté:** appka má obě
sady, takže `light` se porovnává se světlým blokem a `dark` s **oběma**
tmavými — ty jsou v `globals.css` dva (jeden v `@media (prefers-color-scheme:
dark)` s `:not([data-rezim="svetly"])`, druhý pod `[data-rezim="tmavy"]`)
a jejich vzájemný rozchod kontrola hlásí taky, protože si to ten soubor
u nich sám říká. Nic se nepáruje napůl.

Tmavé kontexty se čtou **jako kaskáda**, ne jako samostatný seznam: do obou
se nejdřív nakopíruje světlý blok. Bez toho by `--na-pozoru`, který se
v tmavých blocích schválně nepřebíjí, v tmavém kontextu chyběl.

K 31. 10. 2026 to porovná **45 hodnot** (15 barev: `light` jednou, `dark`
proti oběma tmavým blokům) a sedí. **Čtrnáct** barevných tokenů má jen web
(oranžová ve třech odrudách, šrafa, ikony úkonů, stavy sad, běžící hlas)
a kontrola to vypíše jako poznámku, ne jako chybu — appka je nemá a nemusí.

**Obě sady appky musí mít tytéž klíče**, a to je pravidlo, které sem přišlo
až po sabotáži (viz níž). `theme.ts` si ho u sebe slibuje komentářem, ale
nic ho nevynucovalo: typ `Barvy` se odvozuje jen ze světlé sady, takže
barva ubraná v té tmavé projde i typovou kontrolou a je za běhu `undefined`
— **jen v tmavém vzhledu**, tedy tam, kde si toho nikdo nevšimne.

### Co hlídá druhá: kontrast spočítaný z tokenů

WCAG 2.2 AA chce 4,5:1 pro běžný text. Poměr kontrastu je číslo spočitatelné
z barev, takže na tohle **není potřeba prohlížeč, axe, Storybook ani minuta
CI** — vstupem jsou ty custom properties, výstupem číslo.

Páry se **odvozují z CSS**: pravidlo, které má ve stejném bloku
`color: var(--X)` a `background: var(--Y)`. Bere jen pozadí zapsané jako
**plná** barva — `color-mix` ani gradient skutečnou barvu pozadí neurčují,
takže poměr spočítaný z jejich argumentu by byl číslo o ničem. K tomu šest
párů doplněných ručně, u kterých pozadí leží za aliasem nebo se dědí od
rodiče (oranžové písmo na kartě a na stránce, odkaz na kartě, potlačený
text, text na oranžové výplni přes `--barva-stavu`). U každého doplněného
páru se ověřuje, že oba tokeny v CSS pořád jsou — jinak by ho přejmenování
tiše vyřadilo z měření.

Počítá se ve **všech třech blocích**, a v každém je k 31. 10. 2026
**29 neprůhledných barev** (28. 10. jich bylo třináct). Dalších pět tokenů
nese barvu s alfou (`--obrys-hlasi`, `--obrys-dlouho`, `--plocha-hlasi`
a dva stíny) a do kontrastu nejdou: poměr nad průhlednou vrstvou záleží na
tom, co je pod ní, a to z tokenu nevyčteš. Párů je **48** a všechny jsou
nad mezí; nejblíž je oranžové písmo na pozadí stránky se **4,96:1**, tedy
desetiprocentní rezerva.

Že barev přibylo šestnáct a párů ani jeden, je **vlastní mez té kontroly**:
páry se odvozují z pravidel, která mají `color` i plné `background`
pohromadě, a nové barvy takhle zapsané nejsou — ikony úkonů jsou výplň SVG,
stavy sad leží na průhledném `color-mix`. Kontrola tedy neroste s paletou
sama a při přibrání barvy je potřeba se podívat, jestli se nějaký pár
nepřidal. Kontrola tedy není formalita — příští úprava
oranžové ji sejme.

**Mez téhle kontroly, a je napsaná i ve výstupu:** seznam párů je
**částečný**. Páry nad průhledným pozadím spočítat nejde a velikost písma
z tokenu nevyčteš, takže se všechno měří proti 4,5:1, i kde by WCAG připustil
3:1. A kontrast je **jedna vlastnost přístupnosti** — zelený kontrast
neznamená, že appka funguje se čtečkou. Výskytů `aria-` je v repu
**163**, `role=` **128** a `<label>` **122** (změřeno 28. 10. 2026
`git grep -o` nad `*.tsx *.ts *.cs *.css`) — to je pořád jen indicie, že
se na to myslelo, ne doklad, že to komukoliv funguje.

### Čím se pozná, že kontrola je porušená

Tohle je u obojího ta podstatná část, protože v téhle rodině repozitářů je
opakovaná chyba **kontrola, která měří nástroj místo světa**
(`platform/docs/POUCENI.md`, poučení 53, 55, 56, 61, 68). Dokazuje se to
sabotáží, ne přečtením kódu. Odjeto 28. 10. 2026 (pět scénářů) a znovu
28. a 31. 10. (ubírání, viz druhá tabulka):

| Sabotáž | Výsledek |
|---|---|
| `dark.voda` v appce o jeden bit vedle | spadne a vypíše kterou hodnotu a v kterém bloku; po vrácení projde |
| `theme.ts` bez jediné barvy | **kód 2**, „nebylo co porovnat" — ne tichá nula |
| `--tlumeny` ve světlém zesvětlený | spadne, tři páry s čísly (3,16 · 3,03 · 2,78) a jmény; po vrácení projde |
| `globals.css` bez barevných tokenů | **kód 2** a u všech šesti doplněných párů „nemá v CSS oporu" |
| `--voda` změněná jen v media bloku | ohlásí rozchod obou tmavých bloků |

**Pak se ukázalo, že pět scénářů nestačilo.** Všechny měnily hodnotu nebo
mazaly vstup celý; mezi „všechno" a „nic" je ale **„o jednu méně"**, a tam
měla kontrola díru: smazání jedné barvy z appky prošlo se zelenou. Příčina
je ve **směru smyčky** — jde od appky k webu, takže na klíč, který v appce
není, se nikdo nezeptá a rozdíl se vypíše jako nevinná poznámka „appka je
nemá a nemusí". Opraveno 28. 10. pravidlem o shodě klíčů obou sad.

| Sabotáž ubráním | Výsledek (ověřeno 31. 10. 2026 na čisté kopii `main`) |
|---|---|
| `dark.linka` smazaná | spadne: „appka má light.linka, ale v sadě dark ta barva chybí" |
| celá tmavá sada smazaná | spadne: „appka má jen sadu light — druhá se nenašla" |
| `linka` smazaná z **obou** sad | **projde se zelenou** — a je to vědomé, viz níž |

Ten třetí případ zůstává kontrole 1 skrytý schválně, protože ho **chytá
typová kontrola**: klíč zmizí z typu `Barvy` a appka přestane kompilovat.
Změřeno 31. 10. 2026 na smazané `linka` — `npx tsc --noEmit` v `app/` jde
z **nuly chyb na 21** a všech 21 je `Property 'linka' does not exist on
type 'Barvy'`. CI to pouští v jobu `appka`, takže do skriptu to patřit
nemusí. (Commit, který díru opravoval, uvedl 7 → 16; to číslo bylo z jiného
stavu stromu, na čistém `main` je výchozí počet chyb nula.)

Návratové kódy jsou proto tři: 0 projde, 1 rozchod nebo podkročený kontrast,
**2 nemá co měřit**. Ten třetí je tu schválně — bez něj by se kontrola dala
utišit smazáním vstupu a prázdný výsledek by vypadal jako zelená. Překlep
v přepínači vrací dvojku ze stejného důvodu.

### Kdy obě zrušit

Kritérium je z rozhodnutí platformy a je obrácené proti běžnému čtení:
**kontrola má cenu jen tehdy, když někdy spadne.** Když ani jedna za rok
nechytí jediný rozchod, nehlídá nic a patří zrušit — ne nechat běžet pro
pocit. Je to tu napsané proto, aby to za rok nebyl odhad: **první běh je
28. 10. 2026**, takže ten rok končí **28. 10. 2027**, a do té doby stačí
jeden skutečný nález od každé z nich.

**Kontrola 1 svůj nález má, a hned první den:** sabotáž ubráním ji přistihla,
jak mlčí, a vynutila pravidlo o shodě klíčů. Není to rozchod barev v provozu,
takže kritérium z rozhodnutí tím splněné není — ale je to doklad, že ta
kontrola na něco sahá. **Kontrola 2 nemá nic** a má to těžší: aby spadla,
musel by někdo posunout barvu na jednom ze 48 párů, a nejblíž mezi je
4,96:1. Jestli do 28. 10. 2027 nespadne, je otázka na ni, ne na paletu.
## Z oponentury rozhodčího: fáze 3 (28. 10. 2026)

Startovní procedura a startovní tresty. **Mění chování, proto sem**;
rozhodnutí o návrhu jsou u nálezů R5, R12, R14 a K1.

**Nevylučitelnou diskvalifikaci už nejde vyškrtnout** *(K1, ZPJ 90.3(b))*.
Tohle byl **jediný nález celé oponentury, kde se špatně počítaly body**.
Škrtá se podle výše bodů a diskvalifikace jich má podle A5.2 nejvíc, takže
DNE byla vždycky prvním kandidátem na škrt — rozhodčí, který ji udělil,
ji neměl jak zapsat tak, aby přežila. Na okruhové regatě se škrtá jedna
rozjížďka, takže by to nastalo hned při prvním použití. Škrt teď takovou
rozjížďku vynechá a **počet škrtů se nesnižuje**: místo ní padne další
nejhorší. Obyčejná DSQ se škrtá dál.

**Přibyly čtyři kódy výsledku** *(K1, R14)*: `ZFP`, `UFD`, `BFD`, `DNE`.
Aditivně, s čísly na konci. **ZFP se chová jinak než všechny ostatní**:
podle ZPJ 44.3(c) se k dosaženému pořadí **přičítá** 20 % bodů za
nedokončila (zaokrouhleno, 0,5 nahoru) a nikdy nevyjde hůř než nedokončila.
Loď se ZFP tedy dokončila, zabírá své místo v pořadí a **jako jediná se
zapisuje s pořadím i kódem**; bez pořadí ji zápis odmítne, protože loď,
která dostala Z a pak nedokončila, má DNF.

> **Mez, kterou si musí přečíst každý, kdo na startovní tresty sáhne**
> (nález R16): podle pravidel jsou podmíněné **vyvěšenou vlajkou**, a na
> poháru se vlajky nevyvěšují — signalizuje se megafonem, a to vizuální
> znamení podle ZPJ 25.2 není. *„Minutové pravidlo"* je tam **vlastní
> pravidlo z dohody**, ne ZPJ 30, a jako takové patří do vypsání závodu.
> Kódy jsou v aplikaci proto, aby se výsledek té dohody dal zapsat.

**Startovní procedura má místo, kam se zapíše, co se stalo** *(R5, R12)*.
Jedna cesta `POST …/rozjizdky/{cislo}/procedura` se čtyřmi úkony:

- **Spustit** — start padne za tolik minut, kolik má regata nastaveno;
- **Odložit** (ZPJ 27.3) — čas se smaže a **nový je volný**, jak pravidlo
  žádá;
- **Odvolat start** (ZPJ 29.2) — vyvěsí se první opakovač a čas se smaže.
  **Žádný nový z toho nevyjde**, viz níž;
- **Opakovač dolů** — teprve tenhle úkon dá nový čas: minuta a pak celá
  procedura.

Server hlídá, že se odklad s odvoláním nezamění: odkládá se **před**
startem, odvolává **po** něm.

> **Proč je svěšení opakovače samostatný krok** *(oprava z 8. 11. 2026,
> po Filipově dotazu „ta minuta se mi nějak nezdá")*. ZPJ 29.2 zní: *„The
> warning signal for a new start for the recalled class shall be made one
> minute after the First Substitute is **removed** (one sound)."* Minuta
> se tedy měří od **svěšení** opakovače, a jak dlouho visí, pravidlo
> neurčuje vůbec — drží ho komise, dokud se pole nevrátí za startovní
> čáru. Dokud aplikace počítala `odvolání + 1 min + procedura`, platil
> ten čas v jediném případě: kdyby komise opakovač spustila v tutéž
> vteřinu, kdy ho vytáhla. Na vodě to tak nikdy není, takže appka
> ukazovala posádkám start, který už neplatil.
>
> Stav mezi oběma úkony drží **server** (`Rozjizdka.OpakovacOd`), ne
> appka: trvá minuty a musí ho vidět i druhý telefon, web a kdokoliv,
> komu se appka mezitím vypne. Panel i lišta v něm ukazují *Visí první
> opakovač* a to, jak dlouho visí; appka k tomu vyvěsí okno. Dokud visí,
> server **každý jiný úkon odmítne** — jinak by se ta minuta dala obejít
> spuštěním procedury.
>
> Jediná výjimka je svěšení, které dohnalo **neodeslané odvolání**: appka
> drží jediný čekající úkon (`cekajici-start.ts`), takže ve výpadku sítě
> se odvolání přepíše svěšením a na server dojde jen to druhé. Počítadlo
> opakovaných startů (ZPJ 36) se proto zvedne i tam. A že se start opakoval, je nově vidět —
`Rozjizdka.OpakovanychStartu` a štítek *„2× odvolaný start"*; do té doby
po předchozím pokusu nezbylo nic (ZPJ 36).

**Délka procedury je parametr regaty**, `Zavod.DelkaProceduryMin`
s výchozí pětkou, protože pětka v pravidle 26 má hvězdičku. Byla
zadrátovaná na **dvou místech naráz** (okno přenosu poloh a tabule); obě
ji teď berou z regaty a tiskne se do vypsání závodu.

**Čas se neposílá z klienta**: spuštění i svěšení opakovače si ho
počítají z pravidla, takže vlastní čas by u nového startu znamenal obejít
ZPJ 29.2.

**Velitelský čas: jeden, a drží ho hlavní startér** *(R19, body 2–4;
předávání rozhodl Filip 28. 10. 2026)*. Filip: *„Startér může být jeden
hlavní a druhý slave u druhého bodu startovní čáry… Velitelský čas je ale
jeden, je v rukách hlavního startéra a nesmí být závislý."*

V kódu je to jedna věta: **start zapsaný velitelem nesmí přepsat nikdo
jiný**. Slave u druhého bodu čáry zapisuje dojezdy, kódy i všechno ostatní
dál; chrání se ten jeden čas, kterým se měří pole. Opačně to jde — velitel
přepíše start kohokoliv, a je to i cesta ven z krize. **Regata bez
velitele se chová jako dřív**, protože velení je nástroj pro den, kdy jsou
startéři dva.

Jak se předává:

- **slave o velení požádá**, nikdy si ho nevezme sám;
- **server je autorita**, takže dva hlavní v datech nevzniknou — starý
  hlavní se o ztrátě dozví při připojení a do té doby stejně nic neodešle;
- **jde to kdykoliv, i uprostřed odpočtu** (hlavní spadlý do vody tři
  minuty před startem je ten případ, kvůli kterému to vzniklo);
- **zůstane doklad**: `Velitel` je řada záznamů s `OdV`, `DoV` a tím, kdo
  velení převzal — ne přepisovaný sloupec. Start je spornější než
  viditelnost poloh, u které projekt doklad vyžaduje už dnes.

**Telefon se ptá při každém připojení** (`GET …/vysledky/{zavod}/velitel`).
Bez toho by se startér, kterému velení někdo převzal, o ztrátě nedozvěděl.
Tentýž vzorec jako u oken závodních dnů.

**Co se vědomě nestavělo.** Velká obrazovka startéra s odpočtem v ruce je
ergonomie a patří do `docs/SCENARE-OVLADANI.md`.

**Migrace `ProceduraAStartovniTresty` a `VelitelskyCas`** přidávají tři
sloupce a tabulku `Velitele`; druhá z nich je čistě aditivní. `DelkaProceduryMin`
má v migraci ručně dopsanou **výchozí pětku** — EF by dosadil nulu, protože
inicializátor v C# platí jen pro nové entity, a nulová procedura by u všech
existujících regat znamenala, že odpočet nemá co odpočítávat. Na stroji
neběžela (není tu Docker ani Postgres).

## Z oponentury rozhodčího: fáze 4 a souhlas se sledováním (28. 10. 2026)

**Mění chování, proto sem**; rozhodnutí o návrhu jsou u nálezů R3, R9,
R17 a R18.

**Souhlas závodníka nově zmiňuje sledování** *(R9; Filip při ověřování
fáze 2: „souhlas závodníka se sledovanim")*. Verze 1 nesla pravidla,
vlastní nebezpečí a zveřejnění lodi — o trasování v ní nebylo nic,
přestože appka nahrává polohu každých pět vteřin. Přibyla **jedna věta
v témže zaškrtávátku** (druhé by bylo klepnutí navíc) a **`Verze` jde
z 1 na 2**. Znění verze 1 **zůstává v kódu**: souhlas se verzuje právě
proto, aby šlo dohledat, s čím kdo souhlasil, a rozdíl je věcný — **lodě
s verzí 1 se sledováním nesouhlasily**. Co s nimi, je otázka u R9.

**Zrušení rozjížďky vyžaduje důvod** *(R17, R13)*. Zrušená mizí z poháru,
takže se bude vysvětlovat, a ZPJ 32.1 má po startu čtyři různé příčiny:
*„nefouká"* a *„vytlačili je z čáry"* vypadaly v zápisu stejně, přitom
druhé z toho je náprava, o které se vede spor. Důvod má vlastní pole
(`DuvodZruseni`), protože s důvodem revize může platit najednou. Ve
správě se zrušení přesunulo mezi rozbalovací formuláře — s povinným
důvodem to už není úkon na jedno klepnutí.

**Zprávy, které minutu nesnesou, ji nečekají** *(R18)*. `OdesilaniUloha`
s tím počítala dopředu a jmenovala i příklad (*„odložený start"*). Teď:
`Odeslani.Spesne`, `Pobidka` probouzející úlohu mimo takt, a **odložení
i všeobecné odvolání posílají zprávu na odběr regaty** (`Odbery.Zavod`) —
ten byl připravený a nepoužitý. Minutový takt zůstal, protože **latence
je funkcí fáze**: uprostřed rozjížďky je minuta velkorysá.

Tři meze, které k tomu patří:

- **kontrola měří doručení, ne zařazení.** Odběr bez zařízení se píše do
  logu; tentýž řetěz už jednou byl hotový a nefungoval, a prázdná fronta
  vypadala jako úspěch;
- **push nenahrazuje signál.** Odložení se podle ZPJ 27.3 signalizuje
  vlajkou, ne telefonem — tohle je navíc, ne místo;
- **kolem cíle se zatím nespěchá**, protože napřed je potřeba rozhodnout,
  co by se posílalo.

**Trasování od přihlášek se nestavělo** *(R3)*. Je to jediná položka
plánu, která mění **vědomé rozhodnutí** (*„Zamyká rozprava, ne start"*,
24. 10. 2026) i slib z návodu rozhodčímu. Rozbor tří cest a toho, co
každá stojí, je u R3 — včetně toho, že `OknoRegaty` dnes nese tři role
naráz a že jeho tvrdý konec není technická konstanta, ale **slib
o soukromí**. Rozhoduje Filip.

**Migrace `ZruseniSDuvodemASpesneZpravy`** přidává dva sloupce, aditivně.
Na stroji neběžela — Docker ani Postgres tu nejsou.

## `overrides` v appce drží `expo-modules-core` nahoře (28. 10. 2026)

Dependabotův PR #491 (`expo` 57.0.30 → 57.0.31) padal v CI na
`npm ci`: *„Missing: react-native-worklets@0.10.4 from lock file"*. Lokální
`npm ci` to neodhalil, protože Node 24 nese npm 11, zatímco CI jede na
Node 22, tedy npm 10. Hláška je ale jen příznak, ne příčina.

Příčina: `expo-modules-core` má peer `react-native-worklets`
`^0.7.4 || ^0.8.0 || ^0.9.0 || ^0.10.0`, ale v korunu stromu sedí
**0.13.0**, protože ho tam vyžaduje `react-native-reanimated` (peer
`0.13.x`). npm ten rozpor vyřeší tím, že `expo-modules-core` **zanoří**
pod `node_modules/expo/`. A tam ho nikdo nenajde:

```
expo-location  -> expo-modules-core: MODULE_NOT_FOUND
expo-battery   -> expo-modules-core: MODULE_NOT_FOUND
```

Těch balíčků, které `expo-modules-core` importují a mají ho najít
vyhoistovaný, je v appce víc než dvacet — `expo-battery`, `expo-location`,
`expo-sqlite`, `expo-router`, `expo-auth-session` a dál. Zanořený strom
tedy není formalita v zámku, ale rozbitá appka; `npx tsc --noEmit` to
odhalí jako `Property 'message' does not exist on type 'AuthError'`, což
je `AuthError`, kterému se rozpadla základní třída.

Zanořuje **obojí npm**, 10 i 11 — dependabotův zámek má `expo-modules-core`
zanořený taky. Verze npm rozhoduje jen o tom, jestli se to pozná na
`npm ci`, nebo až na rozbitém běhu.

Řešení je `overrides` v `app/package.json`:

```json
"overrides": { "expo-modules-core": { "react-native-worklets": "0.13.x" } }
```

Říká npm, že `expo-modules-core` dostane ty worklety, které ve stromu
**už jsou** — nemění ani jeden nainstalovaný balíček (892 před i po), jen
bere npm důvod zanořovat. `expo-modules-core` se vrátil nahoru, všech
dvacet balíčků ho vidí, `npm ci` prochází pod npm 10 i 11, `tsc` i testy
appky jsou na nule.

Rozsah je `0.13.x`, ne `0.13.0` schválně: pin na patch by při bumpu
workletů vyrobil v podstromě druhou kopii a zanoření by se vrátilo.
Zámek `overrides` nezaznamenává, takže se neuplatní při `npm ci`, ale při
každém dalším přegenerování — tedy i u dependabota. A kdyby rozsah
zestaral, pozná se to hlasitě: `tsc` v CI spadne na tomtéž `AuthError`.

## Přijaté riziko: tři zranitelnosti v appce (23. a 28. 10. 2026)

Dependabot hlásí v `app/package-lock.json` tři zranitelnosti, které **nejde
rozumně opravit**, a jsou proto odmítnuté jako `tolerable_risk`:

| Hlášení | Kde | Proč to nejde |
|---|---|---|
| `zod` (high, 7.5) | `@expo/cli`, eslint plugin | Dependabot se o opravu pokusil a vzdal se sám (běh 40033508643): *„a patched version exists for zod, but the available update path would downgrade expo"*. `@expo/cli` chce `^3.25.76`, záplata je až ve 4.6.6. V APK zod není — jen build a lint, a vlastní zod schéma projekt nemá. |
| `decode-uri-component` (medium) | `expo-router` → `query-string@7` | Opravená 0.5.1 je **ESM-only**, `query-string@7` ji volá přes `require`. Override by rozbil parsování deep linků — z teoretického DoS by se stal skutečný pád. Dopad je vyčerpání paměti na vlastním telefonu. **Vyvráceno 9. 11. 2026**: override se nasadil 7. 11. 2026 a drží, hlášení #2 i #27 jsou `fixed`. Čím se to vyvrátilo, stojí v oddílu *Override `decode-uri-component` drží*. |
| `deepmerge` 4.3.1 (low, GHSA-gcqx-w48m-w2h4) | `expo` → `@expo/config`, `@expo/cli`, `@expo/prebuild-config` | **Záplata neexistuje** — hlášení platí na `>= 4.2.0, <= 4.3.1` a `first_patched_version` je prázdné, takže není kam jít. Na rozdíl od předchozích dvou tady odmítnutí nestojí na tom, že jde „jen o dostupnost": hlášení sahá na integritu (`I:L`, znečištění prototypu). Stojí na dosažitelnosti — `deepmerge` se tahá výhradně přes stavěcí nástroje Expa, které čtou `app.json` a `app.config.js` z tohohle repozitáře, a `app/src` ho neimportuje nikde. Útočník by musel umět změnit konfiguraci v repu, a pak už nepotřebuje znečišťovat prototyp. |

> **Pozn. 7. 11. 2026:** odmítnutá hlášení jsou čtyři, ne tři — to čtvrté
> je `node-forge` #6 z 10. 10. 2026 a hlídka ho **nikdy nehlídala**. Jeho
> důvod odmítnutí padl 27. 10. 2026 a deset dní o tom nikdo nevěděl; proč,
> stojí v oddílu *Třináct hlášení vedle #27*.

**Odmítnuté hlášení GitHub sám neotevře**, a to je ta past: bez hlídky by
„přijali jsme riziko" tiše přešlo v „nevíme, co se s tím stalo". Proto
`tools/hlidka-zranitelnosti.py` a měsíční běh `hlidka-zranitelnosti`
kontrolují čtyři věci, každou z nich z lockfilu nebo z advisory API:

1. pustí už `@expo/cli` zod od 4.6.6 výš?
2. odešel `expo-router` od `query-string@7`, nebo pustí `decode-uri-component`
   od **0.5.1** výš? (Do 6. 11. 2026 tu stálo „od 0.5 výš“ a byla to chyba —
   0.5.0 je sama zranitelná, viz *Nové hlášení na decode-uri-component*.)
3. vyšla na `deepmerge` záplata, a je pořád jen pod `@expo/*`? Kdyby se
   dostal do běhového stromu appky, padá důvod odmítnutí.
4. nepřišlo na tyhle balíčky hlášení, které sahá i na **důvěrnost nebo
   integritu**? U prvních dvou odmítnutí stálo na tom, že je to jen
   dostupnost; tím by ten důvod padl. Jedno hlášení z téhle kontroly
   vypadává jmenovitě — to `deepmerge`, které na integritu sahá a přijali
   jsme ho i s tím. Bez té výjimky by hlídka hlásila pokaždé totéž a za
   měsíc by si jí nikdo nevšímal.

Nález otevře issue, ne červený běh — selhání běhu si nikdo nevšimne.
**Co hlídka nepřečte, nahlásí**: neznámý tvar rozsahu ani nedostupné API
nesmí vyjít jako „nic se nestalo".

## Nové hlášení na decode-uri-component (#27, 6. 11. 2026)

GitHub 31. 10. 2026 při pushi mimochodem oznámil „1 high vulnerability on
default branch". Je to **#27**: `decode-uri-component`, CVE-2026-118664 /
GHSA-qr28-fpjm-wq7f, **high** (CVSS 4.0 = 8.2), `app/package-lock.json`,
tranzitivní, scope `runtime`. Rozsah `<= 0.5.0`, záplata **0.5.1**.
Vydáno 29. 10. 2026, přečteno z `dependabot/alerts/27` **6. 11. 2026** —
severita, rozsah i záplata jsou stav k tomu dni, ne trvalé pravdy.
Kvadratický DoS: záložní dekodér dělá jeden `String.replace` s novým
regulárem na každý odlišný percent-encoded úsek, takže 224 kB vstupu
zablokuje smyčku na ~20 s.

**Není to znovu to samé hlášení.** Odmítnuté #2 je CVE-2026-45822 (medium,
rozsah `<= 0.4.2`). #27 výslovně říká, že **0.5.0 — tedy ta verze, která
opravila #2 — je taky zranitelná**: oprava z 0.5.0 přepsala rekurzivní
dekodér za lineární, ale tu smyčku s `replace` nechala. Na už jednou
přijatém balíčku tedy přišlo nové, horší hlášení.

### Zranitelná funkce nemá v appce živé volání

To je důvod odmítnutí, a stojí na trasování publikovaného buildu
`expo-router@57.0.28` (ten z lockfilu, stažený `npm pack` **6. 11. 2026**),
ne na dojmu. **Řádky platí pro tuhle verzi**; po bumpu expo-routeru se musí
přečíst znovu, čísla řádků ani existenci forku nic negarantuje:

| Co | Kde | Co z toho plyne |
|---|---|---|
| jediné `queryString.parse` v celém balíčku | `build/react-navigation/core/getStateFromPath.js:499` | existuje jen jedno místo, které by na zranitelný kód sáhlo |
| `getStateFromPath` se nastavuje **bezpodmínečně** | `build/getLinkingConfig.js:90` | záloha `linking?.getStateFromPath ?? core_1.getStateFromPath` (`build/fork/NavigationContainer.js:83`) se nikdy neuplatní |
| živá cesta vede do forku | `build/link/linking.js:45` → `build/fork/getStateFromPath.js:525` | parsuje `expo.parseQueryParams`, ne query-string |
| fork parsuje `URLSearchParams` | `build/fork/getStateFromPath-forks.js:370` (`parseUrlUsingCustomBase(path).searchParams`) | query-string v téhle cestě není |
| stará `parseQueryParams` s `queryString.parse` je **zakomentovaná** | `build/fork/getStateFromPath.js:536-538` | fork ji vyměnil schválně |
| jediná živá volání query-stringu jsou `stringify` | `build/fork/getPathFromState.js:273`, `build/react-navigation/core/getPathFromState.js:212` | to je směr kódování, ne dekódování |

**Rozhodující je sabotáž, ne to čtení.** `query-string@7.1.3` v čistém Node
s `decode-uri-component/index.js` přepsaným na `throw`:

| Volání | Sáhlo na zranitelný balíček? |
|---|---|
| `stringify` — to, co appka doopravdy volá | **ne**, projde |
| `parse` | ano, vyhodí |
| `parseUrl` | ano, vyhodí |
| `extract` | ne, projde |

Souhlasí to s `index.js`: `decodeComponent` se volá jen z `decode()`
(`index.js:231-233`), kam vede `parse`/`parseUrl`. `stringify` jde přes
`encode()`.

Takže: **balíček se do bundlu dostane** (lockfile ho vede jako `dev=false`
pod `expo-router` → `query-string ^7.1.3`), ale **zranitelná funkce v appce
nemá volajícího**. To je silnější důvod než „je to jen dostupnost na vlastním
telefonu", na kterém stálo odmítnutí #2 — a ta starší úvaha o zatuhnutí
appky na škodlivém odkazu je tím **vyvrácená**.

**Co z toho je odhad:** trasuje se statický call graf a sabotuje se knihovna
mimo React Native. Co není ověřené během appky na telefonu, je, že žádný
další balíček v bundlu nevolá `query-string.parse` sám za sebe. Testy appky
routing nepokrývají (`app/testy/` jsou záznam trasy, klíče, role, zvuky),
takže tohle tvrzení se neopírá o běh.

### Oprava nejde, a je to ta samá překážka jako u #2

> **Vyvráceno 9. 11. 2026.** Nadpis neplatí: oprava šla a od 7. 11. 2026 je
> nasazená. Co z tohohle oddílu platí dál a co ne, stojí níž v *Override
> `decode-uri-component` drží*. Celý oddíl se tu nechává proto, že ten
> mechanismus je pořád měřitelný a vysvětluje, proč to vypadalo nemožně.

`decode-uri-component@0.5.1` je `"type": "module"` s jediným vstupem
`exports.default` (`npm view decode-uri-component@0.5.1 type exports`),
zatímco `query-string@7.1.3` je CJS a dělá `require('decode-uri-component')`
(`index.js:3`). Override by ten `require` rozbil. Mezi 0.2.2 a 0.5.1 není
kam jít: 0.3.0 i 0.4.x padají do rozsahu `<= 0.5.0`.

Skutečná oprava zůstává **expo-router 58**, kde `query-string` ze závislostí
vypadl — major Expa. **Nedělá se**, a při tom přechodu se má znovu ověřit
trasování výše: kdyby se `queryString.parse` do živé cesty vrátil, padá
důvod odmítnutí.

**#27 se nechává otevřené**, ale **není to ta připomínka** — tak se to tu
psalo o #2 a 7. 11. 2026 ho zavřel override úplně jiné zranitelnosti, takže
připomínka k Expu 58 zmizela, aniž by se na Expo 58 přešlo. Stav
u poskytovatele stopou být nemůže (platforma, poučení 75): připomínka leží
v oddílu *Tlumené majory v appce, a co tím odkládáme* výše, kde ji zavře
jedině člověk, který ji zavřít chtěl. Otevřené #27 je navíc jen pohodlí.

### Hlídka #27 neviděla, a byly to dvě vady

Nad dnešním lockem vypsala `tools/hlidka-zranitelnosti.py` **„Klid"**
(návratový kód 0), přestože #27 visí otevřené. Obě příčiny jsou opravené
a obě mají sabotáž:

1. **Zastaralý prah záplaty.** `ZAPLATY["decode-uri-component"]` bylo
   `(0, 5, 0)`, ale 0.5.0 je podle #27 sama zranitelná. Sabotáž: lock
   s 0.5.0 → hlídka vypsala *„je už na 0.5.0, tedy zaplátovaný. Hlášení se dá
   zavřít jako vyřešené."* Doporučovala zavřít hlášení o zranitelné verzi.
   Prah je teď `(0, 5, 1)`.
2. **Kontrola dopadu byla slepá na CVSS 4.0.** Četla jen
   `cvss.vector_string`, které je u hlášení ohodnocených jen čtyřkou
   `null` — vektor leží v `cvss_severities.cvss_v4`. A regulár
   `/(C|I):(L|H)` navíc nezná předpony `VC:`/`VI:`/`SC:`/`SI:`, které
   čtyřka používá. Sabotáž: vymyšlené v4 hlášení s `VC:H/VI:H`
   **neprošlo**, v3.1 s `C:H` prošlo. Hlídka tedy nepoznala ani hlášení,
   které by na důvěrnost sahalo — a přesně to má hlídat. Teď čte vektory
   z `cvss` i `cvss_severities` a zná oba zápisy; deset případů včetně
   živého #27 vychází správně.

To je ta past, na kterou hlídka sama v docstringu upozorňuje: *měřila sebe,
ne svět*. Že na #27 mlčí i po opravě, je teď **správně** — #27 je
`VC:N/VI:N/VA:H`, tedy jen dostupnost, a dostupnost důvod odmítnutí nemění.

### Vedle #27 je otevřených ještě třináct a nikdo se na ně nedíval

Při čtení #27 se ukázalo, že otevřených hlášení je **čtrnáct** (#27–#40),
všechna na `app/package-lock.json`.

**Naměřeno 6. 11. 2026** z `gh api "…/dependabot/alerts?state=open"`; verze
ve sloupci *Máme* z `app/package-lock.json` téhož dne, záplaty
z `first_patched_version` v advisory. GitHub to při pushi potvrdil sám:
*„6 high, 5 moderate, 3 low"*. **Čísla nejsou dnešní stav, ale stav k tomu
datu** — ten oddíl o kontrole barev se s kódem rozešel za tři dny právě
tím, že v něm čísla stála jako fakt bez data.

| Hlášení | Balíček | Máme (6. 11. 2026) | Záplata |
|---|---|---|---|
| #28–#38 (11×, z toho 5 high) | `node-forge` | 1.4.0 | **1.4.1** |
| #39 (medium) | `glob` | 13.0.6 | 14.0.2 |
| #40 (medium) | `minimatch` | 10.2.6 | 11.0.1 |

**U `node-forge` to vyvrací dosavadní zdůvodnění.** Odmítnutí #6 i tabulka
v oddílu *Zranitelnosti v appce: žádné overrides* tvrdí, že **záplata
neexistuje** — `first_patched_version: null`. Pro tahle nová hlášení
existuje: **1.4.1**. Důvod „není kam overridovat" tedy padl a je potřeba to
posoudit znovu. `node-forge` visí na `@expo/cli` a
`@expo/code-signing-certificates` (`^1.3.3`), tedy build-time.

Je to **samostatný úkol**, ne součást #27: jiné balíčky, jiná cesta
k opravě, a u `node-forge` se musí znovu projít deset advisory.

## Třináct hlášení vedle #27: node-forge, glob, minimatch (7. 11. 2026)

Filip, 7. 11. 2026: *„prověř je"* — o těch třinácti, co se našly při čtení
#27. Zvedly se všechny tři balíčky. Otevřený zůstává dál jen #27, schválně,
jako připomínka k Expu 58.

| Hlášení | Balíček | Bylo | Je | Čím |
|---|---|---|---|---|
| #28–#38 (11×, z toho 5 high) | `node-forge` | 1.4.0 | **1.4.3** | `overrides` na `node-forge` (rozsah `^1.3.3` by ji pustil i sám) |
| #39 (medium) | `glob` | 13.0.6 | **14.0.4** | `overrides` na `glob` |
| #40 (medium) | `minimatch` | 10.2.6 | **11.0.1** | `overrides` na `minimatch@^10` |

**Naměřeno 7. 11. 2026**: sloupec *Bylo* z `app/package-lock.json` před
změnou, *Je* z téhož souboru po sloučení s `main`, prahy
z `first_patched_version` v advisory. Čísla jsou stav k tomu dni, ne
„dnešní".

### Dvě třetiny toho mezitím udělal main — a minimatch u toho vypadl

Než se tahle větev stihla slít, přistál na `main` commit `60bf57a`
*„Zranitelnosti: pryč node-forge, decode-uri-component a starý glob"*,
který týž problém řeší zvlášť: přepisem na `node-forge ^1.4.3`,
`decode-uri-component ^0.5.1` a `glob ^14.0.4`. Větev proto po sloučení
**nepřidává nic než `minimatch`**; zbytek jsou její zjištění, ne její
změny. V `docs/PLAN.md` o sobě `60bf57a` nenapsal nic, takže tenhle oddíl
je jediné místo, kde ta analýza je.

Jeho zpráva ale obsahuje tvrzení, které **neplatí**: *„glob 13.0.6 → 14.0.4,
čímž padá i minimatch (bere si 11.0.5)"*. Padl jen ten `minimatch`, který
si glob drží pod sebou — `node_modules/glob/node_modules/minimatch` je
opravdu 11.0.5. Kořenový `node_modules/minimatch` zůstal na **10.2.6**
(měřeno nad `app/package-lock.json` z `main`), protože si ho žádá šest
dalších balíčků s rozsahem `^10.2.x` a glob do nich nesahá. A přesně na ten
kořenový `minimatch` hlášení #40 ukazuje, takže jako jediné z třinácti
**zůstalo po `60bf57a` otevřené** (`gh api …/dependabot/alerts` 7. 11. 2026:
jediné `open`). Odtud ten zbytek.

Je to poučení o tvaru, ne o globu: *„zvednutím A spadne i B"* je tvrzení
o jednom uzlu stromu, ne o celém stromu. Ověřit se dá jedině tak, že se po
instalaci vypíšou **všechny** instance B, ne jen ta, co visí pod A.

**A hned se to zopakovalo.** Squash commit `35a348a`, kterým se tahle
větev slila, nese zprávu z doby *před* sloučením — tvrdí *„glob 13.0.6 →
14.0.2, minimatch 10.2.6 → 11.0.1 přes `overrides`"*, zatímco jeho diff
sahá na `glob` nulakrát: v `app/package.json` přibyl **jediný řádek**,
`minimatch@^10`. `gh pr merge --squash` si zprávu bere z jediného commitu
větve, ne z přepsaného titulku ani popisu PR, a nikdo to nepřečetl.
Historie `main` tedy obsahuje tu samou vadu, kvůli které tenhle oddíl
vznikl. Přepisovat ji za to nestojí; platí, co je v diffu a tady.

### U node-forge nebyla překážka nikde

`@expo/cli` i `@expo/code-signing-certificates` si žádají
`node-forge ^1.3.3` a ten rozsah **1.4.3 pouští**. Nebylo tedy co
overridovat ani co obcházet: `npm update node-forge --package-lock-only`
změnil v lockfilu tři řádky a nic jiného se nepohnulo. (`main` ho přesto
přepsal natvrdo na `^1.4.3`; přepis to drží i proti budoucímu `npm update`,
které by jinak mohlo sjet zpět. Výsledná verze je v obou případech 1.4.3.)

Tím se potvrdilo, co #27 jen naznačilo: u `node-forge` nikdy nešlo
o nedosažitelnou záplatu, ale o to, že **žádná neexistovala**. Jakmile
vyšla, stačilo zvednout verzi.

### Dependabot ukazuje prah 1.4.1, ale ta verze je taky zranitelná

Prah u všech jedenácti hlášení je `1.4.1`. Zvedlo se přesto na **1.4.3**
a je to rozdíl, který by z `first_patched_version` nikdo nepoznal.
Changelog `digitalbazaar/forge` (čteno 7. 11. 2026 přes
`gh api repos/digitalbazaar/forge/contents/CHANGELOG.md`):

- **1.4.1** (27. 10. 2026) opravila všech jedenáct hlášení z #28–#38.
- **1.4.2** (27. 10. 2026) existuje proto, že oprava ReDoS v `pem.decode`
  (GHSA-7wch-p9px-956x, naše #35) rozbila `Buffer` na vstupu. Prah 1.4.1
  je tedy u #35 verze, kterou museli hned opravit.
- **1.4.3** (3. 11. 2026) opravuje **dalších pět** hlášení, jedno z nich
  high (GHSA-3cc4-3294-vgjf, obcházení `nameConstraints` při ověřování
  řetězce certifikátů). Dependabot je zatím nehlásí.

Zvednout na prah, který hlášení uvádí, by znamenalo skončit na verzi, na
kterou už visí šest známých hlášení. **Prah z advisory je dolní hranice,
ne doporučení.**

### Odmítnutí #6 přestalo platit 27. 10. 2026 a nikdo to nevěděl

`node-forge` #6 (CVE-2026-85393) byl 10. 10. 2026 odmítnutý jako
`tolerable_risk` s odůvodněním *„záplata neexistuje v žádné verzi"*. To
tehdy platilo. **1.4.1 to CVE opravila** — v changelogu stojí pod
`GHSA-2g46-22mc-6gwp` s týmž číslem CVE, protože GitHub má na jednu chybu
dva záznamy: vlastní advisory projektu a globální `GHSA-86w9-cpqp-85rv`,
u kterého `first_patched_version` zůstalo `null` (ověřeno 7. 11. 2026 přes
`api.github.com/advisories/GHSA-86w9-cpqp-85rv`). Kdo se díval jen na prah
v hlášení, viděl „záplata neexistuje" i deset dní poté, co vyšla.

Takže: **důvod odmítnutí padl 27. 10. 2026 a deset dní o tom nikdo
nevěděl.** Hlídka to zachytit nemohla — `node-forge` v ní nikdy nebyl.
Hlídá tři odmítnutá hlášení ze čtyř (#25, #2, #26; #6 ne).

To je horší vada než obě z 6. 11. 2026: ty se daly najít tím, že se hlídka
pustí. **Chybějící hlídač nevypíše nic**, takže se nedá najít vůbec.
Opravit by se to dalo jedině porovnáním se živým seznamem odmítnutých
hlášení. To se nepřidalo, protože `GITHUB_TOKEN` v Actions na
`dependabot/alerts` nejspíš nedosáhne — **tohle poslední tvrzení ověřené
není**, je to důvod, proč se to neudělalo, ne doložený fakt. Po zvednutí na
1.4.3 se #6 zavře samo (1.4.3 je mimo rozsah `<= 1.4.0`), takže hlídač na
něj už nemá co hlídat; vada ale zůstává a příští odmítnutí na ni šlápne
znovu.

### glob a minimatch: zranitelná větev se opravdu volá

Tady se odhad, který by šel čekat podle #27, **nepotvrdil**. U obojího se
zranitelný kód v projektu skutečně provádí:

| Hlášení | Podmínka z advisory | Kde se splňuje |
|---|---|---|
| #39 `glob` — přerušená procházka čte dál | někdo předá `signal` a přeruší | `@expo/cli/build/src/utils/glob.js`: `anyMatchAsync` si vyrobí `AbortController` a na prvním nálezu zavolá `controller.abort()` |
| #40 `minimatch` — zesílení `globParts` | `optimizationLevel >= 2` | `glob/dist/commonjs/glob.js:154` a `ignore.js:37` posílají `optimizationLevel: 2` **samy**, tedy při každém volání globu |

Ani v jednom případě ale **není čím útočit**: vzor i strom, nad kterým se
hledá, jsou vlastní projekt. `@expo/cli` tím hledá `.ts` soubor
(`TypeScriptProjectPrerequisite.js`), `@expo/fingerprint` staví vzory
z `.gitignore` (`build/utils/Path.js:29,35,70`), `expo-updates` jimi hledá
`**/.gitignore` (`utils/src/vcs.ts:95` — a `signal` tam nepředává). Všichni
volající importují `fs` nebo `fs/promises`, takže v telefonu běžet nemohou.
Oba vektory jsou navíc **jen dostupnost**: #39
`CVSS:4.0/AV:N/AC:L/AT:P/…/VC:N/VI:N/VA:L`, #40 totéž s `AT:N`.

**Zvedlo se to přesto**, protože to nic nestálo — a to je rozdíl proti #27,
kde oprava podle tehdejšího čtení rozbíjela `require`. (**Opraveno 9. 11.
2026:** rozbíjí ho jen pod Node, ne v appce. A override na
`decode-uri-component` byl v `main` už od rána téhož dne — `60bf57a`, 7. 11.
v 02:47, zatímco tahle větev se slila v 17:26. Viz *Override
`decode-uri-component` drží*.) Zjištění ale patří sem: kdyby se ten override
někdy vracel zpátky, důvod nesmí být „ta větev se nevolá", protože se volá.
Je to „není čím útočit", a to je slabší tvrzení.

### Čím se ověřilo, že ten override nic nerozbil

`glob` 13→14 a `minimatch` 10→11 jsou majory. Changelog globu 14 jmenuje
přejmenované veřejné API (`isRegExp` → `isMatcher`), zrušenou volbu `debug`
a `walk()`, které vrací pole místo množiny; minimatch 11 mění porovnávání
*„closer to Bash in some edge cases"*. Že to Expo nepoužívá je čtení kódu,
takže se změřilo tohle (7. 11. 2026, npm 11.13.0, Node 24.17.0; řádky
*po sloučení* jsou přeměřené nad výsledným stromem, tedy nad
`glob 14.0.4` + `minimatch 11.0.1`):

| Co | Výsledek |
|---|---|
| `npm ci` po sloučení | kód 0; na disku `glob 14.0.4`, `minimatch 11.0.1`, `node-forge 1.4.3` |
| `npx tsc --noEmit` po sloučení | kód 0 |
| `npm run testy` po sloučení | kód 0, všechny sady prošly |
| **otisk appky** `npx expo-updates fingerprint:generate --platform android`, po sloučení | `afbd9b0c815edd9e…`, 134 zdrojů — **týž otisk jako `main` bez přepisu**, měřeno v obou stromech vedle sebe |
| rozlišení pod npm 10.9.10 (`npm ci --dry-run`, `install --package-lock-only`) | změřeno **před** sloučením, na klíčích `glob@^13` a `minimatch@^10`: `glob 14.0.2`, `minimatch 11.0.1`, `node-forge 1.4.3`; lockfile shodný až na příznaky `dev` a `libc`. Z nich zbyl jen `minimatch@^10`, tedy ten testovaný; `glob` má po sloučení obyčejný klíč, který se mezi npm 10 a 11 lišit nemá. **Po sloučení se to pod npm 10 nepřeměřilo** — doloží to až `npm ci` v CI. |

**Otisk je ta podstatná řádka.** `minimatch` rozhoduje, které cesty
`@expo/fingerprint` ignoruje, a otisk určuje `runtimeVersion`. Jiný
`runtimeVersion` znamená, že se aktualizace starému APK **nedoručí a nic
přitom neselže**. `tsc` ani testy by to nezachytily — proto se otisk změřil
zvlášť, před a po, se stejným výsledkem.

Rozlišení pod npm 10 se zkoušelo proto, že CI jede na Node 22 s npm 10,
kdežto stroj na npm 11, a klíče `balíček@rozsah` v `overrides` jsou přesně
to místo, kde by se verze npm mohly rozejít. Nerozešly se.

### Lint appky je rozbitý a CI to nevidí

`npm run lint` padá: `TypeError: Cannot read properties of undefined
(reading 'Intrinsic')` v `ts-api-utils/lib/index.cjs:787`, při načítání
`@typescript-eslint/typescript-estree`. **Není to tahle změna.** Diff se
dotkl šesti balíčků (`node-forge`, `glob`, `minimatch`, `path-scurry`,
`@isaacs/nonrecursive-glob-match` a `lru-cache` pod `path-scurry`) a verze
celé lintovací vrstvy jsou shodné s `origin/main` (`ts-api-utils` 2.5.0,
`typescript` 6.0.3 i 7.0.2, `typescript-estree` 8.72.0, `eslint` 10.13.0);
a `node -e "require('ts-api-utils')"` spadne stejně, bez globu v obraze.
Na `origin/main` se lint nepouštěl, takže „padá i tam" je **odvozené**
z těch dvou pozorování, ne změřené.

**CI to nezachytí**, protože úloha `appka` v `build-deploy.yml` pouští
`npm ci`, `npx tsc --noEmit` a `npm run testy` — lint ne. Příčinou je
nejspíš `eslint` 9→10 z PR #518, který se tím nikde neověřil. Je to
samostatná věc.

### Hlídka měla ještě třetí tichou vadu

Oprava prahu z 6. 11. 2026 nechala v textu zprávy původní číslo: *„už
pouští `decode-uri-component` od 0.5 výš"*, tedy přesně tu hodnotu, která
byla špatně. Prah se opravil, zpráva lhala dál — a člověk čte zprávu, ne
`ZAPLATY`. Teď se číslo ve zprávě odvozuje z prahu.

Zkouška na to má případ a **první podoba toho případu sabotáž přežila**:
tvrdila, že ve zprávě stojí „0.5.1", ale zpráva echuje i rozsah, který jí
přišel na vstup — a ten `^0.5.1` byl. Kontrola tedy měřila vstup, ne
výsledek, což je ta samá past, kterou hlídka hlídá u sebe. Opravený případ
posílá `^0.6.0`, takže „0.5.1" může přijít jen z prahu: s pevně zapsaným
„0.5" zkouška spadne (ověřeno sabotáží 7. 11. 2026, kód 1), bez něj projde.

## Override `decode-uri-component` drží, a co z té překážky platí (9. 11. 2026)

Oddíl *Nové hlášení na decode-uri-component* tvrdil, že oprava nejde:
0.5.1 je ESM-only, `query-string@7.1.3` ji volá přes `require`, override
by rozbil parsování deep linků. **Nasadilo se to 7. 11. 2026** v commitu
`60bf57a` (`"decode-uri-component": "^0.5.1"` v `app/package.json`) a od
té doby jede — hlášení #2 i #27 jsou `fixed`, otevřených je **nula**
(`gh api …/dependabot/alerts`, 9. 11. 2026).

Ta věta byla ale napůl pravdivá, a rozdělit to má smysl, protože mechanismus
platí dál:

| Co | Měřeno 9. 11. 2026 nad `app/` z `main` | Výsledek |
|---|---|---|
| Pod Node: volá to query-string vůbec? | `node -e "require('query-string').parse('?a=1&b=%C4%8D')"` | **`TypeError: decodeComponent is not a function`** v `query-string/index.js:233` |
| V appce: postaví se bundle? | `npx expo export --platform android` | **kód 0**, `entry-…​.hbc` 4,4 MB |

Takže: **pod Node se to opravdu rozbije** — a není to ani výjimka z
`require`, CJS si vytáhne jmenný prostor modulu a `decodeComponent` pak
není funkce. **V appce se to nerozbije**, protože bundluje Metro, které
`exports` přečte a ESM přeloží. Override tedy drží přesně tam, kde na něm
záleží.

A to „z teoretického DoS by se stal skutečný pád" bylo mimo dvakrát: i kdyby
Metro `require` neuhlídalo, `queryString.parse` **nemá v živé cestě
volajícího** (trasováno 6. 11. 2026, viz *Zranitelná funkce nemá v appce
živé volání*). Není co rozbít.

**Poučení je o tvaru tvrzení, ne o tom balíčku.** „Override to rozbije" bylo
změřené v Node a vysloveno o appce. Mezi tím stojí jiný resolver a jiný
překlad — a to je rozdíl, který se nedá odvodit, jen zkusit. `expo export`
na to stačí a trvá minutu.

## Override `domutils` platí jen pod `css-select` (23. 12. 2026)

Šest hlášení na `domutils` do 4.0.2 (#62 až #67, dvě high), záplata je až ve
4.1.0. Cesta: `react-native-qrcode-svg` → `react-native-svg/css` →
`css-select ^5` → `domutils ^3`. Dependabot to sám nespraví, řada 3 záplatu
nemá a i nejnovější `react-native-svg` (15.16.2) si žádá `css-select ^5.1.0`.

Balíček **je v bundlu pro telefon**, zranitelné funkce se ale nevolají:
`react-native-svg` dává `css-select` vlastní adaptér včetně `removeSubsets`
a `getFeed` nevolá nikdo. Šlo tedy o úklid, ne o díru zneužitelnou v appce.

**Past:** `domutils` 4 nevyváží `isTag`, takže **výchozí** adaptér
`css-select` 5 s ním padá (`adapter.isTag is not a function`). Dnes ho nikdo
nepoužívá. Kdyby `css-select` 5 přitáhl další balíček, je tohle první místo,
kam se podívat. Zápis vnořený ještě pod `react-native-svg` nejde: npm 10
v CI s ním odmítne `npm ci`.

**Kdy pryč:** až si `react-native-svg` vezme `css-select` 7, který chce
`domutils ^4` sám.

## Hlídka měla čtvrtou vadu, a tahle radila zavřít živé hlášení (9. 11. 2026)

Hlídka nad dnešním `main` vypsala:

> `zod` je už na 4.6.7, tedy zaplátovaný. Hlášení se dá zavřít jako vyřešené.

A je to špatně. V lockfilu jsou **dvě kopie**:

| Cesta | Verze | |
|---|---|---|
| `node_modules/zod` | 4.6.7 | hoistnutá, pro devDependency (`eslint-plugin-react-hooks`, `zod-validation-error`) |
| `node_modules/expo/node_modules/zod` | 3.25.76 | **ta, na které visí #25** (`@expo/cli` chce `^3.25.76`) |

`zapis()` bere **nejkratší cestu** — „`node_modules/zod` před
`node_modules/a/node_modules/zod`" — a to je u rozsahu správná otázka, ale
u verze špatná: nejkratší cesta je ta hoistnutá, ne nutně ta zranitelná.
Hlídka tedy radila zavřít hlášení o verzi, která je nainstalovaná. Že #25
je v GitHubu pořád otevřené, jí přitom dávalo za lži — jen se nikdo
nekoukal.

Je to ta samá vada, na kterou upozorňuje oddíl o globu: tvrzení o jednom
uzlu stromu není tvrzení o stromu. A je to **čtvrtá** tichá vada té hlídky
za tři dny, všechny stejného druhu — kontrola měřila něco jiného, než co
hlásila.

Opraveno: `kopie()` vypíše všechny instalované kopie od nejnižší verze a
`zaplatovany()` rozhoduje podle té nejnižší. Zkouška na to má případ se
skutečným stavem obou kopií `zod`; se starým čtením z nejkratší cesty
spadne (sabotáž 9. 11. 2026, kód 1) a hlídka by u toho vypsala
*„`zod` je zaplátovaný ve **všech** kopiích (… 3.25.76, … 4.6.7)"* — tedy
svou vlastní zprávou jmenovala zranitelnou verzi a nazvala ji zaplátovanou.

**Druhá změna je o šumu.** Prahy pro `decode-uri-component` zůstávají, aby
hlídaly regrese z 6. a 7. 11., ale rada „hlášení se dá zavřít" by u nich
byla o zavřeném hlášení. Takový řádek měsíc po měsíci je přesně to, po čem
se hlídky přestanou čítat, takže je `ZAVRENE` drží potichu. Nad dnešním
`main` hlídka vypisuje **Klid** a je to poprvé správně.

## Ověření po nasazení se přeskakovalo, když Deploy spadl (10. 11. 2026)

Nasazení commitu `fed3857` (sloučení #535) skončilo červeně: háček
odpověděl `curl: (22) The requested URL returned error: 520` po 43
sekundách (`00:02:08` → `00:02:51`, běh 42724675155). **Produkce ten commit
přitom dostala** — `/verze` obou služeb vrátilo `fed3857…` (čteno 10. 11.
2026). Háček práci dokončil a ztratila se až odpověď.

Krok `Ověřit, co doopravdy běží` se u toho **přeskočil**, protože měl jen
`if: ${{ steps.kontrola.outputs.nasadit == 'ano' }}` a GitHub kroky po
selhání předchozího kroku implicitně přeskakuje. Ten krok existuje právě
proto, že `Healthy` a HTTP 200 samy nic nedokazují — a vypnul se přesně
v tom případě, pro který je napsaný. V CI pak nejde rozeznat dvě různé
věci:

| Co se stalo | Jak to vypadá |
|---|---|
| háček nenasadil | `Deploy` failure, ověření skipped |
| háček nasadil a odpověď se ztratila v proxy | `Deploy` failure, ověření skipped |

Opraveno na `if: ${{ !cancelled() && steps.kontrola.outputs.nasadit == 'ano' }}`.
Úloha zůstává červená i dál — ztracená odpověď je skutečný problém a nemá
zmizet —, mění se jen to, že je u ní vidět, co na produkci běží.
`!cancelled()` a ne `always()`: po zrušení běhu nemá smysl pět minut čekat
na `/verze` a držet tím zrušení.

### Čím se to dokázalo

Přečtením výrazu ne — tak běžela sabotáž (10. 11. 2026, běh 42827771546,
dočasný `.github/workflows/zkouska-vzdy.yml` na větvi
`nasazeni-overit-vzdy`): krok, který selže jako ztracená odpověď, a za ním
**obě** podmínky vedle sebe, stará i nová.

| Krok | Výsledek |
|---|---|
| `Deploy, kteremu se ztratila odpoved` | failure |
| `STARA PODMINKA ma se preskocit` | **skipped** |
| `NOVA PODMINKA ma probehnout` | **failure**, tedy proběhl |

A proběhl doopravdy, ne naprázdno: vypsal `cekano: ffb1d9ee…` proti
`API: 9214048…` a `web: 9214048…`, tedy skutečnou verzi z produkce, a
skončil chybou *„bezi na jine verzi"*. To je správný verdikt — na produkci
byl jiný commit než na té větvi.

Zkouška je ve stejném PR smazaná a v `main` není. Ověřil se tím **výraz
a tělo kroku**, ne celá úloha `nasazeni`: ta POSTuje na produkční háček
a zkoušet ji naostro by znamenalo nasadit. Smyčka byla ve zkoušce zkrácená
na jedno kolo místo dvaceti; na podmínku to vliv nemá.

### Kdy tu podmínku zrušit

Platí u ní to samé kritérium jako u kontroly barev: cenu má, jen když se
někdy projeví. Projeví se tím, že u červeného nasazení bude v logu stát,
co na produkci běží. Když v historii za rok nebude ani jedno červené
nasazení, nehlídá nic — rušit ji ale nebude důvod, protože nic nestojí: je
to jedna podmínka ve stávajícím kroku, ne nový job ani další minuta
Actions.

## Ochrana potřebuje pojmenovanou cestu skrz (9. 11. 2026)

**Každá ochrana, která něco zamyká, musí mít výslovnou cestu skrz sebe — a ta
cesta se musí sama zúžit.** Bez ní se systém dá zamknout zvenčí a zpátky vede
jen tajemství na serveru nebo ruční SQL. S cestou, která se nezúží, není
ochrana ochranou.

Vzniklo to ve čtyřech místech, ve třech různých podobách, každé zvlášť a z jiné
pohnutky. Teprve pohromadě je vidět, že je to jeden vzor:

| Ochrana | Cesta skrz | Čím se zužuje |
|---|---|---|
| Oprávnění v ročníku uděluje jen jeho správce | Udělení **prvního** správce projde na importní token | Jen dokud v té sérii žádný správce není. První správce cestu zamkne za sebou — `Features/Sprava/Udeleni.cs`, oddíl *Čím pokračovat ve fázi 5* |
| Role na celý web uděluje jen správce webu | Prvního pustí tentýž importní token | Totéž podmínkou. Filip udělen 22. 9. 2026, od té doby je ta cesta mrtvá — oddíl *Obecné články a rozsah „celý web“* |
| Nasazení neodešle commit, který je předkem běžícího | Ruční spuštění s volbou `obnova` přiloží `X-Deploy-Obnova: ano` | Jen ruční spuštění; z `main` se tam nedá dostat — `.github/workflows/build-deploy.yml` |
| Import odmítne dávku, co by přepsala provozní výsledky | Režim `oprava` to udělá vědomě | Jen s otiskem z náhledu, takže musí předcházet `nahled`, který ukázal, co se přepíše — oddíl *Zastaralý soubor ročníku* |

**Proč se to zapisuje teprve teď.** Pravidlo „sdílet až po třetí kopii“ platí
i na vzory, ne jen na kód. Dvě místa hranici nedají, čtyři ano — a všechna
čtyři se liší právě tím, čím se zužují: podmínkou v databázi, ruční obsluhou,
nebo předchozím krokem. Zúžení je tedy to, co abstrahovat nejde, a proto
tohle zůstává pravidlem a nestane se z toho knihovna.

**Co z toho plyne pro pátou ochranu.** Až vznikne, patří k ní v plánu tři věty:
co zamyká, kudy vede cesta skrz, a co tu cestu zavře. Když třetí věta nejde
napsat, je ta ochrana buď zbytečná, nebo past — a past se pozná až ve chvíli,
kdy je pozdě, protože do té doby se tváří jako bezpečí.

**Co do vzoru nepatří, i když to tak vypadá.** `puvodniSlug` u importu není
výjimka z ochrany, ale vstup, který ochraně dodá chybějící informaci:
idempotence podle slugu by při přejmenování regaty selhala, a `puvodniSlug` jí
řekne, pod kterou adresou ta regata už leží. Ochrana zůstává v platnosti pro
všechny a nic se nezužuje. Stejně tak `X-Deploy-Sha` a `X-Deploy-Poradi`
nejsou cesty skrz zámek na serveru — jsou to data, bez kterých by zámek
nemohl rozhodnout. Rozdíl je v tom, jestli ochranu obcházíš, nebo ji
zpravuješ.

## Den rozhodčího dostal čtyři zámky a vypsání obrazovku (22. 11. 2026)

Filip prošel 21. 11. osm otázek, které měly jít Milošovi, a pět z nich
zodpověděl sám — buď proto, že to aplikace už umí, nebo proto, že je to
jeho rozhodnutí. Z odpovědí vzniklo tohle; Milošovi zbyly tři otázky.

**Zámek startovní listiny visel na špatném hřebíku.** Rozprava je
vyhlášený okamžik (*„řeknu to, je to podle situace v klubovně"*), ale
listina zaklapla až zapsaným časem startu. Mezi klubovnou a zápisem času
— klidně dvacet minut — směl pořadatel do listiny dál sahat, přestože po
rozpravě ji podle R38 a R39 mění jen rozhodčí. Nově platí **to dřívější
z obou**: otevřené okno závodního dne, nebo zapsaný čas. Vyhlášení není
nový úkon, který by šel zapomenout — je to totéž tlačítko, bez kterého se
nerozjede trasování.

**Protestní lhůta drží podpis** (*„dvě hodiny jsou v poho, klidně"*). Do
té doby se jen psala u rozjížďky a vedle stálo, že podepsat jde i tak.
Hláška nese zbývající minuty a konec v čase Orlíku, web tlačítko během
lhůty nenabízí, server to odmítne i tak. Rozjížďka, ze které nikdo
nedokončil, nečeká — není od čeho měřit. Co se tím nemění: aplikace pořád
neví, jestli nějaký protest visí; hlídá uplynutí lhůty na podání, ne
čistotu pořadí. Rozhodčí tím nedostane jistotu, dostane čas.

**Uzavření regaty má automat** (*„úkon, který na konci dne uděláme; pokud
na to zapomeneme, udělej ho za dva dny sám"*). Úkon existoval jako posun
Vypsaný → Odjetý; přibyla úloha na pozadí, pátá v řadě po vodočtu,
přejatých, kontaktech a upozorněních. **Zavírá, nepodepisuje** —
podmínku „protesty jsou vyřízené" aplikace ověřit neumí. A regatu, ve
které se nic nejelo, nechá stát: „odjetý" znamená, že se jelo, a robot by
jinak u závodu, který se nekonal a nikdo ho nezrušil, tvrdil něco, co se
nestalo. Lhůta se měří od konce posledního závodního dne, ne od data —
u 24hodinovky by se to rozešlo o celý den.

**Odjetá regata se mezi vypsané nevrací, dokud se z ní něco počítá do
poháru** (27. 11. 2026, bod 3 konzilia nad revizí webu, 3 : 2 proti výjimce
pro rozhodčího). Krok zpět by ji z průběžného pořadí vyndal i s body
a smí ho i pořadatel jediné regaty; co má z poháru ven, jde po
rozjížďkách. „Počítá se" je tatáž podmínka jako v dotazu na pořadí —
rozjížďka s výsledky, venku, neeliminovaná, nevyndaná, u zveřejněné
regaty — a test je drží u sebe. Prázdná odjetá regata se vrátit dá:
v pořadí stojí jen jako sloupec stejných bodů za neúčast, takže je to
oprava chybného „odjeto". **Automat s tím počítá**: po vrácení si lhůtu
měří znovu od vrácení (`VracenoMeziVypsaneV`), jinak by regatu do dne
zavřel zpátky a po lidském rozhodnutí by zbyl jen štítek „uzavřeno samo".
Ne „už nikdy sama" — vrácená a zapomenutá regata by zůstala vypsaná a do
poháru by se tiše nepočítala.

**Zápis dojezdů pořadatelem je přepínač u regaty**, výchozí ne. Spor dvou
zadání (Milošovo *„pouze rozhodčí"* proti Filipovu ze 16. 10. *„pořadatel,
dokud je zápis otevřený"*) se tím nezavírá rozhodnutím za někoho, ale
volbou u každé regaty. Jedna brána pro web i appku, takže se to nedá
obejít druhým klientem; správce, rozhodčí ani pomocník u vody na přepínači
nevisí.

**A vypsání dostalo obrazovku, která mu chyběla od začátku.** Dokument se
generoval z dat od 28. 10., jenže ta data neměl kudy nikdo vyplnit:
čtyři body z jedenácti proto zůstávaly prázdné a místo konání bylo v kódu
napevno „neuvedené". V Milošově seznamu sekcí přitom stojí *vypsání
závodu* **první** a byla to jediná z nich, kterou aplikace neměla. Nová
sekce u regaty vyplňuje místo konání, dráhu, hodinu posledního startu,
uzávěrku, startovné, čas vyzývacího znamení a délku procedury.

Dvě pravidla, která u ní stojí za zapamatování. **Prázdné pole maže** —
jinde ve správě znamená prázdno „neměnit", protože ty formuláře slouží
k něčemu jinému; tenhle je jediné místo, kde se vypsání vyplňuje, a bez
mazání by se překlep nedal vzít zpět. A **nenapovídá se předvyplněním**:
medián hodiny a poslední použitá dráha stojí v nápovědě pod polem, ne
v poli. Předvyplněná hodnota se uloží i tomu, kdo si jí nevšiml, a
dokument by pak tvrdil něco, co nikdo nenapsal.

Z původní čtveřice prázdných bodů zbývají dva — lhůta pro změny bodování
a odepření práva na odvolání —, a ty podle R21 pohár **nevyhlašuje**:
nejsou ve vzoru vypsání ani ve směrnici. Jestli to má dokument říct
slovy, je otevřená otázka na Filipa.

## Fronta k 20. 10. 2026

> **Překonané 18. 11. 2026.** Co z tohohle oddílu zbývá, stojí ve `FRONTA.md`
> spolu s frontami z oponentury rozhodčího a ze závěru konzilia — jedna fronta
> místo čtyř. Dva body odsud se mezitím zavřely: *úvodník jako příznak článku*
> je v kódu (`Clanek.cs:132`) a Zitadel byl hotový už 21. 10. Oddíl zůstává
> jako doklad, co a kdy bylo řečeno.

<b>Proč je tenhle oddíl v plánu, a ne v hlavě.</b> Filip, 19. 10. 2026:
*„dvakrát jsem říkal u té editace trati a jednou jsem posílal i obrázek,
jak to tam chci. To tu ve frontě nevidím a uděláno to není."* Fronta
sestavená z plánu přehlédla to, co řekl v rozhovoru — a cizí session,
která plán čte, o tom nemá odkud vědět. Jeho hlášení proto stojí
<b>první</b> a zapisují se sem, ne jen do odpovědi.

Stav se sem nepíše podle barvy nasazení: `main` i produkce byly
20. 10. 2026 na `7bff59f` (`/verze` obou služeb).

### Co řekl a není hotové

1. <b>Graf tlaku na stránce regaty.</b> Tlakový trend existuje jen jako
   widget na hlavní (`web/app/vitr.tsx`); na stránce regaty se slovo
   „tlak" nevyskytuje.
2. <b>Úvodník jako příznak článku.</b> Pole neexistuje nikde — ani
   v API, ani v mocku.

Ostatní z 19. a 20. 10. je hotové a nasazené: záložky mezi veřejnými
tratěmi, cesta z revize, cíle dlaždic v „co teď", karta dojezdu na
tabuli a zastavení časomíry. <b>Pozastavení rozjížďky je odložené
rozhodnutím</b> (viz *Konec rozjížďky je rozhodnutí*).

### Čeká na Filipa

1. ~~<b>Zitadel:</b> Native klient a povolené přesměrování.~~
   <b>Hotovo a vyzkoušeno 21. 10. 2026</b> — appka ukazuje jméno i e-mail
   přihlášeného. Podrobně v *Přihlášení v appce funguje*.
2. <b>Publikovat zbylé zastávky 2027 a plachetní směrnici.</b>
3. <b>Odpovědi rozhodčího</b> na protesty a penalizace.

Licenční klíč ImageSharpu je od 20. 10. 2026 vyřízený — v Actions
i v Dependabot secrets, ověřeno tím, že jeho PR poprvé prošly buildem.

### Velké, nezačaté

1. <b>Protesty a penalizace</b> — zbytek fáze 5. Stojí na chybějícím
   poli pro číslo pravidla a na rozhodčím.
2. <b>Outbox / offline fronta</b> — obecná v kódu není. Blokuje push
   „déšť do hodiny" i to, čím má appka překonat prohlížeč na telefonu.
   <b>Jednoúčelové fronty ale už dvě jsou</b> a jsou to vzory, ne
   náhrada: `cekajici-start.ts` drží úkon procedury a
   `tracker/nahravani.ts` dávku bodů. <b>Stavitel trati obecný outbox
   nepotřebuje</b> — potřebuje atomický zápis prvku, viz *Stavitel trati
   v appce*.
3. <b>Tracker a pushky</b> — jediné dvě věci z jeho seznamu, které se
   mimo nativní appku udělat nedají.

### Nedoměřené

1. <b>Zátěžový test na serveru</b>, tempo 40, před prvním ostrým
   závodem. Postup v `platform/docs/PROVOZ.md` takhle nepoběží — míří
   na `orlickypohar-web-1` v síti `edge`, kde web od 22. 9. 2026 není.
2. <b>Zápis z vody na vodě</b>, se skutečným telefonem. Zatím to
   neproběhlo nikde jinde než v prohlížeči proti mocku. <b>Zastavení
   časomíry je v tomhle stavu taky</b> — vyzkoušené proti mocku,
   ne v cíli.
3. <b>Sezení se skutečným pořadatelem.</b> Ze 37 scénářů
   (`docs/SCENARE-OVLADANI.md`) jsou skupiny E a F odjeté reprodukcí,
   zbytek ne; scénář A7 (minulá sezóna) neodjetý v mocku.
4. ~~<b>Testy správy přes HTTP.</b>~~ — <b>hotovo 22. 11. 2026</b>
   (`582265e7`): `TestoveTokeny` podepisují testovací tokeny a
   `PostgresFixture.KlientJako` z nich udělá klienta, takže správa jde
   zkoušet přes HTTP. Čtyři testy hlídají, že se tím podpis nezměkčil.

### Drobnosti

1. Odsazení tabule na demo ročnících.
2. ~~Kategorie lodi, když ji loď přece jen změní~~ — **hotovo
   22. 11. 2026** (`ea19dc98`), viz *Zbývá doladit*, bod 4.

### Co se nasadilo 20. 10. 2026

`39c369f` záložky mezi veřejnými tratěmi · `7ec667e` React v appce drží
SDK · `a3846d5` cesta z revize · `641b251` cíle dlaždic · `cc6b1d6`
karta dojezdu · `921256a` zastavení časomíry · `7bff59f` AWSSDK.S3
a React pinovaný i v patchi.

<b>Nastavení produkce:</b> u Jarního větru 2027 je od 20. 10. zapnutý
<b>procesní děj</b> (Filip: *„dej ty dojezdy u tabule"*), takže tabule
hlásí dojezdy, jak padají, a ne až po podpisu. Ostatní regaty ho zapnutý
nemají — bez něj se nepodepsaná čísla ven nevydávají vůbec (`venku`
v `ZavodEndpoints`), a to je ta nejčastější příčina, proč „se na tabuli
nic neděje".

## Fronta k 19. 10. 2026 (překonaná, viz výš)

<b>Proč je tenhle oddíl v plánu, a ne v hlavě.</b> Filip, 19. 10. 2026:
*„dvakrát jsem říkal u té editace trati a jednou jsem posílal i obrázek,
jak to tam chci. To tu ve frontě nevidím a uděláno to není."* Fronta
sestavená z plánu přehlédla to, co řekl v rozhovoru — a cizí session,
která plán čte, o tom nemá odkud vědět. Jeho hlášení proto stojí
<b>první</b> a zapisují se sem, ne jen do odpovědi.

Stav se sem nepíše podle barvy nasazení: `main` i produkce byly
19. 10. 2026 na `ebb37d8` (`/verze` obou služeb).

### Co řekl a není hotové

1. <b>Graf tlaku na stránce regaty.</b> Tlakový trend existuje jen jako
   widget na hlavní (`web/app/vitr.tsx`); na stránce regaty se slovo
   „tlak" nevyskytuje.
2. <b>Úvodník jako příznak článku.</b> Pole neexistuje nikde — ani
   v API, ani v mocku.

### Přihlášení v appce funguje (21. 10. 2026)

Od 20. 10. plán vedl přihlášení jako **napsané, ale nevyzkoušené** — a jako
hlavní věc, která blokuje všechno ostatní. **21. 10. 2026 vyzkoušeno na
iPhonu a funguje.** Appka ukazuje jméno i e-mail přihlášeného.

**Prokázala se i ta těžší půlka toku**, ne jen otevření prohlížeče: návrat
přes `orlickypohar://prihlaseni`, výměna kódu za token a načtení profilu.
Právě ta se láme nejčastěji, protože vyžaduje, aby poskytovatel měl
návratovou adresu povolenou a klient byl typu Native s PKCE.

**Zkoušelo se v nativním buildu**, ne v Expo Go — ten to podle
`app/src/lib/identita.ts` ani umět nemůže, protože `makeRedirectUri` tam
vrací `exp://<adresa-v-síti>:8081`, která se mění s Wi-Fi.

**Past u lokálních buildů:** `EXPO_PUBLIC_IDENTITA_AUTHORITY` a
`EXPO_PUBLIC_IDENTITA_CLIENT_ID` jsou v `app/eas.json` jen u profilů
`preview` a `production`. Build přes `expo run:ios` je tedy **nemá** a appka
se schová (`prihlasovaniJde` je nepravda). Při lokálním buildu je potřeba je
předat v prostředí — jinak to vypadá, že přihlášení chybí, a přitom chybí
jen adresa poskytovatele.

**Co zůstává neověřené:** obnova tokenu po vypršení. Appka si bere
`offline_access` právě proto, aby se posádka nepřihlašovala každou hodinu
znovu — na vodě to nejde. Jestli obnova nefunguje, selže to uprostřed
závodu, a pozná se to až tím, že se appka otevře po delší době.

**Co to odblokovává:** nahrávání trasy na server, tedy přejímací podmínky
3 a 4, které pilot dosud neměl jak splnit.

### Čeká na Filipa

1. ~~<b>Zitadel:</b> Native klient a povolené přesměrování.~~
   <b>Hotovo a vyzkoušeno 21. 10. 2026</b> — appka ukazuje jméno i e-mail
   přihlášeného. Podrobně v *Přihlášení v appce funguje*.
2. <b>Publikovat zbylé zastávky 2027 a plachetní směrnici.</b>
3. <b>Odpovědi rozhodčího</b> na protesty a penalizace.

### Velké, nezačaté

1. <b>Protesty a penalizace</b> — zbytek fáze 5. Stojí na chybějícím
   poli pro číslo pravidla a na rozhodčím.
2. <b>Outbox / offline fronta</b> — v kódu není nic (`grep` na
   outbox/offline nenajde ve `web/` ani v `app/` nic). Blokuje push
   „déšť do hodiny" i to, čím má appka překonat prohlížeč na telefonu.
3. <b>Tracker a pushky</b> — jediné dvě věci z jeho seznamu, které se
   mimo nativní appku udělat nedají.

### Nedoměřené

1. <b>Zátěžový test na serveru</b>, tempo 40, před prvním ostrým
   závodem. Postup v `platform/docs/PROVOZ.md` takhle nepoběží — míří
   na `orlickypohar-web-1` v síti `edge`, kde web od 22. 9. 2026 není.
2. <b>Zápis z vody na vodě</b>, se skutečným telefonem. Zatím to
   neproběhlo nikde jinde než v prohlížeči proti mocku.
3. <b>Sezení se skutečným pořadatelem.</b> Ze 37 scénářů
   (`docs/SCENARE-OVLADANI.md`) jsou skupiny E a F odjeté reprodukcí,
   zbytek ne; scénář A7 (minulá sezóna) neodjetý v mocku.
4. ~~<b>Testy správy přes HTTP.</b>~~ — <b>hotovo 22. 11. 2026</b>
   (`582265e7`): `TestoveTokeny` podepisují testovací tokeny a
   `PostgresFixture.KlientJako` z nich udělá klienta, takže správa jde
   zkoušet přes HTTP. Čtyři testy hlídají, že se tím podpis nezměkčil.

### Drobnosti

1. Odsazení tabule na demo ročnících.
2. ~~Kategorie lodi, když ji loď přece jen změní~~ — **hotovo
   22. 11. 2026** (`ea19dc98`), viz *Zbývá doladit*, bod 4.

---

## Co přišlo 28.–30. 10. 2026

Zapsáno 30. 10. 2026, aby plán nekončil u fronty k 20. 10. Doloženo kódem
v `main`, ne plánem; co čeká nebo nestojí, je u toho napsané.

### Appka u startu (29.–30. 10.)

Odpočet s fázemi podle **ZPJ 26**, ne po minutách (`app/src/lib/start.ts`,
`app/src/components/odpocet.tsx`). Posledních deset vteřin panel tepe, proužek
poslední minuty je nejčervenější, co na jantarové obstojí, a po doběhnutí panel
nezmizí — čeká na potvrzení. Start se **neklepe**: zastavuje se odložením nebo
odvoláním, a po odložení zůstane panel, ze kterého jde spustit znovu.

**Odpočet nečeká na server** (`app/src/lib/cekajici-start.ts`): drží se
a odešle, až je kam. Výjimka je **ohlášení rozjížďky** — číslo určuje server,
takže bez signálu to nejde, a je to vědomá díra v pyramidě autority.

**Dirigent** (`app/src/lib/dirigent.ts`, 30. 10.): appka u startu mluví
a troubí — hlas řekne i to, jakým tónem se bude troubit, klakson je nahrávka
skutečné houkačky, ne sinusovka, a zvuk se plánuje dopředu, aby padl na svou
vteřinu. **Klid na telefonu** od procedury do pěti minut po startu zapne vlastní
nativní modul (`app/modules/nerusit/`) — na Androidu z appky, **na iPhonu ne**.
Odpočet přežije hovor i pozadí; zvuk na pozadí je zapsaný jako nedořešený.

### Appka u cíle (29. 10.)

Karta *Cíl* na obrazovce regaty: klepání na lodě s časem z telefonu, průběžné
pořadí přes kategorie, oprava posledního klepnutí i jednotlivého místa,
*Ukončit rozjížďku* se zápisem DNF zbylým (`app/src/lib/cil.ts`). Rozepsaný
zápis leží v souboru, takže přežije konec appky.

**Trasování navrhuje, nerozhoduje** (nález R33): server počítá, kdy loď protla
čáru **ve směru do cíle** — bez směru by u Orlíku, kde cíl leží na startu,
hlásil dojezd celému poli při startu. Návrh má čárkovaný okraj a klepnutím se
zapíše; k zapsanému klepnutí obrazovka nabídne čas ze stopy, leží-li do minuty.
**Co ještě ne:** kódy kromě DNF (OCS, DSQ, odstoupila) se zapisují na webu.

### Web (28.–29. 10.)

Stránka regaty má tytéž dlaždice ve správě i veřejně, pruh tabů sekcí
a akordeon odešly, nadpis spojuje regatu a agendu („Jarní vítr — Výsledky")
a nese barvu vybraného úkonu; termín visí na konci lana. Rozcestník ukazuje
regaty jako **řádky, ne karty**, a jménem, ne adresou. Ghost řádky dojezdu mají
vlastní jméno pro jantarovou, aby se paleta nerozešla.

### Aktualizace appky (28.–30. 10.)

Appka řekne, že se sama aktualizovala (banner a sekce *Verze appky* v Účtu),
a aktualizace se publikují z CI do kanálu `preview` při každém nasazení, kde se
změnilo `app/`. **Dosedne jen na APK se shodným otiskem** a ten se za tři dny
posunul dvakrát: build 4 `c4d54801…`, build 5 `9dfabf3c…`, build 8
`afbd9b0c…`. Nativní dávka se proto přidávala **najednou**
(`APPKA-PORADI-PRACI.md`) a je nainstalovaná od 30. 10. Postup pro rozhodčího
vede `NAVOD-APPKA-AKTUALIZACE.md`.

### Co z tohohle oddílu ještě nestojí

1. **Rozhraní závodníka** — návrh vstřelený, bude se ladit. Posádka má vidět
   barvu stavu, pokyn komise, svou loď, spojení a jestli se vysílá poloha;
   **odpočet ne** (nález R34).
2. **Ohlášení rozjížďky bez signálu** — dočasné číslo, které server potvrdí.
3. **Zvuk na pozadí** a **Nerušit na iPhonu**.
4. **Kódy výsledků v appce** mimo DNF.
5. **Návrat do přístavu jen na oběd** (AP nad H) — zatím se s tím nepočítá.
