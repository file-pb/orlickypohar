# Vizuální design — kolo 3

## Rozhodnutí a hlas
Rozhodnuté body A–G beru. U E přijímám *po prezenci* místo mého *na místě*:
v mapě stavů to dostane barvu `--stav-vypsany`, na šířku 390 pt to vyjde
stejně.

- **H1: α** (*čeká na zapsání*). Patří do stejné rodiny jako *čeká na
  schválení* v ročníku. V mapě stavů pak tvar „čeká na …“ znamená vždycky
  totéž a obě strany ho čtou stejně. Délka je stejná jako u *nová
  přihláška* (15 a 14 znaků), na 390 pt se tedy rozhoduje slovem, ne
  šířkou.
- **H2: β**. Posádka zůstane vidět jako seznam s úkonem *odebrat*, takže
  novému majiteli nic potichu nezmizí a nemusí nic zvát znovu. Vizuálně
  stačí řádek, který karta lodi už má, nic nového nepřibude. Kapitáni
  a klíče zmizí v téže transakci, tak jak to chce 9-rizika.
- **H3: β** (potvrzení v obrazovce). V kole 2 jsem ustoupil, protože jsem
  to bral jako otázku vzhledu. 1-ergonomie ale v kole 2 přinesl zjištění
  (dojem, neměřeno), že nativní dialog po dobu otevření zastaví
  překreslování hodin. Časomíra je na cílové obrazovce nejtěžší prvek
  a zamrzlé hodiny se na vodě čtou jako chyba aplikace. Měním proto hlas
  zpátky na kolo 1 (`cil.tsx:345,388,422,484`): potvrzení ve tvaru
  `DruheKlepnuti`, předmět na tlačítku, písmo aspoň `--pismo`.
- **H4: α** (schválit před uznáním). Uznané pořadí se nepohne, takže
  pruh uznání nepotřebuje druhý typ řádku o změně. Host bez rozhodnutí
  stojí v bloku Uznání jako podmínka a štítkem *host* ho večer najdu na
  první pohled.
- **H5: α** (do zpětné revize). Věcně je to obor 5-jachting. Z mého pohledu
  to dobře dopadne: jedna lhůta za den znamená na kartě regaty jeden čas
  místo tří, které vypadají stejně.

## Co nesmí spadnout pod stůl
Jedna mapa stavů (slovo + barva, pět významů: čeká na tebe, čeká na
druhého, v pořádku, platí venku, mimo hru) se musí použít i na přihláškách
ročníku, které dnes barvu nemají vůbec (34× šedé *v poháru*, stejné jako
štítek kategorie). Dál platí: červená jen uvnitř druhého klepnutí a plné
tlačítko jen pro hlavní úkon, jinak se z červené a z výplně znovu stane
tapeta.

## Výhrada
Rozvržení na 390 pt (navigační dlaždice nad úkoly, kam se vejde pole
hledání) jsem odvodil z CSS a z HTML přes curl, nikdy jsem ho neviděl
vykreslené. Podepisuju s podmínkou, že po stavbě to Filip ověří na
telefonu, a to i venku na slunci, ne jen výpočtem kontrastu.
