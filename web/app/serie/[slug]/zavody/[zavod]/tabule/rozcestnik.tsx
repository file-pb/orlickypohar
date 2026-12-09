import Link from "next/link";
import type { ZpravaRegaty } from "@/lib/api";

/**
 * Tabule na malé obrazovce (revize webu, bod 12, hlasování 3 : 1): místo
 * televizního rozvržení zmenšeného na 3–4 px písma seznam „Vydáno k regatě"
 * a cesta k výsledkům a startovní listině. Viditelnost řídí CSS (`.tabule-mala`).
 */
export function Rozcestnik({
  nazev,
  serie,
  zavod,
  zpravy,
}: {
  nazev: string;
  serie: string;
  zavod: string;
  zpravy: ZpravaRegaty[];
}) {
  const ted = Date.now();
  const platne = zpravy.filter(
    (z) => !z.stazenoV && (!z.platiDo || Date.parse(z.platiDo) > ted),
  );
  // Výstraha nahoru, jinak od nejnovější — jako na tabuli.
  platne.sort(
    (a, b) =>
      Number(b.druh === "Vystraha") - Number(a.druh === "Vystraha") ||
      Date.parse(b.vydanoV) - Date.parse(a.vydanoV),
  );
  const zaklad = `/serie/${serie}/zavody/${zavod}`;

  return (
    <div className="tabule-mala">
      <h1>{nazev}</h1>
      <p className="podtitulek">Tabule je pro televizi. Na telefonu:</p>
      <ul className="seznam">
        <li>
          <Link href={`${zaklad}/vysledky`}>Výsledky</Link>
        </li>
        <li>
          <Link href={`${zaklad}/lode`}>Startovní listina</Link>
        </li>
      </ul>
      <h2>Vydáno k regatě</h2>
      {platne.length === 0 ? (
        <p className="prazdno">Nic.</p>
      ) : (
        <ul className="seznam">
          {platne.map((z) => (
            <li key={z.id} className={z.druh === "Vystraha" ? "zprava-vystraha-mala" : undefined}>
              {z.druh === "Vystraha" && <b>Výstraha: </b>}
              {z.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
