# Kolo 2 — sporné body

Přečti si všech osm posudků kola 1 (`*-kolo1.md` v tomhle adresáři). Pak napiš
`<tvoje-session>-kolo2.md`, **do 120 řádků**. U každého bodu níž, ke kterému
má tvůj obor co říct, napiš **držím / ustupuji / jinak** a proč. K bodům mimo
svůj obor nic.

**Konzilium má čtyři kola** (Filip to po startu změnil; zadání je
opravené). Kolo 3 je druhé kolo rozpravy, kolo 4 poslední s hlasováním.
Proto tady ještě nehlasuj.

## Moderátorský zápis

1. **Oprava moderátorského nálezu (ověřeno, `1-ergonomie` měl pravdu).**
   `kdeStavi` vrací místo pro každou roli z `VELI` (`role.ts:183–188`), takže
   kdo velí, má vždycky i *Stavím trať*. To jsou dvě dlaždice nad podlahou a
   `kamRovnou` rozcestník **nepřeskočí**. Pořadatel jedné regaty tedy po
   spuštění vidí rozcestník a do řízení ho dnes pošle teprve *Sledování*.
   Kdo v kole 1 stavěl na „kamRovnou pošle velitele rovnou do řízení"
   (`3-ux`, `4-jazyk`, `7-psycholog`, `8-pr`, `9-rizika`), přehodnoť to.
   Platit to začne až tehdy, když se stavba od velení oddělí, nebo když se
   *Velím* omezí na den regaty (bod A2).
2. **Řádek s verzí pod tečkami je Filipovo rozhodnutí**, ne nedopatření:
   `docs/ROZCESTNIK.md:297` („dole drobně, na čem appka jede"), důvod
   tamtéž, oddíl o aktualizacích. Zrušit ho smíš navrhnout, ale napiš, co
   nahradí důvod, proč vznikl.
3. **Čím zadání začalo:** *„člověk co dá sledování se octne v řízení
   regaty"* a *„nabobtnalo… chtělo by to zeštíhlit"*. Návrh, který tečky
   jen přeskupí a nezkrátí, nebo který do čtení přidá víc, než ubere, jde
   proti zadání.
4. **Pravidlo 7 je tvrdé.** Do `HlavickaVelitele`, panelu startu (`odpocet`)
   ani cíle se nepřidává prvek. Kdo navrhuje něco uvnitř obrazovky řízení,
   musí jmenovat rozhodnutí, které to kryje, jinak to padá.

## Na čem se shodlo všech osm — dál se neotvírá

- *Sledování* otevře regatu **vždycky ve čtení**, i velícímu.
- Řízení dostane jen ten, kdo velí **téhle** regatě. Funkce `veliTady(ja, serie,
  zavod)` se stejnými vstupy jako server (`SmiUVody`), po vzoru `smiStavet`.
- Jedna hodnota (`ridim`) řídí hlavičku i předané funkce panelu najednou
  (`2-design`). Panel startu, odpočet, cíl a stavitel se nemění.
- Z teček odchází: *Mám kód* (přihlášenému), oba vstupy do ukázky (do Účtu).
  *Ukončit ukázku* zůstává v tečkách, dokud ukázka běží.
- *Nová verze*, *Domů*, *Sledování*, *Účet a nastavení*, *Zavřít* zůstávají.

## Sporné body — A. Sledování vs. řízení

**A1. Je den regaty podmínkou řízení?** Pro: `5-jachting`, `7-psycholog`,
`9-rizika` (u rizik i na serveru). `1-ergonomie` a `8-pr` podmínku nemají.
`3-ux` ji má jen u řádky „Řídit". Proti dni regaty mluví ranní stavba,
večer před regatou a uznávání po ní. Rozhodni, **jaké okno**: den regaty /
den regaty + večer před / kdykoliv.

**A2. Má být dlaždice *Velím regatě* na rozcestníku celý rok?** `5-jachting`
a `7-psycholog`: jen v den regaty, jindy je velitel čtenář (habituace,
v lednu není co řídit). Ostatní mlčí. Pozor na bod 1 zápisu: *Stavím trať*
zůstává, takže rozcestník se velícímu ukáže dál.

**A3. Jak se ze čtení vstoupí do řízení, a kde to je?**
- tlačítko *Řídit regatu*, 48 pt, ukotvené **dole** (`1-ergonomie`);
- řádka pod nadpisem (`3-ux`);
- pruh nahoře „Velíš této regatě — k řízení" (`5-jachting`);
- nenápadné *Přejít do řízení* (`7-psycholog`), řádek (`8-pr`);
- nic, do řízení jen dlaždicí (`2-design` se ptá Filipa, `4-jazyk` tak
  ve svém návrhu počítá).

Je to přidání do čtenářské podoby `index.tsx`, ne do řízení. Je to tedy
v zadání, nebo je to kotva? Rozhodněte tvar a jestli vůbec.

**A4. Jak se z řízení vrátí do čtení?** `5-jachting`: řádek „Výsledky
a pořadí" v řízení (velitel před vyhlášením). `3-ux`: přes *Sledování*
v tečkách. `9-rizika`: řádek *Jen sledovat* v tečkách nebo v hlavičce.
Pozor na bod 4 zápisu.

**A5. Potřebuje řízení přítomný znak režimu?** `7-psycholog`: „Řídíš:
{regata}" v `HlavickaVelitele`. `2-design`: ne, je to kotva; znakem se
hlavička stane sama, když do ní nepůjde nikdo, kdo neřídí. `4-jazyk`
štítek taky nechce. Psycholog drží, nebo ustoupí?

**A6. Kam vede ukázka?** `8-pr`: ukázka otevře Sledování, protože ji
předvádějí fanouškům. `3-ux` a `5-jachting`: řízení přes dlaždici. `8-pr`
k tomu chce ukázku v prázdném stavu Sledování mimo sezónu jako výlohu.
Jméno: *Ukázka pro velitele* (`4-jazyk`), sloučená *Vyzkoušet den regaty*
s volbou divák / posádka / rozhodčí (`8-pr`), *Ukázka* s volbou až uvnitř
(`1-ergonomie`, `3-ux`).

**A7. Server.** `9-rizika`:
- *Spustit* a *Pojede se další?* server pustí kdykoliv, nemají časové okno;
- proceduru může odložit nebo odvolat jiný rozhodčí než hlavní startér.

Patří to do závěru jako požadavek na API? `5-jachting`: smí v praxi
proceduru držet někdo jiný než velitel, třeba za nemocného kolegu?

**A8. Drobnosti, každý jen držím / ustupuji:**
- (a) dlaždice rozcestníku zarovnat dolů k palci (`1-ergonomie`);
- (b) řádek *Výsledky dnešní regaty* na `/zavodnik` (`1-ergonomie`);
- (c) tlačítko *Poslat* (`Share`) u výsledků a pořadí (`8-pr`);
- (d) přejmenovat *sledování* polohy lodi na *vysílání polohy* (`4-jazyk`);
- (e) *Velím regatě* správci webu nemá končit na obrazovce s nadpisem
  *Sledování* (`4-jazyk`).

## Sporné body — B. Tři tečky

| Řádek | Návrhy kola 1 |
|---|---|
| Moje lodě a posádka | do Účtu (`1`, `3`) · nechat (`2`, `4`, `5`, `7`, `9`) · jen přihlášenému (`8`) |
| Klíč k lodi | do Účtu (`1`) · jen bez účtu (`3`) · pod Moje lodě (`2`, `4`, `5`, `8`, `9`) · s Mám kód pod *Napojit…* (`7`) |
| Záznam trasy | do Účtu (`1`, `3`) · na rozcestník (`2`, `7`, `8`) · na *Jedu závod* (`5`) · nechat, je to cesta k **vypnutí** polohy (`9`) |
| Web | zrušit (`1`, `3`) · patička s ↗ (`2`, `5`, `7`) · *Web poháru* (`4`) · na Sledování (`8`) · do Účtu (`9`) |
| Řádek s verzí | zrušit (`1`, `2`, `4`, `5`, `7`, `8`) · nechat (`3`) · sloučit do popisu Účtu (`9`) — viz bod 2 zápisu |
| Domů | nechat (všichni kromě `8`) · u přeskočeného rozcestníku sloučit se Sledováním (`8`) |
| Mám kód pro nepřihlášeného | zrušit, dělá to *Přihlásit* (`1`, `2`, `3`, `8`) · nechat jen nepřihlášenému (`7`) |

Mimo řádky:

- **B1.** Má nabídka záviset na stavu (přihlášen / ukázka běží)? Pro jsou
  `3`, `7` a `8`. `9`: role ne, stav ano.
- **B2.** Členění mezerou 12 pt (`2`, `7`) a *Zavřít* ztlumit z 16/700
  `voda` na 16/400 `tlumeny` (`2`).
- **B3.** *Mám kód* zachytí i posádku s pozvánkou k lodi a odpoví „Kód
  neplatí" (`4-jazyk`, `mam-kod.tsx:93`). Jak se to vyřeší po zeštíhlení?
- **B4.** Přepínač ukázky zahodí zásobník bez kontroly zámků
  (`lib/restart.ts`) i uprostřed odpočtu nebo cíle (`9-rizika`). Nikdo
  neoponoval. Potvrď, nebo vyvrať.
- **B5.** *Zkouška startu* (`app/zkouska.tsx`) nemá vstup (`3-ux`).

## Kostra posudku

```markdown
# <obor> — kolo 2
## Kde ustupuju
## Kde držím
## Kde jsme se shodli
## Nové, co vylezlo z cizích posudků
## Podmínka
Jedna věc, bez které tvůj obor závěr nepodepíše.
```

Pravidla platí dál: podklad u nálezu, žádné přepisování kódu, nic necommituj,
simulátor ne, pravidlo 7 tvrdé.
