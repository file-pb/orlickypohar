# TracTrac × Orlický pohár (12. 12. 2026)

Zdroje jsou na konci a v textu se na ně odkazuje v hranatých závorkách.
Oficiální web je aplikace v JavaScriptu (proto digest přečetl jen titulek),
přečtený byl v prohlížeči. **[M]** = tvrzení jen z marketingu TracTracu.

## 1. Verdikt

**Jiný trh: TracTrac pronajímá hardwarové trackery a přenos pro velké
akce a bohaté kluby, kdežto pohár je celý závodní den seriálu
z telefonů posádek. Hrozba je nízká. S výchozím odhadem „střední"
nesouhlasím.** Pro 15 lodí by TracTrac Club stál 2 250 € za trackery
a pak 2 310 € ročně [3], tedy zhruba čtyřicetinásobek celého rozpočtu
poháru (~60 €/rok). Navíc umí jen polovinu toho, co pohár dělá. Hrozbou by
se stal, kdyby pořadatel nebo svaz chtěl „profesionální“ přenos
a zaplatil ho z cizích peněz. I tak by ale nahradil jen mapu, ne správu
regaty.

## 2. Funkce vedle sebe

| Funkce | TracTrac | Orlický pohár |
|---|---|---|
| Přihlášky | nenašel jsem žádné | ano: přihláška do ročníku i na regatu, rozhodnutí kapitánovi pushem i mailem (`Features/Zavody/Prihlasky*.cs`, `PrihlaskaKapitana.cs`) |
| Prezence | papírové výdejky a vratky trackerů na stole, hlídají je dobrovolníci [4] | karta přihlášek: přihláška → zapsaná → na místě, kapitán u stolu (`Lode/KapitanUStolu.cs`, `…/prihlasky/[zavod]/karta.tsx`) |
| Tracking | vlastní GSM tracker 60 g, výdrž 14 h, IP65, při výpadku signálu ukládá a pak dohraje; na moře satelitní (SPOT), dále RTK a UHF [2][5] | telefony posádek, appka nahrává do fronty a dohrává (`app/src/lib/tracker/`), stav pole ve správě (`lib/lode-na-vode.ts`) |
| Start, odpočet | aplikace Race Manager „od startovní čáry po cíl“ **[M]**, verze 1.0.3, zatím bez hodnocení [7] | odpočet podle ZPJ 26 s hlasem a klaksonem, odložení, odvolání, předčasné starty (`app/src/lib/start.ts`, `Zavody/Procedura.cs`, `PredcasneStarty.cs`) |
| Cíl a dojezdy | „registrace výsledků“ **[M]** [2] | klepání v cíli, návrh dojezdu z trasy, dva zapisovatelé a jejich porovnání (`Zavody/CilZTrasovani.cs`, `…/zavody/[zavod]/cil.tsx`) |
| Bodování a škrty | „zpracování výsledků“ **[M]** [2], podrobnosti neověřeno | nízkobodový systém, škrty, seriál ověřený proti sešitu rozhodčího (`Features/Bodovani/`, `SerieTests`) |
| Handicapy | analytika ORC pro superjachty, tisková zpráva z roku 2015 **[M]** [8] | ne, jede se line honours; koeficient je v plánu (PLAN, oddíl *Handicap*) |
| Protesty | nenašel jsem žádné | podání s přílohami a rozhodnutí (`Zavody/PodaniProtestu.cs`, `Protesty.cs`, `app/src/app/protest-prilohy.tsx`) |
| Veřejné výsledky | průběžné pořadí a tabulka po úsecích ve vieweru [6] | stránky ročníku, regaty a rozjížďky, pořadí seriálu |
| Tabule, přenos | webový viewer (vyžaduje WebGL), aplikace pro diváky, sponzoři v přenosu **[M]** [1][2] | tabule s karuselem, živá mapa, režie (`…/tabule/`) |
| Replay | přehrávka zůstává trvale online [2] | zrychlená přehrávka dojeté rozjížďky, **jen na tabuli a ve správě** (`tabule/zaznam/[cislo]/route.ts`) |
| Deník, plavby | TracTrac Club na tréninky [3], deník ne | záznam trasy a vývoz GPX v appce (`app/src/lib/tracker/gpx.ts`), deník ne |
| Push | nenašel jsem žádné; tlačítko alarmu pošle SMS a e-mail [2] | ano: Expo push, „déšť do hodiny“ (`Features/Upozorneni/`, `Features/Pocasi/`) |
| Offline | tracker ukládá do paměti a dohraje [2] | appka ukládá do fronty a dohraje (`tracker/nahravani.ts`, `outbox.ts`) |
| Čeština | ne, obě aplikace jen anglicky [6][7] | ano, a doménové pojmy jsou česky už v kódu |
| Cena | Club: tracker 150 €/ks, licence 990 €/rok, SIM a data 88 €/ks/rok [3]; Event jen na poptávku [2] | provoz ~5 €/měsíc (zadání), skutečné náklady jsou ve `/sprava/naklady` |
| Otevřenost dat | veřejné API jsem nenašel; data teče partnerovi SAP Sailing Analytics [8] | veřejné čtecí API s CORS a OpenAPI, vývoz GPX |

**Hodnocení obchodů:** prohlížeč TracTrac na iOS má 2,6/5 z pěti
hodnocení. Jedna recenze z roku 2022 píše, že tracking „nikdy nefunguje“,
jiná chválí spolehlivé trackery [6]. Stránku na Google Play se přečíst
nepodařilo. Firma: TracTrac ApS, Lyngby (Dánsko), založená 2005, vlastní ji
zakladatelé. Udává 22 let, 52 zemí a 48 945 závodů [1][5]; vedle jachtingu
dělá i orientační běh, lyže a cyklistiku. Dnes (12. 12. 2026) má na
titulce mistrovství světa mládeže ve Vilamouře [1].

## 3. Co mají oni a my ne a jestli to pohár potřebuje

- **Vlastní trackery: nepotřebuje.** Na Orlíku je signál, telefony
  posádky už mají. Hardware by znamenal nabíječky, výdej, vratky
  a dobrovolníky na každé ráno [4], tedy přesně tu práci, kterou si
  pořadatel s 15 loděmi nevezme. Rozhodnutí *Vlastní trackery: jednou
  možná, teď ne* (PLAN) platí dál.
- **Satelit, RTK a UHF: nepotřebuje.** Na přehradě nejsou potřeba.
- **Tlačítko alarmu s polohou: spíš ne.** Na Orlíku je pořadatel na
  dohled a telefon dovolá na 112 líp. Kdyby to přece někdo chtěl, dá se to
  postavit na tom, co už je, tedy na poloze z appky a pushi.
- **Tabulka po úsecích a mezičasy u bójí: ano, v malém.** Rozhodčí
  i posádky by se dozvěděli, kde se závod rozhodl. Viz bod 5.
- **Trvale dostupná přehrávka: ano.** Viz bod 5.
- **Sponzoři v přenosu a „hodnota pro sponzory“: zatím ne.** Pruh
  partnerů ve správě už existuje (SCENARE, *Pruh partnerů*) a víc pohár
  nepotřebuje.
- **Mezinárodní síť partnerů, podpora na místě: ne.**

## 4. Co máme my a oni ne

- **Celý závodní den v jednom:** přihláška, prezence, start podle ZPJ,
  cíl, bodování seriálu se škrty, protesty, směrnice na vývěsce. TracTrac
  je přenos a Race Manager je zatím nepopsaná aplikace v první verzi [7].
- **Žádný hardware a žádná logistika:** kdo má appku, toho je vidět.
  TracTrac chce stůl, zásuvky, uzamčený sklad a čluny s náhradními
  trackery [4].
- **Bodování seriálu ověřené na skutečném sešitu rozhodčího**
  (`SerieTests`). Nic srovnatelného u TracTracu doložené není.
- **Čeština a místní věci:** vodočet Orlíku, radar ČHMÚ, push
  kapitánům, česká terminologie pravidel.
- **Cena a přenositelnost:** zhruba čtyřicetkrát levnější, vlastní data,
  veřejné API a žádná licence, která by po roce vypršela.

## 5. Co převzít

1. **Přehrávka dojeté rozjížďky na veřejné stránce výsledků.**
   TracTrac drží replay trvale online [2] a podle ohlasů ho kluby
   večer pouštějí na plátně se skippery [1]. Pohár přehrávku má, jen ji
   neukazuje tam, kde ji návštěvník hledá. Patří do
   `web/app/serie/[slug]/zavody/[zavod]/vysledky/page.tsx`
   a znovu použije `web/lib/zaznam.ts` i veřejný endpoint
   `/serie/{serie}/zavody/{zavod}/rozjizdky/{cislo}/zaznam`. Přehrávač
   z tabule se vytáhne do sdílené komponenty, ale **tabule se nemění**
   (pravidlo 8). Odhad 1–2 dny.
2. **Mezičasy u bójí (tabulka po úsecích).** O mezičasech u bójí mluví
   ohlas mediálního týmu RC44 [1] a viewer má tabulku výkonu po
   úsecích [6]. Výpočet obeplutí z trasy a bójí (`Features/Trasy`,
   `Features/Boje`, logika obeplutí už je v `web/lib/trasa-mereni.ts`)
   patří do webu, ne do API (AGENTS, *Převod dat pro zobrazení patří do
   webu*). Zobrazil by se pod přehrávkou z bodu 1. Odhad 3–5 dní,
   protože určit z GPS telefonu, kdy loď bóji obeplula, je ošemetné.

**Doporučuji bod 1.** Data i přehrávač už existují, je to levné a hned to
uvidí každý, kdo si otevře výsledky. Bod 2 má smysl teprve na něm.

## 6. Rizika a otevřené otázky

- **Race Manager [7]** je nová aplikace (v1.0.3, 5. 11.) a míří přesně
  na rozhodčího. Kdyby TracTrac postavil správu závodu nad telefony místo
  vlastních trackerů, hrozba vzroste. Stojí za to se na to podívat znovu
  v létě 2027.
- **Cenu produktu Event nikdo nezveřejnil** (jen na poptávku) a brožura
  Club nemá datum. Stejná čísla ale cituje uživatel v únoru 2026 [9], takže
  jsou nejspíš aktuální.
- **Svaz nebo pořadatel mistrovství může najmout TracTrac** na regatu,
  která je zároveň zastávkou poháru. Otevřená otázka: měl by pohár umět
  převzít polohy z cizího trackeru? Zatím ne. Až to nastane, rozhodne
  se to podle konkrétního formátu.
- **Neověřeno:** jestli prohlížeč TracTracu jde vložit do cizího webu, jestli
  Race Manager boduje a zvládá handicapy, jestli existuje veřejné API
  a údaje z Google Play (stránka se nenačetla).

## Zdroje (čteno 12. 12. 2026)

1. https://www.tractrac.com/: titulka, statistiky, ohlasy, aktuální akce
2. https://www.tractrac.com/get-club-sailing a /get-event: přínosy, FAQ (tracker, výpadek, baterie, alarm, Event Manager, trvalý replay)
3. https://live.tractrac.com/web/TracTrac_Club.pdf: brožura TracTrac Club s ceníkem
4. https://live.tractrac.com/web/TracTrac_Requirements.pdf: požadavky na pořadatele (2022)
5. https://www.tractrac.com/about: založení 2005, TracTrac ApS, Lyngby; https://www.sailingscuttlebutt.com/?p=105166: satelitní SPOT (2021)
6. https://apps.apple.com/us/app/tractrac/id1500017723: prohlížeč, 2,6/5, jen angličtina
7. https://apps.apple.com/us/app/tractrac-race-manager/id6763492337: Race Manager
8. https://www.yachtsandyachting.com/news/182044/Dinghy-racing-as-never-seen-before: tisková zpráva 2015 (SAP, ORC pro SYRA)
9. https://groups.google.com/g/international-laser-class-association-district-24/c/bLaQJXL4gvs: uživatelé, únor 2026
