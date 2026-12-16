import { Boky } from "@/app/boky";
import { Drobecky } from "@/app/drobecky";
import { TELEFON_NA_LOD } from "@/lib/slovnik-kapitana";
import { KlicZKotvy } from "./klic-z-kotvy";

export const metadata = { title: TELEFON_NA_LOD };

/**
 * Tytéž adresy, jaké rozdává stránka Appka (PO10-1, PO10-4), ze stejných
 * proměnných prostředí. Čtou se při požadavku, ne při buildu.
 */
const PLAY = process.env.PLAY_URL;
const APK = process.env.APK_URL;

type Parametry = { searchParams: Promise<{ kod?: string }> };

/**
 * Cíl QR pro telefon (pozvánka k mobilnímu klíči).
 *
 * <b>Proč přes web a ne rovnou do appky.</b> QR s vlastním schématem
 * (`orlickypohar://`) je u telefonu bez appky slepá ulička: posádka načte
 * QR a nestane se nic. Takhle skončí tady a stránka ji pošle dál — kdo
 * appku má, přehodí se do ní jedním klepnutím; kdo ne, dozví se, kde ji
 * vzít (Filip, 23. 10. 2026). Je to stejná úvaha jako u kódu do posádky.
 *
 * <b>Samo se nic nepáruje.</b> Pozvánka je jednorázová, takže kdyby ji
 * otevření odkazu rovnou spotřebovalo, stačilo by načíst QR omylem a
 * posádka by zůstala bez klíče. Proto je tu tlačítko, ne přesměrování.
 *
 * <b>Tajemství stojí za `#`</b> (`adresaKlice`, konzilium posadky-ergonomie,
 * ZAVER krok 0, 9. 12. 2026): kotvu prohlížeč serveru neposílá, takže
 * nekončí v logu proxy. Přečte ji `KlicZKotvy`. `?kod=` se čte dál jen
 * kvůli QR, které už appka nebo web vystavily dřív.
 */
export default async function Klic({ searchParams }: Parametry) {
  const { kod } = await searchParams;

  return (
    <Boky jenAktualni>
      <Drobecky cesta={[{ text: "Domů", kam: "/" }, { text: TELEFON_NA_LOD }]} />
      <h1>{TELEFON_NA_LOD}</h1>
      <KlicZKotvy zDotazu={(kod ?? "").trim()} play={PLAY} apk={APK} />
    </Boky>
  );
}
