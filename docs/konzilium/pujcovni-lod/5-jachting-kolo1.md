# 5-jachting — kolo 1

Pravidla cituji podle Závodních pravidel jachtingu (ZPJ, World Sailing
2025–2028, české vydání ČSJ). Kde jde o zvyk praxe a ne o předpis, píšu to.

## Co je dobře

1. **Kapitán jen na jednu regatu odpovídá pravidlu 46.** ZPJ 46 chce na palubě
   *odpovědnou osobu*, kterou určí ten, kdo loď přihlásil. U charteru loď na
   regatu přihlašuje nájemce, ne půjčovna, a odpovědnost za loď během
   pronájmu nese podle charterové smlouvy jeho skipper. Kapitánství, které
   platí právě na tu regatu a pak zanikne (bod 2), je přesně tahle odpovědnost.
   Stálé kapitánství by tvrdilo vztah, který v praxi neexistuje.
2. **Výsledky regaty s kormidelníkem (bod 3) jsou zvyk všech regat**, nejen
   charterových: ve výsledkové listině stojí loď, číslo plachty a
   kormidelník. Web to už dělá (`sekce-vysledky.tsx` ř. 109–111) a
   `Ucast.KormidelnikId` to nese (`Zavod.cs` ř. 757). Nic nového netřeba.
3. **Půjčovní loď je v evidenci celý rok se jménem a plachtou (bod 1).**
   Charterové lodě na Orlíku jsou sériové typy pevné délky, takže kategorie
   (Race / Nad7m / Pod7m podle délky a úpravy, `PLAN.md` ř. 75) se přes rok
   nemění. Celoroční přihláška v jedné kategorii tedy sedí i na ni.
4. **Body na loď jsou to, co Miloš dělá už dnes.** Sešit rozhodčího
   (`data/2026-poradi-rozhodci.json`) vede řádek po lodích, bez jediného
   jména kormidelníka nebo majitele. Rozhodnutí tedy nic nemění na praxi
   a `SerieTests` proti sešitu dál platí.
5. **Klíč na regatu už existuje** (`KlicLodi.ZavodId`, `PlatiDo`). Trasa
   charterové posádky tak padá za loď jen v okně regaty — v jachtingu je
   záznam trasy majetkem toho, kdo jel, ne lodi.

## Co je špatně

**1. Sešit rozhodčího půjčovní loď nedoloží ani nevyvrátí.**
- **Nález** — sešit má u lodi jen `lod`, `zastavky` s body a součty; sloupec
  kormidelník ani majitel v něm není. Doklad „tutéž loď jeli různí
  kormidelníci“ z něj vyčíst nejde. Nepřímá stopa: z 37 lodí ročníku jich
  12 jelo jedinou zastávku (Pod7m: Charlotte III, Varianta, Andante; Nad7m:
  ROSE, M1, Rio, MICINY, Claudie, SULA, HOGAN, Mabye, LIBERTÉ) a ani jedna
  nejela víc zastávek pod jinou posádkou, která by šla poznat. Že jde
  o charter, je **dojem**, ne fakt.
- **Proč to vadí** — Filip píše „poměrně častý jev“, ale v jediném skutečném
  podkladu ho nevidíme. Kdyby půjčovní lodě na Orlíku jezdily spíš jednou
  za rok s jednou posádkou, celá úprava cílí na vzácný případ a bod 6 rámce
  (výjimka pod rozbalovačem) by platil beze změny.
- **Návrh** — jedna otázka Milošovi: které z lodí v sešitu 2026 jsou
  z půjčovny a kolik zastávek každá jela s jinou posádkou. Odpověď rozhodne,
  jestli je půjčovní loď častá, nebo jen viditelná.

**2. Kdo převezme cenu za seriál, není nikde řečeno.**
- **Nález** — body sbírá loď (rozhodnuto), ve výsledcích seriálu stojí
  pod lodí majitel (`poradi/page.tsx` ř. 158). U půjčovní lodi to bude
  půjčovna. Návrh ani `PLAN.md` neříká, komu se při vyhlášení seriálu
  předá cena, když loď jelo pět posádek.
- **Proč to vadí** — v praxi si cenu odnáší posádka, ne firma. Když to
  propozice neřeší předem, rozhoduje se to na molu při vyhlášení, a to je
  zvyk, který končí protestem nebo uraženou posádkou. ZPJ 89 a 90 dávají
  podmínky soutěže do vypsání a plachetních směrnic — tam to patří.
- **Návrh** — do vypsání seriálu jedna věta: *„U půjčovní lodi se cena za
  seriál předává půjčovně; posádky, které ji jely, jsou ve výsledcích
  uvedeny u zastávek.“* Rozhodne Filip s Milošem; aplikace jen ukáže, co
  vypsání řekne.

**3. Řádek půjčovní lodi v seriálu: majitel ano, kormidelníci ne v řádku.**
- **Nález** — bod 4 nechává otevřené, co se ukáže. Zvyk seriálů, kde se
  body počítají na loď (keelboatové seriály, ORC), je: loď, číslo plachty,
  majitel nebo přihlašovatel. Kormidelník se uvádí u jednotlivé regaty.
- **Proč to vadí** — pět jmen v řádku na šířce telefonu se nevejde a navíc
  by říkalo, že seriál jeli ti lidé — přitom body patří lodi. Prázdný řádek
  bez majitele zase vypadá jako chyba v datech.
- **Návrh** — v řádku loď a pod ní místo majitele „půjčovna X“ (s tím
  slovem, aby bylo jasné proč se jména mění). Kdo kterou zastávku jel, je
  vidět po rozkliknutí buňky zastávky, kde už kormidelník je
  (`Ucast.KormidelnikId`). Tvar nechám 2-design.

**4. Majitel je osoba, půjčovna je firma.**
- **Nález** — `Lod.MajitelId` je povinný odkaz na `Osoba` (`Lod.cs`
  ř. 70–71). Půjčovna je s. r. o. nebo živnost. Buď se do ní zapíše
  jednatel jako osoba (a ve výsledcích stojí jeho jméno místo firmy), nebo
  vznikne „osoba“ s názvem firmy.
- **Proč to vadí** — ZPJ 75 přihlašuje loď člen klubu nebo klub sám; firma
  přihlašovatelem není. Ve výsledcích seriálu ale čtenář chce vidět značku
  půjčovny, ne jméno jednatele, které mu nic neřekne. A jednatel s účtem
  jako majitel zavře *Kapitána u stolu* (`KapitanUStolu.cs` ř. 73–74), což
  rozbije bod 2 návrhu.
- **Návrh** — půjčovna zapsaná jako `Osoba` s názvem firmy a **bez účtu**.
  Ve výsledcích stojí firma, odpovědná osoba na regatu je vždy kapitán od
  stolu a cesta *Kapitán u stolu* zůstane otevřená.

**5. Náhradní loď (bod 5) je jiný problém, ne tentýž.**
- **Nález** — u půjčovní lodi je loď stálá a posádka se mění; u náhradní
  lodi je stálá posádka a mění se loď. Podle rozhodnutí „body na loď“ by
  body z náhradní lodi šly její přihlášce, ne vlastní lodi posádky. Navíc
  charterová loď bývá jiný typ a jiná délka — klidně i jiná kategorie.
- **Proč to vadí** — v praxi o náhradě lodi rozhoduje závodní komise podle
  plachetních směrnic (zvyk vzorových SŘ World Sailing: výměna lodi nebo
  výstroje jen se souhlasem komise). Kdyby to aplikace řešila stejným tokem
  jako půjčovní loď, převáděla by body mezi kategoriemi bez rozhodnutí
  rozhodčího.
- **Návrh** — teď neřešit. Výchozí stav: body jdou lodi, která jela (souhlasí
  s Filipovým rozhodnutím). Převod na vlastní přihlášku jen jako zapsané
  rozhodnutí rozhodčího a jen ve stejné kategorii — samostatné zadání.

**6. Častost mění umístění volby, ne model.**
- **Nález** — závěr posádky na regatu (`ZAVER.md` ř. 243) dává dočasného
  kapitána pod rozbalovač, protože je to výjimka u **cizí** lodi. Půjčovní
  loď ale dočasného kapitána potřebuje pokaždé.
- **Proč to vadí** — kdyby se značka „půjčovní“ neukázala u prezence, Miloš
  by u každé charterové lodi lovil rozbalovač — u lodi, kde je to pravidlo.
- **Návrh** — u lodi se značkou „půjčovní“ je *Kapitán na tuhle regatu*
  hlavní úkon jejího řádku; u ostatních lodí zůstává pod rozbalovačem.
  Závěr se tím nemění, jen se uplatní na řádek, kterého se týká.

## Co bych potřeboval vědět

- **Filip / Miloš:** které lodi sešitu 2026 jsou z půjčovny a kolikrát jely
  s jinou posádkou (bod 1)? A komu se předá cena za seriál (bod 2)?
- **Filip:** má na Orlíku půjčovna více lodí stejného typu (flotila)? Pak
  hrozí záměna lodí mezi posádkami a rozhoduje číslo plachty — 9-rizika.
- **3-ux:** kdo nastaví značku „půjčovní“, když loď přihlásí sám nájemce
  dřív, než ji správce označí? Nehrozí, že nájemce skončí jako majitel
  (srov. `vstup-kapitana/5-jachting-kolo1.md` bod 5)?
- **4-jazyk:** „půjčovní loď“ ano; „charter“ v textech webu ne — na Orlíku
  se říká „půjčená loď z půjčovny“. Souhlasíte?

## Čeho se nedotýkám

- Bodování na loď — rozhodl Filip, neotvírám.
- Vzhled řádku v seriálu a v listině prezence — 2-design.
- Počet kroků u prezence — 1-ergonomie.
- Zánik klíčů, vazeb a přístup předchozí posádky k trase — 9-rizika.
- Přesná slova u prezence a slovník — 4-jazyk.
