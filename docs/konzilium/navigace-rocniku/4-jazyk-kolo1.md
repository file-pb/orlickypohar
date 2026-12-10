# 4-jazyk — kolo 1

Bez prohlížeče. 390 px beru z `ZAVER.md` bod 4 (dlaždice 77–134 px, pod
prahem `10.75rem`, kreslí se krátká podoba); zbytek je doložen řádkem kódu.

## Co je dobře

1. **Zrušením Kalendáře ve správě zbyde slovo „kalendář" jen pro jednu věc:
   veřejnou stránku.** Hlášky už dnes mluví o *kalendáři na webu*
   (`stav-regaty.tsx:88,121`, `kroky-regaty.ts:145,148`, `kalendar/page.tsx:576,649`)
   a vedle nich *v kalendáři* znamená tab správy (`vysledky/page.tsx:83`,
   `prihlasky/page.tsx:172,226`, `lode/page.tsx:158` a další). Dnes tedy jedna
   věta mluví o dvou kalendářích. Po sloučení bude každé „kalendář" znamenat
   veřejný kalendář.
2. **Slovo „Přihlášky" jen v okně regaty odstraní kolizi, která na telefonu
   opravdu nastává.** Tab ročníku má `uzky: "Přihlášky"` (`co-smim.ts:299,307`)
   a dlaždice regaty `nazev: "Přihlášky"` (`co-smim.ts:463,471`). Podle bodu 4
   v ZAVER se na 390 px kreslí krátká podoba, takže oba pruhy mají dlaždici se
   stejným nápisem a za každou je jiný seznam: lodě schvalované do poháru
   a lodě zapsané na jednu regatu. Tohle je přesně Filipova výtka.
3. **h1 okna ročníku bere jméno z položky pruhu** (`pruh-rocniku.tsx`,
   `NadpisRocniku`): přejmenovaný tab přejmenuje i nadpis a apozice
   `{ročník} — {agenda}` dál nenutí skloňovat.
4. **Slovník kapitána už odlišuje předložkou**: *přihláška do poháru {rok}*
   proti *přihlásit {loď} na {regatu}* (`slovnik-kapitana.ts`). Když
   podstatné jméno zůstane jen u regaty, pravidlo platí i pro správu.

## Co je špatně

### 1. „Lodě v poháru" lže o polovině řádků. Jméno má být *Lodě ročníku*
- **Nález** — sloučený tab bude ukazovat i lodě, které v poháru **nejsou**:
  čekají na posouzení, jsou vrácené k doplnění (`prihlasky/page.tsx:36`),
  odmítnuté (`:37`) nebo deaktivované. Popis tabu sám říká *„Schválit lodě
  do poháru"* (`co-smim.ts:300`), takže loď je *v poháru* teprve po schválení.
  Komentář u tabu to říká přímo: *„kdo jede v poháru a kdo na to čeká"*
  (`co-smim.ts:292`).
- **Proč to vadí** — nadpis *Lodě v poháru* nad řádkem *„Přihláška je
  vrácená k doplnění"* říká o lodi něco, co neplatí. Skloňuje se to špatně
  (*„najdeš v Lodích v poháru"*, dvakrát „v"). A jméno stojí na slově
  `POHAR`, které se ještě může změnit na „série" (`slovnik-kapitana.ts`,
  otázka na Miloše). Tab by se pak musel přejmenovat znovu.
- **Návrh** — **`nazev: "Lodě ročníku"`, `uzky: "Lodě"`.** Je to jméno, které
  už stránka nese v titulku i v náhradním h1 (`lode/page.tsx:32,70`), a jméno
  veřejného tabu (ZAVER bod 7). Uvnitř správy je to širší množina, ale je to
  táž věc v jiné fázi, stejně jako *Výsledky* venku a *Zápis* uvnitř (ZAVER
  bod 2). Zákaz „do ročníku" se ho netýká, platí pro text kapitánovi.
  „Kapitáni" ze jména zmizí, slovo proto patří do popisu:
  *„Schválit loď do poháru, určit kapitána, přeřadit kategorii."*

### 2. Po zrušení Kalendáře zůstane 14 odkazů, které posílají do neexistujícího tabu
- **Nález** — viditelné texty s odkazem na `/kalendar`: `lode/page.tsx:158,253`,
  `vypsani/[zavod]/page.tsx:79`, `prihlasky/[zavod]/page.tsx:318`
  (*„Kalendář ročníku"*), `poradatele/[poradatel]/page.tsx:56,160` (drobeček
  *Kalendář*), `vysledky/page.tsx:83`, `vysledky/[zavod]/page.tsx:281,317`,
  `vysledky/[zavod]/[cislo]/page.tsx:325`, `prihlasky/page.tsx:172,226`,
  `regaty/page.tsx:87` (*„Zakládají se v Kalendáři"*), `lib/kalendar.ts:71`
  (*„změnu v kalendáři"*). K tomu `kalendar/page.tsx:92,101,121` (h1
  a náhradní stavy *„Kalendář — správa"*, *„Ke kalendáři…"*).
- **Proč to vadí** — přesměrování zachrání adresu, ne text: hláška pošle
  do tabu, který není.
  `regaty/page.tsx:87` by posílala z tabu Regaty do tabu Regaty.
- **Návrh** — jedno jméno, skloňované pravidelně: **„v Regatách"** s velkým
  písmenem a jako odkaz. *Regaty* se skloňují jako *ženy*, takže tu nehrozí
  past jako u jmen regat. Text `regaty/page.tsx:87` se změní na úkon na místě:
  *„Zatím žádná regata. Založ první."* Slovo „kalendář" ve správě zůstane
  jen ve spojení *kalendář na webu* a *předběžný kalendář* (`kalendar/page.tsx:228,641`):
  obojí mluví o tom, co uvidí veřejnost.

### 3. „Zápis výsledků" ztratilo důvod, ze kterého jméno vzniklo
- **Nález** — ZAVER bod 2 dal tabu jméno *Zápis výsledků* proto, že
  *„vede na seznam regat, ne na rozjížďky"*. Úroveň byla argumentem, který
  rozhodl. Filipovo doplnění ze dne 10. 12. ale říká, že se ze seznamu regat
  nevybírá: běžně se řeší jen aktuální regata. Stránka přitom sama píše
  *„Vyber regatu, jejíž rozjížďky chceš posunout"* (`vysledky/page.tsx:79`).
  Popis pro rozhodčího slibuje *„opravit zápis"* (`co-smim.ts:286`),
  tedy právě ten nestandardní zásah, který podle Filipa nemá být na ráně.
  Titulek stránky je ještě třetí jméno: *„Výsledky — správa"*
  (`vysledky/page.tsx:14`).
- **Proč to vadí** — tab slibuje zápis, ale zapisuje se v okně regaty
  v dlaždici *Rozjížďky*. Jeho jediná vlastní práce je výběr, který podle
  Filipa nikdo nedělá. Pro tutéž věc tak existují dvě jména o dvě úrovně
  od sebe a oprava minulé regaty je vypsaná v popisu nejviditelnějšího tabu.
- **Návrh** — **jméno *Zápis výsledků* z pruhu ročníku zmizí.** Výsledky
  ve správě se pak budou jmenovat jen *Rozjížďky* (dlaždice regaty, ZAVER
  bod 2) a veřejně *Výsledky*. Rozložení nechávám 1-ergonomii a 3-ux. Ať
  ale oprava uzavřené regaty skončí kdekoliv, má mít **sloveso a předmět,
  ne jméno agendy**: *„Opravit výsledky uzavřené regaty"*, s větou následku
  (pořadí poháru se přepočítá). Z popisů tabů se *„opravit zápis"* vypustí.

### 4. Titulek prohlížeče, h1 a dlaždice mají u tří tabů tři různá jména
- **Nález** — `lode`: dlaždice a h1 *Lodě a kapitáni*, titulek *Lodě ročníku*
  (`lode/page.tsx:32`). `vysledky`: dlaždice a h1 *Zápis výsledků*, titulek
  *Výsledky — správa*. `kalendar`: titulek a náhradní h1 *Kalendář — správa*.
  `regaty`: titulek a náhradní h1 *Regaty ročníku*. V okně regaty má dlaždice
  i drobeček *Přihlášky* (`prihlasky/[zavod]/page.tsx:132,218`), ale h1
  a titulek *Přihlášené lodě* (`:38,135`).
- **Proč to vadí** — kdo má otevřené dva panely, vidí v záložce jiné jméno,
  než na jaké klepl. *Přihlášené lodě* navíc v jachtingu i v loňském
  návrhu znamenaly veřejnou listinu ročníku (`docs/konzilium/5-jachting-kolo1.md:112`).
  Na úrovni, kde má platit jen jeden význam, se tak vrací ten druhý.
- **Návrh** — `metadata.title` i náhradní h1 se odvodí z téže položky jako
  `NadpisRocniku`. Okno regaty dostane h1 *{regata} — Přihlášky*, se stejnou
  apozicí. Sloučení je vhodná chvíle, protože se ty stránky budou stejně
  přepisovat.

### 5. Sloučený tab Regaty ponese i komunitní akce, které regatami nejsou
- **Nález** — Kalendář má podtaby *Pohár · Komunitní akce*
  (`kalendar/page.tsx:138–145`). Akce *„se do poháru nepočítá a nemá
  výsledky ani přihlášky lodí"* (`:232`). Po sloučení by se dostaly pod
  nadpis *{ročník} — Regaty*.
- **Proč to vadí** — *Kalendář* uměl obojí, *Regaty* jen jedno z nich. Jde
  o menší vadu než u Lodí: akce stojí v podtabu s vlastním jménem a tvoří
  menšinu. Je to ale stejná vada, jakou Filip našel u tabu *Výsledky*:
  jméno slibuje míň, než za ním je (komentář `co-smim.ts:203`).
- **Návrh** — jméno tabu *Regaty* nechat. Podtab *Pohár* přejmenovat na
  **„Regaty poháru"**, aby akce vedle nich nebyly brané jako druh regaty.
  Popis tabu doplnit o akce: *„Založit regatu nebo akci, termín, odjeto,
  zveřejnění."* Dnešní popis *„Kdy se která jede a co u ní visí"*
  (`co-smim.ts:229`) úkony nezmiňuje.

### 6. Hláška u lodi bez posádky lže a mluví zrušeným slovníkem
- **Nález** — `lode/page.tsx:251–254`: *„nech posádku připojit se kódem…
  v přihláškách zastávky. Přihlášky jsou u každé regaty v kalendáři —
  vlastní adresu nemají."* Přihlášky regaty přitom vlastní adresu mají
  (`/sprava/{rocnik}/prihlasky/{zavod}`). Test projde jen proto, že hlídá
  tvar *„Připojení k lodi"*, ne sloveso.
- **Proč to vadí** — hláška tvrdí něco nepravdivého. Holé „kódem" a „připojit"
  jsou podle slovníku pryč od 9. 12. (*kód do posádky*, *přidat se do
  posádky*). Slovo „zastávka" se jinde na obrazovkách správy neříká, tam
  stojí „regata".
- **Návrh** — *„K lodi nepatří nikdo. Urči kapitána níž, nebo jí dej kód do
  posádky — u lodi v Přihláškách její regaty."*

## Co bych potřeboval vědět

- **5-jachting:** říká se v praxi seznamu lodí přihlášených do seriálu
  *lodě ročníku*, nebo *lodě v poháru* a *startovní pole poháru*? Pokud se
  běžně říká *v poháru* i u lodí, které na schválení čekají, můj bod 1
  slábne.
- **2-design:** kreslí se na telefonu *Lodě ročníku*, nebo vždy *Lodě*?
- **3-ux:** dostane oprava uzavřené regaty vlastní nadpis? Pak *„Oprava
  uzavřené regaty"*, bez slova „zápis".
- **Filip:** zůstávají komunitní akce ve správě ročníku? Na tom stojí bod 5.

## Čeho se nedotýkám

- Počet tabů a co kam přesunout (1-ergonomie, 3-ux); jestli *Zápis výsledků*
  zrušit, nebo nechat jako frontu — říkám jen, že jméno přestalo platit.
- Práva rolí ve sloučeném tabu (3-ux, 9-rizika), vzhled karet (2-design),
  pořadí a načasování (6-byznys).
