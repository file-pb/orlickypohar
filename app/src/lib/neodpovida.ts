/**
 * Server neodpovídá — a co s tím obrazovka řekne.
 *
 * <b>Proč to existuje</b> (Filipovo video, 11. 12. 2026): během nasazení
 * serveru (pár minut) visela appka na „Moment…" a *Moje lodě* zůstaly
 * prázdné, takže to vypadalo, že se telefon odpojil od účtu. Účet přitom
 * připojený byl, jen server chvíli neodpovídal. Appka má v tu chvíli říct
 * pravdu, ne mlčet a ne tvrdit „nikdo není přihlášený".
 *
 * Čisté funkce bez React Native, aby se rozhodnutí dalo vyzkoušet v Node
 * (`testy/neodpovida.test.ts`).
 */

/**
 * Jak dlouho se čeká na <b>hlavičky</b> odpovědi u čtení. Tělo se do limitu
 * nepočítá: časovač se zruší, jakmile server odpoví, takže velký ročník
 * na slabém signálu se dočte i za minutu.
 *
 * Bez limitu čekal telefon tak dlouho, jak dovolil systém (iOS 60 s)
 * a proxy před serverem (Cloudflare až 100 s) — přesně to „Moment…".
 */
export const LIMIT_CTENI_MS = 15_000;

/**
 * Zápisy limit <b>nemají</b>, s jedinou výjimkou napojení účtu. Nahrání trasy
 * nebo snímku na slabém signálu trvá klidně déle než čtení a přerušený
 * zápis by se opakoval donekonečna. Napojení je malé a člověk nad ním čeká.
 */
export const LIMIT_NAPOJENI_MS = 15_000;

/**
 * Stav, které nejsou odpovědí naší aplikace, ale cesty k ní: proxy bez
 * běžícího kontejneru (502–504, Cloudflare 520–524), přetížení (503)
 * a vypršení (408). <b>404 sem nepatří obecně</b> — veřejné čtení jím říká
 * „nepublikováno"; u cest, které aplikace nikdy 404 nevrátí, ho volající
 * přidá sám (`nactiZaSebe`, volba `vypadek404`).
 */
export function jeVypadek(stav: number): boolean {
  return stav === 408 || stav >= 500;
}

/** Proč server neodpověděl. Na obrazovce se to nerozlišuje, v testech ano. */
export type Proc = 'limit' | 'sit' | 'server';

/**
 * Server neodpověděl včas, nedoletělo se, nebo odpověděla proxy místo něj.
 *
 * <b>Není to odmítnutí.</b> Klíč, účet ani nic jiného se kvůli tomu nesmí
 * zapomenout — za pár minut server odpoví a všechno platí jako předtím.
 *
 * Vlastnosti se přiřazují v těle: testy jedou na Node, který TypeScript
 * jen odstraňuje a parametrové vlastnosti neumí.
 */
export class ServerNeodpovida extends Error {
  readonly proc: Proc;
  readonly stav: number | null;
  constructor(proc: Proc, stav: number | null = null) {
    super(
      proc === 'limit'
        ? 'Server neodpověděl včas.'
        : proc === 'server'
          ? `Server teď neodpovídá (${stav ?? '?'}).`
          : 'Na server se teď nedá dovolat.',
    );
    this.name = 'ServerNeodpovida';
    this.proc = proc;
    this.stav = stav;
  }
}

/**
 * Je ta chyba „server teď není k zastižení"? Patří sem i holé selhání
 * `fetch` — v React Native `TypeError: Network request failed`, stejně
 * tak v Node.
 */
export function jeNedostupnost(e: unknown): boolean {
  return e instanceof ServerNeodpovida || e instanceof TypeError;
}

/** Nadpis karty, když server neodpovídá. */
export const VETA_NEODPOVIDA = 'Server teď neodpovídá.';
/**
 * Druhá věta. Platí jen tam, kde se ptá za účet: `nactiZaSebe` bez klíče
 * nebo tokenu na síť vůbec nejde, takže chyba sítě znamená, že telefon
 * doklad má.
 */
export const VETA_UCET_DRZI = 'Účet máš v telefonu připojený, nic se neztratilo. Appka to za chvíli zkusí znovu sama.';

/**
 * Co obrazovka za účet ukáže. <b>Chyba spojení nikdy není „nikdo" ani
 * „nic tu není"</b> — prázdný seznam lodí vypadal jako odpojený účet.
 *
 * - `obsah`: `nacita` (točítko), `data`, `nikdo` (nepřihlášený — jen když
 *   server doopravdy odpověděl, že nikdo), `nic` (nevíme, nic neukazovat);
 * - `neodpovida`: karta *Server teď neodpovídá* se *Zkusit znovu*;
 * - `chyba`: jiná chyba, jejíž zprávu obrazovka vypíše.
 *
 * Při automatickém opakování zůstává karta stát: chyba se maže až
 * úspěchem, takže točítko nepřebliká přes větu.
 */
export function coUkazat<T>(s: { nacita: boolean; data: T | null; chyba: unknown }): {
  obsah: 'nacita' | 'data' | 'nikdo' | 'nic';
  neodpovida: boolean;
  chyba: string | null;
} {
  if (s.chyba != null) {
    const neodpovida = jeNedostupnost(s.chyba);
    return {
      obsah: s.data !== null ? 'data' : 'nic',
      neodpovida,
      chyba: neodpovida
        ? null
        : s.chyba instanceof Error
          ? s.chyba.message
          : 'Data se nepodařilo načíst.',
    };
  }
  if (s.data !== null) return { obsah: 'data', neodpovida: false, chyba: null };
  return { obsah: s.nacita ? 'nacita' : 'nikdo', neodpovida: false, chyba: null };
}

/**
 * Za kolik ms se zkusí znovu po `pokus`-tém nepovedeném (od nuly).
 * Nasazení trvá dvě až čtyři minuty; po půl minutě se zkouší dál
 * po půl minutě, aby se telefon dozvěděl o návratu brzy, ale nebušil.
 */
export function dalsiPokusZa(pokus: number): number {
  const rada = [5_000, 10_000, 20_000];
  return pokus < rada.length ? rada[Math.max(0, pokus)] : 30_000;
}
