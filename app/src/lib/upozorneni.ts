import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import * as Updates from 'expo-updates';
import { Alert, Linking, Platform } from 'react-native';

import { hlavickySebe } from './api';
import { maSeNabidnout, radekVypnutych, VETA_NABIDKY } from './nabidka-upozorneni';
import { tajemstviObouSlotu } from './klic';
import { slozOdbery } from './odbery';
import { sit } from './sit';
import { otiskKlice } from './tracker/duvod';

/**
 * Přihlášení telefonu k veřejným upozorněním.
 *
 * <b>Bez účtu</b> (plán, *Dvě úrovně upozornění*): výsledky, nový článek
 * ani termín závodu nesmějí vyžadovat přihlášení — divák nemá kvůli termínu
 * nic zakládat. Server to má stejně, `PUT /zarizeni` je veřejný.
 *
 * <b>Push token není identita, je to adresa.</b> Komu zpráva patří, se
 * pozná z odběru; čí je telefon, řeší u trasy mobilní klíč (`lib/klic.ts`).
 * Nejsou to dvě cesty k témuž — token říká „kam doručit", klíč „co smí".
 *
 * <b>Napojený telefon jde s klíčem účtu</b> (9. 12. 2026). Server ho pak
 * přiřadí účtu a pošle na něj i zprávy jen pro něj — třeba že pořadatel
 * vrátil přihlášku lodi k doplnění. Registrace bez klíče přiřazení zruší,
 * proto se po každé změně účtu posílá znovu (`obnovPoZmeneUctu`).
 *
 * <b>V Expo Go to nefunguje.</b> Od SDK 53 tam push není; jeho nativní
 * binárka nemá jak přijmout token. Zkouší se v APK (`npm run apk`), stejně
 * jako poloha na pozadí a přihlášení.
 */

const API = process.env.EXPO_PUBLIC_API_URL ?? 'https://orlickypohar-api.klihovka.cz';

/** Co jsme naposledy poslali serveru. Ušetří volání při každém startu. */
const ULOZENY = 'op_push_stav';

/** Appka už se po spárování na upozornění zeptala (ZA5-1). Jen jednou. */
const NABIDNUTO = 'op_push_nabidnuto';

/** Jak se upozornění chová, když appka běží na popředí. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    // Zvuk ani odznak ne: upozornění během závodu je informace, ne budík,
    // a na vodě je telefon stejně v kapse.
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export type StavUpozorneni =
  | { stav: 'prihlaseno'; odbery: string[] }
  | { stav: 'odmitnuto' }
  | { stav: 'nejde'; duvod: string };

/**
 * Vyžádá oprávnění, vezme token a nahlásí ho serveru.
 *
 * <b>Oprávnění se nevyžaduje potichu při startu.</b> Systémový dotaz
 * položený dřív, než člověk ví proč, se odmítá — a podruhé už ho appka
 * položit nesmí. Volá se proto z obrazovky, kde je u toho napsáno, co
 * bude chodit.
 */
export async function prihlasKOdberu(odbery: string[], vynutit = false): Promise<StavUpozorneni> {
  // Android potřebuje kanál, jinak upozornění nikde nevyskočí — jen tiše
  // přistane v liště.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Orlický pohár',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const stavajici = await Notifications.getPermissionsAsync();
  const povoleno = stavajici.granted
    ? stavajici
    : stavajici.canAskAgain
      ? await Notifications.requestPermissionsAsync()
      : stavajici;

  if (!povoleno.granted) return { stav: 'odmitnuto' };

  let token: string;
  try {
    // `projectId` si bere z `app.json`; bez něj Expo token nevydá
    // a vyhodí — proto je to v `try`, ne jen podmínka.
    const vysledek = await Notifications.getExpoPushTokenAsync();
    token = vysledek.data;
  } catch (e) {
    return { stav: 'nejde', duvod: `Token se nepodařilo získat: ${e}` };
  }

  const platforma = Platform.OS === 'ios' ? 'Ios' : 'Android';
  const telo = JSON.stringify({ token, platforma, odbery });
  const sebe = await hlavickySebe().catch(() => null);
  // <b>Klíče lodi jdou s registrací</b> (ZA5): podle nich server najde
  // telefon posádky bez účtu, když regata té lodi pošle výstrahu OCS, pokyn
  // komise nebo zkrácení dráhy. Oba sloty, protože klíč na regatu platí až
  // v den regaty a registrace proběhne dřív.
  const klice = await tajemstviObouSlotu().catch(() => ({ staly: null, naRegatu: null }));
  const hlavickyKlice: Record<string, string> = {};
  if (klice.staly) hlavickyKlice['X-Klic-Lodi'] = klice.staly;
  if (klice.naRegatu) hlavickyKlice['X-Klic-Lodi-Regata'] = klice.naRegatu;

  // Server zápis přijímá opakovaně, ale volat ho při každém startu je
  // zbytečné — posílá se, jen když se token, odběry nebo účet změnily.
  // Do paměti jde jen „s účtem / bez", nikdy klíč sám.
  // Klíč lodi jen jako otisk: tajemství do obyčejné paměti nepatří.
  const stav = JSON.stringify({
    token, platforma, odbery, ucet: sebe !== null,
    klic: otiskKlice(klice.staly), naRegatu: otiskKlice(klice.naRegatu),
  });
  const posledni = await SecureStore.getItemAsync(ULOZENY).catch(() => null);
  if (!vynutit && posledni === stav) return { stav: 'prihlaseno', odbery };

  try {
    const odpoved = await sit('/zarizeni', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', ...(sebe ?? {}), ...hlavickyKlice },
      body: telo,
    });
    if (!odpoved.ok) {
      const chyba = await odpoved.text().catch(() => '');
      return { stav: 'nejde', duvod: chyba || `Server odpověděl ${odpoved.status}.` };
    }
  } catch (e) {
    return { stav: 'nejde', duvod: `Server se nepodařilo zavolat: ${e}` };
  }

  await SecureStore.setItemAsync(ULOZENY, stav).catch(() => {});
  return { stav: 'prihlaseno', odbery };
}

/**
 * Odhlásí telefon ze všech odběrů.
 *
 * <b>Prázdný seznam, ne smazání zařízení.</b> Token zůstane zapsaný, takže
 * se dá zase přihlásit bez nového oprávnění — a server o něm pořád ví, až
 * přijdou účastnická upozornění.
 */
export async function odhlasOdbery(): Promise<StavUpozorneni> {
  return prihlasKOdberu([]);
}

/**
 * Zapne odběr jednoho ročníku a **ostatní nechá být**.
 *
 * <b>Skládá, nenahrazuje.</b> Dřív se posílal seznam s jediným ročníkem,
 * takže zapnutí druhého potichu vyplo první — podrobně v `odbery.ts`.
 */
export async function zapniOdber(odber: string): Promise<StavUpozorneni> {
  return prihlasKOdberu(slozOdbery(await naposledyPrihlaseno(), odber, true));
}

/** Vypne odběr jednoho ročníku a ostatní nechá být. */
export async function vypniOdber(odber: string): Promise<StavUpozorneni> {
  return prihlasKOdberu(slozOdbery(await naposledyPrihlaseno(), odber, false));
}

/** Pod jakou verzí appky se registrace naposledy poslala. */
const ULOZENA_VERZE = 'op_upozorneni_verze';

/**
 * Po nové verzi appky jednou zopakuje registraci, aby server u zařízení
 * znal verzi, na které doopravdy jede — hlavička `X-Appka-Verze` jede
 * s požadavkem (`sit.ts`). Bez toho by přehled flotily u zařízení ukazoval
 * verzi z doby, kdy si člověk naposledy přepnul odběr (nález kontroly
 * 27. 11. 2026).
 *
 * <b>Nikdy se neptá na oprávnění.</b> Jen telefon, který se k odběru už
 * přihlásil a oprávnění dal; jinak nedělá nic. Chyba se polyká — je to
 * telemetrie, ne funkce.
 */
export async function obnovRegistraci(): Promise<void> {
  try {
    const verze = Updates.updateId ?? null;
    const ulozene = await SecureStore.getItemAsync(ULOZENY);
    if (!verze || !ulozene) return;
    if ((await SecureStore.getItemAsync(ULOZENA_VERZE)) === verze) return;
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    const odbery = (JSON.parse(ulozene) as { odbery?: string[] }).odbery ?? [];
    const vysledek = await prihlasKOdberu(odbery, true);
    if (vysledek.stav === 'prihlaseno') await SecureStore.setItemAsync(ULOZENA_VERZE, verze);
  } catch {
    // Příště se to zkusí znovu.
  }
}

/**
 * Po napojení, odpojení nebo odhlášení účtu zopakuje registraci, aby server
 * věděl, komu telefon patří. Jako `obnovRegistraci` se <b>nikdy neptá na
 * oprávnění</b> a nedělá nic u telefonu, který k upozorněním přihlášený
 * není. Chyba se polyká; příští změna nebo nová verze to zkusí znovu.
 */
export async function obnovPoZmeneUctu(): Promise<void> {
  try {
    const odbery = await naposledyPrihlaseno();
    if (odbery === null) return;
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    await prihlasKOdberu(odbery, true);
  } catch {
    // Příště.
  }
}

/** Co appka naposledy serveru nahlásila. Pro obrazovku, aby neptala systém. */
/**
 * Po změně klíče lodi (ZA5). <b>Registruje i telefon, který se k odběru
 * nikdy nepřihlásil</b>: posádka bez účtu si upozornění na regatu
 * nezapíná, přišla jen s QR. O povolení se tu <b>neptá</b>: změna klíče
 * přijde i z pozadí, kdy dotaz nedává smysl. Ptá se obrazovka, která
 * párování dokončila (`nabidniPoSparovani`).
 */
export async function obnovPoZmeneKlice(): Promise<void> {
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    await prihlasKOdberu((await naposledyPrihlaseno()) ?? [], true);
  } catch {
    // Příště.
  }
}

export async function naposledyPrihlaseno(): Promise<string[] | null> {
  const ulozene = await SecureStore.getItemAsync(ULOZENY).catch(() => null);
  if (!ulozene) return null;
  try {
    return (JSON.parse(ulozene) as { odbery?: string[] }).odbery ?? [];
  } catch {
    return null;
  }
}

/**
 * <b>Po spárování s lodí</b> (ZA5-1): jednou se zeptá větou, proč
 * upozornění, a teprve na *Povolit* položí systémový dotaz. Systémový dotaz
 * jde položit jen jednou — kdyby ho telefon dostal bez vysvětlení, posádka
 * ho odmítne a výstraha od rozhodčího jí už nedojde nikdy.
 */
export async function nabidniPoSparovani(): Promise<void> {
  try {
    const p = await Notifications.getPermissionsAsync();
    const uz = (await SecureStore.getItemAsync(NABIDNUTO).catch(() => null)) === 'ano';
    if (!maSeNabidnout(p, uz)) return;
    await SecureStore.setItemAsync(NABIDNUTO, 'ano').catch(() => {});
    const chce = await new Promise<boolean>((hotovo) =>
      Alert.alert('Zapnout upozornění?', VETA_NABIDKY, [
        { text: 'Teď ne', style: 'cancel', onPress: () => hotovo(false) },
        { text: 'Povolit', onPress: () => hotovo(true) },
      ], { cancelable: true, onDismiss: () => hotovo(false) }),
    );
    if (chce) await prihlasKOdberu((await naposledyPrihlaseno()) ?? [], true);
  } catch {
    // Neptáme se znovu; Účet ukáže, že jsou vypnutá.
  }
}

/** Řádek *Upozornění vypnutá* v Účtu (ZA5-2), nebo `null`. */
export async function stavVypnutych(): Promise<'zeptat' | 'nastaveni' | null> {
  try {
    const p = await Notifications.getPermissionsAsync();
    const uz = (await SecureStore.getItemAsync(NABIDNUTO).catch(() => null)) === 'ano';
    return radekVypnutych(p, uz);
  } catch {
    return null;
  }
}

/** Klepnutí na řádek: zeptat se systému, nebo otevřít nastavení telefonu. */
export async function zapniVypnuta(kudy: 'zeptat' | 'nastaveni'): Promise<void> {
  if (kudy === 'nastaveni') {
    await Linking.openSettings();
    return;
  }
  await prihlasKOdberu((await naposledyPrihlaseno()) ?? [], true);
}
