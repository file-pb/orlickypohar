# Rozhodčí — doplněk A ke scénářům (R36–R44)

Doplňuje `SCENARE.md` o devět z 18 scénářů, které `../ZAVER.md` (oddíl
*Doplní se 18 scénářů*) uložil dopsat. Formát je stejný: kdo, kdy, kde,
kroky, co uvidí druhá strana a zařízení (**tučné** je hlavní). Závazné jsou
podmínky P1–P5 a body 1–10 závěru. Co server dnes neumí, stojí u scénáře
v řádku *Dnes* a na maketě v čárkovaném rámečku.

Data jsou stejná jako v ostatních maketách: regata Jarní vítr, sobota 15. 5.,
Marina Orlík; rozhodčí Miloš K., pořadatel Pavel R.

---

## Den regaty — na vodě

### R36 — Start další rozjížďky a cíl předchozí na jednom telefonu · **A**
Malá regata: startovní člun je zároveň cílový a Miloš na něm velí sám.
Poslední tři lodě 1. rozjížďky ještě dojíždějí a ve 12:25 má padnout
vyzývací znamení 2. rozjížďky. Miloš klepe dojezdy v cíli. Dlaždice *Na
trati* jsou nahoře na pevném místě a dole je přepínač *Start · Cíl* 56 px.
Nad přepínačem se objeví upozornění „Za 1:40 vyzývací znamení
2. rozjížďky“ a minutu před znamením telefon zavibruje. Sám se nepřepne, aby
se dojezd pod palcem nezměnil v jiné tlačítko. Miloš přepne na *Start*. Panel
startu ukazuje odpočet a kartu „Na trati ještě 3 lodě“. Přepínač stojí na
stejném místě, takže se Miloš vrátí do cíle jedním klepnutím.
Druhá strana: posádky 1. rozjížďky vidí v appce svůj stav lodi
(„Dojela 4.“), posádky 2. rozjížďky odpočet. Žádná nová zpráva.
Dnes: cíl je samostatná obrazovka s odkazem *‹ Zpět na panel*
(`cil.tsx:134`) a znamení další rozjížďky na ní vidět není. Startovní
skupiny server nevede, další start je další rozjížďka.
Makety: `R36-A-Cil`, `R36-A-Start`.

### R37 — Dva velitelé bez signálu · **A**
Jde o pokračování R23. Tomáš Dvořák na cílovém člunu převezme velení v 10:52:10,
oba telefony jsou bez signálu. Miloš to přes vysílačku nezaslechne
a v 10:53:40 klepne *Odložit*. Tomáš v 10:56:00 spustí vyzývací znamení.
Tomášův telefon ukazuje pilulku *předává se — čeká na potvrzení* a frontu
dvou úkonů s časem klepnutí. Velí tiše: netroubí, nehlásí, platí vlajky
(ZAVER bod 1). V 10:58:12 se vrátí signál. Server seřadí úkony podle času
klepnutí: převzetí přijme, Milošův odklad odmítne a Tomášovo znamení přijme.
Milošův telefon zavibruje a ukáže větu „Tvůj odklad neplatí. Tomáš Dvořák
převzal velení v 10:52:10…“. Pilulka se přepne na *velí Tomáš Dvořák*.
Odmítnutý odklad zůstane ve frontě telefonu i v záznamu regaty (P2).
*Převzít velení zpět* je schované v rozbalení „jen po domluvě vysílačkou“.
Druhá strana: posádky vidí jen odpočet podle Tomáše. Odklad k nim nikdy
nedorazil, takže není co odvolávat.
Dnes: převzetí jde přímo bez fronty a bez signálu selže. Odmítnutý úkon se
zahodí potichu (`index.tsx:304-312`) a starý telefon se o převzetí dozví, až
se zeptá serveru (`index.tsx:1415`).
Makety: `R37-A-Novy`, `R37-A-Odmitnuto`.

### R38 — Odškrtnutý pomocník s frontou · **T**, A
Ve 13:50 musí Jan Novák, pomocník v cíli, odjet. V cíli zůstává Eva Malá.
Janův telefon je za ostrovem bez signálu. Pavel R. v klubovně otevře na
telefonu *Pomocníci u startu a cíle*. U Jana stojí: „Telefon se naposledy
ozval ve 13:47. Tehdy v něm čekaly 3 dojezdy neodeslané, klepnuté
13:41–13:47“ a tlačítko *Zavolat Janu Novákovi* (≥ 44 px). Pavel klepne
*Odškrtnout Jana…*. Na tom místě je teď *Zpět, nechat Jana pomáhat*
a potvrzení je níž: „Dojezdy, které Jan klepl před odškrtnutím, server
přijme podle času klepnutí. Co klepne potom, odmítne.“ Úkon je vratný,
proto potvrzení není červené. Ve 13:58 chytí Janův telefon signál. Tři
dojezdy server přijme (P1, `DoV` podle času klepnutí). Dojezd Vlnky ze
13:55:20 odmítne a telefon zavibruje s větou proč a s tlačítkem *Zavolat Evě
Malé*. Cílová obrazovka pomocníka nemá žádný vstup k panelu velitele.
Dnes: zaškrtnout i odškrtnout pomocníka smí jen rozhodčí
(`PomocniciEndpoints.cs:80`). Telefon serveru frontu nehlásí, takže počet
čekajících dojezdů server nezná. Právo pomocníka se ověří až při doručení.
Otevřené: má odškrtávat i pořadatel regaty? Zadání scénáře to předpokládá,
kód to nepustí.
Makety: `R38-T-Pomocnici`, `R38-T-Odskrtnout`, `R38-A-Pomocnik`.

### R39 — Přípravná vlajka P / I / Z / U / černá · **A**
V 10:55 padne vyzývací znamení 1. rozjížďky. Na panelu se do přípravného
znamení (10:56) ukáže volba přípravné vlajky. Nic není předvybrané (ZAVER
bod 3). Každá dlaždice nese jednou větou, co vlajka znamená pro předčasný
start (ZPJ 29, 30):
- P: vrátit se a odčinit, jinak OCS;
- I: kolem konce čáry;
- Z: ZFP 20 %, platí i po odvolání;
- U: UFD, návrat nepomůže, po odvolání neplatí;
- černá: BFD, nesmí do opakovaného startu.

Volba jde do fronty s časem klepnutí a změnit ji jde do přípravného
znamení. Kdo nevybere, má zapsáno *nevybráno* a předčasné starty posoudí
večer. Po volbě U nese panel pilulku *U · od 10:56:00* a dlaždice po startu
zapíše UFD místo OCS. Všeobecné odvolání řekne, že se UFD ruší.
Druhá strana: posádka vidí v appce stav své lodi s kódem, až úkon odejde.
Push se neposílá.
Dnes: server zná kódy ZFP, UFD a BFD, ale ne vlajku, která visela
(`Zavod.cs:256-261`). Appka na startu zapíše jen OCS (`api.ts:701-729`).
Otevřené: 5-jachting navrhl výchozí P s možností změny. Pravidlo
„nepředvybírat“ bylo rozhodnuté pro AP a N.
Rozhodnuto 9. 12. 2026 (Filip): **nestaví se, dokud neodpoví Miloš.**
Otázka je v `docs/OTAZKY-MILOS.md`; appka do té doby počítá s P (OCS
a odčinění). Kdyby se stavělo, Filip se přiklonil k P předvybrané se
štítkem na panelu startu, kterým se vlajka mění.
Makety: `R39-A-Vlajka`, `R39-A-VlajkaU`.

### R40 — OCS loď se vrátila · **A**
Start v 11:00:00, přípravná P. Miloš v 11:00:04 klepne OCS u Luny 2. Luna 2
se otočí, vrátí přes čáru a v 11:01:30 odstartuje správně. Miloš otevře
*OCS · 1. rozjížďka* a u Luny 2 klepne *Luna 2 se vrátila a odstartovala*.
Odčinění jde do fronty s časem klepnutí 11:01:32 jako **záznam**. OCS
z 11:00:04 zůstane v historii jako odčiněný, takže komise uvidí obojí (P1).
Úkon je vratný (*Vzít zpět*), proto nemá druhé klepnutí. Obrazovka je
nakreslená i bez signálu: dokud úkon neodejde, posádka Luny 2 vidí OCS.
Druhá strana: posádka vidí v appce stav lodi, nejdřív „OCS — předčasný
start“, po doručení „Odstartovala · na trati“ (`ZavodnikSprava.cs:214-262`).
Push ne.
Dnes: odčinění smaže kód OCS celou sadou zápisu (`api.ts:742-765`), bez
fronty a bez času, a v záznamu nic nezbyde.
Makety: `R40-A-Ocs`, `R40-A-Odcineno`.

### R41 — Vlajka Y, vesty · **A**
Jarní Orlík, voda kolem 12 °C. Před 2. rozjížďkou Miloš rozhodne o vestách.
*Vlajka Y* nabídne dvě místa, žádné předvybrané:
- *Na břehu*: vesty po celou dobu na vodě, platí celý den;
- *Na startovním člunu*: s vyzývacím znamením nebo před ním, vesty během
  rozjížďky (ZPJ 40.2).

Tlačítko nese místo („Vyvěsit Y na břehu“). Vyvěšení jde do fronty s časem
klepnutí. Appka vlajku zapíše a ukáže, na stožár ji vyvěsí člověk. Bez
signálu panel řekne „Posádky pokyn zatím nevidí. Do té doby platí vlajka na
stožáru a vysílačka.“ *Svěsit Y* je tentýž úkon opačně.
Druhá strana: **pokyn v appce posádky, ne push**. Text: „Vlajka Y: vesty po
celou dobu na vodě. Vyvěšena v 12:14.“
Dnes: Y appka ani server nevedou (R9) a tabulka zpráv
(`4-jazyk-kolo2.md`, oddíl Nové) pro ni nemá řádek. Pokyn se smí postavit,
až v ní řádek bude (P3).
Makety: `R41-A-VlajkaY`, `R41-A-Vyveseno`.

## Den regaty — v klubovně a doma

### R42 — Ztracený telefon rozhodčího · **T**, M
Ve 12:40 mezi rozjížďkami zjistí Miloš na molu, že telefon nemá. Velí
regatě a telefon je odemčený v pouzdře, které mohl kdokoli sebrat. Půjčí si
telefon Evy Malé, přihlásí se na webu a otevře *Můj účet · Telefony
a velení*. Obrazovka ho vede ve dvou krocích:
1. **Předat velení** Tomáši Dvořákovi, jehož telefon se ozval ve 12:41.
   Je u toho *Zavolat Tomášovi* ≥ 44 px. Pilulka ukáže *předává se — čeká
   na potvrzení*.
2. **Odhlásit všechny telefony…** Na místě prvního klepnutí je pak *Zpět,
   nechat telefony napojené*. Červené *Ano, odhlásit 2 telefony* je níž
   s větou o následku: „Úkon, který v iPhonu čeká neodeslaný, server
   odmítne, i když jsi ho klepl ty. Řekni Tomášovi, co to bylo.“

Pod tím stojí připomínka „Jsi v telefonu Evy Malé. Až skončíš, odhlas se
i tady.“
Druhá strana: Tomášův telefon převezme velení jako v R23. Kdo najde
Milošův telefon, nic nezapíše.
Dnes: napojené telefony jde odebírat jen po jednom, *Odebrat* je bez druhého
klepnutí (`muj-ucet/page.tsx:111-114`). Odhlásit všechny naráz a předat
velení jinému z webu server **neumí**. Odebraný klíč odmítne až příští
požadavek a počet čekajících úkonů telefon nehlásí.
Makety: `R42-T-CiziTelefon`, `R42-T-OdhlasitPotvrdit`.

## Po regatě

### R43 — Porovnání zápisů dvou zapisovatelů · **M**, T
Večer doma. 2. rozjížďku zapisovali dva: Miloš ze startovního člunu (uložil
ve 14:22) a Jan Novák z cílového (uložil ve 14:31). Ve výsledcích je
poslední uložená verze. *Porovnání zápisů* na monitoru ukáže oba zápisy
vedle sebe a zvýrazní čtyři rozdílné řádky:
- prohozené Luny;
- čas Bílého Racka;
- Orlice: RET, nebo dojezd.

U každého rozdílu vybere Miloš, čí zápis platí. Nic není předvybrané
a shodné řádky se vezmou samy. Vpravo je *Zbývá rozhodnout*, doklady (papír
z cíle, trasy lodí u cíle) a zapisovatelé s telefonem. Uložit jde, až jsou
rozhodnuté všechny. Do té doby platí dosavadní verze. Snímky obou zápisů
zůstanou. Na telefonu jsou jen rozdíly, každý se dvěma tlačítky ≥ 48 px,
a *Zavolat Janu Novákovi*.
Druhá strana: veřejnost vidí výsledky dál jako *předběžné* (bod 9). Nová
zpráva nejde.
Dnes: porovnání nabízí jen celou verzi, *Použít verzi: {kdo}* jedním
klepnutím (`porovnani/page.tsx:192-198`), a smí to jen pořadatel
(`VysledkyEndpoints.cs:560`). Po řádcích se přebírá jen snímek z papíru. Kdo
verzi vybral, server nezapisuje (neověřeno), proto to obrazovka neslibuje.
Makety: `R43-M-Porovnani`, `R43-T-Porovnani`.

### R44 — „Uznám zítra“ · **M**, T
Sobota 21:30. Výsledky jde uznat, ale Miloš chce ráno ještě projít papír
z cíle 2. rozjížďky. V bloku *Uznání* je vedle plného *Uznat výsledky regaty
Jarní vítr* obrysové *Uznám zítra…*. Otevře panel *Odložit uznání* s volbou
času, ne 16. 5. do 12:00, a s důvodem pro veřejnost bez jmen.
V panelu je náhled toho, co uvidí veřejnost a kapitáni:
- pruh *Předběžné výsledky* s pilulkou *předběžné*;
- „Po protestech se ještě mohou změnit.“;
- „Lhůta pro protesty uplynula v so 15. 5. v 18:40.“;
- „Uznání odloženo na ne 16. 5. do 12:00: kontrola papírového zápisu
  2. rozjížďky.“

Pod náhledem stojí „Zpráva nepůjde žádná. Push odejde až s uznáním“, podle
tabulky zpráv. Karta *Uznat výsledky* v Co teď zůstane.
Druhá strana: veřejná stránka regaty i appka kapitána ukážou tentýž pruh
a pořadí označené *předběžné*. Push nedostane nikdo.
Dnes: uznání se odložit nedá, jde ho jen neudělat. Veřejný pruh má jen
první dva řádky (`uznani-pruh.ts:109-113`), lhůtu ani odložení server
nevede.
Otevřené: až čas odložení uplyne, řádek o odložení musí zmizet nebo se
změnit, jinak na stránce zůstane nepravda.
Makety: `R44-M-UznamZitra`, `R44-T-Verejne`.
