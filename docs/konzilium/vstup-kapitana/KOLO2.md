# Kolo 2 — kde se neshodnete

Moderátorský zápis po prvním kole. **Přečti si sedm cizích posudků**
(`docs/konzilium/vstup-kapitana/*-kolo1.md`), pak **`navrh/PRIPOMINKY-ZADAVATELE.md`**
(tři připomínky Filipa, které přišly během kola 1) a potom tohle.

Filip je k dispozici, ale ne uvnitř kola: **na otázky jemu rozhodni podmíněně**
(„je-li A, pak B, jinak C“) a napiš, co je podmínka, bez které se stavět nemá.
Otázky na Filipa sbírám do závěru.

## Co k tomu říká moderátor (autor scénářů)

- **Scénáře jsem psal já a ⚠️ byly tipy.** Shodně jste je ověřili: S2/5, S7,
  S8, S9, S12, S13 platí, S5 platí a S9 je horší (kapitán nevidí ani důvod).
  S5 UX částečně upřesnil: správce umí určit *kapitána*, ne *majitele*.
- **„Průvodce Nová loď u stolu“ (S11) v kódu není** — je jen v plánu
  `VSTUP-LODI.md`. Vada scénáře, ne nález o kódu.
- **Čím to začalo a co je měřítko:** Filip *„vyladit všechny scénáře k ideálu
  — průchod intuitivní, jednoduchý, jasný a přesný“*, k Mým lodím *„je to spíš
  model driven, ale uživatelsky nesrozumitelné“* a nakonec *„doménu máme dobře
  postavenou, chybí přehlednost, jednoduchost, efektivita a polidštění“*.
  **Řešení, které přidává pojmy, rozhodování nebo kroky, je proti zadání**,
  leda by bez něj průchod nešel projít vůbec.
- **Shoda, kterou zapíšu bez hlasování** (ozvěte se jen při nesouhlasu):
  1. Kapitán musí mít **jedno místo se stavem** svých lodí v poháru (čeká /
     vráceno + důvod / v poháru / odmítnuto + důvod), s datem a s tím, kdo
     rozhoduje. Konec registrace i budoucí e-mail vedou sem.
  2. **Každé „ozvi se“ nese jméno a jednu cestu kontaktu** (S8–S11, S5).
  3. **Appka** (`ucet.tsx:108–113`) má říct stav lodí, ne „vidíš totéž co
     nepřihlášený“.
  4. **Výzva do poháru patří na úvod i do menu *Závodím*** a je to tlačítko,
     ne šedá věta (Filipova otázka). Šedá věta tam byla nejkratší cestou,
     ne rozhodnutím.
  5. Nesporné opravy v oddíle **J** — stačí „souhlasím“ nebo námitka.

## Sporné body

U každého bodu, kde jsi jmenovaný: **držím / ustupuji / jinak** a proč.

### A. Kde a jak kapitán vidí stav — a jak přestavět *Moje lodě*
- **3-ux, 1-ergonomie, 7-psycholog:** řádek stavu u lodi v *Moje lodě*.
- **2-design:** ptá se, jestli ne samostatně „Moje přihlášky“; nabízí paletu
  `.stitek-prijeti` (čeká `--voda`, k doplnění `--vystraha`, v poháru
  `--stav-vypsany`, odmítnuto `--stav-zruseny`).
- **Filip (připomínka 1–2):** *Moje lodě* jsou poskládané podle tabulek
  (vazby × klíče): „Vystavit kód“ vs. „Vystavit pozvánku“ bez rozdílu,
  „Odebrat…“ jako první úkon u člověka, o člověku nic.

**Kdo odpovídá:** 3, 1, 2, 7, 4. Chci **jednu kostru stránky *Moje lodě***
uspořádanou podle úkolů kapitána (pořadí oddílů, co je u lodi, co u člověka,
kde jsou výjimky), a jak se v ní objeví stav poháru, převzetí a vrácení.
Ne dvě stránky, leda by to někdo doložil.

### B. Převod lodi, jejíž majitel má účet (S5)
- **3-ux, 5-jachting:** převzetí povolit i tady; rozhodne rozhodčí,
  prodávající spadne na posádku / „dřívější majitel“.
- **9-rizika:** dosavadní majitel žádost uvidí a předat jde **po lhůtě, nebo
  s jeho souhlasem**; při předání **zrušit cizí vazby Majitel a Kapitán
  a zneplatnit klíče**, posádku nechat k pročištění.
- **5-jachting (bod 11):** zrušení vazeb jen *nabídnout* rozhodčímu.

**Kdo odpovídá:** 9, 5, 3, 7. Rozhodněte dvě věci: **(1) souhlas/lhůta
prodávajícího ano–ne**, **(2) co se stane se starými vazbami a klíči**.
Měřítko polidštění: kupec nesmí čekat týden na člověka, kterému je to jedno.

### C. Převzetí a schválení jedním úkonem — a jak ho jistit
- **3-ux, 1-ergonomie:** jedno tlačítko *Předat a schválit*.
- **9-rizika:** druhé klepnutí s větou následku, cesta zpět (*Vrátit převzetí*),
  vyšší moc rozhodčího platí i pro převzetí, převzetí v *Co teď*.
- **2-design:** dnes je hierarchie obrácená (`.stavy button` přebije
  `.tlacitko`).

**Kdo odpovídá:** 3, 1, 9, 2. Popište **jeden úkon** se vším jištěním a řekněte,
jestli ho smí pořadatel, nebo jen rozhodčí.

### D. Vrácená přihláška (S9): postavit opravu, nebo úkon zatím schovat
- **3-ux:** do doby opravy *Vrátit* ze správy vyndat.
- **4-jazyk:** aspoň správa říká pravdu („kapitánovi nic nepřijde“).
- **1-ergonomie, 7-psycholog, 5-jachting:** předvyplněný formulář s důvodem
  a *Poslat znovu* (`KDoplneni → Ceka`).
- **5-jachting (bod 4):** název a plachtu mění rozhodčí, ne kapitán.

**Kdo odpovídá:** 3, 4, 5, 1, 7. Vyberte jednu cestu a řekněte, **co smí kapitán
v opravě změnit** (kategorie, plachta, typ, název?).

### E. Tvar registrace: jeden formulář, nebo loď → účet
- **1-ergonomie:** dvoukrok (krok 1 loď a podobnost, krok 2 účet) — hesla se
  neztrácí, S5 se pozná před založením účtu, bez JS.
- **7-psycholog, 8-pr:** S5 poznat dřív a cesta pro kupce ojeté lodi nahoru.
- **2-design:** při podobných lodích je *převzetí* plné tlačítko, odeslání obrys.
- **9-rizika (přizván):** smí nabídka podobných lodí prozradit „majitel má
  účet“ ještě před založením účtu?

**Kdo odpovídá:** 1, 7, 8, 2, 3, **přizván 9**. Jeden tvar formuláře.

### F. Jak se tomu říká: registrace / přihláška do poháru / ročník / zapsat
- **4-jazyk:** „přihláška do poháru 2027“, „registrace“ nechat stolu u regaty;
  rok místo slova „ročník“; přijetí přihlášky na regatu se na obou stranách
  jmenuje **zapsat**, „potvrdit“ jen prezenci a e-mailu.
- **8-pr:** krátká adresa `/registrace`; text „Přihlas loď do ročníku 2027“;
  jméno pohár × série čeká na Miloše.
- **5-jachting (přizván):** jak se na Orlíku říká stolu v den regaty
  (registrace, nebo prezence) a jestli je „jet pohár“ přirozené.

**Kdo odpovídá:** 4, 8, 5, 2. Jeden slovník: sloveso a podstatné jméno pro
vstup do poháru, pro regatu a pro úkon pořadatele. Krátká adresa ano–ne.

### G. Výzva: kde, komu, kdy
- **2-design:** tlačítko v hero úvodu a pod podtitulkem ročníku; na Lodích
  v prázdném stavu plné, jinak obrys; ptá se, jestli celý rok.
- **1-ergonomie:** první položka menu *Závodím*.
- **8-pr:** hero + menu + `/registrace`; **v lednu výzva zmizí**, protože
  poslední ročník je „skončený“ a 2027 ještě není zveřejněný.
- **3-ux:** výzva podle stavu přihlášeného (nepřihlášený / loňský / čekající /
  schválený).

**Kdo odpovídá:** 2, 1, 8, 3, 7. Jedno pravidlo: na kterých místech, jaký text
pro který stav, kdy zmizí, a co se ukáže v lednu bez zveřejněného ročníku.

### H. Do spuštění pošty
- **9-rizika:** schválení u nepotvrzeného e-mailu s potvrzovací větou; obnova
  hesla jen přes rozhodčího, který člověka zná; po spuštění pošty schválení
  podmínit potvrzeným e-mailem.
- **3-ux:** ve správě telefon kapitána jako `tel:`; varování u všech nic neříká.
- **7-psycholog, 4-jazyk:** do pošty e-mail vůbec nezmiňovat.

**Kdo odpovídá:** 9, 3, 7, 4. Jeden režim „do pošty“ a jeden „po poště“.

### I. Doménové doplňky z 5-jachting
Kormidelník jako pole přihlášky (bod 3), *moje / půjčená loď* (bod 5),
přejmenování a slučování lodí rozhodčím (bod 4), majitel a jméno ve výsledcích
platné pro ročník (bod 2), kritéria kategorie a povinný typ (bod 6).
Filip řekl, že doménu má za dobře postavenou — **každý doplněk obhaj tím, že
bez něj nejde průchod projít, jinak ho dej do „později“**.

**Kdo odpovídá:** 5, 1 (cena polí navíc), 3, 9 (zneužití přejmenování).

### J. Opravy — nesporné, jen „souhlasím“ / námitka
1. „Potvrdí“ → „zapíše“ u přihlášky na regatu (4-jazyk 1).
2. „Navrhni kategorii, rozhodčí ji potvrdí“ → „potvrdí, nebo změní“ všude.
3. „I s body z minulých let“ → „výsledky z minulých let zůstanou u lodi“
   (5-jachting 9; **8-pr to v kole 1 chválil — 8, ustupuješ?**).
4. Technické hlášky („API odpovědělo 500“, „token“) → lidská věta, kód do logu.
5. `.poznamka a` podtržení (WCAG 1.4.1), `.stavy button` min. 44 px, hlavní
   úkon řádku jako `.tlacitko` (2-design 2–3, 1-ergonomie 10).
6. Jedno plné tlačítko na obrazovce (obnova vs. nová loď, 2-design 6).
7. Žádost o převzetí v *Moje žádosti* „čeká na rozhodčího“, ne „na kapitána“.
8. Cookie s lodí vypršela → hláška „Účet máš, loď vyplň znovu“.
9. Údaje do query stringu ne, do krátké httpOnly cookie (9-rizika 11).
10. Host zapsaný pořadatelem se nepáruje jménem na osobu s účtem (9-rizika 5).
11. Import nepřepíše majitele lodi s vazbou z registrace/převzetí (9-rizika 6).
12. Neschválený/odmítnutý registrant nevydává klíče ani pozvánky (9-rizika 8).
13. Smazání požadavku nemaže odmítnutí s historií; vyndání jako stav (9-rizika 10).
14. Antispam bez JS: past, limit na IP, strop 3 čekajících lodí na účet,
    účty poháru ve vlastní organizaci Zitadelu (9-rizika 7).
15. Podobnost plachty ignoruje předponu země (5-jachting 10).
16. Nápověda: věta o párování e-mailem z přihlášky a „mění jen import“ pryč.
17. Souhlas: „je-li pro loď vyžadován“ u VMP/TP — **ověří Miloš**.

## Co napsat

Do `docs/konzilium/vstup-kapitana/<tvoje-session>-kolo2.md`, do **120 řádků**:

```markdown
# <obor> — kolo 2

## Kde ustupuju
## Kde držím
## Kde jsme se shodli
## Nové, co vylezlo z cizích posudků
## Use case kapitána z mého oboru
Jeden až dva use casy (název, start, kroky jako klepnutí/obrazovky, konec),
jak mají po úpravě vypadat — podle čtyř měřítek z připomínky 3.
## Podmínka
Nejvýš dvě věci, bez kterých se stavět nemá.
```

Pravidla z kola 1 platí dál: podkládej, nepřepisuj kód ani scénáře,
necommituj, nesahej na cizí soubory, prohlížeč neovládej.
