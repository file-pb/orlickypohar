"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { odeber, udel, type Role } from "@/lib/sprava";
import { PAMET_ROLI, type PametRoli } from "./pamet";

/**
 * Zápisy z obrazovky správy. Serverové akce, ne javascript v prohlížeči:
 * formulář odešle prohlížeč sám a token přitom nikam neputuje.
 *
 * Výsledek se předává v adrese a stránka po odeslání přesměruje. Je to
 * vzor „POST, pak přesměruj" — bez něj by obnovení stránky poslalo tentýž
 * formulář znovu a role by se udělovala podruhé.
 *
 * <b>Předává se, co se stalo, ne hotová věta.</b> Stránka zná jména
 * regat i rolí, akce jen jejich slugy — a „na regatě radavska-regata"
 * je věta pro stroj.
 */

const kam = (serie: string, zprava: Record<string, string | undefined>, kotva: string) => {
  const dotaz = new URLSearchParams();
  for (const [klic, hodnota] of Object.entries(zprava)) if (hodnota) dotaz.set(klic, hodnota);
  return `/sprava/${encodeURIComponent(serie)}/opravneni?${dotaz}#${kotva}`;
};

/** Karta místa, ke které se po zápisu vrací (NA15). */
const misto = (zavod?: string) => `misto-${zavod ?? "rocnik"}`;

async function zapamatuj(pamet: PametRoli | null) {
  const jar = await cookies();
  if (!pamet) {
    jar.delete(PAMET_ROLI);
    return;
  }
  jar.set(PAMET_ROLI, JSON.stringify(pamet), { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600 });
}

export async function udelAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const email = String(formular.get("email") ?? "").trim().slice(0, 320);
  const role = String(formular.get("role") ?? "") as Role;
  // Prázdná volba znamená celý ročník. `undefined`, ne prázdný řetězec —
  // ten by API přeložilo na regatu se jménem "" a nenašlo ji.
  const zavod = String(formular.get("zavod") ?? "") || undefined;
  // Účet, ze kterého se přišlo („Dát roli"); formulář se po chybě vrátí k němu.
  const komu = String(formular.get("komu") ?? "") || undefined;

  const zpetSChybou = async (chyba: string, ucet?: string) => {
    await zapamatuj({ serie, druh: "rozepsane", email, role, zavod, chyba: chyba.slice(0, 300) });
    redirect(kam(serie, { chyba: "udeleni", ucet, ...(komu ? { komu } : { pridat: zavod ?? "rocnik" }) }, "pridat"));
  };

  if (!email) return zpetSChybou("Vyplň e-mail.");

  const vysledek = await udel(serie, { email, role, zavod });
  if (vysledek.chyba !== undefined) return zpetSChybou(vysledek.chyba, vysledek.ucetNeni ? "neni" : undefined);

  await zapamatuj(null);
  redirect(kam(serie, { stav: "udeleno", id: String(vysledek.id), zavod }, misto(zavod)));
}

export async function odeberAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const id = Number(formular.get("id"));
  const text = (klic: string) => String(formular.get(klic) ?? "") || undefined;
  const zavod = text("zavod");

  const chyba = await odeber(serie, id);
  if (chyba) redirect(kam(serie, { chyba, zavod }, misto(zavod)));

  // Pro „Vrátit roli" (konzilium nad revizí webu, bod 7; Filip 5. 12. 2026):
  // omyl se vrací jedním klepnutím, ne novým vyplněním formuláře.
  await zapamatuj({ serie, druh: "odebrano", kdo: text("kdo"), email: text("email"), role: text("role") as Role | undefined, zavod });
  redirect(kam(serie, { stav: "odebrano", zavod }, misto(zavod)));
}
