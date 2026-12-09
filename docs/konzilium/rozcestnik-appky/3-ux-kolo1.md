# UX — kolo 1

Z kódu 9. 12., bez simulátoru. Cesty od `app/src`; `index.tsx` = obrazovka regaty.

## A. Sledování vs. řízení

### Co je dobře

- **Rozcestník počítá z rolí, nic nevymýšlí** (`lib/rozcestnik.ts:65–133`):
  podlaha + dlaždice nad ní, nejvýš jedna zvýrazněná. Tok „co teď budeš
  dělat" je správný a pravidlo jediné možnosti šetří závodníka i diváka.
- **`kdeVeli` dává přednost oprávnění na konkrétní závod** (`lib/role.ts:61–66`)
  — dlaždice *Velím regatě* tedy vede tam, kam ten člověk přijel.
- **Řízení je na pohled jiné než čtení.** Hlavička velitele s hodinami,
  baterií a pilulkou „velíš ty / velí X" (`index.tsx:685–692`, `:1340–1415`)
  a chybějící velký nadpis jsou silný signál režimu. Signál tedy existuje;
  chybí **vstup** do něj, ne jeho podoba.

### Co je špatně

- **Nález** — režim obrazovky regaty rozhoduje globální role: `uVody =
  veliNekde(ja)` (`index.tsx:205`), a `veliNekde` je pravda pro role
  `Rozhodci`, `Organizator` **i `Spravce` ročníku** kdekoliv a pro správce
  webu (`lib/role.ts:38`, `:48–51`). Oprava moderátorského nálezu:
  správce ročníku tam patří taky.
- **Proč to vadí** — o režimu nerozhoduje *tahle* regata ani to, *odkud*
  člověk přišel. Kdo má roli na jedné zastávce, je v řízení i na cizí
  a na loňské regatě. Pro UX je to porušení základní dohody rozhraní: stejné
  klepnutí (*Sledování*) vede různé lidi do různých světů a nikdo z nich
  to nemůže změnit.
- **Návrh** — dvě podmínky místo jedné: **(1)** nové pravidlo `veliTady(ja,
  serie, zavod)` v `lib/role.ts` (role na tenhle závod, na jeho ročník, nebo
  správce webu) jako nutná podmínka řízení; **(2)** o režimu rozhoduje
  **vstup**: z *Velím regatě* a z `kamRovnou` řízení, ze *Sledování* vždycky
  čtení.

- **Nález** — velitel se na svou regatu nemůže **podívat**: zmizí
  nadpis, datum, pruh uznání i výsledky (`index.tsx:660`, `:747`, `:751`,
  `:781`) a cesta *Sledování* → karta „na řadě" (`app/rocniky.tsx:100–103`)
  vede zpátky do téže obrazovky.
- **Proč to vadí** — pořadatel po regatě chce zkontrolovat, co vidí
  jachtaři; rozhodčí ráno chce vidět loňské výsledky. Scénáře C a D
  (`docs/SCENARE-OVLADANI.md:1132`, `:1338`) obě role popisují i jako
  čtenáře; appka jim ten druhý klobouk nedovolí. **Návrh** — viz výš.

- **Nález** — obslužné funkce panelu startu i pilulka *Převzít velení?*
  se pouští podle `veliNekde`, ne podle regaty (`index.tsx:367`, `:373`,
  `:388`, `:408`, `:631`, `:711–731`, `:1436–1471`).
- **Proč to vadí** — obrazovka slibuje, co pod ní není: rozhodčí zastávky
  A vidí na zastávce B *Spustit* a server ho odmítne až po klepnutí. Je to
  přesně výtka, kvůli které vzniklo `smiStavet` (`lib/role.ts:81–86`).
  Horší je opak: rozhodčímu **ročníku** a správci server na cizí regatě
  ročníku vyhoví — kdo přišel koukat, smí převzít velení cizímu startu.
  Dopad posoudí `9-rizika`; z UX je to nevyžádaný přechod do role.
- **Návrh** — tytéž funkce podmínit `veliTady` + vstupem (bod 1). Podoba
  panelu se nemění, mění se jen *komu a kdy* se ukáže (rámec, bod 5).

- **Nález** — `kamRovnou` (`lib/rozcestnik.ts:154–158`) pošle pořadatele
  jediné regaty rovnou do řízení a *Domů* (`lib/nabidka.ts:31`) ho tam
  vrací. Jediná jiná cesta, *Sledování* v tečkách, dnes končí také v řízení.
- **Proč to vadí** — pro tuhle roli neexistuje čtení vůbec. Přeskočení
  rozcestníku je správně (je to jeho práce), ale cesta ven musí vést jinam.
- **Návrh** — nic na `kamRovnou` neměnit; stačí, že *Sledování* po opravě
  povede do čtení. Pravidlo jediné možnosti zůstává beze změny.

- **Nález** — přechod mezi režimy nemá jméno ani tlačítko; do řízení se
  padá, nevstupuje. **Proč to vadí** — klasický zdroj chyb módu (dojem,
  podložený nálezem 3).
- **Návrh** — ve čtecím režimu, má-li člověk `veliTady` a je den regaty,
  jedna řádka pod nadpisem: **„Řídit tuhle regatu"** (≥ 44 pt, styl
  `Akce`). Ven z řízení vede *Sledování* v tečkách; v řízení nic nového
  nepřibývá. Jméno řádky nechávám `4-jazyk`.

- **Nález** — ukázka jede za `Organizator` jednoho závodu (`lib/ukazka.ts:336`),
  takže Sledování v ní dnes neukáže nic než řízení. **Návrh** — nic navíc:
  po opravě zapnutí = vstup do řízení, Sledování = čtení.

**Role po opravě** (dnes → návrh):

| Role | Sledování → regata | Velím regatě / start appky |
|---|---|---|
| divák bez účtu | čtení → čtení | — (rovnou Sledování) |
| kapitán | čtení → čtení | *Jedu závod* jen v den závodu |
| rozhodčí / pořadatel jedné regaty | **řízení** → čtení, u své regaty řádka „Řídit" | rovnou řízení (beze změny) |
| rozhodčí / správce ročníku | **řízení všude** → čtení | výběr regaty → řízení |
| správce webu | **řízení všude** → čtení | výběr ročníku a regaty → řízení |

**Odchylky od kotvy (pravidlo 7):** mění se jen podmínka (`index.tsx:205`
a funkce panelu), ne rozvržení, pořadí ani ovládání; kryje to rámec, bod 5
(*kdy a komu* je v zadání). Řádka „Řídit tuhle regatu" je ve čtení, ne v panelu.

## B. Tři tečky

| # | Řádek | Verdikt | Proč |
|---|---|---|---|
| 0 | *Přihlásit* (vedle teček) | nechat | rozhodnuto 26. 11.; jediná viditelná cesta dovnitř |
| 1 | Nová verze appky | nechat | podmíněné, bez něj se jede na starém balíčku |
| 2 | Domů | nechat | jediná cesta zpět na rozcestí (`ROZCESTNIK.md`, *Co se přeskočí…*) |
| 3 | Sledování | nechat | podlaha; komu se rozcestník přeskakuje, nemá jinou cestu; po A i cesta ven z řízení |
| 4 | Moje lodě a posádka | přestěhovat → Účet | už tam je (`app/ucet.tsx:143`); kapitán to dělá jednou za sezónu |
| 5 | Mám kód | zrušit | nepřihlášenému totéž dělá *Přihlásit*; přihlášený kód nepotřebuje (Účet má vlastní vstup, `ucet.tsx:92`) |
| 6 | Klíč k lodi | nechat **jen bez účtu**, jinak Účet | posádka s QR od kapitána bývá bez účtu a „Účet a nastavení" by nehledala; přihlášenému je na Účtu (`ucet.tsx:144`) |
| 7 | Záznam trasy | přestěhovat → Účet | už tam je s popisem „zkouška" (`ucet.tsx:145`); na vodě se jede z *Jedu závod* — ověřit, viz otázky |
| 8 | Účet a nastavení | nechat | sem se všechno stěhuje; popis rozšířit o lodě, klíč a ukázku |
| 9 | Ukázkový režim | přestěhovat → Účet (oddíl *Ukázka*); v tečkách jen **„Ukončit ukázku"**, když běží | zapíná se zřídka, vypnout se musí jít odkudkoliv |
| 10 | Ukázka pro závodníka | sloučit s 9 v oddílu *Ukázka* na Účtu | jedna věc dvěma pohledy, ne dvě položky |
| 11 | orlickypohar.klihovka.cz | zrušit | je na Účtu (`ucet.tsx:146`); v režii nemá co dělat |
| 12 | řádek s verzí | nechat | Filip chtěl verzi pod tečkami (26. 11.); je to pata, ne položka |
| 13 | Zavřít | nechat | stín zavírá taky, ale tlačítko je jistota pro palec |

Zbude Domů, Sledování, Účet + podmíněně Nová verze, Klíč k lodi, Ukončit
ukázku: **3–6 řádků místo až 13.** Bez cesty nezůstane nic — vše už na Účtu leží.

Mimo jednotlivé řádky:

1. **Nabídka nezávisí na stavu, ač na to má připravený parametr**
   (`lib/nabidka.ts:56`). Rozlišit stačí dvě věci: přihlášen/ne a ukázka
   běží/ne. Role do teček nepatří — ty řeší rozcestník.
2. **Dvě cesty k témuž** — oddíl *Telefon* na Účtu (`ucet.tsx:142–146`)
   a tečky nabízejí čtyři stejné cíle. Dvojí místo je dvojí údržba
   a nejasná odpověď na „kde to je".
3. **Tečky visí i nad panelem startu** (`_layout.tsx`). *Ukázkový režim*
   zahodí zásobník (`kebab.tsx:233`) — klepnutí během odpočtu z obrazovky
   řízení. Zeštíhlením ta položka z teček odejde; dopad pro `9-rizika`.
4. **„Domů" pro přeskočený rozcestník vede na tutéž obrazovku**, na které
   člověk je (`nabidka.ts:28–30`). Je to správně, ale jméno slibuje víc;
   pro `4-jazyk`.
5. **Zkouška startu nemá vstup.** `app/zkouska.tsx` existuje, nic na ni
   neodkazuje (grep 9. 12.), přitom `ROZCESTNIK.md` ji počítal mezi věci,
   které v tečkách zůstávají. Buď vstup na Účet k ukázce, nebo smazat.

## Co bych potřeboval vědět

- **Filip:** má pořadatel/rozhodčí po opravě vidět řádku „Řídit tuhle
  regatu" jen v den regaty, nebo kdykoliv (např. stavba den předem)?
- **Filip:** Zkouška startu — ještě se používá? Nemá dnes žádný vstup.
- **`5-jachting`:** kdy se velitel dívá na cizí regatu (kolega rozhodčí,
  porovnání tratí) — potvrdí, že čtení ze Sledování je skutečná potřeba?
- **`9-rizika`:** převzetí velení rozhodčím ročníku na cizí regatě —
  je to dnes skutečné riziko, nebo to server brání jinak, než čtu?
- **`1-ergonomie`:** Klíč k lodi přes Účet = +1 klepnutí pro přihlášeného;
  je to únosné? A nemá posádka spouštět záznam trasy z tečky v den závodu?
- **`4-jazyk`:** jméno přechodu do řízení a jméno *Účet a nastavení*,
  když v něm budou lodě a ukázka.

## Čeho se nedotýkám

- Podoby panelu startu, odpočtu, cíle a stavitele (pravidlo 7); pravidla
  jediné možnosti a `kamRovnou`; práv na serveru (obrazovka bude přísnější).
- Rozměrů na 390 pt (`1-ergonomie`) a jmen (`4-jazyk`) — moje jsou pracovní.
