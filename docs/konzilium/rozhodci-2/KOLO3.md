# Kolo 3 — poslední (druhý běh, rozhodčí)

Přečti `*-kolo2.md`. Do 60 řádků, do `<session>-kolo3.md`. Nic nového
neotvírej. Výjimkou je jen rozpor v číslech. Hlasuj u každého bodu A–E.
Při rovnosti hlasů rozhodne moderátor. Nic nepřepisuj a necommituj.

## Uzavřeno v kole 2 — neotvírá se

- **S2 (změřeno, 3-ux a 9-rizika shodně):** *Jedeme do přístavu* okno
  nezavře, jen ho zkrátí na teď + 90 min a sledování poloh běží dál
  (`KonecDneSprava.cs:141-151`, `KonecDne.cs:101,261`). *Uzavřít závodní
  den* ho zavře hned (`OknaSprava.cs:122-130`). Jsou to tedy **dva úkony**.
  Druhý je druhotný a nabídne se hned po prvním na témže místě (1).
- **S3:** push po novém uznání dostanou všichni odběratelé poháru. Začíná
  „Opraveno: {důvod}“ (7 ustoupil).
- **S4:** *Mimo pohár* je tlumený oddíl pod úkoly a nepočítá se do počítadla
  (2 ustoupil).
- **S5:** doklad tvoří trasy lodí a polohy bóje mezi přijetím trati a koncem
  odjeté rozjížďky. Zbytek jde zahodit kdykoli a výčet dodá server (5 a 9).
- **S8:** přijato. Doplňuje se:
  - skupiny a čas stažení AP i N;
  - *AP nad A* a *Jedeme do přístavu* jsou jeden úkon;
  - nápis nese vlajku i její smysl slovy, takže přepínač konce dne odpadá (4);
  - výběr vlajky je dole a nic není předvybráno;
  - *Zrušit rozjížďku* v panelu je neutrální dlaždice;
  - zpráva z fronty nese čas klepnutí.
- **S10:** role na e-mail se zapne, až když je adresa ověřená. Do té doby
  čeká jako „čeká na potvrzení adresy“ a udělení se zapíše.

## Moderátorská rozhodnutí — nejsou to shody

- **S6 — kruhový ústup.** 3-ux ustoupil k „ano“, 5-jachting k „ne“.
  Rozhodnutí: odklad je jediný úkon, panel odkladu velitele. V R29 vede
  vstup *Odložit {rozjížďku}…* z oddílu *Posádkám* pod seznamem lodí, tedy
  ne z řádku lodi. Otevře **týž** panel se stejným druhem fronty (1, 3).
- **S7 — syntéza.** Slova pro pohár podle 4-jazyk: *čeká na schválení · v poháru · vrácená
  k doplnění · odmítnutá · deaktivovaná*. Jde o upřesnění bodu 9, ne o jeho
  otevření. Mapa barev má tři řady, pohár · regata · výsledky, s pěti
  společnými barvami (2). Výsledky mají vlastní slova *opravuje se* a řádek
  s časem (2, 4). Stav má pilulku vždy.

## K hlasování

**A — S1, kdy troubí nový velitel bez signálu.** Shoda (b)+(c)+(d) a 7 drží:
- troubí jen telefon na startovním člunu;
- server řadí podle času klepnutí a úkony starého velitele po převzetí
  odmítne;
- starý telefon vibruje a ukáže větu;
- *Převzít zpět* je schované v rozbalení „jen po domluvě vysílačkou“.

Liší se jedna věc:
- **A1** telefon na startovním člunu troubí hned, ostatní tiše až po
  potvrzení serverem (3);
- **A2** troubí až po potvrzení serverem, do té doby platí vysílačka
  (5, 7, 9).

**B — S9, DNF při ukončení, dokud Miloš neřekne okno v PS.**
- **B1** bez automatického kódu: lodě zůstanou bez kódu a „lodě bez kódu“
  je podmínka uznání (3, 4, 7, 8, 9);
- **B2** DNF jmenovitě s možností změny na DNS/DNC u každé lodi (5).

**C — S11, výsledek protestu.** Upozornění „soudíš vlastní rozhodnutí“
mají data podložené (`OkolnostRozhodnuti.cs`, `UlozilId`, `ZkratilId`,
`Velitel`). Protest ale v datech jako samostatný záznam není (3, 9).
- **C1** do této fáze upozornění a otevřený zápis důvodu. Formulář
  *Trest / RDG / Zamítnut / Neplatný* přijde až se záznamem protestu jako
  další stavba;
- **C2** záznam protestu i formulář s pěti výsledky už do této fáze (5).

**D — Vrácení zrušené rozjížďky (5, nové).** Smí se jen s volbou jednoho
ze dvou důvodů: *omyl v zápisu* (N nevisela), nebo *rozhodnutí o nápravě*
(ZPJ 64.2). **D1 ano · D2 ne** (stačí věta 6 bez důvodu).

**E — Přijetí trati po vyzývacím znamení (3, 5, 9).** Obrazovka přijetí
po znamení odmítne větou a přijetí nejde frontou. **E1 ano · E2 ne.**

## Bere se jako shoda z kola 2 (námitka jednou větou)

1. *Zpět, nechat …* se používá jen v dialozích, *Vzít zpět* jen pro vrácení
   úkonu (1, 4).
2. Cílová obrazovka pomocníka nemá žádný vstup k panelu velitele, ani
   spodní přepínač (1, 9).
3. Úkon, který server ve frontě odmítne, zůstane vidět s větou proč
   a telefon zavibruje (3, 7, 9). Fronta rozliší „vypršelo přihlášení“ od
   „není signál“ (3, 9).
4. Odebrání pořadatele v R15 ho ve stejné transakci odškrtne jako pomocníka
   a druhé klepnutí vypíše „pomáhá u X“ (9, ověřeno
   `PomocniciSprava.cs:62-65`).
5. Odmítnutý úkon telefonu, který neměl velení, zůstane v záznamu (5, 9).
6. R03 dostane větu „Dosavadní posádce se loď z Mých lodí ztratí hned. Řekni
   jim to.“, dokud nebude místo v historii vazeb (3, 4).
   R31 „Zprávy neodešly“ a R24 „nedá se obnovit“ jdou do kroku 0 (8, 9).
7. Tabulka zpráv od 4-jazyk a 8-pr je základ pravidla 4, ne konečné
   znění.
8. Každá obrazovka, jejíž úkon vidí posádky, má nakreslený i stav bez
   signálu (podmínka 3).

## Stavba posudku kola 3

```markdown
# <obor> — kolo 3
## Rozhodnutí      (A–E: hlas a jedna věta proč; námitka k shodám, je-li)
## Co nesmí spadnout pod stůl   (nejvýš dvě věty)
## Výhrada         (co podepisuješ jen s podmínkou, nebo „žádná“)
```
