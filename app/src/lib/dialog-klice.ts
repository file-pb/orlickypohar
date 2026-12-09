/**
 * <b>Dialog předem, ne lítost potom</b> (konzilium *posádky-ergonomie*,
 * ZÁVĚR bod 3). Nový klíč starý přepíše a staré tajemství zmizí
 * (`uplatni` v `lib/klic.ts`), takže „vrátit" nejde nabídnout až po skenu.
 *
 * Sdílí ho *Klíč k lodi* (sken a ruční zadání) i tlačítko „Vysílat polohu
 * za loď X z tohohle telefonu" na obrazovce lodi, aby obě cesty mluvily
 * stejně.
 *
 * „Nechat" nic nespotřebuje a server nevolá.
 */
import { Alert } from 'react-native';

/** Jméno lodi vždy za slovem „loď“, které nese pád — jméno se neskloňuje. */
export const zaLod = (nazev: string | null | undefined) => (nazev ? `loď ${nazev}` : 'svou loď');

/**
 * Ptá se, jestli přepsat klíč lodi `stara` klíčem lodi `nova`.
 *
 * `nova: null` je obecná varianta pro chvíli, kdy se nedá zjistit, kterou
 * loď pozvánka dá — náhled (`/klice/nahled`) neprošel kvůli síti.
 */
export function chcePrepsat(stara: string, nova: string | null): Promise<boolean> {
  const a = zaLod(stara);
  return new Promise((hotovo) => {
    Alert.alert(
      'Vysílat za jinou loď?',
      nova
        ? `Telefon teď vysílá polohu za ${a}. Vysílat místo toho za ${zaLod(nova)}? `
          + `Za ${a} pak přestane a zpátky to půjde jen přes novou pozvánku.`
        : `Telefon teď vysílá polohu za ${a}. Novou pozvánkou může začít vysílat za jinou `
          + `loď a za ${a} přestane. Zpátky to půjde jen přes novou pozvánku.`,
      [
        { text: `Nechat ${a}`, style: 'cancel', onPress: () => hotovo(false) },
        {
          text: nova ? `Vysílat za ${zaLod(nova)}` : 'Vysílat za loď z QR',
          style: 'destructive',
          onPress: () => hotovo(true),
        },
      ],
      { cancelable: true, onDismiss: () => hotovo(false) },
    );
  });
}
