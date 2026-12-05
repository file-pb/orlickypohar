import { NextResponse } from "next/server";
import { naWebu } from "@/lib/oidc";
import { obnovLod } from "@/lib/registrace-lodi";

export const dynamic = "force-dynamic";

/**
 * Přihlášení lodi z minulých let do ročníku (`ObnovaPrihlasky.cs`).
 * Obyčejný POST s 303 jako zbytek registrace.
 */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = await request.formData();
  const lod = String(f.get("lod") ?? "");
  const chyba = await obnovLod(
    slug,
    Number(f.get("lodId") ?? 0),
    String(f.get("kategorie") ?? "").trim() || null,
  );
  const q = new URLSearchParams(chyba ? { chyba } : { hotovo: "1", lod });
  return NextResponse.redirect(naWebu(`/serie/${encodeURIComponent(slug)}/registrace?${q}`), 303);
}
