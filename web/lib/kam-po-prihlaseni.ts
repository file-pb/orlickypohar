/**
 * <b>Kam po přihlášení</b> (Filip, 8. 12. 2026): rozhodčí, pořadatel
 * a správce jdou na úvod správy, kapitán ke své agendě — na Moje lodě.
 *
 * Platí jen tam, kde přihlášení nemá konkrétní cíl: z úvodu webu nebo
 * z odkazu bez `?kam=`. Kdo se přihlásil ze stránky regaty nebo přihlášky,
 * vrací se na ni, ať má jakoukoli roli.
 *
 * Editor patří ke správě taky — jeho jediná práce (blog) je tam. Čtenář
 * nic nespravuje, jde jako kapitán. Kdo má jednu roli ve správě a k tomu
 * loď, jde do správy: lodi se dostane z menu, správa z menu ne.
 */
export const PO_PRIHLASENI = "/po-prihlaseni";

const SPRAVUJICI = new Set(["Rozhodci", "Organizator", "Spravce", "Editor"]);

export function kamPoPrihlaseni(role: readonly string[]): "/sprava" | "/moje-lode" {
  return role.some((r) => SPRAVUJICI.has(r)) ? "/sprava" : "/moje-lode";
}

/** `?kam=` z odkazu → cesta, kam se po přihlášení vrátit. Úvod a nic vedou podle role. */
export function navratPoPrihlaseni(kam: string | null): string {
  if (!kam || !kam.startsWith("/") || kam.startsWith("//") || kam === "/") return PO_PRIHLASENI;
  return kam;
}
