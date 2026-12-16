"use client";

import { usePathname } from "next/navigation";
import { kamZpatky, pruhNad, type Druh } from "@/lib/prepnuti-rocniku";

/**
 * Pruh nad historií a tréninkem (NA11): co se ukazuje a cesta zpátky na
 * aktuální ročník. Klientský kvůli cestě, jako `PruhUkazky`; co kdy svítí,
 * rozhoduje `pruhNad`.
 *
 * <b>Bez přepnutí je cesta zpátky odkaz</b>: nepřihlášený nic zrušit nemá,
 * ročník nese adresa.
 */
export function PruhVyjimky({
  aktualni,
  zobrazeny,
  minule,
}: {
  aktualni: { slug: string; rok: number };
  zobrazeny: { slug: string; rok: number; druh: Druh };
  minule: { slug: string; rok: number }[];
}) {
  const cesta = usePathname();
  const pruh = pruhNad(cesta, { zobrazeny, minule });
  if (!pruh) return null;

  const zpet = `Zpět na ${aktualni.rok}`;

  return (
    <div className="pruh-vyjimky" data-druh={pruh.druh} role="status">
      <span>
        {pruh.druh === "historie" ? (
          <>
            Díváš se do historie: <b>ročník {pruh.rok}</b>
          </>
        ) : (
          <>
            <b>Trénink:</b> testovací pohár, v noci se vynuluje
          </>
        )}
      </span>
      {zobrazeny.druh === "aktualni" ? (
        <a className="tlacitko druhotne" href={kamZpatky(cesta, aktualni.slug)}>
          {zpet}
        </a>
      ) : (
        <form method="post" action="/rocnik">
          <button className="tlacitko druhotne" type="submit">
            {zpet}
          </button>
        </form>
      )}
    </div>
  );
}
