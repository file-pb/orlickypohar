/**
 * Kam vede klepnutí na upozornění (PL4-1, API-3). Rozhodnutí o přihlášce
 * nese v datech `serie`, `zavod` a `lod`: appka otevře úvod na řádku té
 * regaty. Ostatní zprávy appku jen otevřou, jako dosud.
 */
export function cilUpozorneni(data: unknown): { serie: string; regata: string } | null {
  const d = data as { serie?: unknown; zavod?: unknown; lod?: unknown } | null | undefined;
  if (typeof d?.serie !== 'string' || typeof d.zavod !== 'string' || !d.lod) return null;
  return { serie: d.serie, regata: d.zavod };
}
