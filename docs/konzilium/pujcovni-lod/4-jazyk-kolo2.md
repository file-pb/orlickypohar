# 4-jazyk — kolo 2

## Kde ustupuju

- **C (řádek seriálu): tvar „loď z půjčovny {jméno}“ ustupuje 2-design.**
  Do druhé řádky ukotveného sloupce (`globals.css` ř. 1011–1019, `nowrap`
  ř. 1008) se celá věta nevejde. Štítek `.stitek` „půjčovní“ (8 znaků,
  2-design chce ≤ 9) říká totéž a slovo „půjčovna“ před jménem pak nepatří
  — vzniklo by „půjčovní · půjčovna Orlík“. V seriálu tedy **štítek
  „půjčovní“ + název půjčovny**. Celá věta „loď z půjčovny {název}“ zůstává
  tam, kde je místo: stránka Lodě ročníku (`serie/[slug]/lode/page.tsx`
  ř. 113) a karta Lodě ve správě.
- **C, popisek „jeli:“ beru zpátky.** Pod lodí by stála jen jména
  kormidelníků (`Ucast.KormidelnikId`), ne posádky. „Jeli“ tvrdí celou
  posádku. Kdyby se jména v seriálu ukázala, popisek je **„u kormidla:“** —
  shodné s tím, co nesou výsledky regaty. Jestli se ukážou, je spor 2/5/7
  o změřené číslo; jazyk k tomu nic nepřidá.

## Kde držím

- **G, jméno role: „kapitán na regatu“, ne „kapitán na dnešek“** (otázka
  3-ux). „Na dnešek“ je nepravda: klíč na regatu zaniká **v poledne dne po
  regatě** a okno 24hodinovky trvá přes noc (`KliceSprava.cs` ř. 124–136).
  Kdo by text „na dnešek“ četl v neděli ráno na 24hodinovce, myslí si, že
  už nemá nic. „Na regatu“ je navíc řada, kterou čtenář zná (klíč na
  regatu, QR na regatu, posádka na regatu). Na obrazovce vždy s regatou:
  *„Kapitán na Izolepu“*, v řádku *„kapitán na tuhle regatu“*. Rozhodne-li
  se proti mně, vznikne druhý časový slovník vedle „na regatu“ a lidé budou
  hledat rozdíl mezi „na dnešek“ a „na regatu“, který neexistuje.
- **G, „dočasný kapitán“ jen pro případ ze ZAVER ř. 243.** Nikdo nerozporoval.
- **Bod 7 shody platí i pro návrh 1-ergonomie (bod 5).** Jeho řádka
  *„Půjčená loď? Kapitán jen na dnešek“* porušuje obojí najednou. Znění:
  **„Půjčovní loď? Kapitán jen na tuhle regatu“** — padne-li v A varianta
  (b), pak **„Půjčovní loď? Jen QR na regatu“**.
- **„Půjčená“ na obrazovce ne, ani na přání 5-jachting** („na Orlíku se
  říká půjčená loď z půjčovny“). Souhlasím, že se to tak *říká*; slovo
  má ale v repozitáři už dva jiné významy (kamarád, kterému majitel loď
  půjčil — prihlaska/page.tsx ř. 208; loď půjčená na sezónu —
  `vstup-kapitana/5-jachting-kolo1.md` ř. 61–68) a náhradní loď by byla
  třetí. „Charter“ ne — v tom se s 5-jachting shodujeme.
- **D, firma se nesmí tvářit jako člověk.** Drží se to podmíněně:
  - **Půjčovna bez účtu (návrh 5-jachting):** stačí `Osoba` s názvem
    firmy, pole navíc netřeba. Slovo „půjčovní/půjčovna“ dodá obrazovka ze
    značky lodi, do jména se nepíše (jinak „půjčovní · Půjčovna Půjčovna
    Orlík“). Pozor ale na formulář: přihláška žádá *„Vyplň jméno i příjmení
    majitele“* (`Prihlasky.cs` ř. 200–201) a `Osoba` má obojí povinné.
    Firma pak skončí rozdělená na „jméno“ a „příjmení“; dnes to náhodou
    slepí `Jmeno + " " + Prijmeni` (`PoradiEndpoints.cs` ř. 164), ale
    každé řazení nebo zkrácení podle příjmení ji rozbije. Návrh: u lodi se
    značkou se název majitele zadává **jedním polem „Název půjčovny“**.
  - **Půjčovna s účtem jen pro čtení (3-ux, 7-psycholog):** jazykově nic
    navíc, jen roli nenazývat „majitel“ v textech, které slibují práva
    („majitel smí všechno, co kapitán“, `VazbaKLodi.cs` ř. 8–9). Na její
    obrazovce: *„Půjčovní loď {lod} — kdo ji kdy jel“*, žádné „Moje
    posádka“ ani „Posádka a telefony“ (`slovnik-kapitana.ts` ř. 53), protože
    posádku nemá.

## Kde jsme se shodli

- **Štítek „půjčovní“**, jen slovo, bez barvy (shoda 5, 2-design body 4–5).
- **„Půjčená loď“, „pronájem“, „nájemce“, „hostující“, „charter“ ne**
  (shoda 7; „charter“ doplňuji podle 5-jachting a PLAN ř. 1138).
- **Náhradní loď jiný pojem** (shoda 6): *náhradní* je vlastnost účasti,
  *půjčovní* vlastnost lodi.

## Nové, co vylezlo z cizích posudků

1. **Rodové tvary minulého času.** Moje věta z kola 1 (*„Na Izolepě jsi
   jel jako kapitán…“*) i věta 3-ux bod 6 (*„Regatu X jsi jel jako
   kapitán…“*) mají mužský tvar. Web ani appka dnes tvary „jsi jel / byl /
   vydal“ nepoužívají (grep `web/app`, `web/lib`, `app/src`: žádný nález),
   takže by to byl první text, který ženu kormidelnici osloví „jel“.
   Půjčovní loď si navíc půjčí kdokoliv, ne jen stálé posádky. Znění bez
   rodu (odpověď i na přizvání 7-psycholog k „tvoje role skončila“ —
   „role“ zní úředně, ať rozhodne on):
   - varianta (a): *„Kapitán lodi Ťuk na Izolepu — skončilo s regatou.
     Ťuk je půjčovní loď. Výsledky zůstávají.“*
   - varianta (b): *„Ťuk je půjčovní loď, QR na regatu platily do konce
     Izolepy. Výsledky zůstávají.“*
2. **Pole pro ročník už existuje a nikdo ho nezmínil.** `Prihlaska.MajitelJmeno`
   (`Serie.cs` ř. 120–121, „majitel platný pro tento ročník“) má přednost
   před osobou majitele a seriál vypisuje právě je (`PoradiEndpoints.cs`
   ř. 164). Název půjčovny tak může do seriálu bez nového sloupce; jen
   komentář říká „jméno a příjmení“, což pro firmu neplatí — opravit
   popis, ne model.
3. **G pro variantu (b): žádné nové slovo.** Kormidelník je v modelu
   i u stolu už vázaný na regatu (`Ucast.KormidelnikId`, karta prezence
   „Kormidelník“). Právo vydat posádce QR se nemá jmenovat rolí, ale
   úkonem v jeho appce: **„QR na regatu pro posádku“** (sjednoceno s
   `UKAZAT_QR_PRO_TELEFON`, `slovnik-kapitana.ts` ř. 62). Z jazyka tedy:
   (b) nestojí žádný nový pojem a holé „kapitán“ zůstane jednoznačné;
   (a) stojí jedno složené jméno, které musí nést „na regatu“ všude, kde
   se objeví, včetně notifikací a e-mailu. O A samotném nerozhoduji —
   je to argument, ne hlas.

## Podmínka

1. **Holé „kapitán“ jen pro trvalou roli.** Každý text o roli na jednu
   regatu nese „na regatu“ nebo jméno regaty — u stolu, v appce, v e-mailu
   i v hlášce `MaKapitana`. Při (b) slovo „kapitán“ u půjčovní lodi
   nepadne vůbec.
2. **Slova do `web/lib/slovnik-kapitana.ts` (a appkové kopie) dřív, než
   vznikne první obrazovka**, a `pronaj|nájemc|půjčen` do
   `ZAKAZANE_POSADKA` ve `web/testy/slovnik.test.ts` (ř. 184).
