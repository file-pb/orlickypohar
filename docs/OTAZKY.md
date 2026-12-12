# Otázky k odpovězení (11. 12. 2026)

Soupis toho, co čeká na rozhodnutí — **po jedné otázce, na kterou se dá
odpovědět jednou větou**. U každé stojí, o čem to je v provozu, co se tím
odemkne, a kde to je, kdyby se na to chtělo kouknout.

Fronta práce je [FRONTA.md](FRONTA.md). Tenhle soubor je jenom ta její část,
která nejde postavit bez odpovědi.

**Jak se to tu udržuje.** Odpovězená otázka odsud **zmizí** a odpověď se
zapíše do závěru toho konzilia, odkud přišla — jinak by vznikly dva zdroje
pravdy. Co se mezitím postavilo, odsud zmizí taky.

**Večer 11. 12. se odpovědělo patnáct otázek z osmnácti.** Zbývají tři
a všechny tři mají stejný důvod: rozhoduje o nich oko, ne popis. Dokud
nepošlu obrázky, nedají se zodpovědět.

---

## Zbývají tři — obrázky poslané 12. 12.

### 1. Co má tabule ukazovat během startovní procedury?

**Oprava formulace z 11. 12. (Filip se právem ptal, jestli to není
regrese).** Nebyla: podoba `mapa` — souboje, dav u bóje, kolotoč a pás
pořadí na vodě — **stojí a je to ta odladěná věc z konzilia**
(`rezie-tabule.ts`, `b6affaa5`, `1b2360b4`). Mezera je jinde, než tu
původně stálo.

Režie vybírá podobu na jednom místě (`obrazovka.tsx:384`):

| Kdy | Co se ukáže |
|---|---|
| lodě hlásí polohu | **`mapa`** — souboj, bóje, kolotoč, pořadí na vodě |
| jede se, ale polohy nechodí, a něco už je odjeté | `pauza` — pořadí předchozí rozjížďky s větou o té běžící |
| jede se první rozjížďka a polohy nechodí | `listina` |
| **startovní procedura** | nic vlastního — drží se předchozí podoba, odpočet je panýlek v rohu |

Mezera je tedy **těch pět minut procedury** (`PROCEDURA_S = 300`,
`rozjizdky-tabule.ts:54`) — jediné okno dne, jehož délku tabule zná
dopředu a které se nenaplánovalo. Druhá, horší mezera není návrhová:
**v ročníku 2026 podoba `mapa` nenastala ani jednou**, protože se
neposílaly polohy (komentář u `bezici`). Tabule tak celý den visela na
`pauza`/`listina` — a to je nejspíš to, co je v paměti jako „stará"
podoba. Tracking je nasazený od 24. 10., z telefonu neověřený (skupina D).

Tři podoby k výběru jsem poslal obrazem 12. 12.: velké hodiny a kdo velí ·
startovní listina s pruhem odpočtu · mapa s pruhem. Dokud nevybereš,
procedura vlastní podobu nemá.
Zdroj: `konzilium/rezie-tabule/ZAVER.md`, oddíl S4.

### 2. Má tabule mezi koly ukázat, co se mění v celkovém pořadí?

Dnešní regata zamíchá pořadím seriálu a na tabuli to není. Otázka je,
jestli to lidi v klubovně chtějí vidět **během** dne, nebo je to rozptýlení
od toho, co se zrovna jede.

Taky ukážu obrazem, protože tady rozhoduje dojem, ne popis.

### 3. Pět věcí na webu, které posoudí jedině oko

Konzilium je našlo, ale v kódu se nepoznají: závoj pod textem na fotce
úvodu (má být aspoň 50 % černé), popisky na panelech počasí o 1–2 px
větší, poloha výřezu zvlášť pro každou fotku a dvě drobné vady.

Pošlu je jako jeden obrázek s očíslovanými místy; řekneš ano/ne u každého.
Zdroj: `konzilium/revize-webu/ZAVER.md:407`, `:421`, `:627`.

---

## Nejsou to otázky — někdo to musí vzít do ruky

Tohle nerozhoduješ, ale dokud se to neudělá, nikdo neví, jestli to, co je
postavené, funguje.

- **Zkouška stavitele trati, 23 bodů.** Tři týdny stavby nikdo nedržel
  v ruce. **Začíná instalací balíčku z interního testu Play** — po dnešním
  sloučení appkové dávky se posunul otisk, takže stará appka v telefonu už
  aktualizace po síti nedostane.
- **Sezení se skutečným pořadatelem.** Ze 37 scénářů nikdo neodjel ani
  jeden s pořadatelem, který není ty.
- **Tabule na skutečné televizi.** Celá je nasazená, ale viděl ji jen
  prohlížeč. Čtení ze čtyř metrů a barvy na cizí televizi posoudí jedině
  oko u obrazovky. Ultrawide 3440 × 820, kvůli kterému se celá přepisovala
  na `--tv`, změřený není.
- **Tracking z telefonu.** Nasazený 24. 10., z telefonu neověřený.

---

## Co se 11. 12. rozhodlo a odsud zmizelo

Odpovědi žijí v závěrech konzilií; tady je jen seznam, ať je vidět, co už
se neptá.

**Vstup kapitána** (`konzilium/vstup-kapitana/ZAVER.md`)

- „Ozvi se" ukáže toho, kdo s tím může hnout: u ročníku rozhodčího nebo
  správce, u regaty pořadatele nebo jeho pomocníka.
- U čekající přihlášky stojí **„obvykle do 3 dnů"**.
- Schválení přihlášky jde **pushem i mailem** — push znamená svázat
  telefon s účtem, což je vlastní krok ve frontě.
- **Fáze 4** (historie, převod lodí, přejmenování) se odkládá za výzvu.

**Rozhodčí** (`konzilium/rozhodci-2/ZAVER.md`)

- **Posun prvního vyzývacího znamení** jde pushem přihlášeným lodím.
- **Pokyn komise dostane rozsah** — rozjížďka, nebo celý den. Tím se
  odemkne vlajka Y a zákaz spinakrů.
- **Tabulka zpráv: posílá se všechno**, všeobecné odvolání a zkrácení
  dráhy pushem taky („ať to ví celé pole").
- **Zbytek protestů z R13 se postaví** — vytlačená loď, náprava 61.4(c),
  zproštění viny 43.1(a).
- **Vypsání závodu zůstává osnovou.**

**Web a návštěvník** (`konzilium/revize-webu/ZAVER.md`,
`konzilium/vstup-navstevnika/ZAVER.md`)

- **Vodoznak loga u převzaté novinky zůstane**, jak sis ho vyžádal.
- Z modelových změn se bere jen **záznam „kdo to udělal"**.
- **Web jde ven s ostrými daty** do lednové výzvy, zatím na
  `orlickypohar.klihovka.cz`; doména se dohodne s Milošem.
- **Ročník 2027 se zveřejní** i s nejistými termíny.
- **Zkušební data na produkci se smažou.**
- **Strop pošty zůstane a dávkuje se**: co se vejde, pak hodina a půl
  a další dávka.

**Posádka na regatu** (`konzilium/posadka-na-regatu/ZAVER.md`)

- **Pořadí stavby schváleno celé**, krok 5 zůstává odložený.
- **Mez sporu dvou telefonů je parametr regaty**, výchozí 200 m.

**Dřív toho dne**

- **Jméno poháru** se zatím nerozhoduje; domluvíš s Milošem sám. Krok 6
  (openGraph, nápis, věta pro cizího) tím stojí vědomě.
- **Doba doručení pushe se měřit nebude.** Podmínka je „dojde", ne „za jak
  dlouho".
- **Přeložený termín i mailem — ano**, kapitánům lodí, kterých se to týká.
- **iPhone se zatím nezprovozňuje**, možná po zimě.
- **Nic se nezveřejňuje navenek**; testuje se v Play.
- **Pilulky „mimo hru"** — plná šedá, schváleno obrazem.
- **R38** se rozšířil: pořadatel pomocníky spravuje oběma směry u své
  regaty, na přepínači z 21. 11.
- **Pruh stavu lodi** je od dneška pod hodinami a věta říká úkon.
- **Technické věci** (zrušený krok `Deploy`, chybějící log běhu) si držím
  sám; nehromadí se.
