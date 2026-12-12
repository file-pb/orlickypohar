import { redirect } from "next/navigation";
import { ApiNedostupne, nactiSerie, nactiSerii, type ZavodShrnuti } from "@/lib/api";
import { dnesVPraze } from "@/lib/terminy";
import { Vypadek } from "@/app/vypadek";

export const dynamic = "force-dynamic";

export const metadata = { title: "Ukázka tabule" };

/**
 * Ukázka tabule jednou adresou (Filip, 12. 12. 2026: *„tak jako u apky
 * je ukázka, mohli bychom udělat i u webu možnost ukázky (tabule na
 * telku)"*).
 *
 * <b>Proč vlastní adresa a ne jen nabídka na tabuli.</b> Demo se doteď
 * zapínalo klepáním v kebabu na tabuli — tedy jen tomu, kdo ví, že tam
 * je. Ukázka je to, co se pošle odkazem nebo pustí na telce v hospodě,
 * když se zrovna nejede: musí jet sama od sebe a projít den regaty
 * celý.
 *
 * <b>Jede po skutečné regatě.</b> Vybírá se stejně jako u `/tabule` —
 * co se jede dnes, jinak nejbližší příští, jinak poslední odjetá —,
 * takže ukázka nese pravá jména lodí a pravý kalendář. Podoby dne nad
 * nimi jsou simulované a tabule to po celou dobu píše pruhem přes
 * obrazovku; ukázka se za provoz nevydává.
 */
export default async function Ukazka() {
  try {
    const serie = await nactiSerie();
    const rocnik = serie?.[0];
    if (!rocnik) return <Prazdno />;

    const detail = await nactiSerii(rocnik.slug);
    const zavody = (detail?.zavody ?? []).filter((z) => z.stav !== "Zruseny");
    const vybrany = vyber(zavody, dnesVPraze());
    if (!vybrany) return <Prazdno />;

    redirect(`/serie/${rocnik.slug}/zavody/${vybrany.slug}/tabule?ukazka=1`);
  } catch (e) {
    if (e instanceof ApiNedostupne) return <Vypadek co="Ukázka tabule" />;
    throw e;
  }
}

/**
 * Dnešek má přednost, pak nejbližší příští, pak poslední odjetá —
 * tatáž pravidla jako u `/tabule`, aby ukázka ukazovala tutéž regatu,
 * na kterou vede tabule ostrá.
 */
function vyber(zavody: ZavodShrnuti[], dnes: string): ZavodShrnuti | null {
  const vDnesku = zavody.find(
    (z) => z.datum <= dnes && (z.datumKonce ?? z.datum) >= dnes,
  );
  if (vDnesku) return vDnesku;
  const pristi = zavody
    .filter((z) => z.datum > dnes)
    .sort((a, b) => a.datum.localeCompare(b.datum))[0];
  if (pristi) return pristi;
  return (
    zavody
      .filter((z) => z.datum < dnes)
      .sort((a, b) => b.datum.localeCompare(a.datum))[0] ?? null
  );
}

function Prazdno() {
  return (
    <main className="obsah">
      <h1>Ukázka tabule</h1>
      <p>Zatím není co ukázat — v ročníku není žádná regata.</p>
    </main>
  );
}
