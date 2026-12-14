/**
 * <b>Na mapě Lodí na vodě je vždycky jedna trať</b> (Filip, 14. 12. 2026):
 * před první rozjížďkou předběžná, pak vždy aktuální, a když vznikne
 * nová, je aktuální ta nová. Po odjetí poslední rozjížďky zůstane
 * poslední odjetá, dokud panel žije (do uznání, `okno-lnv.ts`).
 *
 * Čistá funkce nad tím, co API už vydává (`TratNaVyberDto`, seznam od
 * nejnovější), ať se dá zkoušet bez stránky. Trať s méně než dvěma prvky
 * se nekreslí — mapa by z ní neudělala nic.
 */
export type TratKVyberu = {
  id: number;
  cisloRozjizdky: number | null;
  odjeta: boolean;
  pocetPrvku: number;
};

export type RozjizdkaKVyberu = { cislo: number; stav: string; startV: string | null };

export type DruhTrati = "predbezna" | "aktualni" | "odjeta";

export type VybranaTrat = { id: number; druh: DruhTrati; cisloRozjizdky: number | null };

export function vyberTrati(
  trate: readonly TratKVyberu[],
  rozjizdky: readonly RozjizdkaKVyberu[],
): VybranaTrat | null {
  const kresli = trate.filter((t) => t.pocetPrvku >= 2);
  const v = (t: TratKVyberu, druh: DruhTrati): VybranaTrat => ({ id: t.id, druh, cisloRozjizdky: t.cisloRozjizdky });

  // Běžící rozjížďka má svou trať, ta je aktuální vždycky.
  const bezi = rozjizdky.find((r) => r.stav === "Probiha");
  const jejiTrat = bezi && kresli.find((t) => t.cisloRozjizdky === bezi.cislo);
  if (jejiTrat) return v(jejiTrat, "aktualni");

  const nejakaJela = rozjizdky.some((r) => r.startV !== null) || trate.some((t) => t.odjeta);
  const neodjete = kresli.filter((t) => !t.odjeta);
  if (neodjete.length > 0) {
    // Přiřazená nejbližší rozjížďce má přednost před rozestavěnou do zásoby;
    // jinak nejnovější (API vydává od nejnovější).
    const prirazene = neodjete
      .filter((t) => t.cisloRozjizdky !== null)
      .sort((a, b) => a.cisloRozjizdky! - b.cisloRozjizdky!);
    return v(prirazene[0] ?? neodjete[0], nejakaJela ? "aktualni" : "predbezna");
  }

  const odjete = kresli
    .filter((t) => t.odjeta)
    .sort((a, b) => (b.cisloRozjizdky ?? 0) - (a.cisloRozjizdky ?? 0));
  return odjete[0] ? v(odjete[0], "odjeta") : null;
}

/** Popisek nad mapou: která trať to je. */
export function popisTrati(t: VybranaTrat | null): string | null {
  if (!t) return null;
  const r = t.cisloRozjizdky ? ` · ${t.cisloRozjizdky}. rozjížďka` : "";
  switch (t.druh) {
    case "predbezna":
      return `Předběžná trať${r}`;
    case "aktualni":
      return `Aktuální trať${r}`;
    case "odjeta":
      return `Poslední odjetá trať${r}`;
  }
}
