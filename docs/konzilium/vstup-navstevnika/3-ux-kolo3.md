# UX — kolo 3

## Rozhodnutí

- **α — hlas 1** (řádek nad formulářem, spodní blok zrušit). Kdo účet nemá,
  musí to poznat dřív, než narazí na pole, která vyplnit nemůže. Lidi
  s účtem to stojí ~50 pt posunu, a protože správce hesel vyplní pole sám,
  ani jedno klepnutí navíc.
- **β — hlas 1** (jedno obrysové tlačítko). V kole 2 jsem tvar nechal
  designu a tok platí v obou podobách: cestu fanouška nese živá věta
  a obsah pod ní (pořadí od y ~409), takže druhá cesta v řádku nic nepřidá.
- **γ — hlas 1** (pravdivá hláška). **Proti kolu 2 měním hlas**, protože
  kolo 3 pojmenovalo cenu: u možnosti 2 musí **každý nový kapitán** před
  přihlášením projít mailem. Rozepsaná loď přitom leží jen v cookie
  prohlížeče na 30 min (`odeslat/route.ts:28`). Když mail otevře v jiné
  appce (Gmail má vlastní prohlížeč), loď ztratí a vyplňuje znovu. Možnost 2
  tak přesouvá riziko z mála útočníků na většinu poctivých. Výčet adres
  brzdí limit pokusů a mail majiteli, na kterých se obě možnosti shodují.
- **δ — hlas 2, ale upravená:** papír nese **adresu `/pripojeni`, žádný
  kód**, a větu „Kód ti ukáže kapitán v telefonu“. Účet tedy dál vzniká
  jen z kódu, který kapitán vystaví na místě (jádro A). Proti možnosti 1:
  pozvánka telefonu patří jedné lodi a dnes ji vydává až kapitán po
  schválení (*vstup-kapitana* bod 12). Jeden papír u stolu pro celé pole
  ji nést nemůže, takže by se tiskl papír pro každou loď zvlášť a kdokoli
  od stolu by mohl posílat polohu za cizí loď. Nápis *Přidat se
  k posádce {LOĎ}* od 4-jazyka beru, svůj *do posádky* stahuji.
- **ζ bez námitky.** K ζ2 jen poznámka, ne námitka: tahle podmínka staví
  před limit v Postgresu i mail z γ a ověřovací mail nového účtu posádky.
  Pořadí stavby tedy je: limit → γ a A. Nemá se to číst tak, že A může jít
  dřív.

## Co nesmí spadnout pod stůl

Věta podle toho, odkud člověk přišel (`?kam=`): z `/pripojeni` „kód máme
schovaný“, po založení účtu „účet máš, přihlas se, loď pak odešleme“.
Bez ní obě větve skončí na obecném přihlášení, a z toho se dnes jde
k přihlášce lodi, kterou člověk nemá. A každý prázdný stav (*Moje lodě*
nepřihlášenému, výzva mimo dobu přihlášek) musí říct pravdu a ukázat
další krok, ne slibovat úvod, který nic nenese.

## Výhrada

K γ, pokud by vyhrála možnost 2: stavět ji jen s lodí uloženou na serveru
(čekající záznam z návrhu 9-rizik pro D), ne v cookie. Jinak nový kapitán
s mailem otevřeným v jiném prohlížeči přijde o vyplněnou přihlášku, a to
potichu.
