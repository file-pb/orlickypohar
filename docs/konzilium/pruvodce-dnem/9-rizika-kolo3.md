# 9-rizika — kolo 3

## Rozhodnutí a hlas

- **H1: a.** Upozornění před rozpravou potřebují vlastní místo. Visí-li dlaždice pod
  Rozpravou, stojí přímo nad jediným nevratným tlačítkem dne a ruka je čte až
  v druhém klepnutí.
- **H2: a, s podmínkou.** Uznání jde vzít zpět (`UznaniSprava.cs:228`), takže riziko
  je nízké. Podmínka: brána se do průvodce **přestěhuje jako táž komponenta**
  (`brana.tsx`) a z karty Rozjížďky tlačítko *Uznat* zmizí. Kdyby zůstalo i tam, byla
  by to dvě místa a hlasuji b.
- **H3: a.** Věta „uznání po 2. dni“ je pravdivá, *Hotovo* dne netvrdí nic o regatě.
  Riziko „regata končí“ omylem v 1. den kryje rozpor os, ne tahle zastávka.
- **H4: a.** Brána a práva z API, fáze z jednoho modulu s testem rozporu os. API pole
  pro fázi lze doplnit později a obraz se nezmění (2-design).
- **H5: a.** Zaškrtávátko se za týden odklikává naslepo a nic nedokládá. Věta stvrzená
  úkonem ano, ale **musí se uložit do historie uznání** (`UdalostUznani`, `UznaniSprava.cs:242`).
  Jinak po sporu není doklad, že ji rozhodčí viděl.
- **H6: b.** „Uzavřený“ jsme právě vyřadili jako slovo pro okno a záznam poloh.
  Vrátit ho na poslední zastávku znovu míchá dva významy.

## Co nesmí spadnout pod stůl

Brána otevření dne a vrácení do 15 min patří na **server**, ne do webu, jinak je to
druhé Z3. Druhé klepnutí *Otevřít den* jmenuje startovní listinu jako první zámek.
K tomu dvě sabotážní zkoušky: chybějící skupina v `…/uznani` musí ukázat „neznámo“
(dnes ✓, `brana.tsx:42-44`) a složka, která nepřijde, nesmí rozsvítit *Hotovo*.

## Výhrada

**Fakta k potvrzení, body 1–4 platí.** Bod 2 upřesňuji: „nevypsaná“ znamená stav
mimo `Vypsany` a `Odjety`. Odjetou regatu brána pustit musí, protože „jezdit se na
odjeté regatě dá i tak“ (`KonecDneSprava.cs:177`) a automat ani *Jedeme do přístavu*
s „regata končí“ druhý den neruší. Bod 3 bez ±1: okno začíná rozpravou v den regaty
a 24hodinovka přetéká koncem (`Uzavirani.cs:52-54`). Bod 4 (uznaná) platí, cesta ven
je vzít uznání zpět, a to je vratné.

**Bod 5 v seznamu nesouhlasí s kódem a s tím, co jsem navrhl.** „Okno už běží“
nemá být brána. Druhá rozprava dnes **záměrně vrací běžící okno** a chybu nehlásí
(`OknaSprava.cs:66-69, 87-88`: „na vodě se klikne dvakrát častěji, než se neklikne
vůbec“). Brána by z dvojího klepnutí udělala chybovou hlášku a uprostřed dne by
zmátla. Můj bod 9 z kola 1 je jiná věc: souběh dvou požadavků naráz
(`CountAsync + 1` bez zámku, `OknaSprava.cs:87-107`, neunikátní index
`AppDbContext.cs:672`). Oprava je `ZamekRegaty` kolem otevření, stejně jako u konce
dne (`KonecDneSprava.cs:29-30`), a druhé volání dál vrací běžící okno. 3-ux to
v kole 2 (ř. 63-64) citoval jako bránu, a to je omyl. Navrhuji bod 5 ze seznamu
vyškrtnout a do závěru zapsat zámek.

**Trvá:** číslo dne bere průvodce z kalendáře (`Datum…DatumKonce`), ne z `okno.Den`
(`OknaSprava.cs:95`). Vrácení otevřeného dne počítadlo sice opraví, ale okno zavřené
a znovu otevřené týž den ho posune pořád.
