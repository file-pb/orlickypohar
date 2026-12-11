/**
 * Přílohy k protestu (Filip, 12. 12. 2026) — pravidla, která appka umí
 * říct dřív, než soubor pošle. Čisté funkce, bez nativních modulů, aby šly
 * zkoušet v Node. Server hlídá totéž (`PrilohyProtestu` v API); tady je to
 * jen kvůli tomu, aby se 100 MB video neposílalo zbytečně přes molo.
 */

export const NEJVIC_PRILOH = 10;
export const NEJVIC_VIDEO_B = 100 * 1024 * 1024;
export const NEJVIC_VIDEO_S = 60;
export const NEJVIC_ZVUK_S = 5 * 60;
export const NEJVIC_FOTKA_B = 15 * 1024 * 1024;

/** Proč video nejde poslat — nebo `null`. */
export function procNejdeVideo(bajtu: number, sekund: number, typ: string | null | undefined): string | null {
  if (typ !== 'video/mp4' && typ !== 'video/quicktime') return 'Video musí být MP4 nebo MOV.';
  if (sekund > NEJVIC_VIDEO_S) return `Video může mít nejvýš ${NEJVIC_VIDEO_S} s. Zkrať ho.`;
  if (bajtu > NEJVIC_VIDEO_B) return 'Video může mít nejvýš 100 MB.';
  if (bajtu <= 0 || sekund <= 0) return 'Video je prázdné.';
  return null;
}

export function procNejdeFotka(bajtu: number): string | null {
  if (bajtu > NEJVIC_FOTKA_B) return 'Fotka může mít nejvýš 15 MB.';
  return null;
}

/** Kolik příloh ještě jde přidat. */
export function zbyva(pocet: number): number {
  return Math.max(0, NEJVIC_PRILOH - pocet);
}

/**
 * <b>Umí tenhle balíček appky mikrofon?</b> Natočit video se zvukem
 * a nahrát záznam chce oprávnění k mikrofonu, a to je v nativním balíčku,
 * ne v JavaScriptu. Dnešní `app.json` ho má vypnuté (`microphonePermission:
 * false` u `expo-audio`, `expo-camera` i `expo-image-picker`) — bez něj by
 * iOS appku při prvním nahrávání shodil.
 *
 * Čte se konfigurace, se kterou appka běží (`Constants.expoConfig`). Ta se
 * mění jen spolu s nativním otiskem, takže aktualizace po síti ji starému
 * balíčku nepodstrčí: až nový balíček mikrofon dostane, tlačítka se ukážou
 * sama, bez dalšího zásahu do kódu.
 */
export function mikrofonVBalicku(config: { plugins?: unknown[] } | null | undefined): boolean {
  const plugin = (config?.plugins ?? []).find(
    (p): p is [string, Record<string, unknown>] => Array.isArray(p) && p[0] === 'expo-audio',
  );
  const nastaveni = plugin?.[1];
  return typeof nastaveni?.microphonePermission === 'string' && nastaveni.microphonePermission.length > 0;
}

export type DruhPrilohy = 'Foto' | 'Video' | 'Zvuk';

/** „Video · 24 s", „Záznam · 1:30", „Fotka". */
export function popisPrilohy(druh: DruhPrilohy, sekund?: number | null): string {
  const nazev = druh === 'Foto' ? 'Fotka' : druh === 'Video' ? 'Video' : 'Záznam';
  if (!sekund) return nazev;
  const delka = sekund < 60 ? `${sekund} s` : `${Math.floor(sekund / 60)}:${String(sekund % 60).padStart(2, '0')}`;
  return `${nazev} · ${delka}`;
}

/** Popisek ikonky v rohu dlaždice protestu pro čtečku. */
export function popisekIkonky(pocet: number): string {
  return pocet > 0 ? `Přílohy, ${pocet}` : 'Přidat přílohu';
}
