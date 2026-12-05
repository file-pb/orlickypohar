# Dodatek — kolo 3 (poslední)

Neotvírej nic nového.

## Kolo 2 uzavřelo — už neřešte
- **A:** u stolu primárně **sken lístku „Ukaž u stolu“** (systémový foťák →
  řádek lodi, ~2 K); na téže obrazovce záloha: hledání podle plachty/jména
  a seznam čekajících. Lístek nese jen číslo přihlášky nebo krátký kód na
  dnešní regatu, **sám nic neotevře** (oprávnění dává přihlášení pořadatele),
  nikdy na něm není kód k appce; řádek ukáže fotku/znak lodi a konec telefonu.
  Lístek: tmavé na světlém, displej nezhasíná, kód ve stejném písmu jako
  v řádku pořadatele.
- **B:** jedno plné tlačítko **Potvrdit prezenci** pro všechny lodě; nad ním
  řádek ze serveru, co navíc udělá (nová: schválí do poháru 2027 v [kategorie▾]
  a zapíše · schválená: zapíše · přihlášená: jen prezence); *zaplaceno*
  ve stejném formuláři, výchozí nezaškrtnuté; kde server nepustí (rozhodčí,
  S5) věta „rozhoduje rozhodčí ({jméno})“ místo tlačítka. Cíl: nová ≤ 20 s +
  peníze, známá ≤ 8 s + peníze, pořadatel nic nepíše.
- **D:** pozvánka nahoře na *Sledování* a na *Mám kód* (jednomyslně), ne
  dlaždice nad podlahou.
- **E:** obojí — pípnutí „Poloha dorazila“ kapitánovi mimo stůl (primární),
  rozhodčí na rozpravě seznam lodí bez polohy; stůl na polohu nikdy nečeká.
- **Nová loď u stolu:** schválena s navrženou kategorií; rozhodčí ji smí změnit
  do rozpravy, potom ne. **Zápis bez telefonu:** loď bez účtu, k druhému kraji
  stolu; doma přihláška tu loď **přivítá** a vede na převzetí, rozhodčí vidí
  „zapsal u stolu {pořadatel} {datum}“ (ne „už v evidenci“).
- **Po prezenci** kapitán vidí na svém telefonu „{loď} — zapsaná, prezence
  potvrzena“.
- **G:** do Filipova rozhodnutí o iPhonu jen varianta „appka pro iPhone není“
  — na konci přihlášky, ne na ceduli; nikde „stáhni appku“ bez ohledu na telefon.
- **Před nasazením:** změřit stůl stopkami s pěti lidmi; ověřit signál/Wi-Fi
  v klubovně; vyzkoušet ceduli a lístek třemi telefony.

## α. Párování appky — kruhový ústup
3-ux a 1-ergonomie stáhli holý `orlickypohar://…?kod=` a přešli na „vždy
začíná v appce“ (8-pr taky); 9-rizika mezitím ustoupil a připustil start
z webu přes ověřený odkaz. Nikdo nedrží původní pozici.
1. **Vždy začíná v appce:** auth session (`openAuthSessionAsync`) → web →
   návrat s kódem vázaným na tajemství appky. UC7 z QR: po instalaci
   *Přihlásit se* → web už zná sezení → *Přihlásit appku jako {jméno}* (2 K).
2. **Obojí:** z appky jako 1 **a k tomu** z webu tlačítko *Otevřít v appce*
   na **ověřený https odkaz** (Android App Links / iOS Universal Links,
   `…/napojeni?kod=`), 1 K; bez appky skončí na stránce `/napojeni`.
**Hlasují:** 1, 3, 8, 9. Rovnost rozsekne moderátor.

## β. Převzetí u stolu
9-rizika a 5-jachting: **u stolu se majitel nikdy nemění** — loď se zapíše
na dnešní regatu tak, jak je v evidenci, kupec jede jako kormidelník,
převzetí (S4 i S5) rozhodne rozhodčí mimo stůl. 3-ux v kole 2: S4 smí
pořadatel předat, když dosavadní majitel stojí vedle / zvedne telefon.
**3-ux:** držíš, nebo ustupuješ? **5, 9:** jedna věta.

## Co napsat
`dodatek-1/<session>-kolo3.md`, do **50 řádků**: Rozhodnutí (jen kde jsi
jmenovaný) · **Co nesmí spadnout pod stůl** (nejvýš dvě věty, všichni) ·
Výhrada (jen když nesouhlasíš).
