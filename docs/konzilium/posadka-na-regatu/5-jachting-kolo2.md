# 5-jachting — kolo 2

Odpovídám na C (jmenovaný), B a D (přizván). K A a E se jako obor
nevyjadřuji. **(odhad praxe)** = zvyk klubových regat, ne předpis.

## Kde ustupuju

- **C, zápis přestupu s časem (psychologovi a 3-ux).** Ustupuji od „změnu
  zapíše pořadatel nebo rozhodčí s časem“. Volím **„nesmí zablokovat“**.
  Proč z oboru:
  1. Trasa se sleduje za **loď**, ne za člověka. Výměna posádky na *téže*
     lodi mezi rozjížďkami, což je v praxi častější případ, trasu nemění
     vůbec. Ta se zapisovat nemusí.
  2. Přestup člověka na *jinou* loď během dne je vzácný **(odhad praxe)**:
     typicky loď po první rozjížďce vzdá a člen posádky dojede jinde.
     Kvůli vzácnému případu nestojí za to dělit `Ucast` na rozjížďky
     (3-ux: dnes je na den).
  3. Pro protest je škoda malá. Loď, která vzdala, má u rozjížďky kód
     (RET/DNF) a rozhodčí její odpolední trasu nečte jako závodění. Lodi B,
     na kterou člověk přestoupil, cizí telefon trasu nekazí, protože posílá
     za A, ne za B. Riziko zbývá jen tehdy, když na A zůstal jiný telefon.
     To pokryje ochrana E (dva telefony jedné lodi daleko od sebe).
- **C, jedna věta (psychologovi).** Přijímám jednu větu pro stůl, když je
  napsaná jako **pravidlo zápisu**, ne jako pravidlo sportu:
  *„Na regatě je člověk zapsaný u jedné lodi.“* Nesmí ale znít jako zákaz:
  nesmí z ní vzniknout hláška typu „nesmí jet na dvou lodích“, protože ZPJ
  ani propozice to nezakazují (Filip 4).

## Kde držím

- **Pravidlo 1 nesmí tvrdit zákaz.** Kdyby text pravidla, nápověda nebo
  hláška u prezence říkaly „jeden člověk smí na regatě jet jen na jedné
  lodi“, je to nepravda o předpisu (ZPJ 75–76, propozice mlčí). Když se
  rozhodne proti mně, pořadatel začne odmítat přestup, na který má závodník
  právo, a appka mu k tomu dá zdánlivou oporu.
- **B, potvrzení osobou (proti 9-rizikům, přizván).** Na otázku moderátora:
  **ano, v praxi je normální, že skipper zapíše člověka, který o tom neví.**
  Za přihlášku a posádku odpovídá odpovědná osoba (ZPJ 46) a na klubové
  regatě podepisuje prohlášení o odpovědnosti skipper za celou posádku.
  Členové posádky u prezence nic nepodepisují ani nepotvrzují
  **(odhad praxe; na velkých regatách s licencemi ČSJ se ověřuje každý
  závodník)**. Potvrzení osobou je tedy krok, který obor nezná. Uznávám,
  že ho mohou zdůvodnit rizika, ale ne praxí. Pak ho má nést appka člověka
  s účtem (klepnutí v telefonu), **nikdy stůl prezence**. Když se rozhodne
  jinak, pořadatel bude u stolu čekat na potvrzení člověka, který je zrovna
  na lodi a telefon má v batohu, a obejde to.
- **F1 souhlasím**, jen upřesnění k otázce 9-rizik, jestli musí jít klíč
  vydat i na vodě: přestup na jinou loď se děje **na břehu** mezi
  rozjížďkami nebo v pauze. Na vodě mezi loděmi nikdo nepřestupuje
  **(odhad praxe)**. Stačí to vydat kdykoli v okně regaty na břehu, nejen
  u prezence.

## Kde jsme se shodli

- Prezence lodi projde vždy (pravidlo 5 padá). Podklad: ZPJ 76, odmítnout
  loď smí jen pořadatel a s důvodem.
- Nezapsaná posádka je normální stav (Filip 2, F2).
- Rozhoduje přihláška lodi, ne vlastnictví (pravidlo 2). Kdo loď půjčil, je
  majitel, ne kapitán (moderátor to opraví).
- Host bez účtu, zapsaný jménem skipperem (Filip 1). Obor to tak dělá.
- F1–F7 bez námitky z mého oboru.

## Nové, co vylezlo z cizích posudků

- **D: přihláška má nést počet osob na palubě a jména jen výjimek.**
  Filip 2 potvrdil, že u prezence se zapisuje kormidelník a **počet osob na
  palubě**. Je to bezpečnostní údaj: při převrácení nebo zásahu záchranného
  člunu se hledá podle počtu lidí na lodi **(odhad praxe; propozice to
  mohou vyžadovat, ZPJ samy ne)**. V dnešním modelu takové pole není
  (`grep` na „pocet osob“ v `src/` a `web/` nic nenajde, `Ucast` má jen
  textovou `Posadka`, `Zavod.cs:765–768`). Návrh tedy počítá se seznamem,
  který se v praxi nevede, a vynechává údaj, který se vede.
  Doporučení z oboru: přihláška na regatu nese **kormidelníka (jako dnes),
  počet osob na palubě a jména jen těch, kdo nejedou na své stálé lodi**.
  Celý seznam ne. Předvyplnit z minula jde jen počet. Jména ne, protože
  právě opsaný host je zdroj konfliktu (3-ux, 7-psycholog), a stálou
  posádku vypisovat nikdo nemusí.
- **Na téže lodi se mezi rozjížďkami mění i kormidelník** (střídání
  u kormidla). ZPJ to nezakazují, omezit to mohou pravidla třídy nebo
  propozice. `Ucast.KormidelnikId` je jeden na den. Pro pohár, který boduje
  loď, to nevadí. Do výsledků se má psát ten, kdo kormidloval většinu
  **(odhad praxe)**. Nechci to stavět, jen aby nikdo netvrdil, že pole
  kormidelníka je „kdo kormidloval všechno“.

## Podmínka

1. Žádný text v appce ani v nápovědě netvrdí, že člověk **nesmí** jet na
   regatě na dvou lodích. Pravidlo je o zápisu, ne o sportu.
2. Přihláška na regatu nese **počet osob na palubě**, ne povinný seznam
   jmen. Seznam jmen stálé posádky se nevyžaduje.
