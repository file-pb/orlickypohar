#!/usr/bin/env bash
# Testy záznamu trasy. Co prokazují a co ne, stojí v testy/README.md.
#
# `--experimental-sqlite` je tu kvůli Node 22 v CI, kde `node:sqlite` ještě
# flag potřebuje; na Node 24 je neškodné.
set -euo pipefail
cd "$(dirname "$0")"

export NODE_NO_WARNINGS=1
NODE=(node --experimental-sqlite --import ./register.mjs)

echo "== Logika záznamu =="
TEST_DB=":memory:" "${NODE[@]}" ./zaznam.test.ts

echo
echo "== Klíč k lodi =="
TEST_DB=":memory:" "${NODE[@]}" ./klic.test.ts

echo
echo "== Odesílání na server =="
TEST_DB=":memory:" "${NODE[@]}" ./nahravani.test.ts

echo
echo "== Důvod odmítnutí trasy =="
TEST_DB=":memory:" "${NODE[@]}" ./duvod.test.ts

echo
echo "== Telefony lodi po skupinách =="
"${NODE[@]}" ./skupiny-telefonu.test.ts

echo
echo "== Hlásím se a přepnutí v T-20 =="
TEST_DB=":memory:" "${NODE[@]}" ./hlasim-se.test.ts

echo
echo "== Písmo na barevné výplni =="
"${NODE[@]}" ./kontrast.test.ts

echo
echo "== Výklad plavebního značení =="
"${NODE[@]}" ./znak-vyhlaska.test.ts

echo
echo "== Proužek spojení =="
"${NODE[@]}" ./prouzek.test.ts

echo
echo "== Ukázkový režim =="
"${NODE[@]}" ./ukazka.test.ts


echo
echo "== Kdo zapíná aplikaci =="
"${NODE[@]}" ./role.test.ts

echo
echo "== Nabídka pod kebabem =="
"${NODE[@]}" ./nabidka.test.ts

# Co appka nabídne tomu, kdo ji zapnul — a komu rozcestník neukáže vůbec.
echo
echo "== Rozcestník =="
"${NODE[@]}" ./rozcestnik.test.ts

# Který ročník a která regata z něj se ukážou tomu, kdo přišel koukat.
echo
echo "== Sledování =="
"${NODE[@]}" ./sledovani.test.ts

# Upozornění po spárování s lodí: jednou se zeptat, odmítnutí v Účtu (ZA5).
echo
echo "== Nabídka upozornění =="
"${NODE[@]}" ./nabidka-upozorneni.test.ts

# Regata v kalendáři telefonu: ikonka a tvar celodenní události (ZA7).
echo
echo "== Kalendář v mobilu =="
"${NODE[@]}" ./kalendar-mobilu.test.ts

# Kód z QR i opsaný z ruky — napojení telefonu na účet.
echo
echo "== Klíč k účtu =="
"${NODE[@]}" ./klic-uctu.test.ts

# Jedna čtečka: pozvánka ke klíči, napojení účtu, kód do posádky.
echo
echo "== Čtečka QR =="
"${NODE[@]}" ./ctecka.test.ts

echo
echo "== Rozpoznání kódu za Přihlásit =="
"${NODE[@]}" ./rozpoznani-kodu.test.ts

echo
echo "== Kód do posádky v appce =="
TEST_DB=":memory:" "${NODE[@]}" ./posadka.test.ts

# Kdy se appka sama restartuje do nové verze, co si pamatuje a co hlásí
# serveru. `TZ` kvůli času poslední kontroly, který se skládá z místních složek.
echo
echo "== Samoaktualizace =="
TZ="Europe/Prague" "${NODE[@]}" ./samoaktualizace.test.ts

# Napojený telefon je přihlášený a změnu se dozví kebab i rozcestník.
echo
echo "== Přihlášení kódem =="
"${NODE[@]}" ./prihlaseni-kodem.test.ts

# Výpadek serveru při nasazení (11. 12. 2026): pravda místo „Moment…"
# a prázdna, klíč přežije každou neodpověď.
echo
echo "== Server neodpovídá =="
"${NODE[@]}" ./neodpovida.test.ts

echo
echo "== Odběry upozornění =="
"${NODE[@]}" ./odbery.test.ts

echo
echo "== Hlášení a troubení =="
"${NODE[@]}" ./hlaseni.test.ts

echo
echo "== Zvuky klaksonu =="
"${NODE[@]}" ./zvuky.test.ts

# `TZ` je tu schválně i u startu: odpočet říká pražský čas, ne telefonův,
# a v UTC by test prošel i s implementací, která zónu ignoruje.
echo
echo "== Startovní procedura =="
TZ="Europe/Prague" "${NODE[@]}" ./start.test.ts

echo
echo "== Cíl =="
"${NODE[@]}" ./cil.test.ts

echo
echo "== Cíl: které lodě jsou nahoře =="
"${NODE[@]}" ./cil-poradi.test.ts

echo
echo "== Fronta úkonů startu =="
TEST_DB=":memory:" "${NODE[@]}" ./fronta-startu.test.ts

echo
echo "== Volba zvuku na startu =="
"${NODE[@]}" ./zvuk.test.ts

# `TZ` je tu schválně: čas aktualizace se skládá z místních složek a
# v UTC by test prošel i s chybnou implementací.
echo
echo "== Verze appky =="
TZ="Europe/Prague" "${NODE[@]}" ./verze.test.ts

# Zapsaná část musí přežít konec procesu — přejímací podmínka č. 2. Proto
# dva samostatné procesy nad jedním souborem, ne jeden se dvěma spojeními.
echo
echo "== Přežití konce procesu =="
# Vlastní adresář, ne `mktemp` se šablonou: SQLite si k souboru přidá
# `-wal` a `-shm`, a `mktemp -t` chce na GNU šablonu s XXXXXX, na BSD ne.
SLOZKA="$(mktemp -d)"
DB="$SLOZKA/trasa.db"
trap 'rm -rf "$SLOZKA"' EXIT

TEST_DB="$DB" "${NODE[@]}" ./preziti/faze1.ts >/dev/null
VYSLEDEK="$(TEST_DB="$DB" "${NODE[@]}" ./preziti/faze2.ts)"
echo "  $VYSLEDEK"

python3 - "$VYSLEDEK" <<'PY'
import json, sys
v = json.loads(sys.argv[1])
chyby = []
if v.get('stav') != 'bezi':
    chyby.append(f"záznam měl po restartu pořád běžet, je {v.get('stav')!r}")
if v.get('pocet') != 120:
    chyby.append(f"zapsaných bodů mělo přežít 120, přežilo {v.get('pocet')}")
if v.get('lod') != 'LUNA':
    chyby.append(f"jméno lodi se nedochovalo: {v.get('lod')!r}")
if chyby:
    print('  CHYBA ' + '; '.join(chyby))
    sys.exit(1)
print('  ok   zapsaná část i stav „běží" přežily konec procesu')
PY

# Play ho vyžaduje před systémovým dotazem na polohu, takže chybějící část
# textu není kosmetika, ale odmítnutí appky.
echo
echo "== Sdělení o poloze =="
"${NODE[@]}" ./sdeleni.test.ts

# Pořadí, ne text: dokud posádka sdělení nepřečte, nesmí přijít systémový
# dotaz. Potřebuje databázi, protože `uloha.ts` si veze celý záznam.
echo
echo "== Sdělení jde před dotazem na polohu =="
TEST_DB=":memory:" "${NODE[@]}" ./opravneni.test.ts

echo
echo "== Přeskok v ukázce =="
"${NODE[@]}" ./preskok.test.ts

# Kdy se poloha smí vzít jako pípnutí. Stáří fixu je to podstatné:
# uložená poloha vypadá na obrazovce stejně jako čerstvá a položila by
# druhou značku tam, kde stála první.
echo
echo "== Poloha při stavbě trati =="
"${NODE[@]}" ./poloha.test.ts

# Mapka pro výběr bodu bez GPS. Dlaždice i pixely musí vycházet stejně jako
# na webu, jinak by bod vzatý z mapy ležel jinde, než kam míří zaměřovač.
echo
echo "== Jedeme do přístavu =="
"${NODE[@]}" ./konec-dne.test.ts

echo
echo "== Fronta konce dne =="
TEST_DB=":memory:" "${NODE[@]}" ./konec-dne-fronta.test.ts

echo
echo "== Vzít zpět a odčinění z pruhu =="
TEST_DB=":memory:" "${NODE[@]}" ./na-vode-fronta.test.ts

echo
echo "== Mapka pro výběr bodu =="
"${NODE[@]}" ./mapa.test.ts

# Fronta prvků drží pořadí stavby a po odmítnutí se nepokračuje dál —
# pořadí na trati určuje server podle pořadí, v jakém prvky dorazí.
echo
echo "== Fronta prvků trati =="
TEST_DB=":memory:" "${NODE[@]}" ./fronta.test.ts

# TR4: stavba posílá frontu i sama — v popředí a každých 10 s, dokud čeká.
echo
echo "== Kdy stavba sama posílá frontu =="
"${NODE[@]}" ./hlidani-stavby.test.ts

# TR6: fotka značky jde frontou úkonů; bez signálu čeká i se souborem.
echo
echo "== Fotka značky ze stavby =="
TEST_DB=":memory:" "${NODE[@]}" ./fotka-znacky.test.ts

echo
echo "== Úkony stavitele proti odpovědi 204 =="
TEST_DB=":memory:" "${NODE[@]}" ./prazdna-odpoved.test.ts

echo
echo "== Přerovnání v seznamu trati =="
"${NODE[@]}" ./poradi.test.ts
"${NODE[@]}" ./prijeti-trati.test.ts

echo
echo "== Mapka trati =="
"${NODE[@]}" ./mapka-trati.test.ts

# Předpisy průvodce proti pravidlům serveru. Odskok se kvůli rozchodu
# nedal postavit a chyba se poznala až pátým klepnutím na vodě.
echo
echo "== Předpisy průvodce stavbou =="
"${NODE[@]}" ./predpisy.test.ts

# Pravý sloupec řádky trati. Jediná věc na té obrazovce, která se dá
# rozhodnout bez telefonu — a ta, na které stojí „odesláno je mlčení".
echo
echo "== Stav v řádce trati =="
"${NODE[@]}" ./radka-trati.test.ts

# Které akce detail prvku vůbec nabídne. Chybějící akce chybí, nešedne:
# zešedivělé tlačítko slibuje úkon, který bez serverových čísel neexistuje.
echo
echo "== Akce v detailu prvku =="
"${NODE[@]}" ./detail-prvku.test.ts

# Vyměnit za…: druh se mění, místo v trati zůstává (11. 12. 2026).
echo
echo "== Výměna druhu prvku =="
"${NODE[@]}" ./vymena.test.ts

# Dvě fáze u zahození prvku z fronty: prodleva proti dvojklepu
# z houpnutí lodi a potvrzení, které nečeká donekonečna.
echo
echo "== Potvrzení zahození =="
"${NODE[@]}" ./potvrzeni.test.ts

# Obecná fronta úkonů. Jádro je v tom, že se stojí po druzích: odmítnutý
# prvek trati zastaví i ty za ním, ale sebrání bóje nemá co blokovat.
echo
echo "== Outbox =="
TEST_DB=":memory:" "${NODE[@]}" ./outbox.test.ts

echo
echo "== Houpání na vodě =="
"${NODE[@]}" ./houpani.test.ts

# Předběžné, nebo uznané: pořadí je venku hned po dojezdu (Z2) a pruh
# mluví týmiž slovy jako web. Věta rozhodčího jen u neuznaných (Z4).
echo
echo "== Pruh uznání =="
"${NODE[@]}" ./uznani-pruh.test.ts

# Přílohy k protestu (12. 12. 2026): limity před odesláním a mikrofon,
# který dnešní balíček nemá.
echo
echo "== Přílohy k protestu =="
"${NODE[@]}" ./prilohy.test.ts

# Dlaždice lodi na úvodu (ZA7-12 až 14): která regata, co se od kapitána
# čeká a že nezdrží závodníka v den regaty.
echo
echo "== Dlaždice lodi =="
"${NODE[@]}" ./dlazdice-lodi.test.ts

# Nativní formulář přihlášky (ZA2-3, ZA2-5): posílá totéž co web.
echo
echo "== Formulář přihlášky =="
"${NODE[@]}" ./prihlaska-pole.test.ts

# Komponenta vyrobená uvnitř jiné ztrácí klepnutí (15. 12. 2026).
echo
echo "== Komponenty mimo vykreslení =="
"${NODE[@]}" ./komponenty.test.ts

# Velení podle pořadí telefonů (ST3): kdo velí bez signálu a kdy smí
# zástupce převzít. Stejná pravidla má server (`PoradiVeleniTests`).
echo
echo "== Velení =="
"${NODE[@]}" ./veleni.test.ts
