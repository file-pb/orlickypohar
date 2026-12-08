# Kolo 3 — dořešit spory

Třetí kolo ze čtyř. **Ještě se nehlasuje**, to přijde v kole 4, posledním.
Tady dotáhni spory do podoby, o které se dá hlasovat: buď se shodněte, nebo
napište přesně dvě (nanejvýš tři) varianty s cenou. Nic nového neotvírej.
Jediné výjimky jsou rozpor v číslech a nová věc z kola 2 vyjmenovaná níž.

Přečti si **cizí posudky kola 2** (`*-kolo2.md`).

## Co kolo 2 uzavřelo — tohle už neřešte

- **A:** stálá posádka nedostane jeden QR pro roli i klíč. Na telefonu, kde
  má člověk účet a roli, bude tlačítko „Posílat polohu za loď X z tohohle
  telefonu“ (`pozviKlicem` + `uplatni`, obojí v appce už je, server se
  nemění, 3–6 h). Pod kódem do posádky na webu bude tlačítko pro telefon,
  ne QR na vlastním displeji. Žádný výsledek netvrdí „hotovo“, pokud telefon
  polohu neposílá. **[Filip]** potvrdí, že klíč bez QR je v pořádku. Když
  řekne ne, zůstane QR na druhé obrazovce.
- **F:** při přepsání stálého klíče **jiné lodi** se zobrazí dialog předem,
  jedno klepnutí (znění 7-psycholog). Klíč na regatu, tatáž loď a první klíč
  se bez dialogu obejdou. **Staví se hned**, nečeká na klíč na regatu.
- **G:** žádná nová obrazovka. Tři skupiny v dnešní sekci lodi. Jméno osoby
  na regatu má stejnou barvu i váhu jako stálá posádka a štítek je bez
  barvy. Stav „neposílá polohu“ se přesune ze štítku do detailu. Vazba
  telefon → osoba přes `DrzitelUcetId` vznikne jen z tlačítka v bodě A,
  nikdy podle jména.
- **H:** položka v menu zůstává a znamená jen stálou posádku. Komentář
  v `menu.tsx` padá. Stránka `/pripojeni` se dělí podle času. **Dnes:** „Jedeš
  jen na jednu regatu? Kód nezadávej, řekni si kapitánovi té lodi o QR pro
  telefon.“ **Po klíči na regatu:** „Naskenuj QR … Účet nepotřebuješ.“
- **D:** *host* zůstává lodi mimo pohár. O osobě se v rozhraní nepíše
  nikde, ani u pořadatele (4 drží, 5 ustoupil, nikdo nerozporuje). Člověk
  o sobě čte „Dnes jedeš na lodi B“. Žádné „jen“, „navíc“ ani „dnes navíc“.
  **[Filip]** to potvrdí, jinak se hostující loď přejmenuje.
- **E:** holé „kód“ se nepíše. Jedno sloveso: *posílat polohu za loď X*,
  *vypnout / zapnout posílání polohy*, nevratně *odebrat telefon*.
  *Odepnout / připnout* zmizí. Pozvánka zmizí z obrazovek, nadpis je
  „Telefon na loď“ a tlačítko „Ukázat QR pro telefon“. *Mám kód* se
  přejmenuje na „Účet“. Jméno lodi stojí vždy za slovem „loď“.
- **Pruh pod každým QR** má tři řádky: loď s číslem plachty, co sken
  udělá, platnost. Je bez barvy, ~30 znaků na řádek a u QR na regatu
  obsahuje datum konce. Musí být hotový nejpozději s prvním QR na regatu.
- **Věta po skenu klíče na regatu** jmenuje obě lodě a konec: „Dnes jedeš
  na lodi B. Po regatě zase posíláš za loď A.“
- **Žádný hledáček v appce nemlčí.** Každý QR dostane větu.
- Opravy z KOLO2 přijaly všechny obory.

## Moderátorský zápis k bodu C

Komentář u *Kódu do posádky* na kartě prezence říká: *„kapitán ho opíše
nebo načte QR a loď má v appce (Filip, 4. 10. 2026)“* (`karta.tsx`
ř. 664–665). Tlačítko tedy vzniklo **pro kapitána u stolu**, ne pro hosta.
Kdo ho zadá, dostane roli `Posadka` u vlastní lodi. Návrh „pryč hned“
(1, 5, 6) tuhle Filipovu cestu ruší. Do rozhodnutí ji vezměte v úvahu.
Otázka na Filipa trvá (6-byznys, podmínka 2).

## Spory

### α. Kód do posádky naskenovaný v appce: uplatnit, nebo přesměrovat?

Shoda je, že čtečka je jedna a appka bez účtu otevře `/pripojeni#kod=…`
s předvyplněným kódem. Sporné je, co udělá **appka napojená na účet**:

1. **Uplatní** voláním `/ja/pripojeni` a hned nabídne tlačítko z bodu A.
   Za tím stojí 1, 3 a 7. Přesměrování znamená znovu se přihlásit na webu
   a vrátit se do appky kvůli telefonu.
2. **Přesměruje** i s účtem. Za tím stojí 8 a 6 („kód do posádky v appce
   nestavět“). Kód do posádky použije 40–70 lidí jednou za život lodi
   a s předvyplněnou kotvou je přechod jeden krok.

**Kdo odpovídá:** 1, 3, 6, 7, 8. **6-byznys** ať řekne cenu varianty 1 nad
variantou 2 v hodinách. **1/3** ať spočítají kroky obou variant pro člověka
s účtem v appce, který na webu přihlášený není. Číslo, ne dojem.

### β. Kód do posádky na kartě prezence: pryč hned, nebo až s QR na regatu?

- **Hned, v kroku 0** (5, 6, ergonomie souhlasí): dnes hostovi dává trvalou
  roli a hostovi bez účtu nedá nic.
- **Ve stejném vydání jako QR na regatu** (3, 2): obě tlačítka naráz nikdy
  a místo na kartě se nemá měnit dvakrát.

Platí moderátorský zápis výš: tlačítko slouží i kapitánovi u stolu. Napište
variantu, která platí **podle Filipovy odpovědi**: kapitán přes ně loď
v appce dostává / nedostává. Nabízí se i třetí cesta (6-byznys): nechat ho
do kroku 3b s textem „jen pro stálou posádku“. Kdo odpovídá: 2, 3, 5, 6.

### γ. QR na regatu na kartě prezence: v rozbalovači, nebo mimo něj?

**2-design změřil**, že druhé tlačítko vedle *Na místě* ubere jménu ~50 px
(212 → 162 px) a řádek přeroste 56 px (`globals.css` ř. 7847–7863).
Navrhuje rozbalovač, nebo výměnu obsahu slotu `.rp-hl` po odbavené prezenci.
**1-ergonomie** v kole 1 chtěla místo mimo rozbalovač a v kole 2 se k tomu
nevyjádřila. **1:** přijímáš měření, a který ze dvou návrhů 2-designu bereš?
Pokud žádný, spočítej vlastní variantu proti tomu samému CSS.

### δ. Návěští skupiny „na regatu“

Na stole jsou tři návrhy: „Posádka na regatu {regata}“ (5), „Na regatu
{název}“ (4, 7) a „Na regatu {název} · do ne 13. 12.“ (7). Strop jsou
**~30 znaků** (2-design). Pád názvu regaty se strojově neudělá: „na regatu
Radavská regata“ (pravidlo 4 o jménu za slovem). **4 a 2:** dejte jeden
řetězec, který vyjde pro nejdelší název v datech, a napište ho celý
i s počtem znaků. **5, 7:** stačí věta, zda ho berete.

### ε. Jde jeden QR na regatu naskenovat víc telefony? (otevřené od 8-pr)

3-ux tvrdí, že ne: QR pro víc lidí by z fotky ve skupině dovolil komukoli
posílat polohu za B a trasu řídí klíč. 8-pr i 5-jachting ale počítají
s tím, že se QR na regatu posílá fotkou do skupiny. **3, 5, 8:** shodněte se.
Pokud je QR jednorázový, napište, co dělá kapitán B se dvěma hosty a co
s fotkou ve skupině. Pokud ne, napište, co brání zneužití.

### ζ. Nové z kola 2, které potřebuje odpověď

- **7-psycholog:** tiché „Ukončit dnešek na lodi B“ jen na obrazovce
  telefonu, pro hosta, který odjede v půlce. **3, 5, 6:** bere se to, nebo
  stačí auto-zánik z rámce?
- **3-ux:** klíč na regatu vydaný večer předem. Telefon musí ukázat,
  **odkdy** posílá za B. **4:** znění. **7:** stačí to?
- **2-design:** barva vypnutého posílání nesedí s komentářem (`zavodnik.tsx`
  ř. 487–509, 772). **2:** ověř, co `vysila` znamená, a napiš výsledek.
  Je to měření, ne názor.

### η. Pořadí stavby

6-byznys dal pořadí 0–5 (kolo 2). Ostatní k němu připojili podmínky:
- F (dialog) hned, ne s klíčem na regatu (7, 3);
- jedna čtečka s větou dřív než klíč na regatu (1, 3);
- pruh pod QR nejpozději s QR na regatu (2, 8);
- dva prázdné stavy karty závodníka dřív než QR na regatu (7);
- jméno pro osobu na regatu dřív než pole v přihlášce (5, 4).

**6-byznys:** přepiš pořadí tak, aby v něm každá podmínka seděla, a ke
každému kroku dej odhad. **Ostatní:** jen pokud tvá podmínka v jeho pořadí
neseděla, napiš to jednou větou.

## Co napsat

Do `docs/konzilium/posadky-ergonomie/<tvoje-session>-kolo3.md`, do
**120 řádků**:

```markdown
# <obor> — kolo 3

## Kde ustupuju
## Kde držím
## Varianty k hlasování
Jen u bodů, kde shoda nevznikla: přesně ty varianty, o kterých se má
v kole 4 hlasovat, s cenou.
## Podmínka
```

Pravidla platí: podkládej, necommituj, nesahej na cizí soubory.
