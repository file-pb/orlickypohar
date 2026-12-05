# PR a marketing — kolo 1

Měřítko: nováček z odkazu od Miloše, z FB „Orlik Cup“ nebo z vyhledávače, na
telefonu. Čteno z kódu a HTML přes curl (`localhost:3005`, `2026-nanecisto`).

## Co je dobře

1. **Úvod říká, co to je, ještě než se cokoli načte.** Řádek nad fotkou
   „Seriál závodů plachetnic · Orlická přehrada“ (`web/app/page.tsx:136`)
   a pod ním živá věta „Odjeto 7 z 9 regat · Vedou … · Další: …“
   (`page.tsx:142–164`). Fanouškovi stačí, závodníkovi ukazuje, že pohár žije.
2. **Hlavní cesta se dá říct jednou větou, a pravdivě:** „Zaregistruj loď
   jednou za ročník, rozhodčí ji schválí, pak se na každou regatu přihlásíš
   jedním klepnutím.“ Přesně tak to stojí v nápovědě (`napoveda/page.tsx:93–104`)
   a sedí to s kódem (registrace → `PrihlaskaKapitana.cs`).
3. **Slepé dveře přes regatu vedou dál.** Nepřihlášený na přihlášce na regatu
   dostane „Přihlásit se“ i „Zaregistrovat loď do poháru“
   (`zavody/[zavod]/prihlaska/page.tsx:124–137`), host má větu „Domluv se
   s pořadatelem (jméno)“ (`:188–191`). Kdo přijde z odkazu na regatu,
   neskončí ve zdi.
4. **Konec registrace drží slib a dává další krok.** „Čekáš na schválení“,
   proč, a hned „Stáhnout appku“ / „Moje lodě“ (`registrace/page.tsx:84–106`).
   To je moment, kdy nováček nejvíc potřebuje vědět, že se něco stalo.
5. **Převzetí známé lodi je formulované vstřícně:** „Je moje, požádat
   o převzetí“ a „i s body z minulých let“ (`registrace/page.tsx:157–165`).
   Kupec ojeté lodi slyší, že historie jeho lodi zůstává — dobrý pocit.

## Co je špatně

1. **Na úvodní stránce cesta do poháru vůbec není (S1, Filipova otázka) —
   ⚠️ ze scénářů ověřeno.**
   - **Nález:** `web/app/page.tsx` nemá odkaz na `/registrace` nikde; ani
     nabídka ve skupině *Závodím* (`menu.tsx:41–46`: Moje lodě, Připojit se
     k lodi, Appka). Jediná výzva „Chceš jet pohár?“ je šedá drobná poznámka
     (`.poznamka`, `globals.css:1038`) pod nadpisem ročníku
     (`serie/[slug]/page.tsx:77–83`), a druhá na Lodích ročníku
     (`lode/page.tsx:74–80`). Na telefonu je ročník až v nabídce
     (odkaz v hlavičce je `jen-siroke`, komentář `menu.tsx:56–57`).
   - **Proč to vadí:** kdo přijde z vyhledávače nebo z FB stránky na úvod,
     musí uhodnout, že přihláška se skrývá v kalendáři ročníku. Výzva je
     navíc vizuálně stejná jako „Z ročníku 2026; letos ještě žádná novinka“ —
     typ textu, který se přeskakuje. Odpověď na Filipovu otázku „proč až pod
     ročníkem“: protože odkaz vznikl jako doplněk kalendáře (`7174372a`), ne
     jako výzva; nikdo ho nepostavil pro nováčka z úvodu.
   - **Návrh:** výzva na úvod do hero, pod živou větu, jako tlačítko:
     **„Chceš jet pohár? Přihlas loď do ročníku 2027“** → registrace, dokud
     `!rocnikSkoncil`. Táž položka první ve skupině *Závodím* v nabídce. V
     ročníku z poznámky udělat tlačítko (vzhled patří `2-design`).
2. **Pro Miloše a Facebook neexistuje krátká stálá adresa (cesta A).**
   - **Nález:** `/registrace` vrací 404 (curl; v `web/app/registrace/` je jen
     `overeni`). Odkaz do výzvy musí znát slug ročníku
     (`/serie/2026-nanecisto/registrace` v mocku).
   - **Proč to vadí:** lednová výzva se píše do WhatsAppu, na FB, na plakát
     a říká se u baru. „orlickypohar.cz/registrace“ si člověk zapamatuje,
     slug ne; a odkaz z loňské výzvy po změně ročníku vede jinam, než slibuje.
   - **Návrh:** `/registrace` přesměruje na registraci aktuálního otevřeného
     ročníku (bez otevřeného ročníku: věta „registrace na sezónu 2027 se
     otevře, až bude zveřejněný kalendář“). Tuhle adresu dát Milošovi.
3. **V lednu může výzva zmizet úplně (S1, S14).**
   - **Nález:** úvod i nabídka berou `rocniky[0]` (`page.tsx:49`); výzva se
     ukáže jen u ročníku, který neskončil (`registrace-lodi.ts:19–24`). Dokud
     není ročník 2027 zveřejněný, je poslední ročník „skončený“ a výzva
     nesvítí nikde.
   - **Proč to vadí:** přesně v okně lednové výzvy by web na ni neodpověděl.
     Miloš napíše „registrujte se“ a web mlčí.
   - **Návrh:** buď platí pravidlo „ročník 2027 se zveřejní před výzvou“
     (zapsat do nápovědy pro správce), nebo krátká adresa z bodu 2 umí říct,
     kdy se registrace otevře. Rozhodnout s Filipem.
4. **První věta registrace začíná omezením, ne tím, co člověk dostane (S2).**
   - **Nález:** po nadpisu nováček čte „Loď se do poháru registruje jednou za
     ročník. Přihlášku schvaluje rozhodčí — do té doby čeká a ve výsledcích
     není.“ (`registrace/page.tsx:209–211`). O tom, co pohár je a co mu
     registrace dá, nic.
   - **Proč to vadí:** první dojem je „úřad, čekání, nejsi ve výsledcích“.
     Fakta jsou správná, jen pořadí odrazuje.
   - **Návrh:** „Jednou zaregistruješ loď a celý ročník ji pak na každou regatu
     přihlásíš jedním klepnutím. Než poprvé pojedeš, rozhodčí registraci
     schválí.“ Pak formulář.
5. **Cestu pro kupce ojeté lodi se člověk dozví až pod tlačítkem (S4, S5).**
   - **Nález:** věta „Loď už v poháru jela? Napiš její název…“ stojí až za
     formulářem (`registrace/page.tsx:348–351`). Kdo koupil loď s historií —
     podle scénářů asi nejčastější nováček — ji uvidí po vyplnění hesla.
   - **Proč to vadí:** nejistota „jsem tady správně, nebo mám jinou cestu?“
     přichází na začátku, ne na konci. Navíc u S5 (prodávající má účet) web
     dnes slib „rozhodčí ji předá“ nesplní — převod mezi účty neexistuje.
     Slib, který se nesplní, je horší než žádný.
   - **Návrh:** větu přesunout nad formulář: „Koupil jsi loď, která už pohár
     jela? Napiš její jméno, formulář ji pozná.“ Formulaci „i s body“ držet,
     ale dokud S5 nemá řešení, nesmí věta znít jako záruka (s `9-rizika`).
6. **Kategorie bez vysvětlení (S2).**
   - **Nález:** výběr nabízí holé „Race / Nad7m / Pod7m“ (HTML registrace).
   - **Proč to vadí:** nováček neví, co je Race, ani jestli 7 m je délka
     trupu; tipne si a rozhodčí to opravuje. Je to první místo, kde web mluví
     žargonem.
   - **Návrh:** pod výběr jednu větu s odkazem na pravidla (např. „Pod7m
     a Nad7m podle délky lodi, Race pro závodní lodě — nevíš? vyber, rozhodčí
     upraví“). Přesné znění od `5-jachting`.
7. **Název „pohár“ / „ročník“ / „seriál“ se střídá v jedné cestě (S1–S2).**
   - **Nález:** úvod „Seriál závodů“, výzva „Chceš jet **pohár**? Zaregistruj
     loď do **ročníku**“, nadpis „Registrace lodi do **poháru**“, menu
     „Ročník 2026“.
   - **Proč to vadí:** nováček neví, jestli „ročník“ a „pohár“ jsou dvě věci
     (dvě přihlášky?). Jméno webu je otevřené (Orlický pohár × Orlická série,
     čeká na Miloše) — **needituji**, ale dopad: výzva „Chceš jet pohár?“
     a ~všechny „do poháru“ v registraci, přihlášce a nápovědě visí na tom
     rozhodnutí. Při „sérii“ by „jet pohár“ přestalo dávat smysl.
   - **Návrh:** pro nováčka jedno slovo pro „to, do čeho se hlásím“; do
     rozhodnutí o jménu psát výzvu tak, aby šla přepsat na jednom místě.
     Terminologie celkově patří `4-jazyk`.
8. **Odkaz sdílený na FB/WhatsApp nemá náhled (cesta A).**
   - **Nález:** `layout.tsx:19–25` má jen title a description, žádný
     `openGraph` (grep v `web/app` nic nenašel).
   - **Proč to vadí:** Milošova výzva se zobrazí jako holý odkaz bez fotky;
     na FB to dramaticky snižuje proklik. Dojem, ne měření.
   - **Návrh:** OG obrázek (hero fotka) a u registrace vlastní popis
     „Přihlas loď do Orlického poháru 2027“.
9. **„Jak se kapitán dozví, že je schválený“ — chybí slib v textu (S2, S7).**
   - **Nález:** konec registrace říká „rozhodčí ji schválí, jakmile si ji
     projde“ (`registrace/page.tsx:89–90`), ale ne kdy ani jak se to dozví.
   - **Proč to vadí:** bez SMTP se nedozví nijak; z pohledu navenek je to
     místo, kde nováček zavolá Milošovi nebo to vzdá. Do doby pošty aspoň
     říct pravdu: „Stav uvidíš v Mých lodích“ a kontakt na rozhodčího.
   - **Návrh:** doplnit tu větu; detail toku nechávám `3-ux` a `7-psycholog`.

**Jedna věta pro Milošovu výzvu, až bude bod 2 hotový:**
„Jedeš letos Orlický pohár? Zaregistruj loď na orlickypohar.cz/registrace —
rozhodčí ji schválí a na regaty se pak přihlásíš z mobilu jedním klepnutím.“
Co se dnes musí vysvětlovat navíc: kde odkaz je (bod 1), co znamená kategorie
(bod 6), co dělat s koupenou lodí (bod 5), a že se o schválení nedozví (bod 9).

## Co bych potřeboval vědět

- **Filip:** zveřejní se ročník 2027 dřív, než Miloš pošle výzvu? Pokud ne,
  bod 3 je blocker celé cesty A.
- **Filip / Miloš:** jaká je produkční doména a jestli se výzva bude šířit
  i tištěně (plakát v klubovně) — QR na `/registrace` by pak dával smysl.
- **`2-design`:** výzva na úvodu jako tlačítko v hero — vejde se na 390 pt
  pod živou větu, aniž by přebila fotku?
- **`5-jachting`:** jak kapitáni sami říkají kategoriím; je „jet pohár“
  přirozené?
- **`9-rizika`:** smí registrace slibovat „i s body z minulých let“, když S5
  převod neumí?

## Čeho se nedotýkám

- Jméno webu (pohár × série) — jen dopad, rozhodne Miloš.
- Vnitřní práce správy, schvalování, fronty rozhodčího.
- Vzhled a kontrast výzvy (`2-design`), počet kroků (`1-ergonomie`),
  přesná znění hlášek (`4-jazyk`), e-maily a bezpečnost převzetí
  (`9-rizika`), čekání a nejistota po odeslání (`7-psycholog`).
