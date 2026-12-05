# Bezpečnostní analytik a risk manager — kolo 1 (druhý běh)

`S/` = `src/OrlickyPohar.Api/Features/`, `A/` = `app/src/`. Makety jsem četl
jako text a ověřoval proti kódu. Závěr prvního běhu beru, jak je.

## Co je dobře
1. **Druhé klepnutí říká, co zmizí a co zůstane, a nabízí vratnou cestu**:
   *Odhlásit* vedle *Smazat* (R06-M-Smazat), odebrání průjezdu vedle bóje
   (R34-M-OdebratZVody), „Byla to jiná loď“ (R25-A-VzitZpet).
2. **Předání (R03-M-PredaniPotvrdit) plní bod 4 doslova**: jmenuje, kdo
   ztratí přístup, kolik klíčů padne, „celé naráz, nebo vůbec“, kdo a kdy.
3. **Zástup (R14-T-Zastoupit, -PoradatelRano) říká předem, co pořadatel
   nesmí.** Sedí na `pokryti/api.md` 1b, takže ho ráno nezaskočí server.
4. **Nepravdy z dneška nahrazuje pravda**: DNF jmenovitě (R10-A-Ukoncit
   proti `A/…/cil.tsx:770`); „nové otevření = další den“ (R08-T-Uzavrit,
   sedí na `S/Okna/OknaSprava.cs:95`).
5. **Fronta je vidět**: „čeká na odeslání (N)“ a čas klepnutí na každé
   obrazovce vody (R24–R26). To brání tichému selhání.

## Co chybí ve scénářích
- **Odškrtnutý pomocník a jeho fronta.** Server ověřuje pomocníka podle
  stavu *teď* (`S/Zavody/PomocniciSprava.cs:62-65`: `DoV == null`), ne
  podle času klepnutí. Dojezdy zapsané ve 13:55 bez signálu dorazí ve
  14:05, po odškrtnutí ve 14:00, server je odmítne a ztratí se. Totéž
  udělá „večer pomoc sama skončí“ (R19-T-Pomocnik).
- **Ztracený telefon rozhodčího** s platným přihlášením (velení i správa).
  R29 řeší jen klíč lodi; „odhlásit všechna zařízení“ jsem v `S/` nenašel
  (grep `Relace|OdhlasVse`).
- **Dva velitelé bez signálu**: starý ještě odloží, nový už spustí, oba
  úkony čekají ve frontě. R23 kreslí jen převzetí. `OPONENTURA` říká
  „platí velitelův čas“, scénář na to chybí.

## Co je špatně v návrhu

- **R24 — Odklad a nový čas se rozejdou i se signálem; fronta pod maketou
  „jeden úkon“ neunese.** Ověřeno v kódu klientu i serveru (scénář píše
  „neověřeno“). `zadej` odklad jen uloží a vrátí se
  (`A/…/[zavod]/index.tsx:615-617,274-280`). `odpocet.tsx:1032-1033` pak
  pošle nový čas **přímo** (`index.tsx:391-395`), ale odklad odejde až
  v efektu po vykreslení (`:284-319`). Čas tak dorazí první a odklad ho
  smaže (`StartV = null`, `S/Zavody/Procedura.cs:190`, `ZapisSprava.cs:774`).
  Na serveru zůstane rozjížďka bez startu a posádky nemají odpočet. Dál
  dnešní fronta procedury drží jen **jeden** úkon a další ho přepíše
  (přiznává to `ZapisSprava.cs:779-783`); R24-A-Zruseni přitom drží odklad
  i zrušení zároveň. `A/lib/outbox.ts` je víc-položková, ale „stojí se po
  druzích“ (`:26-32`), takže různé druhy nedodrží pořadí.
  **Návrh:** odklad s časem jako jedno tělo; všechny úkony jedné rozjížďky
  do `outbox` pod **jedním druhem na rozjížďku**; `cekajici-start.ts` zrušit.

- **R19/R26 — Pomocník smí na serveru víc, než mu maketa slibuje.**
  R19-A-PomocnikCil píše „Start, odklad, tresty ani konec dne nejdou“,
  R26: „Rozjížďku ukončí Miloš K.“. Pomocník ale projde `SmiUVodyAsync`
  (`S/Zavody/VysledkyEndpoints.cs:848-869`, `Pomocnik.cs:120-121`), a tím
  převzetím velení (`:431`), procedurou, startem i koncem
  (`:118,132,156,164`). Scénář: dobrovolník na jeden den klepne tři
  minuty před startem *Převzít velení* a hlavní startér přestane troubit.
  Dnes ho chrání jen to, že appka pomocníkovi cíl nenabídne, a to maketa
  ruší. **Návrh:** pomocník na den smí jen dojezdy a kódy v cíli. Velení,
  procedura, start a konec zůstanou na serveru jen rozhodčímu a
  pořadateli. Konec platnosti (`DoV`) vynutí server, ne text.

- **R15 — Role pro e-mail, který se nepřihlásil, dá pořadatele komukoli.**
  Sám web píše, že nepotvrzený účet „mohl založit kdokoliv“
  (`web/app/sprava/[serie]/prihlasky/page.tsx:296-301`). Role čekající na
  adresu (R15-M-Odebrat, „jana.kos@… čeká na přihlášení“) připadne
  prvnímu, kdo si na ni založí účet. **Návrh:** zapnout až s ověřeným
  e-mailem.

- **R23 — Ovládání velitele nevázané na regatu (`A/lib/role.ts:48-51`)
  s frontou zhorší.** `veliNekde` stačí jedno oprávnění kdekoli a zapne
  všechny úkony panelu (`index.tsx:695-711`). Dnes server odmítne po
  klepnutí. S frontou poběží odpočet a klakson na cizí regatě lokálně
  a odmítnutí se tiše zahodí (`index.tsx:304-312`). **Návrh:** nabízet podle
  pravidla serveru (rozhodčí *toho* ročníku, pořadatel nebo pomocník
  *té* regaty, správce), opsaného do `co-smim`.

- **R24 — „Rozjížďka se nedá obnovit“ (R24-A-ZruseniPotvrzeni) platí na
  vodě, v datech ne.** Server vrátí zrušenou rozjížďku jako návrh
  (`S/Zavody/Workflow.cs:198-200,215-219`) a R32-M-Vyradit to nabízí.
  Dvě makety si odporují. **Návrh:** „Na vodě to vzít zpět nejde; večer ji
  v zápisu vrátit lze, jen s dojezdy.“ Červená ve druhém klepnutí zůstává.

- **R25 — Vzetí trestu zpět bez signálu slibuje záznam i jeho vyjmutí.**
  Maketa říká, že „v záznamu zůstane… komise uvidí“, a zároveň, že
  vzetí zpět trest „jen vyjme z fronty“. Vyjmutý trest server neuvidí.
  **Návrh:** odeslat oba úkony v pořadí, trest a pak vzetí zpět.

- **R28 — „Převést dojezd a smazat“ je jedno tlačítko, ale dvě operace.**
  Pokud smazání projde a převod ne, dojezd zmizí s lodí (smazání odnese
  loď i osobu, `prihlasky/[zavod]/page.tsx:718-740`). **Návrh:** jeden
  endpoint, celé, nebo nic.

- **R34 — Maketa slibuje zahodit, co server drží.** R34-M-ZahoditHistorii
  zahazuje „12 starých poloh z přestavby návětrné“. Server ale drží každý
  záznam, který stál ve vodě při přijetí trati
  (`S/Boje/BojeEndpoints.cs:88-104`). **Návrh:** výčet brát z odpovědi
  serveru (`UklidDto`).

- **R15 — „Zapíše se: odebral…“ nemá kam**: tvrdé `Remove` bez stopy
  (`S/Sprava/OpravneniSprava.cs:261`). Stavět s druhým klepnutím.

- **R31-T-Stahnout — „Zprávy neodešly“** platí až po bodu 6 uznání (`VysledkySprava.cs:410-433`).

- **Fronta bez signálu — co z 19 úkonů (`pokryti/appka.md` oddíl 4).**
  Do fronty patří úkon, u kterého pravidlo počítá s časem klepnutí a jeho
  ztráta je tichá.
  - **Do fronty, jeden druh na rozjížďku:** čas startu s odkladem
    (U4, U7), OCS a odčinění (U10, U11), tresty a vykonání (U12–U14),
    zrušení (U15), C, M a jejich odvolání (U22–U24), ukončení (U32),
    zkrácení S (nové), převzetí velení (U21) s pravidlem pro dva velitele.
  - **Přímo, s viditelným „neodesláno“:** trať, tedy hlásit hotovo,
    přijmout, vrátit a odemknout (U45–U48). Přijetí bez signálu by mohlo
    zveřejnit trať, kterou mezitím někdo přestavěl. Přímo schválně
    zůstávají ohlásit rozjížďku (U3) a vrátit konec dne (U19); přihlášení
    (U51) frontou poslat nejde.
  - Co server ve frontě odmítne, musí telefon ohlásit vibrací a větou,
    ne tiše zahodit (`index.tsx:304-312`).

## Zařízení
- **Odškrtnutí pomocníka** potřebuje T, maketa chybí. **R29 klíč natrvalo** v appce s druhým klepnutím: správně. Server to
  pustí i pořadateli (`S/Klice/KliceEndpoints.cs:138-141`), věta platí
  pro oba.

## Otázky z maket
- **Po 3:** nad uznanou regatou server vyřazení odmítne, takže náhled
  je projekce. Věta má říct „po uznání se pohne“.
- **Po 4:** ne povinně. Přijetí trati z domova bez pohledu na vodu je
  slepé razítko, horší než neveřejná trať. Správce jen vědomě a na místě.
- **Po 5:** není třeba čekat. Co bylo veřejné, drží server sám
  (`BojeEndpoints.cs:93-95`); zbytek nejsou doklady. Výčet ze serveru.
- **Den 1:** ano, vzetí zpět je záznam; bez signálu odeslat oba úkony.
- **Den 2:** ano, pod druhem své rozjížďky. **Den 9:** viz R28.
- **Den 3:** ano. Server řadí podle času klepnutí, úkony starého velitele
  po převzetí odmítne a starý telefon to ohlásí vibrací (R23-A-Ztraceno).
- **Den 4:** řádek se jménem stačí. Přijetí je vratné a přestavba odjetou
  trať nepřepíše (`web/…/boje/[zavod]/stav-trati.tsx:170-172`). Zápis
  „postavil i přijal tentýž“ ale do dat, ne jen na obrazovku.
- **Den 6:** zrušení do fronty ano; N nad A s koncem dne v jednom druhém
  klepnutí ano, protože věta konec dne jmenuje.
- **Den 7:** souhlas, ale jen se zákazem na serveru (nález Pomocník).
- **Před 3:** role na e-mail jen s ověřením adresy. Vypsání a pomocník
  patří regatě a zůstanou; zápis kdo a kdy odebral.
- **Před 6:** po stažení nesmí sama začít platit verze 1, mohla nést
  totéž. Platí, až rozhodčí výslovně vyvěsí nebo oživí.
- **Před 7:** ano, s podmínkami z nálezu Pomocník: jen cíl, `DoV` na
  serveru, fronta podle času klepnutí.

## Čeho se nedotýkám
Cíle, kontrast, rozvržení (1, 2), slova (4), ZPJ u vlajek a zkrácení (5),
co vidí veřejnost (8). Rozhodnutí závěru prvního běhu neotvírám.
