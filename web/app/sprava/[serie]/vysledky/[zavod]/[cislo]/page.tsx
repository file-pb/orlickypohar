import { jeProtest } from "@/lib/protest";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy, drobekRegaty } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";
import { NEJVIC_MB } from "@/lib/fotky";
import {
  KODY,
  nactiZapis,
  nazevStavu,
  type KodVysledku,
  type ZapisLod,
} from "@/lib/vysledky";
import { odeberPapirAkce, papirAkce, presunAkce, zapisAkce, zPapiruAkce } from "./akce";
import { KonceptVZapisu } from "./koncept-v-zapisu";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Zápis rozjížďky — správa" };

type Parametry = {
  params: Promise<{ serie: string; zavod: string; cislo: string }>;
  searchParams: Promise<{
    chyba?: string;
    stav?: string;
    navrh?: string;
    /** `id-id` dvojice, kterou právě prohodila šipka. */
    prohozeno?: string;
    /**
     * Náhled R34 (větev `navrh/rozhodci-trat-cil`): `cil` ukáže pořadí jako
     * na cílové obrazovce. Do produkce nepatří.
     */
    nahled?: string;
  }>;
};

/**
 * Zápis výsledků jedné rozjížďky: lodě z listiny regaty, pořadí v cíli
 * a kód. Zbytek ročníku čeká sbalený pod listinou.
 *
 * <b>Celé serverové a bez javascriptu</b>, stejně jako zbytek administrace.
 * Zapisuje se na břehu z telefonu a jeden formulář s tabulkou nepotřebuje
 * nic, co by prohlížeč neuměl sám.
 *
 * <b>Jestli smí měnit, říká API</b> i s důvodem. Obrazovka ho jen ukáže —
 * druhá kopie pravidel by se rozešla při první změně.
 */
export default async function ZapisRozjizdky({ params, searchParams }: Parametry) {
  const { serie, zavod, cislo } = await params;
  const zpravy = await searchParams;

  const cisloRozjizdky = Number(cislo);
  if (!Number.isInteger(cisloRozjizdky) || cisloRozjizdky < 1) notFound();

  const { stav, data: zapis } = await nactiZapis(serie, zavod, cisloRozjizdky);

  // Výpadek nesmí spolknout výsledek zápisu.
  if (stav === "vypadek")
    return (
      <>
        {zpravy.chyba && (
          <p className="hlaska chyba" role="alert">
            {zpravy.chyba}
          </p>
        )}
        <Vypadek />
      </>
    );

  if (stav === "neni") notFound();

  const hlava = (
    <>
      <Drobecky
        cesta={drobeckySpravy(serie, [
          drobekRegaty(serie, zavod),
          { text: "Výsledky", kam: `/sprava/${serie}/vysledky/${zavod}` },
          { text: `${cisloRozjizdky}. rozjížďka` },
        ])}
      />
      <h1>{cisloRozjizdky}. rozjížďka</h1>
    </>
  );

  if (stav === "neprihlasen")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na zápis výsledků se musíš <Link href="/prihlaseni">přihlásit</Link>.
        </p>
      </>
    );

  if (stav === "odmitnut")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Přihlášení vypršelo. <Link href="/prihlaseni">Přihlas se znovu</Link>.
        </p>
      </>
    );

  if (stav === "nesmi" || !zapis)
    return (
      <>
        {hlava}
        <p className="prazdno">
          K výsledkům téhle regaty nemáš přístup. Zapisuje je rozhodčí
          a pomocníci u cíle, uznává rozhodčí ročníku.
        </p>
      </>
    );

  const navrh = rozkoduj(zpravy.navrh);
  const nahled = new Set((zpravy.nahled ?? "").split(","));
  const jakoCil = nahled.has("cil");
  const smi = zapis.smiZapisovat;
  /** Pořadí, které má řádek teď — z rozepsaného zápisu, jinak z uloženého. */
  const ted = (l: ZapisLod) => (navrh ? navrh.get(l.prihlaskaId) : l)?.poradiVCili ?? null;

  // <b>Řada je napříč kategoriemi</b>, i když tabulka je po nich: pořadí
  // v cíli je pořadí dojezdu a s kategorií nemá nic společného. Slouží
  // jen k tomu, aby šipka na kraji řady neukazovala nikam.
  const vRade = zapis.lode
    .map((l) => ({ id: l.prihlaskaId, poradi: ted(l) }))
    .filter((r): r is { id: number; poradi: number } => r.poradi !== null)
    .sort((a, b) => a.poradi - b.poradi);
  const kraje = new Map(
    vRade.map((r, i) => [r.id, { prvni: i === 0, posledni: i === vRade.length - 1 }]),
  );

  // <b>Co se prohodilo, se musí dát přečíst.</b> Soused v řadě bývá
  // v jiné kategorii, tedy o kus výš nebo níž v tabulce — bez téhle věty
  // by klepnutí na šipku změnilo číslo někde mimo obrazovku.
  const prohozeno = (() => {
    if (!zpravy.prohozeno) return null;
    const [a, b] = zpravy.prohozeno.split("-").map(Number);
    const lod = (id: number) => zapis.lode.find((l) => l.prihlaskaId === id);
    const [prvni, druha] = [lod(a), lod(b)];
    if (!prvni || !druha) return null;
    return `Prohozeno: ${prvni.lod} je ${navrh?.get(a)?.poradiVCili}., ${druha.lod} ${navrh?.get(b)?.poradiVCili}. Uloží se to až tlačítkem.`;
  })();

  // <b>Listina nahoře, zbytek ročníku pod rozbalovačem</b> (bod 5).
  // Nemá-li listinu nikdo — regata bez přihlášek, starý ročník
  // z importu —, zůstává v tabulce celý ročník jako dřív, stejně jako
  // na cílové obrazovce.
  const nekdoNaRegate = zapis.lode.some((l) => l.naRegate);
  const listina = zapis.lode.filter((l) => !nekdoNaRegate || l.naRegate);
  const mimo = zapis.lode.filter((l) => nekdoNaRegate && !l.naRegate);
  const maHodnotu = (l: ZapisLod) => {
    const h = navrh ? navrh.get(l.prihlaskaId) : l;
    return h?.poradiVCili != null || h?.kod != null;
  };

  const tabulka = (lode: ZapisLod[]) => (
    <div className="tabulka-obal zapis">
      <table>
        <thead>
          <tr>
            <th className="lod">Loď</th>
            <th>Pořadí v cíli</th>
            <th>Kód</th>
            <th>Čas</th>
          </tr>
        </thead>
        <tbody>
          {poKategoriich(lode).map(([nazev, vKategorii]) => [
            <tr key={`k-${nazev}`} className="kategorie">
              <td colSpan={4}>{nazev}</td>
            </tr>,
            ...vKategorii.map((l) => {
              const hodnota = navrh ? navrh.get(l.prihlaskaId) : l;
              return (
          <tr key={l.prihlaskaId}>
            <td className="lod">
              {l.lod}
              {l.cisloPlachty && <div className="majitel">{l.cisloPlachty}</div>}
            </td>
            <td>
              <div className="poradi-s-presunem">
                <input
                  type="number"
                  name={`poradi-${l.prihlaskaId}`}
                  min={1}
                  step={1}
                  inputMode="numeric"
                  aria-label={`Pořadí v cíli — ${l.lod}`}
                  defaultValue={hodnota?.poradiVCili ?? ""}
                  disabled={!smi}
                />
                {/* <b>Přesun řádkem</b> (Filip, postřeh 13):
                    posunout loď o místo výš znamenalo přepsat
                    čísla všem mezi — u čtyřiceti lodí ručně.
                    `formAction` pošle celou tabulku akci, která
                    nic neukládá, jen prohodí dvě čísla a vrátí
                    formulář rozepsaný. Lodě bez pořadí šipky
                    nemají: nejsou v řadě, kterou by posouvaly. */}
                {smi && kraje.has(l.prihlaskaId) && (
                  <span className="presun">
                    <button
                      type="submit"
                      formAction={presunAkce.bind(null, "nahoru", l.prihlaskaId)}
                      disabled={kraje.get(l.prihlaskaId)!.prvni}
                      title="O místo nahoru"
                      aria-label={`O místo nahoru — ${l.lod}`}
                    >
                      ↑
                    </button>
                    <button
                      type="submit"
                      formAction={presunAkce.bind(null, "dolu", l.prihlaskaId)}
                      disabled={kraje.get(l.prihlaskaId)!.posledni}
                      title="O místo níž"
                      aria-label={`O místo níž — ${l.lod}`}
                    >
                      ↓
                    </button>
                  </span>
                )}
              </div>
            </td>
            <td>
              <select
                name={`kod-${l.prihlaskaId}`}
                aria-label={`Kód — ${l.lod}`}
                defaultValue={hodnota?.kod ?? ""}
                disabled={!smi}
              >
                <option value="">—</option>
                {(Object.keys(KODY) as KodVysledku[]).map((k) => (
                  <option key={k} value={k} title={KODY[k]}>
                    {k.toUpperCase()} · {KODY[k]}
                  </option>
                ))}
              </select>
            </td>
            <td className="kod">{cas(l.casSekundy)}</td>
          </tr>
              );
            }),
          ])}
        </tbody>
      </table>
    </div>
  );

  /**
   * Pořadí tak, jak ho rozhodčí zná z cílové obrazovky (`app/…/cil.tsx`):
   * řádky v pořadí dojezdu, shoda na jedné řádce, šipky na řádce. Lodě bez
   * místa stojí pod tím s kódem. Pole jsou tatáž jako v tabulce, takže
   * šipky i uložení jdou týmiž akcemi.
   */
  const poradiJakoVCili = (lode: ZapisLod[]) => {
    const hodnota = (l: ZapisLod) => (navrh ? navrh.get(l.prihlaskaId) : l);
    const sMistem = lode
      .filter((l) => hodnota(l)?.poradiVCili != null)
      .sort((a, b) => hodnota(a)!.poradiVCili! - hodnota(b)!.poradiVCili!);
    const rady: ZapisLod[][] = [];
    for (const l of sMistem) {
      const posledni = rady.at(-1);
      if (posledni && hodnota(posledni[0])!.poradiVCili === hodnota(l)!.poradiVCili) posledni.push(l);
      else rady.push([l]);
    }
    const bezMista = lode.filter((l) => hodnota(l)?.poradiVCili == null);
    const kod = (l: ZapisLod) => (
      <select
        name={`kod-${l.prihlaskaId}`}
        aria-label={`Kód — ${l.lod}`}
        defaultValue={hodnota(l)?.kod ?? ""}
        disabled={!smi}
      >
        <option value="">—</option>
        {(Object.keys(KODY) as KodVysledku[]).map((k) => (
          <option key={k} value={k} title={KODY[k]}>
            {k.toUpperCase()}
          </option>
        ))}
      </select>
    );
    return (
      <div className="poradi-cil">
        <h2>Pořadí v cíli</h2>
        <ol className="mista">
          {rady.map((rada) => {
            const prvni = rada[0];
            return (
              <li key={prvni.prihlaskaId} className={rada.length > 1 ? "misto shoda" : "misto"}>
                <span className="misto-cislo">{hodnota(prvni)!.poradiVCili}.</span>
                <span className="misto-jmena">
                  {rada.map((l) => (
                    <span key={l.prihlaskaId} className="misto-lod">
                      {l.lod}
                      <input type="hidden" name={`poradi-${l.prihlaskaId}`} value={hodnota(l)!.poradiVCili!} />
                    </span>
                  ))}
                  {rada.length > 1 && <span className="shoda-veta">dojely spolu · body se dělí (A7)</span>}
                </span>
                <span className="misto-cas">{cas(prvni.casSekundy)}</span>
                {smi && (
                  <span className="presun">
                    <button
                      type="submit"
                      formAction={presunAkce.bind(null, "nahoru", prvni.prihlaskaId)}
                      disabled={kraje.get(prvni.prihlaskaId)?.prvni}
                      aria-label={`O místo nahoru — ${prvni.lod}`}
                    >
                      ↑
                    </button>
                    <button
                      type="submit"
                      formAction={presunAkce.bind(null, "dolu", prvni.prihlaskaId)}
                      disabled={kraje.get(prvni.prihlaskaId)?.posledni}
                      aria-label={`O místo níž — ${prvni.lod}`}
                    >
                      ↓
                    </button>
                  </span>
                )}
                {rada.map((l) => (
                  <input key={l.prihlaskaId} type="hidden" name={`kod-${l.prihlaskaId}`} value={hodnota(l)?.kod ?? ""} />
                ))}
              </li>
            );
          })}
        </ol>
        {bezMista.length > 0 && (
          <>
            <h3>Bez místa v cíli</h3>
            <ul className="bez-mista">
              {bezMista.map((l) => (
                <li key={l.prihlaskaId}>
                  <span className="misto-lod">{l.lod}</span>
                  {kod(l)}
                  <input
                    type="number"
                    name={`poradi-${l.prihlaskaId}`}
                    min={1}
                    step={1}
                    inputMode="numeric"
                    placeholder="místo"
                    aria-label={`Místo v cíli — ${l.lod}`}
                    disabled={!smi}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    );
  };

  return (
    <>
      <Drobecky
        cesta={drobeckySpravy(serie, [
          drobekRegaty(serie, zavod, zapis.zavodNazev),
          { text: "Výsledky", kam: `/sprava/${serie}/vysledky/${zavod}` },
          { text: `${zapis.cislo}. rozjížďka` },
        ])}
      />
      <h1>{zapis.cislo}. rozjížďka</h1>
      <p className="podtitulek">
        {zapis.zavodNazev}
        <span className={`stitek vysledek-${zapis.stavVysledku.toLowerCase()}`}>
          {zapis.stavVysledku === "KRevizi" && jeProtest(zapis.duvodRevize)
            ? "opravuje se"
            : nazevStavu(zapis.stavVysledku)}
        </span>
      </p>

      {/* Důvod vrácení stojí nahoře: kdo zápis opravuje, čte ho první. */}
      {/* Rozhodnutí protestu není chyba zápisu (ZAVER, bod 3): bez slova
          „revize", bez červené. Zamkne ho uznání regaty. */}
      {zapis.duvodRevize && jeProtest(zapis.duvodRevize) ? (
        zapis.stavVysledku === "KRevizi" && (
          <p className="hlaska" role="status">
            <b>Rozhodnutí protestu.</b> Oprav loď a kód a ulož. Zápis zamkne uznání regaty.
          </p>
        )
      ) : zapis.duvodRevize && (
        <p className="hlaska chyba" role="status">
          <b>Vráceno k revizi:</b> {zapis.duvodRevize}
        </p>
      )}

      {zpravy.chyba && (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}
      {zpravy.stav && zpravy.stav !== "protest" && !zpravy.chyba && (
        <p className="hlaska hotovo" role="status">
          {hotovo(zpravy.stav, zapis.stavVysledku === "KRevizi")}
        </p>
      )}
      {prohozeno && (
        <p className="hlaska" role="status">
          {prohozeno}
        </p>
      )}

      {/* Koncept z telefonu: dá se z něj doplnit a tady se taky vyřeší, aby
          po opravě nezůstal ležet a nepřepsal ji při návratu na cíl. */}
      <KonceptVZapisu
        serie={serie}
        zavod={zavod}
        cislo={zapis.cislo}
        jmena={Object.fromEntries(zapis.lode.map((l) => [l.prihlaskaId, l.lod]))}
        ulozene={zapis.lode.map((l) => ({
          id: l.prihlaskaId,
          poradi: l.poradiVCili ?? null,
          kod: l.kod ?? null,
        }))}
        ulozeno={Boolean(zpravy.stav && zpravy.stav !== "protest" && !zpravy.chyba)}
      />

      {/* Hláška chodí z API (`Zapis.ProcNelze`), takže odkaz nemůže být v ní.
          Důvod bývá stav regaty nebo stav zápisu; obojí se řeší na stránce
          regaty, respektive v kalendáři. */}
      {/* <b>Rozhodčí opravuje podepsanou rozjížďku až do uznání</b>
          (Filip, 6. 12. 2026; `Zapis.RozhodciOpravuje`). Uložení podpis
          zruší — musí to být vidět dřív, než klepne. */}
      {zapis.smiZapisovat && (zapis.stavVysledku === "Schvaleno" || zapis.stavVysledku === "Potvrzeno") && (
        <p className="hlaska" role="status">
          Zápis je zamčený, regata ještě uznaná není — jako rozhodčí ho opravit
          můžeš. Uložením se zámek zruší a znovu ho zamkne uznání regaty;
          předchozí sada zůstane ve snímcích zápisu.
        </p>
      )}
      {zapis.procNelze && (
        <p className="hlaska" role="status">
          {zapis.procNelze}{" "}
          <Link href={`/sprava/${serie}/vysledky/${zavod}`}>Stránka regaty</Link> ·{" "}
          <Link href={`/sprava/${serie}/kalendar`}>kalendář</Link> ·{" "}
          <Link href="/napoveda#vysledky">jak to jde po sobě</Link>
        </p>
      )}

      {zapis.lode.length === 0 ? (
        <p className="prazdno">
          Do ročníku zatím není přihlášená žádná loď, takže není komu výsledek
          zapsat. Přihlásit ji — i úplně novou — jde{" "}
          <Link href={`/sprava/${serie}/prihlasky/${zavod}`}>v přihláškách regaty</Link>,
          nebo se lodě přihlásí samy z webu, jakmile je regata vypsaná.
        </p>
      ) : (
        <form action={zapisAkce}>
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="zavod" value={zavod} />
          <input type="hidden" name="cislo" value={zapis.cislo} />
          <input type="hidden" name="lode" value={zapis.lode.map((l) => l.prihlaskaId).join(",")} />
          {/* Podoba sady, ze které tenhle formulář vyšel. Když mezitím uloží
              někdo jiný, API uložení odmítne a rozepsaný zápis zůstane. */}
          <input type="hidden" name="revize" value={zapis.revize} />
          {zpravy.nahled && <input type="hidden" name="nahled" value={zpravy.nahled} />}

          {jakoCil ? poradiJakoVCili(listina) : tabulka(listina)}

          {/* <b>Lodě mimo listinu</b> (konzilium nad revizí webu, 27. 11.
              2026, bod 5). Zápis nabízel celý ročník, protože účast kdysi
              přinášel jen import (`ZapisSprava.cs`, hlavička) — dnes je
              listina známá a ostatní lodě jen prodlužují tabulku. Stojí
              v témže formuláři: zavřený rozbalovač pole odešle taky, takže
              uložení zápisu na nic nezapomene. Otevřený je, když v něm
              už něco je, ať se zapsaná hodnota neschová. */}
          {mimo.length > 0 && (
            <details className="mimo-listinu" open={mimo.some(maHodnotu)}>
              <summary>Lodě mimo listinu ({mimo.length})</summary>
              <p className="poznamka">
                Nejsou na listině regaty. Výsledek zapsaný některé
                z nich ji na regatu přihlásí a potvrdí její účast. Smazáním
                výsledku se to nevrátí: loď na listině zůstane a každý kód
                v její kategorii bude o bod vyšší.
              </p>
              {tabulka(mimo)}
            </details>
          )}

          {smi && (
            <div className="zapis-akce">
              <button type="submit">Uložit zápis</button>
              <p className="poznamka">
                Ukládá se celá rozjížďka najednou. Prázdný řádek znamená, že loď
                v téhle rozjížďce výsledek nemá. Pořadí, nebo kód — ne obojí.
                Časy z importu zůstávají, jak jsou. Co se s výsledky děje dál,
                je v <Link href="/napoveda#vysledky">nápovědě</Link>.
              </p>
            </div>
          )}
        </form>
      )}

      {zapis.pocetNavrhu > 1 && (
        <p className="hlaska" role="status">
          Rozjížďku ukládalo víc zapisovatelů. Ve výsledcích je poslední uložená verze —{" "}
          <Link href={`/sprava/${serie}/vysledky/${zavod}/${zapis.cislo}/porovnani`}>
            porovnat zápisy
          </Link>
          .
        </p>
      )}

      {/* Papír z cíle zůstává dokladem k číslům (PLAN.md, Zápis z vody).
          Nahrává ho pořadatel a vidí ho i rozhodčí, který zápis ověřuje —
          veřejně nikde není. */}
      <section id="papir">
        <h2>Papírový zápis</h2>
        {zapis.papir ? (
          <figure className="fotka-clanku" style={{ maxWidth: "30rem" }}>
            <a href={zapis.papir.velky} target="_blank" rel="noopener noreferrer">
              <img src={zapis.papir.nahled} alt="Fotka papírového zápisu rozjížďky" />
            </a>
            <figcaption>Nahrál {zapis.papir.autor}. Veřejně není nikde.</figcaption>
          </figure>
        ) : (
          <p className="poznamka" style={{ marginTop: 0 }}>
            Fotka papíru z cíle tu zatím není. Slouží jako doklad k číslům, na web se nedostane.
          </p>
        )}

        {/* <b>Fotka je doklad, ale dá se z ní i číst</b> (oponentura
            rozhodčího). Papír z cíle se stejně fotí a dosud s ním aplikace
            nedělala nic. Rozpoznává člověk s modelem, ne server — u věci,
            která se použije několikrát za sezónu, je to levnější a
            u ručního zápisu na mokrém papíru i spolehlivější. Sem tedy
            přijde text, ne fotka.

            Výsledky to nemění: vznikne snímek jako od druhého zapisovatele
            a řádky se potvrzují jednotlivě proti fotce. */}
        {zapis.smiZapisovat && (
          <form action={zPapiruAkce} className="formular">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="cislo" value={zapis.cislo} />
            <label>
              Přečtený zápis z papíru
              <textarea
                name="text"
                rows={6}
                placeholder={"LUNA 1\nSENDY 2\nJOY DNF"}
              />
              <span className="poznamka">
                Řádek na loď: jméno nebo číslo plachty a za ním pořadí v cíli,
                nebo kód. Co se nepodaří přiřadit, se nezahodí — ukáže se to
                u porovnání. Výsledky rozjížďky se tím nemění.
              </span>
            </label>
            <button type="submit">Založit snímek z papíru</button>
          </form>
        )}

        {/* <b>Nahradit a odebrat fotku papíru chtějí druhé klepnutí</b>
            (konzilium nad revizí webu, 27. 11. 2026, bod 6). Obojí smaže
            dosavadní fotku i z úložiště (`FotkySprava.NastavAsync`
            a `OdeberAsync`) a fotka papíru je jediný doklad, podle kterého
            se pře o pořadí v cíli. Nahrát první fotku jde na jedno klepnutí
            — tam se nic neztratí. */}
        {zapis.smiPapir && !zapis.papir && (
          <form action={papirAkce} className="formular">
            <PapirPole serie={serie} zavod={zavod} cislo={zapis.cislo} />
            <button type="submit">Nahrát fotku</button>
          </form>
        )}

        {zapis.smiPapir && zapis.papir && (
          <>
            <DruheKlepnuti
              shrnuti="Nahradit jinou fotkou…"
              veta="Dosavadní fotka se smaže i z úložiště a místo ní zůstane nová. Vrátit ji nejde."
              tlacitko={`Opravdu nahradit fotku papíru z ${zapis.cislo}. rozjížďky`}
              akce={papirAkce}
            >
              <PapirPole serie={serie} zavod={zavod} cislo={zapis.cislo} nahrazuje />
            </DruheKlepnuti>
            <DruheKlepnuti
              shrnuti="Odebrat fotku…"
              veta="Fotka se smaže i z úložiště. Vrátit ji nejde — zůstanou jen čísla, která už jsou zapsaná."
              tlacitko={`Opravdu odebrat fotku papíru z ${zapis.cislo}. rozjížďky`}
              akce={odeberPapirAkce}
            >
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="zavod" value={zavod} />
              <input type="hidden" name="cislo" value={zapis.cislo} />
            </DruheKlepnuti>
          </>
        )}
      </section>

      <p className="poznamka">
        <Link href={`/sprava/${serie}/vysledky/${zavod}`}>Zpátky na rozjížďky regaty</Link>
      </p>
    </>
  );
}

/** Lodě po kategoriích v pořadí, v jakém je vydalo API. */
function poKategoriich(lode: ZapisLod[]): [string, ZapisLod[]][] {
  const skupiny = new Map<string, ZapisLod[]>();
  for (const l of lode) skupiny.set(l.kategorie, [...(skupiny.get(l.kategorie) ?? []), l]);
  return [...skupiny];
}

/**
 * Rozepsaný zápis z adresy po chybě. Když v adrese je, platí celý — i
 * prázdné řádky, protože pořadatel je mohl vyprázdnit schválně.
 */
function rozkoduj(navrh?: string) {
  if (navrh === undefined) return null;

  const mapa = new Map<number, { poradiVCili: number | null; kod: KodVysledku | null }>();
  for (const radek of navrh.split(".").filter(Boolean)) {
    const [id, poradi, kod] = radek.split("~");
    mapa.set(Number(id), {
      poradiVCili: poradi ? Number(poradi) : null,
      kod: kod && kod in KODY ? (kod as KodVysledku) : null,
    });
  }
  return mapa;
}

/** Naměřený čas jako h:mm:ss. Jen ke čtení — formulář ho nemění. */
function cas(sekundy?: number | null) {
  if (sekundy == null) return "";
  const h = Math.floor(sekundy / 3600);
  const m = Math.floor((sekundy % 3600) / 60);
  const s = sekundy % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function hotovo(stav: string, kRevizi: boolean) {
  switch (stav) {
    case "ulozeno":
      // Uložení samo zápis z revize nevrací — to je vědomý krok ve workflow,
      // a bez téhle věty by oprava zůstala ležet a rozhodčí by o ní nevěděl.
      return kRevizi
        ? "Zápis uložen. Opravený zápis zamkne uznání regaty."
        : "Zápis uložen.";
    case "papir":
      return "Fotka papírového zápisu nahraná. Veřejně nikde není.";
    case "papir-odebran":
      return "Fotka papírového zápisu odebraná a smazaná z úložiště.";
    case "nova":
      return "Rozjížďka přidaná. Až dojede, půjdou její čísla ven jako předběžná.";
    default:
      return "Hotovo.";
  }
}

/**
 * Pole fotky papíru — při prvním nahrání i při náhradě. Jedno místo, ať se
 * dvě podoby téhož formuláře nerozejdou v tom, co přijímají.
 */
function PapirPole({
  serie,
  zavod,
  cislo,
  nahrazuje,
}: {
  serie: string;
  zavod: string;
  cislo: number;
  nahrazuje?: boolean;
}) {
  return (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      <input type="hidden" name="cislo" value={cislo} />
      <label>
        {nahrazuje ? "Nová fotka" : "Fotka papíru"}
        <input
          name="soubor"
          type="file"
          required
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
        />
        <span className="poznamka">
          JPEG, PNG nebo WebP do {NEJVIC_MB} MB. Autor se doplní z tvého účtu, souhlas se
          neptá — fotka se nikde nezveřejňuje.
        </span>
      </label>
    </>
  );
}
