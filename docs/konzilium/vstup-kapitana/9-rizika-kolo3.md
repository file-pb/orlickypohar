# Bezpečnost a rizika — kolo 3

## Rozhodnutí

- **α — hlas 2** (jeden formulář, loď nahoře, mezikrok jen při shodě). Riziko je u obou
  variant stejné, pokud platí dvě věci: mezikrok má stejný limit na IP jako odeslání a vyplněná
  pole jdou do httpOnly cookie, ne do adresy (J9). Dvoukrok přidá všem klepnutí a jistotu nepřidá.
- **δ — hlas 2** (S4 rozhodčí i pořadatel, S5 jen rozhodčí). Od kola 2 ustupuji ke 3-ux. V S5
  se bere loď skutečnému účtu, takže spor je tu pravděpodobný. Řešit ho má ten, kdo lidi zná
  a jako jediný smí *Vrátit předání*. Pořadatel místo tlačítka uvidí jednu větu, nový pojem
  nepřibude.
- **ε — ano, výjimka stačí, s jednou podmínkou.** Připojit posádku kódem jde i během čekání.
  Zámek „až po schválení“ ale musí platit pro vydání klíče komukoli, i posádce. Dnes smí klíč
  vydat i posádka (`KliceSprava.cs:60–63`), takže by člověk připojený během čekání vyrobil
  telefon, který posílá polohu za neschválenou loď.
- **ζ kormidelník — později.** Průchod bez něj projde, pořadatel to opraví u prezence. Když se
  postaví teď, tak jen jako text nebo osoba bez účtu, nikdy párováním jménem na osobu s účtem
  (`PrihlaskySprava.cs:609`).
- **ζ přejmenování a plachta rozhodčím — později.** S6 projde jako nová loď. Až bude hotová
  historie majitele a jména podle ročníku (podmínka pro B), přejmenování s historií bude
  levné a bezpečné. Před ní by přepsalo jméno i ve starých výsledcích.

## Co nesmí spadnout pod stůl

Při *Předat a schválit* se musí v téže transakci zneplatnit klíče zrušených majitelů a kapitánů
a zapsat předchozí majitel. Bez toho prodaná loď dál posílá polohu za cizí telefony a *Vrátit
předání* nemá co vrátit. Antispam (limit na IP včetně mezikroku, past bez JS, strop tří čekajících
lodí na účet) musí být nasazený dřív, než výzva vyjde na úvod a do menu.
