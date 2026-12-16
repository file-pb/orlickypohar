/**
 * <b>Zápis regaty do kalendáře telefonu</b> (ZA7-3, ZA7-7): tichý zápis
 * jedním klepnutím, bez systémového formuláře. Pravidla jsou vedle
 * (`lib/kalendar-udalost.ts`), tady je jen to, co sahá na nativní modul.
 *
 * <b>Modul nemusí v telefonu být.</b> `expo-calendar` přišel s balíčkem,
 * který posunul nativní otisk; telefon s dřívějším balíčkem dostane tenhle
 * JavaScript aktualizací po síti, ale nativní část ne. Proto se balíček
 * nenačítá nahoře v souboru (`requireNativeModule` by spadl už při
 * importu), ale až po dotazu `requireOptionalNativeModule`, a do té doby
 * je ikonka schovaná.
 *
 * <b>Jen zápis</b> (iOS 17+ `writeOnly`): appka kalendář nečte, proto si
 * sama pamatuje, co a s jakým termínem zapsala (`Documents/kalendar.json`).
 */
import { requireOptionalNativeModule } from 'expo';
import { File, Paths } from 'expo-file-system';
import { Linking, Platform } from 'react-native';

import {
  adresaKalendare,
  klicRegaty,
  udalostRegaty,
  type PametKalendare,
  type RegataProKalendar,
} from './kalendar-udalost';

const WEB = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://orlickypohar.klihovka.cz';
const PAMET = 'kalendar.json';

/** Má tenhle telefon nativní část `expo-calendar`? */
export function kalendarDostupny(): boolean {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return false;
  return requireOptionalNativeModule('CalendarNext') !== null;
}

export function nactiPamet(): PametKalendare {
  try {
    const f = new File(Paths.document, PAMET);
    if (!f.exists) return {};
    const v = JSON.parse(f.textSync()) as unknown;
    return v && typeof v === 'object' ? (v as PametKalendare) : {};
  } catch {
    return {};
  }
}

function ulozPamet(p: PametKalendare) {
  const f = new File(Paths.document, PAMET);
  if (f.exists) f.delete();
  f.create();
  f.write(JSON.stringify(p));
}

/** Proč zápis neprošel, větou pro člověka. */
export type VysledekZapisu = { ok: true; pamet: PametKalendare; kam: string } | { ok: false; proc: string };

/**
 * Zapíše regatu do výchozího kalendáře. První klepnutí vyvolá systémový
 * dotaz na povolení; odmítnuté povolení se podruhé nevyžaduje, jen řekne,
 * kde ho zapnout.
 */
export async function pridejDoKalendare(serie: string, z: RegataProKalendar): Promise<VysledekZapisu> {
  if (!kalendarDostupny()) return { ok: false, proc: 'Tahle verze appky do kalendáře zapisovat neumí.' };
  // Načte se až teď, viz poznámka nahoře.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Calendar = require('expo-calendar') as typeof import('expo-calendar');
  const povoleni = await Calendar.requestCalendarPermissions(true);
  if (!povoleni.granted)
    return {
      ok: false,
      proc: 'Appka nemá povolené přidávat události. Zapneš to v Nastavení telefonu u Orlického poháru.',
    };

  let kalendar;
  if (Platform.OS === 'ios') {
    kalendar = Calendar.getDefaultCalendarSync();
  } else {
    // Android výchozí kalendář nemá: bere se hlavní zapisovatelný kalendář účtu.
    const vsechny = await Calendar.getCalendars();
    kalendar = vsechny.find((k) => k.allowsModifications && k.isPrimary) ?? vsechny.find((k) => k.allowsModifications);
  }
  if (!kalendar) return { ok: false, proc: 'V telefonu není kalendář, do kterého jde zapisovat.' };

  const u = udalostRegaty(serie, z, WEB, Platform.OS === 'android' ? 'android' : 'ios');
  const udalost = await kalendar.createEvent(u);
  const pamet = { ...nactiPamet(), [klicRegaty(serie, z.slug)]: { id: udalost.id, datum: z.datum, datumKonce: z.datumKonce } };
  ulozPamet(pamet);
  // S právem jen přidávat vydá iOS místo výchozího kalendáře zástupný a jeho
  // jméno člověk nikde nevidí, proto obecně.
  const kam = Platform.OS === 'ios' ? 'výchozího kalendáře' : `kalendáře „${kalendar.title}“`;
  return { ok: true, pamet, kam };
}

/** Otevře kalendář telefonu na dni regaty. */
export const otevriKalendar = (datum: string) =>
  Linking.openURL(adresaKalendare(datum, Platform.OS === 'android' ? 'android' : 'ios'));
