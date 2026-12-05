import { Redirect, useLocalSearchParams } from 'expo-router';

import { nastavNahled } from '@/lib/nahled';
import { ukazkaJakoPomocnik } from '@/lib/ukazka';

/** Náhledová větev: `orlickypohar://nahled?stav=znameni,bezsignalu&kam=/…`. */
export default function NahledObrazovka() {
  const { stav = '', kam = '/' } = useLocalSearchParams<{ stav?: string; kam?: string }>();
  nastavNahled(stav);
  if (stav.includes('pomocnik')) ukazkaJakoPomocnik();
  return <Redirect href={kam as never} />;
}
