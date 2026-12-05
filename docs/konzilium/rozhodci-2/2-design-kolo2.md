# Vizuální design — kolo 2 (druhý běh)

Opravy maket ze zápisu moderátora (kontrast, paleta, kostra M) beru bez
námitky. Pravidla 1–6 beru také, pravidlo 3 je moje.

## Kde ustupuju

**S4 — otázky k aplikaci.** Přijímám tlumený oddíl *Mimo pohár* pod úkoly
od 1-ergonomie, 3-ux a 7-psychologa. Argument 7-psychologa mě přesvědčil:
večerní seznam nemá přidávat vinu, a otázka schovaná v patě se snadno
přehlédne. Moje obava byla, že se do úkolů vrátí šum. Řeší ji tvar
oddílu, ne jeho místo:
- jeden řádek textu v `tlumeny`, žádná karta, rámeček ani plné tlačítko;
- mimo počítadlo *Co teď · N* i mimo odznak v levém sloupci;
- pod posledním úkolem a pod sloupcem *čeká na druhého*, nikdy mezi nimi;
- při výpadku načtení stejně jako dnes červený pruh (chyba smí být červená).

## Kde držím

**S7 — slovník poháru: souhlas, je to upřesnění bodu 9, ne jeho otevření.**
Zapadá to do mapy pěti stavů, a to jako **tři řady se společnými barvami**,
ne jako nové barvy. Řada říká, o čem stav mluví (pohár, regata, výsledky).
Barva říká jen, kdo je na tahu. Rozpracování mého nálezu 4:

| Význam (barva) | Pohár | Regata | Výsledky |
|---|---|---|---|
| čeká na tebe (`pozor`, oranžová) | čeká na schválení | čeká na zapsání | — |
| čeká na druhého (tlumená, čárkovaná) | vrácená k doplnění | zapsaná (čeká na prezenci) | předběžné |
| v pořádku (zelená) | v poháru | po prezenci | — |
| platí venku (`voda`) | — | — | uznané |
| mimo hru (šedá, plná) | odmítnutá · deaktivovaná | odhlášená · vyloučená | zrušená |

*Host*, *obnova* a *předání* jsou druh, ne stav. Mají obrysový štítek bez
barvy (kolo 1, bod 4).

K tomu dvě pravidla pro stavbu:
1. **Barva patří stavu, ne divákovi.** *Předběžné* je pro rozhodčího
   práce a pro kapitána „ještě neplatí“. Kdyby se barva řídila tím, kdo
   se dívá, rozhodčí a kapitán by při telefonátu (R4) viděli tutéž věc
   každý jinou barvou. Že je něco na tahu rozhodčího, řekne Co teď a
   počítadlo, ne pilulka.
2. **Řady se na jedné obrazovce nemíchají bez jména řady.** R06-M dnes
   píše „V poháru *zapsaná*“ vedle „čeká na zapsání“ na regatu. Kde se
   potkají obě, má štítek předponu (*Pohár:* / *Jarní vítr:*) nebo vlastní
   sloupec. Barva sama je nerozliší a rozlišovat nemá.

Každá z pěti barev potřebuje světlou i tmavou hodnotu ≥4,5:1 (dnešní
žlutá #e0b04f má na bílé 2,00). Proto `pozor-pismo` #a05d00 / `pozor`
#e8a33d, ne nová žlutá.

**S8 — zrušení a odklad podle stavu rozjížďky: přijímám syntézu.** Doplňuju
tři věci z hierarchie, nic z pravidel:
- **Odložit není červený.** AP se dá stáhnout, nevratné je až zrušení
  po startu. V panelu je *Odložit* neutrální dlaždice. Červená je jen
  tlačítko ve druhém klepnutí *Zrušit* a nese jméno vlajky: *Ano, zrušit
  — N nad A* (1-ergonomie). Nápis navíc říká, co se stane, podle volby
  konce dne (7-psycholog). Obojí se vejde: dva řádky na tlačítku 56 px.
- **Stejné místo, jiné slovo.** Dlaždice *Odložit* a *Zrušit* stojí
  v panelu na **jednom** místě a mění nápis podle stavu. Nad pruhem stojí
  *před startem* / *po startu · 11:00:00* písmem `text`, ne `tlumeny`.
  Palec tak jde pořád na totéž místo a slovo ho zastaví.
- **Vlajky dolů a bez předvolby.** Výběr N / N nad H / N nad A (AP …)
  dát pod větu následku, ne nahoru (1-ergonomie: dnes y 167–370). Všechny
  tři volby stejně těžké, žádná zvýrazněná před klepnutím.

Chybí mi jen to, že R09-A-Panel a R23-A-* mají dnes *Zrušit rozjížďku*
s červeným okrajem už na první úrovni a před startem. Opraví to tatáž
syntéza a pravidlo 3.

## Kde jsme se shodli

- **S2** — je to otázka faktu, hlasuju až podle čísla od 3-ux a 9-rizika.
  Z designu jen podmínka pro případ dvou úkonů: *Jedeme do přístavu* je
  hlavní (plné) a *Uzavřít závodní den* obrysové se větou „telefony
  přestanou posílat polohu“. Stejně to chce 4-jazyk, aby nesplynul
  s *Otevřít závodní den*. Pro případ jednoho úkonu nic nenamítám.
- **S1** — syntéza (b) + (c) + (d) se nevylučuje, ale věcně je to obor 3,
  5 a 9. Z designu: stav velení je na obou telefonech pilulka se jménem
  (*velíš ty* / *velí Tomáš Dvořák* / *předává se — čeká na potvrzení*),
  vždy se slovem, nahoře na stejném místě jako dnes.
- **Pravidlo 2** (*Zavolat {jméno}* ≥44 px na T) a **pravidlo 1**
  (potvrzení mimo plochu prvního klepnutí) beru.
- **Nové scénáře a zařízení** — beru všechny. Světlý web (T) a tmavá
  appka (A) jsou z mého kola 1 a pro mapu stavů jsou nutné (viz Podmínka).
- **S3, S5, S6, S9, S10, S11** — mimo můj obor, nevyjadřuju se.

## Nové, co vylezlo z cizích posudků

1. **Oprava výsledků má tři slova** (4-jazyk: *v opravě* · *opravuje se* ·
   *opraveno*). V mapě je to jeden stav řady Výsledky. Navrhuju *opravuje
   se* jako „čeká na druhého“ (tlumený, čárkovaný) a venku k němu řádek
   pruhu podle `uznani-pruh.ts`. Hotová oprava není stav, je to řádek
   s časem, jak navrhuje 4-jazyk. Bez barvy navíc.
2. **„Neaktivní“ proti „deaktivovaná“** (4-jazyk, R06). Jestli zvítězí
   *deaktivovaná*, je to „mimo hru“, šedá plná. V R06-T je dnes *neaktivní*
   tlumeným textem bez pilulky, takže se z mapy vytrácí. Stav má mít
   pilulku vždycky.

## Podmínka

Mapa stavů jako **jedna tabulka** pro tři řady (pohár, regata, výsledky)
s pěti barvami, ke každé světlá i tmavá hodnota ≥4,5:1 změřená na pilulce.
Barva se řídí stavem, ne divákem. Je hlídaná testem vedle `slovnik.test.ts`
a nakreslená aspoň na jedné světlé T a jedné tmavé A maketě. Bez toho
podpis nedám, protože dnešní makety dokazují mapu jen v jednom režimu
ze tří.
