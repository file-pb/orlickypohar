# 4-jazyk — kolo 2

Bez prohlížeče, takže nic z níže není měření pod cizí cookie; podklad je kód.

## Kde ustupuju

**C, proti 5-jachtingu i proti sobě: *Lodě ročníku* stahuju. Navrhuji
holé *Lodě*.** 5-jachting má pravdu v tom, že „ročník" je slovo pro rok
a pořadí, ne pro to, jestli loď boduje. Moje námitka proti *Lodě v poháru*
přitom platí dál: nadpis lže o lodích, které čekají, jsou vrácené nebo
deaktivované. Nový důvod, proč nepotřebujeme ani jedno doplnění: h1 okna
ročníku je apozice `{ročník} — {agenda}` (`pruh-rocniku.tsx`,
`NadpisRocniku`), takže soutěž už nese nadpis sám:

| Jméno tabu | Jak vyjde h1 | Vada |
|---|---|---|
| Lodě v poháru | *Orlický pohár 2026 — Lodě v poháru* | „pohár" dvakrát; lže o čekajících |
| Lodě ročníku | *Orlický pohár 2026 — Lodě ročníku* | „ročník" je navíc a podle 5 je to slovo z jiného oboru |
| **Lodě** | *Orlický pohár 2026 — Lodě* | žádná |

*Lodě* se skloňují bez potíží (*v Lodích*), plná i krátká podoba je
stejná (ZAVER bod 4) a jméno nezávisí na `POHAR`, který může být „série".
Slovo z oboru se nestratí, jen se přesune tam, kde je pravdivé:
**do nadpisů oddílů**, viz Podmínka.

**E, proti sobě: podtab „Regaty poháru" stahuju.** 3-ux a 5-jachting
dávají akce do vlastního sbaleného oddílu pod regaty, místo podtabu
*Pohár · Komunitní akce* (`kalendar/page.tsx:138–145`). Když podtab
zmizí, není co přejmenovávat.

**Vlastní kolo 1, bod 3: „Opravit výsledky uzavřené regaty" stahuju.**
Sloveso „opravit" už nese běžná práce. *Co teď* dává pořadateli úkol
*„Opravit vrácené výsledky — Izolepa"* (`[serie]/page.tsx:241`). Se stejným
slovesem by výjimka byla zase na ráně, tentokrát v jazyce. Výjimka už jméno má a je to
skutečný zámek: *„Vzít uznání zpět…"* (`uznani.tsx:106`, 9-rizika dobře 4).
Nové sloveso nevymýšlet.

## Kde držím

**B, přizván, s 3-ux, 5-jachtingem a 6-byznysem proti 1-ergonomii
a 7-psychologovi: `/vysledky` přesměrovat na *Co teď*.** Nový důvod je, co
člověk přicházející ze záložky skutečně čte. Záložka se nejmenuje *Zápis
výsledků*, ale **„Výsledky — správa"** (`vysledky/page.tsx:14`, titulek
stránky). Přichází tedy hledat slovo *výsledky*. *Co teď* mu ho dá
v nadpisech úkolů, jako sloveso s předmětem: *„Uznat výsledky — …"*
(`:303`), *„Opravit vrácené výsledky — …"* (`:241`), *„Zapsat dojezdy — …"*
(`:278`). Na *Regatách* to slovo v řádku nestojí, je tam jen průběh
*„2 rozjížďky venku"* a čtenář by musel hádat, že je to totéž.
K otázce moderátora: pořadatel ročníku úkol *Opravit vrácené výsledky*
v *Co teď* má. Brána je `smi(…Organizator, serie, zavod)` (`:239`) a
pověření na celý ročník ji podle mého čtení splní. Ověřit to má 3-ux,
podle zadání je to jeho. *Uznat výsledky* dostane jen rozhodčí (`:301`),
a to je správně.

**K otázce 3-ux z kola 1 (hláška po přesměrování): ano, jedna věta, ale ne
„Zápis výsledků je teď v Co teď".** Ta věta lže, protože nic se
nepřestěhovalo, tab se rozpustil. Je i neohrabaná, protože *Co teď* se
nedá skloňovat. Návrh na sezónu (proužek podle 7-psychologa):
*„Výsledky se zapisují v okně regaty. Co čeká na tebe, je tady."*

**E: tab se jmenuje *Regaty*, i když nese akce. Neplatí to bezpodmínečně.**
Jméno nelže jen tehdy, když akce stojí v **oddílu s vlastním nadpisem**,
který řekne, čím nejsou, a když to řekne i popis tabu. Dnešní popis
*„Kdy se která jede a co u ní visí"* (`co-smim.ts:229`) akce nezmiňuje.
Návrh: nadpis oddílu **„Komunitní akce"** a pod ním věta, kterou stránka
už má: *„Do poháru se nepočítá a nemá výsledky ani přihlášky lodí"*
(`kalendar/page.tsx:232`). Popis tabu: *„Regaty a akce ročníku: založit,
termín, zveřejnit."* *Regaty a akce* jako jméno ne: na 390 px by krátká
podoba byla zase *Regaty*.

## Kde jsme se shodli

- Shody 1–6 z KOLO2 podepisuji beze změny. U shody 3 (*Přihlášky* jen
  v okně regaty) připomínám, co z ní plyne v textech. Hláška
  `prihlasky/page.tsx:171` *„Přihlášky své regaty najdeš v kalendáři"*
  (3-ux bod 4) a moje `lode/page.tsx:253` musí vést přímo do
  `prihlasky/{zavod}`. Odkaz na tab regat nestačí.
- 1-ergonomie bod 6: odkazy na kotvu, text odkazu pojmenuje cíl
  (*„termín upravíš v Regatách"*), ne starý tab.
- 7-psycholog bod 3: „bez kapitána" nepsat jako „čeká". Je to i jazyková
  vada: slovo „čeká" na 36 lodích přestane znamenat „čeká na posouzení".

## Nové, co vylezlo z cizích posudků

1. **Zveřejnění má ve sloučeném tabu dvě slovesa.** Regata má
   *„Zveřejnit"* / *„Skrýt regatu"* (`stav-regaty.tsx:119`), ročník
   *„Pustit ročník ven"* / *„Skrýt ročník…"* (`kalendar/page.tsx:185,189`,
   `lib/rocnik.ts:30`). Dokud byly na dvou obrazovkách, rozdíl nebyl vidět.
   Na jednom tabu *Regaty* bude čtenář hledat rozdíl. Žádný není. Návrh:
   **„Zveřejnit ročník…"** s druhým klepnutím (9-rizika) a tlačítkem
   *„Opravdu zveřejnit ročník {název}"*, tedy ve stejném tvaru jako
   skrytí. Stav *„Ročník je venku"* může zůstat, protože *venku* je
   zavedené slovo pro stav, ne pro úkon.
2. **„Další úkony…" (2-design bod 3) neříká, co skrývá.** Pod tím nápisem
   mají ležet Deaktivovat, Vyndat z poháru a Odmítnout. Rozbalovač bez
   předmětu je stejná vada jako holé „Přihlásit". Pokud 9-rizika přijme
   patku *„Co se nedá vrátit"* (bod 3), je to lepší nadpis, protože
   říká, proč je to schované. Pozor ale: deaktivace vratná je
   (9-rizika ji tam sám nedává), takže pod tím nadpisem ležet nesmí.
3. **„Uzavřené regaty" (1-ergonomie) proti „Odjeté regaty" (7-psycholog,
   3-ux).** Nejsou to synonyma. *Odjetá* je stav (`Odjety`), *uzavřená*
   v kódu není. Podle pracovní definice G jdou do sbaleného oddílu
   **uznané a zrušené**. Odjetá neuznaná regata zůstává nahoře, takže
   nadpis „Odjeté" by o ní lhal. Návrh: **„Uznané a zrušené regaty (8)"**.

## Podmínka

**Ve sloučeném tabu *Lodě* nese slovo „v poháru" jen oddíl lodí, které
v poháru opravdu jsou.** Nadpisy oddílů podle osy stavu přihlášky (jedna
osa, 7-psycholog bod 5), ve slovníku kapitána (`slovnik-kapitana.ts`:
přihlášku rozhodčí *posoudí*):

- **Čekají na posouzení (n)**
- **Vrácené k doplnění (n)**
- **V poháru (n)**
- **Deaktivované (n)**, a jsou-li, **Odmítnuté (n)** (`prihlasky/page.tsx:37`)

Kapitánství je vlastnost řádku, ne další oddíl. Bez tohoto rozdělení
nedržím ani *Lodě*: holý nadpis přestane lhát, jen dokud lež nepřenese
počítadlo *„V poháru 37"* nad lodí, která čeká.
