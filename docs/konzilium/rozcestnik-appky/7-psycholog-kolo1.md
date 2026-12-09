# psycholog — kolo 1

Hájím člověka v appce: jeho jistotu, že ví, kde je a co jeho klepnutí udělá,
a jeho pracovní paměť. Posuzováno z kódu, bez simulátoru.

## A. Sledování vs. řízení

### Co je dobře
- **Rozcestník je otázka „co teď budeš dělat", ne menu** (`lib/rozcestnik.ts:1–20`).
  To je psychologicky správný tvar: rozpoznávání místo vybavování, málo voleb,
  velké cíle. Sledování jako podlaha znamená, že nikdo nekončí ve slepé uličce.
- **Velitelova obrazovka je pracovní a čistá** — rozhodčí pod tlakem nevidí
  pořadí ani nadpis, které by ho rozptylovaly (`index.tsx:182–205`). Pro toho,
  kdo opravdu velí, je to správně a sahat na to nechci (rámec 5).
- **Nevratné úkony mají druhé klepnutí s větou následku** (`odpocet.tsx:1104–1163`,
  zrušení rozjížďky `:1095`) a ukončení regaty jen v den regaty (`index.tsx:425–442`).
  Kdo omylem otevře řízení, nezruší rozjížďku jedním dotekem.

### Co je špatně
- **Nález** — Klepnutí na *Sledování* (`rozcestnik.ts:124`, `rocniky.tsx:102`) vede
  každého, kdo má roli kdekoliv, do obrazovky přepnuté podle `veliNekde(ja)`
  (`index.tsx:205`). Jmenovka slibuje koukání, cíl je řízení.
- **Proč to vadí** — Porušené očekávání je nejdražší chyba na důvěře: člověk se
  naučí, že appka *nedělá, co říká*, a přenese tu nedůvěru i na místa, kde je
  všechno v pořádku. Navíc vzniká **úzkost z akce**: kdo přišel koukat a vidí
  hodiny, baterii a panel s tlačítky, neví, jestli není „naostro" — a typicky
  přestane klepat vůbec, nebo se bojí stáhnout obrazovku dolů. Nejsilněji
  u pořadatele, který se dívá na **cizí nebo loňskou** regatu: tam není žádný
  důvod, proč by měl vidět ovládání.
- **Návrh** — Řízení podmínit **třemi věcmi naráz**: člověk má roli k *téhle*
  regatě, je *den regaty*, a *přišel dlaždicí Velím regatě* (nebo přes `kamRovnou`
  na ni). Ze Sledování vždycky čtenářská podoba. Panel startu se nemění, mění se
  jen *kdy* a *komu* se ukáže (rámec 5 to výslovně dovoluje).

- **Nález** — `kamRovnou` (`rozcestnik.ts:150`) pošle pořadatele jedné regaty po
  spuštění rovnou do řízení; Sledování najde jen v tečkách.
- **Proč to vadí** — Pro pořadatele je to v den regaty správně (jediná práce,
  žádné rozhodování). Mimo den regaty ale otevírá appku hlavně ze zvědavosti
  (přihlášky, výsledky) a pokaždé ho přivítá pracovní obrazovka. Opakovaně
  zažitý „vstup do řízení" otupí respekt k řízení — to je habituace a ta je
  nebezpečná přesně v den, kdy na tom záleží.
- **Návrh** — Zpřesnit pravidlo jediné možnosti (rámec 2 to dovoluje):
  *Velím regatě* se počítá nad podlahu **jen v den regaty** (nebo den před).
  Jindy je pořadatel čtenář a appka otevře Sledování.

- **Nález** — Když řízení je, chybí jednoznačný **signál režimu**. Hlavička velitele
  se liší od čtenářské tím, *co chybí* (nadpis, datum, výsledky — `index.tsx:660`,
  `:747–781`), ne tím, co přibude jako jmenovka.
- **Proč to vadí** — Lidé rozpoznávají režim podle přítomného znaku, ne podle
  absence. Bez něj si „jsem v řízení" musí odvodit — a to pod stresem nikdo nedělá.
- **Návrh** — V `HlavickaVelitele` jedno slovo nebo pás *Řídíš: {regata}* (lehké
  přestylování, rámec 5 kryje) a v čtenářské podobě u velitele dané regaty
  nenápadné *Přejít do řízení* — vstup do řízení jako **vědomý krok**, ne
  vedlejší účinek. Obsah a pořadí panelu beze změny. Jak to vypadá, nechám na
  `2-design`.

- **Nález** — *Spustit startovní proceduru* je jedno klepnutí bez potvrzení
  (`odpocet.tsx:1518–1536`).
- **Proč to vadí** — Pro velitele správně (potvrzení u startu Filip odmítl,
  `odpocet.tsx:370`). Pro náhodného návštěvníka řízení je to jediné velké
  tlačítko na obrazovce — **nejsilnější lákadlo k zkusmému klepnutí**.
- **Návrh** — Nepřidávat potvrzení (to by byla regrese startu). Řešit to první
  změnou výš: kdo nepřišel velet, tlačítko nevidí. Riziko patří `9-rizika`.

## B. Tři tečky

| Řádek | Verdikt | Proč (paměť, důvěra) |
|---|---|---|
| Přihlásit (vedle teček) | nechat | rozhodnuto; viditelný vstup sníží hledání |
| Nová verze appky | nechat, jen když je | stav, ne volba; nahoře je správně |
| Domů | nechat | únikový východ — jistota „vždycky se vrátím" |
| Sledování | nechat | podlaha; u přeskočeného rozcestníku jediná cesta |
| Moje lodě a posádka | nechat | |
| Mám kód | **jen nepřihlášenému** | přihlášenému je to otázka bez smyslu („mám se přihlásit znova?") — vyvolává pochybnost o vlastním stavu |
| Klíč k lodi | sloučit s Mám kód pod *Napojit…* nebo přesunout do Moje lodě | dvě položky „kód" vedle sebe se pletou — rozlišit je chce vybavování, ne rozpoznání |
| Záznam trasy | přestěhovat na rozcestník / do Jedu závod | je to úkon dne regaty, ne režie |
| Účet a nastavení | nechat | |
| Ukázkový režim | přestěhovat do Účtu (oddíl *Zkoušení*) | zábavné tlačítko v hlavní nabídce = riziko „nechtěně jsem přepnul svět"; z ukázky vede právě Sledování → řízení |
| Ukázka pro závodníka | přestěhovat tamtéž | totéž |
| Web | nechat dole | |
| Řádek s verzí | zrušit | duplikuje Účet; pro běžného člověka šum |
| Zavřít | nechat | |

Výsledek: **7 až 8 řádků** proti 14.

Mimo jednotlivé řádky:
1. **Délka přesahuje rozpoznatelný celek.** Čtrnáct řádků bez skupin je nad
   tím, co člověk přehlédne jedním pohledem (pracovní paměť drží ~4 celky).
   Uživatel pak čte řádek po řádku a dlouhou nabídku si nezapamatuje —
   pokaždé ji čte znovu.
2. **Nejsou skupiny.** Navigace (Domů, Sledování), moje věci (lodě, klíč, kód),
   režie (účet, ukázky) a odkaz ven jsou v jednom proudu. Dvě tenké čáry by
   zlevnily hledání víc než ubírání.
3. **Nabídka nezávisí na stavu** (`nabidka.ts`, parametr ignorován). Přihlášený
   i nepřihlášený vidí totéž — to je nejsnazší cesta k řádkům, které „nejsou pro
   mě" a učí lidi nabídku přeskakovat.
4. **Ukázka je stav, ne položka.** Když běží, musí být vidět na každé obrazovce
   (pás *Ukázka*), ne jen jako *Ukončit ukázku* v tečkách. Jinak člověk neví,
   jestli se dívá na skutečná data — přímý zásah do důvěry.
5. **Tečky jako režie jsou správný směr** (`ROZCESTNIK.md`, *Co zůstane v
   tečkách*); dnešní stav je od něj daleko.

## Co bych potřeboval vědět
- **Filip** — Je v pořádku, že pořadatel mimo den regaty otevře appku do
  Sledování, ne do řízení? A smí se vstup do řízení stát vědomým krokem
  (*Přejít do řízení*), nebo to vnímá jako klepnutí navíc?
- **5-jachting** — Kdy se velitel opravdu dívá na cizí regatu a co tam chce
  vidět? Jde mi o to, jestli čtenářská podoba pro velitele něco postrádá.
- **9-rizika** — Kdo kromě velitele té regaty dnes server pustí ke spuštění
  procedury? Jde-li o „roli kdekoliv", je to i serverová díra, ne jen
  psychologická.
- **2-design** — Jak ukázat režim řízení jedním znakem bez přestavby panelu.
- **1-ergonomie** — Kolik klepnutí přidá *Přejít do řízení* veliteli v den
  regaty, když ho `kamRovnou` pošle rovnou na regatu (podle mě nula).

## Čeho se nedotýkám
- Rozvržení, pořadí a ovládání panelu startu, odpočtu, cíle a stavitele trati
  (rámec 5, `AGENTS.md` pravidlo 7). Navrhuji jen *kdy a komu* se řízení ukáže
  a jednu jmenovku v hlavičce jako lehké přestylování.
- Potvrzení u spuštění procedury nepřidávám — bylo by to regresí startu.
- Názvy dlaždic a položek (`4-jazyk`), vizuál (`2-design`), měření dosahu (`1-ergonomie`).
