#!/usr/bin/env bash
# Testy pravidel, která se nedají ověřit pohledem na stránku.
set -euo pipefail
cd "$(dirname "$0")"

export NODE_NO_WARNINGS=1
echo "== Uznání výsledků: stavový pruh =="
node --experimental-strip-types ./uznani.test.ts

echo
echo "== Písmo tabule: podlaha 1 × --tv =="
node --experimental-strip-types ./pismo-tabule.test.ts

echo
echo "== Slovník zastaralých slov =="
node --experimental-strip-types ./slovnik.test.ts

echo
echo "== Řádek regaty v kalendáři ročníku =="
node --experimental-strip-types ./radek-kalendare.test.ts

echo
echo "== Výzva kapitánům na úvodu =="
node --experimental-strip-types ./vyzva.test.ts

echo
echo "== Úvod webu: věta a tlačítko podle fáze =="
node --experimental-strip-types ./uvod.test.ts

echo
echo "== Nabídka klonů po přenastavení bóje =="
node --experimental-strip-types ./klony-boje.test.ts

echo
echo "== Pořadí na vodě =="
node --experimental-strip-types ./poradi.test.ts

echo
echo "== Panýlky rozjížděk =="
node --experimental-strip-types ./rozjizdky.test.ts

echo
echo "== Den regaty: jízdní řád =="
node --experimental-strip-types ./den-regaty.test.ts
node --experimental-strip-types ./lode-na-vode.test.ts

echo
echo "== Lodě na vodě jako tabule: okno, trať, piktogramy =="
node --experimental-strip-types ./lnv-tabule.test.ts

echo
echo "== Karta rozjížďky v okně regaty =="
node --experimental-strip-types ./karta.test.ts

echo
echo "== Karta trati =="
node --experimental-strip-types ./karta-trati.test.ts
node --experimental-strip-types ./cil-poradi.test.ts

# Konec závodního dne (Jedeme do přístavu). Hlídá, že „pro dnešek"
# o půlnoci zhasne i na tabuli, která běží od rána, a že pruh, tabule
# i appka mluví týmiž slovy.
echo
echo "== Konec závodního dne =="
node --experimental-strip-types ./konec-dne.test.ts

echo
echo "== Režie tabule =="
node --experimental-strip-types ./rezie.test.ts

echo
echo "== Postup po trati =="
node --experimental-strip-types ./postup.test.ts

echo
echo "== Události tabule =="
node --experimental-strip-types ./udalosti.test.ts


echo
echo "== Čtení souřadnic z adresy =="
node --experimental-strip-types ./souradnice.test.ts

echo
echo "== Hranice rozbalování zkratek =="
node --experimental-strip-types ./zkratky.test.ts

echo
echo "== Přesun lodi v zápisu =="
node --experimental-strip-types ./presun.test.ts

# Shoda v cíli v klepacím listu (K7, ZPJ A7). Dvě stejná čísla v něm dřív
# vzniknout nemohla — čísloval se index klepnutí.
echo
echo "== Shoda v cíli =="
node --experimental-strip-types ./shoda.test.ts

echo
echo "== Ukončení rozjížďky s kódy =="
node --experimental-strip-types ./ukonceni.test.ts

# Místní čas Orlíku proti okamžiku. Dvě pasti: server jede v UTC a posun
# se musí počítat k tomu dni, ne k dnešku.
echo
echo "== Čas Orlíku =="
node --experimental-strip-types ./cas-praha.test.ts

# Fronta mapových dlaždic. „Mapa se občas nevykreslí celá" (pozorování 11):
# počítadlo padalo do záporu a druhá vlna požadavků šla na zdroj celá naráz.
echo
echo "== Fronta mapových dlaždic =="
node --experimental-strip-types ./dlazdice.test.ts

# Který krok posouvá zápis dál. Rozhoduje, co na kartě rozjížďky dostane
# váhu — splést couvnutí s krokem vpřed je drahé oběma směry.
echo
echo "== Krok vpřed ve workflow =="
node --experimental-strip-types ./workflow.test.ts

# Čtení papírového zápisu, jak ho nasype člověk s modelem. Hlídá hlavně,
# že se nepřečtený řádek neztratí — jinak by tabulka vypadala úplná.
echo
echo "== Čtení papírového zápisu =="
node --experimental-strip-types ./papir.test.ts

# Kód k napojení appky, jak ho stránka Můj účet ukáže k opsání. Hlídá
# nezlomitelnou mezeru: s obyčejnou se kód na mobilu zlomí na dva řádky.
echo
echo "== Kód k opsání =="
node --experimental-strip-types ./kod-k-opsani.test.ts

# Kroky mezi stavy regaty. Dělení na „vpřed" a „zpět" rozhoduje, kde se
# úkon nabídne: vpřed na kartě v kalendáři, zbytek v oddílu „Stav regaty".
echo
echo "== Kroky regaty =="
node --experimental-strip-types ./kroky-regaty.test.ts

# Podobná loď, než vznikne druhá: server páruje jen přesné jméno.
echo
echo "== Podobné lodě =="
node --experimental-strip-types ./podobne-lode.test.ts

# Signál na tabuli od hodin serveru: stará odpověď z mikrocache nesmí
# údaj vrátit ani zastavit (revize 44de3b79).
echo
echo "== Hodiny serveru =="
node --experimental-strip-types ./hodiny-serveru.test.ts

# Procedura za jízdy jen v appce (Z1, 6. 12. 2026). Web nesmí sestavit
# adresu startu, procedury, velení ani zkrácení a úkony C a M jen čte.
echo
echo "== Za jízdy jen appka =="
node --experimental-strip-types ./za-jizdy.test.ts

# Karta „Všechno uznané" v Co teď rozhodčího (Z6, R47). Nesmí říct
# „hotovo", dokud nějaká regata ročníku uznaná není.
echo
echo "== Všechno uznané =="
node --experimental-strip-types ./vse-uznane.test.ts

# Čtení flotily ve správě (revize 7. 12. 2026): verdikt, verze lidsky,
# mrtvé zápisy mimo poplach.
echo
echo "== Flotila =="
node --experimental-strip-types ./flotila.test.ts

# Výběr trati obrazem (7. 12. 2026): výřez náhledu a jedna dlaždice za
# stejný předpis.
echo
echo "== Náhled trati =="
node --experimental-strip-types ./nahled-trati.test.ts

echo
echo "== Kam po přihlášení =="
node --experimental-strip-types ./kam-po-prihlaseni.test.ts
node --experimental-strip-types ./prihlaseni-heslem.test.ts
node --experimental-strip-types ./pristani-spravy.test.ts

echo
echo "== Rozjížďky předem ve vypsání =="
node --experimental-strip-types ./rozjizdky-predem.test.ts

# NA5 (14. 12. 2026): tab správy jen tomu, koho server pustí; pravda
# v data/prava-tabu.json, druhou stranu hlídá PravaTabuTests na API.
echo
echo "== Taby správy podle práv serveru =="
node --experimental-strip-types ./prava-tabu.test.ts

# DR9: badge kaskádou místo tabu Co teď — jeden výpočet pro tab, řádek
# regaty i Den regaty, jen úkony, které ten, kdo se dívá, smí.
echo
echo "== Na tahu jsi ty =="
node --experimental-strip-types ./na-tahu.test.ts
node --experimental-strip-types ./detail-lodi.test.ts

echo
echo "== Výzva jen tomu, kdo v poháru není =="
node --experimental-strip-types ./uz-v-poharu.test.ts

echo
echo "== Úkoly k zápisu výsledků v Co teď =="
node --experimental-strip-types ./regaty-k-zapisu.test.ts

echo
echo "== Podoba startu: fáze, odpočet, osa signálů =="
node --experimental-strip-types ./start.test.ts

echo
echo "== O co se jede: věty pod pásem rozjížděk =="
node --experimental-strip-types ./o-co-se-jede.test.ts

echo
echo "== Fronta e-mailů ve správě =="
node --experimental-strip-types ./posta.test.ts

echo
echo "== Kdo co udělal =="
node --experimental-strip-types ./zaznamy.test.ts

echo
echo "== Prezence u stolu: průvodce lodí =="
node --experimental-strip-types ./prezence.test.ts

# DR15 (14. 12. 2026): Den, Přihlášky a Lodě na vodě řeknou o telefonech
# totéž číslo.
echo
echo "== Telefony na lodích: tři pohledy, jedno číslo =="
node --experimental-strip-types ./telefony-lodi.test.ts

echo
echo "== Jednotná přihláška: pole formuláře =="
node --experimental-strip-types ./prihlaska-formular.test.ts

echo
echo "== Potvrzení po přepnutí stavu rozjížďky =="
node --experimental-strip-types ./potvrzeni-stavu.test.ts

# NA8 (14. 12. 2026): Moje lodě — skupiny, mřížka a kdo má položku v nabídce.
echo
echo "== Moje lodě: skupiny, osa a mřížka =="
node --experimental-strip-types ./moje-lode.test.ts

echo
echo "== Popisek tabulky pořadí a shoda bodů =="
node --experimental-strip-types ./hlavicka-poradi.test.ts

# NA11 (16. 12. 2026): který ročník se ukazuje, kdo ho smí přepnout a kdy
# nad ním stojí pruh. Podvržená cookie nepřihlášenému nesmí dát nic.
echo
echo "== Přepnutí ročníku: výchozí, práva a pruh =="
node --experimental-strip-types ./prepnuti-rocniku.test.ts

# NA12 (16. 12. 2026): dlaždice Novinky v pruhu regaty — kdo ji vidí, zúžení
# na regatu a návrat k ní po zápisu.
echo
echo "== Novinky regaty: role, zúžení a návrat =="
node --experimental-strip-types ./novinky-regaty.test.ts

# NA13 (16. 12. 2026): karta regaty v Kalendáři — stavy, osa, tlačítko a pás
# termínů.
echo
echo "== Karta regaty v Kalendáři =="
node --experimental-strip-types ./karta-regaty.test.ts

# NA14 (16. 12. 2026): karta článku — stavy, oddíly, přechody a datum vydání.
echo
echo "== Karta článku =="
node --experimental-strip-types ./karta-clanku.test.ts

# NA15 (16. 12. 2026): Oprávnění v kartách — místa, role a pás pořadatelů.
echo
echo "== Karty oprávnění =="
node --experimental-strip-types ./karty-opravneni.test.ts

echo
echo "== Vodočet: naplnění zásobního prostoru =="
node --experimental-strip-types ./vodocet.test.ts
