# Závěr konzilia nad navigací správy ročníku (10. 12. 2026)

**Podklady:** `ZADANI.md`, posudky `<obor>-kolo{1,2,3}.md`, zadání kol
`KOLO2.md` a `KOLO3.md`. Osm oborů (1 ergonomie, 2 design, 3 UX, 4 jazyk,
5 jachting a ČSJ, 6 byznys, 7 psycholog, 9 rizika), tři kola. Odborníci
běželi jako agenti na pozadí, ne jako samostatné sessions, protože nástroj
na spouštění sessions nebyl k dispozici. Posudky jsou soubory jako jindy.

**Čím to začalo** (Filip, 10. 12.): Kalendář, Zápis výsledků, Přihlášky
a Lodě a kapitáni zdvojují jiné taby. A během kola 1: *„my asi nikdy
neřešíme standardně různé regaty, jenom tu aktuální… editace výsledku
minulé uzavřené… určitě ne takhle na ráně."*

## Co se v návrhu mění

### 1. Pět tabů místo osmi — shoda

**Co teď · Regaty · Lodě · Novinky · Oprávnění.** *Kalendář* se rozpustí
v Regatách a v okně regaty. *Zápis výsledků* padá bez náhrady: frontu nese
*Co teď*, rozjížďky jedné regaty dlaždice *Rozjížďky* v okně regaty.
*Přihlášky* ročníku a *Lodě a kapitáni* se slijí do *Lodí*. Slovo
„Přihlášky" zůstává jen v okně regaty. Pruh na 390 px se zmenší ze 195 px
na 145 px, tedy na tři řady místo čtyř (2, měřeno v DOM).

**Rozhodnutí z 12. 11. 2026 se tím mění ve dvou bodech.** Tab *Zápis
výsledků* stál na tom, že se ze seznamu regat vybírá. Filipovo doplnění to
vyvrátilo. A podmínka, že pořadatel jedné zastávky si musí vypsat svou
regatu i mimo Kalendář ročníku, je splněná: vypsání bydlí v jeho okně
regaty (bod 4).

### 2. Nahoře jen aktuální regaty — shoda

**Aktuální = neuznaná a nezrušená.** Odjetá regata bez jediné rozjížďky
jde dolů, protože uznat ji nejde nikdy (`Uznani.cs:253`). Rozhoduje uznání,
ne publikace: od 6. 12. je každá dojetá rozjížďka venku sama (1).
Dvě zastávky v jeden víkend jsou tak nahoře obě. Ostatní regaty jsou pod
**jedním zavřeným oddílem s počtem v nadpisu**.

~~Oddíl se jmenuje „Vyřízené regaty (n)".~~ Přebito Filipovou definicí, viz *Rozhodl Filip*, bod 4. Je to moderátorské rozhodnutí
podle výhrady 4 z kola 3: varianta „Uznané a zrušené" lže o odjeté regatě
bez rozjížďky a „Uzavřené" v kódu už znamená „server přepnul sám"
(`kalendar/page.tsx:523–526`).

Horní oddíl potřebuje **prázdný stav s větou** pro dva případy: starý
ročník, kde je všechno vyřízené, a nový ročník bez regat (3, 7).

### 3. Každý úkon na jednom místě — shoda, kromě H1 a H4

Dnes nabízí Kalendář i pata okna regaty (`stav-regaty.tsx:180–205`) tytéž
kroky. Odstranit jen Kalendář by nestačilo, zdvojení by se přestěhovalo
na řádek Regat. Platí proto:

| Úkon | Jediné místo | Hlas |
|---|---|---|
| založit regatu nebo akci | Regaty, sbaleně nad seznamem | shoda |
| termín a údaje, regata se nejela | Regaty, sbaleně na řádku | shoda |
| termín a údaje, odjetá nebo zrušená | **pata okna regaty**, oddíl „Stav regaty", s větou, že přesun pošle upozornění všem, kdo ročník sledují | H1: **5 : 3** (b) |
| potvrdit termín | Regaty, obrysové tlačítko na řádku plánované regaty; pata ho přestane nabízet | H2: **8 : 0** |
| vypsat | dlaždice *Vypsání závodu*; pata ho přestane nabízet; **model se nemění** | H3: **7 : 0**, 1 se zdržel |
| odjeto | **plné tlačítko v posledním kroku Dne regaty**, s větou následku; pata ho na Dni přestane nabízet | H4: **4 : 3**, 1 se zdržel |
| zrušit, kroky zpět, skrýt regatu | pata okna regaty „Stav regaty" | shoda |
| zveřejnit a skrýt ročník | patka tabu Regaty, obojí s druhým klepnutím, sloveso „Zveřejnit ročník…" | shoda |
| komunitní akce | sbalený oddíl „Komunitní akce" pod regatami, s větou, čím akce nejsou | shoda |

**V seznamu Regat není žádné plné tlačítko.** Nové obrysové tlačítko
„Potvrdit termín" má od prvního commitu obrys `--hranice-pole` (3,25 : 1),
ne `--linka` (1,26 : 1, pod WCAG 1.4.11; výhrada 2).

**H1, proč pata:** změna termínu odjeté regaty rozešle push, který nejde
vzít zpět, a zprávu o přesunu závodu, který se už jel (9, 4). Nevratné
úkony bydlí v patě i s větou následku.

**H4, proč Den regaty:** je to tečka za dnem a krok je nevratný, jakmile má
regata rozjížďky (9). Jen v Dni regaty je zároveň vidět, že dojezdy jsou
zapsané. Na námitku 3 (Den regaty se otevírá jen ve dnech konání) odpovídá
server: regatu po dvou dnech přepne sám. Výhrada 3 je zapsaná níž.

### 4. Lodě — jeden řádek na loď, shoda

- Jeden řádek na loď, celý řádek je odkaz s cílem aspoň 44 px. Dnes má
  odkaz 18 px.
- Čekající loď má „Schválit" přímo na řádku. Ostatní úkony jsou v detailu
  lodi na kotvě `#lod-{id}`.
- Oddíly jdou po jedné ose stavu přihlášky: **Čekají na posouzení ·
  Vrácené k doplnění · V poháru · Deaktivované · Odmítnuté**. Nadpis,
  počítadlo i štítek používají stejná jména. Oddíl „Vyndané z poháru" není,
  protože vyndaná loď ze seznamu mizí (`prihlasky/page.tsx:423`; 4).
- Kapitánství je vlastnost řádku, ne další oddíl, a vidí ho jen ten, koho
  kapitánské API pustí.
- Poslední oddíl detailu je „Co se nedá vrátit", s druhým klepnutím:
  vyndat z poháru, odebrat vazbu, přeřadit kategorii. Vratná deaktivace
  zůstává mezi stavy přihlášky.
- **Detail stojí na API přihlášek** a o každém tlačítku rozhoduje pole
  z odpovědi API. Odmítnutí 403 u kapitánů schová jen svůj oddíl, ne stránku
  (3, 9). Kdyby se detail postavil z dnešní `lode/page.tsx`, rozhodčí potichu
  přijde o schvalování i deaktivaci.
- Barva tabu: uvolněné `--ukon-kalendar` se přejmenuje na `--ukon-lode`,
  hex zůstává. Dnes nese tab Lodě barvu přihlášek (ΔE 0) a dvojí význam by
  přežil ve barvě, i když slovo zmizí (2).

Dvě části pod sebou (6 v kole 1) padly v kole 2 i u samotného autora: dvě
výšky řádku pro tutéž loď a zhruba 9 000 px stránky.

### 5. Jméno tabu lodí: *Lodě* — moderátorské rozhodnutí, ne shoda

H5 skončilo **2 : 2** (pro *Lodě* 4 a 3, pro *Lodě ročníku* 5 a 7),
čtyři obory se zdržely. Moderátor bere ***Lodě***:

- na 390 px se obě varianty kreslí stejně;
- nadpis okna nese ročník sám („Orlický pohár 2026 — Lodě");
- námitka 5 mířila na „v poháru", ne na *Lodě*, a ta je splněná. Slovo
  „v poháru" nese jen oddíl lodí, které v poháru opravdu jsou.

### 6. Stará adresa `/vysledky` vede na *Regaty* — hlasování po kruhovém ústupu

V kole 2 si 1 a 3 vyměnili pozice. H6 skončilo **4 : 3** pro *Regaty*
(pro hlasovali 3, 4, 7, 9; pro *Co teď* 1, 5, 6), 2 se zdržel. Jazyk
v kole 3 ustoupil, čímž rozhodl.

Proč: *Co teď* mimo závodní den výsledkový úkol nemá. Kdo přijde ze
záložky „Výsledky — správa", přistane v „Teď nic nečeká" a přečte to jako
„zmizelo". Regaty mají neuznanou regatu nahoře vždycky. Nad seznamem bude
jednu sezónu proužek **„Výsledky se zapisují v okně regaty."**, jen po
přesměrování ze staré adresy (4, 7).

### 7. Vada *Co teď*, kterou je potřeba opravit tak jako tak — shoda

Úkol „Zapsat dojezdy" vzniká jen u **první** vypsané regaty od dneška
(`[serie]/page.tsx:271–274`, `[0]`). Druhá regata téhož víkendu ho
nedostane a po *Odjeto* zmizí i u první, i když dojezdy dopsané nejsou.
Odjetá a neuznaná regata musí zůstat úkolem v *Co teď*, dokud nejsou
konečné výsledky (5). Opravuje se v témže kroku, kterým padne Zápis
výsledků (1, 3, 6).

## Pořadí stavby (6, přepočteno v kole 3; hodiny jsou odhad, ne měření)

| Etapa | Obsah | Odhad | Kdy |
|---|---|---|---|
| 1 | zrušit Zápis výsledků s přesměrováním na Regaty a opravou bodu 7; kotva `#lod-{id}` na dnešní stránce lodí; tab přihlášek přejmenovat na *Lodě* a přebarvit | ~3 h | prosinec |
| 2 | Regaty: aktuální nahoře, vyřízené sbalené, úkony podle tabulky v bodě 3, Kalendář pryč | 9–11 h | **před lednovým potvrzováním termínů** |
| 3 | jeden řádek na loď (bod 4), sloučení s Loďmi a kapitány | 8–12 h | do 28. 2. 2027 |

**Etapa 1 postavená 10. 12. 2026.** Tab Zápis výsledků je pryč, `/vysledky`
přesměruje na Regaty i s dotazem a s proužkem `odkud=vysledky`. Co teď nese
úkoly po regatách (`web/lib/regaty-k-zapisu.ts`, Filipova definice aktuální
regaty). Tab přihlášek se jmenuje *Lodě* a správcův *Lodě a kapitáni* do
etapy 3 *Kapitáni*. Kotva `#lod-{id}` a hláška u detailu fungují.
Dvě odchylky:
- **Přebarvení na `--ukon-lode` jde do etapy 2.** Barva patří dnes
  Kalendáři a dokud Kalendář stojí, měly by dva taby stejnou.
- **Kotva potřebovala víc než `id`.** Next při měkké navigaci se změnou jen
  dotazu kotvu nedoskočí: na 390 px stránka zůstala na y 363 a hláška
  ležela na y 2 396. Odkaz na detail je proto obyčejné `<a>` a layout správy
  dostal `KotvaPoNavigaci`, která doskočí i po přesměrování ze serverové
  akce. Platí to pro všechny dnešní návraty na kotvu (`#uznani`,
  `#stav-regaty`, `#termin-…`, `#p-…`).

**Etapa 2 postavená 11. 12. 2026.** Tab Kalendář je pryč, `/kalendar`
přesměruje na Regaty i s dotazem (`odkud=kalendar`, `druh=akce` otevře
komunitní akce). Regaty mají nahoře aktuální regatu (`oddilyRegat`
v `web/lib/regaty-k-zapisu.ts`), řádek Minule, rozbalené Další regaty se
sbalenou úpravou termínu a obrysovým „Potvrdit termín", zavřené „Odjeté
a zrušené regaty (n)", zavřené „Komunitní akce (n)" a patku se
zveřejněním ročníku za druhým klepnutím. Termín odjeté a zrušené regaty
je v patě okna s větou o upozornění; push při přesunu už server posílá
(`KalendarSprava.UpravAsync`, `Kalendar.JdeOPresun` — každá neplánovaná
regata). Vypsat je v dlaždici Vypsání závodu, pata Potvrdit ani Vypsat
nenabízí a místo nich řekne, kde jsou. Zrušení smí i pořadatel té regaty
(`Kalendar.SmiIPoradatel`, integrační test i na cizího pořadatele).
Tab Lodě nese `--ukon-lode`. Formulář po chybě i pravidla regaty v rozbalení
(5bcd9d2a, 033fedfc) přešly beze změny chování do `pole-regaty.tsx`.
Odchylky:
- **Zakládání stojí nad Dalšími regatami, ne nad aktuální.** Aktuální
  regata má být na 390 px vidět bez posunu; `tools/dotyk-webu` to teď
  hlídá (první řádek končí na y 478 z 844).
- **Barva jen v pruhu ročníku.** `li[data-polozka="lode"]` na ř. 2621 je
  veřejná sekce Lodě (startovní listina) a klíč `prihlasky` má i dlaždice
  Přihlášky v okně regaty. Obě zůstaly v barvě přihlášek; zelenou dostal
  jen pruh ročníku přes `data-patro="rocnik"`.
- **Odjeto (H4) se nestavělo**, zadání etapy ho nejmenovalo. Pata ho dál
  nabízí, plné tlačítko v posledním kroku Dne regaty zatím není.
- **Minulá regata v zavřeném oddílu není podruhé** — kdo je v řádku
  Minule, v počtu „(n)" chybí.
- Prázdné stavy tabu Lodě, které posílaly „do kalendáře", vedou na Regaty
  (po sloučení s etapou 3 bydlí v `prihlasky/page.tsx`).

**Etapa 3 postavená 10. 12. 2026.** Tab *Lodě* (`prihlasky/page.tsx`) je
jeden řádek na loď: celý řádek je odkaz s cílem 44 px, čekající loď má
„Schválit" vpravo na řádku, oddíly jdou po ose stavu a štítek stavu nese
stejná slova jako nadpis. Detail na `#lod-{id}` stojí na API přihlášek
a kapitánský oddíl (kdo k lodi patří, určit kapitána, historie rolí)
ukáže jen tomu, koho pustí kapitánské API; 403 schová jen ten oddíl.
Poslední oddíl je „Co se nedá vrátit". Tab *Kapitáni* zmizel, `/lode`
přesměruje na detail i s dotazem a kotvou a akce obou částí se vracejí
na `#lod-{id}`. Ověřeno proti mocku na 390 px jako správce i rozhodčí.
Odchylky:
- **Detail se otevírá pod řádkem lodi**, ne pod celým seznamem: kotva
  s `scroll-margin-top` nechá nad detailem vidět řádek se jménem, takže
  detail jméno neopakuje.
- **Přeřazení kategorie má jen druhé klepnutí.** Zaškrtávátko „Vím, že se
  přepočítají body" by bylo třetí potvrzení; formulář posílá `vim=ano`
  skrytě a akce ho dál vyžaduje.
- **Správce dostal vlastní popis tabu** („Schválit lodě do poháru, určit
  kapitána, přeřadit kategorii."), jinak by viděl popis rozhodčího.
- **Pořadatel celého ročníku se proti mocku vyzkoušet nedal**, mock takový
  účet nemá. Jeho cesta je táž jako rozhodčího bez kapitánů (zdenek),
  liší se jen tím, co vrátí API přihlášek.
- „Vrátit předání" zůstalo u přihlášky, ne v nevratném oddílu: předání
  vrací, je to druhé klepnutí bez červené jako dosud.

Za sezónu se smí odložit jen etapa 3. Když etapa 2 nebude hotová do ledna,
termíny se potvrdí ve starém Kalendáři a výhoda H2 (8 klepnutí místo 32) se
projeví až za rok.

## Co se nemění

- Okno regaty a jeho dlaždice. Mění se jen to, které kroky nabízí pata.
- *Co teď* jako první tab, *Novinky*, *Oprávnění*.
- Uznání jako zámek opravy uzavřené regaty („Vzít uznání zpět…"
  s důvodem). Oprava stojí +2 klepnutí proti dnešku, což odpovídá zadání.
- Model regaty: stav `Vypsany` se s vydáním dokumentu nesvazuje (H3).
- Filtr podle práv: pořadatel jedné regaty vidí jen svou (`jenSveZastavky`).
- Laděné obrazovky appky i tabule (AGENTS.md, body 7 a 8) se toho netýkají.

## Rozhodl Filip 10. 12. 2026

1. **Regatu ruší pořadatel, rozhodčí i správce.** Dnes server pouští
   zrušení jen rozhodčímu a správci (`Kalendar.KdoSmi`: `Zruseny` →
   `Role.Rozhodci`; `Prava.cs:88` nepustí pořadatele na požadavek
   rozhodčího). **Mění se server:** stav `Zruseny` povolit pořadateli té
   regaty i rozhodčímu, s testem práv. Patří do etapy 2, tlačítko zůstává
   v patě okna regaty s druhým klepnutím.
2. **Přesun termínu odjeté regaty upozornění rozesílat má.** Věta následku
   u formuláře v patě okna (H1) to proto musí říkat. Že server zapomene konec
   dne (`Kalendar.cs:309`), je samostatná vada mimo navigaci.
3. **Popis stavu `Vypsany` zůstává**, jak je.
4. **Aktuální regata je ta, která se právě odehrává, jinak nejbližší před
   námi.** Tím se bod 2 výš mění (moderátorský výklad):
   - nahoře je **jedna** regata. Dvě, jen když se jedou tentýž den nebo
     víkend;
   - pod ní ostatní budoucí regaty jako řádky **„Další regaty"**,
     nesbalené, protože na nich je lednové „Potvrdit termín" (H2);
   - minulé regaty jsou pod zavřeným oddílem **„Odjeté a zrušené regaty
     (n)"**. Výhrada 4 k názvu „Odjeté" padá: odjetá neuznaná regata už
     nahoře nezůstává, takže nadpis nelže. „Vyřízené" se nepoužije, protože
     neuznaná regata vyřízená není;
   - **hned pod aktuální regatou řádek „Minule"**: poslední odjetá regata
     (název, datum, kolik rozjížděk je venku), odkaz do jejího okna. Filip:
     *„může se někdo chtít podívat v týdnu, jak se o víkendu jelo, ale pole
     už se soustředí na regatu následující."* Je jen ke čtení, oprava jde
     dál přes uznání. Řádek se posune, jakmile se odjede další regata;
     ostatní minulé zůstávají v zavřeném oddílu;
   - **odjetá neuznaná regata musí zůstat úkolem v *Co teď***, dokud nejsou
     konečné výsledky. To byla podmínka 1 a 5 pro tuhle definici a bod 7 ji
     staví do etapy 1. Bez ní by po regatě nevedla k uznání žádná viditelná
     cesta.

## Co se při stavbě zapomene první

- **1 ergonomie:** kotva `#lod-{id}` (`lode/page.tsx:217`) je jeden řádek,
  který ušetří 3,3 obrazovky posunu na každé lodi. Patří do etapy 1.
  `tools/dotyk-webu` má hlídat, že **první** řádek horního oddílu Regat je
  na 390 × 844 vidět bez posunu.
- **2 design:** přejmenování `--ukon-kalendar` → `--ukon-lode` musí projít
  všemi bloky `globals.css` (ř. 6735–6737, 6745, 6754) i oběma pravidly
  `li[data-polozka="lode"]` (ř. 2621, 6765). Jinak tab nese barvu přihlášek
  dál a `kontrola-tokenu.py` spadne.
- **3 UX:** zkouška ve `web/testy/`, že `polozkyRocniku` nedá žádné roli tab,
  který API odmítne, a že každý úkon z tabulky v bodě 3 má aspoň jednu roli
  s cestou. Sloučené Regaty potřebují obě API, protože `ZastavkaVysledkyDto`
  o uznání neví.
- **4 jazyk:** 14 textů, které posílají „do Kalendáře", se přepíše v témže
  commitu, který tab ruší. Jména oddílů lodí jsou stejná v nadpisu,
  počítadle i štítku.
- **5 jachting:** odjetá neuznaná regata zůstává úkolem v *Co teď*, i druhý
  den a i u druhé regaty víkendu.
- **6 byznys:** akce po zápisu se vracejí na nové adresy a stará adresa
  přesměruje i s dotazem, v témže commitu.
- **7 psycholog:** hláška o odmítnutém zápisu musí přežít přesměrování.
  Každý zavřený oddíl nese počet a horní část má prázdný stav s větou.
- **9 rizika:** zkouška, která pošle odmítnutý zápis starou i novou cestou
  a čeká hlášku. Detail lodi stojí na API přihlášek a o tlačítkách rozhoduje
  odpověď API, ne výpočet práv ve webu. Pole `zpet=akce` se při přesunu
  nesmí ztratit, jinak se akce uloží jako regata poháru
  (`kalendar/akce.ts:74`).

## Zapsané nesouhlasy

- **3 UX k H4:** Odjeto chtěl v patě okna. Den regaty se otevírá jen ve
  dnech konání (`zavod/[zavod]/page.tsx:267–276`) a kdo se vrátí druhý
  den, krok nemusí najít. Většina to přehlasovala, protože server regatu po
  dvou dnech přepne sám. **Při stavbě ověřit**, že Den regaty jde otevřít
  aspoň do toho přepnutí, jinak vznikne úkon bez cesty.
- **1, 3, 6 k H1:** termín chtěli na jednom místě bez ohledu na stav
  regaty, tedy i u odjeté v zavřeném oddílu. Přehlasováni kvůli nevratnému
  pushi.
- **5 k H3:** svázat „vypsáno" s vydáním dokumentu považuje oborově za
  správné (pravidlo 89.2(a)). Odloženo po sezóně, není zahozené.
- **1 ke shodě 2:** „celý tab na jeden displej" platí jen pro data mocku.
  V lednu bude nahoře osm plánovaných regat. Proto se hlídá první řádek,
  ne celý oddíl.
- **2 k byznysu:** výměnu tokenů tlačítek odložit nejde u nového tlačítka
  „Potvrdit termín", to má mít správný obrys od prvního commitu.
