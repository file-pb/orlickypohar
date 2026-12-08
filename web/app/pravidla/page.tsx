import { Boky } from "@/app/boky";

export const metadata = {
  title: "Jak se počítají body",
  description: "Nízkobodový systém, kódy, neúčast, 24hodinovka, škrty a rozstřel shody v Orlickém poháru.",
};

/**
 * Veřejné vysvětlení bodování.
 *
 * Není to jen servis pro čtenáře. **Vystavuje to naše předpoklady na světlo** —
 * co je doložené z výsledkových listin a co je zatím dohad. Kdo tomu rozumí
 * líp než my (rozhodčí), uvidí rozdíl bez toho, aby mu někdo posílal dotazník.
 */
export default function Pravidla() {
  return (
    <Boky>
      <h1>Jak se počítají body</h1>
      {/* Krátké znění (Filip, 9. 12. 2026: texty pro uživatele, ne pro
          analytika). Co je doložené sešitem rozhodčího a co zůstává
          otevřené, je v docs/PLAN.md a v testech SerieTests. */}
      <p className="podtitulek">
        Nízkobodový systém podle{" "}
        <a href="https://rules.sailing.cz/#dodatek-a" target="_blank" rel="noopener noreferrer">
          Dodatku A Závodních pravidel jachtingu
        </a>
        . Nejméně bodů vyhrává.
      </p>

      <h2>V regatě: vítěz má 1 bod</h2>
      <p>
        V každé rozjížďce dostane loď body podle <b>pořadí ve své kategorii</b>; body
        regaty jsou jejich součet. Kdo nedojel (<code>DNS</code>, <code>DNF</code>,{" "}
        <code>RET</code>, <code>DSQ</code>…), dostane počet přihlášených lodí kategorie
        plus jedna.
      </p>
      <p>
        Okruhová regata od <b>čtyř rozjížděk</b> škrtá jeden nejhorší výsledek.
      </p>

      <h2>V poháru: vítěz má 0 bodů</h2>
      <p>
        Z každé regaty jde do poháru <b>pořadí v kategorii mínus jedna</b>.
      </p>
      <ul>
        <li>
          <b>Neúčast</b> (<code>DNC</code>): počet přihlášených lodí kategorie.
        </li>
        <li>
          <b>Diskvalifikace v regatě</b> (<code>DSQ</code>): 20 bodů.
        </li>
        <li>
          <b>24hodinovka</b> je bonus: vítěz −1, druhý 0, třetí 1.
        </li>
        <li>
          Od devíti regat se škrtají <b>dva</b> nejhorší výsledky, i dvacítka za
          diskvalifikaci.
        </li>
      </ul>

      <h2>Shoda bodů</h2>
      <ol>
        <li>
          víc lepších umístění (prvních, pak druhých…), bez škrtnutých;
        </li>
        <li>
          pak poslední regata, kterou obě lodě dokončily a nemají ji škrtnutou.
        </li>
      </ol>
    </Boky>
  );
}
