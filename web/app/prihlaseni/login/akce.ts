"use server";

import { redirect } from "next/navigation";
import { platnaZadost, prihlasHeslem } from "@/lib/prihlaseni-heslem";

/**
 * Odeslaný formulář přihlášení. Při chybě se vrací na tutéž stránku se
 * jménem vyplněným, heslo se nevrací nikam.
 */
export async function prihlasAkce(formular: FormData) {
  const zadost = String(formular.get("authRequest") ?? "");
  const jmeno = String(formular.get("jmeno") ?? "").trim();
  const heslo = String(formular.get("heslo") ?? "");

  if (!platnaZadost(zadost)) redirect("/prihlaseni");

  const zpet = (chyba: string) =>
    redirect(`/prihlaseni/login?${new URLSearchParams({ authRequest: zadost, jmeno, chyba })}`);

  if (!jmeno || !heslo) zpet("Vyplň jméno i heslo.");

  const v = await prihlasHeslem(zadost, jmeno, heslo);
  if ("kam" in v) redirect(v.kam);
  if ("jinde" in v) redirect(v.jinde);
  zpet(v.chyba);
}
