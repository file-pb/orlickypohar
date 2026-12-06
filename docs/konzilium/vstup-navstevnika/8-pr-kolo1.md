# PR a marketing — kolo 1

Měřeno na produkci 7. 12. 2026, šířka 390 pt (úvod je vysoký 4 049 px),
hlavičky stránek přečtené `curl`em. Nic se neodesílalo.

## Typy příchozích

| Typ | S čím přichází | Co chce | Účet? |
|---|---|---|---|
| Fanoušek z WhatsAppu | odkaz na regatu nebo výsledky od kamaráda z posádky | vidět, jak to dopadlo / kdy se jede | ne |
| Rodina a přátelé posádky v den regaty | odkaz na regatu, živou mapu | najít „naši“ loď | ne |
| Jachtař, který o poháru slyšel poprvé | Google, plakát v marině, odkaz z klubové skupiny | pochopit, co to je, jestli smí jet a jak | až s přihláškou |
| Majitel lodi po lednové výzvě | odkaz z výzvy (FB, mail, skupina) | přihlásit loď | ano, vznikne s ní |
| Člen posádky | QR nebo odkaz od kapitána | připojit se k lodi | dnes ano (slepá ulička, viz zadání) |
| Partner, novinář, svaz | odkaz z mailu, Google | jedna věta, co to je, čísla, fotka | ne |

## Co je dobře

- **Fotka nahoře je silná a nese místo** (Orlík, zámek, spinakr; `page.tsx:23`).
  Na nového člověka zapůsobí dřív než jakýkoliv text a říká „tady se jezdí
  doopravdy“.
- **Živá věta místo sloganu** (`page.tsx:149–177`): *Další: Jarní vítr,
  15. května* je počítaná z dat, takže stránka nikdy neslibuje akci, která
  neplatí. To je cennější než jakýkoliv claim.
- **Úvod není prázdný ani mimo sezónu** — po sezóně říká *Sezóna je odjetá*,
  loňské pořadí je popsané rokem (`page.tsx:105, 188`). Web „nespí“.
- **Blok *Ještě nemáš účet?* mluví k oběma lidem** (`prihlaseni/login/page.tsx:89–99`):
  *Fandíš? Účet nepotřebuješ* je přesně věta, kterou chci, aby fanoušek
  slyšel. Jen stojí na místě, kam fanoušek nechodí.
- **Odkazy ven do nové karty, vlastní web zůstává otevřený** (`OdkazJinam`) —
  návštěvník, který odklikne článek svazu, se má kam vrátit.

## Co je špatně

1. **Sdílený odkaz nemá náhled.**
   - **Nález** — na žádné stránce není `og:title`, `og:description` ani
     `og:image` (`layout.tsx:19–25`, ověřeno na `/`, `/serie/2027`,
     regatě `/serie/2027/zavody/jarni-vitr`, `/prihlaska`, `/pripojeni`,
     `/appka`). `/opengraph-image` vrací 404. Popis je na všech stránkách
     stejný: *Seriál závodů plachetnic na Orlické přehradě.*
   - **Proč to vadí** — WhatsApp a Messenger jsou hlavní cesta, kudy se web
     šíří (posádka → rodina, klub → jachtaři). Bez obrázku je odkaz šedý
     řádek s adresou `klihovka.cz`, který vypadá jako cokoliv; s fotkou
     plachetnice na Orlíku je to pozvánka. Přihláška do poháru i regata
     vypadají v náhledu stejně jako úvod — výzva „přihlas loď“ se tím
     v klubové skupině ztratí. *(Že WhatsApp bez `og:*` ukáže jen holý
     odkaz, je zkušenost, ne měření v tomto běhu.)*
   - **Návrh** — výchozí `openGraph` v layoutu s fotkou hero (oříznutá
     1200 × 630, logo v rohu) a vlastní `description` u tří stránek, které
     se sdílejí: regata (*„Jarní vítr · 15. května 2027 · Marina Orlík —
     startovní listina, výsledky a živá mapa“*), přihláška (*„Přihlas loď
     do Orlického poháru 2027. Devět regat, tři kategorie, přihláška za
     dvě minuty.“*), pořadí ročníku.

2. **Značka má tři jména a nový člověk neví, kde je.**
   - **Nález** — `<title>` říká *Orlický pohár*, nápis vedle loga
     *Orlická série* (`logo.tsx:27`), kruh loga *Orlik Yacht Series*.
     Na 390 pt je v hlavičce vidět jen *Orlická série*; *Orlický pohár*
     je v úvodu skrytý (`page.tsx:139`, `h1.skryte`).
   - **Proč to vadí** — kdo dostal odkaz „mrkni na Orlický pohár“,
     přistane na stránce, která se tak nejmenuje. Přesně v tu chvíli se
     rozhoduje, jestli je „tady správně“. Ve vyhledávání a v náhledu je
     název jiný než na stránce.
   - **Návrh** — jedno jméno na obrazovce: vrátit viditelný nadpis
     *Orlický pohár* nad kicker (logo může zůstat, je to znak pořadatele);
     rozhodnout s jachtingem a Filipem, které jméno je oficiální, a to
     dát i do loga.

3. **První věta, kterou nový člověk přečte, je „Ukázková data“.**
   - **Nález** — pruh `app/ukazka.tsx:40` nad hlavičkou úvodu: *Ukázková
     data. Pořadí v seriálu je podle sešitu rozhodčího, jednotlivé
     rozjížďky jsou vygenerované.* Pod ním kalendář 2027 s *Vánoční
     regatou 24. července* a na `/pripojeni` veřejně v seznamu lodí
     *ZKOUŠKA — smazat* a *test3 · 123435*.
   - **Proč to vadí** — fanoušek i nový jachtař odejde s dojmem „rozestavěný
     web, nebrat vážně“. Testovací lodě ve veřejném výběru jsou přesně
     ten detail, který se v klubové skupině přepošle jako screenshot.
   - **Návrh** — před první veřejnou výzvou (leden) pruh z úvodu pryč
     a testovací lodě z produkce smazat; ukázkový ročník ať žije jen na
     své adrese. Termín: dřív, než se na úvod začne odkazovat.

4. **Úvod nemá jedinou větu pro toho, kdo by chtěl jet.**
   - **Nález** — na 4 049 px úvodu není odkaz na přihlášku ani věta, komu
     je pohár určen (potvrzuje moderátorský nález). Jediné „přihl…“ je
     *Přihlásit* v hlavičce (y = 121 px), které vede na účet. Výzva
     *Chceš jet pohár? Přihlásit loď do poháru 2027* žije až na
     `/serie/2027`.
   - **Proč to vadí** — jachtař, který o poháru slyšel poprvé, přichází
     právě na úvod; nenajde, jestli smí jet a jak, a jediné tlačítko,
     které vidí, ho pošle do přihlašování, kde se dozví, že účet nedostane.
     Zároveň tím Filipova obava obrací: kdo chce jen fandit, kliká na
     *Přihlásit*, protože nic jiného nenabízí akci.
   - **Návrh** — pod živou větu v hero jeden řádek se dvěma cestami,
     fanoušek první: *„Kdy se jede a kdo vede →“* (ročník) · *„Máš loď?
     Přihlas ji do poháru 2027 →“* (`/prihlaska`). Druhý odkaz jen
     v době otevřených přihlášek, mimo ni věta kdy se otevřou.

5. **Úvod pod pořadím mluví o cizích.**
   - **Nález** — novinky na úvodu jsou dnes všechny ze svazu (Chlumská
     v Opatiji, ILCA 4 ve Vilamouře, anketa ČSJ); první je na 1 235 px.
   - **Proč to vadí** — nový člověk se o Orlickém poháru dozví víc
     o ILCA 4 v Portugalsku než o tom, co je pohár a kdo ho jezdí.
     Mimo sezónu je to nejviditelnější text stránky.
   - **Návrh** — jeden stálý odstavec „Co je Orlický pohár“ (3 věty: kdo,
     kde, kolik regat, pro jaké lodě) nad novinkami, dokud ročník nemá
     vlastní; svazové zprávy až pod ním.

6. **Odkaz na appku slibuje víc, než dá.**
   - **Nález** — *Appka do telefonu* v nabídce pro všechny, `/appka` nabízí
     jen Google Play a v textu přizná, že je v testování „jen pro pozvané“.
     Pro iPhone nic.
   - **Proč to vadí** — rodina posádky dostane „stáhni si appku“, polovina
     má iPhone a narazí. Zklamání se připíše poháru, ne Applu.
   - **Návrh** — na `/appka` první větou: *„Všechno z appky vidíš i tady na
     webu — appka je zatím pro Android a pro posádky.“*

## Co bych potřeboval vědět

- **5-jachting / Filip:** jak se pohár oficiálně jmenuje navenek — *Orlický
  pohár*, *Orlická série*, *Orlik Yacht Series*? A kudy chodí lednová výzva
  (FB stránka, mail klubům, WhatsApp skupiny)? Od toho závisí, kterou stránku
  náhled musí nést nejlíp.
- **5-jachting:** smí jet kdokoliv s lodí, nebo je potřeba členství v ČSJ /
  klubu? Úvodní věta pro nováčka to musí říct dřív, než vyplní formulář.
- **2-design:** vejde se do hero na 390 pt druhý řádek s cestami, aniž by
  přebil fotku a živou větu?
- **9-rizika:** veřejný výběr lodí na `/pripojeni` ukazuje jména všech lodí
  ročníku i testovacích — je to záměr, nebo únik?
- **Filip:** je ukázkový ročník na produkci ještě potřeba, a do kdy?

## Čeho se nedotýkám

- Formulace slov *přihlásit se* × *přihlásit loď* a texty rozcestníku → 4-jazyk.
- Počet klepnutí a velikost cílů → 1-ergonomie; hierarchie hlavičky → 2-design.
- Slepá ulička posádky bez účtu a toky po rolích → 3-ux.
- Zneužití registrace, účty bez lodi → 9-rizika.
- Vnitřní práce správy a rozhodčího.
