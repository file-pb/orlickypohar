import Link from "next/link";
import QRCode from "qrcode";
import type { ReactNode } from "react";
import { DruheKlepnuti } from "@/app/sprava/druhe-klepnuti";
import { I, type Ikona } from "@/app/sprava/ikony";
import { datumClanku } from "@/app/datum";
import {
  NAZEV_ROLE,
  adresaKodu,
  narokyLodi,
  pripojeniLodi,
  type LodKapitana,
  type Narok,
  type Pripojeny,
} from "@/lib/pripojeni";
import type { PoradiSerie, ZavodShrnuti } from "@/lib/api";
import { vystaveny as vystavenyKod } from "@/lib/kod-v-cookie";
import { adresaKlice, kliceLodi, type Klic } from "@/lib/klice";
import { lodeKapitana, posadkaLodi } from "@/lib/prihlaska-kapitana";
import { kamPrihlasit, smiPrihlasit } from "@/lib/moje-lode";
import type { MojePrihlaskaApi } from "@/lib/moje-prihlasky";
import {
  KOD_DO_POSADKY,
  POSADKA_A_TELEFONY,
  TELEFON_NA_LOD,
  UKAZAT_QR_PRO_TELEFON,
} from "@/lib/slovnik-kapitana";
import {
  odeberAkce,
  odeberKlicAkce,
  pozviKlicemAkce,
  prepniSledovaniAkce,
  rozhodniNarokAkce,
  vystavKodAkce,
} from "./akce";
import { radekPoradi } from "./seznam";

/**
 * <b>Otevřená loď</b> (NA8-8): čtyři dlaždice, pod nimi úkony a v rozbalení
 * lidé a telefony s odebráním. Dřív to byl samostatný oddíl „Posádka
 * a telefony“ pod seznamem lodí.
 *
 * Načítá si sama, co potřebuje jen otevřená loď; seznam o to nežádá.
 */
export async function KartaLodi({
  lod: l,
  serie,
  rok,
  zavody,
  nejblizsi,
  prihlasky,
  poradi,
  dnes,
  hlaska,
}: {
  lod: LodKapitana;
  serie?: string;
  rok?: number;
  zavody: ZavodShrnuti[];
  nejblizsi: ZavodShrnuti | null;
  prihlasky: MojePrihlaskaApi[];
  poradi: PoradiSerie | null;
  dnes: string;
  /** Co dopadl poslední úkon u téhle lodi. */
  hlaska: ReactNode;
}) {
  const vede = smiPrihlasit(l);
  // Telefony na palubě. Fanoušek na ně nemá právo, takže se na ně ani neptáme.
  const smiKlice = l.role !== "Fanousek";
  // Posádka a znak se ptají na konkrétní regatu; po sezóně na poslední.
  const regata = nejblizsi ?? zavody.at(-1) ?? null;
  const [pripojene, klice, lide, naRegatu, vystaveny, vystavenyKlic] = await Promise.all([
    // <b>„Nesmím ti to ukázat“ není „nikdo tu není“.</b> Seznam posádky
    // smí jen kapitán a majitel; posádce vrací API 403.
    pripojeniLodi(l.lodId),
    smiKlice ? kliceLodi(l.lodId) : null,
    vede && serie && regata ? posadkaLodi(l.lodId, serie, regata.slug) : null,
    vede && serie && regata ? lodeKapitana(serie, regata.slug) : [],
    vystavenyKod("moje", l.lodId),
    // QR pro telefon jede v cookie jako kód do posádky, ne v adrese
    // (konzilium posadky-ergonomie, ZAVER krok 0): tajemství z `?klic=` leželo
    // v logu proxy celých 48 hodin platnosti.
    vystavenyKod("klic", l.lodId),
  ]);
  const spravujeLod = pripojene.stav === "ok";
  const pripojeni: Pripojeny[] = pripojene.data ?? [];
  const zadosti: Narok[] = spravujeLod ? ((await narokyLodi(l.lodId)).data ?? []) : [];
  const zive: Klic[] = (klice?.data ?? []).filter((k) => !k.odebran);
  const posadka = lide?.lide ?? [];
  const jede = posadka.filter((c) => c.jede);

  const kod = vystaveny?.kod;
  const qr = kod ? await QRCode.toString(adresaKodu(kod), { type: "svg", margin: 1 }) : null;
  const klic = vystavenyKlic?.kod;
  const qrKlice = klic ? await QRCode.toString(adresaKlice(klic), { type: "svg", margin: 1 }) : null;

  // Bez řádku (výpadek, loď mimo výběr) se o znaku nic netvrdí.
  const vyber = naRegatu.find((x) => x.lodId === l.lodId);
  const vPoradi = radekPoradi(poradi, l);
  const jela = vPoradi?.zastavky.filter((b) => b !== null).length ?? 0;
  const regat = zavody.filter((z) => z.stav !== "Zruseny").length;

  const moje = nejblizsi && prihlasky.find((p) => p.lodId === l.lodId && p.zavod === nejblizsi.slug);
  // Vrácená se opravuje tlačítkem nahoře u důvodu.
  const upravit = vede && !!moje?.smiUpravit && moje.stav !== "Vraceno";
  const dalsi = vede && l.stav !== "KDoplneni" ? kamPrihlasit(l.lodId, prihlasky, zavody, dnes) : null;

  return (
    <>
      {hlaska}
      <div className="ml-dlazdice">
        {vyber && (
          <Dlazdice nadpis="Loď" ikona="lod">
            <b>{vyber.poznavaciZnak ?? "znak chybí"}</b>
            <small>{vyber.poznavaciZnak ? "poznávací znak" : "napíšeš ho v přihlášce na regatu"}</small>
          </Dlazdice>
        )}
        {lide && (
          <Dlazdice nadpis={`Posádka · jede ${jede.length}`} ikona="ty">
            <Rada n="ty" plnych={jede.length} celkem={posadka.length} />
            <small>{jede.map((c) => c.jmeno).join(", ") || "zatím nikdo"}</small>
          </Dlazdice>
        )}
        {smiKlice && (
          <Dlazdice nadpis={`Telefony na lodi · ${zive.length}`} ikona="telefon">
            <Rada n="telefon" plnych={zive.filter((k) => k.sleduje).length} celkem={zive.length} />
            <small>{popisTelefonu(zive, l.telefonyAzPoSchvaleni)}</small>
          </Dlazdice>
        )}
        {vPoradi && rok && (
          <Dlazdice nadpis={`V poháru ${rok}`} ikona="pohar">
            <b>{jela > 0 ? `${vPoradi.poradi}. místo` : "zatím nejela"}</b>
            <small>
              {jela} z {regat} regat · body zůstávají lodi
            </small>
          </Dlazdice>
        )}
      </div>

      <VystaveneQr lodNazev={l.nazev} plachta={l.cisloPlachty} kod={kod} qr={qr} klic={klic} qrKlice={qrKlice} />

      {zadosti.length > 0 && (
        <>
          <h3>Chtějí jezdit s tebou</h3>
          <ul className="seznam">
            {zadosti.map((z) => (
              <li key={z.id}>
                <b>{z.kdo}</b>
                {z.poznamka && <span className="detail"> {z.poznamka}</span>}
                <span className="detail"> požádal {datumClanku(z.podanV)}</span>
                <span className="radkove">
                  <form action={rozhodniNarokAkce} className="radkove">
                    <input type="hidden" name="lod" value={l.lodId} />
                    <input type="hidden" name="narok" value={z.id} />
                    <input type="hidden" name="prijmout" value="ano" />
                    <button type="submit">Přijmout do posádky</button>
                  </form>
                  <form action={rozhodniNarokAkce} className="radkove">
                    <input type="hidden" name="lod" value={l.lodId} />
                    <input type="hidden" name="narok" value={z.id} />
                    <input type="hidden" name="prijmout" value="ne" />
                    <button type="submit" className="druhotne">
                      Zamítnout
                    </button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="ml-ukony">
        {dalsi && serie && (
          <Link className="rz-btn" href={`/serie/${serie}/zavody/${dalsi.slug}/prihlaska?lod=${l.lodId}`}>
            Přihlásit na {dalsi.nazev}
          </Link>
        )}
        {upravit && serie && nejblizsi && (
          <Link className="rz-btn sek" href={`/serie/${serie}/zavody/${nejblizsi.slug}/prihlaska?lod=${l.lodId}`}>
            Upravit přihlášku
          </Link>
        )}
        {spravujeLod && (
          <details className="ml-ukon">
            <summary className="rz-btn sek">
              <I n="qr" /> Přidat do posádky (QR)
            </summary>
            <form action={vystavKodAkce} className="formular">
              <input type="hidden" name="lod" value={l.lodId} />
              <p className="poznamka">Jezdí s lodí pravidelně, uvidí ji u sebe v appce.</p>
              {/* Strop nových účtů z kódu (konzilium vstup návštěvníka, ZAVER
                  bod 4). Kdo účet má, se přidá vždycky; strop hlídá jen
                  účty, které z kódu vzniknou. Nové účty pak kapitán vidí
                  v posádce a může je odebrat. */}
              <label>
                Kolik z nich si s kódem do posádky založí účet
                <select name="uctu" defaultValue="1">
                  <option value="0">nikdo, všichni účet mají</option>
                  <option value="1">jeden</option>
                  <option value="2">dva</option>
                  <option value="3">tři</option>
                  <option value="4">čtyři</option>
                  <option value="5">pět</option>
                </select>
              </label>
              <button type="submit">Ukázat kód do posádky</button>
            </form>
          </details>
        )}
        {smiKlice && !l.telefonyAzPoSchvaleni && (
          <details className="ml-ukon">
            <summary className="rz-btn sek">
              <I n="telefon" /> {TELEFON_NA_LOD}
            </summary>
            <form action={pozviKlicemAkce} className="formular">
              <input type="hidden" name="lod" value={l.lodId} />
              <p className="poznamka">Jede jen jednu regatu, nebo jen poveze telefon s polohou.</p>
              <label>
                Čí telefon to je <span className="poznamka">(nepovinné)</span>
                <input type="text" name="jmeno" maxLength={60} placeholder="třeba Honza" />
              </label>
              <button type="submit">{UKAZAT_QR_PRO_TELEFON}</button>
            </form>
          </details>
        )}
      </div>

      <details className="ml-lide">
        <summary>{POSADKA_A_TELEFONY}: kdo a co</summary>
        {!spravujeLod ? (
          <p className="prazdno">
            Kdo s lodí jezdí, vidí kapitán a majitel. Ty jsi posádka —{" "}
            <Link href="/napoveda#role">co která role smí</Link>.
          </p>
        ) : pripojeni.length === 0 && zive.length === 0 ? (
          <p className="prazdno">Zatím nikdo. Přidej posádku níž.</p>
        ) : (
          <ul className="seznam">
            {pripojeni.map((p) => (
              <li key={`u${p.id}`}>
                {p.kdo} <span className="stitek">{NAZEV_ROLE[p.role]}</span>
                <span className="detail"> vidí loď v appce · od {datumClanku(p.vzniklaV)}</span>
                {/* Výjimka v rozbalení, červená až ve druhém klepnutí. */}
                <DruheKlepnuti
                  shrnuti="Odebrat…"
                  veta={`${p.kdo} už nebude v posádce lodi ${l.nazev} a neuvidí ji v Mých lodích. Telefon, který případně veze, vysílá polohu za loď dál, dokud ho neodebereš zvlášť. Zpátky ho vrátí jen nový kód do posádky.`}
                  tlacitko={`Opravdu odebrat ${p.kdo} od lodi ${l.nazev}`}
                  akce={odeberAkce}
                >
                  <input type="hidden" name="lod" value={l.lodId} />
                  <input type="hidden" name="vazba" value={p.id} />
                </DruheKlepnuti>
              </li>
            ))}
            {zive.map((k) => (
              <li key={`t${k.id}`}>
                {k.jmeno ?? `Telefon ${k.id}`}{" "}
                <span className="stitek">telefon</span>
                {/* Štítek nese jen druh věci, stav je údaj (ZAVER krok 0). */}
                <span className="detail">
                  {!k.sleduje && " · nevysílá polohu"}
                  {k.posledniPouzitiV
                    ? ` · poloha naposled ${datumClanku(k.posledniPouzitiV)}`
                    : " · zatím se neozval"}
                </span>
                {vede && (
                  <details className="vyjimky">
                    <summary>Další…</summary>
                    <form action={prepniSledovaniAkce} className="radkove">
                      <input type="hidden" name="lod" value={l.lodId} />
                      <input type="hidden" name="klic" value={k.id} />
                      <input type="hidden" name="sleduje" value={k.sleduje ? "ne" : "ano"} />
                      <button type="submit">
                        {k.sleduje ? "Vypnout vysílání polohy" : "Zapnout vysílání polohy"}
                      </button>
                    </form>
                    <DruheKlepnuti
                      shrnuti="Odebrat telefon…"
                      veta="Odebraný telefon už nic nedopošle, ani to, co má rozdělané. Vypnout vysílání polohy jde vrátit, odebrat ne."
                      tlacitko={`Opravdu odebrat ${k.jmeno ?? "telefon"}`}
                      akce={odeberKlicAkce}
                    >
                      <input type="hidden" name="lod" value={l.lodId} />
                      <input type="hidden" name="klic" value={k.id} />
                    </DruheKlepnuti>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </details>
    </>
  );
}

function Dlazdice({ nadpis, ikona, children }: { nadpis: string; ikona: Ikona; children: ReactNode }) {
  return (
    <div className="ml-dl">
      <h3>
        <I n={ikona} /> {nadpis}
      </h3>
      {children}
    </div>
  );
}

/** Piktogram za kus: plné jedou nebo vysílají, obrysem ostatní. Počet nese nadpis. */
function Rada({ n, plnych, celkem }: { n: Ikona; plnych: number; celkem: number }) {
  if (celkem === 0) return null;
  return (
    <span className="ml-rada" aria-hidden="true">
      {Array.from({ length: celkem }, (_, i) => (
        <I key={i} n={n} className={i < plnych ? "plna" : undefined} />
      ))}
    </span>
  );
}

function popisTelefonu(zive: readonly Klic[], azPoSchvaleni: boolean) {
  if (zive.length === 0) return azPoSchvaleni ? "přidáš je po schválení lodi" : "loď nikdo na mapě neuvidí";
  const vysila = zive.filter((k) => k.sleduje).length;
  return vysila === zive.length ? `${vysila === 1 ? "vysílá" : "vysílají"} polohu za loď` : `polohu vysílá ${vysila} z ${zive.length}`;
}

/**
 * Vystavený kód do posádky nebo QR pro telefon. Každý výsledek má vlastní
 * nadpis a platnost stojí uvnitř rámečku QR, ať se dostane i na snímek do
 * skupiny (konzilium posadky-ergonomie, ZAVER bod 7, 8-pr).
 */
function VystaveneQr({
  lodNazev,
  plachta,
  kod,
  qr,
  klic,
  qrKlice,
}: {
  lodNazev: string;
  plachta?: string | null;
  kod?: string;
  qr: string | null;
  klic?: string;
  qrKlice: string | null;
}) {
  const lodNaQr = `loď ${lodNazev}${plachta ? ` · ${plachta}` : ""}`;
  if (qr && kod)
    return (
      <>
        <h3>{KOD_DO_POSADKY}</h3>
        <p>
          Ukaž tohle tomu, kdo s tebou jezdí pravidelně: načte QR foťákem, nebo opíše kód do
          posádky.
        </p>
        <p className="kod-velky">{kod}</p>
        <div className="qr s-pruhem">
          {/* SVG z knihovny, kreslí se na serveru a nikam se neposílá. */}
          <div dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="qr-pruh">
            {lodNaQr}
            <br />
            přidá do stálé posádky
            <br />
            platí čtvrt hodiny · pro víc lidí
          </p>
        </div>
        <p className="poznamka">
          Kdo ho zadá, je ve stálé posádce a uvidí loď u sebe v appce. Na jednu regatu ukaž radši
          QR pro telefon.
        </p>
      </>
    );
  if (qrKlice && klic)
    return (
      <>
        <h3>{TELEFON_NA_LOD}</h3>
        <p>Ať si to načte foťákem v telefonu, který poveze.</p>
        <div className="qr s-pruhem">
          <div dangerouslySetInnerHTML={{ __html: qrKlice }} />
          <p className="qr-pruh">
            {lodNaQr}
            <br />
            telefon bude vysílat za tuhle loď
            <br />
            pro 1 telefon · platí 48 hodin
          </p>
        </div>
        <p className="poznamka">
          Účet k tomu nepotřebuje. Kdo appku nemá, dostane po načtení návod, kde ji vzít.
        </p>
      </>
    );
  return null;
}
