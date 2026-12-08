# Kolo 3 — uzavřít, ne otevřít

Poslední kolo. **Nepřepisuj, co už je řečené, a neotvírej nic nového.**

Kolo 2 uzavřelo hodně. Všech šest oborů se shodlo, **tohle už neřešte**:

- **A:** jediný model je regatový klíč (`KlicLodi.ZavodId`). Appka má dva
  sloty a v okně regaty má regatový klíč přednost. Po konci okna klíč
  zanikne. Vznikne naskenováním QR (telefon loď sám nemění). Na kartě
  závodníka je velké jméno lodi aktivního klíče a pod ním tlumená řádka
  se stálým klíčem. Když telefon neposílá, ukáže viditelný stav, ne prázdno.
- **B:** osobu přesouvá pořadatel jedním klepnutím. Osoba s účtem to uvidí
  v appce a může se odhlásit. Když u lodi rozhodl rozhodčí, přesouvá
  rozhodčí. Potvrzení osobou předem odpadá. Stopa se zapíše přes
  `Zaznamenej`.
- **C:** systém přestup mezi rozjížďkami nezapisuje a nesmí ho blokovat.
  Regatový klíč jde vydat kdykoli v okně regaty a nový klíč přepíše slot.
  Žádný text netvrdí, že se na dvou lodích jet nesmí.
- **D:** přihláška na regatu nese kormidelníka, počet osob na palubě
  a jménem jen ty, kdo nejsou stálá posádka. Předvyplnit se smí jen počet.
- **Trasu řídí jen klíč**, nikdy seznam posádky ani prezence.
- **Pořadatel a rozhodčí smějí vydat regatový klíč** (nové právo), jen
  k lodi v `NaZavode` té regaty a jen do konce okna. Stálý klíč vydat
  nesmějí. QR regatového klíče **nahradí** na kartě prezence dnešní
  *Kód do posádky*, nepřibude vedle něj.
- **F1–F7** beru jako rozhodnuté, nikdo nenamítl. Z F2 v designu: prázdná
  posádka se neukazuje vůbec.

Zbývají čtyři věci. U každé napiš **jednu větu rozhodnutí** a tam, kde je
volba, hlasuj.

## α. Ochrana proti dvojí poloze: odmítnout, nebo přijmout obě

Tady nastal kruhový ústup. **9-rizika** v kole 1 navrhl odmítnout telefon,
který se ozve druhý. **1-ergonomie, 3-ux a 7-psycholog** v kole 2 ukázali,
že pořadí může odmítnout správný telefon na skutečné lodi A. **9-rizika**
pak vlastní návrh obrátil.

Na stole jsou tři možnosti:

1. **Odmítnout druhý telefon a ukázat to oběma** (1-ergonomie). Námitka
   7 a 9: rozhoduje pořadí a pravá trasa se může zahodit. Podklad
   k protestu (Filip 3) je pak pryč.
2. **Odmítnout ten, který nesedí s většinou bodů, a kde to nejde poznat,
   oba** (3-ux). Námitka 9: server většinu u dvou telefonů nepozná a obě
   trasy zahodí.
3. **Přijmout obě a nikdy je nesloučit** (9-rizika, kolo 2). Každá trasa
   ponese svůj klíč. Veřejně bude loď „nedostupná“. Pořadatel uvidí
   „dva telefony, dvě místa“ se jménem klíče a špatný klíč odepne.
   Cena: dokud pořadatel nezasáhne, loď na mapě chybí.

**Hlasují:** 1, 2, 3, 7, 9. Napiš jednu větu a hlas pro číslo.
**Rovnost rozsekne moderátor.**

## β. Mez sporu dvou tras

9-rizika navrhl: spor nastane, když tři po sobě jdoucí páry bodů jsou do
15 s od sebe a dál než 150 m. Obě složky čísla sám označil jako odhad
(rychlost lodi ~5 m/s, přesnost GPS ~20 m). Není to věc hlasování a měřit
dnes není proti čemu (ostrá data s `PresnostM` nejsou).

**5-jachting:** jaká je nejvyšší rychlost kajutové lodi na Orlíku za
dobrého větru, jedno číslo v m/s nebo uzlech, s tím, z čeho ho máš.
**9-rizika:** stačí ti to k mezi, nebo ji změníš? Napiš, jak se mez ověří
z prvních ostrých dat (co se změří a proti čemu).

## γ. Filipův úvodní scénář: jediný špatný telefon

3-ux ukázal, že α na tenhle případ nezabere. Majitel půjčí loď A a posádka
A telefon nemá. Majitel sedí na B se stálým klíčem A a nenaskenoval
regatový klíč B. Za A tak posílá jediný telefon a na mapě jede A drahou
lodi B. **Tohle je přesně Filipova otázka.**

Možnosti:

1. **Zbytkové riziko, které řeší appka větou.** V den regaty se na kartě
   závodníka ukáže „Dnes posíláš za A“ (7-psycholog, kolo 1). Kdo sedí
   jinde, uvidí to dřív než mapa.
2. **Heuristika blízkosti.** Klíč A jede trvale v řádu desítek metrů od
   klíče B, takže jde o tutéž loď a A se veřejně skryje (3-ux, dojem,
   neověřeno).
3. **Obojí:** věta hned, heuristika až z ostrých dat.

**Hlasují:** 1, 3, 7, 9. Napiš jednu větu a hlas pro číslo.

## δ. Pořadí stavby

Shoda je, že jádrem je trasa za správnou loď a seznam osob je jen
prostředek (3-ux: kontrola konfliktu osob trasu neovlivní). Navrhuji tohle
pořadí:

1. Appka ukazuje důvod ze serveru místo dnešního převodu každé 409 na
   „čeká na rozpravu“ (3-ux, podmínka). Každý stav neposílání má vlastní
   větu (7-psycholog, podmínka).
2. Dvojí poloha se nesloučí (výsledek α a β).
3. Regatový klíč (A, C, nové právo pořadatele).
4. Přihláška: počet osob a hosté jménem (D), kormidelník a osoby na kartě
   prezence (F5).
5. Kontrola konfliktu osob s účtem, přesun osoby a odhlášení (B, F3).
   **3-ux navrhuje tohle odložit**, protože trasu neovlivní.

**Hlasují:** všichni. Souhlas s pořadím, nebo jedna konkrétní změna
s důvodem. U bodu 5 hlasuj **stavět s ostatními**, nebo **odložit**.

## Co napsat

Do `docs/konzilium/posadka-na-regatu/<tvoje-session>-kolo3.md`, **do 60 řádků**:

```markdown
# <obor> — kolo 3

## Rozhodnutí
Jeden řádek na každý bod, u kterého jsi jmenovaný: písmeno, rozhodnutí, hlas.

## Co nesmí spadnout pod stůl
Nejvýš dvě věty. Co z tvého oboru by se při stavbě nejsnáz zapomnělo, i když
to není sporné.

## Výhrada
Jen když s něčím nesouhlasíš a chceš, aby to bylo v závěru zapsané i s důvodem.
Jinak vynech.
```

Pravidla platí: necommituj, nesahej na cizí soubory, podkládej. Závěr píšu
po tomhle kole já a nesouhlas v něm bude zapsaný, ne zahlazený.
