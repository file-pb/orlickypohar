# Rozhodčí na webu — pokrytí scénářů R1–R14 (5. 12. 2026)

Oponentní inventura: všechny obrazovky a úkony, které na webu (`web/`) vidí
a smí **rozhodčí ročníku**, **správce jako rozhodčí** a **pomocník u startu
a cíle**, proti `docs/konzilium/rozhodci/navrh/SCENARE.md`. Cesty k souborům
jsou relativní k `web/app/` (není-li řečeno jinak); `[s]` = `[serie]`,
`[z]` = `[zavod]`, `[c]` = `[cislo]`. Fakta mají soubor:řádek, dojem je
označený slovem *dojem*.

**Co je úkon:** tlačítko, formulář nebo odkaz, který něco dělá nebo vede na
pracovní obrazovku. Varianty téhož tlačítka (↑/↓, kódy DNF…DSQ, „Odepnout /
Připnout") jsou jeden úkon. Pole formuláře se nepočítají zvlášť, kromě
případů, kdy mají vlastní význam pro scénář (přepínače regaty v kalendáři).

**Potvrzení:** `2K` = druhé klepnutí (`sprava/druhe-klepnuti.tsx`, rozbalovač
s větou následku), `rozb.` = rozbalovač bez věty následku, `confirm` =
`window.confirm`, `modal` = CSS dialog, `ne` = jedno klepnutí zapisuje.

**Kdo to vidí:** obrazovky ročníku pouští rozhodčího podle
`lib/co-smim.ts:196-359` (Co teď, Regaty, Kalendář, Zápis výsledků,
Přihlášky ročníku, Oprávnění), regaty podle `lib/co-smim.ts:443-597`
(Rozjížďky, Přihlášky, Vypsání závodu, Plachetní směrnice, Závodní trať,
Živé polohy lodí), Otázky k aplikaci podle `lib/co-smim.ts:385-404`.
Rozhodčí **není** editor ani pořadatel (`lib/co-smim.ts:55-62`), takže
Novinky a Lodě a kapitáni nevidí.

---

## 1. Mapa obrazovka → úkony → scénář

### S1 `/sprava` — rozcestník ročníků (`sprava/page.tsx`)
| # | Úkon (doslova) | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 1 | řádek ročníku → `/sprava/[s]` | `sprava/page.tsx:85` | — | Navigace dnes |

### S2 `/sprava/[s]` — Co teď (`sprava/[s]/page.tsx`)
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 2 | karta *Vyřídit přihlášky — {regata}* | `[s]/page.tsx:248` | — | R6 |
| 3 | karta *Uznat výsledky — {regata}* | `[s]/page.tsx:295` | — | R12 (rozpor, viz 3.12) |
| 4 | karta *Pustit ven — {regata}* | `[s]/page.tsx:312` | — | R12 |
| 5 | karta *Schválit lodě do poháru* | `[s]/page.tsx:375` | — | R2 |
| 6 | karta *Odpovědět na otázky k aplikaci* | `[s]/page.tsx:352` | — | NEPOKRYTO |
| 7 | karta *Nejbližší regata* (fakt, ne úkol) | `[s]/page.tsx:424` | — | R5 |
| 8 | taby ročníku (Co teď · Regaty · Kalendář · Zápis výsledků · Přihlášky ročníku · Oprávnění) | `sprava/pruh-rocniku.tsx:151` | — | Navigace dnes |
| 9 | pata okna: *Otázky k aplikaci* | `sprava/pruh-rocniku.tsx:149` | — | NEPOKRYTO |

Rozhodčí **nedostane** kartu *Zapsat dojezdy — {regata}* / *Chystá se
{regata}* (`[s]/page.tsx:263`, podmínka `smi(... Organizator ..., zavod)`)
ani *Opravit vrácené výsledky* (`[s]/page.tsx:231`).

### S3 `/sprava/[s]/regaty` — Regaty ročníku
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 10 | řádek regaty (stav + „pustíš ven ty" / „zamkne ho tvé uznání") → okno regaty | `[s]/regaty/page.tsx:99`, věty `:144-160` | — | R5 |

### S4 `/sprava/[s]/kalendar` — Kalendář (`[s]/kalendar/page.tsx`)
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 11 | tab *Komunitní akce* | `:139` | — | NEPOKRYTO |
| 12 | *Nová regata* → *Založit do předběžného kalendáře* (resp. *Založit akci*) | `:216`, `:224` | ne | R1 |
| 13 | na kartě krok vpřed *Potvrdit termín* (rozhodčímu; *Vypsat závod*, *Odjeto* jen pořadateli) | `:521-534`; jména `lib/kroky-regaty.ts:27-31` | ne | R1 |
| 14 | *Zveřejnit* (jen kdo `smiPublikovat`, tj. správce) | `:545` | ne | R1 |
| 15 | *Pustit ročník ven* (správce) | `:182` | ne | R1 |
| 16 | *Skrýt ročník…* → *Opravdu skrýt ročník {název}* (správce) | `:186-194` | 2K | NEPOKRYTO |
| 17 | *Otevřít regatu →* | `:554` | — | R5 |
| 18 | *medailonek →* | `:508` | — | NEPOKRYTO |
| 19 | *Upravit termín a údaje* → *Uložit* (Název, Termín, Poslední den, Typ, Pořadatel) | `:573-579`, pole `:265-288`, `:431` | rozb. | R1 |
| 20 | … *Vyhodnocení*, *Škrtá se nejhorších rozjížděk*, *Koeficient do poháru* | `:305-350` | rozb. | NEPOKRYTO |
| 21 | … *Kdy ukazovat předběžné výsledky* | `:369-380` | rozb. | NEPOKRYTO |
| 22 | … *Dojezdy smí zapisovat* / *Výsledky smí uznat* | `:393-406`, `:413-427` | rozb. | R14 (R1) |
| 23 | kroky zpět na kartě komunitní akce (*Zrušit akci…*, *Skrýt akci…*) | `:562` → `sprava/stav-regaty.tsx` | rozb. | NEPOKRYTO |

### S5 `/sprava/[s]/zavod/[z]` — okno regaty + pata „Stav regaty" na 7 obrazovkách
Stránka sama přesměruje na Přihlášky (před první rozjížďkou) nebo Rozjížďky
(`[s]/zavod/[z]/page.tsx:69-95`, `lib/co-smim.ts:428-441`); zůstane jen
u zrušené regaty. Pata `PataRegaty` stojí pod Rozjížďkami, Přihláškami,
Vypsáním, Směrnicí, Tratí, Živými polohami a oknem regaty
(`sprava/stav-regaty.tsx:180-206`).

| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 24 | pruh úkonů regaty (6 dlaždic) | `sprava/pruh-ukonu.tsx:30-60` | — | Navigace dnes / R5 |
| 25 | *Stav regaty: …* → krok vpřed (rozhodčímu *Potvrdit termín*) | `sprava/stav-regaty.tsx:107-113` | rozb. | R1 |
| 26 | *Zrušit regatu {název}* / *Vrátit regatu {název} do plánu* / *… na potvrzený termín* | `sprava/stav-regaty.tsx:130-141`; `lib/kroky-regaty.ts:156-168` | rozb. (věta následku ano) | R1 |
| 27 | *Zveřejnit* / *Skrýt regatu {název} na webu* (správce) | `sprava/stav-regaty.tsx:116-119`, `:157-162` | rozb. | NEPOKRYTO |

### S6 `/sprava/[s]/poradatele/[poradatel]` — medailonek pořadatele
Upravit smí rozhodčí ročníku (`src/.../Poradatele/Poradatel.cs:160-175`).

| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 28 | *Uložit medailonek* (text, kontakt, souřadnice přístavu) | `[s]/poradatele/[poradatel]/page.tsx:152-249` | ne | NEPOKRYTO |
| 29 | *Nahrát fotku* / *Nahradit fotku* | `sprava/obrazek.tsx:54-92` | ne | NEPOKRYTO |
| 30 | *Odebrat fotku* | `sprava/obrazek.tsx:96-101` | **ne** | NEPOKRYTO |

### S7 `/sprava/[s]/vysledky` — Zápis výsledků (přehled)
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 31 | karta regaty → Rozjížďky | `[s]/vysledky/page.tsx:91` | — | R11/R12 |

### S8 `/sprava/[s]/vysledky/[z]` — Rozjížďky regaty (`[s]/vysledky/[z]/page.tsx`)
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 32 | blok *Uznání výsledků* → *Uznat výsledky regaty* (odkaz na souhrn) | `uznani.tsx:110-115`; blok `page.tsx:265-273` | — | R12 |
| 33 | souhrn → *Uznat výsledky regaty {název}* / *Uznat a zkrátit lhůtu* (+ *Proč se lhůta zkracuje*: předvyplněný / *Jiný důvod…*) | `uznani.tsx:177-260` | souhrn = 2. krok | R12 (R11) |
| 34 | *Vzít uznání zpět…* → *Vzít zpět uznání regaty {název}* + *Důvod (povinný)* | `uznani.tsx:71-95` | 2K | R13 |
| 35 | krok vpřed na kartě rozjížďky: *Zamknout zápis* / *Otevřít k opravě* / *Potvrdit* (správce) | `page.tsx:561-574`; jména `lib/vysledky.ts:46-129` | ne | R11/R13 |
| 36 | *Další úkony* → ostatní přechody (*Vrátit do návrhu*, *Vrátit do hry*) | `page.tsx:583-612` | rozb. | NEPOKRYTO |
| 37 | *Vyndat {N}. rozjížďku z poháru* / *Vrátit {N}. rozjížďku do poháru* | `page.tsx:624-640` | rozb. + věta | NEPOKRYTO |
| 38 | *Pustit ven a oznámit do telefonů* | `page.tsx:643-656` | rozb. + věta | R12 |
| 39 | *Skrýt {N}. rozjížďku na webu* | `page.tsx:643-656` | rozb. + věta | NEPOKRYTO |
| 40 | *Zapsat rozhodnutí protestu* | `page.tsx:671-676` | **ne** | R11 |
| 41 | *Chyba v zápisu — vrátit k revizi* → *Co je špatně* → *Vrátit k revizi* | `page.tsx:680-702` | rozb. | R11/R13 |
| 42 | *Zrušit rozjížďku* → *Proč se ruší* → *Zrušit rozjížďku* | `page.tsx:712-758` | rozb. | R9 |
| 43 | odkaz *Záznam trasy* (důkaz podle ZPJ 61.4(d)) | `page.tsx:745` | — | NEPOKRYTO |
| 44 | u rozjížďky *Schválit trať* | `page.tsx:856-862` | **ne** | R5 |
| 45 | *K přepracování* → *Co chybí* → *Vrátit stavitelům* | `page.tsx:865-878` | rozb. | R5 |
| 46 | *Odpojit* → *Opravdu odpojit* | `page.tsx:882-891` | rozb. | NEPOKRYTO |
| 47 | *Postavit novou* / *Postavit novou a přestavět* | `page.tsx:909-914` | ne | NEPOKRYTO |
| 48 | *Trať pro {N}. rozjížďku* → *Přiřadit* | `page.tsx:941-956` | ne | NEPOKRYTO |
| 49 | *Nová rozjížďka — cílová obrazovka* / *Nová rozjížďka — přepis z papíru* (+ *do poháru*) | `page.tsx:318-332` | ne | NEPOKRYTO |
| 50 | *zapsat výsledky* / *zobrazit zápis* / *cílová obrazovka* | `page.tsx:484-491` | — | R10 |
| 51 | *Kdo je na vodě* (živý panel, odkaz na polohy) | `page.tsx:349-353`, `tracker/[z]/panel.tsx:114-135` | — | R10 |

### S9 `/sprava/[s]/vysledky/[z]/[c]` — zápis rozjížďky (`[c]/page.tsx`)
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 52 | tabulka *Pořadí v cíli* + *Kód* + ↑/↓ → *Uložit zápis* | `[c]/page.tsx:180-235`, `:360-362` | ne | R11 |
| 53 | *Lodě mimo listinu ({n})* — výsledek loď přihlásí na regatu | `[c]/page.tsx:347-358` | rozb. | NEPOKRYTO |
| 54 | *porovnat zápisy* | `[c]/page.tsx:374-381` | — | R10 |
| 55 | *Přečtený zápis z papíru* → *Založit snímek z papíru* | `[c]/page.tsx:412-430` | ne | R10 |
| 56 | papír: *Nahrát fotku* / *Nahradit jinou fotkou…* / *Odebrat fotku…* | `[c]/page.tsx:439-466` | ne / 2K / 2K | R10 |
| 57 | koncept z telefonu: *Doplnit chybějící* / *Přepsat rozdílná čísly z telefonu* / *Zahodit zápis z telefonu* | `[c]/koncept-v-zapisu.tsx:135-158` | ne | NEPOKRYTO |

### S10 `/sprava/[s]/vysledky/[z]/[c]/cil` — cílová obrazovka (`cil/cil.tsx`)
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 58 | *Přebírám velení* / *Převzít velení* | `cil.tsx:563`, `:575` | confirm `:388` | R9 |
| 59 | *Spustit proceduru ({n} min)* | `cil.tsx:737` | ne | R9 |
| 60 | *Odložit* | `cil.tsx:637` | confirm `:422` | R9 |
| 61 | všeobecné odvolání / *Opakovač dolů* | `cil.tsx:694-707`, `:599-611` | confirm `:422` | R9 |
| 62 | *Start* + *Plánovaný čas startu* / *Čas startu* | `cil.tsx:625`, `:730`, `:638-742` | ne | R9 |
| 63 | *Přepsat na teď* | `cil.tsx:688` | confirm `:345` | R9 |
| 64 | *Zastavit čas* / *Pustit znovu* | `cil.tsx:684`, `:676` | ne / confirm `:484` | R10 |
| 65 | klepnutí na tlačítko lodi (dojezd) | `cil.tsx:1140` | ne | R10 |
| 66 | *Vrátit poslední*, ↑/↓, *=* (shoda), *✕* (zpátky na vodu) | `cil.tsx:918-982` | ne | R10 |
| 67 | nesoulad s telefonem: *Odeslat start z telefonu a přepsat zapsaný* / *Nechat zapsaný start* / *Odeslat z telefonu a přepsat uložené* / *Zahodit zápis z telefonu* / *Uložit znovu* | `cil.tsx:767-867` | ne | R10 |
| 68 | *Poznávací znaky* (pole, ukládá se při opuštění) | `cil.tsx:991-1023` | ne | NEPOKRYTO |
| 69 | *Nová loď* → *Přidat loď* | `cil.tsx:1025-1072` | ne | NEPOKRYTO |
| 70 | *Po dojezdu — kódy lodím, které nedojely*: DNF/RET/DNS/OCS/DSQ, *zrušit* | `cil.tsx:68`, `:1077-1114` | ne | R10 (OCS → R9) |

### S11 `/sprava/[s]/vysledky/[z]/[c]/porovnani` — porovnání zápisů
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 71 | *Použít verzi: {kdo}* | `porovnani/page.tsx:192-198` | ne | R10 |
| 72 | *Přečteno z papíru* → *Převzít zaškrtnuté* | `porovnani/page.tsx:386-457` | ne | R10 |

### S12 `/sprava/[s]/prihlasky` — Přihlášky ročníku (`[s]/prihlasky/page.tsx`)
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 73 | *Schválit {loď}* + *Kategorie (navrhl kapitán)* | `:66-71`, `:325-337`, `:360-363` | ne | R2 |
| 74 | *Vrátit {loď} k doplnění…* + důvod | `:72-77`, `:349-358` | 2K | R2 |
| 75 | *Odmítnout {loď}…* + důvod | `:78-83` | 2K | R2 |
| 76 | *Deaktivovat {loď}…* | `:84-89` | 2K | R2 |
| 77 | *Aktivovat {loď}* / *Přesto schválit {loď}* | `:54-65` | ne | NEPOKRYTO |
| 78 | *Vyndat z poháru…* → *Vyndat {loď} z poháru* | `:368-376` | 2K | R2 |
| 79 | *Předat loď žadateli* | `:288-293` | **ne** | R3 |
| 80 | *Zamítnout* (převzetí) | `:295-300` | ne | R3 |

Hledání podle kapitána / plachty na obrazovce **není** (žádné `type="search"`
ani filtr v souboru) — R4 bez opory.

### S13 `/sprava/[s]/prihlasky/[z]` — Přihlášené lodě regaty (`[s]/prihlasky/[z]/page.tsx`)
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 81 | *Podobnou loď už pohár zná.* → *Ano, {jméno}* / *Ne, založit novou {název}* | `:197-212` | (je to otázka) | NEPOKRYTO |
| 82 | *Přihlásit i tak* / *Založit a přihlásit i tak* | `:216-246` | (je to otázka) | R6 |
| 83 | *Přihlásit loď* → *Loď z ročníku* + souhlas kapitána → *Přihlásit* | `:343-386` | ne | R6 |
| 84 | *Nová loď, která v ročníku ještě není* → *Založit a přihlásit* | `:393-449` | ne | R7 |
| 85 | u lodi *Zapsat* / *Potvrdit prezenci* / *Zrušit prezenci* / *Odhlásit* / *Nedostavila se* / *Vrátit mezi zapsané* | `:670-688`, `:888-892`; `lib/prihlasky.ts:31-72` | ne | R6/R7 |
| 86 | *Vrátit k doplnění…* / *Odmítnout…* / *Vyloučit…* + důvod | `:694-716` | rozb. | R6 |
| 87 | *Smazat…* → *Opravdu smazat přihlášku {loď}* | `:728-739` | 2K (tvar) | NEPOKRYTO |
| 88 | *Vystavit kód k připojení* (QR) | `:636-646` | ne | R7 |
| 89 | podrobnosti lodi → *Startovné zaplaceno* + poznámka → *Uložit* | `:850-862` | ne | R7 |
| 90 | podrobnosti lodi → e-mail / telefon kapitána (`mailto:`, `tel:`) | `:800-815` | — | NEPOKRYTO |
| 91 | *Pomoc u startu a cíle* → *Zaškrtnout pomoc* / *Odškrtnout* | `:518-571` | ne | R5 |

### S14 `/sprava/[s]/vypsani/[z]` — Vypsání závodu
Ukládat smí rozhodčí ročníku (`src/.../Zavody/KalendarEndpoints.cs:150-153`).

| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 92 | *Uložit vypsání* (*Místo konání*, *Dráha*, *Po kolikáté se poslední den nestartuje*, *Uzávěrka přihlášek*, *Startovné*, *Čas prvního vyzývacího znamení*, *Délka startovní procedury*) | `[s]/vypsani/[z]/page.tsx:83-174` | ne | NEPOKRYTO |
| 93 | *Jak dokument vypadá* (veřejný náhled) | `[s]/vypsani/[z]/page.tsx:72` | — | NEPOKRYTO |

### S15 `/sprava/[s]/smernice/[z]` — Plachetní směrnice
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 94 | *Vyvěsit směrnici* / *Vyvěsit novou verzi* (PDF + *Co se mění*) | `[s]/smernice/[z]/page.tsx:99-120` | ne | R5 |
| 95 | *Stáhnout z vývěsky — proč* → *Stáhnout verzi {n}* | `[s]/smernice/[z]/page.tsx:231-245` | ne (důvod povinný) | NEPOKRYTO |

### S16 `/sprava/[s]/boje/[z]` — Závodní trať (`boje/[z]/*`)
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 96 | záložky *Tratě regaty* + *Založit další trať* → rozjížďka → *Založit* | `vyber-trati.tsx:84-151` | ne | NEPOKRYTO |
| 97 | *Odepnout z {N}. rozjížďky* (*Odepnout i tak…*) | `vyber-trati.tsx:206-210` | 2. krok jen od serveru | NEPOKRYTO |
| 98 | *Smazat trať {n}?* → *Smazat* / *Smazat i tak* | `vyber-trati.tsx:238-276` | modal | NEPOKRYTO |
| 99 | *Hlásit hotovo* / *Opraveno, hlásit hotovo* | `stav-trati.tsx:103-111` | ne | NEPOKRYTO |
| 100 | *Vrátit…* → *Co má stavitel dodělat?* → *Vrátit staviteli* | `stav-trati.tsx:124-148` | rozb. | R5 |
| 101 | *Přijmout trať* | `stav-trati.tsx:150-152` | **ne** | R5 |
| 102 | *Ke startu {N}. rozjížďky ›* | `stav-trati.tsx:156-167` | — | R9 |
| 103 | *Odemknout na přestavbu…* → *Ano, odemknout trať na přestavbu* | `stav-trati.tsx:169-184` | 2K | NEPOKRYTO |
| 104 | *Postavit prvek* (výběr prvku, *Jako minule*, *Pípnout tady*, *Vybrat z mapy*, *Vyfotit*, *Poznámka*, *Na trať*, *Zrušit prvek*) | `stavba.tsx:370-678` | ne | NEPOKRYTO |
| 105 | *Pípnout jednu bóji zvlášť* / *Přenastavit bóji* (*Pípnout tady*, *Přečíst* odkaz/QR, *Postavit sem*) | `page.tsx:310-330`; `pipani.tsx:319-731` | ne | NEPOKRYTO |
| 106 | *Prvky trati*: *↑↓ Změnit pořadí*, *Posunout nahoru/dolů*, *Projet to znovu jinak*, *Uložit* | `prvky.tsx:113-553` | ne | NEPOKRYTO |
| 107 | *Odebrat tenhle průjezd* / *Odebrat z trati i z vody* | `prvky.tsx:453-455` | **ne** | NEPOKRYTO |
| 108 | *Zkrátit sem* / *Zrušit zkrácení — jede se celá* | `prvky.tsx:227-236`, `:257-263` | ne | R9 |
| 109 | *Změnit úsek (C)* / *Značka chybí (M)* / *Odvolat* | `prvky.tsx:857`, `:885`, `:899` | ne | R9 |
| 110 | značka mimo prvky: *Nahrát fotku* / *Odebrat* / *Sebrat z vody* | `znacka-na-trati.tsx:87-117` | ne | NEPOKRYTO |
| 111 | *Stáhnout trať (GPX)* | `page.tsx:398` | — | NEPOKRYTO |
| 112 | *Historie* → *Zahodit ho/je* / *Zahodit záznam* | `page.tsx:438-445`, `:537-543` | **ne** (nevratné) | NEPOKRYTO |

### S17 `/sprava/[s]/tracker/[z]` — Živé polohy lodí (`tracker/[z]/page.tsx`)
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 113 | živá mapa / přehrání rozjížďky (*živě* / {N}. rozjížďka) | `zive.tsx:240-250` | — | NEPOKRYTO |
| 114 | *Potrvá hodin* → *Rozprava — otevřít den* | `page.tsx:214-230` | **ne** | R8 |
| 115 | *Uzavřít závodní den* | `page.tsx:200-208` | **ne** | R8 |
| 116 | *Vývěska regaty*: *Zpráva*, *Druh*, *Platí hodin* → *Vyvěsit* | `page.tsx:480-512` | ne | R8 |
| 117 | *Stáhnout* (zprávu z vývěsky) | `page.tsx:541` | ne | R8 |
| 118 | *Co je vidět*: *Posádky na vodě vidí*, *živý přenos ven*, *jízdy po regatě veřejně*, *Proč to měníš* → *Uložit* | `page.tsx:298-345` | ne | R8 |
| 119 | *Odepnout ze sledování* / *Připnout zpátky* | `page.tsx:405-412` | ne | NEPOKRYTO |
| 120 | *Odebrat natrvalo* → *Opravdu odebrat* | `page.tsx:417-428` | rozb. | NEPOKRYTO |

### S18–S19 `/sprava/[s]/oponentura` a `/oponentura/[sada]` — Otázky k aplikaci
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 121 | otevřít sadu otázek | `[s]/oponentura/page.tsx:81` | — | NEPOKRYTO |
| 122 | zaškrtnutí + text → *Uložit odpověď* | `[s]/oponentura/[sada]/page.tsx:157-181` | ne | NEPOKRYTO |
| 123 | *Odpovědět hlasem* / *Zastavit a uložit* / *Smazat nahrávku* | `[sada]/hlas.tsx:175-186`; `[sada]/page.tsx:210` | ne | NEPOKRYTO |
| 124 | *Mám to — víc už nedoplním* / *Vrátit k rozpracovaným* | `[sada]/page.tsx:113-117` | ne | NEPOKRYTO |

### S20 `/sprava/[s]/opravneni` — Oprávnění
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 125 | *E-mail* + *Role* (pořadatel/editor) + *Kde* (jen regata) → *Udělit* | `[s]/opravneni/page.tsx:150-213` | ne | R1 |
| 126 | *Odebrat* (roli) | `[s]/opravneni/page.tsx:329-336` | **ne** | R1 |
| 127 | *Přihlášené účty* (komu jde roli dát, kdy naposledy) | `[s]/opravneni/page.tsx:371-420` | — | NEPOKRYTO |

### S21 veřejná stránka regaty — vstup do správy
| # | Úkon | Soubor:řádek | Potvrzení | Scénář |
|---|---|---|---|---|
| 128 | štítek *do správy* s úkony regaty | `serie/[slug]/zavody/[z]/hlava.tsx:136`, `:178` | — | NEPOKRYTO |
| 129 | pruh ročníku → *Správa* | `serie/[slug]/pruh-serie.tsx:54-66` | — | NEPOKRYTO |

### Pomocník u startu a cíle
Na webu **nemá vlastní obrazovku ani cestu.** API posílá v `/ja` pole
`kdePomaha` (`lib/schema.d.ts:8865`, `:8885-8888`), web ho nikde nečte
(grep `kdePomaha` v `app/` a `lib/` mimo `schema.d.ts`: 0 výskytů).
`polozkyZastavky` ho pustí jen jako pořadatele té regaty
(`lib/co-smim.ts:455`) a Co teď mu kartu *Zapsat dojezdy* nedá
(`[s]/page.tsx:263`). Na cíl S10 se dostane jen přes adresu. Server ho
na zápis pustí (`kalendar/page.tsx:401-405`; `VysledkyEndpoints.cs`,
`Pomocnici.SmiZapsatVysledky`).

### Správce jako rozhodčí — obrazovky navíc (mimo počty rozhodčího)
`/sprava/[s]/lode` (kapitáni, *Přeřadit* kategorii `lode/page.tsx:301-325`,
*Určit kapitánem*, *Odebrat…* 2K `:432-439`), `/sprava/[s]/clanky`,
`/sprava/opravneni-webu`, `/sprava/naklady`, `/sprava/flotila`; v ročníku
navíc *Zveřejnit / Skrýt* regatu a ročník (úkony 14–16, 27) a *Potvrdit*
výsledek (35). Role na celý ročník a rozhodčího uděluje jen správce
(`[s]/opravneni/page.tsx:210-213`).

---

## 2. Nepokryté obrazovky a úkony podle témat, s návrhem scénáře

**A. Tratě a jejich přiřazení k rozjížďkám** (46–48, 96–99, 103–107,
110–112). Celá obrazovka S16 kromě přijetí/vrácení a zkrácení; u rozjížďky
odpojit, postavit novou, přiřadit.
*Návrh R15 — Trať se stočí s větrem.* Ráno po rozpravě staví pořadatel
s rozhodčím ve člunu trať pro 1. rozjížďku, rozhodčí ji přijme. Před 2.
rozjížďkou se vítr stočí o 40°: rozhodčí jednou rukou odemkne na přestavbu,
přenastaví návětrnou bóji, přiřadí trať 2. rozjížďce a přijme ji — a mezitím
na něj startovní čára čeká. Otázka: najde přestavbu a přiřazení na jedné
obrazovce, nebo běhá mezi S8 a S16?

**B. Termín prvního znamení, vypsání a parametry regaty** (20, 21, 49,
92, 93). Čas prvního vyzývacího znamení a délka procedury jsou jen ve
vypsání; škrty, koeficient a procesní děj v kalendáři; zakládání rozjížděk
na S8.
*Návrh R16 — Program dne.* Týden před regatou doma u počítače rozhodčí
doplní do vypsání čas prvního znamení, délku procedury a uzávěrku, protože
pořadatel to nevyplnil; zjistí, že pořadatel dal okruhové regatě nula
škrtů. V den regaty ráno v klubovně založí dvě rozjížďky „do poháru".
Tlak: vypsání vydává pořadatel, ale rozhodčí za něj ručí — a „Vypsat závod"
zmáčknout nesmí (`lib/kroky-regaty.ts:29`, `KalendarEndpoints.cs:221`).

**C. Výsledky mimo protest: pohár, web, mimo listinu, koncept z telefonu**
(36, 37, 39, 43, 53, 57). Vyndat rozjížďku z poháru, skrýt chybná čísla,
vrátit zrušenou do hry, loď mimo listinu, koncept z telefonu, záznam trasy
jako důkaz.
*Návrh R17 — Chybná čísla už jsou venku.* Večer po regatě si rozhodčí
v telefonu všimne, že pomocník pustil ven rozjížďku s prohozenými loděmi;
kapitánům už přišla zpráva. Skryje rozjížďku z webu, otevře zápis, opraví
z papíru, převezme rozdíly z telefonu a pustí znovu. Otázka: ví, že zpráva
v telefonech zůstane (`[z]/page.tsx:649-651`) a co se stane s pořadím
poháru?

**D. Pomocníci** (91 s nulovou cestou pro pomocníka; viz oddíl Pomocník).
*Návrh R18 — Pomocník z vedlejšího klubu.* Ráno v klubovně se nabídne
pořadatel Izolepy, že bude klepat v cíli. Rozhodčí ho musí nejdřív mít jako
pořadatele nějaké regaty (`prihlasky/[z]/page.tsx:525-531`), pak ho zaškrtne
v přihláškách. Pomocník otevře web v telefonu na lodi — a kam klepne?
Fofr: start za 20 minut.

**E. Vývěska, telefony na palubě, co je vidět během dne** (113, 119, 120).
*Návrh R19 — Telefon, který se nehlásí.* Mezi 1. a 2. rozjížďkou rozhodčí
ve člunu vidí, že dvě lodě se na mapě neozvaly; jedna posádka telefon
utopila. Odepne ho ze sledování, druhý klíč odebere natrvalo, na vývěsku
dá „start 2. rozjížďky se odkládá o 30 minut". Slabý signál, mokro.

**F. Směrnice: stažení chybné verze** (95).
*Návrh R20 — Ve směrnici jsou telefony posádek.* Den před regatou volá
kapitán, že v PDF jsou cizí telefonní čísla. Rozhodčí na gauči stáhne verzi
s důvodem a vyvěsí opravenou; kapitáni, kteří si stáhli starou, se to mají
dozvědět. Tlak: GDPR a čas.

**G. Lodě, které přijdou bokem** (68, 69, 77, 81, 87, 90).
Poznávací znaky, nová loď v cíli, „podobná loď", smazání přihlášky,
aktivace deaktivované, kontakt na kapitána.
*Návrh R21 — Loď, která se objevila až na vodě.* Na startu se připojí
nepřihlášená loď bez čísla na plachtě. Rozhodčí v cíli ji přidá jako novou
loď, dá jí poznávací znak „žlutý spinakr", večer zjistí, že pohár ji zná pod
jiným jménem, a duplicitní přihlášku smaže. Otázka: pozná, že „Smazat"
odnese i loď a osobu (`prihlasky/[z]/page.tsx:732-734`)?

**H. Oznámení do telefonů** (38 je pokryto R12 jen jako „pustit ven";
oznámení samo ne; ⚠️ R13 se ptá, odpověď na webu není).
*Návrh R22 — Co a kdy dostanou kapitáni.* Rozhodčí v klubovně po poslední
rozjížďce: *Pustit ven a oznámit do telefonů* u každé rozjížďky, pak
*Uznat* (další upozornění, `uznani.tsx:254`), pak oprava a nové uznání.
Kolik zpráv kapitán dostane a co z nich vyčte?

**I. Komunitní akce, medailonek, skrytí** (11, 16, 18, 23, 27, 28–30).
*Návrh R23 — Klub pořádá akci mimo pohár.* Zima, doma: rozhodčí založí
„Setkání u Radavy", doplní medailonek klubu s fotkou a přístavem a hlídá,
že akce se do poháru nepočítá. Bez tlaku, ale omylem „Odebrat fotku" bez
potvrzení (`sprava/obrazek.tsx:96-101`).

**J. Oprávnění a účty** (127; 125–126 R1 pokrývá jen přiřazení pořadatele).
*Návrh R24 — Nový pořadatel se ještě nepřihlásil.* Březen: klub vyměnil
předsedu. Rozhodčí chce dát roli e-mailu, který se nikdy nepřihlásil — web
to odmítne (`[s]/opravneni/page.tsx:228-231`). Starému předsedovi roli
odebere jedním klepnutím bez potvrzení (`:329-336`).

**K. Otázky k aplikaci** (6, 9, 121–124).
*Návrh R25 — Vývojář se ptá.* Večer po regatě má rozhodčí v Co teď
„7 otázek čeká na tvou odpověď"; odpovídá hlasem na gauči. Je to fronta
od vývojáře, ne práce pro pohár — patří vůbec do Co teď vedle uznání?

**L. Vstup do správy z veřejné stránky** (128, 129).
*Návrh: doplnit do „Navigace dnes"* — rozhodčí, který si regatu otevře jako
fanoušek (z pushe, z odkazu), vstupuje do správy štítkem na veřejné stránce,
ne přes `/sprava`.

---

## 3. Rozpory scénář × web

1. **R1 — jména přepínačů.** Scénář: *Pořadatel zapisuje výsledky*
   a *Pořadatel uznává* (`kalendar/page.tsx:396,416`). Web: popisky
   *Dojezdy smí zapisovat* (`[s]/kalendar/page.tsx:393`) a *Výsledky smí
   uznat* (`:413`); řádky 396 a 416 jsou `name=` selectů. První přepínač se
   týká **jen dojezdů**, velení a procedury pořadatel smí vždycky
   (`:401-405`).
2. **R1 — kde se ruší regata.** Kroky zpět (zrušit, vrátit do plánu) už na
   kartě kalendáře nejsou, jen krok vpřed (`[s]/kalendar/page.tsx:516-550`);
   zpět se jde z paty okna regaty (`sprava/stav-regaty.tsx:19-31`).
3. **R2 — fotka a znak.** Znak na regatě smí jen kdo smí zapisovat
   (`VysledkyEndpoints.cs:567-574` → `Workflow.KdoSmi(Navrzeno)` =
   pořadatel, `Workflow.cs:108-116`), ale cílová obrazovka ukazuje
   *Poznávací znaky* každému, kdo na ni přijde, bez příznaku práva
   (`cil.tsx:991-1023`). Čistý rozhodčí dostane chybu až po opuštění pole
   (*dojem* — z kódu, nezkoušeno).
4. **R2 — kategorii po schválení rozhodčí nezmění.** Výběr kategorie je jen
   u *Schválit* ze stavu čeká / k doplnění (`[s]/prihlasky/page.tsx:325-337`);
   *Přeřadit* je na Lodě ročníku, kam smí jen správce (`lib/co-smim.ts:315-321`,
   `lode/page.tsx:301-325`).
5. **R5 — dvě jména pro přijetí trati.** Na trati *Přijmout trať* /
   *Vrátit staviteli* (`stav-trati.tsx:151`, `:146`), u rozjížďky tentýž
   krok *Schválit trať* / *K přepracování* → *Vrátit stavitelům*
   (`vysledky/[z]/page.tsx:861`, `:866-876`).
6. **R5 — pomocník musí být pořadatel.** *Pomoc u startu a cíle* nabízí jen
   pořadatele ročníku (`prihlasky/[z]/page.tsx:525-531`); rozhodčí uděluje
   pořadatele jen na jednu regatu (`[s]/opravneni/page.tsx:210-213`). Scénář
   to nezmiňuje.
7. **R9 ⚠️ „web pro tresty a úkony za jízdy UI nemá" — částečně neplatí.**
   Web má zkrácení trati (`prvky.tsx:227-236`, `:257-263`), vlajky C a M
   a jejich odvolání (`prvky.tsx:857`, `:885`, `:899`), startovní proceduru,
   odložení, všeobecné odvolání, převzetí velení (`cil.tsx:563-737`), kód
   OCS a DSQ po dojezdu (`cil.tsx:68`) a zrušení rozjížďky s důvodem
   (`vysledky/[z]/page.tsx:712-758`). Chybí jen otáčkové tresty
   a individuální odvolání za jízdy (v `app/sprava` žádný výskyt „trest",
   „otáčk", „penal" mimo poznámku `prihlasky/page.tsx:195`).
8. **R10 — „Jedeme do přístavu" na webu není.** Cílová obrazovka se na něj
   odvolává (`cil/page.tsx:120-121`), nápověda říká, že je v appce
   (`napoveda/page.tsx:412`). Na webu je jen *Uzavřít závodní den*
   v Živých polohách (`tracker/[z]/page.tsx:203`), což zavírá **tracking**,
   ne zápis (`:157`). *Dojem:* dvě různé „konce dne" se snadno spletou.
9. **R11 — zkrácení protestní lhůty na kartě rozjížďky už není.** Komentář
   `vysledky/[z]/page.tsx:545-547`: lhůta je od 4. 12. 2026 lhůtou regaty.
   Akce `zkraceniLhutyAkce` (`[s]/vysledky/akce.ts`) nevolá žádná obrazovka
   (grep v `app/sprava/**/*.tsx`: 0). Zkracuje se jen v souhrnu uznání
   (*Uznat a zkrátit lhůtu*, `uznani.tsx:233-258`). Zbylé jsou jen dvě
   nepoužité akce: `priradTratAkce` a `klonujTratAkce` (`boje/[z]/akce.ts`).
10. **R11 — *Zapsat rozhodnutí protestu* je na jedno klepnutí**
    (`vysledky/[z]/page.tsx:671-676`), bez druhého klepnutí i bez důvodu.
    Otevře zápis rozjížďky, která už mohla být venku.
11. **R12 — karta *Uznat výsledky* vede jinam než na uznání.** Při jedné
    rozjížďce s otevřeným zápisem jde na zápis té rozjížďky
    (`[s]/page.tsx:302` → `kRozjizdkam`, `:221-224`), blok Uznání je ale
    jen na stránce regaty (`vysledky/[z]/page.tsx:265-273`). Popis karty
    počítá rozjížďky (`:298-300`), ne podmínky uznání.
12. **Navigace dnes — rozhodčí nemá kartu dne regaty.** *Zapsat dojezdy —
    {regata}* dostane jen pořadatel té regaty (`[s]/page.tsx:263`).
    Rozhodčí, který startuje většinu regat (`Workflow.cs:119-123`), musí
    v den regaty projít Regaty → okno → Rozjížďky.
13. **Navigace dnes — stav *Potvrzeny* bez slova.** `STAV_SLOVEM` na kartě
    *Nejbližší regata* nemá klíč `Potvrzeny` (`[s]/page.tsx:440-445`),
    takže se ukáže holé `Potvrzeny` (`:432`).
14. **R3 — řádky.** Předání je na `[s]/prihlasky/page.tsx:288-300`, ne
    278–303; jinak sedí: jedno klepnutí, bez potvrzení.
15. **Druhé klepnutí není všude, kde ho pravidlo chce.** Pravidlo:
    nevratný úkon → 2K (`sprava/druhe-klepnuti.tsx:3-21`). Bez něj:
    *Zahodit je* / *Zahodit záznam* („nejde to vrátit", `boje/[z]/page.tsx:438-445`,
    `:537-543`), *Odebrat tenhle průjezd* / *Odebrat z trati i z vody*
    (`prvky.tsx:453`), *Odebrat fotku* medailonku (`sprava/obrazek.tsx:96-101`),
    *Odebrat* roli (`[s]/opravneni/page.tsx:329-336`), *Předat loď
    žadateli* (R3).
16. **Odkaz *Zpátky na regatu* vede na kotvu, která neexistuje.**
    `/sprava/{s}#{z}` (`smernice/[z]/page.tsx:155`, `boje/[z]/page.tsx:461`)
    míří na Co teď, kde položky žádné `id` nemají (`[s]/page.tsx`, grep
    `id=`: 0); kotvy regat jsou na `/regaty` (`regaty/page.tsx:97`).
17. **Vypsání — „uznává rozhodčí" nemá úkon.** `lib/co-smim.ts:493-494`:
    „vypsání vydává pořadatel a uznává rozhodčí". Na webu rozhodčí
    kolonky vypsání uložit smí (`KalendarEndpoints.cs:150-153`), ale úkon
    „uznat vypsání" ani přechod *Vypsat závod* nemá
    (`KalendarEndpoints.cs:221-222`). Scénář R1 („vypsat smí jen
    pořadatel") pravdu má, R5 („ověřit, že je vypsaná") úkon nemá.
18. **R14 — přepínače nastaví jen rozhodčí.** *Upravit termín a údaje*
    má jen `smiUpravit` (`[s]/kalendar/page.tsx:571`), a úpravu pouští
    API rozhodčímu ročníku (`KalendarEndpoints.cs:50-52`). Pořadatel si
    *Výsledky smí uznat* sám nezapne — když rozhodčí leží, zbývá správce.
    Ve prospěch ⚠️ scénáře.

---

## 4. Počty

| | Počet |
|---|---|
| Obrazovek rozhodčího (S1–S21, S18 a S19 zvlášť) | **21** |
| Úkonů celkem | **129** |
| Pokryto scénářem R1–R14 nebo „Navigace dnes" | **76** (59 %) |
| NEPOKRYTO | **53** (41 %) |
| Obrazovek bez jediného pokrytého úkonu | **5** — S6 medailonek, S14 vypsání, S18 a S19 otázky k aplikaci, S21 vstup z veřejné stránky |
| Pomocník u startu a cíle | 0 vlastních obrazovek, 0 cest (jen adresa na S10) |
| Obrazovek jen správce (mimo počty) | 5 |

Nejvíc nepokrytých úkonů má **S16 Závodní trať** (12 ze 17). „Pokryto"
znamená, že scénář úkon jmenuje nebo se ho jasně týká, ne že ho scénář
ověřuje do hloubky — R9 a R10 pokrývají S10 jen tím, že ho zmiňují.
