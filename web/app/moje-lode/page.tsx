import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import Link from "next/link";
import QRCode from "qrcode";
import { Boky } from "@/app/boky";
import { Drobecky } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import { datumClanku } from "@/app/datum";
import { StitekStavu } from "@/app/stitek-stavu";
import {
  NAZEV_ROLE,
  adresaKodu,
  mojeNaroky,
  mujPohar,
  narokyLodi,
  pripojeniLodi,
  type LodKapitana,
  type MujPohar,
  type Narok,
  type Pripojeny,
} from "@/lib/pripojeni";
import { vystaveny as vystavenyKod } from "@/lib/kod-v-cookie";
import { adresaKlice, kliceLodi, type Klic } from "@/lib/klice";
import {
  VETA_NIC_NEMUSIS,
  kdoRozhoduje,
  prihlasitLodDoPoharu,
  prihlasitNaRegatu,
  stavNaRegate,
} from "@/lib/slovnik-kapitana";
import {
  odeberAkce,
  odeberKlicAkce,
  pozviKlicemAkce,
  prepniSledovaniAkce,
  rozhodniNarokAkce,
  vystavKodAkce,
} from "./akce";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Moje lodě" };

type Parametry = {
  searchParams: Promise<{
    lod?: string;
    klic?: string;
    klicDoKdy?: string;
    chyba?: string;
    stav?: string;
  }>;
};

const HLASKY: Record<string, string> = {
  nove: "Hotovo, k lodi jsi připojený.",
  uz: "K téhle lodi už jsi připojený, nic se nezměnilo.",
  odebrano: "Člověk je od lodi odebraný.",
  prijato: "Žádost je přijatá, člověk teď jezdí s tebou.",
  sledujeme: "Telefon zase posílá polohu.",
  nesledujeme:
    "Telefon přestal posílat polohu. U lodi zůstává — až pojede, stačí to zase zapnout.",
  "klic-odebran": "Telefon je odebraný. Bude se muset spárovat znovu.",
  zamitnuto: "Žádost je zamítnutá. Znovu o tuhle loď žádat nemůže.",
  opraveno: "Přihláška je opravená a čeká na rozhodčího. Nic dalšího nemusíš.",
};

/** Dělá kapitán něco, nebo jen čeká? Jedna věta, jeden plný úkon. */
type CoTed = { veta: string; tlacitko?: { text: string; kam: string } };

/**
 * Co teď — jen když má kapitán něco udělat (ZAVER bod 1, část 1). Pořadí
 * je pořadí naléhavosti: vrácená přihláška brzdí všechno ostatní, pak
 * regata, na kterou loď ještě není přihlášená, pak loňská loď.
 */
function coTed(pohar: MujPohar): CoTed | null {
  const rok = pohar.rocnik?.rok;
  const slug = pohar.rocnik?.slug;
  const kdo = kdoRozhoduje(pohar.rozhodci);
  const vracena = pohar.lode.find((l) => l.stav === "KDoplneni");
  if (vracena)
    return {
      veta: `Rozhodčí vrátil přihlášku lodi ${vracena.nazev}${vracena.duvod ? `: „${vracena.duvod}“` : "."} Oprav ji a pošli znovu — posoudí ji ${kdo}.`,
      // Opravit smí majitel a kapitán (ZAVER bod 3).
      tlacitko: smiPrihlasit(vracena)
        ? { text: "Doplnit", kam: `/moje-lode/oprava?lod=${vracena.lodId}` }
        : undefined,
    };
  const naRegatu = pohar.lode.find(
    (l) => l.stav === "Schvalena" && l.regata && !l.regata.ucast && smiPrihlasit(l),
  );
  if (naRegatu?.regata && slug)
    return {
      veta: `${naRegatu.regata.nazev} je ${datumClanku(naRegatu.regata.datum)}. ${naRegatu.nazev} na ni ještě není přihlášená.`,
      tlacitko: {
        text: prihlasitNaRegatu(naRegatu.nazev, naRegatu.regata.nazev),
        kam: `/serie/${slug}/zavody/${naRegatu.regata.slug}/prihlaska`,
      },
    };
  const loni = pohar.lode.find((l) => l.loniRok && !l.stav && smiPrihlasit(l));
  if (loni && rok && slug)
    return {
      veta: `${loni.nazev} jela pohár ${loni.loniRok}. Do poháru ${rok} ji přihlásíš jedním klepnutím.`,
      tlacitko: { text: prihlasitLodDoPoharu(rok, loni.nazev), kam: `/serie/${slug}/prihlaska` },
    };
  return null;
}

/** Přihlašovat smí majitel a kapitán, posádka ne. */
const smiPrihlasit = (l: LodKapitana) => l.role === "Majitel" || l.role === "Kapitan";

/**
 * <b>Moje lodě</b> — jedno místo, kde kapitán vidí, kde v poháru je
 * (konzilium vstup kapitána, 5. 12. 2026, ZAVER bod 1). Kostra shora:
 * <i>Co teď</i>, karta lodi se štítkem stavu, od kdy, kdo rozhoduje a důvod
 * doslova, <i>Kdo se mnou jezdí</i> a výjimky v rozbalení.
 *
 * Do té doby stránka ukazovala jen roli a kapitán po registraci četl ticho.
 * Slova z modelu (nárok, vazba, klíč, požadavek) tu nejsou.
 *
 * <b>Kód a QR jsou jeden řetězec ve dvou podobách</b> (Filip, 4. 10. 2026)
 * a kreslí se na serveru do SVG, takže stránka zůstává bez javascriptu.
 * Kód stojí v krátké cookie, ne v adrese (`lib/kod-v-cookie.ts`): adresa
 * končí v logu proxy.
 */
export default async function MojeLode({ searchParams }: Parametry) {
  const { lod, klic, klicDoKdy, chyba, stav } = await searchParams;
  const { stav: nacteno, data: pohar } = await mujPohar();

  if (nacteno === "neprihlasen" || nacteno === "odmitnut")
    return (
      <Boky>
        <Drobecky cesta={[{ text: "Domů", kam: "/" }, { text: "Moje lodě" }]} />
        <h1>Moje lodě</h1>
        {/* Tři cesty místo „musíš se přihlásit“ (konzilium vstup
            návštěvníka, G6): kdo sem přišel bez účtu, má vědět, kudy dál. */}
        <p className="prazdno">
          Svoje lodě uvidíš po <Link href="/prihlaseni?kam=/moje-lode">přihlášení</Link>.
        </p>
        <ul className="seznam-cest">
          <li>
            Účet nemáš a máš loď? <Link href="/prihlaska">Přihlásit loď do poháru</Link> — účet
            vznikne s přihláškou.
          </li>
          <li>
            Jedeš v posádce? <Link href="/pripojeni">Přidat se do posádky</Link> s kódem od
            kapitána.
          </li>
          <li>
            Fandíš? Účet nepotřebuješ — <Link href="/">kalendář, výsledky i mapa</Link> jsou bez
            přihlášení.
          </li>
        </ul>
      </Boky>
    );

  if (nacteno !== "ok" || !pohar)
    return (
      <Boky>
        <Vypadek />
      </Boky>
    );

  const lode = pohar.lode;
  const rok = pohar.rocnik?.rok;
  const kdo = kdoRozhoduje(pohar.rozhodci);
  // S jednou lodí, kterou kapitán spravuje, rovnou detail — výběr z jedné
  // položky je klepnutí navíc.
  const spravovane = lode.filter(smiPrihlasit);
  const vybrana = lod
    ? lode.find((l) => String(l.lodId) === lod)
    : spravovane.length === 1 && lode.length === 1
      ? spravovane[0]
      : undefined;

  // <b>„Nesmím ti to ukázat" není „nikdo tu není."</b> Seznam posádky
  // smí jen kapitán a majitel; posádce vrací API 403.
  const posadka = vybrana ? await pripojeniLodi(vybrana.lodId) : null;
  const pripojeni: Pripojeny[] = posadka?.data ?? [];
  const spravujeLod = posadka?.stav === "ok";
  const zadosti: Narok[] =
    vybrana && spravujeLod ? ((await narokyLodi(vybrana.lodId)).data ?? []) : [];
  const moje = (await mojeNaroky()).data ?? [];

  // Telefony na palubě. Fanoušek na ně nemá právo, takže se na ně ani neptáme.
  const smiKlice = vybrana ? vybrana.role !== "Fanousek" : false;
  // Loď, kterou rozhodčí ještě nepřijal: posádku připojit jde, telefony až
  // po schválení (konzilium vstup kapitána, ZAVER bod 12). Příznak dává
  // server, ať karta nenabídne, co by odmítl.
  const azPoSchvaleni = !!pohar.lode.find((l) => l.lodId === vybrana?.lodId)?.telefonyAzPoSchvaleni;
  // Sáhnout na cizí telefon smí jen majitel a kapitán — vydat ho smí víc lidí
  // než ho vzít (oponentura, 24. 10. 2026).
  const spravujeKlice = vybrana?.role === "Majitel" || vybrana?.role === "Kapitan";
  const klice: Klic[] =
    vybrana && smiKlice ? ((await kliceLodi(vybrana.lodId)).data ?? []) : [];
  const zive = klice.filter((k) => !k.odebran);

  const vystaveny = vybrana ? await vystavenyKod("moje", vybrana.lodId) : null;
  const kod = vystaveny?.kod;
  const doKdy = vystaveny?.doKdy;
  const qr = kod ? await QRCode.toString(adresaKodu(kod), { type: "svg", margin: 1 }) : null;
  const qrKlice = klic
    ? await QRCode.toString(adresaKlice(klic), { type: "svg", margin: 1 })
    : null;

  const ted = coTed(pohar);
  // Bez lodi a bez rozdělaného převzetí je jediný úkon vstup do poháru.
  const bezLodi = lode.length === 0 && pohar.prevzeti.length === 0;

  return (
    <Boky>
      <Drobecky cesta={[{ text: "Domů", kam: "/" }, { text: "Moje lodě" }]} />
      <h1>Moje lodě</h1>

      {chyba && (
        <p className="hlaska chyba" role="alert">
          {chyba}
        </p>
      )}
      {stav && HLASKY[stav] && (
        <p className="hlaska" role="status">
          {HLASKY[stav]}
        </p>
      )}

      {ted && (
        <section className="co-ted-kapitana" aria-label="Co teď">
          <h2>Co teď</h2>
          <p>{ted.veta}</p>
          {ted.tlacitko && (
            <p>
              <Link className="tlacitko" href={ted.tlacitko.kam}>
                {ted.tlacitko.text}
              </Link>
            </p>
          )}
        </section>
      )}

      {bezLodi ? (
        <>
          <p className="prazdno">Zatím u tebe žádná loď není.</p>
          {rok && pohar.rocnik && (
            <p>
              <Link className="tlacitko" href={`/serie/${pohar.rocnik.slug}/prihlaska`}>
                {prihlasitLodDoPoharu(rok)}
              </Link>
            </p>
          )}
          <p className="poznamka">
            Jezdíš s někým? Nech si od kapitána ukázat kód a{" "}
            <Link href="/pripojeni">připoj se</Link> —{" "}
            <Link href="/napoveda#moje-lod">jak na to</Link>.
          </p>
        </>
      ) : (
        <ul className="karty-lodi">
          {lode.map((l) => (
            <KartaLodi
              key={l.lodId}
              lod={l}
              rok={rok}
              kdo={kdo}
              vybrana={vybrana?.lodId === l.lodId}
            />
          ))}
          {pohar.prevzeti.map((p) => (
            <li key={p.lod} className="karta-lodi">
              <p className="karta-lodi-hlava">
                <b>{p.lod}</b>
                <span className="stitek-prijeti faze-ceka">čeká na rozhodčího</span>
              </p>
              <p className="poznamka">
                Předání lodi a přihláška {rok ? `do poháru ${rok}` : ""} od{" "}
                {datumClanku(p.podanV)}. Rozhoduje {kdo}. {VETA_NIC_NEMUSIS}
              </p>
            </li>
          ))}
        </ul>
      )}

      {/* <b>Předané lodě</b> (ZAVER bod 4): loď převedenou rozhodčím na
          kupce dosavadní majitel nenajde v seznamu a bez téhle věty by
          nevěděl, kam zmizela. Kontakt na rozhodčího přibude, až Filip
          rozhodne, čí a komu (ZAVER, Co čeká na Filipa, bod 1). */}
      {(pohar.predane ?? []).length > 0 && (
        <section aria-label="Předané lodě">
          <h2>Předané lodě</h2>
          <ul className="seznam">
            {(pohar.predane ?? []).map((p) => (
              <li key={`${p.lod}-${p.kdy}`}>
                <b>{p.lod}</b> · nový majitel {p.komu} · předáno {datumClanku(p.kdy)}
                {p.rozhodl && `, rozhodčí ${p.rozhodl}`}
              </li>
            ))}
          </ul>
          <p className="poznamka">Nesedí to? Ozvi se rozhodčímu ročníku, předání umí vrátit.</p>
        </section>
      )}

      {/* Moje žádosti o připojení jinam — bez nich člověk neví, jestli se
          o žádosti ví, nebo zapadla. Převzetí lodi je výš jako karta. */}
      {moje.filter((n) => !n.prevzeti).length > 0 && (
        <>
          <h2>Moje žádosti o připojení</h2>
          <ul className="seznam">
            {moje
              .filter((n) => !n.prevzeti)
              .map((n) => (
                <li key={n.id}>
                  <b>{n.lod}</b>{" "}
                  <span className="stitek">
                    {n.ceka ? "čeká na kapitána" : n.prijat ? "přijato" : "zamítnuto"}
                  </span>
                  {n.poznamka && <span className="detail"> {n.poznamka}</span>}
                  <span className="detail"> podáno {datumClanku(n.podanV)}</span>
                </li>
              ))}
          </ul>
        </>
      )}

      {vybrana && (
        <>
          <h2>Kdo se mnou jezdí na {vybrana.nazev}</h2>
          {!spravujeLod ? (
            <p className="prazdno">
              Kdo s lodí jezdí, vidí kapitán a majitel. Ty jsi posádka —{" "}
              <Link href="/napoveda#role">co která role smí</Link>.
            </p>
          ) : pripojeni.length === 0 && zive.length === 0 ? (
            <p className="prazdno">Zatím nikdo. Přidej posádku níž.</p>
          ) : (
            <ul className="seznam">
              {pripojeni.map((p) => (
                <li key={`u${p.id}`}>
                  {p.kdo} <span className="stitek">{NAZEV_ROLE[p.role]}</span>
                  <span className="detail"> vidí loď v appce · od {datumClanku(p.vzniklaV)}</span>
                  {/* Výjimka v rozbalení, červená až ve druhém klepnutí. */}
                  <DruheKlepnuti
                    shrnuti="Odebrat…"
                    veta={`${p.kdo} přestane patřit k lodi a neuvidí ji v Mých lodích. Zpátky ho vrátí jen nový kód.`}
                    tlacitko={`Opravdu odebrat ${p.kdo} od lodi ${vybrana.nazev}`}
                    akce={odeberAkce}
                  >
                    <input type="hidden" name="lod" value={vybrana.lodId} />
                    <input type="hidden" name="vazba" value={p.id} />
                  </DruheKlepnuti>
                </li>
              ))}
              {zive.map((k) => (
                <li key={`t${k.id}`}>
                  {k.jmeno ?? `Telefon ${k.id}`}{" "}
                  <span className="stitek">telefon</span>
                  {!k.sleduje && <span className="stitek">neposílá polohu</span>}
                  <span className="detail">
                    {k.posledniPouzitiV
                      ? ` · poloha naposled ${datumClanku(k.posledniPouzitiV)}`
                      : " · zatím se neozval"}
                  </span>
                  {spravujeKlice && (
                    <details className="vyjimky">
                      <summary>Další…</summary>
                      <form action={prepniSledovaniAkce} className="radkove">
                        <input type="hidden" name="lod" value={vybrana.lodId} />
                        <input type="hidden" name="klic" value={k.id} />
                        <input type="hidden" name="sleduje" value={k.sleduje ? "ne" : "ano"} />
                        <button type="submit">
                          {k.sleduje ? "Vypnout posílání polohy" : "Zapnout posílání polohy"}
                        </button>
                      </form>
                      <DruheKlepnuti
                        shrnuti="Odebrat telefon…"
                        veta="Odebraný telefon už nic nedopošle, ani to, co má rozdělané. Vypnout posílání polohy jde vrátit, odebrat ne."
                        tlacitko={`Opravdu odebrat ${k.jmeno ?? "telefon"}`}
                        akce={odeberKlicAkce}
                      >
                        <input type="hidden" name="lod" value={vybrana.lodId} />
                        <input type="hidden" name="klic" value={k.id} />
                      </DruheKlepnuti>
                    </details>
                  )}
                </li>
              ))}
            </ul>
          )}

          {zadosti.length > 0 && (
            <>
              <h3>Chtějí jezdit s tebou</h3>
              <ul className="seznam">
                {zadosti.map((z) => (
                  <li key={z.id}>
                    <b>{z.kdo}</b>
                    {z.poznamka && <span className="detail"> {z.poznamka}</span>}
                    <span className="detail"> požádal {datumClanku(z.podanV)}</span>
                    <span className="radkove">
                      <form action={rozhodniNarokAkce} className="radkove">
                        <input type="hidden" name="lod" value={vybrana.lodId} />
                        <input type="hidden" name="narok" value={z.id} />
                        <input type="hidden" name="prijmout" value="ano" />
                        <button type="submit">Přijmout do posádky</button>
                      </form>
                      <form action={rozhodniNarokAkce} className="radkove">
                        <input type="hidden" name="lod" value={vybrana.lodId} />
                        <input type="hidden" name="narok" value={z.id} />
                        <input type="hidden" name="prijmout" value="ne" />
                        <button type="submit" className="druhotne">
                          Zamítnout
                        </button>
                      </form>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {(spravujeLod || smiKlice) && (
            <PridatDoPosadky
              lodId={vybrana.lodId}
              smiKod={spravujeLod}
              smiTelefon={smiKlice}
              azPoSchvaleni={azPoSchvaleni}
              kod={kod}
              doKdy={doKdy}
              qr={qr}
              klic={klic}
              klicDoKdy={klicDoKdy}
              qrKlice={qrKlice}
            />
          )}
        </>
      )}
    </Boky>
  );
}

/** Karta lodi: štítek stavu, od kdy, kdo rozhoduje, důvod doslova, regata. */
function KartaLodi({
  lod: l,
  rok,
  kdo,
  vybrana,
}: {
  lod: LodKapitana;
  rok?: number;
  kdo: string;
  vybrana: boolean;
}) {
  return (
    <li className="karta-lodi">
      <p className="karta-lodi-hlava">
        <b>{l.nazev}</b>
        {l.cisloPlachty && <span className="detail"> {l.cisloPlachty}</span>}
        <span className="stitek">{NAZEV_ROLE[l.role]}</span>
        {l.stav && rok && <StitekStavu stav={l.stav} rok={rok} />}
      </p>
      {l.stav === "Ceka" && (
        <p className="poznamka">
          Přihláška {rok ? `do poháru ${rok}` : ""} od {l.odKdy ? datumClanku(l.odKdy) : "—"}
          {l.kategorie && ` v kategorii ${l.kategorie}`}. Rozhoduje {kdo}. {VETA_NIC_NEMUSIS}
        </p>
      )}
      {(l.stav === "KDoplneni" || l.stav === "Odmitnuta" || l.stav === "Deaktivovana") && (
        <>
          {l.duvod && <p className="duvod-vraceni">„{l.duvod}“</p>}
          <p className="poznamka">
            {l.odKdy && <>Od {datumClanku(l.odKdy)}. </>}
            Rozhoduje {kdo}
            {l.stav === "KDoplneni" ? "." : " — ozvi se."}
          </p>
          {/* Plné tlačítko je v Co teď; na kartě odkaz (jedno plné na obrazovku). */}
          {l.stav === "KDoplneni" && smiPrihlasit(l) && (
            <p className="poznamka">
              <Link href={`/moje-lode/oprava?lod=${l.lodId}`}>Doplnit přihlášku →</Link>
            </p>
          )}
        </>
      )}
      {l.stav === "Schvalena" && l.regata && (
        <p className="poznamka">
          {l.regata.nazev} {datumClanku(l.regata.datum)}: {stavNaRegate(l.regata.ucast)}
        </p>
      )}
      {!l.stav && l.loniRok && (
        <p className="poznamka">Naposledy v poháru {l.loniRok}.</p>
      )}
      {smiPrihlasit(l) && !vybrana && (
        <p className="poznamka">
          <Link href={`/moje-lode?lod=${l.lodId}`}>Kdo se mnou jezdí →</Link>
        </p>
      )}
      {/* Posádka se k telefonům na palubě dřív dostala jen adresou
          (konzilium nad revizí webu, 3-ux; 6. 12. 2026). */}
      {l.role === "Posadka" && !vybrana && (
        <p className="poznamka">
          <Link href={`/moje-lode?lod=${l.lodId}`}>Loď a telefony →</Link>
        </p>
      )}
    </li>
  );
}

/**
 * <b>Přidat do posádky</b> — kapitán odpoví na jednu otázku (ZAVER bod 8).
 * Dvě tlačítka přímo, s půl větou před klepnutím podle toho, co ví: kód
 * a pozvánka jsou výsledek, ne nadpis (7-psycholog).
 */
function PridatDoPosadky({
  lodId,
  smiKod,
  smiTelefon,
  kod,
  doKdy,
  qr,
  klic,
  klicDoKdy,
  qrKlice,
  azPoSchvaleni,
}: {
  azPoSchvaleni: boolean;
  lodId: number;
  smiKod: boolean;
  smiTelefon: boolean;
  kod?: string;
  doKdy?: string;
  qr: string | null;
  klic?: string;
  klicDoKdy?: string;
  qrKlice: string | null;
}) {
  if (qr && kod)
    return (
      <>
        <h3>Přidat do posádky</h3>
        <p>
          Ukaž tohle tomu, kdo s tebou jezdí: načte QR foťákem, nebo opíše kód.{" "}
          {doKdy && <>Platí do {datumClanku(doKdy)}.</>}
        </p>
        <p className="kod-velky">{kod}</p>
        {/* SVG z knihovny, kreslí se na serveru a nikam se neposílá. */}
        <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
        <p className="poznamka">
          Platí čtvrt hodiny a může ho použít víc lidí. Kdo ho zadá, uvidí loď u sebe v appce.
        </p>
      </>
    );
  if (qrKlice && klic)
    return (
      <>
        <h3>Přidat do posádky</h3>
        <p>
          Ať si to načte foťákem v telefonu, který poveze.{" "}
          {klicDoKdy && <>Platí do {datumClanku(klicDoKdy)}.</>}
        </p>
        <div className="qr" dangerouslySetInnerHTML={{ __html: qrKlice }} />
        <p className="poznamka">
          Platí 48 hodin a jen pro jeden telefon. <b>Uvidíš to jenom teď</b> — po zavření stránky
          je potřeba vystavit nový odkaz. Kdo appku nemá, dostane na té adrese návod, kde ji vzít.
        </p>
      </>
    );
  return (
    <>
      <h3>Přidat do posádky</h3>
      <div className="pridat-do-posadky">
        {smiKod && (
          <form action={vystavKodAkce} className="formular">
            <input type="hidden" name="lod" value={lodId} />
            <p className="poznamka">Bude loď vidět u sebe v appce</p>
            {/* Strop nových účtů z kódu (konzilium vstup návštěvníka, ZAVER
                bod 4). Kdo účet má, se připojí vždycky; strop hlídá jen
                účty, které z kódu vzniknou. Nové účty pak kapitán vidí
                níž v posádce a může je odebrat. */}
            <label>
              Kolik z nich si s kódem založí účet
              <select name="uctu" defaultValue="1">
                <option value="0">nikdo, všichni účet mají</option>
                <option value="1">jeden</option>
                <option value="2">dva</option>
                <option value="3">tři</option>
                <option value="4">čtyři</option>
                <option value="5">pět</option>
              </select>
            </label>
            <button type="submit">Ukázat kód</button>
          </form>
        )}
        {smiTelefon && azPoSchvaleni && (
          <p className="poznamka">Po schválení spáruješ telefony.</p>
        )}
        {smiTelefon && !azPoSchvaleni && (
          <form action={pozviKlicemAkce} className="formular">
            <input type="hidden" name="lod" value={lodId} />
            <p className="poznamka">Jen poveze telefon, který posílá polohu</p>
            <label>
              Čí telefon to je <span className="poznamka">(nepovinné)</span>
              <input type="text" name="jmeno" maxLength={60} placeholder="třeba Honza" />
            </label>
            <button type="submit" className="druhotne">
              Poslat odkaz do telefonu
            </button>
          </form>
        )}
      </div>
    </>
  );
}
