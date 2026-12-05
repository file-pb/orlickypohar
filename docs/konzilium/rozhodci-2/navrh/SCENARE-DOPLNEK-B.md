# Rozhodčí Orlického poháru — doplněk B: scénáře R45–R53 (5. 12. 2026)

Doplněk k `SCENARE.md` podle `ZAVER.md`, oddíl „Doplní se 18 scénářů“.
Zařízení a formát jsou stejné jako v `SCENARE.md`: **M** monitor, **T** web
v telefonu, **A** appka, tučně hlavní zařízení. Závazné jsou podmínky P1–P5
a body 1–10 závěru. Co server dnes neumí, stojí u maket v rámečku „Dnes:“.
Makety jsou v `makety/`.

---

### R45 — Vícedenní regata, den 2 · **A**, T, M
Letní okruh se jede v sobotu 12. 6. a v neděli 13. 6. V sobotu v 17:40 dá
Miloš *Jedeme do přístavu*. Regata tím nekončí a uznat výsledky ještě nejde.
V neděli ráno potřebuje na jednom místě vidět, co zůstalo ze soboty
(protest, lodě bez kódu), co ho čeká dnes a kdy se otevře den 2.
Dnes: konec dne, který nepadne na poslední den, regatu neukončí
(`KonecDne.cs:198`). Uznat vícedenní regatu před koncem server nedovolí
(`Uznani.cs:154`). Protestní lhůtu ale server počítá jen pro celou regatu,
od dojezdu poslední lodi všech dní (`Uznani.cs:157-166`), takže se v neděli
posune. Lhůta pro den neexistuje. Co teď regatu po dnech nedělí.
⚠️ Lhůta pro den stojí na větě od Miloše (Co čeká na Miloše 2). Do té doby
je sloupec *Lhůta pro den* na maketě jen návrh.
Makety: `R45-T-KonecDne1`, `R45-A-Rano`, `R45-M-Den2`.

### R46 — Regata zrušená nebo přesunutá ráno, kapitáni už jedou · **T**, M
Sobota 7:35, výstraha ČHMÚ na silný vítr. Část kapitánů už jede do Orlíku,
jedna loď je na vodě. Miloš zruší Jarní vítr z telefonu a připíše důvod.
Zpráva podle tabulky zpráv zní „Regata Jarní vítr se nekoná: {důvod}.“ a jako
titulek má název regaty. Kapitánům, ke kterým zpráva nedojde, zavolá.
Dnes: zrušení je jen přepnutí stavu v kalendáři. Nemá důvod a neodchází
s ním žádná zpráva (`Kalendar.cs:42-46`, `api.md` ř. 5). Kanál `zavod:`
neexistuje (`Zarizeni.cs:48`) a kdo má appku, web neví. Zrušená regata se
vrací jako plánovaná (`Kalendar.cs:60-64`), vzít zpět ale nejde zpráva.
Proto je tlačítko ve druhém klepnutí červené.
⚠️ Při přesunu termínu dnes push odchází, ale tabulka zpráv pro něj řádek
nemá. Bez řádku nesmí obrazovka zprávu slíbit.
Makety: `R46-T-Zrusit`, `R46-T-ZrusitPotvrzeni`, `R46-M-Zruseno`.

### R47 — Konec sezóny a předání správci · **M**
Říjen, doma u notebooku. Miloš zkontroluje celkové pořadí a zjistí, co
ještě čeká: Podzimní cena se opravuje. Až je všechno uznané, předá ročník
správci Tomáši Dvořákovi. Ten ho potvrdí a ročník se zamkne. Co teď pak
řekne „hotovo“, ne prázdnou stránku.
Dnes: obrazovka pro konec ročníku neexistuje. Stav *Potvrzeno* nastavuje
správce rozjížďku po rozjížďce (`Workflow.cs:108-116`). Předání ani zámek
ročníku server nemá. Rozhodčímu nechodí žádný push, a tabulka zpráv ho
ani nemá.
⚠️ Slovo pro stav po potvrzení správcem: *potvrzené* je ve slovníku jen pro
prezenci.
Makety: `R47-M-Sezona`, `R47-M-Predat`, `R47-M-Hotovo`.

### R48 — Střet zájmů: rozhodčí závodí nebo soudí loď svého klubu · **M**, A
Miloš je v posádce Modré Laguny. Ráno převezme velení na regatě, kde Modrá
Laguna jede, a večer projednává protest Orlice proti ní. Podle bodu 5 se nic
nezakazuje. Obrazovka upozorní a k rozhodnutí i k trestu se to otevřeně
připíše.
Dnes: vazbu k lodi (posádku v *Mých lodích*) server zná, ale nikde ji
neukazuje. Klub lodi ani klub rozhodčího jako údaj nemá. `TrestZaJizdy.UlozilId`
a `OkolnostRozhodnuti.KdoId` říkají, kdo rozhodl, vazbu ne. Zamítnutí bez
změny pořadí zapsat nejde (podmínka 5).
⚠️ Klub jako údaj u lodi a u rozhodčího. Bez něj upozornění stojí jen na
vazbě k lodi.
Makety: `R48-M-Stret`, `R48-A-Vazba`.

### R49 — Žádost o nápravu proti rozhodnutí rozhodčího · **M**
Vlnka dostala OCS ve 2. rozjížďce. Zapsal ho Miloš z člunu v 13:10:04. Petr
Svoboda večer u stolu žádá o nápravu. Miloš tak soudí vlastní rozhodnutí.
Obrazovka mu to řekne i s tím, kdo co rozhodl a kdy, a vedle ukáže trasu
lodi u čáry.
Dnes: kdo a kdy rozhodl, server ví (`OkolnostRozhodnuti.cs:14-42,92-103`,
`KdoId`, `KdyRozhodl`; `TrestZaJizdy.UlozilId`; řada `Velitel`), ale
nikde to neukáže. Žádost o nápravu nemá vlastní záznam. Vzít OCS zpět podle
času klepnutí čeká na P1.
Maketa: `R49-M-Naprava`.

### R50 — Protest komise a RDG · **M**
Komise protestuje Tučňáka za minutou bóji. Luna 1 žádá o nápravu, protože
stála 6 minut u převržené Vlnky. Do doby, než bude záznam protestu, jde
otevřeně zapsat důvod a zamítnutí bez změny pořadí. Trest jde zapsat kódem
v zápisu (R11). Formulář *Trest / Náprava (RDG) / Zamítnut / Neplatný*
s náhledem změn a se způsoby nápravy podle ZPJ A9 je jmenovaný další krok
stavby (bod 5) a je nakreslený zvlášť.
Dnes: protest ani náprava nemají záznam. RDG jde jen ručně přepsaným
pořadím.
⚠️ Blokuje projednávaná náprava uznání? Závěr to nerozhodl, maketa to
navrhuje.
⚠️ RDG: volí rozhodčí jeden ze tří způsobů A9, nebo zadá body?
Makety: `R50-M-ProtestKomise`, `R50-M-FormularRDG`.

### R51 — Vyloučení lodi z regaty · **M**, T
Večer po projednání Miloš vyloučí Tučňáka z Jarního větru pro hrubé
nesportovní chování. Důvod je povinný a kapitán i veřejnost ho uvidí
s časem a jménem. Kapitánovi to Miloš řekne sám, protože zpráva do telefonu
v tabulce zpráv není.
Dnes: vyloučení je stav účasti a smí ho jen rozhodčí. Důvod je povinný
(`Prihlasky.cs:120-156`). Veřejně se ukáže jen příznak, bez důvodu
(`ZavodEndpoints.cs:220-228`). Výsledky se nezmění: loď se dál počítá mezi
přihlášené (`Bodovani.cs:45`) a DNE se musí zapsat v každé rozjížďce zvlášť.
Server vyloučení **vrátit dovolí**, proto obrazovka nesmí psát „nevratné“.
⚠️ Červená u úkonu, který jde vrátit, ale je veřejný.
⚠️ Vyloučení a DNE jedním úkonem.
Makety: `R51-M-Vyloucit`, `R51-M-VyloucitPotvrzeni`, `R51-T-Kapitan`.

### R52 — Co uvidí kapitán po zamítnutí předání a po odmítnutí do poháru · **T**
Jan Novák chtěl FAR STAR III, Miloš převzetí zamítl. Eva Malá přihlásila
Orlici do kategorie do 7 m a Miloš ji odmítl. Oba kapitáni na telefonu
vidí větu proč, kdo rozhodl a kdy, co můžou udělat a tlačítko *Zavolat
Milošovi K.*. Slova a barvy stavů jsou stejné jako u rozhodčího (bod 9).
Dnes: odmítnutí do poháru jde jen s důvodem a kapitán ho uvidí
(`PrihlaskyRocniku.cs:82-86`). Zamítnutí převzetí důvod nemá. Kapitán se
o něm dozví až při nové žádosti z věty „Převzetí téhle lodi rozhodčí zamítl.
Domluv se s ním napřímo.“ (`PrevzetiLodi.cs:49,109`). V *Mých lodích* pak
stojí „Znovu o tuhle loď žádat nemůže“ (`moje-lode/page.tsx:163`).
⚠️ Slovo *zamítnutá* u žádosti o převzetí ve slovníku bodu 9 chybí.
Makety: `R52-T-PredaniZamitnuto`, `R52-T-Odmitnuto`.

### R53 — Kapitán bez appky · **T**
Petr Svoboda appku nemá. Ráno v autě a mezi rozjížďkami otevře stránku
regaty v telefonu. Chce jeden seznam toho, co se změnilo: odklad, zrušení
rozjížďky, posun prvního znamení a nová směrnice. U každé změny chce
absolutní čas, kdo ji udělal a proč. Když se regata nekoná, vidí stejnou
větu, jakou ostatní dostali do telefonu.
Dnes: pruh upozornění nad regatou ukazuje jen to, co platí teď
(`upozorneni.tsx`), bez historie a bez věty proč. Odklad ani změna
znamení nemají pole pro důvod. Zprávy z vývěsky a verze směrnic jsou
v jiných sekcích.
Makety: `R53-T-Zmeny`, `R53-T-Zrusena`.
