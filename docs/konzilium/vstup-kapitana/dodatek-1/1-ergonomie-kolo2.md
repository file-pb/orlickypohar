# Ergonomie ovládání — dodatek 1, kolo 2

Jednotky z kola 1: **K** klepnutí, **P** pole, **s** sekundy u stolu (odhad, ne
měření). Měřítko: čas jednoho kapitána u stolu × délka fronty.

## Kde ustupuju

**A — sken lístku jako hlavní cesta, můj seznam „Přišli dnes“ jen jako záloha.**
V kole 1 jsem předpokládal, že kdo právě odeslal, stojí u stolu první. Jenže
ve frontě odesílá víc lidí najednou, takže pořadí odeslání se s pořadím ve
frontě nekryje. Klepnutí na sousední řádek je navíc schválení cizí lodi
(9-rizika 2). Přepočet:
- **sken** systémovým foťákem (foťák, odkaz, řádek lodi): **2 K, ~5–7 s**, bez omylu;
- **hledání** 2–3 písmeny (GET): ~8–12 s a riziko záměny při stejném jménu.

Pořadí je tedy: **1. sken lístku, 2. hledání podle plachty nebo jména,
3. seznam čekajících**. Lístek nese jen číslo přihlášky; oprávnění dává
přihlášení pořadatele (9-rizika 1). Jestli stačí kód platný jen dnes, rozhodne
9-rizika.

**C — párování ať začíná v appce (9-rizika 5), ne odkazem s kódem z webu.**
Na kliky to vychází stejně, nebo líp:
- **A1** (start v appce): appka vyrobí tajemství, otevře auth session na
  `/prihlaska`, po odeslání se sama vrátí přihlášená → **0 K navíc**.
- **UC7** (start z QR na zdi, appka ještě není): po instalaci *Přihlásit se*
  (1 K) → web v auth session už zná přihlášení z registrace → *Přihlásit appku
  jako {jméno}* (1 K) → zpět. **2 K, nic se neopisuje.**

Podmínka: auth session sdílí přihlášení se systémovým prohlížečem (Custom Tabs
ano, iOS ne „ephemeral“); jinak +2 P (~20 s), pořád líp než 8 znaků, ale ne
u stolu. Konec registrace pak kód neukazuje: *Stáhni appku a klepni Přihlásit se*.

**Čas u stolu u nové lodi opravuju** z 15–20 s na **15–20 s + peníze**.
Startovné v hotovosti počítá 5-jachting na 15–30 s a je nejdelší položkou,
kterou žádné rozvržení nezkrátí. Pomůže jen věta *Startovné přesně, prosím* na
ceduli a ve vypsání.

## Kde držím

**B — jedno plné tlačítko, stejné slovo pro všechny: *Potvrdit prezenci*
(4-jazyk).** Pořadatel ho zmáčkne 25× za ráno, a když bude pořád na stejném
místě se stejným slovem, nemusí ho číst. Co klepnutí navíc udělá, říká řádek
nad ním, který server skládá podle stavu:
- **nová loď:** „schválíš do poháru 2027 v kategorii [Race ▾] a zapíšeš“ →
  vznikne schválení, zápis do startovní listiny a prezence;
- **schválená, nepřihlášená:** „zapíšeš do startovní listiny“ → zápis + prezence;
- **přihlášená předem:** prezence (zápis, pokud chybí).

**Startovné:** zaškrtávátko *zaplaceno* ve stejném formuláři (+1 K), ve výchozím
stavu nezaškrtnuté. Předvyplněné *zaplaceno* by ušetřilo klepnutí, ale zapsalo
by peníze, které nikdo nevzal. *Přítomna, zaplaceno* (5-jachting) je přesnější,
jenže spojuje dvě věci do jednoho slova a výjimka „platí později“ by pak
potřebovala druhé tlačítko.

Celkem: **sken (2 K) + kategorie jen u nové (0–1 K) + zaplaceno (1 K) + Potvrdit
(1 K) = 4–5 K pořadatele.** Nová loď ~15–20 s + peníze, známá ~6–8 s + peníze.

**D — hlas: pozvánka nahoře na *Sledování* a na *Mám kód*, ne dlaždice nad podlahou.**
Spočítáno pro dva lidi:

| | dlaždice *Jezdím pohár* | pozvánka na *Sledování* |
|---|---|---|
| fanoušek, každé spuštění appky | rozcestník → *Sledování*: **+1 K pokaždé** | **0 K** (jako dnes) |
| nováček, který chce závodit | 1 K | 1 K |

Kapitánovi dávají obě totéž; dlaždice zdraží každé spuštění tomu, kdo appku
používá nejčastěji. Pozvánka je plné tlačítko za stejné podmínky jako na webu
(otevřený ročník). Vyhraje-li dlaždice, pak s podmínkou, že fanouškovi, který
dvakrát klepne na *Sledování*, se rozcestník příště přeskočí.

## Kde jsme se shodli
Shoda 1–9 platí. Ke shodě 1: lístek **„Ukaž u stolu“** beru jako konec
samoobsluhy i jako kartu známé lodi v den regaty (2-design, 4-jazyk,
7-psycholog). Ke shodě 9: denní značka na QR, která zvedne limit (9-rizika 3),
nic nestojí a zabrání tomu, aby se fronta vrátila k ručnímu zápisu.

## Nové z cizích posudků
- **5-jachting:** fronta stojí na **penězích a výjimkách**, ne na známých lodích
  (80–90 % fronty). Nejvíc proto ušetří, když se známé lodě dostanou do stavu
  „přihlášená předem“ už ve frontě (QR na stole → A3, 3 K). U stolu z nich
  zbude jen sken a *Potvrdit prezenci*.
- **5-jachting:** ověřit polohu na **rozpravě** (rozhodčí přečte lodě bez polohy)
  stojí stůl 0 s. Souhlasím, aby to bylo obojí: pípnutí kapitánovi i kontrola
  na rozpravě. (Hlasují jiní.)
- **5-jachting / 7-psycholog:** zálohu (bez telefonu, bez dat, host) dát
  **k druhému kraji stolu nebo druhému člověku**. Tam se dá psát, protože to
  nezdrží řadu.
- **4-jazyk 3:** souhlas se čte ~40 s: ve frontě zadarmo, u stolu 7 min na deset lidí.
- **7-psycholog 5:** po *Potvrdit prezenci* kapitán uvidí „LUNA — prezence
  potvrzena“ na svém telefonu; pořadatele to nestojí nic a otázka „jsem zapsaný?“ odpadne.
- **2-design 3:** QR na ceduli ≥ 15 cm, tichá zóna 4 moduly; nenačtený kód vrací lidi ke stolu.

## Podmínka
1. **Než se postaví pořadatelova obrazovka, změřit stůl stopkami** na
   zkušební regatě nebo v klubovně s pěti lidmi (dva noví, tři známí).
   Cíl: nová loď ≤ 20 s + peníze, známá ≤ 8 s + peníze, pořadatel nic nepíše.
   Co cíl překročí, se vrací do fronty.
2. **Bez dat se samoobsluha zastaví** (5-jachting, 9-rizika). Wi-Fi nebo signál
   v klubovně ať Filip ověří, než se pustí cedule. Do té doby musí být záloha
   u druhého kraje stolu připravená jako běžná cesta, ne jako výjimka.
