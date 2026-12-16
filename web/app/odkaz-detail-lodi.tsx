import Link from "@/app/sprava/odkaz";

/** Tlačítko *Detail lodi* v řádku veřejné tabulky (NA9-2). Bez adresy nic. */
export function OdkazDetailLodi({ kam, lod }: { kam?: string; lod: string }) {
  if (!kam) return null;
  return (
    <Link className="tlacitko druhotne detail-lodi-odkaz" href={kam} aria-label={`Detail lodi ${lod}`}>
      Detail lodi
    </Link>
  );
}
