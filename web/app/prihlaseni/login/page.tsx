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
      <p className="poznamka">
        Zapomenuté heslo, přístupový klíč nebo dvoufázové přihlášení:{" "}
        {/* Ve stejném okně, ne v novém: je to pokračování téhož přihlášení
            a návrat s kódem musí přijít sem, ne do druhé záložky. */}
        <a href={prihlaseniJinde(authRequest, predvyplneno || undefined)}>
          přihlásit se na stránce účtů
        </a>
        .
      </p>
      {/* Do pošty (konzilium vstup kapitána, ZAVER bod 13): odkaz na nové
          heslo e-mailem nedorazí. Kontakt na rozhodčího sem přibude, až
          Filip rozhodne čí (ZAVER „Co čeká na Filipa“ 1). */}
      <p className="poznamka">
        Zapomněl jsi heslo? Odkaz e-mailem zatím nechodí. Napiš rozhodčímu poháru — pozná tě, nebo ti
        zavolá, a nové heslo ti předá na telefon z přihlášky.
      </p>
    </>
  );
}
