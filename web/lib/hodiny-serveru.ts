/**
 * O kolik jdou hodiny serveru napřed proti prohlížeči.
 *
 * Tabule počítá stáří poloh od hodin (Filip, 5. 12. 2026), a hodiny televize
 * v hospodě nikdo neseřizuje — proto čte čas serveru z odpovědi s polohami.
 *
 * <b>Posun smí jen růst.</b> Odpověď může přijít z mikrocache před webem:
 * běžně až deset vteřin stará, a když web nebo API spadne, vydává cache
 * poslední dobrou odpověď až deset minut (`deploy/cache/default.conf`,
 * `proxy_cache_use_stale`). Stará odpověď nese starý čas, takže posun vždycky
 * jen podhodnotí — nikdy nepřecení. Převzít ji by znamenalo, že „signál"
 * s každou dávkou poskočí zpátky a při výpadku poroste jen do další dávky.
 * Nejvyšší posun, jaký kdy přišel, je proto nejlepší odhad.
 *
 * `null` je „zatím nevím": hodiny televize můžou jít i napřed, takže nula
 * jako výchozí hodnota by byla tvrzení.
 */
export function posunHodin(
  dosavadni: number | null,
  tedServeru: number,
  tedProhlizece: number,
): number {
  const novy = tedServeru - tedProhlizece;
  return dosavadni === null ? novy : Math.max(dosavadni, novy);
}
