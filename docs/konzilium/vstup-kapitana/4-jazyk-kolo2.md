# názvosloví a čeština — kolo 2

## Kde ustupuju
- **D — mezistav „správa řekne pravdu" stahuji.** Pravdivá věta nechá slepou uličku.
  Do doby opravy beru 3-ux: *Vrátit* ze správy vyndat. Cíl je oprava, viz D níž.
- **Hláška u známé lodi** (`RegistraceLodi.cs:105–107`), kterou jsem v kole 1 chválil:
  „odliš ji v názvu, třeba číslem plachty" radí zkreslit jméno z trupu (5-jachting 4).
  Nově: „Jestli jde o jinou loď se stejným jménem, napiš číslo plachty — rozhodčí je
  od sebe rozliší."

## Kde držím
**F — jeden slovník.** Odpověď 5-jachting (kolo 1): stůl v den regaty je
**prezence** („zápis u stolu při prezenci", jejich bod Co je dobře). Tím se
„registrace" uvolní, jenže ji drží právní text souhlasu („u registrace požádat",
`prihlaska/page.tsx:233`, verze 3). Proto ji do kapitánova toku nevracím:

| Co | Podstatné jméno | Sloveso / tlačítko |
|---|---|---|
| vstup do poháru | **přihláška do poháru 2027** | *Přihlásit loď do poháru 2027* |
| regata | **přihláška na regatu** | *Přihlásit {loď} na {regatu}* |
| úkon pořadatele u regaty | stav **zapsaná** | *Zapsat do startovní listiny* |
| na místě | **prezence** | *Potvrdit prezenci* |
| úkon rozhodčího | schválení / vrácení / odmítnutí | *Schválit*, *Vrátit k doplnění*, *Odmítnout* |
| účet | — | *Založit účet* |

- **Rok místo „ročníku"** držím proti 8-pr („do ročníku 2027"). „Ročník" je slovo
  správy, nováček zná „pohár" (z FB „Orlik Cup", z Milošovy zprávy). Jméno pohár × série
  čeká na Miloše (8-pr 7). **Je-li „série", platí „přihláška do série 2027"** —
  proto ať je to jedna konstanta, ne dvacet řetězců.
- **„Potvrdit" jen pro prezenci a e-mail** (shoda s J1). Převzetí: kapitán *žádá
  o převzetí*, rozhodčí *předá*. Kategorie: *potvrdí, nebo změní*.
- **Krátká adresa `/registrace`: ano.** Adresa není text na obrazovce; stránka za ní
  je *Přihláška do poháru 2027*. Jedno slovo navíc na vstupu je levnější než
  „registrace" ve dvou významech uvnitř webu.
- **„Chceš jet pohár?"** nechávám (hovorové, krátké); ustoupím, řekne-li 5-jachting jinak.

**H — do pošty o e-mailu mlčet.** Držím se 7-psycholog, s doplňky z 9-rizika:
- *Do pošty:* pole „E-mail — ať se ti rozhodčí může ozvat"; žádná zmínka o odkazu.
  Zapomenuté heslo: „Zapomněl jsi heslo? Napiš rozhodčímu ({jméno}, {telefon}),
  obnoví ti přístup, až tě pozná." Ve správě místo štítku u každého
  („účet mohl založit kdokoliv", `prihlasky/page.tsx:309`) jedna věta nad frontou:
  „Pošta zatím nechodí, e-mail nikdo nepotvrdil. Schval jen toho, koho znáš nebo komu
  jsi zavolal." U řádku telefon jako odkaz (3-ux).
- *Po poště:* „Poslali jsme odkaz na {e-mail}. Klepni na něj — rozhodčí přihlášku
  uvidí potom. Nepřišel do 10 minut? *Poslat znovu* · *Opravit adresu*." Stav kapitána:
  „Čeká, až potvrdíš e-mail" (jiná věta než „čeká na rozhodčího", jinak čeká na
  sebe a neví to). Po obnově staré lodi věta o e-mailu nikdy.

## Kde jsme se shodli
- **A:** jedno místo, *Moje lodě*, ne „Moje přihlášky" — druhá stránka je druhý
  pojem. Paletu 2-design beru, slova k ní:

| Model | Kapitán čte | Doplněk |
|---|---|---|
| Ceka | **čeká na rozhodčího** od {datum} | „nic nemusíš" (7-psycholog) |
| KDoplneni | **vráceno — doplň** | důvod doslova, *Poslat znovu* |
| Schvalena | **v poháru 2027** | *Přihlásit na {nejbližší regatu}* |
| Odmitnuta | **nepřijato** | důvod doslova, kontakt |
| Deaktivovana | **pozastaveno rozhodčím** | kontakt |

  Kostra *Moje lodě* podle úkolů (pořadí oddílů):
  1. **Moje lodě** — karta lodi: jméno, plachta, řádek stavu z tabulky, jeden hlavní úkon.
  2. **Kdo se mnou jezdí** — jeden seznam lidí; u člověka „má appku" / „telefon posílá
     polohu, naposled {čas}". Jedno tlačítko **Přidat do posádky**; pod ním dvě
     věty dřív, než se klepne: „Má účet u poháru → dostane kód, platí čtvrt hodiny."
     „Nemá účet → pošli mu odkaz do telefonu." Slova *kód* a *pozvánka* se
     neobjeví jako nadpisy, jen jako výsledek.
  3. **Čeká na tebe** — žádosti o připojení (*Přijmout do posádky* / *Zamítnout*).
     **Moje žádosti** — převzetí „čeká na rozhodčího" (J7).
  4. **Výjimky** dole a v `details`: *Odebrat z posádky*, *Vypnout telefon*.
  Z obrazovky pryč: *nárok*, *vazba*, *klíč*, *požadavek* (model, připomínka 2).
  U převzetí, je-li jedním úkonem (C), **jeden řádek**: „Převzetí a přihláška do poháru
  2027: čeká na rozhodčího" — dvě čekání, která rozhodne jedno klepnutí, nejsou dvě řádky.
- **D:** postavit opravu. Kapitán smí změnit, co sám navrhl: **kategorii, typ,
  telefon**. Název a plachtu jen poznámkou pro rozhodčího (5-jachting 4) —
  pole „Co se změnilo (jméno, plachta)". Správa pak pravdivě: „Kapitán uvidí důvod
  v Mých lodích a pošle přihlášku znovu."
- **J — souhlasím se vším.** J1 je můj. J3: „výsledky z minulých let zůstanou u lodi".
  J17: úřední název je „průkaz způsobilosti k vedení malého plavidla" (5-jachting 13) —
  opravit spolu s „je-li vyžadován", obojí je verze souhlasu, tedy jen s Milošem.

## Nové, co vylezlo z cizích posudků
- **Slovník test by spadl na cizích návrzích:** 3-ux navrhuje „*ověř* telefonem"
  (3-ux 5), plán píše „ověření e-mailu". `slovnik.test.ts:112` zakazuje „ověř-"
  v `web/` a `app/src`. Do textu „zavolej mu", „potvrď e-mail".
- **3-ux navrhuje položku menu „Registrace lodi", 1-ergonomie „Zaregistrovat loď",
  8-pr „Přihlas loď do ročníku 2027", 2-design „Přihlásit loď do poháru 2027".**
  Čtyři obory, čtyři jména pro tytéž dveře. Podle F: *Přihlásit loď do poháru 2027*.
- **„Požadavek"** ve správě regaty (`web/lib/prihlasky.ts:49–52`) je model; → „**nová přihláška**".
- **Slib času** (7-psycholog „obvykle do X dnů") jen se skutečným číslem od Miloše, jinak lež.
- **Věta následku převzetí** (9-rizika 2): „FAR STAR III přejde na účet Jana Nováka.
  Petr Svoboda a jeho posádka k ní ztratí přístup, telefony přestanou posílat polohu."
- **První věta registrace** (8-pr 4) ano, ve slovníku: „Loď přihlásíš do poháru
  jednou za rok a pak ji na každou regatu přihlásíš jedním klepnutím. Napoprvé ji
  schvaluje rozhodčí."

## Use case kapitána z mého oboru
**UC-J1 Nováček přihlásí novou loď (S2), do pošty.** Start: úvod, tlačítko.
1. Úvod → *Přihlásit loď do poháru 2027* (1 K).
2. *Přihláška do poháru 2027*: věta z 8-pr; „Koupil jsi loď, která už pohár jela?
   Napiš její jméno, formulář ji pozná." Pole; tlačítko *Založit účet a přihlásit loď*.
3. Konec: „**Hotovo, loď čeká na rozhodčího.** Až ji schválí, uvidíš v Mých lodích
   *v poháru 2027* a tlačítko na nejbližší regatu. Kategorii potvrdí, nebo změní."
   *Moje lodě* (plné) · *Stáhnout appku*.
4. *Moje lodě*: „FAR STAR · čeká na rozhodčího od 5. 12. · nic nemusíš."
Konec: ví, kde je, na koho čeká a kam se podívat. Pojmy: 2.

**UC-J2 Vrácená přihláška (S9).** Start: *Moje lodě*.
1. Karta: „**vráceno — doplň**. Rozhodčí píše: *„Napiš typ lodi, podle něj určím
   kategorii."*" → *Doplnit* (1 K).
2. Formulář předvyplněný, důvod nahoře; kategorie, typ, telefon; pole *Co se změnilo*.
   *Poslat znovu rozhodčímu*.
3. Karta: „čeká na rozhodčího od 7. 12."; rozhodčí ji má zpátky ve frontě. 2 K, bez telefonátu.

## Podmínka
1. **Slovník z F na jednom místě dřív, než se přepíše jediný text** — a rozšířit
   `slovnik.test.ts` o kapitánovy texty („zaregistr-", „do ročníku"), jinak se jména
   rozjedou zpátky při první opravě.
2. **Kontakt do „ozvi se" určí Filip** (čí, veřejně, nebo jen přihlášenému). Bez něj
   žádná hláška s „ozvi se" nevznikne; radši „Rozhodčí se ti ozve na {e-mail}".
