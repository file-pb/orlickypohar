# 4-jazyk — kolo 3

## Rozhodnutí a hlas

- **H1: (a).** Filipova věta *„předtím, než otevřu den, jaký je stav, co
  můžu ovlivnit“* popisuje vlastní část dne. Pod jménem „Rozprava“ by se
  příprava schovala za událost, která přichází až po ní. Zastávka navíc
  rozhodčímu nepřidá klepnutí, jen slovo.
- **H2: zdržuji se.** Jazykově jsou obě cesty rovnocenné, pokud tlačítko
  zní v obou místech stejně, **Uznat výsledky**, a věta následku je jen
  jedna.
- **H3: (a).** „Hotovo“ musí platit pro každý den, jinak 1. den skončí na
  zastávce, která se nikdy nerozsvítí. Rozlišení dělá věta, ne zastávka:
  „1. den hotový · zítra rozprava 9:30 · uznání po 2. dni“.
- **H4: zdržuji se.** Jedna podmínka z oboru: kdo fázi počítá, posílá kód.
  Slovo k němu dává web z jednoho místa, aby osa, hlava fáze i „podle čeho“
  mluvily stejně.
- **H5: (a). Ustupuji od svého tvaru dlaždice.** Věta 7-psycholog
  („Uznávám. Žádný protest ani žádost o nápravu nečeká na projednání.“)
  nemá dvojí zápor jako původní věta 5-jachting a je lepší než moje
  „projednané, nebo žádné“, protože nese podmět i odpovědnost. Tlačítko
  pod ní zůstává **Uznat výsledky**. V první osobě je věta, ne tlačítko.
- **H6: (b). Ustupuji.** Když zmizelo tlačítko „Uzavřít den“, nemá slovo
  „uzavřený“ na ose co dělat a vrátilo by význam, který jsme z kódu
  vypustili. Zastávka *Hotovo* a věta „Den je hotový“ jsou jedno slovo pro
  jednu věc, a na vícedenní regatě se skloní stejně („1. den hotový“).

## Co nesmí spadnout pod stůl

Staré věty po zásahu zůstanou v kódu a budou odporovat ose:
- `tracker/[zavod]/page.tsx` ř. 165–167: „Rozprava zapsaná…“ a „Závodní den
  uzavřený. Mezi dny se nesleduje.“
- tlačítko a poznámky v `ZavodniDen`, nápověda a maketa Lodí na vodě.

Při stavbě je přepsat na **Den otevřený** a **Záznam poloh ukončený**.
Počty a jména skládat jednou funkcí: *ze 2 / z 5* a 1 / 2–4 / 5+. Jména
na tahu dávat v prvním pádu za dvojtečkou („Na tahu: Jana Nováková ·
zamknout 2. rozjížďku“), aby se nic neskloňovalo strojem.

## Výhrada

- **K faktům bez námitky.** K pěti zákazům jen tvar věty, stejný jako
  v bráně uznání: „Nejde: regata je zrušená“, „Nejde: regata je 12.–13. 12.,
  dnes je 9. 12.“, „Nejde: výsledky regaty jsou uznané“, „Nejde: den už je
  otevřený (od 8:40)“.
- **Trvá:** žádná zastávka ani věta nesmí tvrdit událost, kterou data
  neznají („Rozprava proběhla“, „všichni v přístavu“). Zastávka se jmenuje
  časem dne a odškrtne ji to, co server opravdu zapsal.
