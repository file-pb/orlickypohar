import { NextResponse } from "next/server";
import { nactiSnimekPole } from "@/lib/snimek-pole";

/**
 * Snímek poloh pro obrazovku, která se ptá každých pár vteřin.
 *
 * <b>Proč route a ne serverová akce:</b> je to čtení, které se opakuje,
 * a token zůstává na serveru — prohlížeč posílá jen cookie sezení.
 * Odpověď se nesmí cachovat ani o vteřinu: cache je na straně API, kde
 * ji sdílí všichni diváci najednou.
 *
 * <b>Polohy + telefony + dojezdy v jednom</b> (konzilium Lodě živě, bod 9).
 * Bez telefonů nejde říct „bez telefonu" od „zatím nic" a bez dojezdů by
 * dojetá loď za pět minut svítila jako výstraha. <b>Spadlá složka se
 * nevyplní výchozí hodnotou</b>: prázdné klíče by z pole udělaly „bez
 * telefonu" a prázdné dojezdy by nikoho nepustily z výstrahy — nese proto
 * `null` a obrazovka řekne, co se nedaří načíst. Bez poloh nemá snímek
 * smysl vůbec, proto ty jediné shodí celou odpověď.
 */
export const dynamic = "force-dynamic";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ serie: string; zavod: string }> },
) {
  const { serie, zavod } = await params;
  const snimek = await nactiSnimekPole(serie, zavod);
  return snimek
    ? NextResponse.json(snimek, { headers: { "cache-control": "no-store" } })
    : NextResponse.json({ error: "Polohy se nedaří načíst." }, { status: 502 });
}
