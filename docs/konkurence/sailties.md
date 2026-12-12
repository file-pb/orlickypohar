# SailTies × Orlický pohár (12. 12. 2026)

Podklady: [DIGEST.md](DIGEST.md), weby a obchody s aplikacemi (čteno
12. 12. 2026, bez účtu), kód poháru v tomto repozitáři. Co je jen tvrzení
SailTies o sobě, nese značku *(marketing)*. Co se dohledat nepodařilo,
nese značku *neověřeno*.

## 1. Verdikt

**Je to jiný trh. SailTies je osobní lodní deník, CV jachtaře a síť pro
hledání posádky, s byznysem v prodeji plaveb. Pořadatel regaty v něm
nenajde nic, co pohár dělá. Hrozba je nízká, s výchozím odhadem „vysoká"
nesouhlasím.** Odhad nejspíš vznikl ze slov tracking, posádka a appka.
Všechna tři u SailTies znamenají soukromou plavbu, ne závod. Nic
nenaznačuje, že se do správy závodů chystají: blog nemá roadmapu ani
článek o řízení závodu a růst v roce 2026 šel do Adventures (4.0.0)
a Crew Match (4.2.0)
([blog](https://sailties.net/blog), [o nás](https://sailties.net/about-us)).

## 2. Funkce

| Funkce | SailTies | Pohár (kód) |
|---|---|---|
| Přihlášky | nemá ([kluby](https://sailties.net/businesses/clubs-and-groups): k závodům jen e-mail) | ročník i regata: `Features/Serial/PrihlaskyRocniku*.cs`, `Features/Zavody/Prihlasky*.cs` |
| Prezence | nemá | karta přihlášek „na místě", kapitán u stolu (`Features/Lode/KapitanUStolu.cs`) |
| Tracking | GPS deník, offline *(marketing)*, živý odkaz bez účtu *(marketing)* ([Plus](https://sailties.net/digital-logbook/plus)) | záznam v appce s frontou a doposláním (`app/src/lib/tracker/nahravani.ts`), Lodě na vodě ve správě |
| Start a odpočet | nemá | appka: ZPJ 26, hlas, klakson, odložení, odvolání (`app/src/lib/start.ts`, `components/odpocet.tsx`) |
| Cíl a dojezdy | nemá | klepání v cíli, návrh dojezdu z trasy (`Features/Zavody/CilZTrasovani.cs`), dva zapisovatelé |
| Bodování a škrty | nemá; jen žebříček mil skupiny | `Features/Bodovani/`, verze pravidel, ověřeno proti sešitu rozhodčího (`SerieTests`) |
| Handicapy | nemá | taky nemá: jede se line honours, model počítá s koeficientem (PLAN, oddíl *Handicap*) |
| Protesty | nemá | podání z telefonu v limitu ZPJ 60.3(b) od 11. 12. 2026 (`Features/Zavody/Protesty.cs`, `PodaniProtestu.cs`); tresty za jízdy |
| Veřejné výsledky | nemá | web, pořadí seriálu, historie ročníků (`web/app/serie/[slug]/poradi`) |
| Tabule a přenos | widget s mapou členů pro web a klubovnu *(marketing)* | tabule regaty s karuselem a mapou (`…/zavody/[zavod]/tabule/`) |
| Replay | animace plavby od 4.1.0, „kolekce" i pro regatu (Plus) ([App Store](https://apps.apple.com/gb/app/id1507376381)) | přehrávka na mapě tabule (`web/app/mapa-trackeru.tsx`, `prehravkaMs`) |
| Deník a plavby | **jádro produktu**: míle, CV do PDF, kvalifikace, statistiky (Plus) ([PBO](https://www.pbo.co.uk/?p=79722)) | záznam jde i bez regaty, ale jen v telefonu s GPX; deník ani statistiky nemá (`tracker/zaznam.ts`) |
| Posádka | posádka u plavby, míle se připíšou, Crew Match ([crew-match](https://sailties.net/digital-logbook/crew-match)) | posádka lodi QR kódem (`app/src/lib/posadka.ts`), posádka na regatu (`PosadkaNaRegatu.cs`), Moje lodě |
| Push | *neověřeno* | Expo push, odběry, „déšť do hodiny" (`Features/Upozorneni/`, `Features/Pocasi/`) |
| Offline | záznam ano *(marketing)* | záznam, fronta zápisů z vody (`lib/outbox.ts`, `lib/na-vode-fronta.ts`) |
| Čeština | ne: App Store má EN, FR, IT; Android *neověřeno* | celé česky, kódy ZPJ beze změny |
| Cena | zdarma; Plus £34,99/rok nebo £199 doživotně; skupiny zdarma ([Plus](https://sailties.net/digital-logbook/plus)) | provoz v rozpočtu hračkárny ~5 €/měs., přehled ve správě (`Features/Naklady/`) |
| Otevřenost dat | GPX export jen v Plus, CV v PDF; plný export a podmínky *neověřeno* (stránky se bez JS nenačetly) | veřejné čtení z API přes CORS, OpenAPI, GPX z appky zdarma, vlastní data |

Další fakta: provozuje je Sail Ties Ltd, Bristol, firma ze září 2019
([Endole](https://open.endole.co.uk/insight/company/12193872-sail-ties-ltd),
u Companies House *neověřeno*). Hodnocení 4,8 z 322 hodnocení na iOS a
4,8 z 765 recenzí na Androidu, přes 10 000 stažení
([Play](https://play.google.com/store/apps/details?id=net.sailties.android)).
O sobě píšou „50 000 jachtařů ze 185 zemí" *(marketing)*.

## 3. Co mají a my ne a jestli to potřebujeme

- **Osobní deník, míle a CV.** Seriál na Orlíku to nepotřebuje.
  Kvalifikace RYA nebo ASA se tu nesbírají a pro ~15 lodí v jednom
  jezeře je to mimo účel poháru. **Ne.**
- **Hledání posádky (Crew Match).** Pohár posádku řeší kódem od kapitána
  a to pro uzavřenou komunitu stačí. Burza volných míst by potřebovala
  moderaci a osobní údaje cizích lidí. **Ne, nanejvýš jednou jako
  článek nebo vývěska.**
- **Fotky na trase plavby.** Hezké, ale pohár má fotky u článků
  a přihlášek. Pohár o ně nikdo nežádal. **Zatím ne.**
- **Statistiky lodi přes sezónu** (míle, rychlosti, rekordy). Malá radost
  pro kapitány a data na to pohár má z tras. **Možná, viz bod 5.**
- **Karty a pohlednice ke sdílení plavby.** Sociální šíření poháru by
  pomohlo víc než všechno ostatní z tohoto seznamu. **Ano, viz bod 5.**
- **Mac, visionOS, 3D glóbus, historické počasí.** **Ne.**

## 4. Co máme my a oni ne

- **Celý den regaty**: přihláška, prezence, start podle ZPJ, cíl,
  uznání výsledků, protesty, vyhlášení. SailTies z toho nemá nic.
- **Bodování seriálu** se škrty, bonusem 24hodinovky a verzí pravidel,
  ověřené proti skutečnému sešitu rozhodčího.
- **Čeština a místní kontext**: vodočet Orlíku, radar ČHMÚ, směrnice
  na vývěsce, slovník rozhodčího.
- **Tabule pro diváky** s pořadím a přehrávkou trasy, zdarma a bez
  aplikace.
- **Data nepatří cizí firmě.** GPX je zdarma a čtení přes API je
  otevřené. U SailTies je export placený a jeho podmínky jsme nepřečetli.
- **Cena**: pohár neprodává reklamu ani Plus, rozpočet je známý
  a ve správě vidět.

## 5. Co převzít

1. **Karta regaty ke sdílení, doporučuji.** Po uzavření rozjížďky se
   vyrobí obrázek: trasa lodi na obrysu Orlíku, umístění, jméno lodi
   a logo poháru. Kapitán ho sdílí z Mých lodí nebo z výsledků. Na webu
   jako `opengraph-image.tsx` u výsledků regaty
   (`web/app/serie/[slug]/zavody/[zavod]/vysledky/`). Obrys a trasu už
   máme (`app/src/lib/orlik-obrys.ts`, `Features/Trasy`). V appce stačí
   tlačítko Sdílet v `app/src/app/lode/[lod].tsx`. **~1–2 dny.** Hodí
   se proto, že to šíří pohár mimo komunitu a nesahá na odladěné
   obrazovky.
2. **Sezóna lodi v číslech**: najeté míle v regatách, počet startů,
   nejlepší umístění. Patří do Mých lodí (`web/app/moje-lode`,
   `app/src/app/lode/[lod].tsx`), počítá se z `Trasa`
   a `Vysledek` v `Features/Serial/MujPohar.cs`. **~2–3 dny.** Pozor na
   simulované trasy (`ZdrojTrasy.Simulace`), ty se počítat nesmějí.
3. **Vložitelný pruh pořadí pro weby pořadatelů**: iframe s průběžným
   pořadím nebo dnešní regatou pro klubové weby. Patří vedle tabule
   jako `web/app/serie/[slug]/vlozit/` a bere data z veřejného čtení.
   **~1 den.** Má smysl jen tehdy, když o to pořadatel řekne.

## 6. Rizika a otevřené otázky

- **Kapitáni už SailTies můžou používat.** Pak by si záznam spouštěli
  dvakrát a dvě GPS na pozadí vybijí baterii. Zjistit u prezence, kdo
  co používá, než se budeme o záznam přetahovat.
- **Import GPX z cizích appek.** Kdyby loď neměla záznam v naší appce,
  mohl by protest nebo cíl z trasování vzít GPX ze SailTies nebo
  Garminu. Je to otevřená otázka pro rozhodčího, jestli by takovou
  stopu uznal, ne úkol.
- **Hrozba se může změnit jen tím, že by SailTies začal dělat závody.**
  Dnes nic takového nenaznačuje. Za rok stačí jeden pohled na
  `/businesses/clubs-and-groups` a blog.
- *Neověřeno*: jazyky na Androidu, push, export všech dat a podmínky
  ochrany osobních údajů (stránky jdou jen přes JavaScript). Nezávislé
  recenze jsou jen dvě, [PBO](https://www.pbo.co.uk/?p=79722) z 2023
  a [Sail Canada](https://www.sailing.ca/?p=90306) z 2024. Na Redditu
  ani YBW se nic nenašlo.
