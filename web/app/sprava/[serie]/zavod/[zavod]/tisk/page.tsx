import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Vypadek } from "@/app/vypadek";
import { CELKEM, ZnakTridy } from "@/app/tridy";
import { nactiZastavku } from "@/app/serie/[slug]/zavody/[zavod]/data";
import { naRadky, Tabulka } from "@/app/serie/[slug]/zavody/[zavod]/sekce-vysledky";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pořadí k vyhlášení — správa" };

/**
 * <b>Pořadí k tisku na vyhlášení</b> (konzilium Průvodce dnem, krok 14):
 * všechny třídy pod sebou, bez navigace a bez tabů, jak se čte nahlas
 * v klubovně. Data jsou veřejná a tytéž jako na stránce výsledků, takže
 * se nic nepočítá znovu. Tisk je tiskem prohlížeče; tlačítko není potřeba
 * a bez javascriptu by stejně nešlo.
 */
export default async function PoradiKTisku({ params }: { params: Promise<{ serie: string; zavod: string }> }) {
  const { serie, zavod } = await params;
  const zastavka = await nactiZastavku(serie, zavod);
  if (!zastavka) return <Vypadek co="Pořadí" />;
  const { detail } = zastavka;
  if (detail.druh === "Akce") notFound();

  const radky = naRadky(detail);
  const radkyCelkem = naRadky(detail, detail.poradiCelkem ?? []);
  const tridy = detail.vyhodnoceni === "CelePole" ? [] : [...new Set(radky.map((r) => r.kategorie))];
  const celkem = radkyCelkem.length > 0 && detail.vyhodnoceni !== "PoKategoriich";

  return (
    <div className="tisk-poradi">
      <p className="tisk-skryt">
        <Link href={`/sprava/${serie}/zavod/${zavod}`}>← Zpět na den</Link> · Vytiskni přes nabídku
        prohlížeče (Ctrl+P / ⌘P).
      </p>
      <h1>{detail.nazev}</h1>
      <p className="poznamka">
        {detail.uznani ? "Uznané výsledky." : "Předběžné výsledky — regata ještě není uznaná."}
      </p>
      {radky.length === 0 && <p className="prazdno">Regata zatím nemá výsledky.</p>}
      {tridy.map((t) => (
        <section key={t} className="tisk-trida">
          <h2 className="nadpis-tridy">
            <ZnakTridy nazev={t} />
            {t}
          </h2>
          <Tabulka kategorie={t} radky={radky.filter((r) => r.kategorie === t)} rozjizdky={detail.rozjizdky} />
        </section>
      ))}
      {celkem && (
        <section className="tisk-trida">
          <h2>{CELKEM}</h2>
          <Tabulka kategorie={CELKEM} radky={radkyCelkem} rozjizdky={detail.rozjizdky} />
        </section>
      )}
    </div>
  );
}
