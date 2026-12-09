# 9-rizika — kolo 1

Srozumitelnost čtu jako bezpečnostní otázku: obrazovka, které „se nedá
pochopit", je obrazovka, ze které si rozhodčí za šera vyčte *„všichni jsou
venku v pořádku"* nebo *„všichni jsou v přístavu"*, aniž by to data tvrdila.
Největší riziko tu není nevratný úkon, ale **věta, kterou obrazovka neřekne,
a člověk si ji domyslí**.

## Co je dobře

1. **Loď bez polohy v přehledu je, nechybí.** `PolohySprava.cs` ř. 486–507
   vrací celé pole z účastí a loď bez bodu jako `Nedostupna`; `zive.tsx`
   ř. 323–325 to drží výslovně. Na otázku „mlčí někdo?" se tak dá odpovědět
   — tichý úbytek řádku by byl nejhorší možná chyba.
2. **Výpadek nesmaže obrazovku** (`zive.tsx` ř. 169–172) a chybějící snímek
   se nevydává za prázdnou vodu (`panel.tsx` ř. 117–137). Správný směr:
   stará data s varováním lžou méně než prázdno.
3. **Zámek nastavení po rozpravě drží server, ne formulář.**
   `NastaveniEndpoints.cs` ř. 84 a `NastaveniSprava.cs` ř. 88–94: po zámku
   jen rozhodčí, jen zúžit, s důvodem, a změna se zapisuje (ř. 103–107).
   To je doklad ke sporu „vy jste nás viděli".
4. **POST → přesměrování** u všech zásahů (`akce.ts` ř. 21–24); obnovení
   stránky rozpravu nepošle podruhé.
5. **Zpráva se stahuje, nemaže** (`page.tsx` ř. 482–483, 574–589) —
   vyvěšené jde doložit.

## Co je špatně

1. **Při výpadku obnovy řádky dál tvrdí „hlásí se · před 8 s".**
   - **Nález** — `zive.tsx` ř. 183: `ted` je čas serveru **z posledního
     úspěšného snímku**. Když obnova selže (síť na člunu, vypršelé sezení —
     `snimek/route.ts` vrací 502 na cokoliv včetně chybějícího tokenu,
     `lib/polohy.ts` ř. 39–40), `ted` zamrzne, `predJakDlouho` (ř. 350) ukazuje
     pořád totéž stáří a obrys i stav (ř. 343, 351) zůstanou „hlásí se".
     Jediná stopa je dovětek „obnovení se nedaří, data jsou starší" (ř. 236)
     bez údaje, o kolik.
   - **Proč to vadí** — po deseti minutách bez signálu ukazuje obrazovka celé
     pole zeleně a čerstvě. Přesně z tohohle stavu se rozhoduje „je ještě
     někdo venku?". Tiché selhání v nejhorším místě.
   - **Návrh** — stáří počítat proti hodinám prohlížeče posunutým o odchylku
     zjištěnou při posledním úspěchu, a při selhání obnovy přepnout celý
     přehled do stavu „data z 10:42:05 — před 6 min" (velké, nahoře, nad
     flotilou), řádky převést na „neznámo", ne nechat „hlásí se".

2. **„Nehlásí se" slévá pět různých situací, z nichž jedna je nouze.**
   - **Nález** — `PolohySprava.cs` ř. 500–534 dá `Nedostupna` lodi, která
     nemá klíč, má jen odepnuté klíče, má vybitý telefon, ještě nevyplula,
     nebo vzdala a jede domů. Tabulka (`zive.tsx` ř. 55–59, 351) to vypíše
     jedním slovem. Kdo je bez telefonu, je až v oddílu na 2 306 px
     (`page.tsx` ř. 464–469); vzdání na tracker nedoteče vůbec (zadání,
     *Co data umějí*).
   - **Proč to vadí** — „mlčí loď, která byla před chvílí na vodě" je jediný
     stav, kvůli kterému se vyjíždí člunem. Utopený mezi „nemá telefon"
     a „odepnuto pořadatelem" ho rozhodčí přestane brát vážně (dojem: po
     třetím falešném „nehlásí se" se na sloupec přestane dívat).
   - **Návrh** — přehled pole skládat ze dvou zdrojů a rozlišit stav
     **„ztratila se"** (měla polohu v tomto okně, teď `Nedostupna`, nemá
     dojezd ani kód) jako jediný výstražný, s piktogramem i slovem; „bez
     telefonu", „odepnuto" a „vzdala/v cíli" jako klidné stavy. Na to je
     potřeba do snímku přidat příznak „v okně už hlásila" a z rozjížďky
     dojezdy/kódy — server, ne web.

3. **Uzavřít den smí na serveru i rozhodčí; Z3 drží jen schované tlačítko.**
   - **Nález** — `OknaEndpoints.cs` ř. 84–95 kontroluje `SmiAsync`
     (ř. 105–108) = pořadatel **nebo rozhodčí**; popis endpointu (ř. 40–42)
     to říká taky. Omezení „jen pořadatel" (Z3, 6. 12.) je jen v
     `page.tsx` ř. 151 a 227.
   - **Proč to vadí** — kontrola práv ve webu není kontrola práv. Druhý
     klient (appka, skript s tokenem, budoucí obrazovka) den zavře
     a zaznamenávání se zastaví i lodím, které jsou ještě venku.
   - **Návrh** — `UzavriAsync` kontrolovat proti `Role.Organizator`
     regaty, s integračním testem, že rozhodčí bez té role dostane 403.

4. **Uzavření dne je jedno klepnutí a zahodí, co z něj vyšlo.**
   - **Nález** — `page.tsx` ř. 228–235 jeden `submit` bez druhého klepnutí;
     `akce.ts` ř. 62–66 z odpovědi bere jen `stav` a pole `zbylo` (rozjížďky,
     které pořád „běží", nedokončené trasy — `OknaEndpoints.cs` ř. 43–46)
     zahodí. Hláška je jen „Závodní den uzavřený" (`page.tsx` ř. 167).
   - **Proč to vadí** — mezera v záznamu se už nedoplní (telefon bez okna
     nesbírá, `akce.ts` ř. 37–38), takže omyl na člunu je nevratná ztráta
     dat k protestu. A `zbylo` je přesně to upozornění, které API psalo pro
     tuhle chvíli — dnes se nikdo nedozví, že rozjížďka zůstala otevřená.
   - **Návrh** — uzavření přes `druhe-klepnuti.tsx` s větou následku
     včetně počtu lodí, které se v posledních 5 min hlásily z vody
     („3 lodě jsou ještě venku"), a `zbylo` vypsat po přesměrování.

5. **„Odepnout ze sledování" je globální přepínač klíče, ne regaty.**
   - **Nález** — `KliceSprava.cs` ř. 262–270 mění `KlicLodi.Sleduje`;
     klíč patří lodi (`KlicLodi.cs` ř. 33), ne regatě. Telefon si ho sám
     přepne zpátky (`KliceEndpoints.cs` ř. 57, `KliceSprava.cs` ř. 209–214)
     a nic jiného ho nevrací. Tlačítko je v `page.tsx` ř. 437–439 jedním
     klepnutím, stejné váhy jako připnutí.
   - **Proč to vadí** — (a) překlep na člunu vypne záznam lodi na vodě a v
     přehledu to vypadá jako vybitý telefon (nález 2); body z té doby nejsou.
     (b) Odepnutí přežije regatu a na příští zastávce loď „nehlásí se", aniž
     by kdo věděl proč. (c) Pořadatel si myslí, že telefon odstavil, a posádka
     ho zapne zpátky.
   - **Návrh** — u odepnutí ukázat, že platí i pro další regaty, dokud ho
     nikdo nepřipne, a stav „odepnuto (kým, kdy)" vynést do přehledu pole.
     Rozsah na regatu je změna modelu — otázka pro Filipa, ne pro tuhle revizi.

6. **Pořadatel jedné zastávky natrvalo zničí klíč, který lodi slouží celý rok.**
   - **Nález** — `OdeberVRegateAsync` (`KliceEndpoints.cs` ř. 177–191)
     pustí pořadatele té regaty nebo rozhodčího; `OdeberAsync`
     (`KliceSprava.cs` ř. 336–345) klíč zruší pro všechny regaty a ročníky.
     Na obrazovce je to `details` + „Opravdu odebrat" (`page.tsx` ř. 443–455),
     vlastní vzor místo `druhe-klepnuti.tsx`.
   - **Proč to vadí** — rozsah práva (jedna regata) je užší než rozsah
     následku (loď napořád). Kapitán se to dozví až na další zastávce.
   - **Návrh** — odebrání z obrazovky dne regaty vypustit; zůstane
     odepnutí (vratné) a odebrání u kapitána v *Moje lodě*. Kdyby zůstat
     muselo, pak přes `druhe-klepnuti.tsx` s větou „zruší klíč lodi i pro
     další regaty".

7. **„X z Y lodí má spárovaný telefon" počítá i odepnuté klíče.**
   - **Nález** — `page.tsx` ř. 403–412: `zive` = neodebrané, bez ohledu na
     `sleduje`. Loď s jediným odepnutým telefonem se počítá jako připravená.
   - **Proč to vadí** — číslo odpovídá na „má celé pole tracker?" (ř. 382–384)
     a odpovídá optimisticky. Stejně tak „naposled se ozval" a seznam se
     načtou jednou (zadání, *Co data umějí*) a stránka to nepřizná.
   - **Návrh** — počítat jen sledované klíče a u celého seznamu napsat
     „stav z 10:31" (čas načtení stránky).

8. **Podvržená poloha se rozhodčímu ukáže jako pravá.**
   - **Nález** — bod nese `Podvrzeny` (`TrasySprava.cs` ř. 184), snímek ho
     nepřenese (`PolohySprava.cs` ř. 537–540). Čas bodu se proti hodinám
     serveru nekontroluje (ř. 182) a záporné stáří je „čerstvé"
     (`PolohySprava.cs` ř. 546–549, web ořízne na 0 s, `zive.tsx` ř. 26).
   - **Proč to vadí** — falešná poloha (mock location, appka pro „lepší
     trasu") je přesně to, co se v protestu a při pátrání nesmí brát za
     skutečnost. Dojem: v praxi vzácné, ale nedá se to poznat vůbec.
   - **Návrh** — příznak podvržení a bod „z budoucnosti" vynést do snímku
     a v přehledu je ukázat jako „poloha nedůvěryhodná", ne jako „hlásí se".

9. **Rozprava je jedno klepnutí, které zamkne nastavení a začne sbírat polohy.**
   - **Nález** — `page.tsx` ř. 247–262; nastavení „Co je vidět" stojí nad
     ním jako samostatný formulář s vlastním „Uložit" (ř. 324–373).
     Neuložená změna checkboxu se rozpravou ztratí a zamkne se výchozí.
   - **Proč to vadí** — nevratné (rozšířit už nejde, `NastaveniSprava.cs`
     ř. 88–89) a osobní polohy začnou téct. Kdo otevře den, nevidí, co právě
     zamyká.
   - **Návrh** — rozprava přes druhé klepnutí, ve kterém věta následku
     vyjmenuje uložené nastavení („Posádky uvidí jen sebe, ven nic —
     zamkne se").

## Co bych potřeboval vědět

- **Filip:** má odepnutí platit pro regatu, nebo pro klíč napořád? Dnes
  platí napořád a obrazovka tvrdí opak (nález 5).
- **Filip:** smí pořadatel zastávky rušit klíče lodí? Navrhuji ne (nález 6).
- **5-jachting:** kdy rozhodčí loď prohlásí za „ztracenou" — po kolika
  minutách mlčení po poslední poloze na vodě? Z toho práh stavu z nálezu 2.
- **3-ux:** jak ukázat „data z 10:42, před 6 min" tak, aby to přebilo
  zelenou flotilu, a ne bylo dovětkem (nález 1)?
- **7-psycholog:** stačí jeden výstražný stav, nebo i ten se po falešných
  poplaších začne přehlížet?
- **2-design:** stav „neznámo / nedůvěryhodné" potřebuje vlastní tvar,
  nejen šedou.

## Čeho se nedotýkám

- Pořadí oddílů, osa dne a co je „tlačítko tahu" — `3-ux`, `1-ergonomie`.
  Za sebe jen: nevratné úkony (uzavření, odebrání, rozprava) nesmějí být
  tlačítkem tahu bez druhého klepnutí.
- Názvy stavů a jméno obrazovky — `4-jazyk`.
- Barvy, kontrast, piktogramy — `2-design`.
- Co rozhodčí sleduje na vodě a jak se tomu říká — `5-jachting`.
- Veřejný výdej (`SpoctiVenAsync`) a tabule — beru jako hotové; tady jen
  tolik, že přepínač „živý přenos ven" je osobní data ven a patří do věty
  následku rozpravy (nález 9).
- Obrazovku jsem za běhu neměřil; čísla 390 pt beru ze zadání.
