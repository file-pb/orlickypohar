# Kolo 3 — poslední

**Po tomhle kole už žádné nebude.** Neotvírej nic nového — výjimkou je jen
rozpor v číslech. Přečti si cizí posudky kola 2 (`*-kolo2.md`) a tohle.

## Co je po kole 2 rozhodnuté (nehlasuje se; ozvi se jen v *Výhradě*)

1. **Hlavní úkon řádku půjčovní lodi u prezence je *QR na regatu***, po *Na
   místě*, bez formuláře; *Další QR* jedním klepnutím pod QR, ne
   v rozbalovači. *Do appky* (zakládání účtu) z řádku půjčovní lodi
   **zmizí úplně**. Posádka o třech telefonech: 4 klepnutí (dnes 8;
   opravené číslo 1-ergonomie). (1, 3, 5, 7)
2. **Řádek seriálu:** loď a ve druhé řádce **text „půjčovna {jméno}“**, bez
   štítku a bez kormidelníků. **Rozhodlo měření 2-design** na 390 × 844
   proti běžícímu webu: sloupec lodi má na obsah 126 px, pět příjmení
   zabere 281 px a body by zakryla o 160 px. Kdo jel, je o klepnutí dál:
   hlavička zastávky vede do výsledků regaty a buňka zastávky půjčovní lodi
   nese `title`/`aria-label` s kormidelníkem. Seznam *„jeli: …“* patří na
   stránku lodi v Lodích ročníku (nabídka 5-jachting). (2, 4, 5, 9; 7
   ustoupil)
3. **Půjčovna v evidenci:** `Osoba` s názvem firmy, **bez účtu**; do seriálu
   jde přes existující `Prihlaska.MajitelJmeno` (4, 5). Zakládá ji správce
   jedním polem „Název půjčovny“, ne veřejný formulář (jméno + příjmení).
   **Bude-li mít půjčovna účet, dostane roli `Fanousek`, nikdy `Majitel`**
   — i párování e-mailem (3, 5, 9).
4. **Na lodi se značkou nevznikne trvalý přístup žádnou cestou**: server
   nevydá stálý klíč a nevznikne vazba `Kapitan` ani `Posadka` — ze všech
   sedmi cest zápisu, které vyjmenoval 9 (kolo 2, *Nové* 2). Nastavení
   značky v téže transakci uklidí klíče, pozvánky, vazby, připojovací
   kódy a čekající nároky, každé odebrání vazby se zapíše do
   `ZmenaRoleKLodi` s `Nova = null`. U lodi se značkou se **převzetí
   i registrace lodi nájemcem odmítnou** větou. (3, 5, 7, 9)
5. **Kormidelník je u přihlášky půjčovní lodi na regatu povinný**; majitel
   se za něj nedoplní (3, nález 3).
6. **Slévání kormidelníků podle jména** je chyba i mimo půjčovnu (9) —
   **samostatné zadání**, ne podmínka značky. Moderátorovo rozhodnutí:
   jde se do něj první, protože je to vada dneška.
7. **Jméno:** holé „kapitán“ jen pro trvalou roli; „dočasný kapitán“ jen
   pro případ ze ZAVER posádky ř. 243; „půjčená“, „pronájem“, „nájemce“,
   „hostující“, „charter“ na obrazovce ne a do `ZAKAZANE_POSADKA` (4).
8. **Náhradní loď** je samostatné zadání; výchozí stav: body jdou lodi,
   která jela.

## Hlasování

**Hlasují všichni.** U každého bodu jedna věta a hlas. Rovnost rozsekne
moderátor.

### A. Kapitán u půjčovní lodi

- **(a)** kapitán na regatu: QR načtené přihlášeným účtem mu dá vazbu
  s koncem (`ZavodId`, `PlatiDo`) a k ní predikát platnosti na ~15 místech
  čtení (7).
- **(b)** žádný kapitán; nic trvalého nevzniká (1, 3, 5, 9).

### A2. Kdo u (b) vydává další QR na regatu

- **(b1)** jen stůl — 4 klepnutí, rozhodnutí ZAVER posádky ř. 40–41
  („držitel klíče bez účtu ho nevydá“) zůstává.
- **(b2)** **první klíč na regatu od stolu je klíč kormidelníka** (aditivní
  příznak): jen on, jen v okně té regaty, jen pro tutéž loď a do stropu
  počtu, s kontrolou na serveru, vydá další klíče na regatu; 2b ho bere
  jako kapitánův telefon. Mění ZAVER posádky ř. 40–41. (1, 5, 9)
- **(b3)** totéž jako (b2), ale jen kormidelník **s účtem** (3).

Hlas k A2 dej, i když jsi v A pro (a).

### E. Kdo nastaví značku

- **(e1)** nastaví i sundá jen správce ročníku, se záznamem; u první
  regaty lodi bez značky dá pořadatel *QR na regatu* (nic trvalého
  nevznikne) a správci pošle podnět „{loď} vypadá jako půjčovní“ (3, 9).
- **(e2)** nastavit smí i pořadatel u stolu druhým klepnutím; úklid
  klíčů a vazeb proběhne, až ho potvrdí správce; sundat jen správce (1,
  návrat 9).

### G. Věta po konci regaty (jen 4 a 7, ostatní mohou vynechat)

4 chce bez rodu („jsi jel“ by byla první oslovení v mužském rodě), 7 chce
konec ohlásit předem a dát cestu zpátky. **4 a 7: navrhněte každý jedno
znění, které splní obojí**, pro variantu (b). Moderátor vybere.

## Co napsat

Do `docs/konzilium/pujcovni-lod/<tvoje-session>-kolo3.md`, do **60 řádků**:

```markdown
# <obor> — kolo 3

## Rozhodnutí
Jeden řádek na bod: písmeno, hlas, jedna věta proč.

## Co nesmí spadnout pod stůl
Nejvýš dvě věty. Co z tvého oboru se při stavbě zapomene nejsnáz, i když
to není sporné.

## Výhrada
Jen nesouhlas s něčím výš, který chceš mít v závěru i s důvodem. Jinak vynech.
```

Nic necommituj, nesahej na cizí soubory.
