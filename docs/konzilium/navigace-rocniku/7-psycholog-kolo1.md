# 7-psycholog — kolo 1

Měřeno 10. 12. 2026 na náhledu `localhost:3086`, šířka 390 px, výška okna
844 px, správce (`op_token=filip`), ročník `2026-nanecisto`, den regaty
(Zkušební regata se jede). Výšky stránek jsou `scrollHeight` v iframe 390 px.

## Co je dobře

1. **Co teď už mluví slovesy, ne místy.** Úkoly zní „Vyřídit přihlášky —
   Zkušební regata" (→ `/prihlasky/zkusebni-regata`) a „Schválit lodě do
   poháru" (→ `/prihlasky`). Člověk nemusí vědět, *kde* věc bydlí, stačí vědět,
   *co* má udělat. Hlavní práce s pamětí je tím z pruhu sejmutá a sloučení tabů
   tenhle vstup nijak neohrožuje.
2. **Okno regaty drží jednu regatu jako jeden svět.** Den regaty ukazuje jen
   tu dnešní, po krocích, s „čeká se na CASSIOPEIA, DEPRESSO, M1". Přesně to
   zadavatel popsal: běžná práce je jedna aktuální regata. Tohle je vzor, kam
   má navigace člověka dostat co nejdřív.
3. **Nevratné úkony mají druhé klepnutí s větou následku** (např. „Skrýt
   ročník…" v Kalendáři vypíše, co veřejné stránky přestanou ukazovat). Pod
   tlakem to je to, co člověka zastaví, ne barva tlačítka.
4. **Pruh se počítá z práv** (`co-smim.ts` 195–360). Dobrovolník nevidí taby,
   které by mu odmítl server. Méně položek, které „nejdou", znamená méně
   naučené nedůvěry k celé správě.

## Co je špatně

### 1. Dnešní regata je pod přehybem, minulé uzavřené jsou na ráně
- **Nález** — Na *Regatách* začíná řádek Zkušební regaty (ta, která se *dnes
  jede*) na y = 957 px, tedy pod prvním displejem (844). Na *Zápisu výsledků*
  na y = 1136. Nad ní stojí osm odjetých regat, sedm z nich „venku". Každý
  z těch řádků na Zápisu výsledků vede rovnou do rozjížděk
  (`/vysledky/jarni-vitr` …), tedy k opravě uzavřené regaty.
- **Proč to vadí** — Doplnění zadavatele: oprava minulé regaty je zásah
  nestandardní, „určitě ne takhle na ráně". Psychologicky je horší než
  počet scrollů to, že **první, co pořadatel v den regaty uvidí, je seznam
  minulosti**: musí přečíst osm řádků a osm z nich vyloučit („tohle ne,
  tohle ne…"), než najde svou. To je osm položek v pracovní paměti v chvíli,
  kdy má v hlavě start. A obrazovka mu tím říká „vyber si regatu", přestože
  žádnou volbu nemá — chce tu dnešní. Kdo pod tlakem klepne o řádek vedle,
  je v rozjížďkách uzavřené regaty a nic ho nezastaví.
- **Návrh** — Seznam regat ročníku řadit podle *aktuálnosti*, ne data:
  nahoře regata, která běží nebo je nejblíž (a ta, u které „čeká na tebe"),
  odjeté a uznané sbalit do jednoho `<details>` „Odjeté regaty (7)". Nepřidává
  obrazovku ani krok k běžné práci; krok navíc dostane jen výjimka, a to je
  přesně zadání.

### 2. Zápis výsledků jako tab učí, že se výsledky dělají „v ročníku"
- **Nález** — Tab je rozcestník (`vysledky/page.tsx`, 117 ř.): 1,6 displeje
  seznamu regat, jediná informace navíc „1 rozjížďka k revizi" u Izolepy.
  Tatáž informace stojí na *Regatách* („čeká na tebe") i v *Co teď* („Opravit
  vrácené výsledky — Izolepa").
- **Proč to vadí** — Tři místa, kde člověk najde tentýž úkol, nevedou k jistotě,
  ale k otázce „je to totéž, nebo jsou to tři různé věci?". Kdo jednou zjistí,
  že jsou to stejné řádky, přestane číst všechny tři. A tab se jménem úkonu
  (Zápis) slibuje místo pro zápis, ale dodá výběr regaty — slib a dodávka se
  rozcházejí a to podkopává důvěru i v ostatní jména.
- **Návrh** — Tab zrušit, adresu přesměrovat na *Regaty*. Fronta rozhodčího
  („k revizi", „čeká na uznání") už žije v *Co teď*; řádek regaty vede do
  okna regaty, kde dlaždice *Rozjížďky* je. Oprava uzavřené regaty zůstane
  možná přes sbalené „Odjeté regaty" → okno regaty → Rozjížďky.

### 3. Sloučení Přihlášek ročníku a Lodí s kapitány: dvě dlouhé stránky
- **Nález** — *Přihlášky ročníku* mají 6207 px = **7,4 displeje**, 81
  formulářů, 77 `<details>`, u každé z 34 lodí v poháru tlačítko
  „Deaktivovat …". *Lodě a kapitáni* mají 2873 px = 3,4 displeje, 36 řádků,
  všechny „bez kapitána · čeká". Prostý slepenec by dal ~10,8 displeje
  téhož seznamu lodí.
- **Proč to vadí** — Sloučit dvě obrazovky je pro paměť úleva jen tehdy,
  když z nich vznikne **jeden seznam s jedním řádkem na loď**. Dvě sekce pod
  sebou jsou horší než dva taby: tab aspoň říká „jsi v jiném režimu", sekce
  na 11 displejích ne. Navíc dnes každý řádek nese nevratný úkon
  (Deaktivovat) hned vedle běžných — u dlouhého seznamu roste šance na
  záměnu řádku. A „čeká" u všech 36 lodí znamená, že slovo „čeká" přestává
  nést informaci; ve sloučeném pohledu by se smíchalo s „čeká na schválení"
  (1 loď), které informaci nese.
- **Návrh** — Sloučit do jednoho seznamu lodí, kde řádek ukazuje jen stav
  (v poháru / čeká na schválení / k doplnění / deaktivovaná, a kapitán ano/ne)
  a **všechny úkony včetně Deaktivovat bydlí až v detailu lodi**
  (`?lod=` už existuje). Nahoře jen to, co opravdu čeká na člověka. „Bez
  kapitána" nepsat jako „čeká", je to podle textu stránky normální stav.

### 4. Po sloučení musí být vidět, že nic nezmizelo
- **Nález** — Kalendář nese 12 formulářů na 3,2 displeje (nová regata
  a akce, Skrýt ročník, Odjeto, Uložit termín…). Přechod Kalendář → Regaty
  přesouvá úkony na obrazovku, která byla dosud jen ke čtení (0 formulářů).
- **Proč to vadí** — Člověk, který chodí do Kalendáře rok, se vrátí po
  přestávce (dobrovolník, sezóna) a najde jiný pruh. Chování při nejistotě
  je předvídatelné: nejdřív hledá staré slovo, pak usoudí „zrušili to", pak
  napíše Filipovi, nebo úkon neudělá. Přesměrování adresy pomůže jen tomu,
  kdo má záložku; kdo klikal v pruhu, staré slovo už nevidí nikde.
- **Návrh** — Na cílové obrazovce po přesměrování ze staré adresy jedna věta
  na jednu sezónu: „Kalendář je teď tady: novou regatu založíš tlačítkem
  níž." Bez obrazovky navíc, jen proužek nad obsahem, který zmizí s další
  sezónou. Totéž pro `/lode` → sloučený seznam.

### 5. Dva různé počty lodí jednoho seznamu
- **Nález** — *Lodě a kapitáni*: „Čeká 36 lodí". *Přihlášky*: v poháru 34,
  čeká 1, k doplnění 1, deaktivovaná 1 (= 37). Dojem: mock, ale tvar je
  skutečný — dvě stránky počítají jiný výsek.
- **Proč to vadí** — Ve sloučeném tabu stojí čísla vedle sebe. Nesedící
  součet je pro správce první důkaz, že „něco zmizelo", a od té chvíle
  přepočítává ručně. Důvěra se ztrácí na čísle, ne na rozvržení.
- **Návrh** — Sloučený tab má jedno počítadlo v jedné osě (stav přihlášky)
  a kapitánství jako vlastnost řádku, ne druhý počet.

## Co bych potřeboval vědět

- **1-ergonomie:** kolik klepnutí dnes stojí oprava výsledku uzavřené regaty
  a kolik po sbalení odjetých regat — chci, aby výjimka byla o jeden krok
  dražší, ne o tři.
- **3-ux:** dlaždice *Vypsání* v okně regaty už existuje. Pokrývá všechno,
  co pořadatel jedné regaty dělá v Kalendáři (termín, údaje, Odjeto)? Pokud
  ano, podmínka ze ZAVER 12. 11. bod 1 je splněná a Kalendář lze zrušit bez
  ztráty cesty.
- **9-rizika:** souhlasíte, že Deaktivovat patří do detailu lodi, ne do
  řádku seznamu?
- **5-jachting:** myslí rozhodčí v praxi „regatu", nebo „výsledky"? Rozhodne
  to, jestli fronta rozhodčího v *Co teď* stačí, nebo potřebuje vlastní jméno.
- **Filip:** chodí do správy i někdo, kdo ji otevře jednou za sezónu? Pro něj
  je přechodová věta (bod 4) nutná; pro denního uživatele zbytečná.

## Čeho se nedotýkám

Jmen tabů a slova „Přihlášky" (4-jazyk), vizuální hierarchie karty lodi
a regaty (2-design), počtu klepnutí (1-ergonomie), práv serveru po přesunu
a bezpečnosti nevratných úkonů do hloubky (3-ux, 9-rizika), pořadí prací
(6-byznys).
