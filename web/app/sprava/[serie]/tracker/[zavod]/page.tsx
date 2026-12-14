import Link from "@/app/sprava/odkaz";
import { notFound } from "next/navigation";
import { Vypadek } from "@/app/vypadek";
import { Drobecky, drobeckySpravy, drobekRegaty } from "@/app/drobecky";
import { nazevZastavky } from "@/lib/kalendar";
import { nactiJa } from "@/lib/ja";
import { prava, smi } from "@/lib/co-smim";
import { NadpisUkonu, PruhUkonuRegaty } from "@/app/sprava/pruh-ukonu";
import { PataRegaty } from "@/app/sprava/stav-regaty";
import { datumClanku } from "@/app/datum";
import { nactiPokyny, vetaPokynuKomise, type PokynKomise, type ZpravaRegaty } from "@/lib/api";
import {
  nactiNastaveni,
  nactiOkna,
  nactiZpravySpravy,
  NAZVY_VIDENI,
  type CoVidiPosadky,
  type Nastaveni,
  type Okno,
} from "@/lib/tracker";
import { dataTrackeru, PanelTrackeru } from "./panel";
import {
  nastaveniAkce,
  stahniZpravuAkce,
  vydejZpravuAkce,
} from "./akce";
import { prihlaseniZpet } from "@/lib/prihlaseni-zpet";
import { SpriteIkon } from "@/app/sprava/ikony";
import { nactiPrihlasky } from "@/lib/prihlasky";
import { oknoRegaty } from "@/lib/okno-regaty";
import { vetaMimoOkno } from "@/lib/okno-lnv";
import type { LodPrihlasky } from "./prehled";

type Parametry = {
  params: Promise<{ serie: string; zavod: string }>;
  searchParams: Promise<{ chyba?: string; stav?: string; regata?: string; zbylo?: string; trasy?: string }>;
};

// Odpověď závisí na tom, kdo se ptá, a mění se po vteřinách.
export const dynamic = "force-dynamic";

export const metadata = { title: "Lodě na vodě — správa" };

/**
 * Tracker regaty pro pořadatele a rozhodčího — <b>celý závodní den na jedné
 * obrazovce</b>.
 *
 * <b>Tam, kde se podle polohy jedná, mapa je nutná</b> (Filip, 24. 10.
 * 2026). Text *„1,2 km jihozápadně"* odpoví na *„startujeme?"*, ale
 * neodpoví na *„je ještě na vodě, nebo už u břehu?"* — a to je otázka za
 * šera a ve zhoršeném počasí.
 *
 * <b>Tři věci kolem mapy, ne tři obrazovky</b> (25. 10. 2026): okno
 * závodního dne, co je z trackingu vidět, a telefony na palubě. Je to jeden
 * den a tři otázky téhož člověka — *jede se?*, *kdo to uvidí?*, *hlásí se
 * všichni?* — a chodit kvůli nim po obrazovkách by znamenalo odejít od mapy.
 * Do 25. 10. ty tři věci na webu nebyly vůbec: API je umělo, ale pořadatel
 * neměl odkud udělat rozpravu, takže se tracking nerozjel a ven nešlo nic
 * (oponentura, nález N6).
 *
 * <b>Táž mapa visí i pod výsledky</b> (`panel.tsx`), protože kdo zapisuje
 * cíl, je právě ten, koho zajímá, kdo je ještě na vodě.
 *
 * <b>Kdo na to nemá, dostane větu, ne prázdnou mapu</b> (Filip, 24. 10.
 * 2026). Ptá se na tutéž podmínku jako API (`PolohyEndpoints`): pořadatel
 * téhle regaty, nebo rozhodčí ročníku. Stav z `nactiTrat` by stačit nemohl —
 * trať smí číst i ten, kdo na polohy nemá.
 */
export default async function TrackerRegaty({ params, searchParams }: Parametry) {
  const { serie, zavod } = await params;
  const zpravy = await searchParams;

  const [nazev, { ja }] = await Promise.all([nazevZastavky(serie, zavod), nactiJa()]);

  const udelena = prava(ja);
  const smiVidet =
    smi(udelena, { role: "Organizator", serie, zavod }) ||
    smi(udelena, { role: "Rozhodci", serie });

  const hlava = (
    <>
      <Drobecky cesta={[...drobeckySpravy(serie), drobekRegaty(serie, zavod, nazev)]} />
      {/* Pruh se sám schová nepřihlášenému i tomu, kdo na regatě nemá úkon,
          takže smí stát i v hlavě, kterou vidí obě odmítnutí. */}
      <PruhUkonuRegaty serie={serie} zavod={zavod} aktivni="tracker" />
      <NadpisUkonu serie={serie} zavod={zavod} ukon="tracker" regata={nazev} />
    </>
  );

  if (!ja)
    return (
      <div className="tracker-strana">
        {hlava}
        <p className="prazdno">
          Na živé polohy lodí se musíš <Link href={prihlaseniZpet(`/sprava/${serie}/tracker/${zavod}`)}>přihlásit</Link>.
        </p>
      </div>
    );

  if (!smiVidet)
    return (
      <div className="tracker-strana">
        {hlava}
        <p className="prazdno">
          Lodě na vodě vidí pořadatel téhle regaty nebo rozhodčí ročníku.
        </p>
      </div>
    );

  // <b>Panel žije od prezence do uznání</b> (Filip, 14. 12. 2026, LV-17).
  // Mimo okno věta a cesta do Výsledků, ne prázdná mapa se starými stavy.
  const okno = await oknoRegaty(serie, zavod);
  if (!okno.vidi)
    return (
      <div className="tracker-strana">
        {hlava}
        <p className="prazdno">
          {vetaMimoOkno(okno)}{" "}
          {okno.proc === "uznano" ? (
            <Link href={`/sprava/${serie}/vysledky/${zavod}`}>Výsledky regaty</Link>
          ) : (
            <Link href={`/sprava/${serie}/zavod/${zavod}`}>Den regaty</Link>
          )}
        </p>
      </div>
    );

  // Teprve za kontrolou. Volání, která by u neoprávněného stejně
  // skončila odmítnutím, nemá smysl posílat.
  const [data, okna, nastaveni, vyveska, pokyny, prihlasky] = await Promise.all([
    dataTrackeru(serie, zavod, true),
    nactiOkna(serie, zavod),
    nactiNastaveni(serie, zavod),
    nactiZpravySpravy(serie, zavod),
    // Veřejné čtení: nepublikovaná regata vrátí 404, tedy žádné pokyny.
    nactiPokyny(serie, zavod).catch(() => null),
    // Kvůli odkazům z detailu lodi do Přihlášek: karta regaty se adresuje
    // id přihlášky, ne id lodi (LV-15). Výpadek odkazy jen zjednoduší.
    nactiPrihlasky(serie, zavod).catch(() => ({ data: undefined })),
  ]);
  const lode: Record<number, LodPrihlasky> | null = prihlasky.data
    ? Object.fromEntries(
        prihlasky.data.lode.map((l) => [
          l.lodId,
          {
            prihlaskaId: l.prihlaskaId,
            kapitan: l.kapitan ?? null,
            telefon: l.telefon ?? null,
            posadka: (l.clenove ?? []).map((c) => c.jmeno),
          },
        ]),
      )
    : null;
  if (data.stav === "neni") notFound();
  const smiUzavrit = smi(udelena, { role: "Organizator", serie, zavod });

  return (
    <div className="tracker-strana">
      {hlava}

      {zpravy.chyba && (
        <p className="hlaska chyba" role="alert">
          {zpravy.chyba}
        </p>
      )}
      {zpravy.stav && !zpravy.chyba && (
        <p className="hlaska hotovo" role="status">
          {hotovo(zpravy.stav)}
          {zpravy.stav === "zavreno" && zbyloVeta(zpravy.zbylo, zpravy.trasy)}
        </p>
      )}

      <SpriteIkon />
      {/* <b>Nahoře odpověď o vodě, nástroje pod čarou</b> (konzilium Lodě
          živě, body 1 a 15). Přehled pole, tlačítko tahu i mapa jsou
          v panelu, protože se obnovují se snímkem. */}
      {data.stav === "vypadek" ? (
        <Vypadek />
      ) : (
        <PanelTrackeru serie={serie} zavod={zavod} data={data} prehled={{ serie, zavod, smiUzavrit, lode, popisTrati: data.popisTrati ?? null }} />
      )}

      <div className="lnv-nastroje">
        <CoJeVidet serie={serie} zavod={zavod} nastaveni={nastaveni.data} />
        <Vyveska serie={serie} zavod={zavod} zpravy={vyveska.data} pokyny={pokyny ?? []} />
        <ZavodniDen okna={okna.data ?? []} />
      </div>

      <PataRegaty serie={serie} zavod={zavod} usek="tracker" hlaseni={zpravy.regata} />
    </div>
  );
}

/** Věta po zásahu. Skládá se tady, protože akce zná jen slugy. */
function hotovo(stav: string) {
  switch (stav) {
    case "otevreno":
      return "Den otevřený — od téhle chvíle telefony zaznamenávají.";
    case "zavreno":
      return "Den uzavřený. Poslední polohy zůstávají, mezi dny se nesleduje.";
    case "nastaveno":
      return "Nastavení uloženo.";
    case "vydano":
      return "Zpráva visí na tabuli.";
    case "stazeno":
      return "Zpráva stažená. Z tabule zmizela, v historii zůstává.";
    case "odepnuto":
      return "Telefon odepnutý — i pro další regaty, dokud ho někdo nepřipne.";
    case "pripnuto":
      return "Telefon zase zaznamenává.";
    default:
      return "Hotovo.";
  }
}

/**
 * Po uzavření dne: co zůstalo otevřené (bod 12). Dřív se `zbylo`
 * z odpovědi API zahazovalo.
 */
function zbyloVeta(zbylo?: string, trasy?: string) {
  const r = (zbylo ?? "").split(",").filter(Boolean);
  const t = Number(trasy ?? 0);
  const casti = [
    ...r.map((c) => `${c}. rozjížďka nemá uzavřené dojezdy.`),
    ...(t > 0 ? [`${t} ${t === 1 ? "telefon ještě dosílá" : "telefony ještě dosílají"} rozdělanou trasu.`] : []),
  ];
  return casti.length ? ` ${casti.join(" ")}` : null;
}

/**
 * Okno závodního dne.
 *
 * <b>Rozprava je ten okamžik, od kterého se smí zaznamenávat</b> — dělá se
 * tak jako tak, jsou při ní všichni pohromadě a je dost dlouho před startem.
 * Bez ní server trasu nevezme a appka hlásí „čeká na rozpravu".
 */
function ZavodniDen({ okna }: { okna: Okno[] }) {
  if (okna.length === 0) return null;
  const bezi = okna.find((o) => o.bezi);
  return (
    <details className="lnv-sb">
      <summary>
        <b>Dny záznamu</b>
        <small>
          {bezi
            ? `${bezi.den}. den běží od ${hodinyMinuty(bezi.otevrenoV)}, nejpozději do ${hodinyMinuty(bezi.tvrdyKonec)}`
            : `${okna.length} ${okna.length === 1 ? "den" : okna.length < 5 ? "dny" : "dní"} · teď se nezaznamenává`}
        </small>
      </summary>
      <ul className="seznam tenky">
        {okna.map((o) => (
          <li key={o.id}>
            {o.den}. den: {datumClanku(o.otevrenoV)}
            {o.zavrenoV ? ` — uzavřený ${datumClanku(o.zavrenoV)}` : o.bezi ? " — běží" : " — vypršel"}
          </li>
        ))}
      </ul>
    </details>
  );
}

function hodinyMinuty(iso: string) {
  return new Date(iso).toLocaleTimeString("cs-CZ", { timeZone: "Europe/Prague", hour: "numeric", minute: "2-digit" });
}

/**
 * Co je z trackingu vidět.
 *
 * <b>Tři přepínače, ne matice režimů</b>: míchaly se dvě různé otázky —
 * *kdy* se smí dívat a *koho* je vidět. <b>Zamyká rozprava, ne start</b>:
 * mezi rozpravou a startem už polohy chodí, a to je přesně okno, ve kterém
 * by šlo nastavení překlopit podle toho, co je na mapě.
 */
function CoJeVidet({
  serie,
  zavod,
  nastaveni,
}: {
  serie: string;
  zavod: string;
  nastaveni?: Nastaveni;
}) {
  if (!nastaveni)
    return (
      <details className="lnv-sb" id="kdo-uvidi">
        <summary>
          <b>Kdo polohy uvidí</b>
          <small>nastavení se teď nedaří načíst</small>
        </summary>
      </details>
    );

  const volby: CoVidiPosadky[] = ["Nic", "JenSebe", "IOstatni"];
  const stav = [
    `posádky ${NAZVY_VIDENI[nastaveni.coVidiPosadky]}`,
    nastaveni.zivyPrenosVen ? "živě na web a tabuli" : "ven nic",
    nastaveni.zamceno && nastaveni.zamcenoV
      ? `zamčeno ${new Date(nastaveni.zamcenoV).toLocaleTimeString("cs-CZ", { timeZone: "Europe/Prague", hour: "numeric", minute: "2-digit" })}`
      : nastaveni.zamceno
        ? "zamčeno"
        : "zamkne se otevřením dne",
  ].join(" · ");

  return (
    <details className="lnv-sb" id="kdo-uvidi">
      <summary>
        <b>Kdo polohy uvidí</b>
        <small>{stav}</small>
      </summary>

      {nastaveni.zamceno ? (
        <p className="hlaska" role="status">
          <b>Zamčeno otevřením dne</b> {nastaveni.zamcenoV && `(${datumClanku(nastaveni.zamcenoV)})`}. Teď smí jen rozhodčí, jen zpřísnit a s důvodem.
        </p>
      ) : (
        <p className="poznamka">
          Nastav to <b>před otevřením dne</b> — pak se zamkne. Výchozí: posádky jen sebe, ven nic. Volby
          jsou i v Dni regaty u otevření dne.
        </p>
      )}

      <form action={nastaveniAkce} className="formular">
        <input type="hidden" name="serie" value={serie} />
        <input type="hidden" name="zavod" value={zavod} />

        <label>
          Posádky na vodě vidí
          <select name="coVidiPosadky" defaultValue={nastaveni.coVidiPosadky}>
            {volby.map((v) => (
              <option key={v} value={v}>
                {NAZVY_VIDENI[v]}
              </option>
            ))}
          </select>
        </label>

        <label className="zaskrtnuti">
          <input
            type="checkbox"
            name="zivyPrenosVen"
            value="ano"
            defaultChecked={nastaveni.zivyPrenosVen}
          />{" "}
          živý přenos na web a tabuli
        </label>
        <p className="poznamka">
          Vysílá se jen <b>za jízdy</b>.
        </p>

        <label className="zaskrtnuti">
          <input
            type="checkbox"
            name="jizdyPoRegateVerejne"
            value="ano"
            defaultChecked={nastaveni.jizdyPoRegateVerejne}
          />{" "}
          stopy po regatě vidí každý
        </label>
        <p className="poznamka">
          Tenhle se nezamyká: rozhoduje se o něm až po závodě a na jeho průběh nemá vliv.
        </p>

        <label>
          Mez sporu dvou telefonů, v metrech
          <input
            type="number"
            name="mezSporuM"
            inputMode="numeric"
            min={50}
            max={2000}
            step={10}
            defaultValue={nastaveni.mezSporuM ?? 200}
          />
        </label>
        <p className="poznamka">
          Jsou-li dva telefony jedné lodi dál od sebe, mapa ukáže kapitánův a pořadatel to uvidí nad listinou lodí. Nezamyká se.
        </p>

        {nastaveni.zamceno && (
          <label>
            Proč to měníš
            <input name="duvod" maxLength={200} placeholder="Posádky to řešily za jízdy." />
          </label>
        )}

        <button type="submit">Uložit</button>
      </form>
    </details>
  );
}

/**
 * Vývěska regaty: krátké zprávy, které během dne vidí tabule v hospodě.
 *
 * <b>Píše se to za chodu, často na vodě</b>, takže formulář nic nevymýšlí
 * — text, druh a volitelná lhůta. Delší text by se na televizi stejně
 * nepřečetl, proto má strop.
 *
 * <b>Zpráva se nemaže, stahuje</b> (jako směrnice): co bylo vyvěšeno, má
 * jít doložit. Z tabule zmizí hned, ze seznamu ne — jen zešedne.
 */
function Vyveska({
  serie,
  zavod,
  zpravy,
  pokyny,
}: {
  serie: string;
  zavod: string;
  zpravy?: ZpravaRegaty[];
  /** Pokyny komise, které teď visí na tabuli (R41). Jen ke čtení. */
  pokyny: PokynKomise[];
}) {
  if (!zpravy)
    return (
      <details className="lnv-sb">
        <summary>
          <b>Zprávy na tabuli</b>
          <small>zprávy se teď nedaří načíst</small>
        </summary>
      </details>
    );

  const plati = zpravy.filter((z) => !z.stazenoV && (!z.platiDo || Date.parse(z.platiDo) > Date.now()));
  const pryc = zpravy.filter((z) => !plati.includes(z));

  return (
    <details className="lnv-sb tracker-vyveska">
      {/* „Vývěska" zůstává směrnicím: oficiální vývěska má právní účinek
          (pravidlo 90.2(c), 5-jachting). Tohle je tabule v klubovně. */}
      <summary>
        <b>Zprávy na tabuli</b>
        <small>
          {plati.length === 0
            ? "nic nevisí"
            : `${plati.length} ${plati.length === 1 ? "zpráva" : plati.length < 5 ? "zprávy" : "zpráv"}`}{" "}
          · uvidí tabule v klubovně
        </small>
      </summary>
      <p className="poznamka">
        Co napíšeš, <b>uvidí tabule</b>. Zpráva se nemaže, jen stahuje. Změna programu je neúřední;
        změnu směrnic vyvěs u směrnic. Výstrahu uvidí tabule, ne lodě na vodě — appka zprávy
        z tabule nečte.
      </p>

      <form action={vydejZpravuAkce} className="formular">
        <input type="hidden" name="serie" value={serie} />
        <input type="hidden" name="zavod" value={zavod} />
        <label>
          Zpráva
          <input
            name="text"
            maxLength={400}
            required
            placeholder="Start první rozjížďky se odkládá o 45 minut."
          />
        </label>
        <div className="radkove">
          <label>
            Druh
            <select name="druh" defaultValue="Informace">
              <option value="Informace">oznámení</option>
              <option value="Program">změna programu</option>
              <option value="Vystraha">výstraha</option>
            </select>
          </label>
          <label>
            Platí (h)
            <input name="platiHodin" type="number" min={1} max={72} inputMode="numeric" placeholder="bez lhůty" />
          </label>
          <button type="submit">Vyvěsit</button>
        </div>
        <p className="poznamka">
          Bez lhůty visí, dokud ji nestáhneš.
        </p>
      </form>

      {plati.length > 0 && (
        <ul className="seznam">
          {plati.map((z) => (
            /* <b>Dikce zprávy je vidět, ne jen napsaná</b> (27. 10. 2026).
               Druh se zadával a ukládal, ale ve správě se neprojevoval
               nijak: „start se odkládá o tři čtvrtě hodiny" vypadalo
               stejně jako „čeká se, až přejde bouřka". Třída na řádku
               nese pruh u levé hrany, štítek k tomu barvu a výplň —
               a vlastní slovo zůstává, protože barva sama nestačí. */
            <li key={z.id} className={`zprava-${z.druh.toLowerCase()}`}>
              <span className={`stitek zprava-${z.druh.toLowerCase()}`}>{NAZVY_ZPRAV[z.druh]}</span>{" "}
              {z.text}
              <span className="detail">
                {" "}
                vyvěšeno {datumClanku(z.vydanoV)}
                {z.platiDo && ` · platí do ${datumClanku(z.platiDo)}`}
              </span>
              <form action={stahniZpravuAkce} className="radkove">
                <input type="hidden" name="serie" value={serie} />
                <input type="hidden" name="zavod" value={zavod} />
                <input type="hidden" name="id" value={z.id} />
                <button type="submit" className="tlacitko-tenke">
                  Stáhnout
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      {pokyny.length > 0 && (
        <>
          {/* Pokyn vyhlašuje rozhodčí v appce a tabule ho ukazuje mezi
              zprávami. Tady jen proto, aby pořadatel věděl, co na tabuli
              visí a odkud — stáhnout ho nejde, je to doklad. */}
          <h3>Pokyny komise na tabuli</h3>
          <ul className="seznam">
            {pokyny.map((p) => (
              <li key={p.id} className="zprava-program">
                <span className="stitek zprava-program">pokyn komise</span> {vetaPokynuKomise(p)}
                <span className="detail"> vyhlášeno {datumClanku(p.vyhlasenoV)} v appce rozhodčího</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {pryc.length > 0 && (
        <>
          <h3>Co už neplatí</h3>
          <ul className="seznam tenky">
            {pryc.map((z) => (
              <li key={z.id} className="stazena">
                {z.text}
                <span className="detail">
                  {" "}
                  {z.stazenoV ? `staženo ${datumClanku(z.stazenoV)}` : "lhůta vypršela"}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </details>
  );
}

/** Jak se druhům zpráv říká v češtině. */
const NAZVY_ZPRAV: Record<ZpravaRegaty["druh"], string> = {
  Informace: "oznámení",
  Program: "program",
  Vystraha: "výstraha",
};
