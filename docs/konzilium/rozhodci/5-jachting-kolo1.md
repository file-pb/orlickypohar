# Jachting na Orlíku — kolo 1

Věcná správnost proti ZPJ 2025–2028 a praxi klubové regaty; čísla článků
beru z kódu, kde je cituje.

## Co je dobře
- **Kódy výsledků odpovídají pravidlu 30 a dodatku A** (`Zavod.cs:222-295`):
  ZFP jako přirážka k pořadí, UFD nepřežije nový start, BFD ano, DNE se neškrtá.
- **Otáčky nejsou kód výsledku** (`TrestZaJizdy.cs:27-35`) — správně, otáčka
  pořadí nemění; do výsledku jde až protestem.
- **Zkrácení trati je u konkrétní značky a jen u běžící rozjížďky**
  (`TratSprava.cs:100-129`), na trati jedné rozjížďky — sedí na ZPJ 32.2.
- **„Jedeme do přístavu" = AP nad A** (`OkolnostRozhodnuti.cs:37`) — oborově
  přesné; zrušení rozjížďky rozlišuje příčiny podle ZPJ 32.1.
- **Dělba vypsání × směrnice** — vypsání vydává pořadatel, směrnice
  pořadatel i rozhodčí (`co-smim.ts:495-531`). Odpovídá ZPJ 89–90 (vypsání
  pořadatel, PS závodní komise).

## Co je špatně

**1. Protestní lhůta běží od každé rozjížďky zvlášť, lodě jsou přitom ještě
na vodě (R11, R12).** `Protesty.cs:55-66`, `VysledkyEndpoints.cs:1002`:
limit = dojezd poslední lodi *té rozjížďky* + 2 h.
- *Proč to vadí:* doslova to sedí na výchozí znění pravidla, ale na Orlíku se
  jedou 2–3 rozjížďky za den a protesty se řeší až v klubovně po přístavu
  (`OTAZKY-MILOS.md:20-23`). Lhůta 1. rozjížďky tak může uplynout, zatímco pole
  jede třetí — loď nemá kdy protest podat. Kapitán navíc vidí u rozjížďky
  čas, který v praxi neplatí; rozhodčí zkracuje lhůtu „po výzvě v klubovně"
  u každé rozjížďky zvlášť (3× totéž).
- *Návrh:* lhůta pro celý den — 2 h od dojezdu poslední lodi v poslední
  rozjížďce dne nebo od AP nad A, co nastane později. Tak to píše vzor
  plachetních směrnic (dodatek L) i každá česká PS. Vypsat to v PS jednou
  větou a zkracovat jednou za den.

**2. Otáčky „ukládá rozhodčí megafonem" bez opory v PS (R9).**
`TrestZaJizdy.cs:5-7, 27`: *„jak ho rozhodčí na poháru uděluje megafonem"*.
- *Proč to vadí:* podle ZPJ 44.1 si otáčky bere loď sama (zprošťuje se tím);
  závodní komise je bez projednání neukládá. Bez úpravy v PS (ZPJ 86.1(b)
  dovoluje pravidlo 44 změnit, ale výslovně) je trest z megafonu jen
  doporučení a protest proti nevykonanému trestu neobstojí. Ve vypsání
  (`Vypsani.cs:164-177`) ani v PS to nikde není. Ukázka v appce
  (`ukazka.ts:191`) ukazuje posádce „Trest 720° — nevykonán", přičemž prázdné
  `vykonanoV` znamená „rozhodčí nezapsal" (`api.ts:430-435`): kapitán by
  viděl obvinění, které neplatí.
- *Návrh:* jedna věta do PS: „Rozhodčí na vodě může lodi oznámit trest
  jedné/dvou otáček podle 44.2; loď, která ho nevykoná, může být bez
  projednání diskvalifikována (DPI/DSQ)". A posádce nikdy neukazovat
  „nevykonán", jen „uložen".

**3. Odvolání: aplikace říká dvě věci naráz (R11).** `Protesty.cs:9-11`:
*„pohár není pod svazem, odvolání k ČSJ odpadá, protestní komise je poslední
instancí"*; vypsání přitom tiskne *„Pohár právo na odvolání neodepírá"*
(`Vypsani.cs:150-158`).
- *Proč to vadí:* závodník čte vypsání jako slib, že se může odvolat
  (ZPJ 70 — k národní autoritě). Pokud regata není pod ČSJ, odvolání nemá
  kam jít a první spor to ukáže. Je to věta v dokumentu, na který se
  v protestu odkazuje.
- *Návrh:* rozhodnout (Filip, Miloš), zda je regata vypsaná pod ČSJ. Když
  ne, napsat do vypsání pravdu („rozhodnutí protestní komise je konečné")
  a ověřit, zda to ZPJ 70.3 bez souhlasu národní autority vůbec připouští.

**4. Lhůta pro změny bodování se nevyhlašuje, takže výsledky nejsou nikdy
konečné (R13).** `Vypsani.cs:150-151, 176` (ZPJ 90.3(e)).
- *Proč to vadí:* „vzít uznání zpět" jde kdykoli. Měsíc po regatě se
  dá přepsat pořadí poháru, o kterém se už ví. V praxi se lhůta vyhlašuje
  (např. 24 h po vyvěšení nebo do příští regaty) právě proto, aby telefonát
  „špatná plachta" měl konec.
- *Návrh:* vyhlásit lhůtu ve vypsání; po ní nabízet zpětvzetí uznání jen
  s výslovným odkazem na chybu komise (ZPJ 90.3(e)), ne jako běžný úkon.

**5. Rozhodnutí protestu se zapisuje bez stran, pravidla a komise (R11).**
`page.tsx:670-677`, `lib/protest.ts:1-10`: předvyplněno jen „Rozhodnutí
protestu.", loď, kód a pravidlo dobrovolně.
- *Proč to vadí:* ZPJ 65 žádá oznámit stranám zjištěná fakta, pravidlo
  a rozhodnutí. Na klubové regatě sedí v protestní komisi často sám hlavní
  rozhodčí — a u žádosti o nápravu proti závodní komisi (ZPJ 62.1(a)) soudí
  vlastní chybu (střet zájmů, ZPJ 63.4). Aplikace zapíše jen to, kdo klikl.
- *Návrh:* tři povinná krátká pole — protestující a protestovaný (výběr
  lodi), pravidlo, kdo seděl v komisi (jména). Nic víc; evidence protestů
  (K2) se tím neotvírá.

**6. Telefon na palubě a živá mapa nejsou v PS (R8).** Tracker
(`tracker/[zavod]/page.tsx:179-233`) počítá s telefonem v každé lodi a s mapou
na tabuli; v PS ani vypsání o tom nic není (hledal jsem „telefon", „ZPJ 41").
- *Proč to vadí:* povinné vybavení a co s ním posádka smí (příjem informací
  za jízdy — ZPJ 41 vnější pomoc) musí stát v PS, jinak nejde loď bez
  telefonu ničím postihnout a protest „radili mu z břehu podle mapy" nemá
  o co se opřít.
- *Návrh:* bod PS „Sledování polohy": telefon povinný, zapnutý od rozpravy,
  posádka jím za jízdy nesmí přijímat informace o poloze soupeřů.

**7. „Rozprava — otevřít den" svazuje briefing se zapnutím sledování (R8).**
`tracker/[zavod]/page.tsx:179-233`: bez rozpravy server trasu nevezme.
- *Proč to vadí:* rozprava je organizační úkon, ne úkon podle pravidel; na
  vícedenní regatě se zpravidla koná jen první den. Druhý den nikdo nebude
  „dělat rozpravu" a sledování se nerozjede. Pravidlový okamžik dne je až
  první vyzývací znamení.
- *Návrh (pojem, ne název):* v oboru se říká „otevření závodního dne";
  rozprava je jen jeden z možných důvodů. Úkon spustit i prvním vyzývacím
  znamením z appky, pokud ho nikdo neotevřel.

**8. Výjimky u stolu: start v regatě ≠ člen poháru (R7, R2).** Závěr
kapitána nechává novou loď u stolu jen rozhodčímu.
- *Proč to vadí:* ráno v klubovně je rozhodčí na vodě (kotvení, start)
  nebo u PS, ne u prezence — prezenci v praxi vede pořadatel/sekretariát.
  Fronta čeká na člověka, který tam nesedí.
- *Návrh:* pořadatel loď u stolu zapíše na regatu (jako host — to dnes umí,
  `OTAZKY-MILOS.md:52-54`) a do poháru ji rozhodčí schválí v klidu večer;
  body poháru se přepočtou zpětně za tuto regatu. Viz otázka níž.

**9. Zástup rozhodčího (R14) — dopad rámce, ne jeho zrušení.** Přepínače
`kalendar/page.tsx:392-425` ověřeny; výchozí „ne".
- *Proč to vadí:* podle ZPJ 89.2(c) závodní komisi jmenuje pořadatel; na
  klubové regatě se nemocný rozhodčí řeší tak, že pořadatel řekne „dnes
  startuje Pepa". Aplikace to umí jen tak, že někdo s právem rozhodčího
  předem přepne dva přepínače v kalendáři.
- *Návrh:* jeden úkon rozhodčího/správce „Zastoupit na této regatě" (komu,
  na kterou regatu) místo dvou přepínačů; obor tomu říká *zástupce hlavního
  rozhodčího* nebo *závodní komise regaty*.

**Ověřeno / vyvráceno ⚠️:** R3 předání jedním klepnutím bez potvrzení —
ověřeno (`prihlasky/page.tsx:286-293`). R4 hledání plachtou/kapitánem v
přihláškách ročníku — ověřeno, chybí. R9 web nemá UI pro tresty — ověřeno
(jen `app/src/lib/api.ts:354-445`); oborově to nevadí, za jízdy se trestá
z vody. R11 „aplikace o protestech nic neví" — ověřeno, viz bod 5.

## Slovník z oboru (pro `4-jazyk`, R6)
- *požadavek* → **přihláška (čeká na přijetí)**; *zapsaná* → **přihlášená**;
  *potvrzená* → **prezentovaná / po prezenci**; *nedostavila se* = ve výsledku
  **DNC**.
- *vyloučená* (přihláška) ≠ **DSQ** (jedna rozjížďka) ≠ **DNE** (neškrtnutelná).
  Vyloučení z celé regaty je ZPJ 69 a protestní komise smí i zpětně —
  Milošovo „odjeté zůstávají" (`OTAZKY-MILOS.md:24-27`) je mírnější varianta,
  Miloš ho má dostat k posouzení výslovně.
- *Zapsat rozhodnutí protestu* je oborově správně; *Chyba v zápisu* = **oprava
  chyby komise (ZPJ 90.3(e))**.

## Co bych potřeboval vědět
- **Filip / Miloš:** je regata vypsaná pod ČSJ (bod 3)? Kdo sedí v protestní
  komisi — jen Miloš, nebo tři lidé?
- **Filip:** přepočítají se body poháru zpětně lodi, která jela jako host
  a schválena byla po regatě (bod 8)?
- **Miloš:** ukládá otáčky na vodě i dnes megafonem, a stojí to v papírových
  PS (bod 2)?
- **`9-rizika`:** zpětvzetí uznání bez lhůty (bod 4) — kdo ho smí a jak často.
- **`3-ux`:** vidí pořadatel v den regaty, že přepínače zástupu jsou vypnuté?

## Čeho se nedotýkám
Rozvržení, počet klepnutí, `window.confirm` na vodě, štítky a barvy, názvy
v aplikaci (dávám jen oborové pojmy), zabezpečení předání lodi a práva serveru.
Uznání výsledků a pyramidu autority na vodě beru jako rozhodnuté.
