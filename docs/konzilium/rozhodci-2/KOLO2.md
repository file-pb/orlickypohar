# Kolo 2 — sporné body (druhý běh, rozhodčí)

Přečti **všech osm posudků kola 1** (`*-kolo1.md` v tomto adresáři). Pak
u každého sporného bodu, který se tvého oboru týká: **držím / ustupuju**
a proč. Do 120 řádků, do `<session>-kolo2.md`. Nic nepřepisuj, necommituj.
Nové věci jen tehdy, když vylezly z cizích posudků. Kolo 3 je poslední.

## Moderátorský zápis — vada makety, ne spor

Tohle se **opraví v maketách po konziliu** a v kole 2 se o tom nediskutuje
(kdo s opravou nesouhlasí, napíše jednu větu):

- kontrast: výstraha #c98a12 jako písmo (2,95:1), šeď tmavé sady ve světlé
  appce (2,37–2,56), obrysy ovládacích prvků pod 3:1, písmo 10 px (2-design);
- paleta appky mimo `theme.ts` — makety přejdou na tokeny appky (2-design);
- dvě kostry monitoru a tři hlavičky telefonu — **závazná kostra M = levý
  sloupec autorů 1 a 2**, hlavička telefonu podle autora 1 (2-design, 4-jazyk);
- cíl R10/R26: dlaždice *Na trati* na pevném místě nahoře, dojeté pod nimi,
  jako dnešní appka (1-ergonomie);
- *‹ panel* 18 px → spodní přepínač *Start · Cíl* 56 px (1-ergonomie);
- veřejný pruh uznání s podpisem „Uznal Miloš K.“ podle `uznani-pruh.ts`
  (8-pr); vzorový důvod bez jména volajícího (8-pr);
- předvyplněná věta výzvy v R12-M-Souhrn pryč (7-psycholog);
- texty: „Miloš K. tě zastoupil“ obráceně, „Eva Malá zaškrtla Miloš K.“,
  *Schválit Luna 2*, *ověř*, „fixovaná“, *Prezence:* → *Potvrdit prezenci*,
  1. osoba v R08 (4-jazyk); 720° = „porušení přednosti · část 2“ (5-jachting).

**Pravidla, která z toho plynou a beru je jako shodu** (námitka jednou větou):
1. Potvrzení nevratného úkonu nesmí ležet v ploše prvního klepnutí; na to
   místo patří *Zpět, nechat …* (1-ergonomie; hlídat skriptem).
2. Kontakt u čekající věci je na T tlačítko *Zavolat {jméno}* ≥ 44 px,
   řádkový odkaz jen na M (1, 2).
3. Červená jen ve druhém klepnutí; plná výplň jen u prvního úkolu (2).
4. Jedna **tabulka zpráv navenek** (událost · komu · kanál · text · věta proč),
   hlídaná testem jako slovník; žádná maketa nesmí slíbit zprávu mimo ni
   (3-ux, 8-pr). Pokyn v appce posádky ≠ push.
5. Server musí krýt, co obrazovka slibuje: trest/OCS/vzetí zpět podle času
   klepnutí i po ukončení rozjížďky, vzetí zpět jako záznam (3-ux, 9-rizika);
   pomocník na den smí jen dojezdy a kódy, velení/start/konec jen rozhodčí
   a pořadatel, `DoV` vynutí server a ověřuje podle času klepnutí (9-rizika);
   ovládání velitele podle práv k **té** regatě (9-rizika); odklad s časem
   a nová loď s dojezdem jako jedno tělo (9-rizika, 3-ux).
6. Zrušená rozjížďka: věta „Na vodě to vzít zpět nejde; večer ji vrátit
   lze, jen s dojezdy“ (4, 9).

## Sporné body

**S1 — Převzetí velení bez signálu a klakson (R23).** Na stole:
(a) maketa: nový telefon troubí hned po klepnutí;
(b) 3-ux: fronta ano, troubení až po potvrzení serverem, do té doby
    vysílačka (jinak se otevírá Rámec 3, `OPONENTURA-ROZHODCI.md:600-604`);
(c) 5-jachting: troubí jen telefon na **startovním** člunu, jinak velí tiše;
(d) 9-rizika: server řadí podle času klepnutí, úkony starého velitele po
    převzetí odmítne a starý telefon to ohlásí vibrací.
7-psycholog: *Vzít velení zpět* schovat do rozbalení s větou „jen po domluvě
vysílačkou“. **Vyjádři se, které kombinace se držíš.** (b), (c) a (d) se
nevylučují — jestli je to syntéza, řekni to.

**S2 — Jeden, nebo dva úkony konce dne (R8, Den 5).** 1, 2, 5 chtějí dva
(*Jedeme do přístavu* = konec procedur, *Uzavřít závodní den* = sledování
poloh). 3-ux: jeden, protože konec dne už den uzavírá (`api.md` ř. 97).
**Je to otázka faktu — 3-ux a 9-rizika: změřte v kódu** (`KonecDne.cs`,
`Okna/OknaSprava.cs`), co přesně udělá *Jedeme do přístavu* se sledováním
poloh a oknem. Ostatní hlasují až podle čísla v kole 3.

**S3 — Push po novém uznání (R13, Po 2):** všem odběratelům poháru (3-ux,
8-pr: stejné publikum jako první uznání, pořadí poháru se hne všem) × jen
kapitánům lodí regaty (7-psycholog: oprava rozeslaná všem zesiluje dojem
omylu). Drž nebo ustup.

**S4 — Otázky k aplikaci (R35, Po 7):** tlumený oddíl *Mimo pohár* pod
úkoly, mimo počítadlo (1, 3, 7) × jen v patě okna (2-design).

**S5 — Kdy smí zahodit historii trati (R34, Po 5):** až po uznání / po lhůtě
pro změny bodování (3-ux, 5-jachting: doklad k ZPJ 62, 66) × kdykoli, server
drží, co bylo veřejné (9-rizika, `BojeEndpoints.cs:88-104`). **5 a 9:
shodněte se, co je doklad** — trasa lodí, nebo poloha bóje?

**S6 — Odklad z řádku lodi, která se nehlásí (R29, Den 10):** ano (1, 5) ×
ne, odklad je úkon komise, ne reakce na jednu loď (3-ux).

**S7 — Slovník poháru (4-jazyk, nález 1).** Bod 9 závěru dal *čeká na
zapsání / zapsaná* přihlášce **na regatu**. 4-jazyk: pohár má vlastní řadu
*čeká na schválení · v poháru · vrácená k doplnění · odmítnutá ·
deaktivovaná*. Je to upřesnění bodu 9, ne jeho otevření? **2-design, 3-ux,
8-pr:** souhlas, nebo námitka. 2-design: zapadá to do mapy pěti stavů
(tvůj nález 4: pohár a regata jako dvě řady)?

**S8 — Zrušení a odklad podle stavu rozjížďky (R24, 5-jachting nález 1).**
Syntéza na stole: před startem *Odložit* (AP · AP nad H · AP nad A = jedeme
do přístavu), po startu *Zrušit* (N · N nad H · N nad A); vlajka
**nepředvybraná** a jmenovaná na červeném tlačítku (1-ergonomie); nápis
se řídí volbou konce dne (7-psycholog); čas stažení AP a vyzývací znamení
na řádku (5). **Přijímáš? Co chybí?**

**S9 — DNF při ukončení (R10, 5-jachting nález 2).** DNF bez projednání jen
s časovým oknem v PS (ZPJ 35, A5.1); jinak dialog u každé lodi DNF → DNS /
DNC. Okno je otázka pro Miloše. **Do té doby:** dialog bez automatického DNF
(lodě zůstanou bez kódu), nebo DNF s výčtem a možností změny? 3, 7, 9 se
vyjádřete.

**S10 — Role na e-mail, který se nepřihlásil (R15, Před 3):** 3-ux ano
(dnes slepá ulička) × 9-rizika jen s ověřenou adresou. Je *ano s ověřenou
adresou* shoda?

**S11 — Rozhodnutí protestu (R11, 5-jachting nález 6) a soudce ve vlastní
věci (7-psycholog).** Formulář *Trest / Náprava (RDG) / Zamítnut / Neplatný*
a upozornění, když rozhodčí soudí žádost o nápravu proti vlastnímu
rozhodnutí (OCS, zkrácení). 3-ux a 9-rizika: má to krytí v datech?

## Nové scénáře, které kolo 1 přineslo — doplní moderátor

Vícedenní regata (den 2) · regata zrušená ráno · konec sezóny a předání
správci · rozhodčí závodí nebo soudí svůj klub · náprava proti rozhodnutí
rozhodčího · „uznám zítra“ · ztracený telefon rozhodčího · dva velitelé
bez signálu · odškrtnutý pomocník s frontou · přípravná vlajka P/I/Z/U/černá
· OCS loď se vrátila · protest komise a RDG · Y (vesty) · vyloučení z regaty
· co uvidí kapitán po zamítnutí předání a odmítnutí do poháru · kapitán
bez appky (web „co se u regaty změnilo“) · porovnání zápisů dvou
zapisovatelů · start další skupiny a cíl předchozí na jednom telefonu.

**Chybějící zařízení, doplní moderátor:** světlý web (T), tmavá appka (A),
R7 na M, R11/R12/R13 na T, R29 na T, odškrtnutí pomocníka na T.

Kdo má proti zařazení některého námitku, nebo vidí, že něco z toho
**nepatří** k rozhodčímu, napiš jednu větu.

## Stavba posudku kola 2

```markdown
# <obor> — kolo 2
## Kde ustupuju
## Kde držím
## Kde jsme se shodli
## Nové, co vylezlo z cizích posudků
## Podmínka   (co musí platit, abys závěr podepsal)
```
