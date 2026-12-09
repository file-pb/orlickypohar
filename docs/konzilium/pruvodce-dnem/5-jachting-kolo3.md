# 5-jachting — kolo 3

## Rozhodnutí a hlas

- **H1 — (a).** Příprava má vlastní pravidlové věci (vypsání podle ZPJ 25.1,
  směrnice, trať) a jiného hráče na tahu (pořadatele). Kdyby visely pod
  Rozpravou, svítila by zastávka, kterou ještě nikdo nemá dělat.
- **H2 — (b).** U uznání musí být na očích všechno, o čem rozhodčí podle
  pravidel rozhoduje: lhůta, rozjížďky a doklady k projednání
  (`brana.tsx:280`). To je brána. Jedno klepnutí za den je levná cena za to,
  že úkon s prohlášením o protestech má jedno místo.
- **H3 — (a), ustupuju.** I rozhodčí bere den jako hotový, když za ten den
  uplynula lhůta a nic nečeká na projednání. Pivo po prvním dni je
  legitimní. Podmínka: Hotovo dne se odvozuje z **lhůty za ten den**, ne
  z lhůty celé regaty (`Uznani.cs:174-175`). Věta nese „uznání po 2. dni“.
- **H4 — (b).** Lhůta, zámek listiny a brána jsou pravidlové hranice, které
  vynucuje server. Fáze, která o nich mluví, má mít stejný zdroj.
  S (a) se smířím jen tehdy, když web čte hranice z `podminky`
  a sám je nepočítá.
- **H5 — (a).** Úkon je prohlášení sám o sobě. Zaškrtávátko přidá klepnutí
  bez právního účinku navíc, protože odpovědnost rozhodčího je stejná.
  Uznání je navíc vratné.
- **H6 — (b).** „Uzavřený“ už v kódu znamená zavřené okno poloh. Kolo 2 to
  slovo z dne vyndalo, ať se nevrací.

## Co nesmí spadnout pod stůl

Ať se v průvodci ani na jednom místě neobjeví „vše vyřízeno“ podle lhůty.
Aplikace o protestech neví, takže to říká jen prohlášení rozhodčího
v *Uznat*. Druhá věc: lhůta se počítá **po dnech**, jinak H3 (a) rozsvítí
Hotovo prvního dne bez lhůty.

## Výhrada

**Fakta k potvrzení: souhlas, ±1 den beru zpět.** 9-rizika má pravdu:
24hodinovka přetéká koncem okna (okno trvá až 36 h), ne začátkem dne.
Z pravidel k tomu žádný protiargument nemám. Datum závodu stanoví vypsání
(J1), a regata přesunutá na jiný den je **změna vypsání**. Ta se má propsat
do termínu dřív, než se otevře den. Blokace mimo `Datum…DatumKonce` tedy
vede ke správnému pořadí úkonů a pravidla nedusí. Jediná poznámka z kódu:
`DatumKonce` je nepovinné (`Zavod.cs:333`), takže server bere
`DatumKonce ?? Datum`. Vícedenní regata, která konec vyplněný nemá, si tím
zablokuje druhý den. Příprava na to proto musí upozornit („regata má 1 den;
jede se i zítra?“). Seznam 1–5 platí.

**Zkrácení lhůty** ve tvaru „všechny lodě se vzdaly protestu“ trvá. Jiný tvar
pravidla nekryjí: lhůtu dává směrnice a zkrátit ji nesmí nikdo (ZPJ 90.2(c)).
