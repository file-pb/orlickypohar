# názvosloví a čeština — dodatek 1, kolo 1

Zdroj: texty appky (`app/src`), webu (`muj-ucet`, `appka`, přihláška) a *Cesta B*.
Slovník z `../ZAVER.md` bod 6 platí. Čtení ~3 slova/s (odhad, neměřeno).

## Co je dobře
1. **Dlaždice appky mluví první osobou o úkolu:** *Velím regatě*, *Stavím trať*,
   *Jedu závod* (`rozcestnik.ts:72,95,116`). Přesně vzor „podle úkolů, ne
   entit" — stačí ho rozšířit na kapitána (A1, A2).
2. **Slovníkový test už hlídá i appku** (`web/testy/slovnik.test.ts:109`,
   `app/src` v `KDE`). Rozšíření ze závěru bodu 6 tak pokryje web i appku jedním
   místem.
3. **Chyby kódu říkají co dál** (`mam-kod.tsx:93,140`) a web i appka shodně
   „appka", „Můj účet" (`muj-ucet/page.tsx:45`, `mam-kod.tsx:275`).

## Co je špatně

### 1. Spojení appky s účtem má pět sloves (A1, UC7) — nejvíc bolí
- **Nález** — web: „Vystavit kód **pro appku**", „**Napojené** telefony"
  (`muj-ucet/page.tsx:87,91`); appka: „**Přihlásit se** kódem z webu"
  (`ucet.tsx:92`), „**Napojit** na jiný účet" (`mam-kod.tsx:211`); plán: „telefon
  **spárován**", „**Otevřít v aplikaci**" (`VSTUP-LODI.md`, *Nová loď u stolu*
  kroky 4–5); dodatek: „**Spárovat** appku". K tomu posádka „**připojit** k lodi"
  a telefon bez účtu „**Klíč** k lodi" (`klic.tsx:102`, slovo z modelu, závěr
  bod 1 ho z obrazovky vyřadil).
- **Proč to vadí** — u stolu pořadatel řekne „spáruj si appku", kapitán hledá
  „spárovat" a najde „Přihlásit se kódem"; v klubovně se každé „kde to je?"
  násobí frontou. Připojit / napojit / spárovat zní jako tři různé úkony.
- **Návrh** — appka se **přihlašuje** (člověk to sloveso zná): web *Přihlásit
  appku* (kód/QR), appka *Přihlásit se* + pod tím „kódem z webu, heslo se sem
  nepíše", seznam „**Přihlášené telefony**". *Připojit* jen posádka k lodi.
  Telefon bez účtu „**telefon na palubě**" (už je to nadpis webu), ne „klíč".
  „Appka", nikdy „aplikace" (plán píše *Otevřít v aplikaci* → *Otevřít v appce*).
  Doplnit do tabulky slovníku.

### 2. UC7: dvě různá QR v jedné klubovně (UC7)
- **Nález** — QR u pořadatele pro heslo (plán, krok 3), QR na zdi (dodatek), appka skenuje
  QR „v Mém účtu" (`mam-kod.tsx:275`) — vlastní obrazovku ale naskenovat nejde.
- **Proč to vadí** — „naskenuj QR" bez předmětu pošle k cizímu kódu.
- **Návrh** — QR je jen na zdi/stole a říká, kam vede. V průchodu na vlastním
  telefonu se nikdy nepíše „naskenuj"; místo toho tlačítko *Otevřít v appce*
  (`orlickypohar://`, rámec 4).

### 3. UC7: co kapitán čte, má číst ve frontě, ne u stolu (UC7)
- **Nález** — souhlas má ~120 slov (`prihlaska/page.tsx:206–233`) ≈ 40 s čtení;
  heslo s pravidly (`registrace/page.tsx:286`) a poznávací znak také. Plán
  dělá vše u stolu (*Nová loď u stolu*, kroky 1–3).
- **Proč to vadí** — 40 s × 10 lidí ve frontě ≈ 7 min; text se zkrátit nesmí (`Souhlas.ZneniV3`).
- **Návrh** — souhlas, heslo i loď v samoobsluze. Cedule na zdi, čitelná z 2 m,
  jedna věta: „**Jedeš dnes poprvé? Naskenuj a vyplň loď, než přijdeš na řadu.**"
  Pod ní menším: „Loď už v poháru jezdí? Jdi rovnou ke stolu."

### 4. UC7: obrazovka „Ukaž u stolu" a jedno slovo pro úkon u stolu (UC7)
- **Nález** — u stolu se potkají *schválit*, *zapsat*, *potvrdit prezenci* (`web/lib/prihlasky.ts:34–42`);
  u nové lodi najednou (rámec 3), u předem přihlášené dvě, u schválené jedno.
- **Proč to vadí** — „Schválit, zapsat a potvrdit prezenci" se nepřečte za vteřinu.
- **Návrh** — u stolu **jedno tlačítko *Potvrdit prezenci* pro všechny lodě**;
  nad ním řádek, co to navíc udělá: „nová loď — schválíš ji do poháru 2027
  v kategorii [Race ▾]" / „přihlášená předem — zapíšeš ji". Kapitánův telefon
  na konci samoobsluhy ukáže **Ukaž u stolu**: velké jméno lodi, plachta nebo
  znak, navržená kategorie, štítek *nová loď*. Nic k diktování, pořadatel čte
  za 1 s. Po potvrzení kapitánovi: „**Jsi ve startovní listině {regata}.** Zbývá
  appka — stáhni ji mimo frontu."

### 5. Appka na iPhone: text nesmí slibovat, co nejde (UC7, A1)
- **Nález** — „Pro iPhone zatím ne" (`appka/page.tsx:147`), plán i makety končí „Stáhnout appku" všem.
- **Proč to vadí** — majitel iPhonu se zeptá až u stolu, nejdražší místo na vysvětlování.
- **Návrh** — samoobsluha podle telefonu: Android *Stáhnout appku*; iPhone
  „Appka pro iPhone zatím není. Na regatu tě to nepustí dolů — co pošle polohu,
  domluvíš u stolu." Co je pravda pro iPhone, musí říct 3-ux/5-jachting; já
  hájím jen, aby věta neslibovala.

### 6. A1: nepřihlášený v appce nevidí pozvánku a čte správcovské věty (A1)
- **Nález** — „Přihlášení je potřeba jen k zadávání…" (`ucet.tsx:75`); jediná dlaždice
  *Sledování* s „pořadí **seriálu**" (`rozcestnik.ts:125`).
- **Proč to vadí** — „zadávání" je slovo zapisovatele; „seriál" třetí jméno vedle pohár/série.
- **Návrh** — dlaždice v první osobě: **Chci jet pohár** / „přihlásit loď do
  poháru 2027" → web `/prihlaska`. Účet: „Přihlas se, uvidíš svou loď a na
  regatu ji přihlásíš odsud." „Seriál" brát z konstanty slovníku.

### 7. A2: kapitán čte „Zatím nic" (A2, ověřeno i v hlavním běhu)
- **Nález** — `ucet.tsx:107–113` „Zatím nic… vidíš totéž co nepřihlášený"; *Jedu závod* jen v den regaty (`rozcestnik.ts:113`).
- **Návrh** — dlaždice **Moje loď** s kontextem = štítek stavu („čeká na
  rozhodčího · nic nemusíš", „v poháru 2027 · {regata} 12. 6."). Slova štítku
  přesně jako na webu (závěr bod 1). „Co smíš" nechat jen pro role správy.

### 8. A3: souhlas v appce musí být tentýž text a nikdo to nehlídá (A3)
- **Nález** — `tools/kontrola-souhlasu.py` hlídá znění jen ve webovém souboru (`prihlaska/page.tsx:196–199`).
- **Proč to vadí** — záznam verze (`Ucast.SouhlasV`) by lhal podle toho, kde kapitán klepl.
- **Návrh** — appka bere znění ze serveru podle verze, nebo kontrola hlídá
  i `app/src`. Texty kolem jako na webu: *Přihlásit {loď} na {regata}*;
  po odeslání „Odesláno. Pořadatel tě zapíše do startovní listiny."; na kartě
  „čeká na zapsání".

### 9. Drobnosti v appce
„Nedaří se spojit s API." (`ucet.tsx:48`) → „Nedaří se spojit se serverem poháru." ·
platnost kódu „pár minut" (`mam-kod.tsx:93`) vs. posádka „čtvrt hodiny" → jedno číslo.

## Průchody podle čtyř měřítek (slova, ne rozvržení)
- **UC7 nová loď:** cedule → telefon *Přihláška do poháru 2027* (loď, o tobě, heslo,
  souhlas) → **Ukaž u stolu** → pořadatel čte 1 s, kategorie, *Potvrdit prezenci*
  (1–2 K) → „Jsi ve startovní listině" → mimo frontu appka → *Otevřít v appce*.
- **UC7 schválená / předem:** jméno lodi → *Potvrdit prezenci* (1 K), nic se nečte.
- **A1:** *Chci jet pohár* → web `/prihlaska` → „Hotovo, loď čeká na rozhodčího" →
  *Otevřít v appce* → přihlášená appka s dlaždicí *Moje loď*.
- **A2:** *Moje loď · čeká na rozhodčího od 5. 12.* → stav a kontakt; vráceno → *Otevřít na webu*.
- **A3:** *Moje loď* → *Přihlásit {loď} na {regata}* → souhlas → „Pořadatel tě zapíše." (3 K).

## Co bych potřeboval vědět
- **3-ux / 1-ergonomie:** platí jedno tlačítko *Potvrdit prezenci* u stolu i pro
  novou loď, nebo potřebujete schválení zvlášť (kvůli startovnému)?
- **5-jachting:** říká se na Orlíku „prezence" i tomu, co dělá nováček u stolu
  poprvé? A je „Chci jet pohár" přirozené jako jméno dlaždice?
- **3-ux:** co je pravda pro kapitána s iPhonem (bod 5)? **Filip:** platnost kódu pro appku.
- **9-rizika:** smí „Ukaž u stolu" ukázat jméno kapitána čitelné pro frontu?

## Čeho se nedotýkám
Rozvržení cedule, obrazovek a pořadí kroků (1-ergonomie, 2-design, 3-ux); co
smí pořadatel u stolu bez rozhodčího (role rozhodčí/pořadatel); bezpečnost QR
a hesla na cizím telefonu (9-rizika); právní znění souhlasu (pevné).
