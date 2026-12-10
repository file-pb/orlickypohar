# 6-byznys — kolo 1

Kapacita do sezóny: 10. 12. 2026 → 15. 5. 2027 je 22 týdnů × ~5 h, tedy
**~110 h**, a dělí se s posádkami na regatu, revizí webu a dnem regaty.
Na navigaci ročníku z toho rozumně připadá **nejvýš 15–20 h**. Odhady hodin
níž jsou **dojem** (vývojář + agent, včetně testů a slovníku), ne měření.
Obrazovku jsem neměřil na 390 px; posuzuju cenu a pořadí, ne vzhled.

Změřený rozsah dotčeného kódu (`wc -l`, `web/app/sprava/[serie]/`):

| Kus | Řádky |
|---|---|
| `kalendar/page.tsx` + `akce.ts` | 659 + 177 |
| `regaty/page.tsx` | 166 |
| `prihlasky/page.tsx` + `akce.ts` | 513 + 78 |
| `lode/page.tsx` + `akce.ts` | 455 + 93 |
| `vysledky/page.tsx` (jen tab, ne okno regaty) | 117 |
| `lib/co-smim.ts` (taby ročníku ř. 195–360) | 646 celkem |
| odkazy na `/kalendar` napříč správou | 10 míst v 6 souborech |

## Co je dobře

1. **Většina práce už je hotová jinde, a proto je to levné.** Okno regaty
   nese vypsání (`vypsani/[zavod]/`, 179 ř.) i kroky stavu vpřed i zpět
   a zveřejnění regaty (`stav-regaty.tsx`, `sVpred`, tytéž `prepniStav`
   a `publikuj` z `lib/kalendar`). Kalendáři tak zbývá jen **založit
   regatu/akci, upravit termín a údaje, zveřejnit ročník**. Sloučení
   Kalendáře do Regat je přestěhování tří formulářů, ne přepis 659 řádků.
2. **Podmínka z 12. 11. (ZAVER, „Co čeká na Filipa", bod 1) je splněná.**
   Pořadatel jedné zastávky si vypíše regatu v jejím okně, takže důvod,
   proč Kalendář musel existovat pro něj, odpadl. To je ta změna od minula.
3. **Doplnění zadavatele (běžně jen aktuální regata) zlevňuje celé
   zadání.** Seznam regat ročníku přestává být pracovní plocha a stává se
   archivem. Archiv nepotřebuje tři taby.
4. **Práva jsou spočtená na jednom místě** (`polozkyRocniku`). Úbytek tabu
   je smazání jedné položky pole plus přesměrování, ne zásah do serveru.
5. **Zadavatel chce ubrat, ne přidat.** Každý z návrhů níž počet obrazovek
   snižuje; nic nového se stavět nemusí.

## Co je špatně

Seřazeno podle poměru užitek / cena.

### 1. Tab *Zápis výsledků* je dvojí kopie a má zmizet úplně
- **Nález** — `vysledky/page.tsx` (117 ř.) ukazuje „co není venku, co se
  vrátilo k revizi" přes **všechny** regaty ročníku. Totéž už vydává
  *Co teď*: `[serie]/page.tsx` ř. 41, 170, 245 (`kRevizi`), 308
  (`kPodpisu`) a odkazuje rovnou do rozjížděk konkrétní regaty. Popis
  rozhodčího v `co-smim.ts` u *Co teď* zní „co je zapsané a není venku".
- **Proč to vadí** — dvě místa s tímtéž seznamem, a navíc přesně to, co
  Filip nechce: výběr z celého ročníku, kde minulá uzavřená regata leží
  na ráně vedle aktuální. Je to nejlevnější úbytek v celé věci.
- **Návrh** — tab zahodit, `/sprava/{rocnik}/vysledky` přesměrovat na
  *Co teď*. Oprava uzavřené regaty zůstane přes *Regaty* → řádek regaty →
  okno → *Rozjížďky* (o krok dál, tedy schovaná, ale možná). Cena
  **~2 h**. Přednost **1**, kdykoliv, nezávisí na ničem.

### 2. *Kalendář* má splynout s *Regatami*, a to před zakládáním 2027
- **Nález** — dva taby nad týmž seznamem; `regaty/page.tsx` ř. 87 sám říká
  „Zakládají se v Kalendáři". Odkazy na Kalendář jsou v textech přihlášek,
  lodí, vypsání a pořadatele (10 míst).
- **Proč to vadí** — Kalendář se používá **jednou do roka naplno**: osm
  regat ročníku 2027 se bude zakládat v lednu až únoru. Když se to sloučí
  až po tom, zaplatíme zmatek přesně v jediném okně, kdy na něm záleží,
  a pak už rok skoro nic.
- **Návrh** — do *Regat* přestěhovat založení, úpravu termínu a údajů
  a zveřejnění ročníku; řádky regat bez úkonů stavu (ty jsou v okně
  regaty). `/kalendar` přesměrovat na `/regaty`, odkazy přepsat.
  Cena **~6–8 h**. Přednost **2**, hotovo **do konce ledna 2027**.

### 3. *Přihlášky ročníku* + *Lodě a kapitáni*: sloučit, ale jako poslední
- **Nález** — dva taby nad seznamem lodí ročníku, 968 ř. stránek. Práva se
  liší: Přihlášky rozhodčí a pořadatel ročníku, Lodě jen správce
  (`co-smim.ts`). Slovo „Přihlášky" je přitom i v okně regaty.
- **Proč to vadí** — skutečná bolest je **slovo**, ne počet tabů: správce
  je tu jeden, kapitány určuje párkrát za sezónu. Plné sloučení obnáší
  větvit obrazovku po rolích, a to je nejdražší a nejrizikovější kus celé
  práce (deaktivace lodi je nevratná a stojí vedle běžných úkonů).
- **Návrh** — jeden tab *Lodě v poháru*: nahoře dnešní obsah Přihlášek,
  pod ním dnešní obsah Lodí a kapitánů jen pro správce. Karty nepřekreslovat,
  jen složit pod sebe; `/lode` přesměrovat. Cena **~6–10 h**. Přednost **3**,
  hotovo **do konce února** (přihlášky do poháru chodí od ledna,
  `VSTUP-LODI.md` ř. 48 — „Miloš v lednu vyzve kapitány").
  Když se nestihne, **minimum je přejmenování** tabu „Přihlášky ročníku"
  na „Lodě v poháru" (~1 h) — slovo „Přihlášky" pak zůstane jen v okně
  regaty a zmatek, který Filip popsal, zmizí za hodinu.

### 4. Co nedělat vůbec
- **Žádné nové karty, schémata ani přestavba *Regat* do grafiky** v rámci
  téhle věci. Vzor karty rozjížďky je dobrý, ale *Regaty* se po doplnění
  zadavatele stávají archivem pro výjimky; investice do jejich vzhledu se
  nevrátí. Patří to do revize webu, pokud vůbec.
- **Žádná nová brána nebo potvrzení k opravě uzavřené regaty.** „Schované"
  znamená o krok dál, ne nový zámek. Úkon je výjimečný a dělá ho rozhodčí
  nebo správce, tedy jednotky lidí jednou za sezónu; stavět na to
  mechanismus je nejdražší možná odpověď na nejvzácnější případ.
- **Nepřesouvat Zápis výsledků do *Co teď* jako novou sekci** — *Co teď*
  to už umí (bod 1).

### Shrnutí ceny a pořadí

| Pořadí | Úkon | Cena (dojem) | Termín | Úbytek tabů |
|---|---|---|---|---|
| 1 | zrušit *Zápis výsledků* | ~2 h | prosinec | 8 → 7 |
| 2 | *Kalendář* do *Regat* | ~6–8 h | do 31. 1. | 7 → 6 |
| 3 | *Lodě v poháru* | ~6–10 h (minimum 1 h) | do 28. 2. | 6 → 5 |

Celkem **14–20 h** z ~110 h do sezóny, tedy tři až čtyři týdny Filipova
rozpočtu. Z osmi tabů pět: *Co teď · Regaty · Lodě v poháru · Novinky ·
Oprávnění*. Je to víc než moderátorův návrh (šest), protože doplnění
zadavatele bere Zápisu výsledků poslední důvod existovat.

## Co bych potřeboval vědět

- **3-ux:** vidí pořadatel celého ročníku v *Co teď* rozjížďky k revizi
  stejně jako rozhodčí? Jestli ne, zrušení *Zápisu výsledků* mu vezme
  cestu (`co-smim.ts`: tab Zápis výsledků má variantu Organizator).
- **9-rizika:** stačí u složeného tabu *Lodě v poháru* skrýt správcovskou
  část jinou rolí, nebo vidíš riziko, které vynutí plné přepracování?
  Na tom visí, jestli bod 3 stojí 6 h, nebo 15.
- **1-ergonomie:** kolik klepnutí přidá oprava uzavřené regaty přes
  *Regaty* → okno → *Rozjížďky* proti dnešku? Chci číslo, abych mohl tvrdit,
  že je to „schované, ale možné".
- **Filip:** kdy se zakládá ročník 2027 — leden, nebo dřív? Určuje to
  termín bodu 2.

## Čeho se nedotýkám

Jména tabů a h1 (4-jazyk; „Lodě v poháru" beru z moderátorova návrhu jako
pracovní jméno), vzhled sloučených obrazovek (2-design), počty klepnutí
(1-ergonomie), práva a nevratné úkony po přesunu (9-rizika), důvěra, že
nic nezmizelo (7-psycholog), a jachtařské názvosloví (5-jachting).
Provedení neřeším — jen jestli, v jakém pořadí a za kolik.
