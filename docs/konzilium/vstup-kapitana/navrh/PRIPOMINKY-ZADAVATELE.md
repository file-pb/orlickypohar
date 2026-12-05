# Připomínky zadavatele během konzilia

Jdou do kola 2 jako podklad; platí i jako vzor, co má konzilium hledat
v ostatních scénářích.

## 1. Moje lodě — posádka a telefony (S12), Filip 5. 12. 2026

Snímek obrazovky `/moje-lode` (loď Relax, kapitán Filip Burda). Filipova slova:
*„Na první pohled nevím, jaký je rozdíl mezi vystavit kód a vystavit pozvánku,
a proč se odebrání nabízí takto na prvním místě. A proč nevidím pod členem
posádky více infos.“*

Fakta z kódu (`web/app/moje-lode/page.tsx`):
- „Připojit dalšího → Vystavit kód“ (ř. 284–304): připojovací kód účtu,
  6 znaků + QR, platí čtvrt hodiny, víc lidí; člověk s účtem pak loď vidí u sebe.
- „Telefony na palubě → Vystavit pozvánku“ (ř. 310–390): mobilní klíč lodi pro
  telefon bez účtu, posílá polohu za loď.
- Člen posádky: jméno, štítek role, „připojeno <datum>“, hned pod tím
  `Odebrat…` (ř. 235), červeně — jediný úkon v řádku.

Obecné vzory, které z toho plynou:
- dva podobně znějící úkony vedle sebe → rozdíl musí být vidět **před**
  klepnutím (komu je to určené, co to udělá);
- nevratný nebo vzácný úkon nemá být první a nejvýraznější;
- u člověka ukázat, co o něm kapitán potřebuje vědět.

## 2. Hlavní měřítko: úkoly uživatele, ne datový model — Filip 5. 12. 2026

Filip k Mým lodím: *„Je to spíš model driven, ale uživatelsky je to
nesrozumitelné.“*

Obrazovka kopíruje databázi: „vazby k lodi“ (připojovací kód) a „mobilní
klíče“ (pozvánka) jsou dvě tabulky, a proto dva oddíly a dvě podobná tlačítka.
Kapitán ale myslí v úkolech: *kdo se mnou jezdí* (jeden seznam lidí, u každého
jestli má appku a jestli jeho telefon posílá polohu), *přidat člověka*
(systém sám zvolí cestu: s účtem kód, bez účtu pozvánka do telefonu),
a *výjimky* (odebrat, vypnout sledování) až nakonec.

**Pro kolo 2 a 3 platí pro každou obrazovku ve scénářích S1–S14 otázka:
je uspořádaná podle úkolů uživatele, nebo podle entit modelu?** Kde podle
modelu, navrhni uspořádání podle úkolu. Totéž platí pro jména — stav
z modelu (Ceka, KDoplneni, Pozadavek, nárok, vazba, klíč) nemá na obrazovce
co dělat, pokud ho uživatel nepozná ze svého světa.

## 3. Směr celé práce — Filip 5. 12. 2026

*„Chtěl bych poté z pohledu každé role sestavit use cases a přesně
odsimulovat jejich průchody a precizovat, co nejvíce zjednodušit, zpřehlednit
a zefektivnit jejich průchody tak, aby byly jasné, intuitivní, jednoduché na
pochopení a rychlé. Doménu máme podle mě dobře postavenou a chybí nám
přehlednost, jednoduchost, efektivita a polidštění — jinak nebude vůle to
používat. Takže začínáme kapitánem, ale cíl je takto vylepšit všechny.“*

Důsledky pro konzilium:
- **Doménu nepřestavujeme.** Návrhy, které mění model, jen tam, kde bez nich
  průchod nejde projít (převod lodi mezi účty, oprava vrácené přihlášky).
- **Čtyři měřítka každého průchodu:** přehlednost (vím, kde jsem a co dál),
  jednoduchost (málo pojmů, málo rozhodování), efektivita (málo kroků,
  žádné návraty), polidštění (mluví se mnou jako člověk, ne jako databáze).
- **Výstup má být use case po use casu s přesným průchodem**, aby šel
  stejný postup zopakovat pro další role (rozhodčí, pořadatel, posádka,
  fanoušek, správce).

## 4. Postup po první roli — Filip 5. 12. 2026

*„Klidně poté uděláme ještě dvě kola, poté co projdeme první roli, abychom
zjednodušili zadání pro use cases dalších rolí (upřesněno: nemá být kratší, má se s rolemi zlepšovat a zpětně revidovat — viz `../role/README.md`) a také abychom ucelili
grafickou úpravu a UX celé aplikace.“*

Pořadí:
1. Toto konzilium (3 kola) → závěr → use casy kapitána s odsimulovanými
   průchody.
2. **Dvě kola navíc** nad výsledkem kapitána:
   - **zobecnit**: co z kapitána platí pro všechny role (vzory průchodu,
     slovník, stavy, kontakt, jedno místo se stavem…), aby zadání pro další
     role bylo kratší a jednotné;
   - **ucelit grafickou úpravu a UX celé aplikace** (web, správa, appka):
     jedna sada vzorů místo řešení obrazovku po obrazovce.
3. Pak další role stejným postupem: rozhodčí, pořadatel, posádka,
   fanoušek, správce.

## 5. Poznávací znak lodi místo jen čísla plachty — Filip 5. 12. 2026

K maketě přihlášky do poháru: *„Tady bych uvedl buď nový poznávací prvek,
nebo číslo plachty, nebo výrazný znak lodi.“*

V maketě: blok **„Jak loď poznáme na vodě“ — stačí jedno z toho**: *Číslo
plachty* · *Výrazný znak lodi* (např. tmavě modrý trup, žlutý spinakr).
Číslo plachty zůstává samostatné pole, protože podle něj formulář pozná
loď, která už v poháru jela. Volný popis k tomu nejde použít.
Dopad: nové pole u lodi (malá změna modelu). Využití i mimo kapitána:
startovní listina a appka rozhodčího u cíle. **Pro role rozhodčí
a pořadatel:** kde loď na vodě poznávají a co jim pomůže.
- Doplněno (Filip): *„Teoreticky by se tam mohla vložit i fotka toho
  prvku.“* V maketě nepovinná **Fotka lodi** (vyfotit/vybrat), „ať tě
  rozhodčí na vodě pozná“. Nahrávání fotek už web má (fotky značek trati),
  bez JS funguje jako `input type=file` ve formuláři. Pro rozhodčího:
  fotka u lodi ve startovní listině a v appce u cíle. Rizika k posouzení:
  moderace (veřejná fotka?), velikost, kdo ji vidí.
- **Rozhodnuto (Filip):** fotka slouží **jen k identifikaci lodi v závodě**
  a k odlišení od ostatních. Vidí ji **rozhodčí, pořadatel, pomocník v cíli
  a správce**; veřejně ne.
- **Rozhodnuto (Filip):** rozhodčí může fotku **doplnit, změnit nebo
  odstranit** („když tam lidi dají nějakou pitomost“). Tím je vyřešená
  moderace; kapitán ji nahrává jako návrh, poslední slovo má rozhodčí.

## 6. Heslo v mezikroku „Je to tvoje loď?“ — Filip 5. 12. 2026
**Rozhodnuto:** heslo se v mezikroku napíše znovu; server ho mezitím
nedrží. Ostatní údaje nese httpOnly cookie.

## 7. Klubovna: fofr u stolu — Filip 5. 12. 2026
*„U stolu v klubovně to musí totálně rychle odsýpat, bude tam fronta lidí
a musí se odbavovat fofrem.“*
Hlavní měřítko pro Cestu B (UC7 a role rozhodčí/pořadatel): čas u stolu na
jednoho kapitána. Co jde, přesunout na kapitánův telefon ve frontě
(samoobsluha z QR v klubovně) a mimo stůl (appka, čekání na polohu); u stolu
jen to, co bez pořadatele nejde. Plán „Nová loď u stolu“ (pořadatel zapisuje
vše) je psaný bez fronty a musí se proti tomu přeposoudit.

## 8. QR v klubovně i pro stávající kapitány — Filip 5. 12. 2026
*„Ten QR v klubovně je super nápad, mohou to používat i existující?“* Ano
(dodatek, shoda 1): schválená loď nepřihlášená na dnešek → QR → „Přihlásit
{loď} na dnešek“ (3 klepnutí) → lístek; přihlášená předem → lístek v Moje
lodě / appce. Brzda je přihlášení v prohlížeči (heslo); appka je přihlášená
trvale. Cedule má řádky „Poprvé?“ a „Jezdíš už?“.

## 9. Přihlášení na webu na celou sezónu — Filip 5. 12. 2026
*„Když už v poháru loď má a načte QR, tak ho to rozpozná?“* Jen když je
telefon v prohlížeči přihlášený — a přihlášení dosud platilo 12 hodin.
**Rozhodnuto:** web si kapitána pamatuje celou sezónu. Přístupový token
dál platí 12 h; spolu s ním se ukládá obnovovací token (`op_obnova`,
240 dní) a `web/proxy.ts` z něj propadlé přihlášení obnoví dřív, než se
stránka vykreslí. Odhlášení obnovu odvolá u Zitadelu. Skutečná délka je
kratší z cookie a z nastavení instance Zitadelu (obnovovací token: nečinnost
30 d, absolutně 90 d k 5. 12. 2026) — na sezónu je potřeba je prodloužit.
