# Use casy kapitána — simulace průchodů (5. 12. 2026)

Výstup konzilia (`ZAVER.md`) převedený na use casy. Každý je odsimulovaný
**dvakrát: dnes** (ověřeno v kódu a v posudcích, s místem) a **cíl** (podle
rozhodnutí závěru). Měřeno na telefonu 390 pt.

Jednotky (z ergonomie): **K** klepnutí · **P** vyplněné pole · **H** hledání
(cíl není nabídnutý tam, kde člověk stojí) · **N** návrat (musí přijít znovu sám,
nic ho nezavolá) · **✗** neprůchozí.

Čtyři měřítka (Filip): **přehlednost** (vím, kde jsem a co dál) · **jednoduchost**
(málo pojmů a rozhodování) · **efektivita** (málo kroků, žádné návraty) ·
**polidštění** (mluví se mnou jako člověk).

Persona: **Honza**, právě koupil loď na Orlíku, chce jezdit pohár. Účet u nás
nemá, web otevře z mobilu.

---

## UC1 — Nová loď z lednové výzvy (S1, S2, S7)

**Start:** Milošův příspěvek na FB „přihlaste lodě do poháru 2027“, Honza bez účtu.

**Dnes**
1. Odkaz musí znát slug ročníku (`/serie/2027/registrace`); `/registrace` je 404.
   Kdo přijde na úvod, výzvu nenajde: ⋮ → *Fandím* › Ročník → šedá věta pod
   nadpisem → odkaz (**3 K + 1 H**).
2. Formulář: o sobě nahoře, loď dole, 7 povinných + 3 nepovinná pole → odeslat
   (**1 K + 7–10 P**).
3. „Čekáš na schválení … Jestli ti přišel e-mail, otevři ho“ — e-mail nepřijde
   (SMTP).
4. Ticho. *Moje lodě* ukazují jen roli, appka „vidíš totéž co nepřihlášený“,
   přihláška na regatu v lednu stav neukáže (regata není vypsaná). Honza se
   vrací a zkouší (**N bez cíle, opakovaně**); registrace mezitím loď nenabízí,
   napíše ji znovu → „už v evidenci“.
5. Po schválení (o kterém neví) najde regatu → *Přihlásit loď →* → souhlas →
   odeslat (**4 K**). Pořadatel ho zapíše; Honza to zjistí jen ze startovky.

**Cena dnes:** ~8 K + 7 P + 1 H + neomezené N. Přehlednost ✗ (neví stav),
polidštění ✗ (slib e-mailu, který nepřijde).

**Cíl**
1. `/prihlaska` nebo tlačítko *Přihlásit loď do poháru 2027* na úvodu / jako
   první položka *Závodím* (**1–2 K, 0 H**).
2. *Přihláška do poháru 2027*: první věta „Loď přihlásíš jednou za rok a pak
   ji na každou regatu přihlásíš jedním klepnutím. Napoprvé ji posoudí
   rozhodčí.“ Loď nahoře (název, plachta, typ, kategorie s větou o kritériích),
   o sobě dole → *Založit účet a přihlásit loď* (**1 K + 7 P**).
3. „Hotovo, loď čeká na rozhodčího.“ → plné *Moje lodě*, obrys *Stáhnout appku*.
4. *Moje lodě* (jedna loď = rovnou detail): štítek **čeká na rozhodčího** ·
   od 12. 1. · Miloš N., tel. · „Nic nemusíš. Po schválení spáruješ telefony.“
   Posádku může připojit kódem už teď.
5. Po schválení se tamtéž (i v appce, i ve výzvě na úvodu) objeví *Co teď:
   Přihlásit {loď} na Jarní vítr 14. 6.* → posádka, kormidelník předvyplněný,
   souhlas → *Přihlásit* (**3 K**).
6. Karta: *čeká na zapsání* → *ve startovní listině*.

**Cena cíl:** ~5 K + 7 P, **1 N s cílem** (vždy *Moje lodě*). Pojmy: přihláška
do poháru, přihláška na regatu.

---

## UC2a — Kupec ojeté lodi, předchozí majitel účet nemá (S4)

**Start:** úvod, bez účtu; koupil „Far Star 3“ (v poháru jako FAR STAR III).

**Dnes**
1. Najít registraci (**3 K + 1 H**), vyplnit celý formulář včetně hesel (**12 P**).
2. Odeslat → stránka se vrátí s rámečkem „Nemyslíš FAR STAR III?“ a hesla jsou
   prázdná (`odeslat/route.ts:52`).
3. *Je moje, požádat o převzetí* je nad prázdnými hesly → „Vyplň heslo.“
   Sjet dolů, dvakrát heslo, vyjet nahoru, znovu *Je moje* (~2 obrazovky scrollu).
4. Účet vznikne, převzetí čeká. V *Moje žádosti* „čeká na kapitána“ (špatně —
   rozhoduje rozhodčí). Loď v *Moje lodě* chybí.
5. Rozhodčí má dva oddělené úkony (*Předat* a *Schválit*); může schválit bez
   předání a Honza loď nepřihlásí.

**Cena dnes:** ~5 K + 12 P + 1 H + chyba; přehlednost ✗ (dvě čekání, jedno
připsané neexistujícímu kapitánovi).

**Cíl**
1. Tlačítko na úvodu (**1 K**). Nad lodí: „Koupil jsi loď, která už pohár jela?
   Napiš její jméno, poznáme ji.“
2. Název + plachta → *Pokračovat* → **samostatná obrazovka**: „Je to tvoje
   FAR STAR III? Výsledky z minulých let zůstanou u lodi.“ Plné *Je moje,
   požádat o převzetí*, obrys *Moje loď je jiná* (**1 K**).
3. O sobě a heslo, poprvé a jednou → *Založit účet a požádat o převzetí*
   (**1 K + ~7 P**).
4. *Moje lodě*: karta **FAR STAR III — předání a přihláška: čeká na rozhodčího**
   od 12. 1. · kontakt.
5. Rozhodčí v *Co teď* jeden úkon *Předat a schválit* → konec jako UC1 bod 5.

**Cena cíl:** ~3 K + 9 P, žádný scroll zpět, jedna karta, jedno čekání.

## UC2b — Kupec ojeté lodi, předchozí majitel účet má (S5)

**Dnes:** jako UC2a body 1–3, pak účet vznikne a převzetí API odmítne „Loď už
má majitele s účtem, požádej ho, ať tě připojí“ (`PrevzetiLodi.cs:47, 102`).
I když prodávající pomůže, Honza bude jen posádka. **✗ neprůchozí**, účet bez lodi.

**Cíl:** **stejná obrazovka jako UC2a** (nic se neprozrazuje). Rozdíl je jen
u rozhodčího: *Předat a schválit* smí **jen rozhodčí**, vidí telefon Honzy
i prodávajícího, druhé klepnutí s větou „FAR STAR III přejde na Jana Nováka…
Petr Svoboda a jeho kapitán k ní ztratí přístup, jejich telefony přestanou
posílat polohu.“ Prodávající v *Moje lodě*: „FAR STAR III předal rozhodčí
Miloš N. na Jana Nováka 14. 1.“ + kontakt. Předání jde vrátit.
**Dostupné až ve fázi 4** (po historii majitele podle ročníku).

---

## UC3 — Čekám, vrátili mi to, pak mě schválili (S8, S9, S7)

**Dnes**
- Čekání: stav jen na přihlášce na vypsanou regatu, obecně „Loď čeká na
  schválení… Ozvi se rozhodčímu“ bez kontaktu (**N + H**).
- Vráceno: kapitán čte jen „vrácená k doplnění. Ozvi se rozhodčímu“
  (`PrihlaskaKapitana.cs:113`); důvod nevidí, opravit nemá kde (chybí obrazovka
  i `KDoplneni → Ceka`). **✗ neprůchozí** — končí telefonem, o kterém neví, že
  je potřeba. Správa přitom slibuje „kapitán uvidí důvod a opraví“.
- Schváleno: nedozví se; musí zkoušet regatu.

**Cíl**
1. Úvod: výzva podle stavu „LUNA: čeká na rozhodčího“ → *Moje lodě*:
   „od 5. 12. · nic nemusíš · Miloš N., tel.“ (**1 K**).
2. Vráceno: *Co teď*: „Rozhodčí ti vrátil LUNU: *Napiš typ lodi, podle něj
   určím kategorii.*“ → *Doplnit* → předvyplněný formulář, důvod nahoře;
   loď bez výsledků upraví vše, s výsledky kategorii, typ a telefon; pole
   *Vzkaz rozhodčímu* → *Poslat znovu* (**2 K + 1–2 P**). Karta „čeká na
   rozhodčího od 8. 12.“; rozhodčí vidí, co se změnilo, a vzkaz.
3. Schváleno: *Co teď: Přihlásit LUNU na Jarní vítr* (jako UC1 bod 5).

---

## UC4 — Další regata, kormidlovat bude syn (S7)

**Dnes:** úvod *Další:* → *Přihlásit loď →* → souhlas → odeslat (**4 K**).
Kormidelník se zapíše automaticky jako ten, kdo odeslal
(`PrihlaskySprava.cs:444–448`) → ve výsledcích nepravda; pořadatel to opravit
neumí.

**Cíl:** *Moje lodě* → *Přihlásit na Jarní vítr* → kormidelník předvyplněný
„Jan Novák“, přepíše na „Petr Novák“ → souhlas → *Přihlásit* (**5 K + 1 P**,
v obvyklém případě 0 P). Pořadatel *Zapsat do startovní listiny* jedním
klepnutím. Výsledky regaty: kormidelník Petr; pořadí poháru: majitel Jan.

---

## UC5 — Zapomenuté heslo, pošta nechodí (S13)

**Dnes:** odkaz „přihlásit se na stránce účtů“ v šedé větě (slovo *heslo* v něm
není, **H**) → cizí stránka → odkaz nepřijde. Nová registrace se stejným
e-mailem: „Účet s tímhle e-mailem už existuje.“ **✗ zamčený.**

**Cíl (do pošty):** *Zapomněl jsem heslo* → „Heslo ti zatím obnoví správce.
Napiš rozhodčímu (Miloš N., tel.) — pozná tě nebo ti zavolá.“ Filip nastaví
jednorázové heslo, rozhodčí ho předá na telefon z přihlášky.
**Po poště:** běžný odkaz e-mailem.

---

## UC6 — Další sezóna (S14)

**Dnes:** nic ho neupozorní; musí sám najít registraci 2028 (**4 K + 1 H + N**),
tam „Tvoje lodě z minulých let“ → kategorie → *Přihlásit X do ročníku* — vedle
druhého plného tlačítka nové lodi.

**Cíl:** úvod / menu / *Moje lodě*: *Přihlásit LUNU do poháru 2028* (loňská
kategorie předvybraná) → **1–2 K** → karta „čeká na rozhodčího“. Do nového
ročníku se bez schválení nedostane (Filip).

---

## Neprůchozí i v cíli do fáze 4
- **S6 přejmenovaná loď (nové jméno i plachta):** vznikne nová loď; přejmenování
  rozhodčím přijde s historií podle ročníku. Do té doby oprava neslibuje, že
  rozhodčí jméno změní.

## Souhrn

| UC | Dnes | Cíl | Fáze |
|---|---|---|---|
| UC1 nová loď | ~8 K + 7 P + H + N bez cíle | ~5 K + 7 P, 1 N s cílem | 1 (výzva fáze 3) |
| UC2a ojetá, bez účtu | ~5 K + 12 P + H + chyba | ~3 K + 9 P | 1–2 |
| UC2b ojetá, s účtem | ✗ | jako UC2a | 4 |
| UC3 čekám / vráceno | N + H / ✗ | 1 K / 2 K + 1–2 P | 1 / 2 |
| UC4 další regata | 4 K, nepravdivý kormidelník | 5 K, pravda | 2 |
| UC5 heslo | ✗ | jedna věta s kontaktem | 1 |
| UC6 další sezóna | 4 K + H + N | 1–2 K | 1 |

**K ověření na obrázcích:** u každého UC obrazovka po obrazovce dnes (lokálně
proti mocku / produkce) — tím se potvrdí sloupec „Dnes“ — a pak cíl jako
maketa nebo hotová fáze 1.
