import Link from "next/link";

export const metadata = { title: "Stránka neexistuje" };

/**
 * Vlastní 404. Bez ní ukazuje Next svoji anglickou hlášku, což je na
 * českém veřejném webu vidět hned.
 *
 * Nepublikovaný ročník a nepublikovaná regata **taky končí tady** —
 * schválně: „existuje, ale neukážu" je taky informace a nemá se prozrazovat.
 */
export default function Nenalezeno() {
  return (
    <>
      <h1>Tady nic není</h1>
      <p className="podtitulek">
        Stránka neexistuje, ještě není zveřejněná, nebo k ní nemáš přístup.
      </p>
      {/* Sem končí i článek ve správě, ke kterému člověk nesmí — „nenašlo se"
          a „nesmíš" splývají schválně. Proto věta, která platí pro obojí,
          a ročníky v historii: na úvodu žádný seznam ročníků není. */}
      <p className="prazdno">
        Ročníky najdeš v <Link href="/historie">historii série</Link>. Ve
        správě ti <Link href="/sprava">rozcestník</Link> ukáže, co smíš.
      </p>
    </>
  );
}
