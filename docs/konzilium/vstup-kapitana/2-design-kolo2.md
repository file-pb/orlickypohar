# Vizuální design a grafika — kolo 2

Kontrasty znovu spočítané z hex tokenů (WCAG 2.x); polohy dál odhad z CSS.

## Kde ustupuju

- **A — samostatná stránka „Moje přihlášky": ustupuji.** Otázku jsem položil, nikdo
  ji nepodložil a druhá stránka je nový pojem proti připomínce 3. Stav patří do karty
  lodi v *Moje lodě*; kostra níž.
- **G — „má výzva svítit celý rok?": ustupuji ve prospěch 3-ux.** Výzva podle stavu
  přihlášeného otázku řeší: schválený kapitán výzvu do poháru nevidí vůbec, takže
  nemusí „zeslábnout na obrys" — dostane místo ní svůj další krok.
- **E — moje „převzetí plné, odeslání obrys" jako samostatná oprava: ustupuji**
  do dvoukroku 1-ergonomie (níž). Hierarchii držím, jen bydlí v kroku 1.

## Kde držím

- **A — barva stavu znamená všude totéž, a štítek stavu nesmí vypadat jako tlačítko.**
  Držím paletu `.stitek-prijeti` (`globals.css:1607–1614`): plná světlá plocha
  `--zvyrazneni`, tučné písmo, **bez obrysu**. Obrys v `--voda` už nosí
  `.tlacitko.druhotne` (`:680`); štítek „čeká" s modrým obrysem by se četl jako
  klepací. Kontrast na `--zvyrazneni`: čeká `--voda` 4,98, vráceno `--vystraha` 5,72,
  v poháru `--stav-vypsany` **4,51** (na hraně, nesmí světlat), odmítnuto
  `--stav-zruseny` 5,23; tmavě 6,31 / 5,39 / 7,16 / 4,83. Barva nikdy sama: štítek
  vždy nese slovo (WCAG 1.4.1).
- **A — červená jen ve druhém klepnutí.** Filipova připomínka 1 to potvrzuje:
  *Odebrat…* je u člena posádky jediný úkon a je červený (`moje-lode/page.tsx:234–242`),
  takže řádek člověka se čte jako varování. Červená = „tohle bere", patří až do
  rozbaleného potvrzení, ne do první úrovně.
- **C — hlavní úkon řádku plný, ostatní pilulky.** Dnešní obrácení platí
  (`.stavy button` 0,1,1 přebije `.tlacitko` 0,1,0, `prihlasky/page.tsx:287–301`).
  Jeden úkon *Předat a schválit* (3-ux, 1-ergonomie) = jedno plné `.tlacitko`
  mimo `.stavy`. Druhé klepnutí 9-rizika přijímám; jeho potvrzovací tlačítko je
  **plné, ne červené** — předání nic nemaže, a kdyby bylo červené, rozhodčí by
  u každé ojeté lodi klepal na „nebezpečí" a červená by přestala varovat.
  *Zamítnout převzetí i přihlášku* je červené ve druhém klepnutí. Kdo smí: patří
  9-rizika a 3-ux. Vizuálně jen: kdo nesmí, nevidí zašedlé tlačítko, ale štítek
  *rozhoduje rozhodčí* (`:313` už takovou větu má).
- **G — výzva je tlačítko a stojí na čtyřech místech** (shoda moderátora č. 4),
  pravidlo níž.

## Kde jsme se shodli

- **A — kostra *Moje lodě* podle úkolů kapitána** (můj návrh pro 3, 1, 7, 4):
  1. **Karta každé lodi** (název, plachta). První řádek karty = **štítek stavu
     v poháru 2027** + datum + kdo rozhoduje; u vrácené a odmítnuté důvod hned pod
     ním. Loď v převzetí je taky karta, ve stavu *čeká na rozhodčího*
     (dnešní *Moje žádosti*, `:196–210`, zmizí jako oddíl).
  2. **Jeden plný úkon na kartě, jen když čeká na kapitána:** vrácená → *Opravit
     a poslat znovu*; v poháru a regata vypsaná → *Přihlásit na {regata}*; loňská →
     *Přihlásit do poháru 2027*. Čekající ani odmítnutá plné tlačítko nemá — nic
     nedělá; má jméno a klepací kontakt (shoda č. 2) jako odkaz.
  3. **Kdo se mnou jezdí:** jeden seznam lidí; u člověka role a dva malé stavy
     *má appku* / *telefon posílá polohu* (paleta výš). Pod seznamem jedno obrysové
     *Přidat člověka*. Dnes jsou *Vystavit kód* (`:304`) a *Vystavit pozvánku*
     (`:390`) dvě plná tlačítka stejné váhy pro dva oddíly — porušuje „plné je
     jedno" (`globals.css:679`) a vizuálně tvrdí, že jsou rovnocenné.
  4. **Výjimky naposled:** *Odebrat*, *Vypnout sledování* v rozbalení u člověka,
     červené až po rozbalení.
- **J — souhlasím se všemi body.** K 5 a 6 jsem autor; 1–4, 7–17 mimo můj obor bez
  námitky. K bodu 5: na dotyku dává `:where(button)` min. 44 px už dnes
  (`globals.css:6748`), takže stačí ověřit vykreslenou výšku `.stavy button`, ne psát
  nové pravidlo (odhad 1-ergonomie ~30 px platí bez dotyku).

## Nové, co vylezlo z cizích posudků

- **Odkaz na ročník v hlavičce je na telefonu skrytý** (`jen-siroke`, 1-ergonomie 7,
  8-pr 1). Proto úvod a menu nejsou „navíc", ale jediné dveře na 390 pt.
- **V lednu výzva nesvítí nikde** (8-pr 3, `registrace-lodi.ts:19–24`). Vizuální
  důsledek: plné tlačítko, které vede na „registrace ještě není", je lež tvarem.
  Pravidlo pro tento stav v G.
- **„Registrace" je stůl u regaty** (4-jazyk 2). Tlačítko *Přihlásit loď do poháru
  2027*: 30 znaků, tučně 16 px ≈ 270 px, vejde se na řádek v 358 px i v hero.
- **Dvoukrok registrace** (1-ergonomie 4–5) řeší hesla i S5 a dá hierarchii místo.

### G — jedno pravidlo výzvy

| Kdo | Úvod (hero pod živou větou) | Menu *Závodím*, 1. položka | Ročník pod podtitulkem | Lodě ročníku |
|---|---|---|---|---|
| nepřihlášený / bez lodi | plné *Přihlásit loď do poháru 2027* | *Přihlásit loď do poháru* | plné, totéž | 0 lodí: plné v `.prazdno`; jinak obrys |
| má loňskou loď | plné *Přihlásit {loď} do poháru 2027* | totéž | plné, totéž | obrys |
| čeká / vráceno | štítek stavu + odkaz *Moje lodě* (vráceno: plné *Opravit*) | *Moje lodě* se štítkem | štítek stavu | nic |
| schválený | plné *Přihlásit na {regata}*, je-li vypsaná; jinak nic | *Moje lodě* | nic | nic |

**Leden bez zveřejněného ročníku:** je-li 2027 zveřejněný před výzvou (8-pr),
nic dalšího netřeba. Jinak: na úvodu žádné plné tlačítko; `/registrace` (8-pr)
ukáže stránku s větou, odkdy půjde přihlásit, bez formuláře. Plné tlačítko smí
stát jen tam, kde po klepnutí jde něco udělat.

## Use case kapitána z mého oboru

**UC-D1 Nováček z vyhledávače se přihlásí do poháru (S1, S2), 390 pt, nepřihlášený.**
1. Úvod: nejtěžší po fotce je jediné plné tlačítko *Přihlásit loď do poháru 2027*
   pod živou větou (hero 200 px, `globals.css:558`). 1 klepnutí.
2. Krok 1 ze 2 — Loď (název, plachta, typ, kategorie). Jediné plné: *Pokračovat*.
   Při podobné lodi nahoře rámeček s plným *Je moje, požádat o převzetí*;
   *Pokračovat* zůstane, ale obrysem a se zaškrtnutím *Moje loď je jiná*.
3. Krok 2 ze 2 — O tobě a heslo. Plné: *Založit účet a přihlásit loď*.
4. Konec: `.hlaska` s levým proužkem barvy stavu „čeká" a štítkem *Čeká na schválení*;
   plné *Moje lodě* (tam se bude vracet), obrys *Stáhnout appku*.
   - Přehlednost: v kroku jedno plné tlačítko. Jednoduchost: žádný nový pojem.
     Efektivita: 4 klepnutí. Polidštění: stav slovem i barvou, ne kódem.

**UC-D2 Kapitán zjistí, že je schválený, a přihlásí se na regatu (S7, S8).**
1. Menu *Závodím* → *Moje lodě* (2 klepnutí; s poštou rovnou odkaz z e-mailu).
2. Karta lodi: zelený štítek *V poháru 2027 · schválil {rozhodčí} 12. 1.*, pod ním
   jediné plné *Přihlásit na Jarní vítr*.
3. Přihláška na regatu: posádka, souhlas, plné *Přihlásit {loď}*.
4. Zpět na kartě: štítek *čeká na zapsání* („čeká"), pak *zapsaná* („v poháru") —
   táž paleta pro pohár i regatu, kapitán se ji učí jednou.

## Podmínka

1. **Jeden komponent „štítek stavu" s jednou paletou** (čeká / vráceno / v poháru /
   odmítnuto) dřív než jednotlivé obrazovky — jinak každá obrazovka vymyslí barvu
   sama a pravidlo „barva = význam" se rozpadne hned při stavbě.
2. **Hierarchii ověřovat na vykreslené stránce, ne na třídě v JSX.** `.stavy`
   ukazuje, že `className="tlacitko"` nic nezaručuje; kontrola (např. rozšíření
   `tools/dotyk-webu/kontrola.mjs`) má číst spočítaný styl: na obrazovce nejvýš
   jedno plné tlačítko na kartu a hlavní úkon plný.
