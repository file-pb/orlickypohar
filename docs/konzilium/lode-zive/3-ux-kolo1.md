# 3-ux — kolo 1

## Co je dobře

1. **Snímek poloh nese celé pole, ne jen ty, kdo se hlásí.** `LodeAsync`
   (`PolohySprava.cs` ř. 486–500) bere všechny účasti `Prihlasena|Potvrzena`
   a loď bez bodu vrátí jako `Nedostupna`. Loď, která mlčí, tedy v přehledu
   nechybí — a obnovuje se po 5 s. To je jediný živý zdroj na obrazovce
   a nová podoba na něm může stát celá.
2. **Poslední dobrý snímek zůstává a obrazovka to přizná** (`zive.tsx`
   ř. 172–176, 227–236: „obnovení se nedaří, data jsou starší"). Prázdná
   obrazovka při výpadku by lhala víc než stará data; tenhle princip držet.
3. **Chybějící snímek není prázdná voda** (`panel.tsx` ř. 120–126). Rozlišení
   „nepodařilo se zeptat" × „nikdo se nehlásí" je přesně ten rozdíl, na kterém
   visí „je ještě někdo venku?".
4. **Tři stavy stáří, práh obrysu nad odesílacím oknem** (`zive.tsx`
   `DLOUHO_MS`): zdravá loď neblikne každou minutu, obraz flotily bude klidný.

## Co je špatně

- **Nález** — Na první pohled nejde poznat, co obrazovka ukazuje ani co
  z toho plyne (snímek `navrh/dnes-390-hlava.jpg`). První obrazovka při
  390 pt: drobečky, šest dlaždic pruhu úkonů, nadpis „Živé polohy lodí",
  jedna věta a pak formulář *Co je vidět* (select, dva checkboxy, odtržené
  popisky). Žádný údaj o vodě ani o dni — jestli se zaznamenává, kolik lodí
  se hlásí, jestli se na mě čeká. Nadpis slibuje polohy, obsah je nastavení.
  Za jízdy je nad ohybem jen mapa bez souhrnu a tabulka, která se posouvá
  do strany (574 px v 375 px, `zive.tsx` ř. 296).
- **Proč to vadí** — Filipova věta „nedá se moc pochopit, o co jde" má
  příčinu: obrazovka je **šest nezávislých nástrojů pod sebou** (mapa,
  tabulka, nastavení, okna, vývěska, klíče), žádný z nich neodpovídá na
  otázku dne a žádná věta je nespojuje. Uživatel si závěr („můžeme
  startovat", „někdo chybí", „je čas uzavřít") musí poskládat sám
  z 2 758 px — a kdo přijde poprvé, nepozná ani, která část je „teď".
- **Návrh** — Nahoře jedna **výpověď obrazem**, ze které plyne tah:
  osa dne s vyznačenou fází + souhrn pole lodičkami („14 hlásí · 1 nehlásí
  se · 2 bez telefonu") + jediná věta „na koho se čeká" (*na tebe: rozprava*
  / *na loď Vlna: nehlásí se 6 min* / *nikdo, jede se*). Teprve pod ní mapa;
  nastavení, vývěska a klíče sbalené jako nástroje, ne jako obsah stránky.
  Test srozumitelnosti pro maketu: člověk, který obrazovku nikdy neviděl,
  do 5 s řekne, ve které fázi den je a jestli se na něco čeká.

- **Nález** — Bez trati zmizí i přehled pole. `PanelTrackeru` při
  `znacky.length < 2` vrátí jen větu (`panel.tsx` ř. 110–115) a `ZiveLode`
  se vůbec nevykreslí — tedy ani tabulka lodí, ani obnova po 5 s. Totéž
  při `Vypadek` (`page.tsx` ř. 137): výpadek trati shodí i polohy.
- **Proč to vadí** — Trať a „hlásí se celé pole?" jsou nezávislé otázky.
  Ráno před rozpravou trať často ještě není přijatá (stavitel ji staví na
  vodě), a právě tehdy se pořadatel ptá, kdo má zapnutý tracker. Obrazovka
  mu na to neodpoví, přestože data má.
- **Návrh** — Přehled pole oddělit od mapy: vykreslovat se a obnovovat musí
  vždy, když je snímek; mapa (a jen mapa) se nahradí větou „trať nemá dva
  prvky" nebo výpadkem trati.

- **Nález** — Dva zdroje pravdy o téže věci, jeden živý a jeden zamrzlý.
  (a) Stav okna: pruh nad mapou čte `snimek.oknoBezi` po 5 s (`zive.tsx`
  ř. 230), oddíl *Závodní den* čte `okna` jednou při načtení (`page.tsx`
  ř. 191). (b) Pole: tabulka lodí je živá, *Telefony na palubě* („X z N lodí
  má spárovaný telefon", ř. 411) jednorázová — viz `SCENARE-OVLADANI.md`
  ř. ~848–870.
- **Proč to vadí** — Okno se zavírá samo (tvrdý konec, 90 min po „Jedeme do
  přístavu"). Pak nahoře stojí „Okno regaty neběží" a o 1 000 px níž
  „Zaznamenává se" s tlačítkem *Uzavřít závodní den*. Rozhodčí na vodě
  neví, kterému věřit, a pořadatel klepne na úkon, který už nic neudělá.
  U pole je následek horší: nově zapsaná loď v *Telefonech* chybí a „X z N"
  odpovídá na otázku, podle které se startuje, ze starého seznamu.
- **Návrh** — Každý údaj na obrazovce má jeden zdroj. Stav dne a počet lodí
  brát ze snímku (ten je živý); co se načetlo jednou, nese viditelné
  „načteno 9:12" a odkaz *načíst znovu* — a nesmí se tvářit jako stav vody.

- **Nález** — „Nehlásí se" splývá s „nemá telefon". Loď bez jediného klíče
  i loď s klíčem, která pět minut mlčí, mají ve snímku `Nedostupna`
  (`LodeAsync` `Bez(...)`) a v tabulce stejné slovo. Rozlišit je jde jen
  pohledem o 1 900 px níž do *Telefonů* (od 2 306 px).
- **Proč to vadí** — Každý stav vede k jinému tahu: bez telefonu = kapitán
  spáruje (na břehu); nehlásí se = volat loď vysílačkou (na vodě). Jeden
  štítek pro dva tahy neříká, co dělat.
- **Návrh** — Stav lodi skládat z obou zdrojů do jedné stupnice:
  *bez telefonu · nehlásí se · stárne · hlásí se* (a později *v cíli ·
  vzdal*), každý se svým piktogramem a tvarem lodičky; počet „bez telefonu"
  je pak součást fronty „na koho se čeká", ne odstavec v patě.

- **Nález** — Záznam míchá minulost s přítomností. Přepnutím selectu
  (`zive.tsx` ř. 244–260) se změní jen mapa; tabulka *Lodě* pod ní dál
  ukazuje živý snímek (ř. 296 a dál se kreslí bez ohledu na `cislo`)
  a pruh nahoře dál „Okno běží". Jediná stopa, že se díváš do minulosti, je
  hodnota selectu a věta o posuvníku.
- **Proč to vadí** — Nad protestem se „hlásí se, 300 m od startu" plete se
  stopou z 11:40; kdo nepřepne zpět, kouká na hodinu starou mapu jako na vodu.
- **Návrh** — Záznam je režim celé horní části, ne jen mapy: výrazná hlava
  „ZÁZNAM 2. rozjížďky · 11:32–12:18" s tlačítkem *Zpět na živě*, živý
  přehled pole se v tu chvíli sbalí do jednoho řádku („živě: 14 hlásí,
  1 nehlásí se") — aby poplach z vody nezmizel, ale nepletl se do záznamu.

- **Nález** — Obrazovka slibuje, co data neumějí. Zadání chce „kdo je v cíli
  nebo vzdal" a „slabá baterie"; snímek nenese ani jedno. Baterie je jen
  u klíčů (načteno jednou), dojezdy a kódy v rozjížďce (`dataTrackeru` bere
  jen `cislo, stav, startV`, `panel.tsx` ř. 62–68).
- **Proč to vadí** — Baterie či „v cíli" z jednorázového načtení vypadají
  stejně čerstvé jako poloha; „v cíli" odvozené z polohy je výrok, který
  nikdo neudělal, a odpovídá na „jsou všichni v bezpečí?".
- **Návrh** — Do makety jen živé: stav polohy + bez telefonu. Baterie
  a cíl/vzdal až je webová `/snimek` přibere do pětisekundového snímku;
  do té doby je nekreslit, ne kreslit zamrzlé.

- **Nález** — Šest oddílů v pořadí kódu, ne dne. Nastavení *Co je vidět*
  (od 394 px) stojí nad *Závodním dnem* (974 px), ačkoli po rozpravě je
  zamčené a pro rozhodčího na vodě mrtvé; *Vývěska* (1 406 px, formulář
  ~900 px vysoký) odsouvá *Telefony* na 2 306 px.
- **Proč to vadí** — Tři role mají tři různé dny. **Pořadatel** ráno:
  nastavit → rozprava → kontrola telefonů. **Rozhodčí** na vodě: jen pole
  a mapa, nic z formulářů neudělá (nastavení po rozpravě jen zpřísní,
  den neuzavře — Z3). **Pořadatel-rozhodčí**: obojí, jednou rukou. Dnešní
  pořadí dává každému z nich na první obrazovku něco, co v tu chvíli nedělá.
- **Návrh** — Osa dne *nastavení → rozprava → jízda → uzavření* s jediným
  tlačítkem tahu podle fáze (před rozpravou *Rozprava*, za jízdy žádné,
  po návratu *Uzavřít den* jen pořadateli). Nastavení a klíče sbalené,
  otevřené jen ve fázi „nastavení"; vývěska jako řádek s počtem zpráv.

- **Nález** — Prázdné stavy mluví o zdroji, ne o kroku. „Buď se nikdo
  nehlásil, nebo se záznam nedaří načíst" (`zive.tsx` ř. 282), ač kód rozdíl
  zná (chyba spolknutá, ř. 206); „Zatím se neozvala žádná loď" (ř. 292)
  i před rozpravou, kdy se nikdo ozvat nemůže.
- **Proč to vadí** — Diagnóza padá na rozhodčího; před rozpravou to vyvolá
  shánění lodí, které jen čekají na rozpravu.
- **Návrh** — Prázdný stav podle příčiny a s krokem: *„Před rozpravou
  telefony nezaznamenávají"*, *„Záznam se nepodařilo načíst — zkusit znovu"*,
  *„V téhle rozjížďce se nehlásila žádná loď"*.

## Co bych potřeboval vědět

- **Filip**: Používá rozhodčí ročníku tuhle obrazovku na vodě, nebo je pro
  něj jen záznam k protestu? Podle toho je jeho první obrazovka pole, nebo záznam.
- **5-jachting**: Je „v cíli / vzdal" na vodě otázka bezpečnosti (kdo je
  ještě venku), nebo výsledků? Jestli bezpečnosti, musí se počítat
  z dojezdů a kódů živě — a to je práce na API, ne na maketě.
- **9-rizika**: Smí se po zavření okna dál ukazovat poslední známá poloha
  lodí, které se nevrátily? Pro UX ano.
- **1-ergonomie**: Vejde se při 390 pt nad ohyb osa dne + souhrn pole
  („14 hlásí · 1 nehlásí · 2 bez telefonu") + aspoň horní třetina mapy?
  Já tvrdím, že souhrn musí být nad mapou, ne pod ní.
- **2-design**: Šest stavů lodičky tvarem a piktogramem `rz-*` — není to moc?

## Čeho se nedotýkám

- Terče a klepnutí (1-ergonomie), tokeny, kontrast a zarovnání checkboxů
  (2-design), jména stavů a obrazovky (4-jazyk).
- Nevratnost *Uzavřít závodní den* (`page.tsx` ř. 231, bez `DruheKlepnuti`)
  a *Stáhnout* — 9-rizika. Tabule a co smí ven — beze změny.
- API a kontrakt; návrhy výš chtějí nanejvýš rozšířit webovou `/snimek`.
