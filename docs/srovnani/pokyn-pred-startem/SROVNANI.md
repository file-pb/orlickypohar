# Pokyn komise už před startem — srovnání k pravidlu 7

> **Doklad, ne otevřený návrh (16. 12. 2026).** Krok 1 a 3 jsou nasazené
> (PR #612, #653). Krok 2 se liší: prvky trati jsou před startem ztlumené,
> ne schované, viz Z6 v [USE-CASES.md](../../USE-CASES.md).

Návrh k bodu C2 ve frontě, „vyhlásit pokyn **před startem**“ (R41, use case
DR10). Panel startu je odladěná obrazovka, takže se nic nestaví, dokud
nepřijde souhlas. Každý krok jde zastavit samostatně.

**Snímky *teď*** jsou z appky v iOS simulátoru (Release z 13. 12., ukázkový
režim, 14. 12. 2026). Kód panelu i obrazovky Trať se od té doby nezměnil
(poslední změna `8b61a6c7`, 12. 12.).

**Snímky *návrhu*** jsou tytéž snímky s vloženou kartou. Nic dalšího se na
nich nepřekreslovalo. Oranžový rámeček na nich jen ukazuje, co přibylo.

## Proč

Scénář z konzilia (`rozhodci-2/navrh/SCENARE-DOPLNEK-A.md`, R41): *„Před
2. rozjížďkou Miloš rozhodne o vestách.“* Vlajka Y se podle ZPJ 40.2 vyvěšuje
s vyzývacím znamením nebo před ním. Zákaz spinakrů se taky řekne před startem,
ne za jízdy.

**Dnes to jde až po startu, a to dvakrát zamčené:**

| Kde | Co platí | Kotva |
|---|---|---|
| appka, panel | karta *Trať — změna úseku, značka chybí* se ukáže až ve stavu `jede` | `app/src/components/odpocet.tsx:515` |
| appka, Trať za jízdy | před startem jen věta „Žádná rozjížďka zrovna nejede“ | `trat.tsx:184`, snímek `ted-trat-pred-startem.png` |
| server | úkon i pokyn přijme jen u rozjížďky `Probiha` | `UkonyZaJizdySprava.cs:143` |
| server, odvolání | taky jen `Probiha` | `UkonyZaJizdySprava.cs:250` |

Rozjížďka je na serveru `Probiha` až od startovního znamení. Spuštěná
procedura je pořád `Planovana` (`ZapisSprava.cs:770`, `planovany`).

## Krok 1 — karta *Pokyn lodím* v panelu i před startem

![panel](srovnani-panel.png)

Pod dlaždice **ZA JÍZDY**, nad černý pruh trestů, přibude karta *Pokyn
lodím — vlajka Y, příkaz nebo zákaz*. Má stejný tvar jako karta Trať. Ukáže
se, když je rozjížďka ohlášená, ale ještě nejede: čeká na proceduru (snímek
`navrh-ceka.png`), běží procedura, je bez času, nebo právě padl start.
Jakmile rozjížďka jede, zmizí a pokyn se vyhlašuje jako dnes přes kartu
*Trať*.

- **Proč dole:** nad ní se nic neposune. Odpočet, *Odložit*, *Zrušit*
  i tresty zůstávají přesně tam, kde je má rozhodčí v ruce.
- **Co to znamená pro rozhodčího:** vesty nebo zákaz spinakrů vyhlásí ze
  stejné obrazovky, ze které startuje. Nemusí čekat na start a nemusí nic
  hledat v nabídce.
- **Cena:** na menším telefonu je panel o kartu delší. Během procedury je
  karta pod okrajem obrazovky, takže se k ní roluje.

## Krok 2 — Trať za jízdy před startem ukáže jen pokyny

![trat](srovnani-trat.png)

Karta z kroku 1 vede na stejnou obrazovku jako dnes karta *Trať*. Ta místo
prázdné věty ukáže:

- seznam **Vyhlášeno** s pokyny pro chystanou rozjížďku a pokyny na celý
  den, u každého *Odvolat*;
- dlaždici *Pokyn lodím* (beze změny, stejné okno zadání jako za jízdy);
- větu, že *změna úseku a chybějící značka se vyhlašují až po startu
  rozjížďky N*. Prvky trati se před startem neukazují, protože ty úkony
  podle ZPJ 33 a 34 platí jen za jízdy.

Za jízdy zůstává obrazovka, jak je.

- **Proč přes obrazovku, a ne rovnou okno z panelu:** vyhlášený pokyn musí
  jít vidět a odvolat, a to umí jen tahle obrazovka. Stojí to jedno klepnutí
  navíc.
- **Co to znamená pro rozhodčího:** pokyny má na jednom místě, ať je před
  startem, nebo po něm.
- **K rozhodnutí:** nadpis *Trať za jízdy* před startem trochu lže. Jde
  změnit na *Pokyny lodím*. Výchozí je nechat ho, aby se jméno obrazovky
  neměnilo podle stavu.

## Krok 3 — server přijme pokyn i u chystané rozjížďky

Pokyn a jeho odvolání projdou i u rozjížďky `Planovana`. Ostatní úkony za
jízdy (změna úseku, chybějící značka) se dál přijmou jen u rozjížďky, která
se jede. U dojeté a zrušené rozjížďky pokyn dál neprojde.

Pokyn s rozsahem *rozjížďka* patří té chystané. Kde se po vyhlášení objeví:

| Místo | Jak | Ověřeno |
|---|---|---|
| tabule a správa | `PlatnePokynyAsync` drží pokyny pro rozjížďky, které ještě nestartovaly | z kódu (`cislo >= odstartovana`) |
| *Moje regata* posádky | bere běžící rozjížďku, jinak nejbližší plánovanou | z kódu (`ZavodnikSprava.cs:212`); test přidám |
| push | posílá se už dnes při vyhlášení, na stavu rozjížďky nezáleží | z kódu |

- **Co to znamená pro rozhodčího:** omylem vyhlášený pokyn jde vzít zpět
  ještě před startem. Dnes by visel u posádek až do startu.

## Co tenhle návrh neřeší

**Pokyn ráno na břehu, než je ohlášená první rozjížďka.** Panel tehdy ukazuje
jen *Ohlásit rozjížďku* a pokyn nemá k čemu viset: `UkonZaJizdy` patří
k rozjížďce. Je to otázka, kterou závěr konzilia nechal otevřenou (*„k čemu
pokyn visí“*). Dá se to obejít: ohlásit rozjížďku bez času, a ta už kartu
z kroku 1 má. Čisté řešení by chtělo pokyn vázaný na regatu, a to je změna
modelu, ne obrazovky.

## Jak se to ověří

Server: integrační test. Pokyn u plánované rozjížďky projde a jde odvolat,
změna úseku u plánované dál neprojde a u dojeté neprojde nic. Appka: snímky
ze simulátoru ve všech pěti stavech panelu. Ukázka stav `jede` nemá, proto se
tam doloží jen to, že karta zmizí.
