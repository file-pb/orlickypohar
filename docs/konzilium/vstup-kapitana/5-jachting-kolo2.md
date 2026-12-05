# jachting na Orlíku — kolo 2

## Kde ustupuju
- **B(2) — vazby po předání: ustupuji 9-rizika.** Při předání se zruší cizí vazby Majitel
  a Kapitán a zneplatní se klíče lodi. Posádka zůstane a novému majiteli se ukáže k pročištění.
  Moje „jen nabídnout rozhodčímu“ (kolo 1, bod 11) přidávalo rozhodčímu otázku, na kterou je
  v praxi vždycky stejná odpověď. Kdo loď prodal, k ní nemá co přihlašovat. Když prodávající
  jezdí dál jako posádka (to se stává), pozve ho nový majitel stejně jako kohokoliv jiného.
- **I — „moje / půjčená loď“ (bod 5) dávám do „později“.** Průchod bez ní projde. Za cenu,
  že ve výsledcích stojí jako majitel ten, kdo loď přihlásil. To je dnešní stav sešitu
  i tak a otázka navíc by se týkala každého.
- **I — povinný typ lodi (bod 6) pouštím.** Typ zůstane nepovinný. Rozhodčí může kategorii
  při schválení změnit (rámec 3), takže chybný návrh nic nezablokuje. Kritéria kategorií
  ale držím jako jednu větu pod výběrem. Není to pole ani krok, viz J.
- **I — slučování lodí (bod 4) dávám do „později“.** Je vzácné, duplicitám předejde nabídka podobných lodí.
- **D — „Vrátit“ do doby opravy schovat: souhlasím s 3-ux.** V oboru se k doplnění vrací
  nejčastěji kvůli kategorii, a tu rozhodčí opraví sám rovnou při schválení. Zbytek vyřeší
  telefonem. Úkon, po kterém kapitán nic nevidí, je horší než žádný.

## Kde držím
- **B(1) — souhlas ani lhůta prodávajícího ne, ale převzetí musí jít vrátit.** Na Orlíku se
  o prodeji ví: rozhodčí loď i lidi zná a změnu majitele dnes potvrdí telefonem. ČSJ vlastnictví
  yardstickových lodí nevede. Doklad, pokud je potřeba, je osvědčení nebo technický průkaz
  plavidla na jméno kupce, případně kupní smlouva, a ukazuje se u prezence. Lhůta by kupce
  zdržela kvůli člověku, kterému je loď jedno, a podvod by stejně nezastavila. Ten zastaví
  rozhodčí, který prodávajícímu zavolá. Proto musí platit:
  - rozhodčí u žádosti vidí poslední kontakt dosavadního majitele (9-rizika, bod 2),
  - druhé klepnutí s větou následku a úkon *Vrátit převzetí* zapsaný v historii,
  - dosavadní majitel v *Moje lodě* uvidí, že loď přešla, a jedno *„To není pravda“*
    pošle rozhodčímu. Jeho souhlas tedy není podmínka, ale může se ozvat. Až pojede pošta,
    přijde mu i e-mail.
- **D — oprava vrácené přihlášky. Co smí kapitán změnit, záleží na tom, jestli má loď výsledky.**
  - **Loď bez výsledků** (nová, čeká): kapitán opraví všechno, tedy název, plachtu, typ i návrh
    kategorie. Žádnou historii tím nezkreslí.
  - **Loď s výsledky** (převzetí, obnova): kapitán opraví typ a návrh kategorie. Název
    a plachtu mění jen rozhodčí, protože jinak by se přepsaly výsledkové listiny minulých let.
  Kapitán pravidlo znát nemusí: zamčená pole nese věta „změnu jména řekni rozhodčímu“.
- **I — majitel a jméno lodi ve výsledcích platné pro ročník (bod 2). Je to podmínka pro B.**
  Dokud převzetí neexistuje pro lodě s účtem, týká se to jen převzetí lodí bez účtu (S4). Jakmile
  se postaví B, každé předání přepíše jméno majitele v pořadí všech minulých ročníků
  (`PoradiEndpoints.cs:164`, `SerieEndpoints.cs:158`). Bez kroku navíc; jde o přesnost.
- **I — kormidelník (bod 3): držím, v nejlevnější podobě.** Jedno pole *Kormidelník*
  předvyplněné přihlášeným, takže v obvyklém případě to stojí 0 klepnutí. Bez něj průchod
  projde, ale zapíše nepravdu. Kormidelník se ukazuje ve výsledcích regaty
  (`ZavodEndpoints.cs:226, 416`) a podle nápovědy ho nikdo ve správě neopraví
  (`napoveda/page.tsx:748`). Majitel, který přihlásí loď a kormidluje syn, je na Orlíku běžný.
- **I — přejmenování a změna plachty rozhodčím (bod 4).** Je to jeden formulář ve správě lodí
  s historií „dříve …“. Bez něj je S6 neprůchozí: loď přejmenovaná po koupi nejde vést pod
  skutečným jménem, aniž by se rozpůlila historie. Vedle toho to potřebuje D (zamčená pole).
  Proti zneužití (9-rizika): jen rozhodčí a správce, se zápisem v historii.
- **J3 — „i s body z minulých let“ držím.** Pohárové body platí v ročníku, ve kterém je loď
  získala, a do nového se nepřenášejí. 8-pr chválí dobrý pocit. Ten zůstane i ve větě
  „výsledky z minulých let zůstanou u lodi“, jen bez slibu náskoku, který pohár nedává.

## Kde jsme se shodli
- Shoda 1–5 moderátora: souhlasím. K bodu 2 z oboru: kontakt pro přihlášky je ve vypsání
  standardní součást (pořadatel, hlavní rozhodčí). Web ho tedy nevymýšlí, jen opisuje to,
  co by mělo stát ve vypsání. Jestli ho smí ukázat veřejně, rozhodne Filip.
- **F — slovník z oboru:**
  - stůl v den regaty je ve vypsání **prezence** („prezence 8:00–9:30 v klubovně“).
    „Registrace“ se říká také, ale méně. Navrhuji „prezence“ v nových textech, právní znění
    souhlasu s „u registrace“ nechat, význam je stejný;
  - vstup do poháru: **přihlásit loď do poháru 2027 / přihláška do poháru** (souhlas
    s 4-jazyk). Mezi jachtaři se běžně říká „jedeš letos pohár?“, takže **„jet pohár“
    je přirozené** a hodí se do výzvy;
  - regata: **přihláška na regatu**. Úkon pořadatele **zapsat do startovní listiny**,
    na místě **potvrdit prezenci**;
  - kategorie se mezi lidmi říkají „pod sedm“, „nad sedm“ a „race“ (dojem z hovoru, ověřit
    u Miloše). Pod výběr bych dal: *„Pod 7 m a Nad 7 m podle délky trupu. Race pro lodě
    stavěné na závodění, bez ohledu na délku. Nevíš? Vyber podle délky, rozhodčí upraví.“*
    Přesné kritérium Race musí potvrdit Miloš;
  - krátká adresa ano: hlavní `/prihlaska`, `/registrace` na ni přesměruje, protože Miloš
    na Facebooku řekne „registrujte se“.
- **J:** souhlasím s 1, 2, 4–16. J17 jen s Milošovým ověřením (hranice 12 m² u VMP je neověřená).

## Nové, co vylezlo z cizích posudků
- **9-rizika 5 (host se přilepí jménem): z oboru silně pro.** Na Orlíku jezdí rodiny, otec
  a syn stejného jména na dvou lodích jsou běžná věc. Párování jménem tam zaručeně trefí
  špatného člověka.
- **9-rizika 1 (kdo zabere název, zablokuje loď): kořen je v tom, že loď se pozná jen podle
  názvu.** Dvě různé lodě stejného jména jsou realita (Anička, Bára). Doplnění k J: nová loď
  se stejným názvem a **jiným** číslem plachty je jiná loď. Hláška „odliš ji v názvu“
  (`RegistraceLodi.cs:105–107`) nutí psát do evidence jméno, které na trupu není.
- **1-ergonomie 3 (nést regatu přes registraci): z oboru pro.** Většina nováčků přijde poprvé
  přes konkrétní regatu (`VSTUP-LODI.md`, *Přes regatu*). Schválení má rovnou založit
  přihlášku na tu regatu, jinak ji nováček po schválení zmešká.
- **Odpověď 3-ux a 1-ergonomii na četnost (odhad, ověří Miloš):** z ~37 lodí ročníku 2026 mění
  majitele řádově několik lodí za rok, nejčastěji v zimě. Přejmenování je vzácnější a obvykle
  přijde s prodejem. Nová plachta je vzácná. S5 tedy není hromadný případ, ale každý prodej
  dnes skončí ve zdi, a to vždycky před první regatou sezóny.

## Use case kapitána z mého oboru

**UC-J1 — Koupil jsem v zimě ojetou loď, prodávající má účet**
- *Start:* odkaz od Miloše „přihlaste lodě do poháru 2027“ → `/prihlaska`.
- *Kroky:* napíše název „Modrá Laguna“ → hned (před heslem) *„Loď už v poháru jela, vede ji
  účet předchozího majitele. Koupil jsi ji? Požádej o předání, rozhodne rozhodčí Miloš N.“*
  → *Koupil jsem ji, požádat o předání* → jméno, telefon, e-mail, heslo, kategorie
  předvybraná z loňska → odeslat.
- *Konec:* *Moje lodě*: „Modrá Laguna — předání a přihláška do poháru 2027 čekají na
  rozhodčího (Miloš N., tel.)“. Rozhodčí jedním úkonem *Předat a schválit*, s větou následku
  a s kontaktem prodávajícího. Kupec vidí „v poháru“. Prodávající vidí „loď přešla na …,
  není to pravda?“. Výsledky 2026 dál ukazují prodávajícího.
- *Měřítka:* jeden stav na jednom místě; žádné rozhodnutí navíc; čeká se jen na rozhodčího;
  mluví se o koupi a předání, ne o nároku ani vazbě.

**UC-J2 — Loď přihlásím já, kormidlovat bude syn**
- *Start:* úvod → *Další regata* → *Přihlásit loď*.
- *Kroky:* loď vybraná → pole *Kormidelník* předvyplněné „Jan Novák“ → přepíše na „Petr Novák“
  → posádka → souhlas → *Přihlásit*.
- *Konec:* pořadatel zapíše do startovní listiny jedním klepnutím. Ve výsledcích stojí loď,
  kormidelník Petr Novák, a v pořadí poháru loď a majitel Jan Novák.
- *Měřítka:* v obvyklém případě (kormidluju sám) žádné pole navíc; výsledek říká pravdu.

## Podmínka
1. **Předání lodi s účtem (B) nestavět dřív, než výsledky minulých ročníků drží tehdejšího
   majitele a jméno lodi.** Jinak každé předání přepíše historii.
2. **Předání musí jít vrátit a rozhodčí u něj musí vidět kontakt dosavadního majitele.** Je to
   náhrada za souhlas a lhůtu prodávajícího. Bez ní by stačil jeden omyl nebo podvod
   a nedalo by se to vzít zpátky.
