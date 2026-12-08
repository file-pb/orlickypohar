# 8-pr — kolo 1

Měřítko: člověk, který dostane kód nebo QR poprvé. Délky měřím z kódu,
ne v prohlížeči: při 390 pt a písmu 16 px počítám asi 40 znaků na řádek.

## Co je dobře

1. **Web `/pripojeni` začíná větou, která obstojí sama:** „Kód ti dá kapitán
   lodi.“ (`web/app/pripojeni/page.tsx` ř. 53). Kdo přišel z QR, ví hned,
   odkud kód je a že je na správném místě. Kód se předvyplní z kotvy a nic
   se neodešle samo (`kod-z-kotvy.tsx`), takže omylem naskenovaný QR nikoho
   nikam nezapíše.
2. **Stránka `/klic` říká v první větě, co se stane, a hned ruší největší
   obavu:** „Tímhle se telefon spáruje s lodí… **Účet k tomu nepotřebuješ.**“
   (`web/app/klic/page.tsx` ř. 39–40). Přesně tohle chce slyšet host, který
   jede jednou.
3. **QR vede přes web, ne rovnou do appky** (`klic/page.tsx` ř. 12–16).
   Kdo appku nemá, neskončí ve slepé uličce, ale na stránce, která mu poradí.
   Pro první dojem je to rozdíl mezi „nefunguje to“ a „aha, musím si stáhnout
   appku“.
4. **Rámec ruší nejhorší první dojem u stolu prezence:** dnešní *Kód do
   posádky* (`karta.tsx` ř. 663–681) dává cizímu člověku z jedné regaty
   **trvalou** roli a jeho jediné vysvětlení je `title`, který na dotykovém
   telefonu nikdo neuvidí (ř. 676). Regatový QR ho nahradí.
5. **Rozhodnutá věta „Dnes posíláš za A“** (ZAVER posadka-na-regatu, bod 8)
   je přesně ten typ věty, který se dá říct jednou a nevysvětlovat. Dnes
   karta závodníka ukáže jen velké jméno lodi bez slovesa
   (`app/src/app/zavodnik.tsx` ř. 271–291).

## Co je špatně

### 1. Kód do posádky v appce zadat nejde a v appce se to nedozví
- **Nález** — Zadání tvrdí, že kód *Přidat se do posádky* jde zadat v appce
  v `mam-kod.tsx`. Není to pravda: *Mám kód* napojuje telefon na **účet**
  (osm znaků, `klic-uctu.ts` ř. 108), kód do posádky má šest
  (`PripojovaciKod.cs` ř. 110). Kdo v appce naskenuje kapitánův QR
  `/pripojeni#kod=…`, tomu se **nestane nic**: hledáček cizí QR mlčky
  přeskočí a běží dál (`mam-kod.tsx` ř. 110–118). Kdo kód opíše, dostane chybu
  k účtu. Přitom web slibuje: „Kdo ho zadá, uvidí loď u sebe v appce.“
  (`moje-lode/page.tsx` ř. 544).
- **Proč to vadí** — Nováček s appkou v ruce udělá to nejpřirozenější:
  otevře appku, najde *Mám kód* a naskenuje. Ticho po skenu je nejhorší
  první dojem, jaký produkt může dát; člověk nepozná, jestli je chyba v kódu,
  v telefonu, nebo v něm. Kapitán pak u mola vysvětluje na tři věty, proč
  „kód“ v appce není ten „kód“.
- **Návrh** — Hledáček v appce (*Mám kód* i *Klíč k lodi*) pozná všechny tři
  naše QR a u cizího řekne jednou větou, kam patří, místo mlčení. Například:
  „Tohle je kód do posádky lodi. Zadává se na webu, otevřu ti ho.“

### 2. Dvě různé věci pod jedním nadpisem „Přidat do posádky“
- **Nález** — V Mých lodích má nadpis *Přidat do posádky* jak kód (role
  k lodi, 15 minut, víc lidí), tak QR klíče (telefon, 48 hodin, jeden
  telefon) (`moje-lode/page.tsx` ř. 535, 551, 565). Kdo klíč naskenuje,
  přistane na stránce *Klíč k lodi*, ne *Přidat se do posádky*.
  Tlačítko *Poslat odkaz do telefonu* (ř. 601) nic nepošle, ukáže QR
  k vyfocení (ř. 553).
- **Proč to vadí** — Kapitán slíbí „přidám tě do posádky“, člověk naskenuje
  a vidí „spáruj telefon“. Nesedí slib a výsledek. Opačně: kdo zadal kód,
  myslí si, že je hotový, ale jeho telefon nic neposílá. To se ukáže až na
  mapě, tedy veřejně a pozdě.
- **Návrh** — Nadpis nese to, co se stane **příjemci**, ne kapitánovi:
  „Do posádky (stálé)“ a „Telefon na loď“, tlačítko „Ukázat QR pro telefon“.
  Sloveso *poslat* jen tam, kde se opravdu něco odešle.

### 3. Slovník, se kterým se nováček potká na první cestě, má 14 sloves
- **Nález** — Po cestě do posádky a k telefonu člověk potká: *přidat se,
  připojit se, požádat o připojení* (`pripojeni/page.tsx` ř. 52, 139;
  `moje-lode` ř. 251), *napojit, odpojit* (`mam-kod.tsx` ř. 205, 237),
  *spárovat, uplatnit pozvánku* (`klic.tsx` ř. 185, `klic/page.tsx` ř. 50),
  *odepnout, připnout, zapomenout klíč* (`klic.tsx` ř. 134–150), *vystavit,
  ukázat kód, poslat odkaz* (`moje-lode` ř. 586, 601) a k tomu podstatná
  jména *kód, QR, pozvánka, klíč, odkaz*. *Odpojit* v *Mám kód* znamená
  něco jiného než *Odpojit telefon* v *Klíči k lodi*.
- **Proč to vadí** — Jednou větou se to říct nedá, a co se nedá říct jednou
  větou, to kapitán na molu neřekne. Řekne „naskenuj to“ a zbytek nechá
  na náhodě.
- **Návrh** — Navenek přežije jen jeden úkon, **naskenovat QR**, a věta po
  skenu pojmenuje výsledek. *Klíč*, *pozvánka*, *spárovat* a *uplatnit*
  zůstanou ve správě telefonů, ne na cestě nováčka. Konkrétní jména
  rozhodne 4-jazyk. Já trvám na pravidle, že **na první cestě je jedno
  sloveso**.

### 4. Po skenu chybí věta „kde teď jsi a do kdy“
- **Nález** — Po uplatnění klíče appka ukáže jméno lodi a „Trasy z tohohle
  telefonu se posílají téhle lodi.“ (`klic.tsx` ř. 107–113). Neřekne, jak
  dlouho, ani co se stalo se stálou lodí. Po regatovém klíči (rámec, bod 2)
  se z toho stane hlavní otázka hosta: „a moje loď?“
- **Proč to vadí** — Host, který je stálou posádkou A a dnes jede na B, si
  nebude jistý, jestli skenem A neztratil. Nejistota vede k tomu, čeho se
  rámec bojí: ke spárování znovu a přepsání stálého klíče.
- **Návrh** — První věta po skenu regatového QR, velkým písmem, dvě řádky
  při 390 pt: **„Dnes jedeš na Luně CZE 123. Po regatě se telefon sám vrátí
  k Bóře.“** Bez účtu, bez slova klíč.

### 5. Nic z toho se nedá vyfotit a poslat do skupiny posádky
- **Nález** — Kód do posádky platí 15 minut (`pripojeni/page.tsx` ř. 93,
  `moje-lode` ř. 544). QR klíče platí 48 hodin, ale jen pro jeden telefon
  a „Uvidíš to jenom teď“ (`moje-lode` ř. 558, `lode/[lod].tsx` ř. 117).
  Na QR ani pod ním není jméno lodi, takže vyfocený QR neřekne, k čemu je.
- **Proč to vadí** — Kapitán to v praxi udělá tak, že večer před regatou
  pošle fotku do skupiny. Kód do rána propadne, QR klíče spotřebuje první,
  kdo ho naskenuje, a ostatní dostanou chybu. Fotka bez popisu je navíc pro
  příjemce anonymní čtvereček (můj dojem: připomíná podvodný odkaz).
- **Návrh** — Pod každým naším QR stojí řádka, která je součástí snímku
  obrazovky: **„Luna CZE 123 · na Regatu Orlík 12. 6. · platí do 18:00 ·
  pro 1 telefon“**. U regatového QR tak fotka, kterou pořadatel nebo
  kapitán pošle dál, vysvětlí sama sebe.

### 6. Účet z kódu je na první dojem příliš velký krok
- **Nález** — Kdo kód zadá bez účtu, dostane pět polí a heslo s pravidly
  „Aspoň 8 znaků, velké i malé písmeno, číslice a zvláštní znak“
  (`pripojeni/page.tsx` ř. 175–198). Nad formulářem ho upozorní poznámka
  o dvou cestách, asi 150 znaků, tedy čtyři řádky při 390 pt, než uvidí
  pole na kód (ř. 55–58).
- **Proč to vadí** — Host z jedné jízdy účet mít nemusí (rámec 3), ale tahle
  stránka mu ho nabízí jako hlavní cestu, protože *Přidat se do posádky* je
  v menu (`menu.tsx` ř. 61) a host QR klíče nepozná od kódu.
- **Návrh** — Věta na ř. 56–57 se otočí, ať první čte host: „Jedeš jen
  dnes? Stačí naskenovat QR od kapitána, účet nepotřebuješ.“ Účet až druhý.

### 7. Drobnost, která kazí dojem
- **Nález** — „na Mojich lodích“ (`klic/page.tsx` ř. 34), jinde „Mých
  lodích“. Překlep na stránce, kam člověk přijde jako první.
- **Proč to vadí** — překlep na první stránce ubírá důvěru (dojem).
- **Návrh** — „v Mých lodích“.

## Co bych potřeboval vědět

- **3-ux:** Dá se v rámci „jeden sken“ (ZAVER bod 2) zařídit, aby jeden
  regatový QR šel poslat do skupiny pro víc lidí, nebo platí „jeden QR,
  jeden telefon“? Podle toho se liší řádka pod QR (nález 5).
- **6-byznys:** Kolik hostů na regatu čekáš? Pokud jednotky, stačí řádka
  pod QR; pokud desítky, chce to tlačítko *Sdílet* do systémového menu.
- **4-jazyk:** Jaké jedno slovo dostane QR pro hosta? Navrhuji, aby
  příjemce slovo *klíč* vůbec neviděl (nález 3).
- **Filip:** Má appka umět zadat kód do posádky (nález 1), nebo má
  hledáček jen poslat na web? Obojí je čistší než dnešní ticho.
- **7-psycholog:** Stačí věta „Po regatě se telefon sám vrátí k Bóře.“
  k uklidnění, nebo host potřebuje i tlačítko „vrátit hned“?

## Čeho se nedotýkám

- Mechaniky klíčů, slotů, práv a okna regaty (rámec, 3-ux, rizika).
- Bezpečnosti kódu v adrese: `/klic` čte `?kod=` z dotazu
  (`klic/page.tsx` ř. 7, 23), zatímco `/pripojeni` se od 6. 12. přesunul
  na kotvu. Jen to zmiňuji pro toho, kdo hlídá rizika.
- Barev, kontrastu a rozložení obrazovek (2-design), počtu kroků a práce
  jednou rukou (1-ergonomie), jachtařské praxe pojmenování posádky
  (5-jachting), pořadí stavby (6-byznys) a odladěných obrazovek appky.
