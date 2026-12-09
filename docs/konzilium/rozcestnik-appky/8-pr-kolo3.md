# PR a marketing — kolo 3

Jen body, kde pohled navenek něco rozhoduje. Nehlasuju.

## Bod 3 uzavřených — večer předem

**Nedržím.** V kole 2 jsem chtěl i večer před regatou. Úkon panelu startu,
který se dělá večer, nemám. Hledali ho i `1`, `5`, `7` a `9` a nenašli ho:
stavba jde přes *Stavím trať*, přihlášky jsou čtení nebo web
(`9-rizika-kolo2.md`, A1). Pro PR večer nic nepřináší a ani nic neubírá.
Okno = **dny regaty** (`jeDenRegaty(datum, datumKonce)`). Do kola 4 to
k hlasování nedávám.

## A3

Z mého oboru je to **neutrální**. Řádka i tlačítko se ukážou jen při
`veliTady` a v den regaty, takže fanoušek ani člověk, kterému pořadatel
appku ukazuje mimo regatu, neuvidí ani jedno. Proto nemám k měření
nic. Když měření ukáže překryv se *Spustit*, beru (N) bez výhrad.

## B6 — řádek s verzí

Argument `9-rizika` se `stavJs` platí. Odpovídám na něj **řádkem, který se
rozsvítí jen při chybě**, a verzí v popisu *Účtu* za normálního stavu.

- **Co dnes řádek ukazuje.** Skládá se z balíčku (`verze.ts:306–313`:
  „balíček č. 19", „otisk a1b2c3", „máš balíček č. … · v obchodě je č. …")
  a ze stavu JS (`aktualizace.ts:139–152`): „ověřeno před 2 h", „nová verze
  čeká", „neověřeno", „poslední verze se nevzala", „nouzový režim". Tři
  z těch pěti stavů jsou **zprávy o problému**. Dnes jsou napsané 12 pt
  `tlumeny` (`kebab.tsx:342`), tedy stejně tiše jako „ověřeno před 2 h".
- **Proč to vadí navenek.** Za normálního stavu je to vývojářský řetězec
  na každém otevření teček. Fanouškovi nic neřekne a působí jako nedodělek.
  Když je problém, je naopak **moc tichý**: „nouzový režim" šedým písmem
  přehlédne i ten, komu je určený. Jeden řádek tedy selhává oběma směry.
- **Návrh — dva stavy, dvě místa:**
  1. **Normálně** („Nejnovější verze", „ověřeno …"): verze jde do popisu
     *Účet a nastavení* lidskou řečí, „verze 19 · aktuální" (`4-jazyk`).
     Otisk a „balíček č." patří dovnitř Účtu. Filipův důvod (`ROZCESTNIK.md:297`,
     „aby se to nemuselo odhadovat") je splněný, protože popis je vidět bez
     klepnutí.
  2. **Při chybě** („neověřeno", „poslední verze se nevzala", „nouzový
     režim"): v tečkách se rozsvítí samostatný řádek **nahoře, vedle *Nové
     verze***, s větou, co to znamená, a s klepnutím na Účet. Příklad:
     „Appka jede na starší verzi — klepni pro podrobnosti". *Nová verze*
     hlásí, že je co stáhnout, tenhle řádek hlásí, že něco nesedí. Oba
     jsou podmíněné, takže za normálního stavu nestojí nic.
- Tím se `stavJs` neztratí (podmínka `9-rizika`) a v nabídce, kterou vidí
  každý, nezůstane ladicí řeč (můj nález z kola 1). Kdo čte „nová verze
  čeká", má *Novou verzi* stejně nahoře. Do chybového řádku proto patří
  jen tři stavy, ne pět.

## B7 — posádka bez účtu

**(K) v téhle změně, (J) jako navazující práce.** (J) sahá do logiky
přihlášení a zadání je o zeštíhlení nabídky (bod 3 zápisu kola 2).
Z pohledu PR stojí (K) jeden řádek, který nepřihlášený fanoušek uvidí, ač
se ho netýká. Za to, aby posádka s QR od kapitána neskončila u *Kód
neplatí* (`mam-kod.tsx:93`), je ta cena nízká. *Kód neplatí* u kódu,
který platí, je pro pověst horší než řádek navíc. Text v chybě (`4-jazyk`,
„Máš pozvánku od kapitána?…") ať přijde hned s (K). Je to levné a chrání
oba druhy kódu i před tím, než přijde (J).

## B8 — záznam trasy

**Ustupuju od „telefonu s klíčem nebo lodí" ke „jen když telefon vysílá
polohu"** (`1`, `2`, `3`, `7`). Jméno řádku podle `4-jazyk`, třeba
*Vysílání polohy*. Argument z mého oboru: **viditelný vypínač za běhu je
důvěra.** Telefon, který polohu posílá, a v nabídce o tom nic, je přesně
ta věc, kterou si rodič posádky nebo novinář přečte jako „appka sleduje".
Řádek, který se objeví právě a jen tehdy, když poloha odchází, odpovídá
dřív, než se někdo zeptá. Podmínka `9-rizika` (`/zavodnik` vypínač nikdy
neztratí) tím zůstává, tečky jsou druhá cesta, ne náhrada.

## B9 — web

**Nedržím.** Ustupuju k většině: odkaz na web jde z teček do Účtu.
Zadání chce ubrat a patička je řádek navíc (`7-psycholog-kolo2.md:30`).
V kole 1 jsem chtěl hlavně, aby z veřejné nabídky zmizela holá doména,
a to se přesunem stane.

Jedna věc ale zbývá, protože problém by se jen přestěhoval. V Účtu dnes
stojí přesně ten řádek, který jsem napadl: `text="orlickypohar.klihovka.cz"`
s hodnotou „web" (`ucet.tsx:146`). Přesun do Účtu ať ho rovnou
**přejmenuje na *Web poháru ↗*** (`4-jazyk`), s adresou nanejvýš jako
popisem. Jinak se nedodělek jen přesune o obrazovku hloub.

## B10

- **(b) *Přihlásit* obrysové.** Jedno číslo k tomu: kvůli tlačítku
  rezervuje nadpis Sledování vpravo **150 pt** (`rocniky.tsx:80`), tedy
  42 % šířky obsahu (358 pt na 390). Plná `voda` je na první obrazovce
  fanouška nejsilnější prvek, silnější než karta regaty na řadě. Místo
  rozhoduje rámec 3, váhu Filip.
- **(e) neukazovat řádek vedoucí na právě otevřenou obrazovku.** Pro
  fanouška bez účtu to řeší můj dvojí řádek *Domů* / *Sledování*
  (`8-pr-kolo2.md`, B) bez zvláštního pravidla. Podporuju.

## Co nesmí spadnout pod stůl

*Sdílet* u výsledků je v závěru jen „navazující práce", takže snadno
zapadne. Ať dostane vlastní úkol se jménem, jinak výsledky dál odcházejí
z poháru screenshotem bez odkazu. A ukázková regata musí mít datum
dneška, jinak ukázka po změně otevře rozcestník bez *Velím* a předvede
appku jako prázdnou.
