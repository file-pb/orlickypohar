# Ergonomie ovládání — kolo 1

Jednotky: K = klepnutí, P = psaní, S = rolování s hledáním očima, N = návrat
(zpět / jiná záložka). Měřeno z kódu na 390 pt; lokální web na :3005 neběžel
(curl vrátil 000), takže rozvržení je odvozené z JSX a `web/app/globals.css`.

## Co je dobře
1. **Druhé klepnutí bez JS a bez třetího** (`web/app/sprava/druhe-klepnuti.tsx:47-55`)
   — rozbalovač + tlačítko s předmětem; nevratný úkon stojí přesně 2 K, nic
   nepřekrývá, funguje jednou rukou.
2. **Přihlášky ročníku se po úkonu vrací na kartu** (`prihlasky/akce.ts:20-23`,
   kotva `#p-{id}`) — rozhodčí nemusí loď hledat znovu (ale viz nález 2).
3. **Co teď vede u jedné čekající rozjížďky rovnou do ní**
   (`[serie]/page.tsx:212-224`) — ušetří 1 K a jedno hledání.
4. **Cíl na webu i v appce má velké terče**: mřížka lodí `minmax(9rem,1fr)`
   (`globals.css:2158`) = 2 sloupce na 390 pt; appka 44–72 pt
   (`app/src/app/serie/[slug]/zavody/[zavod]/index.tsx:857,986,1113,1360`);
   *Vrátit poslední* (`cil.tsx:919`) opraví omyl 1 K bez hledání.
5. **Appka drží úkon, dokud neprojde, a odpočet jede z hodin telefonu**
   (`index.tsx:80,130,162`) — na člunu se slabým signálem se nic neopakuje ručně.

## Co je špatně

- **1. Klubovna: po každé prezenci skok nahoru a hledání další lodi (R7)** —
  `prihlasky/[zavod]/akce.ts:25-31`: přesměrování nemá kotvu (v souboru není
  jediný `#`), na rozdíl od přihlášek ročníku. Stránka regaty má nad seznamem
  souhrn, souhlasy, *Čekají na vyřízení*, *Přihlásit loď*
  (`page.tsx:280-392`); hledání lodi ani filtr nikde ve správě není (grep
  `type="search"|hledat` = nic použitelného). Sken lístku a tři pruhy
  z dodatku kapitána (UC7) v kódu nejsou (grep `sken|lístek` = 0) —
  **ověřeno**. Cesta na jednoho kapitána: S (najít loď) + 1 K + reload na
  začátek + S zpět. U 25 lodí je S to, co stojí čas, ne K.
  **Proč vadí:** čas u stolu na jednoho je měřítko role; hledání očima
  v dlouhém seznamu roste s frontou a s únavou, klepnutí ne.
  **Návrh:** do realizace UC7 aspoň kotva `#l-{id}` po každém úkonu a pole
  „plachta nebo jméno“ nahoře, které seznam zúží (GET parametr, bez JS).
  Cíl: 1 P (2–3 znaky) + 1 K na kapitána, žádné S.

- **2. Fronta 12 lodí: 12× totéž a po každém schválení S nahoru (R2)** —
  `prihlasky/page.tsx:315-366`: každá čekající karta má rozepsaný formulář
  (výběr kategorie, věta následku, tlačítko) rovnou, bez sbalení; schválená
  loď se přesune do skupiny *V poháru* (`:38-44`) a kotva skočí za ní, tedy
  pod frontu. Hromadné schválení není. Obnova loňské lodi není od nové
  odlišená ničím (v `prihlasky/page.tsx` ani `lib/prihlasky-rocniku.ts`
  není `obnov`) — **ověřeno**. Cesta 12 lodí: 12 × (čtení + 1 K + S zpět
  do *Čeká*) ≈ 12 K + 12 S.
  **Proč vadí:** zimní večer s dávkou — návrat po každém kusu je přesně
  „návrat jestli už“, který měřítko 3 zakazuje.
  **Návrh:** po schválení kotvit na **další čekající** kartu, ne na
  schválenou; obnovu (stejný účet, loď jela loni, kategorie beze změny)
  označit štítkem a dát jí *Schválit všechny obnovy (N)* s výčtem jmen ve
  větě. Nové lodě dál po jedné.

- **3. Telefonát „proč nejsem v poháru“: hledat jde jen očima (R4)** —
  přihlášky ročníku jsou seskupené podle stavu (`:38-44`), tedy podle toho,
  co rozhodčí teprve zjišťuje; jméno kapitána je jen v šedém detailu
  (`:266-271`). *Lodě a kapitáni* jen správce (`KapitanstviEndpoints.cs:81`,
  ze scénáře, neověřoval jsem). Na mobilu „Najít na stránce“ v Safari =
  Sdílet → Najít → P ≈ 3 K + P, a to jen když rozhodčí ví, jak se loď jmenuje.
  Odhad cesty z Co teď: 1 K záložka + 3 K + P + S ≈ 30 s je na hraně —
  **dojem**, neměřeno stopkami.
  **Návrh:** totéž pole jako v nálezu 1 (plachta / loď / kapitán) nahoře
  na přihláškách ročníku; výsledek ukáže kartu i s důvodem.

- **4. Karta „Uznat výsledky“ vede tam, kde uznat nejde (R12)** —
  `[serie]/page.tsx:298-309` posílá přes `kRozjizdkam` u jedné otevřené
  rozjížďky na `/vysledky/{zavod}/{cislo}`, ale `BlokUznani` je jen na
  stránce regaty (`vysledky/[zavod]/page.tsx:274`; jiný import nenalezen) —
  **ověřeno**. Cesta: 1 K karta + N zpět na regatu + S k bloku uznání.
  Úkon je od závěru 4. 12. nad regatou, ale navigace zůstala nad rozjížďkou.
  **Návrh:** karta uznání vždy na `/vysledky/{zavod}#uznani` (sekce už má
  `id="uznani"`, `uznani.tsx:55`). 1 K místo 1 K + N + S.

- **5. Připravenost regaty = obchůzka šesti záložek (R5)** — ⚠️ **ověřeno**:
  v Co teď je jen *Chystá se X* → přihlášky (`[serie]/page.tsx:264-288`);
  stav vypsání, směrnice, trati, pomocníků nikde pohromadě. *Pomoc u startu
  a cíle* je až pod seznamem lodí a *Mimo závod*
  (`prihlasky/[zavod]/page.tsx:464,473`) — na regatě s 25 loďmi několik
  obrazovek S. Cesta: ≥ 6 K + 6× čtení + S k pomocníkům.
  **Návrh:** na kartě *Chystá se X* jeden řádek na podmínku (vypsáno ·
  směrnice · trať přijata · pomocníci N · přihlášeno N), každý odkazem
  přímo na místo; chybějící první. Stejný vzor jako podmínky uznání.

- **6. Rozprava je 3 K hluboko a v Co teď chybí (R8)** — Co teď v den regaty
  nabízí jen *Zapsat dojezdy* (`[serie]/page.tsx:273-283`); *Rozprava —
  otevřít den* je na *Živé polohy* (`tracker/[zavod]/page.tsx:229`), 1 K,
  bez potvrzení. Cesta: Regaty → regata → Živé polohy → tlačítko ≈ 4 K.
  **Návrh:** v den regaty, dokud rozprava neproběhla, karta *Otevřít den
  rozpravou* v Co teď vedoucí přímo na tlačítko (1 K + 1 K). Potvrzení
  nechávám 9-rizika.

- **7. Předat / Zamítnout těsně vedle sebe, 1 K, předání plným tlačítkem
  (R3)** — `prihlasky/page.tsx:287-302`: dva protichůdné úkony v jedné řadě
  `.stavy`, nevratné předání bez druhého klepnutí — **ověřeno**. Na telefonu
  jednou rukou (druhá drží hovor se starým majitelem) je vedle sebe dvojice
  opačných úkonů nejčastější místo omylu palcem. Na téže kartě je ještě
  *Schválit* — dvě hlavní tlačítka.
  **Návrh:** ergonomicky stačí *Předat…* do `DruheKlepnuti` (2 K) a
  *Zamítnout* do rozbalení; obsah věty (co starý majitel ztratí) je
  na 3-ux / 9-rizika. Závěr kapitána (předat a schválit jedním úkonem)
  tím zůstává jedním úkonem, jen o 1 K delším.

- **8. Pořadatel místo nemocného rozhodčího: ≈ 5 K + S schovaných
  v kalendáři (R14)** — přepínače jsou dva `<select>` uprostřed formuláře
  *Upravit termín a údaje* (`kalendar/page.tsx:392-421`, `:572`). Cesta
  rozhodčího z postele: Kalendář → regata → Upravit (rozbalit) → S →
  2× select (4 K) → Uložit ≈ 7 K + S. Pořadatel stav přepínačů na své
  obrazovce nevidí — **neověřeno do konce** (nečetl jsem jeho okno regaty),
  kód kalendáře ho ukazuje jen ve formuláři.
  **Návrh:** oba přepínače jako jeden řádek *Kdo zapisuje a uznává* na
  okně regaty (viditelný oběma), s jedním úkonem *Zastoupit mě
  pořadatelem* (2 K).

- **9. `window.confirm` v cíli (R10)** — `cil.tsx:345,388,422,484` (přepsat
  start, převzít velení, odložit / odvolat, pustit časomíru znovu) —
  ⚠️ **částečně ověřeno**: jen u vzácných úkonů, ne u dojezdů, takže cenu
  běžné cesty nezvyšuje. Nativní dialog je synchronní a po dobu otevření
  zastaví překreslování hodin na obrazovce (vlastnost prohlížeče, ne kódu);
  čas se nepočítá z obrazovky, takže se neztratí, jen zamrzne zobrazení.
  **Návrh:** nechat; na webu v cíli jde o zálohu appky. Nepřidávat confirm
  k ničemu dalšímu na vodě.

- **10. Úkony za jízdy jen v appce (R9)** — ⚠️ **ověřeno**: tresty
  (`app/src/lib/api.ts:354,437`) a zrušení rozjížďky (`:329`) volá jen appka.
  Ergonomicky **v pořádku** — na člunu má být jedna aplikace s velkými terči
  a frontou podržených úkonů; web na vodě by byl druhé místo k hledání.

## Rozhodčí v kapse — co kam (ergonomicky)
- Appka: voda (R9, R10) — hotovo. Navíc stojí za to jen **R4 telefonát**
  (najít loď a říct stav, čtení, žádný úkon) — appka je v kapse, web
  s přihlášením nemusí.
- Web v mobilu stačí: R2 fronta, R7 klubovna, R12 uznání, R14 — pokud se
  opraví kotvy a hledání (nálezy 1–4). Klubovna patří na tablet / notebook
  u stolu, ne na telefon jednou rukou.

## Co bych potřeboval vědět
- **Filip / 5-jachting:** kolik lodí reálně přijde k prezenci za ráno a
  kolik minut je okno? Rozhoduje, jestli stačí kotva + hledání, nebo musí
  přijít sken (UC7) dřív.
- **3-ux:** jak odlišit obnovu od nové lodi tak, aby hromadné schválení
  nebylo slepé (co musí věta vyjmenovat)?
- **9-rizika:** souhlasíš, že *Předat…* do druhého klepnutí stačí, nebo
  chceš víc (výčet ztrát starého majitele)? Neprodlužoval bych nad 2 K.
- **2-design:** vejde se pole hledání + seznam nad ohyb na 390 pt?

## Čeho se nedotýkám
Jména stavů (*požadavek*, *potvrzená*) — 4-jazyk. Obsah vět u nevratných
úkonů a jestli je potvrzovat — 9-rizika. Pravidlová stránka rozpravy,
protestů a uznání — 5-jachting (rámec 2, 3). Vzhled štítků a kontrast na
slunci — 2-design. Notifikace kapitánům po opravě (R13) — 8-pr / 3-ux.
