# Vizuální design — kolo 2

## Kde ustupuju

**C, přihlašovací stránka → 1-ergonomie a 7-psycholog: rozcestník nad
formulář.** Teď už mám měření místo odhadu (produkce `/verze` = `a5de9cbc`,
390 × 844, světlý vzhled):

| Prvek | y (od horního okraje okna) |
|---|---|
| *Přihlásit se* (plné) | 384–429 |
| poznámka o heslu | 470–539 |
| blok *Ještě nemáš účet?* | 563–813 |
| tlačítko *Přihlásit loď a založit účet* | **768–813** |
| lišta partnerů (`fixed`) | **780–844** |

Z tlačítka bloku je nad lištou vidět **12 px ze 45**. Můj návrh z kola 1
(blok nad poznámku) by ho posunul o 93 px na ~675–720, takže by se vešel.
Jenže člověk bez účtu by ho pořád viděl až **pod** formulářem, který vyplnit
nemůže, a to je přesně ten okamžik „sem nepatřím“, o kterém píše
7-psycholog (bod 3). Ustupuji, ale s jednou podmínkou, kvůli které jsem
blok chtěl mít pod formulářem: **řádek nad formulářem je text s odkazy,
žádné tlačítko ani rámeček.** Jediná plná plocha na stránce zůstane
*Přihlásit se*. Řádek má mít nejvýš dva řádky textu (~46 px). *Přihlásit se*
tím klesne z y 429 na ~475, pořád v prvním okně. Spodní blok pak není
potřeba: zrušit ho, ať tytéž cesty nejsou na stránce dvakrát.

**Počet identit na přihlašovací stránce → 3-ux a 7-psycholog:** nejvýš tři
(fandíš · máš loď · máš kód). Posádka tam ale smí jen tehdy, když spor A
dá kódu cestu. Do té doby dvě. Tři cesty v textovém řádku se na 390 vejdou
do dvou řádků (viz níž); se čtvrtou (host, 5-jachting bod 4) už ne. Host
patří k přihlášce na regatu, ne do rozcestníku účtu.

## Kde držím

**C, úvod: jedno tlačítko v hero, ne řádek se dvěma nebo třemi cestami.**
Šířky textu měřené v produkčním písmu (`500/400 14,4 px system-ui`), na
šířku sloupce 350 px:

| Návrh | Obsah | Šířka | Na 390 vyjde |
|---|---|---|---|
| 2-design | tlačítko *Přihlásit loď do poháru 2027* | 215 + 35 padding | **1 řádek, 44 px** |
| 8-pr | *Kdy se jede a kdo vede →* · *Máš loď? Přihlas ji…* | 169 + 245 | 2 řádky, 88 px s terči |
| 3-ux | tři cesty (fandit · loď · kód) | 174 + 157 + 188 | 3 řádky, 132 px s terči |

Hero má dnes 200 px (y 169–369) a pořadí začíná na 409. Tři řádky odsunou
pořadí, tedy cíl fanouška, skoro o 140 px, a ten fanouškův odkaz přitom
vede na obsah, který leží **hned pod hero**: *Další: Jarní vítr* je v hero
už teď, pořadí a kalendář pod ním. Cesta pro fanouška je obsah sám. Odkaz
„fandit“ by ho poslal pryč od toho, kvůli čemu přišel. A posádka na úvod
nepřistává, QR vede rovnou na `/pripojeni` (to říkají 1, 3 i 5).
**Když se rozhodne proti mně:** ať je to aspoň textový řádek bez rámečku,
pod živou větou, s fanouškem jako prvním odkazem (8-pr). Varianta se třemi
cestami na úvodu je pro mě nepřijatelná, protože na 390 odsune pořadí pod
první okno, jakmile je nad hlavičkou pruh ukázky.

**C, kdy výzva svítí: jen v období přihlášek** (shoda se 5 a 8). Proti
1-ergonomii (celoročně): tlačítko, které svítí celý rok, přestane být
vidět a v sezóně (květen–září, 5-jachting bod 2) bere jediný ohraničený
prvek nad pořadím fanouškům. Celoroční cestu nese položka v ⋮ *Závodím*
(G2) a `/prihlaska`, která mimo období řekne, kdy se otevře. **Když se
rozhodne proti mně:** mimo období ať je to aspoň obrys tlumenou barvou,
ne `--voda`.

**F, lišty na formulářích: nevykreslovat.** S 1-ergonomií souhlasím
a přidávám, že tohle už není pohodlí, ale zakrytý úkon: lišta partnerů na
`/prihlaseni` dnes překrývá 33 z 45 px jediného tlačítka cesty bez účtu
(tabulka výš). Ať platí slib partnerům jakkoliv (to je otázka na 8-pr),
designově na formuláři nesmí pevná lišta překrýt odesílací ani rozcestné
tlačítko. Kdyby lišty zůstaly, musí formulář dostat spodní odsazení
`--paticka` plus výšku lišty počasí, aby se poslední prvek dal odrolovat
nad ně.

## Kde jsme se shodli

- **B, místo v hlavičce: o slovo se nehraje.** Řádek navigace má na 390
  k dispozici 350 px (x 20–370), dnes zabírá 169 px (☾ 44, ⋮ 44,
  *Přihlásit* 55, mezery 2 × 13,6). Měřené šířky slov: *Přihlásit se* 74,
  *Můj účet* 58, *Můj profil* 63, *Vstup* 39, *Účet* 32 px. **Vejde se
  každé**, i spolu s *Ročník 2027* (84 px) z mého kola 1 bodu 2 (celkem
  ~287 px). Slovo ať vybere 4/5/7 podle významu.
  Jedna věc, ať se na ni nestaví: s *Účet* se na 390 hlavička
  vejde do **jednoho** řádku (74 px místo 122, zkoušeno v DOM). Na 360 už
  ale ne (122 px). Rezerva je 1–6 px a záleží na písmu systému, takže je
  to náhoda, ne argument.
- **G1–G11 bez námitky.** G2 tvar podle C výš, G3 je můj bod 3:
  `.tlacitko.druhotne` místo šedé věty na `/serie/2027`.
- **Jeden tvar vstupu kapitána na celém webu:** tentýž obrys a tentýž
  text ze slovníku (`prihlasitLodDoPoharu(rok)`, 4-jazyk bod 3) v hero,
  na ročníku, v ⋮ i na přihlašovací stránce. Shodují se na tom 1, 3, 4 a 8.
  Liší se jen v tom, kolik vedle něj stojí.

## Nové, co vylezlo z cizích posudků

- **Pevné plochy jsem v kole 1 podcenil.** Psal jsem 22 % (hlavička 122
  + partneři 64). 1-ergonomie správně přičetla lištu počasí (57 px):
  **243 z 844 px, 29 %**. Hlavní argument kola 1 (hlavička nese jen
  *Přihlásit*) tím ještě zesiluje: plocha, která je na každé stránce vidět
  pořád, nenese ani jednu cestu nového příchozího.
- **Dvě cesty k témuž ve dvou vahách jsou na přihlašovací stránce dnes
  obráceně.** Plné *Přihlásit se* (pro toho, kdo účet má) je v prvním
  okně. Obrysové *Přihlásit loď a založit účet* (pro toho, kdo sem přišel
  omylem, tedy podle 1, 3, 5, 7 a 8 nejčastější příchozí z hlavičky) je
  pod lištou. Pořadí vah z kola 1 držím. Mění se jen to, kde stojí
  rozcestník (viz *Kde ustupuju*).

## Podmínka

1. **Jeden komponent vstupu kapitána** (`.tlacitko.druhotne`, text ze
   slovníku) na všech čtyřech místech. Bez toho vzniknou čtyři různě těžké
   podoby téže cesty a každá bude soupeřit s něčím jiným.
2. **Po stavbě změřit na 390 × 844 i 360 × 780:** na `/prihlaseni` je
   rozcestník i *Přihlásit se* celý nad pevnými lištami. Na úvodu je
   tlačítko kapitána v hero a pořadí začíná v prvním okně. Hlásit čísla,
   ne dojem.
