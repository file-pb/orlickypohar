/**
 * <b>Karta trati obrázkem</b> (Filip, 7. 12. 2026; maketa
 * `docs/makety/karta-trati.html`). Stejný jazyk jako karta rozjížďky
 * (`karta-rozjizdky.ts`): dlaždice se stavem, osa stavba → hotovo → přijato
 * a „na koho se čeká". Čisté funkce, ať se dají zkoušet bez stránky.
 *
 * Vstup je jen to, co API už posílá (`TratDto`, `TratNaVyberDto`). Řádek
 * v seznamu nezná důvod vrácení ani `smiHlasitHotovo`; řekne proto méně než
 * rozbalená karta, ale nikdy nic jiného.
 */

export type StavTratiApi = "Rozestaveno" | "Hotovo" | "Prijato" | "Prestavba";

export type FazeTrati = "stavi" | "prestavba" | "vraceno" | "ceka" | "prijato";

/** Kdo je na tahu. Barvy jako u rozjížďky: ty modře, čekání jantarově. */
export type KdoTrat = "ty" | "ceka" | "oprava" | "klid";

export type VstupTrati = {
  stav: StavTratiApi | null | undefined;
  pocetPrvku: number;
  smiPrijmout: boolean;
  /** Jen u rozbalené karty — řádek ho nezná. */
  duvodVraceni?: string | null;
};

export type ObrazTrati = {
  faze: FazeTrati;
  /** Slovo na dlaždici. */
  slovo: string;
  /** Kolik zastávek osy je hotových (0–3); „ted" je ta další. */
  hotovo: number;
  /** Krátká věta pod zvýrazněnou zastávkou. */
  pod: string;
  tah: { kdo: KdoTrat; nadpis: string };
};

export const ZASTAVKY_TRATI = ["boje", "hlas", "zamek"] as const;
export const NAZVY_ZASTAVEK_TRATI = { boje: "Stavba", hlas: "Hotovo", zamek: "Přijato" } as const;

export function fazeTrati(v: Pick<VstupTrati, "stav" | "duvodVraceni">): FazeTrati {
  if (v.stav === "Prijato") return "prijato";
  if (v.stav === "Hotovo") return "ceka";
  if (v.duvodVraceni) return "vraceno";
  return v.stav === "Prestavba" ? "prestavba" : "stavi";
}

export function obrazTrati(v: VstupTrati): ObrazTrati {
  const faze = fazeTrati(v);
  const prazdna = v.pocetPrvku === 0;
  switch (faze) {
    case "prijato":
      return { faze, slovo: "přijatá", hotovo: 3, pod: "", tah: { kdo: "klid", nadpis: "Platí" } };
    case "ceka":
      return v.smiPrijmout
        ? { faze, slovo: "hotová", hotovo: 2, pod: "na tobě", tah: { kdo: "ty", nadpis: "Zkontroluj a rozhodni" } }
        : { faze, slovo: "hotová", hotovo: 2, pod: "rozhodčí", tah: { kdo: "ceka", nadpis: "Čeká se na rozhodčího" } };
    case "vraceno":
      return { faze, slovo: "vrácená", hotovo: 0, pod: "oprava", tah: { kdo: "oprava", nadpis: "Oprav a nahlas znovu" } };
    case "prestavba":
      return { faze, slovo: "přestavba", hotovo: 0, pod: prvku(v.pocetPrvku), tah: { kdo: "ty", nadpis: "Přestav a nahlas hotovo" } };
    default:
      return prazdna
        ? { faze, slovo: "staví se", hotovo: 0, pod: "prázdná", tah: { kdo: "ty", nadpis: "Postav první prvek" } }
        : { faze, slovo: "staví se", hotovo: 0, pod: prvku(v.pocetPrvku), tah: { kdo: "ty", nadpis: "Postav a nahlas hotovo" } };
  }
}

/**
 * <b>Zámek jízdy</b> (TR7, Filip 14. 12. 2026, varianta A — dlaždice).
 * Trať, na které se jede rozjížďka (od vyzývacího znamení do konce),
 * dostane místo „Platí" dlaždici s větou, proč ji nejde změnit. Číslo
 * rozjížďky posílá server (`zamcenoJizdou`); obrazovka čas nepočítá.
 */
export function zamekJizdy(zamcenoJizdou: number | null | undefined): string | null {
  return zamcenoJizdou ? `Zamčeno, jede se ${zamcenoJizdou}. rozjížďka` : null;
}

/** 1 prvek, 2–4 prvky, 5 a 0 prvků. */
export function prvku(n: number): string {
  if (n === 1) return "1 prvek";
  if (n >= 2 && n <= 4) return `${n} prvky`;
  return `${n} prvků`;
}

/**
 * Čísla tratí podle pořadí vzniku. API vydává seznam od nejnovější, takže
 * se počítá odzadu — „Trať 1" je první postavená, jako v okně regaty.
 */
export function cislaTrati(trate: readonly { id: number }[]): Map<number, number> {
  return new Map([...trate].reverse().map((t, i) => [t.id, i + 1]));
}

/**
 * Čip kontroly stavby: start, cíl, značky. Krátce — dlouhá věta s radou
 * patří do `title`, ne na obrazovku.
 */
export type CipKontroly = { ok: boolean; text: string; pod?: string; rada?: string; ikona: "start" | "cil" | "boje" };

export function cipyKontroly(prvky: readonly { typ: string; smer?: string | null }[]): CipKontroly[] {
  const start = prvky.find((p) => p.typ === "Start");
  const cil = prvky.some((p) => p.typ === "Cil");
  const znacek = prvky.filter((p) => p.typ !== "Start" && p.typ !== "Cil").length;
  return [
    start
      ? start.smer
        ? { ok: true, ikona: "start", text: "start", pod: `směr ${start.smer}` }
        : { ok: false, ikona: "start", text: "start bez směru", rada: "Bez směru se nepozná strana konců linie." }
      : { ok: false, ikona: "start", text: "start chybí", rada: "Pípni oba konce startovní linie." },
    cil
      ? { ok: true, ikona: "cil", text: "cíl" }
      : { ok: false, ikona: "cil", text: "cíl chybí", rada: "Pípni cíl, nebo ho dej na start." },
    znacek > 0
      ? { ok: true, ikona: "boje", text: znacek === 1 ? "1 značka" : znacek < 5 ? `${znacek} značky` : `${znacek} značek` }
      : { ok: false, ikona: "boje", text: "žádná značka" },
  ];
}
