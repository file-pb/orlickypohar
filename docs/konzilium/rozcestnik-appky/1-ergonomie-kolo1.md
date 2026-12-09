# Ergonomie ovládání — kolo 1

Měřeno ze stylů v kódu na 390 × 844 pt (iPhone 15/16, horní okraj 59 pt;
na iPhonu 14 je 47 a všechno nahoře o 12 pt výš). Řádek nabídky = `Radek`,
`minHeight: 44` + linka 1 pt (`components/ui.tsx:348–353`), tedy **45 pt**.
Dosah palcem: horní třetina (y < 280) a pravý horní roh jsou pro pravou ruku
v jedné ruce nejhorší místo displeje — obecná znalost (Hoober), ne měření tady.

## Klepnutí od spuštění — dnešní stav

| Kdo | k výsledkům regaty | k pořadí seriálu | ke startu |
|---|---|---|---|
| bez účtu, divák | 1 (karta *Na řadě*, `rocniky.tsx:100`) | 1 | — |
| posádka, dnes jede (přeskočený rozcestník → `/zavodnik`) | **3**: tečky → Sledování → karta | 3 | — |
| rozhodčí / pořadatel jedné regaty | **nedosažitelné** | 2 | 1 (dlaždice *Velím*) |
| pořadatel ročníku | **nedosažitelné** | 2 | 2 (Velím → ročník → regata) |
| správce webu | **nedosažitelné** | 2 | 2 (Velím → `/rocniky` → regata) |

„Nedosažitelné" doslova: každá cesta k regatě vede na `zavody/[zavod]/index.tsx`
a tam `uVody` (`index.tsx:205`) schová pruh uznání i výsledky (`:747`, `:751`,
`:781`). Žádný počet klepnutí to nespraví.

## A. Sledování vs. řízení

### Co je dobře
- Start je pro velitele jedné regaty **1 klepnutí** od spuštění: dlaždice
  *Velím regatě* vede přímo na regatu (`rozcestnik.ts:80`). Lépe to nejde
  a návrh níž to nesmí zhoršit.
- Divák bez účtu je na sledování za **0 klepnutí** (`kamRovnou`,
  `rozcestnik.ts:150`) a regata na řadě je hned první velká karta.
- Panel startu se ukáže sám, jen když se startuje (`index.tsx:693`) — velitel
  nehledá, kde start zapnout.

### Co je špatně
- **Nález** — přepínač čtení/řízení je globální role, ne vztah k regatě ani
  cesta, kudy člověk přišel (`index.tsx:205`, `role.ts:48`).
- **Proč to vadí** — velící roli má i ten, kdo se chce jen podívat. Cena
  ovládání je tu nekonečná, ne vysoká: výsledky regaty, včetně té, které
  dotyčný velel, appka velícímu neukáže nikdy (tabulka výš). Rozhodčí si je
  v den regaty musí otevřít na webu, v prohlížeči, mokrou rukou.
- **Návrh** — řízení podle **vstupu a vztahu**, ne podle role:
  1. dlaždice *Velím regatě* otevře regatu v řízení (dnešní stav, 1 klepnutí);
  2. *Sledování* otevře vždycky čtení, i velícímu;
  3. ve čtení dostane ten, kdo velí **právě téhle** regatě (oprávnění na
     závod nebo jeho ročník, nebo správce webu — obrazovka smí být přísnější
     než server, rámec 6), jedno tlačítko *Řídit regatu*, 48 pt, ukotvené
     **dole** v dosahu palce, ne v hlavičce.
  Cena: velitel jdoucí přes Velím 0 klepnutí navíc; velitel, který přišel
  přes Sledování na svou regatu, +1; cizí a loňská regata 0, protože tam
  řídit nemá. Panel startu, odpočet ani hlavička velitele se nemění —
  rozhoduje se jen *kdy* a *komu* (rámec 5). Technicky stačí parametr cesty
  z dlaždice, ale to je věc implementace.
- **Nález** — moderátorský nález o `kamRovnou` v dnešním kódu **neplatí**:
  `kdeStavi` vrací totéž pro každou roli z `VELI` (`role.ts:184`), takže kdo
  velí, má vždy i *Stavím trať* — dvě dlaždice nad podlahou, rozcestník se
  ukáže (`rozcestnik.ts:151`). Pořadatel jedné regaty tedy po spuštění vidí
  rozcestník, ne rovnou řízení. Do řízení ho dnes pošle teprve Sledování.
- **Proč to vadí** — nevadí; jen ať se na tom nestaví návrh. Kdyby se ale
  stavba od velení někdy oddělila (pomocník bez velení), pravidlo jediné
  možnosti velitele pošle rovnou do řízení a návrh výš (bod 2) zajistí, že
  Sledování z teček zůstane čtením.
- **Nález** — rozcestník má všechny dlaždice v horní polovině. Se třemi
  dlaždicemi (velitel: Velím, Stavím, Sledování) leží na y ≈ 137–389
  (`index.tsx:84–187`: padding 16, ikona 44, odstup 18, dlaždice 76 + 12),
  pod nimi 455 pt prázdna. Hlavní dlaždice *Velím* je nejvýš, nejdál od palce.
- **Proč to vadí** — nejčastější klepnutí dne regaty je v pásu natahování;
  dojem, ne měření úspěšnosti.
- **Návrh** — dlaždice zarovnat k dolnímu okraji (sloupec s
  `justifyContent: 'flex-end'`), hlavní nejníž nad podlahou *Sledování*.
  Rozcestník není kotva pravidla 7.
- **Nález** — posádka, které appka přeskočí rozcestník, má k výsledkům
  **3 klepnutí** a první z nich je terč teček v pravém horním rohu
  (střed x 356, y 97 — `_layout.tsx:88`, `kebab.tsx:299`).
- **Proč to vadí** — po doplutí rozjížďky je to nejčastější otázka posádky
  („jak jsme dojeli") a vede přes nejhůř dosažitelné místo displeje.
- **Návrh** — na obrazovce posádky (`/zavodnik`, není kotva pravidla 7) jeden
  řádek *Výsledky dnešní regaty* dole: 3 → 1 klepnutí.

## B. Tři tečky

Dnes: 10 řádků + verze + Zavřít = **617 pt, 73 % výšky** displeje; s *Novou
verzí* 662 pt, 78 %. Nejčastější řádky (Domů, Sledování — `nabidka.ts:21`
řadí „podle toho, jak často") leží na y 67–157, tedy nejdál od palce.

| Řádek | Verdikt | Proč |
|---|---|---|
| Nová verze appky | nechat | jen když je; nahoře správně, jinak ji nikdo nevidí |
| Domů | nechat | jediná cesta zpět bez série gest (Filip 7. 11.) |
| Sledování | nechat | podlaha; pro posádku jediná cesta k výsledkům, dokud neplatí návrh k `/zavodnik` |
| Moje lodě a posádka | přestěhovat do *Účet a nastavení* | sezónní; v Účtu už je (`ucet.tsx:143`) |
| Mám kód | zrušit | nepřihlášenému slouží tlačítko *Přihlásit* (rámec 3), přihlášenému Účet (`ucet.tsx:92`) |
| Klíč k lodi | přestěhovat do Účtu | zadává se jednou; v Účtu už je (`ucet.tsx:144`) |
| Záznam trasy | přestěhovat do Účtu | posádka ho má na `/zavodnik`; v Účtu je jako zkouška (`ucet.tsx:145`) |
| Účet a nastavení | nechat, sloučit s řádkem verze | do popisu: „verze …, oprávnění, zvuk" |
| Ukázkový režim | přestěhovat do Účtu; v tečkách jen *Ukončit ukázku*, když běží | únik z ukázky musí být na dosah, vstup do ní ne |
| Ukázka pro závodníka | sloučit s předchozím v Účtu | jedna položka *Ukázka*, volba rozhodčí / posádka až za ní |
| orlickypohar.klihovka.cz | zrušit | v Účtu je (`ucet.tsx:146`); jednou za sezónu |
| řádek s verzí | sloučit do *Účet a nastavení* | vede tamtéž (`kebab.tsx:280`) — dva řádky na jeden cíl |
| Zavřít | nechat | klepnutí vedle zavírá (`kebab.tsx:158`), ale VoiceOver potřebuje viditelný terč (dojem, ověří UX) |

Po úpravě: **Domů, Sledování, Účet a nastavení, Zavřít** = 59 + 8 + 3 × 45 +
48 + 8 = **258 pt, 31 % výšky** (dnes 617). Stín pod panelem, který zavírá,
naroste z 227 na 586 pt. Při *Nové verzi* nebo běžící ukázce o 45 pt víc.

Mimo jednotlivé řádky:
1. **Čtyři řádky jsou v nabídce dvakrát** — tytéž cíle má Účet
   (`ucet.tsx:143–146`). Dvě cesty na tutéž věc jsou délka bez užitku.
2. **Nabídka nezná obrazovku, na které je.** *Sledování* na `/rocniky`
   udělá `push` téže obrazovky (`kebab.tsx:88`) a zásobník roste; gesto zpět
   pak vede na tutéž stránku. Návrh: řádek aktuální obrazovky neukazovat,
   nebo pro Sledování `navigate` jako u Domů.
3. **Pořadí „podle četnosti" shora dolů je u nabídky padající z horního rohu
   obráceně, než chce palec.** Po zeštíhlení na tři řádky je to jedno; jinak
   by to chtělo panel zespodu. Nedoporučuju ho stavět, stačí zeštíhlit.
4. **Ukázky zabírají 90 pt v nabídce, kterou má otevírat každý** — kvůli
   lidem, kteří appku zkoušejí, ne používají. `docs/ROZCESTNIK.md` to sám
   počítal jako dočasné.
5. **Terč 44 pt v pravém horním rohu je pro posádku jediná brána** ke
   sledování. Dokud bude, nabídka nesmí růst — každý řádek navíc je tam
   placený právě tou nejhůř dosažitelnou cestou.

## Co bych potřeboval vědět
- **5-jachting:** dívá se velitel v den regaty na předběžné výsledky své
  regaty (protesty, uznání)? Kdyby ano, je to argument pro *Řídit regatu*
  jako tlačítko ze čtení, ne jen vstup z dlaždice.
- **9-rizika:** stačí *Řídit regatu* jedním klepnutím, nebo chceš druhé
  klepnutí? Za mě stačí jedno — nevratné úkony uvnitř panelu druhé klepnutí
  už mají.
- **3-ux:** potřebuje VoiceOver řádek *Zavřít*, nebo stačí
  `onAccessibilityEscape` na modalu?
- **4-jazyk:** *Řídit regatu* vedle dlaždice *Velím regatě* — jedno jméno
  pro jednu věc?
- **Filip:** smí vstup do ukázky odejít z teček do Účtu (o klepnutí hlouběji)?

## Čeho se nedotýkám
Panel startu, odpočet, hlavička velitele, cíl s dojezdy a stavitel trati —
jejich vzhled ani rozvržení neměním (rámec 5, `AGENTS.md` pravidlo 7);
návrh mění jen to, kdy se řízení otevře. Jména položek (4-jazyk), práva na
serveru (rámec 6), obsah obrazovky Účet mimo přesun řádků.
