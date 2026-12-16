import type { useRouter } from 'expo-router';
import { Linking } from 'react-native';

import { cestaPrihlasky } from './prihlaska-cesta';

type Router = ReturnType<typeof useRouter>;

/** Otevře cíl dlaždice nebo tlačítka: adresu webu v prohlížeči, cestu v appce. */
export function otevri(router: Router, cil: string) {
  if (cil.startsWith('http')) void Linking.openURL(cil);
  // Cesty se skládají z částí slugů, takže typovaná `href` je tu až tady.
  else router.push(cil as Parameters<Router['push']>[0]);
}

export const otevriPrihlasku = (router: Router, serie: string, zavod: string, lod?: number) =>
  otevri(router, cestaPrihlasky(serie, zavod, lod));
