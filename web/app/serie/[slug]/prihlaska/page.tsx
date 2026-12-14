import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

type Parametry = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
};

/**
 * <b>Samostatná přihláška do poháru zmizela</b> (PL1, 15. 12. 2026). Loď se
 * do poháru přihlásí touž přihláškou, kterou jede na regatu, a rozhodčí
 * obojí schválí jedním úkonem. Adresa zůstává kvůli starým odkazům
 * (plakáty, maily, `/prihlaska`): s `?zavod=` vede rovnou do formuláře
 * regaty, jinak do kalendáře ročníku, kde si kapitán regatu vybere.
 */
export default async function PrihlaskaRocniku({ params, searchParams }: Parametry) {
  const { slug } = await params;
  const { zavod } = await searchParams;
  redirect(
    zavod
      ? `/serie/${slug}/zavody/${encodeURIComponent(zavod)}/prihlaska`
      : `/serie/${slug}#kalendar`,
  );
}
