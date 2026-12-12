"use client";

import Link from "next/link";
import { useRef } from "react";
import { Znak } from "@/app/logo";
import { NazevZavodu } from "@/app/tabule-nazev";
import { ZnakTridy } from "@/app/tridy";
import { Infopanel } from "./infopanel";
import { useKolikRadku } from "./kolik-radku";
import type { Snimek } from "@/lib/tabule";
import { LODE, pocet } from "@/lib/tabule-slova";
import { body } from "@/app/body";
import { platnyKonecDne, vetaKonceDne } from "@/lib/konec-dne";
import { PruhUznani } from "@/app/pruh-uznani";

/**
 * Co tabule ukazuje mezi rozjížďkami a po dojetí regaty.
 *
 * <b>Po dojezdu je nejhorší chvíle, ne nejlepší</b> (Filip, 26. 10.
 * 2026): *„když všichni dojedou, tak chtějí vidět, jak dopadli, ale
 * v tu chvíli organizace maká naplno a upravují se dojezdy, schvalují
 * a uzavírají a počítají se výsledky."* Tabule proto říká **obojí
 * naráz** — kdo vyhrál a jak moc je to jisté. Nehotové pořadí
 * s poctivou cedulkou je lepší než prázdná obrazovka i než hotově
 * vypadající čísla, která se za deset minut změní.
 */
export function Vysledky({
  snimek,
  ted,
  konec,
}: {
  snimek: Snimek;
  ted: number;
  /** Po dojetí regaty, nebo mezi rozjížďkami. Liší se tím, co se čeká. */
  konec: boolean;
}) {
  /*
    <b>Sloupec `P` z desky `Zavod-bez-poloh` tady nebude.</b> Vyzkoušeno
    12. 12. 2026: čtyři sloupce tříd mají na řádek 390 px a pořadí
    v poháru za jménem lodi ukrojilo tolik, že se „FAR STAR III" zkrátilo
    na „FAR STA…" a body spadly na druhý řádek. Deska ho kreslí u tří
    sloupců s dojezdy jedné rozjížďky, ne u čtyř s pořadím poháru.
    Kde je loď v poháru, říká panel na mapě (sloupec `P`).
  */
  /**
   * <b>Sloupce se ořezávaly uprostřed řádku.</b> Server posílá až deset
   * lodí na panel a kolik se jich vejde, rozhoduje výška scény — a ta
   * se 12. 12. 2026 zmenšila o spodní pás rozjížděk. Teď se počet měří;
   * zbytek pole dořekne věta „a další N lodí" pod sloupcem.
   */
  const sloupce = useRef<HTMLDivElement>(null);
  const radku = useKolikRadku(sloupce, ".tabule-vysledky-trida ol", {
    min: 3,
    max: 10,
    vychozi: 5,
  });
  const odjete = snimek.rozjizdky.filter((r) => r.stav === "Dokoncena");
  // <b>Jedeme do přístavu</b> (28. 11. 2026). Jakmile se něco dojelo,
  // tabule ukazuje pořadí místo věty dne — a bez téhle řádky by o konci
  // dne mlčela přesně ve chvíli, kdy pole jede do přístavu.
  const konecDne = platnyKonecDne(snimek.konecDne, ted);
  /** Číslo rozjížďky, která zrovna běží — viz věta ve vršku. */
  const beziciR = snimek.rozjizdky.find((r) => r.stav === "Probiha") ?? null;
  const bezici = beziciR?.cislo ?? null;
  /** Kolik uběhlo od startu běžící rozjížďky (deska `Zavod-bez-poloh`). */
  const odStartu = (() => {
    if (!beziciR?.startV) return null;
    const od = Date.parse(beziciR.startV);
    if (!Number.isFinite(od)) return null;
    const s = Math.floor((ted - od) / 1000);
    if (s < 0) return null;
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  })();

  // <b>Stav regaty místo „Průběžné/Konečné pořadí" a „N z M potvrzeno"</b>
  // (konzilium nad uznáním, 4. 12. 2026, ZAVER bod 7). Veřejně platí dva
  // stavy, předběžné a uznané, a nese je pruh — týž jako na webu.
  // Jak dlouho regata na uznání čeká, se veřejně neukazuje (7-psycholog).
  /**
   * Je v pořadí vůbec co ukázat? <b>Počet panelů nestačí</b>: `panely`
   * v `lib/tabule.ts` vrací i při prázdném pořadí jeden náhradní panel,
   * aby karuselu nezmizel celý sloupec — takže `tabule.length === 0`
   * nenastane nikdy a tahle obrazovka pak kreslila nadpis „Pořadí" nad
   * prázdnem (změřeno 26. 10. 2026: panel 198 px vysoký, nula řádků,
   * žádná věta). Rozhoduje tedy, jestli má aspoň jeden panel lodě.
   */
  const prazdno = snimek.tabule.every((t) => t.lode.length === 0);

  /**
   * <b>Pečeti u prvních tří</b> (konzilium Režie tabule, S7): totožné ve
   * všech třídách, aby „tři vítězové" řekly odznaky dřív než nadpis.
   * Sloupec „Celkem" vedle tříd je dostane jen tehdy, když je sám —
   * jinak by si z pečetí divák udělal žebříček napříč závody. Slovo
   * stojí vedle pečeti, ne na ní: `vítěz` až po uznání, do té doby `vede`.
   */
  const jenCelkem = snimek.tabule.every((t) => t.kategorie === "Celkem");
  const slovoVedouciho =
    konec && snimek.uznani?.uznano ? "vítěz" : "vede";

  return (
    <section className="tabule-vysledky">
      {/* <b>Stejný vršek jako na startovní listině</b>: vývěska vlevo,
          vpravo blok se značkou a nadpisem (Filip, 26. 10. 2026). Tabule
          se mezi podobami dne přepíná sama a divák u ní nesedí od rána —
          když se vršek pokaždé přeskládá, musí ji každou chvíli číst
          znovu. */}
      <div className="tabule-vysledky-vrch">
        <Infopanel zpravy={snimek.zpravy} ted={ted} />

        <header>
          {/* Značka je i tady cesta zpátky na web — rohový pruh s odkazem
              je v téhle podobě skrytý. */}
          <Link href="/" className="tabule-vysledky-znak" aria-label="Zpět na Orlický pohár">
            <Znak />
          </Link>
          <div className="tabule-vysledky-popis">
        {/* <b>V nadpisu stojí jméno regaty</b> (Filip, 26. 10. 2026:
            *„to má mít název regaty"*). Tabule visí celý den a divák, co
            přijde v půlce, musí poznat, čí pořadí čte — „Průběžné pořadí"
            samo o sobě neříká, jestli je to Izolepa, nebo jarní vítr.
            Stejně to má startovní listina, takže se vršek mezi podobami
            dne nepřeskládá. */}
        <h1>
          <NazevZavodu text={snimek.nazev} zarovnani="vlevo" />
        </h1>
        {snimek.vysledkySkryte ? (
          <p className="tabule-vysledky-stav">pořadí se počítá, rozhodčí ho zatím nezveřejnil</p>
        ) : (
          <>
            <PruhUznani
              uznani={snimek.uznani}
              poznamka={snimek.poznamkaUznani}
              protesty={snimek.protestyZapnute !== false}
            />
            <p className="tabule-vysledky-stav">
              odjeto {odjete.length}{" "}
              {odjete.length === 1 ? "rozjížďka" : odjete.length < 5 ? "rozjížďky" : "rozjížděk"}
            </p>
          </>
        )}
        {/* <b>Běžící rozjížďka to o sobě řekne tady.</b> Tabule bez téhle
            věty tvrdila nadpisem „Průběžné pořadí" něco o dnešku, co
            neplatilo: čísla jsou z rozjížďky, která dojela, zatímco se
            jede další (konzilium Režie tabule, S1). Věta stojí mezi
            ostatními stavy, aby se vršek nepřeskládal. */}
        {bezici !== null && (
          <p className="tabule-vysledky-stav tabule-vysledky-bezi" data-prechod="">
            <strong>Jede se {bezici}. rozjížďka</strong> — čísla jsou z předchozí
            {/* Deska `Zavod-bez-poloh`: kolik je od startu. Bez polohy
                lodí je to jediné, co o běžící rozjížďce víme jistě,
                a divák z toho pozná, jestli se čeká dojezd, nebo se
                teprve odstartovalo. */}
            {odStartu !== null && <span className="tabule-vysledky-odstartu">od startu {odStartu}</span>}
          </p>
        )}
        {konecDne && (
          <p className="tabule-vysledky-stav">
            <strong>{vetaKonceDne(konecDne)}</strong>
          </p>
        )}
          </div>
        </header>
      </div>

      {snimek.vysledkySkryte || prazdno ? (
        <p className="prazdno">
          {snimek.vysledkySkryte
            ? "Až to rozhodčí pustí ven, objeví se to tady."
            : odjete.length > 0
              ? "Odjeto je, čísla tu budou, jakmile rozjížďka dojede."
              : "Zatím se nejelo."}
        </p>
      ) : (
        <div className="tabule-vysledky-tridy" ref={sloupce}>
          {snimek.tabule.map((t) => (
            <div key={t.kategorie} className="tabule-vysledky-trida">
              <h2>
                <ZnakTridy nazev={t.kategorie} />
                {t.kategorie === "Celkem" ? "Celkem" : t.kategorie}
                {/* Na řádku stojí „1." a „8" a laikovi si odporují: ve
                    fotbale i hokeji vyhrává vyšší číslo (S7, bod 4). */}
                <span className="hlavicka-body">body — nejmíň vyhrává</span>
              </h2>
              <ol>
                {t.lode.slice(0, radku).map((l, i) => {
                  const pecet = (jenCelkem || t.kategorie !== "Celkem") && l.misto <= 3;
                  return (
                    <li key={l.lod}>
                      {pecet ? (
                        <b className="pecet" aria-label={`${l.misto}.`}>
                          {l.misto}
                        </b>
                      ) : (
                        <b>{l.misto}.</b>
                      )}
                      <span className="lod">{l.lod}</span>
                      {pecet && i === 0 && l.misto === 1 && (
                        <span className="pecet-slovo">{slovoVedouciho}</span>
                      )}
                      <span className="body">{body(l.body)} b</span>
                    </li>
                  );
                })}
                {/* Zbytek pole patří pod poslední loď, ne na konec
                    sloupce — jako `<p>` za seznamem ho `1fr` odsunulo
                    dolů a text visel sám uprostřed prázdna. */}
                {t.dalsich + Math.max(0, t.lode.length - radku) > 0 && (
                  <li className="dalsi">
                    a další {pocet(t.dalsich + Math.max(0, t.lode.length - radku), LODE)}
                  </li>
                )}
              </ol>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
