# Rozhodčí Orlického poháru — scénáře (5. 12. 2026)

Pohled: *„Jsem rozhodčí ročníku. Mám na starosti, aby se jelo podle pravidel,
aby v poháru byly jen lodě, které tam patří, a aby výsledky platily.“*

Sepsal moderátor z mapy dnešního kódu (role, úkony, obrazovky). Tušené díry
jsou označené ⚠️ — **ověř je v kódu, nepřebírej je.** Cesty jsou relativní
ke kořeni repa; web `/sprava/[serie]`, API `/sprava/serie/{serie}`.

## Kdo to je a kde pracuje

- **Jeden až dva lidé na ročník** (hlavní rozhodčí Miloš, viz
  `docs/OTAZKY-MILOS.md`). Role platí **na celý ročník**, ne na regatu
  (`Sprava/Udeleni.cs:31`); uděluje ji správce. Rozhodčí sám uděluje
  pořadatele a editora na regatu (`/sprava/[serie]/opravneni`).
- **Má vyšší moc než pořadatel** (`Prava.cs:78-89`, `PrihlaskyEndpoints.cs:150`):
  co rozhodl, pořadatel nepřepíše; kdo je obojí, jedná jako rozhodčí.
- **Čtyři prostředí, čtyři tlaky:**

| Kdy | Kde | Tlak |
|---|---|---|
| zima, jaro | doma u počítače nebo na mobilu na gauči | žádný spěch, ale dávka práce (fronta lodí) a dotazy kapitánů po telefonu |
| ráno v den regaty | klubovna, stůl, fronta kapitánů | **fofr** (připomínka 7 kapitána): čas u stolu na jednoho kapitána |
| na vodě | člun, jedna ruka, slunce na displeji, mokro, slabý signál | startovní procedura nečeká; odpočet nesmí čekat na server (`docs/OPONENTURA-ROZHODCI.md:525`) |
| večer po regatě | klubovna nebo doma, unavený | protesty, oprava zápisu, uznání; kapitáni čekají na výsledky v telefonu |

- **Protějšky:** kapitán (čeká na schválení lodi, předání, zapsání na
  regatu, výsledky; volá „proč“), pořadatel (vypisuje, zapisuje, přihlašuje
  hosty, staví trať; čeká na přijetí trati a na uznání), pomocník v cíli
  (zapisuje dojezdy, čeká na zaškrtnutí), správce (zveřejní regatu a ročník,
  archivní zámek), fanoušek (vidí výsledky venku).

## Navigace dnes

`/sprava` → ročník (při jediném rovnou) → záložka **Co teď** s kartami úkolů
(`[serie]/page.tsx`): *Vyřídit přihlášky — X*, *Uznat výsledky — X*, *Pustit
ven — X*, *Schválit lodě do poháru*, *Odpovědět na otázky k aplikaci*; jinak
*Nejbližší regata*. Záložky: Co teď · Regaty · Kalendář · Zápis výsledků ·
Přihlášky ročníku · Oprávnění. Regata má pruh: Rozjížďky · Přihlášky ·
Vypsání · Směrnice · Trať · Živé polohy (`lib/co-smim.ts:196-570`).
Appka: vstup *Velím regatě* se třemi vstupy start / cíl / trať
(`app/src/lib/role.ts`, `docs/ROZCESTNIK.md`). Kalendář, přihlášky ani
uznání v appce nejsou.

---

## Před sezónou

### R1 — Postavit kalendář ročníku
Rozhodčí založí regaty, termíny a pořadatele.
Dnes: Kalendář (`kalendar/page.tsx`) — *založit*, *upravit*, stav plánováno ↔
termín platí ↔ zrušeno; **vypsat smí jen pořadatel**
(`KalendarEndpoints.cs:222`); zveřejnit regatu i ročník jen správce.
Pořadatele přiřadí v Oprávnění. Přepínače regaty *Pořadatel zapisuje
výsledky* a *Pořadatel uznává* (`kalendar/page.tsx:396,416`).
⚠️ Tři role na jedno „regata je venku“ (rozhodčí termín, pořadatel vypsání,
správce zveřejnění) — ví rozhodčí, na koho čeká?
⚠️ Přepínače jsou schované v kalendáři; pozná rozhodčí v den regaty, kdo
smí co?

### R2 — Fronta lodí do poháru
Zima: přišlo 12 přihlášek do poháru 2027 (nové lodě, obnovy loňských,
jedna žádost o předání). Rozhodčí je chce vyřídit za večer.
Dnes: *Přihlášky ročníku* (`prihlasky/page.tsx`): *Schválit* s výběrem
kategorie („navrhl kapitán“), *Vrátit k doplnění* / *Odmítnout* s důvodem
a druhým klepnutím, *Deaktivovat*, *Vyndat z poháru*. U lodi účet
a jestli má ověřený e-mail. Obnovená loď čeká stejně jako nová
(`ObnovaPrihlasky.cs`).
⚠️ Je obnova loňské lodi (stejný kapitán, stejná loď) odlišená od nové?
Dá se schválit víc najednou, nebo 12× totéž?
⚠️ Fotka a poznávací znak (připomínka 5 kapitána: rozhodčí doplní, změní,
odstraní) dnes v přihlášce ročníku nejsou; znak na regatě smí jen pořadatel
(`VysledkyEndpoints.cs:574`).
⚠️ Kapitán po vrácení dnes důvod nevidí (závěr kapitána, bod 3) — rozhodčí
to neví a čeká.

### R3 — Předání lodi novému majiteli
Kupec ojeté lodi požádal o převzetí. Rozhodčí má dosavadního majitele
v telefonu.
Dnes: *Předat loď žadateli* / *Zamítnout* (`prihlasky/page.tsx:278-303`,
`PrevzetiLodi.cs:64`). **Předání mění majitele jedním klepnutím, bez
potvrzení.** Závěr kapitána (body 4–5): *Předat a schválit* jako jeden úkon,
S5 jen rozhodčí, zneplatnění klíčů v téže transakci.
⚠️ Vidí rozhodčí, komu loď bere a co tím starému majiteli zmizí?

### R4 — Kapitán volá „proč nejsem v poháru?“
Telefon v práci. Rozhodčí potřebuje do 30 s najít loď a říct stav a důvod.
Dnes: hledání podle lodi v přihláškách ročníku; *Lodě a kapitáni* jsou jen
pro správce (`KapitanstviEndpoints.cs:81`).
⚠️ Je kde hledat jménem kapitána nebo plachtou? Vidí rozhodčí totéž co
kapitán (stejná slova stavu)?

---

## Před regatou

### R5 — Týden před regatou
Rozhodčí si chce jedním pohledem ověřit, že je regata připravená: vypsaná,
směrnice venku, trať postavená, pomocníci, přihlášky.
Dnes: pruh regaty se šesti záložkami; *Pomoc u startu a cíle* zaškrtává jen
rozhodčí (`prihlasky/[zavod]/page.tsx:518-587`); *Přijmout trať* /
*Vrátit staviteli* jen rozhodčí (`TratEndpoints.cs`), přijetí zamkne
a zveřejní **bez potvrzení**.
⚠️ Neexistuje „stav připravenosti regaty“ — rozhodčí obchází šest záložek.
⚠️ Pomoc u startu a cíle je schovaná v přihláškách.

### R6 — Přihlášky na regatu a hosté
Dnes: rozhodčí smí přihlásit loď kdykoli od vypsání, pořadatel do rozpravy;
vyloučit jen rozhodčí; vrácení, odmítnutí, vyloučení s důvodem. „Hosté“
jako funkce neexistují (`PrihlaskaKapitana.cs:36`: zapíše pořadatel).
Stavy: zapsaná · potvrzená · odhlášená · **požadavek** · k doplnění ·
odmítnutá · nedostavila se · vyloučená (`web/lib/prihlasky.ts:34-69`).
⚠️ „Požadavek“ a „potvrzená“ — slova modelu, nebo slova rozhodčího?
Slovník kapitána: *zapsaná*, *prezence*.

---

## Den regaty

### R7 — Klubovna: stůl a fronta
Navazuje na dodatek kapitána (UC7: tři pruhy, sken lístku a *Potvrdit
prezenci*; nová loď u stolu, S5 jen rozhodčí). Tady z pohledu rozhodčího:
co dělá on, co pořadatel, kdo sedí u stolu, kdo řeší výjimky (loď bez
schválení, předání na místě, kategorie sporná).
⚠️ Výjimky u stolu brzdí frontu — má je řešit rozhodčí stranou?

### R8 — Rozprava a otevření dne
Dnes: *Živé polohy* (`tracker/[zavod]`) — *Rozprava — otevřít den*,
*Uzavřít závodní den*, *Co je vidět* (po rozpravě mění jen rozhodčí),
telefony na palubě, vývěska. **Bez potvrzení.**
⚠️ Rozprava (pravidlový okamžik) schovaná pod „Živé polohy“?

### R9 — Na vodě: start, tresty, zkrácení
Appka: startovní procedura, start, předčasný start, otáčkové tresty, vlajky
C a M, zkrácení trati, zrušení rozjížďky (`app/src/lib/api.ts`). Jedna ruka,
slunce, signál. Rozhodnuto v `docs/OPONENTURA-ROZHODCI.md` (pyramida
autority, odpočet bez serveru) — **neotvírat**, posoudit jen přehlednost
a co rozhodčí na vodě hledá.
⚠️ Tresty a úkony za jízdy jsou jen v appce; web pro ně UI nemá.

### R10 — Cíl a konec dne
Dojezdy zapisuje rozhodčí nebo zaškrtnutý pomocník (cílová obrazovka
`[cislo]/cil/cil.tsx`), porovnání snímků od víc zapisovatelů, papír jako
záloha. *Jedeme do přístavu* (konec dne) — pořadatel i rozhodčí, zamyká jen
rozhodčí, vrátit do lhůty.
⚠️ `window.confirm` v cílové obrazovce (`cil.tsx:345,388,422,484`) — na
mobilu na vodě?

---

## Po regatě

### R11 — Protest
Večer: protest projednán, rozhodčí mění pořadí.
Dnes: karta rozjížďky (`vysledky/[zavod]/page.tsx:670-704`): *Zapsat
rozhodnutí protestu* (= v revizi s předvyplněným důvodem), *Chyba v zápisu
— vrátit k revizi*, protestní lhůta zkrátit s důvodem. Stavy výsledků:
zapisuje se · zamčeno · potvrzeno · v revizi / opravuje se · zrušená.
⚠️ Aplikace o protestech „nic neví“ (`OPONENTURA-ROZHODCI.md`, K2).

### R12 — Uznat výsledky regaty
Platí závěr `docs/konzilium/uznani-vysledku/ZAVER.md` (4. 12. 2026): jeden
úkon nad regatou, až skončí; blok Uznání, podmínky najednou. **Neotvírat**,
posoudit napojení na „Co teď“ a co vidí kapitán a fanoušek.

### R13 — Chyba po uznání
Týden po regatě volá kapitán: špatná plachta v cíli. *Vzít uznání zpět…*
s důvodem (`uznani.tsx:73`), oprava, nové uznání.
⚠️ Dozví se o opravě kapitáni, kterým už přišel push s výsledky?

### R14 — Rozhodčí na regatě není
Rozhodčí je nemocný. Pořadatel musí zapsat i uznat.
Dnes: přepínače *Pořadatel zapisuje výsledky* / *Pořadatel uznává*
v kalendáři (výchozí vypnuto). Role rozhodčího na jednu regatu udělit nejde.
⚠️ Kdo to ráno přepne, když rozhodčí leží? Dá se to vůbec zjistit
z obrazovky pořadatele?

---

## Rozhodčí v appce — souhrnně
Dnes appka umí vodu (start, cíl, trať, tresty), web všechno ostatní.
Otázka pro konzilium u každého scénáře: **co z toho chce rozhodčí mít
v kapse** (fronta lodí na gauči, telefonát kapitána, klubovna) a co
stačí webem v mobilu.
