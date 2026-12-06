# Ergonomie ovládání — kolo 3

## Rozhodnutí

- **α — hlas 1** (řádek nad formulářem, spodní blok pryč). Člověka s účtem
  řádek nezdrží: *Přihlásit se* se posune na y 449–494 (změřeno vložením
  do DOM, kolo 2), zůstane v prvním okně a správce hesel vyplní pole bez
  klepnutí. Varianta 2 dává tlačítko na y ~660–735. Lišty z F už ho
  nezakrývají, ale v Safari s lištami (okno ~664 pt) je pořád pod přehybem.
- **β — hlas 1** (jedno obrysové tlačítko). Hero má pevných 200 pt a roste
  nahoru přes fotku: jedna cesta zabere 44 pt, dvě 88 pt (vedle sebe se
  nevejdou). Fanouškovi řádek nic neušetří, jeho cíl má cenu 0 (pořadí
  y 409).
- **γ — hlas 1** (pravdivá hláška). U varianty 2 zaplatí **každý nový
  kapitán** přepnutí do pošty a zpět a čekání na mail. To jsou dvě
  přepnutí aplikací, než vůbec uvidí, jestli loď prošla. Ve variantě 1 nic
  navíc. Kdo heslo zná, hlášku neuvidí ani v jedné variantě.
- **δ — hlas 1** (pozvánka telefonu bez účtu), s podmínkou níž. Varianta 2
  z papíru nefunguje: kód s platností 15 minut se nedá vytisknout (3).
  Účet by posádce s iPhonem stejně nedal nic, protože appka je jen pro
  Android.
- **δ, otázka na iPhone — ano, námitka platí i pro web.** Safari na iPhonu
  pozastaví javascript stránky, jakmile zhasne displej nebo se přepne jiná
  aplikace. `watchPosition` pak polohu neposílá. Telefon v kapse během
  několikahodinové regaty tak trasu z webu nezaznamená. Je to známé chování
  iOS, v tomhle běhu jsem ho neměřil. Web místo appky tedy iPhonu pomůže
  ukázat, kde loď je, ale trasu nezaznamená.
- **ζ1 — námitka k provedení, ne ke stropu.** Počet ať jde zvolit na téže
  obrazovce jako vystavení kódu (− 1 +), ne v samostatném nastavení. Jinak
  kapitán, který přibírá tři stálé lidi, kód vystaví a předá třikrát:
  3× klepnutí, 3× ukázat telefon.
- **ζ6 — námitka: k 390 × 844 a 360 × 780 přidat 390 × 664** (Safari
  s lištami). Je to moje podmínka 2 z kola 2. Dnešní záplata prošla ve 844
  a na telefonu ne. Tlačítko v Safari zakryje jeho vlastní lišta, i když
  naše lišty pryč jsou.
- **ζ2–ζ5 bez námitky.**

## Co nesmí spadnout pod stůl

Přihlášení z hlavičky (budoucí *Účet*) musí nést `?kam=` a z úvodu vést
na *Moje lodě*, jinak vracející se kapitán dál platí 4 klepnutí místo 2
(G1). Každá poloha z tohohle běhu je změřená v 844 pt. Po stavbě se musí
přeměřit v nejnižším skutečném okně, ne v tom, ve kterém se navrhovalo.

## Výhrada

K δ: dokud appka není pro iPhone, musí papír u prezence říct, že pozvánka
telefonu je **jen pro Android**. Majitel iPhonu jinak naskenuje, nic se
nestane a za chybu si dá vinu sám. Výhradu chci mít v závěru: bez appky
pro iOS není δ1 cesta pro posádku, jen pro posádku s Androidem.
