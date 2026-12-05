import { useCallback, useEffect, useState } from 'react';

/**
 * Načtení z API se třemi stavy, které obrazovka musí umět: načítá se,
 * spadlo to, jsou data. Bez knihovny schválně — appka má čtyři obrazovky
 * a každá dělá jeden dotaz.
 */
export function useData<T>(
  nacti: () => Promise<T | null>,
  klice: unknown[] = [],
  /**
   * `nullDrziStara`: null z tiché obnovy je nepovedené čtení, ne zmizelá
   * data — pro obrazovku regaty (404 při nasazení). Obrazovka posádky to
   * nechce: tam null znamená „dnes se nejede“ a má se ukázat.
   */
  volby: { nullDrziStara?: boolean } = {},
) {
  const nullDrziStara = volby.nullDrziStara ?? false;
  const [data, setData] = useState<T | null>(null);
  const [chyba, setChyba] = useState<string | null>(null);
  const [nacita, setNacita] = useState(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const spust = useCallback(nacti, klice);

  const obnov = useCallback(async () => {
    setChyba(null);
    try {
      setData(await spust());
    } catch (e) {
      // Na vodě signál není. Zpráva musí říct, co se stalo, ne "Error".
      setChyba(e instanceof Error ? e.message : 'Data se nepodařilo načíst.');
    } finally {
      setNacita(false);
    }
  }, [spust]);

  /**
   * <b>Tichá obnova</b> — pro obrazovky, které se musí dozvědět o cizím
   * úkonu (konec dne, který dal někdo jiný), aniž by na ně kdo sáhl.
   * Nepovedené čtení nechá stará data a chybu nekreslí: na vodě signál
   * vypadává a obrazovka, která by pokaždé zčervenala, by učila chyby
   * přehlížet.
   */
  const obnovTise = useCallback(async () => {
    try {
      const nova = await spust();
      // Viz `nullDrziStara`: kde null nese význam, platí, jak přišel.
      setData((stara) => (nova === null && nullDrziStara ? stara : nova));
      setChyba(null);
    } catch {
      // Stará data platí dál; další pokus přijde s dalším tikem.
    }
  }, [spust, nullDrziStara]);

  useEffect(() => {
    setNacita(true);
    obnov();
  }, [obnov]);

  return { data, chyba, nacita, obnov, obnovTise };
}
