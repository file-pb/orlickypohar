# Kolo 2 — kde se neshodnete

Moderátorský zápis po prvním kole. **Přečti si sedm cizích posudků**
(`docs/konzilium/navigace-rocniku/*-kolo1.md`) a potom tohle.

Filip (zadavatel) teď na otázky neodpovídá. Kde na něm něco visí, rozhodni
podmíněně („je-li A, pak B, jinak C") a napiš, bez čeho se stavět nemá.

## Co k tomu říká moderátor

- **Čím návrh začal:** „Kalendář asi můžeme zrušit… Lodě a kapitáni jsou
  v podstatě přihlášky také… [Zápis výsledků] je také zdvojení." A během
  kola: **„my asi nikdy neřešíme standardně různé regaty, jenom tu aktuální.
  Editace výsledku minulé uzavřené je zásah nestandardní… určitě ne takhle na
  ráně."** Řešení, které přidá obrazovku nebo krok do běžné práce, je proti
  zadání. Krok navíc u opravy uzavřené regaty je naopak **v souladu** se
  zadáním.
- **Vady mocku, ne návrhu:**
  - mock pouští `milos` (pořadatel jedné zastávky) na přihlášky ročníku jako
    rozhodčího, server by vrátil 403 (3-ux). Kdo měřil Lodě jako `milos`,
    viděl víc, než ten člověk dostane;
  - počty 36 proti 37 lodím (7-psycholog) a 35 z 37 lodí bez kapitána
    (2-design) jsou data mocku. Nález 7 tím **nepadá**: sloučená obrazovka
    nesmí ukazovat dva počty téhož, ať jsou data jakákoliv;
  - cookie v prohlížeči sdíleli všichni odborníci naráz (1-ergonomie to
    zachytil: někdo ji přepsal na `milos`). Kdo měřil stránku a nemá
    jistotu, pod kým, ať to v kole 2 řekne.
- **Co už je shoda a v kole 2 se neotvírá** (jen kdo nesouhlasí, ať to
  napíše jednou větou):
  1. tab **Zápis výsledků zrušit** (1, 3, 4, 5, 6, 7, 9; nikdo proti);
  2. **aktuální regata nahoře, odjeté pod jedním sbaleným oddílem**, oprava
     uzavřené regaty jen přes okno regaty (1, 2, 3, 7, 9);
  3. **slovo „Přihlášky" jen v okně regaty** (všichni, kdo se vyjádřili);
  4. sloučený seznam lodí: **páteří je API přihlášek**, oddíl kapitánství
     jen tomu, koho kapitánské API pustí; 403 kapitánství nesmí shodit
     stránku (3, 9);
  5. **filtr podle práv zůstává**: pořadatel jedné regaty vidí jen svou
     (`jenSveZastavky`, 3);
  6. akce po zápisu se vracejí na **nové adresy v témže commitu**, staré
     adresy přesměrují **i s dotazem** (9, 1, 4).

## Sporné body

Projdi **ty, u kterých jsi jmenovaný**: **držím / ustupuji / jinak**, a proč.

### A. Kam vedou úkony Kalendáře: na řádek v Regatách, nebo do okna regaty

- **1-ergonomie, 2-design:** na řádek aktuální regaty jen krok vpřed jako
  jediné plné tlačítko, úprava termínu a údajů ve sbaleném `<details>`.
  Úprava minulé regaty v patě okna regaty (2).
- **5-jachting:** „Vypsat" patří do dlaždice *Vypsání závodu* (regata je
  vypsaná vydáním dokumentu, pravidlo 89.2(a)), „Odjeto" je poslední krok
  Dne regaty; v seznamu jen rozhodčímu jako oprava.
- **9-rizika:** kroky vpřed jen u aktuální regaty, ostatní v oddílu „Stav
  regaty" v okně regaty.
- **6-byznys:** okno regaty už vypsání i kroky stavu nese (`stav-regaty.tsx`),
  do Regat se stěhuje jen založení, termín a údaje, zveřejnění ročníku.

**Kdo odpovídá:** 1, 2, 5, 9, 3. **Přizván:** 6 (cena varianty, kterou
zvolí ostatní). Rozhodněte **jedno místo pro každý úkon**: založit, upravit
termín a údaje, potvrdit termín, vypsat, odjeto, zrušit. Dvě místa pro jeden
úkon je přesně zdvojení, kvůli kterému konzilium vzniklo.

### B. Kam přesměruje stará adresa `/vysledky`: Co teď, nebo Regaty

- **3-ux, 5-jachting, 6-byznys:** na *Co teď*, tam už fronta je.
- **1-ergonomie, 7-psycholog:** na *Regaty*.

**Kdo odpovídá:** 1, 3, 7. **Přizván:** 4 (co čte ten, kdo přišel ze
záložky „Zápis výsledků"). A otázka, kterou rozhodněte spolu: **vidí
pořadatel celého ročníku v Co teď rozjížďky k revizi?** (6 se ptal, 3 to má
v kódu ověřit: `web/app/sprava/[serie]/page.tsx`). Je-li odpověď ne, zrušení
tabu mu vezme cestu a B se rozhoduje jinak.

### C. Jméno sloučeného tabu lodí

- **4-jazyk:** *Lodě ročníku* (krátce *Lodě*); „v poháru" lže o lodích
  čekajících, vrácených, odmítnutých a deaktivovaných.
- **5-jachting, 6-byznys:** *Lodě v poháru*, tak se říká v oboru.

**Kdo odpovídá:** 4, 5. **Přizván:** 7 (co čte správce v nadpisu nad lodí,
která v poháru není). Jedno jméno. Je-li to *Lodě v poháru*, napište, jak se
jmenuje oddíl čekajících lodí, aby nadpis nelhal.

### D. Tvar sloučeného seznamu lodí

- **7-psycholog, 1-ergonomie, 2-design:** jeden řádek na loď (z řádku Lodí,
  51 px), všechny úkony včetně *Deaktivovat* v detailu lodi; dnes by slepení
  dalo ~9 000 px.
- **6-byznys:** dvě části pod sebou (přihlášky, pod nimi kapitáni jen
  správci); nouzově jen přejmenovat tab.
- **9-rizika:** patka „Co se nedá vrátit", všechno přes druhé klepnutí.

**Kdo odpovídá:** 1, 2, 6, 7, 9. Jeden tvar. A **1-ergonomie:** detail lodi
dnes otevírá stránku nahoře, i když leží na y 2 823. Patří kotva i do první
etapy (byznys „jen přejmenovat")?

### E. Kde bydlí komunitní akce a zveřejnění ročníku

- **4-jazyk:** podtab *Pohár* → „Regaty poháru", popis tabu doplnit o akce.
- **3-ux, 5-jachting:** akce potřebují vlastní oddíl, nemají okno regaty.
- **9-rizika, 3-ux:** „Pustit ročník ven" do patky tabu *Regaty*, s druhým
  klepnutím (dnes jedno, kdežto skrytí má dvě).

**Kdo odpovídá:** 3, 4, 5, 9. Jedno místo pro akce a jedno pro zveřejnění
ročníku. Jméno tabu, pod kterým akce budou, ať 4 potvrdí, že nelže.

### F. Kolik tabů zbude

- **6-byznys:** pět (Co teď · Regaty · Lodě · Novinky · Oprávnění).
- Moderátorův pracovní návrh: šest. Ten ale počítal se Zápisem výsledků,
  který podle shody 1 padá, takže se oba návrhy sešly na pěti.

**Tohle nepovažuju za sporné**, je to důsledek shody 1. Kdo chce šest nebo
čtyři, ať to obhájí jednou větou. **2-design:** změř, co pět tabů udělá
s pruhem na 390 px (dnes 195 px ve mřížce 2 × 4), proti skutečnému
`globals.css` v běžícím náhledu.

### G. Co je „aktuální regata"

1, 2, 9 se ptali Filipa: dnešní, nejbližší neuznaná, a co dvě zastávky
týž víkend? **Moderátor navrhuje pracovní definici:** aktuální jsou
**všechny neuznané regaty ročníku** (dnešní, minulá čekající na uznání,
nejbližší plánovaná), uznané a zrušené jdou do sbaleného oddílu. Dvě zastávky
týž víkend jsou tak obě nahoře. **Kdo odpovídá:** 1, 3, 5. Držíte, nebo jinak?
Filip ji může přebít; napište, co by se změnilo, kdyby ano.

## Co napsat

Do `docs/konzilium/navigace-rocniku/<tvoje-session>-kolo2.md`, do **120 řádků**:

```markdown
# <obor> — kolo 2

## Kde ustupuju
Bod, komu, proč. Krátce.

## Kde držím
Bod, proti komu, proč — nový důvod, ne opakování kola 1.

## Kde jsme se shodli
Co z cizích posudků podepisuješ beze změny.

## Nové, co vylezlo z cizích posudků
Jen to, co v kole 1 nikdo neřekl.

## Podmínka
Jedna věc, bez které by se podle tvého oboru stavět nemělo.
```

Pravidla platí dál: podklady, měření na 390 px (a pod kým), nic nepřepisuj,
necommituj. Kolo 3 je poslední, s hlasováním.
