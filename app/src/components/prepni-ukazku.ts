import type { useRouter } from 'expo-router';
import { Alert } from 'react-native';

import { prekazkyTed } from '@/components/aktualizator';
import { ohlasZmenuUctu } from '@/lib/klic-uctu';
import { zapomenOpravneni } from '@/lib/opravneni';
import { popisPrekazky } from '@/lib/restart';
import { vypniUkazku, zapniUkazku } from '@/lib/ukazka';

/**
 * Zapne nebo ukončí ukázku a otevře rozcestník.
 *
 * <b>Přepnutí zahodí zásobník obrazovek</b>, jinak by na nich zůstala data
 * z druhého světa. Proto se nejdřív ptá na tytéž překážky jako restart
 * (`lib/restart.ts`): dřív přepínač zahodil i běžící odpočet nebo
 * rozepsaný cíl (konzilium 9. 12. 2026, ZAVER.md B-4, potvrdilo pět oborů).
 * Platí pro oba směry. Ukázka sama a chybějící síť tu překážkou nejsou —
 * ukázka se serverem nemluví.
 *
 * <b>Otevře rozcestník</b>, ne rovnou řízení (ZAVER.md A-8): rozcestník je
 * sám volbou divák / rozhodčí / posádka, takže jde předvést každý pohled.
 */
export function prepniUkazku(router: ReturnType<typeof useRouter>, zapnout: boolean): boolean {
  const prekazky = prekazkyTed().filter((p) => p !== 'ukazka' && p !== 'bez-site');
  if (prekazky.length > 0) {
    Alert.alert(
      zapnout ? 'Ukázka teď nejde zapnout' : 'Ukázka teď nejde ukončit',
      `Přepnutí by zavřelo všechny obrazovky, a teď ${prekazky.map(popisPrekazky).join(', ')}.`,
    );
    return false;
  }
  if (zapnout) zapniUkazku();
  else vypniUkazku();
  // Ukázka má vlastní identitu, takže držená odpověď `/ja` po přepnutí
  // platit přestane.
  zapomenOpravneni();
  // Hlavička s *Přihlásit* visí nad zásobníkem a o přepnutí by se jinak
  // nedozvěděla: v simulátoru 9. 12. 2026 svítila nad běžící ukázkou.
  ohlasZmenuUctu();
  // <b>`dismissAll` jen když je co zavřít.</b> Bez té podmínky vyhodí
  // navigace *„The action 'POP_TO_TOP' was not handled"* a `replace` za ní
  // se nemusí provést (simulátor, 7. 11. 2026).
  if (router.canDismiss()) router.dismissAll();
  router.replace('/');
  return true;
}
