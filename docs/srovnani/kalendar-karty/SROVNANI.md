# Kalendář ročníku v kartách

Schválil Filip 16. 12. 2026 (*„Ano, předej"*) nad obrázky v téhle složce.
Předtím k jednodušším řádkům řekl: *„směr je správný ale my máme nějaký
design u přihlášek, tratí a rozjížděk a ten bych chtěl dodržovat i zde"*.
Staví se jako samostatná změna po NA11 a NA12.

Obrázky jsou složené z `web/app/globals.css` (`rz-*`, `pz-*`). Stavy na
2 až 4 jsou vymyšlené.

![Před sezónou](1-pred-sezonou.png)
![Během sezóny](2-behem-sezony.png)
![Telefon](3-telefon.png)
![Světlý vzhled](4-svetly-vzhled.png)

## Teď a návrh

| Teď | Návrh |
|---|---|
| Nepotvrzené termíny v kartě „na tahu jsi ty" a znovu v seznamu | jen u regat; nad nimi pás *Termíny · potvrzeno N z M* |
| Řádek regaty, pod ním pořadatel, tlačítko a rozbalovač | jedna karta `rz-karta` |
| Datum vpravo | dlaždice vlevo: měsíc, den, den v týdnu |
| Štítek stavu a vedle věta o tomtéž | osa zastávek |
| Úprava termínu a medailonek u každého řádku | *Další úkony* nejbližší regaty, tužka u ostatních |
| *Nová regata* jako rozbalovač mezi seznamy | tlačítko v řádku nadpisu *Další regaty* |

## Karta regaty

**Osa:** Termín → Vypsání → Přihlášky → Závod → Uznání.

| Stav regaty | Kde stojí | Vpravo |
|---|---|---|
| plánovaná | Termín, *nepotvrzený* | *Potvrdit termín*, kdo smí; jinak šedě, na koho se čeká |
| potvrzená | Vypsání, *chybí* | vypsat, kdo smí; jinak *Čeká na vypsání* |
| vypsaná | Přihlášky, *N čekají* | *Vyřídit N přihlášek*, když čekají na něj; jinak šedě |
| v den regaty | Závod, oranžově | *Otevřít regatu* |
| odjetá, neuznaná | Uznání | úkon z *na tahu*, nebo na koho se čeká |
| uznaná | celá zelená | *Uznané* |
| zrušená | osa zrušené rozjížďky | *nekonala se* |

1. **Úkon vpravo bere z téhož výpočtu jako červené číslo**
   (`lib/na-tahu.ts`, DR9-6). Karta ho nepočítá podruhé a nabízí jen to,
   co server pustí. Má-li regata víc úkonů, tlačítko nese první a ostatní
   jsou vidět vedle.
2. **Plné tlačítko má jen nejbližší regata**, ostatní obrys. Zvýrazněný
   rám taky jen ona.
3. **Název vede do okna regaty** jako dnes.
4. **Dlaždice:** čárkovaná je nepotvrzený termín, plná potvrzený, oranžová
   se jede, zelená odjetá, zrušená přeškrtnutá.
5. **Pás termínů** plní zelená podle potvrzených. Zmizí, až jsou potvrzené
   všechny. Vidí ho ten, kdo termíny potvrzuje.
6. **Karta „Ročník · na tahu jsi ty"** zůstává jen pro věci mimo regaty:
   skrytý ročník a lodě k rozhodnutí. Číslo na tabu se počítá beze změny.

## Nesmí vypadnout

Řádek dnes nese i: *nezveřejněno*, *uzavřeno samo*, *přesunuto z*, hlášku
po zápisu u regaty, rozepsaný formulář po chybě, kotvy `#slug`, *Minule*,
víc nejbližších regat naráz, větu pro prázdný ročník a pohled pořadatele
jediné regaty.

## Co se nemění

Odjeté a zrušené zůstávají sbalené, komunitní akce a zveřejnění ročníku
taky. Karty rozjížděk, přihlášek a tratí se nemění: sdílené styly se smějí
rozšířit, ne upravit. Veřejný kalendář a API taky ne.

## Na co pozor

- Pod 900 px si karta v `.rz-seznam` nastavuje vlastní `--c`, takže
  zvýrazněná zastávka zdědí šedou (vidět na obrázku 3). Má být modrá,
  když je na tahu ten, kdo se dívá.
- Na telefonu je seznam dlouhý; karty ostatních regat drž co nejnižší.
- Dvoudenní termín (14.–15.) se v dlaždici nesmí zalomit.
- Další kopii osy nezakládej: osa rozjížďky a trati už jsou dvě.

## Hotovo, když

- čistá funkce skládá obraz karty ze stavu a práv a má testy na každý
  řádek tabulky;
- v prohlížeči sedí před sezónou, v den regaty a po sezóně, na 375 px
  i na šířku, v obou vzhledech, pro rozhodčího i pořadatele jedné regaty;
- karty rozjížděk, přihlášek a tratí vypadají jako předtím.
