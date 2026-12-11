# 4-jazyk — kolo 1

## Co je dobře

1. **„Půjčovní loď“ je správné slovo pro značku u lodi.** Přídavné jméno
   vlastnosti, jako „půjčovní auto“: říká, *jaká loď je* celý rok, ne co se
   s ní stalo jednou. Je české a neplete se se svazovou terminologií.
   „Charter“ patří k moři (PLAN ř. 1138).
2. **Bod 3 nic nepřejmenovává.** Výsledky regaty zůstávají „loď, kormidelník,
   body“ — na tabuli ani ve výsledkové listině nevzniká nové slovo, které by
   šlo proti pravidlu 8 (tabule bez regrese).
3. **Body na loď drží jazyk modelu.** PLAN ř. 83–84: body sbírá *loď*, vedle
   ní *majitel*. Půjčovní loď do toho zapadne bez nového pojmu — majitelem je
   půjčovna a věta „body sbírá loď“ platí bez výjimky.
4. **Řada „… na regatu“ už existuje a nese přesně tenhle význam.** *Klíč na
   regatu*, *QR na regatu* (karta.tsx ř. 236, 1158), *posádka na regatu*,
   *na tuhle regatu* (karta.tsx ř. 707, 857). Čtenář se naučil, že „na
   regatu“ = platí jeden den a zanikne. Na to se dá navázat (bod 1 níž).

## Co je špatně

1. **„Kapitán“ znamená v appce trvalou roli; kapitán půjčovní lodi na jednu
   regatu by nesl stejné slovo s jiným významem.**
   - **Nález** — Kapitánství je udělená, trvalá vazba bez konce platnosti
     (ZADANI Rámec 3, `Kapitanstvi.cs`). Úkon *Kapitán u stolu*, který má
     návrh použít, to slovo tak i píše: titulek tlačítka „založit mu účet,
     udělat ho kapitánem“ (karta.tsx ř. 605), krok „účet + kapitán“
     (ř. 1112) a po založení *„Appka bude na kapitánově účtu, kapitán lodi
     {l.lod}“* (ř. 1122). Chyba v API odkazuje na trvalou roli:
     *„kapitánem ho udělá správce ročníku“* (KapitanUStolu.cs ř. 41).
   - **Proč to vadí** — pořadatel u stolu ani posádka nepoznají, že role
     večer skončí. Věta „kapitán lodi Ťuk“ slibuje přesně to, co bod 2 návrhu
     vylučuje (přístup další regatu). Až za týden přijde jiná posádka, první
     kapitán bude mít v hlavě „jsem kapitán Ťuka“ a appka mu to bez slova
     sebere — text je nepravdivý, ne jen nepřesný.
   - **Návrh** — jméno **kapitán na regatu**, na obrazovce vždy s regatou:
     *„Kapitán na Izolepu“*, v řádku lodi štítek *„kapitán na tuhle
     regatu“*. Panel u stolu pro půjčovní loď: nadpis *„Kapitán na
     {regata} · {jméno}“*, výsledná věta *„Appka bude na jeho účtu. Kapitánem
     lodi {lod} je do konce regaty {regata}.“* Holé „kapitán“ zůstává jen
     trvalé roli.

2. **„Dočasný kapitán“ je obsazené jiným případem — nesmí se použít.**
   - **Nález** — `posadka-na-regatu/ZAVER.md` ř. 243 a `PosadkaNaRegatu.cs`
     ř. 19: *dočasný kapitán* = majitel půjčí loď kamarádovi a sám jede jinde.
     To je výjimka pod rozbalovačem a je **vzácná** (Filip). Půjčovní loď je
     podle zadání **častá**.
   - **Proč to vadí** — kdo slovo použije pro půjčovní loď, spojí častý
     případ s výjimkou schovanou pod rozbalovačem a pořadatel ho bude hledat
     tam. Jedno slovo, dva toky, dvě různé obrazovky.
   - **Návrh** — „dočasný kapitán“ nechat jen pro případ ze ZAVER ř. 243;
     pro půjčovní loď *kapitán na regatu* (bod 1). Zapsat do komentáře
     `web/lib/slovnik-kapitana.ts` vedle pravidla o posádce.

3. **„Pronajatá“, „nájemce“, „pronájem“ a „hostující posádka“ nepoužívat.**
   - **Nález** — „hostující“ chytá test (`HOST`, slovnik.test.ts ř. 183,
     187); „host“ Filip zakázal úplně (ř. 172). „Pronájem“ test nechytá.
   - **Proč to vadí** — „hostující posádka“ je první slovo, které člověka
     napadne, a CI ho shodí až po napsání. „Pronájem/nájemce“ říká, že appka
     eviduje obchod mezi posádkou a půjčovnou (smlouvu, peníze) — neeviduje
     a nemá. Posádka by čekala, že tam najde, do kdy loď má.
   - **Návrh** — o lodi *půjčovní loď*, o majiteli *půjčovna {jméno}*,
     o lidech *kapitán na regatu* a *posádka na regatu* (už zavedené). Přidat
     `/(?<!\p{L})[Pp]ronaj|[Nn]ájemc/u` do `ZAKAZANE_POSADKA` ve
     slovnik.test.ts, ať se slovník drží sám.

4. **Co uvidí předchozí posádka po regatě, není napsané — a technické slovo
   „vyprší“ se nabízí.**
   - **Nález** — návrh bod 2: *„po regatě sám vyprší“*. Text pro kapitána,
     kterému role skončila, nikde není (ani u klíče na regatu v ZAVER).
   - **Proč to vadí** — loď ze seznamu „Moje lodě“ zmizí bez vysvětlení;
     člověk to přečte jako chybu nebo jako to, že ho někdo vyhodil (to je
     už pole psychologa, jazykem jen že věta chybí). „Vypršelo“ zní jako
     předplatné nebo heslo.
   - **Návrh** — jedna věta v minulém čase, bez „vypršet“ a bez „přístup“:
     *„Na Izolepě jsi jel jako kapitán lodi Ťuk. Ťuk je půjčovní loď, s koncem
     regaty u ní tvoje role skončila. Výsledky zůstávají.“* (Poslední věta
     paralela k VETA_VYSLEDKY, slovnik-kapitana.ts ř. 84.)

5. **Náhradní loď je jiný pojem, ale hrozí, že dostane totéž slovo.**
   - **Nález** — „půjčovní“ popisuje loď (trvale, nastaví správce), „náhradní“
     popisuje *účast* (tahle posádka, tahle regata, místo vlastní lodi
     v opravě). Jedna loď může být obojí: půjčovní loď jako náhrada.
     Hovorově se obojí řekne „půjčená“ — a „půjčená“ už stojí v komentáři
     prihlaska/page.tsx ř. 208 pro třetí věc (kamarád, kterému majitel loď
     půjčil) a v jachting kolo 1 vstupu kapitána ř. 61–68 pro čtvrtou
     (loď půjčená na celou sezónu).
   - **Proč to vadí** — „půjčená loď“ má v repozitáři už dva významy;
     třetí a čtvrtý z něj udělají slovo, které nic neříká.
   - **Návrh** — **„půjčená loď“ na obrazovce nepoužívat vůbec.** Slova:
     *půjčovní loď* (vlastnost lodi), *náhradní loď* (vlastnost účasti,
     „{lod} jede místo lodi {vlastní}“), *kapitán na regatu* (osoba).
     Sezónní půjčení je jiný problém (přihláška s jiným majitelem) a slovo
     mu dá až jeho rozhodnutí.

6. **Řádek seriálu: majitel „půjčovna“ potřebuje tvar, ne jen jméno firmy.**
   - **Nález** — PLAN ř. 84: vedle lodi stojí jméno majitele. U půjčovní
     lodi to bude jméno firmy (např. „Jachtklub X s.r.o.“) a čtenář výsledků
     ho přečte jako jméno závodníka.
   - **Proč to vadí** — firma na místě člověka působí jako chyba v datech.
   - **Návrh** — v poli majitele u půjčovní lodi předložka/štítek: *„loď
     z půjčovny {jméno}“*. Zda pod tím ukázat kormidelníky po zastávkách,
     nechávám 2-design a 5-jachting; jazykově by to byl popisek *„jeli:“*,
     ne „posádky:“ (posádka je v appce stálá věc, slovnik-kapitana.ts ř. 24).

7. **Skloňování: past „lodi × lodí“ a velké písmeno u půjčovny.**
   - **Nález** — jméno lodi se neskloňuje, pád nese slovo „loď“
     (slovnik-kapitana.ts ř. 33–34). U „půjčovní loď“ se skloňují obě slova:
     2./3./6. pád *půjčovní lodi*, 7. pád *půjčovní lodí*.
   - **Proč to vadí** — „s půjčovní lodi“ si pořadatel všimne hned.
   - **Návrh** — tvary dát do `slovnik-kapitana.ts` jako konstanty
     (`PUJCOVNI_LOD`, `naPujcovniLodi(lod)` = „na půjčovní lodi {lod}“),
     ne psát ve stránkách. „Půjčovna“ s malým písmenem, není-li součástí
     názvu firmy.

8. **Holé „kód“ test nehlídá, ačkoliv ho zadání uvádí jako zakázané.**
   - **Nález** — slovnik.test.ts ř. 179–180: *„Holé ‚kód‘ test nehlídá“*;
     pravidlo žije jen v komentáři slovnik-kapitana.ts ř. 26. Nový panel
     u stolu pro půjčovní loď bude stavěný z `DoAppky` a ten píše „Kód
     k opsání“ (karta.tsx ř. 1122) — správně, ale v API stojí „kód
     napojení“ (KapitanUStolu.cs ř. 127), který snadno přeteče do textu.
   - **Proč to vadí** — zákaz, který nic nehlídá, se dodržuje náhodou.
   - **Návrh** — nic nového nezakazovat; do zadání stavby panelu výslovně:
     *„kód“ jen jako „kód k opsání“ nebo „kód do posádky“.*

## Co bych potřeboval vědět

- **Filip / 5-jachting:** jak tomu na Orlíku říkají sami lidé — „loď
  z půjčovny“, „půjčovna“, nebo jménem půjčovny? A říká se tomu u stolu
  „kapitán“, nebo „kdo ji dnes veze / kormidelník“? Pokud u stolu stačí
  *kormidelník*, je bod 1 jednodušší: role by vůbec nemusela nést slovo
  „kapitán“.
- **5-jachting:** v sešitu rozhodčího (`data/2026-poradi-rozhodci.json`)
  žádná značka půjčovní lodi ani majitel není, vede se jen jméno lodi.
  *Dojem:* dvojice MODRÉ CAFE / ČERVENÉ CAFE vypadá jako flotila jednoho
  majitele — je to půjčovna? Pokud ano, je to doklad, že Miloš půjčovní loď
  nijak neodlišuje.
- **3-ux / 9-rizika:** smí kapitán na regatu dávat QR posádce (dnes
  „posádce vydá QR sám“, karta.tsx ř. 1114)? Na tom závisí, jestli ten krok
  v panelu zůstane i v textu.
- **7-psycholog:** věta z bodu 4 — nezní „role skončila“ odmítavě?

## Čeho se nedotýkám

- Model bodování (rozhodnuto Filipem) a zda se kormidelníci v seriálu
  ukážou — to je 2-design a 5-jachting; já jen dávám popisek.
- Počet kroků u prezence a umístění úkonu (rozbalovač, nebo hlavní řádek) —
  1-ergonomie; tok po rolích — 3-ux.
- Platnost klíčů a vazeb, co je nevratné — 9-rizika.
- Kódová jména (`Pujcovni`, `KapitanNaRegatu`) nechávám stavbě.
