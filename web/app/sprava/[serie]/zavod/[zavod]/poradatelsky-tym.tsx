import { poradatelskyTymAkce } from "./tym-akce";

/**
 * <b>Co zvládne pořadatelský tým</b> (UR9, Filip 14. 12. 2026). Věta pod
 * názvem regaty, kterou vidí každý v okně regaty: kdo dnes schvaluje
 * a kdo uznává, ať se nikdo nediví zamčenému tlačítku.
 */
export function vetaTymu(zvladneSam: boolean, smiUznat: boolean): string {
  const prvni = zvladneSam ? "Pořadatelský tým zvládne sám" : "Přihlášky a dojezdy vede rozhodčí";
  const druhy = zvladneSam && smiUznat ? "uznává i pořadatel" : "uznává rozhodčí";
  return `${prvni} · ${druhy}`;
}

/**
 * Oddíl se dvěma přepínači. Zapíná je rozhodčí podle toho, kdo regatu
 * pořádá; je tu, ne ve formuláři termínu, protože se to ví až před
 * konkrétní regatou (UR9-3). Bez javascriptu: každý přepínač je formulář,
 * který pošle stav po přepnutí. Druhý bez prvního nejde (UR9-5).
 */
export function PoradatelskyTym({
  serie,
  zavod,
  poradatel,
  zvladneSam,
  smiUznat,
}: {
  serie: string;
  zavod: string;
  poradatel: string | null | undefined;
  zvladneSam: boolean;
  smiUznat: boolean;
}) {
  const uznat = zvladneSam && smiUznat;
  return (
    <section className="poradatelsky-tym" id="poradatelsky-tym" aria-labelledby="poradatelsky-tym-nadpis">
      <h2 id="poradatelsky-tym-nadpis">Pořadatelský tým{poradatel ? ` · ${poradatel}` : ""}</h2>
      <p className="poznamka">Zapíná rozhodčí podle toho, kdo regatu pořádá.</p>

      <form action={poradatelskyTymAkce} className="prepinac-tymu">
        <input type="hidden" name="serie" value={serie} />
        <input type="hidden" name="zavod" value={zavod} />
        <input type="hidden" name="zvladneSam" value={zvladneSam ? "ne" : "ano"} />
        <input type="hidden" name="smiUznat" value={uznat ? "ano" : "ne"} />
        <button type="submit" role="switch" aria-checked={zvladneSam} aria-describedby="tym-sam-veta">
          <span className="sw" aria-hidden="true" />
          <b>Pořadatelský tým to zvládne sám</b>
        </button>
        <p className="poznamka" id="tym-sam-veta">
          Pořadatel smí zapsat loď u stolu a tím ji schválit, a zapisovat dojezdy z cíle. Vypnuto:
          loď zapsaná u stolu čeká na rozhodčího, dojezdy píše rozhodčí a pomocníci u vody.
          {zvladneSam && smiUznat && " Vypnutím se vypne i uznání pořadatelem."}
        </p>
      </form>

      <form action={poradatelskyTymAkce} className="prepinac-tymu">
        <input type="hidden" name="serie" value={serie} />
        <input type="hidden" name="zavod" value={zavod} />
        <input type="hidden" name="zvladneSam" value={zvladneSam ? "ano" : "ne"} />
        <input type="hidden" name="smiUznat" value={uznat ? "ne" : "ano"} />
        <button
          type="submit"
          role="switch"
          aria-checked={uznat}
          disabled={!zvladneSam}
          aria-describedby="tym-uznat-veta"
        >
          <span className="sw" aria-hidden="true" />
          <b>Pořadatelský tým smí i uznat výsledky</b>
        </button>
        <p className="poznamka" id="tym-uznat-veta">
          Uznáním jdou body do poháru a závodníkům přijde upozornění. Zapni, když rozhodčí na regatě
          nebude a na výsledky se nepodívá.
          {!zvladneSam && " Jde zapnout, až tým zvládne regatu sám."}
        </p>
      </form>
    </section>
  );
}
