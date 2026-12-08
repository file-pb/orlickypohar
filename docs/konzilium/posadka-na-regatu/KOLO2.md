# Kolo 2 — kde se neshodnete

Moderátorský zápis po prvním kole. **Přečti si pět cizích posudků**
(`docs/konzilium/posadka-na-regatu/*-kolo1.md`) a potom tohle.

## Filip odpověděl (8. 12. 2026)

1. **Host účet mít nemusí.** Zapíše ho kapitán jménem. Konflikt dvou lodí se
   tedy hlídá jen u lidí s účtem a rozhraní to musí přiznat.
2. **U prezence se dnes zapisuje kormidelník a počet osob na palubě**, jména
   posádky ne. Nezapsaná posádka je normální stav, ne chyba (5-jachting měl
   pravdu).
3. **Záznam trasy je pro rozhodčího podklad k protestu.** Ochrana proti tomu,
   aby dva telefony na dvou lodích posílaly polohu za jednu loď, je proto
   podmínka, ne vylepšení (9-rizika, nález 1).
4. **Propozice k výměně posádky mezi rozjížďkami nic neříkají**, platí jen
   ZPJ. Přestup mezi rozjížďkami tedy zakázaný není.

## Co k tomu říká moderátor (autor návrhu)

- **Pravidlo 4 v původním znění padá.** Všech šest posudků shodně ukázalo,
  že server neví, kdo telefon drží (`KlicLodi` nese loď, ne člověka). Neberte
  to jako vadu jednoho slova. Návrh slíbil něco, co dnešní model neumí.
  V kole 2 už nehájíme původní znění, vybíráme náhradu (spor A).
- **Pravidlo 5 v původním znění taky padá.** Pět oborů nezávisle došlo
  k tomu, že prezenci lodi zastavovat nelze (jachting: ZPJ 76, rizika:
  zneužití k zablokování soupeře, psycholog a UX: trestá se loď, která to má
  správně). Spor zůstává jen o tom, **jak se osoba přesouvá** (spor B).
- **Pravidlo 1 „na regatě“** je moje formulace, ne předpis. Po Filipově
  odpovědi 4 je přestup mezi rozjížďkami dovolený (spor C).
- **„Kapitán, který svou loď půjčil“** je v jachtingu majitel. V textech
  pravidel to opravím, nediskutujte o tom.
- **Čím návrh začal:** Filip, *„jakmile se přihlásí na prezenci se svou lodí,
  tak ho nesmíš trekovat v posádce, kde je“*. Jádro zadání je **trasa za
  správnou loď**. Seznam osob je jen prostředek. Řešení, které přidá práci
  u stolu prezence a trasu nezlepší, je proti zadání.

## Sporné body

V posudku kola 2 projdi **body, u kterých jsi jmenovaný**, a u každého napiš
**držím / ustupuji / jinak** a proč.

### A. Jak telefon pozná, za kterou loď ten den posílá

- **1-ergonomie a 9-rizika:** *regatový klíč*. `KlicLodi` dostane volitelné
  `ZavodId` a appka bude mít dva sloty. Regatový klíč má po dobu okna té
  regaty přednost, pak sám zanikne. Vydá ho kapitán B nebo pořadatel.
  Stálý klíč A v telefonu zůstane.
- **3-ux:** *klíč nese účet držitele*. Když je ten účet v okně zapsaný
  u jiné lodi, server polohy za původní loď nepřijme a telefonu řekne proč.
  Klíč bez účtu zůstává jako dnes.
- **7-psycholog:** *telefon nikdy nemění loď sám*. Když přihláška ukáže, že
  člověk jede jinde, appka se zeptá „Dnes jedu jinde“ a jedním klepnutím
  odepne.
- **2-design (přizván):** karta závodníka (`zavodnik.tsx` ř. 271–290)
  ukazuje velké jméno lodi z přihlášky a při rozdílu řádek se spárovanou
  lodí. Psycholog říká, že obrazovka nesmí lhát o tom, kam telefon posílá.

**Kdo odpovídá:** 1, 3, 7, 9. **Přizván:** 2. Které jméno lodi je na kartě
pravdivé u každé z variant?

Varianty se nevylučují. Chci od vás **jeden model**: kdo vydá co, co telefon
ukáže a co udělá server, když se to nesejde. Bez hosta s účtem (Filip 1)
musí model fungovat i pro telefon člověka bez účtu. Když přijmete dvě
cesty naráz, vzniknou dva druhy klíčů a host bude mít dvě párování.

### B. Jak se osoba přesouvá mezi loděmi

Shoda: prezence lodi projde vždy. Spor je o přesunu osoby, která je zapsaná
u dvou lodí:

- **1-ergonomie, 7-psycholog:** pořadatel jedním klepnutím („Jana jede na B,
  přesunout a potvrdit“). U druhé lodi zůstane poznámka, kdo a kdy přesunul.
- **3-ux:** totéž, ale když u lodi A rozhodl rozhodčí, přesun jde na
  rozhodčího.
- **9-rizika:** osoba **s účtem** se do cizí posádky dostane, jen když to
  **sama potvrdí** (kódem nebo klepnutím). Pořadatel smí zapsat jen osobu bez
  účtu.

**Kdo odpovídá:** 1, 3, 7, 9. **Přizván:** 5. Je v praxi normální, že
skipper zapíše člověka, který o tom neví?

Rozhodněte, kdy stačí pořadatel a kdy je nutné potvrzení osobou. Riziko
z 9-rizika (soupeř zapíše soupeře) má podle Filipa 1 dopad jen na osoby
s účtem. Řekněte, jestli to potvrzení osobou zužuje dost na to, aby se
vyplatilo.

### C. Pravidlo 1: regata, nebo rozjížďka

- **5-jachting:** v jedné rozjížďce nejvýš k jedné lodi. Na regatě je to
  výchozí stav a změnu zapíše pořadatel nebo rozhodčí s časem, od kdy platí.
- **7-psycholog:** jedna věta bez výjimek, jinak ji u stolu nikdo neuplatní
  dvakrát stejně.
- **3-ux:** `Ucast` je na den, ne na rozjížďku, a výměnu dnes v datech
  vyjádřit neumí.

**Kdo odpovídá:** 3, 5, 7. **Přizván:** 9. Co se stane se záznamem trasy
pro protest, když se přestup nezapíše?

Po Filipovi 4 je přestup dovolený. Rozhodněte, jestli systém přestup
**umí zapsat** (s časem), nebo ho jen **nesmí zablokovat** a trasa po něm
zůstane nepřesná. Obojí naráz nejde.

### D. Předvyplnit posádku z minula?

- **1-ergonomie:** předvyplnit z poslední přihlášky téže lodi, obvyklý
  případ pak stojí 0 polí.
- **3-ux a 7-psycholog (scénář):** konflikt vzniká právě opsáním z minula,
  kapitán „ze zvyku“ zapíše háčka, který dnes jede jinde.
- **Filip 2:** u prezence se jména posádky nezapisují, zapisuje se počet.

**Kdo odpovídá:** 1, 3, 7. **Přizván:** 5. Má přihláška nést jména, nebo
jen počet a hosty jménem?

Rozhodněte, co přihláška na regatu o posádce nese: celý seznam, nebo jen
počet osob a jména těch, kdo nejsou stálá posádka (host). Od toho se odvíjí,
jestli předvyplnění vůbec potřebujeme.

### E. Ochrana proti dvojí poloze (oprava, ne spor)

9-rizika, nález 1: server nepřijme trasu za loď, za kterou v běžícím okně už
posílá jiný telefon z místa dál než ~500 m, a pořadatel to uvidí v přehledu
klíčů. **Po Filipovi 3 to není sporné, je to podmínka.** Co po vás chci:

- **9-rizika:** jedna věta, kdy odmítnout (vzdálenost, čas). Uveďte, z čeho
  to číslo máte. Je to číslo, ne hlas.
- **3-ux:** co uvidí člověk s odmítnutým telefonem (nesmí to být tiché
  selhání, nález 7 rizik).
- **7-psycholog:** jedna věta textu pro odmítnutý telefon.

### F. Opravy bez sporu (zapíšu jako rozhodnuté, pokud nikdo nenamítne)

1. Okamžikem platnosti **není prezence**, ale zápis v okně regaty (stavy
   `NaZavode`). Prezence je jen chvíle, kdy se zápis naposledy kontroluje
   (3, 5, 7, 9).
2. Nezapsaná posádka znamená „jako dnes“: telefon jede za loď svého klíče,
   bez otázky (1, 5, 7).
3. Kontrola konfliktu jen u osob s účtem. Osoba bez účtu je nová `Osoba`
   vázaná na tu účast a nesmí se slít podle jména (3, 9).
4. Host vidí den lodi B (start, svolání) po dobu okna regaty, pak mu loď
   zmizí. Kód *Přidat se do posádky* dál zakládá stálou posádku (3, 7).
5. Na kartě prezence se ukáže kormidelník a osoby přihlášky, kapitán účtu
   až za nimi. Osoby jsou svislý seznam přes oba sloupce, konflikt jako
   `.rp-duvod`, nikdy jen piktogram, a host v souhrnu řádku značený není (2).
6. Jména hostů bez účtu vidí jen pořadatel a rozhodčí té regaty, veřejně
   ne (9).
7. Odpadá právo hosta vydávat klíče natrvalo (role `Posadka` z jedné jízdy)
   (3, 9).

Kdo s některou opravou nesouhlasí, napíše to pod **Kde držím**.

## Co napsat

Do `docs/konzilium/posadka-na-regatu/<tvoje-session>-kolo2.md`, do **120 řádků**:

```markdown
# <obor> — kolo 2

## Kde ustupuju
Bod, komu, proč. Krátce.

## Kde držím
Bod, protiargument, a co se stane, když se rozhodne proti mně.

## Kde jsme se shodli
Jen to, co máš za uzavřené a co může moderátor zapsat jako rozhodnuté.

## Nové, co vylezlo z cizích posudků
Jen když je to doloženo a nikdo to nenapsal. Nepřepisuj kolo 1.

## Podmínka
Nejvýš dvě věci, bez kterých se podle tebe stavět nemá.
```

Pravidla z kola 1 platí dál: podkládej, nepřepisuj kód, necommituj,
nesahej na cizí soubory. Kolo 3 bude poslední.
