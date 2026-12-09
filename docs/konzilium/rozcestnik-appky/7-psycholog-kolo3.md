# psycholog — kolo 3

## A3

**Držím (N): do řízení vede jen dlaždice *Velím regatě*.** Měření y nechávám
na `1-ergonomie` a `9-rizika`, kterým patří. Přidávám dva argumenty, které
z čísla nevyplynou.

1. **Přepínač režimu na místě, kde se pak objeví hlavní úkon, je typická
   past chyb módu, i když se pásma nepřekrývají.** Po klepnutí na *Řídit*
   se obrazovka přestaví a čeká se na odezvu. Člověk, který nevidí okamžitou
   změnu, klepne znovu do téže oblasti; Filip to u *Spustit* popsal sám:
   „vypadalo jako nefunkční… a rozhodčí to zmáčkne podruhé"
   (`odpocet.tsx:1514–1517`). Druhé klepnutí nemíří tam, kde stálo tlačítko,
   ale tam, kam se v tu chvíli dívá oko, tedy na nové velké tlačítko nahoře.
   Měření, že se pásma nepřekrývají, tohle riziko zmenší, nezruší. Proto
   bych (Ř) nepustil ani při kladném měření bez Filipova výslovného ano.
   (T) je dál od panelu, ale `2-design` správně říká, že udělá ze čtení pult.
2. **(N) zachovává signál, o který jsem v kole 2 přišel.** Štítek jsem pustil
   pod podmínkou, že řízení bude vzácné a vždycky úmyslné (`7-psycholog-kolo2.md`,
   *Podmínka*). Vstup ze čtenářské obrazovky je méně úmyslný než volba na
   rozcestníku, kde nadpis zní „co teď budeš dělat". Na rozcestníku si člověk
   vybírá práci; na čtenářské obrazovce řeší, co čte, a řádka „Řídit"
   je odbočka uprostřed jiné myšlenky.

Cena (N) je **3 klepnutí jednou za den** (tečky → Domů → Velím;
`1-ergonomie-kolo2.md`), a to jen velitele, který odbočil do čtení
před vyhlášením. Podle `5-jachting` se zpátky už nevrací. Za tu cenu se
nevyplatí přidat prvek do kotvového souboru.

Chce-li Filip (Ř) nebo (T), pak jen při `veliTady` ∧ okno, slovesem podle A9.

## A9

**Velet, a do UI nepustit slovo „řízení".** Argument z mého oboru je
konzistence uvnitř systému. Člověk se učí jazyk rozhraní z toho, co v něm
vidí, ne z ČSJ. Appka už má *Velím regatě*, *velíš ty*, *Převzít velení?*
(`4-jazyk-kolo2.md`). Druhé sloveso pro tentýž stav nutí člověka přemýšlet,
jestli „řídit" a „velet" nejsou dvě věci, a pod tlakem si tu otázku položí
právě ve chvíli, kdy na to nemá čas. Rozhodčí slovu *velet* rozumí
(`5-jachting-kolo2.md`), takže přesnost pochopení neutrpí. Sahat kvůli
přejmenování na `velíš ty` v kotvě nedoporučuji: změna slova, na které je
člověk naučený, sama o sobě nedůvěru vyrábí („změnilo se něco?").

## B6

**Odpověď na `stavJs`: popis Účtu chybu neunese. Normální stav do popisu,
chybový stav jako vlastní řádek, který se rozsvítí jen při chybě.**

`stavJs` nese nouzové spuštění, připravenou a odmítnutou aktualizaci
a chybu kontroly (`kebab.tsx:66–77`). Problém je ve tvaru, ne v tom, kam
se to dá:

- **Popis je místo, které oko přeskakuje.** Šedá druhá řádka 13 pt `tlumeny`
  pod jménem (`2-design-kolo1.md`, bod 3) je přesně ta vrstva, kterou lidé
  při čtení nabídky vynechávají. Chybový stav v ní je chyba, kterou nikdo
  neuvidí.
- **Řádek, který vypadá pořád stejně, přestanou lidé číst** (slepota vůči
  bannerům). Dnešní řádek s verzí má cenu, jen když se změní; 360 dní v roce
  říká totéž, takže 361. den, kdy hlásí nouzový start, ho nikdo nečte.
  To je argument i proti „nechat řádek, jak je" (`9-rizika`, `4-jazyk`).
- Signál, který se objeví jen při problému, je nejsilnější tvar upozornění,
  jaký nabídka má. Stejný vzor už drží *Nová verze appky* a *Ukončit ukázku*.

Tvar: verze v popisu *Účet a nastavení* („balíček 19") jako dosud domluveno;
při nouzovém spuštění, chybě kontroly nebo odmítnuté aktualizaci **řádek
nahoře vedle *Nová verze*** ve `vystraha`, větou o následku, ne o technice:
„Appka běží na starší verzi — otevřít" místo „nouzové spuštění". Řeč
vývojáře patří do Účtu (`4-jazyk`, `8-pr`). Diagnostika, o kterou se bojí
`9-rizika`, tak zůstane vidět bez hledání. Odmítnutá aktualizace je volba
člověka, ne chyba; ta smí zůstat jen v popisu.

## B7

**(K) teď, (J) jako navazující práce. Chybová věta v téhle změně povinně.**

(J) je pro posádku pod tlakem nejlepší: jeden vstup, žádná volba,
a náhradník u mola má do odplutí minuty (`5-jachting-kolo2.md`). Je to ale
zásah do přihlášení a zeštíhlení nabídky by se na něm zbytečně zdrželo.
(K) mezitím drží cestu a díky stavu (B1) ji fanoušek ani přihlášený nevidí.

Bez ohledu na variantu ale v téhle změně musí odejít **„Kód neplatí" u kódu,
který platí** (`mam-kod.tsx:93`). Po zeštíhlení vede na *Mám kód* jediné
viditelné tlačítko, *Přihlásit*, takže tam posádka s QR od kapitána klepne
častěji než dnes. Appka, která o platném kódu tvrdí, že neplatí, učí člověka,
že jí nemá věřit. Stačí druhá věta v chybě (`4-jazyk-kolo2.md`, B3):
„Máš pozvánku od kapitána? → Klíč k lodi."

## B8

**Držím: v tečkách jen tehdy, když telefon vysílá, a jménem podle vypínače.**

K `5` a `9`: vypínač na `/zavodnik` stačí jen tomu, kdo na `/zavodnik` je.
Vysílání běží jako úloha na pozadí (`lib/tracker/uloha.ts`), tedy i když
se posádka dívá na výsledky, a odtud cestu k vypnutí nemá. Pocit, že mě appka
sleduje a já nevím, jak to zastavit, je z celé appky nejrychlejší cesta ke
ztrátě důvěry (`8-pr-kolo2.md` to popisuje jako recenzi). Řídit si to musí
jít odkudkoliv, kde člověk zrovna je, a to je jedině nabídka.

Jméno přijímám od `4-jazyk`: řádek vede na vypínač, tak se jmenuje
**Vysílání polohy**, hodnota vpravo „běží" ve `voda`, stejně jako
*Ukončit ukázku*. Tím jedna věc má jedno jméno a *Záznam trasy* zůstane
trase v Účtu.

## B10

- (b) **plné *Přihlásit* nechat:** Filip ho v terénu nenašel, když nebylo
  vidět (`ROZCESTNIK.md`, *Přihlášení je vidět*), a to, že se něco dá
  najít, je pro nováčka víc než klid.
- (c) **pilulku „velíš ty" v `text` přijímám** jako náhradu štítku, který
  jsem pustil: je to znak, který v hlavičce už je, jen zřetelnější, bez
  nového prvku (`2-design-kolo2.md`).
- (e) **pro:** řádek vedoucí na obrazovku, kde člověk je, vyvolá otázku
  „stalo se něco?", když se po klepnutí nic nezmění.

## Co nesmí spadnout pod stůl

Proužek *UKÁZKA — NIC SE NEODESÍLÁ* musí po přesunu ukázky do Účtu zůstat
na každé obrazovce, i v řízení, jinak člověk neví, jestli jede naostro.
A běžící vysílání polohy musí jít vypnout z nabídky, ať je člověk kdekoliv.
