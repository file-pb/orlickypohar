# bezpečnost a rizika — kolo 2

## Kde ustupuju
- **C, 5-jachting a 7-psycholog: regatu z pořadí nevyndávat.** Spočítal jsem
  to nad `data/2026-poradi-rozhodci.json`. Bral jsem 37 lodí, 7 zastávek
  a 2 škrty, tedy vzorec, který sedí na `sesitPrepocet` u 34 z 37 lodí;
  zbylé tři jsou známé chyby sešitu. Když vypadne jedna regata, změní se
  pořadí 15 až 24 lodím ze 37, podle toho, která regata to je (O pohár
  Vltavy 15, Izolepa a 24hodinovka 24). Celkové body se pohnou až o 12.
  Taková změna kvůli jednomu opravovanému číslu je hlučnější než to, co
  měla „nikdy potichu" chránit. Volím **počítat z naposled uznané podoby**,
  ale jen v podobě, kterou popisuju pod „Kde držím", bod C.
- **A, návrh: samostatný úkon „uzavřít rozjížďku" vypustit.** Ergonomie má
  pravdu, že přidává úkon tam, kde ho zadání zakazuje. Zámek ale potřeba je,
  viz A níž.

## Kde držím

### A. Zámek mezi dojetím a uznáním: varianta „konec dne a uznání zamkne, co zbylo"
- **Odpověď na otázku moderátora: ne.** Revize sady a `FOR UPDATE` proti
  telefonu, který se ozve pozdě, nestačí. Důvod není v `outbox.ts`, protože
  zápis z cílovky jím nejde. Je v cílovce samotné: když server vrátí 409
  „revize nesedí", cílovka vezme revizi ze serveru a **pošle znovu svou
  sadu** (`cil.tsx:313-321`, až 3 konflikty po sobě). Pokud se pošle
  úspěšně, počítadlo se vynuluje (`:300`). Server přitom sadu přijme,
  protože revize teď sedí (`ZapisSprava.cs:293`).
- **Scénář:** pomocník má cílovku otevřenou a je bez signálu, takže cílovka
  zkouší odeslat každých 8 s (`cil.tsx:78`, `:330`). Rozhodčí mezitím
  v klubovně zapíše DSQ, revize přeskočí na 6. Pomocník chytí signál,
  dostane 409, převezme revizi 6 a sadou z vody DSQ přepíše. Nikdo nic
  nedostane do ruky. **Tohle se může stát už dnes**, protože `KRevizi` je
  otevřený zápis (`Zapis.cs:40`).
- Zamčený zápis cílovku zastaví. `ProcNejdePrepsat` vrátí 400
  (`Zapis.cs:188-195`) a na 400 cílovka přestane posílat (`cil.tsx:326-330`).
  Z toho beru, že potřeba je **zámek, ne revize**. Nejlevnější zámek je
  „Jedeme do přístavu", které zamkne dojeté rozjížďky dne. Klepnutí navíc:
  nula. Co zůstane otevřené (revize po protestu, regata bez konce dne),
  zamkne uznání ve stejné transakci.
- **Když se rozhodne pro 3-ux (bez zámku do uznání):** první pozdní telefon
  přepíše rozhodnutí protestu, a nikdo se to nedozví. Pak je nutné
  aspoň opravit cílovku (viz Nové 1) a k uznání posílat otisk sady, kterou
  rozhodčí viděl (Podmínka 1).

### B. Rozhodnutí protestu: stejná cesta dat, jiný popisek
- **Fakt jsem ověřil, 7-psycholog má pravdu.** Z `KRevizi` vede cesta jen
  na `Navrzeno` (`Workflow.cs:193-197`). Ten přechod smí udělat jen
  `Organizator` (`Workflow.cs:113`). A `Rozhodci` organizátora nepokrývá
  (`Prava.cs:80-82`, výslovně `Workflow.cs:130-131`). Rozhodčí bez role
  pořadatele tedy vrátí k revizi, opraví zápis
  (`Pomocnik.cs:158-159`), ale smyčku sám nedokončí. Je to vada dnešního
  kódu, ať dopadne přestavba jakkoli.
- **K variantě A:** nový zapisovací úkon nad zamčenou rozjížďkou
  (7-psycholog) ne. Byla by to druhá cesta do výsledků s vlastními
  právy, zámky a záznamem, a ty se s první rozejdou. Místo toho tlačítko
  **„Zapsat rozhodnutí protestu"** jako popisek nad tím, co už existuje:
  `KRevizi` s předvyplněným důvodem, potom zápis rozhodčího a nakonec
  zamčení uznáním (ergonomie 4). Přechod `KRevizi → Schvaleno` povolit
  jen uznáním. Mezikrok přes `Navrzeno`, tedy i pořadatel, tím odpadne.
  Původ změny pro veřejnost (7-psycholog 4) se dá vyčíst z důvodu revize
  a ze snímku rozhodčího. Nový zdroj dat k tomu není potřeba.

### C. Naposled uznaná podoba, a seriál čte jen ji
- Moje námitka z kola 1 platí dál: dva zdroje pořadí, živý a snímkový, se
  rozejdou. Řešení je, aby **seriál četl vždycky jen snímek**, nikdy živá
  data. Uznání zapíše body regaty do poháru po lodích, tedy přesně tvar
  sešitu rozhodčího (regata × loď → body, kód), a spočítá je tatáž funkce
  jako dnešní pořadí. Snímek není druhá kopie výsledků rozjížděk. Je to
  výstup, a jiný výstup seriál nezná.
- Přechod je tím jednoduchý: migrace spočítá snímky z dnešních dat, takže
  pořadí vyjde stejně už z principu. Test pořadí „před a po" z G pak
  ověřuje funkci, ne náhodu.
- Výjimka je deaktivace lodi (`PrihlaskyRocnikuSprava.cs:81`). Ta snímky
  dotčených uznaných regat přepočítá a zapíše řádek do historie uznání.
- **Když se rozhodne pro třetí cestu (opravuje se z živých dat):** do pořadí
  poháru propadne rozepsaná sada. Uložení přitom maže lodě, které v sadě
  nejsou (`Zapis.cs:58-60`), takže na pár minut může lodím zmizet celá
  regata. Na to nepřistoupím.

### D. Tabulka úkonů nad uznanou regatou
Tvar: držím se 3-ux a 7-psychologa, tedy **samostatný úkon** (jméno dává
4-jazyk: „Vzít uznání zpět"). Kdyby uznání vracela revize, změnil by se
seriál jako vedlejší účinek, a právě to je to tiché selhání.

| Úkon | Nad uznanou regatou |
|---|---|
| Vzít uznání zpět | **ruší uznání** (jediná cesta), povinný důvod, seriál drží snímek |
| Vrátit rozjížďku k revizi / zapsat rozhodnutí protestu | odmítne: „Nejdřív vezmi uznání zpět." |
| Zápis sady, převzetí snímku (`UlozAsync`, `PouzijNavrh`) | odmítne (zápis je zamčený) |
| Eliminace rozjížďky, přepnutí `DoSerie` | odmítne |
| Stažení publikace rozjížďky nebo regaty | odmítne |
| Ohlášení nebo start rozjížďky | odmítne |
| Zkrácení lhůty | odmítne (lhůta je zafixovaná, F) |
| Koeficient, posun do seriálu, druh zastávky, zrušení regaty | odmítne |
| Import bez `oprava` | kolize; v `oprava` ruší uznání se záznamem |
| Deaktivace či aktivace lodi | projde, přepočte snímek, zapíše řádek do historie |
| Potvrzeno (správce), automat `UzavreniRegat` | projde, uznání nemění |

### F. Lhůta: souhlas s moderátorovým pravidlem a jedna výhrada
Před prvním uznáním platí moje 5b, po něm jachting 4. Výchozí bod beru
podle jachtingu 2: `max(MAX(DojezdV počítaných), KonecDneV)`. **Výhrada:**
fixace platí pro **opravu** existující rozjížďky. Kdyby se po vzetí uznání
zpět dojela **nová** rozjížďka, ta svou lhůtu mít musí, a fixace ji nesmí
spolknout. Pravidlo pro stavbu: fixovaný konec se zahodí, jakmile vznikne
dojezd v rozjížďce, která při prvním uznání neexistovala.

## Kde jsme se shodli
- Body 1–8 potvrzuju. K bodu 2 jedna podmínka: předběžné, které se pustí
  samy, se nesmí počítat do seriálu. Při čtení jen ze snímku (C) to platí
  samo.
- G beru celé. Seznam cest, které mají zamykat nejdřív `Zavody` a potom
  `Rozjizdky`, vždy podle `Id` vzestupně:
  `ZapisSprava.UlozAsync` (a přes něj `PouzijNavrhAsync`), dnes zamyká
  jen rozjížďku (`:281`); `VysledkySprava.PrepniStavAsync`, které dnes
  nezamyká nic (`:221`); `PublikujAsync` včetně `UzavriKoncemRegatyAsync`;
  `ZkratLhutuAsync`; endpoint `DoSerie`; ohlášení a start rozjížďky;
  `KonecDneSprava`, která regatu už zamyká (`:257`) a ponese zámek dne;
  `UzavreniRegat`; úpravy regaty v `KalendarSprava`; deaktivace lodi
  a import, které zamykají víc regat, takže **vždy podle `Id`**, jinak
  hrozí deadlock; nakonec uznání a vzetí zpět. Snímek z papíru
  (`ZapisSprava.cs:495`) zámek nepotřebuje: je to doklad, ne výsledek.
  Řezy `TrestyZaJizdy` a `UkonyZaJizdy` jsem neověřil. Jestli hýbou body,
  patří do seznamu taky.

## Nové, co vylezlo z cizích posudků
1. **Cílovka po 409 sama přepisuje cizí opravu** (`cil.tsx:313-321`), viz
   A. Vyšlo to z otázky 3-ux na pozdní frontu. Oprava je nezávislá na
   variantě: u rozjížďky, která je `Dokoncena`, cílovka na 409 neposílá
   znovu, ale ukáže konflikt. Neověřil jsem, jestli rozepsaný zápis
   (`ulozRozepsany`) po znovuotevření cílovky odejde se starou revizí
   taky. Ověřit při stavbě.
2. **Smyčka revize potřebuje pořadatele** (B). Dnešní vada, nezávislá na
   přestavbě, patří do fronty, i kdyby se přestavba odložila.

## Podmínka
1. **Uznání nese otisk toho, co rozhodčí viděl v souhrnu** (revize každé
   rozjížďky a seznam zamykaných rozjížděk). Server pod zámkem otisk
   porovná, a když nesedí, odmítne větou, která rozjížďka se mezitím
   změnila. Bez toho souhrn ve druhém klepnutí (shoda 5) neprohlašuje nic.
2. **Seriál čte jen snímky uznání a test „pořadí před a po migraci" je
   zelený nad sešitem rozhodčího**, a to dřív, než se přepne
   `PoradiEndpoints` i `KalendarSprava.VPoharu`.
