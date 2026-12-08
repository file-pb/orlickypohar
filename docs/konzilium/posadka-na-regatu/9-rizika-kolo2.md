# 9-rizika — kolo 2

## Kde ustupuju

- **B, potvrzení osobou (1-ergonomie, 7-psycholog, 3-ux).** Ustupuji, ale jen
  pod podmínkou modelu A níže. Moje riziko z kola 1 mělo dva dopady:
  zablokovat soupeři prezenci a přesměrovat mu telefon. Zablokování padlo
  s pravidlem 5. Přesměrování nenastane, když trasu řídí jen klíč a nikdy
  seznam posádky. Zápis do cizí posádky pak způsobí nanejvýš špatné jméno
  v seznamu. To potvrzování osobou nevyváží, protože by přidalo čekání
  u stolu a pokrylo by jen lidi s účtem (Filip 1).
  Stačí tedy, aby zapisoval kapitán nebo pořadatel a stopa šla přes
  `Zaznamenej`, tedy kdo, kdy a z které lodi. Osoba s účtem zápis uvidí
  a může se odhlásit (3-ux, otázka na Filipa). U lodi, o které rozhodl
  rozhodčí, přesun dělá rozhodčí (3-ux). To navazuje na `RozhodlRozhodci`
  a nové právo tím nevzniká.
- **E, „odmítnout“ (můj vlastní návrh z kola 1).** Odmítat trasu nebudu,
  viz Nové.

## Kde držím

### A. Jeden model: regatový klíč (s 1-ergonomie, proti 3-ux)
- **Kdo co vydá.** Regatový klíč je `KlicLodi` s vyplněným `ZavodId`. Vydá
  ho majitel nebo kapitán lodi B, případně pořadatel nebo rozhodčí té regaty.
  Pořadatel a rozhodčí projdou toutéž kontrolou, jakou dnes mají na klíče
  lodi na regatě (`Klice/KliceEndpoints.cs` ř. 145–148, `NaRegateAsync`).
  Role `Posadka` ho nevydá (F7) a nevydá ho ani držitel klíče bez účtu
  (`KliceSprava.cs` ř. 54–57).
- **Co udělá server.** Trasu z regatového klíče přijme jen v okně té regaty
  a jen pro loď v `NaZavode`. Po `TvrdyKonec` klíč přestane platit sám.
  Stálý klíč v témž telefonu po dobu toho okna mlčí, protože to hlídá appka
  přes slot s předností. Když se to nesejde a stálý klíč přesto pošle za A,
  zachytí to ochrana E. Nespoléhá se na to, že appka slot přepne správně.
- **Co telefon ukáže.** Na kartě závodníka má být velké jméno lodi, za kterou
  **právě posílá aktivní klíč**. Tady **držím proti 2-design** („velké jméno
  vždy z přihlášky“). Host podle Filipa 2 v přihlášce často jménem vůbec
  není, takže loď z přihlášky by pro jeho telefon neexistovala nebo by byla
  cizí. Pravdivé je jen to, co server zapíše do `Trasa.LodId`, tedy loď
  klíče (`TrasySprava.cs` ř. 130). Přihláška může být druhou řádkou,
  když se liší.
- **Proč ne 3-ux (účet na klíči).** Funguje jen u držitelů s účtem a host
  podle Filipa 1 účet mít nemusí. Navíc by na klíč přibyl osobní údaj
  a server by začal sledovat člověka, ne loď. Kdyby se přijaly obě cesty,
  vznikly by dva druhy klíčů, přesně jak varuje moderátor.
- **S 7-psycholog se to nebije.** Regatový klíč vzniká naskenováním, takže
  loď telefonu nikdy nezmění server potichu.
- **Když se rozhodne proti mně** (účet na klíči): telefony hostů bez účtu
  zůstanou u selhání 1 z kola 1 a jediná ochrana bude E.

### C. Přestup mezi rozjížďkami: nezapisovat, ale umět vyměnit klíč (přizván)
- Na otázku, co se stane se záznamem pro protest, když se přestup nezapíše:
  v modelu A trasu nedělá seznam posádky, takže **nezapsaný přestup záznam
  nepoškodí**. Poškodí ho jedině klíč, který zůstane v telefonu.
- Scénář: Petr dopoledne jede na B s regatovým klíčem B. B po první
  rozjížďce vzdá a odpoledne Petr jede na C. Účast B zůstává `Potvrzena`,
  takže okno pro B dál běží (`OknaSprava.cs` ř. 191–202). Petrův telefon pak
  posílá dráhu lodi C jako B. Když B nemá jiný telefon, ochrana E nemá s čím
  porovnávat a rozhodčí dostane trasu „B“, kterou ve skutečnosti jela C.
- **Moje volba: systém přestup nezapisuje, nesmí ho blokovat a musí jít
  vydat regatový klíč i během dne.** Nový klíč k C přepíše slot s B. Pořadatel
  už dnes umí klíč lodi na regatě odepnout (`KliceEndpoints.cs` ř. 160–174).
  Zapsat přestup do `Ucast` s časem by znamenalo stavět model po rozjížďkách
  (3-ux: `Ucast` je na den), a ten trasu nezlepší.

## Kde jsme se shodli

- F1, F2, F3, F6, F7: souhlasím a nic nenamítám.
- F4: host vidí den lodi B. V modelu A to přijde samo, protože obrazovka
  závodníka jde z `GET /lod/dnes` podle **klíče**, ne účtu
  (`Zavody/ZavodnikEndpoints.cs` ř. 21–23, `ZHlavickyAsync`). Regatový klíč
  k B tedy ukáže den B i hostovi bez účtu, bez vazby a bez nového endpointu.
- Pravidla 4 a 5 v původním znění padají.

## Nové, co vylezlo z cizích posudků

### E. Kdy dvojí polohu zachytit: číslo a proč neodmítat
- **Proč neodmítat.** Server nepozná, který ze dvou telefonů je na správné
  lodi. Když odmítne ten, který přijde druhý, může zahodit právě pravou
  trasu, třeba hostův stálý klíč založil trasu dřív než telefon na skutečné
  lodi. Odmítnutá dávka navíc na serveru nevznikne a podklad k protestu
  (Filip 3) je pryč. **Přijmout obě trasy, nikdy je nesloučit, označit je
  a rozhodnutí nechat na pořadateli.**
- **Pravidlo (jedna věta):** dvě trasy téže lodi jsou ve sporu, když mají
  tři po sobě jdoucí páry bodů s rozdílem `CasGps` do 15 s a vzdáleností
  přes 150 m.
- **Z čeho číslo je.** Telefony posílají zhruba po minutě
  (`PolohySprava.cs`, komentář u `Platnost`). Páry do 15 s při rychlosti lodi
  do ~5 m/s dávají rozdíl pohybem nanejvýš 75 m. To je **odhad**, rychlost
  lodí na Orlíku není změřená a ověřit ji má 5-jachting. K tomu se přičte
  nepřesnost dvou GPS, typicky do 20 m každá, což je 40 m (taky **odhad**,
  skutečnou hodnotu ukáže `TrasaBod.PresnostM` z ostrých dat). Dvě
  telefony na jedné lodi tedy dají nejvýš ~115 m a mez 150 m nechává rezervu.
  Tři páry (~3 minuty) odfiltrují jeden odskočený bod. Pod 150 m dvojí
  polohu nerozliší nic, ale tam je i chyba na mapě menší než mez.
- **Co se stane po zachycení.** Veřejný pohled a tabule ukážou loď jako
  „nedostupná“ místo toho, aby skákala. Dnes `LodeAsync` slučuje body přes
  `MaxBy(CasGps)` (`PolohySprava.cs` ř. 526). Pořadatel v přehledu klíčů
  uvidí „dva telefony, dvě místa“ se jménem klíče (`KlicLodi.Jmeno`)
  a špatný klíč odepne tím, co už má (`KliceEndpoints.cs` ř. 160–174).
  Záznam pro rozhodčího nese obě trasy zvlášť, každou označenou klíčem,
  takže `Trasa.KlicId` se neztratí.
- **Proč to nikdo nenapsal.** Sloučení podle `LodId` v záznamu pro protest
  zatím nezmínil žádný posudek, ani můj z kola 1. Navrhoval jsem tam
  odmítnutí, a to by podklad zničilo.

### Pořadatel jako vydavatel klíče je nové právo
Dnes pořadatel klíče jen odepíná a odebírá (`KliceEndpoints.cs`
ř. 140–174), vydat je nesmí. Model A mu přidá vydávání, ale jen
regatových klíčů, jen k lodi v `NaZavode` té regaty a jen do konce jejího
okna. Stálý klíč vydat nesmí, jinak by role na jedné regatě otevřela loď
natrvalo. Komentář u `NaRegateAsync` (ř. 318–322) tohle hlídá pro odepínání
a stejné hlídání patří i k vydávání.

## Podmínka

1. **Trasu řídí jen klíč, nikdy seznam posádky ani prezence.** Bez toho se
   vrací moje riziko z kola 1, tedy přesměrování cizího telefonu zápisem do
   posádky, a s ním i nutnost potvrzování osobou.
2. **Dvojí poloha se nikdy nesloučí do jedné trasy lodi** (E). Obě trasy se
   uloží, označí klíčem a ven se loď ve sporu neukáže.
