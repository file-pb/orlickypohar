# Kolo 4 — poslední

**Po tomhle kole už žádné nebude.** Neotvírej nic nového. Jedinou výjimkou
je rozpor v číslech. Hlasuj u každého bodu. **Rovnost rozsekne moderátor.**
Čti cizí `*-kolo3.md`.

Platí všechno, co uzavřelo kolo 2 (KOLO3.md, „Co kolo 2 uzavřelo“), a k tomu
tyhle shody z kola 3, o kterých se už nehlasuje:

- **γ:** QR na regatu zůstává na kartě prezence v rozbalovači, na místě
  dnešního *Kódu do posádky*. Po klepnutí se zvětší na celou obrazovku
  (312 px místo 96, 1–2 h). Řádek 56 px se nemění.
- **Vypnuté posílání má správnou barvu.** 2-design svůj nález odvolal:
  `vysila` znamená hlášení mladší 10 minut.
- **Dialog F** vyjde v kroku 0 a ve stejném vydání jako text `/pripojeni`
  „dnes“. Na Filipově odpovědi k A nezávisí.

**Fakt od moderátora k bodu ζ** (`data/2027-kalendar.json`): v poháru 2027
je **FxCK Cancer okruhová regata na dva dny, 14.–15. 8.** 24hodinovka
9.–10. 7. je jeden nepřetržitý závod. Vícedenní regata tedy existuje.

## Hlasování

Hlasuje všech osm. Jedna věta a číslo varianty. Kdo k bodu nemá co říct
ze svého oboru, napíše „zdržuji se“.

**α. Kód do posádky v appce napojené na účet.**
1. Uplatnit (`/ja/pripojeni`) a hned nabídnout tlačítko z A. Jsou to 2–4
   kroky a strop účtů se nespotřebuje. Cena 4–6 h.
2. Přesměrovat s kotvou. Jsou to 8–13 kroků a strop účtů se spotřebuje.
   Cena 1 h.

**β. *Kód do posádky* na kartě prezence.** Varianty se liší jen v tom,
kdy QR na regatu nahradí kód, pokud Filip řekne, že kapitán kód u stolu
potřebuje. Pokud řekne, že ho nepotřebuje, kód zmizí v kroku 0. Do jeho
odpovědi platí, že kód zůstává s textem „Kód do stálé posádky“.
1. Kód nahradí krok 3 (první klíč na regatu z appky) a kód se přestěhuje
   do správy lodi (6-byznys).
2. Kód nahradí až krok 3b, tedy QR na kartě prezence na tomtéž místě
   (5-jachting, 2-design).

**δ. Kam patří datum konce u posádky na regatu.**
1. Do detailu řádku každé osoby: „do ne 13. 12.“ (4-jazyk).
2. Vpravo na řádek návěští: „Na regatu Radavská regata“ a vpravo „do ne
   13. 12.“, celkem ~293 pt z 358, jako dnes „2 ze 3 vysílají“ (2-design).
3. Do návěští, a název regaty se zkrátí výpustkou.

**ε. Kolik telefonů naskenuje jeden QR na regatu.**
1. Jednorázový. Pod ním *Další QR pro telefon*, v pruhu „pro 1 telefon“
   a vlastní věta pro už použitý QR (8, 5, 6). Cena 1–2 h.
2. N telefonů, N volí kapitán (1–3, výchozí 1). Počet použití na
   pozvánce, každé použití jako řádek s *Odebrat* (3-ux). Cena 3–5 h.

**ζ. „Ukončit dnešek na lodi B“ na obrazovce telefonu.**
1. Stavět v kroku 3. Na FxCK Cancer by jinak host jedoucí jen sobotu
   posílal v neděli za B (5-jachting). Cena 2–4 h.
2. Nestavět. Stačí vypnutí posílání polohy se jménem lodi B (7-psycholog).

**η. Pořadí stavby 6-byznys z kola 3 (kroky 0–5, 89–160 h)** s těmito
doplňky: v kroku 0 budou dva prázdné stavy karty jako samostatná
položka, která sahá i do `api.ts` ř. 892–897 (7). V kroku 3 bude věta
pro už použitý QR (8). V kroku 3b celoobrazovkový QR (2). Krok 1 se řídí
výsledkem α.
1. Přijímám.
2. Nepřijímám, a jednou větou proč.

## Co napsat

Do `docs/konzilium/posadky-ergonomie/<tvoje-session>-kolo4.md`, **do
60 řádků**:

```markdown
# <obor> — kolo 4

## Rozhodnutí a hlas
Jeden řádek na bod α–η: písmeno, hlas, jedna věta.

## Co nesmí spadnout pod stůl
Nejvýš dvě věty. Co z tvého oboru by se při stavbě nejsnáz zapomnělo,
i když to není sporné.

## Výhrada
Jen když s něčím nesouhlasíš a chceš, aby to bylo v závěru zapsané
i s důvodem. Jinak vynech.
```

Necommituj a nesahej na cizí soubory. Závěr píšu já a nesouhlas v něm
bude zapsaný, ne zahlazený.
