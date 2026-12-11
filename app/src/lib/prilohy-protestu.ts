import { File, UploadTask, UploadType } from 'expo-file-system';

import { cestaProtestu, hlavickyLodi } from './api';
import type { components } from './schema';
import { API, sit, zapisMimoSit } from './sit';
import { ukazkaBezi } from './ukazka';
import { HLAVICKA_VERZE, hlavickaTed } from './verze-hlavicka';

type S = components['schemas'];
export type PrilohaProtestu = S['PrilohaProtestuDto'];

/** Úkon s přílohou: buď prošel, nebo věta ze serveru. */
export type UkonPrilohy = { ok: true } | { ok: false; chyba: string };

const UKAZKA: UkonPrilohy = { ok: false, chyba: 'V ukázce se přílohy nenahrávají.' };

function chybaZTela(telo: string, status: number): string {
  if (status === 401) return 'Telefon nemá klíč k lodi. Řekni si kapitánovi o QR.';
  try {
    const t = JSON.parse(telo) as { error?: string };
    if (t.error) return t.error;
  } catch {
    // Tělo není JSON — proxy, výpadek. Obecná věta níž.
  }
  return 'Nepovedlo se. Zkus to znovu.';
}

async function hlavicky(): Promise<Record<string, string>> {
  const h = await hlavickyLodi();
  const verze = hlavickaTed();
  return verze ? { ...h, [HLAVICKA_VERZE]: verze } : h;
}

/**
 * Fotka nebo záznam přes API (`POST …/protesty/{id}/prilohy`). Soubor
 * posílá nativní úloha přímo z disku, ne přes paměť JavaScriptu.
 */
export async function nahrajSoubor(
  serie: string,
  zavod: string,
  id: number,
  druh: 'Foto' | 'Zvuk',
  uri: string,
  typ: string,
  sekund?: number,
): Promise<UkonPrilohy> {
  if (ukazkaBezi()) return UKAZKA;
  const parametry: Record<string, string> = { druh };
  if (sekund) parametry.sekund = String(Math.round(sekund));
  try {
    const v = await zapisMimoSit(async () =>
      new UploadTask(new File(uri), `${API}${cestaProtestu(serie, zavod)}/${id}/prilohy`, {
        httpMethod: 'POST',
        uploadType: UploadType.MULTIPART,
        fieldName: 'soubor',
        mimeType: typ,
        parameters: parametry,
        headers: await hlavicky(),
      }).uploadAsync(),
    );
    return v.status === 201 ? { ok: true } : { ok: false, chyba: chybaZTela(v.body, v.status) };
  } catch {
    return { ok: false, chyba: 'Bez signálu se příloha neodeslala. Zkus to znovu.' };
  }
}

/**
 * Video: API vydá podepsanou adresu, telefon pošle soubor rovnou do
 * úložiště a API se potom podívá, že dorazil. 100 MB přes API by narazilo na
 * strop proxy před ním.
 */
export async function nahrajVideo(
  serie: string,
  zavod: string,
  id: number,
  uri: string,
  typ: string,
  bajtu: number,
  sekund: number,
): Promise<UkonPrilohy> {
  if (ukazkaBezi()) return UKAZKA;
  const cesta = `${cestaProtestu(serie, zavod)}/${id}/prilohy`;
  try {
    const zalozeni = await sit(`${cesta}/video`, {
      method: 'POST',
      headers: { ...(await hlavickyLodi()), 'content-type': 'application/json' },
      body: JSON.stringify({ velikost: bajtu, sekund: Math.round(sekund), typ }),
    });
    const telo = (await zalozeni.json().catch(() => null)) as (S['NahraniVideaDto'] & { error?: string }) | null;
    if (zalozeni.status !== 201 || !telo) return { ok: false, chyba: telo?.error ?? 'Nepovedlo se. Zkus to znovu.' };

    const put = await zapisMimoSit(() =>
      new UploadTask(new File(uri), telo.nahrat, {
        httpMethod: 'PUT',
        uploadType: UploadType.BINARY_CONTENT,
        headers: { 'content-type': telo.typ },
      }).uploadAsync(),
    );
    if (put.status < 200 || put.status >= 300) return { ok: false, chyba: 'Video se nenahrálo. Zkus to znovu.' };

    const hotovo = await sit(`${cesta}/${telo.id}/hotovo`, { method: 'POST', headers: await hlavickyLodi() });
    if (hotovo.ok) return { ok: true };
    const t = (await hotovo.json().catch(() => null)) as { error?: string } | null;
    return { ok: false, chyba: t?.error ?? 'Nepovedlo se. Zkus to znovu.' };
  } catch {
    return { ok: false, chyba: 'Bez signálu se video neodeslalo. Zkus to znovu.' };
  }
}

export async function smazPrilohu(serie: string, zavod: string, id: number, priloha: string): Promise<UkonPrilohy> {
  if (ukazkaBezi()) return UKAZKA;
  try {
    const v = await sit(`${cestaProtestu(serie, zavod)}/${id}/prilohy/${priloha}`, {
      method: 'DELETE',
      headers: await hlavickyLodi(),
    });
    if (v.ok) return { ok: true };
    const t = (await v.json().catch(() => null)) as { error?: string } | null;
    return { ok: false, chyba: t?.error ?? 'Nepovedlo se. Zkus to znovu.' };
  } catch {
    return { ok: false, chyba: 'Bez signálu se příloha nesmazala. Zkus to znovu.' };
  }
}

/** Velikost souboru, když ji výběr z galerie neřekl. */
export function velikostSouboru(uri: string): number {
  try {
    return new File(uri).size ?? 0;
  } catch {
    return 0;
  }
}
