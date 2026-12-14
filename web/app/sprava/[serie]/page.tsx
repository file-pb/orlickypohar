import { redirect } from "next/navigation";
import Link from "@/app/sprava/odkaz";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { nactiJa } from "@/lib/ja";
import { polozkyRocniku, prava, roleVRocniku } from "@/lib/co-smim";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Správa ročníku" };

/**
 * Adresa ročníku: <b>přistává se v Regatách</b> (DR9-1 a DR9-7, Filip
 * 14. 12. 2026).
 *
 * Do 14. 12. tu bydlel tab *Co teď* se seznamem úkolů. Taby samy nic
 * neříkaly a úkoly se počítaly bez kontroly práv. Teď si pozornost řekne
 * tab sám: badge s počtem úkonů (`PruhRocniku`), v řádku regaty „na tahu jsi
 * ty: …" a v Dni regaty štítek u kroku. Výpočet je jeden, `lib/na-tahu.ts`.
 *
 * <b>Přistání je pro všechny stejné</b> (DR9-7): tab Regaty, ne tab
 * s nejvyšším badgem — přistání, které se mění den ode dne, člověka mate.
 * Kdo Regaty nemá (čistý editor), přistane na prvním tabu, který má.
 *
 * Adresa zůstává kvůli záložkám a odkazům z mailů; přesměrování je nerozbije.
 */
export default async function RocnikPresmeruj({
  params,
}: {
  params: Promise<{ serie: string }>;
}) {
  const { serie } = await params;
  const { ja } = await nactiJa();
  const udelena = prava(ja);

  const hlava = (
    <>
      <Drobecky cesta={drobeckySpravy(serie)} />
      <h1>Správa ročníku</h1>
    </>
  );

  if (!ja)
    return (
      <>
        {hlava}
        <p className="prazdno">
          Na správu se musíš <Link href={prihlaseniZpet(`/sprava/${serie}`)}>přihlásit</Link>.
        </p>
      </>
    );

  const taby = polozkyRocniku(udelena, serie);
  if (roleVRocniku(udelena, serie).length === 0 || taby.length === 0)
    return (
      <>
        {hlava}
        <p className="prazdno">
          V tomhle ročníku nemáš žádnou roli — dává ji správce ročníku. <Link href="/napoveda#role">Kdo co smí</Link>.
        </p>
      </>
    );

  const regaty = taby.find((t) => t.kam.endsWith("/regaty"));
  redirect((regaty ?? taby[0]).kam);
}
