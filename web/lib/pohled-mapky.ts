/**
 * Přiblížení a posun mapky trati v adrese (`?mapa=přiblížení,dx,dy`).
 * Posun je v pixelech na úrovni přiblížení, takže se po stupni zdvojí
 * nebo rozpůlí. V adrese, ne v paměti: funguje bez javascriptu a odkaz
 * se dá poslat (7. 12. 2026).
 */
export type PohledMapky = { pribl: number; dx: number; dy: number };

export function ctiPohled(hodnota: string | undefined): PohledMapky {
  const [p, x, y] = (hodnota ?? "").split(",").map(Number);
  const cele = (n: number) => (Number.isFinite(n) ? Math.round(n) : 0);
  return { pribl: Math.max(0, Math.min(3, cele(p))), dx: cele(x), dy: cele(y) };
}

export function odkazPohledu(zaklad: string, p: PohledMapky): string {
  const bez = zaklad.replace(/#.*$/, "");
  if (p.pribl <= 0) return `${bez}#mapka`;
  const spojka = bez.includes("?") ? "&" : "?";
  return `${bez}${spojka}mapa=${p.pribl},${Math.round(p.dx)},${Math.round(p.dy)}#mapka`;
}
