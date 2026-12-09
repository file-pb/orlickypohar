"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Obsah stránky `/klic` podle pozvánky z kotvy `#kod=` (viz `page.tsx`).
 * Kotvu jde přečíst jen v prohlížeči; po přečtení se z adresy smaže, ať
 * nezůstane v historii. Nic se tu neuplatňuje: páruje až appka po klepnutí.
 */
export function KlicZKotvy({ zDotazu }: { zDotazu: string }) {
  // `undefined` = kotva ještě nepřečtená; do té doby se nic nekreslí, ať
  // stránka neblikne větou „tahle adresa patří QR".
  const [kod, setKod] = useState<string | undefined>(zDotazu || undefined);

  useEffect(() => {
    const zKotvy = /(?:^#|&)kod=([^&]+)/.exec(window.location.hash)?.[1];
    if (zKotvy) {
      setKod(decodeURIComponent(zKotvy).trim());
      history.replaceState(null, "", window.location.pathname + window.location.search);
    } else setKod((k) => k ?? "");
  }, []);

  if (kod === undefined) return null;
  if (!kod)
    return (
      <p className="prazdno">
        Tahle adresa patří QR pro telefon. Řekni si o něj komukoli z lodi — ukáže ho v appce nebo
        na <Link href="/moje-lode">Mých lodích</Link>.
      </p>
    );

  return (
    <>
      <p className="podtitulek">
        Tímhle začne telefon vysílat polohu za loď, která ti QR ukázala.{" "}
        <b>Účet k tomu nepotřebuješ.</b>
      </p>

      <h2>Máš appku?</h2>
      <p>
        {/* Obyčejný odkaz na vlastní schéma: appku otevře bez toho, aby
            si web musel pořizovat Universal Links a placený účet
            u Applu. Komu appka chybí, tomu se nestane nic — a právě
            proto je pod tím druhá polovina stránky. Deep link do appky
            zůstává s `?kod=`, appka ho tak čte (`app/src/app/klic.tsx`). */}
        <a className="tlacitko" href={`orlickypohar://klic?kod=${encodeURIComponent(kod)}`}>
          Otevřít v appce a spárovat
        </a>
      </p>

      <h2>Nemáš appku?</h2>
      <p>
        Nainstaluj si ji ze <Link href="/appka">stránky Appka</Link> a tenhle QR načti znovu —
        nebo tohle opiš v appce do políčka na obrazovce <i>Klíč k lodi</i>.
      </p>
      <p className="kod-velky">{kod}</p>
      <p className="poznamka">
        QR platí 48 hodin a jen pro jeden telefon. Když propadne, řekni si o nový komukoli z lodi.
        Telefon pak vysílá polohu za loď, dokud ho kapitán neodebere.
      </p>
    </>
  );
}
