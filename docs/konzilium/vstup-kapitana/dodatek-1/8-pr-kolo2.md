# PR a marketing — dodatek 1, kolo 2

## Kde ustupuju

**D — hlas pro pozvánku nahoře na *Sledování* (1-ergonomie), ne pro dlaždici.**
V kole 1 jsem tvrdil, že dlaždice *Jezdím pohár* rozsvítí rozcestník, protože budou dvě. To
neplatí. `kamRovnou` sledování do počtu nebere (`rozcestnik.ts:155–157`), takže jediná dlaždice
nad podlahou by každého, kdo appku spustí, poslala rovnou do přihlášky. Fanoušci jsou v appce
většina a platili by to při každém spuštění, zatímco závodník pozvánku potřebuje jednou.
„Vědomá výjimka“ z pravidla (2-design) by přidala pravidlo. Pozvánka v *Sledování* ho
nepřidá. Za PR podmínky, aby pozvánka splnila to, co jsem chtěl od dlaždice:
- stojí **na první obrazovce nahoře jako karta s plným tlačítkem**, ne šedý řádek:
  *„Jezdíš pohár? Přihlásit loď do poháru 2027“* (slovník závěru, bod 6);
- tutéž větu má *Mám kód* nad polem pro kód („Ještě nemáš účet?“, 1-ergonomie 3);
- zmizí po přihlášení a s koncem ročníku, stejně jako výzva na webu (závěr, bod 7).

**C — beru bezpečnou cestu 9-rizik.** Kód k účtu v `orlickypohar://…?kod=` může odchytit
cizí appka (9-rizika 5). Pro mě rozhoduje jedno plné tlačítko a žádné opisování. Obojí jde
splnit, i když v odkazu nebude žádné tajemství.

## Kde držím

**C — jedna cesta, 1–2 K, bezpečná. Párování vždy začíná v appce:**
1. **Kapitán začne v appce (A1):** karta *Přihlásit loď* → appka vyrobí tajemství a otevře
   `/prihlaska` v systémové auth session → formulář → web vydá kód vázaný na otisk a vrátí
   ho do appky → appka je přihlášená. **0 K navíc za návrat.**
2. **Kapitán začne na webu (UC7, QR v klubovně, obyčejný prohlížeč):** na konci plné
   *Otevřít appku* (`orlickypohar://napojit`, **bez kódu**). Appka spustí tutéž vázanou cestu,
   systémový prohlížeč už je na webu přihlášený, takže stačí jedno *Pokračovat*. **2 K.**
   Kdo appku nemá, uvidí místo toho *Stáhnout appku*. Po instalaci ho první obrazovka vede
   přes kartu z bodu D (*Už máš účet? Přihlásit se*) toutéž cestou.
- Odkaz z bodu 2 nenese nic, co by se dalo zneužít, takže odchycení nevadí. Kód na opsání
  a QR zůstávají jen pro druhý přístroj (`mam-kod.tsx`).
- Podmínka (3-ux, 9-rizika): systémový prohlížeč sdílí přihlášení s webem. Kde nesdílí,
  jedno přihlášení heslem navíc, nikdy kód.

**G — iPhone. Text se řídí rozhodnutím Filipa, ne nadějí.**

| Kde | Je-li appka pro iPhone | Není-li |
|---|---|---|
| cedule | o appce ani slovo — appka je pruh „mimo stůl“ | totéž |
| lístek *Ukaž u stolu* | o appce ani slovo | totéž |
| konec přihlášky | jedno *Stáhnout appku*, odkaz rozhodne podle telefonu | Android: *Stáhnout appku*; iPhone (podle prohlížeče): „Appka pro iPhone zatím není. Závodíš normálně — jen tvoji loď neuvidíme na mapě.“ |
| `/appka` | první věta pro závodníka (kolo 1, bod 3) | totéž a „Pro iPhone zatím ne“ **bez** věty „web je plnohodnotná náhrada“ (`appka/page.tsx:147–153`), protože polohu web neposílá |
| pozvánka v appce (D) | — | — (kdo appku má, má Android) |

- Věta „závodíš normálně“ platí, **jen pokud loď bez polohy smí jet a body dostane**. To musí
  potvrdit 5-jachting nebo Miloš. Jinak: „…polohu tvé lodi domluvíš s rozhodčím“ (4-jazyk 5),
  věta, která nic neslibuje.
- Cedule iPhone nejmenuje v žádné variantě: fronta řeší přihlášku, ne appku. Cedule tak
  nezastará, až appka pro iPhone vyjde.

**Text cedule (shoda 8), sjednocený z 2-design 3 a 4-jazyk 3:**
- nadpis: **„Jedeš dnes poprvé? Načti a vyplň loď ve frontě.“**
- menším: „Už jsi přihlášený? Ukaž u stolu lístek z Moje lodě.“
- „Do poháru nechceš, jen dnes? Řekni u stolu.“
- pod QR krátká adresa `/prihlaska` a Wi-Fi klubovny, pokud ji Filip pustí.

## Kde jsme se shodli

Shoda 1–9 platí bez výhrad. K bodu 8 jedna drobnost z 9-rizik 7: cedule u vchodu může
být bez QR (věta a krátká adresa), QR patří na stojánek u stolu a k frontě, kde na něj
někdo vidí. Přelepený QR je nejhorší, co se může v klubovně stát s dojmem.

## Nové z cizích posudků

1. **Online cesta nesmí vypadat pomaleji než klubovna** (7-psycholog 6). U stolu je loď
   schválená hned, online čeká na rozhodčího. Když se to rozkřikne, lidé začnou chodit rovnou
   do klubovny a fronta naroste právě kvůli fofru. PR odpověď:
   - lednová výzva a konec online přihlášky řeknou výhodu: *„Na regatě u stolu jen ukážeš
     telefon.“*;
   - fronta musí vidět, že předem přihlášení projdou za pár vteřin (1-ergonomie: 6–8 s).
     Pomůže řádek na ceduli z bodu výš.
2. **Lístek *Ukaž u stolu*** (2-design 2, 9-rizika 2, 4-jazyk 4) je zároveň nejlepší
   „reklama“ ve frontě: lidé vidí, co mají mít v ruce. Podporuji, aby ho ukazovala i karta
   předem přihlášené lodi v *Moje lodě* a v appce, ne jen konec samoobsluhy.
3. **Limit na IP na nárazy** (9-rizika 3, shoda 9) je pro mě podmínka cedule: QR, který
   v sobotu ráno vrátí chybu deseti lidem za sebou, poškodí pohár víc než žádný QR.

## Podmínka

1. **Než se poprvé vytiskne konec přihlášky pro iPhone, `/appka` nebo cedule:** rozhodnutí
   Filipa o iPhonu a potvrzení, že loď bez polohy závodí normálně. Do té doby texty jen
   ve variantě, která nic neslibuje.
2. **QR v klubovně až ve chvíli, kdy samoobsluha klubovnou projde:** limit na nárazy, Wi-Fi
   nebo signál ověřené na místě a lístek *Ukaž u stolu*. Jinak QR pošle frontu zpátky
   ke stolu.
