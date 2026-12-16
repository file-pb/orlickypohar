import Link from "@/app/sprava/odkaz";
import { redirect } from "next/navigation";
import { Drobecky } from "@/app/drobecky";
import { nactiSerie } from "@/lib/api";
import { nactiJa } from "@/lib/ja";
import { prava } from "@/lib/co-smim";
import { minuleRocnikySpravy, nezverejneneRocniky, pristaniSpravy } from "@/lib/pristani-spravy";
import { nactiZobrazeny } from "@/lib/zobrazeny-rocnik";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Správa" };

/**
 * Vstup do správy: jedna adresa, kterou si jde zapamatovat a poslat dál.
 * <b>Vede rovnou do ročníku, který se ukazuje</b> (NA11), pořadatele jediné
 * regaty do jejího okna (`lib/pristani-spravy.ts`). Stát tu zůstane jen ten,
 * kdo v něm nic nemá, a dostane větu, kam jinam.
 */
export default async function Sprava() {
  const { ja } = await nactiJa();
  const udelena = prava(ja);

  const hlava = (
    <>
      <Drobecky cesta={[{ text: "Domů", kam: "/" }, { text: "Správa" }]} />
      <h1>Správa</h1>
    </>
  );

  if (!ja)
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na správu se musíš <Link href={prihlaseniZpet("/sprava")}>přihlásit</Link>.
        </p>
      </>
    );

  const verejne = (await nactiSerie().catch(() => null)) ?? [];
  const kam = pristaniSpravy(udelena, verejne, (await nactiZobrazeny())?.rocnik.slug);
  if (kam) redirect(kam);

  // Víc rozepsaných ročníků a žádná role v aktuálním: vybrat se musí tady.
  const rozepsane = nezverejneneRocniky(udelena, verejne);

  return (
    <>
      {hlava}
      <p className="prazdno">
        {minuleRocnikySpravy(udelena, verejne).length > 0 ? (
          <>
            V letošním ročníku žádnou roli nemáš. Minulé ročníky otevřeš v <Link href="/historie">Archivu</Link>.
          </>
        ) : rozepsane.length > 0 ? (
          <>
            V letošním ročníku žádnou roli nemáš. Máš ji v ročníku{" "}
            {rozepsane.map((slug, i) => (
              <span key={slug}>
                {i > 0 && ", "}
                <Link href={`/sprava/${encodeURIComponent(slug)}`}>{slug}</Link>
              </span>
            ))}
            .
          </>
        ) : (
          "Žádnou roli ve správě nemáš."
        )}{" "}
        {/* Stav přihlášek stojí v kalendáři pod regatou (NA8-3); bez
            seznamu ročníků vede odkaz na Moje lodě, ty fungují pro každého. */}
        Přihlášky svých lodí najdeš{" "}
        {verejne[0] ? (
          <Link href={`/serie/${verejne[0].slug}#kalendar`}>v kalendáři</Link>
        ) : (
          <Link href="/moje-lode">u svých lodí</Link>
        )}
        .
      </p>
    </>
  );
}
