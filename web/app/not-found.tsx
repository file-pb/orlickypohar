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
          a ročníky v archivu: na úvodu žádný seznam ročníků není. */}
      <p className="prazdno">
        Minulé ročníky najdeš v <Link href="/historie">archivu</Link>, svoji
        práci ve <Link href="/sprava">správě</Link>.
      </p>
    </>
  );
}
