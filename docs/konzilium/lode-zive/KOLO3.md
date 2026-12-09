# Kolo 3 — poslední, s hlasováním

Přečti si cizí posudky kola 2 (`docs/konzilium/lode-zive/*-kolo2.md`)
a pak tohle. **Je to poslední kolo, nic nového se neotvírá.** Výjimkou je
rozpor v číslech.

## Co kolo 2 uzavřelo (jde do závěru, nehlasuje se)

1. **Výstražný stav je jediný a definují ho data:** loď měla dnes v okně
   polohu (`stav = Nedostupna` a `sirka ≠ null`), teď mlčí a nemá zapsaný
   dojezd. Spočítá to web ze snímku (9-rizika, 7-psycholog). Loď bez polohy
   v okně je klidná („zatím nic"). Kód (DNS, RET…) **neodškrtává**, říká
   jen „mimo závod" (5-jachting se opravil). Výstražnou barvu a přeškrtnutou
   lodičku má jen tenhle stav; ostatní jsou klidné.
2. **Webová `/snimek` složí polohy + klíče (baterie, odepnutí) + dojezdy
   a kódy rozjížďky** do jednoho snímku po 5 s, bez změny kontraktu API.
   Každá složka nese svůj čas a **vlastní stav „neznámo"**; spadlé dílčí
   volání se nesmí vyplnit výchozí hodnotou (9-rizika, 3-ux).
3. **„V cíli" jen ze zapsaného dojezdu, nikdy z GPS.** Obrazovka nikdy
   neřekne „všichni jsou v přístavu"; nejvýš „podle trackeru: …".
   Skupina „v přístavu" se nekreslí, dokud regata nezná přístav.
4. **Odebrání klíče z obrazovky dne pryč.** Zůstane Odepnout / Připnout
   v rozbaleném řádku lodi, vždy s větou „platí i pro další regaty, dokud ho
   nikdo nepřipne", za jízdy navíc „z téhle rozjížďky nebude stopa".
5. **Flotila všech lodiček jako obraz, jménem jen ty, na které se čeká.**
   Pořadí podle závažnosti, třída jako štítek. Pás počtů ve tvaru
   „štítek číslo" (4-jazyk), jen nenulové.
6. **Tlačítko tahu, fáze dne a stav okna jen ze snímku**, ne z jednorázového
   načtení. Ve dni regaty bez otevřeného dne hlava řekne „dnes se nic
   nezaznamenává" jako stav.
7. **Mapa až pod tlačítkem tahu** (`touch-action: none`), záznam přes záložky
   *Živě · Záznam* ≥ 44 px, *Zpět na živě* i u posuvníku.
8. **Uzavření dne:** druhé klepnutí, věta „podle trackeru jsou na vodě ještě
   N lodí: …" (počítá i výstražné a mlčící), po zásahu vypsat `zbylo`.
9. Tlačítko **„Otevřít den"**, pod ním „obvykle při rozpravě".
10. **Server-side Z3** (uzavřít den jen pořadatel) — oprava API.

## Hlasování

U každého bodu jedna volba a jedna věta proč. **Rovnost rozsekne moderátor.**

- **H1. Jméno výstražného stavu**: (a) „přestala se hlásit · 6 min"
  (4-jazyk) · (b) „mlčí na vodě · 7 min · naposled u 3" (5-jachting) ·
  (c) „tracker mlčí 6 min" (9-rizika).
- **H2. Slovo pro zařízení v klidných stavech**: (a) *telefon* (4-jazyk:
  obrazovka i appka říkají telefon) · (b) *tracker* (5-jachting, 7-psycholog).
- **H3. Rozprava**: (a) druhé klepnutí, v rozbalovači živé volby
  viditelnosti a „Otevřít den a zamknout" jedním formulářem (1-ergonomie) ·
  (b) jedno klepnutí, u tlačítka řádek uloženého nastavení ze serveru
  (9-rizika, 5-jachting).
- **H4. „Kde" na řádku lodi**: (a) jen u lodí, na které se čeká, vůči trati
  a se stářím („naposled u 3, před 7 min") · (b) u všech lodí · (c) vypustit.
- **H5. Pruh „data jsou stará"**: (a) **nahradí** verdikt (1-ergonomie,
  3-ux) · (b) stojí **nad** verdiktem (2-design). A práh: (x) 2 nepovedené
  obnovy, 10 s · (y) 3, 15 s.
- **H6. Pás počtů**: (a) tři skupiny komise *jede · mimo závod (v cíli,
  kód) · čeká se na ni* (5-jachting) · (b) počty po stavech
  *hlásí se · přestala se hlásit · zatím nic · bez telefonu · odepnutý ·
  v cíli · kód*, jen nenulové.
- **H7. Jméno obrazovky** všude (titul, nadpis, dlaždice, odkaz):
  (a) *Lodě na vodě* · (b) *Lodě živě* · (c) *Pole na vodě*.

## Stavba posudku

Do `docs/konzilium/lode-zive/<tvoje-session>-kolo3.md`, **do 60 řádků**:

```markdown
# <obor> — kolo 3

## Rozhodnutí
H1–H7: volba a jedna věta.

## Co nesmí spadnout pod stůl
Nejvýš dvě věty: co se z tvého oboru při stavbě zapomene nejdřív.

## Výhrada
Co zapisuješ jako nesouhlas, i když prohraješ hlasování. Může být prázdné.
```

Nic necommituj, nesahej na cizí soubory, servery nespouštěj.
