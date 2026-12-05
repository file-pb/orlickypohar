# Ergonomie ovládání — dodatek 1, kolo 1

Jednotky: **K** klepnutí, **P** pole, **H** hledání, **N** návrat; u UC7 i **s**
(sekundy u stolu na jednoho kapitána). Sekundy jsou můj odhad, ne měření:
klepnutí ~1 s, hledání v seznamu 8–15 s, pole podle diktátu 6–10 s. Šířka 390 pt.

## UC7 — fofr u stolu

**Dnes** (`sprava/[serie]/prihlasky/[zavod]/page.tsx`, pořadatel na telefonu):

| Kdo přijde | Co pořadatel dělá | Odhad |
|---|---|---|
| přihlášená předem | najde řádek v tabulce bez vyhledávání → *Potvrdit prezenci* → podrobnosti → *zaplaceno* → *Uložit* (`:787`, `:853–862`) | ~25 s, 4 K + H |
| schválená, nepřihlášená | `<select>` celého ročníku (`:351`) → souhlas za kapitána (`:381`) → *Přihlásit* → prezence → startovné | ~35 s, 7 K + H |
| nová loď | *Nová loď…* (`:393`) → 6 polí podle diktátu (`:399–433`) → souhlas → *Založit* → případně „Ano, {loď}“ (`:205`) → startovné | **80–100 s**, ~8 K + 6 P |

Nová loď odchází bez účtu a appky; souhlas (`:381`) pořadatel čte nahlas, nebo přeskočí.

**Plán *Nová loď u stolu*** (`VSTUP-LODI.md`): pořadatel píše loď i kapitána
(~60 s), následuje QR a heslo (~40 s), stažení appky (1–3 min na datech) a čekání
na polohu (5–60 s). Dohromady **3–6 min u stolu**, při deseti nováčcích 30–60 min.
Kromě pohledu na člověka a loď se dá všechno udělat jinde.

**Cíl — tři pruhy, u stolu bez psaní:**
1. **Ve frontě, na vlastním telefonu.** U vchodu a na stole QR *Jedeš dnes?
   Přihlas loď* → `/prihlaska?zavod={dnešní}`. Nováček vyplní UC1 sám
   (heslo i souhlas, Rámec 3): **1 K + 7 P, ~2 min, ale ve frontě**. Vznikne
   přihláška do poháru i na tuhle regatu. Schválený kapitán přihlásí loď sám
   (UC4). Na konci *Stáhni si appku teď, ve frontě* a jméno lodi velkým písmem
   k ukázání u stolu.
2. **U stolu jen to, co bez pořadatele nejde.** Nahoře seznam **„Přišli dnes“**,
   nejnovější první, takže kdo právě odeslal, je první řádek. Nad ním hledání
   podle jména a plachty (GET, funguje bez JS).
   - **Nová loď:** pohled na člověka a loď. V řádku kategorie předvybraná
     z návrhu, *zaplaceno* a jedno plné **Schválit, zapsat a potvrdit prezenci**.
     **2–3 K, 0 P, ~15–20 s.**
   - **Předem přihlášená nebo schválená:** *zaplaceno* + **Potvrdit prezenci**
     v jednom formuláři, **1–2 K, ~6–8 s**. Jinak kapitán ukáže QR z *Moje
     lodě*, pořadatel ho načte systémovým foťákem a otevře se řádek lodi.
3. **Mimo stůl:** appka, spárování, první poloha — kapitán ji vidí na kartě lodi
   („poloha přišla před 5 s“), pořadatel jen ikonku v řádku; u stolu se nečeká.

**Záloha bez chytrého telefonu:** pořadatel zapíše název, kategorii a jméno
(3 P, ~40 s); účet a appka později z *Moje lodě* (*nedokončeno* z plánu).

| Pruh | Dnes | Plán | Cíl |
|---|---|---|---|
| přihlášená předem | ~25 s, 4 K + H | — | ~6–8 s, 1–2 K |
| schválená, nepřihlášená | ~35 s, 7 K + H | — | ve frontě sama → ~8 s; záloha ~12 s |
| nová loď | 80–100 s, 8 K + 6 P | 3–6 min | **~15–20 s, 2–3 K, 0 P** |

## Co je dobře
- **Souhlas za kapitána se nevynucuje ani nedosazuje** (`:372–379`); **nabídka
  podobné lodi na stole** („Ano, {loď}“, `:205`) brání druhé FAR STAR i ve spěchu.
- **QR k lodi míří na web a odtud do appky** (`web/app/klic/page.tsx:49`): posádka
  se připojí sama, bez stolu. **Appka otevře rovnou jedinou dlaždici**
  (`rozcestnik.ts:154–157`): kapitán může být u své lodi za 0 K.

## Co je špatně
**1. UC7 — plán posílá na stůl i to, co jde udělat ve frontě** (tabulka výš).
Každá minuta se násobí frontou. **Návrh:** tři pruhy; průvodce jen jako záloha.

**2. UC7 — loď se u stolu hledá v `<select>` a v tabulce bez vyhledávání**
(`:351`, `:640–740`), na 390 pt přes celý ročník.
8–15 s na kapitána i u předem přihlášené lodi. **Návrh:** „Přišli dnes“ nahoře,
hledání (GET), prezence a startovné v jednom formuláři.

**3. A1 — nepřihlášeného appka nikam nepozve a dlaždice by narazila na pravidlo
jediné možnosti.**
- **Nález:** bez rolí není nad podlahou nic a appka skočí na *Sledování*
  (`rozcestnik.ts:156`, `index.tsx:74`). *Přihlásit* vede na *Mám kód*:
  „Kód si vystav na webu“ (`mam-kod.tsx:189`). Kdo účet nemá, je ve slepé uličce (✗).
- **Proč to vadí:** dlaždice „Jezdím pohár“ by se počítala nad podlahu a appka
  by každého fanouška po spuštění poslala do registrace.
- **Návrh:** pozvánka nahoře na *Sledování* (1 K) a na *Mám kód* („Ještě nemáš
  účet? Přihlásit loď do poháru 2027“), ne jako dlaždice v `kamRovnou`.

**4. A1/UC7 — spárovat appku na tomtéž telefonu stojí ~6 K + 8 znaků.**
- **Nález:** web ukáže kód k opsání (`napojeni/page.tsx:29–33`, `DELKA = 8`,
  `klic-uctu.ts:108`). *Mám kód* kód z adresy neumí převzít, přestože klíč
  lodi to umí (`klic.tsx`, `orlickypohar://klic?kod=`).
- **Proč to vadí:** jediný telefon; opisování 8 znaků je nejdelší krok zprovoznění.
- **Návrh:** na konci registrace a na *Můj účet* plné **Otevřít v appce**
  (`orlickypohar://napojit?kod=…`). *Mám kód* kód z adresy uplatní sám: **1 K**.

**5. A2 — kapitán bez role skončí na *Sledování* s textem „Zatím nic“**
(`ucet.tsx:108–113`).
**Návrh:** dlaždice **Moje loď** se stavem a *Co teď* (závěr, bod 1); jediná nad
podlahou, takže se appka otevře rovnou na ní (0 K). V den regaty z ní *Co teď*
udělá *Jedu závod*. Druhá dlaždice by vrátila rozcestník a +1 K každé ráno.

**6. „Otevřít na webu“ z appky — přijde člověk na web přihlášený?** Appka má
klíč, ne webové sezení. Kdyby web chtěl heslo, každý takový přechod by stál
+3 K + 2 P.
**Návrh:** na web jen vzácné věci (vrácení, správa lodi); **Přidat do posádky**
(QR) patří do appky, protože se dělá v klubovně a na molu.

## Průchody v appce (cíl)
- **A1 nováček:** *Sledování* → *Přihlásit loď do poháru 2027* (1 K) → web
  v appce, UC1 (1 K + 7 P) → *Otevřít v appce* (1 K) → karta lodi „čeká na
  rozhodčího“, přihlášený. **3 K + 7 P, 0 H.** Dnes neprůchozí.
- **A2 čeká / schválený:** otevřít appku → *Moje loď* (**0 K**): štítek, od kdy,
  kdo rozhoduje a jeho `tel:`. Dnes „Zatím nic“.
- **A3 přihláška na regatu:** *Moje loď* (0 K) → *Přihlásit na {regata}* (1) →
  kormidelník předvyplněný, posádka sbalená, souhlas (2) → *Přihlásit* (3).
  **3 K**, na webu 5 K. Celý řádek souhlasu je dotyková plocha ≥ 44 pt.

## Co bych potřeboval vědět
- **Filip / 5-jachting:** jaký je v klubovně signál a Wi-Fi? Na tom stojí
  samoobsluha i stažení appky ve frontě.
- **Filip:** smí pořadatel regaty schválit a zapsat loď ze samoobsluhy jedním
  klepnutím, i u S5? Závěr (bod 5) dává S5 jen rozhodčímu. Pak u stolu bez
  rozhodčího vznikne fronta.
- **3-ux / 9-rizika:** přejít z appky na web přihlášený? `orlickypohar://napojit` a únik kódu?
- **2-design:** QR plakát čitelný ze 2 m ve frontě — jaká velikost?

## Čeho se nedotýkám
Průvodce a obrazovka pořadatele (budoucí role, tady jen cena pro kapitána) ·
vzhled a texty (2-design, 4-jazyk) · bezpečnost QR ve veřejném prostoru
(9-rizika) · startovné jako peníze (tady jen zaškrtávátko v témže formuláři).
