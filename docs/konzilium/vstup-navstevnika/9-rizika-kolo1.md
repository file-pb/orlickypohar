# Bezpečnost a rizika — kolo 1

## Typy příchozích

| Typ | S čím přichází | Co chce | Účet? | Riziko z mého pohledu |
|---|---|---|---|---|
| Fanoušek | odkaz, Google, appka | výsledky, kalendář | ne | žádné, dokud ho nic nesvede do formuláře přihlášky |
| Nový kapitán | odkaz od pořadatele, `/serie/2027` | přihlásit loď | ano, vzniká s přihláškou | účet vzniká **dřív** než loď (níž, bod 1) |
| Vracející se kapitán | záložka, mail | přihlásit loď znovu, posádka | má | zablokování účtu cizím hádáním hesla |
| Člen posádky | QR z papíru, kód od kapitána | připojit se k lodi | ano — a dnes nemá kudy ho dostat | tlak na „registraci bez lodi", která rámec bourá |
| Rozhodčí / správce | záložka | správa ročníku | má, s právy | nejcennější účet; druhý faktor obchází stránka poháru správně |
| Zlovolný návštěvník | skript, cizí e-mail | spam, obtěžování, zabrání cizí lodi nebo adresy | „ano" — a dostane ho | rozesílání pošty, zábor e-mailu, výčet účtů |

## Co je dobře

- **Kód k lodi je pořádný přístupový údaj.** 6 znaků z 32 (≈ 10⁹),
  kryptografický generátor, platnost 15 min, role vždycky posádka
  (`src/OrlickyPohar.Api/Features/Lode/PripojovaciKod.cs:63–101`). Hrubá síla
  nemá šanci a kód nikoho neudělá kapitánem. QR nese kód v kotvě, ne
  v dotazu, takže nekončí v logu proxy (`web/lib/pripojeni.ts:46`).
- **Přihlášení na stránce poháru neobchází druhý faktor** — účet s faktorem
  nebo vynucené MFA jde dokončit k poskytovateli dřív, než odejde heslo
  (`web/lib/prihlaseni-heslem.ts:195–204`). Heslo se neloguje ani nevrací
  do adresy.
- **Přihlášení nevyzradí, kdo má účet:** neznámé jméno hlásí stejně jako
  špatné heslo (`prihlaseni-heslem.ts:174`).
- **Heslo se nenese v cookie.** Rozepsaná přihláška v cookie drží jen loď
  a e-mail; hesla se píšou až v posledním kroku (`odeslat/route.ts:143`).
- **Strop tří čekajících lodí na účet** v API
  (`Features/Serial/RegistraceLodi.cs:159`) a posouzení přihlášky rozhodčím
  znamenají, že spam lodí do pořadí neprojde — škoda zůstane v evidenci
  účtů a ve schránkách, ne ve výsledcích.

## Co je špatně

### 1. Účet vzniká dřív než loď — „účet bez lodi" je dnes běžný výsledek
- **Nález** — `odeslat/route.ts:149` založí účet u poskytovatele, loď jen
  uloží do cookie na 30 min (`:175`) a do API ji pošle až
  `prihlaska/dokonceni/route.ts:36` po návratu z přihlášení. Když
  přihlášení selže (`:170–172`, „přihlas se běžnou cestou"), člověk zavře
  telefon, cookie vyprší, nebo API loď odmítne (strop, chyba), **účet
  zůstane a loď ne**. Úklid účtů bez lodi neexistuje (v API ani na webu
  jsem nic takového nenašel).
- **Proč to vadí** — přesně to, co zadavatel nechce, vzniká z obyčejného
  přerušení, ne ze zlé vůle. A nikdo o tom neví: v evidenci webu účet není,
  dokud se poprvé nepřihlásí; leží jen u poskytovatele. Tiché selhání.
- **Návrh** — pořadí otočit: loď se zapíše do API **jako čekající bez
  vlastníka** s jednorázovým tokenem a teprve pak se zakládá účet, který si
  ji tím tokenem převezme. Kde to nejde hned, aspoň plánovaný úklid: účet
  u poskytovatele bez vazby k lodi a bez ověřeného e-mailu starší 7 dní se
  smaže a správce to vidí v přehledu.

### 2. Formulář přihlášky je rozesílačka pošty na cizí adresy
- **Nález** — kdokoliv vyplní cizí e-mail, poskytovatel na něj pošle
  ověřovací mail od poháru (`prihlaseni-heslem.ts:283`). Jediná brzda je
  past ve skrytém poli (`odeslat/route.ts:73`) a limit 10 pokusů za 10 min
  na IP, **v paměti procesu** (`web/lib/limit-ip.ts:14–34`). Mezikrok
  „je to tvoje loď?" se počítá do téhož limitu, takže reálně méně.
- **Proč to vadí** — a) obtěžování konkrétního člověka poštou s logem
  poháru; b) **zábor adresy**: kdo založí účet na cizí e-mail, tomu
  skutečnému majiteli pak formulář řekne „Účet s tímhle e-mailem už
  existuje" (`:291`) a pošle ho na anglickou stránku poskytovatele;
  c) reputace schránky u Zoneru — pár desítek nevyžádaných mailů a pošta
  poháru (obnova hesla!) začne padat do spamu všem. Poslední je
  nevratné nejdéle.
- **Návrh** — ověřovací mail posílat až po tom, co přihláška projde
  limitem **na e-mailovou adresu** (nejvýš 1 mail / 24 h na adresu)
  a ne jen na IP; limit přesunout do Postgresu, ať přežije nasazení.

### 3. Limit na IP možná bere adresu, kterou píše útočník (neověřeno)
- **Nález** — `ipZPozadavku` bere **první** položku `x-forwarded-for`
  (`limit-ip.ts:21–22`) a cache nginx ji přeposílá beze změny
  (`deploy/cache/default.conf:143`). Cloudflare hlavičku od klienta
  zachová a svou adresu připojí na konec. Jestli ji Traefik přepíše, nebo
  věří Cloudflaru a nechá ji, rozhoduje konfigurace v platformě — tu jsem
  nečetl.
- **Proč to vadí** — v prvním případě je limit prakticky vypnutý (každý
  požadavek s jinou vymyšlenou hlavičkou je „nová IP") a body 2 a 5 nemají
  brzdu žádnou. V druhém mají všichni za jedním okrajem Cloudflaru jednu
  IP a deset kapitánů z jedné sítě (klubovna, mol s jedním Wi-Fi) se
  zablokuje navzájem.
- **Návrh** — brát `CF-Connecting-IP`, a jen když požadavek přišel přes
  Cloudflare; ověřit jedním požadavkem s podvrženou hlavičkou proti
  **lokálnímu** řetězu, ne proti produkci.

### 4. Hláška „účet už existuje" je výčet kapitánů
- **Nález** — přihlášení pečlivě nevyzrazuje, kdo má účet
  (`prihlaseni-heslem.ts:174`), ale formulář přihlášky to řekne rovnou
  (`:291`). Totéž hláška o zablokovaném účtu (`:222`) potvrzuje, že účet
  existuje.
- **Proč to vadí** — dvě dveře do téhož domu, jedny zamčené, druhé
  otevřené. Kdo zná seznam lodí a jmen (je veřejný), ověří si e-maily
  majitelů a ví, na koho cílit phishing „pohár: potvrď přihlášku".
- **Návrh** — při existující adrese neříkat nic jiného než při nové
  („Poslali jsme ti mail, pokračuj z něj") a majiteli adresy poslat mail
  „někdo se pokusil založit účet s tvým e-mailem — přihlas se, nebo si
  nastav heslo". Ten mail zároveň řeší zábor z bodu 2.

### 5. Cizí hádání hesla zamkne kapitána — den regaty je nejhorší chvíle
- **Nález** — zablokování po pokusech dělá poskytovatel a odblokuje
  „správce, nebo nové heslo" (`prihlaseni-heslem.ts:222–226`).
  `/prihlaseni/login/odeslat/route.ts` žádný limit nemá; ochrana proti
  hádání je jen zámek účtu.
- **Proč to vadí** — kdo zná e-mail kapitána (bod 4), zamkne ho pár
  špatnými hesly. Ráno před startem kapitán nepotvrdí posádku a obnova
  hesla vede na anglickou stránku bez cesty zpátky.
- **Návrh** — limit pokusů na IP i na jméno už na webu, před voláním
  poskytovatele, a zámek u poskytovatele nechat jako poslední pojistku
  s časovým odblokováním (např. 15 min), ne „až správce".

### 6. Posádka bez účtu: neopravovat to registrací bez lodi
- **Nález** — `/pripojeni` nepřihlášeného pošle na přihlášení
  (`web/app/pripojeni/akce.ts:22`), účet ale vzniká jen s lodí. Z toho
  bude tlak přidat obecné „Založit účet" — a to by rámec zbořilo pro
  všechny, protože formulář bez lodi nemá žádnou přirozenou brzdu.
- **Proč to vadí** — obecná registrace = body 2–4 bez stropu tří lodí
  a bez rozhodčího. Účty fanoušků, které zadavatel nechce, by vznikaly
  právě tudy.
- **Návrh** — účet pro posádku zakládat **jen s platným kódem**: web kód
  ověří v API (bez připojení), teprve pak ukáže pole pro e-mail a heslo
  a po založení účtu kód uplatní. Kód je od kapitána, platí 15 min — je to
  stejná brzda jako loď u kapitána. Bez kódu žádný formulář účtu.

### 7. Záplata „Ještě nemáš účet?" je v pořádku, jen nezavírá dveře
- **Nález** — `a5de9cbc` fanouška odrazuje slovy, formulář ale založí účet
  každému, kdo napíše jméno lodi; rozhodčí ji vidí až po založení účtu.
- **Proč to vadí** — text ovlivní poctivé, ne zvědavé. „Nemáme účty bez
  lodi" dnes znamená „nemáme účty bez **napsaného jména** lodi".
- **Návrh** — vědomé riziko, ale změřit: v přehledu správy počet účtů,
  jejichž jediná loď byla zamítnuta nebo vypršela.

## Co bych potřeboval vědět

- **Filip / platforma:** věří Traefik `X-Forwarded-For` od Cloudflaru
  (`trustedIPs`), nebo ho přepisuje? Rozhoduje o vážnosti bodu 3.
- **Filip:** politika zámku v Zitadelu (pokusy, časové odblokování)? Kolik
  účtů leží u poskytovatele bez vazby v API (velikost bodu 1)?
- **3-ux:** jestli navrhnete pro posádku vlastní tok, drží se kódu jako
  vstupenky (bod 6)? Obecné tlačítko „Registrace" budu v kole 2 rozporovat.
- **5-jachting:** dostává posádka kód opravdu vždycky od kapitána
  v reálném čase (u stolu, na molu)? 15 min platnosti s tím musí sedět,
  jinak tlak na delší kódy oslabí bod 6.
- **4-jazyk:** neutrální věta pro bod 4, která nevyděsí, když mail nepřijde?

## Čeho se nedotýkám

Vzhled úvodu a hlavičky (2-design), klepnutí (1-ergonomie), texty
rozcestníku (4-jazyk), cena oprav. Anglickou stránku poskytovatele řeším
jen jako slepou cestu po zámku, ne jako jazyk. Na produkci nic nezkoušeno;
co stojí na konfiguraci platformy, je označené jako neověřené.
