# 2-design (vizuální design) — kolo 1

Měřeno 10. 12. 2026 na `localhost:3086`, ročník `2026-nanecisto`, správce
(`op_token=filip`), šířka **390 px**, světlý režim (tmavý jen kontrolně na
Regatách). Kontrast podle WCAG 2.x, ΔE jako CIE76 v Lab. Hexy z
`web/app/globals.css`.

## Co je dobře

1. **Řádek tabu Regaty je správně těžký.** `.radek-regaty` má 68 px, název
   16 px/600 v `--voda` #1f6f8b (5,43 : 1 na `--pozadi` #fbfaf8), průběh
   14,4 px v `--tlumeny` #5d666f (5,6 : 1). Mezi názvem a průběhem je ΔE 32,
   takže první pohled padne na jméno regaty, druhý na „na kom to je". Na tohle
   se má sloučený tab postavit, ne na kartu Kalendáře.
2. **Stav a publikace jsou dva kanály, které se nebijí.** Stav nese rám karty
   (`--barva-stavu`, řádky 840–846), publikaci šrafa `--srafa` bez barvy.
   Po sloučení se to musí zachovat přesně takhle.
3. **Barvy úkonů nekódují stav** (`--ukon-*`, řádky 56–84). Zelená, červená
   a oranžová zůstávají stavům. Žádná nová barva pro sloučené taby není
   potřeba a nemá přibýt.
4. **Všechny textové tokeny projdou AA i na slunci v rozumné míře:** text
   16,2 : 1, `--stav-zruseny` 5,7 : 1, `--stav-vypsany` 5,1 : 1 na bílé.
5. **Tlačítka mají 44 px** (`.stavy button`, `min-height: 44px`, ř. 2044–2050).
   Naměřeno 44 px u „Odjeto", „Schválit…", „Upravit termín a údaje".

## Co je špatně

### 1. Karta Kalendáře nese úpravu i u odjetých regat — sloučení by ji vyneslo „na ránu"
- **Nález** — V Kalendáři má každá z 9 regat kartu 195–251 px a na **každé**
  je `<summary>Upravit termín a údaje</summary>` (44 px), i u 7 odjetých
  a 1 zrušené (`kalendar/page.tsx` ř. 602–604). Stránka měří **2 706 px**,
  tab Regaty se stejnými regatami **1 240 px**. Kdyby Regaty převzaly kartu
  Kalendáře tak, jak je, stálý seznam se prodlouží 2,2× a úprava minulé
  regaty bude ležet na každé druhé obrazovce palcem. To je přesně to, co
  zadavatel v doplnění odmítl („určitě ne takhle na ráně").
- **Proč to vadí** — Hierarchie se otočí: nejvíc plochy dostanou regaty, se
  kterými se nepracuje (8 z 9), a jediná živá regata se mezi nimi ztratí.
- **Návrh** — Sloučený tab Regaty = **jedna karta aktuální regaty nahoře**
  (rám stavu, krok vpřed, Zveřejnit, Upravit termín, Otevřít regatu), pod ní
  **ostatní regaty dnešním 68px řádkem bez úkonů**. Úprava termínu a údajů
  odjeté nebo zrušené regaty se přestěhuje do paty okna regaty k oddílu
  „Stav regaty" (`app/sprava/stav-regaty.tsx`), kde už kroky zpět a zrušení
  bydlí. Žádná nová obrazovka: okno regaty i pata existují. Nadcházející
  neodjeté regaty smějí mít kartu taky, ale menší než aktuální (viz bod 2).
  „Nová regata" zůstane sbalená (`details.uprava-samostatna`, 44 px) nad
  seznamem jako dnes.

### 2. Krok vpřed je nejslabší věc na kartě, nevratné úkony nejsilnější
- **Nález** — Krok vpřed („Odjeto" v Kalendáři, „Schválit SOCKA"
  v Přihláškách) má 12,8 px (`--pismo-popisek`), váhu 400, barvu `--tlumeny`
  a obrys `--linka` #e2e0dc, který má proti `--pozadi` **1,26 : 1** — pod
  hranicí 3 : 1 pro hranici ovládacího prvku (WCAG 1.4.11). Na téže kartě má
  „Otevřít regatu →" 16 px/600 v `--voda` a v Přihláškách „Odmítnout…"
  a „Vyndat z poháru…" 14,4 px červeně #a8433a.
- **Proč to vadí** — Oko jde nejdřív na odkaz pryč a na červenou, teprve
  potom na úkon, kvůli kterému člověk přišel. Na slunci obrys 1,26 : 1
  zmizí úplně a tlačítko vypadá jako popisek. Po sloučení dvou obrazovek
  přibude na kartu víc úkonů a tahle inverze se zhorší.
- **Návrh** — Krok vpřed bude **jediné plné tlačítko na kartě**: podklad
  `--voda`, bílé písmo 16 px (`--pismo`), kontrast 5,7 : 1. Ostatní úkony
  zůstanou obrysové, ale s obrysem `--hranice-pole` #878c93 (3,25 : 1)
  místo `--linka`. Nový token není potřeba.

### 3. Červená opakovaná 34× přestane znamenat pozor
- **Nález** — V Přihláškách ročníku má každá z 34 lodí „V poháru" vlastní
  červené „Deaktivovat…" (14,4 px, #a8433a). Na kartě čekající lodi stojí
  dvě červená tlačítka vedle jednoho šedého „Schválit". Karta čekající lodi
  měří 376 px, celá stránka **6 207 px**.
- **Proč to vadí** — Barva, která je na obrazovce 34×, nese šum, ne
  význam. Červená má v projektu znamenat „zrušené / nevratné" a tady se
  z ní stane vzorek tapety. Ve sloučeném tabu „Lodě v poháru" by se navíc
  potkala s kapitánem a kategorií na jedné kartě.
- **Návrh** — Na řádku lodi žádná červená. Nevratné úkony (Deaktivovat,
  Vyndat z poháru, Odmítnout) do jednoho sbaleného `<summary>Další
  úkony…</summary>` v barvě `--tlumeny`; červená až uvnitř, u druhého
  klepnutí (`druhe-klepnuti.tsx`), kde nese větu následku. Kde přesně ty
  úkony mají bydlet, nechávám `9-rizika`.

### 4. Odjetá a potvrzená regata mají stejný rám (ΔE 0)
- **Nález** — `globals.css` ř. 843 a 845: `stav-potvrzeny` i `stav-odjety`
  mají `--barva-stavu: var(--text)`. Rozliší je jen slovo v rámečku
  (12,8 px). Komentář na ř. 13 přitom slibuje „odjetá modrá jako odkazy".
- **Proč to vadí** — Ve sloučeném seznamu je právě rozdíl „ještě se pojede"
  × „už je to za námi" ten, podle kterého se hledá aktuální regata.
  Dnes ho barva nenese vůbec.
- **Návrh** — Vyřeší ho bod 1: odjetá regata se kartou s rámem nekreslí,
  jen řádkem. Kdyby karta pro odjeté zůstala, rám `--linka` (minulost
  ustupuje), ne `--text`.

### 5. Pruh osmi tabů tlačí obsah do druhé poloviny displeje
- **Nález** — Pruh je mřížka 2 × 4 dlaždic 172 × 44 px, celkem **195 px**.
  První řádek regaty začíná na **434 px** z 844, první loď v Přihláškách na
  **639 px**. Při šesti tabech by pruh měl 3 řady, ~146 px (−49 px).
- **Proč to vadí** — Na telefonu je nad přehybem jen hlavička; tab, který
  má odpovídat „co je s aktuální regatou", ji ukáže až po posunu.
- **Návrh** — Podporuji redukci na šest tabů; ze zrakového hlediska je
  každá ušetřená řada pruhu 50 px aktuální regaty nad přehybem.

### 6. Karta lodi: dvě dnešní podoby, dvojí hustota
- **Nález** — Lodě a kapitáni: řádek 51/77 px, stránka 2 873 px. Přihlášky:
  106–376 px na loď, 6 207 px. Odkaz „posádka a kapitán →" má výšku
  **18 px** (inline odkaz, 16 px), tedy pod 44 px dotykového cíle.
  Štítek „bez kapitána" je na 35 z 37 lodí, takže nic nerozlišuje.
- **Proč to vadí** — Sloučená karta, postavená z karty Přihlášek, by byla
  nejdelší obrazovka správy. Štítek, který mají všichni, je šum stejně jako
  červená v bodě 3.
- **Návrh** — Kartu lodi ve sloučeném tabu stavět z **řádku Lodí** (51 px)
  a celý řádek udělat odkazem jako `.radek-regaty` (≥ 44 px). Nahoře zvlášť
  jen lodě, které na někoho čekají (čeká na schválení, vráceno k doplnění),
  s plným tlačítkem Schválit podle bodu 2. Štítek „bez kapitána" ukázat
  jen tehdy, když je to menšina; jinak ho nahradit jedním počtem v podtitulku.

## Co bych potřeboval vědět

- **Filip:** Co je „aktuální regata" mezi dvěma regatami — nejbližší
  neodjetá podle data? A zůstává aktuální odjetá regata, dokud nejsou venku
  výsledky (kRevizi/kPodpisu)? Na tom stojí, která karta je nahoře.
- **3-ux:** Pořadatel jedné regaty vidí jen svou (`jenSveZastavky`). Je pro
  něj karta aktuální regaty totéž co okno regaty, a tedy zbytečná?
- **1-ergonomie:** Přesun úpravy odjeté regaty do paty okna regaty přidá
  k opravě jedno klepnutí. Potvrď, že je to cena, kterou doplnění zadání
  chce zaplatit.
- **9-rizika:** Kam s Deaktivovat / Vyndat z poháru, když z řádku lodi
  zmizí červená (bod 3)?
- **4-jazyk:** „Další úkony…" je pracovní název sbaleného prvku, ne návrh
  textu.

## Čeho se nedotýkám

Počtu klepnutí (1-ergonomie), jmen tabů a textů tlačítek (4-jazyk), práv
rolí a prázdných stavů (3-ux), umístění nevratných úkonů z hlediska rizika
(9-rizika), pořadí a priority práce (6-byznys) a toho, zda je Zápis výsledků
samostatný tab — vizuálně k němu mám jen to, že jeho fronta „co se vrátilo
k revizi" patří na kartu aktuální regaty, pokud tab zanikne.
