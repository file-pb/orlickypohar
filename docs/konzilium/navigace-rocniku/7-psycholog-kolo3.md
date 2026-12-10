# 7-psycholog — kolo 3

## Rozhodnutí

- **H1 — (b) pata okna regaty.** Push o přesunu závodu, který se už jel, se
  vzít zpátky nedá (9-rizika, `KalendarSprava.cs:440–467`). Kdo opravuje
  překlep, nečeká, že tím rozešle zprávu celému ročníku. Takový úkon nesmí
  ležet na řádku seznamu, jen v okně té jedné regaty a s větou následku.
- **H2 — (a) obrysové tlačítko na řádku.** Lednová dávka je jedna práce v jedné
  souvislosti. Osmkrát odejít do okna a vrátit se znamená osmkrát hledat, kde
  jsem v seznamu skončil, a právě tam se regata vynechá.
- **H3 — (a) přestěhovat, model nechat.** Dvě změny naráz (kde tlačítko je
  a co „vypsáno" znamená) člověku sloučí dvě nejistoty do jedné. Pak nepozná,
  co se změnilo. Svázání s dokumentem ať přijde samo, po sezóně.
- **H4 — (a) poslední krok Dne regaty.** Den regaty je jízdní řád a jeho
  poslední krok dává tečku: „hotovo, můžu domů". Odkaz pryč do paty tu tečku
  bere a pod únavou večer se na odkaz neklepne. Protože je krok nevratný, má
  větu následku jako ostatní nevratné úkony.
- **H5 — (b) *Lodě ročníku*, krátce *Lodě*.** Nadpis nic netvrdí o stavu
  lodí. Stav nese oddíl a řádek, takže se čekající loď nezapočítá omylem.
  Proti (a) nic zásadního nemám, na 390 px se kreslí *Lodě* tak jako tak.
- **H6 — (b) *Regaty*.** Stará záložka slibovala seznam regat a *Regaty* ho
  dodají v témže tvaru. *Co teď* mimo závodní den výsledky nemá a druhá
  regata víkendu tam úkol nedostane (`page.tsx:271–274`). Přistát tam, kde
  hledaná věc není, se čte jako „zmizelo", a to je přesně ta ztráta důvěry,
  kterou má sloučení nezpůsobit.

## Co nesmí spadnout pod stůl

Hláška o odmítnutém zápisu musí přežít přesměrování (zkouška ve
`web/testy/`). Každý zavřený oddíl musí nést v nadpisu počet, „Uznané
a zrušené regaty (n)". Horní část nad ním musí mít prázdný stav s větou
(3-ux), jinak se po přestavbě všechno schované čte jako smazané.
