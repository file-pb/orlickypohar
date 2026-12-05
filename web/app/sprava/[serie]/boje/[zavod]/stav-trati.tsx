import Link from "@/app/sprava/odkaz";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { DUVODY_VRACENI, fazePrijeti, podminkyPrijeti } from "@/lib/prijeti-trati";
import { DUVOD_NEJVIC, type Prvek, type Trat } from "@/lib/trat";
import { klonujTratAkce, stavTratiAkce } from "./akce";

/**
 * Blok „Přijetí trati" nad bójemi — <b>týž tvar jako ve staviteli
 * v appce</b> (`app/src/components/prijeti-trati.tsx`; Filip, 4. 12. 2026:
 * *„sjednotit … abychom to měli jednotný"*): štítek stavu, seznam podmínek
 * se stavem každé, jedno hlavní tlačítko, vrácení s čipy důvodů, „Ke startu
 * rozjížďky" a obrysová přestavba za druhým klepnutím.
 *
 * <b>Stojí nahoře schválně</b>: rozhoduje o tom, jestli se vůbec smí pípat.
 * Kdyby byl pod seznamem, člověk by se o zámku dozvěděl až z chyby, kterou
 * mu vrátí API.
 *
 * <b>Co kdo smí, přichází ze serveru</b> (`smi*`), tady se podle toho jen
 * skrývají tlačítka. Kdo formulář pošle přesto, dostane odpověď z API.
 * Bez javascriptu jako zbytek správy: formuláře a `<details>`.
 *
 * Podmínky přijetí <b>neblokují</b> — rozhodčí vidí, co chybí, a rozhodne sám.
 */
export function StavTrati({
  serie,
  zavod,
  trat,
  prvky,
  znameni = null,
  dalsi = null,
}: {
  serie: string;
  zavod: string;
  trat: Trat;
  /** Prvky téže trati — z nich se počítají podmínky přijetí. */
  prvky: Prvek[];
  /**
   * Čas vyzývacího znamení rozjížďky, kterou trať nese. Po něm se trať pro
   * ni měnit nesmí (závěr konzilia rozhodčího 2, E1), takže místo tlačítek
   * stojí věta. Zatím jen náhled — server přijetí po znamení neodmítá.
   */
  znameni?: string | null;
  /** Číslo další rozjížďky: po přijetí se rozhoduje, jestli pojede stejně. */
  dalsi?: number | null;
}) {
  const faze = fazePrijeti(trat);
  const stav = POPIS[trat.stav];
  const stitek = {
    stavi: "Staví se",
    prestavba: "Přestavuje se",
    vraceno: "Vráceno",
    ceka: trat.smiPrijmout ? "Hotovo, čeká na tebe" : "Hotovo, čeká na rozhodčího",
    prijato: "Přijato",
  }[faze];
  const podminky = podminkyPrijeti(prvky);

  return (
    <section className={`prijeti-trati faze-${faze}`} aria-labelledby="stav-trati-nadpis">
      <p className={`stitek-prijeti faze-${faze}`}>{stitek}</p>

      {faze === "prijato" ? (
        <>
          <h2 id="stav-trati-nadpis">Trať je přijatá</h2>
          <p className="veta">
            {trat.prijal && trat.prijatoV ? `Přijal ${trat.prijal} ${kdy(trat.prijatoV)}. ` : ""}
            {stav?.co}
          </p>
        </>
      ) : (
        <>
          <h2 id="stav-trati-nadpis">
            {faze === "vraceno" ? "Rozhodčí chce opravu" : "Přijetí trati"}
          </h2>
          {faze === "vraceno" && trat.duvodVraceni && (
            <p className="duvod-vraceni" role="status">
              <span className="skryte">Rozhodčí vrátil stavitelům: </span>
              {trat.duvodVraceni}
            </p>
          )}
          {stav && <p className="veta">{stav.co}</p>}

          <ul className="podminky-prijeti">
            {podminky.map((p, i) => (
              <li key={i} className={p.ok ? "ok" : p.ceka ? "ceka" : "chybi"}>
                <span className="znak" aria-label={p.ok ? "splněno" : "chybí"}>
                  {p.ok ? "✓" : p.ceka ? "◷" : "✗"}
                </span>
                <span>
                  {p.veta}
                  {p.pozn && <span className="pozn">{p.pozn}</span>}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {trat.nahrazujeId && (
        <p className="poznamka">
          Navazuje na předchozí trať téhle regaty — ta zůstala přijatá, protože
          se podle ní jelo.
        </p>
      )}

      {trat.odjeta && (
        <p className="poznamka">
          <b>Podle téhle trati už rozjížďka jela.</b> Přestavba ji nepřepíše:
          založí novou a tahle zůstane, aby šlo doložit, kde bóje stály.
        </p>
      )}

      {/* Hlavní úkon je na obrazovce vždycky jeden a plný. */}
      {trat.smiHlasitHotovo && (
        <Krok
          serie={serie}
          zavod={zavod}
          trat={trat.id}
          krok="hotovo"
          popis={faze === "vraceno" ? "Opraveno, hlásit hotovo" : "Hlásit hotovo"}
        />
      )}

      {faze === "ceka" && !trat.smiPrijmout && (
        <p className="veta">
          Hotovo je nahlášené. Trať teď prohlíží rozhodčí — přijme ji, nebo vrátí s důvodem.
        </p>
      )}

      {znameni && (trat.smiPrijmout || trat.stav === "Hotovo") && (
        <p className="veta-znameni" role="status">
          Po vyzývacím znamení ({znameni}) se trať
          {trat.cisloRozjizdky ? ` pro ${trat.cisloRozjizdky}. rozjížďku` : ""} měnit nesmí.
        </p>
      )}

      {/* Přijmout je hlavní úkon, takže jde první a přes celou šířku;
          Vrátit… je vedlejší a stojí pod ním (závěr konzilia rozhodčího 2). */}
      {!znameni && trat.smiPrijmout && (
        <Krok serie={serie} zavod={zavod} trat={trat.id} krok="prijeti" popis="Přijmout trať" hlavni="prijmout" />
      )}

      {/* Vrácení má vlastní formulář kvůli důvodu. Bez něj je vrácení
          jen „ne" a stavitelé nevědí, co dodělat. Čipy nejčastějších
          důvodů jako v appce; vlastní věta má přednost. */}
      {!znameni && trat.stav === "Hotovo" && (
        <details className="vratit-trat">
          <summary>Vrátit…</summary>
          <form action={stavTratiAkce} className="formular-vraceni">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="krok" value="vraceni" />
            <input type="hidden" name="trat" value={trat.id} />
            <fieldset className="cipy-duvodu">
              <legend>Co má stavitel dodělat?</legend>
              {DUVODY_VRACENI.map((d, i) => (
                <label key={d} className="cip">
                  <input type="radio" name="duvodCip" value={d} defaultChecked={i === 0} />
                  <span>{d}</span>
                </label>
              ))}
            </fieldset>
            <label>
              Nebo vlastními slovy
              <input name="duvod" maxLength={DUVOD_NEJVIC} placeholder="chybí cílová bóje" />
              <span className="poznamka">Vidí to ten, kdo trať staví.</span>
            </label>
            <button type="submit" className="obrys-zruseny">Vrátit staviteli</button>
          </form>
        </details>
      )}

      {faze === "prijato" && (
        <Link
          className="tlacitko-hlavni ke-startu"
          href={
            trat.cisloRozjizdky
              ? `/sprava/${serie}/vysledky/${zavod}/${trat.cisloRozjizdky}/cil`
              : `/sprava/${serie}/vysledky/${zavod}`
          }
        >
          {trat.cisloRozjizdky ? `Ke startu ${trat.cisloRozjizdky}. rozjížďky ›` : "Ke startu rozjížďky ›"}
        </Link>
      )}

      {faze === "prijato" && dalsi && (
        <section className="dalsi-rozjizdka" aria-labelledby="dalsi-rozjizdka-nadpis">
          <h3 id="dalsi-rozjizdka-nadpis">{dalsi}. rozjížďka</h3>
          {/* Stejná trať je kopie rovnou přijatá — bóje stojí, nic se nepípá.
              Rozjížďka {dalsi} před startem ještě neexistuje, takže kopie jde
              „na stůl" bez čísla; přiřadit ji při startu musí server (mezera). */}
          <form action={klonujTratAkce} className="krok-trati">
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="trat" value={trat.id} />
            <input type="hidden" name="stav" value="Prijato" />
            <button type="submit" className="tlacitko-hlavni prijmout">
              Jet stejně i ve {dalsi}. rozjížďce
            </button>
          </form>
          <DruheKlepnuti
            shrnuti={`Přestavět pro ${dalsi}. rozjížďku…`}
            veta={`Vznikne nová trať pro ${dalsi}. rozjížďku a stavitelé ji postaví. Tahle zůstane přijatá — podle ní se jede ${trat.cisloRozjizdky ?? "teď"}${trat.cisloRozjizdky ? ". rozjížďka" : ""}.`}
            tlacitko={`Ano, přestavět pro ${dalsi}. rozjížďku`}
            akce={klonujTratAkce}
          >
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="trat" value={trat.id} />
            <input type="hidden" name="stav" value="Rozestaveno" />
          </DruheKlepnuti>
        </section>
      )}

      {trat.smiPrestavet && !(faze === "prijato" && dalsi) && (
        <DruheKlepnuti
          shrnuti="Odemknout na přestavbu…"
          veta={
            trat.odjeta
              ? "Veřejně se tím řekne, že se trať přestavuje. Podle odjeté se už jelo, takže se nepřepíše — vznikne nová a stará zůstane přijatá."
              : "Veřejně se tím řekne, že se trať přestavuje — stará se přestane ukazovat, aby podle ní nikdo neplul."
          }
          tlacitko="Ano, odemknout trať na přestavbu"
          akce={stavTratiAkce}
        >
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="zavod" value={zavod} />
          <input type="hidden" name="krok" value="prestavba" />
          <input type="hidden" name="trat" value={trat.id} />
        </DruheKlepnuti>
      )}
    </section>
  );
}

function Krok({
  serie,
  zavod,
  trat,
  krok,
  popis,
  hlavni = "voda",
}: {
  serie: string;
  zavod: string;
  /** Které trati se krok týká — bez toho sáhne server na nejnovější. */
  trat: number;
  krok: string;
  popis: string;
  /** Barva plného tlačítka: přijetí zeleně jako v appce, jinak voda. */
  hlavni?: "voda" | "prijmout";
}) {
  return (
    <form action={stavTratiAkce} className="krok-trati">
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      <input type="hidden" name="krok" value={krok} />
      <input type="hidden" name="trat" value={trat} />
      <button type="submit" className={`tlacitko-hlavni ${hlavni}`}>
        {popis}
      </button>
    </form>
  );
}

/**
 * Co stav znamená, řečeno pořadateli. Ne názvem z databáze — ten mu
 * neřekne, jestli trať někdo vidí.
 */
const POPIS: Record<string, { co: string }> = {
  Rozestaveno: {
    co: "Veřejně ji zatím nikdo nevidí. Až bude stát, nahlas hotovo a rozhodčí ji přijme.",
  },
  Hotovo: {
    co: "Stavitelé hlásí, že trať stojí. Veřejná bude, až ji rozhodčí přijme.",
  },
  Prijato: {
    co:
      "Trať je zamčená a závodníci ji vidí v appce i na webu. Pípnout ani sebrat bóji "
      + "proto nejde; na úpravu ji nejdřív odemkni přestavbou.",
  },
  Prestavba: {
    co:
      "Veřejně je vidět, že se trať přestavuje — stará se už neukazuje, aby podle ní "
      + "nikdo neplul. Až bude stát, nahlas hotovo.",
  },
};

/** Den a čas tak, jak je to na obrazovce dost přesné. */
function kdy(iso: string) {
  return new Date(iso).toLocaleString("cs-CZ", {
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
