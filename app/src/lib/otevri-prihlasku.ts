import type { useRouter } from 'expo-router';

import { cestaPrihlasky } from './prihlaska-cesta';

type Router = ReturnType<typeof useRouter>;

/** Otevře cíl dlaždice nebo tlačítka. */
export function otevri(router: Router, cil: string) {
  // Cesty se skládají z částí slugů, takže typovaná `href` je tu až tady.
  router.push(cil as Parameters<Router['push']>[0]);
}

export const otevriPrihlasku = (router: Router, serie: string, zavod: string, lod?: number) =>
  otevri(router, cestaPrihlasky(serie, zavod, lod));
