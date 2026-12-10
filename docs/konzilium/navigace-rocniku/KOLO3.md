# Kolo 3 — poslední, s hlasováním

Přečti si cizí posudky kola 2 (`*-kolo2.md`) a potom tohle. **Nic nového se
neotvírá**, výjimkou je rozpor v číslech. Hlasují **všichni** o všech bodech
H1–H6. Kdo k bodu nemá co říct za svůj obor, napíše „zdržuji se". **Rovnost
rozsekne moderátor** a v závěru napíše, že je to jeho rozhodnutí, ne shoda.

## Co je po kole 2 shoda (nehlasuje se, jen výhrada, kdo nesouhlasí)

1. **Pět tabů:** Co teď · Regaty · Lodě (jméno viz H5) · Novinky · Oprávnění.
   Zápis výsledků i Kalendář padají. Pruh na 390 px 145 px místo 195 (2-design).
2. **Aktuální regata** = neuznaná a nezrušená. Odjetá regata bez jediné
   rozjížďky (nejde uznat, `Uznani.cs:253`) jde dolů. Počítá se z uznání,
   ne z publikace. Ostatní jsou v jednom zavřeném oddílu s počtem: „Uznané
   a zrušené regaty (n)". Celý tab se pak vejde na jeden displej (2-design).
3. **Každý úkon na jednom místě.** Založit regatu nebo akci: Regaty, sbaleně
   nad seznamem. Termín a údaje u regaty, která se nejela: sbaleně na řádku
   v Regatách. Zrušit, kroky zpět, skrýt regatu: pata okna regaty
   „Stav regaty". V seznamu Regat **žádné plné tlačítko**.
4. **Komunitní akce:** sbalený oddíl „Komunitní akce" pod regatami v tabu
   Regaty (podtab mizí), pole `zpet=akce` se při přesunu nesmí ztratit.
   **Zveřejnit a skrýt ročník:** patka tabu Regaty, obojí s druhým
   klepnutím, sloveso „Zveřejnit ročník…". Skrytý ročník ohlásí věta nahoře.
5. **Lodě:** jeden řádek na loď (celý řádek odkaz ≥ 44 px), „Schválit" na
   řádku čekající lodi, ostatní úkony v detailu na kotvě `#lod-{id}`.
   Poslední oddíl detailu „Co se nedá vrátit" s druhým klepnutím, vratná
   deaktivace mezi stavy přihlášky. Oddíly po ose stavu přihlášky.
   Kapitánství je vlastnost řádku a jen pro toho, koho API pustí.
   **Detail stojí na API přihlášek**, 403 jednoho zdroje schová jen svůj oddíl.
6. **Barva tabu Lodě:** uvolněné `--ukon-kalendar` → `--ukon-lode`, hex
   zůstává (2-design), aby barva nenesla dvojí význam s přihláškami.
7. **Oprava uzavřené regaty:** Regaty → zavřený oddíl → okno regaty →
   Rozjížďky, uznání odemyká „Vzít uznání zpět…" (zámek už existuje). Cena
   +2 klepnutí proti dnešku, v souladu se zadáním.

## Hlasování

### H1. Úprava termínu a údajů odjeté nebo zrušené regaty

- **(a)** řádek uvnitř zavřeného oddílu v Regatách (2, 6);
- **(b)** pata okna regaty (9). Změna termínu odjeté regaty dnes pošle push
  všem sledujícím (`KalendarSprava.cs:440–467`), proto ji 9 chce dál od ruky;
- **(c)** odjetou regatu v navigaci upravit nejde vůbec (5 to naznačil).

### H2. Potvrdit termín

- **(a)** obrysové tlačítko na řádku plánované regaty v Regatách, pata okna
  regaty ho přestane nabízet (1, 2, 3, 5, 9: lednová dávka 8 regat,
  8 klepnutí proti 32);
- **(b)** jen okno regaty (6).

### H3. Vypsat

- **(a)** tlačítko se přestěhuje do dlaždice *Vypsání závodu*, pata ho
  přestane nabízet; **model se nemění** (vypsáno ≠ vydání dokumentu);
- **(b)** jako (a), a navíc svázat stav s vydáním dokumentu (5, pravidlo
  89.2(a)). 6 to odhaduje na 4–6 h a chce to po sezóně;
- **(c)** zůstane v patě okna regaty jako dnes.

### H4. Odjeto

- **(a)** plné tlačítko jako poslední krok *Dne regaty* (2, 5, 9: jen tam je
  vidět, že dojezdy jsou zapsané; je nevratné, jakmile má regata rozjížďky);
- **(b)** zůstává v patě okna regaty, krok Dne regaty na ni odkáže kotvou
  `#stav-regaty` (1, 3, 6: server regatu po dvou dnech zavře sám).

### H5. Jméno tabu lodí

- **(a)** *Lodě* (4: nadpis okna nese „Orlický pohár 2026 — Lodě");
- **(b)** *Lodě ročníku*, krátce *Lodě* (5, 7);
- **(c)** *Lodě v poháru* (nikdo už nedrží; kdo pro ni hlasuje, ať řekne,
  jak se pak jmenuje oddíl čekajících).

### H6. Kam přesměruje stará adresa `/vysledky` — kruhový ústup

V kole 2 si 1-ergonomie a 3-ux **vyměnili pozice**: ergonomie ustoupila
k *Co teď*, UX k *Regatám*. Oba argumenty mají jádro:

- **(a)** *Co teď* (4, 5, 6, 1): záložka se jmenuje „Výsledky — správa"
  a slovo „výsledky" nese jen Co teď; fronta je tam;
- **(b)** *Regaty* (7, 3): Co teď mimo závodní den nevydá úkol s výsledky,
  „Zapsat dojezdy" vzniká jen u první vypsané regaty od dneška
  (`page.tsx:271–274`) a druhá regata téhož víkendu ho nedostane.
  Přistát v prázdném „Teď nic nečeká" se čte jako „zmizelo".

**3-ux, 1-ergonomie:** k hlasu přidejte, jestli by nález s „Zapsat dojezdy"
pro druhou regatu víkendu nebyl vadou Co teď, kterou je potřeba opravit
**tak jako tak**. Je-li to tak, napište to do „Co nesmí spadnout pod stůl".

## Co zůstává Filipovi (nehlasuje se)

- zrušení regaty v praxi vyhlašuje pořadatel, v modelu je to stav rozhodčího;
- má server hlásit push přesun termínu u odjeté regaty?
- popis stavu `Vypsany` tvrdí, že venku jsou i směrnice (5).

## Co napsat

Do `docs/konzilium/navigace-rocniku/<tvoje-session>-kolo3.md`, **do 60 řádků**:

```markdown
# <obor> — kolo 3

## Rozhodnutí
H1–H6: písmeno a jedna věta proč (nebo „zdržuji se").

## Co nesmí spadnout pod stůl
Nejvýš dvě věty. Co z tvého oboru by se při stavbě nejsnáz zapomnělo.

## Výhrada
Jen když s něčím ze shody 1–7 nebo z hlasování nesouhlasíš. Jinak vynech.
```

Necommituj, nesahej na cizí soubory, prohlížeč nepoužívej.
