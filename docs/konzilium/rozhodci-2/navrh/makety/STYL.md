# Styl maket rozhodčího (druhý běh, po konziliu)

Každá obrazovka = jeden soubor `<RNN>-<zařízení>-<krátce>.dc.html` v tomto adresáři.
Kostra souboru: doctype, `<script src="./support.js">`, `<x-dc><helmet><style>`, jeden
kořenový `<div>` s pevnou šířkou a výškou, na konci `<script type="text/x-dc" data-dc-script
data-props='{"$preview":{"width":W,"height":H}}'>` s `class Component extends DCLogic {
renderVals(){return {};} }`. Výška kořene a `$preview.height` musí sedět na skutečný obsah.
Jen inline styly, žádné externí zdroje ani obrázky (zástupný box [FOTKA]/[MAPA]).

## Rozměry a kostra
- **T** (web v telefonu) a **A** (appka): 390 × 844, víc jen když obsah nutně roluje.
  Ohyb: appka 763 px, web v Safari ≈ 750 px. Rozhodující volba a potvrzení leží nad ním.
- **M** (monitor): 1440 × 900. **Závazná kostra M = levý sloupec 240 px** (autoři 1 a 2,
  vzor `R00-M-CoTed`, `R05-M-Pripravenost`): *Orlický pohár · Správa · ročník 2027*,
  položky *Co teď · Regaty · Kalendář · Přihlášky do poháru · Zápis výsledků · Pořadatelé
  a oprávnění*, pod nimi oddíl regaty (*Připravenost · Přihlášky · Vypsání · Směrnice ·
  Trať · Rozjížďky · Živé polohy*), dole *Miloš K. · rozhodčí ročníku*. Horní lišta ani
  vodorovné taby regaty se nepoužívají. Obsah vpravo, odsazení 24 × 32 px.
- **Hlavička T = autor 1** (vzor `R00-T-CoTed`): řádek *☰ Správa · Pohár 2027 … jméno
  přihlášeného*, pod ním drobečky 13 px a nadpis.
- Písmo nikde pod 12 px. Appka: text 15 px a víc, popisky min. 13 px.

## Barvy
**Web (M, T), tmavá sada = `globals.css` tmavě:** pozadí #14171a, karta #1b1f23, linka
#2c3238 (jen dělicí čáry a karty), text #edeae5, tlumený #9aa3ac, voda #6bb3cc (plné
tlačítko s textem #1b1f23), zelená #58c98c, pozor #e8a33d, červená #e2726a.
**Obrys ovládacího prvku #9aa3ac** (6,48:1 na kartě, 7,03:1 na pozadí), nikdy #2c3238.

**Appka (A), světlá sada = `app/src/constants/theme.ts` light:** pozadí `pozadi` #fbfaf8,
karta `papir` #ffffff, text `text` #1a1d21, tlumený `tlumeny` #5d666f (5,6:1),
`linka` #e2e0dc jen na dělicí čáry a karty, na které se neklepe, **obrys ovládacího prvku
`tlumeny` #5d666f** (5,84:1), výstraha `vystraha` #8a5000 jako písmo i okraj (6,51:1),
nevratné `stavZruseny` #a8433a (bílé písmo 5,95:1), v pořádku `stavVypsany` #1c7d4d,
odkaz `voda` #1f6f8b, ztlumená plocha `zvyrazneni` #f3f0ea.
Plné tlačítko appky má výplň v hodnotě `text` #1a1d21 s bílým písmem (16,9:1). **Návrh
nového tokenu `plne` = #1a1d21 na obou stranách** (theme.ts i globals.css), ať ho hlídá
`tools/kontrola-tokenu.py`.
Tmavá appka bere `theme.ts` dark. #c98a12 ani #9aa3ac ve světlé appce se nepoužívají.

## Mapa stavů (P4) — tři řady, pět barev
Barva patří stavu, ne tomu, kdo se dívá. Pilulka má vždy slovo. Podklad pilulky: světle
`zvyrazneni` #f3f0ea, tmavě #232830; tučně 13 px. Kontrast je měřený na pilulce.

| Barva | Význam | Pohár | Regata | Výsledky | Světle | Tmavě |
|---|---|---|---|---|---|---|
| pozor | čeká na rozhodnutí | čeká na schválení | čeká na zapsání | opravuje se | #a05d00 · 4,55:1 | #e8a33d · 6,87:1 |
| text + čárkovaný obrys | čeká na druhého | vrácená k doplnění | — | předběžné | #1a1d21 · 14,87:1, obrys #5d666f | #edeae5 · 12,35:1, obrys #9aa3ac |
| zelená | v pořádku uvnitř | — | zapsaná · po prezenci | — | #1c7d4d · 4,51:1 | #58c98c · 7,16:1 |
| voda | platí venku | v poháru | (vypsáno, venku) | uznané | #1f6f8b · 4,98:1 | #6bb3cc · 6,31:1 |
| tlumená | mimo hru | odmítnutá · deaktivovaná | (zrušená) | (nahrazená) | #5d666f · 5,14:1 | #9aa3ac · 5,79:1 |

- Slova poháru a regaty se nemíchají: v poháru nikdy *zapsaná*, na regatě nikdy *schválená*.
- *Host, obnova, předání, zástup* jsou druh, ne stav: pilulka bez barvy, jen obrys.
- Hotová oprava výsledků je řádek s časem, ne stav.
- Žádný literál stavu mimo tuto tabulku. Slova v závorce jsou stavy mimo tři řady.

## Pravidla ovládání (závěr, body 1–3 zápisu kola 2)
1. **Potvrzení nevratného úkonu nesmí ležet v ploše prvního klepnutí.** Na to místo patří
   *Zpět, nechat …*. *Zpět, nechat …* jen v dialozích, *Vzít zpět* jen pro vrácení úkonu,
   nikdy *Zpátky*.
2. **Kontakt u čekající věci je na T tlačítko *Zavolat {jméno}* ≥ 44 px.** Číslo zůstává
   v textu. Řádkový odkaz telefonu jen na M.
3. **Červená jen ve druhém klepnutí a u chyb. Plná výplň jen u prvního úkolu.** Na M
   s detailem plné jen v aktivním detailu.
- Cíle: appka ≥ 48 px, hlavní 56 px; T ≥ 44 px; M ≥ 36 px.
- Velitel v appce má dole přepínač *Start · Cíl* 56 px. Pomocník ho nemá a nemá ani jiný
  vstup k panelu velitele.
- Cíl: dlaždice *Na trati* nahoře na pevném místě, dojeté pod nimi.
- Vlajka u odkladu a zrušení se nepředvybírá, výběr je dole, tlačítko ji jmenuje.

## Zprávy navenek (P3)
Žádná maketa nesmí slíbit zprávu mimo tabulku zpráv (`../../4-jazyk-kolo2.md`, oddíl
„Nové“). C, M, zkrácení a zrušení N / N nad H jsou **pokyn v appce posádky**, ne push.
Titulek zprávy je název regaty, čas absolutní, nikdy „závodní komise“ ani slib další zprávy.

## Obsah
- Česky, slova ze slovníku a z mapy stavů. Nepiš „požadavek“, „žadatel“, „zamčeno“,
  „potvrzeno“ (mimo prezenci), „kupec“, „ověř“, „fixovaná“. Místo role jméno člověka.
- Věta „Zapíše se“ jen tam, kde zápis existuje. Předání a odebrání role zatím ne:
  do rámečku *Dnes* patří „Zatím se nezapíše — stavba P1“.
- Data: lodě Modrá Laguna, FAR STAR III, Bílý Racek, Orlice, Vlnka, Tučňák, Luna 1,
  Luna 2; lidé Jan Novák, Petr Svoboda, Eva Malá, Tomáš Dvořák; rozhodčí Miloš K.;
  pořadatel Pavel R.; regata Jarní vítr (sobota 15. 5., Marina Orlík), pohár 2027.
- Odkazy mezi obrazovkami jen na existující soubory.
- Dole čárkovaný rámeček 13 px: „Dnes: … Cíl: … ZÁVĚR bod N / scénář RN.“, max. 4 řádky.
- Kde je otevřená otázka, nakresli nejlepší rozumný návrh a v rámečku napiš „Návrh
  k posouzení konzilia: …“.
