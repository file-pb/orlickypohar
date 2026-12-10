# UX — kolo 1

Měřeno 10. 12. 2026 na 390 px jako `filip` (správce) a `milos` (pořadatel
jedné zastávky, Izolepa). Práva čtena ze serveru.

## Co je dobře

1. **Okno regaty už umí skoro všechno, co Kalendář dělá s jednou regatou.**
   `PataRegaty` (`stav-regaty.tsx:180–205`, `sVpred`) dává pod každou
   dlaždicí kroky vpřed i zpět, zveřejnění a skrytí; vypsání má dlaždici
   (`co-smim.ts:489–502`). Podmínka ZAVER 12. 11. je splněná, Kalendář se
   dá rozpustit bez ztráty cesty pořadatele zastávky.
2. **Řádky kalendáře nesou práva ze serveru.** `KalendarEndpoints.Pohled.Radek`
   (ř. 214–250) vrací u každé regaty `mozneStavy`, `smiUpravit`,
   `smiPublikovat`, `smiZalozit`. Sloučený tab nemusí práva opisovat:
   tlačítko ukáže, jen když ho server do řádku dal.
3. **Co teď už je fronta rozhodčího.** Jako `filip` nabízí „Opravit vrácené
   výsledky — Izolepa", „Zapsat dojezdy" a „Uznat výsledky — Zkušební
   regata", vše s odkazem rovnou do rozjížďky. To je přesně „co se vrátilo
   k revizi, co není venku", kvůli čemu má existovat Zápis výsledků.
4. **Regaty filtrují na své zastávky** (`regaty/page.tsx:58–59`,
   `jenSveZastavky`). `milos` vidí jeden řádek, Izolepu, s „čeká na tebe".
   To je odpověď na Filipovo doplnění: pořadatel jedné regaty pracuje
   s jednou regatou.

## Co je špatně

1. **Tři taby nad regatami ukazují tři různé seznamy.**
   - **Nález** — `milos`: Regaty 1 řádek, Kalendář 9 karet (8 cizích bez
     jediného tlačítka a bez „Otevřít regatu"), Zápis výsledků 9 karet,
     všechny klikací. Cizí rozjížďky se otevřou jen ke čtení
     (`/vysledky/jarni-vitr`: 0 tlačítek). Kalendář a Výsledky nefiltrují
     (`kalendar/page.tsx:129`, `vysledky/page.tsx:88`), Regaty ano.
   - **Proč to vadí** — tři odpovědi na „které regaty jsou moje"; osm karet
     bez úkonu se nečte jako „nemáš práva", ale jako porucha.
   - **Návrh** — sloučený tab *Regaty* filtruje jako dnes `jenSveZastavky`
     pro každou roli. Kalendář a Zápis výsledků zrušit, staré adresy
     přesměrovat (viz bod 3 a 4).

2. **Regaty tvrdí na řádku něco jiného, než na co server čeká.**
   - **Nález** — `regaty/page.tsx:161`: plánovaná regata má „čeká na
     vypsání závodu", bez adresáta. Server ale z plánované pouští jen do
     potvrzeného, a to rozhodčímu (`Kalendar.KdoSmi`, `Kalendar.cs:41–45`).
     Potvrzená regata, která čeká na vypsání pořadatelem, spadne do „zatím
     bez zapsaných výsledků" (ř. 162). Komentář nad funkcí (ř. 125) přitom
     slibuje „vždycky s adresátem".
   - **Proč to vadí** — s úkony Kalendáře se řádek stane místem, kde se
     rozhoduje, kdo klepne; pořadatel hledá tlačítko, které server nedá.
   - **Návrh** — větu průběhu počítat z `mozneStavy` řádku kalendáře:
     první krok vpřed a jeho role, „potvrdit termín · čeká na rozhodčího",
     „vypsat · čeká na tebe".

3. **Zápis výsledků je zdvojení Co teď a okna regaty a vystavuje opravu
   uzavřené regaty na ránu.**
   - **Nález** — `vysledky/page.tsx` je seznam všech 9 regat, 8 odjetých
     nebo zrušených. `filip` jedním klepnutím otevře uznanou Jarní vítr
     a pod ní „Stav regaty: odjeto" s kroky zpět a „Skrýt regatu". Fronta
     je v Co teď (dobře 3), rozjížďky regaty v dlaždici *Rozjížďky*.
   - **Proč to vadí** — Filipovo doplnění: běžná práce je aktuální regata,
     zásah do uzavřené výjimka, „ne takhle na ráně". Dnešní tab dělá
     z uzavřených regat 8 z 9 řádků hlavního seznamu.
   - **Návrh** — tab zrušit. `/sprava/{r}/vysledky` přesměrovat na *Co teď*
     (fronta), `/vysledky/{zavod}` zůstává jako cíl dlaždice *Rozjížďky*.
     Cesta k opravě uzavřené regaty: *Regaty* → sbalený oddíl „Odjeté"
     (`<details>` zavřený) → okno regaty → *Rozjížďky*. Možné, tři
     klepnutí, ne první, co člověk vidí. Žádná nová obrazovka.

4. **Prázdné a odmítací stavy posílají do Kalendáře, i tam, kde Kalendář
   nepomůže.**
   - **Nález** — `regaty/page.tsx:87` („Zakládají se v Kalendáři"),
     `vysledky/page.tsx:79–80` (odkaz na kalendář), `prihlasky/page.tsx:170`:
     pořadateli regaty, kterého server k přihláškám ročníku nepustí
     (`PrihlaskyRocnikuEndpoints.cs:62–65`), radí „Přihlášky své regaty
     najdeš v kalendáři". V kalendáři žádné přihlášky nejsou, jen odkaz
     „Otevřít regatu →" a teprve tam dlaždice *Přihlášky*.
   - **Proč to vadí** — po sloučení míří na přesměrování; třetí už dnes
     slibuje, co pod sebou nemá.
   - **Návrh** — každou hlášku přepsat na cíl, kde úkon leží: zakládání →
     „Nová regata" v *Regatách* (jen když `smiZalozit`, jinak „zakládá
     rozhodčí"), přihlášky na regatu → přímo okno té regaty, je-li jedna.

5. **Sloučený tab Regaty musí unést dva zdroje dat a jeden z nich smí
   spadnout.**
   - **Nález** — Regaty dnes čtou `nactiZastavky` (API výsledků, počty
     k revizi), Kalendář `nactiKalendar` (práva řádků, termíny, publikace
     ročníku). Oba endpointy pouštějí stejný okruh (rozhodčí nebo pořadatel
     aspoň jedné zastávky: `KalendarEndpoints.cs:258–263`,
     `VysledkyEndpoints.cs:1081–1090`), ale výsledky navíc pomocníka.
   - **Proč to vadí** — pád celé stránky na jednom zdroji vezme i půlku,
     na kterou člověk právo má.
   - **Návrh** — výpadek jedné části ukázat v řádku („stav výsledků se
     nepodařilo načíst"), ne celou stránkou `Vypadek`.

6. **Co Kalendář nese mimo regaty, nemá ve sloučení zatím místo.**
   - **Nález** — publikace celého ročníku (`kalendar/page.tsx:161–200`,
     jen `smiPublikovat`, tedy správce), komunitní akce (vlastní pod-tab
     „Pohár | Komunitní akce", ř. 136–145; akce nemají okno regaty, takže
     jejich kroky žijí jen na kartě, ř. 590–600) a odkaz na medailonek
     pořadatele („jediné místo, odkud se k pořadateli dá dojít", ř. 528).
   - **Proč to vadí** — pravidlo 3 zadání; úkony s regatou to nejsou,
     takže se při přesunu ztratí nejsnáz.
   - **Návrh** — pruh „Ročník je venku/skrytý" nahoru do *Regat* (jen
     správce), akce sbaleně pod regaty, medailonek na kartě jako dnes.

7. **Lodě: sloučení nesmí rozhodčímu ukázat kapitánství, které mu server
   vrátí 403.**
   - **Nález** — přihlášky ročníku: rozhodčí a pořadatel celého ročníku
     (`PrihlaskyRocnikuEndpoints.cs:62–65`); kapitáni a vazby: jen správce
     (`KapitanstviEndpoints.cs:81`). Pořadatel jedné regaty nesmí ani jedno;
     kapitána lodi bez kapitána mu dává jen `KapitanUStolu` v okně regaty.
   - **Proč to vadí** — `lode/page.tsx:114–122` při 403 zahodí celou
     stránku; ve sloučení by rozhodčí neviděl ani schvalování, které je jeho.
   - **Návrh** — *Lodě v poháru* staví na seznamu přihlášek ročníku; oddíl
     kapitánů se na kartě lodi objeví jen u správce. Tab vidí rozhodčí,
     pořadatel ročníku a správce; pořadatel jedné regaty ne (dnes ho nevidí
     taky, `co-smim.ts:300–311`).

Změřeno: pruh správce na 390 px = 195 px (8 tabů, 4 řady), regaty od 434 px.

**Vedlejší nález:** mock pouští `milos` na `/prihlasky` jako rozhodčího,
server by vrátil 403 — měření Lodí v mocku ukáže víc, než ten člověk dostane.

## Scénáře po sloučení (5 tabů: Co teď · Regaty · Lodě v poháru · Novinky · Oprávnění)

| Role | Pruh | Běžná práce | Výjimka |
|---|---|---|---|
| správce | 5 | Co teď → úkol; Regaty → nová regata, publikace ročníku | Regaty → Odjeté → okno → Rozjížďky |
| rozhodčí | 4 (bez Novinek) | Co teď → uznat; Regaty → potvrdit termín | totéž |
| pořadatel ročníku | 4 (bez Oprávnění) | Regaty → vypsat, odjeto | totéž |
| pořadatel jedné regaty | 3 (Co teď, Regaty, Novinky) | Regaty = 1 řádek → okno | — |
| editor | 1 (Novinky) | beze změny | — |

## Co bych potřeboval vědět

- **Filip:** stačí jako „schované" sbalený oddíl „Odjeté" v *Regatách*,
  nebo má oprava uzavřené regaty chtít ještě druhé klepnutí?
- **1-ergonomie:** kolik klepnutí stojí dnes a po sloučení „potvrdit
  termín" pro rozhodčího; já počítám 2 → 2 (tab, tlačítko na řádku).
- **4-jazyk:** jméno pro zrušený tab v přesměrování — hláška „Zápis
  výsledků je teď v Co teď" je potřeba, nebo stačí přesměrovat mlčky?
- **9-rizika:** „Skrýt regatu" a kroky zpět jsou v patě každé dlaždice
  okna i u uzavřené regaty. Patří do téhož sbalení jako oprava?

## Čeho se nedotýkám

Vzhled karty regaty a lodi s přidanými úkony (2-design), jména tabů
a h1 (4-jazyk), jachtařské názvosloví (5-jachting), pořadí a cena prací
(6-byznys), důvěra správce po sloučení (7-psycholog), rizika nevratných
úkonů nad rámec toho, kde leží (9-rizika).
