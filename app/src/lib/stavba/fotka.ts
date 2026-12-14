import { File, Paths, UploadTask, UploadType } from 'expo-file-system';

import { hlavickySebe, OdmitnutoServerem } from '../api';
import { API, zapisMimoSit } from '../sit';
import { ukazkaBezi } from '../ukazka';
import { HLAVICKA_VERZE, hlavickaTed } from '../verze-hlavicka';

/**
 * <b>Fotka značky ze stavby</b> (TR6, rozhodnuto 14. 12. 2026).
 *
 * <para>
 * Fotka se pořizuje na vodě, kde často není signál, a proto jde frontou
 * úkonů stavitele jako přesun nebo přebarvení (`zaradFotku` v `ukony.ts`).
 * Soubor z galerie nebo foťáku leží v mezipaměti, kterou systém smí
 * kdykoliv uklidit — <b>appka si ho proto zkopíruje k sobě</b> a smaže ho
 * až po doručení.
 * </para>
 *
 * <para>
 * Komprese a převod do WebP zůstávají na serveru (`Features/Fotky`);
 * telefon posílá JPEG stejně jako přílohy protestu.
 * </para>
 */

/** Zkopíruje vybranou fotku tam, kde ji systém neuklidí. Vrací její adresu. */
export function ulozFotku(uri: string, kdy = Date.now()): string {
  const cil = new File(Paths.document, `fotka-boje-${kdy}.jpg`);
  new File(uri).copySync(cil);
  return cil.uri;
}

/**
 * Pošle fotku k bóji (`POST …/boje/{id}/fotky`, pole `soubor`).
 *
 * Chyby mluví jazykem fronty: <b>400 je věta pravidla</b> a opakování ji
 * nezmění (`OdmitnutoServerem`), všechno ostatní je okolnost a zkusí se
 * znovu. Bez přihlášení se taky čeká — fotka se nesmí tiše ztratit.
 */
export async function nahrajFotkuBoje(
  serie: string,
  zavod: string,
  boje: number,
  soubor: string,
  typ: string,
): Promise<void> {
  const cesta = `/sprava/serie/${serie}/zastavky/${zavod}/boje/${boje}/fotky`;
  if (ukazkaBezi()) return;

  const doklad = await hlavickySebe();
  if (!doklad) throw new OdmitnutoServerem(401, 'Pro fotku se přihlas.', cesta);
  const verze = hlavickaTed();

  const v = await zapisMimoSit(() =>
    new UploadTask(new File(soubor), `${API}${cesta}`, {
      httpMethod: 'POST',
      uploadType: UploadType.MULTIPART,
      fieldName: 'soubor',
      mimeType: typ,
      headers: verze ? { ...doklad, [HLAVICKA_VERZE]: verze } : doklad,
    }).uploadAsync(),
  );
  if (!v || v.status !== 201) {
    let duvod: string | null = null;
    try {
      const t = JSON.parse(v?.body ?? '') as { error?: unknown };
      duvod = typeof t.error === 'string' ? t.error : null;
    } catch {
      duvod = null;
    }
    throw new OdmitnutoServerem(v?.status ?? 0, duvod, cesta);
  }

  try {
    new File(soubor).delete();
  } catch {
    // Soubor už není — doručeno je, a o to jde.
  }
}
