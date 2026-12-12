# Sailwave × Orlický pohár

Posudek 12. 12. 2026. Zdroje o Sailwave jsou **jen stránky prodejce**
(nezávislou recenzi jsem nečetl); stránky `/features`, `/download` a `/faq`
vracely 500/403. O poháru píšu z kódu v tomhle repozitáři.

Zkratky zdrojů:
[W] https://sailwave.com/ ·
[N] https://sailwave.com/category/news ·
[R] https://sailwave.com/category/sailwave (vydání) ·
[L] https://sailwave.com/locale-library ·
[D] https://sailwave.com/devices-operating-systems-can-run-sailwave

## 1. Verdikt

**Doplněk, ne hrozba: Sailwave je desktopová kalkulačka výsledků pro jednoho
zapisovatele u stolu, pohár je provoz celého závodního dne v telefonu a na
webu — hrozba nízká, s výchozím odhadem „vysoká" nesouhlasím.**

Vysoká by byla jen tehdy, kdyby se pohár soudil podle bodování. Tam je
Sailwave opravdu silnější (handicapy, formáty, osvědčení na MS). Jenže
bodování je u poháru nejmenší kus práce a pro ~15 lodí bez přepočtu
(line honours, `docs/PLAN.md`, oddíl *Handicap*) je hotové a ověřené proti
sešitu rozhodčího. Pořadatel, který by Sailwave vzal, by přišel o všechno
ostatní a zapisoval by do Windows aplikace v angličtině.

## 2. Funkce vedle sebe

| Funkce | Sailwave | Pohár |
|---|---|---|
| Přihlášky | online ne; import čísel plachet z CSV [R], „Sail Number Wizard" [W] | online přihláška do ročníku i na zastávku (`web/app/serie/[slug]/zavody/[zavod]/prihlaska/`), rozhodnutí kapitánovi pushem i mailem |
| Prezence | nenalezeno [W][D] | karta přihlášek „přihláška → zapsaná → na místě", kapitán u stolu (`Features/Lode/KapitanUStolu.cs`) |
| Tracking | žádný [W]; jen CSV z TracTracu (nástroj z 11/2026) [N] | z telefonů posádek, živá mapa, kontrola trackerů před procedurou (`app/src/app/tracker/`, `lib/lode-na-vode.ts`) |
| Start / odpočet | nemá; Android appka třetí strany DSRC exportuje do Sailwave [N] | odpočet podle ZPJ 26 s hlasem a klaksonem, odložení, odvolání (`app/src/components/odpocet.tsx`) |
| Cíl a dojezdy | ruční zápis míst/časů, import časů z CSV [W] | klepání v cíli s časem, návrh z trasování, dva zapisovatelé a jejich porovnání (`…/[cislo]/cil`, `…/porovnani`) |
| Bodování a škrty | nízkobodové, flights, kvalifikace a finále, medal race; „plně v souladu s ZPJ dodatek A" — tvrzení prodejce [W] | dvě stupnice (závod od 1, seriál od 0), škrty, dělení shody v cíli podle A7, rozstřel seriálu, verze pravidel (`Features/Bodovani/`); drží `SerieTests` proti `data/2026-poradi-rozhodci.json` |
| Handicapy | PY, NHC, PHRF, IRC, ECHO, vlastní vzorce a další [W] | **nemá** — jede se bez přepočtu; `HandicapKoeficient` je jen v plánu |
| Protesty | nenalezeno [W] | podání z telefonu v protestním limitu, příloha, rozhodnutí komise, tresty za jízdy (`Features/Zavody/Protesty.cs`) |
| Kódy | NSC přidáno 2.28.11 [R]; ostatní jmenovitě neověřeno | DNF DNS DNC OCS DSQ RET RDG ZFP UFD BFD DNE (`Zavod.cs`, `KodVysledku`) |
| Veřejné výsledky | HTML ze šablon, FTP/SFTP upload, tisk, Word, Excel, e-mail [W]; SFTP s SSH-2 nejde, oprava za 295 $ odložená (9/2026) [N] | živý web renderovaný serverem; `@media print` v `globals.css` (co pokrývá, neověřeno) |
| Tabule / přenos | nemá | tabule s karuselem a souboji (`…/tabule/`) |
| Replay | nemá | zrychlená přehrávka dojeté rozjížďky na tabuli (`tabule/zaznam/[cislo]/route.ts`) |
| Deník a plavby | nemá | nemá — záznam běží jen v okně regaty (PLAN, *Kdy smí záznam vůbec běžet*) |
| Push | nemá | ano, i „déšť do hodiny" z radaru (`Features/Pocasi/`) |
| Offline | celý program běží bez sítě, jen upload potřebuje internet [D] | appka zapisuje přes frontu a dohraje (`app/src/lib/outbox.ts`); web a výpočet potřebují server |
| Čeština | locale soubory; seznam 12 jazyků **bez češtiny** (stav 12/2025) [L] | rodná, včetně slovníku pravidel |
| Platforma | 32bit Windows; Linux a Intel Mac přes Wine, Apple Silicon přes Parallels, telefon ne [D][W] | web, iOS, Android |
| Cena | zdarma, s povinným odkazem na Sailwave v patičce výsledků [W] | provoz v rozpočtu hračkárny ~5 €/měsíc (`Features/Naklady/`), autorova práce zdarma |
| Otevřenost dat | soubor lokálně; CSV import, export World Sailing XML, RYA, Y&Y, Irish Sailing [W]; formát `.blw` ani API nepopsané (neověřeno) | veřejné čtecí API s CORS a OpenAPI; **export souborem nemá**, import ročníku JSONem ano (`Features/Import/`) |
| Zralost | od roku 2001, MS a mistrovství [W]; verze 2.38.2-1 z 5/2025 [R] | první ročník v provozu 2027, nanečisto 2026 |

## 3. Co mají oni a my ne

- **Handicapy a exotické formáty** (flights, medal race, round robin).
  Pohár to nepotřebuje: tři kategorie bez přepočtu, rozhodčí nic jiného
  nechtěl. Kdyby přišel yardstick, je to jedna funkce (PLAN, *Handicap*),
  ne důvod přecházet.
- **Prověřenost.** Sailwave počítal mistrovství světa; náš výpočet stojí
  na jednom sešitu jednoho rozhodčího. To je jediný bod, kde je
  konkurent skutečně cenný — jako nezávislá kontrola.
- **Odeslání výsledků svazům** (World Sailing, RYA). Pohár není pod svazem
  (`Protesty.cs`: odvolání k ČSJ odpadá), takže ne.
- **Plný offline.** Na Orlíku je signál; appka má frontu. Nepotřebujeme.

**Export do Sailwave / import ze Sailwave.** Technicky to jde jedním
směrem: Sailwave umí „Import sail numbers from CSV" [R] a „Import Results
from CSV" [N], takže CSV s lodí, kategorií a pořadím či kódem po rozjížďkách
by se do něj nahrát dalo. Přesné sloupce, které čeká, jsem neověřil.
Opačně (ze Sailwave do poháru) nemá smysl: formát `.blw` není popsaný a
jediný, kdo by ho přinesl, je rozhodčí z jiné soutěže.
**Stojí to za to jen jako vedlejší produkt obecného CSV exportu**, ne jako
integrace. Rozhodčí si CSV otevře v Excelu (to je hlavní užitek) a kdo
chce nezávislou kontrolu bodování, nahraje ho do Sailwave.

## 4. Co máme my a oni ne

- **Celý den regaty, ne jen výsledek.** Přihláška, prezence, start, cíl,
  protest a vyhlášení jsou jedna data; Sailwave začíná až u papíru s
  pořadím, který mu někdo opíše.
- **Dva zapisovatelé a porovnání**, revize sady proti přepsání staršími
  daty, podpis rozhodčího a brána uznání. V Sailwave je pravda to, co
  napíše jeden člověk do svého souboru.
- **Tracking, mapa, tabule, replay a push** — Sailwave nemá nic z toho.
- **Česky a v telefonu.** Pořadatel ani rozhodčí nepotřebují Windows,
  Wine ani anglické menu.
- **Pravidla seriálu Orlíku přesně**: bonus 24hodinovky
  (`Zavod.PosunDoSerie`), body za neúčast podle přihlášených, rozjížďky
  mimo pohár (Izolepa), verze pravidel, aby oprava nepřepsala vyhlášený
  ročník. V Sailwave by to šlo jen ručně nebo vlastními vzorci.
- **Výsledky živě**, bez FTP a bez povinné reklamy v patičce.

## 5. Co převzít

1. **CSV export výsledků regaty** — loď, kategorie, po rozjížďkách pořadí,
   čas, kód; body závodu. Webová cesta vedle výsledků,
   `web/app/serie/[slug]/zavody/[zavod]/vysledky/csv/route.ts`, nad
   veřejným API (`web/lib/api.ts`), odkaz na stránce výsledků. Odhad
   **půl dne** včetně testu. Plní „otevřenost dat", dá rozhodčímu Excel
   a mimochodem i vstup do Sailwave.
2. **Jednorázová křížová kontrola bodování v Sailwave** — Filip nebo
   rozhodčí nahraje export ročníku 2026 a porovná pořadí. Žádný kód,
   **1–2 hodiny** na Windows stroji; přípravou je bod 1. Rozdíl by
   ukázal buď naši chybu, nebo místo, kde pravidla Orlíku vědomě
   odbočují od dodatku A — obojí stojí za zápis do PLAN.
3. **Šablona tiskové listiny pro vývěsku** — Sailwave publikuje tisk
   jako hlavní výstup. U nás `@media print` existuje; stálo by za to
   ověřit, že výsledky regaty vytisknou čistou listinu na A4 se
   jménem regaty a podpisem. Odhad **pár hodin**; místo
   `web/app/globals.css` a stránka výsledků.

**Doporučuji bod 1.** Je nejlevnější, má užitek i bez Sailwave a otevírá
bod 2.

## 6. Rizika a otevřené otázky

- **Rozhodčí zná Sailwave.** Kdyby ho rozhodčí z jiné soutěže považoval za
  standard, bude chtít výsledky „jako ze Sailwave". Neověřeno, jestli ho
  někdo v ČR na vnitrozemských seriálech používá.
- **Tvrzení o dodatku A** je marketing prodejce; pokud bychom Sailwave
  brali jako arbitra, platí to jen pro standardní A, ne pro pravidla
  Orlíku (bonus 24 h, neúčast).
- **Čeština**: v knihovně locale chybí [L]; existence soukromého českého
  překladu neověřena.
- **Formát importu CSV** do Sailwave (sloupce, kódování, oddělovač)
  neověřen — stránky s dokumentací vracely chybu.
- **Nová verze**: poslední ověřené vydání 2.38.2-1 (5/2025) [R]; beta
  stránka nečtena. Webová verze existuje jen jako placený vlastní server [D].
- **Nezávislé recenze** nečteny; slabiny výše (Windows, SFTP, ARM) jsou
  z vlastních stránek prodejce [N][D].
