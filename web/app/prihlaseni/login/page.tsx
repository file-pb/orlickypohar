import Link from "next/link";
import { napovedaJmena, platnaZadost, prihlaseniJinde } from "@/lib/prihlaseni-heslem";

export const dynamic = "force-dynamic";
export const metadata = { title: "Přihlášení" };

/**
 * <b>Přihlášení na stránce poháru.</b> Sem posílá poskytovatel identity
 * místo své obrazovky, s rozdělaným přihlášením v `?authRequest=`. Cesta
 * `/prihlaseni/login` je daná poskytovatelem: k nastavené adrese aplikace
 * (`…/prihlaseni`) přidá `login`.
 *
 * Bez `authRequest` sem člověk přišel odjinud, třeba ze záložky — pak ho
 * pošleme začít přihlášení znovu, tím vznikne nový.
 */
export default async function Prihlaseni({
  searchParams,
}: {
  searchParams: Promise<{ authRequest?: string; jmeno?: string; chyba?: string }>;
}) {
  const { authRequest, jmeno, chyba } = await searchParams;

  if (!platnaZadost(authRequest)) {
    return (
      <>
        <h1>Přihlášení</h1>
        <p className="prazdno">
          Tahle stránka se otevírá jen během přihlašování.{" "}
          <Link href="/prihlaseni">Přihlásit se</Link>
        </p>
      </>
    );
  }

  const predvyplneno = jmeno ?? (await napovedaJmena(authRequest)) ?? "";

  return (
    <>
      <h1>Přihlášení</h1>
      {chyba && (
        <p className="hlaska chyba" role="alert">
          {chyba}
        </p>
      )}
      <form action="/prihlaseni/login/odeslat" method="post" className="formular prihlaseni-heslem">
        <input type="hidden" name="authRequest" value={authRequest} />
        <label>
          E-mail nebo uživatelské jméno
          <input
            name="jmeno"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            defaultValue={predvyplneno}
            autoFocus={!predvyplneno}
          />
        </label>
        <label>
          Heslo
          <input
            name="heslo"
            type="password"
            autoComplete="current-password"
            required
            autoFocus={Boolean(predvyplneno)}
          />
        </label>
        <button type="submit">Přihlásit se</button>
      </form>
      {/* Pošta z poskytovatele identity chodí od 7. 12. 2026 (SMTP přes
          schránku poháru u Zoneru), takže obnova hesla e-mailem funguje. */}
      <p className="poznamka">
        Zapomenuté heslo, přístupový klíč nebo dvoufázové přihlášení:{" "}
        {/* Ve stejném okně, ne v novém: je to pokračování téhož přihlášení
            a návrat s kódem musí přijít sem, ne do druhé záložky. */}
        <a href={prihlaseniJinde(authRequest, predvyplneno || undefined)}>
          pokračuj na stránce účtů
        </a>
        . Odkaz na nové heslo ti přijde e-mailem.
      </p>
      {/* Kdo účet nemá, přišel sem nejčastěji tlačítkem Přihlásit v hlavičce.
          Účet se zakládá jen spolu s přihláškou lodi, kterou posoudí rozhodčí —
          fanoušek ho nepotřebuje, a nemá si ho proto zakládat (Filip,
          7. 12. 2026: ať se neregistrují lidé, kteří nakonec loď nemají).
          `/prihlaska` přesměruje na nejnovější ročník. */}
      <div className="bez-uctu">
        <h2>Ještě nemáš účet?</h2>
        <p>
          <b>Fandíš?</b> Účet nepotřebuješ — kalendář, výsledky, pořadí i živou mapu z regaty
          uvidíš bez přihlášení.
        </p>
        <p>
          <b>Máš loď a chceš jet pohár?</b> Účet založíš spolu s přihláškou lodi.
        </p>
        <Link className="tlacitko druhotne" href="/prihlaska">
          Přihlásit loď a založit účet
        </Link>
      </div>
    </>
  );
}
