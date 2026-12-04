import type { Boje } from "@/lib/boje";
import type { Ukon } from "@/lib/ukony";
import {
  NAZVY_DRUHU_STARTU,
  NAZVY_SMERU,
  NAZVY_STRAN,
  POZNAMKA_NEJVIC,
  SMERY,
  dvaBody,
  nazevStrany,
  nazevTypu,
  stranaPatri,
  type DruhStartu,
  type Prvek,
  type StranaPrvku,
} from "@/lib/trat";
import { ObsahRadky, type PrvekVRadce } from "@/app/radka-prvku";
import {
  dvoukonec,
  jmenoPrvku,
  predpisPrvku,
  radkyPrvku,
  type RadkaPrvku,
} from "@/lib/radka-trati";
import { ZavriMimo } from "@/app/zavri-mimo";
import { ZnackaNaTrati } from "./znacka-na-trati";
import {
  odeberPrvekAkce,
  presunPrvekAkce,
  upravPrvekAkce,
  odvolejUkonAkce,
  vyhlasUkonAkce,
  zkratTratAkce,
  zopakujPrvekAkce,
  zrusZkraceniAkce,
} from "./akce";

/**
 * Prvky trati: start, cíl, otočná a průjezdní bóje, brána, odskok
 * a otočná zóna.
 *
 * <b>Tohle je to, co mapce chybělo.</b> Dokud prvek neexistoval, dvě bóje
 * tvořící start žily jen v hlavě pořadatele a v názvu („start levý",
 * „start pravý"), takže mapka kreslila start jako nohu trati.
 *
 * <b>Seznam, ne formulář</b> (Filip, 11. 10. 2026: *„čekal bych, že zde
 * bude list umístěných prvků, které třeba budu moci posouvat jako prvky
 * trasy v navigaci… ten list by mohl být kompaktní a vpravo by mohla být
 * možnost rozbalit detail a upravit"*). Řádek je jedna věta: tvar, číslo,
 * co to je a kterou značkou. Všechno ostatní — úprava předpisu, posun,
 * opakovaný průjezd, smazání — je až v detailu, který se rozklepne.
 *
 * <b>Ikonka je tentýž tvar, jaký je na mapě</b> (Filip, 9. 10. 2026:
 * *„ať je to veselejší a přehlednější"*), a odkaz „na mapě" skočí na
 * tutéž značku dole v mapce a obkrouží ji. Seznam a mapa tím mluví
 * stejně.
 *
 * <b>Prvek se tu nezakládá.</b> Od #208 to dělá průvodce „Postavit
 * prvek" výš na stránce; starý formulář pod seznamem tu zůstal a Filip
 * dvakrát hlásil, že neví, co edituje. Dvě cesty k témuž nejsou výběr,
 * jen nejistota.
 */
export function PrvkyTrati({
  serie,
  zavod,
  prvky,
  boje,
  zamceno,
  tratId,
  smiZkratit,
  zkraceniU,
  otevrit,
  rozjizdka,
  ukony,
  otevritPoradi = false,
}: {
  serie: string;
  zavod: string;
  prvky: Prvek[];
  /** Po posunu z rozbalovače „Změnit pořadí" se rozbalí znovu. */
  otevritPoradi?: boolean;
  boje: Boje[];
  zamceno: boolean;
  /** Trať, které prvky patří. Potřebné pro zkrácení. */
  tratId?: number;
  /** Smí přihlášený zkracovat? Rozhodne server, obrazovka jen nenabízí. */
  smiZkratit?: boolean;
  /** Prvek, u kterého je teď cíl. */
  zkraceniU?: number | null;
  /** Který detail má být po návratu z akce rozbalený. */
  otevrit?: number;
  /**
   * Číslo rozjížďky, které trať patří. Bez něj se úkony za jízdy
   * nevyhlašují — platí pro rozjížďku, ne pro závod.
   */
  rozjizdka?: number | null;
  /** Co už komise v téhle rozjížďce vyhlásila. `null` je výpadek. */
  ukony?: Ukon[] | null;
}) {
  // Vyhlašovat se smí za týchž podmínek jako zkracovat: rozhodčí a běžící
  // rozjížďka. Obrazovka to jen nenabízí; rozhoduje server.
  const smiVyhlasit = Boolean(smiZkratit && rozjizdka);
  // <b>Řádka = věc ve vodě</b> (varianta A z appky, Filip, 4. 12. 2026).
  // Start a cíl na týchž bójích a otočná objížděná dvakrát jsou jedna
  // řádka; akce zůstávají na prvku, takže detail řádky ukáže každý její
  // průjezd zvlášť, se všemi úkony, které měl.
  const radky = radkyPrvku(prvky, (k) => k.id);
  const otevrena = otevrit !== undefined
    ? radky.find((r) => r.clenove.some((p) => p.id === otevrit))?.klic
    : undefined;
  return (
    <section className="prvky-trati" aria-labelledby="prvky-nadpis">
      <h2 id="prvky-nadpis">Prvky trati</h2>

      {prvky.length === 0 ? (
        <p className="prazdno">
          Zatím žádné. Bóje samy netvoří trať — teprve prvek řekne, která se
          objíždí, kterou se projíždí a která dvojice tvoří start, bránu
          nebo cíl. Postav ho průvodcem výš.
        </p>
      ) : (
        <>
          {/* <b>Pořadí se mění v režimu, ne v řádce</b> (appka, video Filipa
              4. 12. 2026). Řádka je po bójích, takže šipka u „1. start ·
              5. cíl" by nevěděla, který průjezd posunout; tady je řádek
              průjezd sám, číslovaný jako na mapce. Bez javascriptu jako
              rozbalovač; po posunu se otevře znovu (`poradi=1`). Tytéž
              šipky jsou dál i v detailu prvku. */}
          {!zamceno && prvky.length > 1 && (
            <details className="zmenit-poradi" open={otevritPoradi}>
              <summary>↑↓ Změnit pořadí</summary>
              <ol className="poradi-prujezdu">
                {prvky.map((p, i) => (
                  <li key={p.id}>
                    <span className="nadpis-radky">
                      {p.poradi}. {jmenoPrvku(p)}
                    </span>
                    <span className="podtitul-radky">{predpisPrvku(p.typ, p.strana)}</span>
                    <PresunRadkem
                      serie={serie}
                      zavod={zavod}
                      prvek={p.id}
                      jmeno={`${p.poradi}. ${jmenoPrvku(p)}`}
                      tratId={tratId}
                      prvni={i === 0}
                      posledni={i === prvky.length - 1}
                    />
                  </li>
                ))}
              </ol>
            </details>
          )}

          <ul className="seznam-prvku radky-a">
            {radky.map((r) => {
              const chybiKonec = r.clenove.some((p) => dvoukonec(p.typ) && !p.b);
              const zkraceno = r.clenove.find((p) => p.id === zkraceniU);
              const poznamky = r.clenove.filter((p) => p.poznamka);
              return (
                <li key={r.klic}>
                  {/* <b>Celý řádek je `summary`</b> (Filip, 15. 10. 2026)
                      a akordeon dělá `name` na `details` sám, bez
                      javascriptu. `ZavriMimo` přidává zavření klepnutím
                      jinam a Escapem. Výběr na mapce je v detailu
                      („Ukázat v mapce"), u každého průjezdu zvlášť. */}
                  <details className="prvek" name="prvek-trati" open={otevrena === r.klic}>
                    <ZavriMimo />
                    <summary className="shrnuti-prvku">
                      <ObsahRadky
                        radka={radkaProObsah(r, boje)}
                        stav={!zamceno && chybiKonec ? "chybí druhý konec" : null}
                        doplnek={
                          <>
                            {poznamky.map((p) => (
                              <span key={p.id} className="jak-to-jet">
                                {r.clenove.length > 1 ? `${p.poradi}. ` : ""}
                                {p.poznamka}
                              </span>
                            ))}
                            {zkraceno && (
                              <span className="stitek zkraceno">
                                {r.clenove.length > 1 ? `${zkraceno.poradi}. ` : ""}tady je cíl
                              </span>
                            )}
                          </>
                        }
                        vpravo={<NahledFotky prvek={r.clenove[0]} boje={boje} />}
                      />
                    </summary>

                    {r.clenove.map((p) => {
                      const i = prvky.indexOf(p);
                      return (
                        <div className="prujezd" key={p.id}>
                          {r.clenove.length > 1 && (
                            <h3 className="nadpis-prujezdu">
                              {p.poradi}. {jmenoPrvku(p)}
                            </h3>
                          )}
                          <DetailPrvku
                            serie={serie}
                            zavod={zavod}
                            prvek={p}
                            prvky={prvky}
                            boje={boje}
                            zamceno={zamceno}
                            tratId={tratId}
                            prvni={i === 0}
                            posledni={i === prvky.length - 1}
                          />

                          {/* Zkrácení je úkon rozhodčího za jízdy, ne úprava
                              předpisu — proto je <b>mimo</b> panel úprav a nabízí
                              se i na zamčené trati. Tlačítko na prvku, u kterého
                              má být cíl; u posledního ne, tam cíl je. */}
                          {smiVyhlasit && (
                            <UkonyPrvku
                              serie={serie}
                              zavod={zavod}
                              rozjizdka={rozjizdka!}
                              tratId={tratId}
                              prvek={p.id}
                              ukony={(ukony ?? []).filter((u) => u.prvekId === p.id)}
                            />
                          )}

                          {smiZkratit && tratId && i < prvky.length - 1 && (
                            <form action={zkratTratAkce} className="formular radkove zkratit">
                              <input type="hidden" name="serie" value={serie} />
                              <input type="hidden" name="zavod" value={zavod} />
                              <input type="hidden" name="trat" value={tratId} />
                              <input type="hidden" name="prvek" value={p.id} />
                              <button type="submit">
                                {zkraceniU === p.id ? "Zkráceno tady" : "Zkrátit sem"}
                              </button>
                            </form>
                          )}
                        </div>
                      );
                    })}
                  </details>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <BojeMimoPrvky
        serie={serie}
        zavod={zavod}
        prvky={prvky}
        boje={boje}
        zamceno={zamceno}
      />

      {zkraceniU && tratId && smiZkratit && (
        <form action={zrusZkraceniAkce} className="formular radkove">
          <input type="hidden" name="serie" value={serie} />
          <input type="hidden" name="zavod" value={zavod} />
          <input type="hidden" name="trat" value={tratId} />
          <button type="submit">Zrušit zkrácení — jede se celá</button>
        </form>
      )}

      {ukony === null && (
        <p className="poznamka">
          Co komise vyhlásila za jízdy, se teď nedaří načíst — co je níž u prvků,
          nemusí být všechno.
        </p>
      )}

      {zamceno && (
        <p className="poznamka">
          Trať je přijatá a zamčená, takže se prvky nemění. Prvek je rozhodnutí
          o trati — platí na něj tentýž zámek jako na pípnutí.
        </p>
      )}
    </section>
  );
}

/**
 * Detail prvku: <b>co se tu dá měnit, je jen předpis</b>. Jak to jet,
 * kterým bokem, kterým směrem se startuje — tedy to, co se rozhoduje až
 * na vodě. Které značky prvek tvoří a jakého je typu, se nemění: to je
 * jeho fyzika a stavěla se průvodcem.
 */
/**
 * Šipky pro posun jednoho průjezdu v rozbalovači „Změnit pořadí" — tvar
 * z režimu přerovnání v appce: <b>chybějící šipka chybí</b>, nezešedivuje
 * (první nahoru nemůže); v řádce zůstane jen místo, aby šipky stály pod
 * sebou. Každá nese ve jménu, co posouvá — v seznamu jsou jinak stejné.
 *
 * Tytéž akce zůstávají i v detailu — kdo tam je, nemusí řádek hledat.
 */
function PresunRadkem({
  serie,
  zavod,
  prvek,
  jmeno,
  tratId,
  prvni,
  posledni,
}: {
  serie: string;
  zavod: string;
  prvek: number;
  /** „3. brána" — do přístupného jména šipky. */
  jmeno: string;
  tratId?: number;
  prvni: boolean;
  posledni: boolean;
}) {
  const skryte = (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      <input type="hidden" name="prvek" value={prvek} />
      {tratId !== undefined && <input type="hidden" name="trat" value={tratId} />}
      <input type="hidden" name="zRadku" value="ano" />
    </>
  );

  return (
    <span className="presun-radkem">
      {prvni ? (
        <span className="misto-sipky" />
      ) : (
        <form action={presunPrvekAkce}>
          {skryte}
          <input type="hidden" name="smer" value="nahoru" />
          <button type="submit" title="Posunout výš" aria-label={`${jmeno} výš`}>
            ↑
          </button>
        </form>
      )}
      {posledni ? (
        <span className="misto-sipky" />
      ) : (
        <form action={presunPrvekAkce}>
          {skryte}
          <input type="hidden" name="smer" value="dolu" />
          <button type="submit" title="Posunout níž" aria-label={`${jmeno} níž`}>
            ↓
          </button>
        </form>
      )}
    </span>
  );
}

function DetailPrvku({
  serie,
  zavod,
  prvek,
  prvky,
  boje,
  zamceno,
  tratId,
  prvni,
  posledni,
}: {
  serie: string;
  zavod: string;
  prvek: Prvek;
  prvky: Prvek[];
  boje: Boje[];
  zamceno: boolean;
  /** Trať, do které prvek patří. */
  tratId?: number;
  prvni: boolean;
  posledni: boolean;
}) {
  const znacky = (
    <Znacky serie={serie} zavod={zavod} prvek={prvek} prvky={prvky} boje={boje} zamceno={zamceno} />
  );

  if (zamceno) {
    return (
      <div className="detail-prvku">
        <p className="poznamka">
          Trať je přijatá, takže se prvek nemění. Na změnu je přestavba.
        </p>
        {znacky}
      </div>
    );
  }

  const skryte = (
    <>
      <input type="hidden" name="serie" value={serie} />
      <input type="hidden" name="zavod" value={zavod} />
      <input type="hidden" name="prvek" value={prvek.id} />
      {/* Která trať. Bez toho čtou akce prvky z nejnovější a přečíslují
          cizí trať (Filip, 15. 10. 2026). */}
      {tratId && <input type="hidden" name="trat" value={tratId} />}
    </>
  );

  // Kolikrát se týmiž značkami projíždí. Rozhoduje to o tom, co udělá
  // „Odebrat": u jediného průjezdu se značky seberou i z vody, u druhého
  // zmizí jen ten průjezd.
  // Kolikrát se týmiž značkami projíždí. Rozhoduje to o tom, co udělá
  // „Odebrat": u jediného průjezdu se značky seberou i z vody, u druhého
  // zmizí jen ten průjezd.
  const prujezdu = prvky.filter(
    (p) => p.a.id === prvek.a.id && (p.b?.id ?? null) === (prvek.b?.id ?? null),
  ).length;

  return (
    <div className="detail-prvku">
      {/* <b>Akce navrch</b> (Filip, 15. 10. 2026: *„ty tlačítka projet
          jinak, nahoru, dolu a smazat dej hned navrch detailu"*). Dřív
          visely pod formulářem, takže se k nim muselo projít přes pole,
          která člověk měnit nechtěl. */}
      {/* Odkaz na mapku se sem přestěhoval z řádku: ten je teď `summary`
          a klepnutí do něj patří rozbalení. `:target` v mapce prvek
          obkrouží a prohlížeč k němu odroluje — žádný javascript. */}
      <p className="poznamka">
        <a href={`#prvek-${prvek.id}`}>Ukázat v mapce ↓</a>
      </p>

      <div className="akce-prvku">
        <form action={zopakujPrvekAkce}>
          {skryte}
          <button type="submit">Projet to znovu jinak</button>
        </form>

        <form action={presunPrvekAkce}>
          {skryte}
          <input type="hidden" name="smer" value="nahoru" />
          <button type="submit" disabled={prvni}>
            Posunout nahoru
          </button>
        </form>

        <form action={presunPrvekAkce}>
          {skryte}
          <input type="hidden" name="smer" value="dolu" />
          <button type="submit" disabled={posledni}>
            Posunout dolů
          </button>
        </form>

        {/* <b>Jedno tlačítko místo dvojice</b> (Filip tamtéž: *„Sebrat
            z vody a smazat prvek je stejné pro uživatele"*). Co udělá, se
            řekne rovnou na něm — rozdíl mezi „zmizí i z vody" a „zůstane,
            protože se tudy jede dvakrát" se nedá uhodnout z ničeho na
            obrazovce. */}
        <form action={odeberPrvekAkce}>
          {skryte}
          <button type="submit" className="nebezpecne">
            {prujezdu > 1 ? "Odebrat tenhle průjezd" : "Odebrat z trati i z vody"}
          </button>
        </form>
      </div>

      {/* <b>Dva taby místo jednoho dlouhého sloupce</b> (Filip, 15. 10.
          2026: *„aby toho nebylo na stránce moc najednou"*). Dělí se to
          podle toho, co se mění: kde ta věc stojí (Umístění), a jak se
          kolem ní jede (Typ prvku).

          Bez javascriptu, dvěma přepínači a CSS. `details` by z toho
          udělalo akordeon, kde jdou otevřít oba naráz — a to je zase ten
          dlouhý sloupec, kvůli kterému se taby dělaly. Přepínače musí
          v značce stát před panely, aby na ně šlo dosáhnout `~`. */}
      <div className="prvek-taby">
        <input
          type="radio"
          name={`tab-prvku-${prvek.id}`}
          id={`tab-${prvek.id}-umisteni`}
          defaultChecked
        />
        <input type="radio" name={`tab-prvku-${prvek.id}`} id={`tab-${prvek.id}-typ`} />

        <div className="zalozky">
          <label htmlFor={`tab-${prvek.id}-umisteni`}>Umístění</label>
          <label htmlFor={`tab-${prvek.id}-typ`}>Typ prvku</label>
        </div>

        <section className="panel">{znacky}</section>

        <section className="panel">
          <form action={upravPrvekAkce} className="formular">
            {skryte}

            <label>
              Jak to jet
              <input
                name="poznamka"
                defaultValue={prvek.poznamka ?? ""}
                maxLength={POZNAMKA_NEJVIC}
                placeholder="po proudu, pozor na mělčinu"
              />
              <span className="poznamka">
                Vidí to pořadatel i závodník. Na delší vysvětlení je plachetní
                směrnice.
              </span>
            </label>

            {stranaPatri(prvek.typ) && (
              <label>
                Kterým bokem se ponechává
                <select name="strana" defaultValue={prvek.strana ?? ""}>
                  <option value="">neuvedeno</option>
                  {(Object.keys(NAZVY_STRAN) as NonNullable<StranaPrvku>[]).map((s) => (
                    <option key={s} value={s}>
                      {NAZVY_STRAN[s]}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {/* <b>Směr má start i cíl</b>, protože obojí je linie a mapka
                u obou kreslí šipku. Pole tu navíc být musí: `upravPrvekAkce`
                čte `smer` z formuláře vždycky, takže bez něj by uložení
                poznámky u cíle šipku nenápadně smazalo. */}
            {(prvek.typ === "Start" || prvek.typ === "Cil") && (
              <label>
                {prvek.typ === "Start" ? "Startuje se" : "Proplouvá se"}
                <select name="smer" defaultValue={prvek.smer ?? ""}>
                  <option value="">neuvedeno</option>
                  {SMERY.map((s) => (
                    <option key={s} value={s}>
                      {NAZVY_SMERU[s]}
                    </option>
                  ))}
                </select>
                <span className="poznamka">
                  Podle toho mapka nakreslí šipku průjezdu. Bez směru ji kreslit
                  nemůže — vymyslela by si ho.
                </span>
              </label>
            )}

            {/* Druh vytyčení je jen startu: cíl se neotevírá za startovací lodí. */}
            {prvek.typ === "Start" && (
              <label>
                Čím je start vytyčený
                <select name="druhStartu" defaultValue={prvek.druhStartu ?? "PevnaLinie"}>
                  {(Object.keys(NAZVY_DRUHU_STARTU) as NonNullable<DruhStartu>[]).map((d) => (
                    <option key={d} value={d}>
                      {NAZVY_DRUHU_STARTU[d]}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="tlacitka">
              <button type="submit">Uložit</button>
            </div>
          </form>

          <p className="poznamka">
            <b>Projet to znovu jinak</b> přidá na konec trati další průjezd
            týchž značek. Fyzika prvku je už daná, takže se u nového dopisuje
            jen to, jak se jede.
          </p>
        </section>
      </div>
    </div>
  );
}

/**
 * Značky, ze kterých je prvek složený — a co se s nimi dá udělat
 * (Filip, 11. 10. 2026: *„až v detailu dej možnost takové editace, přidat
 * fotku, sebrat z vody nebo přenastavit"*). Dřív se za tím muselo scrollovat
 * pod mapku a hledat tutéž bóji podle jména.
 *
 * <b>Je to tatáž komponenta jako v seznamu pod mapkou</b>, ne druhá
 * podobná: fotka nahraná odsud i odtamtud je tatáž fotka u téže bóje.
 *
 * <b>Když značku používá víc prvků, řekne se to.</b> Sebrání je údaj
 * o bóji, ne o prvku — bóje je buď ve vodě, nebo ne. Ze seznamu by to
 * vypadalo, že se seznam týká jen tohohle průjezdu, a to je přesně ta
 * záměna, kvůli které prvky vznikly.
 */
function Znacky({
  serie,
  zavod,
  prvek,
  prvky,
  boje,
  zamceno,
}: {
  serie: string;
  zavod: string;
  prvek: Prvek;
  prvky: Prvek[];
  boje: Boje[];
  zamceno: boolean;
}) {
  const konce = [prvek.a, ...(prvek.b ? [prvek.b] : [])];
  const nalezene = konce
    .map((k) => boje.find((b) => b.id === k.id))
    .filter((b): b is Boje => b !== undefined);
  if (nalezene.length === 0) return null;

  return (
    <div className="znacky-prvku">
      <h3>{nalezene.length === 1 ? "Značka prvku" : "Značky prvku"}</h3>

      {/* <b>U dvou značek se ukazuje jedna</b> (Filip, 15. 10. 2026:
          *„v případě dvojznačkového dej přepínač toho, jestli editujeme
          levou, nebo pravou stranu, aby toho nebylo na stránce moc
          najednou"*). Obě pod sebou znamenaly dvě sady fotek, souřadnic
          a odkazů naráz — a pořadatel mění vždycky jen jednu.

          Přepínač nese <b>jména těch značek</b>, ne „levá" a „pravá":
          v seznamu i na mapě se jmenují „start u plavidla" a „start
          u bóje", takže jména jsou to jediné, co sedí na obojí. Levá
          a pravá by navíc u brány nebyly pravda — směr se u ní neukládá
          (nález J6). */}
      {nalezene.length === 2 && (
        <div className="volba-znacky">
          {nalezene.map((b, i) => (
            <span key={b.id}>
              <input
                type="radio"
                name={`znacka-prvku-${prvek.id}`}
                id={`znacka-${prvek.id}-${b.id}`}
                defaultChecked={i === 0}
              />
              <label htmlFor={`znacka-${prvek.id}-${b.id}`}>{b.nazev}</label>
            </span>
          ))}
        </div>
      )}

      <ul className={`seznam${nalezene.length === 2 ? " jen-vybrana" : ""}`}>
        {nalezene.map((b) => {
          const jinde = prvky.filter(
            (p) => p.id !== prvek.id && (p.a.id === b.id || p.b?.id === b.id),
          );
          return (
            <li key={b.id}>
              {/* Bez sebrání: to je o kus níž nad celým prvkem. */}
              <ZnackaNaTrati
                boje={b}
                serie={serie}
                zavod={zavod}
                zamceno={zamceno}
                bezSebrani
              />
              {jinde.length > 0 && (
                <p className="poznamka">
                  Tatáž značka je i v prvku{" "}
                  {jinde.map((p) => `${p.poradi}. ${nazevTypu(p.typ)}`).join(", ")}. Sebrání
                  a přenastavení platí pro všechny — bóje je buď ve vodě, nebo ne.
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {/* <b>„Sebrat z vody" tady bývalo</b> a od 15. 10. 2026 není
          (Filip: *„Sebrat z vody i s tím panelem odstraň"*). Prvek se
          odebírá jedním tlačítkem nahoře, které bóje sebere samo —
          dvě tlačítka na dvou místech nutila rozmýšlet rozdíl mezi
          zápisem o trati a zápisem o bóji. */}
    </div>
  );
}

/**
 * Bóje, která na vodě stojí, ale žádný prvek ji nepoužívá.
 *
 * <b>Ticho je tady past.</b> Pípnutá bóje se pořadateli ukazuje v seznamu
 * „Co stojí na trati", takže vypadá hotově — ale mapka a veřejná stránka
 * kreslí podle prvků, takže se venku neobjeví. Rozdíl mezi „stojí na vodě"
 * a „je součástí trati" nikde jinde vidět není.
 *
 * <para>
 * Neříká se tomu chyba: zbylá bóje po přestavbě nebo bóje k něčemu jinému
 * je legitimní. Jen ať je vidět, že se o ní venku neví.
 * </para>
 */
function BojeMimoPrvky({
  serie,
  zavod,
  prvky,
  boje,
  zamceno,
}: {
  serie: string;
  zavod: string;
  prvky: Prvek[];
  boje: Boje[];
  zamceno: boolean;
}) {
  // Při prázdném seznamu to už říká prázdný stav výš; dvě hlášky o tomtéž
  // jen zabírají obrazovku.
  if (prvky.length === 0) return null;

  const vPrvcich = new Set(prvky.flatMap((p) => [p.a.id, ...(p.b ? [p.b.id] : [])]));
  const mimo = boje.filter((b) => !vPrvcich.has(b.id));
  if (mimo.length === 0) return null;

  return (
    <div className="boje-mimo">
      <p className="hlaska" role="status">
        <b>
          {mimo.length === 1
            ? "Jedna bóje stojí mimo trať"
            : `${mimo.length} bóje stojí mimo trať`}
          :
        </b>{" "}
        {mimo.map((b) => b.nazev).join(", ")}. Na vodě {mimo.length === 1 ? "je" : "jsou"}, ale
        žádný prvek {mimo.length === 1 ? "ji" : "je"} nepoužívá — na mapce trati a na veřejné
        stránce proto {mimo.length === 1 ? "nebude" : "nebudou"}.{" "}
        {zamceno
          ? "Trať je přijatá, takže se to teď nespraví; pokud to tak být nemá, je to přestavba."
          : mimo.length === 1
            ? "Udělej z ní prvek, nebo ji seber."
            : "Udělej z nich prvky, nebo je seber."}
      </p>

      {/* <b>A tady je to místo, kde se to dá udělat.</b> Dokud byl pod
          mapkou seznam všech bójí, vedla k takové bóji cesta přes něj;
          ten seznam je od 12. 10. 2026 pryč jako zbytečný (Filip:
          *„pod mapkou je stále seznam prvků trati a ten je
          zbytečný/matoucí"*). Bez tohohle by zbyla rada bez místa, kde ji
          splnit — a zrovna bóje mimo prvky žádný detail prvku nemá. */}
      <details className="jine-boje">
        <summary>
          {mimo.length === 1 ? "Ukázat tu bóji" : `Ukázat ty ${mimo.length} bóje`}
        </summary>
        <ul className="seznam">
          {mimo.map((b) => (
            <li key={b.id}>
              <ZnackaNaTrati boje={b} serie={serie} zavod={zavod} zamceno={zamceno} />
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

/**
 * Řádka pro společný obsah se značkami, jak vypadají na vodě.
 *
 * <b>Barvu a tvar bere z bóje</b>, když ji stránka má — je to tentýž
 * zdroj, ze kterého kreslí mapka; konec prvku je nese taky, takže je
 * záloha pro bóji, která v seznamu chybí.
 */
function radkaProObsah(r: RadkaPrvku<Prvek>, boje: Boje[]): RadkaPrvku<PrvekVRadce> {
  const konec = (k: Prvek["a"]) => {
    const b = boje.find((x) => x.id === k.id);
    return {
      nazev: k.nazev,
      barva: b?.barva ?? k.barva,
      tvar: b?.tvar ?? k.tvar,
      znaceni: b?.znaceni ?? k.znaceni,
    };
  };
  return {
    klic: r.klic,
    clenove: r.clenove.map((p) => ({
      poradi: p.poradi,
      typ: p.typ,
      strana: p.strana,
      a: konec(p.a),
      b: p.b ? konec(p.b) : null,
    })),
  };
}

/**
 * Náhled fotky vpravo v řádku, <b>když nějaká je</b> (Filip, 15. 10.
 * 2026; v appce totéž od 4. 12.). Bere první fotku kterékoli značky:
 * v řádku jde o to, že fotka existuje — všechny jsou v detailu.
 *
 * <b>Je to odkaz na velkou fotku</b>, jako klepnutí na náhled v appce.
 * Odkaz uvnitř `summary` prohlížeč nebere jako rozbalení, takže zbytek
 * řádky dál otevírá detail.
 */
function NahledFotky({ prvek, boje }: { prvek: Prvek; boje: Boje[] }) {
  const fotka = [prvek.a, ...(prvek.b ? [prvek.b] : [])]
    .map((k) => boje.find((b) => b.id === k.id))
    .flatMap((b) => b?.fotky ?? [])[0];
  if (!fotka) return null;

  return (
    <a
      className="nahled-fotky"
      href={fotka.velky}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Fotka: ${prvek.a.nazev}${prvek.b ? ` – ${prvek.b.nazev}` : ""}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={fotka.nahled} alt="" width={44} height={44} loading="lazy" />
    </a>
  );
}

/** Jak se o úkonu mluví v zápisu. */
const NAZVY_UKONU: Record<string, string> = {
  ZmenaUseku: "změna úseku",
  ChybejiciZnacka: "chybějící značka",
};

const NAZVY_DELKY: Record<string, string> = {
  Prodlouzeno: "delší",
  Zkraceno: "kratší",
};

/**
 * Co komise vyhlašuje u jednoho prvku za jízdy — a co už vyhlásila.
 *
 * <b>Trať se tím nemění</b> (Filip, 28. 10. 2026). Je to rozhodnutí nad
 * přijatou tratí, které platí pro rozjížďku, co se zrovna jede, a proto
 * stojí vedle zkrácení: tytéž meze, týž okamžik, týž člověk.
 */
function UkonyPrvku({
  serie,
  zavod,
  rozjizdka,
  tratId,
  prvek,
  ukony,
}: {
  serie: string;
  zavod: string;
  rozjizdka: number;
  tratId?: number;
  prvek: number;
  ukony: Ukon[];
}) {
  return (
    <div className="ukony-prvku">
      {ukony.length > 0 && (
        <ul className="ukony-vyhlasene">
          {ukony.map((u) => (
            <li key={u.id}>
              <span className="ukon-vlajka" aria-hidden="true">
                {u.vlajka}
              </span>
              <span>
                {NAZVY_UKONU[u.druh] ?? u.druh}
                {u.kurz !== null && u.kurz !== undefined && <> — kurz {u.kurz}°</>}
                {u.delka !== "Beze" && <> — {NAZVY_DELKY[u.delka] ?? u.delka}</>}
                {u.poznamka && <> — {u.poznamka}</>}
              </span>
              <form action={odvolejUkonAkce} className="formular radkove">
                <input type="hidden" name="serie" value={serie} />
                <input type="hidden" name="zavod" value={zavod} />
                <input type="hidden" name="rozjizdka" value={rozjizdka} />
                {tratId && <input type="hidden" name="trat" value={tratId} />}
                <input type="hidden" name="ukon" value={u.id} />
                <button type="submit">Odvolat</button>
              </form>
            </li>
          ))}
        </ul>
      )}

      {/* Dva formuláře, ne jeden s přepínačem: každý úkon se vyhlašuje
          jiným znamením a chce jiné údaje, a na vodě se klepe jednou. */}
      <form action={vyhlasUkonAkce} className="formular radkove ukon-zmena">
        <input type="hidden" name="serie" value={serie} />
        <input type="hidden" name="zavod" value={zavod} />
        <input type="hidden" name="rozjizdka" value={rozjizdka} />
        <input type="hidden" name="prvek" value={prvek} />
        {tratId && <input type="hidden" name="trat" value={tratId} />}
        <input type="hidden" name="druh" value="ZmenaUseku" />
        <label>
          kurz
          <input type="number" name="kurz" min={0} max={359} inputMode="numeric" />
        </label>
        <label>
          délka
          <select name="delka" defaultValue="Beze">
            <option value="Beze">beze změny</option>
            <option value="Prodlouzeno">delší</option>
            <option value="Zkraceno">kratší</option>
          </select>
        </label>
        <button type="submit">Změnit úsek (C)</button>
      </form>

      <form action={vyhlasUkonAkce} className="formular radkove ukon-znacka">
        <input type="hidden" name="serie" value={serie} />
        <input type="hidden" name="zavod" value={zavod} />
        <input type="hidden" name="rozjizdka" value={rozjizdka} />
        <input type="hidden" name="prvek" value={prvek} />
        {tratId && <input type="hidden" name="trat" value={tratId} />}
        <input type="hidden" name="druh" value="ChybejiciZnacka" />
        <label>
          čím
          <input type="text" name="poznamka" maxLength={200} placeholder="doprovodný člun" />
        </label>
        <button type="submit">Značka chybí (M)</button>
      </form>
    </div>
  );
}
