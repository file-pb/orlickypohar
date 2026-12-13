import { NextResponse } from "next/server";
import { nactiPoradi, nactiVerejnouTrat, nactiZavod, nactiPokyny, nactiZpravy, zpravySPokyny } from "@/lib/api";
import { snimekZavodu } from "@/lib/tabule";
import { spojniceProTabuli, trasaMereni } from "@/lib/trasa-mereni";

/**
 * Snímek pro tabuli, který si obrazovka sama obnovuje.
 *
 * <b>Proč vlastní cesta a ne obnovení celé stránky:</b> tabule visí na
 * telce, kterou nikdo neobsluhuje. Kdyby se obnovovala načtením stránky,
 * výpadek API by jí smazal obsah a zůstalo by „nedaří se načíst" — a to
 * plán výslovně zakazuje (*Tabule do hospody*). Takhle si prohlížeč drží
 * poslední dobrý snímek a jen zestárne.
 *
 * <b>Výpadek nesmí vrátit 200</b>, jinak si ho mikrocache uloží jako
 * platnou odpověď a bude ho deset vteřin rozdávat celé hospodě.
 */
export const dynamic = "force-dynamic";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string; zavod: string }> },
) {
  const { slug, zavod } = await params;

  try {
    // Trať se čte vedle detailu a její výpadek snímek neshodí: tabule bez
    // trati pořád umí ukázat rozjížďky a pořadí, kdežto „nedaří se načíst"
    // by byla prázdná obrazovka až do rána.
    // <b>Bez minutové cache.</b> Obrazovka si o snímek říká po dvaceti
    // vteřinách, jenže `nactiZavod` si odpověď držel minutu — takže alert
    // „v cíli" vyskočil klidně o minutu později, a při smůle až po konci
    // rozjížďky (Filip, 20. 10. 2026). Mikrocache nginxu před webem tutéž
    // odpověď deset vteřin rozdá celé hospodě, takže API to nezatíží.
    const [detail, trat, poradi, zpravyVyvesky, pokyny] = await Promise.all([
      nactiZavod(slug, zavod, true),
      nactiVerejnouTrat(slug, zavod).catch(() => null),
      // <b>Pořadí poháru jede s každým snímkem</b> (konzilium Režie
      // tabule, dávka 1). Dřív se načetlo jednou při otevření stránky
      // a obnovovací cesta ho nevozila — jenže tabule visí na telce celý
      // den bez načtení stránky, takže pásy vezly pořadí z rána ještě
      // večer a po dojetí zastávky ukazovaly stav před ní. Padá stranou
      // jako trať a vývěska: bez pořadí tabule pořád umí regatu.
      nactiPoradi(slug).catch(() => null),
      // Vývěska padá stranou stejně jako trať: tabule bez zpráv pořád
      // ukazuje pořadí, kdežto „nedaří se načíst" by byla prázdná telka.
      nactiZpravy(slug, zavod).catch(() => null),
      // Pokyny komise (R41) padají stranou stejně jako vývěska.
      nactiPokyny(slug, zavod).catch(() => null),
    ]);
    if (!detail) return NextResponse.json({ error: "Regata není." }, { status: 404 });
    const snimek = snimekZavodu(detail, trat, zpravySPokyny(zpravyVyvesky, pokyny));
    // Měřicí trasa se počítá tady, na serveru, a pro jednu trať jen
    // jednou — viz `lib/trasa-mereni.ts`.
    return NextResponse.json({
      ...snimek,
      poradiSerie: poradi?.kategorie ?? null,
      trasa: trasaMereni(snimek.znacky),
      spojnice: spojniceProTabuli(snimek.znacky),
    });
  } catch {
    return NextResponse.json({ error: "API nedostupné." }, { status: 503 });
  }
}
