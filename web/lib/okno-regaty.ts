import { cache } from "react";
import { nactiKalendar } from "./kalendar";
import { oknoLodiNaVode, type OknoLnv } from "./okno-lnv";

/**
 * Okno pro regatu z kalendáře ročníku. <b>Neznámo znamená ukázat</b>:
 * výpadek kalendáře nesmí schovat mapu ve chvíli, kdy je někdo na vodě.
 * Cache na požadavek — pruh úkonů i stránka se ptají jednou.
 */
export const oknoRegaty = cache(async (serie: string, zavod: string): Promise<OknoLnv> => {
  const { stav, prehled } = await nactiKalendar(serie);
  const radek = stav === "ok" ? prehled?.zastavky.find((z) => z.slug === zavod) : undefined;
  return radek ? oknoLodiNaVode(radek, Date.now()) : { vidi: true };
});
