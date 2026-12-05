# Názvosloví a čeština — kolo 1 (druhý běh)

Viditelný text všech 84 maket vytažen z HTML a prošel jsem ho celý; cituji soubor a větu.

## Co je dobře
1. **„Potvrdit“ z maket zmizelo** (žádný viditelný text z 84). *Přijmout* má
   jen trať, *zapsat* jen regata — bod 9 se v návrhu chytil.
2. **Druhá klepnutí říkají i co zůstane**: R06-M-Smazat, R34-M-ZahoditHistorii,
   R15-M-Odebrat, R18-M-Stahnout. Následek je tím úplný.
3. **Zrušení dialogu podle autora 3 říká, co se nechává** (*Zpět, nechat
   uznané*, *Zpět, nic nezahazovat*) — čte se bez nadpisu, ve spěchu.
4. **Pravdivá věta bodu 0 se rozšířila**: R11-M-Rozhodnuti „Kapitánům to
   řekni sám“, R14-T-Zastoupeno, R23-A-Prevzato „Miloš K. o převzetí zatím neví“.
5. **R33-A-ZpravyCil**: tři zprávy, každá s názvem regaty a větou proč.

## Co chybí ve scénářích
- **Co uvidí kapitán po *Zamítnout* předání a po odmítnutí do poháru** — R3
  kreslí jen stranu rozhodčího; bod 10 (žádná změna bez věty proč) nemá obrazovku.
- **Vyloučení z regaty** — dialog *Vyloučit…* a veřejná věta (bod 10, ZPJ 69)
  nemají maketu, přitom jde o nejcitlivější text role.
- **Odmítnutí serverem slovy rozhodčího** (bez signálu, bez práva, uznaná
  regata) — jen poznámka v R32-M-Vyradit, žádná maketa.

## Co je špatně v návrhu

**1. Pohár mluví slovem regaty: „čeká na zapsání“ u přihlášky do poháru (R2, R4, R16).**
- **Nález** — R02-M-Fronta, R02-M-Vratit, R02-T-Fronta, R03-M-*: Tučňák
  *čeká na zapsání*, tlačítko *Schválit Tučňáka*; po dávce „✓ 4 obnovy
  *zapsané do poháru*“; R06-M „V poháru *zapsaná*“; R16-T Vlnka *zapsaná*;
  R04-T-Hledani u Bílého Racka *zapsaná*. Bod 9 dal *čeká na zapsání*
  a *zapsaná* stavu lodi **na regatě** (`StavUcasti`). Pro pohár platí
  slovník kapitána: *schválení* (`prihlasky-rocniku.ts:27` „čeká na schválení“).
- **Proč to vadí** — v jedné větě na R06-M stojí „V poháru zapsaná“
  i „čeká na zapsání“ na regatu. Kapitán, kterého rozhodčí do poháru
  schválil, uvidí *zapsaná* a myslí si, že je na regatě.
- **Návrh** — v poháru *čeká na schválení* · *v poháru* · *vrácená
  k doplnění* · *odmítnutá* · *deaktivovaná*; potvrzení po dávce „✓ 4 obnovy
  schválené“. Do mapy stavů dát pohár a regatu jako dvě oddělené řady.

**2. Věta o následku lže: „Rozjížďka se nedá obnovit“ (R24 × R32).**
- **Nález** — R24-A-ZruseniPotvrzeni: „Rozjížďka se nedá obnovit a nebude
  mít výsledky.“ R32-M-Vyradit u zrušené 3. rozjížďky nabízí *Vrátit
  3. rozjížďku do hry…*. Kód dává za pravdu R32: přechod z `Eliminovano`
  existuje (`VysledkySprava.cs:278-281`, `web/lib/vysledky.ts` *Vrátit
  do hry*). Komentář appky „jediná nevratná věc“ (`odpocet.tsx:1710`)
  je nepravdivý už dnes.
- **Proč to vadí** — dva autoři, dvě opačné věty o tomtéž úkonu. Rozhodčí
  na vodě se rozhoduje pod dojmem, že ruší navždy. Kdo tu větu jednou
  přečte, večer *Vrátit do hry* hledat nebude.
- **Návrh** — „Výsledky nebude mít. Vrátit ji jde večer na webu, jen když
  má dojezdy.“ Červenou nechat (posádky odplují, to je nevratné), větu
  napsat pravdivě.

**3. „Stáhnout“ ve dvou významech v téže větě (R18, R31).**
- **Nález** — R18-M-Stahnout: „Stáhnout verzi 2 z vývěsky? … Kdo si ji už
  *stáhl*, má ji dál.“ Zpráva na tabuli: „Směrnice verze 2 stažena“; R31 *Stáhnout z webu*.
- **Proč to vadí** — u PDF je *stáhnout* hlavně download; zpráva, která má
  oznámit neplatnost, se dá číst jako „ke stažení“.
- **Návrh** — *Sundat z vývěsky* / *Sundat 2. rozjížďku z webu*; *stáhnout* jen download.

**4. Zástup obráceně (R14).** R14-T-PoradatelRano říká pořadateli „Miloš K.
*tě zastoupil*“ — zastupuje ale Pavel Miloše (R14-T-Zastoupeno). Pořadatel
ráno čte, že za něj jedná Miloš; vychází to přesně naopak. → „Zastupuješ
Miloše K.: zapisuješ dojezdy a uznáváš výsledky.“

**5. „Zpět“ = zrušit dialog i vrátit úkon (R23–R25).**
- **Nález** — R25-A-Vykonano „vykonáno 13:24:10 *Zpět*“ vrací vykonání;
  v dialozích *Zpět* zavírá bez úkonu, u autora 2 navíc *Zpátky* (R23-A-Prevzit,
  R24-A-Odklad, R24-A-Zruseni, R25-A-Oprava). *Vzít velení zpět…* (R23-A-Ztraceno)
  je převzetí od druhého, ne odvolání vlastního úkonu.
- **Proč to vadí** — v člunu se klepe palcem bez čtení; jedno slovo, dva opačné následky.
- **Návrh** — zrušit dialog = *Zpět, nechat …* (vzor autora 3); vrátit úkon
  = *Vzít zpět*; nikdy *Zpátky*; *Převzít velení zpět…*.

**6. „Zatím ne“ neříká, co se stane (R8).** R08-A-OtevritDen: *Otevřít den
a spustit znamení* / *Zatím ne*. Podle Filipa (bod 6) bez potvrzení
znamení nezazní — to ale tlačítko neřekne a rozhodčí 5 minut před startem
neví, jestli troubí. Jediné místo, kde appka mluví v 1. osobě („Otevřu den“).
→ *Zpět, znamení nespouštět*; „Den se otevře a hned zazní vyzývací znamení.“

**7. „Klíč“ — slovo modelu (vzor 7) (R3, R29).** R29-A „Odebrat klíč Orlice
natrvalo?“, R03-* „klíče 2 telefonů přestanou platit“, „(klíče)“. Rozhodčí
nevidí klíč, vidí utopený telefon. → *Odpojit telefon Orlice natrvalo*;
„2 telefony přestanou posílat polohu“.

**8. Push odkladu odporuje návrhu (R24 × R33).** R24-A-Odklad posílá odklad
a nový čas jedním úkonem; push v R33-A-ZpravyCil přesto slibuje „Nový čas
oznámí *závodní komise*“ — oznámení, které nepřijde. Jediná zpráva bez
názvu regaty v titulku, jediná „závodní komise“ (jinde *rozhodčí*), titulek
a tělo říkají totéž. → titulek *Jarní vítr*, „2. rozjížďka odložena, nový
start 11:30.“

**9. Jedna věc, dvě slova mezi autory.**
- *Vyndat z poháru* znamená u lodi „přihláška zmizí, nevratné“ (R02-M),
  u rozjížďky „nepočítat, vratné“ (R32-M, titulek „vyřadit“). Návrh:
  rozjížďka *Nepočítat do poháru* / *Počítat do poháru*. Veřejná věta už
  dnes zní „Nepočítá se do poháru“.
- *v opravě* (R13-M, štítek správy) × *opravuje se* (R13 veřejně) × *opraveno*
  (R31-T) × „předběžné výsledky *se opravují*“ (R31-T-Stahnout). Návrh:
  stav *opravuje se* všude, hotová oprava jako řádek s časem.
- *neaktivní* (R06-M, R06-T) × stav *deaktivovaná* (`prihlasky-rocniku.ts:30`).
- Pomocník: R19-A „*Přidal* Miloš K.“ × R26-A „*Zaškrtl tě* Miloš K.“ — tatáž
  karta rozcestníku. *Zaškrtnout* je slovo formuláře, ne lidí: *přidal*.
- *Zveřejnit* × *pustit ven* u regaty v jedné maketě (R01-M „Kdo ji pustí ven“
  / krok „Zveřejnit na webu“; R00-M „Ven ji pustí správce“). *Pustit ven*
  závěr vyřadil u výsledků, ať nezůstane ani tady: *zveřejnit*.
- Navigace: autor 1 *Přihlášky do poháru · Pořadatelé a oprávnění*, autor 3
  (R11–R13, R28-M, R32, R34) staré *Přihlášky ročníku · Oprávnění*, R35-T-CoTed
  třetí sada *Regaty Lodě Výsledky Lidé*. Pruh regaty: autor 1 začíná
  *Připravenost* a má *Rozjížďky* vzadu, autor 3 *Připravenost* nemá.

**10. Gramatika a slovosled, který mění smysl.**
- R19-T-Pomocnik: „Eva Malá zaškrtla Miloš K.“ — čte se, že Eva zaškrtla
  Miloše. → „Evu Malou přidal Miloš K. 12. 5.“
- R12-M-UznaniNejde: *Schválit Luna 2 do poháru* → *Schválit Lunu 2*.
- R08-T-Den mluví k Milošovi o Milošovi: „až Miloš spustí první vyzývací
  znamení“ → „až spustíš“.
- R13-M „lhůta… je *fixovaná*“ → „platí lhůta z prvního uznání“. R03-M: „Než předáš, *ověř* si to u Petra“ — `slovnik.test.ts` slovo
  *ověř* nepustí (`ZAKAZANE`). → „Než předáš, zavolej Petrovi“.
- R03-M a R00-M titulek „Jan Novák *koupil* FAR STAR III a žádá o ni“ tvrdí
  jako fakt, co žadatel jen píše. → „Jan Novák žádá o FAR STAR III —
  píše, že ji koupil“.
- R07-T tlačítko *Prezence: Modrá Laguna* → *Potvrdit prezenci* (slovník
  kapitána, bod 9).

**11. „Konec dne“ — rozhodnuté, jen hlídat (R8, R12, R14).** R08-T-Uzavrit je
pravdivý, ale R14 píše holé „Konec dne dáš“ a „zamknout konec dne“. → *konec
dne* jen jako *Jedeme do přístavu*; *Uzavřít závodní den* vždy s „telefony
přestanou posílat polohu“, jinak splyne s *Otevřít závodní den* v jeden pár.

## Zařízení
- **R33 (A kapitána):** zamčený displej ukáže titulek a asi 40 znaků těla
  (dojem, neměřeno) — důvod do první věty: „Opraveno: prohozené plachty ve
  3. rozjížďce. Výsledky znovu uznané.“
- **R16-T *Poslat SMS*:** text SMS maketa nemá; ať je vidět před odesláním.

## Otázky z maket
- **Den 1:** ano — *vzít zpět* ≠ smazat; věta „komise to uvidí“ je pravdivá jen bez mazání.
- **Den 5:** ano, s podmínkou z nálezu 11. **Den 6:** ano; věta o obnově podle nálezu 2.
- **Den 8:** ano — *Poznamenat protest*, nikdy samotné *Protest* jako tlačítko.
- **Před 2:** „Zapsal rozhodčí“ → „Předal rozhodčí Miloš K.“ (slovník: rozhodčí *předá*).
- **Před 6:** dokud Miloš nerozhodne, věta „Platná zůstane verze 1“ (R18-M-Stahnout)
  nesmí stát — je to tvrzení o pravidlech.
- **Před 8:** souhlas; rámeček R04-T-Lod ne dřív než kapitánská strana.
- **Po 2:** titulek vždy název regaty, ať pozná, o co jde, i kdo jen odebírá pohár.

## Čeho se nedotýkám
Rozvržení, velikost cílů a barvy (1, 2); toky a slepé uličky (3) — u nálezů
2, 6 a 8 jen pravdivost věty; ZPJ (vlajky N/H/A, platnost směrnice,
pravidlo u protestu — 5); nevratnost a fronta jako mechanismus (9).
