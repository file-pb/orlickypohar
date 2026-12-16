"use server";

import { redirect } from "next/navigation";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";
import { odeberPripojeni, odesliOpravu, rozhodniNarok, vystavKod } from "@/lib/pripojeni";
import { zapamatujVystaveny } from "@/lib/kod-v-cookie";
import { odeberKlic, pozviKlicem, prepniSledovani, procNejde } from "@/lib/klice";

/** Vystaví kód a nechá ho v cookie, ne v adrese (`lib/kod-v-cookie.ts`); stránka ho ukáže i jako QR. */
export async function vystavKodAkce(formular: FormData) {
  const lod = Number(formular.get("lod") ?? 0);
  // Kolik lidí bez účtu si z kódu účet založí (ZAVER bod 4); výchozí jeden.
  const uctu = Math.min(Math.max(Number(formular.get("uctu") ?? 1) || 0, 0), 10);
  const { stav, data } = await vystavKod(lod, uctu);

  if (stav === "neprihlasen" || stav === "odmitnut") redirect(prihlaseniZpet(`/moje-lode?lod=${lod}`));
  if (stav !== "ok" || !data)
    redirect(`/moje-lode?lod=${lod}&chyba=${encodeURIComponent("Kód se nepovedlo vystavit.")}#lod-${lod}`);

  await zapamatujVystaveny("moje", { kod: data.kod, lod, doKdy: data.platiDo });
  redirect(`/moje-lode?lod=${lod}#lod-${lod}`);
}

/** Odebere člověka z lodi. Posledního kapitána API odebrat nenechá. */
export async function odeberAkce(formular: FormData) {
  const lod = Number(formular.get("lod") ?? 0);
  const vazba = Number(formular.get("vazba") ?? 0);

  const chyba = await odeberPripojeni(lod, vazba);
  redirect(
    chyba
      ? `/moje-lode?lod=${lod}&chyba=${encodeURIComponent(chyba)}#lod-${lod}`
      : `/moje-lode?lod=${lod}&stav=odebrano#lod-${lod}`,
  );
}

/**
 * Kapitán rozhodne o žádosti. Přijetí dělá z žadatele posádku — kapitána
 * uděluje správce ročníku, žádná z cest párování.
 */
export async function rozhodniNarokAkce(formular: FormData) {
  const lod = Number(formular.get("lod") ?? 0);
  const narok = Number(formular.get("narok") ?? 0);
  const prijmout = formular.get("prijmout") === "ano";

  const chyba = await rozhodniNarok(lod, narok, prijmout);
  redirect(
    chyba
      ? `/moje-lode?lod=${lod}&chyba=${encodeURIComponent(chyba)}#lod-${lod}`
      : `/moje-lode?lod=${lod}&stav=${prijmout ? "prijato" : "zamitnuto"}#lod-${lod}`,
  );
}

/**
 * Vystaví pozvánku k mobilnímu klíči a nechá ji v cookie, ne v adrese
 * (`lib/kod-v-cookie.ts`): adresa končí v logu proxy. Dřív jela jako
 * `?klic=` (konzilium posadky-ergonomie, ZAVER krok 0, 9. 12. 2026).
 *
 * <b>Kód se vrací jen jednou</b> a server si ho neukládá, drží jen otisk.
 * Cookie ho proto drží, dokud platí, nejdéle hodinu, a obnovení stránky
 * QR ukáže znovu. Vydat smí kdokoli z lodi, ne jen kapitán
 * (Filip, 23. 10. 2026).
 */
export async function pozviKlicemAkce(formular: FormData) {
  const lod = Number(formular.get("lod") ?? 0);
  const jmeno = String(formular.get("jmeno") ?? "").trim() || null;
  const { stav, data } = await pozviKlicem(lod, jmeno);

  if (stav === "neprihlasen" || stav === "odmitnut") redirect(prihlaseniZpet(`/moje-lode?lod=${lod}`));
  if (stav !== "ok" || !data)
    redirect(`/moje-lode?lod=${lod}&chyba=${encodeURIComponent(procNejde(stav))}#lod-${lod}`);

  await zapamatujVystaveny("klic", { kod: data.kod, lod, doKdy: data.platiDo });
  redirect(`/moje-lode?lod=${lod}#lod-${lod}`);
}

/** Zapne nebo vypne vysílání polohy u jednoho telefonu. Vratné. */
export async function prepniSledovaniAkce(formular: FormData) {
  const lod = Number(formular.get("lod") ?? 0);
  const klic = Number(formular.get("klic") ?? 0);
  const sleduje = formular.get("sleduje") === "ano";
  const { stav } = await prepniSledovani(lod, klic, sleduje);

  if (stav === "neprihlasen" || stav === "odmitnut") redirect(prihlaseniZpet(`/moje-lode?lod=${lod}`));
  redirect(
    stav === "ok"
      ? `/moje-lode?lod=${lod}&stav=${sleduje ? "sledujeme" : "nesledujeme"}#lod-${lod}`
      : `/moje-lode?lod=${lod}&chyba=${encodeURIComponent(procNejde(stav))}#lod-${lod}`,
  );
}

/** Odebere klíč natrvalo — telefon se bude muset spárovat znovu. */
export async function odeberKlicAkce(formular: FormData) {
  const lod = Number(formular.get("lod") ?? 0);
  const klic = Number(formular.get("klic") ?? 0);
  const { stav } = await odeberKlic(lod, klic);

  if (stav === "neprihlasen" || stav === "odmitnut") redirect(prihlaseniZpet(`/moje-lode?lod=${lod}`));
  redirect(
    stav === "ok"
      ? `/moje-lode?lod=${lod}&stav=klic-odebran#lod-${lod}`
      : `/moje-lode?lod=${lod}&chyba=${encodeURIComponent(procNejde(stav))}#lod-${lod}`,
  );
}

/**
 * Opravená přihláška jde znovu rozhodčímu (konzilium vstup kapitána, ZAVER
 * bod 3). Po chybě zpátky na formulář — vyplněná pole se vrátí z API, jen
 * to, co kapitán právě psal, by se ztratilo; formulář je krátký.
 */
export async function opravPrihlaskuAkce(formular: FormData) {
  const lod = Number(formular.get("lod") ?? 0);
  const pole = (n: string) => {
    const v = formular.get(n);
    return v === null ? null : String(v);
  };
  const chyba = await odesliOpravu(lod, {
    lod: pole("nazev"),
    cisloPlachty: pole("cisloPlachty"),
    typ: pole("typ"),
    kategorie: pole("kategorie"),
    telefon: pole("telefon"),
    vzkaz: pole("vzkaz"),
  });
  redirect(
    chyba
      ? `/moje-lode/oprava?lod=${lod}&chyba=${encodeURIComponent(chyba)}`
      : `/moje-lode?lod=${lod}&stav=opraveno#lod-${lod}`,
  );
}
