# názvosloví a čeština — kolo 1

Zdroj: texty v kódu (web, C#, `ucet.tsx`) a curl na `localhost:3005` (registrace,
přihláška na regatu, Moje lodě). Návrhy drží `slovnik.test.ts` (bez „ověř-", „podpis-").

## Co je dobře

1. **Tykání drží napříč tokem** — registrace, přihláška na regatu, hlášky API
   (`RegistraceLodi.cs:105`, `PrihlaskaKapitana.cs:110–115`) i správa. Žádné
   vykání se nevloudilo.
2. **E-mail se „potvrzuje", ne „ověřuje"** (`registrace/overeni/page.tsx:21,54`).
   Souhlasí se slovníkem a „potvrdit e-mail" člověk zná odjinud.
3. **Úkony ve správě nesou předmět a větu následku** (`sprava/[serie]/prihlasky/page.tsx:54–95`:
   „Schválit FAR STAR III", „Deaktivovat …" + co se stane). Přesně tak má
   tlačítko mluvit.
4. **Hláška o odmítnuté známé lodi říká, co dál, a nabízí obě cesty**
   (`RegistraceLodi.cs:105–107`: převzetí, nebo odlišit jméno).
5. **Převzetí má dvojici jmen z obou stran stolu**, která do sebe zapadá:
   kapitán „žádá o převzetí", rozhodčí „Předat loď žadateli" / „Zamítnout"
   (`prihlasky/page.tsx:292,299`).

## Co je špatně

### 1. „Potvrdit" znamená u regaty dvě různé věci (S7) — nejvíc bolí
- **Nález** — Kapitánovi web slibuje „Pořadatel přihlášku **potvrdí**"
  (`zavody/[zavod]/prihlaska/page.tsx:166–167`, `napoveda/page.tsx:103–104`
  „potvrdí jedním klepnutím a teprve pak je loď vidět"). Ve správě je ten
  úkon tlačítko **„Zapsat"** → stav „zapsaná", kdežto „**potvrzená**" je až
  prezence na místě („Potvrdit prezenci", `web/lib/prihlasky.ts:34–42`).
  Štítek ve správě říká „stačí **zapsat**" (`[zavod]/page.tsx:662`), stránka
  po odeslání „až ji pořadatel **zapíše**" (`prihlaska/page.tsx:81`).
- **Proč to vadí** — kapitán, který uvidí ve startovce „zapsaná", neví, jestli
  už je „potvrzený"; pořadatel podle nápovědy hledá tlačítko „Potvrdit"
  a najde „Potvrdit prezenci" — klepne a zapíše loď jako přítomnou na vodě.
- **Návrh** — přijetí přihlášky na regatu se na obou stranách jmenuje
  **zapsat** („Pořadatel tě zapíše do startovní listiny"). „Potvrdit" zůstane
  jen prezenci a e-mailu. Totéž opravit v `VSTUP-LODI.md` §3.

### 2. Jedna věc, tři jména: registrace / přihláška do ročníku / do poháru (S1, S2, S14)
- **Nález** — Na jedné stránce `/registrace`: nadpis „Registrace lodi do
  **poháru**", tlačítko „Přihlásit Loňská Vlnka do **ročníku**", věta „Loď se
  do poháru **registruje**… **Přihlášku** schvaluje rozhodčí" (`registrace/page.tsx:54,203,210`).
  Výzva „Chceš jet **pohár**? Zaregistruj loď do **ročníku**" (`serie/[slug]/page.tsx:80–81`).
  Kapitán u regaty čte „čeká na schválení do **poháru**" a „Zaregistruj ji do
  **ročníku**" (`PrihlaskaKapitana.cs:110,112`); správa má „Přihlášky
  ročníku" a skupinu „V poháru".
- **Proč to vadí** — nováček neví, jestli registrace a přihláška jsou dva kroky
  (a jestli mu jeden chybí). Navíc „registrace" už na webu znamená **stůl
  na regatě**: souhlas „pořadatel mě o jejich předložení může u **registrace**
  požádat" (`prihlaska/page.tsx:233`, verzované znění `Souhlas.ZneniV3`),
  nápověda „od stolu registrace" (`napoveda/page.tsx:121,265`).
- **Návrh** — jedno jméno: **přihláška do poháru 2027** (sloveso *přihlásit loď
  do poháru*), vedle **přihlášky na regatu**. Nikdy holé „přihláška" bez
  předmětu. Rok místo slova „ročník" (ten zná jen správa). „Registraci"
  přenechat stolu u regaty, kde ji drží právní text souhlasu. Konkrétně:
  nadpis „Přihláška do poháru 2027", tlačítko „Založit účet a přihlásit loď",
  výzva „Chceš jezdit Orlický pohár 2027? **Přihlas loď** →".

### 3. Hlášky slibují něco, co se nestane (S2, S4, S9)
- **Nález a) S9 ověřeno, lže:** správa píše „Kapitán uvidí důvod a přihlášku
  opraví" (`prihlasky/page.tsx:77`) a pole „Důvod (uvidí ho kapitán)"
  (`:340`). Kapitán důvod nevidí nikde: `LodKapitanaNaRegatuDto` nemá pole
  důvodu (`PrihlaskaKapitana.cs:20–21`), hláška zní jen „vrácená k doplnění.
  Ozvi se rozhodčímu" (`:113`), Moje lodě stav přihlášky vůbec neukazují
  (curl `/moje-lode`: u LUNY jen „kapitán · posádka a kód"). Opravit nemá kde.
- **b) Slib výsledku:** „rozhodčí ji **schválí**, jakmile si ji projde"
  (`registrace/page.tsx:89`), „Rozhodčí ji **předá** na tvůj účet, jakmile si ji
  projde" (`:64`) — odmítnutí i zamítnutí převzetí přitom existují.
- **c) Kategorie:** „Navrhni ji, rozhodčí ji při schválení **potvrdí**"
  (`registrace/page.tsx:328`) — rámec 3 říká potvrdí, **nebo změní**; o řádky
  výš to obnova říká správně (`:173–174`).
- **Proč to vadí** — rozhodčí píše důvod do prázdna a myslí si, že kapitán ví;
  kapitán po odmítnutí nebo přeřazení kategorie cítí podraz, protože mu web
  slíbil opak.
- **Návrh** — a) dokud kapitán důvod nevidí, správa řekne pravdu: „Kapitánovi
  zatím nic nepřijde — dej mu vědět sám." (obrazovka pro kapitána je věc 3-ux);
  b) „rozhodčí ji **posoudí**, obvykle do … / až si ji projde"; c) „rozhodčí ji
  při schválení potvrdí, nebo změní".

### 4. Řeči o e-mailu, který nechodí (S2, S13; rámec 5)
- **Nález** — „Vyplň e-mail, na který ti přijde odkaz k potvrzení"
  (`registrace/odeslat/route.ts:93`); „Jestli ti přišel e-mail…, otevři ho"
  (`registrace/page.tsx:69,93`) — tutéž větu dostane i přihlášený po obnově
  staré lodi (`obnova/route.ts:20` → `hotovo=1`), kterému žádný e-mail nejde.
  Zablokovaný účet: „nebo si nastav nové heslo" (`prihlaseni-heslem.ts:225`);
  odkaz na zapomenuté heslo se jmenuje „**přihlásit se** na stránce účtů"
  (`prihlaseni/login/page.tsx:77`).
- **Proč to vadí** — kdo čeká na mail, hledá ho ve spamu a pak volá Milošovi;
  kdo zapomněl heslo, odkaz „přihlásit se" nehledá.
- **Návrh — do SMTP:** e-mail „ať se ti rozhodčí může ozvat"; větu o odkazu
  vypustit; u zablokovaného „Napiš rozhodčímu, odblokuje tě." **Po SMTP:**
  „Poslali jsme ti odkaz na {e-mail}. Klepni na něj — rozhodčí pak vidí, že
  adresa je tvoje." Větu o e-mailu jen po založení účtu, ne po obnově. Odkaz
  přejmenovat na „**Zapomněl jsem heslo**".

### 5. „Ozvi se rozhodčímu" — bez jména a kontaktu (S8, S9, S5)
- **Nález** — `PrihlaskaKapitana.cs:113,115`, `PrihlaskyRocniku.cs:44`,
  `PrevzetiLodi.cs:49` „Domluv se s ním napřímo", `NarokNaLod.cs:78`.
  Žádná z hlášek ani stránka neříká komu a jak.
- **Proč to vadí** — řekne krok, který nováček udělat nemůže (Miloše nezná).
- **Návrh** — kde je kontakt v datech, vložit ho: „Ozvi se rozhodčímu
  ({jméno}, {telefon})"; kde není, raději „Rozhodčí se ti ozve na {e-mail}".
  Kontakt dodá 3-ux/5-jachting.

### 6. Převzetí, když majitel účet má, zamlčí následek (S5)
- **Nález** — „Požádej ho, ať tě k ní připojí — v appce nebo na webu v Moje
  lodě" (`PrevzetiLodi.cs:47`). Připojením je člověk posádka/kapitán, ne
  majitel; úkon se v Mých lodích jmenuje jinak („Připojení k lodi",
  „žádost o loď", v API „nárok" — `NarokNaLod.cs:140`).
- **Proč to vadí** — kupec dostane radu, po které loď nevlastní, a hledá slovo, které tam není.
- **Návrh** — „Loď má majitele s účtem. Převod na tebe zatím zařídí jen
  rozhodčí — napiš mu." (dokud převod neexistuje). „Nárok" z hlášek
  pro uživatele vyhodit, říkat „žádost".

### 7. Technické hlášky ve tváři nováčka (S2)
- **Nález** — „API odpovědělo 500." (`registrace-lodi.ts:93,144`),
  „Přihlášku se nepodařilo odeslat (409)." (`prihlaska-kapitana.ts:59`),
  „Poskytovatel odmítl vyměnit kód za token." (`prihlaseni/nepovedlo-se/page.tsx:32`).
- **Proč to vadí** — neřekne, co se stalo ani co dál; „API" a „token" nikdo nezná.
- **Návrh** — „Něco se pokazilo u nás, loď se neuložila. Zkus to za chvíli;
  když to nepůjde, napiš rozhodčímu." Kód do logu, ne na obrazovku.

### 8. Appka čekajícímu kapitánovi říká nepravdu (S12, ⚠️ ověřeno)
- **Nález** — `app/src/app/ucet.tsx:111–112`: „Účet existuje, ale role se
  udělují ručně — do té doby vidíš totéž co nepřihlášený."
- **Proč to vadí** — čekající čte, že má o něco žádat; o přihlášce ani slovo.
- **Návrh** — u účtu s čekající lodí: „{Loď} čeká na schválení do poháru
  2027. Až ji rozhodčí schválí, uvidíš ji tady."

### 9. Drobnosti
- Nápověda „E-mail z přihlášky… spáruje se" (`napoveda/page.tsx:115`) mluví o
  zrušeném formuláři. Drobečky u přihlášky: „Ročník" místo jména (`prihlaska/page.tsx:48`).

## Co bych potřeboval vědět
- **Filip:** souhlasíš s „přihláška do poháru" místo „registrace"? Miloš ve
  výzvě říká „registrujte se" (`VSTUP-LODI.md:208`) — jde o to, které slovo
  použije on na Facebooku, aby sedělo s webem.
- **5-jachting:** říká se na Orlíku stolu v den regaty „registrace", nebo
  „prezence"? Podle toho, které slovo kapitánovi uvolníme.
- **3-ux:** kde kapitán uvidí stav přihlášky do poháru a důvod vrácení?
  Napíšu k tomu texty pro všech pět stavů, až bude místo.
- **9-rizika:** smí hláška o čekajícím převzetí jmenovat dosavadního majitele?
- **Filip/Miloš:** jaký kontakt na rozhodčího smí být v hláškách veřejně.
## Čeho se nedotýkám
- Kde výzva stojí a jak je vidět (2-design, 1-ergonomie) — řeším jen její slova.
- Jestli má kapitán dostat obrazovku pro vrácenou přihlášku (3-ux).
- Pravidla schvalování, převod lodi mezi účty, slučování lodí (5-jachting,
  9-rizika) — jen jak o nich hlášky mluví.
- Právní znění souhlasu (`Souhlas.ZneniV3`) — beru ho jako pevné.
