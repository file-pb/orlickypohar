# Kolo 2 — kde se neshodnete

Moderátorský zápis po prvním kole. **Přečti si šest cizích posudků**
(`docs/konzilium/lode-zive/*-kolo1.md`) a potom tohle.

## Čím revize začala

Filip, 9. 12. 2026: *„tam je totální nepřehlednost u člověka se nedá moc
pochopit o co jde"*. Měřítko každého návrhu: **pomůže, aby člověk na první
pohled pochopil, co obrazovka ukazuje a co z toho plyne?** Co přidá obsah
nebo krok a srozumitelnosti nepomůže, je proti zadání.

## Moderátorský zápis — co je vada mocku, ne obrazovky

- Zkušební regata v mocku nemá trať o dvou prvcích ani spárované klíče, takže
  mapa, tabulka i Telefony se za běhu nevykreslily. Čísla „s mapou" (1-ergonomie:
  rozprava ~2 150 px, odepnutí ~3 200 px) jsou dopočtená z CSS — beru je.
- **Vada obrazovky ale je**, že bez trati zmizí i přehled pole (`panel.tsx`
  ř. 110–115). To našli 1-ergonomie a 3-ux nezávisle; není to vada mocku.

## Na čem se shodlo všech sedm (nediskutuje se, jde do závěru)

1. **Nahoře verdikt o poli, ne nastavení.** Nad mapou jeden souhrn s čísly
   a piktogramy a pod ním jménem jen lodě, na které se čeká. Test: kdo vidí
   horních ~300 px, řekne, jestli má něco dělat.
2. **Jedno tlačítko tahu podle fáze dne**, nad mapou (osa: nastavení →
   rozprava → jízda → uzavření). Za jízdy žádné.
3. **Nastavení viditelnosti, zprávy a telefony sbalené** pod čarou, jako řádek
   se stavem; po rozpravě nastavení jen jako stav se zámkem.
4. **Přehled pole se kreslí a obnovuje i bez trati** a při výpadku trati; chybí
   jen mapa.
5. **Pětisloupcová tabulka pryč**: řádek lodi bez vodorovného posunu, stav
   první, ne pátý.
6. **Zamrzlé stáří** (`zive.tsx` ř. 183, 336): při nepovedené obnově musí čísla
   dál růst a celý přehled se přepne do „data jsou N min stará" — našli
   7-psycholog a 9-rizika nezávisle.
7. **Záznam je režim celé horní části**, výrazně nadepsaný, s *Zpět na živě*;
   živý přehled se v něm nesmí tvářit jako součást záznamu.
8. **Uzavřít den přes druhé klepnutí** s větou následku z dat („na vodě jsou
   ještě 3 lodě: …").
9. **Oddíl „Vývěska regaty" → „Zprávy na tabuli"** (4-jazyk, 5-jachting);
   „vývěska" zůstává směrnicím. „Změna programu" je neúřední.
10. **Bez telefonu ≠ nehlásí se** — dva stavy, dva tahy.

## Sporné body

U každého bodu, u kterého jsi jmenovaný, napiš **držím / ustupuji / jinak**
a proč. Ostatní body smíš komentovat jednou větou.

### A. Jméno stavu „loď nemá čerstvou polohu"

- **4-jazyk:** *mlčí* (kratší, není zápor „hlásí se").
- **5-jachting:** pojmenovat podle zařízení: *tracker mlčí 4 min* — „loď se
  nehlásí" je na vodě poplach (pátrání), tady je to telefon.
- **9-rizika:** rozlišit **„ztratila se"** (v okně už hlásila polohu, teď nic,
  nemá dojezd ani kód) jako jediný výstražný stav; ostatní klidné.
- **2-design:** tabulka šesti značek (tvar + barva), `nehlásí se` přeškrtnutá
  lodička, ne ztlumená.

**Kdo odpovídá:** 2, 4, 5, 7, 9. Kolik stavů je výstražných a jak se jmenují?
Pozor: „ztratila se" chce příznak ze serveru (bod C).

### B. Pořadí a seskupení pole

- **2-design:** flotila podle stavu, problémy vlevo; listina pod ní.
- **5-jachting:** skupiny komise: *u startu · na trati · v cíli · odstoupila ·
  v přístavu · tracker mlčí · bez telefonu*.
- **7-psycholog:** zdravé lodě nevypisovat, jen ty, na které se čeká.

**Kdo odpovídá:** 1, 2, 3, 5, 7. „U startu / na trati / v přístavu" chce
geometrii, kterou data dnes umějí jen zčásti (přístav regata nezná) — vejde
se to do první obrazovky při 390 pt, a co je minimum?

### C. Co patří do první stavby a co čeká na API

- **3-ux:** do makety jen živé — stav polohy + bez telefonu. Baterie a cíl/vzdal
  až je webová `/snimek` přibere do pětisekundového snímku; nekreslit zamrzlé.
- **5-jachting:** „v cíli / kód" z rozjížďky je bezpečnostně jádro (pole minus
  dojeté minus odstoupivší); bez něj obrazovka neodpoví na „kdo je venku".
- **9-rizika:** „ztratila se" a „poloha nedůvěryhodná" chtějí příznaky ze serveru.
- **2-design:** v cíli / vzdal mají místo v tabulce značek, nekreslit, dokud nedoteče.

**Kdo odpovídá:** 3, 5, 9, 1. Moderátor dodává: webová `/snimek` je náš
route (`snimek/route.ts`) a může skládat víc volání API (polohy + klíče
s baterií + dojezdy rozjížďky) bez změny kontraktu API. Mění to vaši pozici?

### D. „Kde" loď je

- **dnes:** „1,2 km na jihozápad od startu" (s desetinnou tečkou — chyba).
- **5-jachting:** vztah k nejbližšímu prvku trati („u 2", „mezi 2 a 3",
  „u cíle"); od startu jen před startem.
- **4-jazyk:** „1,2 km JZ od startu".

**Kdo odpovídá:** 4, 5, 2. Má „Kde" na řádku lodi vůbec zůstat, když je mapa?

### E. Druhé klepnutí u rozpravy

- **1-ergonomie:** ne — úkon tahu, v klidu na břehu.
- **9-rizika:** ano — zamyká nastavení a pouští osobní polohy; věta následku
  vyjmenuje, co se zamyká.
- **7-psycholog:** ptal se.

**Kdo odpovídá:** 1, 7, 9, 3.

### F. Klíče na obrazovce dne

- **9-rizika:** odebrání klíče z obrazovky dne **vypustit** (rozsah práva =
  regata, rozsah následku = loď napořád); zůstane u kapitána v *Moje lodě*.
  Odepnutí platí dnes **napořád**, ne pro regatu (`KliceSprava.cs` ř. 262–270).
- **1-ergonomie:** odebrání přes `druhe-klepnuti.tsx`.
- **5-jachting:** odepnutí za jízdy jen s větou „z téhle rozjížďky pak nebude stopa".

**Kdo odpovídá:** 1, 3, 5, 9. Co z oddílu Telefony na obrazovce dne zůstane?

### G. Jméno obrazovky

Dnes čtyři jména (*Tracker regaty*, *Živé polohy lodí*, *Lodě živě*, *polohy*).
- **4-jazyk:** jedno jméno **„Lodě na vodě"**.
- ostatní se nevyjádřili.

**Kdo odpovídá:** 4, 3, 5, 2. Návrh moderátora k hlasování v kole 3:
*Lodě živě* (dnešní dlaždice) / *Lodě na vodě* / *Pole na vodě*.

## Co tě nezajímá

Server-side Z3 (uzavřít den jen pořadatel, `OknaEndpoints.cs` ř. 105–108)
našla 9-rizika — je to chyba API a v závěru bude jako oprava, nediskutuje se.

## Stavba posudku

Do `docs/konzilium/lode-zive/<tvoje-session>-kolo2.md`, **do 120 řádků**:

```markdown
# <obor> — kolo 2

## Kde ustupuju
## Kde držím
## Kde jsme se shodli
## Nové, co vylezlo z cizích posudků
## Podmínka
Jedna věta: bez čeho z tvého oboru by revize neobstála.
```

Neopakuj kolo 1. Nic necommituj, nesahej na cizí soubory, servery nespouštěj.
