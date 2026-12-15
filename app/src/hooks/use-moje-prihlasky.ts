import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { useData } from '@/hooks/use-data';
import { useZmenaUctu } from '@/hooks/use-zmena-uctu';
import { nactiMojePrihlasky } from '@/lib/api';

/**
 * Stav přihlášek mých lodí v ročníku (PL4-1, API-1). `null` je nepřihlášený
 * návštěvník; při výpadku prázdný seznam, stejně jako web: kalendář kvůli
 * tomu nespadne a *Přihlásit* svítí dál. Při návratu na obrazovku se čte
 * znovu, protože kapitán mezitím mohl přihlášku poslat.
 */
export function useMojePrihlasky(serie: string | undefined) {
  const { data, chyba, obnov, obnovTise } = useData(
    async () => (serie ? await nactiMojePrihlasky(serie) : null),
    [serie],
  );
  useZmenaUctu(obnov);
  useFocusEffect(
    useCallback(() => {
      void obnovTise();
    }, [obnovTise]),
  );
  return chyba && !data ? [] : data;
}
