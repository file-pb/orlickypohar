# 3-ux — kolo 1

Měřeno z kódu, ne v prohlížeči ani v simulátoru. Cesty do posádky jsou dnes ve skutečnosti
čtyři: kód od kapitána, kód od pořadatele, žádost (`/ja/naroky`, jen web) a párování e-mailem
(`Parovani.cs`). K telefonu vede jediná cesta, pozvánka ke klíči.

## Co je dobře

- **Nic se nespotřebuje samo otevřením odkazu** (`web/app/klic/page.tsx` ř. 18–20,
  `pripojeni/kod-z-kotvy.tsx` ř. 11). Jednorázovou pozvánku tak nespálí QR načtené omylem.
- **Zamluvení místa pro člověka bez účtu** (`KodySprava.cs` ř. 108–142). Vyplnění účtu se do
  15 minut platnosti kódu vejít nemusí a člověk o místo nepřijde.
- **Chyby kódu mají vlastní pravdivé věty** (`web/lib/limit-vstupu.ts` ř. 75–79): propadlý,
  vyčerpaný, vymyšlený. Člověk ví, co udělat, a nemyslí si, že udělal chybu.
- **Telefon se umí odepnout sám bez účtu** a pořadatel odepne telefon zapomenutý v autě
  (`KliceEndpoints.cs` ř. 57–66, 131–136). Obojí řeší skutečné selhání tam, kde o něm víme první.
- **Tlačítka se řídí příznakem ze serveru** (`telefonyAzPoSchvaleni`, `moje-lode/page.tsx`
  ř. 186–189, `lode/[lod].tsx` ř. 52–54). Rozhraní nenabízí úkon, který by server odmítl.

## Co je špatně

### 1. Appka kód „Přidat se do posádky“ neumí, a hlásí přitom „Kód neplatí“
- **Nález** — `mam-kod.tsx` není zadání kódu do posádky, jak tvrdí `ZADANI.md`. Je to
  přihlášení účtu (`napoj`, 8 znaků, `klic-uctu.ts` ř. 108). Appka `/ja/pripojeni` nevolá nikde
  v `app/src`. Kdo opíše 6znakový kód od kapitána do „Mám kód“ (nabídka `nabidka.ts` ř. 42),
  dostane *„Kód neplatí. Vystav si na webu nový“* (`mam-kod.tsx` ř. 93). QR kódu do posádky nese
  `#kod=` (`web/lib/pripojeni.ts` ř. 48), sken v appce hledá `?kod=` (`klic-uctu.ts` ř. 147)
  a takový QR **mlčky přeskočí**: hledáček běží dál a nic se neděje.
- **Proč to vadí** — člen posádky s appkou v ruce má platný kód, appka mu tvrdí, že neplatí,
  a posílá ho na web „vystavit nový“, což jako posádka nesmí (`KodySprava.cs` ř. 194–197).
- **Návrh** — v appce **jedno** tlačítko „Naskenovat QR“, které podle adresy pozná druh
  (účet, posádka, klíč lodi, později regatový klíč) a pošle ho na správný endpoint. Neznámý
  druh dostane větu, ne ticho.

### 2. Připojení do posádky telefon nespáruje a nikdo to člověku neřekne
- **Nález** — po kódu skončí člověk na `/moje-lode?stav=nove` s větou *„Hotovo, k lodi jsi
  připojený“* (`moje-lode/page.tsx` ř. 55). Telefon dál neposílá nic. Spárovat vlastní telefon
  v appce nejde bez druhé obrazovky: „Vystavit pozvánku“ ukáže QR **na tomtéž telefonu**
  (`lode/[lod].tsx` ř. 105–122) a appka vlastní čtečku klíče nemá, jen systémovou kameru
  (`klic.tsx` ř. 19–22). Totéž po „Mám kód“: návrat na `/` (`mam-kod.tsx` ř. 101) bez slova
  o tom, že telefon za žádnou loď neposílá.
- **Proč to vadí** — kapitán i posádka s účtem věří, že „jsou napojení“, a na vodě telefon
  mlčí. Zjistí to až z mapy, tedy pozdě.
- **Návrh** — u lodi, kde mám roli, tlačítko „Posílat polohu za <loď> z tohohle telefonu“:
  server vystaví a rovnou uplatní klíč v jednom volání. Právo se nemění, `SmiVydavatAsync`
  (`KliceSprava.cs` ř. 59–72) už dnes takové osobě pozvánku dovolí. Pro člověka **s účtem**
  je to jeden úkon. QR zůstává pro telefon bez účtu.

### 3. Web posílá kapitána, který jede jinde, přesně tou cestou, kterou závěr ruší
- **Nález** — `web/app/menu.tsx` ř. 59–61: *„kapitán jedné lodi jede občas v posádce jiné,
  a tady zadá kód“*. Kód dá trvalou roli `Posadka` u lodi B (`KodySprava.cs` ř. 74–82), telefon
  dál drží klíč A a trasa jde za A. Navíc tím host získá **trvalé** právo vydávat klíče k B
  (`KliceSprava.cs` ř. 62–63).
- **Proč to vadí** — je to Filipův úvodní případ a rozhraní ho dnes navádí ke špatnému výsledku.
  Závěr `posadka-na-regatu` („Co se nemění“) říká, že host trvalé právo dostat nemá.
- **Návrh** — položka v menu i hlavička `/pripojeni` začnou otázkou „Jedeš dnes na jiné lodi?
  Naskenuj QR od jejího kapitána nebo u prezence“. Kód zůstane pod ní pro stálou posádku.

### 4. Kód od pořadatele u stolu je pro hosta bez účtu slepá ulička
- **Nález** — pořadatelův kód má strop nových účtů 0 (`KodyEndpoints.cs` ř. 225, výchozí
  `stropUctu = 0` v `KodySprava.cs` ř. 23, odmítnutí ř. 119). Host bez účtu dostane *„S tímhle
  kódem účet nevznikne … řekni si kapitánovi o kód pro posádku“* (`limit-vstupu.ts` ř. 78–79).
  Host s účtem dostane jen roli, telefon ne (bod 2).
- **Proč to vadí** — u stolu prezence je to jediná nabídka (`karta.tsx` ř. 663–682) a nevede
  k trase pro nikoho. Host účet mít nemusí (rámec, bod 3).
- **Návrh** — *Kód do posádky* zmizí z karty prezence **v tomtéž vydání**, ve kterém přibude
  regatový QR, ne později. Dva QR u stolu by pořadatel zaměňoval.

### 5. Sken klíče mlčky přepíše klíč, který telefon už drží
- **Nález** — odkaz `orlickypohar://klic?kod=` se uplatní hned (`klic.tsx` ř. 94–98) a nový klíč
  přepíše starý (`klic.ts` ř. 93–96) bez otázky i bez věty „dřív za A, teď za B“. Starý klíč na
  serveru platí dál a kapitán A u něj čte *„poloha naposled …“* donekonečna. Ruční pole se
  přitom ukáže, jen když telefon klíč nemá (`klic.tsx` ř. 156–186): ručně přepsat nejde, skenem ano.
- **Proč to vadí** — kdo dnes jede jako host, přijde o stálý klíč a příště musí za kapitánem A
  pro novou pozvánku. Kapitán A ztratí přehled o tom, který telefon je jeho.
- **Návrh** — u stálého klíče potvrzení *„Teď posíláš za A. Posílat místo toho za B?“*.
  Regatový klíč jde do druhého slotu bez otázky, ale s výslednou větou *„Dnes posíláš za B,
  po regatě zase za A“*.

### 6. „Za koho posílám“ má jediný prázdný stav pro dvě opačné situace
- **Nález** — `zavodnik.tsx` ř. 116–125 slévá „telefon nemá klíč“ a „loď dnes nejede“ do
  *„Dnes tvoje loď nikde nejede. Klíč k lodi vydá kapitán.“* Jméno lodi z klíče (`klic()`,
  `klic.ts` ř. 59–68) se na této obrazovce neukazuje vůbec.
- **Proč to vadí** — člověk se stálým klíčem čte radu, aby si šel pro klíč, a přepíše si ho
  (bod 5). Člověk bez klíče čte „tvoje loď“, přestože žádnou nemá. Je to přesně případ ze závěru
  (bod 9.1, poznámka 7-psychologa).
- **Návrh** — dva stavy: *„Telefon neposílá za žádnou loď. Naskenuj QR.“* a *„Posíláš za A
  (číslo plachty). A dnes nejede.“* Ten druhý bez tlačítka k párování.

### 7. Kapitán nemá jedno místo pro posádku, a odebrání osoby nechá její telefon posílat
- **Nález** — web „Kdo se mnou jezdí“ (`moje-lode/page.tsx` ř. 334–383) má dvě nepropojené
  řady, osoby a telefony. `KlicLodi` nezná držitele, jen toho, kdo pozvánku vydal. Odebrání osoby
  (`KodySprava.cs` ř. 222–244) klíčů nesahá a věta před odebráním to zamlčí (`moje-lode` ř. 341).
  V appce jsou jen telefony (`lode/[lod].tsx`): žádné osoby, žádné žádosti (appka nevolá
  `/naroky`), žádný kód do posádky. Kapitán, který používá jen appku, se o žádosti nedozví.
- **Proč to vadí** — kapitán neví, čí telefon je čí. Kdo odešel, dál posílá polohu za loď.
- **Návrh** — jeden seznam „Posádka“ na webu i v appce. Řádek je osoba s jejím telefonem, nebo
  telefon bez účtu, nebo host dnešní regaty. Telefon vydaný „tímhle telefonem“ (bod 2) se
  k osobě přiváže. Odebrání osoby nabídne odebrat i její telefon.

### 8. Web posádce schová telefony, které jí server i appka ukážou
- **Nález** — server dá výpis klíčů i posádce (`KliceEndpoints.cs` ř. 288 přes `SmiVydavatAsync`)
  a appka ho ukáže (`lode/[lod].tsx` ř. 147–201). Web po odkazu *„Loď a telefony →“* (`moje-lode`
  ř. 495–498) ukáže *„Kdo s lodí jezdí, vidí kapitán a majitel“* (ř. 325–329) a telefony ne.
- **Proč to vadí** — odkaz slibuje telefony a nedá je. Člen posádky nezjistí, jestli jeho telefon
  u lodi visí, a páruje znovu.
- **Návrh** — web ukáže posádce telefony jen ke čtení, stejně jako appka.

### 9. Pozvánku ke klíči nejde opsat a „uvidíš to jenom teď“ neplatí
- **Nález** — `/klic` radí *„kód opiš v appce do políčka“* (`klic/page.tsx` ř. 56–59). Kód má
  43 znaků base64url včetně `-` a `_` (`KliceSprava.cs` ř. 354–356). `.kod-velky` má 1,75rem
  a mezery 0,3em (`globals.css` ř. 965–966), to je asi 1 080 px textu proti zhruba 358 px obsahu
  na 390 pt (odhad z kódu). Tajemství navíc jede v adrese (`/moje-lode?klic=`, `moje-lode/akce.ts`
  ř. 69–71; `/klic?kod=`, `web/lib/klice.ts` ř. 30–32). Obnovení stránky QR ukáže znovu, takže
  věta *„Uvidíš to jenom teď“* (`moje-lode` ř. 558) neplatí. Kód do posádky přitom z adresy kvůli
  logům proxy zmizel (`pripojeni.ts` ř. 48).
- **Proč to vadí** — záloha pro případ, že nejde sken, nefunguje. Rozhraní tvrdí něco, co neplatí.
- **Návrh** — pozvánka dostane krátký opisovatelný kód, stejnou abecedou a délkou jako kód do
  posádky, a jede v kotvě `#`.

### 10. Texty říkají „klíč vydá kapitán“, server ho dá i posádce
- **Nález** — `zavodnik.tsx` ř. 124, `klic.tsx` ř. 76 (*„novou od kapitána“*), `klic/page.tsx`
  ř. 62. Server: `KliceSprava.cs` ř. 59–63.
- **Proč to vadí** — člověk čeká na kapitána, který je na vodě, i když mu pozvánku vystaví
  kdokoli z posádky na břehu.
- **Návrh** — „vydá ti ho kdokoli z lodi“. Znění nechávám 4-jazyku.

## Co bych potřeboval vědět

- **Filip:** smí přihlášený člověk s rolí u lodi dostat klíč pro svůj telefon bez QR (bod 2)?
  Právo se nerozšiřuje, mění se jen počet kroků.
- **6-byznys:** kolik klíčů dnes vydala posádka a kolik kapitán (`VydalUcetId`) a kolik lidí
  páruje přes web na počítači proti appce? Podle toho, jestli bod 2 předběhne regatový klíč.
- **1-ergonomie:** vlastní čtečka v appce (bod 1), nebo systémová kamera? Která je na molu
  jednou rukou rychlejší?
- **7-psycholog:** potvrzení před přepsáním stálého klíče (bod 5) dialogem, nebo jen výslednou
  větou s možností vrátit?
- **4-jazyk:** jak pojmenovat tři druhy QR, aby je jedna čtečka mohla ohlásit větou?

## Čeho se nedotýkám

Vizuál, barvy a rozměry řádků (2-design). Jména úkonů a slov kód, klíč, pozvánka (4-jazyk).
Jachtařská praxe skládání posádky (5-jachting). Pořadí stavby (6-byznys). Bezpečnost tajemství
v adrese řeším jen tam, kde rozhraní kvůli ní tvrdí nepravdu (bod 9).
