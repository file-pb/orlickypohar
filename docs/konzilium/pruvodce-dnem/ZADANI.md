# Konzilium „Průvodce dnem regaty“ (9. 12. 2026)

Sedm odborníků, tři kola, na konci závěr. Každý mluví za svůj obor
a **nikdo nepřepisuje kód**. Výstupem je posudek, ne commit. Kolo 3 je
poslední.

## Čím to začalo

Konzilium „Lodě živě“ (`docs/konzilium/lode-zive/ZAVER.md`) navrhlo
obrazovku s osou dne *Nastaveno → Den běží → Uzavření*. Výsledek je
v maketě `docs/makety/lode-na-vode.html`. Filip na ni odpověděl
(9. 12. 2026, zkráceno, jeho slova):

> *„Má-li tento panel být hlavním průvodcem dne, tak je potřeba opravdu mě
> jako rozhodčího vést tím dnem (otevření … a na konec uzavření) a uprostřed
> navádění na činnosti. … Předtím, než otevřu den, jaký je stav, co můžu
> ovlivnit, a navigovat mě do situace, kdy otevřeme den. … Pak by se měla
> rozsvítit další část, třeba rozprava, a postupně by mě to mělo navést až
> do úvodu závodu a ověřovat stavy, jestli je všechno v pořádku, jestli to
> legislativně držím, a nakonec navigovat na vyhodnocení výsledků a ve
> finále uzavření dne — a pak už se jde do hospody na pivko.“*
>
> *„Otevřít to někde na počítači, poshánět si lodě, udělat věci, jak má,
> nastartovat appku, vyrazit na vodu, odstartovat — nebo klidně z počítače
> dát první start — vyrazit na motorák. Na motoráku si rozhodčí musí
> vystačit s appkou, odstartuje x rozjížděk, přistane, řekne ‚jede se do
> přístavu‘, přejde zase k počítači, tam už má nazbíraná data z cílových
> obrazovek, a pokračuje dál. Tohle by měl být hlavní pomocník.“*
>
> *„Posuzovat z hlediska průchodu rozhodčího: ať je to co nejkratší, ať má
> co nejméně práce, ať je to co nejvíc jasné.“*

**To je měřítko celého konzilia.** Řešení, které rozhodčímu přidá krok,
obrazovku nebo rozhodování navíc, jde proti zadání a musí to unést silný
důvod.

## Co se posuzuje

Zatím **žádná maketa průvodce**, jen:

- **dnešní stav**: co z dne v softwaru existuje, kde a s jakými stavy.
  Mapa je v **`PODKLADY.md`** vedle tohohle souboru, tu čti první.
- **maketa Lodí na vodě** (`docs/makety/lode-na-vode.html`, závěr
  `../lode-zive/ZAVER.md`): co z ní platí, když se z ní, nebo z jiného
  místa, stane průvodce dnem.
- **Filipova cesta** výš: počítač na břehu → appka na vodě → počítač na břehu.

Ze závěru vznikne maketa, kterou schvaluje Filip.

## Rámec, který se nediskutuje

1. **Laděné obrazovky appky bez regrese** (`AGENTS.md` pravidlo 7): stavitel
   trati, start a odpočet, cíl. Průvodce je web. Na vodě má rozhodčí appku
   a ta se kvůli průvodci nemění.
2. **Tabule bez regrese** (pravidlo 8).
3. **Serverová správa bez JS.** Klientský kód jen tam, kde bez něj nejde.
4. **Velitelský čas je jeden a start řídí appka** (R19). Filip ale teď
   říká *„nebo klidně z počítače dát první start“*, a to jde **proti Z1**
   (6. 12.: procedura jen v appce). **Vyjádři se k tomu, nerozhoduj to.**
   Rozhodne Filip, závěr mu dá otázku s doporučením.
5. **„Správa graficky, ne slovy“**: osa, piktogramy (`web/app/sprava/ikony.tsx`),
   „na koho se čeká“, tlačítko jen tam, kde má uživatel úkol. Vzory jsou
   karta rozjížďky (`web/lib/karta-rozjizdky.ts`), karta trati, karta
   přihlášek a brána uznání.
6. **Kdo smí co** podle `PODKLADY.md`, oddíl *Role*. Průvodce nesmí slibovat
   úkon, který server té roli nepustí.
7. **Miloši nic.**

## Otázky, ke kterým se má konzilium vyjádřit

1. **Kde průvodce bydlí?** Možnosti:
   - (a) přerostlé Lodě na vodě;
   - (b) okno regaty (`sprava/[serie]/zavod/[zavod]`, dnes jen přesměruje);
   - (c) nová stránka „Den“;
   - (d) jiná.

   Co se stane s pruhem úkonů (Rozjížďky · Přihlášky · … · Lodě živě) a se
   stávajícími kartami? **Jedno okno**, nebo průvodce, který vede do
   stávajících obrazovek a vrací se zpátky?
2. **Fáze dne**: z kolika zastávek se den skládá? Návrh k rozbití je
   *Příprava → Rozprava → Na vodě → Výsledky → Uzavření*. Která fáze
   **nemá vlastní stav v datech** (`PODKLADY.md`, *Mezery*) a jak se pozná:
   odvozením z existujících dat, nebo novým stavem v API?
3. **Kontroly „jestli to legislativně držím“**: co musí být splněné před
   rozpravou (směrnice vyvěšená, trať přijatá, listina, velitel, pomocníci,
   souhlasy, telefony)? Před uznáním? Které **brání** a které jen
   **upozorní**? Co z toho předepisují pravidla (ZPJ, ČSJ, rozpis)
   a co je zvyk?
4. **Co ukazuje průvodce, když je rozhodčí na vodě** a u počítače zůstal
   pořadatel nebo nikdo? Jak se den „předá“ appce a zpátky? Co vidí
   rozhodčí, když po „Jedeme do přístavu“ otevře počítač: co na něj čeká
   (data z cíle, papír, protesty, lhůta, uznání)?
5. **Role**: pořadatel bez rozhodčího, rozhodčí bez pořadatele, jeden člověk
   v obou rolích, pomocník. Má každý svého průvodce, nebo jednoho se
   zvýrazněným „tvým tahem“?
6. **Lodě na vodě v průvodci**: přehled pole (verdikt, flotila, fronta) se
   hodí ve fázi *Na vodě*. Je to oddíl průvodce, nebo samostatná obrazovka,
   kam průvodce odkazuje? Co z maketou navržených úkonů (Otevřít den,
   Uzavřít den…) se přestěhuje?
7. **Vícedenní regata, odklad, zrušení, „Jedeme do přístavu“ vrácené do
   15 min, automatické uzavření po 2 dnech**: jak to průvodce unese bez
   dalšího stavu navíc?
8. **Nejkratší cesta**: změř nebo spočítej dnešní počet obrazovek a klepnutí
   pro jeden průchod dnem (příprava → uzavření) proti návrhu.

## Kdo sedí u stolu

| Session | Obor | Co hájí u průvodce |
|---|---|---|
| `1-ergonomie` | ergonomie ovládání | počet obrazovek a klepnutí pro celý den; počítač na břehu proti telefonu na člunu; přechody web ↔ appka; 44 px; co je vidět bez rolování |
| `2-design` | vizuální design | osa dne jako hlavní obraz: jedna hierarchie, „rozsvícená“ fáze, hotovo / na řadě / čeká bez barvy jako jediného kanálu; soulad s osou rozjížďky a branou uznání; tokeny |
| `3-ux` | UX | tok po rolích a zařízeních; co průvodce slibuje proti tomu, co data umějí (*Mezery*); prázdné a chybové stavy; vícedenní regata; kam vede každý krok a jak se vrací |
| `4-jazyk` | názvosloví a čeština | jména fází a úkonů (rozprava, otevřít den, jedeme do přístavu, uzavřít den, uznat); jedno sloveso na jeden úkon; věty „na koho se čeká“; jméno průvodce |
| `5-jachting` | jachting, ZPJ a ČSJ | skutečný průběh závodního dne u rozhodčího; co předepisují pravidla a rozpis (vyvěšení, rozprava, protestní lhůta, uznání); co se v praxi kontroluje před startem; start z počítače vs. z člunu |
| `7-psycholog` | psycholog | rozhodčí pod tlakem; průvodce jako opora, ne poručník; důvěra v „vše v pořádku“; co dělá s člověkem zelená, která lže; konec dne a pocit hotovo |
| `9-rizika` | bezpečnost a rizika | nevratné úkony v průvodci (rozprava zamyká listinu, uzavření, uznání); kontroly, které by šly obejít, nebo naopak zablokovat den; tichá selhání; co když průvodce ukáže špatnou fázi |

## Jak se píše posudek

Do `docs/konzilium/pruvodce-dnem/<tvoje-session>-kolo1.md`
(např. `1-ergonomie-kolo1.md`). **Nesahej na cizí soubory a nic necommituj.**

```markdown
# <obor> — kolo 1

## Co je dobře
Nejvýš pět bodů, u každého proč.

## Co je špatně
Seřazené podle toho, co bolí nejvíc. U každého bodu:
- **Nález** — co konkrétně, kde (soubor:řádek, oddíl, krok dne)
- **Proč to vadí** — následek, ne dojem
- **Návrh** — jedna konkrétní změna

## Můj návrh průvodce
Nejvýš 30 řádků: fáze, co je v každé vidět a kdo je na tahu, kde průvodce
bydlí. Pro tvůj obor podstatné, ne celý produkt.

## Co bych potřeboval vědět
Otázky na ostatní obory nebo na Filipa, s oborem, komu jsou.

## Čeho se nedotýkám
Co jsi vědomě nechal jinému oboru.
```

Pravidla:

- **Nálezy podkládej**: soubor a řádek, scénář, předpis, změřená věc. Dojem
  označ jako dojem.
- **Měř na 390 pt**, kde jde o telefon, a na ~1280 px, kde jde o počítač na
  břehu. Průvodce se podle Filipa otevírá hlavně na počítači. Web běží na
  `http://localhost:3099` s cookie `op_token=filip`, ročník `2026-nanecisto`,
  regata `zkusebni-regata`, nad mockem dne regaty. Servery nespouštěj ani
  nezastavuj.
- **Nepřepisuj.** Kód ani makety neměň.
- **Do 150 řádků.**
- **Nesmlouvej sám se sebou.**

## Jak poběží kola

1. **Kolo 1**: každý sám, bez čtení ostatních. Do 150 řádků.
2. **Kolo 2**: moderátor sepíše sporné body do `KOLO2.md`. Každý drží, nebo
   ustupuje. Do 120 řádků.
3. **Kolo 3 (poslední)**: jen sporné body, s hlasováním, a rubrika *Co nesmí
   spadnout pod stůl*. Do 60 řádků.

Závěr píše moderátor. Shoda se nevyžaduje.
