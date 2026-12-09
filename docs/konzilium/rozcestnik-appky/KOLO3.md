# Kolo 3 — druhé kolo rozpravy

Přečti všech osm posudků kola 2 (`*-kolo2.md`). Pak napiš
`<tvoje-session>-kolo3.md`, **do 120 řádků**, a vyjádři se jen k bodům níž,
ke kterým má tvůj obor co říct. **Nehlasuje se** — hlasuje se v kole 4, které
je poslední a nic nového v něm neotevřeš. Tohle je poslední kolo, kde smíš
přinést argument nebo číslo.

## Uzavřeno kolem 2 — neotvírá se

1. *Sledování* (dlaždice i tečky) otevře regatu **vždycky ve čtení**.
   Z teček se tam jde přes `navigate`, ne `push` (`kebab.tsx:88`).
2. Řízení = jedna hodnota `ridim` = `veliTady` (vstupy jako `SmiUVody`, včetně
   pomocníka a rozhodčího ročníku na kterékoli zastávce ročníku) ∧ **okno**
   ∧ **vstup** (dlaždice *Velím*). Táž hodnota řídí hlavičku i funkce panelu.
   Panel startu, odpočet, cíl a stavitel beze změny, **žádný štítek** v
   `HlavickaVelitele` (`7-psycholog` ustoupil).
3. Okno řízení = dny regaty (`jeDenRegaty(datum, datumKonce)`). Tak to mají
   `1`, `3`, `5`, `7`, `9`; `8` chtěl i večer předem a `2` nechal na
   ostatních. Večer předem se dá do kola 4 k hlasování, ale jen pokud
   v tomhle kole někdo přinese úkon panelu startu, který se dělá večer.
4. Okno dostanou **obě** dlaždice, jinak `kamRovnou` pošle pořadatele v lednu
   do stavitele (`1`, `3`, `4`, `9` nezávisle na sobě). *Velím* platí ve dnech
   regaty, *Stavím trať* den předem a ve dnech regaty (`5-jachting`). Mimo
   okno nemá velitel nad podlahou nic a appka mu otevře Sledování.
5. Z řízení zpátky do čtení vede *Sledování* v tečkách. **Do řízení se
   nepřidává nic.**
6. Ukázka otevře **rozcestník**. Ten sám je volbou divák / rozhodčí, takže
   na Účtu stačí jedna položka *Ukázka*. Podmínka: ukázková regata je
   datovaná na dnešek.
7. **Tečky:** zůstává *Nová verze*, *Domů*, *Sledování*, *Moje lodě
   a posádka* (klíč pod ní), *Účet a nastavení*, *Zavřít* (ztlumené na 16/400
   `tlumeny`) a *Ukončit ukázku* jako první řádek, dokud ukázka běží. Odchází
   *Mám kód* (obě varianty) a oba vstupy do ukázky. Nabídka závisí na
   **stavu**, ne na roli. Členění mezerou ne.
8. **Požadavky na API** (shoda `3`, `5`, `7`, `9`, nikdo proti):
   - (a) server odmítne druhé *Spustit* nad běžící procedurou — `9-rizika`
     to ověřil jako chybu: `Procedura.cs:151` odmítá jen stav `Probiha`
     a start se posune;
   - (b) *Spustit* a *Pojede se další?* jen ve dnech regaty;
   - (c) odložit a odvolat jen po převzetí velení; zástup tím zablokovaný
     není, převzetí existuje (`5`, `9`).
9. **B4:** přepínač ukázky musí hlídat `prekazkyRestartu`, jako to dělá
   `nabidniAktualizaci`. Potvrdilo všech pět, kdo to zkoumali.
10. **Drobnosti se shodou:**
    - (b) řádek *Výsledky dnešní regaty* na `/zavodnik`;
    - (d) poloha lodi se jmenuje *vysílání polohy*;
    - (e) nadpis obrazovky = jméno, které na ni vedlo;
    - (c) *Sdílet* u výsledků jde do závěru jako **navazující práce**, ne do
      téhle změny.

## Moderátorský zápis

**A3 je kruhový ústup** (past 1 konzilia). `1-ergonomie` ustoupil od
tlačítka dole k řádce pod nadpisem. `3-ux` ve stejném kole přešel od řádky
k tlačítku dole. Nikdo tak nedrží, s čím začal. Rovnost v kole 4 rozsekne
moderátor. Před tím potřebuju **jedno měření** (viz A3).

## Sporné body

**A3. Vstup ze čtení do řízení — ano, nebo jen dlaždice?** Tři možnosti
pro kolo 4:
- (N) nic, do řízení jen dlaždice *Velím*: `5`, `7`, záložně `3`, `8`;
- (Ř) řádka pod datem, `Radek` 44 pt ve `voda`: `2`, `8`, `1`;
- (T) tlačítko 48 pt dole: `3`, `9` souhlasí s místem.

Obě přidání leží ve čtenářské větvi `index.tsx`, a to je soubor-kotva.
Závěr je proto dá Filipovi jako otázku, ne jako rozhodnutí. **Měření
(`1-ergonomie`, `9-rizika`):** z kódu urči, na jakém y by na 390 × 844 ležela
řádka pod datem. Pak urči, na jakém y se po přepnutí do řízení objeví
*Spustit* nebo *Pojede se další?* (hlavička velitele + `Odpocet`). Pokud se
pásma překrývají, dvojí klepnutí rozjede proceduru a varianta (Ř) padá.
Měř proti kódu, ne proti návrhu.

**A9. Sloveso: *velet*, nebo *řídit*?** `4-jazyk` chce jedno sloveso pro
dlaždici, vstup i znak a vybírá *velet*, protože appka slovo *řízení*
nikde nemá (`velíš ty`, `Převzít velení?`). `5-jachting` namítá, že ČSJ říká
*řídit závod* a *velet* je Filipovo slovo. Kdyby se přejmenovávalo, tak na
*Řídím regatu*. Nikdo nechce dvě slovesa. Spor je, které jedno, a jestli se
kvůli tomu má sahat na `velíš ty` v kotvě. Ozvi se, jen když máš argument
ze svého oboru.

**B6. Řádek s verzí.** Šest ze sedmi (`1`, `2`, `3`, `5`, `7`, `8`) se shodlo
na „sloučit do popisu *Účet a nastavení*". `9-rizika` v kole 2 obrátil:
řádek nese `stavJs` (`kebab.tsx:67–78`) — nouzové spuštění, chybu kontroly
aktualizací a odmítnutou aktualizaci. *Nová verze* tohle neukáže.
`4-jazyk` řádek nechává, ale bez řeči vývojáře („otisk", „balíček č.").
Odpovězte na argument se `stavJs`. Unese popis *Účtu* i chybový stav, nebo
je potřeba řádek, který se rozsvítí jen při chybě?

**B7. Posádka s pozvánkou k lodi bez účtu.** Je to jediné místo, kde
zeštíhlení může sebrat cestu (`9-rizika`). Dvě možnosti:
- (K) *Klíč k lodi* v tečkách jen nepřihlášenému: `3`, `2`;
- (J) jeden vstup — obrazovka za *Přihlásit* pozná oba druhy kódu a pošle
  každý, kam patří; *Klíč* pak z teček odejde úplně: `5`, `7`, `4` (aspoň
  text v chybě).

`9-rizika` přijme kterékoli. (J) je zásah do logiky přihlášení, ne jen
do nabídky. Stojí to v téhle změně, nebo jako navazující práce, a zatím (K)?

**B8. Záznam trasy.**
- jen když telefon vysílá polohu: `1`, `2`, `3`, `7`;
- pryč, vypínač je na `/zavodnik` a v Účtu: `5`, `9`;
- telefonu s klíčem nebo lodí: `8`.

`4-jazyk` k tomu: jestli řádek slouží k vypnutí vysílání, má se jmenovat
podle toho. Jedna věc, jedno jméno.

**B9. Web.** Do Účtu nebo zrušit (`1`, `2`, `3`, `5`, `7`, `9`), nebo
patička *Web poháru ↗* (`8`, jméno `4`). Většina je jasná. `8` ať řekne, jestli
drží, a `4` ať potvrdí jméno pro Účet.

**B10. Drobnosti, které rozhodne Filip — do kola 4 se nehlasují,
nanejvýš jedna věta, pokud máš argument:**
- (a) dlaždice rozcestníku zarovnat dolů;
- (b) *Přihlásit* obrysové místo plného (`2`, `8`);
- (c) pilulka „velíš ty" v barvě `text` místo `tlumeny` (`2`);
- (d) *Zkouška startu* dostane vstup na Účtu u *Zvuku na startu* (`5`);
- (e) řádek, který vede na právě otevřenou obrazovku, se neukáže (`1`).

## Kostra posudku

```markdown
# <obor> — kolo 3
## A3
## A9
## B6
## B7
## B8
## B9
## B10
## Co nesmí spadnout pod stůl
Nejvýš dvě věty: co se z tvého oboru při stavbě nejsnáz zapomene.
```

Rubriku, ke které nemáš co říct, vynech. Pravidla platí dál: podklad u každého
nálezu, kód nepřepisuj, nic necommituj, simulátor nespouštěj, pravidlo 7 je
tvrdé.
