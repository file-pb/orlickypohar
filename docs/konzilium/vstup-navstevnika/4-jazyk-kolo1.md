# Názvosloví a čeština — kolo 1

## Typy příchozích

Z pohledu jazyka: jaké slovo má příchozí v hlavě a jaké nápis musí potkat.

| Typ | S čím přichází | Slovo v hlavě | Účet? |
|---|---|---|---|
| fanoušek, rodina posádky | odkaz z WhatsAppu, Google | *výsledky, pořadí, kde jedou* | ne |
| nový kapitán | výzva od Miloše, FB | *přihlásit loď, registrace* | vznikne s přihláškou |
| loňský kapitán | záložka, appka | *přihlásit se* (účet), pak *přihlásit loď* | má |
| člen posádky | QR z papíru, kód od kapitána | *připojit se, posádka, kód* | dnes ano, nemá ho odkud |
| rozhodčí, pořadatel | záložka | *přihlásit se* | má |
| host na jednu regatu | odkaz na regatu | *přihlásit se na regatu* | ne, zapíše ho pořadatel |

## Co je dobře

- **Slovník kapitána má jedno místo a test** (`web/lib/slovnik-kapitana.ts`,
  `web/testy/slovnik.test.ts:118`). Na něj se dá rozhodnutí z tohoto běhu
  pověsit, takže nezůstane jen v posudku.
- **Podstatná jména už jsou rozdělená:** *přihlášení* (účet, `login/page.tsx`
  nadpis) × *přihláška* (loď, `prihlaskaDoPoharu`). Chybí jen stejné rozdělení
  u slovesa.
- **Nadpisy nabídky *Závodím* / *Fandím*** (`menu.tsx:41, 48`) jsou v první
  osobě: člověk se v nich pozná sám, nemusí znát roli z modelu.
- **Blok *Ještě nemáš účet?*** (`login/page.tsx`, `a5de9cbc`) mluví k typům
  otázkou, kterou si člověk sám klade (*Fandíš?*, *Máš loď a chceš jet pohár?*),
  a fanouškovi výslovně říká, že účet nepotřebuje — to je přesně Filipova věta.
- **Formulář na regatě** pojmenuje obě slovesa správně vedle sebe: „Loď se na
  regatu přihlašuje z účtu kapitána. Přihlas se a vybereš svou loď“
  (`zavody/[zavod]/prihlaska/page.tsx:126`). Tohle je vzor.

## Co je špatně

1. **Holé *Přihlásit* v hlavičce nemá ani *se*, ani předmět.**
   - **Nález** — `layout.tsx:118`, na produkci odkaz *Přihlásit* na 390 pt
     vpravo nahoře (317–370 px). Sloveso bez zvratného *se* a bez předmětu
     se čte stejně dobře jako „přihlásit (loď)“. Filip na tom 7. 12. ztroskotal:
     hledal, kde loď přihlásit, a tohle je jediné *Přihlásit* na úvodu.
   - **Proč to vadí** — kapitán bez účtu klepne, skončí u hesla, které nemá;
     a obráceně tlačítko slibuje přihlášku, kterou za ním nenajde.
   - **Návrh** — **Přihlásit se**. Pravidlo pro celý web, do slovníku i testu:
     *přihlásit **se*** = jen účet; *přihlásit **loď** / **{loď}*** = jen pohár
     a regata; holé *přihlásit* bez *se* a bez předmětu se na obrazovce
     nepíše. *Se* je o 16 px delší (změřeno 390 pt); jestli se vejde vedle
     značky, je otázka na design.

2. **Vlastní texty už teď mluví o lodi zvratným *přihlásit se*.**
   - **Nález** — `napoveda/page.tsx:103`: „Přihlásit se dá až od chvíle, kdy je
     regata vypsaná“ (myšleno loď na regatu). `moje-lode/page.tsx:132`: „Na
     svoje lodě se musíš přihlásit“ — *přihlásit se na loď* je česky
     přihlásit se do posádky. `sprava/[serie]/prihlasky/page.tsx:142`: „Na
     přihlášky ročníku se musíš přihlásit“ — přihláška a přihlásit se v jedné
     větě pro dvě věci.
   - **Proč to vadí** — pravidlo z bodu 1 nedrží, dokud ho porušuje nápověda,
     která ho má vysvětlovat; a stejná věta se čte dvěma způsoby.
   - **Návrh** — nápověda: „Přihlásit loď jde až od chvíle, kdy je regata
     vypsaná.“ Moje lodě: „Svoje lodě uvidíš, až se **přihlásíš**.“ Správa:
     „Přihlášky uvidíš, až se přihlásíš.“ (Vzor: na-+akuzativ jen u regaty.)

3. **Jedna věc, dvě tlačítka v opačném pořadí, a obě vedou účtem.**
   - **Nález** — přihlašovací stránka: „Přihlásit loď a založit účet“;
     odeslání přihlášky nepřihlášeného: „Založit účet a přihlásit loď“
     (`serie/[slug]/prihlaska/page.tsx:402`). Přihlášený vidí
     `prihlasitLodDoPoharu(rok)` — třetí podobu téže věci.
   - **Proč to vadí** — dvě jména pro jeden úkon čtenář bere jako dva úkony;
     „Založit účet“ na prvním místě je přesně to, co Filip nechce
     propagovat (účet je vedlejší následek lodi, ne cíl).
   - **Návrh** — všude `prihlasitLodDoPoharu(rok)` = „Přihlásit loď do poháru
     2027“; nad tlačítkem nepřihlášeného jedna věta pravdy o následku:
     „S přihláškou ti vznikne účet — e-mail a heslo z formuláře.“

4. **Posádce stránka slibuje, co se nestane.**
   - **Nález** — tlačítko „Připojit se k lodi“ (`pripojeni/page.tsx`)
     nepřihlášeného tiše pošle na přihlášení (`pripojeni/akce.ts:22`); o účtu
     stránka nemluví ani slovem. Podtitulek „Kód dostaneš od pořadatele
     **při registraci**“ (`:46`) navíc míní stůl na regatě, a *registrace* je
     zároveň slovo, které slovník kapitána pro účet zakázal
     (`slovnik.test.ts:118` chytá jen *zaregistr-*, tohle proklouzne).
   - **Proč to vadí** — člověk z QR klepne, uvidí heslo, které nemá, a nemá
     z čeho pochopit proč. Třetí význam *registrace* (stůl) se plete s účtem.
   - **Návrh** — podtitulek: „Kód ti dá kapitán lodi, nebo pořadatel u
     prezence.“ Dokud tok posádky bez účtu nevyřeší jiné obory, pod tlačítko
     větu pravdy: „K připojení potřebuješ účet.“ Do testu přidat
     `/(?<!\p{L})[Rr]egistrac/u` pro texty kapitána a posádky.

5. **Stránka účtů je anglicky.**
   - **Nález** — `ucty.klihovka.cz` (moderátorský nález: *Welcome back! ·
     Loginname*); vede tam odkaz „pokračuj na stránce účtů“ u zapomenutého
     hesla (`login/page.tsx`).
   - **Proč to vadí** — česky mluvící web pošle člověka v nejistém okamžiku
     (zapomněl heslo) do cizího jazyka; vypadá to, že odešel jinam.
   - **Návrh** — přepnout výchozí jazyk instance poskytovatele na češtinu
     (dojem, že to poskytovatel umí, neověřeno — viz otázky); do té doby
     odkaz: „pokračuj na stránce účtů (zatím anglicky)“.

6. **Kapitán čeká na *potvrzení* od kapitána.**
   - **Nález** — `pripojeni/page.tsx`: „Teď ji musí **potvrdit** kapitán lodi“
     a „Žádost uvidí její kapitán a **potvrdí** ji“. Slovník: *potvrdit* jen
     prezence a e-mail (ZAVER vstup-kapitana bod 6).
   - **Proč to vadí** — od 7. 12. chodí ověřovací mail; „potvrdit“ teď
     znamená i klepnout na odkaz v poště a čtenář může čekat mail.
   - **Návrh** — „Teď ji musí **přijmout** kapitán lodi — do té doby k lodi
     nepatříš.“

7. **Táž soutěž: *Ročník 2027* v hlavičce, *pohár 2027* na přihlášce.**
   - **Nález** — hlavička i *Fandím* „Ročník 2027“ (`layout.tsx`,
     `menu.tsx`), přihláška „do poháru 2027“ (`slovnik-kapitana.ts`).
     Slovník rozhodl „rok místo ročníku“, ale jen pro texty kapitána.
   - **Proč to vadí** — nováček hledá *pohár*, o kterém slyšel; v hlavičce
     ho nenajde pod tím jménem. Slabší než body 1–4.
   - **Návrh** — „Pohár 2027“ přes konstantu `POHAR`, aby rozhodnutí
     pohár × série (Miloš) změnilo i hlavičku.

## Co bych potřeboval vědět

- **Filip:** smí být v hlavičce „Přihlásit se“ jen pro ty, kdo účet mají
  (rozhodčí, pořadatel, kapitán), a kapitán bez účtu vchází jinudy? Pak
  blok *Ještě nemáš účet?* je pojistka, ne hlavní dveře — a jeho nadpis by
  měl být o lodi, ne o účtu.
- **2-design:** vejde se „Přihlásit se“ (+16 px) na 390 pt vedle značky?
  Logo dnes končí na 202 px a navigace začíná na 201 px.
- **3-ux / 9-rizika:** jak se jmenuje vstup posádky bez účtu, až ho postavíte —
  *připojit se k lodi*, nebo *přidat se do posádky*? Kapitán má „Přidat do
  posádky“ (ZAVER bod 8); obě strany by měly mít tentýž kořen.
- **5-jachting:** říká se na Orlíku stolu u regaty *registrace*, nebo
  *prezence*? Podle toho padne text v bodě 4.
- **Moderátor / provoz:** umí poskytovatel identity češtinu na přihlašovací
  stránce (výchozí jazyk instance)?

## Čeho se nedotýkám

- Kde co na úvodu a v hlavičce stojí a jak je to velké — design.
- Jestli posádka bez účtu smí projít a jak — UX a rizika; jen chci, aby text
  nelhal, dokud to neplatí.
- Počty klepnutí — ergonomie. Kdy v roce kdo chodí — jachting.
- Rozhodnutí *vstup-kapitana*: slovník přebírám a jen ho rozšiřuji o
  sloveso *přihlásit se*.
