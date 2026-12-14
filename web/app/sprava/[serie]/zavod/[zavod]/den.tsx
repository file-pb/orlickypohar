import type { ReactNode } from "react";
import Link from "@/app/sprava/odkaz";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { I, SpriteIkon, type Ikona } from "@/app/sprava/ikony";
import { NAZVY_MIST, type Den, type Krok, type Misto, type StavKroku } from "@/lib/den-regaty";
import { NAZVY_VIDENI, type CoVidiPosadky, type Nastaveni } from "@/lib/tracker";
import type { RozjizdkaRadek } from "@/lib/vysledky";
import type { LodNaZastavce } from "@/lib/prihlasky";
import { rozpravaAkce, vratDenAkce } from "../../tracker/[zavod]/akce";

/**
 * <b>Den regaty, obrazem</b> (maketa `docs/makety/den-regaty.html`, druhá
 * verze). Jízdní řád: místa dne a na nich kroky. Hotové kroky jsou řádek
 * s časem, krok na řadě je karta a jen v ní je tlačítko. Co se smí, říká
 * server; tady se jen skládá obraz. Od 12. 12. 2026 jedna svislá osa
 * v pořadí čísel kroků, i na širokém monitoru (Filip: „jako u rozjížděk").
 */

const IKONY_MIST: Record<Misto, Ikona> = { pred: "papir", rano: "ty", voda: "plachta", navrat: "vysledky" };

export type Kontext = {
  serie: string;
  zavod: string;
  nazev: string;
  lode: LodNaZastavce[];
  rozjizdky: RozjizdkaRadek[];
  nastaveni?: Nastaveni;
  /** Smí přihlášený otevřít den (pořadatel téhle regaty nebo rozhodčí)? */
  smiRozpravu: boolean;
  /** Proč se den otevřít nedá, i když je rozprava na řadě. */
  procNeotevrit: string | null;
  prvniVyzyvaciZnameni: string | null;
  /** Den regaty slovy pro větu otevření: „sobota 12. 12.". */
  datumDne: string;
  /** Co z přípravy pořád visí (jen upozorní, nebrání). */
  upozorneni: string[];
  /** Do kdy jde omylem otevřený den vrátit („9:15"), nebo nic. */
  vratitDo: string | null;
  /** Brána uznání (kroku 13), složená stránkou; `null`, když se nedá číst. */
  brana?: ReactNode;
};

export function DenRegaty({ den, k }: { den: Den; k: Kontext }) {
  const cesta = (co: string, navic = "") =>
    `/sprava/${encodeURIComponent(k.serie)}/${co}/${encodeURIComponent(k.zavod)}${navic}`;
  const mista: Misto[] = ["pred", "rano", "voda", "navrat"];

  return (
    <section className="den-regaty" aria-label="Den regaty krok za krokem">
      <SpriteIkon />
      {den.denZ && <p className="den-cislo">{den.denZ}</p>}
      {den.hotovo ? (
        <div className="den-hotovo">
          <span className="den-hotovo-ik">
            <I n="pohar" />
          </span>
          <p className="den-ted">{den.ted}</p>
        </div>
      ) : (
        <p className="den-ted">{den.ted}</p>
      )}

      <ol className="den-rad">
        {mista.map((m) => {
          const kroky = den.kroky.filter((x) => x.misto === m);
          const vse = kroky.every((x) => x.stav === "hotovo");
          const maNaRade = kroky.some((x) => x.id === den.naRade);
          // Hotové místo bez kroku na řadě se sbalí do jednoho řádku.
          // Návrat s branou uznání se nesbaluje: v ní je „Vzít uznání zpět"
          // a jinde není (DR12).
          const sbalit = vse && !maNaRade && !den.hotovo && !(m === "navrat" && k.brana);
          return (
            <li key={m} className={`den-misto${vse ? " hotove" : ""}`}>
              {/* Místo je mezititulek na ose: ikona v uzlu, za ní název. */}
              <h2 className="den-misto-nadpis">
                <span className="den-misto-ik" aria-hidden="true">
                  <I n={IKONY_MIST[m]} />
                </span>
                <span>
                  {NAZVY_MIST[m]}
                  {vse && <small> · hotovo</small>}
                  {m === "voda" && !vse && <small> · řídí appka</small>}
                </span>
              </h2>
              {sbalit ? (
                <p className="den-sbal">
                  {kroky.map((x, i) => {
                    const kam = kamKrok(x, k, cesta, den.naRade);
                    return (
                      <span key={x.id}>
                        {i > 0 && " · "}
                        {kam ? (
                          <Link className="den-sbal-odkaz" href={kam}>
                            ✓ {x.nazev}
                          </Link>
                        ) : (
                          `✓ ${x.nazev}`
                        )}
                      </span>
                    );
                  })}
                </p>
              ) : (
                <ol className="den-kroky">
                  {kroky.map((x) => (
                    <li key={x.id}>
                      <RadekKroku krok={x} naRade={x.id === den.naRade} href={kamKrok(x, k, cesta, den.naRade)} />
                      {x.id === den.naRade && <Karta krok={x} k={k} cesta={cesta} />}
                      {/* <b>Den jde otevřít i s lodí, která nedorazila</b> (DR11,
                          14. 12. 2026). Karta rozpravy dřív čekala, až bude
                          rozprava „na řadě", tedy až po odbavení poslední
                          lodi; loď, která nepřijela, tak den zablokovala. */}
                      {x.id === "rozprava" && x.stav === "ceka" && x.id !== den.naRade && (
                        <KartaRozpravy k={k} />
                      )}
                      {x.id === "rozprava" && x.stav === "hotovo" && <VratitDen k={k} />}
                      {/* Brána uznání bydlí v kroku 13 (Filip, 10. 12. 2026). Je
                          vidět od první dojeté rozjížďky: zapisuje se v ní
                          i protest, a po uznání v ní je „Vzít uznání zpět". */}
                      {x.id === "uznani" && k.brana && (x.id === den.naRade || x.stav === "hotovo" || dojeto(k)) && (
                        <div className="den-brana">{k.brana}</div>
                      )}
                      {/* Na vodě nemá web tah, ale ukazuje, co se tam děje. */}
                      {x.id === "rozjizdky" && x.stav === "appka" && den.naRade === null && (
                        <KartaVody k={k} cesta={cesta} />
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ol>

      {den.hotovo && (
        <div className="den-karta">
          <p className="den-veta">Pořadí k vyhlášení</p>
          <Link className="den-odkaz" href={`/serie/${k.serie}/zavody/${k.zavod}`}>
            Výsledky regaty<span aria-hidden="true">›</span>
          </Link>
          <Link className="den-odkaz" href={`/sprava/${k.serie}/zavod/${k.zavod}/tisk`}>
            Pořadí k tisku<span aria-hidden="true">›</span>
          </Link>
          <Link className="den-odkaz" href={`/serie/${k.serie}/zavody/${k.zavod}/tabule`}>
            Tabule v klubovně<span aria-hidden="true">›</span>
          </Link>
        </div>
      )}
    </section>
  );
}

/**
 * <b>Kam vede řádek kroku</b> (Filip, 11. 12. 2026: „vidím, co mám udělat,
 * a kliknutím na to se mohu přepnout"). Cíle jsou tytéž jako odkazy v kartě
 * kroku na řadě — jedna pravda, ne druhá mapa. `null` = krok nemá panel
 * mimo tohle okno: rozprava se otevírá tady, v kartě kroku.
 */
function kamKrok(
  krok: Krok,
  k: Kontext,
  cesta: (co: string, navic?: string) => string,
  naRade: string | null,
): string | null {
  switch (krok.id) {
    case "vypsani":
      return cesta("vypsani");
    case "prihlasky":
    case "prezence":
      return cesta("prihlasky");
    case "smernice":
      return cesta("smernice");
    case "telefony":
      // Listina na Lodích na vodě nese u každé lodi spárované telefony.
      return cesta("tracker", "#listina");
    case "videni":
      return cesta("tracker", "#kdo-uvidi");
    case "trat":
      return cesta("boje");
    case "rozjizdky":
    case "vysledky":
    case "lhuta":
      return cesta("vysledky");
    case "pristav":
      return cesta("tracker");
    case "rozprava":
      // Karta rozpravy je tady v Dni, kdykoliv rozprava čeká (DR11).
      return krok.stav === "ceka" ? "#rozprava" : null;
    case "uznani":
      // Brána bydlí tady v kroku 13; když vidět není, řeší se ve Výsledcích.
      return k.brana && (krok.id === naRade || krok.stav === "hotovo" || dojeto(k)) ? "#uznani" : cesta("vysledky");
    case "vyhlaseni":
      return `/sprava/${encodeURIComponent(k.serie)}/zavod/${encodeURIComponent(k.zavod)}/tisk`;
    default:
      return null;
  }
}

function dojeto(k: Kontext) {
  return k.rozjizdky.some((r) => r.stav === "Dokoncena");
}

const TRIDY: Record<StavKroku, string> = {
  hotovo: "ok",
  ceka: "ceka",
  appka: "appka",
  bezi: "bezi",
  pozor: "pozor",
  nezname: "nezname",
  pozdeji: "pozdeji",
};

function RadekKroku({ krok, naRade, href }: { krok: Krok; naRade: boolean; href: string | null }) {
  const znak =
    krok.stav === "hotovo" ? (
      <I n="hotovo" />
    ) : krok.stav === "pozor" ? (
      "!"
    ) : krok.stav === "nezname" ? (
      "?"
    ) : krok.id === "pristav" ? (
      <I n="kotva" />
    ) : (
      krok.cislo
    );
  const trida = `den-krok ${TRIDY[krok.stav]}${naRade ? " na-rade" : ""}`;
  const obsah = (
    <>
      <span className="den-t" aria-hidden="true">
        {znak}
      </span>
      <span className="den-co">
        <b>{krok.nazev}</b>
        <small>{krok.veta}</small>
      </span>
      <span className="den-kdy">{naRade ? "teď" : krok.kdy ?? ""}</span>
    </>
  );
  // Celý řádek je proklik do panelu, který krok řeší; vzhled zůstává řádkem.
  return href ? (
    <Link className={`${trida} den-krok-odkaz`} href={href} aria-current={naRade ? "step" : undefined}>
      {obsah}
    </Link>
  ) : (
    <div className={trida} aria-current={naRade ? "step" : undefined}>
      {obsah}
    </div>
  );
}

function Odkaz({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link className="den-odkaz" href={href}>
      {children}
      <span aria-hidden="true">›</span>
    </Link>
  );
}

function Karta({
  krok,
  k,
  cesta,
}: {
  krok: Krok;
  k: Kontext;
  cesta: (co: string, navic?: string) => string;
}) {
  switch (krok.id) {
    case "vypsani":
      return (
        <div className="den-karta">
          <Odkaz href={cesta("vypsani")}>Doplnit vypsání</Odkaz>
        </div>
      );
    case "prihlasky":
      return (
        <div className="den-karta">
          <Odkaz href={cesta("prihlasky")}>Vyřídit přihlášky</Odkaz>
        </div>
      );
    case "smernice":
      return (
        <div className="den-karta">
          <Odkaz href={cesta("smernice")}>Vyvěsit směrnice</Odkaz>
        </div>
      );
    case "prezence": {
      const naZavode = k.lode.filter((l) => l.stav === "Prihlasena" || l.stav === "Potvrzena");
      const nezaplaceno = naZavode.filter((l) => !l.zaplaceno);
      return (
        <div className="den-karta">
          <p className="den-flotila" aria-label="Lodě na regatě: plné jsou na místě">
            {naZavode.map((l) => (
              <span key={l.prihlaskaId} title={`${l.lod}: ${l.stav === "Potvrzena" ? "na místě" : "čeká"}`}>
                <I n="lod" className={l.stav === "Potvrzena" ? "den-l-ok" : "den-l-ceka"} />
              </span>
            ))}
          </p>
          {nezaplaceno.length > 0 && (
            <p className="den-mala">
              Startovné nezaplaceno: {nezaplaceno.map((l) => l.lod).join(", ")}
            </p>
          )}
          <Odkaz href={cesta("prihlasky")}>Odbavit lodě v Přihláškách</Odkaz>
          <p className="den-mala">
            Kdo nedorazí, označ „nedostavila se“. Krok se odškrtne sám, až žádná loď nečeká.
          </p>
        </div>
      );
    }
    case "rozprava":
      return <KartaRozpravy k={k} />;
    case "trat":
      return (
        <div className="den-karta">
          <p>Stavitel hlásí trať hotovou. Přijmout ji jde v appce, nebo tady.</p>
          <Odkaz href={cesta("boje")}>Přijmout trať</Odkaz>
        </div>
      );
    case "vysledky": {
      const cekaji = k.rozjizdky.filter(
        (r) =>
          r.stav === "Dokoncena" &&
          r.stavVysledku !== "Schvaleno" &&
          r.stavVysledku !== "Potvrzeno" &&
          r.stavVysledku !== "Eliminovano",
      );
      return (
        <div className="den-karta">
          <ul className="den-radky">
            {cekaji.map((r) => (
              <li key={r.cislo}>
                <Link href={cesta("vysledky", `/${r.cislo}`)}>
                  <span>
                    <b>{r.cislo}. rozjížďka</b>
                    <small>
                      {r.stavVysledku === "KRevizi"
                        ? `k revizi${r.duvodRevize ? `: ${r.duvodRevize}` : ""}`
                        : r.pocetVysledku === 0
                          ? r.maPapir
                            ? "papír z cíle čeká na přepsání"
                            : "zápis z cíle chybí"
                          : `${r.pocetVysledku} ${r.pocetVysledku === 1 ? "loď zapsaná" : "lodí zapsáno"}, čeká na zamčení`}
                    </small>
                  </span>
                  <span>Otevřít ›</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    case "uznani":
      // Bránu kreslí řádek kroku. Bez ní (nečitelné uznání nebo bez práv)
      // zbývá jen věta, kdo uznává.
      return k.brana ? null : (
        <div className="den-karta">
          <p>Z dat je všechno splněno. Uznává rozhodčí ročníku.</p>
        </div>
      );
    default:
      return null;
  }
}

function KartaVody({ k, cesta }: { k: Kontext; cesta: (co: string, navic?: string) => string }) {
  return (
    <div className="den-karta appka">
      {k.rozjizdky.length > 0 && (
        <ul className="den-mini">
          {k.rozjizdky.map((r) => (
            <li key={r.cislo} className={r.stav === "Probiha" ? "jede" : undefined}>
              <b>{r.cislo}.</b>
              {r.stav === "Probiha"
                ? "jede"
                : r.stav === "Dokoncena"
                  ? "dojela"
                  : r.stav === "Zrusena"
                    ? "zrušená"
                    : "čeká"}
            </li>
          ))}
        </ul>
      )}
      <Odkaz href={cesta("tracker")}>Lodě na vodě</Odkaz>
      <Odkaz href={cesta("vysledky")}>Rozjížďky a zápis z břehu</Odkaz>
      <p className="den-mala">Tady tlačítko není, tah má appka na vodě.</p>
    </div>
  );
}

/**
 * Rozprava: nejdřív kdo uvidí polohy (zamkne se), pak otevřít den. Otevření
 * zamyká startovní listinu, takže chce druhé klepnutí se všemi zámky.
 */
function KartaRozpravy({ k }: { k: Kontext }) {
  const naZavode = k.lode.filter((l) => l.stav === "Prihlasena" || l.stav === "Potvrzena").length;
  const volby: CoVidiPosadky[] = ["Nic", "JenSebe", "IOstatni"];
  const n = k.nastaveni;

  return (
    <div className="den-karta" id="rozprava">
      <p className="den-veta">Rozprava</p>
      <p>
        Na rozpravě oznamuješ
        {k.prvniVyzyvaciZnameni ? (
          <>
            {" "}
            <b>vyzývací znamení 1. rozjížďky v {k.prvniVyzyvaciZnameni}</b>,
          </>
        ) : null}{" "}
        trať a časy dalších rozjížděk.
      </p>

      {!k.smiRozpravu ? (
        <p className="den-mala">Den otevírá pořadatel téhle regaty nebo rozhodčí ročníku.</p>
      ) : k.procNeotevrit ? (
        <p className="den-mala">{k.procNeotevrit}</p>
      ) : (
        // <b>Jeden formulář</b> (konzilium Průvodce dnem, bod 5): viditelnost
        // poloh se volí v témž rozbalení jako otevření, samostatné Uložit
        // není. Věta jmenuje regatu, den a jako první zámek listinu.
        <DruheKlepnuti
          shrnuti="Otevřít den…"
          nebezpecne={false}
          trida="den-otevrit"
          veta={
            <>
              Otevřít den regaty {k.nazev} ({k.datumDne})? Startovní listinu ({naZavode}{" "}
              {naZavode === 1 ? "loď" : naZavode >= 2 && naZavode <= 4 ? "lodě" : "lodí"}) pak mění jen
              rozhodčí. Zamkne se, kdo uvidí polohy. Telefony od teď posílají polohu.
              {k.upozorneni.length > 0 && <> Pořád visí: {k.upozorneni.join(", ")}.</>} Omyl jde
              vrátit do 15 minut, dokud nepadne start.
            </>
          }
          tlacitko={`Otevřít den regaty ${k.nazev} a zamknout listinu`}
          akce={rozpravaAkce}
        >
          <input type="hidden" name="serie" value={k.serie} />
          <input type="hidden" name="zavod" value={k.zavod} />
          <input type="hidden" name="zpet" value="den" />
          {n && !n.zamceno && (
            <fieldset className="den-videni">
              <legend>Kdo uvidí polohy</legend>
              <label>
                Posádky na vodě vidí
                <select name="coVidiPosadky" defaultValue={n.coVidiPosadky}>
                  {volby.map((v) => (
                    <option key={v} value={v}>
                      {NAZVY_VIDENI[v]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="zaskrtnuti">
                <input type="checkbox" name="zivyPrenosVen" value="ano" defaultChecked={n.zivyPrenosVen} />{" "}
                živě na web a tabuli, za jízdy
              </label>
              <label className="zaskrtnuti">
                <input
                  type="checkbox"
                  name="jizdyPoRegateVerejne"
                  value="ano"
                  defaultChecked={n.jizdyPoRegateVerejne}
                />{" "}
                jízdy po regatě veřejně
              </label>
            </fieldset>
          )}
          <label className="den-trvani">
            Záznam poloh nejdéle hodin
            <input name="trvaniHodin" type="number" min={1} max={36} inputMode="numeric" placeholder="14" />
          </label>
        </DruheKlepnuti>
      )}
    </div>
  );
}

/**
 * <b>Omylem otevřený den zpátky</b> (konzilium Průvodce dnem, otázka 2):
 * do 15 minut a dokud nepadl start. Kdy to ještě jde, rozhoduje server;
 * tady se jen ukáže, dokud to podle času dává smysl.
 */
function VratitDen({ k }: { k: Kontext }) {
  if (!k.vratitDo || !k.smiRozpravu) return null;
  return (
    <div className="den-vratit">
      <DruheKlepnuti
        shrnuti={`Otevřeno omylem? Vrátit do ${k.vratitDo}…`}
        veta={
          <>
            Okno dne zmizí, listina a nastavení poloh se odemknou a telefony přestanou posílat polohu.
            Nejde, když už padl start nebo se změnila listina.
          </>
        }
        tlacitko={`Vrátit otevření dne regaty ${k.nazev}`}
        akce={vratDenAkce}
      >
        <input type="hidden" name="serie" value={k.serie} />
        <input type="hidden" name="zavod" value={k.zavod} />
        <input type="hidden" name="zpet" value="den" />
      </DruheKlepnuti>
    </div>
  );
}
