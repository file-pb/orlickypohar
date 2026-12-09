# 3-ux — kolo 3

## Rozhodnutí a hlas

- **H1 — (b).** Přípravu i Rozpravu odškrtne tentýž doklad, otevřené okno
  (2-design). Dva kruhy, které se vždy překlopí naráz, jsou zastávka bez
  informace, a ta jde proti „co nejvíc jasné". Kontroly přípravy jako
  dlaždice pod Rozpravou řeknou totéž bez dalšího kruhu.
- **H2 — (b).** Druhé klepnutí *Uznat* potřebuje celou bránu (dlaždice,
  zkrácení, prohlášení). Kopie v průvodci by byla druhé místo s vlastními
  texty a podmínkami, a jedno z nich zastará. Jedno klepnutí za den je
  levnější než dvě pravdy.
- **H3 — (a).** Den, který skončil a nic nevisí, má být vidět jako hotový,
  jinak se rozhodčí večer prvního dne vrací k počítači pro jistotu. Věta ale
  musí jmenovat, co zbývá regatě („uznání po 2. dni"), aby „hotový" neznělo
  jako hotová regata.
- **H4 — (a).** Pravidlové hranice (kontroly, `smi*`, lhůta, zámek listiny)
  vrací v obou variantách server, takže námitka 5-jachting o druhém výpočtu
  hranice na (a) nedopadá. Web skládá jen to, která zastávka svítí, a to se
  dá postavit hned a bez změny API. Endpoint fáze může přijít později,
  až ji bude chtít i druhý klient.
- **H5 — (a).** Zaškrtávátko je krok navíc, který se po třetím dni
  proklikává bez čtení. Věta stvrzená samotným úkonem stojí méně a znamená
  totéž.
- **H6 — (b).** Slovo „uzavřený" jsme v kole 2 z průvodce vyřadili, protože
  dnes znamená zavření záznamu poloh. Poslední zastávka ho nesmí vrátit.

## Co nesmí spadnout pod stůl

Každá karta, na kterou průvodce vede (brána, karta rozjížďky, přihlášky,
trať), dostane *Zpět na den*, jinak se z průvodce stane rozcestník, ze
kterého se nikdo nevrací. Odvození fáze v `lib/den-regaty.ts` potřebuje
sabotážní zkoušku: když chybí kterákoli složka, musí vyjít „neznámo",
ne dřívější fáze.

## Výhrada

Fakta k otevření dne (body 1–5) potvrzuji. Protiargument z kódu nemám.
Jen k bodu 5: souběh (`OknaSprava.cs:87-107`, `CountAsync + 1` bez zámku)
nevyřeší kontrola „okno už běží" sama. Potřebuje `ZamekRegaty` jako u konce
dne (9-rizika, kolo 1, bod 9), jinak dvě klepnutí naráz kontrolou projdou
obě.
