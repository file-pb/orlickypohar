# Průvodce dnem regaty: co dnes existuje

Mapa kódu k 9. 12. 2026 (worktree `trusting-heisenberg-c4212b`, `bf7595e9`).
Podklad pro konzilium, nic se neměnilo. Čísla řádků jsou orientační.

**Shrnutí:** jednotný model „fáze dne regaty“ dnes nemá API ani web. Den drží
čtyři oddělené stavové osy:

- regata: `StavZavodu` (Planovany → Potvrzeny → Vypsany → Odjety, mimo řadu Zruseny);
- okno závodního dne: `OknoRegaty` (běží / uzavřeno / vypršelo);
- rozjížďky: `StavRozjizdky` × `StavVysledku`;
- uznání regaty (podmínky, protestní lhůta, uznáno).

Web je ukazuje na třech obrazovkách: Rozjížďky (`vysledky`), Lodě živě
(`tracker`) a Přihlášky.

## Role

Zdroj je `Features/Identita/Prava.cs`, na webu `web/lib/co-smim.ts:52-66`.

- **Rozhodčí** je funkce, ne stupeň. Kryje ji rozhodčí nebo správce.
- **Pořadatel** (`Organizator`) má rozsah jedné zastávky.
- **Rozhodčí** má rozsah ročníku.
- **Správce** smí všechno.
- **Pomocník u startu a cíle** se zaškrtává v Přihláškách
  (`prihlasky/[zavod]/page.tsx:440-470`). Smí převzít velení, pustit
  proceduru a zapsat start, konec a dojezdy.

## Kroky dne

| # | Krok | Web (správa) | Appka | Stavy a zdroj | Role | Kontroly, které už jsou |
|---|---|---|---|---|---|---|
| 0 | Termín, vypsání, směrnice (před dnem) | `vypsani/[zavod]`, `smernice/[zavod]`, pata `stav-regaty.tsx` | – | `StavZavodu` (`Zavod.cs:32-61`); směrnice visí = `StazenaV` prázdné | potvrdit termín: rozhodčí; vypsat, odjeto: pořadatel (`Kalendar.cs:41-45`) | `Kalendar.ProcNejde` jen o krok. **Vypsat jde i bez směrnice a s neúplným vypsáním**; `VypsaniDto.Chybi` vidí jen veřejnost |
| 1 | Přihlášky, lodě, startovné, souhlasy | `prihlasky/[zavod]` + `karta.tsx` (osa přihláška → zapsaná → na místě) | – | `StavUcasti` (`Zavod.cs:110-134`) | pořadatel; vyloučení rozhodčí | po rozpravě vede listinu jen rozhodčí; souhlas s pravidly se nevynucuje |
| 1b | Trať | `boje/[zavod]` (karta trati) | `stavba.tsx`: stavitel „Hotovo“, rozhodčí přijme | `StavTrati` Rozestaveno / Hotovo / Prijato | pořadatel nebo rozhodčí | přijatá trať zamčená a veřejná; bez trati karta rozjížďky hlásí „Vyber trať“ |
| 2 | Otevření dne + viditelnost poloh | `tracker/[zavod]` (Co je vidět, Závodní den) | appka okno jen čte („čeká na rozpravu“) | okna `GET …/okna` (`bezi`, `den`, `otevrenoV`, `tvrdyKonec`, `zavrenoV`); `…/tracker/nastaveni` (`zamceno`) | pořadatel nebo rozhodčí | rozprava zamyká nastavení; potom jen rozhodčí, jen zpřísnit s důvodem; okno 14 h, max 36 h |
| 3 | Rozprava | **totéž tlačítko** „Rozprava — otevřít den“ (`POST …/okna/rozprava`) | – | rozprava = otevření okna, vlastní stav ani čas nemá | pořadatel nebo rozhodčí | rozprava zamyká okno, viditelnost **a startovní listinu** (`PLAN.md:10789`) |
| 4 | Velení a start | web jen čte (`[cislo]/cil/cil.tsx:52`: „ovládají se v appce rozhodčího“) | `index.tsx`: velení, ohlášení, procedura, start, zrušení | `Velitel`, `…/procedura`, `…/start` | rozhodčí, pořadatel, pomocník | velitelský čas (OPONENTURA-ROZHODCI R19). **Z1 (Filip 6. 12.): start z počítače záměrně neexistuje** (`rozhodci-2/ZAVER.md:314`) |
| 5 | Rozjížďky na vodě | karta rozjížďky („Lodě dojíždějí“), web cíl (dojezdy jdou i z webu) | `cil.tsx` (dojezdy, Ukončit rozjížďku), tresty, OCS | `StavRozjizdky` Planovana / Probiha / Dokoncena / Zrusena | velitel, pomocník | konec rozjížďky rozhoduje rozhodčí; zrušení s důvodem (ZPJ 32.1) |
| 6 | „Jedeme do přístavu“ | **web ho nespustí ani neukáže jako stav**, jen důsledky (`uznani.tsx:278`, `brana.tsx:26`) | `index.tsx:425-470`, důvody, offline fronta, vrácení | `POST/DELETE …/konec-dne`, `DuvodKonceDne` | pořadatel nebo rozhodčí | okno zkrátí na teď + 90 min; vrátit do 15 min; na konci regaty Vypsany → Odjety |
| 7 | U počítače: data z cíle, papír, opravy | `vysledky/[zavod]` (karty rozjížděk), zápis, porovnání, projednání | – | `StavVysledku` Navrzeno / Schvaleno / Potvrzeno / KRevizi | podle `Workflow.KdoSmi` | zamknout jde jen dojetou rozjížďku; po dojezdu je předběžná veřejně sama (Z2) |
| 8 | Protesty | brána: `ZapisProtestu`, `Agenda`, osa lhůty (`brana.tsx`) | – | lhůta 2 h od posledního dojezdu (`Protesty.cs:72`) | rozhodčí | **protest nemá vlastní záznam**, hlídá se jen lhůta |
| 9 | Uznání výsledků | `BlokUznani` (`uznani.tsx`), dlaždice podmínek (`brana.tsx`) | – | `…/uznani` (`podminky`, `jdeUznat`, `uznano`) | rozhodčí, správce (pořadatel jen s `poradatelUznava`) | brána uznání (`Uznani.cs:217-278`), druhé klepnutí se souhrnem |
| 10 | Uzavření dne / regaty | „Uzavřít závodní den“ v trackeru; „Odjeto“ v patě | rozhodčí to dělá krokem 6 | `OknoRegaty.ZavrenoV`, `StavZavodu.Odjety` | web jen pořadateli, API i rozhodčímu | automat zavře vypsanou regatu s dojetou rozjížďkou po 2 dnech (`Uzavirani.cs`) |
| 11 | Publikace | „Zveřejnit / Skrýt“ v patě | – | `zastavka.publikovano` | podle `smiPublikovat` | nezveřejněná regata nestojí v pořadí |

## Mezery

1. **Žádný agregovaný stav „fáze dne“.** Žádný endpoint ani pole neřekne,
   co je teď na řadě. Každá obrazovka skládá jen svůj výsek.
2. **Rozprava nemá vlastní stav.** Je totéž co otevření okna. Chybí čas
   rozpravy a odpočet do prvního startu (plánovaný start zapisuje appka).
3. **Kontrola před otevřením dne neexistuje.** Rozpravu jde odkliknout bez
   vyvěšené směrnice, bez přijaté trati, s nevyřízenými přihláškami, bez
   velitele i bez souhlasů. Neupozorní server ani web.
4. **Vypsání nekontroluje obsah.** Chybějící údaje vidí jen veřejnost.
5. **Start z počítače neexistuje** (Z1, záměr).
6. **„Jedeme do přístavu“ správa neukáže jako stav.** Chybí důvod i 15 min
   na vrácení.
7. **`zbylo` z uzavření okna web zahodí** (`tracker/akce.ts:62-66`).
8. **Protesty nemají záznam** (podání, projednání, „visí protest“).
9. **Velitel je vidět jen na cílové obrazovce.**
10. **Rozpor práv u uzavření okna**: API pustí rozhodčího, web ne (Z3).
11. **Vícedenní regata**: chybí pohled „den 2 z 2“, odložené rozjížďky se
    neukazují.
12. **Automatické uzavření po 2 dnech se předem neohlásí.**

**Stavy, které web nikde neukáže:** `DuvodKonceDne`, `Zamcene`,
`KonecDnePuvodniKonecOkna`, `zbylo`, termín automatu, kdo okno otevřel
a zavřel.

## Přehledové prvky, které už jsou

- **Pruh úkonů regaty** (`web/app/sprava/pruh-ukonu.tsx:33`, položky
  `co-smim.ts:442-596`): Rozjížďky · Přihlášky · Vypsání · P. směrnice ·
  Z. trať · Lodě živě. **Jen navigace, žádný stav.**
- **Okno regaty** (`sprava/[serie]/zavod/[zavod]/page.tsx`) samo nic nemá.
  Přesměruje: dokud se nejelo, na Přihlášky, potom na Rozjížďky
  (`kamNaRegate`, `co-smim.ts:427`).
- **Pata „Stav regaty“** (`stav-regaty.tsx`, texty `kroky-regaty.ts`).
- **Osa rozjížďky** (`karta-rozjizdky.ts:19-134`): Trať → Start → Cíl →
  Výsledky → Zámek, „na koho se čeká“, jedno tlačítko tahu. Nejbližší vzor,
  ale po rozjížďkách.
- **Brána uznání** (`brana.tsx:25-155`): 5 dlaždic a osa protestní lhůty.
- **Osa přihlášek** (`prihlasky/[zavod]/karta.tsx:110-135`).
- **„Co teď“ ročníku** (`sprava/[serie]/page.tsx:210-316`): úkoly napříč
  regatami.
- **Fáze dne na tabuli** (`tabule/obrazovka.tsx:311-319`, režimy
  `listina | mapa | mezi | po`). Jediný hotový model fází dne, odvozený
  z dat. Tabule je pod pravidlem 8, **nemění se**.
- **Panel startu v appce** (`index.tsx:433,1296`): „co je na řadě“ na vodě.
  Pravidlo 7, **nemění se**.

## Dokumenty

- `docs/PLAN.md`:
  - :1785 okno se věší na rozpravu;
  - :2754 celý den na jedné obrazovce;
  - :3182 Jedeme do přístavu;
  - :8093 ergonomie správy;
  - :10789 čtyři zámky dne.
- `docs/konzilium/rozhodci-2/ZAVER.md:109-126,310-334` (Z1–Z6).
- `docs/OPONENTURA-ROZHODCI.md:563` (velitelský čas).
- `docs/SCENARE-OVLADANI.md:1338-1410` (D1–D6).
- `docs/konzilium/lode-zive/ZAVER.md` a maketa `docs/makety/lode-na-vode.html`.
