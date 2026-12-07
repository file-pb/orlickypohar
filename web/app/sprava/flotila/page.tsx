import Link from "@/app/sprava/odkaz";
import { Drobecky, drobeckySpravy } from "@/app/drobecky";
import { NadpisWebu, PruhWebu } from "@/app/sprava/pruh-webu";
import { Vypadek } from "@/app/vypadek";
import { nactiFlotilu, nactiPublikace, type DruhIdentity, type Publikace, type RadekFlotily } from "@/lib/flotila";
import { AKTIVNI_DNI, VERDIKTY, jeAktivni, jedeNa, venku, verdikt, veta } from "@/lib/flotila-cteni";

export const dynamic = "force-dynamic";
export const metadata = { title: "Flotila — správa" };

const PLATFORMY: Record<string, string> = { android: "Android", ios: "iOS" };

/**
 * Okamžik nakrátko — „27. 11. 10:31". Tabulka má sloupců dost a rok je
 * u telemetrie z posledních dní jen šum. Pražské pásmo ze stejného důvodu
 * jako u článků: API vydává UTC a kontejner webu v UTC běží taky.
 */
const kratce = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString("cs-CZ", {
        day: "numeric",
        month: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Prague",
      })
    : "—";

/** Identifikátor aktualizace nakrátko; celý je v `title`. Prvních osm znaků stačí na rozlišení. */
const kratkeId = (id: string) => id.slice(0, 8);

/**
 * Na čem jede flotila. Jen pro správce celého webu.
 *
 * <b>Proč to existuje</b> (Filip, listopad 2026): *„appka musí fungovat
 * nezávisle a musí se aktualizovat sama a to 100% spolehlivě. Až to bude
 * používat celá flotila, musí to být naprostá samozřejmost."* Ztracená
 * aktualizace se do té doby dala poznat jen dotazem na manifest Expa.
 *
 * Serverová a bez javascriptu jako zbytek správy. Stav počítá API — tady se
 * jen čte; web si nic nedopočítává, aby přehled a profil neříkaly o jednom
 * telefonu dvě různé věci.
 */
export default async function Flotila() {
  const [{ stav, flotila, duvod }, { publikace }] = await Promise.all([nactiFlotilu(), nactiPublikace()]);

  const hlava = (
    <>
      <Drobecky cesta={drobeckySpravy(null)} />
      <h1>Flotila</h1>
    </>
  );

  if (stav === "vypadek") return <Vypadek />;
  if (stav === "neprihlasen" || stav === "odmitnut")
    return (
      <>
        {hlava}
        <p className="prazdno">
          Musíš se <Link href="/prihlaseni">přihlásit</Link>.
        </p>
      </>
    );
  if (stav !== "ok" || !flotila)
    return (
      <>
        {hlava}
        <p className="prazdno">{duvod ?? "Flotilu vidí jen správce celého webu."}</p>
      </>
    );

  const ted = Date.now();
  const vsechnyPublikace = publikace ?? [];
  const aktivni = flotila.radky
    .filter((r) => jeAktivni(r, ted))
    .sort((a, b) => zavaznost(a) - zavaznost(b) || Date.parse(b.hlasenoV!) - Date.parse(a.hlasenoV!));
  const ostatni = flotila.radky.filter((r) => !jeAktivni(r, ted));
  const shrnuti = veta(flotila.radky, ted);

  return (
    <>
      <Drobecky cesta={drobeckySpravy(null)} />
      <PruhWebu aktivni="flotila" />
      <NadpisWebu tab="flotila" />

      {/* Verdikt napřed: dá se klidně spát, nebo je co dělat. */}
      <p className={`hlaska ${{ klid: "hotovo", pozor: "", poplach: "chyba" }[shrnuti.uroven]}`} role="status">
        {shrnuti.text}
      </p>

      <h2>Co je venku</h2>
      <ul className="seznam-venku">
        {flotila.balicky.length === 0 ? (
          <li>V obchodě není zapsaný žádný balíček, balíčky se proto neposuzují.</li>
        ) : (
          flotila.balicky.map((b) => (
            <li key={b.platforma}>
              {PLATFORMY[b.platforma] ?? b.platforma}: balíček <b>{b.cisloBalicku}</b> z {kratce(b.vydanoV)}
            </li>
          ))
        )}
        {venku(vsechnyPublikace).map((p) => (
          <li key={`${p.platforma}/${p.kanal}`}>
            Aktualizace {PLATFORMY[p.platforma] ?? p.platforma}
            {p.kanal !== "production" && ` (${p.kanal})`}: z {kratce(p.publikovanoV)}
            {p.commit && (
              <>
                , <Commit sha={p.commit} />
              </>
            )}
          </li>
        ))}
      </ul>

      <h2>Kdo se ozval za {AKTIVNI_DNI} dní</h2>
      <p className="poznamka bez-odsazeni">
        Jeden telefon tu může být víckrát — za účet i za upozornění. Spárovat je zatím neumíme.
      </p>
      {aktivni.length === 0 ? (
        <p className="prazdno">Nikdo.</p>
      ) : (
        <div className="tabulka-obal">
          <table className="tabulka-flotily">
            <thead>
              <tr>
                <th className="vlevo">Kdo</th>
                <th className="vlevo">Stav</th>
                <th className="vlevo">Jede na</th>
                <th className="vlevo">Naposledy</th>
              </tr>
            </thead>
            <tbody>
              {aktivni.map((r) => (
                <Radek key={`${r.druh}-${r.id}`} r={r} publikace={vsechnyPublikace} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Mrtvé zápisy a appky bez hlášení: nejsou poplach, jen evidence. */}
      {ostatni.length > 0 && (
        <details className="rozbalovac">
          <summary>Dlouho se neozvali nebo verzi nehlásí ({ostatni.length})</summary>
          <ul className="seznam-neaktivnich">
            {ostatni.map((r) => (
              <li key={`${r.druh}-${r.id}`}>
                {r.popis} ({DRUH_KRATCE[r.druh]}) —{" "}
                {r.hlasenoV
                  ? `naposledy hlásil ${kratce(r.hlasenoV)}`
                  : r.aktivniV
                    ? `ozval se ${kratce(r.aktivniV)}, verzi nehlásí (appka starší než hlášení)`
                    : "nikdy se neozval"}
              </li>
            ))}
          </ul>
        </details>
      )}

      <details className="rozbalovac">
        <summary>Historie publikací</summary>
        <SeznamPublikaci publikace={publikace} />
      </details>
    </>
  );
}

const DRUH_KRATCE: Record<DruhIdentity, string> = {
  ucet: "účet",
  lod: "klíč k lodi",
  zarizeni: "upozornění",
};

const zavaznost = (r: RadekFlotily) => {
  const v = verdikt(r);
  return v ? ["rozbite", "obchod", "pozadu", "restart", "aktualni"].indexOf(v) : 9;
};

function Commit({ sha }: { sha: string }) {
  return (
    <a href={`https://github.com/file-pb/orlickypohar/commit/${sha}`} target="_blank" rel="noopener noreferrer">
      <code>{sha.slice(0, 7)}</code>
    </a>
  );
}

function Radek({ r, publikace }: { r: RadekFlotily; publikace: Publikace[] }) {
  const v = verdikt(r);
  const na = jedeNa(r, publikace);
  return (
    <tr>
      <td className="vlevo">
        {r.popis} <span className="poznamka-radku">{DRUH_KRATCE[r.druh]}</span>
      </td>
      <td className="vlevo">
        {v && <span className={`stitek stav stav-verze-${VERDIKTY[v].trida}`}>{VERDIKTY[v].stitek}</span>}
      </td>
      <td className="vlevo" title={r.odV ? `běží od ${kratce(r.odV)}` : undefined}>
        {r.platforma ? (PLATFORMY[r.platforma] ?? r.platforma) : ""} {r.cisloBalicku ?? "?"}
        {r.kanal && r.kanal !== "production" ? ` (${r.kanal})` : ""} · {na.text}
        {na.datum && ` z ${kratce(na.datum)}`}
        {na.commit && (
          <>
            {" "}
            <Commit sha={na.commit} />
          </>
        )}
      </td>
      <td className="vlevo">{kratce(r.hlasenoV)}</td>
    </tr>
  );
}

function SeznamPublikaci({ publikace }: { publikace?: Publikace[] }) {
  return (
    <section className="skupina-opravneni">
      <p className="poznamka bez-odsazeni">
        Aktualizace, které CI poslalo do kanálů a zapsalo sem. Chybí-li tu commit, který appku
        měnil, publikace se ztratila po cestě.
      </p>
      {publikace === undefined ? (
        <p className="prazdno">Publikace se nepodařilo načíst.</p>
      ) : publikace.length === 0 ? (
        <p className="prazdno">CI zatím žádnou publikaci nezapsalo.</p>
      ) : (
        <div className="tabulka-obal">
          <table className="tabulka-flotily">
            <thead>
              <tr>
                <th className="vlevo">Kdy</th>
                <th className="vlevo">Platforma</th>
                <th className="vlevo">Kanál</th>
                <th className="vlevo">Balíček</th>
                <th className="vlevo">Aktualizace</th>
                <th className="vlevo">Commit</th>
              </tr>
            </thead>
            <tbody>
              {publikace.map((p) => (
                <tr key={`${p.platforma}-${p.kanal}-${p.aktualizace}`}>
                  <td className="vlevo">{kratce(p.publikovanoV)}</td>
                  <td className="vlevo">{PLATFORMY[p.platforma] ?? p.platforma}</td>
                  <td className="vlevo">{p.kanal}</td>
                  <td className="vlevo">
                    {p.cisloBalicku ?? <code title={p.otisk}>{p.otisk.slice(0, 8)}</code>}
                  </td>
                  <td className="vlevo">
                    <code title={p.aktualizace}>{kratkeId(p.aktualizace)}</code>
                  </td>
                  <td className="vlevo">
                    {p.commit ? (
                      <a
                        href={`https://github.com/file-pb/orlickypohar/commit/${p.commit}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <code>{p.commit.slice(0, 8)}</code>
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
