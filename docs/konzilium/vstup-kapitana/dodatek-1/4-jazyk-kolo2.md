# názvosloví a čeština — dodatek 1, kolo 2

## Kde ustupuju
- **Jméno dlaždice:** *Jezdím pohár* místo mého *Chci jet pohár* (8-pr, 2-design,
  7-psycholog, 5-jachting). Je to přítomný čas první osoby jako *Velím regatě*,
  *Stavím trať* (`rozcestnik.ts:72,95`) — sedí do vzoru líp než mé „chci". Kontext
  pod ním: „přihlásit loď do poháru 2027". Kde dlaždice nebude (spor D), platí
  totéž znění pro pozvánku nahoře na *Sledování*.
- **B — startovné patří do téhož úkonu** (5-jachting 2: peníze jsou u stolu nejdelší
  položka, prezence a startovné jsou dnes dva úkony). Moje holé *Potvrdit
  prezenci* by zaplacení nechalo na druhé klepnutí. Doplňuji, viz Kde držím.

## Kde držím
**B — jedno sloveso pro všechny lodě u stolu: prezence.**

| Loď | Plné tlačítko | Řádek nad ním (co klepnutí navíc udělá) |
|---|---|---|
| nová, ze samoobsluhy | **Potvrdit prezenci · zaplaceno** | „Nová loď — schválíš ji do poháru 2027 v kategorii [Race ▾] a zapíšeš na {regata}." |
| schválená, dnes nepřihlášená | totéž | „Zapíšeš ji na {regata}." |
| přihlášená předem | totéž | nic |
| výjimka (v rozbalení) | *Potvrdit prezenci, startovné později* | — |

Proč ne ostatní návrhy:
- *Zapsat* (5-jachting, pro novou loď): „zapsaná" je ve slovníku **stav na regatě
  bez prezence** (`web/lib/prihlasky.ts:34–37`, závěr bod 6). Tlačítko *Zapsat*, po
  kterém je loď navíc přítomná a zaplacená, by lhalo o vlastním výsledku a pořadatel
  by dvě různé věci klepal stejným slovem.
- *Zapsat a schválit* (8-pr, 3-ux, 9-rizika) a *Schválit, zapsat a potvrdit
  prezenci* (1-ergonomie): víc sloves = delší čtení na úkon, který se opakuje
  každou minutu. A u známé lodi by tlačítko změnilo jméno — pořadatel by u každé
  lodi četl, které má zrovna před sebou.
- *Přítomna, zaplaceno* (5-jachting): popis stavu, ne úkon. Tlačítka ve slovníku
  jsou slovesa (*Schválit*, *Zapsat do startovní listiny*). Věcně ho beru celé.

Jedním klepnutím vznikne podle lodi: **schválení do poháru** (nová, v kategorii
z řádku) + **zápis na regatu** (není-li) + **prezence** + **startovné zaplaceno**.
Kapitánův telefon pak: „**{loď} — prezence potvrzena.** Jsi ve startovní listině
{regata}." Rozhodnutí o tom, kdo smí schválit novou loď bez rozhodčího, je spor F,
ne jméno tlačítka — jméno platí v obou variantách.

**G — iPhone: výjimka nepatří na ceduli, patří na konec přihlášky.**
- **Není-li appka pro iPhone** (dnes, `web/app/appka/page.tsx:147`):
  - *Cedule:* o telefonech ani slovo. Výjimku by četli všichni a nesplnitelný
    pokyn „stáhni appku" na ní nesmí být (pokyn ke stažení cedule nemá vůbec — appka
    je mimo stůl, shoda 1).
  - *Konec přihlášky na iPhonu* (pozná se z hlavičky prohlížeče, bez JS): místo
    *Stáhnout appku* věta „**Appka pro iPhone zatím není. Závodíš normálně**, jen
    tvoje loď nebude na mapě." Má-li posádka Android, pod tím: „Polohu může posílat
    telefon někoho z posádky — pozvi ho v Moje lodě." Druhou větu jen je-li
    pravdivá (mobilní klíč lodi pro telefon bez účtu dnes existuje, potvrdí 3-ux).
  - *Obrazovka „Ukaž u stolu":* beze změny, je na webu a funguje na každém telefonu.
- **Je-li appka pro iPhone:** všude jen *Stáhnout appku*, odkaz podle telefonu
  (App Store / Google Play). Slova „Android" a „iPhone" se v textech neobjeví.
- Slovo je **iPhone**, ne „iOS" ani „Apple" — tak to člověk říká.

## Kde jsme se shodli
- **Cedule** (shoda 8): beru tři řádky 8-pr, sloučené tak, aby každý řádek měl jiný
  pokyn (8-pr má dvakrát „řekni jméno lodi"):
  1. „**Poprvé?** Naskenuj, ve frontě vyplň loď a sebe. U stolu jen ukážeš telefon."
  2. „**V poháru už jezdíš?** Řekni u stolu jméno lodi." (Vyhraje-li ve sporu A
     obrazovka „Ukaž u stolu", pak: „Otevři Moje lodě a ukaž telefon.")
  3. Menším: „Jen dnes, do poháru nechceš? Řekni to u stolu." · Wi-Fi.
  Na ceduli ani obrazovce slovo „lístek" — je to pracovní jméno designu, člověk čte
  jen pokyn *Ukaž u stolu*. Na kartě lodi tlačítko *Ukázat u stolu*.
- **Shoda 4–7** beze slov navíc; u A3 texty jako na webu: *Přihlásit {loď} na
  {regata}*, po odeslání „Pořadatel tě zapíše do startovní listiny", karta „čeká
  na zapsání".

## Nové z cizích posudků
- **Pět jmen pro spojení appky s účtem trvá i v návrzích:** 9-rizika „*Spárovat*
  tenhle telefon", „*Spárované* telefony", „*Odpojit*" (9-rizika, UC7 a bod 7);
  1-ergonomie a 3-ux adresy `napojit` / `napojeni`; 7-psycholog souhlasí s mým
  *Přihlásit appku*. Adresa je vnitřní věc, na obrazovce: *Přihlásit appku*,
  „**Přihlášené telefony**", *Odhlásit*. Do tabulky slovníku, ať to při stavbě
  nevyhraje první vývojář.
- **„Jen dnes, do poháru nechceš"** — host se v textech jmenuje různě (host, na
  zkoušku, jen dnes). Na obrazovce jen „**jen dnes**"; „host" je slovo správy.
- 7-psycholog „Účet ti dodělám po…" (zápis bez telefonu): pořadatel účet za
  kapitána nezakládá (shoda 3). Věta musí slibovat jen to, co se stane: „Loď je
  zapsaná. Účet si založíš sám — odkaz ti dám na papírku / pošlu na telefon."

## Podmínka
1. **Jméno úkonu u stolu se nesmí lišit podle stavu lodi** — jinak pořadatel čte
   tlačítko u každé lodi znovu, a to je přesně ta vteřina, která se násobí frontou.
2. **Text konce přihlášky na iPhonu napsat až s Filipovým rozhodnutím** o Apple
   Developer Programu; do té doby platí varianta „není" a nikde „stáhni appku" bez
   ohledu na telefon.
