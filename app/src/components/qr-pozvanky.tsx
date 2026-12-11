import { Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Akce, Karta } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { adresaKlice, denKratce, kratkyKodProOko } from '@/lib/klic';
import { casAMinuty } from '@/lib/tracker/formaty';

/** Co z pozvánky karta potřebuje — `Pozvanka` z `api.ts` i `PozvankaDto`. */
export type PozvankaProQr = {
  kod: string;
  kratkyKod: string;
  platiDo: string;
  zavodId?: number | null;
  regata?: string | null;
  regataDo?: string | null;
};

/**
 * <b>Pruh uvnitř rámečku QR</b> (ZÁVĚR ergonomie, bod 7): loď, co sken
 * udělá a platnost. Je v rámečku, aby se dostal i na snímek obrazovky,
 * který kapitán pošle do skupiny. Bez barvy, písmo světlého motivu —
 * rámeček je bílý i v tmavém režimu.
 */
export function radkyPruhu(
  p: Pick<PozvankaProQr, 'platiDo' | 'regata' | 'regataDo'>,
  lod: string | null,
  cisloPlachty: string | null,
): [string, string, string] {
  const kdo = `Loď ${lod ?? ''}${cisloPlachty ? ` · ${cisloPlachty}` : ''}`.trim();
  if (p.regata) {
    return [
      kdo,
      `Vysílá za ni jen na regatu ${p.regata}`,
      `pro 1 telefon · do ${p.regataDo ? denKratce(p.regataDo) : casAMinuty(Date.parse(p.platiDo))}`,
    ];
  }
  return [kdo, 'Telefon bude vysílat polohu za ni', `pro 1 telefon · do ${casAMinuty(Date.parse(p.platiDo))}`];
}

/**
 * <b>QR pro telefon na obrazovce</b> — karta, kterou ukazuje kapitán
 * v *Telefonech na lodi* a od 11. 12. 2026 i telefon kormidelníka
 * půjčovní lodi v *Klíči k lodi*. Jedna komponenta, aby posádka viděla
 * tentýž QR s týmž pruhem, ať ho dává kdokoli.
 *
 * <b>Kód pozvánky se vrací jen jednou.</b> Server si ho neukládá, drží
 * jen otisk, takže QR zůstane na obrazovce, dokud ho člověk sám nezavře.
 */
export function QrPozvanky({
  pozvanka,
  lod,
  cisloPlachty,
  dalsi,
  onHotovo,
}: {
  pozvanka: PozvankaProQr;
  lod: string | null;
  cisloPlachty: string | null;
  /** Tlačítko pro další QR; `null`, když další vydat nejde. */
  dalsi: { text: string; onPress: () => void; pracuje?: boolean } | null;
  onHotovo: () => void;
}) {
  const t = useTheme();
  return (
    <Karta>
      <Text style={{ color: t.text, fontWeight: '600' }}>Naskenuj foťákem</Text>
      <Text style={{ color: t.tlumeny, marginTop: 4, marginBottom: 16 }}>
        Platí do {casAMinuty(Date.parse(pozvanka.platiDo))} a jen pro jeden telefon.
      </Text>
      {/* Bílé pozadí schválně i v tmavém režimu: čtečky počítají
          s tmavým kódem na světlém podkladu. */}
      <View style={{ alignSelf: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 12 }}>
        <QRCode value={adresaKlice(pozvanka.kod)} size={220} />
        {radkyPruhu(pozvanka, lod, cisloPlachty).map((radek, i) => (
          <Text
            key={i}
            style={{
              color: i === 0 ? Colors.light.text : Colors.light.tlumeny,
              fontWeight: i === 0 ? '700' : '400',
              textAlign: 'center',
              maxWidth: 220,
              marginTop: i === 0 ? 12 : 2,
            }}>
            {radek}
          </Text>
        ))}
      </View>
      {/* Krátký kód pro toho, kdo skenovat nemůže (ZÁVĚR, krok 1).
          Po trojicích a s číslicemi stejné šířky, ať se opisuje
          bez počítání znaků. */}
      {pozvanka.kratkyKod ? (
        <>
          <Text
            selectable
            accessibilityLabel={`Kód ${pozvanka.kratkyKod.split('').join(' ')}`}
            style={{
              color: t.text,
              fontSize: 32,
              fontWeight: '800',
              letterSpacing: 4,
              textAlign: 'center',
              marginTop: 16,
              fontVariant: ['tabular-nums'],
            }}>
            {kratkyKodProOko(pozvanka.kratkyKod)}
          </Text>
          <Text style={{ color: t.tlumeny, marginTop: 4, textAlign: 'center' }}>
            Kdo nemůže skenovat, opíše kód v appce v Klíči k lodi.
          </Text>
        </>
      ) : null}
      <Text style={{ color: t.tlumeny, marginTop: 16, fontSize: 12 }}>
        QR uvidíš jenom teď, server si ho neukládá. Když obrazovku zavřeš, ukaž nový.
        Komu appka chybí, tomu se na té adrese ukáže, kde ji vzít.
      </Text>
      {/* Jeden QR, jeden telefon (ZÁVĚR ergonomie, bod 7): další
          telefon dostane vlastní, se stejnou regatou. */}
      {dalsi ? <Akce text={dalsi.text} onPress={dalsi.onPress} pracuje={dalsi.pracuje} /> : null}
      <Akce text="Hotovo" onPress={onHotovo} />
    </Karta>
  );
}
