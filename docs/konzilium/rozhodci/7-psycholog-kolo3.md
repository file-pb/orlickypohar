# psycholog — kolo 3

## Rozhodnutí a hlas

- **H1: α (*čeká na zapsání*).** Říká, kdo je na tahu, a platí stejně pro
  kapitána i pro rozhodčího. *Nová přihláška* je pohled jen jedné strany.
  Kapitán svou přihlášku za novou nepovažuje a v telefonu pak oba mluví
  o něčem jiném.
- **H2: β (zrušit kapitány a všechny klíče, posádka zůstane a nový majitel
  ji vidí s možností odebrat).** Kdo smí za loď jednat, odejde, a tím
  zmizí riziko. Lidé, kteří na lodi jen jezdili, ale nic neprovedli.
  Kdyby je předání hromadně vyhodilo, každý z nich by volal rozhodčímu
  „co jsem udělal?“. Nástroj by tak rozhodčímu přidělil konflikty, které
  nezpůsobil. Odebrat posádku je rozhodnutí nového majitele, ne rozhodčího.
- **H3: β (potvrzení v obrazovce).** V kole 2 jsem formu přenechal
  ergonomii a ta od té doby změřila, že nativní dialog zastaví hodiny
  právě u odložení a odvolání startu (`cil.tsx:388,422`). Zamrzlý čas
  v nejvypjatější minutě dne vezme rozhodčímu orientaci a nástroji
  důvěru, i když se data neztratí.
- **H4: α (schválit hosta před uznáním regaty).** Uznání musí znamenat, že
  se pořadí nehne. Jinak rozhodčí podepisuje něco, co mu později přepíše
  vlastní schválení. Pro kapitána hosta je to navíc jasný termín místo
  „někdy“. **Podmínka:** host u stolu dostane větu „Do poháru tě schválí
  {jméno} do uznání regaty“, aby věděl, na koho a do kdy čeká.
- **H5: α (do zpětné revize).** Lhůta, která uplyne, zatímco je loď na
  vodě, se čte jako bezpráví, a ten pocit si kapitán ponese až do
  protestu. Rozhodčí přitom zkracuje třikrát totéž.

## Co nesmí spadnout pod stůl

Věty o druhé straně se při stavbě píšou dřív, než druhá strana existuje.
„Kapitán uvidí důvod“, „ztratí přístup“ a „pořadatel ví, komu volat“
musí být pravdivé ve chvíli, kdy je rozhodčí čte, jinak nástroj
rozhodčímu jednou zalže a on si pak všechno ověřuje telefonem. Druhá věc,
na kterou se zapomene, je jméno a kontakt u každé čekající věci
(host, vrácená loď, zástup). Bez nich zbude jen „ozvi se“.

## Výhrada

Jediná. Oprava věty „Kapitán uvidí důvod“ (`prihlasky/page.tsx:29,77,340`)
je podle moderátora zpoždění stavby a nehlasuje se. Podepisuji
s podmínkou, že se pravdivé znění („kapitánovi to zatím řekni sám“)
nasadí **hned** a nebude čekat na stavbu kapitánské strany. Je to změna
jedné konstanty a dokud nepřijde, každé vrácení vyrábí telefonát
a hádku.
