import type { PoradiKategorie } from "@/lib/api";
import type { Snimek } from "@/lib/tabule";

/**
 * Řádek <b>„O co se jede"</b> pod spodním pásem rozjížděk — deska
 * `Main` z konzilia *Režie tabule*.
 *
 * <b>Říká jen to, co snímek unese.</b> Deska má na tom řádku i propočet
 * „co by dnešek udělal s pohárem"; ten potřebuje pořadí série před
 * dnešní zastávkou (F2, otevřená otázka 2) a tabule ho nemá. Tři věty,
 * které jdou spočítat z toho, co přijde, jsou: čím je dnešní rozjížďka
 * v poháru, jak je to nahoře těsné a kdo pohár vede.
 */

/** Kolik bodů dělí prvního od druhého v téhle třídě. `null` = nemá smysl. */
function odstup(panel: Snimek["tabule"][number]): number | null {
  const lode = [...panel.lode].sort((a, b) => a.misto - b.misto);
  if (lode.length < 2) return null;
  return Math.round((lode[1]!.body - lode[0]!.body) * 10) / 10;
}

function bodu(n: number): string {
  if (n === 1) return "1 bod";
  if (n >= 2 && n <= 4) return `${n} body`;
  return `${n} bodů`;
}

/**
 * Jde dnešní rozjížďka do poháru? <b>Nález F7</b>: Izolepa má tři
 * rozjížďky a do poháru jde jedna — bez téhle věty vypadá běh pro
 * míčky z kopce stejně jako závod o ročník.
 */
export function vetaSazky(rozjizdky: Snimek["rozjizdky"]): string | null {
  const ted =
    rozjizdky.find((r) => r.stav === "Probiha") ??
    rozjizdky.find((r) => r.stav === "Planovana");
  if (!ted) return null;
  if (!ted.doSerie) return "Tahle rozjížďka do poháru nejde";
  const doPoharu = rozjizdky.filter((r) => r.doSerie && r.stav !== "Zrusena");
  return doPoharu.length === 1
    ? "Tahle rozjížďka jediná jde do poháru"
    : "Tahle rozjížďka jde do poháru";
}

/**
 * Jak je to nahoře těsné. <b>Mluví o bodech dnešní zastávky</b>, ne
 * o poháru — ty snímek nese (`tabule[]`), kdežto propočet do poháru ne.
 */
export function vetaOdstupu(tabule: Snimek["tabule"]): string | null {
  const odstupy = tabule
    .filter((p) => p.kategorie !== "Celkem")
    .map((p) => ({ trida: p.kategorie, o: odstup(p) }))
    .filter((x): x is { trida: string; o: number } => x.o !== null);
  if (odstupy.length === 0) return null;
  const stejne = odstupy.every((x) => x.o === odstupy[0]!.o);
  if (stejne && odstupy.length > 1 && odstupy[0]!.o > 0) {
    const kolik = odstupy.length === 2 ? "V obou třídách" : `Ve všech ${odstupy.length} třídách`;
    return `${kolik} dělí prvního od druhého ${bodu(odstupy[0]!.o)}`;
  }
  const nejtesnejsi = odstupy.reduce((a, b) => (b.o < a.o ? b : a));
  if (nejtesnejsi.o === 0) return `V ${nejtesnejsi.trida} mají první dva stejně bodů`;
  return `V ${nejtesnejsi.trida} dělí prvního od druhého ${bodu(nejtesnejsi.o)}`;
}

/**
 * Kdo vede pohár, po jednom jménu z každé třídy. <b>Celkové pořadí se
 * vynechává</b>: do poháru se boduje uvnitř kategorie, takže seriál má
 * tři pořadí, ne jedno.
 */
export function vetaPoharu(poradi: PoradiKategorie[] | null): string | null {
  if (!poradi || poradi.length === 0) return null;
  const prvni = poradi
    .filter((k) => k.kategorie !== "Celkem")
    .map(
      (k) =>
        [...k.lode].sort((a, b) => (a.poradiPoSkrtu ?? 99) - (b.poradiPoSkrtu ?? 99))[0]?.lod,
    )
    .filter((x): x is string => !!x);
  if (prvni.length === 0) return null;
  const vedou = prvni.length === 1 ? "vede" : "vedou";
  const jmena =
    prvni.length === 1
      ? prvni[0]!
      : `${prvni.slice(0, -1).join(", ")} a ${prvni[prvni.length - 1]!}`;
  return `V poháru ${vedou} ${jmena}`;
}

/**
 * Věta pod třídou v pauze — <b>jak je to nahoře těsné</b> (deska
 * `Pauza`). Čísla v tabulce si divák sám neporovná; tohle je to, co si
 * odnese.
 */
export function vetaTridy(k: PoradiKategorie): string {
  const lode = [...k.lode].sort((a, b) => a.poradiPoSkrtu - b.poradiPoSkrtu);
  const prvni = lode[0];
  if (!prvni) return "";
  if (lode.length === 1) return `${prvni.lod} je ve třídě sama.`;
  const druhy = lode[1]!;
  const rozdil = Math.round((druhy.bodyPoSkrtu - prvni.bodyPoSkrtu) * 10) / 10;
  const treti = lode[2];
  const stejne =
    treti && Math.abs(treti.bodyPoSkrtu - druhy.bodyPoSkrtu) < 0.05
      ? ` ${treti.lod} je třetí se stejným součtem jako ${druhy.lod}.`
      : "";
  if (rozdil <= 0) return `${prvni.lod} a ${druhy.lod} mají stejně bodů.${stejne}`;
  return `Mezi prvními dvěma ${rozdil === 1 ? "je jeden bod" : `jsou ${bodu(rozdil)}`}.${stejne}`;
}

/**
 * Podtitulek u „O co se jede" v pauze. Deska `Pauza` tu má <b>„po dvou
 * odjetých zastávkách"</b>, jenže počet odjetých zastávek tabule
 * nedostává: snímek ho nenese a z pořadí, které dostává
 * (`PoradiKategorieDto`), neplyne — je v `PoradiSerieDto.zastavky`,
 * které tabuli nikdo neposílá. Číslo se proto netvrdí, dokud ho API
 * nepošle.
 */
export function vetaZastavek(): string {
  return "průběžné pořadí poháru";
}
