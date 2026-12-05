# PR a marketing — kolo 1 (druhý běh)

Makety čteny jako text, kanály ověřeny v kódu, délky zpráv změřeny.
Jen co uvidí kapitán, posádka a veřejnost. Závěr 1. běhu, bod 10, platí;
posuzuji, jestli ho makety drží.

## Co je dobře

1. **R33-A-ZpravyCil:** 3 zprávy místo 6, každá s větou proč. Push si
   lidé nevypnou, takže dojde i to důležité.
2. **R31-T-Stahnout:** povinný veřejný důvod. Stažení nevypadá jako
   zametání, na webu zůstane řádek proč.
3. **R32-M-Nahled:** komu se pohne pořadí (lodě i kapitáni) a veřejná
   věta u rozjížďky. Rozhodčí ví předem, kdo mu zavolá.
4. **R13:** „uvidí veřejnost“ přímo u pole důvodu a souhrn „pořadí se
   pohne 2 lodím“ před novým uznáním.
5. **R03-M-PredaniPotvrdit:** dosavadní posádka dostane v Mých lodích
   větu o novém majiteli. Loď jí nezmizí beze slova.

## Co chybí ve scénářích

- **Katalog zpráv navenek.** R33 pokrývá jen výsledky dne. Chybí zrušení
  regaty (R01: „zrušeno · nic“), všeobecné odvolání (`ZapisSprava.cs:820-839`),
  zrušení rozjížďky (R24 ano, R33 ne), konec dne, čas znamení (R17), směrnice (R18).
- **Kapitán bez appky.** „Kdo appku nemá, se to nedozví“
  (`KalendarSprava.cs:449-452`). Web nemá místo „co se u regaty změnilo“.
- **Vyloučení a deaktivace nad uznanou regatou:** závěr bod 10 je
  rozhodl, žádná z 84 maket je nekreslí (`grep vylouč`: jen R14).
- **Posádka s trestem omylem (R25):** co viděla a co uvidí po „vzít
  zpět“. **Regata bez rozhodčího (R14):** co kapitán vidí místo trati.

## Co je špatně v návrhu

**1. Tři makety slibují zprávy na kanál, který neexistuje (R18, R24, R33).**
- **Nález:** R18-M-NovaVerze nabízí „Poslat zprávu do telefonů lodí
  přihlášených na Jarní vítr (15 lodí)“, R33-A-ZpravyCil „Odklad přijde
  těm, kdo jsou na regatě“, R24-A-ZruseniPotvrzeni „Posádkám přijde: …“.
  Server ale o zařízení ví jen jeho odběry (`Zarizeni.cs:48`), ne loď
  ani uživatele, a appka se hlásí jen k `serie:` (`odber-upozorneni.tsx:21`).
  Závěr, bod 10, nařídil push na `zavod:` opravit, ale neřekl, kdo má být
  na druhé straně.
- **Proč to vadí:** tři nepravdivé věty (vzor 5). Rozhodčí věří, že
  upozornil, a ve sporu „nic nám nepřišlo“ má pravdu kapitán.
- **Návrh:** jeden kanál regaty: appka se k `zavod:<slug>` přihlásí sama,
  když má uživatel loď na regatě, nebo když regatu sleduje. Makety pak
  píšou „lodím na regatě a těm, kdo ji sledují“ bez počtu, který server
  nezná.

**2. Makety si odporují v tom, co se kdy pošle (R24, R32, R33).**
- **Nález:** R24 posílá zprávu při zrušení rozjížďky, cílová řada R33
  žádnou takovou nemá. R32-M-Nahled slibuje, že vyřazení kapitáni uvidí
  „v jediné zprávě s uznáním“, jenže text té zprávy je pevný: „Výsledky
  jsou uznané. Počítají se do poháru.“ (`Uznani.cs:120`). O vyřazení
  v ní nic není.
- **Proč to vadí:** co je na maketě, to se postaví. Každý autor si
  zprávy vymýšlí sám, jako dřív stavy.
- **Návrh:** jedna tabulka zpráv (událost, komu, text, věta proč),
  hlídaná testem jako slovník. První uznání ať v textu zmíní výjimky:
  „…2. rozjížďka se do poháru nepočítá: trvala 15 minut.“

**3. Veřejný pruh na maketách ztratil podpis rozhodčího (R12, R13).**
- **Nález:** R12-M-Uznano ukazuje veřejnosti „Výsledky uznané · 15. 5.
  18:05 · počítají se do poháru“, R13-M-Oprava „Výsledky uznané 15. 5.
  18:05“. Kód dnes píše „Uznal Miloš K., so 15. 5. v 18:05“
  (`web/lib/uznani-pruh.ts:92-100`).
- **Proč to vadí:** věří se jménu člověka, bez něj uznává „aplikace“.
  U zástupu (R14) by zmizelo, že uznal pořadatel.
- **Návrh:** náhled „co vidí veřejnost“ v maketách kreslit přesně podle
  `PruhUznani`, včetně podpisu a titulku „Uznané výsledky se opravují“.

**4. Vzorový důvod učí psát veřejně jméno stěžovatele (R13).**
- **Nález:** v R13-M-VzitZpet stojí v poli „povinný, uvidí veřejnost“
  věta „… Volal Jan Novák 22. 5.“
- **Proč to vadí:** z opravy se stane veřejný spor posádek („Novák si
  vymohl“). Vzor z makety přejde do placeholderu, tak jako dnešní
  „Protest Rybák proti Kotvě“ (`uznani.tsx:91`).
- **Návrh:** u pole nápověda „Napiš, co se stalo, ne kdo si stěžoval“
  a vzor bez volajícího.

**5. Zpráva odeslaná z fronty neříká, kdy se věc stala (R24).**
- **Nález:** v R24-A-ZruseniPotvrzeni zrušení „počká ve frontě s časem
  11:02:40 a odejde samo“, ale text zprávy čas nemá. Odklad z fronty
  (R24-A-Odlozeno) může dorazit až po novém čase startu.
- **Proč to vadí:** „start odložen“ v 11:35 o startu v 11:30 zmate
  a podkopá důvěru v každou další zprávu.
- **Návrh:** zpráva z fronty nese čas rozhodnutí („v 11:02“). Odklad,
  který dorazí po novém startu, do telefonů nejde.

**6. Směrnice: zaškrtávátko „poslat do telefonů“ a dva protichůdné
pokyny (R18).**
- **Nález:** R18-M-NovaVerze nechává zprávu na zaškrtávátku. Po stažení
  verze 2 (R18-M-Stahnout) „platná zůstane verze 1“, přitom na tabuli
  dál visí „Změna kanálu VHF na 72“, která patří k verzi 2.
- **Proč to vadí:** zaškrtávátko je rozhodování navíc. Až rozhodčí jednou
  usoudí „nepodstatné“, pojede kapitán se starou verzí podle ní a spor
  prohraje aplikace. Veřejně by pak platily dva kanály VHF.
- **Návrh:** stažení i nová verze jdou vždy se zprávou na kanál regaty,
  bez zaškrtávátka. Po stažení stojí veřejně věta, co teď platí.

**7. Zpráva po novém uznání má dvě verze pravdy a podstatu na konci (R13).**
- **Nález:** v R13-M-ZnovuUznat je pole „Co se změnilo (do zprávy)“,
  které jde upravit nezávisle na veřejném důvodu. Zpráva má 103 znaků
  a to, co se změnilo, začíná až ve druhé větě (změřeno).
- **Proč to vadí:** jiná věta v telefonu a jiná na webu svádí ke
  „kterou verzi mám věřit“. Dojem, na zařízení neověřeno: zamčená
  obrazovka ukáže hlavně první větu, tedy tu bez obsahu.
- **Návrh:** zpráva je důvod ze vzetí zpět a pole navíc odpadá. To, co
  se změnilo, jde první: „Opraveno: ve 3. rozjížďce prohozené plachty
  Bílý Racek a Orlice. Výsledky znovu uznané.“

**8. Regata bez rozhodčího má prázdnou trať bez vysvětlení (R14).**
- **Nález:** R14-T-PoradatelRano: „lodě ji v appce neuvidí, popiš ji na
  rozpravě“. Věta pro kapitány nikde není.
- **Proč to vadí:** prázdná trať = „appka nefunguje“, u stolu se to pak
  vysvětluje dvacetkrát.
- **Návrh:** u regaty věta „Trať dnes vyhlásí pořadatel na rozpravě“,
  bez zmínky o nemoci rozhodčího.

**9. Zrušení regaty bez důvodu a zprávy (R1-M-Kalendar: „zrušeno · nic“)**
— proti bodu 10. **Návrh:** povinná věta, zpráva na `serie:`, věta u regaty.

## Zařízení

- **R33:** A správně. Chybí web pro kapitána bez appky: u regaty
  pohromadě řádky „opravuje se“, „staženo“ a „zrušeno“, každý s důvodem.
- **R13, R32, R18:** M správně. Na T stačí souhrn „pohne se N lodím“.

## Otázky z maket

- **Po regatě 1:** lhůtu posouvat; loď se změněným pořadím musí mít čas
  od chvíle, kdy změnu viděla (jinak „nestihl jsem“). Pravidlo dá jachting.
- **Po regatě 2 (komu push po novém uznání):** všem odběratelům poháru.
  Oprava musí dojít stejnému publiku jako původní „uznané“
  (`UznaniSprava.cs:203`, `serie:`) a pořadí poháru se pohne i lodím,
  které regatu nejely.
- **Po regatě 3:** ano, náhled musí ukázat to, co uvidí veřejnost (snímek).
- **Po regatě 4:** správce povinně ne; kapitáni ale ráno musí vědět, co
  dnes chybí (nález 8).
- **Den 1:** záznam ano; posádka vidí „trest vzat zpět: jiná loď“.
- **Den 6:** zrušení do fronty ano, s časem v textu (nález 5).
- **Před 2:** věta dobrá, doplnit kontakt rozhodčího (vzor 4); 30 dní OK.
- **Před 5:** push při změně času prvního znamení ano, váha jako přesun
  termínu, na kanál regaty.
- **Před 6:** vždy poslat a veřejně říct, co platí (nález 6).
- **Před 8:** do zpětné revize platí věta z bodu 0; nepravda je krok 0.

## Čeho se nedotýkám

Klepnutí, cíle, kontrast (1, 2), toky a offline (3), slova (4), lhůty
a vlajky (5), transakce a fronta (9).
