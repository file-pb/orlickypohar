import Link from "next/link";

/**
 * Drobečková navigace. Poslední položka je místo, kde stojíš, takže není
 * odkaz — odkaz sám na sebe je jen šum, stejně jako „Domů" na domovské
 * stránce.
 *
 * Skládá se z toho, co stránka stejně zná; nic se pro ni nenačítá. Nahrazuje
 * dřívější „← zpět na ročník", což byla drobečková navigace pro jedinou
 * úroveň — jenže z ní nešlo skočit dál než o krok.
 *
 * <b>Odkaz na poslední položce se zahazuje tady</b>, ne u každé stránky:
 * půlka cest ve správě začíná „hlavou", která se vykreslí i ve stavu
 * „nemáš práva", a ta hlava pak nese tentýž seznam jako celá stránka. Kdyby
 * si každá sama rozhodovala, jestli poslední drobeček odkaz má, bylo by to
 * patnáct míst, kde se to dá splést.
 */
export type Drobek = { text: string; kam?: string };

export function Drobecky({ cesta }: { cesta: Drobek[] }) {
  return (
    <nav className="drobecky" aria-label="Kde jsem">
      {cesta.map((d, i) => {
        const kam = i === cesta.length - 1 ? undefined : d.kam;

        return (
          <span key={`${d.text}-${i}`}>
            {/* Oddělovač patří před položku, ne za ni — za poslední by visel
                do prázdna. */}
            {i > 0 && <span className="oddelovac" aria-hidden="true">»</span>}
            {kam ? <Link href={kam}>{d.text}</Link> : <span aria-current="page">{d.text}</span>}
          </span>
        );
      })}
    </nav>
  );
}

/**
 * Cesta ve správě. <b>Skládá se z adresy, ne z toho, odkud kdo přišel</b> —
 * a to je ta oprava: drobečky říkaly „Domů » Ročník » Správa" a mířily
 * „Ročník" na veřejnou stránku, takže vypadaly jako cesta nahoru, a přitom
 * ze správy vedly ven. U bójí a směrnic zase začínaly „Domů » Kalendář",
 * ačkoliv se na ně chodí z rozcestníku ročníku (Filip, 9. 10. 2026:
 * „nahoře se mi cesta nějak přehodí a to neodpovídá realitě").
 *
 * Tvar je <b>Domů » Ročník » …</b>. *Správa* mezi nimi stála do NA11
 * (16. 12. 2026), dokud byl `/sprava` rozcestník; teď vede rovnou do ročníku,
 * takže by to byly dva drobečky na totéž místo.
 *
 * „Ročník" se jmenuje „Ročník" a ne svým názvem schválně: název má
 * „Orlický pohár 2026 (nanečisto)" dvacet osm znaků a na telefonu by
 * z drobečků udělal odstavec. Jméno ročníku stojí v podtitulku stránky.
 */
export function drobeckySpravy(serie: string, dal: Drobek[] = []): Drobek[] {
  return [
    { text: "Domů", kam: "/" },
    { text: "Ročník", kam: `/sprava/${encodeURIComponent(serie)}` },
    ...dal,
  ];
}

/** Cesta mimo ročník: Domů » Web » …, Domů » Ladění » … Patro samo stránku nemá. */
export function drobeckyWebu(patro: "Web" | "Ladění", dal: Drobek[] = []): Drobek[] {
  return [{ text: "Domů", kam: "/" }, { text: patro }, ...dal];
}

/**
 * Drobeček jedné regaty. Míří na <b>její vlastní stránku ve správě</b>
 * (od 29. 10. 2026). Do té doby vedl na kotvu její karty na rozcestníku
 * ročníku, protože regata vlastní stránku neměla — kdo se z výsledků chtěl
 * dostat do přihlášek, musel přes seznam všech regat.
 */
export function drobekRegaty(serie: string, zavod: string, nazev?: string | null): Drobek {
  return {
    text: nazev ?? "Regata",
    kam: `/sprava/${encodeURIComponent(serie)}/zavod/${encodeURIComponent(zavod)}`,
  };
}
