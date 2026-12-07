"use server";

import { redirect } from "next/navigation";
import {
  NOVA,
  prepniLod,
  prihlas,
  smazPrihlasku,
  zapisStartovne,
  type StavUcasti,
} from "@/lib/prihlasky";
import { nastavPomoc } from "@/lib/pomocnici";
import { napoveda } from "@/lib/verejna-prihlaska";
import { podobneLode } from "@/lib/podobne-lode";
import { vystavKodPoradatel } from "@/lib/pripojeni";
import { zapamatujVystaveny } from "@/lib/kod-v-cookie";

/**
 * Zápisy z obrazovky přihlášek. Serverové akce, ne javascript v prohlížeči
 * — stejně jako zbytek administrace.
 *
 * <b>Rozepsaná nová loď se při chybě vrací v adrese</b>, stejně jako zápis
 * výsledků: opisovat šest polí kvůli překlepu v kategorii nikoho nebaví.
 */

const kam = (serie: string, zavod: string, zprava: Record<string, string | undefined>) => {
  const dotaz = new URLSearchParams();
  for (const [klic, hodnota] of Object.entries(zprava)) if (hodnota) dotaz.set(klic, hodnota);
  const konec = dotaz.size ? `?${dotaz}` : "";

  return `/sprava/${encodeURIComponent(serie)}/prihlasky/${encodeURIComponent(zavod)}${konec}`;
};

const text = (formular: FormData, pole: string) => String(formular.get(pole) ?? "").trim();


export async function prihlasAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const prihlaskaId = Number(text(formular, "prihlaskaId"));

  if (!prihlaskaId) redirect(kam(serie, zavod, { chyba: "Vyber loď, kterou chceš přihlásit." }));

  // Potvrzení pozdní přihlášky u vyhlášené regaty: server se ptá 409
  // a obrazovka nabídne tlačítko, které se zeptá podruhé s `potvrzeno`.
  const potvrzeno = text(formular, "potvrzeno") === "ano";
  // Souhlas s pravidly, který kapitán dal pořadateli mimo web (nález R9).
  const souhlas = text(formular, "souhlas") === "ano";
  const vysledek = await prihlas(serie, zavod, { prihlaskaId }, potvrzeno, souhlas);

  redirect(
    kam(
      serie,
      zavod,
      "chyba" in vysledek
        ? vysledek.potvrdit
          ? // <b>Souhlas se nese do otázky s sebou</b> (nález R9,
            // 28. 10. 2026). Bez toho by zaškrtnutý souhlas padl pod
            // stůl pokaždé, když se server zeptá na pozdní přihlášku —
            // a pořadatel by o něm nevěděl, protože druhé klepnutí je
            // „Přihlásit i tak", ne nový formulář.
            { chyba: vysledek.chyba, potvrdit: String(prihlaskaId), souhlas: souhlas ? "ano" : undefined }
          : { chyba: vysledek.chyba }
        : { stav: vysledek.nova ? "prihlasena" : "jiz", lod: vysledek.lod.lod },
    ),
  );
}

export async function novaLodAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");

  const novaLod = {
    nazev: text(formular, "nazev"),
    kategorie: text(formular, "kategorie"),
    majitelJmeno: text(formular, "jmeno"),
    majitelPrijmeni: text(formular, "prijmeni"),
    cisloPlachty: text(formular, "cisloPlachty") || null,
    typ: text(formular, "typ") || null,
  };

  // Totéž potvrzení jako u lodi z ročníku. <b>Nová loď je ten případ, kvůli
  // kterému otázka vznikla</b> — domluví se telefonem na startu a v ročníku
  // ještě není. Bez tohohle ji do vyhlášené regaty nešlo přidat vůbec:
  // otázka přišla, odpovědět na ni nebylo kde (16. 10. 2026).
  const potvrzeno = text(formular, "potvrzeno") === "ano";
  const souhlas = text(formular, "souhlas") === "ano";

  // <b>Nemyslíš tuhle?</b> (zadání `VSTUP-LODI.md`, 2. 12. 2026). Server
  // páruje loď jen podle přesného jména, takže „Far Star 3" by vedle
  // „FAR STAR III" založil druhou. Ptáme se jednou; kdo odpoví „jiná loď",
  // pošle `jinaLod` a podruhé se neptá. Výpadek našeptávače zakládání
  // nezastaví — vrátí prázdný seznam.
  if (text(formular, "jinaLod") !== "ano") {
    const podobne = podobneLode(novaLod.nazev, novaLod.cisloPlachty, await napoveda(serie, { vse: true }));
    if (podobne.length > 0)
      redirect(
        kam(serie, zavod, {
          podobna: podobne.map((l) => l.lod).join("\n"),
          souhlas: souhlas ? "ano" : undefined,
          nova: "1",
          nazev: novaLod.nazev,
          kategorie: novaLod.kategorie,
          jmeno: novaLod.majitelJmeno,
          prijmeni: novaLod.majitelPrijmeni,
          cisloPlachty: novaLod.cisloPlachty ?? undefined,
          typ: novaLod.typ ?? undefined,
        }),
      );
  }

  const vysledek = await prihlas(serie, zavod, { novaLod }, potvrzeno, souhlas);

  if ("chyba" in vysledek)
    redirect(
      kam(serie, zavod, {
        chyba: vysledek.chyba,
        potvrdit: vysledek.potvrdit ? NOVA : undefined,
        // Souhlas se nese do otázky stejně jako zbytek zadání — viz výš.
        souhlas: souhlas ? "ano" : undefined,
        nova: "1",
        nazev: novaLod.nazev,
        kategorie: novaLod.kategorie,
        jmeno: novaLod.majitelJmeno,
        prijmeni: novaLod.majitelPrijmeni,
        cisloPlachty: novaLod.cisloPlachty ?? undefined,
        typ: novaLod.typ ?? undefined,
      }),
    );

  redirect(kam(serie, zavod, { stav: vysledek.nova ? "prihlasena" : "jiz", lod: vysledek.lod.lod }));
}

export async function stavLodiAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const prihlaskaId = Number(text(formular, "prihlaskaId"));
  const stav = text(formular, "stav") as StavUcasti;
  const lod = text(formular, "lod");
  const duvod = text(formular, "duvod") || undefined;

  const chyba = await prepniLod(serie, zavod, prihlaskaId, stav, duvod);

  redirect(kam(serie, zavod, chyba ? { chyba } : { stav: "prepnuto", lod, nastav: stav }));
}

/**
 * <b>Zapsat všechny prověřené jedním klepnutím</b> (karta přihlášek,
 * 7. 12. 2026). Prověřená je přihláška z účtu kapitána, kterého správce
 * ročníku už schválil — loď i lidi za ní pořadatel zná, kontrolovat není
 * co. API dávku nemá, takže se zapisují po jedné; první chyba zastaví
 * zbytek a řekne, kolik jich prošlo. Dvakrát odeslaný formulář nic
 * nezduplikuje: zapsaná loď se zapíše znovu do téhož stavu.
 */
export async function zapsatProvereneAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const ids = formular.getAll("prihlaskaId").map((v) => Number(v)).filter(Boolean);

  let proslo = 0;
  for (const id of ids) {
    const chyba = await prepniLod(serie, zavod, id, "Prihlasena");
    if (chyba)
      redirect(kam(serie, zavod, { chyba: proslo ? `Zapsáno ${proslo} z ${ids.length}. ${chyba}` : chyba }));
    proslo++;
  }

  redirect(kam(serie, zavod, { stav: "zapsano", lod: String(proslo) }));
}

export async function startovneAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const lod = text(formular, "lod");

  const chyba = await zapisStartovne(
    serie,
    zavod,
    Number(text(formular, "prihlaskaId")),
    formular.get("zaplaceno") === "on",
    text(formular, "poznamka") || undefined,
  );

  redirect(kam(serie, zavod, chyba ? { chyba } : { stav: "startovne", lod }));
}

export async function smazAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const lod = text(formular, "lod");

  const chyba = await smazPrihlasku(serie, zavod, Number(text(formular, "prihlaskaId")));

  redirect(kam(serie, zavod, chyba ? { chyba } : { stav: "smazano", lod }));
}

/**
 * Vystaví připojovací kód k lodi rovnou od stolu registrace.
 *
 * Kód se vrací v adrese, ne v session: stránka ho pak ukáže velkým písmem
 * i jako QR, dokud pořadatel neklikne jinam. Je to jednorázový údaj, který
 * stejně za čtvrt hodiny propadne.
 */
export async function vystavKodAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const lod = Number(formular.get("lod") ?? 0);

  const { stav, data } = await vystavKodPoradatel(serie, lod);
  if (stav !== "ok" || !data)
    redirect(kam(serie, zavod, {
      chyba: stav === "nesmi"
        ? "Kód smí vystavit pořadatel regaty nebo rozhodčí ročníku."
        : "Kód se nepovedlo vystavit.",
    }));

  // Kód do cookie, ne do adresy — adresa končí v logu proxy (`lib/kod-v-cookie.ts`).
  await zapamatujVystaveny("sprava", { kod: data.kod, lod, doKdy: data.platiDo });
  redirect(kam(serie, zavod, { kodLod: String(lod) }));
}

/**
 * Rozhodčí zaškrtne, nebo odškrtne pomocníka u startu a cíle (nález K8).
 *
 * <b>Jméno se nese v adrese</b>, stejně jako u lodi: hláška „Pepa Pořadatel
 * teď pomáhá u startu a cíle" dává u zápisu smysl, „hotovo" ne — u stolu
 * stojí tři lidi a rozhodčí musí vidět, kterého zaškrtl.
 */
export async function pomocAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const kdo = text(formular, "uzivatelId");
  const jmeno = text(formular, "jmeno");
  const pomaha = text(formular, "pomaha") === "ano";

  const chyba = await nastavPomoc(serie, zavod, kdo, pomaha);

  redirect(
    kam(
      serie,
      zavod,
      chyba ? { chyba } : { pomoc: pomaha ? "zaskrtnut" : "odskrtnut", kdoPomaha: jmeno },
    ),
  );
}
