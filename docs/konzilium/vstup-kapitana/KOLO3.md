# Kolo 3 — uzavřít, ne otevřít

Poslední kolo. **Nepřepisuj, co už je řečené, a neotvírej nic nového.**

## Kolo 2 uzavřelo — tohle už neřešte

- **A:** jedno místo, *Moje lodě*, žádná „Moje přihlášky". Kostra podle úkolů:
  (1) **Co teď** — jen když má kapitán něco udělat, jeden plný úkon;
  (2) **karta lodi** — štítek stavu v poháru 2027 + od kdy + kdo rozhoduje
  a jeho kontakt, důvod u vrácené/nepřijaté; loď v převzetí je karta téhož
  seznamu („předání a přihláška: čeká na rozhodčího"), oddíl *Moje žádosti*
  zůstává jen pro žádosti o cizí lodě; (3) **Kdo se mnou jezdí** — jeden
  seznam lidí i telefonů, u člověka role, appka, poloha naposled;
  (4) **výjimky** v rozbalení u člověka, červená až ve druhém klepnutí.
  S jednou lodí rovnou detail. Slova *nárok, vazba, klíč, požadavek* pryč.
- **Štítek stavu:** jeden komponent, paleta `.stitek-prijeti`, bez obrysu,
  vždy se slovem. Slova: *čeká na rozhodčího · vráceno — doplň · v poháru
  2027 · nepřijato · pozastaveno rozhodčím*. „Nic nemusíš" u čekání.
- **B:** převzetí i lodi, jejíž majitel má účet; **bez souhlasu a bez lhůty
  prodávajícího**; pojistky: kontakt dosavadního majitele u žádosti, věta
  následku, *Vrátit předání* (jen rozhodčí, zapsané), dosavadní majitel se
  o předání dozví v *Moje lodě*. **Staré vazby Majitel a Kapitán se při
  předání zruší samy a jejich klíče zneplatní**; posádka zůstane k pročištění;
  předchozí majitel se zapíše.
- **C:** jeden úkon *Předat a schválit* (plné tlačítko mimo `.stavy`, kategorie
  ve stejném formuláři), druhé klepnutí s větou následku, potvrzení **plné,
  ne červené**; *Zamítnout převzetí* s důvodem zamítne i přihlášku, kterou
  žádost založila; dokud převzetí čeká, samostatné *Schválit* se nenabízí;
  převzetí se počítá do *Co teď*.
- **D:** opravu **postavit** (`KDoplneni → Ceka`, důvod doslova na kartě,
  předvyplněný formulář, *Poslat znovu*). Do té doby *Vrátit* ze správy schovat.
- **F:** slovník 4-jazyk: *přihláška do poháru 2027 / Přihlásit loď do poháru
  2027*, *přihláška na regatu*, pořadatel *zapíše do startovní listiny*, na
  místě *prezence* (*Potvrdit prezenci*), „potvrdit" jen prezence a e-mail,
  rok místo „ročníku", text na jednom místě (pohár × série). „Chceš jet
  pohár?" smí zůstat (5-jachting: přirozené). Adresa **`/prihlaska`**,
  `/registrace` na ni přesměruje; bez otevřeného ročníku věta, ne 404.
- **G:** výzva podle stavu na čtyřech místech (hero úvodu, 1. položka
  *Závodím*, ročník pod podtitulkem, Lodě: v prázdném stavu plná, jinak obrys);
  text podle stavu (nepřihlášený / loňský / čeká–vráceno → Moje lodě /
  v poháru → další regata); zmizí s koncem ročníku; **v lednu: zveřejnit
  ročník 2027 dřív než výzvu**.
- **H:** do pošty o e-mailu mlčet, telefon „rozhodčí ti může zavolat", ve
  správě `tel:` a jedna věta nad frontou místo štítku u každé lodi; heslo:
  rozhodčí ověří člověka, reset dělá Filip; po poště *Poslat znovu / Opravit
  adresu* a schválení až s potvrzeným e-mailem (kromě zápisu u stolu), stav
  „čeká, až potvrdíš e-mail".
- **I uzavřené:** majitel a jméno lodi ve výsledcích platné pro ročník =
  **podmínka pro B**; kritéria kategorie jako věta pod výběrem (typ zůstává
  nepovinný); slučování lodí a *moje/půjčená* **později**.
- **J1–J16 přijato**, J17 ověří Miloš. Nově: nést `?zavod=` přes registraci;
  registrace ukáže už čekající loď („{loď} už čeká → Moje lodě");
  „posoudí" místo „schválí"; „obvykle do X dnů" jen se skutečným číslem.
- **Pořadí (podmínky):** stav na kartě lodi a antispam (J14) **před** výzvou
  na úvodu a v menu; historie majitele/jména **před** B.

## α. Tvar registrace — kruhový ústup

**1-ergonomie** v kole 1 navrhla dvoukrok (loď → účet); v kole 2 ho stáhla
(dvoukrok přidá všem 1 K a obrazovku) a navrhla **jeden formulář s lodí
nahoře a mezikrokem jen při shodě**. 3-ux, 7-psycholog, 8-pr a 2-design
mezitím přešli **k dvoukroku**. Nikdo nedrží, co obhajoval.

1. **Dvoukrok pro všechny** (krok 1 loď, krok 2 o tobě) — cena: +1 K a obrazovka
   každému (1-ergonomie).
2. **Jeden formulář, loď nahoře, mezikrok „je to tvoje?" jen při shodě;**
   ostatní pole čekají v httpOnly cookie, hesla se píšou až po rozhodnutí —
   cena: dva tvary stránky podle toho, co člověk napíše.

**Hlasují:** 1, 2, 3, 7, 8, 9. Jedna věta a číslo. Rovnost rozsekne moderátor.

## β. Co smí kapitán změnit v opravě (D)

Šest různých výčtů. Moderátor navrhuje syntézu: **loď bez výsledků — všechno;
loď s výsledky (převzetí, obnova) — kategorii, typ a telefon; název a plachtu
jen vzkazem rozhodčímu** (pole *Vzkaz rozhodčímu*, nepovinné, u každé opravy).
**3, 4, 5, 1, 7:** souhlas / námitka jednou větou.

## γ. Přidat do posádky — kdo volí cestu

1. **Kapitán odpoví na jednu otázku** (má účet → kód / jen telefon → odkaz)
   — 3-ux, 4-jazyk, 7-psycholog.
2. **Jeden QR, cestu volí pozvaný** — 1-ergonomie; vyžaduje, aby jedna
   pozvánka uměla obojí (změna toku, možná modelu).

**Hlasují:** 1, 2, 3, 4, 7. **3-ux:** jde varianta 2 bez změny modelu, ano/ne?

## δ. Kdo smí *Předat a schválit*

1. **Rozhodčí i pořadatel celého ročníku**, vyšší moc rozhodčího — 1, 9.
2. **S4 oba, S5 (majitel má účet) jen rozhodčí** — 3-ux.

**Hlasují:** 1, 3, 5, 9.

## ε. Během čekání: posádka ano, telefony ne?

**7-psycholog:** připojit posádku kódem nechat i během čekání (mít co dělat),
klíče a pozvánky telefonů až po schválení. **9-rizika** (J12) chtěl obojí až po
schválení. **9, 7, 3:** jednou větou — stačí výjimka pro připojení bez klíče?

## ζ. Doménové doplňky: teď, nebo později

- **Kormidelník** jako pole předvyplněné přihlášeným (0 P v obvyklém případě):
  5-jachting, 1-ergonomie **teď**; 3-ux **později** (opraví pořadatel u prezence).
- **Přejmenování a změna plachty rozhodčím** s historií: 5-jachting **teď**
  (S6 neprůchozí); 9-rizika, 1-ergonomie **později**; 3-ux „potřebuje D".

**Hlasují:** 1, 3, 5, 9. U každého teď/později a jedna věta.

## Co napsat

Do `docs/konzilium/vstup-kapitana/<tvoje-session>-kolo3.md`, do **60 řádků**:

```markdown
# <obor> — kolo 3

## Rozhodnutí
Jeden řádek na bod, u kterého jsi jmenovaný: písmeno, rozhodnutí, hlas.

## Co nesmí spadnout pod stůl
Nejvýš dvě věty. Co z tvého oboru by se při stavbě nejsnáz zapomnělo.

## Výhrada
Jen když s něčím nesouhlasíš a chceš to v závěru i s důvodem. Jinak vynech.
```

Kdo není u žádného bodu jmenovaný (2-design u α ano, 4-jazyk u β a γ ano,
8-pr u α ano), píše jen *Co nesmí spadnout pod stůl* a případnou *Výhradu*.
Necommituj, nesahej na cizí soubory.
