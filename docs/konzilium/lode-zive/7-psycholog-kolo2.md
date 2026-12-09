# 7-psycholog — kolo 2

## Kde ustupuju

**B — „zdravé lodě nevypisovat" jen napůl.** Ustupuji 2-design: flotila
**všech** lodiček jako jeden obrázek nahoře je v pořádku, protože se nečte,
ale vidí se. Celé pole přehlédne člověk jedním pohledem a pracovní paměť ho
nestojí nic. Držím ale, že **jménem** se vypisují jen lodě, na které se čeká.
To má i shoda 1, takže spor už je jen o slovech. Listina všech lodí může být
pod tím, sbalená.

## Kde držím

**A — výstražný stav je jeden a jmenuje se podle toho, co víme.**
- Výstražný je **jen** stav, který podle 9-rizika značí možnou nouzi: *loď měla
  v tomto okně polohu, teď mlčí a nemá dojezd ani kód*. Proč jen jeden: lidé
  si zvyknou na každý signál, který se opakuje a pak se ukáže jako planý. Pět
  „poplachových" stavů z toho, že telefon zůstal v autě, naučí rozhodčího
  sloupec nečíst. Až pak přijde skutečná nouze, přehlédne ji.
- K otázce 9-rizika *„nezačne se přehlížet i ten jeden?"*: začne, když bude
  častý a planý. Proti tomu pomůžou dvě věci, ne jedna. (1) Práh podle
  jachtingové praxe, ne podle odesílacího okna. (2) Výstraha sama nese **důkaz,
  podle kterého se dá jednat**: „naposled 11:42 u 3, před 9 min". Rozhodčí pak
  nezkoumá, *jestli* tomu věřit, ale rovnou *co dělat*. Signál, který hned říká,
  kde hledat, se neignoruje tak snadno jako holé „mlčí".
- Jména: klidné stavy pojmenovat podle zařízení, jak navrhuje 5-jachting
  (*tracker mlčí 4 min*, *bez telefonu*, *odepnuto*), aby bylo jasné, že
  nevíme, ne že je problém. Jen výstražný stav má za podmět loď, protože
  jedině tam může jít o loď. Krátké „mlčí" od 4-jazyk se hodí do souhrnu, na
  řádek s časem pak „tracker mlčí".
- 2-design: přeškrtnutá lodička je nejsilnější tvar, takže patří jen
  výstražnému stavu. Klidné mlčení nechat ztlumené jako dnes
  (`globals.css` ř. 5238). Jinak se silný tvar opotřebuje na telefonu v kapse.

**E — druhé klepnutí u rozpravy: ano.** Důvod není nebezpečí na vodě, ale
odpovědnost. Rozpravou člověk přijímá rozhodnutí o nastavení, které pak
nejde rozšířit, a dnes nevidí, co přijímá: neuložená změna se ztratí
a zamkne se výchozí nastavení (9-rizika nález 9, `page.tsx` ř. 247–262
vs. ř. 324–373). Tak by pak hájil něco, co vědomě nevybral. Druhé klepnutí
s větou „Zamkne se: posádky jen sebe, ven nic, od 8:40 se sbírají polohy"
z toho dělá vědomé rozhodnutí. Argument 1-ergonomie „v klidu na břehu"
mluví spíš pro: v klidu stojí druhé klepnutí dvě vteřiny. Druhé klepnutí si
lidé odklikávají naslepo, když je ho všude moc. Tady by ho měly dva úkony
tahu za den (rozprava a uzavření) a oba jsou nevratné. To ho neopotřebuje.

**B — „v přístavu" a „všichni venku" jako výrok obrazovky ne.** K otázce
5-jachting: obrazovka nikdy nesmí napsat „všichni jsou v přístavu". Regata
přístav nezná (5-jachting sám) a i se známým přístavem je to výrok GPS,
ne člověka. Kdo zavře den nad zelenou větou, přenese odpovědnost na
obrazovku, a ta ji nést neumí. Nejvýš smí napsat **„podle trackeru: na vodě
nikdo, mlčí 1 (Vlna, naposled u 3)"**. Rozhodnutí a podpis zůstanou člověku
a jeho kontrolní listině. Minimum pro první obrazovku při 390 pt je pak:
počet pole, výstražné lodě jménem, klidné problémy počtem (mlčí / bez
telefonu) a stáří snímku. Skupiny „u startu / na trati" až pod tím. Sedm
skupin naráz je víc, než se dá přečíst jedním pohledem. Skupiny s nulou
skrýt.

## Kde jsme se shodli

Body 1–10 shody beru celé. Za svůj obor zdůrazňuji bod 6 (zamrzlé stáří)
a bod 8 (uzavření s větou z dat): oba jsou o tom, že obrazovka nesmí tvrdit
víc, než ví.

Ke zbytku jednou větou:
- **C:** Poznámka moderátora mou pozici posiluje. Ať `/snimek` skládá polohy,
  klíče i dojezdy, protože jeden řádek lodi se dvěma různými stářími (poloha
  5 s, baterie z rána) je horší než řádek bez baterie. Stáří musí na řádku
  platit pro všechno, co na něm je.
- **D:** „Kde" na řádku nechat jen jako vztah k trati (5-jachting). Azimut
  od startu je další věc k převádění v hlavě a mapa ho odpoví líp.
- **F:** S 9-rizika: odebrání klíče z obrazovky dne vypustit. U odepnutí
  ukázat, že platí i dál, jinak člověk čeká jiný výsledek, než nastane.
- **G:** Jedno jméno všude. Na volbě mezi návrhy mi nezáleží, jen ať se
  nestřídají čtyři.

## Nové, co vylezlo z cizích posudků

1. **Dvě protichůdné věty jsou horší než jedna stará** (3-ux: nahoře „Okno
   regaty neběží", o 1 000 px níž „Zaznamenává se"). Stará data člověk
   obvykle odhalí. Když si dvě věty odporují, přestane věřit obojímu,
   i té pravdivé. Proto u všeho, co se načetlo jednou, nestačí „načteno 9:12".
   Údaj, který má živý protějšek (stav okna), se má brát jen ze živého zdroje.
2. **Uzavření stojí na místě, kde ráno byla rozprava** (1-ergonomie). Ruka si
   pamatuje místo, ne nápis: kdo ráno klepl na rozpravu, klepne tam
   i odpoledne. Druhé klepnutí u uzavření (shoda 8) to chytí, jen ať jeho
   rozbalovač stojí jinak než tlačítko rozpravy (jiné sloveso i předmět).
3. **„Ztratila se" jde v první stavbě zčásti i bez API.** Snímek nese
   `oknoOd` (`zive.tsx` ř. 148) a `casGps` každé lodi. Takže „měla polohu
   v tomto okně a teď je `Nedostupna`" zjistí web sám. Chybí jen „nemá
   dojezd ani kód", a to podle bodu C může doplnit `/snimek`. Dokud nedoteče,
   ať výstraha říká „mlčí od 11:42 po poloze na vodě", ne „ztratila se".
4. **Odepnutí platí napořád a obrazovka říká, že je vratné** (9-rizika nález
   5, `page.tsx` ř. 176). Pořadatel si myslí, že vypnul telefon na dnešek.
   Na příští zastávce pak loď „mlčí" a nikdo neví proč. To je přesně ten
   planý poplach, který otupí výstražný stav z bodu A.

## Podmínka

Revize obstojí jen tehdy, když obrazovka nikdy netvrdí víc, než data vědí.
Stáří je vidět vždycky a u všeho, výstražný stav je jen jeden, a „všichni
jsou venku nebo v přístavu" zůstává výrokem člověka, ne obrazovky.
