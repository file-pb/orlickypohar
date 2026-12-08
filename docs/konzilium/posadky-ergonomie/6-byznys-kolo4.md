# 6-byznys — kolo 4

## Rozhodnutí a hlas

- **α: 1.** Uplatnit stojí 3–5 h nad přesměrováním (kolo 3). Proti tomu
  stojí 8–10 kroků a navíc vada, kterou našel 3-ux: přesměrovaný člověk
  s účtem spotřebuje místo ve stropu nových účtů (`KodySprava.cs`
  ř. 123–125, 184). Tím je varianta 2 dražší, než jsem počítal.
- **β: 2.** Ustupuju od kroku 3. Cena je v obou variantách stejná
  (stěhování do správy lodi 2–3 h). Krok 3b jde hned po kroku 3. S textem
  „Kód do stálé posádky“ je mezera krátká a málo škodí. Kapitánova cesta
  u stolu zůstane, dokud na totéž místo nepřijde náhrada.
- **δ: zdržuji se.** Obě varianty jsou jen text za stejnou cenu, takže
  z mého oboru je to jedno.
- **ε: 1.** Je levnější (1–2 h proti 3–5 h). Při 0–3 lidech na regatu
  stojí každá další osoba jedno klepnutí. Jednorázový QR přitom chrání
  trasu, kterou řídí klíč.
- **ζ: 1.** Vícedenní regata existuje: FxCK Cancer 14.–15. 8. 2027
  (moderátor, `data/2027-kalendar.json`). Za 2–4 h tak bez tlačítka hrozí
  trasa za cizí loď celý druhý den. Provedení jako vratné vypnutí
  posílání (3-ux) beru, cena se tím nemění.
- **η: 1.** Doplňky z KOLO4 do pořadí z kola 3 sedí a dialog F už tam
  je v kroku 0. Dva doplňky od 4-jazyka:
  - pole přihlášky v kroku 4 bere jméno ze slovníku z kroku 0;
  - test na holé „ročník“ jde do kroku 0 až po opravě „Ročník {rok}“
    v `menu.tsx` ř. 82.

## Co nesmí spadnout pod stůl

Kroky 0 a 1 (22–43 h, odhad) samy odstraní každou nepravdu v rozhraní.
Proto je nesmí předběhnout zajímavější klíč na regatu, ani kdyby se
kroky 2–3 zdály naléhavější. Před krokem 0 ať se pustí jeden dotaz na
produkční databázi: kolik vazeb `Posadka` nemá žádný klíč. Na tom čísle
stojí, jak spěchá krok 1.
