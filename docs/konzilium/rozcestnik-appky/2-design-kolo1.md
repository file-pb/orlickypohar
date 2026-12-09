# Vizuální design — kolo 1

Měřeno z kódu na 390 × 844 pt (iPhone 15/16), tokeny `constants/theme.ts`
přes `hooks/use-theme.ts`, kontrast vzorcem z `lib/kontrast.ts`.

## A. Sledování vs. řízení

### Co je dobře

- **Dvě podoby obrazovky regaty už existují a jsou rozlišitelné.** Čtenář má
  `Nadpis` 26/700 + datum a pořadatele v `tlumeny` (`index.tsx:660–672`);
  velitel jednu řádku 17/800 se jménem, odznakem stavu, pilulkou velení
  a hodinami (`index.tsx:1340–1400`). Na první pohled se liší **výškou
  a hustotou hlavičky** — to je silnější signál než barva a nic nového
  na to kreslit netřeba.
- **Pilulka velení má správnou výstražnou barvu.** „velí X — převzít" má
  okraj a písmo `vystraha`: 6,51:1 světle, 6,03:1 tmavě na `papir`.
  „velíš ty" ustupuje do `linka`/`tlumeny`. Hierarchie je obrácená správně:
  nápadné je to, co je cizí.
- **Čtecí podoba panelu startu se kreslí sama**: bez obslužných funkcí panel
  mlčí (`odpocet.tsx:416`), s nimi má tlačítka. Rozdíl mezi koukáním
  a řízením tedy jde udělat **bez jediné změny v `odpocet.tsx`** — stačí,
  komu se funkce předají.

### Co je špatně

- **Nález** — vzhled řízení i obslužné funkce visí na globální roli:
  `uVody = veliNekde(ja)` (`index.tsx:205`) skrývá nadpis, datum, pruh
  uznání a výsledky; `veliNekde` se pak volá znovu u každé funkce panelu
  (`index.tsx:367, 373, 388, 408, 631, 686, 710–733`) — **devatenáctkrát
  totéž rozhodnutí**, ale ani jednou „velí *tady*".
- **Proč to vadí** — podoba obrazovky přestává znamenat *co tu dělám*
  a začne znamenat *kdo jsem*. Rozhodčí, který klepne v Sledování na loňskou
  regatu, dostane pracovní hlavičku bez nadpisu a data: **nevidí, kde je**
  (nadpis zmizel právě kvůli tomu, že „velitel na té regatě stojí",
  `index.tsx:657–659` — tady nestojí). A výsledky, kvůli kterým přišel,
  se neukážou vůbec (`index.tsx:747–781`).
- **Návrh** — jedna hodnota `ridim` pro celou obrazovku, spočítaná jednou,
  ze které se odvodí **obojí**: hlavička i předané funkce. Vzhled a moc se
  nesmějí rozejít — kdyby jedna podmínka řídila hlavičku a jiná tlačítka,
  vznikne obrazovka, která vypadá jako čtení a startuje. Co přesně `ridim`
  znamená (velí tady, den regaty, přišel z dlaždice *Velím regatě*), je věc
  `3-ux`; designový požadavek je jen **jeden zdroj pravdy**.

- **Nález** — v podobě velitele je jediným znakem režimu **nepřítomnost**
  nadpisu. Pozitivní znak řízení nese jen pilulka velení, 12 pt písmem
  (`index.tsx:1404–1412`).
- **Proč to vadí** — kdo obě podoby nezná, nemá s čím srovnat; chybějící
  nadpis nevypadá jako „řídíš", ale jako rozbitá stránka. Dojem, ne měření.
- **Návrh** — **nic nepřidávat do hlavičky velitele** (je to kotva podle
  pravidla 7). Místo toho zajistit, aby se do ní nedostal nikdo, kdo neřídí:
  pak je nepřítomnost nadpisu vždy pravdivá a hlavička velitele se stane
  znakem sama. Výchozí podoba regaty je čtenářská; řízení je výjimka.

- **Nález** — cizímu veliteli na cizí regatě nabízí hlavička nejnápadnější
  klepací prvek celé horní části: „velí X — převzít velení" ve `vystraha`
  (`index.tsx:1376–1390`).
- **Proč to vadí** — kdo přišel koukat, má v zorném poli jako první
  oranžovou výzvu k převzetí velení. Server to sice pohlídá, ale obrazovka
  nemá být volnější, než musí (rámec bod 6) — tady je hlasitější.
- **Návrh** — vyplyne z prvního návrhu: bez `ridim` se `HlavickaVelitele`
  nevykreslí, tedy ani pilulka. Na samotné pilulce se nemění nic.

- **Nález** — precedens pro „režimový proužek" v appce je: ukázka hlásí
  „UKÁZKA — NIC SE NEODESÍLÁ" (`lib/tracker/prouzek.ts`).
- **Proč to vadí** — láká přidat podobný proužek „ŘÍZENÍ". Nedoporučuji:
  přidal by prvek nad panel startu (odchylka od pravidla 7 bez krytí)
  a proužek, který svítí každému s rolí, by zevšedněl stejně jako dnešní
  přepnutí. Značit se má výjimečný stav, ne role.

## B. Tři tečky

Dnes ~605 pt vysoký panel (bez nové verze), s ní ~650 pt — **72–77 % výšky
displeje**: horní okraj 47 + 8, 10 × `Radek` (`minHeight: TERC`, 44 + 1 linka),
řádek verze 44, *Zavřít* 48, spodek 8 (`kebab.tsx:283–315`, `ui.tsx:348–359`).
Sedm řádků z deseti má druhou šedou řádku popisu.

| Řádek | Verdikt | Proč (vizuálně) |
|---|---|---|
| Nová verze appky | **nechat** nahoře | jediná podmíněná a jediná akční položka, `voda` „aktualizovat" je oprávněně nejsilnější |
| Domů | **nechat**, bez popisu | „úvodní obrazovka" opakuje název, jen přidává šedou řádku |
| Sledování | **nechat**, popis zkrátit na „výsledky a pořadí" | podlaha; dnešní popis je výčet, který se láme na dva řádky už při 13 pt na 358 pt šířky (dojem, neměřeno fontem) |
| Moje lodě a posádka | **sloučit** s Klíčem k lodi | dvě položky o téže lodi vedle sebe; klíč je jednou za sezónu, patří o obrazovku hloub |
| Mám kód | **zrušit** v nabídce | nepřihlášenému ho zdvojuje tlačítko *Přihlásit* (`voda` výplň, 5,67:1) vedle teček; přihlášenému patří do Účtu |
| Klíč k lodi | **sloučit** → Moje lodě | viz výš |
| Záznam trasy | **přestěhovat** na rozcestník | `ROZCESTNIK.md:80` ho tam už stěhoval; v tečkách zůstal |
| Účet a nastavení | **nechat**, popis pryč | jméno říká dost; verze a zvuk se najdou uvnitř |
| Ukázkový režim / Ukončit | **přestěhovat** do Účtu; v nabídce jen *Ukončit ukázku*, když běží | vývojářský nástroj stejnou vahou jako účet; když běží, je to nouzový východ a má být **první** |
| Ukázka pro závodníka | **přestěhovat** do Účtu, sloučit s předchozí | dvě ukázky = dva řádky pro jednu věc |
| orlickypohar.klihovka.cz | **nechat** jako patička s ↗ | dnes vypadá jako řádek s hodnotou „web", ne jako odchod z appky |
| řádek s verzí | **zrušit** | 12 pt `tlumeny` vypadá jako poznámka, ale je to klepací terč (skrytá afordance) a vede tam, kam *Účet* o tři řádky výš |
| Zavřít | **nechat**, přestylovat | viz bod 1 níž |

Po úpravě: Domů, Sledování, Moje lodě, Účet a nastavení + patička s webem
+ Zavřít ≈ 47 + 8 + 4 × 45 + 44 + 48 + 8 ≈ **335 pt, 40 % výšky**; s novou
verzí nebo běžící ukázkou o 45 pt víc.

Co je špatně mimo jednotlivé řádky:

1. **Nejtěžší prvek nabídky je *Zavřít*** — 16/700 ve `voda` (`kebab.tsx:337`),
   zatímco cíle jsou 16/400 v `text`. Oko skončí na tlačítku, které nikam
   nevede; zavírá i klepnutí do stínu a gesto zpět. Navrhuji 16/400
   `tlumeny` (5,84:1 světle, 6,48:1 tmavě — pořád AA). Polohu nechat,
   je nejblíž palci (k ověření s `1-ergonomie`).
2. **Žádné členění.** Navigace, účet, nástroje a odkaz ven mají stejnou
   linku a stejnou váhu. Stačí jedna mezera 12 pt mezi „kam" (Domů,
   Sledování) a „moje" (lodě, účet) — bez nadpisů skupin, ty by délku
   vrátily.
3. **Šedá zeď popisů.** Sedm popisů 13 pt `tlumeny` dělá z každého řádku
   dvouřádek; čte se pak popis místo jména. Popis jen tam, kde jméno
   nestačí — po úpravě nikde.
4. **Pravý slot míchá tři významy** jedním stylem 14 pt: stav („běží"),
   akci („aktualizovat") a druh („web"). Akce a stav ve `voda`, druh
   `tlumeny` — dnes se „běží" a „aktualizovat" nedají rozlišit
   (`kebab.tsx:191, 224`).
5. **Tokeny drží.** Všechny dvojice textu na `papir` jsou nad 4,5:1;
   linky (`linka` 1,32:1 / 1,28:1) jsou dekorace a mez se jich netýká.
   Podklad teček 34 pt v `papir` s okrajem `linka` je na `papir` obrazovky
   skoro neviditelný (1,32:1) — nevadí, tečky samy mají 5,84:1.

## Co bych potřeboval vědět

- **`3-ux`**: co přesně je `ridim` — oprávnění na tenhle závod, na ročník,
  správce webu? A je to i mimo den regaty (ráno se staví, večer uznává)?
- **`5-jachting`**: dívá se rozhodčí jedné zastávky v den regaty na *jiný*
  start živě? Pokud ano, čtecí podoba panelu musí ukazovat odpočet — dnes
  ho bez funkcí ukáže, ověřit s vámi, že to stačí.
- **`1-ergonomie`**: *Zavřít* dole v panelu shora — je to nejbližší terč
  palci, nebo zbytečný řádek vedle stínu?
- **Filip**: smí na čtenářskou podobu regaty přibýt pro velitele jedna
  řádka „Velet této regatě", nebo vede do řízení jen dlaždice na
  rozcestníku? První je přidání do kotvového souboru a potřebuje tvoje
  rozhodnutí; druhé nepřidává nic.
- **`4-jazyk`**: *Moje lodě a posádka* po sloučení s klíčem — jedno jméno.

## Čeho se nedotýkám

- Panel startu, odpočet, cíl s dojezdy a stavitel trati: ani rozvržení, ani
  barvy, ani pořadí. `HlavickaVelitele` zůstává, jak je; měním jen **komu**
  se ukáže, ne jak vypadá.
- Kdo smí co (server) a jména položek (`4-jazyk`).
- Rozcestník samotný a pravidlo jediné možnosti.
