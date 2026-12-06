# UX — kolo 1

Měřeno 7. 12. 2026 na produkci při 390 × 844 (web `fb1754ab`, podle
`/verze`). **Záplata `a5de9cbc` na produkci ještě není** — přihlášení tam
pořád říká „Odkaz e-mailem zatím nechodí“ a blok *Ještě nemáš účet?* chybí.
Hodnotím ji z kódu (`web/app/prihlaseni/login/page.tsx:83–99`), stejně jako
přihlášené stavy (lokálně `/prihlaseni` vrací 404, OIDC není nastavené).

## Typy příchozích

| Typ | S čím přichází | Co chce | Účet? |
|---|---|---|---|
| Fanoušek, rodina | odkaz z WhatsAppu na regatu, výsledky, živou mapu | podívat se, kdo vede, kde jsou | ne |
| Nový kapitán | plakát, FB, Google → `/prihlaska` nebo úvod | přihlásit loď do poháru 2027 | vzniká přihláškou |
| Loňský kapitán | záložka, appka, mail od rozhodčího | přihlásit {loď} do 2027, pak na regatu | má |
| Člen posádky | QR na molu nebo kód od kapitána → `/pripojeni#kod=` | patřit k lodi, vidět ji v appce | **dnes nutný, nejde založit** |
| Posádka bez kódu | ví jen jméno lodi | požádat kapitána | **dtto** |
| Kupec ojeté lodi | loď už pohár jela | převzít ji a přihlásit | vzniká přihláškou (ZAVER bod 2) |
| Rozhodčí, pořadatel | záložka, odkaz ze správy | správa ročníku, start, cíl | má (dostal) |
| Vracející se se zapomenutým heslem | *Přihlásit* | dostat se dovnitř | má |

## Co je dobře

1. **`/prihlaska` nikdy nevede do prázdna** (`web/app/prihlaska/page.tsx:27–42`):
   přesměruje na nejnovější rok, bez něj řekne větou, kdy se otevře. Krátká
   adresa pro plakát je přesně to, co nový kapitán z papíru potřebuje.
2. **Přihláška nese rozpracovaný stav přes přihlášení** — *Už máš účet?
   Přihlas se — vyplněná loď počká* (`serie/[slug]/prihlaska/page.tsx:403–411`).
   Loňský kapitán, který začal jako nový, nepřijde o vyplněné.
3. **Kód přežije přesměrování na přihlášení** (`pripojeni/akce.ts:21–22`,
   cookie, ne adresa). Tok z QR je postavený správně — láme se až o účet.
4. **Konec přihlášky říká, co bude dál a kde to uvidím**
   (`…/prihlaska/page.tsx:87–124`): čeká na rozhodčího, nic nemusíš, mail
   k potvrzení, *Moje lodě*. Žádný prázdný „Hotovo“.
5. **Záplata `a5de9cbc` třídí správnou otázkou** („Fandíš? / Máš loď?“)
   a fanouška výslovně pouští bez účtu. Směr je dobrý; místo a dosah ne (níž).

## Co je špatně

### 1. Člen posádky bez účtu je ve slepé uličce — obě cesty na `/pripojeni`
- **Nález** — *Připojit se k lodi* nepřihlášeného pošle na přihlášení
  (`pripojeni/akce.ts:22`); *Kód nemáš? → Požádat o připojení* vrátí
  „Přihlášení vypršelo. Přihlas se prosím znovu.“ (`lib/pripojeni.ts:170`).
  Na přihlášení pak záplata nabídne jen „Přihlásit loď a založit účet“.
  Stránka přitom nikde neřekne, že účet potřebuješ (produkce, 390 pt: celý
  text před formulářem je „Kód dostaneš od pořadatele při registraci…“).
- **Proč to vadí** — QR na molu je **hlavní** vstup posádky (cíl QR podle
  zadání). Dnes skončí buď na formuláři bez východu, nebo na nepravdě
  („vypršelo“ člověku, který nikdy přihlášený nebyl), nebo ho záplata svede
  k přihlášce lodi, kterou nemá — přesně ten účet bez lodi, který Filip
  nechce, jen s cizí lodí navíc u rozhodčího.
- **Návrh** — **platný kód zakládá účet.** Na `/pripojeni` nepřihlášený po
  zadání kódu dostane tři pole (jméno, e-mail, heslo) a jedno tlačítko
  *Založit účet a připojit se k {loď}*. Účet tak dál vzniká jen s lodí — kód
  je pozvánka kapitána k té lodi, platí čtvrt hodiny a svazuje účet s ní.
  *Požádat bez kódu* nepřihlášenému nenabízet („Kód nemáš? Řekni si o něj
  kapitánovi.“). Rámec bod 1 tím rozšiřuji: „účet jen s lodí“ místo „jen
  s přihláškou lodi“. Bez toho zůstane posádka bez cesty — dnes ji nemá
  kdo přidat.

### 2. Rozcestník stojí až za tlačítkem *Přihlásit* — a jen tam
- **Nález** — Jediné místo, kde se odliší fanoušek, kapitán a posádka, je
  blok záplaty pod přihlašovacím formulářem. Úvod nemá na `/prihlaska`,
  `/pripojeni` ani `/moje-lode` **žádný** odkaz (produkce, 390 pt: 37 odkazů
  v `main`, z toho 0). Menu *Závodím* má *Moje lodě*, *Připojit se k lodi*,
  *Appka*, ale ne *Přihlásit loď* (`web/app/menu.tsx:43–48`).
- **Proč to vadí** — Kdo nemá účet, klepne *Přihlásit* jen proto, že nic
  jiného nevidí. Tím odstartuje přihlášení u poskytovatele
  (`prihlaseni/route.ts:30`), které stejně zahodí — a fanouška posíláme přes
  formulář s heslem, abychom mu řekli, že ho nepotřebuje. Nový kapitán
  z úvodu: ⋮ → *Ročník 2027* → posun (odkaz je na y = 353 pt, šedá věta) →
  přihláška = 3 klepnutí a jedno hledání; s rozcestníkem 1.
- **Návrh** — Rozcestník patří **před** přihlášení: první položka menu
  *Závodím* „Přihlásit loď do poháru 2027“ (ZAVER bod 7 to už říká — tady
  je důvod, proč to nečekat) a na úvodu pod hero jeden řádek se třemi
  cestami: *Chci fandit → Ročník 2027* · *Mám loď → Přihlásit loď* ·
  *Jezdím s někým → Mám kód*. Blok na přihlášení nechat, ale jako záchranu,
  ne jako jedinou cestu, a přidat do něj třetí větu pro posádku (bod 1).

### 3. Obrazovky slibují výzvu na úvodu, která tam není
- **Nález** — `/prihlaska` bez roku: „Výzva pak bude na úvodní stránce“
  (`prihlaska/page.tsx:39`); skončený rok: „výzva pak bude na úvodní
  stránce“ (`serie/[slug]/prihlaska/page.tsx:143`). Úvod žádnou výzvu nemá
  (moderátorský nález, změřeno výš).
- **Proč to vadí** — Kapitán se v lednu vrátí na úvod, nenajde nic a usoudí,
  že přihlášky ještě nejsou — přestože ročník 2027 je otevřený od podzimu.
- **Návrh** — Dokud výzva na úvodu není, napsat pravdu: „Přihlášky se
  otevřou, až bude rok vypsaný. Ozveme se ve skupině poháru.“ — nebo udělat
  bod 2 a nechat větu, jak je.

### 4. *Moje lodě* nepřihlášenému: jediná cesta je přihlášení
- **Nález** — `moje-lode/page.tsx:126–134`: „Na svoje lodě se musíš
  přihlásit.“ Nic víc. Na tuhle stránku vede první položka *Závodím*.
- **Proč to vadí** — Nový kapitán i posádka čtou *Závodím → Moje lodě* jako
  „sem patřím“. Přihlásit se nemají čím; prázdný stav je slepý.
- **Návrh** — Tři věty místo jedné: *Máš účet? Přihlas se.* · *Máš loď
  a účet ne? Přihlásit loď do poháru 2027.* · *Jezdíš s někým? Připoj se
  kódem.* Totéž ve stavu přihlášeného bez lodi už je
  (`moje-lode/page.tsx:216–230`) — stačí převzít.

### 5. Výběr lodi v žádosti ukazuje zkušební lodě a chybí v něm skutečné
- **Nález** — Produkce, `/pripojeni`, *Kód nemáš?*: Relax, „ZKOUŠKA —
  smazat“, „test3 · 123435“. Starší ročník jen při prázdném aktuálním
  (`lib/pripojeni.ts:225–236`).
- **Proč to vadí** — Posádka FAR STAR svou loď nenajde a usoudí, že stránka
  je rozbitá nebo že loď do poháru nepatří. Zkušební data na produkci
  podkopávají důvěru v celý web (dojem).
- **Návrh** — Zkušební lodě z produkce smazat; výběr spojit z letošního
  a loňského ročníku, dokud letošní nemá aspoň polovinu loňských lodí.

### 6. Chybová stránka je holé nginx „429 Too Many Requests“
- **Nález** — Po pěti přechodech za minutu vrátila produkce na `/pripojeni`
  anglickou stránku nginx bez odkazu zpět (`deploy/cache/default.conf:101,
  113`, `rate=2r/s`). Pravděpodobně proto, že ze stejné IP ve stejnou chvíli
  čte web osm sessions konzilia — to je dojem o příčině, ne měření.
- **Proč to vadí** — Na molu sdílí jednu IP celá Wi-Fi klubovny nebo NAT
  operátora; člověk z QR uvidí anglickou chybu místo formuláře a nemá kam
  klepnout.
- **Návrh** — Vlastní stránka pro 429 česky: „Moc lidí najednou. Zkus to
  za chvilku znovu.“ a tlačítko *Zkusit znovu* na tutéž adresu. Strop nechat
  rizikům.

### 7. Slovo „registrace“ na `/pripojeni`
- **Nález** — „Kód dostaneš od pořadatele **při registraci**“
  (`pripojeni/page.tsx:45`); registrace jako krok už není (ZAVER bod 2).
- **Proč to vadí** — Posádka hledá „registraci“, kterou web nenabízí.
- **Návrh** — „Kód ti dá kapitán lodi, nebo pořadatel u prezence.“

## Co bych potřeboval vědět

- **9-rizika:** přijmete, že **platný kód smí založit účet** (bod 1)? Kód
  je vázaný na loď, platí 15 minut a vystavuje ho kapitán. Co by se tím
  otevřelo, co dnešní žádost o loď bez kódu ne?
- **5-jachting:** kolik lidí na molu přichází **s kódem** a kolik jen se
  jménem lodi? A má posádka účet vůbec potřebovat — co dnes vidí v appce
  navíc oproti fanouškovi, kvůli čemu by se připojovala?
- **Filip:** je „účet jen s lodí“ (kód i přihláška) v souladu s tím, co
  chceš, nebo jsi myslel výhradně přihlášku?
- **1-ergonomie:** potvrďte, že rozcestník pod hero vyjde na 1 klepnutí bez
  posunu při 390 × 844 i s pruhem *Ukázková data*.
- **8-pr:** kam vede odkaz sdílený na FB — na úvod, nebo rovnou na
  `/prihlaska`? Podle toho se rozhodne, kde musí rozcestník stát nejdřív.

## Čeho se nedotýkám

- Vzhled rozcestníku a jeho váhu proti hero — **2-design**. Přesné znění bloků a tlačítek, *přihlásit se* × *přihlásit loď* —
  **4-jazyk**; formulace výš jsou jen ukázka tvaru.
- Stropy požadavků, zneužití zakládání účtu kódem — **9-rizika**.
- Češtinu stránky účtů poskytovatele — provoz poskytovatele, ne tok webu.
- Doménu (kdo je kapitán, kdo posádka) — rámec a **5-jachting**.
