import { redirect } from "next/navigation";
import Link from "next/link";
import { nactiSerie, ApiNedostupne } from "@/lib/api";
import { Drobecky } from "@/app/drobecky";
import { Vypadek } from "@/app/vypadek";

export const dynamic = "force-dynamic";
export const metadata = { title: "Přihláška do poháru" };

/**
 * <b>`/prihlaska`</b> — krátká adresa pro výzvu (plakát, FB, e-mail).
 * Vede do přihlášky nejnovějšího zveřejněného roku; když žádný zveřejněný
 * není, řekne větou, kdy se přihlášky otevřou, místo 404 (konzilium vstup
 * kapitána, ZAVER bod 2).
 */
export default async function KratkaPrihlaska({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  let rocniky;
  try {
    rocniky = await nactiSerie();
  } catch (e) {
    if (e instanceof ApiNedostupne) return <Vypadek co="Přihláška do poháru" />;
    throw e;
  }
  const nejnovejsi = [...(rocniky ?? [])].sort((a, b) => b.rok - a.rok)[0];
  if (nejnovejsi) {
    const { zavod } = await searchParams;
    redirect(`/serie/${nejnovejsi.slug}/prihlaska${zavod ? `?zavod=${encodeURIComponent(zavod)}` : ""}`);
  }
  return (
    <>
      <Drobecky cesta={[{ text: "Domů", kam: "/" }, { text: "Přihláška do poháru" }]} />
      <h1>Přihláška do poháru</h1>
      <p className="prazdno">
        Přihlášky se otevřou, až bude nový rok poháru vypsaný. Výzva pak bude na{" "}
        <Link href="/">úvodní stránce</Link>.
      </p>
    </>
  );
}
