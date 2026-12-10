# 7-psycholog — kolo 2

Prohlížeč v tomhle kole nepoužívám. Měření z kola 1 jsem dělal **jako správce**:
v pruhu byly *Lodě a kapitáni* a *Oprávnění*, které vidí jen správce
(`co-smim.ts`, položky `role: "Spravce"`), takže cookie tehdy přepsaná nebyla.
Nové podklady jsou z kódu.

## Kde ustupuju

- **C, jméno: ustupuju v síle, ne ve směru.** Na 390 px se kreslí krátká podoba
  (4-jazyk, ZAVER bod 4), takže na dlaždici bude *Lodě* tak jako tak. Spor
  se týká jen h1 a popisu. Přesto volím **Lodě ročníku** (důvod níž v C).
- **Počty 36/37:** beru, že jde o data mocku. Nález trvá v obecné podobě,
  jak ho moderátor zapsal: sloučená obrazovka má **jedno** počítadlo.

## Kde držím

### B. `/vysledky` přesměrovat na *Regaty*, ne na *Co teď* (proti 3, 5, 6)

Nový důvod: **co slibovala záložka a co dostane, kdo podle ní přijde.**
Záložka „Zápis výsledků" vedla na seznam regat (`vysledky/page.tsx`: „Vyber
regatu…"). Kdo podle ní přijde, hledá očima **svou regatu v seznamu**.

- *Regaty* mají tentýž tvar (seznam regat) a po shodě 2 je aktuální regata
  nahoře se svým stavem („1 rozjížďka k revizi · čeká na tebe"). Člověk najde,
  co hledal, a pozná, že se jen přestěhovalo.
- *Co teď* má jiný tvar: karty úkolů, mezi nimi i přihlášky a otázky
  k aplikaci. Mimo závodní den výsledkový úkol nevydá vůbec. Komentář
  v `[serie]/page.tsx:156–159` sám říká, že `coTeď` je většinu roku prázdné
  a obrazovku drží jen `NejblizsiRegata`. Kdo přišel kvůli výsledkům, uvidí
  nejbližší *plánovanou* regatu, tedy přesně tu, ke které výsledky nejsou.
  Při nejistotě člověk předvídatelně usoudí „výsledky odsud zmizely" a začne
  hledat jinde nebo napíše Filipovi.
- Fronta zůstává v *Co teď* tak jako tak a běžná cesta do ní vede přes pruh,
  ne přes záložku. Přesměrování obsluhuje jen člověka se starou záložkou,
  a ten chce seznam.

**Odpověď na otázku z B:** pořadatel celého ročníku rozjížďky k revizi v *Co
teď* **vidí**: `[serie]/page.tsx:238–239` je pouští každému, kdo
`smi(Organizator, zavod)`, a ročníkové pověření pokrývá všechny zastávky
(`co-smim.ts:83–84`). Nevidí „otevřený zápis k uznání" (`:300–301`, jen
rozhodčí), což ale není jeho úkon. Zrušení tabu mu tedy cestu nevezme. Na
volbu cíle přesměrování to vliv nemá, rozhoduje to, co slibovala záložka.

### C. *Lodě ročníku* (přizván)

Co čte správce v nadpisu *Lodě v poháru* nad lodí, která v poháru není:
nadpis obrazovky čte jako **tvrzení o každém řádku pod ním**. Nadpis nikdo
nečte znovu, řádky se jen skenují. Řádek „čeká na schválení" pod nadpisem
„v poháru" proto nevyvolá otázku, ale tichou chybu: loď se započítá. To je
přesně nesedící součet z mého bodu 5 kola 1, tentokrát vyrobený jménem a ne
daty. *Lodě ročníku* nic netvrdí o stavu, stav nese řádek a oddíl.

Vyhraje-li *Lodě v poháru*, nadpis lhát nesmí. Pak musí být **každý stav mimo
pohár ve vlastním pojmenovaném oddílu nad lodí**: „Čeká na schválení",
„Vráceno k doplnění", „Mimo pohár" (deaktivované a odmítnuté), a počítadlo
v podtitulku počítá **jen** lodě v poháru.

### D. Jeden řádek na loď, úkony v detailu (proti 6, s výhradou k jeho minimu)

Nový důvod proti dvěma částem pod sebou: **tatáž loď by byla na jedné stránce
dvakrát.** AVENIR nahoře mezi přihláškami a o sedm displejů níž znovu mezi
kapitány. Správce, který ji nahoře schválí a dole uvidí „bez kapitána · čeká",
neví, jestli jde o jinou loď, nebo jestli se schválení neuložilo. Opakovaná
entita na jedné obrazovce je nejrychlejší cesta ke ztrátě důvěry, že stránka
říká pravdu. Na telefonu se navíc nedá hledat textem.

K minimu 6-byznysu: **samotné přejmenování přijímám jako etapu 0**. Žádnou
loď nezdvojí a slovo „Přihlášky" zmizí za hodinu. **Slepení pod sebe
nepřijímám ani jako mezistupeň.** Je horší než dva taby: tab aspoň říká
„jsi v jiném režimu", oddíl o sedm displejů níž to neříká.

K otázce o kotvě (1-ergonomie): kotva **patří i do etapy 0**. Klepnutí, po
kterém se stránka načte nahoře a nahoře vypadá stejně jako před klepnutím
(detail leží na y 2 823), se čte jako „nefunguje". Člověk klepne znovu nebo
na vedlejší loď. To je chyba důvěry, ne pohodlí, a stojí jeden atribut `href`.

K 9-rizikům: patku „Co se nedá vrátit" na konci **detailu** lodi podepisuju.
V detailu je jedna loď, takže omyl v řádku nehrozí.

## Kde jsme se shodli

- Shody 1–6 z KOLO2 podepisuju beze změny.
- **2-design, bod 3:** červené 34× ztratí význam. Psychologicky je to totéž
  co moje „čeká" u 36 lodí: signál, který mají všichni, nikdo nečte.
- **3-ux, bod 1:** osm karet bez úkonu působí jako porucha, ne jako „nemáš
  práva". Filtr `jenSveZastavky` je i ochrana důvěry.
- **9-rizika, bod 4:** krok vpřed jen u aktuální regaty. Klepnutí na sousední
  kartu je pod tlakem nejpravděpodobnější omyl.
- **6-byznys, bod 4:** k opravě uzavřené regaty žádná nová brána. Zámek
  uznání (`uznani.tsx:98–128`) už stačí a další potvrzení by učilo
  odklikávat.

## Nové, co vylezlo z cizích posudků

1. **Tichá chyba po přesměrování (9-rizika, bod 1) je pro důvěru nejhorší
   nález celého konzilia.** Odmítnutý zápis bez hlášky znamená, že člověk
   odejde v přesvědčení, že se uložilo. Druhou ztrátu, kterou tak uvidí, už
   nepřičte jedné chybě, ale správě celé: „nedá se jí věřit". Zbytek našich
   nálezů je cena v klepnutích, tohle je cena v pravdě.
2. **Sbalený oddíl odjetých regat musí v nadpisu nést počet:**
   „Odjeté a zrušené (8)". Počet je důkaz, že tam regaty jsou, i když nejsou
   vidět. Bez něj zavřený `<details>` po přestavbě vypadá jako úbytek. Stejně
   u lodí: sbalené „V poháru s kapitánem (n)".
3. **Odkazy v textech na Kalendář (4-jazyk, 14 míst; 1-ergonomie, bod 6)
   jsou i psychologický problém, nejen jazykový.** Věta, která pošle do tabu,
   který neexistuje, a přistane jinde, učí, že nápovědě správy se nedá věřit.
   Přepsat je musí tentýž commit, který tab ruší.
4. **Moje přechodová věta (kolo 1, bod 4) a otázka 3-ux na hlášku po
   přesměrování jsou jedna věc.** Doporučuji ji jen na adresách, ze kterých
   se přesměrovává (`?z=kalendar`), na jednu sezónu, jednou větou nad
   obsahem. Není to obrazovka ani krok navíc. Z pruhu se k ní nedojde, takže
   denní uživatel ji nikdy neuvidí.

## Podmínka

**Žádný přesun nesmí nic schovat bez viditelné stopy.** Konkrétně: hláška
o odmítnutém zápisu přežije přesměrování (9-rizika, zkouška v `web/testy/`),
sbalený oddíl ukazuje počet a stará adresa přistane na obrazovce, kde leží
tatáž věc v tomtéž tvaru. Pokud kterákoliv z těchto tří věcí chybí, má se
stavět až s ní.
