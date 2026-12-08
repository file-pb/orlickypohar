# 7-psycholog — kolo 1

Z kódu, ne z prohlížeče. Co člověk po kroku ví a čemu věří; 390 pt neměřím.

## Co je dobře

- **Karta závodníka kotví „za koho posílám“ na jménu a čísle plachty lodi
  podle klíče** (`zavodnik.tsx` ř. 267–291). Je to správná otázka i správný
  zdroj: server zakládá trasu podle klíče a karta ukazuje totéž. Na tuhle
  kotvu se dá navázat i host.
- **Vratné a nevratné jsou rozdělené podle toho, kdo je udělá.** Odepnout se
  člověk může sám a klíč zůstane. Natrvalo odebírá jen kapitán (`klic.ts`
  ř. 118–131, `klic.tsx` ř. 129–146). Člověk má kontrolu a nezávisí na tom,
  jestli na něj kapitán nezapomene.
- **Chyba pozvánky říká, co dělat dál, ne co se pokazilo:** „Potřebuješ novou
  od kapitána“ (`klic.tsx` ř. 76). Kdo neví, jak dál, má jednoho člověka, za
  kterým jít.
- **Web `/klic` odpovídá na otázku, kterou si člověk opravdu klade:** „Máš
  appku? / Nemáš appku?“ (`web/app/klic/page.tsx` ř. 43–58). QR z foťáku
  nekončí ve slepé uličce.
- **Odebrání člověka i telefonu má dvě klepnutí a větu o následku**
  (`moje-lode/page.tsx` ř. 341, 373). Kapitán ví, co ztrácí, dřív než to
  ztratí.

## Co je špatně

### 1. Sken pozvánky mlčky přepíše loď a staré lodi nic neřekne
- **Nález** — Odkaz z QR se uplatní sám, bez otázky (`klic.tsx` ř. 91–98).
  Nový klíč přepíše starý (`klic.ts` ř. 92–96). Potom obrazovka ukáže jen
  novou loď, o předchozí ani slovo (`klic.tsx` ř. 105–113). Starý klíč na
  serveru dál platí („na lodi zůstane platný“, ř. 144–146), takže kapitán A
  dál vidí telefon v seznamu jako svůj (`moje-lode` ř. 350–358).
- **Proč to vadí** — Sken je jediná chvíle, kdy člověk dává pozor. Pak
  telefon schová do kapsy. Kdo byl stálou posádkou A a naskenoval QR od B,
  nedostane žádnou informaci, že přestal posílat za A. Kapitán A věří, že
  má telefon na palubě, protože ho vidí v seznamu. Je to přesně Filipův
  případ v opačném směru, tedy trasa za špatnou loď a nikdo to neví.
  Regatový klíč tuhle past zdědí, když potvrzení po skenu bude jen nová
  loď.
- **Návrh** — Po každém skenu ukázat větu s **oběma loděmi a koncem**.
  Regatový klíč: *„Do konce regaty Orlík (ne 13. 12.) posíláš za B. Potom
  zase za A.“* Ten je vratný sám od sebe, takže bez dotazu. Stálý klíč jiné
  lodi přes stálý klíč: **jedno potvrzení předem**, protože vrátit se k A
  jde jen přes novou pozvánku. *„Telefon teď posílá za A. Po skenu bude
  posílat za B a za A už ne.“*

### 2. „Moje regata“ tvrdí člověku bez klíče, že jeho loď nejede
- **Nález** — Telefon bez klíče a den bez regaty dostanou schválně jednu
  větu: *„Dnes tvoje loď nikde nejede. Klíč k lodi vydá kapitán.“*
  (`zavodnik.tsx` ř. 116–124, `api.ts` ř. 892–895). `/lod/dnes` jde jen
  podle klíče, bez klíče vrací 401 (`ZavodnikEndpoints.cs` ř. 37).
- **Proč to vadí** — Člen stálé posádky, který se přidal kódem, má účet
  i roli, ale klíč nemá. V den regaty si přečte, že jeho loď nejede, a to
  je nepravda. Host bez skenu je v nejistotě přesně v tu chvíli. Věta mu
  řekne „nejede se“ místo „naskenuj“. Kdo jednou chytí appku na nepravdě,
  přestane věřit i kartě „za koho posílám“. Odporuje to bodu 9 závěru
  `posadka-na-regatu` (každý stav neposílání má vlastní větu).
- **Návrh** — Dvě věty. Bez klíče: *„Tenhle telefon za žádnou loď
  neposílá. Naskenuj QR od kapitána lodi, se kterou dnes jedeš.“* Při 204:
  *„Dnes A nikde nejede.“*

### 3. Dva výsledky pod jedním nadpisem, každý tváří jako hotovo
- **Nález** — Na webu mají obě větve nadpis *Přidat do posádky*
  (`moje-lode` ř. 535, 551, 565). Kód dá roli a „uvidí loď u sebe v appce“
  (ř. 541), telefon nepáruje. Pozvánka telefon páruje, do posádky nepřidá
  (v seznamu je „telefon“, ř. 353). Stránka `/pripojeni` musí rozdíl
  vysvětlovat odstavcem (`pripojeni/page.tsx` ř. 56–57).
- **Proč to vadí** — Člověk drží v hlavě jednu věc: „jedu na A“. Po prvním
  úkonu má pocit, že je hotovo, a druhý neudělá. Ze stálé posádky s kódem
  je pak člověk z bodu 2, který věří, že telefon posílá. Kapitán ze stejného
  nadpisu nepozná, který z těch dvou stavů vyrobil. (Že to stránka musí
  vysvětlovat, je dojem z textu, neměřil jsem to.)
- **Návrh** — Člověk má vidět **jeden úkon**: jeden sken od kapitána, který
  udělá, co jde (klíč vždy, roli jen u účtu). Kdyby zůstaly dva, ať každý
  výsledek řekne, co **neudělal**: *„Loď vidíš v appce. Polohu za ni tenhle
  telefon zatím neposílá.“*

### 4. „Mám kód“ v appce posílá kapitánův kód na špatné místo
- **Nález** — V nabídce stojí vedle sebe *Mám kód* a *Klíč k lodi*
  (`nabidka.ts` ř. 42–43). *Mám kód* je klíč k **účtu** (`klic-uctu.ts`),
  ne kód *Přidat se do posádky*. Ten se v appce zadat nedá vůbec, v `app/src`
  je jen ve `schema.d.ts`. Zadání ho mylně klade do `mam-kod.tsx`. Kdo opíše
  šestimístný kód od kapitána, dostane *„Zadej kód ze svého účtu na webu“*
  (ř. 79). Kdo naskenuje QR klíče lodi, tomu hledáček cizí QR mlčky přeskočí
  a běží dál (ř. 110–118), pokud délka nesedí na 8. Délku kódu pozvánky ke
  klíči jsem neověřoval. Při shodě by přišlo „Kód neplatí“.
- **Proč to vadí** — Jméno *Mám kód* přesně odpovídá tomu, co člověk drží
  v ruce. Appka ho pak pošle na web k účtu, který host mít nemusí, nebo
  mlčí. Hledáček, který nereaguje, čte člověk jako vadný QR nebo vadný
  telefon, ne jako špatnou obrazovku. Jde za kapitánem a ten mu vystaví
  nový, stejně „vadný“ kód.
- **Návrh** — *Mám kód* pozná každý kód naší appky a řekne, kam patří:
  adresa `/klic` znamená *„Tohle je klíč k lodi“* a přepne na `/klic`.
  Šest znaků znamená *„Kód od kapitána se zadává na webu“* a dá odkaz.
  Nemlčet.

### 5. Jeden stav telefonu má pět jmen
- **Nález** — Appka `/klic`: *Odepnout se ze sledování*, „odepnutý“.
  Appka `/lode/[lod]`: *Vypnout sledování*, „Sledování vypnuté“. Web:
  *Vypnout posílání polohy*, „neposílá polohu“. Karta závodníka:
  *Pozastavit vysílání*, „Vysílání pozastaveno“, které na serveru odepne
  tentýž klíč (`zavodnik.tsx` ř. 56–62).
- **Proč to vadí** — Kapitán řekne „zapni si posílání“ a člen ho na svém
  telefonu nenajde. Kdo si „pozastavil vysílání“, nepozná, že kapitán vidí
  „neposílá polohu“, a že jde o totéž. Pět slov vypadá jako pět přepínačů
  a člověk pak neví, který vypnul. „Sledování“ navíc zní jako dohled. Filip
  se tomu už jednou vyhnul (`zavodnik.tsx` ř. 123).
- **Návrh** — Jedno sloveso všude: *posílat polohu* (zapnout / vypnout
  posílání polohy). Jaké slovo to bude, ať rozhodne 4-jazyk. Já trvám na
  tom, aby bylo jedno.

### 6. „Poslat odkaz do telefonu“ nic neposílá
- **Nález** — Tlačítko `moje-lode` ř. 600 ukáže QR (ř. 555–558), nic neodešle.
- **Proč to vadí** — Kapitán klepne doma u počítače a myslí si, že člen
  odkaz dostal. Na molu pak člen nemá nic. Kapitán to přičte appce, ne
  sobě, a přestane jí věřit.
- **Návrh** — *Ukázat QR pro telefon*.

### 7. Konec hostování nemá svědka
- **Nález** — Závěr `posadka-na-regatu` říká, že se regatový klíč „sám
  zruší“. Kapitán B ani host to dnes nemají kde vidět. Seznam kapitána nese
  jen „poloha naposled …“ (`moje-lode` ř. 354–358).
- **Proč to vadí** — Co se má samo ukončit a není vidět kdy, to kapitán
  ukončí ručně, nebo ze strachu vůbec nevydá. Host druhý den neví, za koho
  posílá. (Dojem, podložený jen tím, jak se lidé chovají k neviditelným
  lhůtám.)
- **Návrh** — U hosta všude datum konce: v kapitánově seznamu „host, do
  ne 13. 12.“, na kartě závodníka „po regatě zase za A“. Po zániku jednou
  věta *„Regata skončila, posíláš zase za A.“*

## Co bych potřeboval vědět

- **3-ux:** Co uvidí host, když naskenuje QR od B bez signálu na molu?
  Zůstane pozvánka nespotřebovaná, nebo telefon tvrdí, že je spárovaný?
- **5-jachting:** Jak si host sám říká: „host“, „výpomoc“, „jedu s B“?
  Podle toho se má psát výsledková věta z bodu 1.
- **6-byznys / Filip:** Kolik lidí ze stálé posádky má roli z kódu, ale
  klíč ne? Tolika lidem dnes „Moje regata“ v den regaty tvrdí, že loď nejede.
- **4-jazyk:** Které jedno sloveso pro posílání polohy (bod 5) a jedno
  jméno pro *Mám kód* vs. *Klíč k lodi*?
- **Filip:** Má návrat ze hosta na stálý klíč přijít jako upozornění, nebo
  stačí věta na kartě závodníka?

## Čeho se nedotýkám

Estetiky, barev a rozvržení na 390 pt (2-design). Počtu kroků a ovládání
jednou rukou (1-ergonomie). Konkrétních slov kromě požadavku, aby jedna věc
měla jedno jméno (4-jazyk). Jachtařské praxe (5-jachting). Pořadí stavby
(6-byznys). Mechaniky regatového klíče, která je daná rámcem. Řeším jen to,
co se z ní ukáže.
