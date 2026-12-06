# Ergonomie ovládání — kolo 1

Měřeno 7. 12. 2026 na produkci (běží `fb1754ab`, **záplata `a5de9cbc` ještě
nasazená není**), viewport 390 × 844 pt, nepřihlášený. Polohy jsou svislá
souřadnice prvku od horního okraje stránky. Klepnutí počítám od první
zobrazené stránky; psaní do pole se nepočítá jako klepnutí, odeslání ano.

**Pevné lišty berou 243 z 844 pt (29 %)**: hlavička 122 (sticky), počasí 57
a partneři 64 (obojí `fixed` dole). Na úvodu je navíc pruh ukázky 46 pt.
Obsah má tedy okno ~600 pt; v reálném Safari s jeho lištami ještě míň.
Všechno pod ~780 pt je „pod přehybem" nebo pod lištou partnerů.

## Typy příchozích

| Typ | S čím přichází | Co chce | Účet? | Dnes: klepnutí do cíle (390 pt) |
|---|---|---|---|---|
| Fanoušek | odkaz z WhatsAppu, Google | kdy a kde je regata, pořadí | ne | **0** — *Další: Jarní vítr* v hero (y 329), pořadí na úvodu |
| Fanoušek na regatu | odkaz na regatu | živá mapa, výsledky | ne | 0–1 |
| Nový kapitán | výzva Miloše, Google → úvod | přihlásit loď | s přihláškou | **3** + formulář; cesta vede přes skupinu *Fandím* |
| Nový kapitán přes *Přihlásit* | tlačítko v hlavičce | „registrovat se" | s přihláškou | **slepá ulička** (prod); se záplatou 1 + posun + 1 |
| Posádka s QR | `/pripojeni#kod=…` z papíru / od kapitána | připojit se k lodi | **nemá jak** | 1 klepnutí, pak slepá ulička |
| Posádka bez kódu | ústní pokyn „najdi se na webu" | požádat o loď | nemá jak | 2 + posun + výběr, pak slepá ulička |
| Vracející se kapitán | záložka, appka | Moje lodě, přihláška na regatu | má | **4** (+ psaní, ne-li správce hesel) |
| Rozhodčí / pořadatel | záložka | správa ročníku | má | 4 (stejný návrat na úvod) |

## Co je dobře

- **Fanoušek má cíl na první obrazovce.** Termín nejbližší regaty v hero
  (y 329) a pořadí od y 446; nulová cena. Většinový příchozí neplatí nic.
- **Terče mají 44 pt.** ⋮ 44 × 44, *Přihlásit* 54 × 44, i textový odkaz
  *Přihlásit loď do poháru 2027* na ročníku má výšku 44 pt
  (měřeno `getBoundingClientRect`). Mine se málo.
- **Kód z QR se předvyplní** (`web/app/pripojeni/kod-z-kotvy.tsx`) a pole má
  `autocapitalize=characters`, `maxlength=16`; kdo kód opisuje, nepřepíná
  velikost písmen.
- **Přihlášení podporuje správce hesel** (`autoComplete="username"`
  / `"current-password"`, `login/page.tsx:52, 65`) — vracející se člověk
  nepíše, jen potvrdí.
- **Rozepsaný kód přežije přesměrování na přihlášení** (`pripojeni/akce.ts:21`)
  — kdyby cesta dál vedla, nemusel by ho psát znovu.

## Co je špatně

1. **Nález** — Posádka s kódem nemá kudy projít. QR → `/pripojeni` →
   *Připojit se k lodi* (1 klepnutí) → přesměrování na přihlášení
   (`akce.ts:22`) → účet nemá a založit ho tam nejde. Se záplatou ji blok
   *Ještě nemáš účet?* pošle na **přihlášku lodi** — 11 polí, odeslání
   na y 1417.
   **Proč to vadí** — cesta, kterou pořadatel tiskne na papír, končí po
   jednom klepnutí. Záplata ji navíc mění na to, čemu chce Filip zabránit:
   člověk bez lodi vyplní přihlášku lodi, protože jiné tlačítko nevidí.
   **Návrh** — kód je pozvánka k lodi, takže je to účet „s lodí": na
   `/pripojeni` nepřihlášenému s platným kódem rozbalit pod kódem rovnou
   **Jméno · Příjmení · E-mail · Heslo** a jedno tlačítko *Připojit se
   a založit účet*. QR → cíl = 1 obrazovka, 1 odeslání. Rámec bodu 1 se tím
   neohne, jen čte (viz otázky).

2. **Nález** — Úvod nemá cestu k přihlášce lodi. Na celé úvodní stránce
   (4 049 pt, 47 terčů) není jediný odkaz na `/prihlaska`. Nejkratší cesta
   z úvodu: ⋮ (1) → *Ročník 2027* pod nadpisem **Fandím** (2) → *Přihlásit
   loď do poháru 2027* (3). Odkaz *Ročník 2027* v hlavičce je na telefonu
   schovaný (`jen-siroke`, `layout.tsx`). Druhá cesta: posun na
   *Celý kalendář →* (y 1100) → odkaz = 2 klepnutí + posun.
   **Proč to vadí** — kapitán musí uhodnout, že přihláška leží pod fanděním.
   Počet klepnutí (3) není tragický; tragická je **stopa**: nic na cestě
   neříká „tudy k přihlášce", takže reálně platí hledáním, ne klepnutím.
   **Návrh** — v hero pod *Další: Jarní vítr* jeden řádek-tlačítko
   *Přihlásit loď do poháru 2027* (44 pt, nad y 400, tedy v prvním okně)
   a stejná položka jako **první pod *Závodím*** v ⋮. Úvod → přihláška
   = 1 klepnutí. Je to bod 7 závěru *vstup-kapitana*, jen bez čekání na body
   1 a 13 — pro nepřihlášeného je výzva stejná v každém stavu.

3. **Nález** — Záplata na přihlášení leží pod přehybem. Simulací bloku
   z `login/page.tsx:89–99` v DOM produkce: nadpis *Ještě nemáš účet?* na
   y 556, tlačítko *Přihlásit loď a založit účet* na **y 763–808**, lišta
   partnerů začíná na y 780 → z tlačítka je vidět 17 pt ze 45. Odhad,
   CSS třídy `.bez-uctu` na produkci ještě není (±30 pt).
   **Proč to vadí** — kdo přišel přes *Přihlásit* bez účtu, vidí jen
   formulář na jméno a heslo; že je pod ním rozcestník, nepozná. Odejde.
   **Návrh** — rozcestník přesunout **nad formulář** jako jeden řádek
   44 pt pod nadpisem: *Nemáš účet? Fandit můžeš bez něj · Přihlásit
   loď →* (a *Mám kód od kapitána →* na `/pripojeni`). Vracející se
   uživatel zaplatí posunem formuláře o ~50 pt, pořád v prvním okně.

4. **Nález** — Po přihlášení z hlavičky člověk skončí na úvodu. Odkaz
   *Přihlásit* je holé `/prihlaseni` bez `?kam=` (`layout.tsx`, odkaz
   v `<nav>`); `prihlaseni/route.ts:26` pak vrací na `/`. Vracející se
   kapitán: *Přihlásit* (1) → *Přihlásit se* (2) → úvod → profil (3) →
   *Moje lodě* (4).
   **Proč to vadí** — dvě klepnutí navíc u nejčastějšího úkonu přihlášeného
   a návrat na stránku, ze které neodcházel (přihlásil se uprostřed regaty
   a je zpátky na úvodu).
   **Návrh** — *Přihlásit* nese `?kam=` aktuální cesty; z úvodu (kde není
   kam se vracet) vede na `/moje-lode`. Kapitán: 2 klepnutí místo 4.

5. **Nález** — Pevné lišty berou 29 % výšky i na formulářích. Přihláška lodi
   má 11 polí na 1 689 pt; odeslání na y 1417 je ~2,5 okna posunu, a každé
   pole se při psaní posouvá pod lištu partnerů a počasí (121 pt dole, nad
   klávesnicí).
   **Proč to vadí** — na formuláři jsou lišty jen překážka: pole, do kterého
   člověk píše, se schovává, a tlačítko odeslání je pořád „ještě níž".
   **Návrh** — na stránkách s formulářem (`/prihlaseni`, `/prihlaska`,
   `/pripojeni`) lištu počasí a partnerů nevykreslovat; okno obsahu tím
   naroste z ~600 na ~720 pt. (Slib partnerům je věc 8-pr; ergonomicky je
   to 121 pt na každé obrazovce s klávesnicí.)

6. **Nález** — Posádka bez kódu: ⋮ (1) → *Připojit se k lodi* (2) → posun
   na *Kód nemáš?* (y 673) → výběr lodi ze seznamu **všech** lodí (na
   produkci i „ZKOUŠKA — smazat", „test3") → *Požádat o připojení*
   (y 1005) → přihlášení → slepá ulička jako v bodu 1.
   **Proč to vadí** — nejdelší cesta na webu (2 klepnutí + 2 posuny + výběr)
   končí stejnou zdí; kdo ji dojde, zaplatil nejvíc.
   **Návrh** — stejné rozbalení polí účtu jako v bodu 1 i pod *Požádat
   o připojení*; do té doby aspoň nepouštět nepřihlášeného do výběru lodi
   a říct mu nahoře, že bez kódu se připojí až s účtem.

## Co bych potřeboval vědět

- **Filip, 9-rizika:** smí účet vzniknout spolu s platným kódem posádky
  (bod 1)? Ergonomicky je to jediná cesta s cenou 1; jinak posádka nemá
  žádnou. Žádost bez kódu (bod 6) je slabší vazba — tam je to otázka rizika.
- **5-jachting:** jak posádka kód doopravdy dostane — QR na papíře u
  prezence, nebo zprávou od kapitána? Kód platí 15 minut
  (`pripojeni/page.tsx`); na papíře s předstihem by byl mrtvý dřív, než ho
  někdo naskenuje, a s polem pro účet se do 15 minut musí vejít i psaní.
- **3-ux:** souhlasíš, že úvod potřebuje výzvu pro kapitána hned, ne až po
  přestavbě *Moje lodě* (bod 7 závěru *vstup-kapitana*)?
- **8-pr:** obstojí slib partnerům bez lišty na třech formulářích?
- **Moderátor:** kdy jde `a5de9cbc` na produkci? Text *Odkaz e-mailem zatím
  nechodí* tam pořád visí (rámec bod 4).

## Čeho se nedotýkám

- Znění tlačítek a vět rozcestníku (*přihlásit se* × *přihlásit loď*) —
  4-jazyk; mé návrhy textů jsou zástupné, platí jen délka a poloha.
- Vzhled a hierarchie hero, barva výzvy — 2-design.
- Pořadí a obsah polí přihlášky lodi — rozhodnuto v *vstup-kapitana*, bod 2.
- Přihlášené cesty kapitána uvnitř *Moje lodě* a správy — měřil jsem jen
  cestu k nim.
- Zda zakládat účet posádce — rozhodne Filip s 9-rizika; já říkám jen cenu.
