"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { odesliPrihlasku, pozvatDoPosadky } from "@/lib/prihlaska-kapitana";
import { vstupZFormulare, type Pole } from "@/lib/prihlaska-formular";
import { QR_CLENA, ROZEPSANA, ulozQr, ulozRozepsanou } from "./rozepsana";

/**
 * Odeslání jednotné přihlášky (PL1). Serverová akce, „POST, pak
 * přesměruj": obnovení stránky nesmí přihlásit loď podruhé.
 */

const kam = (serie: string, zavod: string, zprava: Record<string, string>) =>
  `/serie/${encodeURIComponent(serie)}/zavody/${encodeURIComponent(zavod)}/prihlaska?${new URLSearchParams(zprava)}`;

/** Pole formuláře jako prostý objekt; `jedou` jako seznam. */
function pole(formular: FormData): Pole {
  const p: Pole = {};
  for (const [klic, hodnota] of formular.entries()) {
    if (typeof hodnota !== "string" || klic.startsWith("$")) continue;
    const dosud = p[klic];
    p[klic] = dosud === undefined ? hodnota : [dosud, hodnota].flat();
  }
  return p;
}

/** Kam se vrátit k témuž formuláři: druh a loď v adrese. */
const adresaFormulare = (p: Pole) => {
  const z: Record<string, string> = { druh: String(p.druh ?? "vlastni") };
  if (p.lodId) z.lod = String(p.lodId);
  return z;
};

export async function odeslatPrihlaskuAkce(formular: FormData) {
  const p = pole(formular);
  const serie = String(p.serie ?? "");
  const zavod = String(p.zavod ?? "");
  const vstup = vstupZFormulare(p);
  const { chyba, shoda, lod: prijata } = await odesliPrihlasku(serie, zavod, vstup, p.uprava === "1");

  // Po odmítnutí i u mezikroku se vrací vyplněný formulář (revize webu,
  // 3-ux nález 6): jeden překlep nesmí znamenat vyplňovat znovu.
  if (chyba || shoda) {
    await ulozRozepsanou({ serie, zavod, pole: { ...p, odpoved: undefined }, shoda: shoda ?? null });
    redirect(`${kam(serie, zavod, { ...adresaFormulare(p), ...(chyba ? { chyba } : { mezikrok: "1" }) })}#formular`);
  }

  const jar = await cookies();
  jar.delete(ROZEPSANA);
  jar.delete(QR_CLENA);
  const lod = prijata ?? vstup.novaLod?.nazev ?? String(p.nazevLodi ?? "");
  redirect(kam(serie, zavod, { stav: p.uprava === "1" ? "upraveno" : "prijato", lod }));
}

/**
 * <b>Přidat člena: ukaž mu QR</b> (PL1-4, PL1-10). Tlačítko je uvnitř
 * formuláře přihlášky, takže sem přijde i rozepsaný zbytek: uloží se, ať
 * se po QR nemusí nic psát znovu.
 */
export async function pozvatClenaAkce(formular: FormData) {
  const p = pole(formular);
  const serie = String(p.serie ?? "");
  const zavod = String(p.zavod ?? "");
  const lodId = Number(p.lodId ?? 0);
  await ulozRozepsanou({ serie, zavod, pole: p, shoda: null });
  const { pozvanka, chyba } = await pozvatDoPosadky(lodId, { serie, zavod });
  if (pozvanka) await ulozQr({ serie, zavod, lodId, pozvanka });
  redirect(`${kam(serie, zavod, { ...adresaFormulare(p), ...(chyba ? { chybaQr: chyba } : { qr: "1" }) })}#posadka`);
}

/**
 * <b>Telefony na loď z kalendáře</b> (NA8-4) u lodi půjčené na regatu: kdo ji
 * přihlásil, k ní vazbu nemá, takže QR nevystaví v Mých lodích. Vystaví ho
 * tady, jen na tu regatu, a ukáže ve formuláři přihlášky.
 */
export async function telefonyNaRegatuAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const lodId = Number(formular.get("lod") ?? 0);
  const { pozvanka, chyba } = await pozvatDoPosadky(lodId, { serie, zavod });
  if (pozvanka) await ulozQr({ serie, zavod, lodId, pozvanka });
  // Bez `druh`: formulář si ho vezme z podané přihlášky lodi.
  redirect(`${kam(serie, zavod, { lod: String(lodId), ...(chyba ? { chybaQr: chyba } : { qr: "1" }) })}#posadka`);
}
