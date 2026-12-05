# Bezpečnostní analytik a risk manager — kolo 1

Cesty relativně ke kořeni repa; `S/` = `src/OrlickyPohar.Api/Features/`,
`W/` = `web/app/sprava/[serie]/`, `A/` = `app/src/`.

## Co je dobře
1. **Uznání výsledků je vzor nevratného úkonu.** Odkaz → souhrn → druhé
   klepnutí (`W/vysledky/[zavod]/uznani.tsx:108-115,254-260`), jedna transakce
   s pushem v outboxu a `otisk` revizí, který při souběžné změně vrátí 409
   (`S/Zavody/UznaniSprava.cs:121-127,199-206`). *Vzít zpět* má povinný důvod
   a zápis kdo/kdy (`UznaniSprava.cs:219-235`).
2. **Pustit ven** má větu následku „tu vzít zpátky nejde“ a leží v rozbalení
   (`W/vysledky/[zavod]/page.tsx:641-658`); push je v téže transakci jako
   publikace a jen při prvním puštění (`S/Zavody/VysledkySprava.cs:398-410`).
3. **Přepínače pořadatele si pořadatel sám nezapne.** Úprava regaty je jen
   rozhodčí nebo správce (`S/Zavody/KalendarEndpoints.cs:130-134`); vyšší moc
   rozhodčího v přihláškách drží server (`S/Serial/PrihlaskyRocnikuEndpoints.cs:62-72`).
4. **Ztráta zápisu na vodě je u startu a dojezdů ošetřená.** Start čeká
   v telefonu a odejde sám (`W/vysledky/[zavod]/[cislo]/cil/cil.tsx:315-325`),
   dojezdy mají zálohu v telefonu, která při konfliktu zůstává (`cil.tsx:149-178`;
   appka `A/app/serie/[slug]/zavody/[zavod]/cil.tsx:269,298`), procedura,
   konec dne a stavba mají frontu (`A/lib/outbox.ts`). Zrušení rozjížďky
   zahodí podržený start (`A/app/serie/[slug]/zavody/[zavod]/index.tsx:509-515`).
5. **Odebrání oprávnění** pustí server jen v rozsahu, který rozhodčí smí
   udělit, a posledního správce nesundá (`S/Sprava/OpravneniEndpoints.cs:279-294`);
   nabídka v UI se řídí týmž pravidlem (`W/opravneni/page.tsx:122-126`).

## Co je špatně

- **R3 — Předání lodi: jedno klepnutí, staří kapitáni zůstávají u lodi.**
  *Předat loď žadateli* je holý `<form>` bez druhého klepnutí a bez věty
  následku (`W/prihlasky/page.tsx:285-292`), přestože sousední *Odmítnout*
  a *Vyndat* `DruheKlepnuti` mají (`page.tsx:347-375`). Server změní majitele
  (`S/Serial/PrevzetiLodi.cs:198`), ale **ostatní vazby k lodi nesahá** —
  `RozhodniAsync` (`:178-226`) jen přidá vazbu žadateli. **Ověřeno ⚠️.**
  Scénář: rozhodčí na gauči ťukne místo *Zamítnout* (tlačítka vedle sebe,
  390 pt); nebo předá správně, ale loňský kapitán s vazbou Kapitán dál drží
  klíč, jeho telefon posílá polohu „za loď“ a může ji přihlásit na regatu.
  Vrátit předání v UI nejde (žádný úkon, narok je rozhodnutý `:187-189`).
  - **Proč to vadí:** nevratné, týká se cizího majetku a dvou lidí; přesně
    to, co závěr kapitána body 4–5 zakazuje (zrušení vazeb a klíčů v téže
    transakci, věta následku se jmény).
  - **Návrh:** stavět bod 5 kapitána tak, jak stojí — *Předat a schválit*
    za druhým klepnutím se jmény těch, kdo ztratí přístup, zrušení vazeb
    Majitel/Kapitán + klíčů ve stejném `SaveChanges`, *Vrátit předání*.
- **R3 — Souběžné žádosti se tiše zamítnou mimo transakci.** Při přijetí
  `ExecuteUpdateAsync` hned zapíše ostatním žadatelům *zamítnuto*
  (`PrevzetiLodi.cs:216-221`), dřív a mimo `SaveChangesAsync` (`:224`),
  bez explicitní transakce. Spadne-li uložení, druzí žadatelé jsou zamítnutí
  a loď nikomu nepatří. Rozhodčí přitom vidí jen první žádost
  (`OrderBy(n => n.Id)`, `:182-184`), druhý žadatel dostane větu „rozhodčí
  zamítl“ (`:50`), o které rozhodčí neví. **Návrh:** jedna transakce;
  u lodi ukázat všechny čekající žadatele a zamítnutí jim posílat s důvodem.
- **R8 — *Uzavřít závodní den* jedním klepnutím, návrat dělá „den 2“.**
  Holý `<button>` (`W/tracker/[zavod]/page.tsx:200-203`), smí pořadatel
  i rozhodčí (`S/Okna/OknaEndpoints.cs:38-45,123-126`). Omylem uprostřed
  rozjížďky: telefony přestanou zaznamenávat, a nová *Rozprava* založí okno
  s `Den = počet + 1` (`S/Okna/OknaSprava.cs:95`) — trasa má díru a jeden
  den regaty je v datech dvakrát. Stejně holá je *Rozprava — otevřít den*
  (`page.tsx:214-229`), která zároveň zamkne *Co je vidět* (`OknaSprava.cs:113`).
  **Návrh:** uzavření dne za druhé klepnutí s větou („telefony přestanou
  zaznamenávat; znovu otevřít = nový den“); rozprava může zůstat jedním
  klepnutím (otevřít je bezpečné), ale ne vedle uzavření.
- **R9 — Trest a OCS na vodě bez signálu se neuloží.** Komentář slibuje
  „na vodě se trest uloží hned, odeslat se dá až v signálu“ (`A/lib/api.ts:350-352`),
  ale `ulozTrest` i `zapisPredcasnyStart` jdou přímo na server
  (`api.ts:354-369,716-738`) a při chybě appka jen napíše „zkus to znovu“
  (`A/app/serie/[slug]/zavody/[zavod]/index.tsx:552,565-570`); do `outbox`
  nejdou. **Tiché selhání v praxi:** rozhodčí v člunu jednou rukou trest
  zapsal, hláška zmizí s dalším úkonem, trest neexistuje; při opakování
  se pošle čas opakování (`ulozenoV: new Date()`, `api.ts:363`), ne čas
  trestu. **Návrh:** trest i OCS do `outbox` s časem klepnutí (úkon je
  idempotentní podle definice `outbox.ts:17-19`), na obrazovce „čeká
  v telefonu“ jako u startu.
- **R14 — Zastoupení: kdo přepne, není vidět; změna přepínače nemá stopu.**
  Přepínače smí jen rozhodčí nebo správce (`KalendarEndpoints.cs:133`);
  pořadatel na uznání vidí jen „Výsledky uznává rozhodčí ročníku; pořadatel
  jen tam, kde to regata povolí“ (`uznani.tsx:119-120`) — bez jména
  a kontaktu toho, kdo to povolí (vzor 4). Ráno, rozhodčí leží: pořadatel
  neví, že má volat správce. Změna přepínače se uloží bez zápisu kdo a kdy
  (`S/Zavody/KalendarSprava.cs:480-482`) — po sporu o výsledky nejde
  doložit, kdo pořadateli uznání povolil. **Ověřeno ⚠️.** **Návrh:** na
  obrazovce pořadatele věta s rozhodčím a správcem a jejich telefonem;
  přepnutí zapisovat (kdo, kdy) a ukázat u uznání „uznání povolil X dne Y“.
- **Napříč — správce jedná jako rozhodčí a zapíše se jako rozhodčí.**
  `Pokryva`: `Role.Rozhodci => udelena is Rozhodci or Spravce`
  (`S/Identita/Prava.cs:81`), `RoleAsync` pak vrátí `Kdo.Rozhodci`
  (`PrihlaskyRocnikuEndpoints.cs:62,71`) a přihláška nese štítek „rozhodl
  rozhodčí“ (`W/prihlasky/page.tsx:260-264`). Správce (technik) tak může
  schválit, předat loď, uznat — a kapitán i pořadatel to čtou jako rozhodnutí
  Miloše. Dojem z kódu, ne z provozu: zda je to záměr, rozhoduje Filip.
  **Návrh:** zapisovat skutečnou roli (správce) a štítek „rozhodl správce“;
  úkony rozhodčího v UI správci nabízet jen s vědomou větou.
- **Odebrání oprávnění: jedno klepnutí, bez stopy.** `Odebrat`
  (`W/opravneni/page.tsx:328-336`) maže řádek (`S/Sprava/OpravneniSprava.cs:261`)
  bez zápisu kdo a kdy; endpoint nic neloguje (`OpravneniEndpoints.cs:269-296`).
  V den regaty to pořadateli vezme velení v appce. Vratné (znovu udělit),
  ale porušuje vzor 9. **Návrh:** druhé klepnutí se jménem a regatou,
  zápis do historie oprávnění.
- **R13 — Vzetí uznání zpět neposílá nic.** `VezmiZpetAsync` nezařadí push
  (`UznaniSprava.cs:219-240`); kapitáni mají v telefonu „Výsledky jsou
  uznané“ a o opravě se dozví až z `PushZnovu` (`S/Zavody/Uznani.cs:121`),
  možná za týden. **Ověřeno ⚠️.** Riziko pro důvěru, ne pro data — návrh
  nechávám 8-pr (krátký push „výsledky regaty se opravují“ s důvodem?).

**Ověření dalších ⚠️:**
- R5 *Přijmout trať* bez potvrzení — **ověřeno, ale vratné**: jedno
  klepnutí (`W/boje/[zavod]/stav-trati.tsx:151`), odemknutí na přestavbu
  má druhé klepnutí a nepřepíše odjetou trať (`:166-180`). Nízké riziko.
- R10 `window.confirm` v cíli — **ověřeno** (`cil.tsx:345,388,422,484`).
  Na mobilu funguje a chrání správné úkony (přepsat start, převzít velení,
  znovu pustit časomíru). Nízké riziko; ztráta dat tam nehrozí.
- Nabídka vs. server: per-úkon příznaky (`smiPrijmout`, `smiUznat`,
  `smiPublikovat`, `smiVyndat`) posílá server; `web/lib/co-smim.ts:13-16`
  opisuje `Prava.Smi`. Rozpor jsem nenašel, kromě převzetí: popis endpointu
  pouští i pořadatele celého ročníku (`PrevzetiLodi.cs:64-67`) a UI mu
  tlačítko ukáže — to dnes sedí na S4, ale **S5 musí dostat vlastní bránu
  „jen rozhodčí“ na serveru**, ne jen v UI (závěr kapitána bod 5).

## Co bych potřeboval vědět
- **Filip:** je záměr, že správce ročníku jedná a zapisuje se jako rozhodčí?
  A kdo je ráno v R14 „ten, kdo přepne“ — správce, nebo má rozhodčí smět
  udělit roli rozhodčího na jednu regatu?
- **5-jachting:** kdy se v praxi zapisuje OCS a otáčkový trest — v člunu
  hned, nebo po doplutí z papíru? Rozhoduje, jak bolí chybějící fronta.
- **1-ergonomie:** vejde se *Předat* a *Zamítnout* na 390 pt tak, aby se
  netrefilo vedlejší? Dnes leží v jednom `.stavy` vedle sebe.
- **8-pr:** má jít kapitánům zpráva při vzetí uznání zpět (R13)?

## Čeho se nedotýkám
Vkus, slova štítků a hlášek (2-design, 4-jazyk), počty klepnutí mimo
pojistky (1-ergonomie), pravidlová správnost procedury a protestů
(5-jachting), cena a výkon. Pyramidu autority na vodě a rozhodnutí
o uznání neotevírám — jen jejich pojistky.
