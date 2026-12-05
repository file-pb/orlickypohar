# Pohled: „Právě jsem koupil loď na Orlíku a chci závodit“

Sepsáno 5. 12. 2026 na Filipovo zadání: *„Potřebuji lépe probrat jednotlivé
scénáře z pohledu uživatelů. Začněme tím, že jsem právě koupil loď na Orlíku
a chci si s ní zazávodit.“*

**Kdo to je:** majitel lodi, Orlický pohár zná nanejvýš od vidění, účet u nás
většinou nemá, chce se dostat do poháru a jezdit regaty. Web otevře nejspíš
z mobilu, nejspíš z odkazu od Miloše (hlavní rozhodčí) nebo z vyhledávače.

⚠️ = místo, o kterém autor ví nebo tuší, že drhne. „Ověříme“ = domněnka,
neověřeno v kódu.

### S1 — Jak se o tom dozvím
Úvodní stránka → ročník 2027 → v kalendáři „Chceš jet pohár? Zaregistruj loď
do ročníku“ (šedá poznámka pod nadpisem ročníku).
- Kontrola: pochopí cizí člověk z úvodu, co je pohár a že se do něj dá
  přihlásit? Najde odkaz bez Miloše?
- ⚠️ Odkaz je jen v kalendáři a na Lodích ročníku, ne na úvodní stránce.

### S2 — Nová loď, nikdy v poháru nejela, nemám účet (hlavní cesta)
1. Registrace: o sobě (jméno, příjmení, telefon, e-mail, heslo), o lodi
   (název, plachta, typ, kategorie).
2. Účet vznikne, web ho rovnou přihlásí → „Čekáš na schválení“.
3. Měl by přijít e-mail k potvrzení adresy. ⚠️ Nepřijde — Zitadel nemá SMTP.
4. Rozhodčí ve správě vidí čekající loď s nepotvrzeným e-mailem, schválí ji,
   kategorii potvrdí nebo změní.
5. ⚠️ Jak se kapitán dozví, že je schválený? Ověříme — myslím, že nijak.
6. → S7.

### S3 — Mám už účet (jezdil jsem jako posádka)
Přihlásí se, ve formuláři vyplní jen sebe a loď → jako S2.

### S4 — Koupil jsem loď, která v poháru jela, předchozí majitel účet neměl
1. Napíše název → „Nemyslíš loď, která už v poháru jela?“
2. „Je moje, požádat o převzetí“ → účet, žádost o převzetí, přihláška do ročníku.
3. Rozhodčí vidí žádost i dosavadního majitele, předá loď.
- Kontrola: ví, že čeká na dvě věci (převzetí a schválení), nebo jen jednu?

### S5 — Koupil jsem loď, která v poháru jela, předchozí majitel účet má
Převzetí odmítne: „Loď už má majitele s účtem, požádej ho, ať tě připojí.“
- ⚠️ Díra: předchozí majitel loď prodal a nemá důvod se starat; i když
  připojí, nový bude jen posádka. Převod lodi mezi účty dnes neumí nikdo,
  ani rozhodčí. Přitom asi nejčastější případ prodeje.

### S6 — Loď jsem přejmenoval / má jiné číslo plachty
Podobnost hledá jméno (velikost písmen, diakritika, římská číslice) a číslo
plachty. Nové jméno + staré číslo se chytí, nové jméno + nové číslo ne →
nová loď. Má mít rozhodčí slučování lodí?

### S7 — Jsem schválený, chci na první regatu
1. Stránka regaty → „Přihlásit loď“ → vybere svou loď, posádka, souhlas → odeslat.
2. Pořadatel potvrdí jedním klepnutím (štítek „z účtu kapitána, stačí zapsat“).
3. Loď je ve startovní listině.
- ⚠️ Dozví se o potvrzení jinak než tím, že se podívá? Ověříme.

### S8 — Ještě nejsem schválený a regata je za týden
U lodi „Čeká na schválení do poháru“, přihlásit nejde.
- ⚠️ Slepá ulička — stačí „ozvi se rozhodčímu“? Kde je kontakt?

### S9 — Vrátili mi přihlášku k doplnění
Rozhodčí vrátí s důvodem. ⚠️ Kde kapitán důvod uvidí a kde přihlášku opraví?
Tipuju, že na straně kapitána obrazovka chybí.

### S10 — Chci jen jednu regatu na zkoušku, do poháru ne
Na přihlášce poznámka „Domluv se s pořadatelem“; pořadatel ho zapíše ve správě.
Je kontakt na pořadatele vidět? Když se pak rozhodne pro pohár, loď už je
v evidenci → cesta převzetí (S4).

### S11 — Přijedu až na místo, v den regaty
Po rozpravě je přihlašování z webu zavřené; zapíše jen rozhodčí. Text, který
uvidí; postup rozhodčího u stolu (průvodce „Nová loď u stolu“).

### S12 — Telefon, appka a posádka
Stáhne appku, přihlásí se stejným účtem, loď vidí sám. Posádku pozve QR kódem
nebo kódem z Mých lodí. ⚠️ Appka `ucet.tsx:111` ještě nemá „čekáš na schválení“.

### S13 — Zapomněl jsem heslo
Z naší přihlašovací stránky odkaz na stránku účtů. ⚠️ Bez SMTP odkaz
nepřijde — dnes nefunguje.

### S14 — Další sezóna
Na registraci v novém ročníku uvidí svou loď, přihlásí ji klepnutím →
znovu čeká na schválení. Dozví se, že to má udělat?

### Navíc: umístění výzvy „Chceš jet pohár?“
Filip se ptal, proč je až pod ročníkem. Dnes: šedá poznámka (`.poznamka`)
pod nadpisem ročníku nad kalendářem, na Lodích ročníku „Tvoje loď tu chybí?“,
na úvodní stránce nic. Návrh autora: tlačítko v hlavičce ročníku a mezi
odkazy úvodní stránky, dokud ročník neskončil.
