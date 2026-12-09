# Kolo 2 — sporné body (Průvodce dnem)

Přečti si **všechny posudky kola 1** v tomhle adresáři
(`[1-9]-*-kolo1.md`) a pak se vyjádři k bodům níž: **drž, nebo ustup**,
vždy s důvodem. Posudek patří do `<tvoje-session>-kolo2.md`, do 120 řádků.
Kolo 3 je poslední. Nové věci otvírej jen tehdy, když je vytáhl cizí
posudek a ty ho máš čím podložit.

## Moderátorský zápis

- **Měřítko je pořád Filipova věta**: *„ať je to co nejkratší, ať má co
  nejméně práce, ať je to co nejvíc jasné."* Návrh, který rozhodčímu přidá
  zastávku, obrazovku nebo rozhodování, musí říct, co za to dostane.
- **Maketa průvodce zatím není.** Maketa Lodí na vodě (`docs/makety/lode-na-vode.html`)
  měla vlastní osu *Nastaveno → Den běží → Uzavření*. Tu Filip právě
  přehodnotil, takže nebrat jako výchozí.
- **1-ergonomie počty nezměřila** (web neběžel). Čísla 9 obrazovek / ~36
  klepnutí dnes a 4–5 / ~25 po změně jsou spočítaná z kódu. Kdo s nimi
  nesouhlasí, počítá taky z kódu a ukáže cestu krok za krokem. Hlasovat
  o nich se nebude.

## Shoda, kterou kolo 2 neotvírá

1. **Průvodce bydlí v okně regaty** (`sprava/[serie]/zavod/[zavod]`, dnes
   jen přesměrovává). Shoda 7 : 0. Karty (Přihlášky, Trať, Rozjížďky,
   Lodě na vodě) zůstávají a průvodce do nich vede.
2. **Jeden průvodce pro všechny role.** Kdo je na tahu, se zvýrazní, ostatní
   vidí „čeká se na …".
3. **Ve fázi Na vodě nemá web tlačítko tahu.** Tah patří appce, web ukazuje,
   kdo velí a co jede. Lodě na vodě jsou tam oddílem nebo odkazem.
4. **Kontroly před rozpravou z velké části jen upozorňují.** Pravidla tam
   skoro nic nevyžadují (5-jachting). Co by bránilo, musí bránit i server
   (3-ux, 9-rizika). Jinak vznikne druhé Z3.
5. **Tři stavy všude: hotovo / čeká / neznámo.** Chybějící údaj nikdy
   nedává ✓ (7-psycholog: `brana.tsx:42-44`, `uznani.tsx:73,85`).
6. **Start z počítače (Z1)**: 5-jachting a 9-rizika doporučují Z1 držet,
   7-psycholog i 3-ux vidí riziko dvou míst velení. Rozhodne Filip. Kdo
   s doporučením *nesouhlasí*, napíše proč. Ostatní k tomu nic nepíšou.

## Sporné body

### S1 — Kolik zastávek a jak se jmenují

| Kdo | Zastávky |
|---|---|
| 1-ergonomie | Příprava · Rozprava · Na vodě · Výsledky · Uzavření |
| 2-design | Příprava · Rozprava · Na vodě · Výsledky · Uzavření |
| 3-ux | Příprava · Na vodě · **Do přístavu** (předěl) · U počítače · Uzavření |
| 4-jazyk | Příprava · Rozprava · Na vodě · Výsledky · **Hotovo** |
| 5-jachting | Příprava · Rozprava · Na vodě · **Návrat a lhůta** · **Uznáno** |
| 7-psycholog | Příprava · Rozprava · Na vodě · U počítače · Uzavření |
| 9-rizika | Příprava · Rozprava proběhla · Na vodě · Výsledky · Uzavřeno |

Tři otázky:

- **(a) Je Rozprava vlastní zastávka?** 3-ux ji nemá, protože v datech je
  to jen otevření okna. Ostatní ano, s tlačítkem *Otevřít den*.
- **(b) Je návrat do přístavu vlastní zastávka?** 3-ux a 5-jachting ano:
  15 min na vrácení, lhůta, lodě ještě na vodě. Ostatní to mají jako
  začátek Výsledků.
- **(c) Co je poslední zastávka:** *Uzavření*, *Hotovo*, nebo *Uznáno*?

4-jazyk upozorňuje, že *uzavřít den* znamená v kódu zavření záznamu poloh,
které přichází **před** výsledky, kdežto Filip ho myslí jako poslední krok.
Napiš, **jak to rozplést, ať mají jedno slovo i úkon jeden význam**. Otázka
pro Filipa to zůstane, ale přijdeme s návrhem.

### S2 — Kde stojí nevratná tlačítka

- **1-ergonomie, 2-design, 3-ux, 4-jazyk**: *Otevřít den*, *Uzavřít den*
  a *Uznat* jsou přímo v průvodci, s druhým klepnutím. Na kartách zůstávají
  jen jako stav.
- **9-rizika**: nevratné úkony zůstávají **na svých obrazovkách**
  s druhým klepnutím a průvodce na ně jen ukazuje. Jedno okno s několika
  nevratnými tlačítky znamená, že ruka trefí zvykem špatné.

Proti tomu stojí Filipovo „co nejméně práce". Drž, nebo ustup. Pokud
existuje třetí cesta (např. v průvodci vždy jen **jedno** nevratné
tlačítko, a to to, které je na řadě), napiš ji.

### S3 — Otevření dne: brání něco? A jde vzít zpět?

9-rizika: rozprava zamkne startovní listinu **navždy**, protože
`PoRozpraveAsync` počítá s jakýmkoli oknem, které u regaty kdy bylo,
a okno smazat nejde (`PrihlaskySprava.cs:716-721`). Server přitom
nekontroluje stav ani datum regaty (`OknaSprava.cs:82-116`). Návrh 9:
**bránit jen omylu** (jiný den, nevypsaná regata) a všechno ostatní jen
upozornit.

- Co přesně **brání**? Jmenuj kontroly. Podklad dodá 5-jachting.
- Má jít **otevřený den vzít zpět** do 15 min, když nepadl start ani nepřišla
  trasa, stejně jako konec dne? Pro Filipa to bude otázka, chceme k ní
  doporučení.

### S4 — Odkud se bere fáze

- **9-rizika**: fáze ze snímku dat, vyhrává nejsilnější důkaz (Uzavřeno >
  Výsledky > Na vodě > Rozprava > Příprava). Pod fází řádek „podle čeho".
  Start bez otevřeného okna je výstraha. Tlačítka visí na příznacích z API.
- **3-ux**: den nemá jednu pravdu, ta musí přijít z jednoho místa.
- Ostatní: odvodit z existujících dat ve webu, bez nového stavu.

Otázka: **odvodí fázi web, nebo ji vrátí API** jedním polem (s kontrolami
ve tvaru `podminky` jako u uznání)? Vyjádři se z oboru. 9 a 3 rozhodují
o pravdivosti, 1 a 2 o tom, jestli se to dá nakreslit hned.

### S5 — Uznání a protesty

5-jachting: brána hlídá lhůtu, ne protesty. Návrh: do druhého klepnutí
*Uznat* dát prohlášení rozhodčího „neprojednané nic neleží". Kroku navíc
to nepřidá. 9-rizika upozorňuje, že uznání smí ve stejném kroku zkrátit
lhůtu. Jedno prohlášení, nebo zvlášť a vratné? Vyjádří se hlavně 5, 7, 9
a 4 (věta).

### S6 — Vícedenní regata

- **3-ux**: osa regaty po dnech, pod ní osa dne.
- **5-jachting**: zastávky 2–4 se opakují po dnech („den 2 ze 2") a Uznáno je
  jednou na konci. Lhůta za každý den zvlášť.

Kterou osu vidí rozhodčí jako hlavní? Unese to jedna osa?

### S7 — Jméno

4-jazyk: **„Den regaty"**, v pruhu úkonů na prvním místě jako *Den*.
„Průvodce" je jméno funkce. Ostatní jméno nenavrhli. Souhlas, nebo jiné?

## Kostra posudku

```markdown
# <obor> — kolo 2

## Kde ustupuju
## Kde držím
## Kde jsme se shodli
## Nové, co vylezlo z cizích posudků
## Podmínka
Jedna věc, bez které za návrhem nestojíš.
```
