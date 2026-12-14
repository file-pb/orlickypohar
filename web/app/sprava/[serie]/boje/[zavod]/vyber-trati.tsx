import { type TratNaVyber } from "@/lib/trat";
import { cislaTrati, NAZVY_ZASTAVEK_TRATI, obrazTrati, zamekJizdy, ZASTAVKY_TRATI, type ObrazTrati } from "@/lib/karta-trati";
import { dalsiTratAkce } from "./akce";
import Link from "@/app/sprava/odkaz";
import { Vypadek } from "@/app/vypadek";
import { IT, type IkonaTrati } from "./ikony-trati";

/**
 * <b>Tratě regaty jako rozjížďky: jedna na řádek</b> (Filip, 7. 12. 2026;
 * maketa `docs/makety/karta-trati.html`). Řádek má dlaždici, malou osu
 * a „na koho se čeká", takže je vidět, která trať čeká na tebe, i bez
 * otevírání. Vybraná trať se místo řádku rozbalí v plnou kartu s detailem
 * (`children`). Nahradilo záložky z 15. 10. 2026.
 *
 * <b>Nahoře pás rozjížděk</b> (Filip, 7. 12. 2026: *„prolinkuj vše
 * pečlivě s kartou rozjížďky a opačně"*). Pás říká, kterou trať jede která
 * rozjížďka, a vede na její kartu v okně regaty. Přepínač Rozjížďky | Tratě
 * z makety odpadl: totéž dělá pruh úkonů regaty nad nadpisem.
 *
 * Odkazy, ne javascript: výběr je v adrese (`?trat=`), takže se dá poslat
 * a po akci zůstane. Vazba trati na rozjížďku je 1:1 a přiřazuje se
 * u rozjížďky; tady se jen zakládá trať pro rozjížďku, která žádnou nemá.
 */
export function SeznamTrati({
  serie,
  zavod,
  trate,
  rozjizdky,
  vybrana,
  children,
}: {
  serie: string;
  zavod: string;
  /** <c>null</c> je výpadek čtení, ne „žádné tratě" — viz `nactiTrate`. */
  trate: TratNaVyber[] | null;
  /** Čísla rozjížděk regaty. */
  rozjizdky: number[];
  /** Trať, kterou obrazovka právě ukazuje. */
  vybrana?: number;
  /** Rozbalená karta vybrané trati s detailem — stojí místo jejího řádku. */
  children?: React.ReactNode;
}) {
  const okno = `/sprava/${serie}/vysledky/${zavod}`;

  if (trate === null)
    return (
      <section className="tr-seznam" aria-labelledby="tr-nadpis">
        <h2 id="tr-nadpis">Tratě regaty</h2>
        <Vypadek co="Tratě regaty" />
        {children}
      </section>
    );

  const cisla = cislaTrati(trate);
  const odNejstarsi = [...trate].reverse();
  const podleRozjizdky = new Map(trate.filter((t) => t.cisloRozjizdky !== null).map((t) => [t.cisloRozjizdky!, t]));
  const vybranaTrat = trate.find((t) => t.id === vybrana);
  // Rozjížďky bez trati. Nabídnout tu, která už trať má, by znamenalo
  // slíbit druhou — a server by to stejně odmítl.
  const volne = rozjizdky.filter((c) => !podleRozjizdky.has(c));
  const prijatych = trate.filter((t) => t.stav === "Prijato").length;

  return (
    <section className="tr-seznam" aria-labelledby="tr-nadpis">
      {rozjizdky.length > 0 && (
        <nav className="tr-pas" aria-label="Rozjížďky a jejich tratě">
          {rozjizdky.map((c) => {
            const t = podleRozjizdky.get(c);
            const trida = !t ? "chybi" : t.stav === "Prijato" ? "ok" : "stavi";
            const jeVybrana = vybranaTrat?.cisloRozjizdky === c;
            return (
              <Link
                key={c}
                href={`${okno}#rozjizdka-${c}`}
                className={`tr-pz ${trida}${jeVybrana ? " on" : ""}`}
                title={t ? `${c}. rozjížďka jede Trať ${cisla.get(t.id)}` : `${c}. rozjížďka nemá trať`}
              >
                <b>{c}</b>
                <small>{t ? `T${cisla.get(t.id)}` : "—"}</small>
              </Link>
            );
          })}
        </nav>
      )}

      <h2 id="tr-nadpis" className="tr-nadpis">
        Tratě regaty
        {trate.length > 0 && (
          <span>
            {prijatych} {prijatych === 1 ? "přijatá" : prijatych >= 2 && prijatych <= 4 ? "přijaté" : "přijatých"} z {trate.length}
          </span>
        )}
      </h2>

      <ol className="tr-radky">
        {odNejstarsi.map((t) =>
          t.id === vybranaTrat?.id ? (
            <li key={t.id} id={`trat-${cisla.get(t.id)}`}>
              {children}
            </li>
          ) : (
            <li key={t.id} id={`trat-${cisla.get(t.id)}`}>
              <RadekTrati serie={serie} zavod={zavod} trat={t} cislo={cisla.get(t.id)!} />
            </li>
          ),
        )}
        {/* Bez tratí (nebo s nevybranou) stojí karta pořád — na první
            trati regaty se staví hned po prvním pípnutí. */}
        {!vybranaTrat && children && <li>{children}</li>}

        <li>
          <details className="tr-plus">
            <summary>
              <span className="tr-plus-z" aria-hidden="true">+</span>
              <span>
                <b>Další trať</b>
                <small>
                  {volne.length === 0
                    ? "každá rozjížďka trať má"
                    : `pro ${volne.length === 1 ? `${volne[0]}. rozjížďku` : "rozjížďku bez trati"}`}
                </small>
              </span>
            </summary>
            {volne.length === 0 ? (
              <p className="poznamka">
                Další rozjížďku založíš v <Link href={okno}>okně regaty</Link>.
              </p>
            ) : (
              <form action={dalsiTratAkce} className="formular radkove">
                <input type="hidden" name="serie" value={serie} />
                <input type="hidden" name="zavod" value={zavod} />
                <label>
                  Trať pro rozjížďku
                  <select name="rozjizdka" defaultValue={String(volne[0])}>
                    {volne.map((c) => (
                      <option key={c} value={c}>
                        {c}. rozjížďka
                      </option>
                    ))}
                  </select>
                </label>
                <button type="submit">Založit</button>
              </form>
            )}
          </details>
        </li>
      </ol>
    </section>
  );
}

/** Nevybraná trať: dlaždice, malá osa a na koho se čeká. Celý řádek je odkaz. */
function RadekTrati({ serie, zavod, trat, cislo }: { serie: string; zavod: string; trat: TratNaVyber; cislo: number }) {
  const obraz = obrazTrati({ stav: trat.stav, pocetPrvku: trat.pocetPrvku, smiPrijmout: trat.smiPrijmout });
  return (
    <Link
      className={`tr-radek${obraz.tah.kdo === "ty" ? " tah-na-tobe" : ""}`}
      href={`/sprava/${serie}/boje/${zavod}?trat=${trat.id}#trat-${cislo}`}
      aria-label={`Trať ${cislo}, ${obraz.slovo}${trat.cisloRozjizdky ? `, ${trat.cisloRozjizdky}. rozjížďka` : ""}: ${obraz.tah.nadpis}`}
    >
      <DlazdiceTrati obraz={obraz} cislo={cislo} rozjizdka={trat.cisloRozjizdky} />
      <OsaTrati obraz={obraz} prijatoV={trat.prijatoV} />
      {trat.zamcenoJizdou ? <ZamekJizdy cislo={trat.zamcenoJizdou} /> : <TahTrati obraz={obraz} />}
    </Link>
  );
}

export function DlazdiceTrati({ obraz, cislo, rozjizdka }: { obraz: ObrazTrati; cislo: number; rozjizdka: number | null }) {
  return (
    <div className={`tr-dl ${obraz.faze}`} aria-hidden="true">
      <span className="tr-dl-st">{obraz.slovo}</span>
      <span className="tr-dl-cis">
        <small>trať</small>
        {cislo}
      </span>
      <span className={`tr-dl-rz${rozjizdka ? "" : " volna"}`}>{rozjizdka ? `${rozjizdka}. rozj.` : "volná"}</span>
    </div>
  );
}

const IKONY_OSY: Record<(typeof ZASTAVKY_TRATI)[number], IkonaTrati> = { boje: "boje", hlas: "hlas", zamek: "zamek" };

export function OsaTrati({ obraz, prijatoV }: { obraz: ObrazTrati; prijatoV: string | null }) {
  const barva = { stavi: "", prestavba: "", vraceno: " oprava", ceka: obraz.tah.kdo === "ty" ? "" : " ceka", prijato: " hotova" }[obraz.faze];
  return (
    <ol className="rz-osa tr-osa">
      {ZASTAVKY_TRATI.map((z, i) => {
        // Přijatá trať má zvýrazněnou poslední zastávku s časem přijetí.
        const ted = obraz.faze === "prijato" ? i === 2 : i === obraz.hotovo;
        const trida = ted ? ` ted${barva}` : i < obraz.hotovo ? " ok" : "";
        const pod = obraz.faze === "prijato" && prijatoV ? kdy(prijatoV) : obraz.pod;
        return (
          <li key={z} className={`rz-z${trida}`}>
            <span className="rz-kr">
              <IT n={IKONY_OSY[z]} />
            </span>
            <b>{NAZVY_ZASTAVEK_TRATI[z]}</b>
            {ted && pod && <small>{pod}</small>}
          </li>
        );
      })}
    </ol>
  );
}

const IKONA_KDO = { ty: "ty", ceka: "rozhodci", oprava: "ty", klid: "hotovo" } as const;

export function TahTrati({ obraz }: { obraz: ObrazTrati }) {
  return (
    <div className={`tr-tah ${obraz.tah.kdo}`}>
      <span className="rz-kdo">
        <IT n={IKONA_KDO[obraz.tah.kdo]} />
      </span>
      <b>{obraz.tah.nadpis}</b>
    </div>
  );
}

/**
 * <b>Zámek jízdy</b> (TR7, varianta A): dlaždice místo „Platí", dokud se
 * na trati jede rozjížďka. Stojí, nehýbe se a říká, proč trať nejde změnit.
 */
export function ZamekJizdy({ cislo }: { cislo: number }) {
  return (
    <div className="tr-zamek" role="status">
      <IT n="zamek" />
      <b>{zamekJizdy(cislo)}</b>
    </div>
  );
}

/** Den a čas tak, jak je to na obrazovce dost přesné. */
export function kdy(iso: string) {
  return new Date(iso).toLocaleString("cs-CZ", {
    timeZone: "Europe/Prague",
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
