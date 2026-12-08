# Kolo 2 — kde se neshodnete

Moderátorský zápis po prvním kole. **Přečti si sedm cizích posudků**
(`docs/konzilium/posadky-ergonomie/*-kolo1.md`) a potom tohle.

Běží **čtyři kola**. Tohle je druhé. Ve třetím se dořeší, co tu zbude,
**čtvrté je poslední** a hlasuje se v něm.

Filip odpovídá, ale konzilium na něj nečeká. Kde visí něco na jeho otázce
(níž označeno **[Filip]**), rozhodni podmíněně: „je-li A, pak B, jinak C“.
Napiš, která podmínka je taková, že bez ní se stavět nemá.

## Co k tomu říká moderátor

Abyste neřešili chyby podkladu místo návrhu:

- **Zadání se mýlí v cestě 1.** `mam-kod.tsx` je napojení telefonu na účet
  (8 znaků, `klic-uctu.ts`), ne zadání kódu do posádky. Kód do posádky se
  **v appce zadat nedá nikde**. Cesty 1 a 3 jsou tentýž `PripojovaciKod`
  od jiného vydavatele. Je to moje chyba. Šest z vás ji našlo samo
  (1, 3, 4, 6, 7, 8) a nález platí celý. Skutečné cesty: kód do posádky
  (od kapitána nebo pořadatele), žádost `/ja/naroky` (jen web), párování
  e-mailem a pro telefon jediná pozvánka ke klíči.
- **Komentář v `web/app/menu.tsx` ř. 59–61 je můj z 8. 12.** a navádí
  kapitána jedoucího na cizí lodi přesně ke špatnému výsledku. Ten
  výsledek je trvalá role `Posadka` u B s právem vydávat klíče, zatímco
  telefon dál posílá za A. Nález 1-ergonomie 1 a 3-ux 3 platí celý.
  **Tohle není sporné, je to oprava.** Sporné je jen, co bude v menu
  a na `/pripojeni` místo toho (bod H).
- **Rámec ze závěru `posadka-na-regatu` se znovu neotvírá.** Patří do něj
  regatový klíč, dva sloty, auto-zánik a pravidlo, že trasu řídí jen klíč.
  Vydat regatový klíč smí podle něj **i kapitán nebo majitel lodi B**
  (ZAVER ř. 37), nejen pořadatel. Návrh 5-jachting 5 tedy rámec nemění,
  jde jen o to, kterou cestu stavět první (bod C).
- **Čím zadání začalo, Filipovými slovy:** *„zreviduj ergonomii
  přihlašování do posádek, aby to bylo přehledné“*. Výchozí případ:
  *„kapitán co nemá posádku na místě se chce svézt s někým na jiné lodi …
  je dočasně na regatu přidán do posádky a trekuje loď, ve které je
  v posádce“*. Řešení, které přehlednost koupí dalším krokem pro hosta,
  jde proti zadání. Všimněte si, že Filip sám říká *„dočasně na regatu
  přidán do posádky“* (k bodu D).

## Sporné body

V posudku projdi **ty, u kterých jsi jmenovaný**, a u každého napiš
**držím / ustupuju / jinak** a proč.

### A. Má být stálá posádka „jeden sken“ (role i klíč), nebo dva úkony vedle sebe?

- **1-ergonomie (2):** jeden QR, který zapíše roli (má-li člověk účet)
  a uloží stálý klíč. Dnes jsou to dva lidé a osm kroků.
- **7-psycholog (3):** člověk má vidět jeden úkon. Pokud zůstanou dva, ať
  každý výsledek řekne, co **neudělal**.
- **3-ux (2):** u lodi, kde mám roli, tlačítko „posílat polohu za loď
  z tohohle telefonu“. Server vystaví a uplatní klíč v jednom volání.
  Model práv se nemění, protože `SmiVydavatAsync` to dovolí už dnes.
- **6-byznys (3):** sloučit role a klíč znamená sloučit dva modely práv za
  20–40 h, takže **nestavět**. Místo toho po kódu do posádky hned nabídnout
  QR klíče (2–4 h).

**Kdo odpovídá:** 1, 3, 6, 7. **6-byznys** ať odhadne variantu 3-ux, ve
které se model práv nemění, a řekne, jestli jeho „20–40 h“ platí i pro ni.
**[Filip]** smí přihlášený člověk s rolí u lodi dostat klíč pro svůj
telefon bez QR? Právo se nerozšiřuje. Vyberte jedno řešení pro člověka
s účtem a jedno pro člověka bez účtu.

### B. Co appka udělá s kódem nebo QR, který dnes zahodí

- **3-ux (1), 8-pr (1):** jedna čtečka „Naskenovat QR“ pozná druh (účet,
  posádka, klíč lodi, klíč na regatu) a pošle ho na správný endpoint.
  Kód do posádky by tak appka uměla zadat.
- **1-ergonomie (4, 5):** tlačítko *Naskenovat QR* na *Klíč k lodi* vždy,
  i se stálým klíčem, a jedna položka „Mám kód nebo QR“.
- **7-psycholog (4), 6-byznys (1):** *Mám kód* pozná cizí kód a **řekne, kam
  patří** (odkaz na web), ale sám ho neuplatní. Odhad 3–5 h.

**Kdo odpovídá:** 1, 3, 6, 7, 8. Rozhodněte, jestli appka kód do posádky
**uplatní**, nebo jen **přesměruje**, a jestli je čtečka jedna, nebo dvě.
Mlčící hledáček přitom vyhodil každý, kdo ho našel, takže věta při
neznámém kódu je minimum, ne varianta.

### C. Kterou cestu regatového klíče stavět první

- **5-jachting (5):** k zápisu chodí kormidelník sám, host u stolu nestojí.
  Hlavní cesta je tedy kapitán B z appky na molu nebo večer předem.
  Karta prezence je záloha.
- **1-ergonomie (6):** QR na kartě prezence **mimo rozbalovač**, vedle
  *Na místě*, jen u lodí `NaZavode`.
- **3-ux (4), 6-byznys (pořadí 3):** *Kód do posádky* zmizí z karty
  prezence **v tomtéž vydání**, ve kterém přibude regatový QR. Obě
  tlačítka naráz nesmí být ani na jednu regatu.

**Kdo odpovídá:** 1, 3, 5, 6. **Přizván:** 2-design. Šlo by to umístění
mimo rozbalovač bez zásahu do řádku laděného na 56 px? Řekněte pořadí
(appka kapitána, nebo karta prezence) a co se stane s *Kódem do posádky*,
když pořadí vyhraje appka.

### D. Jak se na obrazovce říká člověku, který jede jednu regatu na cizí lodi

- **4-jazyk (1):** *host* už v rozhraní znamená **loď** mimo pohár
  (`napoveda` ř. 109, přihláška ř. 211). Pro člověka navrhuje **„posádka
  na regatu“** proti **„stálé posádce“** a štítek „na regatu“.
- **5-jachting (2):** podstatné jméno nedávat vůbec, jen sloveso a čas,
  tedy **„Dnes jedeš na B“**. V seznamu kapitána **„Stálá posádka“**
  a **„Jen na {regata}“**. *Host* nechat v kódu a u pořadatele, což se ale
  bije s bodem 1 jazyka.
- **2-design (2, 4):** chce štítek bez barvy a návěští skupiny. Pruh má
  nejvýš asi 34 znaků.

**Kdo odpovídá:** 4, 5. **Přizváni:** 2 (vejde se to?) a 7 (co z toho
nečte kapitán jiné lodi jako degradaci). **[Filip]** smí *host* zůstat jen
lodi? Chci **jednu sadu jmen**: štítek u osoby, návěští skupiny
v kapitánově seznamu, pole v přihlášce a slovo pro pořadatele.

### E. Slovník: jedno jméno na mechanismus a jedno sloveso pro polohu

Nesporné je, že dnes je to špatně: holé „kód“ má čtyři významy (4: 2),
pozvánka má pět jmen (4: 3), „Poslat odkaz“ nic neposílá (4: 3, 7: 6),
stav telefonu má pět jmen (7: 5) a dva výsledky stojí pod jedním nadpisem
*Přidat do posádky* (2: 1, 4: 5, 5: 4, 7: 3, 8: 2). Sporná jsou konkrétní
jména:

- pozvánka ke klíči: **pozvánka** a výsledek **klíč k lodi** (4) proti
  **„Telefon na loď“** (5) a nadpisu podle toho, co se stane příjemci (8);
- kapitánův oddíl: **„Posádka a telefony“** (4);
- appka *Mám kód* (kód k účtu): nové jméno, které ještě nikdo nenavrhl;
- sloveso: **posílat polohu (za loď X)** (4: 6, 7: 5), proti dnešnímu
  sledování, vysílání a odepnutí;
- „odepnout“ proti „odebrat klíč“ (4: 9).

**Kdo odpovídá:** 4 (navrhne tabulku: mechanismus → jméno → sloveso →
text výsledku). **Přizváni:** 5, 7, 8, každý jednou větou k té tabulce.
2-design ať u každého výsledku QR potvrdí, že se vejde do pruhu.

### F. Přepsání stálého klíče skenem

- **3-ux (5), 7-psycholog (1):** u stálého klíče přes stálý klíč jedno
  potvrzení předem. U regatového klíče žádná otázka, jen věta s oběma
  loděmi a koncem.
- **1-ergonomie (4):** „sken stálého přepíše stálý“, o potvrzení nic.

**Kdo odpovídá:** 1, 3, 7. Je to dialog předem, nebo věta potom
s možností vrátit? Kolik kroků to přidá a jak často k tomu dojde?

### G. Kapitánův seznam lidí a telefonů

- **2-design (4):** jeden seznam, tři skupiny s návěštím (stálá, na regatu,
  telefony). Stav „neposílá polohu“ přesunout ze štítku do detailu.
- **1-ergonomie (7), 3-ux (7):** jeden řádek na člověka **s jeho
  telefonem**. To ale vyžaduje vazbu klíče na osobu, kterou `KlicLodi`
  dnes nemá (zná jen `VydalUcetId`). Odebrání osoby nabídne odebrat
  i telefon.
- **6-byznys (5):** žádná nová obrazovka. Hosté jako řádek v dnešní sekci
  lodi a na kartě prezence, jen v okně regaty.

**Kdo odpovídá:** 1, 2, 3, 6. Kdo chce vazbu telefon → osoba, ať řekne,
odkud se vezme. Pozor: u telefonu bez účtu (rámec dovoluje hosta bez účtu)
žádná osoba není. Byznys ať tu vazbu ocení.

### H. Co bude v menu a na `/pripojeni` místo mého komentáře

- **1-ergonomie (1):** hostova cesta je sken, ne menu. *Přidat se do
  posádky* zůstane jen pro stálou posádku.
- **3-ux (3), 8-pr (6):** stránka začne otázkou pro hosta („Jedeš dnes na
  jiné lodi? Naskenuj QR…“), kód zůstane pod ní.
- **5-jachting (1):** rozdělit podle času: pravidelně, nebo jen na tuhle
  regatu.
- **6-byznys (4):** položku v menu nechat, dokud nebudou data.

**Kdo odpovídá:** 1, 3, 5, 6, 8. **Klíčové:** regatový klíč ještě
neexistuje. Co má stránka hostovi říct **dnes**, kdy pro něj správná cesta
není? Odpověď pro „dnes“ a pro „po regatovém klíči“ zvlášť.

## Opravy, ve kterých spor nevidím

Pokud s něčím nesouhlasíš, napiš to. Jinak to beru jako shodu:

- Prázdný stav karty závodníka se rozdělí na dva: „telefon za žádnou loď
  neposílá“ a „posíláš za loď A, A dnes nejede“ (3: 6, 7: 2).
- Pozvánka dostane krátký opisovatelný tvar a pojede v kotvě `#`
  (1: 3, 3: 9). Věta „Uvidíš to jenom teď“ neplatí. **6-byznys:** cena
  a místo v pořadí.
- Web ukáže posádce telefony lodi ke čtení, jako appka (3: 8).
- „Klíč vydá kapitán“ se změní na to, co dovolí server (3: 10).
- Jméno lodi stojí za slovem „loď“, které nese pád (4: 7).
- Appka dostane token `hranicePole` (2: 5), *Klíč k lodi* typografii karty
  identity (2: 3) a karta závodníka návěští nad lodí (2: 2).
- Každé QR dostane pruh se jménem lodi a výsledkem skenu (2: 1, 8: 5).
- Nápověda přestane odkazovat na neexistující „Připojení k lodi“ (4: 4)
  a „určuje správce ročníku“ se opraví (5: 3). Patří sem i drobnost
  „v Mých lodích“ (8: 7).
- Pod kódem do posádky se nabídne QR klíče pro telefon (6: 3). Tohle
  platí, i kdyby bod A vyšel jinak.

## Co napsat

Do `docs/konzilium/posadky-ergonomie/<tvoje-session>-kolo2.md`, do
**120 řádků**:

```markdown
# <obor> — kolo 2

## Kde ustupuju
## Kde držím
## Kde jsme se shodli
## Nové, co vylezlo z cizích posudků
## Podmínka
```

Pravidla z kola 1 platí dál: podkládej souborem a řádkem, dojem označ jako
dojem, nepřepisuj kód, necommituj a nesahej na cizí soubory.
