# 2-design — kolo 2

## Kde ustupuju

- **A, moje kolo 1 (karta závodníka): velké jméno z přihlášky** — ustupuji
  7-psychologovi. Psal jsem „velké jméno a číslo plachty vždy z přihlášky“.
  Pravdivé je ale jméno lodi, **za kterou server trasu opravdu založí**,
  a to je `klic.LodId` (`Trasy/TrasySprava.cs` ř. 119–130, podle 3-ux
  a 9-rizika). Přihláška může říkat B, zatímco telefon posílá za A. Velké
  jméno z přihlášky by pak lhalo přesně o tom, co si posádka na břehu
  kontroluje (`zavodnik.tsx` ř. 266–269).
- **F2 a moje kolo 1 („posádka nezapsaná“ jako `.rz-fc.chybi`)** —
  ustupuji 5-jachtingovi a Filipovi (odpověď 2). Nezapsaná posádka je
  normální stav. `.chybi` (ř. 7333, `--voda`) je na kartě vyhrazené pro
  zprávu, že něco chybí (souhlas). Kdyby se použilo i tady, svítilo by na
  většině řádků a přestalo by znamenat cokoli. Prázdná posádka se tedy
  neukáže vůbec.
- **Moje kolo 1, seznam osob přes oba sloupce** — zužuji podle Filipa 2.
  Osoby přihlášky jsou kormidelník a hosté jménem, ostatní jen počet.
  Svislý seznam s `siroky` platí dál, jen bude krátký. Můj odhad ořezu
  (132 px, zhruba 18 znaků) se týká jednoho jména na řádek, ne čárkového
  textu, takže výhrada zůstává jen pro dlouhá jména.

## Kde držím

- **A: jedno velké jméno, ne dvě rovnocenná.** U každé varianty dávám
  odpověď, které jméno je na kartě pravdivé:
  - *Regatový klíč (1, 9):* velké jméno je loď regatového klíče (B), dokud
    okno trvá. Pod ním jedna řádka v `--tlumeny` 13 pt se stálým klíčem
    (A), který se po regatě vrátí. Jedno jméno = jedno místo, kam padá
    trasa. Je to **pravda vždy**, i pro telefon bez účtu.
  - *Klíč nese účet (3):* když server polohy za A odmítne, **pravdivé není
    žádné jméno**: telefon nikam neposílá. Karta pak musí místo jména
    ukázat stav „neposílá“, jinak velké „A“ tvrdí, že se nahrává. Pro
    telefon bez účtu karta ukáže A a pravidlo o něm mlčí. Na dvou
    stejných kartách tak platí dva různé významy.
  - *Telefon nemění loď sám (7):* velké jméno je A, dokud člověk neklepne.
    Pravdivé, otázka je navíc nad kartou.
  Z hlediska čitelnosti držím **regatový klíč** jako model a otázku
  7-psychologa jako jeho spouštěč. Naskenování regatového klíče je
  vědomý úkon člověka, telefon tedy loď sám nemění. Je to jediná varianta,
  kde velké jméno vždy znamená „sem padá trasa“. Proti mně: s modelem 3
  vznikne třetí vizuální stav karty (jméno, „neposílá“, jméno bez
  kontroly). Tenhle stav musí mít vlastní tvar, jinak je to tiché
  selhání z nálezu 7 rizik.
- **Dva sloty nesmí vypadat jako dvě karty.** Kdyby appka ukázala dva
  klíče jako dvě rovnocenné `Karta` (22 pt / 800, ř. 273), posádka by
  na břehu nepoznala, která platí. Jestli se rozhodne jinak (dvě karty),
  tracker přestane odpovídat na jedinou otázku, kvůli které tam ta karta
  je.
- **F5 platí, jen s doplňkem k Filipovi 1.** Host bez účtu se nehlídá
  a rozhraní to musí přiznat. Tvar: u jména v seznamu osob štítek
  v `--tlumeny` (5,84 : 1 na papíru, 5,14 : 1 na `#f3f0ea`), bez barvy
  a bez piktogramu. Znění nechávám jiným. Barva by tu tvrdila poruchu
  tam, kde je normální stav.

## Kde jsme se shodli

- Prezence lodi projde vždy. Konflikt se tak mění z bloku na upozornění
  a to je `.rp-duvod` (`globals.css` ř. 7867), plný text s červeným
  pruhem `--stav-zruseny`, ne `Fakt` s piktogramem (shoda s F5).
- U lodi, odkud osoba odešla, zůstane poznámka „kdo a kdy přesunul“
  (1, 3, 7). Patří do stejného `.rp-duvod` tvaru, jen bez červené: je to
  záznam, ne problém. Navrhuji `--tlumeny` s levým pruhem `--linka`.
- F1, F3, F4, F6, F7 z mého oboru bez námitek.

## Nové, co vylezlo z cizích posudků

- **Odmítnutý telefon by v přehledu prezence vypadal jako fungující.**
  9-rizika (nález 7) chce, aby pořadatel viděl telefony, které se v okně
  ozvaly a poslat nemohly. Kostičky baterie na řádku listiny mají
  napevno `color: var(--stav-vypsany)` (`globals.css` ř. 7884). Barvu
  mění jen podle baterie (ř. 7889–7891), ne podle toho, jestli telefon
  posílá. Odmítnutý telefon s plnou baterií by tedy svítil zeleně vedle
  „na trackeru“. Kostička odmítnutého telefonu musí mít `--stav-zruseny`
  (5,95 : 1, tmavý `#e2726a` 5,41 : 1 na `#1b1f23`), a to i s textem
  v `title`, protože na telefonu se text schová (ř. 7894–7896).
- **Odmítnutí na kartě závodníka (bod E, 3-ux) potřebuje existující
  token, ne nový.** Appka má `stavZruseny` `#a8433a` / `#e2726a`
  (`app/src/constants/theme.ts` ř. 29, 49) se stejnými hodnotami jako web,
  takže `tools/kontrola-tokenu.py` projde. Bílé písmo na něm v tmavém
  režimu nejde (`kontrast.ts`). Proto pruh nebo písmo v té barvě na
  papíru karty, ne plná výplň.
- 1-ergonomie upozornil, že prázdný stav `zavodnik.tsx` ř. 116–125 je
  stejný pro „bez klíče“ a „dnes nejedeš“. Komentář tam to rozhodnutí
  hájí („klíč se řeší na břehu“). Po bodu E to ale přestane platit:
  „odmítnutý“ do toho jednoho prázdna spadnout nesmí, musí mít vlastní
  tvar s vlastním textem.

## Podmínka

1. Karta závodníka ukazuje **jedno** velké jméno, a to lodi, za kterou
   server trasu opravdu zakládá. Když nezakládá nikam, místo jména je
   viditelný stav „neposílá“ v `stavZruseny`, nikdy prázdno ani staré jméno.
2. Konflikt a odmítnutý telefon se nikde nenesou jen barvou nebo jen
   piktogramem: na telefonu musí být čitelný text (WCAG 1.4.1, zelená proti
   červené 1,16 : 1).

Pravidlo 7: nic z toho nesahá na `index.tsx`, `cil.tsx` ani `stavba.tsx`.
