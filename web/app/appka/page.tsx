import Link from "next/link";
import QRCode from "qrcode";
import { Boky } from "@/app/boky";

// Stránky stojí na databázi, ne na obsahu známém v době buildu.
export const dynamic = "force-dynamic";

export const metadata = { title: "Appka" };

/**
 * Odkaz do Google Play. Z prostředí, protože **vzniká teprve v konzoli
 * Play** a dřív neexistuje: odkaz pro testery se objeví až u aplikace ve
 * stavu *Published*. Dokud je prázdný, stránka se chová jako dřív
 * a rozdává soubor.
 *
 * <b>Proč je Play lepší cesta než soubor.</b> Aktualizace po síti nese jen
 * JavaScript; nativní část (oprávnění, SDK) vyměnit neumí. Appka z Play ji
 * vymění sama, appka ze souboru čeká, až jí někdo pošle nový odkaz —
 * a do té doby tiše nedostává ani novinky, protože se posunul otisk.
 */
const PLAY = process.env.PLAY_URL;

/**
 * Adresa souboru ke stažení. Z prostředí schválně: **každý build appky má
 * jinou adresu**, takže napsaná v kódu by znamenala nasazení webu po každém
 * buildu. Takhle se mění jeden řádek v compose.
 */
const APK = process.env.APK_URL;

/**
 * Co ta adresa rozdává: číslo buildu a den vydání. Z prostředí z téhož
 * důvodu jako adresa — a <b>ne z `app/vydane-apk.json`</b>, ačkoliv je
 * tam taky: obraz webu se staví jen z `web/`, takže ten soubor v něm
 * není. Rozchod obou míst hlásí CI.
 */
const VERZE = process.env.APK_VERZE;
const VYDANO = process.env.APK_VYDANO;

/** Den vydání česky. Nesmyslné datum se neukazuje, než aby lhalo. */
function den(iso: string | undefined) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString("cs-CZ", { day: "numeric", month: "long", year: "numeric" });
}

export default async function Appka() {
  // QR vede tam, kam má vést instalace: do Play, když ho máme, jinak na
  // soubor. Kreslí se na serveru z téže adresy jako odkaz vedle, ať se ty
  // dvě věci nemohou rozejít. Na počítači je to jediný pohodlný způsob,
  // jak appku dostat do telefonu.
  const cil = PLAY || APK;
  const qr = cil ? await QRCode.toString(cil, { type: "svg", margin: 0 }) : null;

  return (
    <Boky>
      <h1>Appka</h1>
      {/* Texty jsou zkrácené na to, co člověk potřebuje k instalaci (Filip,
          9. 12. 2026: „dlouhá vysvětlení spíš pro analytika"). Proč Play
          a ne soubor, a proč zatím ne iPhone, stojí v komentářích výš
          a v docs/PLAN.md — ne na stránce. */}
      <p className="podtitulek">Výsledky, kalendář a pořadí v telefonu.</p>

      {!cil || !qr ? (
        <p className="prazdno">Appka zatím není ke stažení.</p>
      ) : (
        <div className="stahni">
          <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
          <div>
            {PLAY ? (
              <>
                <p>
                  <a className="tlacitko" href={PLAY}>
                    Nainstalovat z Google Play
                  </a>
                </p>
                <p className="poznamka" style={{ marginTop: "0.75rem" }}>
                  Aktualizace pak přicházejí samy. Appka je zatím v testování —
                  kdyby odkaz neplatil, napiš nám.
                </p>
              </>
            ) : (
              <>
                <p>
                  <a className="tlacitko" href={APK}>
                    Stáhnout pro Android
                  </a>
                </p>
                {/* Která verze se rozdává: bez toho nejde poznat, že je
                    venku novější build než ten v telefonu (appka svou verzi
                    ukazuje v Účtu). */}
                <p className="poznamka" style={{ marginTop: "0.75rem" }}>
                  {VERZE && (
                    <>
                      Build {VERZE}
                      {den(VYDANO) ? ` z ${den(VYDANO)}` : ""}.{" "}
                    </>
                  )}
                  Na Samsungu nejdřív vypni{" "}
                  <em>Nastavení → Zabezpečení a soukromí → Automatické blokování</em>.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {PLAY && APK && (
        <p className="poznamka">
          Telefon bez Googlu: <a href={APK}>soubor k instalaci</a>
          {VERZE ? ` (build ${VERZE})` : ""}. Aktualizace pak instaluješ ručně.
        </p>
      )}

      <h2>iPhone</h2>
      <p>
        Pro iPhone appka zatím není — na telefonu použij <Link href="/">web</Link>.
      </p>
    </Boky>
  );
}
