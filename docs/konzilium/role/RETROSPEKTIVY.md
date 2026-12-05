# Retrospektivy konzilií po rolích

Po každé roli se připíše oddíl; nic se nepřepisuje.

## Kapitán (vstup-kapitana + dodatek-1), 5. 12. 2026

**Co fungovalo**
- Scénáře nejdřív sepsané a viděné zadavatelem, pak konzilium nad nimi —
  odborníci posuzovali průchod, ne nápad.
- Ověřit dnešní stav v kódu dřív než navrhovat: čtyři hlavní nálezy
  (stav nikde, slepé vrácení, S5, kontakt) byly v kódu, ne v maketách.
- Doménový obor (jachting) a psycholog nesli věci, které by jinak nikdo
  neřekl (kormidelník ≠ majitel; „od kdy a kdo rozhoduje“).
- Dodatek nad jedním novým scénářem (klubovna) místo nového běhu.

**Co chybělo v zadání**
- Provozní podmínka („u stolu fofr, fronta lidí“) přišla až v půlce
  dodatku a přepsala půlku návrhu. → Do zadání každé role patří **kde
  a pod jakým tlakem role pracuje** (místo, čas, ruce, síť).
- Appka nebyla v zadání vůbec; dodatek ji musel dohnat. → Každý use case
  rovnou **web i appka**, i když appka dnes nic neumí.
- Druhá strana úkonu chyběla: kapitán čeká na rozhodčího, ale co vidí
  rozhodčí, nikdo neposuzoval. → Zadání role vyjmenuje **protějšky**
  (kdo na ni čeká, na koho čeká ona).

**Co se ukázalo obecné** → přepsáno do `ZADANI-ROLE.md`, oddíl Vzory.

## Rozhodčí (rozhodci), 5. 12. 2026

**Co fungovalo**
- Zadání verze 1 (tlak, protějšky, web i appka) — obory posuzovaly obě
  strany úkonů; nejsilnější nálezy byly právě na švu rozhodčí × kapitán.
- Rozpor ve faktu (předání: kdo ztratí přístup) jsem nechal **změřit**
  dvěma obory v kódu místo hlasování — oba došli k témuž.
- Rámec „neotvírat předchozí závěry, ale napsat, co nesedí“ dal čtyři
  čisté položky do zpětné revize místo sporu o zrušení.

**Co chybělo**
- Web a mock v kole 1 neběžely — polovina oborů odvodila rozvržení z CSS.
  → Před kolem 1 ověřit `curl` na :3005 a :8084.
- Moderátor zařadil nepravdivou větu na obrazovce mezi „zpoždění stavby“;
  tři obory to v kole 3 vrátily jako podmínku. → **Nepravda na obrazovce
  není nedodělek**; patří do kroku 0, ne do pořadí stavby.
- Doménové otázky na hlavního rozhodčího (Miloše) vznikly až v konziliu.
  → Do zadání role patří, kdo je skutečný nositel role a co už rozhodl.
