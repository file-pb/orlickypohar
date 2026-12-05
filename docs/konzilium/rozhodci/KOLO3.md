# Konzilium rozhodčí — kolo 3 (poslední)

Přečti `*-kolo2.md` všech oborů. Napiš `<session>-kolo3.md`, **do 60 řádků**.
Nic nového neotvírej (výjimka: rozpor v číslech). Rovnost hlasů rozsekne
moderátor a v závěru to tak napíše.

## Co je po kole 2 rozhodnuté (nehlasuje se)

- **A** Novou loď u stolu zapíše pořadatel na regatu jako hosta (štítek
  *host*); do poháru ji schválí rozhodčí stranou. → zpětná revize kapitána
  (závěr: nová loď u stolu jen rozhodčí). Nález 3-ux: zápis pořadatele na
  regatu dnes loď rovnou schválí i do poháru (`PrihlaskySprava.cs:339-344`)
  — proti Rámci 2, opravit.
- **B** Předat smí jen rozhodčí; nikdy samo jako plné tlačítko; 2 K
  (druhé klepnutí); věta jmenuje všechny, koho se to týká; jedna transakce
  se zápisem kdo a kdy. Změřeno (3-ux i 9-rizika shodně): převzetí jde jen
  u lodi bez účtu majitele, ale vazby a klíče jiných účtů dnes zůstanou.
- **C** *Otevřít závodní den* — jediné plné tlačítko stránky, karta v Co
  teď v den regaty; appka ho spustí sama prvním vyzývacím znamením, když ho
  nikdo neotevřel. Rozprava je jen jeden z důvodů.
- **D** Zástup jedním úkonem (*Zastoupit mě na této regatě* → komu), řádek
  „Zapisuje: … · uznává: …“ se jmény a telefony na okně regaty pro
  rozhodčího i pořadatele, zápis kdo a kdy přepnul; karta Uznat podle
  `smiUznat` ze serveru. Spustit smí rozhodčí nebo správce.
- **E (část)** *zapsaná* · *po prezenci* (pojem *prezence* zůstává) ·
  výsledky jen *předběžné / uznané* · *Odhlásit {loď}*; jedna mapa stavů
  slovo + barva pro všechny obrazovky, hlídaná testem (podmínka 2-design
  i 4-jazyk).
- **F** Vyloučení veřejně jen s důvodem a pod pravdivým nadpisem; důvod
  vzetí uznání zpět veřejně; deaktivace nad uznanou regatou jen s řádkem
  v pruhu; samostatný push při vzetí zpět ne, push po novém uznání řekne
  co a proč.
- **G** *Schválit obnovy beze změny (N)* — jen stejný účet, stejná loď,
  stejná kategorie, žádná žádost o předání; štítek *obnova*, jména
  vypsaná bez rozbalení. Nové lodě po jedné.
- **Nové bez sporu:** dotykové cíle na přihláškách ročníku (≈32 px
  tlačítka, 6 px mezery — 1-ergonomie) na 44 px; navigační dlaždice nad
  úkoly v Co teď a 34× červené *Deaktivovat…* (2-design) — červená jen
  ve druhém klepnutí.

## Hlasování (u každého jedno písmeno a jedna věta proč)

**H1 — jméno stavu `Pozadavek`** (kruhový ústup: 4-jazyk ustoupil
k *čeká na zapsání*, 5-jachting k *nová přihláška*):
(α) *čeká na zapsání* · (β) *nová přihláška*

**H2 — vazby po předání lodi:**
(α) zrušit všechny vazby a klíče jiných účtů; nový majitel si posádku
pozve znovu · (β) zrušit kapitány a všechny klíče, posádka zůstane a nový
majitel ji vidí s možností odebrat

**H3 — potvrzení v cílové obrazovce** (kruhový ústup: 1-ergonomie
ustoupil k potvrzení v obrazovce, 2-design a 9-rizika k `window.confirm`):
(α) nechat `window.confirm`, nic nepřidávat · (β) potvrzení v obrazovce
(hodiny běží dál)

**H4 — host a pohár:** (α) hosta do poháru schválit **před** uznáním
regaty, jinak jede regatu jen jako host (8-pr: uznané pořadí se nehne)
· (β) schválit kdykoli, body za regatu se přepočtou zpětně

**H5 — protestní lhůta pro celý závodní den** (5-jachting, podmínka
podpisu): (α) do zpětné revize závěru uznání · (β) ne, nechat po
rozjížďkách

## Kostra posudku

```markdown
# <obor> — kolo 3

## Rozhodnutí a hlas
H1: α/β — proč. … H5.

## Co nesmí spadnout pod stůl
Nejvýš dvě věty: co se z tvého oboru při stavbě zapomene první.

## Výhrada
Co podepisuješ s výhradou a proč (nebo „žádná“).
```
