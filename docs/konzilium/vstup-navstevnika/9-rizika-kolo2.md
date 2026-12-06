# Bezpečnost a rizika — kolo 2

Produkce dnes běží `a5de9cbc` (`/verze`, 7. 12. 2026). Nic se neodesílalo.

## Kde ustupuju

**E — hláška „účet s tímhle e-mailem už existuje“ (3-ux, 7-psycholog).**
Odpověď neprozradí účet jen tehdy, když nová adresa i stará dostanou totéž.
To by znamenalo nepřihlásit nového kapitána hned, ale až po ověření mailu.
Rozdíl by stejně prozradilo chování: nový skončí přihlášený na *Hotovo*,
starý ne. Plné utajení by tedy stálo přerušení u každého nováčka, a to za to
nestojí. Jména majitelů lodí jsou veřejná a hláška k nim přidá jen e-mail.
Ustupuju na **„jinak“**, se třemi pojistkami místo mlčení:
1. **Když se heslo shoduje, jde o majitele adresy.** Formulář má e-mail
   i heslo. Při existujícím účtu nejdřív zkusit `prihlasHeslem` s nimi
   (`prihlaseni-heslem.ts:165`, cesta už v `odeslat/route.ts:162–163` je)
   a při úspěchu pokračovat s lodí. Loňský kapitán, který zapomněl, že účet
   má, ale heslo používá stejné, projde, aniž by hlášku viděl.
2. **Když se heslo neshoduje**, ukázat pravdivou hlášku „Účet s tímhle
   e-mailem už je. Přihlas se, loď počká“ s odkazem na přihlášení se
   zachovanou rozepsanou lodí. Majiteli adresy navíc poslat mail „Někdo
   s tvým e-mailem právě přihlašoval loď {loď}. Byl jsi to ty? Přihlas se.
   Nebyl? Nic nedělej.“ Tím se zábor adresy (kolo 1, bod 2) dozví ten,
   koho se týká.
3. **Výčet zpomalit.** Hláška se počítá do limitu na e-mail i na IP
   (podmínka níž). Bez limitu je to věštírna, s limitem je to drobnost.

## Kde držím

**A — účet posádky jen s kódem. Ostatní posádka účet nedostane.**
Spojuju to s 5-jachtingem a nevidím v tom spor. Pro riziko je nejlepší, aby
vzniklo co nejmíň účtů, a závěr *vstup-kapitana* bod 8 rozdělení už dělá na
straně kapitána: *„Bude loď vidět u sebe“* → kód, *„Jen poveze telefon“* →
odkaz do telefonu bez účtu. Rozhodnutí:
- **QR z papíru u prezence otevírá pozvánku telefonu**, ne zakládání účtu.
  Papír je veřejný: leží na stole, fotí se přes rameno a platí pro celou
  posádku. Kdyby zakládal účty, mohl by si účet u lodi založit každý, kdo
  stál u stolu.
- **Účet vzniká jen z kódu, který kapitán vystavil v *Přidat do posádky***
  konkrétnímu člověku. Na `/pripojeni` nepřihlášený s **ověřeným** kódem
  uvidí jméno, e-mail, heslo a *Připojit se a založit účet* (1-ergonomie
  bod 1, 3-ux bod 1). Bez platného kódu se formulář účtu neukáže vůbec.
- **Kudy se ti dva rozdělí:** už u kapitána (bod 8), ne na první obrazovce
  posádky. Pozvaný nevybírá, je-li „stálý“. Rozhoduje to, co dostal:
  odkaz telefonu nebo kód.
Když se rozhodne proti mně (každý kód, i z papíru, zakládá účet), vzniknou
účty lidí, kteří jeli jednou. To je přesně, co Filip nechce. A jeden
vyfocený kód pak pustí neomezeně účtů (viz *Nové*).

**7-psycholog k 15 minutám:** platnost se nemá prodlužovat. Kód se ověří
při prvním zadání, a tenhle formulář ho pak drží čtvrt hodiny pro sebe
(cookie, jako dnes `akce.ts:21`). Ověřovací mail se do čtvrt hodiny vejít
nemusí: účet se přihlásí hned (`odeslat/route.ts:163` to umí) a mail se
ověří později, stejně jako u kapitána.

**D — který návrh je podmínka.**
**Podmínka je úklid, ne přestavba pořadí.** Úklid pokryje obě cesty, které
účet zakládají: přihlášku lodi i kód posádky. Pořadí by se muselo přestavět
v každé zvlášť a ta druhá se teprve navrhuje. Konkrétně: jednou denně
smazat u poskytovatele účet, který nemá žádnou vazbu k lodi, žádnou
čekající přihlášku ani žádost a je starší 7 dní. Počet smazaných ukázat ve
správě. Teprve to číslo řekne, jestli přestavba pořadí (loď nejdřív, účet
po ní) stojí za práci. Bez úklidu nestavět ani kód pro posádku, protože by
přidal druhý zdroj sirotků: kód vyprší mezi založením účtu a uplatněním.

**F — lišty na formulářích.** Nemám námitku z rizik. Jen pás partnerů nesmí
překrývat tlačítko, které zakládá účet. Kdo nevidí, co odesílá, odešle to
dvakrát.

## Kde jsme se shodli

- **A:** bez platného kódu žádný formulář účtu. Obecné *Registrace* nikde
  (1, 3, 5, 7 a já; rámec moderátora).
- **G 4:** `pozadejOLod` nepřihlášenému neukazovat. Žádost bez kódu je
  slabší vazba než kód: kdo si vybere loď ze seznamu, ji neprokázal. Účet
  přes žádost proto nezakládat nikdy (otázka 1-ergonomie, bod 6).
- **G 1–3, 5–11:** z rizik bez námitky. U G 9 (stránka pro 429) držet strop
  v nginx (`default.conf`, `rate=2r/s`). Měnit se má jen to, co člověk
  uvidí.
- **5-jachting, host přes pořadatele:** ano, je to nejbezpečnější cesta
  nováčka. Žádný účet, žádný mail a člověk, který ho zapisuje, ho vidí.
- **8-pr, seznam lodí na `/pripojeni`:** není to únik. Názvy lodí jsou
  veřejné (*Lodě ročníku*) a výběr jde přes veřejné čtení
  (`lib/pripojeni.ts:240`). Zkušební lodě jsou vada dat (moderátor), ne
  bezpečnosti.

## Nové, co vylezlo z cizích posudků

**Kód jde použít neomezeně.** `KodySprava.cs:79` jen počítá `kod.Pouzit++`
a strop nemá. Dnes to nevadí, protože k uplatnění je potřeba účet a ten
vzniká jen s lodí. Až kód začne zakládat účty (A), z jednoho vyfoceného
kódu jde za 15 minut založit neomezeně účtů, každý jako posádka cizí lodi
a každý s mailem na libovolnou adresu. **Návrh:** kód, který zakládá účet,
smí založit nejvýš tolik účtů, kolik kapitán při vystavení zadal (výchozí 1).
Nový účet se kapitánovi ukáže v *Kdo se mnou jezdí* s možností odebrat ho.

**Hrozí sirotek z kódu.** Na kód platí totéž, co kolo 1 bod 1 našlo
u přihlášky: když selže přihlášení po založení účtu
(`odeslat/route.ts:170–172`), účet bez lodi zůstane. Zakládání účtu
a uplatnění kódu musí proběhnout v jednom požadavku, nebo musí platit
úklid z D.

## Podmínka

1. **Úklid účtů bez lodi** (D) musí běžet dřív, než se otevře druhá cesta
   k účtu (kód posádky), a dřív než lednová výzva.
2. **Limit na e-mailovou adresu, v Postgresu** (kolo 1, body 2 a 3):
   nejvýš 1 mail na adresu za 24 h a omezený počet pokusů na adresu, pro
   přihlášku i pro kód posádky. Dnešní limit drží jen paměť procesu a bere
   první položku `x-forwarded-for` (`limit-ip.ts:21`). Platí-li, že Traefik
   tu hlavičku od Cloudflaru nechává, nebrzdí dnešní limit nic. Do té doby
   nestavět nic, co rozesílá poštu na zadanou adresu.
