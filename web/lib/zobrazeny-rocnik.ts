import { cache } from "react";
import { cookies } from "next/headers";
import { nactiSerie, type SerieShrnuti } from "@/lib/api";
import { prava } from "@/lib/co-smim";
import { nactiJa } from "@/lib/ja";
import { COOKIE_ROCNIK, smiTrenink, TRENINK, zobrazenyRocnik, type Zobrazeny } from "@/lib/prepnuti-rocniku";

/** Testovací pohár, když na něj přihlášený má právo a na serveru je. */
export const nactiTrenink = cache(async (): Promise<SerieShrnuti | undefined> => {
  const { ja } = await nactiJa();
  if (!smiTrenink(prava(ja))) return undefined;
  const vsechny = await nactiSerie(true).catch(() => null);
  return vsechny?.find((r) => r.slug === TRENINK);
});

/**
 * Ročník, který má web i správa ukazovat tomu, kdo se ptá (NA11). `null`,
 * když není zveřejněný žádný nebo API nejede. Jedno čtení na požadavek.
 */
export const nactiZobrazeny = cache(async (): Promise<Zobrazeny<SerieShrnuti> | null> => {
  const verejne = (await nactiSerie().catch(() => null)) ?? [];
  const volba = (await cookies()).get(COOKIE_ROCNIK)?.value;
  if (!volba) return zobrazenyRocnik(undefined, [], verejne, undefined);

  const { ja } = await nactiJa();
  const trenink = volba === TRENINK ? await nactiTrenink() : undefined;
  return zobrazenyRocnik(volba, prava(ja), verejne, trenink);
});
