import Link from "@/app/sprava/odkaz";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { PruhUznani } from "@/app/pruh-uznani";
import type { UznaniRegaty } from "@/lib/uznani";
import type { RozjizdkaRadek, ZapisRozjizdky } from "@/lib/vysledky";
import { Agenda, DlazdicePodminek, OsaLhuty, ZapisProtestu, agendaZ, skore } from "./brana";
import { I } from "@/app/sprava/ikony";
import { rozjizdkyVetou } from "@/lib/uznani-pruh";
import { poznamkaAkce, uznejAkce, vezmiZpetAkce } from "../akce";

/**
 * <b>Blok „Uznání"</b> — brána v kroku 13 Dne regaty (konzilium 4. 12. 2026,
 * ZAVER bod 1 a 4; maketa `docs/konzilium/uznani-vysledku/navrh/Uznani.html`).
 *
 * Pět podob, všechny bez javascriptu:
 * 1. <b>nejde uznat</b> — seznam všech podmínek najednou, každá s odkazem
 *    na kartu rozjížďky, které se týká; žádné šedé tlačítko;
 * 2. <b>jde uznat</b> — jediné plné tlačítko stránky „Uznat výsledky regaty";
 * 3. <b>druhé klepnutí</b> (`?uznat=souhrn`) — souhrn k přečtení nahlas
 *    a „Uznat a zkrátit lhůtu", když lhůta běží;
 * 4. <b>uznáno</b> — žádné plné tlačítko, obrysový rozbalovač „Vzít uznání zpět…";
 * 5. <b>v opravě</b> — podmínky znovu, se řádkem o opravě v pruhu.
 *
 * Dokud regata uznaná není, nese blok i <b>větu pro veřejnost</b>
 * (revize průchodů, Z4): „Uznání čekám do neděle…". Žádný panel
 * s termínem a žádná zpráva ven — jen věta v pruhu „předběžné".
 *
 * Podmínky, lhůtu, souhrn i otisk počítá server. Tady se nic nepočítá,
 * jen ukazuje — druhý výpočet v prohlížeči by se s pravidlem rozešel.
 *
 * <b>Bydlí v Dni regaty</b>, kroku 13 (Filip, 10. 12. 2026: *„přesuň bránu
 * uznání do kroku 13"*). Odkazy i akce se proto vracejí na Den; odkazy
 * na jednotlivé rozjížďky vedou na jejich karty na obrazovce Rozjížďky.
 */
export function BlokUznani({
  serie,
  zavod,
  uznani,
  souhrn,
  jinyDuvod,
  otevriZpet,
  rozjizdky,
  smiProtest,
  protestVybrana,
  protestZapis,
  ted,
}: {
  serie: string;
  zavod: string;
  uznani: UznaniRegaty;
  /** Druhé klepnutí: ukázat souhrn místo tlačítka. */
  souhrn: boolean;
  /** Po odmítnutí prázdného vlastního důvodu otevřít rovnou „Jiný důvod…". */
  jinyDuvod: boolean;
  /** Po odmítnutí rozbalit „Vzít uznání zpět…", ať text nezmizí z očí. */
  otevriZpet: boolean;
  rozjizdky: RozjizdkaRadek[];
  /** Rozhodčí ročníku — jen on zapisuje rozhodnutí protestu. */
  smiProtest: boolean;
  /** Rozjížďka vybraná v kroku 1 zápisu protestu (z adresy). */
  protestVybrana: number | null;
  protestZapis: ZapisRozjizdky | null;
  ted: number;
}) {
  const verejne = {
    uznano: uznani.uznano,
    uznanoV: uznani.uznanoV,
    uznal: uznani.uznal,
    vzatoZpetV: uznani.vzatoZpetV,
    duvodVzetiZpet: uznani.duvodVzetiZpet,
    opravuje: uznani.opravuje,
    platiUznaneZ: uznani.snimekV,
    zeSnimku: uznani.snimekV !== null,
  };
  const jde = uznani.smiUznat && (uznani.jdeUznat || uznani.jdeUznatSeZkracenim);
  // <b>Vypnuté protesty</b> (12. 12. 2026): bez dlaždice lhůty, osy lhůty,
  // agendy i zápisu rozhodnutí. Server rozhodnutí v řádcích nevydá, takže
  // agenda je prázdná tak jako tak; tady se schová i to, co z dat neplyne.
  const protesty = uznani.protestyZapnute !== false;
  const agenda = protesty ? agendaZ(rozjizdky) : [];
  const splneno = skore(uznani.podminky, protesty);
  const celkem = protesty ? 5 : 4;
  const naKartu = (cislo: number) => `/sprava/${serie}/vysledky/${zavod}?cislo=${cislo}#rozjizdka-${cislo}`;

  return (
    <section className="uznani" id="uznani" aria-labelledby="uznani-nadpis">
      <PruhUznani uznani={verejne} kde="sprava" poznamka={uznani.poznamka} protesty={protesty} />

      <div className="blok-uznani rz-brana">
        <div className="rz-brana-h">
          <span className={`rz-zam${uznani.uznano ? " uzn" : jde ? " jde" : ""}`}>
            <I n="zamek" />
          </span>
          <h2 id="uznani-nadpis">{uznani.uznano ? "Regata uznaná" : "Uznání regaty"}</h2>
          {!uznani.uznano && splneno < celkem && (
            <span className="rz-skore">
              {splneno} z {celkem}
            </span>
          )}
        </div>

        {uznani.uznano ? (
          <>
            {protesty && <OsaLhuty lhuta={uznani.lhuta} rozhodnuti={agenda} ted={ted} />}
            <Agenda radky={agenda} naKartu={naKartu} />
            <p className="poznamka">
              Regata je v pořadí poháru. Opravit jde až po vzetí uznání zpět. Žádost o nápravu
              bodování jde podat do 24 h po vyvěšení výsledků (ZPJ 90.3(e)) — pak uznání vezmi zpět.
              {protesty && uznani.lhuta.duvodZkraceni && (
                <> Lhůta zkrácena: {uznani.lhuta.duvodZkraceni}</>
              )}
            </p>
            {uznani.smiUznat && (
              <DruheKlepnuti
                otevreno={otevriZpet}
                shrnuti="Vzít uznání zpět…"
                veta={
                  <>
                    Výsledky regaty {uznani.zavodNazev} budou zase předběžné. V poháru do
                    nového uznání platí tyhle uznané. Důvod se uloží.
                  </>
                }
                tlacitko={`Vzít zpět uznání regaty ${uznani.zavodNazev}`}
                akce={vezmiZpetAkce}
              >
                <input type="hidden" name="serie" value={serie} />
                <input type="hidden" name="zavod" value={zavod} />
                <label>
                  Důvod (povinný)
                  <textarea
                    name="duvod"
                    required
                    rows={2}
                    maxLength={400}
                    placeholder="Protest Rybák proti Kotvě, rozhodnuto v neděli."
                  />
                </label>
              </DruheKlepnuti>
            )}
          </>
        ) : souhrn && jde ? (
          <Souhrn serie={serie} zavod={zavod} uznani={uznani} jinyDuvod={jinyDuvod} />
        ) : (
          <>
            {/* <b>Skóre po splnění zmizí</b> (konzilium Průvodce dnem, bod 7):
                brána o protestech neví, „5 z 5" by slibovalo víc. */}
            {splneno === celkem && (
              <p className="rz-splneno">
                Z dat je všechno splněno.{protesty && " Jestli neleží protest, víš jen ty."}
              </p>
            )}
            <DlazdicePodminek podminky={uznani.podminky} naKartu={naKartu} protesty={protesty} />
            {protesty && <OsaLhuty lhuta={uznani.lhuta} rozhodnuti={agenda} ted={ted} />}
            <Agenda radky={agenda} naKartu={naKartu} />
            {smiProtest && protesty && (
              <ZapisProtestu
                serie={serie}
                zavod={zavod}
                rozjizdky={rozjizdky}
                vybrana={protestVybrana}
                zapis={protestZapis}
              />
            )}

            {jde ? (
              // Jediné plné tlačítko stránky. Odkaz, ne formulář: nic se
              // nezapisuje, jen se ukáže souhrn ke druhému klepnutí.
              <Link
                className="tlacitko uznat rz-uznat"
                href={`/sprava/${serie}/zavod/${zavod}?uznat=souhrn#uznani`}
              >
                <I n="zamek" /> {uznani.jdeUznat ? "Uznat výsledky regaty" : "Uznat a zkrátit lhůtu"}
              </Link>
            ) : uznani.smiUznat ? (
              <>
                <span className="rz-uznat vyp" aria-disabled="true" title="Lhůta smí běžet, zkrátí se v témž kroku.">
                  <I n="zamek" /> Uznat
                </span>
                <p className="rz-proc-ne">✗ čeká na {mnozne(Math.max(1, celkem - splneno))}</p>
              </>
            ) : (
              <p className="rz-pozn">Uznává rozhodčí ročníku.</p>
            )}

            {uznani.smiUznat && (
              <Poznamka serie={serie} zavod={zavod} poznamka={uznani.poznamka ?? null} />
            )}
          </>
        )}
      </div>
    </section>
  );
}

/**
 * <b>Věta pro veřejnost</b> (Z4): nepovinná, bez jmen, ukáže se v pruhu
 * „předběžné" na webu i v appce. Uložit, změnit, smazat; s uznáním zmizí
 * sama. Nic se s ní neposílá.
 */
function Poznamka({ serie, zavod, poznamka }: { serie: string; zavod: string; poznamka: string | null }) {
  return (
    <form action={poznamkaAkce} className="poznamka-uznani">
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      <label>
        Věta pro veřejnost (nepovinná)
        <input
          type="text"
          name="poznamka"
          maxLength={200}
          defaultValue={poznamka ?? ""}
          placeholder="Uznání čekám do neděle, kontroluji papírový zápis."
        />
      </label>
      <p className="poznamka">
        Ukáže se nad předběžnými výsledky, bez jmen. S uznáním zmizí.
      </p>
      <button type="submit">{poznamka ? "Změnit větu" : "Uložit větu"}</button>
      {poznamka && (
        <button type="submit" name="smazat" value="ano">
          Smazat větu
        </button>
      )}
    </form>
  );
}

/**
 * <b>Druhé klepnutí se souhrnem</b>, který jde přečíst nahlas po řádcích
 * (ZAVER, bod 1). Když lhůta běží, je to jeden tok s předvyplněným
 * důvodem zkrácení — nejvýš tři klepnutí bez psaní (bod 5).
 */
function Souhrn({
  serie,
  zavod,
  uznani,
  jinyDuvod,
}: {
  serie: string;
  zavod: string;
  uznani: UznaniRegaty;
  jinyDuvod: boolean;
}) {
  const s = uznani.souhrn;
  const zkratit = !uznani.jdeUznat && uznani.jdeUznatSeZkracenim;
  const zrusene = s.rozjizdky.filter((r) => r.zrusena);
  const zmenene = s.rozjizdky.filter((r) => r.zmenenoPoVyveseni);
  const cas = (iso: string) =>
    new Date(iso).toLocaleTimeString("cs-CZ", {
      timeZone: "Europe/Prague",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <form action={uznejAkce} className="souhrn-uznani">
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      {/* Otisk jde zpátky beze změny — je to to, co je v souhrnu vidět. */}
      <input type="hidden" name="otisk" value={JSON.stringify(uznani.otisk)} />
      <input type="hidden" name="zkratit" value={zkratit ? "ano" : "ne"} />

      <h3>Uznat výsledky regaty {uznani.zavodNazev}?</h3>
      <dl>
        <dt>Rozjížďky</dt>
        <dd>
          {pocet(s.pocitanych, "počítaná", "počítané", "počítaných")}
          {zrusene.length > 0 && (
            <>
              , {pocet(zrusene.length, "zrušená", "zrušené", "zrušených")}
              {zrusene.some((r) => r.duvodZruseni) &&
                ` (${zrusene.map((r) => r.duvodZruseni).filter(Boolean).join("; ")})`}
            </>
          )}
        </dd>
        <dt>Lodí</dt>
        <dd>
          {s.lodi} {tridach(s.kategorii)}
        </dd>
        {uznani.protestyZapnute !== false && (
          <>
            <dt>Lhůta</dt>
            <dd>
              {uznani.lhuta.do === null
                ? "nepočítá se — žádná loď nemá čas dojezdu"
                : zkratit
                  ? `běží do ${cas(uznani.lhuta.do)} — zkrátí se na teď`
                  : uznani.lhuta.zkracena
                    ? `zkrácená, skončila v ${cas(uznani.lhuta.do)}`
                    : `uplynula v ${cas(uznani.lhuta.do)}`}
            </dd>
          </>
        )}
        <dt>Změněno po vyvěšení</dt>
        <dd>
          {zmenene.length === 0
            ? "nic"
            : zmenene.map((r) => (
                <span key={r.cislo} className="radek-souhrnu">
                  {r.cislo}. rozjížďka{r.duvodRevize ? `: ${r.duvodRevize}` : ""}
                </span>
              ))}
        </dd>
        {s.konecDneDal && (
          <>
            <dt>Regatu ukončil</dt>
            <dd>{s.konecDneDal}</dd>
          </>
        )}
        {uznani.opravuje.length > 0 && (
          <>
            <dt>Opravuje se</dt>
            <dd>{rozjizdkyVetou(uznani.opravuje)}</dd>
          </>
        )}
      </dl>

      {zkratit && uznani.lhuta.do && (
        <p className="poznamka">
          Pravidla lhůtu zkrátit nedovolují: protest podaný do {cas(uznani.lhuta.do)} platí dál — uznání pak
          vezmi zpět.
        </p>
      )}
      {zkratit && (
        <fieldset className="volby-zkraceni">
          <legend>Proč se lhůta zkracuje</legend>
          <input type="hidden" name="predvyplneny" value={uznani.predvyplnenyDuvod} />
          <label className="volba">
            <input type="radio" name="volba" value="predvyplneny" defaultChecked={!jinyDuvod} />
            <span>{uznani.predvyplnenyDuvod}</span>
          </label>
          <label className="volba">
            <input type="radio" name="volba" value="jiny" defaultChecked={jinyDuvod} />
            <span>Jiný důvod…</span>
          </label>
          <label>
            <span className="skryte">Jiný důvod</span>
            <textarea name="jinyDuvod" rows={2} maxLength={400} placeholder="Napiš vlastní důvod." />
          </label>
        </fieldset>
      )}

      {/* <b>Prohlášení stvrdí samotný úkon</b> (konzilium Průvodce dnem, H5):
          žádné zaškrtávátko; server větu uloží do historie uznání. */}
      <blockquote className="prohlaseni-uznani">
        Uznávám. Žádný protest ani žádost o nápravu nečeká na projednání.
      </blockquote>
      <p className="poznamka">
        Výsledky půjdou do pořadí poháru a závodníkům přijde upozornění. Uznal: ty, teď.
      </p>
      <button type="submit" className="uznat">
        {zkratit ? "Uznat a zkrátit lhůtu" : `Uznat výsledky regaty ${uznani.zavodNazev}`}
      </button>
      <Link className="zpet-souhrn" href={`/sprava/${serie}/zavod/${zavod}#uznani`}>
        Zpět
      </Link>
    </form>
  );
}

/** „v jedné třídě", „ve dvou třídách", „v pěti třídách". */
function tridach(n: number) {
  const slovy = ["", "jedné", "dvou", "třech", "čtyřech"];
  if (n === 1) return "v jedné třídě";
  if (n >= 2 && n <= 4) return `ve ${slovy[n]} třídách`;
  return `v ${n} třídách`;
}

function pocet(n: number, jedna: string, dve: string, pet: string) {
  return `${n} ${n === 1 ? jedna : n >= 2 && n <= 4 ? dve : pet}`;
}

/** „1 podmínku", „2 podmínky", „5 podmínek". */
function mnozne(n: number) {
  return `${n} ${n === 1 ? "podmínku" : n >= 2 && n <= 4 ? "podmínky" : "podmínek"}`;
}
