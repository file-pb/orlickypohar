# psycholog — kolo 1

Měřeno 7. 12. 2026 na produkci na šířce 390 pt, bez odesílání. **Produkce
běží `fb1754ab`** (`/verze`), záplata `a5de9cbc` s blokem *Ještě nemáš účet?*
tam ještě není. Na produkci je místo ní věta „Odkaz e-mailem zatím nechodí“.
Záplatu proto posuzuji podle kódu (`web/app/prihlaseni/login/page.tsx`).

Měřítko: nejistý nováček si nic nestuduje. Vezme nejbližší tlačítko, které
se trochu hodí, nebo odejde a za chybu si dá vinu sám.

## Typy příchozích

| Typ | S čím přichází | Co chce (a čeho se bojí) | Účet? |
|---|---|---|---|
| Fanoušek, rodina posádky | odkaz z WhatsAppu nebo FB | výsledky nebo mapu; bojí se, že po něm web bude chtít registraci | ne |
| Člen posádky, poprvé | QR z papíru nebo kód od kapitána, **pod časem** (kód platí 15 min) | „připojit se“; neví, co tím na sebe bere | dnes ano, ale nemá ho kudy založit |
| Člen posádky, bez kódu | slyšel „přidej se v appce“ | najít svou loď; bojí se, že udělá něco za kapitána | totéž |
| Nový majitel lodi | doporučení, Google | vědět, jestli „smí“ a k čemu se zavazuje, **než** začne vyplňovat | ano, s přihláškou |
| Loňský kapitán | záložka, výzva od Miloše | přihlásit loď znovu; čeká, že ho web pozná | má účet |
| Rozhodčí, pořadatel | pozvánka od správce | dostat se ke své práci; bojí se, že na něco omylem klepne | má účet |

## Co je dobře

1. **Otevřený odkaz nic neudělá.** `/pripojeni` kód předvyplní a čeká na
   klepnutí (`page.tsx`, komentář nahoře). Kdo načte QR „na zkoušku“, nemá
   za co se stydět, a strach ze závazku tím odpadá u kořene.
2. **Rozepsaná práce přežije přesměrování.** Kód je v cookie
   (`akce.ts:21`), u přihlášky stojí „vyplněná loď počká“. Pracovní paměť
   nováčka je na telefonu nejslabší místo a tohle ji šetří.
3. **„Nic nemusíš, rozhodčí přihlášku posoudí“** (`slovnik-kapitana.ts:41`).
   Je to přesně ta věta, kterou člověk po odeslání potřebuje: že čekání je
   v pořádku a že nic nepokazil.
4. **„Do té doby k lodi nepatříš“** u žádosti. Říká pravdu o stavu dřív, než
   si to člověk domyslí jinak. Zklamání předem je levnější než zklamání potom.
5. **V záplatě výslovné svolení „Účet nepotřebuješ“.** Fanoušek, kterého
   tlačítko *Přihlásit* znejistí, dostane povolení odejít. Ale až když se
   na přihlašovací stránku dostane (viz špatně, bod 3).

## Co je špatně

### 1. Na nepřihlášeného, který žádá o loď, web křičí „Přihlášení vypršelo“
- **Nález** — `/pripojeni`, blok *Kód nemáš?*: nepřihlášený vybere loď, napíše
  vzkaz kapitánovi a klepne *Požádat o připojení*. `pozadejOLod` bez tokenu
  vrátí „Přihlášení vypršelo. Přihlas se prosím znovu.“
  (`web/lib/pripojeni.ts:170`). Stránka přitom předem nikde neřekla, že je
  přihlášení potřeba, a vzkaz se ztratí (`akce.ts`, `pozadejAkce`: přesměruje
  jen s chybou).
- **Proč to vadí** — věta o vypršení tvrdí člověku, že **byl** přihlášený.
  Nováček nemá jak to vyvrátit, a tak hledá chybu u sebe: „něco jsem
  pokazil, mám účet a nevím o něm?“ Takovou hlášku lidé čtou jako svou vinu
  a odcházejí. Je to přímá lež obrazovky.
- **Návrh** — nepřihlášenému formulář *Kód nemáš?* vůbec neukázat. Místo
  něj jedna věta o tom, kudy cesta posádky vede (bod 2). Dokud to tak není,
  hlášku změnit na pravdivou: „K žádosti potřebuješ účet. Ten zakládá
  kapitán s přihláškou lodi — požádej ho o kód.“

### 2. Posádka z QR dojde na rozcestí, kde pro ni není cedule
- **Nález** — kód zadá nepřihlášený člověk, `akce.ts:22` ho pošle na
  přihlášení. Záplata tam nabízí právě dvě identity: **„Fandíš?“** a **„Máš
  loď a chceš jet pohár?“** Pro posádku tam není nic. Na přihlašovací stránce
  navíc chybí, proč tam je: nestojí tam „přihlas se a dokončíme připojení
  k lodi“, jen holé *Přihlášení*.
- **Proč to vadí** — člověk ve stresu (kód za čtvrt hodiny vyprší, na molu
  se čeká) vezme **nejbližší tlačítko, které se trochu hodí**. To je
  *Přihlásit loď a založit účet*. Výsledek je přesně to, čeho se Filip bojí:
  účet člověka bez lodi a druhý záznam lodi, který musí rozhodčí poznat
  a odmítnout. Druhá varianta je, že člověk usoudí „tohle není pro mě“
  a připojení vzdá. Kapitán se o tom nedozví.
- **Návrh** — přijde-li člověk na přihlášení z `/pripojeni` (`?kam=` už se
  nese), nahoře ho uvítá věta podle toho, odkud přišel: „Připojuješ se
  k lodi. Kód máme schovaný.“ A pod formulářem třetí identita: **„Jedeš na
  cizí lodi? Účet ti nevznikne tady — <odpověď, kterou musí dát Filip>.“**
  Dokud ta odpověď není, je poctivější napsat „připojení posádky zatím jde
  jen s účtem; domluv se s kapitánem“ než mlčet.

### 3. *Přihlásit* v hlavičce slibuje něco jiného, než dodá
- **Nález** — na 390 pt jsou v hlavičce vidět jen dvě slova: *Přihlásit*
  a ikona nabídky. Klepnutí vede rovnou na formulář s e-mailem a heslem.
  Blok *Ještě nemáš účet?* leží až pod ním, pod druhým odstavcem drobného
  písma.
- **Proč to vadí** — sloveso je dvojznačné (rámec bod 6). Majitel lodi čte
  „přihlásit [loď]“, fanoušek „přihlásit se na závod?“. Obrazovka jim pak
  řekne „ukaž heslo, které nemáš“. První, co člověk pocítí, je „sem nepatřím“,
  a to přijde dřív, než záplata dostane šanci promluvit. Kdo se lekne, dál
  nescrolluje.
- **Návrh** — blok *Ještě nemáš účet?* přesunout **nad** formulář jako jednu
  řádku: „Poprvé tady? Fandit můžeš bez účtu · Přihlásit loď a založit účet ·
  Připojit se k lodi kódem“. Formulář zůstane pod ní pro ty, kdo účet mají.

### 4. Přihláška neřekne předem, k čemu člověka zavazuje
- **Nález** — `/prihlaska` začíná rovnou poli. O tom, co odeslání znamená
  (platí se něco? je to závazek jet všechny regaty? co když loď nakonec
  nepojede? kdo uvidí můj telefon?), nestojí nic. Na celém webu nenajdu slovo
  „startovné“. „Nic nemusíš“ přijde až **po** odeslání.
- **Proč to vadí** — kdo přichází poprvé a dává e-mail, heslo a telefon,
  potřebuje vědět, co tím spouští, **dřív**, než začne psát. Bez toho buď
  odejde („zjistím si to u Miloše“ — a nevrátí se), nebo vyplní a pak se
  bojí. Uklidnění po odeslání je pozdě, protože rozhodnutí už padlo.
- **Návrh** — nad *Loď* jeden odstavec: „Přihláškou nic neplatíš
  a nezavazuješ se jet. Rozhodčí ji posoudí a může ti zavolat. Účet pak
  slouží jen k tvé lodi.“ (Fakta o penězích a závazku musí potvrdit
  jachting. Věta se nesmí napsat, dokud nejsou pravda.)

### 5. Testovací data na produkci podkopávají důvěru, že je to skutečné
- **Nález** — úvod na produkci začíná pruhem **„Ukázková data. Pořadí
  v seriálu je podle sešitu rozhodčího, jednotlivé rozjížďky jsou
  vygenerované“**. Výběr lodi na `/pripojeni` nabízí **„ZKOUŠKA — smazat“**
  a **„test3 · 123435“**.
- **Proč to vadí** — nováček rozhoduje o důvěře v prvních vteřinách a podle
  povrchu. Má na webu nechat heslo a telefon, a přitom si přečte, že data
  jsou vymyšlená a že tu visí „smazat“. Usoudí, že je to rozestavěné, ne
  oficiální, a že přihláška třeba nikam nedojde. Nikdo mu neřekne opak.
- **Návrh** — než se web pošle mezi lidi (výzva, QR na molu), zkušební lodě
  z produkce smazat. Pruh *Ukázková data* nechat jen tam, kde ukázková data
  opravdu jsou, ne nad celým webem.

### 6. Kód platí 15 minut a hodiny začnou dřív, než člověk ví, že bude muset jinam
- **Nález** — „Kód platí čtvrt hodiny“ (`/pripojeni`). Cesta posádky bez
  účtu vede přes přihlášení, rozcestí a případně registraci a ověřovací
  e-mail.
- **Proč to vadí** — při časovém tlaku člověk přestane číst a začne klikat.
  To je přesně ten stav, ve kterém volí špatnou cestu z bodu 2. Když kód
  vyprší, nese to jako vlastní selhání, a znovu žádat kapitána je trapné.
- **Návrh** — ve chvíli, kdy web pošle člověka bez účtu pryč z `/pripojeni`,
  napsat, že kód zůstane schovaný, a co dělat, když mezitím vyprší: „Kapitán
  ti vystaví nový jedním klepnutím, to je běžné.“

## Co bych potřeboval vědět

- **Filip:** Jak má vzniknout účet člena posádky, když účet vzniká jen
  s přihláškou lodi? Bez odpovědi zůstane bod 2 slepou uličkou a každá
  záplata je jen jiné znění téhož „sem ne“.
- **5-jachting:** Je s přihláškou do poháru spojený poplatek nebo závazek
  (startovné, počet regat, licence ČSJ)? Bez toho nejde napsat větu z bodu 4.
- **5-jachting:** Kolik lidí z posádky přijde na web jindy než na molu, pod
  tlakem kódu? Podle toho, jak moc váží bod 6.
- **4-jazyk:** Jaké slovo dát hlavičce místo dvojznačného *Přihlásit*
  (*Můj účet*? *Pro kapitány*?). Já hlídám jen to, že slib musí sedět
  s cílem.

## Čeho se nedotýkám

- Počtu klepnutí, vzdálenosti a velikosti tlačítek (1-ergonomie).
- Vzhledu a hierarchie úvodu a hlavičky (2-design).
- Úplné mapy toků po rolích a prázdných stavů (3-ux). Já beru jen místa, kde
  člověk zaváhá nebo se obviní.
- Přesného znění slovníku (4-jazyk). Moje formulace jsou návrhy, co musí
  sdělit, ne konečný text.
- Zneužití registrace a rate limitů (9-rizika).
- Rozhodnutí *vstup-kapitana*: formulář přihlášky a *Moje lodě* beru tak,
  jak jsou.
