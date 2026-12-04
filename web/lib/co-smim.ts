import type { Ja } from "@/lib/ja";
import type { components } from "@/lib/schema";

/**
 * Co kdo smí — jediný zdroj pravdy pro nabídku i rozcestník.
 *
 * <b>Proč to vůbec je.</b> Nabídka pod ikonkou účtu si dřív pravidla
 * odvozovala sama a počítala je jen z rolí na ročník. Kdo měl roli na celý
 * web a žádnou v ročníku, neviděl ročníkové položky, ačkoliv na ty obrazovky
 * smí — a po zadání adresy ho pustily (audit, 6. 10. 2026). Dvě místa, která
 * si o oprávněních vedou vlastní pravdu, se rozejdou; tohle je proto jedno.
 *
 * <b>Rozhodování je opsané z `Prava.Smi`</b> na serveru, včetně toho, že
 * rozhodčí není stupeň. Pravda o právech leží tam a hlídají ji její testy;
 * tady se opisuje, aby se nenabízel odkaz na obrazovku, ze které se vrátí
 * „nemáš práva" — slib naprázdno je horší než chybějící odkaz.
 */

export type Role = NonNullable<components["schemas"]["Role"]>;

/** Jedno udělené právo. `serie` prázdná znamená celý web. */
export type Udelena = { role: Role; serie: string | null; zavod: string | null };

/** Na co se ptáme. `zavod` prázdný je otázka na celý ročník. */
export type Pozadavek = { role: Role; serie: string | null; zavod?: string | null };

export const NAZVY_ROLI: Record<Role, string> = {
  Ctenar: "čtenář",
  Editor: "editor",
  Organizator: "pořadatel",
  Rozhodci: "rozhodčí",
  Spravce: "správce",
};

/** Udělená práva přihlášeného, ročníková i ta na celý web, v jednom seznamu. */
export function prava(ja: Ja | null): Udelena[] {
  if (!ja) return [];

  return [
    ...(ja.opravneni ?? []).map((o) => ({
      role: o.role as Role,
      serie: o.serie,
      zavod: o.zavod ?? null,
    })),
    // Role na celý web (od 22. 9. 2026). Starší API pole nevydává, proto `??`.
    ...(ja.web ?? []).map((role) => ({ role: role as Role, serie: null, zavod: null })),
  ];
}

/** Obsahuje udělená role tu požadovanou? Opsané z `Prava.Pokryva`. */
function pokryva(udelena: Role, pozadovana: Role): boolean {
  switch (pozadovana) {
    case "Ctenar":
      return true;
    // Rozhodčí je funkce v procesu, ne stupeň: nedá ho editor ani organizátor.
    case "Rozhodci":
      return udelena === "Rozhodci" || udelena === "Spravce";
    // Organizátor píše i na blog, takže obsahuje editora. Obráceně ne.
    case "Editor":
      return udelena === "Editor" || udelena === "Organizator" || udelena === "Spravce";
    case "Organizator":
      return udelena === "Organizator" || udelena === "Spravce";
    case "Spravce":
      return udelena === "Spravce";
  }
}

/**
 * Smí ten, kdo má tahle práva, to, na co se ptáme? Opsané z `Prava.Smi`:
 * širší rozsah pokrývá užší, ne naopak.
 */
export function smi(udelena: Udelena[], co: Pozadavek): boolean {
  if (co.role === "Ctenar") return true;

  return udelena.some((u) => {
    // Právo na celý web platí všude, včetně otázky na web samotný.
    if (u.serie === null) return pokryva(u.role, co.role);

    // Na celý web nestačí žádné právo na ročník.
    if (co.serie === null) return false;
    if (u.serie !== co.serie) return false;

    // Právo na jednu zastávku platí jen na ni; právo na ročník i na jeho zastávky.
    if (u.zavod !== null && u.zavod !== (co.zavod ?? null)) return false;

    return pokryva(u.role, co.role);
  });
}

/** Ročníky, kde má člověk aspoň jedno právo. Role na celý web pokrývá všechny. */
export function rocniky(udelena: Udelena[], vsechny: string[]): string[] {
  if (udelena.some((u) => u.serie === null && u.role !== "Ctenar")) return vsechny;

  return [...new Set(udelena.filter((u) => u.serie !== null).map((u) => u.serie!))];
}

/** Zastávky, na které člověk dosáhne. Prázdné znamená „na všechny v ročníku". */
export function jenSveZastavky(udelena: Udelena[], serie: string): string[] | null {
  // Kdo má právo na celý ročník nebo na celý web, není omezený na zastávky.
  const naCelyRocnik = udelena.some(
    (u) => (u.serie === null || u.serie === serie) && u.zavod === null && u.role !== "Ctenar",
  );
  if (naCelyRocnik) return null;

  return [...new Set(udelena.filter((u) => u.serie === serie && u.zavod).map((u) => u.zavod!))];
}

/** Jedna položka rozcestníku: kam se jde, co se tam dělá a z čeho to plyne. */
export type Polozka = {
  nazev: string;
  popis: string;
  kam: string;
  /** Role, ze které právo plyne — kvůli „co mám pod jakou rolí". */
  role: Role;
  /**
   * Nápis do řádku, kde se položky vypisují za sebou — v kalendáři jich
   * je u každé regaty pět a „Plachetní směrnice" by řádek zlomilo. Nese
   * ho jen to, co se takhle vypisuje; jinde se bere `nazev`.
   */
  kratky?: string;
  /**
   * Jméno pro úzkou dlaždici — zkrácené, ale pořád titulek, ne slovo do
   * věty jako `kratky`. Tvary jsou Filipovy (29. 10. 2026) a vycházejí
   * z Milošova slovníku: „Plachetní směrnice" unese „P. směrnice",
   * „Závodní trať" unese „Z. trať", „Živé polohy lodí" unesou „Lodě živě".
   *
   * <b>Zapne se, až když je potřeba</b> — rozhoduje o tom šířka dlaždice
   * (`@container` v `globals.css`), ne velikost okna. Kde se dlouhé jméno
   * vejde, zkratka se nikdy neukáže, a proto ji nese jen to, co je dlouhé.
   */
  uzky?: string;
};

/**
 * Jedna podoba položky — táž obrazovka, ale jiná role a jiná věta o tom,
 * co se tam dělá.
 */
type Varianta = Polozka & {
  pozadavek: Pozadavek;
  /**
   * Doplňující podmínka pro otázku, na kterou se jedním `Pozadavek`em
   * zeptat nejde — totiž „má roli aspoň na jedné regatě ročníku".
   * Požadavek míří na jeden rozsah a otázka na celý ročník pověření
   * k jedné zastávce schválně nepokrývá (`smi`).
   */
  kdyz?: (udelena: Udelena[]) => boolean;
};

/** Je pořadatelem aspoň jedné regaty tohohle ročníku? */
function poradatelemVRocniku(udelena: Udelena[], serie: string): boolean {
  return udelena.some(
    (u) => (u.serie === null || u.serie === serie) && pokryva(u.role, "Organizator"),
  );
}

/**
 * Smí psát aspoň u jedné regaty tohohle ročníku?
 *
 * Táž otázka jako u pořadatele, jen o stupeň níž: server u přehledu článků
 * neptá na ročník, ale na <c>KdeSmiAsync(Role.Editor)</c>
 * (`ClankySpravaEndpoints:341`), což vrací i pověření k jednotlivým
 * zastávkám. Pořadatel zastávky je tím pádem editor té zastávky
 * (`pokryva`), a server ho pustí.
 */
function editoremVRocniku(udelena: Udelena[], serie: string): boolean {
  return udelena.some(
    (u) => (u.serie === null || u.serie === serie) && pokryva(u.role, "Editor"),
  );
}

/**
 * Z několika podob položky ta, na kterou člověk doopravdy má.
 *
 * <b>Proč to není jedna role na položku.</b> Server u výsledků, přihlášek
 * i směrnic pouští <b>pořadatele zastávky nebo rozhodčího ročníku</b>
 * (`VysledkyEndpoints.PohledAsync`, `PrihlaskyEndpoints.PrehledAsync`,
 * `SmerniceEndpoints.SmiAsync`), jenže rozcestník u nich chtěl pořadatele —
 * takže rozhodčí neviděl ani jeden odkaz na práci, která je jeho
 * (audit, 8. 10. 2026). Pořadí podob rozhoduje: kdo je obojí, dostane tu
 * první, a popis má odpovídat tomu, co ten člověk na obrazovce dělá.
 */
function prvniPlatna(udelena: Udelena[], varianty: Varianta[]): Polozka | null {
  const platna = varianty.find((v) =>
    v.kdyz ? v.kdyz(udelena) : smi(udelena, v.pozadavek),
  );
  if (!platna) return null;

  const { pozadavek: _pozadavek, ...polozka } = platna;
  return polozka;
}

/**
 * Co se dá dělat s celým ročníkem. Pořadí je podle toho, jak často se to
 * dělá: kalendář a výsledky vedou, oprávnění se nastaví raz za rok.
 */
export function polozkyRocniku(udelena: Udelena[], serie: string): Polozka[] {
  const kam = (cesta: string) => `/sprava/${encodeURIComponent(serie)}${cesta}`;

  const vse: Varianta[][] = [
    // <b>Co teď a Regaty jsou dva taby, ne jeden slepenec</b> (konzilium,
    // 12. 11. 2026). Jsou to dvě otázky — „co čeká mně" a „v jakém stavu je
    // která regata" — a jedno jméno nad oběma by byla tatáž vada, kterou
    // Filip našel u tabu *Výsledky*: jméno slibuje míň, než za ním je.
    //
    // <b>Oba chtějí přehled zastávek</b>, a ten API pouští jen pořadateli
    // a rozhodčímu (403 → `nesmi`). Čistý editor by dostal tab, který mu
    // nenaplní nikdy nic — dvě dlaždice, z toho jedna prázdná, se nečtou
    // jako „mám málo práv", ale jako porucha.
    [
      {
        nazev: "Co teď",
        popis: "Co čeká zrovna teď, napříč regatami ročníku.",
        kam: kam(""),
        role: "Organizator",
        pozadavek: { role: "Organizator", serie },
        kdyz: (u) => poradatelemVRocniku(u, serie),
      },
      {
        nazev: "Co teď",
        popis: "Které regaty čekají na uznání a co je zapsané a není venku.",
        kam: kam(""),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
    ],
    [
      {
        nazev: "Regaty",
        popis: "Kdy se která jede a co u ní visí.",
        kam: kam("/regaty"),
        role: "Organizator",
        pozadavek: { role: "Organizator", serie },
        kdyz: (u) => poradatelemVRocniku(u, serie),
      },
      {
        nazev: "Regaty",
        popis: "Stav všech regat ročníku na jednom pohledu.",
        kam: kam("/regaty"),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
    ],
    // <b>Vypsat závod není práce rozhodčího</b>, ačkoliv tu tak dlouho
    // stálo: `Kalendar.KdoSmi` dává `Vypsany` a `Odjety` pořadateli té
    // regaty a zbytek řady rozhodčímu. Pořadatel jedné zastávky přitom
    // na kalendář odkaz neměl vůbec, i když ho tam server pouští
    // (`KalendarEndpoints.PohledAsync`) a vypsání vlastního závodu je
    // jen tam — tatáž vada jako u trackeru 24. 10.: funkce bez cesty
    // (audit obsazení, 26. 10. 2026).
    [
      {
        nazev: "Kalendář",
        popis: "Založit regatu, potvrdit a posunout termín, zrušit.",
        kam: kam("/kalendar"),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
      {
        nazev: "Kalendář",
        popis: "Vypsat svou regatu a nahlásit, že se odjela.",
        kam: kam("/kalendar"),
        role: "Organizator",
        pozadavek: { role: "Organizator", serie },
        kdyz: (u) => poradatelemVRocniku(u, serie),
      },
    ],
    [
      {
        nazev: "Zápis výsledků",
        popis: "Zápis z vody, oprava a vypuštění ven.",
        kam: kam("/vysledky"),
        role: "Organizator",
        pozadavek: { role: "Organizator", serie },
        // Server pouští i pořadatele <b>jediné zastávky</b>
        // (`VysledkyEndpoints.PohledAsync`: `zavody.Count == 0` je poslední
        // ze tří podmínek), kdežto tahle položka chtěla pověření na celý
        // ročník — takže kdo má na starost jednu regatu, neměl na zápis
        // vlastních výsledků v pruhu cestu. Funkce bez cesty, potřetí
        // (projetí tabů proti serveru, 12. 11. 2026).
        kdyz: (u) => poradatelemVRocniku(u, serie),
      },
      {
        nazev: "Zápis výsledků",
        // Pustit ven od 27. 10. 2026 rozhodčí smí (`Workflow.KdoSmiPublikovat`);
        // *Potvrzeno* zůstalo správci (`Workflow.KdoSmi`), a to se sem nepíše —
        // je to archivní zámek, ne krok, kvůli kterému se na obrazovku chodí.
        popis: "Uznat výsledky regat, zapsat rozhodnutí protestu, opravit zápis.",
        kam: kam("/vysledky"),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
    ],
    // <b>Přihlášky ročníku</b>: kdo jede v poháru a kdo na to čeká
    // (`VSTUP-LODI.md`). Server pouští rozhodčího a pořadatele celého
    // ročníku (`PrihlaskyRocnikuEndpoints`); pověření k jedné regatě ne,
    // proto tu není `kdyz: poradatelemVRocniku` — slib, který API odmítne.
    [
      {
        nazev: "Přihlášky ročníku",
        uzky: "Přihlášky",
        popis: "Schválit lodě do poháru, vrátit, deaktivovat.",
        kam: kam("/prihlasky"),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
      {
        nazev: "Přihlášky ročníku",
        uzky: "Přihlášky",
        popis: "Schválit lodě do poháru, vrátit, deaktivovat.",
        kam: kam("/prihlasky"),
        role: "Organizator",
        pozadavek: { role: "Organizator", serie },
      },
    ],
    [{
      nazev: "Lodě a kapitáni",
      popis: "Kdo patří ke které lodi, kapitánství od kódu.",
      kam: kam("/lode"),
      role: "Spravce",
      pozadavek: { role: "Spravce", serie },
    }],
    [{
      nazev: "Novinky",
      popis: "Články o seriálu a o regatách.",
      kam: kam("/clanky"),
      role: "Editor",
      pozadavek: { role: "Editor", serie },
      // Totéž jako u výsledků: server se ptá `KdeSmiAsync(Role.Editor)`,
      // tedy i na pověření k jedné zastávce, a pořadatel regaty je jejím
      // editorem. Bez tohohle neměl pořadatel cestu k blogu vlastní
      // regaty, ačkoliv je to jeho stránka a jeho příběh.
      kdyz: (u) => editoremVRocniku(u, serie),
    }],
    // Rozhodčí přiřazuje pořadatele a editora jedné regatě; roli na celý
    // ročník a rozhodčího dává jen správce (`Udeleni.RozhodciSmiUdelit`).
    // Jeden popis pro oba sliboval rozhodčímu dvě role, které mu obrazovka
    // ani nenabídne (audit obsazení, 26. 10. 2026).
    [
      {
        nazev: "Oprávnění",
        popis: "Komu udělit roli pořadatele, rozhodčího, správce.",
        kam: kam("/opravneni"),
        role: "Spravce",
        pozadavek: { role: "Spravce", serie },
      },
      {
        nazev: "Oprávnění",
        popis: "Komu z regat přiřadit pořadatele nebo editora.",
        kam: kam("/opravneni"),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
    ],
  ];

  return vse
    .map((varianty) => prvniPlatna(udelena, varianty))
    .filter((p): p is Polozka => p !== null);
}

/**
 * <b>Otázky k aplikaci — fronta, ne agenda</b> (konzilium, 12. 11. 2026).
 *
 * Do pruhu tabů nepatří: pruh odpovídá na otázku „co můžu spravovat", a na
 * otázky se neodpovídá správou, nýbrž odpovědí. Tab by navíc musel jméno
 * zkrátit a *Otázky* se v řadě agend čtou jako dotazy závodníků.
 *
 * Objeví se tedy <b>jako úkol v „Co teď"</b>, když něco visí, a vedle toho
 * stojí <b>trvalý odkaz v patě okna</b> — protože pořadatel odpovědi jen
 * čte (`OponenturaEndpoints` ho na čtení pouští) a bez trvalé cesty by to
 * byla funkce bez cesty.
 *
 * Sadu dostává rozhodčí a odpovídá na ni; pořadatel ji čte. Proto dvě
 * podoby a popis podle toho, co ten člověk na obrazovce dělá.
 *
 * <b>Pořadatel jedné zastávky ji ale nemá</b>, a je to schválně.
 * `OponenturaEndpoints.SmiCistAsync` se ptá
 * `Pozadavek(Role.Organizator, rozsah.SerieId)` <b>bez</b> zastávky, takže
 * pověření k jedné regatě tudy neprojde — udělení na užší rozsah nepokryje
 * požadavek na širší (`Prava.Smi`). Konzilium tvrdilo opak a já podle toho
 * 12. 11. 2026 přidal `kdyz: poradatelemVRocniku`; projetí tabů proti
 * serveru ukázalo, že tím web sliboval obrazovku, kterou API odmítne 403.
 * Slib naprázdno je horší než chybějící odkaz.
 */
export function polozkaOponentury(udelena: Udelena[], serie: string): Polozka | null {
  const kam = `/sprava/${encodeURIComponent(serie)}/oponentura`;

  return prvniPlatna(udelena, [
    {
      nazev: "Otázky k aplikaci",
      popis: "Odpovědět na otevřené otázky — zaškrtnutím, textem, nebo hlasem.",
      kam,
      role: "Rozhodci",
      pozadavek: { role: "Rozhodci", serie },
    },
    {
      nazev: "Otázky k aplikaci",
      popis: "Co rozhodčí odpověděl a na co ještě ne.",
      kam,
      role: "Organizator",
      pozadavek: { role: "Organizator", serie },
    },
  ]);
}

/**
 * Co se dá dělat s jednou zastávkou. Tyhle obrazovky dnes v nabídce nejsou.
 *
 * <b>Rozhodčí sem patří taky.</b> U všech tří ho server pouští a u dvou má
 * vlastní práci, kterou nikdo jiný udělat nesmí: ověřit rozjížďky a pustit
 * je ven, a vyloučit loď ze závodu (`Prihlasky.cs`: „O vyloučení ze závodu
 * rozhoduje rozhodčí"). Dokud tu stál jen pořadatel, neměl na ně odkaz.
 */
/**
 * <b>Kam vede regata ve správě, když na ni pořadatel přijde bez dalšího
 * určení.</b> Stránka regaty sama nenese obsah — úkony jsou v pruhu nad
 * ním — a bez tohohle by pod nadpisem zůstalo prázdno (Filip, 30. 10.
 * 2026: *„tady jsi mluvil o prázdné landing obrazovce u správce"*).
 *
 * Pravidlo je jeho: dokud se nejelo, jsou to přihlášky; jakmile vyjela
 * první rozjížďka, výsledky. Kdo má jen jeden z těch dvou úkonů, jde na
 * něj rovnou — a `jeloSe` se proto ptá líně, aby se kvůli rozhodnutí,
 * které je už hotové, nečetly rozjížďky.
 *
 * Vrací `null` jen tomu, kdo na regatě nemá vůbec nic; takový zůstává na
 * stránce s větou, že tu pro něj úkon není.
 */
export async function kamNaRegate(
  ukony: Polozka[],
  serie: string,
  zavod: string,
  jeloSe: () => Promise<boolean>,
): Promise<string | null> {
  const cesta = (co: string) =>
    `/sprava/${encodeURIComponent(serie)}/${co}/${encodeURIComponent(zavod)}`;
  const vysledky = ukony.find((u) => u.kam === cesta("vysledky"))?.kam;
  const prihlasky = ukony.find((u) => u.kam === cesta("prihlasky"))?.kam;

  if (vysledky && prihlasky) return (await jeloSe()) ? vysledky : prihlasky;
  return vysledky ?? prihlasky ?? ukony[0]?.kam ?? null;
}

export function polozkyZastavky(udelena: Udelena[], serie: string, zavod: string): Polozka[] {
  const kam = (cesta: string) =>
    `/sprava/${encodeURIComponent(serie)}${cesta}/${encodeURIComponent(zavod)}`;

  const vse: Varianta[][] = [
    [
      {
        nazev: "Rozjížďky",
        kratky: "rozjížďky",
        popis: "Zápis z cíle, oprava, pustit ven.",
        kam: kam("/vysledky"),
        role: "Organizator",
        pozadavek: { role: "Organizator", serie, zavod },
      },
      {
        nazev: "Rozjížďky",
        kratky: "rozjížďky",
        // Pustit ven od 27. 10. 2026 rozhodčí smí (`Workflow.KdoSmiPublikovat`);
        // *Potvrzeno* zůstalo správci (`Workflow.KdoSmi`), a to se sem nepíše —
        // je to archivní zámek, ne krok, kvůli kterému se na obrazovku chodí.
        popis: "Uznat výsledky regat, zapsat rozhodnutí protestu, opravit zápis.",
        kam: kam("/vysledky"),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
    ],
    [
      {
        nazev: "Přihlášky",
        kratky: "přihlášky",
        popis: "Kdo přijel, pozdě příchozí loď, startovné.",
        kam: kam("/prihlasky"),
        role: "Organizator",
        pozadavek: { role: "Organizator", serie, zavod },
      },
      {
        nazev: "Přihlášky",
        kratky: "přihlášky",
        popis: "Kdo přijel a koho vyloučit ze závodu.",
        kam: kam("/prihlasky"),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
    ],
    // <b>Vypsání závodu</b> (nálezy R1, R8 a R21). V Milošově seznamu sekcí
    // ze 27. 10. 2026 stojí **první** — „vypsani zavodu - plachetni
    // smernice - zavodni trat - prihlasky - startovni listina" — a byla to
    // jediná z nich, která v aplikaci neexistovala: dokument se vydával
    // z dat, ale ta data neměl kudy nikdo vyplnit.
    //
    // Táž dvě práva jako u směrnice, a ze stejného důvodu: vypsání vydává
    // pořadatel a uznává rozhodčí, takže na něj musí oba.
    [
      {
        nazev: "Vypsání závodu",
        uzky: "Vypsání",
        kratky: "vypsání",
        popis: "Místo konání, dráha, uzávěrka, startovné, časy.",
        kam: kam("/vypsani"),
        role: "Organizator",
        pozadavek: { role: "Organizator", serie, zavod },
      },
      {
        nazev: "Vypsání závodu",
        uzky: "Vypsání",
        kratky: "vypsání",
        popis: "Místo konání, dráha, uzávěrka, startovné, časy.",
        kam: kam("/vypsani"),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
    ],
    [
      {
        nazev: "Plachetní směrnice",
        uzky: "P. směrnice",
        kratky: "směrnice",
        popis: "Vyvěsit PDF, stáhnout odvolanou verzi.",
        kam: kam("/smernice"),
        role: "Organizator",
        pozadavek: { role: "Organizator", serie, zavod },
      },
      {
        nazev: "Plachetní směrnice",
        uzky: "P. směrnice",
        kratky: "směrnice",
        popis: "Vyvěsit PDF, stáhnout odvolanou verzi.",
        kam: kam("/smernice"),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
    ],
    // Táž dvě práva jako u směrnice, protože je tak kontroluje i API
    // (`BojeEndpoints.SmiAsync`): organizátor té regaty, nebo rozhodčí ročníku.
    // <b>Pojmenované podle rozhodčího</b> (Filip, 29. 10. 2026: „tohle by se
    // mělo sjednotit podle Miloše, to první bylo naše pracovní"). Miloš
    // Zvonař vypsal 27. 10. 2026 sekce regaty vlastními slovy — „vypsani
    // zavodu - plachetni smernice - zavodni trat - prihlasky - startovni
    // listina" (střípek 6 v `docs/OPONENTURA-ROZHODCI.md`, nález R10).
    // „Bóje na trati" byla jediná položka, která tomu slovníku odporovala;
    // „Přihlášky" i „Plachetní směrnice" jsou naopak jeho slova, ne naše.
    //
    // Bóje z názvu zmizely schválně: jsou to <b>prostředky</b>, kterými se
    // trať staví, kdežto závodník i rozhodčí mluví o trati.
    [
      {
        nazev: "Závodní trať",
        uzky: "Z. trať",
        kratky: "trať",
        popis: "Pípnout polohu bóje, přenastavit, sebrat z vody.",
        kam: kam("/boje"),
        role: "Organizator",
        pozadavek: { role: "Organizator", serie, zavod },
      },
      {
        nazev: "Závodní trať",
        uzky: "Z. trať",
        kratky: "trať",
        popis: "Pípnout polohu bóje, přenastavit, sebrat z vody.",
        kam: kam("/boje"),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
    ],
    // <b>Tracker v rozcestníku chyběl</b> (Filip, 24. 10. 2026: *„proč na to
    // nevidím odkaz v menu nebo pod regatou?"*). Živá mapa byla hotová a vedl
    // na ni jediný odkaz, schovaný pod prvky trati na obrazovce bójí — tatáž
    // vada jako u tabule 10. 10.: funkce bez cesty. Rozsah má stejný jako
    // bóje, takže ji vidí pořadatel regaty i rozhodčí ročníku.
    [
      {
        nazev: "Živé polohy lodí",
        uzky: "Lodě živě",
        kratky: "polohy",
        popis: "Kdo je na vodě, kde zrovna je a jak staré to hlášení je.",
        kam: kam("/tracker"),
        role: "Organizator",
        pozadavek: { role: "Organizator", serie, zavod },
      },
      {
        nazev: "Živé polohy lodí",
        uzky: "Lodě živě",
        kratky: "polohy",
        popis: "Kdo je na vodě, kde zrovna je a jak staré to hlášení je.",
        kam: kam("/tracker"),
        role: "Rozhodci",
        pozadavek: { role: "Rozhodci", serie },
      },
    ],
  ];

  return vse
    .map((varianty) => prvniPlatna(udelena, varianty))
    .filter((p): p is Polozka => p !== null);
}

/** Co se dá dělat s celým webem, mimo ročníky. */
export function polozkyWebu(udelena: Udelena[]): Polozka[] {
  const vse: (Polozka & { pozadavek: Pozadavek })[] = [
    {
      nazev: "Obecné články",
      popis: "Co nepatří k žádnému ročníku.",
      kam: "/sprava/web/clanky",
      role: "Editor",
      pozadavek: { role: "Editor", serie: null },
    },
    {
      nazev: "Oprávnění na celý web",
      // Na telefonu se celé jméno nevejde ani do dvou sloupců: měří 163 px
      // a dlaždice nechá 143. „Na celý web" odpadá jako první — rozsah
      // nese nadpis okna i drobeček, kdežto `Oprávnění` je to slovo, podle
      // kterého se dlaždice hledá. Do 13. 11. 2026 se tu druhé jméno
      // zavést nesmělo; Filip to pravidlo zrušil, když viděl zalomené
      // dlaždice na mobilu.
      uzky: "Oprávnění",
      popis: "Role, které platí ve všech ročnících.",
      kam: "/sprava/opravneni-webu",
      role: "Spravce",
      pozadavek: { role: "Spravce", serie: null },
    },
    {
      nazev: "Co web stojí",
      popis: "Stroj, předplatné, přirážka.",
      kam: "/sprava/naklady",
      role: "Spravce",
      pozadavek: { role: "Spravce", serie: null },
    },
    {
      nazev: "Flotila",
      popis: "Na čem jede který telefon a jestli se aktualizuje.",
      kam: "/sprava/flotila",
      role: "Spravce",
      pozadavek: { role: "Spravce", serie: null },
    },
  ];

  return vse.filter((p) => smi(udelena, p.pozadavek)).map(({ pozadavek: _, ...p }) => p);
}

/**
 * Jak se komu říká v ročníku, od nejsilnější role. Pro větu „jsi tu správce",
 * která má stát nad rozcestníkem — bez ní se člověk dozví, co smí, ale ne proč.
 */
export function roleVRocniku(udelena: Udelena[], serie: string): { role: Role; zavod: string | null }[] {
  const poradi: Role[] = ["Spravce", "Rozhodci", "Organizator", "Editor"];

  return udelena
    .filter((u) => u.serie === null || u.serie === serie)
    .filter((u) => u.role !== "Ctenar")
    .sort((a, b) => poradi.indexOf(a.role) - poradi.indexOf(b.role))
    .map((u) => ({ role: u.role, zavod: u.zavod }));
}
