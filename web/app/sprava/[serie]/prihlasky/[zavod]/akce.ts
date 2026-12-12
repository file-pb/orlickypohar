"use server";

import { redirect } from "next/navigation";
import {
  NOVA,
  kapitanUStolu,
  prepniLod,
  prihlas,
  qrNaRegatu,
  smazPrihlasku,
  vyradZPosadky,
  zapisStartovne,
  type StavUcasti,
} from "@/lib/prihlasky";
import { naWebu } from "@/lib/oidc";
import { zalozUcetUStolu } from "@/lib/prihlaseni-heslem";
import { nastavPomoc } from "@/lib/pomocnici";
import { napoveda } from "@/lib/verejna-prihlaska";
import { podobneLode } from "@/lib/podobne-lode";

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

/**
 * <b>Po úkonu zpátky na tutéž loď</b> (prezence, Z6): `?lod=ID#lod-ID`
 * drží otevřenou osu kroků, další krok je na řadě. `preskoc` nese doklady,
 * které pořadatel odložil „Později“, ať se po dalším úkonu nevrátí na řadu.
 */
const kLodi = (
  formular: FormData,
  prihlaskaId: number | string,
  zprava: Record<string, string | undefined>,
) => {
  const id = String(prihlaskaId);
  return (
    kam(text(formular, "serie"), text(formular, "zavod"), {
      ...zprava,
      lod: id,
      preskoc: text(formular, "preskoc") || undefined,
    }) + `#lod-${id}`
  );
};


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
  // <b>Přihlášení na místě</b> (Filip, 12. 12. 2026): loď stojí u stolu,
  // zapíše se rovnou jako na místě a otevře se její osa kroků.
  const naMiste = text(formular, "naMiste") === "ano";
  const vysledek = await prihlas(serie, zavod, { prihlaskaId }, potvrzeno, souhlas, naMiste);

  if ("chyba" in vysledek)
    redirect(
      kam(
        serie,
        zavod,
        vysledek.potvrdit
          ? // <b>Souhlas se nese do otázky s sebou</b> (nález R9,
            // 28. 10. 2026). Bez toho by zaškrtnutý souhlas padl pod
            // stůl pokaždé, když se server zeptá na pozdní přihlášku —
            // a pořadatel by o něm nevěděl, protože druhé klepnutí je
            // „Přihlásit i tak", ne nový formulář.
            {
              chyba: vysledek.chyba,
              potvrdit: String(prihlaskaId),
              souhlas: souhlas ? "ano" : undefined,
              naMiste: naMiste ? "ano" : undefined,
            }
          : { chyba: vysledek.chyba },
      ),
    );

  redirect(
    kLodi(formular, vysledek.lod.prihlaskaId, {
      stav: vysledek.nova ? (naMiste ? "naMiste" : "prihlasena") : "jiz",
      lodNazev: vysledek.lod.lod,
    }),
  );
}

/**
 * <b>Souhlas kapitána u zapsané lodi</b> (prezence, Z9). Server ho umí
 * tímtéž voláním jako přihlášení: zapsaná loď zůstane, souhlas se jen
 * přidá (`PrihlaskySprava`, „Souhlas se jen přidává“).
 */
export async function souhlasAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const prihlaskaId = Number(text(formular, "prihlaskaId"));
  const vysledek = await prihlas(serie, zavod, { prihlaskaId }, false, text(formular, "souhlas") === "ano");

  redirect(
    kLodi(
      formular,
      prihlaskaId,
      "chyba" in vysledek ? { chyba: vysledek.chyba } : { stav: "souhlas", lodNazev: vysledek.lod.lod },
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
  const naMiste = text(formular, "naMiste") === "ano";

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
          naMiste: naMiste ? "ano" : undefined,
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

  const vysledek = await prihlas(serie, zavod, { novaLod }, potvrzeno, souhlas, naMiste);

  if ("chyba" in vysledek)
    redirect(
      kam(serie, zavod, {
        chyba: vysledek.chyba,
        potvrdit: vysledek.potvrdit ? NOVA : undefined,
        // Souhlas se nese do otázky stejně jako zbytek zadání — viz výš.
        souhlas: souhlas ? "ano" : undefined,
        naMiste: naMiste ? "ano" : undefined,
        nova: "1",
        nazev: novaLod.nazev,
        kategorie: novaLod.kategorie,
        jmeno: novaLod.majitelJmeno,
        prijmeni: novaLod.majitelPrijmeni,
        cisloPlachty: novaLod.cisloPlachty ?? undefined,
        typ: novaLod.typ ?? undefined,
      }),
    );

  redirect(
    kLodi(formular, vysledek.lod.prihlaskaId, {
      stav: vysledek.nova ? (naMiste ? "naMiste" : "prihlasena") : "jiz",
      lodNazev: vysledek.lod.lod,
    }),
  );
}

export async function stavLodiAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const prihlaskaId = Number(text(formular, "prihlaskaId"));
  const stav = text(formular, "stav") as StavUcasti;
  const lod = text(formular, "lod");
  const duvod = text(formular, "duvod") || undefined;

  const chyba = await prepniLod(serie, zavod, prihlaskaId, stav, duvod);

  redirect(kLodi(formular, prihlaskaId, chyba ? { chyba } : { stav: "prepnuto", lodNazev: lod, nastav: stav }));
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

  redirect(kam(serie, zavod, { stav: "zapsano", pocet: String(proslo) }));
}

export async function startovneAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const lod = text(formular, "lod");

  const prihlaskaId = Number(text(formular, "prihlaskaId"));
  const chyba = await zapisStartovne(
    serie,
    zavod,
    prihlaskaId,
    // „Hotově“ a „Převodem“ jsou tlačítka se `zaplaceno=on` (Z8); formulář
    // s políčkem v detailu posílá totéž pole jako dřív.
    formular.get("zaplaceno") === "on",
    text(formular, "poznamka") || undefined,
  );

  redirect(kLodi(formular, prihlaskaId, chyba ? { chyba } : { stav: "startovne", lodNazev: lod }));
}

export async function smazAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const lod = text(formular, "lod");

  const prihlaskaId = Number(text(formular, "prihlaskaId"));
  const chyba = await smazPrihlasku(serie, zavod, prihlaskaId);

  // Smazaná loď není kam vrátit; chyba ano.
  redirect(chyba ? kLodi(formular, prihlaskaId, { chyba }) : kam(serie, zavod, { stav: "smazano", lodNazev: lod }));
}

/**
 * QR na regatu od stolu prezence (krok 3b). Tajemství pozvánky jde zpět
 * v adrese, stejně jako kód u „Trvalý kapitán": QR se kreslí na
 * serveru a nikam se neukládá; pozvánka platí jen pro jeden telefon.
 */
export async function qrNaRegatuAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const qrRegata = text(formular, "prihlaskaId");
  // Dočasný kapitán (krok Kapitán, Z10): klíč kormidelníka i u soukromé
  // lodi, jen na tuhle regatu. Bez volby je to QR pro posádku (krok Telefony).
  const docasny = text(formular, "docasnyKapitan") === "ano";
  const vysledek = await qrNaRegatu(serie, zavod, Number(text(formular, "lodId")), text(formular, "jmeno"), docasny);
  // Kotva na loď: panel s QR je u lodi, ne nahoře na stránce.
  if ("chyba" in vysledek) redirect(kLodi(formular, qrRegata, { qrRegata, chyba: vysledek.chyba }));
  redirect(
    kLodi(formular, qrRegata, {
      qrRegata,
      pozvanka: vysledek.kod,
      kratky: vysledek.kratkyKod,
      doKdy: vysledek.platiDo,
      regataDo: vysledek.regataDo ?? undefined,
      komu: vysledek.jmeno ?? undefined,
      docasny: vysledek.kormidelnik ? "ano" : undefined,
    }),
  );
}

/**
 * Pořadatel nebo rozhodčí vyřadí člověka z posádky lodi na regatu — jedna
 * ze dvou voleb u konfliktu rolí (Filip, 9. 12. 2026). Druhá, loď nejede,
 * je obyčejné odhlášení.
 */
export async function vyradZPosadkyAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const lod = text(formular, "lod");
  const clen = text(formular, "clen");

  const chyba = await vyradZPosadky(serie, zavod, Number(text(formular, "clenId")));

  redirect(kLodi(formular, text(formular, "prihlaskaId"), chyba ? { chyba } : { stav: "vyrazen", lodNazev: lod, clen }));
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

/**
 * <b>Kapitán do appky u stolu</b> jedním klepnutím: účet u poskytovatele,
 * kapitánství lodi a QR napojení appky (Filip, 9. 12. 2026).
 *
 * Kód se vrací v adrese stejně jako na Můj účet: platí pět minut, stránka
 * ho ukáže jako QR a po zavření je pryč. `appka` drží otevřený panel lodi,
 * i když se něco nepovede.
 */
export async function doAppkyAkce(formular: FormData) {
  const serie = text(formular, "serie");
  const zavod = text(formular, "zavod");
  const prihlaskaId = Number(text(formular, "prihlaskaId"));
  const appka = String(prihlaskaId);
  const email = text(formular, "email");
  const cele = text(formular, "jmeno");

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    redirect(kLodi(formular, appka, { appka, chyba: "Napiš kapitánův e-mail." }));

  // Poskytovatel chce jméno i příjmení zvlášť; z přihlášky je máme v jednom.
  const [jmeno, ...zbytek] = (cele || email.split("@")[0]).split(/\s+/);
  const prijmeni = zbytek.join(" ") || jmeno;

  const ucet = await zalozUcetUStolu({
    jmeno,
    prijmeni,
    email,
    overeniUrl: naWebu("/registrace/overeni").toString() + "?uzivatel={{.UserID}}&kod={{.Code}}",
  });
  if ("existuje" in ucet)
    redirect(
      kLodi(formular, appka, {
        appka,
        chyba:
          "Na tenhle e-mail už účet je. Ať se kapitán přihlásí na webu a QR si ukáže v Můj účet; kapitánem ho udělá správce ročníku.",
      }),
    );
  if ("chyba" in ucet) redirect(kLodi(formular, appka, { appka, chyba: ucet.chyba }));

  const vysledek = await kapitanUStolu(serie, zavod, prihlaskaId, {
    subjekt: ucet.subjekt,
    email,
    jmeno: cele || undefined,
  });
  if ("chyba" in vysledek) redirect(kLodi(formular, appka, { appka, chyba: vysledek.chyba }));

  redirect(kLodi(formular, appka, { appka, kod: vysledek.kod, doKdy: vysledek.platiDo }));
}
