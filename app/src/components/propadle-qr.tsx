import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { Akce, Karta } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { propadleQr, type PropadleQr } from '@/lib/klic';
import { vetaPujcovniPoKonci } from '@/lib/slovnik-kapitana';

/**
 * <b>Řádek po konci regaty u půjčovní lodi</b> (konzilium půjčovní lodi,
 * bod 9; 7-psycholog: telefon s propadlým QR nesmí loď ztratit potichu).
 *
 * Klíč na regatu po regatě zaniká a appka jeho tajemství maže
 * (`klicNaRegatu` v `lib/klic.ts`). U půjčovní lodi si přitom nechá, za
 * kterou loď a na kterou regatu telefon vysílal — týden po konci tu pak
 * stojí, co se stalo, kde jsou výsledky a kde vzít nové QR.
 *
 * `obnova` je cokoli, co se mění s načtením obrazovky; řádek se přečte
 * znovu, když se změní.
 */
export function PropadleQrRadek({ obnova }: { obnova?: unknown }) {
  const t = useTheme();
  const [p, setP] = useState<PropadleQr | null>(null);

  useEffect(() => {
    void propadleQr().then(setP);
  }, [obnova]);

  if (!p) return null;
  const vysledky =
    p.serieSlug && p.zavodSlug ? (`/serie/${p.serieSlug}/zavody/${p.zavodSlug}` as const) : null;

  return (
    <Karta>
      <Text style={{ color: t.text }}>{vetaPujcovniPoKonci(p.lodNazev, p.regata ?? '')}</Text>
      {vysledky ? <Akce text="Výsledky regaty" href={vysledky} /> : null}
    </Karta>
  );
}
