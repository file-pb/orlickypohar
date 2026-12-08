# 2-design — kolo 1

Měřeno **z kódu, ne v prohlížeči**: 390 pt, obsah 358 pt. Kontrast
spočítaný podle WCAG z hexů `globals.css` a `theme.ts`.

## Co je dobře

1. **Stav regaty nese barva a písmo k ní se dopočítá.** Hlavní panel karty
   závodníka (`zavodnik.tsx` ř. 141–151) bere výplň `jede` / `stavZruseny`
   / `voda` a písmo přes `pismoNaVyplni`. Bílá na `--jede` #2f6b4f má
   6,29 : 1, na `--voda` #1f6f8b 5,67 : 1. Barva tu znamená stav rozjížďky
   a nic jiného, takže host na ní nic nezmění.
2. **Loď se pozná podle čísla na plachtě, ne jen podle jména.** Karta
   identity (`zavodnik.tsx` ř. 271–296): jméno 22 pt / 800, číslo 18 pt
   / 700 tlumeně, tabulkové číslice. Je to přesně to místo, kam patří
   „za koho posíláš“. Nemusí se vymýšlet nové.
3. **Na 390 pt je v *Přidat do posádky* jedna hlavní cesta.**
   `.pridat-do-posadky` má `minmax(16rem, 1fr)` (`globals.css` ř. 7138).
   Dva sloupce by potřebovaly 512 px, takže se oba formuláře skládají pod
   sebe. Nahoře je kód s plným tlačítkem, pod ním telefon s obrysovým
   (`.druhotne`, ř. 7141). Hierarchie sedí.
4. **Odebrání je červené až ve druhém klepnutí** (`moje-lode/page.tsx`
   ř. 339–347), takže červená se neplete se stavem.

## Co je špatně

### 1. Tři QR vypadají stejně a nic na nich neříká, co udělají

- **Nález** — Na webu mají QR pro kód do posádky i pro klíč telefonu týž
  rámeček `.qr` (`globals.css` ř. 969 a 974, pozadí #fdfbf7). Obě
  výsledné obrazovky nesou týž nadpis *Přidat do posádky*
  (`moje-lode/page.tsx` ř. 535 a 551). Rozdíl je jen v tom, že pod QR
  kódu stojí velký opisovatelný kód (`.kod-velky`) a pod QR klíče ne.
  Na kartě prezence je třetí QR téhož tvaru (`karta.tsx` ř. 816–817)
  a v appce čtvrtý (`lode/[lod].tsx` ř. 113–115, bílý rámeček 16 pt,
  kód 220 pt). Rámec přidává pátý: regatový klíč.
- **Proč to vadí** — Kapitán ukazuje QR a člověk ho skenuje. Ani jeden
  na obrazovce nepozná, jestli z toho bude role k lodi, nebo telefon
  posílající polohu, natož trvale, nebo jen na regatu. Plete se to
  přesně u člověka, který je stálou posádkou A a dnes jede jako host
  na B. Když naskenuje špatný QR, přepíše si klíč (`klic.ts` ř. 92–96).
- **Návrh** — Každé QR dostane **pruh v rámečku hned pod kódem**, ve
  stejném místě a stejném tvaru: jméno lodi s číslem plachty (16 px
  / 700, `--text` na #fdfbf7, 16,2 : 1) a pod ním na jedné řádce, co
  sken udělá (`--tlumeny`, 5,6 : 1). QR, která párují telefon (stálý
  i regatový klíč), mají v pruhu navíc piktogram telefonu. QR role ho
  nemá. **Žádná barva**, protože barvy stavu jsou obsazené (bod 4).
  Nadpisy obou výsledků na webu se musí lišit. Slova nechávám 4-jazyk.

### 2. Karta závodníka nemá kde říct „dnes za B, normálně za A“

- **Nález** — Karta identity ukazuje `data.lod` bez nadpisu
  (`zavodnik.tsx` ř. 272–290). Na 390 pt leží pod hlavním panelem.
  Ten má podle stylů v kódu kolem 216 pt, pod ním jsou případné pokyny. Přes rámec (bod 2: „velké jméno lodi aktivního klíče,
  pod ním tlumená řádka Stálý klíč: A“) dnes karta nemá ani návěští,
  ani druhý řádek. Jméno lodi tu nikdo nečte jako odpověď na otázku
  „za koho posílám“.
- **Proč to vadí** — Bez návěští je velké jméno B jen „moje loď“. Host,
  který čeká A, si pomyslí chybu, nebo si toho nevšimne. ZAVER bod 8
  na tuhle kartu staví jedinou ochranu do doby, než přijde heuristika.
- **Návrh** — Nad jméno dát návěští ve stylu, který appka už má pro
  *TELEFONY NA LODI* (`zavodnik.tsx` ř. 752: 11 pt / 700, caps,
  `tlumeny` #5d666f, 5,84 : 1). Jméno a číslo nechat, jak jsou. Pod ně
  při regatovém klíči dát 13 pt `tlumeny` řádku se stálou lodí. Regatový
  stav označit **štítkem bez barvy** (obrys `linka`, text `tlumeny`),
  stejně jako ZAVER značí osobu bez účtu. **Nepoužít `Karta obrys`.**
  Ten podle `ui.tsx` ř. 132 znamená „vlastní loď v pořadí“, takže by
  jedna barva nesla dva významy.

### 3. Obrazovka *Klíč k lodi* má odpověď menší než otázku

- **Nález** — `klic.tsx` ř. 102–113: nadpis *Klíč k lodi* (komponenta
  `Nadpis`), pod ním jméno lodi 16 pt / 600, tedy velikost běžného
  textu, a bez čísla plachty. Na kartě závodníka má táž loď 22 pt / 800
  s číslem.
- **Proč to vadí** — Jediná otázka té obrazovky je „ke které lodi je
  telefon“. Se dvěma sloty (stálý a regatový) by přibyl druhý řádek
  téže velikosti a nebylo by vidět, který z nich teď platí.
- **Návrh** — Převzít typografii karty identity ze `zavodnik.tsx`
  ř. 273–285 (22 / 800 a číslo 18 / 700), aby loď vypadala všude stejně.
  Aktivní slot velký nahoře. Neaktivní slot pod ním jednou řádkou
  13 pt `tlumeny`, bez karty.

### 4. Kapitánův seznam míchá lidi a telefony a host se nemá kam zařadit

- **Nález** — Pod *Kdo se mnou jezdí* (`moje-lode/page.tsx` ř. 324–384)
  je jeden `ul.seznam`. Lidé a telefony se v něm liší jen šedým štítkem
  za jménem: role proti „telefon“, oba `.stitek` (`globals.css` ř. 927,
  0,8 rem, `tlumeny` 5,84 : 1, obrys `linka` 1,32 : 1). Stav „neposílá
  polohu“ je štítek **téhož vzhledu** (ř. 354), takže stav a druh věci
  vypadají stejně. V appce je tentýž přehled jen o telefonech
  (`lode/[lod].tsx` ř. 103, *Klíče posádky*).
- **Proč to vadí** — Host je třetí druh člověka. Do jednoho seznamu
  se šedými štítky se dá zapsat jen dalším šedým štítkem, a ten se
  na telefonu ztratí. Kapitán tak nevidí na první pohled, kdo je trvale,
  kdo dnes a co posílá.
- **Návrh** — Jeden seznam, tři skupiny v pevném pořadí: stálá posádka,
  na regatu (s datem), telefony. Každá skupina dostane návěští stejného
  stylu jako v bodě 2, aby web i appka měly tentýž vzorec. Stav
  „neposílá polohu“ přesunout ze štítku do `.detail` za čárku, jako
  „poloha naposled …“ na ř. 355–359. Štítek tak zůstane jen druhu věci.

### 5. Pole pro kód v appce nemá viditelnou hranici a každé vypadá jinak

- **Nález** — `klic.tsx` ř. 177: pod polem je jen linka `tlumeny` při
  průhlednosti 0,3. Spočítal jsem asi #ced1d4 na bílé, tedy zhruba
  1,5 : 1 (odhad z míchání). `mam-kod.tsx` ř. 235: obrys `linka`
  1,32 : 1, 20 pt, proložené písmo. Web má pro hranici pole token
  `--hranice-pole` #878c93 s 3,39 : 1. Appka ho v `theme.ts` nemá.
- **Proč to vadí** — WCAG 1.4.11 chce u hranice ovládacího prvku 3 : 1.
  Na molu na slunci pole se 1,3–1,5 : 1 není vidět. Dvě různé podoby
  téhož úkonu (opsat kód) navíc nenaznačují, že jde o totéž, a ani
  naopak nijak neukazují, čím se různé kódy liší.
- **Návrh** — Přidat do `theme.ts` token `hranicePole` = #878c93
  (tmavá #656d75, jako web). Ohlídá ho `kontrola-tokenu.py`. Všechna pole
  pro kód v appce vzít podle vzoru `mam-kod.tsx`: obrys, 20 pt,
  proložené písmo. Rozdíl mezi kódy ať nese pruh z bodu 1, ne pole.

### 6. QR regatového klíče na kartě prezence

- **Nález** — Dnešní *Kód do posádky* je obrysové tlačítko `rz-btn sek`
  s ikonou QR (`karta.tsx` ř. 674–681). Po vystavení se ukáže QR
  `min(9rem, 40vw)`, na 390 px tedy 144 px (`globals.css` ř. 973).
- **Proč to vadí** — Pokud regatový klíč přibude vedle, a ne místo něj
  (ZAVER bod 2: „nahradí, nepřibude“), budou na řádku dvě stejná
  tlačítka s ikonou QR. Pak platí bod 1 dvakrát.
- **Návrh** — Zachovat totéž místo, tvar tlačítka i velikost QR
  a vyměnit jen obsah. QR dostane pruh z bodu 1. Barva žádná.

## Co bych potřeboval vědět

- **4-jazyk:** jak se jmenuje výsledek každého QR. Pruh z bodu 1 má
  jednu řádku, nejvýš kolem 34 znaků při 358 pt a 14 px.
- **3-ux:** má karta závodníka ukazovat stálou loď i mimo den regaty,
  když regatový klíč není? Podle toho je druhá řádka v bodě 2 trvalá,
  nebo podmíněná.
- **1-ergonomie:** stačí na kartě prezence QR 144 px na sken z ruky
  hosta přes stůl? Zvětšit ho by rozhodilo řádek laděný na 56 px.
- **6-byznys:** pokud kód a klíč splynou v jeden úkon, bod 1 se zmenší
  na jeden druh QR. Rozhoduje se to dřív, než se kreslí pruh?

## Čeho se nedotýkám

- Kolik cest a kroků a zda je kód s klíčem jeden úkon (1, 3, 6).
- Znění textů, nadpisů a jmen (4-jazyk) a zda „host“ je správné slovo
  (5-jachting).
- Stavy neposílání a jejich věty (3-ux, 7-psycholog). Jen trvám na tom,
  že žádný z nich nedostane barvu, která už znamená stav rozjížďky.
- **Odladěné obrazovky** (`AGENTS.md` pravidlo 7) žádný návrh nemění;
  dotčené soubory v jeho kotvě nejsou.
