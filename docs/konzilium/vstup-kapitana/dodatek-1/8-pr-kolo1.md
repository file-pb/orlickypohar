# PR a marketing — dodatek 1, kolo 1

Měřítko: první dojem z appky a klubovny, cesta jednou větou. Kód + `/appka` přes curl.

## Co je dobře

1. **Appka nikdy nekončí u přihlašovací zdi.** Sledování je „podlaha“
   (`app/src/lib/rozcestnik.ts:47–53`), takže nováček má kam jít, i když nic nemá.
2. **Rozcestník odpovídá na otázku „co teď“, nefunguje jako menu**
   (`rozcestnik.ts:4–7`). Dlaždice podle stavu člověka (závěr, bod 7) do něj zapadne
   bez nového konceptu.
3. **Appka už má vlastní adresu** `orlickypohar://` (`app/app.json:8`). Tlačítko
   *Otevřít appku* na konci webové přihlášky se dá postavit bez opisování kódu.
4. **Rámec 3 zkracuje frontu sám:** loď zapsaná pořadatelem je tím schválená.

## Co je špatně

**1. Nováček v appce nezjistí, že se do poháru dá přihlásit (A1).**
- **Nález:** nepřihlášený nemá nad podlahou žádnou dlaždici, a tak ho `kamRovnou` pošle
  rovnou na `/rocniky` (`rozcestnik.ts:149`). Rozcestník neuvidí. Jediná cesta ven je
  *Přihlásit* vpravo nahoře (`components/kebab.tsx:110–117`), která chce „kód z webu“.
  O poháru ani o přihlášce lodi tam není ani slovo.
- **Proč to vadí:** kdo si appku stáhl první (od kamaráda, v klubovně), dostane seznam
  ročníků a tlačítko, které se ptá na kód, který nemá. Appka působí jako aplikace pro
  diváky, a to přesně ve chvíli, kdy chce závodit.
- **Návrh:** nepřihlášenému dát nad podlahu dlaždici **Jezdím pohár**, s kontextem
  „přihlas loď — jednou za rok, pak jen klepneš“. Povede na `/prihlaska` v prohlížeči
  uvnitř appky. Rozcestník se tím ukáže (dvě dlaždice), bez nového pravidla.

**2. Pro iPhone appka není, a celý plán „appka u stolu“ s ní počítá (UC7, A1).**
- **Nález:** `web/app/appka/page.tsx:147–153`: „Pro iPhone zatím ne… web je plnohodnotná
  náhrada“. Poloha lodi ale chodí jen z appky (`VSTUP-LODI.md`, *Nová loď u stolu*,
  kroky 4–5).
- **Proč to vadí:** část kapitánů v klubovně appku nenainstaluje. Pokud průvodce u stolu
  čeká na *poloha přišla před 5 s*, fronta stojí kvůli kroku, který nejde dokončit. Věta
  „web je plnohodnotná náhrada“ navíc kapitánovi slibuje sledování, které web nedá.
- **Návrh:** stůl na appku nikdy nečeká (souhlasím se zadáním: mimo stůl). Cedule
  i konec přihlášky řeknou „Android: stáhni appku · iPhone: zatím bez polohy, závodíš
  normálně“. Rozhodnutí o vydání pro iPhone je Filipovo, tady uvádím jen dopad.

**3. Stránka `/appka` prodává appku divákovi, ne závodníkovi (A1, UC7).**
Podtitulek „Výsledky, kalendář… Totéž co na webu“ (`appka/page.tsx:59–61`) kapitána
odradí; důvod pro závodníka chybí. **Návrh:** „Jedeš pohár? Appka posílá polohu tvé lodi
a ohlásí start. Pro diváky výsledky a pořadí.“

**4. V klubovně není cedule a nikdo neví, co dělat ve frontě (UC7).**
- **Nález:** plán počítá s průvodcem na telefonu pořadatele (`VSTUP-LODI.md`, Cesta B).
  Na kapitána ve frontě nemyslí nic: žádný QR na zdi, žádná věta.
- **Proč to vadí:** fronta je nejlepší reklama i nejhorší dojem zároveň. Deset lidí, kteří
  stojí a nic nedělají, zatímco pořadatel u stolu za každého vypisuje pět kroků, uvidí
  pohár jako úřad. Odhad (měření patří 1-ergonomii): průvodce psaný bez fronty dává
  3–6 minut na novou loď, s čekáním na polohu i víc.
- **Návrh:** jedna cedule A4 u vchodu a na stole, tři řádky podle toho, kdo přichází:
  - **Přihlásil ses předem?** Řekni u stolu jméno lodi.
  - **Jsi v poháru, dnes nepřihlášený?** Řekni jméno lodi.
  - **Poprvé?** Naskenuj QR, ve frontě vyplň loď a sebe, u stolu jen ukážeš telefon.
  - Pod tím: Wi-Fi klubovny (bez dat formulář nepůjde) a „Jen dnes, do poháru nechceš?
    Řekni u stolu.“ (host, rámec závěru).
  - QR vede na `/prihlaska?zavod={dnešní regata}`, tedy na tentýž formulář jako UC1
    (`?zavod=` je v závěru, bod 2). Nový tok ani pojem nevzniká.

**5. Klubovnu se nedá říct jednou větou, dokud u stolu probíhá všechno (UC7).** Kapitán
v plánu jen čeká, takže pro něj žádná věta nevzniká. **Věta pro rozpravu, FB a ceduli:** *„Poprvé? Naskenuj QR na zdi, ve frontě
  vyplň loď a sebe, u stolu ukážeš telefon a zaplatíš startovné.“* Na stole pak zbyde
  jen to, co bez pořadatele nejde: podívat se na člověka a loď, potvrdit kategorii,
  *Zapsat a schválit*, startovné. Odhad ~30 s a 3–4 klepnutí pořadatele.

**6. Párování appky na konci webu předpokládá druhou obrazovku (A1, UC7).**
Appka páruje QR „z Mého účtu na webu“ (`mam-kod.tsx:210–258`); na jednom telefonu zbývá
galerie nebo opsat 8 znaků, a to se odloží „na doma“. **Návrh:** na konci přihlášky jedno
plné *Otevřít appku* (`orlickypohar://…` s kódem); QR a kód jen jako záloha.

**7. Jméno v obchodě a na ceduli visí na rozhodnutí pohár × série.**
Appka v obchodě i rozcestník se jmenují „Orlický pohár“ (`app.json:3`,
`index.tsx:100–102`). Přejmenování v obchodě je pomalejší a viditelnější než na webu.
**Návrh:** ceduli tisknout až po rozhodnutí Miloše, text na konstantě slovníku (závěr 6).

## Průchody, jak mají vypadat

**UC7 — nováček přijde rovnou do klubovny.** U vchodu cedule → ve frontě naskenuje QR →
formulář: loď nahoře, včetně „jak tě poznáme na vodě“ a fotky; dole o sobě a heslo →
*Založit účet a přihlásit loď* → obrazovka *„FAR STAR III — ukaž u stolu“*: velké jméno
lodi a znak, kategorie, kterou navrhl, a *Otevřít appku* (Android). U stolu pořadatel
najde loď mezi „přihlášenými předem“, podívá se na ni, potvrdí kategorii, klepne *Zapsat
a schválit* a vybere startovné. Appku a polohu kapitán dořeší, než vyplují. Vidí je pak
v appce i na kartě lodi.
*Měřítka:* přehlednost (cedule říká, co dělat ve frontě) · jednoduchost (jediný formulář,
stejný jako v lednu) · efektivita (u stolu ~30 s, žádné psaní pořadatele) · polidštění
(u stolu se mluví s člověkem, ne do tabletu).

**A1 — nováček poprvé v appce.** Spustí appku → rozcestník: **Jezdím pohár** (hlavní)
a *Sledování* → *Jezdím pohár* → `/prihlaska` v prohlížeči appky → odeslat → *Otevřít
appku* → appka přihlášená, dlaždice *Moje loď: čeká na rozhodčího*. 3 klepnutí mimo
formulář, žádný kód.

**A2 — přihlášený kapitán čeká nebo je schválený.** Spustí appku → s jednou dlaždicí
rovnou na *Moje loď* (`kamRovnou`) → štítek stavu se stejným slovem jako na webu
(*čeká na rozhodčího · nic nemusíš*). Když je schválený a regata vypsaná, hlavní je
*Přihlásit {loď} na {regata}*. Věta „Zatím nic… vidíš totéž co nepřihlášený“
(`ucet.tsx:111–112`) zmizí, jak říká závěr.

**A3 — přihláška na regatu z appky.** Dlaždice *Přihlásit FAR STAR III na Jarní vítr* →
loď vybraná, kormidelník předvyplněný → souhlas → *Přihlásit*. To jsou 3 klepnutí, jak
navrhuje moderátor. Na konci: „Pořadatel tě zapíše do startovní listiny. V klubovně
řekni jméno lodi.“ Stejná věta jako na ceduli.

**Dělba web × appka jednou větou:** *„Loď přihlásíš jednou na webu, všechno ostatní
v appce.“* Moderátorův návrh tím projde; doporučuji ho.

## Co bych potřeboval vědět

- **Filip:** iPhone před sezónou 2027 ano/ne (bod 2)? Je v klubovně Wi-Fi pro ceduli?
- **1-ergonomie:** čas u stolu „formulář ve frontě“ proti průvodci; mých 30 s je odhad.
- **9-rizika:** smí QR na zdi vést rovnou na přihlášku (antispam z bodu 14 závěru)?
- **5-jachting:** chodí častěji host na den, nebo nováček? Častější patří na ceduli první.

## Čeho se nedotýkám

Průvodce pořadatele (role rozhodčí/pořadatel), počty klepnutí (1), vzhled cedule
a dlaždic (2), znění štítků (4), práva QR a fotky (9), jméno pohár × série (Miloš).
