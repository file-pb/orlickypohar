# Konvence tohoto repozitáře

**Orlický pohár** — seriál závodů plachetnic na Orlíku. Web, veřejné výsledky,
administrace, nativní appka s upozorněními a záznamem trasy.

**Než začneš cokoliv navrhovat, přečti si [docs/PLAN.md](docs/PLAN.md).** Je
tam doménový model i důvody, proč vypadá takhle, a rozhodnutí, která už padla.

## Rozjezd na jiném stroji

Tenhle oddíl je psaný pro agenta, který sem přijde bez jakéhokoliv kontextu.
Nepředpokládá nic kromě `git`, `ssh` a účtu na GitHubu.

**Repozitáře jsou privátní.** Bez přihlášení se nenaklonují a nic dalšího
nedává smysl zkoušet.

```bash
gh auth status
git clone git@github.com:file-pb/orlickypohar.git ~/Developer/GitHub/orlickypohar
git clone git@github.com:file-pb/platform.git   ~/Developer/GitHub/platform
scp deploy@178.105.62.172:/opt/platform/.env    ~/Developer/GitHub/platform/.env
```

Platformu potřebuješ vždycky: žijí v ní pravidla provozu, runbooky
a poučení z minulých chyb. Tenhle repozitář popisuje **jen konvence kódu**.

**Co musí být na stroji** (ověřeno 7. 9. 2026 v této kombinaci):

| Nástroj | Verze | K čemu |
|---|---|---|
| .NET SDK | 10.0 | API a testy |
| Node | 22+ (běží na 24) | web |
| `gh` | 2.x, přihlášený | CI, tajemství, sloučení |
| ssh klíč k `deploy@178.105.62.172` | | server, tajemství, DNS |

Rychlé ověření, že to celé drží:

```bash
colima start && dotnet test                     # celá sada; bez runtimu integrační přeskočí
ssh deploy@178.105.62.172 'docker ps'           # musí vypsat kontejnery
curl -s https://orlickypohar-api.klihovka.cz/health   # musí vrátit Healthy
```

**Kam se dívat dál**

| Otázka | Kde je odpověď |
|---|---|
| Co je hotové a co dál | [docs/PLAN.md](docs/PLAN.md) — hlavička a oddíly *Fáze* a *Kde se pokračuje* |
| Jestli se k funkci vůbec někdo doklikne | [docs/SCENARE-OVLADANI.md](docs/SCENARE-OVLADANI.md) — scénáře po rolích a co o navigaci víme z auditu |
| Proč model vypadá takhle | [docs/PLAN.md](docs/PLAN.md) |
| Čím se liší pracovní Mac | [platform/docs/JINY-STROJ.md](https://github.com/file-pb/platform/blob/main/docs/JINY-STROJ.md) |
| Kde co běží a co když spadne | [platform/docs/PROVOZ.md](https://github.com/file-pb/platform/blob/main/docs/PROVOZ.md) |
| Chyby, které už jednou stály čas | [platform/docs/POUCENI.md](https://github.com/file-pb/platform/blob/main/docs/POUCENI.md) |

**Integrační testy** (`Category=Integracni`) potřebují běžící kontejnerový
runtime. Na tomhle stroji je to od 22. 11. 2026 **colima** — tak to Filip
rozhodl; Docker Desktop zůstává nainstalovaný v `/Applications/Vývoj`, ale
zastavený. Podrobně níž, u pastí.

## Kde je zbytek

Tenhle soubor popisuje **jen konvence kódu**. Server, nasazení, zálohy,
bezpečnost a minulé chyby žijí v repozitáři
[file-pb/platform](https://github.com/file-pb/platform) — lokálně obvykle
v `~/Developer/GitHub/platform`. Když potřebuješ kontext, který tu není,
začni jeho `AGENTS.md`; odkazuje na zbytek.

Nejčastěji se hodí:

- `docs/POUCENI.md` — chyby, které už jednou stály čas. **Než začneš hledat
  příčinu selhání, koukni sem** — je slušná šance, že je popsaná i s opravou.
- `docs/PROVOZ.md` — kde co běží a co dělat, když to spadne.
- `docs/ARCHITEKTURA.md` — proč je to postavené takhle a co je odložené.

V `platform` jsou taky skilly `/stav`, `/novy-projekt`, `/pouceni` a `/audit`.

## Struktura

**Vertikální řezy, ne vrstvy.** Jedna funkce = jedna složka ve `Features/`.
V ní leží endpointy, handlery, DTO i entita pohromadě. Žádné
Domain/Application/Infrastructure — do toho se pouštěj teprve tehdy, až projekt
uživí druhého vývojáře.

```
src/OrlickyPohar.Api/
  Data/AppDbContext.cs        jediný DbContext
  Features/Serial/            série, kategorie, přihlášky — celoroční rovina
  Features/Lode/              lodě a osoby; vazba účtu k lodi třemi cestami
                              (e-mail, kód, nárok) a kapitánství, které
                              uděluje správce ročníku — ne pořadí u kódu;
                              výjimka KapitanUStolu.cs: lodi bez kapitána
                              ho u prezence dá pořadatel i rozhodčí, s účtem
                              a QR do appky jedním úkonem (9. 12. 2026)
  Features/Zavody/            závod, účast, rozjížďka, výsledek; kalendář,
                              přihlášky na zastávku, zápis a workflow výsledků,
                              zápis z vody: start, dojezdy s časem, poznávací
                              znak, fotka papíru a snímky obou zapisovatelů
  Features/Bodovani/          body závodu z rozjížděk, škrty, pořadí seriálu;
                              PravidlaBodovani drží verzi, aby oprava výpočtu
                              nepřepsala vyhlášený ročník
  Features/Import/            nahrání ročníku souborem, importní token;
                              Prepis.cs režimy nahled/bezpecny/oprava, otisk
                              ročníku a kolize se zastaralým souborem
  Features/Clanky/            novinky a články, jejich psaní a správa
  Features/Poradatele/        pořadatel jako záznam s medailonkem
  Features/Fotky/             nahrané obrázky: přepočet do WebP, úložiště R2
  Features/Appka/             vydané balíčky a publikace JS (zapisuje CI),
                              hlavička X-Appka-Verze a přehled flotily: kdo
                              jede na čem (správa → Flotila)
  Features/Trenink/           trénovací ročník `trenink`: výchozí stav v kódu,
                              nulování každou noc ve tři (NocniNulovani),
                              oprávnění přežijí; ročník se nevypisuje
                              v /serie, správa si ho vyžádá ?trenink=true
  Features/Vodocet/           sběr stavu Orlíku z Povodí Vltavy po 10 min,
                              přítok a odtok za 24 h
  Features/Pocasi/            push „déšť do hodiny" v den regaty: radar
                              ČHMÚ po 5 min (kopie web/lib/radar.ts),
                              práh 24 dBZ, jednou za déšť
  Features/Identita/          uživatel, vazby (issuer, subject), role, Prava
  Features/Smernice/          plachetní směrnice u regaty: vyvěšení PDF,
                              verze se nepřepisují (appka je vývěska); stažení
                              nechá záznam a smaže soubor z úložiště
  Features/Sprava/            udělování oprávnění, seznam přihlášených účtů
  Features/Naklady/           co provoz a servis stojí; čte stav/naklady.json
                              z přehledu platformy, přidává přirážku
  Program.cs                  složení aplikace, mapování řezů

web/                          veřejné stránky (Next.js, renderuje server)
  app/                        stránky podle cest
  app/ukazka/                 ukázka tabule jednou adresou: vybere regatu
                              jako /tabule a pustí ji s ?ukazka=1, tabule
                              pak sama prochází podoby dne po 20 s
  app/sprava/[serie]/         administrace ročníku, serverová, bez javascriptu
  app/rocnik/route.ts         přepnutí ročníku (NA11): web i správa ukazují
                              aktuální ročník, historie se přepíná v Archivu
                              (`/historie`), testovací pohár v Ladění
                              (`/sprava/ladeni`). Jen přihlášenému s právem,
                              POST a cookie do zavření prohlížeče — mezipaměť
                              před webem ji nezná. Rozhoduje čisté
                              lib/prepnuti-rocniku.ts, čte lib/zobrazeny-rocnik.ts,
                              pruh kreslí app/pruh-vyjimky.tsx; tabule a přihláška
                              lodi přepnutí nečtou
  app/sprava/pruh-webu.tsx    okna Web (články, oprávnění, flotila) a Ladění
                              (testovací pohár, co web stojí, pošta); nabídka
                              účtu je Ročník, Web, Ladění, Archiv (app/profil.tsx)
  app/sprava/naklady/         co web stojí — jen pro správce celého webu;
                              graf.tsx kreslí vývoj provozu po dnech, bez js
  …/vysledky/[zavod]/[cislo]/cil   cílová obrazovka — jediné místo správy
                              s javascriptem, klepání v cíli bez něj nejde
  …/[cislo]/porovnani         zápisy dvou zapisovatelů vedle sebe
  …/vysledky/[zavod]/karta.tsx  karta rozjížďky obrazem: osa zastávek, na koho
                              se čeká, jediné tlačítko tahu; obraz skládá
                              lib/karta-rozjizdky.ts, bránu uznání a zápis
                              protestu po lodích brana.tsx
  app/sprava/[serie]/page.tsx  tab Kalendář: karta „Ročník · na tahu jsi ty"
                              (úkoly mimo regaty), pás termínů, regaty jako
                              karty s osou Termín → Uznání (karta-regaty.tsx,
                              obraz skládá lib/karta-regaty.ts, osu kreslí
                              společná app/sprava/osa.tsx), akce; taby
                              jsou tři (NA3). `/regaty` a `/kalendar` sem
                              přesměrují, akce formulářů jsou v `regaty/`
  app/sprava/[serie]/lode/[lod]/  detail lodi: přihláška do poháru, kapitáni
                              (jen správci), přejmenování, co se nedá vrátit.
                              Vede na něj tlačítko v pořadí a v Lodích ročníku
                              (lib/detail-lodi-nacti.ts); stará adresa tabu
                              Lodě `/prihlasky?lod=` přesměruje (NA9)
  app/sprava/[serie]/zavod/[zavod]/  okno regaty = Den regaty: jízdní řád
                              14 kroků na čtyřech místech (den.tsx), stav
                              kroků z dat počítá lib/den-regaty.ts; v kroku
                              13 bydlí brána uznání (vysledky/…/uznani.tsx)
  app/sprava/[serie]/tracker/[zavod]/  Lodě na vodě jako tabule (DR16):
                              mapa s jednou tratí (lib/trat-panelu.ts),
                              seznam lodí ve dvou skupinách s piktogramy
                              (odznakyLodi v lib/lode-na-vode.ts), detail
                              lodi s telefony a odepnutím; žije jen od
                              prezence do uznání (lib/okno-lnv.ts)
  app/sprava/stav-regaty.tsx  oddíl „Stav regaty" v patě okna regaty: kroky
                              zpět, zrušení a skrytí na webu s větou následku;
                              pravidla kroků v lib/kroky-regaty.ts
  app/sprava/[serie]/novinky/[zavod]/  Novinky regaty (NA12): články zúžené na
                              ni, dlaždici vidí jen kdo o ní smí psát. Karty
                              (NA14, obraz skládá lib/karta-clanku.ts), formulář
                              i akce sdílí s tabem Novinky ročníku
                              (`clanky/psani.tsx`, `clanky/akce.ts`); návrat
                              k regatě nese `?regata=` (lib/novinky-regaty.ts)
  app/sprava/[serie]/opravneni/  Oprávnění v kartách (NA15): celý ročník, regaty
                              a kdo čeká na roli; obraz skládá
                              lib/karty-opravneni.ts. Formulář se otevírá
                              adresou (`?pridat=`, `?komu=` s id účtu),
                              e-mail do ní nepatří — nese ho cookie (pamet.ts)
  …/boje/[zavod]/              tratě regaty jako řádky, vybraná rozbalená v kartu
                              (osa stavba–hotovo–přijato, lib/karta-trati.ts),
                              pod ní detail se stavbou, prvky a mapkou; pás
                              rozjížděk vede na jejich karty v okně regaty
  app/sprava/druhe-klepnuti.tsx  druhé klepnutí u nevratného úkonu: rozbalovač,
                              věta následku, tlačítko s předmětem
  app/sprava/ikony.tsx        piktogramy správy jedním spritem (`rz-*`), sdílí
                              je karta rozjížďky i karta přihlášek
  …/prihlasky/[zavod]/karta.tsx  karta přihlášek obrazem: osa přihláška →
                              zapsaná → na místě, flotila lodiček, fronta
                              „na tahu jsi ty", listina s trackerem a baterií
  lib/api.ts                  typovaný přístup k API, veřejné čtení
  lib/sprava.ts               volání administrace s tokenem; další lib/*.ts
                              po obrazovkách (kalendar, prihlasky, vysledky…)
  lib/oidc.ts                 přihlášení, sezení v cookie
  lib/blesky.ts               blesky z družice (EUMETSAT, WMS); řádek
                              v pruhu upozornění regaty, jen v den regaty
  app/sprava/obrazek.tsx      nahrání a odebrání obrázku, společné článku
                              i pořadateli; lib/fotky.ts volá API
  lib/schema.d.ts             generované typy — needituj, viz packages/api-client
app/                          mobilní appka (Expo, jen čtení)
  src/app/                    obrazovky, cesty podle souborů
  src/lib/aktualizace.ts      samoaktualizace: kdy se ptát, paměť, pravdivý stav;
                              spouští ji components/aktualizator.tsx
  src/lib/restart.ts          kdy se smí restartovat: zámky obrazovek (start,
                              cíl, stavba) a překážky; nový zámek patří ke
                              každému stavu, který žije jen v paměti
  scripts/telefon.sh          spuštění pro Expo Go, scripts/apk.sh build APK
  scripts/ikona.py            ikona a splash se kreslí kódem
  src/app/prihlaska/          nativní přihláška lodi na regatu; pravidla sdílí
                              s webem (packages/stavba/prihlaska-formular.ts)
packages/stavba/              čistá pravidla společná webu a appce; kopie do
                              obou lib/ vyrábí rozkopiruj.sh, shodu hlídá CI
packages/api-client/          generuj.sh — typy pro web i appku z OpenAPI
jobs/landsat/                 plánovaná úloha (Python): teplota hladiny
                              z Landsatu jednou denně do API
deploy/docker-compose.yml     celé nasazení; háček ho přenáší s každým pushem
deploy/cache/                 nginx s mikrocache před webem (image);
                              test/test.sh ověřuje pravidla v CI před nasazením
tools/fake-api.py             mock ročník jako API, pro vývoj webu bez databáze;
                              identita podle tokenu a osobní cesty /ja/*
                              (jména a pravidla v README, oddíl Web)
tools/fake-api-rocniky.py     tři mocky za jednou adresou: aktuální 2027, minulý
                              2026 a testovací pohár; na přepnutí ročníku
tools/gen-mock.py             vyrábí ten mock; skutečná fakta o ročníku patří sem
tools/dotyk-webu/             kontrola 44 px na webu: Playwright jako telefon
                              s dotykem měří vykreslené stránky správy proti
                              mocku dne regaty; v CI úloha dotyk-webu
tools/stroj.sh                postaví vývojový stroj od nuly (Debian/Ubuntu):
                              docker, .NET, node, tailscale, claude, code-server.
                              Ten stroj se smí zahodit — proto je recept tady
                              a ne v hlavě. Přesune se do platformy, až ho
                              bude potřebovat druhý projekt.
```

**Typy klientů se negenerují ručně.** `packages/api-client/generuj.sh` stáhne
OpenAPI dokument z běžícího API, uloží jeho snímek a vyrobí `schema.d.ts` pro
web i appku. Ruční kopie tvarů se dřív musely držet v hlavě na dvou místech.

**Veřejné čtení pouští prohlížeč z libovolného původu** (CORS, jen GET). Web
renderuje serverem a nepotřeboval to; appka má webový cíl a běží jako origin.

**Převod dat pro zobrazení patří do webu, ne do API.** Výsledky API vydává
po rozjížďkách, protože tak vznikají; tabulka je potřebuje po lodích.
Mobilní appka bude chtít jiný tvar a přepisovat kvůli tomu API by znamenalo
měnit kontrakt kvůli jednomu klientovi.

`DbContext` volej z handleru přímo. Repository vrstvu nepřidávej — EF Core už
jednou abstrakcí nad databází je.

## Pravidla, která nejsou na výběr

Jsou tu proto, že se porušují snadno a opravují draho.

1. **Žádný stav na lokálním disku.** Soubory přes S3-kompatibilní API, nikdy do
   `wwwroot/`. Tohle je nejčastější důvod, proč se služba nedá přestěhovat.
2. **Konfigurace jen z proměnných prostředí.** Žádné `appsettings.Production.json`
   na serveru, žádné klikání v panelu.
3. **Session nikdy v paměti procesu.** Cookie nebo Redis — druhá replika
   in-memory stav neuvidí.
4. **Migrace v kódu**, ne ručně spuštěné SQL přes SSH.
5. **Standardní OIDC.** Aplikace nesmí vědět, kdo je poskytovatel identity.
6. **Fronty přenositelné** — tabulka v Postgresu nebo RabbitMQ. Ne Service Bus, ne SQS.
7. **Odladěné obrazovky: změna nejdřív jako srovnání, pak stavba.**
   Stavitel trati, start rozjížďky (panel startu a odpočet) a cíl
   s dojezdy jsou dlouho laděné a schválené (Filip, 5. 12. 2026). Nejsou
   zamčené. Ergonomii a vzhled je **žádoucí** zlepšovat a appku s webem
   sjednocovat, jenže ne naslepo. Platí to takhle (Filip, 10. 12. 2026):
   - **Bez schválení smí změna jen ubírat, sjednocovat názvy nebo drobně
     stylovat.** Cokoliv, co mění rozvržení, pořadí, ovládání nebo chování
     (co se po klepnutí stane, co zmizí, co se kam posune), se **nejdřív
     ukáže jako návrh** a staví se až po Filipově souhlasu.
   - **Návrh je srovnání:** vedle sebe *jak je to teď* a *jak to chci*,
     u každé změny jedna věta proč a co se tím mění pro rozhodčího.
     Filip musí jít zastavit jednotlivý krok, ne jen celek.
   - **Teď se staví z kódu, ne z paměti.** Stav *teď* je věrná kotva
     z běžícího kódu nebo snímek, nikdy překreslení. Kotvy v appce:
     `app/src/app/serie/[slug]/zavody/[zavod]/{index,cil,stavba}.tsx`,
     `app/src/app/serie/[slug]/stavba.tsx` a `app/src/components/{odpocet,
     radka-trati,znak-boje,mapka-trati,prijeti-trati}.tsx`.
   - **Platí i pro webové protějšky:** cíl ve správě
     (`web/app/sprava/[serie]/vysledky/[zavod]/[cislo]/cil/`) a stavbu trati
     (`…/boje/[zavod]/`). Appka je u cíle novější a odladěnější, takže je
     pro web výchozím vzorem. Kde se web od appky liší, je to buď vědomé
     rozhodnutí, nebo kandidát na sjednocení, a to posuzuj citlivě oběma
     směry.
   - Do zadání sub-agenta to patří výslovně, protože sám si to neodvodí.
8. **Tabule bez regrese.** *„Současná forma tabule vypadá skvěle, tak dávej
   pozor na regresi"* (Filip, 9. 12. 2026). Platí pro ni totéž co pro bod 7:
   změna smí ubírat, sjednocovat nebo drobně stylovat, ale rozvržení, pořadí
   panelů a chování karuselu se nemění. Nové věci se **přidávají tak, aby se
   nic nepřerovnalo**. Kotvy:
   `web/app/serie/[slug]/zavody/[zavod]/tabule/{obrazovka,karusel,poradi-tridy,
   rozjizdky,vysledky,infopanel,semafor,vlajka,teaser}.tsx`
   a `web/lib/{tabule,rezie-tabule,rozjizdky-tabule,tabule-udalosti}.ts`.
   Návrh podob tabule a jeho rozhodnutí žijí v
   `docs/konzilium/rezie-tabule/ZAVER.md`.

## Pojmenování

Doménové entity **česky bez diakritiky**: `Zavod`, `Rozjizdka`, `Prihlaska`,
`Vysledek`. Zbytek anglicky: `CreateZavodHandler`, `ZavodResponse`.

Rozjížďka není *heat* ani *race* a přihláška do ročníku není *entry* — přesný
protějšek neexistuje, takže by ho každý překládal jinak a pokaždé znovu.
S pořadatelem i rozhodčím se navíc mluví česky a kódy závodních pravidel
(`DNF`, `OCS`) se nepřekládají tak jako tak.

Řez se jmenuje `Serial`, ne `Serie`: třída `Serie` uvnitř jmenného prostoru
`Serie` se v C# pere sama se sebou.

## Pasti, na které jsme už šlápli

Nejsou to konvence, ale fakta o prostředí. Každá stála čas.

**Časy do databáze patří v UTC.** Npgsql odmítne zapsat `DateTimeOffset`
s jiným posunem než nula do `timestamp with time zone`. Skutečná data mají
`+02:00`, takže import bez `ToUniversalTime()` padne až uprostřed zápisu.
Test s letním posunem to hlídá.

**V kontrolách zdraví piš `127.0.0.1`, ne `localhost`.** V kontejneru se
`localhost` překládá nejdřív na `::1`, kde aplikace neposlouchá — kontejner
je pak `unhealthy`, přestože aplikace běží, a Traefik ho vyřadí.

**Alpine image nemá ICU a `StringComparer.CurrentCulture` v něm lže.**
Oficiální `dotnet/aspnet:*-alpine` jede s `DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=true`,
takže porovnávání spadne na ordinální a `Č` se řadí až za `Z`. Vývojový stroj
i runnery CI ICU mají — pořadí lodí se stejnými body proto vycházelo v testech
jinak než na produkci a nešlo to poznat odnikud než z výsledkové tabulky.
Proto je v `Dockerfile` `icu-libs` a porovnává se explicitně přes `cs-CZ`;
Program.cs při startu upozorní, kdyby ICU zase zmizelo.

**Bezpečnostní varování z `next build` mluví o tom, co máš nainstalované,
ne o tom, co je v repozitáři.** Build se na zranitelné verzi jednou zastaví
s doporučením `next upgrade --agent=security` a projde až napodruhé. Jenže
tu verzi čte z `node_modules`, takže zastaralý checkout vyvolá poplach nad
závislostí, která je v `package.json` dávno opravená — a nabídnutý příkaz
by tu uškodil, protože Next je připnutý přesně jako zbytek platformních
závislostí a upgrade by to připnutí přepsal. **Nejdřív porovnej, co je
nainstalované, s tím, co je v `package.json`:**

```bash
node -e "console.log(require('./web/node_modules/next/package.json').version)"
```

Nesedí-li to, je oprava `npm --prefix web ci`, ne upgrade. Ověřeno
22. 11. 2026: ze sedmi checkoutů na stroji měly tři starou instalaci a dvě
z nich verzi ve zranitelném rozsahu GHSA-mfr8-8qww-v76h (16.3.0–16.4.4),
přestože `main` je od 17. 11. na 16.4.6 (`b1ff6209`). Worktree se po
vytvoření neinstalují samy a `git pull` do `node_modules` nesáhne.

**Instalace přes kabel nestačí, když je v kanálu novější aktualizace.**
`app/scripts/iphone.sh` postaví Release a nainstaluje ho, jenže appka si
z kanálu `preview` stáhne novější aktualizaci a spustí **ji** místo
zabudovaného kódu. Do balíčku 19 (27. 11. 2026) to bylo hned při startu
(`fallbackToCacheTimeout: 5000`); od něj je to `0`, takže se nejdřív spustí
zabudovaný kód a staženou verzi použije `Aktualizator` v bezpečné chvíli,
nejpozději další studený start. Čerstvě nainstalovaná appka tak běží na starším
JavaScriptu a vypadá to, že se změna neprojevila — 17. 11. 2026 to stálo
půl hodiny hledání v kódu, který byl správně. Co kanál zrovna nabízí, řekne
dotaz na manifest:

```bash
curl -sD - -o /dev/null https://u.expo.dev/<projekt> \
  -H 'expo-platform: ios' -H 'expo-protocol-version: 1' \
  -H 'expo-channel-name: preview' -H 'expo-runtime-version: <otisk>' \
  -H 'accept: multipart/mixed'
```

Totéž bez skládání hlaviček: `cd app && scripts/manifest.sh preview ios
<otisk>`, otisk je v `app/otisk.json`.

Cesta ven je **publikovat aktualizaci pushem** a appku restartovat, ne
instalovat podruhé. Z ruky ji nepublikuj: `eas update` nedostane proměnné
`EXPO_PUBLIC_*` ze shellu a Metro je zapéká do bundle, takže by vyšla
appka s prázdnou adresou poskytovatele identity a vypnutým přihlašováním
(stalo se 28. 10. 2026). CI to dělá přes `--input-dir` s hodnotami
z `eas.json`.

**Nativní otisk se posouvá potichu.** Zdrojem otisku je `app.json`,
obrázky, na které odkazuje, a nativní kód závislostí i `app/modules`;
skripty v `package.json`, `eas.json` ani `.gitignore` od balíčku 19 ne
(`app/fingerprint.config.js`). Posunutý otisk znamená, že telefony
s dnešním balíčkem aktualizaci po síti nedostanou — a nic přitom neselže.
Od 27. 11. 2026 to hlídá úloha `otisk` proti `app/otisk.json`: posun se
zapíše vědomě v témže commitu (`cd app && scripts/otisk.sh --zapis`),
jinak úloha spadne a nevyjde ani aktualizace, ani balíček do Play. Hláška
„node_modules neodpovídá package-lock.json" není posun: spraví ji `npm ci`,
ne zápis.

**`pod install` na tomhle stroji chce UTF-8 locale.** `npx expo prebuild`
projde, ale instalace podů za ním spadne na
`Unicode Normalization not appropriate for ASCII-8BIT`
(`Encoding::CompatibilityError`) — v shellu tady není `LANG` ani `LC_ALL`
nastavené a CocoaPods to v hlášce sám říká. Vypadá to jako vada projektu,
přitom to je prostředí:

```bash
cd app && LANG=en_US.UTF-8 npx expo run:ios --configuration Release
```

Pozor, `expo prebuild` **smaže a znovu vytvoří `ios/`** ještě než na pody
dojde, takže po spadnutí zůstane nativní projekt bez `Pods` i bez
`Podfile.lock` a další build musí začít odtamtud. Ověřeno 26. 11. 2026 při
přidání `expo-camera` a `expo-image-picker`.

**Jméno DTO musí být unikátní v celém API.** Schémata OpenAPI žijí
v jediném jmenném prostoru, takže druhý `ZastavkaDto` nevznikne — `$ref`
se sveze na ten existující a vygenerovaný klient dostane tvar, který ta
cesta nikdy nevrátí. 17. 11. 2026 to odhalila až kontrola typů v appce;
kdyby se tvary náhodou shodovaly, projde to tiše a rozbije se to až
u klienta.

**Subdomény jen jednoúrovňové.** Bezplatný certifikát Cloudflare kryje
`*.klihovka.cz`, takže `api.orlickypohar.klihovka.cz` selže na TLS dřív, než
požadavek dojde na server. Proto `orlickypohar-api.klihovka.cz`.

**Integrační testy lokálně jedou.** Chtějí **běžící kontejnerový
runtime**, nic víc: Testcontainers si socket najde samo přes `~/.docker`,
takže `DOCKER_HOST` ani `TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE`
nastavovat nemusíš.

```sh
colima start        # po restartu stroje je potřeba; sama se nespustí
dotnet test         # celá sada, integrační včetně
```

**Runtime je colima**, rozhodnuto 22. 11. 2026. `docker context` na ni
ukazuje, Docker Desktop (`/Applications/Vývoj/Docker.app`) je zastavený a
zůstává jen jako záloha — zapne se `docker context use desktop-linux` plus
spuštěním aplikace. Dvě pasti: colima **není služba** (`brew services list`
ji má jako `none`), takže po restartu Macu neběží a `docker` příkazy
spadnou se záhadnou chybou na mrtvém soketu — pomůže `colima start`. A
Desktop se zastavuje jedině `docker desktop stop`; `osascript -e 'quit app
"Docker"'` procesy nechá běžet.

**Proč to tady stálo třikrát špatně**, než se to ověřilo. Nejdřív že je
nedostupný Docker Hub (byla to prý firemní síť), pak 22. 11. 2026 že na
stroji není runtime vůbec. Ani jedno nebyla pravda: Desktop byl
nainstalovaný celou dobu, jen přesunutý do `/Applications/Vývoj`,
zatímco symlinky v `/usr/local/bin` míří na `/Applications/Docker.app`,
kde už neleží — proto `which docker` nic nenašel a vypadalo to jako
chybějící instalace. (`docker` je v cestě až od `brew install colima
docker`.) Hub dostupný je taky.

Ověřeno 22. 11. 2026, po instalaci colimy a se zastaveným Desktopem:
**387 integračních testů za 10 s**, celá sada 1186 za 19 s.

Ta neznalost stála jednu noc **dvě červená CI**, protože chybu
v integračním testu bylo vidět teprve z běhu po pushi. Pravidlo z toho
zůstává i teď, kdy se dá otestovat lokálně:

1. před pushem pusť celou sadu, ne jen `--filter "Category!=Integracni"`;
2. a po pushi se na běh **podívej, než začneš další věc**.

Kdyby žádný runtime neběžel a bylo to naspěch, `--filter
"Category!=Integracni"` projde bez něj — ale integrační chybu ti to
nenajde.


## Zdraví a nasazení

- `/health` je liveness — běží proces.
- `/health/ready` je readiness — drží i databáze. Používá to rolling deploy.
- Migrace databáze se pouští při startu. U jedné repliky je to správně; až budeš
  škálovat, přesuň ji do samostatného kroku v CI.

## Pozor na škálování

`IHostedService` s pravidelnou úlohou se spustí tolikrát, kolik běží replik.
Než přidáš druhou, dej tomu zámek v databázi nebo oddělený scheduler kontejner.

## Změny schématu

Rozšiř a stáhni, nikdy přejmenování v jednom kroku: přidej nový sloupec, zapisuj
do obou, přepni čtení, starý zahoď. Tři nasazení, žádná odstávka, každé vratné.

## Sdílený kód

Knihovnu zakládej až tehdy, kdy tu samou věc kopíruješ **potřetí**. Abstrakce
postavená ze dvou vzorků skoro vždy trefí špatnou hranici.

## Identita

Aplikace **nikdy** nepoužívá `sub` z tokenu jako svůj primární klíč uživatele.
Vždy vlastní interní `UserId` a tabulka vazeb `(issuer, subject) → UserId`.

Důvod: OIDC standardizuje přihlášení, ne migraci identity. Garantovaně unikátní
je až dvojice `(iss, sub)` a při změně poskytovatele se mění obojí. Hesla,
passkeys, MFA faktory ani sessions přes OIDC nepřenese nikdo. Tahle jedna tabulka
je rozdíl mezi výměnou poskytovatele a datovou migrací.

Kód specifický pro konkrétního poskytovatele drž v jednom adaptéru, ne rozsypaný
po aplikaci.

## Co platí pro aplikační kód a co pro platformu

Pravidlo „sdílet až po třetí kopii" platí **jen pro aplikační kód**.

Platformní kontrakty se distribuují centrálně od začátku, protože bezpečnostní
a provozní pravidla nesmějí ve třech projektech nezávisle zmutovat:
znovupoužitelné CI workflow, základní image, autentizační adaptér, tvar health
endpointů a formát logů.

## Provozní hygiena

Věci, které se snadno vynechají a projeví se až v provozu:

- **Rotace logů.** Docker ve výchozím stavu rotaci nemá a `json-file` zaplní disk.
- **Limity paměti a CPU per kontejner.** Bez nich vyhladoví jeden build celý stroj
  a OOM killer nemusí zabít viníka.
- **`CONNECTION LIMIT` per databázová role.** Několik skoro prázdných aplikací
  společně vyčerpá limit clusteru.
- **Alert na zaplnění disku** na 70 / 85 / 95 %.
- **Retenční pravidla od začátku**, ne až když je tabulka plná.

## Kontrakt platformy — typ `http-service`

Tenhle kontrakt platí pro **dlouho běžící HTTP službu**. Není univerzální:
poller, worker bez HTTP, jednorázová dávka ani MQTT broker do něj nezapadají
a nemají kvůli platformě provozovat falešný HTTP server. Typy `worker`
a `scheduled-job` přidej, až první takový workload skutečně vznikne.

1. poslouchá na portu z proměnné prostředí, výchozí 8080
2. má `/health` (liveness) a `/health/ready` (readiness)
3. běžnou konfiguraci bere z proměnných prostředí
4. **tajemství čte ze souborů v `/run/secrets`**, ne z prostředí — proměnné
   prostředí vidí přes `docker inspect` každý s přístupem k Docker daemonu
5. loguje strukturovaně na stdout
6. nedrží na lokálním disku nic autoritativního (dočasný scratch je v pořádku)

Splnit se to dá v libovolném jazyce na pár desítek řádků. Proto může být
HTTP služba v Pythonu nebo Go, aniž by se cokoliv v platformě měnilo.

## Rozpočet databázových spojení

`CONNECTION LIMIT` na roli sám o sobě nestačí — bez sladění s poolem jen změní
přetížení na náhodné chyby v aplikaci. Musí platit obojí:

    suma limitů rolí + rezerva pro správu  <=  max_connections
    pool max aplikace                      <=  connection limit její role

Rezervu pro migrace, monitoring a ruční zásahy drž mimo aplikační součet.

## Verzování platformních kontraktů

Centrální distribuce bez verzování jen přesouvá drift z kopírovaných souborů do
skryté vzdálené závislosti — a jedna změna pak rozbije všechny projekty při
příštím buildu.

Znovupoužitelné workflow a základní image proto **připínej na tag, ne na `main`**.
Aktualizace je vědomé PR, ne překvapení. Vlastní package framework je zatím
předčasný; stačí připnutí a changelog.

## Útěkový nácvik

Nácvik **nesmí mít právo měnit produkční kontrolní rovinu**. Idempotence chrání
před opakovaným během proti témuž cíli, ne před tím, že testovací běh sáhne na
produkční DNS, bucket, credentials nebo callback URL.

Nácvik má vlastní subdoménu, vlastní credentials, vlastní bucket a explicitní
`target=drill`. Obnova dat je při něm read-only nebo do odděleného úložiště.

Kadence čtvrtletně plus po zásadní změně platformy. Měsíčně by to při rozpočtu
pět hodin týdně sežralo skoro sedm týdnů ročně.

## Změny veřejného API

Vygenerovaný TypeScript klient chrání jen tu verzi, kterou zrovna stavíš.
**Mobilní aplikace zůstávají u uživatelů na telefonech** a po breaking změně
backendu se rozbijí.

Před prvním mobilním vydáním proto plat pravidlo: změny API jsou **jen
aditivní**, nebo se API verzuje. Nepotřebuješ na to framework, jen rozhodnutí.

## Idempotence importu

Ročník se nahrává souborem přes `POST /import/serie`. Druhé odeslání téhož
souboru **nesmí nic zduplikovat** — opravený výsledek se přepíše, nic nepřibude.

Idempotence stojí na **přirozených klíčích**, ne na umělém importním
identifikátoru: série podle slugu, závod podle slugu v sérii, rozjížďka podle
čísla v závodě, výsledek podle dvojice rozjížďka × účast. Sloupec „externí id"
by do schématu propsal tvar zdrojového souboru, a ten se s každým ročníkem mění.

Přejmenovaná regata se proto neřeší novým identifikátorem, ale větou v souboru:
`puvodniSlug` říká, pod kterou adresou ta regata v ročníku už leží. Import ji
přejmenuje, **adresu nechá** a zůstane idempotentní. Bez toho by z přejmenování
vznikl druhý závod a tomu původnímu by zůstaly výsledky.

Dvě věci na to navazují a nesmějí se rozvázat:

1. **Unikátní indexy** `(SerieId, LodId)` na přihlášce a `(RozjizdkaId, UcastId)`
   na výsledku. Bez nich by duplicitu odhalilo až rozdvojené pořadí v seriálu.
2. **Celá dávka, nebo nic.** Napůl naimportovaný ročník je horší než žádný,
   protože chybějící výsledky nikdo nepozná.

Známé omezení: osoby se párují podle jména a příjmení, lodě podle názvu. Dva
Jani Novákové v jednom ročníku splynou. Při velikosti startovního pole je to
únosné; alternativou by bylo vymýšlet lidem identifikátory, které nikde neexistují.

**Idempotence ale nechrání před zastaralým souborem.** Soubor připravený
jednou přepíše výsledky a publikaci, které vznikly během sezóny — obojí jsou
platná data a import to sám nepozná. Proto má tři režimy: `nahled` nic
neuloží a vrátí, co by se stalo, `bezpecny` (výchozí) odmítne dávku, která
by přepsala provozní výsledky, a `oprava` to udělá vědomě a jen s otiskem
z náhledu. Podrobně v `docs/PLAN.md`, oddíl *Zastaralý soubor ročníku*.

## Nasazení

Nasazuje CI, ne člověk. Push do `main` postaví **dvě image** (API a web),
zavolá nasazovací háček na serveru a ten je vymění — včetně
`deploy/docker-compose.yml` ze stejného commitu, takže nová proměnná nebo
tajemství dojede spolu s kódem.

Když nasazení selže po výměně compose, háček vrátí původní zpátky. Nové
tajemství ale musí na serveru **existovat předem**, jinak kontejner nenaběhne
— a musí patřit uživateli, pod kterým aplikace běží (UID 1654), ne `deploy`.

**Nasazení je vlastní úloha `nasazeni`, ne poslední krok buildu** (6. 10.
2026, po oponentuře). Má tři vlastnosti, které každá řeší jednu skutečnou
nehodu:

1. **Čeká na testy** (`needs: [build, appka, integrace]`). Dokud byl deploy
   krokem buildu, běžel vedle integrace — červená integrace tak mohla
   znamenat **už nasazenou** vadnou verzi.
2. **Jedno nasazení naráz** (`concurrency: nasazeni-produkce`,
   `cancel-in-progress: false`). Platí pro všechny cesty do produkce včetně
   ručního spuštění.
3. **Brání návratu produkce do minulosti.** Fronta sama nestačí: GitHub řadí
   podle okamžiku vstupu do skupiny, ne podle stáří commitu, takže pozdě
   doběhlý starý build se zařadí za novější. Před odesláním se proto čte
   `/verze` běžícího API a commit, který je jeho **předkem**, se neposílá.
   Když se verze přečíst nedá, nasazení se **zastaví** — výpadek `/verze` by
   jinak ochranu obešel a vypadalo by to jako obyčejné nasazení. Cesta ven
   je výslovná: ruční spuštění s volbou `obnova`.

**Tahle kontrola sama je jen zúžení** — mezi přečtením verze a odesláním je
okno a skupina souběhu ho zavírá jen pro naše vlastní cesty. **Záruku dává
háček** (8. 10. 2026, `platform#7`): pod jedním zámkem přečte, co naposled
nasadil, porovná s `X-Deploy-Sha` a `X-Deploy-Poradi` a teprve pak sáhne na
produkci; stav zapisuje taky ještě pod zámkem. Starší commit odmítne
čtyřistadevítkou. Proto se k požadavku přikládá **čas commitu**
(`X-Deploy-Poradi`): server repozitář nemá a předka od potomka sám nepozná.
Výslovné vrácení prochází přes `X-Deploy-Obnova: ano`.

**Obě služby vydávají `/verze`** s commitem, ze kterého je image (build arg
`VERZE`). Nasazení si tím po sobě ověří, co doopravdy běží — `Healthy` a HTTP
200 vrací i verze, která tam visí z minula, takže samy o sobě nedokazují nic.
Čeká se omezeně a pak se **musí vědět**: neověřený výsledek je chyba, ne
varování, i po obnově. Zelená nad službou, o které nevíme, co na ní běží, je
falešná jistota.

**Zámek na serveru je hotový** ([platform#7](https://github.com/file-pb/platform/issues/7),
8. 10. 2026). Souboj obou pořadí proti skutečnému háčku jede
`deploy-hook/zkouska.py` v repozitáři platformy — v obou případech skončí
produkce na novějším commitu. Zkouška přitom našla chybu v první podobě
opravy: stav se zapisoval až po uvolnění zámku, takže se mezi zápis
a kontrolu druhého požadavku pořád vešla mezera.

**Selhání přenosu není selhání nasazení.** Odpověď háčku není důkaz, že se
nasadilo, a její ztráta není důkaz, že se nenasadilo: mezi GitHubem
a hostitelem je proxy a ta umí spojení zahodit nad nasazením, které už
doběhlo. Krok `Deploy` proto návratový kód `curl`u jen zapamatuje a verdikt
vynáší až ověření `/verze`.

Změřeno pětkrát se stejným tvarem — 10. 11. 2026 u `fed3857` vrátila proxy
520 po 43 s; 17. 11. 2026 třikrát `curl: (56) Recv failure: Connection reset
by peer` po ~60 s (běhy 44182164236 u `e80c6e20`, 44186217325 u `4f6390a2`
a 44196148901 u `c526d726`); 22. 11. 2026 jednou u `12f22c9f` (běh
45070281902). Pokaždé API i web vydávaly přesně ten commit, který se
posílal, a opakované spuštění spadlé úlohy prošlo.

Ten čtvrtý případ je nejčistší důkaz, protože ho nepřečetl člověk ručně:
spadl v 23:05, a **následující běh si v kroku „Co běží na produkci" přečetl
`c526d726`** — nasazení tedy proběhlo, zatímco úloha hlásila selhání.

**Ten pátý je jiný a oprava ho nechytá.** Krok `Deploy` neskončil nenulovým
kódem `curl`u, ale po 57 s stavem **`cancelled`** — takže větev `|| kod=$?`
vůbec neproběhla, `prenos=selhal` se nenastavilo a krok `Ověřit, co
doopravdy běží` se **přeskočil** na svém `if: !cancelled()`. Úloha tedy
spadla, aniž by se kdokoliv podíval na produkci; ta přitom běžela `12f22c9f`
na API i na webu, tedy přesně to, co se posílalo. Následek byl ten známý:
`aktualizace-appky` se kvůli `needs: [nasazeni]` neprovedla. Tady to
samo zarostlo, protože hned další push nasadil novější commit. Od 27. 11.
2026 vydání na barvě nasazení nevisí (*Vydání do telefonů* níž).

`!cancelled()` tam stojí schválně, aby zrušený běh nedržel pět minut
čekáním na `/verze`. Jenže zrušení kroku a zrušení běhu se tím nerozliší,
a právě ten rozdíl tu chybí. **Je to otevřená věc**, ne opravená: záplata
by znamenala vybrat si mezi falešnou červenou, která přeskočí vydání do
telefonů, a zrušeným během, který se pět minut nedá zabít.

**Nepleť si to s druhým „cancelled", které je v pořádku.** Skupina
souběžnosti `build-deploy-${{ github.ref }}` drží na `main` **jediný
čekající běh**, takže novější push ten starší čekající zruší. Pozná se to
spolehlivě: zrušený běh má `jobs: []` — žádná úloha v něm neproběhla, tedy
ani nasazení. O ověření nikdo nepřichází, protože CI staví strom, ne diff:
co ten commit přinesl, se ověří v tom novějším. Doloženo 22. 11. 2026:
`582265e7` vznikl v 21:31:52 UTC a zemřel v 21:32:55, sedm vteřin po
commitu `a83ed589`.

Viník v cestě potvrzený není a oprava ho nepotřebuje. Jedno ale víme:
**pevný strop na minutě to není.** První nasazení po téhle opravě
(`b870bd39`) trvalo 118 s a přerušené nebylo. Resety jsou nahodilé.

**Následek planého poplachu nebyl kosmetický.** `aktualizace-appky` měla
`needs: [nasazeni]`, takže červená úloha nasazení **přeskočila vydání
aktualizace do telefonů**. Server běžel nový kód a appka starý JavaScript,
a poznat se to dalo jen dotazem na manifest `u.expo.dev`. 17. 11. 2026 to
stálo půl hodiny hledání v kódu, který byl správně.

Pravidlo výš se tím **nezměkčuje**. Nesedící nebo nepřečtená verze je dál
chyba, ne varování, i po obnově. Mění se jen to, že o výsledku rozhoduje
stav produkce, ne průchodnost jednoho HTTP spojení. Chování ve třech
případech:

| Háček | `/verze` | Úloha |
|---|---|---|
| odpoví | sedí | zelená |
| neodpoví | sedí | **zelená**, do souhrnu běhu se napíše, že odpověď chybí |
| neodpoví (nebo odpoví) | nesedí nebo se nedá přečíst | **červená** |

Ochrany popsané výš se toho netýkají: zámek na serveru, `X-Deploy-Sha`,
`X-Deploy-Poradi` i zákaz posílat commit, který je předkem běžící verze,
zůstávají beze změny.

**Vydání do telefonů na nasazení nevisí** (27. 11. 2026). Úloha
`aktualizace-appky` dřív publikovala podle diffu jednoho pushe, visela na
`needs: [nasazeni]` a selhání měla zelené (`continue-on-error`) — takže
aktualizace se tiše ztrácely a nikdo nevěděl, na čem který telefon jede.
Teď platí:

1. **Rozhoduje stav, ne diff.** `app/scripts/publikovat.sh` se zeptá
   serveru aktualizací stejně jako telefon (`app/scripts/manifest.sh`),
   z jakého commitu je to, co kanál nabízí (`eas update:view`), a publikuje,
   když se od toho commitu změnily **vstupy bundlu** nebo pro dnešní otisk
   nic neleží. Zrušený běh tak nic neztratí, první další běh rozdíl uvidí.
   Vstupy bundlu jsou `app/src`, `app/assets`, `app/modules`, `package.json`
   s lockfilem, `app.json`, `eas.json`, `tsconfig.json`
   a `fingerprint.config.js` (ověřeno exportem se source mapami); skripty,
   zkoušky, texty pro Obchod Play, dokumentace ani `otisk.json` publikaci
   nespustí. Seznam i výjimky jsou v `publikovat.sh` (`VSTUPY_BUNDLU`,
   `MIMO_BUNDL`); změna pod `app/`, která není v žádném z nich, rozhodnutí
   zastaví, dokud ji někdo nezařadí. Typy `*.d.ts` v `src` vstupem nejsou
   (`schema.d.ts` se mění s každou změnou API) a závislosti se posuzují
   podle toho, co appka za běhu může vzít: dosažitelnost z `dependencies`
   v lockfilu, bez nástrojů a `@types/*` (28. 11. 2026). Import ze `src`
   mimo vstupy, holý import balíčku mimo běhové závislosti a instalační
   háček v `package.json` rozhodnutí zastaví.
2. **Nikdy do minulosti.** Publikuje jen špice mainu a nikdy commit, který
   je předkem už publikovaného. Ruční `eas update:roll-back-to-embedded`
   automatika přebije teprve opravou vpřed — změnou vstupů bundlu od
   commitu, který sem CI naposledy publikovalo. Rozhoduje historie, ne datum
   commitu: oprava napsaná před návratem a odeslaná po něm je taky oprava.
   Bez záznamu v API se rozhodnutí zastaví.
   **Stejně ruční návrat na starší aktualizaci** (`eas update:rollback`,
   `republish`, `delete`): ty vrátí do kanálu předchozí skupinu i se
   starým commitem A, zatímco CI naposledy publikovalo B. Rozhodnutí proto
   čte z API, co sem CI kdy publikovalo (`GET /appka/publikace`, token
   `APPKA_TOKEN`), bere nejnovější commit podle historie gitu, ne podle
   času zápisu, a je-li B potomkem vydávaného A, publikuje jen opravu vpřed
   — změnu vstupů bundlu od B. Do souhrnu běhu napíše „kanál je ručně
   vrácený na A; čeká se na opravu ve vstupech bundlu". Nečitelné API
   rozhodnutí zastaví (výpadek spojení a 5xx se zkusí třikrát).
3. **O kompatibilitě rozhoduje `/verze`.** Úloha počká, až doběhnou testy
   (`build`, `appka`, `integrace`, `otisk`) a nasazení, ale na barvě nasazení nevisí:
   publikuje, jen když API běží tenhle commit nebo novější. Nečitelná verze
   publikaci zastaví. **Testy hlídají jen publikaci** (krok *Smí se
   publikovat?*): rozhodnutí a dorovnání běží při každém běhu na špici
   mainu, i za červených testů — jen čtou EAS a API a zapisují, co v kanálu
   už leží. Neprošlé testy tuhle úlohu nečervení (běh je červený kvůli
   nim), nezjistitelný výsledek testů ano.
4. **Zapisuje se hned, ověřuje se jako telefon.** Publikace se zapíše do
   API (`POST /appka/publikace`) s commitem a otiskem hned po `eas update`,
   ještě před ověřením: ochrana proti ručnímu návratu stojí na tom, že API
   zná publikace z CI (28. 11. 2026; dřív se zapisovalo až ověřené
   a nepovedené ověření publikaci z API vynechalo). Když zápis nebo
   `eas update` selže, další kombinace se nepublikují. Kanál vrácený
   člověkem na cokoliv jiného než poslední zapsanou publikaci z CI (i na
   publikaci z cizí větve nebo bez commitu) je ruční návrat. Pak musí server aktualizací vrátit právě
   publikované ID. A **každý běh pošle do
   API znovu všechno, co kanály pro dnešní otisk vydávají** (krok
   *Dorovnat zápis do API*, zápis je idempotentní): selže-li zápis po
   publikaci, doplní ho další běh, pokud ji kanál pořád vydává. Dřív zapisoval jen běh, který sám
   publikoval, a ten další skončil zeleně nad publikací, o které API neví.
   Commit jde do API jen z historie rozhodovaného commitu; ruční publikace
   z cizí větve se zapíše bez něj, aby se po sloučení netvářila jako
   publikace z CI.
   Kanál vrácený na vestavěný bundle se zapíše jako návrat
   (`POST /appka/navrat`, 5. 12. 2026) a přehled flotily pak bere vestavěný
   bundle jako aktuální; dřív telefony na něm svítily jako pozadu.
5. **Dorovnání bez pushe.** Plánovaný běh každých šest hodin pustí jen tuhle
   úlohu nad špicí mainu: rozhodne a dorovná vždycky, publikuje znovu, když
   vydání toho commitu neprošlo a jeho testy ano. Má vlastní skupinu
   souběhu — ve společné by jako novější čekající běh zrušil čekající push
   i s nasazením.

Selhání kteréhokoliv kroku je chyba, i chybějící `EXPO_TOKEN`. Rozhodnutí
se dá vyzkoušet bez sítě s podvrženým stavem kanálu a záznamy z API:
`cd app && scripts/publikovat.sh rozhodni <commit> commit:<publikovaný>
zapsano:<sha>,<sha>`. Celý běh včetně kroku dorovnání hlídají
v úloze `appka` dvě zkoušky bez sítě: `app/scripts/zkouska-rozhodnuti.sh`
(rozhodnutí na syntetické historii) a `app/scripts/zkouska-behu.sh`
(podvržený server aktualizací, eas-cli a API; co jde do dorovnání a na
který endpoint, i návrat na vestavěný bundle).

## Testy

Bez databáze a bez Dockeru, v CI běží první:

- **`ModelTests`** — model proti migracím.
- **`KontraktTests`** — tvar importního souboru a pravidla, která má mock
  dodržet (třeba že se škrtá až při čtyřech odjetých rozjížďkách).
- **`BodovaniTests`** — body závodu z rozjížděk, kódy, škrty, verze
  bodovacích pravidel. Čisté funkce.
- **`SerieTests`** — průběžné pořadí proti **skutečnému sešitu rozhodčího**
  (`data/2026-poradi-rozhodci.json`). Nejcennější zkouška, jakou ten kód má.

Značka `Category=Integracni`, potřebují běžící runtime — lokálně stejně jako v CI:

- **`ImportTests`** — idempotence a mazání proti reálnému PostgreSQL přes
  Testcontainers. Schválně ne in-memory provider: stojí to na unikátních
  indexech, které by fake databáze neověřila. Od 6. 10. 2026 i režimy
  importu a kolize se zastaralým souborem. **Databázi sdílí celá kolekce
  a nic se neuklízí**, takže každý test si musí vyrobit ročník s vlastním
  slugem; sdílený slug znamená, že si testy přepíšou data pod rukama.
- **`CteniTests`** a **`PoradiTests`** — veřejné čtení a průběžné pořadí,
  hlavně hranice publikovanosti.
- **`VysledkySpravaTests`** — workflow výsledků a zápis z vody: dojezd
  s časem od startu, poznávací znak, celkové pořadí napříč kategoriemi,
  snímky dvou zapisovatelů a revize sady, která brání přepsání novější
  opravy starými daty.
- **`KapitanstviSpravaTests`** a **`SmerniceSpravaTests`** — určení kapitána
  a stažení směrnice z vývěsky. Obojí patří k databázi, ne k čistým testům:
  drží to transakce a zámek řádku, a bez nich je pravidlo jen zdání.

`data/2026-nanecisto.json` má **skutečná jména lodí a vymyšlené výsledky**;
vyrábí ho `tools/gen-mock.py` s pevným seedem. Skutečná fakta o ročníku patří
do generátoru, ne do vygenerovaného souboru — jinak je příští běh přepíše.
`data/2026-poradi-rozhodci.json` je naproti tomu **skutečný sešit rozhodčího**.
