# Konzilium nad posádkou na regatu a trasou podle prezence (8. 12. 2026)

Šest odborníků, tři kola, na konci závěr. Každý mluví za svůj obor
a **nikdo nepřepisuje kód**. Výstupem je posudek, ne commit.

## Co se posuzuje

Návrh pravidla, zatím jen slovy, a dnešní kód, na kterém by stálo. Makety
nejsou. Posuzuje se, **jestli pravidlo sedí na praxi a co by jeho stavba
musela umět**, ne obrazovky.

Návrh začal Filipovou otázkou (8. 12. 2026): *„jak to budeme dělat, když
kapitán jedné lodi je dočasně v posádce lodi jiné, to budeme muset nějak
vymyslet“*. Na to navázaly dvě další: *„jak poznáš, že jede nebo nejede na
své lodi? (podle přihlášky?)“* a *„jakmile se přihlásí na prezenci se svou
lodí, tak ho nesmíš trekovat v posádce, kde je, asi ne?“*

Dnes může jeden účet patřit k více lodím natrvalo: jako kapitán k lodi A
a přes kód *Přidat se do posádky* k lodi B. Tahle vazba je trvalá. Loď B
mu pak zůstane v Mých lodích, i když na ní jel jednou. Telefon je spárovaný
s lodí natrvalo a posílá trasu za ni, ať člověk ten den sedí kdekoli.

## Návrh (číslovaný, v kolech se na něj odkazuje)

1. **Na jedné regatě patří člověk nejvýš k jedné lodi.**
2. **Rozhoduje přihláška lodi na regatu (`Ucast`), ne trvalá vazba k lodi
   ani vlastnictví.** Kdo je ten den zapsaný u lodi B, jede na B, i když je
   kapitánem lodi A. Kapitán, který svou loď půjčil a jede jinde, se za ni
   nepočítá.
3. **Posádka v přihlášce na regatu je seznam osob, ne volný text.** Dnes je
   osobou jen kormidelník (`Ucast.KormidelnikId`), posádka je text
   (`Ucast.Posadka`). Bez seznamu osob nejde pravidlo 1 uplatnit na háčka
   ani trimaře.
4. **Prezence je okamžik, kdy to platí.** Prezence je přechod účasti do stavu
   `Potvrzena` („loď na místě, startuje“). Po prezenci telefon posílá trasu
   za loď, u které je člověk ten den zapsaný, ne podle trvalého párování.
5. **Dvě lodě po prezenci se stejným člověkem nesmí nastat.** Prezence druhé
   lodi to zastaví a rozhodčí uvidí proč.
6. **Trvalá vazba k cizí lodi nevzniká.** Host na lodi B se zapíše jen do
   přihlášky na regatu. V Mých lodích mu B nezůstane.

Otevřené otázky, ke kterým se má konzilium vyjádřit:

- Kdo smí zapsat koho do posádky na regatu: kapitán lodi, pořadatel u
  prezence, nebo člověk sám kódem? A musí host mít účet?
- Co se stane, když někdo u prezence posádku nezapíše (dnes běžné)?
  Co pak telefon a trasa?
- Je v praxi jachtingu „jeden člověk, jedna loď na regatu“ opravdu pravidlo?
  A co výměna posádky mezi rozjížďkami téhož dne?
- Trvalá posádka (dnešní `VazbaKLodi` s rolí `Posadka`) a posádka na
  regatu: obojí, nebo jen jedno?

## Rámec, který se nediskutuje

1. **Odladěné obrazovky appky bez regrese** (`AGENTS.md`, pravidlo 7): stavitel
   trati, start a cíl s dojezdy. Návrh se jich nesmí dotknout rozvržením.
2. **Velitelský čas a start řídí appka hlavního startéra**
   (`docs/OPONENTURA-ROZHODCI.md`, „Velitelský čas (R19)“).
3. **Miloši nic.** Zprávy mu posílá jen Filip.
4. **Kormidelník jako pole přihlášky na regatu** je postavené a nasazené
   (`docs/konzilium/vstup-kapitana/ZAVER.md`, bod 10).
5. **Převod lodi a klíče** (body 4–5 téhož závěru) jsou nasazené. Klíč k lodi
   (`KlicLodi`) se při předání odebírá.

## Kontext, který je potřeba znát

- `src/OrlickyPohar.Api/Features/Zavody/Zavod.cs`: `StavUcasti` (ř. ~110–125)
  a třída `Ucast` (ř. ~745–770), tedy kormidelník a posádka na regatu.
- `src/OrlickyPohar.Api/Features/Zavody/PrihlaskySprava.cs` (ř. ~450–480):
  jak se dnes zapisuje kormidelník.
- `src/OrlickyPohar.Api/Features/Zavody/Prihlasky.cs` (ř. ~80): prezence
  v klubovně proti potvrzení.
- `web/app/sprava/[serie]/prihlasky/[zavod]/karta.tsx`: obrazovka prezence
  pro pořadatele.
- `src/OrlickyPohar.Api/Features/Lode/VazbaKLodi.cs`: role k lodi (Majitel,
  Kapitán, Posádka) a `PripojovaciKod.cs`: připojení do posádky kódem.
- `src/OrlickyPohar.Api/Features/Klice/KlicLodi.cs` a `KliceSprava.cs`:
  párování telefonu s lodí.
- `src/OrlickyPohar.Api/Features/Trasy/` a `Polohy/`: kam telefon posílá trasu
  a jak se pozná loď.
- `docs/konzilium/vstup-kapitana/ZAVER.md`: bod 10 (kormidelník) a bod 12
  (posádka a telefony během čekání).
- `docs/VSTUP-LODI.md`: dnešní scénáře kapitána.

## Kdo sedí u stolu

| Session | Obor |
|---|---|
| `1-ergonomie` | ergonomie ovládání: kolik kroků stojí zapsat posádku v přihlášce a u prezence, jednou rukou na molu |
| `2-design` | vizuální design: jak se na prezenci a v Mých lodích odliší stálá posádka od hosta a jak se ukáže konflikt |
| `3-ux` | UX: toky po rolích (kapitán, host, pořadatel u prezence, rozhodčí), prázdné stavy, konflikt dvou lodí, kontrola práv na serveru |
| `5-jachting` | jachting a ČSJ: jak se posádka zapisuje u prezence v praxi, výměny posádek, závodní řád; hájí, aby pravidlo netvrdilo o praxi nepravdu |
| `7-psycholog` | psycholog: důvěra kapitána a hosta, že je tracker neukáže na cizí lodi; zátěž pořadatele u prezence |
| `9-rizika` | bezpečnost a rizika: chybná veřejná trasa, kdo smí zapsat koho do cizí posádky, osobní údaje posádky, tichá selhání párování |

## Jak se píše posudek

Do `docs/konzilium/posadka-na-regatu/<tvoje-session>-kolo1.md`
(např. `1-ergonomie-kolo1.md`). **Nesahej na cizí soubory a nic necommituj.**

Posudek drží tuhle stavbu a **nic navíc**:

```markdown
# <obor> — kolo 1

## Co je dobře
Nejvýš pět bodů. U každého proč, ne jen že.

## Co je špatně
Seřazené podle toho, co bolí nejvíc. U každého bodu:
- **Nález** — co konkrétně, kde (číslo pravidla návrhu nebo soubor a řádek)
- **Proč to vadí** — následek, ne dojem
- **Návrh** — jedna konkrétní změna, ne seznam možností

## Co bych potřeboval vědět
Otázky na ostatní odborníky nebo na Filipa. Jmenuj obor, komu je kladeš.

## Čeho se nedotýkám
Co jsi vědomě nechal jinému oboru.
```

Pravidla pro všechny:

- **Nálezy podkládej.** Odkaz na soubor a řádek, scénář, předpis nebo
  změřenou věc. Dojem označ jako dojem.
- **Posuzuje-li se obrazovka, měř ji na šířce telefonu** (390 pt) a číslo
  uveď v posudku.
- **Žádné přepisování.** Jinou formulaci nebo tvar napiš do posudku. Kód neměň.
- **Stručně.** Posudek do 150 řádků.
- **Nesmlouvej sám se sebou.** Když je něco podle tvého oboru špatně, napiš
  to rovnou, i kdyby to bylo rozhodnuté.

## Jak poběží kola

1. **Kolo 1**: každý svůj posudek, bez čtení ostatních.
2. **Kolo 2**: moderátor rozešle, co napsali ostatní. Každý reaguje na to,
   co se ho týká, a kde si protiřečíte, hájí nebo ustupuje.
   Výstup: `<session>-kolo2.md`, do 120 řádků.
3. **Kolo 3**: **poslední**. Jen sporné body, s hlasováním. Výstup:
   `<session>-kolo3.md`, do 60 řádků.

Závěr píše moderátor. Shoda ani jednohlasnost se nevyžaduje, nesouhlas se
zapíše i s důvodem.
