# 7-psycholog — kolo 1

## Co je dobře

- **Pravidlo 2 mluví řečí, jakou má člověk v hlavě.** Na molu nikdo neřekne
  „mám vazbu Posádka k lodi B", řekne „dneska jedu u Pavla". Přihláška na
  regatu je ten den jediná věc, kterou kapitán i pořadatel skutečně drží
  v ruce, takže pravidlo nestojí na ničem, co by si museli pamatovat navíc.
- **Pravidlo 1 je jedna věta bez výjimek.** Pořadatel pod tlakem před startem
  udrží v pracovní paměti jednu podmínku; pravidlo s výjimkami (rozjížďky,
  role) by u stolu nikdo neaplikoval stejně dvakrát.
- **Pravidlo 6 odstraňuje zbytek, který mate.** Loď B, na které host jel
  jednou, mu dnes zůstane v Mých lodích (`VazbaKLodi.cs`, role `Posadka`, bez
  konce). Každé další otevření appky mu ji připomene jako „moje", což je
  přesně ten druh šumu, který podkopává důvěru, že appka ví, kde člověk je.
- **Odepnutí už má správný význam.** Appka ho vysvětluje jako „tuhle regatu
  nejedu" (`app/src/app/klic.tsx:130`) a smí ho sám držitel
  (`KlicLodi.cs:84–90`). To je hotový, srozumitelný úkon, na který se dá
  pravidlo navěsit, místo vymýšlet nový pojem.
- **Host nemusí nic o sobě vydat.** O členu posádky se dnes ví „nanejvýš
  jméno" (`KlicLodi.cs:46–50`), kormidelník jiný než přihlášený je osoba bez
  účtu (`PrihlaskySprava.cs:455–458`). Host na cizí lodi tak nemusí zakládat
  účet, aby se mohl svézt — bariéra, na které by se to v praxi zaseklo.

## Co je špatně

- **Nález** — Pravidlo 4 („po prezenci telefon posílá trasu za loď, u které
  je člověk zapsaný") předpokládá, že telefon ví, kdo ho drží. Neví. Klíč je
  „oprávnění, ne přihlášení" (`KlicLodi.cs:9–14`), telefon drží jediný klíč
  k jediné lodi (`app/src/lib/klic.ts:21–24`) a server zná jen toho, kdo klíč
  vydal (`KlicLodi.VydalUcetId`), ne kdo telefon nese. Telefon člověku na
  obrazovce klíče říká „Trasy z tohohle telefonu se posílají téhle lodi"
  (`klic.tsx:111`).
- **Proč to vadí** — Buď pravidlo nejde postavit, nebo se postaví tak, že
  server potichu přesměruje telefon na jinou loď, než jakou telefon ukazuje.
  Pak obrazovka lže a člověk to zjistí z veřejné mapy, ne z appky. Scénář:
  kapitán lodi A jede jako háček na B, v kapse má telefon s klíčem A. Dnes
  jeho poloha vyrobí na veřejné mapě druhou „A" uprostřed lodí B — to je ta
  obava z Filipovy otázky. Automatické přesměrování ji neodstraní, jen ji
  udělá neviditelnou: člověk ztratí jedinou věc, která mu dávala jistotu,
  totiž že ví, za koho telefon posílá. Důvěra v tracker se neztrácí chybou,
  ztrácí se chybou, kterou člověk nemohl vidět.
- **Návrh** — Pravidlo 4 přepsat: *„Telefon nikdy nemění loď sám. Když
  člověk jede ten den jinde, appka mu to řekne a nabídne jedním klepnutím
  ‚Dnes jedu jinde' (odepnutí na tuto regatu)."* Rozhodnutí zůstane u člověka,
  který jediný ví, kde sedí; přihláška jen spustí otázku.

- **Nález** — Pravidlo 5 („prezence druhé lodi to zastaví") staví pořadatele
  u prezence před zablokovanou loď, která fyzicky stojí před ním.
- **Proč to vadí** — Konflikt nevznikl u stolu, vznikl dřív a jinde (kapitán
  A zapsal háčka ze zvyku, protože s ním jezdí celou sezónu). Pořadatel ale
  nese následek: loď, která je na místě, nemůže potvrdit, a čas do rozpravy
  běží (`Prihlasky.cs:60–61`, po rozpravě listinu mění jen rozhodčí). Pod
  tlakem lidé blok obcházejí nejkratší cestou — smažou člověka z posádky
  té lodi, která zrovna nestojí u stolu, nebo posádku nezapíšou vůbec. Tvrdý
  zákaz tak vyrobí přesně ta prázdná data, kvůli kterým pravidlo vzniká.
  Navíc rozhodnutí rozhodčího pořadatel nepřepíše (`Prihlasky.cs:71`), takže
  blok může být pro pořadatele neodstranitelný.
- **Návrh** — Prezenci nezastavovat. Loď u stolu vyhrává (je tam), člověk se
  přesune k ní a u druhé lodi zůstane viditelná poznámka „X dnes jede na B,
  přesunul pořadatel v 9:12". Jedna otázka místo zákazu: „X je zapsaný i na
  A. Jede dnes tady?" — odpověď zná člověk, který stojí u stolu.

- **Nález** — Pravidlo 6 bez náhrady sebere hostovi důvod nosit telefon.
  Obrazovka závodníka (odpočet startu, stav regaty) jde z `GET /lod/dnes`
  (`app/src/app/zavodnik.tsx:38`) a ukazuje loď, ke které účet patří.
  Rozhodnutí z minulého konzilia slibuje u kódu „Bude loď vidět u sebe
  v appce" (`ZAVER.md`, bod 8).
- **Proč to vadí** — Host bez vazby k B nevidí den lodi B: ani start, ani
  svolání. Slib z bodu 8 by pro hosty přestal platit, aniž by to kdo řekl,
  a host by si dovodil, že appka „na cizí lodi nefunguje" — a příště ji
  nezapne vůbec.
- **Návrh** — Místo trvalé vazby dočasná: host vidí loď B v appce po dobu
  okna regaty a pak mu sama zmizí. Pravidlo 6 doplnit o větu „Host vidí
  den lodi B, dokud regata trvá."

- **Nález** — Nezapsaná posádka (otevřená otázka, „dnes běžné"). Pravidla 2
  a 5 fungují jen tehdy, když si někdo vzpomene posádku zapsat. Kapitán,
  který loď půjčil, se „za ni nepočítá" (pravidlo 2) jen pokud to systém ví.
- **Proč to vadí** — Při nejistotě lidé dělají výchozí věc, ne správnou. Když
  je výchozí stav (prázdná posádka) zároveň stavem, ve kterém pravidlo mlčí,
  ochrana neplatí právě v nejčastějším případě a nikdo o tom neví — ani
  kapitán, ani host. Falešný pocit „to už systém hlídá" je horší než dnešní
  stav, kde každý ví, že nehlídá nic.
- **Návrh** — Prázdná posádka znamená „nic se nemění oproti dnešku" a appka
  to řekne otevřeně: na obrazovce klíče jeden řádek „Dnes posíláš za loď A"
  ve dni regaty. Kdo vidí špatnou loď, ví to dřív než mapa.

- **Nález** — Pravidlo 4 říká, že rozhoduje prezence, ale veřejný pohled
  bere lodě už ve stavu `Prihlasena` (`PolohySprava.cs:179–180`, `NaZavode`).
- **Proč to vadí** — Člověk si vytvoří model „do prezence se nic neděje"
  a v té chvíli už jeho poloha na mapě je. Okamžik, kdy to platí, musí být
  pro člověka jeden, jinak si nemá podle čeho ověřit, že je v bezpečí.
- **Návrh** — Okamžik platnosti sjednotit s okamžikem, kdy je trasa vidět;
  pokud mapa ukazuje i zapsané lodě, pravidlo 4 má říkat „od zápisu", ne „od
  prezence".

- **Nález** — Kdo zapisuje hosta (otevřená otázka). Za posádku odpovídá
  kapitán (`VazbaKLodi.cs`, role `Kapitan`: „odpovídá za posádku") a za
  identitu držitele klíče ručí ten, kdo klíč vydal (`KlicLodi.cs:52`).
- **Proč to vadí** — Kdyby zapisoval host sám kódem, nese odpovědnost člověk,
  který o sestavě lodi nerozhoduje; kdyby primárně pořadatel, přibude mu
  úkon právě v nejhorší chvíli. Dojem: host se cítí bezpečněji, když ho
  zapíše kapitán, se kterým jede, než když se „hlásí" sám na cizí loď.
- **Návrh** — Zapisuje kapitán lodi B v přihlášce; pořadatel u prezence jen
  opravuje (viz bod o pravidle 5); host účet mít nemusí.

## Co bych potřeboval vědět

- **5-jachting:** Mění se v praxi háček mezi rozjížďkami téhož dne? Pokud ano,
  pravidlo 1 je pro pořadatele pravidlo, které musí porušovat, a to je pro
  důvěru v nástroj horší než žádné pravidlo.
- **9-rizika:** Je přijatelné, aby se host na cizí lodi dozvěděl o chybné
  veřejné trase až z appky (řádek „Dnes posíláš za loď A"), nebo musí server
  dvojí polohu téže lodi sám zachytit?
- **3-ux:** Kde na kartě prezence (`karta.tsx:601–606`, dnes posádka jako
  text) by stála otázka „Jede dnes tady?" tak, aby nebyla blokem?
- **Filip:** Je pro tebe „telefon nikdy nemění loď sám" přijatelná cena za to,
  že pravidlo 4 v původním znění padne?

## Čeho se nedotýkám

- Kolik klepnutí stojí zápis posádky a otázka u prezence (1-ergonomie).
- Jak vypadá odlišení hosta a konflikt na obrazovce (2-design).
- Zda je „jeden člověk, jedna loď" pravidlem závodního řádu (5-jachting).
- Osobní údaje posádky a kdo smí technicky zapisovat do cizí lodi (9-rizika).
- Datový tvar seznamu osob v `Ucast` (pravidlo 3) — jen to, co znamená pro
  toho, koho do něj zapisují.
