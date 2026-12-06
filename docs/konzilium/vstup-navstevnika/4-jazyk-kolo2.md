# Názvosloví a čeština — kolo 2

Produkce `/verze` = `a5de9cbc…` (ověřeno 7. 12.). Šířky slov: produkce,
390 × 844, písmo odkazu v hlavičce.

## Kde ustupuju

**B: slovo pro účet v hlavičce bude *Účet*, ne *Přihlásit se*. Ustupuji
5-jachtingu.** Moje pravidlo z kola 1 (zvratné *se* znamená účet) stálo na
tom, že *se* dvojznačnost rozbije. Jachting doložil opak z vypsání
(„přihlásit se lze do…“). Totéž jsem v kole 1 sám našel v naší nápovědě
(`napoveda/page.tsx:103`: „Přihlásit se dá až od chvíle, kdy je regata
vypsaná“). Pro tohle publikum znamená *přihlásit (se)* přihlášku, takže účet
se má jmenovat podstatným jménem:

| Slovo | Šířka | Posudek |
|---|---|---|
| **Účet** | 32 px | neslibuje přihlášku a sedí s *Můj účet* v profilu po přihlášení (`profil.tsx:111`) |
| Vstup | 39 px | neříká, kam vede; na Orlíku je „vstup“ i do přístavu |
| Můj účet | 58 px | přivlastňuje účet někomu, kdo ho nemá |
| Přihlásit se | 74 px | dvojznačné (viz výš), o 19 px širší než dnešních 55 |

*Účet* je užší než terč 54 × 44: **2-design** doplní odsazení do 44 px.

Pravidlo pro slovník a test se tím mění:
- **účet** se píše podstatným jménem *účet* nebo *přihlášení* (≠
  *přihláška*). Sloveso *přihlásit se* jen tam, kde je na téže obrazovce pole
  hesla (formulář, „Přihlášení vypršelo. Přihlas se znovu.“);
- **loď** vždycky s předmětem: *přihlásit loď / {loď} do poháru / na regatu*;
- holé *Přihlásit* bez předmětu se na obrazovce nepíše nikde.

## Kde držím

**G8, kolo 1 bod 2: věty bez hesla na obrazovce dostanou podstatné jméno.**
Po B měním znění, požadavek zůstává:
- *Moje lodě* (`moje-lode/page.tsx:132`): „Svoje lodě uvidíš po
  přihlášení.“;
- správa (`prihlasky/page.tsx:142`): „Přihlášky uvidíš po přihlášení.“ —
  dvě různá slova pro dvě věci, kdežto dnes „na přihlášky se musíš
  přihlásit“ používá jedno slovo pro obě;
- nápověda: „Přihlásit loď na regatu jde až od chvíle, kdy je vypsaná.“

*Když proti mně*, test nemá co hlídat a sloveso se rozjede jako v nápovědě.

**A: jak se ten úkon jmenuje z obou stran (přizván).** Kapitán má *Přidat do
posádky* (ZAVER vstup-kapitana bod 8), posádka *Připojit se k lodi*
(`menu.tsx:43`). To jsou dva kořeny a dva předměty pro jeden úkon. Společné
slovo má být **posádka**: tím člověk po úkonu bude, stránka to sama píše
(„Kdo zadá kód, je posádka“).
- kapitán: **Přidat do posádky** (beze změny);
- tlačítko posádky: **Přidat se k posádce {LOĎ}**. Jméno lodi z kódu člověku
  ukáže, že má správný kód;
- menu *Závodím* i nadpis `/pripojeni`: **Přidat se k posádce**;
- věta pod tlačítkem pro nepřihlášeného: „S tím ti vznikne účet, jen pro
  tuhle loď.“

Ne *Připojit se a založit účet* (1-ergonomie): to dává účet do nápisu jako
druhý cíl, a právě tomu chce Filip zabránit. Platí totéž co u přihlášky lodi
(kolo 1 bod 3, bez námitek): v nápisu je úkon, účet je věta pod ním. Když se
skombinuje s pozvánkou telefonu (5-jachting), rozdělí obě cesty po QR dvě
odpovědi řečí posádky: **„Jedu dnes, jen vezu telefon“** · **„Jezdím
s {LOĎ} pořád“**. *Kód*, *klíč* ani *pozvánka* do nadpisu nepatří.

**E: znění, které účet nevyzradí (přizván).** Nejdřív podmínka: **obě větve
musí skončit na stejné obrazovce.** Dnes nová adresa rovnou přihlásí
(`odeslat/route.ts`) a existující dostane hlášku. Rozdíl mezi „přihlášen“
a „nepřihlášen“ by účet prozradil i bez hlášky (úkol pro 3-ux a 9-rizika).
Obrazovka pro obě větve:
> **Podívej se do pošty.** Na {e-mail} jsme poslali, jak pokračovat.
> Vyplněná loď počká půl hodiny. Nic nepřišlo do pěti minut? Mrkni do spamu.
> Možná už u poháru účet máš, pak se [přihlas] a loď dokončíš v Mých lodích.

„Půl hodiny“ odpovídá cookie (`odeslat/route.ts:175`). Větu „možná už účet
máš“ uvidí každý, takže nic neprozradí, a loňský kapitán v ní přesto pozná
sebe (to hájí 3-ux a 7-psycholog). Mail majiteli existující adresy, předmět
**„Přihláška lodi s tvým e-mailem“**:
> Někdo právě vyplnil přihlášku lodi {LOĎ} do poháru 2027 s touhle adresou.
> Účet u Orlického poháru už máš. **Byl jsi to ty?** Přihlas se a přihlášku
> dokonči: {odkaz}. Heslo nepamatuješ? Nastav si nové: {odkaz}.
> **Nebyl jsi to ty?** Nic nedělej, nic se nezměnilo.

V mailu ani na obrazovce není *potvrď* ani *ověř*. Obojí patří ke slovníku
phishingu, před kterým varuje 9-rizika (bod 4), a *ověřit* navíc zakazuje
test (`slovnik.test.ts:22`).

## Kde jsme se shodli

- **G7** potvrzuji, test doplnit o `/(?<!\p{L})[Rr]egistrac/u` vedle
  `zaregistr-` (`slovnik.test.ts:118`). Oborový důvod od 5-jachtingu
  (registrace = licence ČSJ) je silnější než můj.
- **G1** potvrzuji s nápisem *Účet*; **G4, G6** v jiném znění (níž, 1 a 2).
- **Jazyk poskytovatele** beru jako požadavek na Filipa. Do té doby dopsat
  k odkazu „pokračuj na stránce účtů“ dovětek „(zatím anglicky)“.

## Nové, co vylezlo z cizích posudků

1. **Navržená náhrada lživé hlášky (G4) sama lže.** 7-psycholog bod 1: „Ten
   zakládá **kapitán** s přihláškou lodi.“ Kapitán posádce účet nezakládá,
   s přihláškou vzniká účet jen tomu, kdo ji odešle (`RegistraceLodi.cs:118`,
   cituje 5-jachting bod 5). Navrhuji: „K žádosti potřebuješ účet. Řekni si
   kapitánovi o kód a přidej se k posádce s ním.“
2. **„Jezdíš s někým?“** (3-ux body 2 a 4) bez lodi v kontextu nedává smysl
   a hovorově zní jako vztah. Navrhuji **„Jezdíš v posádce?“**
3. **„Přihláška za dvě minuty“** v náhledu odkazu (8-pr bod 1) je slib, který
   nic nepodkládá: formulář má 11 polí a po něm přijde ověřovací mail
   (1-ergonomie bod 1). Navrhuji: „Přihlas loď do Orlického poháru 2027.
   Devět regat, tři kategorie, přihlášku posoudí rozhodčí.“
4. **Blok záplaty:** „Máš loď a chceš jet pohár?“ vynechá syna nebo člena
   posádky, který přihlášku vyplňuje za majitele (5-jachting bod 5).
   Navrhuji **„Chceš s lodí jet pohár?“** (slovník to dovoluje, ZAVER bod 6).
   Nadpis *Ještě nemáš účet?* mluví o vedlejší věci; **„Poprvé tady?“**
   (7-psycholog) se hodí ke všem třem větám.

## Podmínka

1. **Pravidlo *účet = podstatné jméno, loď = sloveso s předmětem* zapsat do
   `slovnik-kapitana.ts` a do testu dřív, než vzniknou texty rozcestníku.**
   Rozcestník přidá desítku vět s *přihlásit*; bez testu se rozjedou.
2. **Přihláška s existujícím e-mailem končí v obou větvích stejnou
   obrazovkou** (E), jinak účet prozradí každý text.
