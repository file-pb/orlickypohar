# 3-ux — kolo 2 (druhý běh)

`S/` = `src/OrlickyPohar.Api/Features/`.

## Kde ustupuju

**S2 — konec dne jsou dva úkony. Moje „jeden“ z kola 1 stálo na špatném
faktu.** Změřeno:
- *Jedeme do přístavu* okno **nezavře, jen ho zkrátí**:
  `S/Zavody/KonecDneSprava.cs:141-150` nastaví `okno.TvrdyKonec =
  ZkracenyKonec(...)`, tedy teď + **90 min**, pokud tvrdý konec nebyl dřív
  (`S/Zavody/KonecDne.cs:101` `RezervaNaNavrat = 90 min`, `:261-262`).
  Záznam tras běží dál, protože lodě se teprve vracejí (komentář `:94-100`:
  „dřív ho uzavře web, až jsou všichni v přístavu“).
- *Uzavřít závodní den* okno zavře hned: `S/Okna/OknaSprava.cs:122-128`
  (`okno.ZavrenoV = ted`).
- Vrácení konce dne do 15 min vrátí okno na původní konec, ale jen pokud ho
  mezitím nezavřel web (`KonecDneSprava.cs:211-216`).
- `ZapisSprava.cs` okno nemění. Čte jen platnost konce dne pro nový start
  (`:674-677`).
- **Z toho:** jsou to dvě různé věci. První zastaví procedury a zamkne
  zápis, sledování přitom doběhne samo nejpozději za 90 min. Druhá zastaví
  sledování hned.
- **Můj návrh:** *Uzavřít závodní den* jako **druhotný** úkon, který se
  ukáže až po *Jedeme do přístavu*. Text: „Sledování doběhne samo v 16:40 —
  všichni v přístavu? Ukončit sledování teď“. Úkon by tak dostal jméno podle
  toho, co dělá (4-jazyk to v prvním běhu navrhl jako *Přestat zaznamenávat
  polohy*). Rozhodčí nemusí nic, pokud nechce.

**S5 — historie trati se smí zahodit kdykoli (přijímám 9-rizika).** Server
drží záznam, na který ukazuje prvek trati, i ten, který stál ve vodě při
přijetí trati (`S/Boje/BojeEndpoints.cs:91-95`, `:100-104`). Poloha bóje
z doby, kdy byla veřejná, tedy zůstane. Trasy lodí jsou jiná tabulka
(`PolohyEndpoints.cs:38`) a úklid bójí na ně nesahá. Doklad k ZPJ 62 a 66
tak nemizí. Podmínka: výčet „co zahodím / co zůstane“ bere maketa z odpovědi
`GET …/boje/uklid`, ne z vlastního počtu.

**S6 — odklad z řádku lodi (přijímám od 1 a 5).** Praxi nechávám
jachtingu. Moje obava byla, že vznikne druhý, jiný odklad. Podmínka: z řádku
lodi se otevře **týž** panel odkladu (stejný úkon, stejný druh fronty,
stejné druhé klepnutí), ne zkratka s vlastním chováním.

## Kde držím

**S1 — syntéza (b) + (c) + (d) a 7-psycholog.**
- (d) jako základ: převzetí jde do fronty s časem klepnutí. Server pak
  rozhodne pořadí, úkony starého velitele po převzetí odmítne a starý
  telefon to ohlásí vibrací.
- (c) jako jediná výjimka pro okamžité troubení: troubí hned jen telefon,
  který potvrdí „jsem na startovním člunu“. Kdo je na téže lodi jako vlajky,
  vidí ostatní. Dva klaksony na různých místech čáry tak nevzniknou.
- (b) pro všechny ostatní: telefon na jiném člunu velí tiše, dokud server
  převzetí nepotvrdí, s větou „domluv se vysílačkou“.
- *Vzít velení zpět* jen v rozbalení (7-psycholog).
- Rámec 3 to neotevírá, jen upřesňuje: server dál uděluje velení a výjimka
  (c) je fyzicky na jednom člunu. Moderátor ať to tak výslovně zapíše.

**S3 — push po novém uznání stejnému publiku jako první uznání.** Kdo dostal
„uznané“, musí dostat i „opravené“. Jinak mu v telefonu zůstane neplatná
zpráva, a to je slepá ulička. Námitku 7-psychologa beru do textu: zpráva
řekne co a proč jednou větou, bez slova „omyl“.

**S4 — otázky k aplikaci: oddíl *Mimo pohár* v Co teď, jen dokud něco
visí.** Mimo počítadlo, tlumeně, pod úkoly. Jinak jen v patě. Samotná pata
je funkce bez cesty: na otázku, která visí, nikdo nenarazí. Tohle už jednou
rozhodlo konzilium 12. 11. (`web/lib/co-smim.ts:361-371`).

**S9 — do odpovědi Miloše bez automatického DNF.** Lodě bez dojezdu zůstanou
bez kódu. Dialog je vyjmenuje: „Vlnka a Tučňák zůstanou bez výsledku —
dopíšeš je večer na webu.“ Kódy v appce dnes zapsat nejdou
(`web/lib/kody.ts:23`), takže varianta „DNF s možností změny“ slibuje změnu
na místě, kde nejde. Loď bez kódu musí blok Uznání ukázat jako nesplněnou
podmínku, aby večer nezapadla.

**S10 — „ano s ověřenou adresou“ je shoda.** Ověření už v modelu je (migrace
`EmailOvereno`). Role čeká žlutě, dokud se adresa neověří. Roli tedy
nedostane první, kdo si na adresu založí účet (9-rizika).

**S11 — data to kryjí jen zčásti.**
- Upozornění „soudíš vlastní rozhodnutí“ data mají: trest nese `UlozilId`
  (`S/Zavody/TrestZaJizdy.cs:88`), zkrácení `ZkratilId`
  (`S/Boje/Trat.cs:120`) a velení je řada záznamů s `UzivatelId`, `OdV`
  a `DoV` (`S/Zavody/Velitel.cs:41-53`). Kdo dal OCS, z toho jde dovodit.
- Formulář *Trest / RDG / Zamítnut / Neplatný* krytí nemá. Protest není
  entita, jen předpona důvodu revize „Rozhodnutí protestu.“
  (`web/lib/protest.ts:10-13`). *Zamítnut* a *Neplatný* nemění zápis, takže
  bez nové entity nemají kam se uložit a strany je neuvidí. Je to nový
  záznam protestu (K2), ne úprava obrazovky. Bez něj formulář slibuje
  oznámení stranám, které nikde nezůstane.

## Kde jsme se shodli
- **S7:** souhlas, je to upřesnění bodu 9, ne jeho otevření. Pohár a regata
  jsou dvě řady stavů. Podmínka: žádné slovo nesmí být v obou řadách, protože
  kapitán uvidí obě na jedné kartě lodi.
- **S8:** přijímám. Doplňuji jen, že bez signálu musí stav na řádku říct
  „posádky zatím nevidí“ (pravidlo 5).
- **Pravidla 1–6 moderátorského zápisu:** souhlas. Pravidla 4 a 5 jsou můj
  nález z kola 1.
- **Nové scénáře:** všechny k rozhodčímu patří. Jedinou výjimkou je
  *kapitán bez appky* (web „co se u regaty změnilo“): patří do role
  kapitána, tady jen jako protějšek.

## Nové, co vylezlo z cizích posudků
1. **Odmítnuté úkony z fronty mizí potichu** (9-rizika,
   `app/src/app/serie/[slug]/zavody/[zavod]/index.tsx:304-312`). Fronta je
   slib „neztratí se“. Odmítnutý úkon proto musí zůstat vidět s větou proč,
   jinak rozhodčí věří, že trest nebo odklad platí.
2. **Přijetí trati není vázané na vyzývací znamení** (5-jachting, R22).
   „Posádky uvidí novou trať hned“ slibuje protějšku něco, co po znamení
   pravidla nepustí (ZPJ 27.1). Obrazovka má po znamení přijetí odmítnout
   větou, ne ho tiše zveřejnit.
3. **Posádka neví, že poznámka z cíle není podání** (7-psycholog, R27).
   Rozhodčí to ví, protějšek ne. Pokud se posádce něco ukáže, tak jen
   „protest podejte na břehu do {lhůta}“.

## Podmínka
1. Každá obrazovka appky, jejíž úkon vidí posádky (trať, zkrácení,
   převzetí, odklad, zrušení), má nakreslený i stav bez signálu.
2. Tabulka zpráv a krytí serverem (pravidla 4 a 5) se do závěru dostanou
   jako podmínka stavby, ne jako doporučení.
