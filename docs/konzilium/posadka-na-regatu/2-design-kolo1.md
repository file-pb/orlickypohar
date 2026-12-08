# 2-design — kolo 1

Měřeno z kódu na šířce telefonu 390 pt, kontrast vzorcem WCAG 2.x
(týž jako `app/src/lib/kontrast.ts`). Hexy jsou ze světlého režimu
`web/app/globals.css` ř. 2–22, 96, tmavý uvádím, kde se liší výsledek.

## Co je dobře

1. **Telefon už dnes ukazuje, za kterou loď posílá, a dost velce.**
   `app/src/app/zavodnik.tsx` ř. 271–290: jméno lodi 22 pt / 800, číslo
   plachty 18 pt vedle. Bod 4 návrhu (trasa za loď z přihlášky) tak má
   hotové místo, kde se to člověku ukáže, bez nového rozvržení. Obrazovka
   není mezi kotvami pravidla 7 (`AGENTS.md` ř. 214–223).
2. **Hotový tvar pro „zastaveno a proč“.** `.rp-duvod` (`globals.css`
   ř. 7867): plný text, levý pruh 3 px `--stav-zruseny` `#a8433a`, viditelný
   na každé šířce, ne jen v `title`. Kontrast 5,95 : 1 na `--papir`,
   5,23 : 1 na `--zvyrazneni` `#f3f0ea`. Konflikt z bodu 5 nepotřebuje nový
   token ani novou komponentu, a nový token by stejně zastavila
   `tools/kontrola-tokenu.py`.
3. **Tlumené písmo nese i na slunci.** `--tlumeny` `#5d666f` dává 5,84 : 1
   na papíru a 5,14 : 1 v rozbaleném detailu. Rozlišení „stálá posádka /
   host“ se dá postavit na štítku v tlumeném písmu, bez barvy.
4. **Prezence má barvu s jedním významem na stav.** `.rp-f.ok / .pozor /
   .ne` (ř. 7859–7861) a `.rp-stav-ok / -vr` (ř. 7865–7866) jsou tři
   hodnoty, ne paleta. Host do toho nemusí přidat čtvrtou.

## Co je špatně

- **Nález** — Kormidelník, jediná osoba přihlášky, která už je osobou
  (`Zavod.cs` ř. 757–758), se na kartě prezence vůbec neukazuje: `grep
  -rn ormidel web/app/sprava` nevrací nic, `karta.tsx` ř. 565–639 vypisuje
  kapitána (účet), telefon, e-mail a posádku jako text.
- **Proč to vadí** — pořadatel u prezence vidí jen kapitána účtu. Podle
  bodu 2 návrhu je to právě ten, kdo „se nepočítá“, když loď půjčil.
  Obrazovka, na které má platit pravidlo 1, ukazuje špatnou osobu jako
  jedinou jmenovanou.
- **Návrh** — v detailu (`.rp-fakta`) dát na první místo buňku osob
  přihlášky (kormidelník, pak posádka), kapitána účtu až za ně.

- **Nález** — Posádka jako jedna buňka se na 390 pt ořízne. `.rz-fk` má
  na telefonu dva sloupce (ř. 7323); šířka: 390 − 2 × 20 (`.obal`, ř. 329)
  − 2 (rámeček) − 2 × 12 (padding detailu) − 12 (mezera) = 312, tedy
  156 px na buňku, minus ikona 18 + 6 = **132 px textu**. `.rz-fc b` je
  `nowrap` s `ellipsis` (ř. 7327). Při 0,9 rem to je zhruba 18 znaků
  (odhad šířky znaku 7 px, neměřeno v prohlížeči). „Jan Novák, Petr
  Svoboda“ má 23.
- **Proč to vadí** — dnes se tím schová třetí člen, po bodu 3 by se
  schoval přesně ten, kvůli kterému prezence stojí (konflikt).
- **Návrh** — osoby přihlášky jako svislý seznam přes oba sloupce
  (třída `siroky`, jako poznámka na ř. 631), jedna osoba na řádek,
  vpravo štítek role v `--tlumeny`.

- **Nález** — Na telefonu jsou fakta řádku jen piktogram, text jde do
  `title` (`globals.css` ř. 7893–7896). Tracker kreslí tutéž ikonu `signal`
  ve třech barvách (`karta.tsx` ř. 343–373) a rozlišuje je jen barva.
  Zelená `#1c7d4d` proti červené `#a8433a` má mezi sebou 1,16 : 1.
- **Proč to vadí** — WCAG 1.4.1: význam nesený jen barvou. Kdyby se
  konflikt nebo host přidal jako další `Fakt`, na molu by ho daltonik
  a člověk na slunci neodlišil, a na telefonu by nebyl ani text.
- **Návrh** — konflikt z bodu 5 nikdy jako `Fakt`; vždy jako `.rp-duvod`
  pod řádkem (plný text, viditelný na všech šířkách) a s červeným pruhem.

- **Nález** — V řádku listiny na telefonu zbývá na jméno a piktogramy
  málo. Řádek „na místě“ má `padding-right: 132px` (ř. 7852), mini osa
  66 px + mezera 12 px (ř. 7872, 7899): 348 − 24 − 132 − 78 = **114 px**.
- **Proč to vadí** — značka hosta v souhrnu řádku by vytlačila
  zaplaceno / telefony / tracker na další řádek a řádek listiny přeroste
  56 px (ř. 7848), na které je laděná fronta.
- **Návrh** — v souhrnu řádku hosta neznačit vůbec; host je vlastnost
  osoby, ne lodi, a patří do detailu. V souhrnu jen konflikt, a to jako
  `.rp-duvod` pod řádkem.

- **Nález** — `--pozor-pismo` `#a05d00` v rozbaleném detailu dává 4,55 : 1
  na `#f3f0ea`, těsně nad mezí AA 4,5. `--pozor` `#e8900c` jako písmo na
  papíru jen 2,49 : 1.
- **Proč to vadí** — kdyby se „posádka nezapsaná“ (otevřená otázka 2)
  značila oranžovou v detailu, na slunci se ztratí; jako písmo `--pozor`
  neprojde vůbec.
- **Návrh** — „posádka nezapsaná“ značit stejně jako chybějící souhlas:
  `.rz-fc.chybi` (ř. 7333, `--voda` 4,98 : 1 na `#f3f0ea`), tedy prázdno
  jako zpráva, ne jako výstraha. Výstraha (červená) jen pro konflikt.

- **Nález** — Moje lodě v appce odlišují vlastní loď od cizí jen druhou
  řádkou v `--tlumeny` 14 pt („majitel / kapitán / posádka“,
  `app/src/app/lode/index.tsx` ř. 86–90, 158–169). Stav regaty je
  tlumený text na ř. 118–122.
- **Proč to vadí** — dojem: kdo je kapitánem A a v trvalé posádce B,
  vidí dvě stejné karty a nepozná, za kterou z nich dnes jede. Bod 6 to
  řeší jen pro hosta, ne pro trvalou posádku (otevřená otázka 4).
- **Návrh** — loď, u které je člověk zapsaný na dnešní regatě, nést
  v kartě řádkou v `--text` 700 (stejná váha jako `stitekStavu`, ř. 92),
  ostatní lodě beze změny.

- **Nález** — `zavodnik.tsx` ř. 271–290 ukáže jednu loď. Po bodu 4 se
  může lišit loď z přihlášky a loď, se kterou je telefon spárovaný
  (`KlicLodi`).
- **Proč to vadí** — posádka na břehu kontroluje právě tuhle kartu
  (komentář ř. 266–269). Když ukáže loď z přihlášky a mlčí o párování,
  nepozná, že telefon dřív visel jinde; když ukáže párování, lže o trase.
- **Návrh** — velké jméno a číslo plachty vždy z přihlášky; při rozdílu
  pod ně jedna řádka v `--tlumeny` 13 pt se spárovanou lodí. Bez barvy,
  protože to není chyba.

## Co bych potřeboval vědět

- **3-ux:** vidí rozhodčí konflikt z bodu 5 na kartě prezence
  (`karta.tsx`), nebo jinde? Podle toho, jestli `.rp-duvod` stačí, nebo
  potřebuje i odkaz na druhou loď.
- **5-jachting:** zapisuje se u prezence háček a trimař jménem, nebo jen
  počet? Jestli jen počet, seznam osob z mého druhého nálezu je zbytečně
  široký.
- **1-ergonomie:** bude se posádka zapisovat přímo na kartě prezence?
  Pak se mění výška řádku 56 px a moje měření řádku listiny neplatí.
- **Filip:** má se „host“ ukázat vůbec, nebo jen konflikt? Já bych
  hosta na prezenci ukazoval jen v detailu, štítkem bez barvy.

## Čeho se nedotýkám

- Počtu kroků a klepnutí při zápisu posádky (1-ergonomie).
- Formulací štítků a vět („host“, „stálá posádka“, text konfliktu);
  navrhuji jen tvar a token.
- Jestli pravidlo 1 v jachtingu platí (5-jachting).
- Stavitele trati, startu a cíle (`index.tsx`, `cil.tsx`, `stavba.tsx`,
  pravidlo 7): žádná značka hosta ani konfliktu na dlaždice cíle ani do
  panelu startu. Návrh je nepotřebuje a nic z výše uvedeného je nemění.
