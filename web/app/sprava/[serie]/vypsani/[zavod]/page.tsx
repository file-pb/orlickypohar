import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Drobecky, drobeckySpravy, drobekRegaty } from "@/app/drobecky";
import { NadpisUkonu, PruhUkonuRegaty } from "@/app/sprava/pruh-ukonu";
import { PataRegaty } from "@/app/sprava/stav-regaty";
import { mistniZOkamziku } from "@/lib/cas-praha";
import { jeKrokVpred, prechod, zastavka } from "@/lib/kalendar";
import { stavRegatyAkce } from "@/app/sprava/stav-regaty-akce";
import { nactiRozjizdky } from "@/lib/vysledky";
import { nactiTrate } from "@/lib/trat";
import { rozjizdkyPredem } from "@/lib/rozjizdky-predem";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { protestyAkce, vypsaniAkce } from "./akce";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Vypsání závodu — správa" };

type Parametry = {
  params: Promise<{ serie: string; zavod: string }>;
  searchParams: Promise<{ chyba?: string; stav?: string; regata?: string }>;
};

/**
 * <b>Vypsání závodu</b> — jediné místo, kde se vyplňuje dokument podle
 * Dodatku J1 (nálezy R1, R8 a R21 oponentury rozhodčího).
 *
 * <b>Proč to vzniklo až 22. 11. 2026.</b> Dokument se generuje z dat od
 * 28. 10., jenže ta data neměl kudy nikdo vyplnit: API je v příjmu mělo,
 * formulář kalendáře je neposílal a vypsání o nich mlčelo. Čtyři body
 * z jedenácti tím zůstávaly prázdné a místo konání bylo v kódu napevno
 * „neuvedené". Chyběla obrazovka, ne pravidla.
 *
 * <b>V Milošově seznamu sekcí je vypsání první</b> (střípek 6, 27. 10.
 * 2026: *„vypsani zavodu - plachetni smernice - zavodni trat - prihlasky -
 * startovni listina"*) a byla to jediná z nich, kterou aplikace neměla.
 *
 * <b>Prázdné pole maže.</b> Jinde ve správě znamená prázdno „neměnit";
 * tady se posílají všechny kolonky najednou, protože bez mazání by se
 * překlep nedal vzít zpět. Totéž pravidlo drží API.
 *
 * <b>Nenapovídá se tím, že se předvyplní.</b> Nápověda z ročníku stojí
 * v `placeholder` a pod polem jako věta — předvyplněná hodnota by se
 * uložila i tomu, kdo si jí nevšiml, a dokument by pak tvrdil něco, co
 * nikdo nenapsal.
 *
 * Celé serverové a bez javascriptu jako zbytek administrace.
 */
export default async function VypsaniZastavky({ params, searchParams }: Parametry) {
  const { serie, zavod } = await params;
  const zpravy = await searchParams;

  const z = await zastavka(serie, zavod);
  if (!z) notFound();

  const napoveda = (co: string | null | undefined) => (co ? `Minule: ${co}` : undefined);

  // Kolik podaných protestů by vypnutí schovalo — jen u zapnutých a jen
  // tomu, kdo přepínač smí. Nenačtené = neznámo, a pak se ptá vždycky.
  const zapnute = z.protestyZapnute !== false;
  const [prehled, trate] = await Promise.all([
    nactiRozjizdky(serie, zavod).catch(() => ({ data: undefined })),
    nactiTrate(serie, zavod).catch(() => null),
  ]);
  const rozjizdky = prehled.data?.rozjizdky;
  const predem = rozjizdkyPredem(rozjizdky, trate, z.stav);
  const podanych =
    z.smiProtesty && zapnute
      ? rozjizdky?.reduce(
          (n, r) => n + (r.podani ?? []).filter((p) => !p.stazenoV).length,
          0,
        )
      : 0;

  return (
    <>
      <Drobecky
        cesta={drobeckySpravy(serie, [
          drobekRegaty(serie, zavod, z.nazev),
          { text: "Vypsání závodu" },
        ])}
      />
      <PruhUkonuRegaty serie={serie} zavod={zavod} aktivni="vypsani" />
      <NadpisUkonu serie={serie} zavod={zavod} ukon="vypsani" regata={z.nazev} />

      {zpravy.chyba && (
        <p className="chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}
      {zpravy.stav === "protestyZapnute" && (
        <p className="hlaska" role="status">
          Protesty jsou zapnuté. Posádky je podávají z telefonu, lhůta drží zamčení rozjížděk i uznání.
        </p>
      )}
      {zpravy.stav === "protestyVypnute" && (
        <p className="hlaska" role="status">
          Protesty jsou vypnuté. Agenda protestů je všude schovaná, lhůta nic nedrží.
        </p>
      )}
      {zpravy.stav === "ulozeno" && (
        <p className="hlaska" role="status">
          Uloženo. <Link href={`/serie/${serie}/zavody/${zavod}/vypsani`}>Jak dokument vypadá</Link>
        </p>
      )}

      <p className="poznamka">
        Z těchto údajů se skládá <b>vypsání závodu</b>; co zůstane prázdné, dokument přizná.
        Termín, název a počty do poháru se mění na řádku regaty v tabu{" "}
        <Link href={`/sprava/${serie}/regaty#${zavod}`}>Regaty</Link>.
      </p>

      <form action={vypsaniAkce} className="formular dvojice">
        <input type="hidden" name="serie" value={serie} />
        <input type="hidden" name="zavod" value={zavod} />

        <label className="siroke">
          Místo konání
          <input
            type="text"
            name="mistoKonani"
            maxLength={200}
            defaultValue={z.mistoKonani ?? ""}
            placeholder={napoveda(z.napovedaMista) ?? "Marina Orlík – Vltava – Orlická přehrada"}
          />
          <span className="poznamka">
            Kde se jede, ne sídlo pořadatele. Stojí v záhlaví dokumentu.
          </span>
        </label>

        <label className="siroke">
          Dráha
          <textarea
            name="draha"
            rows={3}
            maxLength={1000}
            defaultValue={z.draha ?? ""}
            placeholder={
              napoveda(z.napovedaDrahy) ??
              "Start a cíl u koupacího mola, točnou bóji levobokem a zpět do cíle."
            }
          />
          <span className="poznamka">
            Jak se obvykle jezdí — J1.3(4). Přesné bóje se staví až na vodě,
            tenhle text je popis, ne předpis trati.
          </span>
        </label>

        {/* <b>Počet a první rozjížďka předem</b> (VR6, 14. 12. 2026). Počet
            je údaj do dokumentu, bodování ho nečte. Uložením vznikne jen
            první rozjížďka, aby k ní šla naplánovat trať; stavba sama
            zůstává na své obrazovce, tady je na ni jen odkaz. */}
        <label className="siroke">
          Kolik rozjížděk se pojede
          <input
            type="number"
            name="pocetRozjizdek"
            min={1}
            max={30}
            inputMode="numeric"
            defaultValue={z.pocetRozjizdek ?? ""}
          />
          <span className="poznamka">
            Stojí ve vypsání. Na vodě rozhodčí rozjížďky dál přidává a ubírá.
          </span>
        </label>
        {predem && (
          <div className="siroke rozjizdky-predem" id="rozjizdky-predem">
            <b>Rozjížďky předem</b>
            {predem.radky.map((r) => (
              <p key={r.cislo} className="rozjizdka-predem">
                <span>
                  <b>{r.cislo}. rozjížďka</b> <span className="poznamka">{r.popis}</span>
                </span>
                <Link
                  className="tlacitko druhotne"
                  href={`/sprava/${serie}/boje/${zavod}${r.trat ? `?trat=${r.trat}` : ""}`}
                >
                  {r.trat ? "Otevřít trať" : "Naplánovat trať"}
                  <span className="skryte"> {r.cislo}. rozjížďky</span>
                </Link>
              </p>
            ))}
            {predem.veta && <p className="poznamka">{predem.veta}</p>}
          </div>
        )}

        <label>
          Po kolikáté se poslední den nestartuje
          <input
            type="time"
            name="posledniStartV"
            defaultValue={z.posledniStartV?.slice(0, 5) ?? ""}
          />
          <span className="poznamka">
            {z.napovedaPoslednihoStartu
              ? `Jinde v ročníku nejčastěji ${z.napovedaPoslednihoStartu.slice(0, 5)}.`
              : "Ve vzoru vypsání 16:00."}
          </span>
        </label>

        <label>
          Uzávěrka přihlášek
          <input type="date" name="uzaverkaPrihlasek" defaultValue={z.uzaverkaPrihlasek ?? ""} />
        </label>

        <label className="siroke">
          Startovné
          <input
            type="text"
            name="startovne"
            maxLength={200}
            defaultValue={z.startovne ?? ""}
            placeholder="450 Kč za loď, platí se u zápisu"
          />
        </label>

        <label>
          Čas prvního vyzývacího znamení
          <input
            type="datetime-local"
            name="prvniVyzyvaciZnameni"
            defaultValue={mistniZOkamziku(z.prvniVyzyvaciZnameni)}
          />
          <span className="poznamka">Čas Orlíku, ne čas tvého počítače.</span>
        </label>

        <label>
          Délka startovní procedury (minuty)
          <input
            type="number"
            name="delkaProceduryMin"
            min={1}
            max={60}
            defaultValue={z.delkaProceduryMin}
          />
          <span className="poznamka">
            ZPJ 26 počítá s pěti minutami; hvězdička u něj pouští jinou
            délku, a právě proto patří do vypsání.
          </span>
        </label>

        <button type="submit">Uložit vypsání</button>
      </form>

      {/* <b>Protesty zapnout a vypnout</b> (Filip, 12. 12. 2026: *„v nastavení
          regaty dej pro pořadatele, rozhodčího i správce možnost zapnout
          a vypnout protesty"*). Bydlí tady, protože Vypsání je jediná
          obrazovka nastavení regaty, kam smějí všichni tři; Regaty patří
          rozhodčímu, Lodě na vodě poloze. Vlastní formulář, ne kolonka:
          vypsání posílá všechno naráz a prázdné maže. Vratné oběma směry;
          druhé klepnutí jen u vypnutí, které schová už podané protesty. */}
      {z.smiProtesty && (
        <section className="vypsat-zavod" id="protesty">
          <h2>Protesty</h2>
          <p className="poznamka">
            {zapnute ? (
              <>
                <b>Zapnuté.</b> Posádky podávají protest z telefonu v protestní lhůtě, lhůta drží
                zamčení rozjížděk i uznání a v Dni regaty je krok Protestní lhůta.
              </>
            ) : (
              <>
                <b>Vypnuté.</b> Protest z telefonu nejde podat, lhůta nic nedrží a agenda protestů je
                schovaná. Co už bylo podané nebo rozhodnuté, zůstává a po zapnutí se vrátí.
              </>
            )}
          </p>
          {zapnute && podanych !== 0 ? (
            <DruheKlepnuti
              shrnuti="Vypnout protesty…"
              nebezpecne={false}
              veta={
                <>
                  {podanych === undefined
                    ? "Podané protesty se nepodařilo načíst. "
                    : `${podanych} ${podanych === 1 ? "podaný protest" : podanych <= 4 ? "podané protesty" : "podaných protestů"} zmizí z očí komise i posádek. `}
                  Nic se nesmaže; po zapnutí se vrátí. Lhůta přestane držet zamčení rozjížděk i uznání.
                </>
              }
              tlacitko={`Vypnout protesty u regaty ${z.nazev}`}
              akce={protestyAkce}
            >
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="zavod" value={zavod} />
              <input type="hidden" name="zapnute" value="ne" />
            </DruheKlepnuti>
          ) : (
            <form action={protestyAkce}>
              <input type="hidden" name="serie" value={serie} />
              <input type="hidden" name="zavod" value={zavod} />
              <input type="hidden" name="zapnute" value={zapnute ? "ne" : "ano"} />
              <button type="submit" className="obrys">
                {zapnute ? `Vypnout protesty u regaty ${z.nazev}` : `Zapnout protesty u regaty ${z.nazev}`}
              </button>
            </form>
          )}
        </section>
      )}

      {/* <b>Vypsat závod bydlí tady</b> (konzilium nad navigací ročníku,
          10. 12. 2026, H3 7 : 0; postaveno 11. 12. 2026). Do té doby stál
          na kartě v Kalendáři i v patě okna regaty — dvě místa pro týž krok.
          Tady je to tečka za vyplněním: kdo vypisuje, má dokument před
          sebou. <b>Model se nemění</b>: stav `Vypsany` se s obsahem dokumentu
          nesvazuje, tlačítko jde stisknout i s prázdnými kolonkami (H3,
          nesouhlas 5 zapsaný v závěru). Nabídku určuje API (`mozneStavy`),
          takže ho vidí jen pořadatel té regaty, rozhodčí a správce. */}
      {z.mozneStavy.includes("Vypsany") && jeKrokVpred(z.stav, "Vypsany") ? (
        <section className="vypsat-zavod" id="vypsat">
          <h2>Vypsat závod</h2>
          <form action={stavRegatyAkce}>
            <input type="hidden" name="serie" value={serie} />
            <input type="hidden" name="zavod" value={zavod} />
            <input type="hidden" name="nazev" value={z.nazev} />
            <input type="hidden" name="stav" value="Vypsany" />
            <input type="hidden" name="zpet" value="vypsani" />
            <p className="poznamka">
              {prechod("Vypsany").popis} Lodě se pak mohou přihlásit a dají se
              zapisovat výsledky. Vrátit krok jde v patě okna, v oddílu Stav regaty.
            </p>
            <button type="submit" className="obrys">
              Vypsat závod {z.nazev}
            </button>
          </form>
        </section>
      ) : (
        z.stav === "Planovany" && (
          <p className="poznamka" id="vypsat">
            Vypsat závod půjde, až rozhodčí potvrdí termín v tabu{" "}
            <Link href={`/sprava/${serie}/regaty#${zavod}`}>Regaty</Link>.
          </p>
        )
      )}

      <PataRegaty serie={serie} zavod={zavod} usek="vypsani" hlaseni={zpravy.regata} />
    </>
  );
}
