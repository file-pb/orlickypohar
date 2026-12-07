import Link from "next/link";
import { Boky } from "@/app/boky";
import { Drobecky } from "@/app/drobecky";
import { nactiSerie } from "@/lib/api";
import { lodeKVyberu } from "@/lib/pripojeni";
import { rozepsany } from "@/lib/kod-v-cookie";
import { maSezeni } from "@/lib/ja";
import { nactiZamluveni } from "@/lib/zamluveni";
import { pozadejAkce, pripojAkce } from "./akce";
import { KodZKotvy } from "./kod-z-kotvy";

// Odpověď závisí na tom, kdo se ptá. Statická být nesmí ani omylem.
export const dynamic = "force-dynamic";

export const metadata = { title: "Přidat se do posádky" };

type Parametry = {
  searchParams: Promise<{ kod?: string; chyba?: string; zadost?: string; krok?: string }>;
};

/**
 * Připojení k lodi kódem — cíl QR z papíru od pořadatele.
 *
 * <b>Stránka funguje i bez appky.</b> Kdo načte QR foťákem telefonu, skončí
 * tady v prohlížeči; kdo kód dostal na papíře, opíše ho do políčka. Appka
 * dělá totéž přes vlastní čtečku.
 *
 * Kód se předvyplní, ale nic se neodesílá samo: připojení k lodi je krok,
 * který má člověk potvrdit, ne něco, co se stane otevřením odkazu. Odkud
 * se vezme: z kotvy QR (`#kod=`, čte ji `KodZKotvy`), z cookie po chybě
 * nebo po přihlášení, a z `?kod=` jen kvůli starým odkazům — do adresy
 * ho od 6. 12. 2026 nic nepíše (`lib/kod-v-cookie.ts`).
 */
export default async function Pripojeni({ searchParams }: Parametry) {
  const { kod: zAdresy, chyba, zadost, krok } = await searchParams;
  const kod = zAdresy ?? (await rozepsany());

  // Lodě pro ty, kdo kód nemají. Výpadek API tenhle blok jen schová —
  // opsání kódu na něm nezávisí.
  const rocniky = (await nactiSerie().catch(() => null)) ?? [];
  const { lode } = await lodeKVyberu(rocniky);
  // Žádost bez účtu nejde podat. Účet vzniká s přihláškou lodi, nebo
  // z kapitánova kódu (konzilium vstup návštěvníka, ZAVER bod 4).
  const prihlasen = await maSezeni();
  const zamluveni = !prihlasen && krok === "ucet" ? await nactiZamluveni() : null;
  if (zamluveni) return <UcetZKodu z={zamluveni} chyba={chyba} />;

  return (
    <Boky>
      <span className="formular-bez-list" hidden />
      <Drobecky cesta={[{ text: "Domů", kam: "/" }, { text: "Přidat se do posádky" }]} />
      <h1>Přidat se do posádky</h1>
      <p className="podtitulek">Kód ti dá kapitán lodi.</p>
      {!prihlasen && (
        <p className="poznamka">
          Účet nemáš? Po zadání kódu si ho založíš, jen pro tuhle loď. Jen vezeš telefon s polohou?
          Na to účet nepotřebuješ — kapitán ti z Mých lodí pošle odkaz do telefonu.
        </p>
      )}

      {chyba && (
        <p className="hlaska chyba" role="alert">
          {chyba}
        </p>
      )}
      {zadost === "podana" && (
        <p className="hlaska" role="status">
          Žádost je podaná. Teď ji musí přijmout kapitán lodi — do té doby
          k lodi nepatříš.
        </p>
      )}

      <form action={pripojAkce} className="formular">
        <label>
          Kód
          <input
            type="text"
            id="kod"
            name="kod"
            defaultValue={kod ?? ""}
            maxLength={16}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="např. K7MPX3"
            required
          />
        </label>
        <button type="submit">Přidat se do posádky</button>
        <KodZKotvy pole="kod" />
      </form>

      <p className="poznamka">
        Kód platí čtvrt hodiny. Když vyprší, nech si vystavit nový — kapitán ho
        najde v <Link href="/moje-lode">mých lodích</Link>.
      </p>
      {/* Dřív tu stálo, že první připojený je kapitán a že kapitán mění
          role. Obojí je proti kódu: `Kody.RoleProNoveho` je natvrdo
          `Posadka` a role u lodi mění jen správce ročníku
          (`KapitanstviEndpoints.SpravceAsync`). Oprava 9. 10. 2026. */}
      <p className="poznamka">
        Kdo zadá kód, je <b>posádka</b> — kapitána lodi určuje správce
        ročníku. Jak se to celé má k sobě, je v{" "}
        <Link href="/napoveda#moje-lod">nápovědě</Link>.
      </p>

      {/* Třetí cesta: kdo kód nemá, požádá a kapitán potvrdí. Nestojí to
          nic předem — pořadatel nemusí nic rozdávat (plán, *Jak se
          z přihlášení stane kormidelník*). */}
      {prihlasen && lode.length > 0 && (
        <>
          <h2>Kód nemáš?</h2>
          <p>
            Vyber loď, se kterou jedeš. Žádost uvidí její kapitán a přijme ji;
            do té doby k lodi nepatříš.
          </p>
          <form action={pozadejAkce} className="formular">
            <label>
              Loď
              <select name="lod" required defaultValue="">
                <option value="" disabled>
                  Vyber loď
                </option>
                {lode.map((l) => (
                  <option key={l.lodId} value={l.lodId}>
                    {[l.nazev, l.cisloPlachty, l.kategorie].filter(Boolean).join(" · ")}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Co o sobě říct kapitánovi <span>(nepovinné)</span>
              <input
                type="text"
                name="poznamka"
                maxLength={200}
                placeholder="Např. jedu s vámi jako posádka"
              />
            </label>
            <button type="submit">Požádat o připojení</button>
          </form>
          <p className="poznamka">
            Když kapitán žádost zamítne, znovu o tuhle loď požádat nejde —
            domluv se s ním napřímo.
          </p>
        </>
      )}
    </Boky>
  );
}

/**
 * <b>Účet z kapitánova kódu</b> (ZAVER bod 4). Kód už je ověřený
 * a zamluvený — formulář se bez platného zamluvení neukáže.
 */
function UcetZKodu({
  z,
  chyba,
}: {
  z: Awaited<ReturnType<typeof nactiZamluveni>> & object;
  chyba?: string;
}) {
  return (
    <Boky>
      <span className="formular-bez-list" hidden />
      <Drobecky cesta={[{ text: "Domů", kam: "/" }, { text: "Přidat se do posádky" }]} />
      <h1>Přidat se do posádky {z.lod}</h1>
      <p className="hlaska" role="status">
        Kód platí. Loď {z.lod} na tebe počká, dokud formulář nedopíšeš.
      </p>
      {chyba && (
        <p className="hlaska chyba" role="alert">
          {chyba}
        </p>
      )}
      <form action="/pripojeni/ucet" method="post" className="formular">
        <label>
          Jméno
          <input name="jmeno" autoComplete="given-name" defaultValue={z.jmeno ?? ""} required />
        </label>
        <label>
          Příjmení
          <input name="prijmeni" autoComplete="family-name" defaultValue={z.prijmeni ?? ""} required />
        </label>
        <label>
          E-mail
          <input name="email" type="email" autoComplete="email" defaultValue={z.email ?? ""} required />
        </label>
        <label>
          Heslo
          <input name="heslo" type="password" autoComplete="new-password" required />
        </label>
        <label>
          Heslo znovu
          <input name="heslo2" type="password" autoComplete="new-password" required />
        </label>
        <p className="poznamka" style={{ margin: 0 }}>
          Aspoň 8 znaků, velké i malé písmeno, číslice a zvláštní znak.
        </p>
        {/* Past: skryté pole, které člověk nevidí a skript vyplní. */}
        <label className="past" aria-hidden="true">
          Web
          <input name="web" tabIndex={-1} autoComplete="off" />
        </label>
        <button type="submit">Přidat se do posádky {z.lod}</button>
        <p className="poznamka" style={{ margin: 0 }}>
          S tím ti vznikne účet, jen pro tuhle loď. Na e-mail ti pak přijde odkaz k adrese.
        </p>
      </form>
      <p className="poznamka">
        Už máš účet?{" "}
        <Link href={`/prihlaseni?kam=${encodeURIComponent("/pripojeni/dokonceni")}`}>
          Přihlas se
        </Link>{" "}
        — místo v posádce počká.
      </p>
    </Boky>
  );
}
