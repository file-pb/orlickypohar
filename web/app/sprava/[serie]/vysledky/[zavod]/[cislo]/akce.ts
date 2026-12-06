"use server";

import { redirect } from "next/navigation";
import { NEJVIC_MB } from "@/lib/fotky";
import { prectiPapir } from "@/lib/papir";
import { prohodVRade } from "@/lib/presun";
import {
  nactiZapis,
  nahrajPapir,
  odeberPapir,
  ulozZapis,
  ulozZPapiru,
  type KodVysledku,
  type ZapisRadek,
} from "@/lib/vysledky";

/**
 * Uložení zápisu rozjížďky. Serverová akce, ne javascript v prohlížeči —
 * stejně jako zbytek administrace.
 *
 * <b>Při chybě se zapsaná čísla vracejí v adrese.</b> Vzor „POST, pak
 * přesměruj" by jinak formulář vyprázdnil a pořadatel by po jednom
 * překlepu opisoval z papíru třicet lodí znovu. Třicet řádků po pár
 * znacích se do adresy vejde bez potíží.
 */

const kam = (
  serie: string,
  zavod: string,
  cislo: number,
  zprava: Record<string, string | undefined>,
) => {
  const dotaz = new URLSearchParams();
  for (const [klic, hodnota] of Object.entries(zprava)) if (hodnota) dotaz.set(klic, hodnota);
  const konec = dotaz.size ? `?${dotaz}` : "";

  return `/sprava/${encodeURIComponent(serie)}/vysledky/${encodeURIComponent(zavod)}/${cislo}${konec}`;
};

/**
 * `id~pořadí~kód` po řádcích, oddělené tečkou. Kromě vlnovky jen číslice
 * a písmena, takže se adresa nenafoukne escapováním.
 */
const zakoduj = (radky: ZapisRadek[]) =>
  radky
    .filter((r) => r.poradiVCili != null || r.kod != null)
    .map((r) => `${r.prihlaskaId}~${r.poradiVCili ?? ""}~${r.kod ?? ""}`)
    .join(".");

/**
 * Řádky z formuláře. Sdílí je uložení i přesun, protože obojí posílá
 * celou tabulku — tlačítko přesunu je `submit` téhož formuláře, jen
 * s vlastní akcí.
 */
function radkyZFormulare(formular: FormData): ZapisRadek[] {
  const ids = String(formular.get("lode") ?? "")
    .split(",")
    .filter(Boolean)
    .map(Number);

  return ids.map((id) => {
    const poradi = String(formular.get(`poradi-${id}`) ?? "").trim();
    const kod = String(formular.get(`kod-${id}`) ?? "");

    return {
      prihlaskaId: id,
      poradiVCili: poradi ? Number(poradi) : null,
      kod: kod ? (kod as KodVysledku) : null,
    };
  });
}

/**
 * Posun lodi o místo nahoru nebo dolů.
 *
 * <b>Neukládá nic</b> — jen prohodí dvě čísla a vrátí celou tabulku zpátky
 * do formuláře adresou, stejně jako to po chybě dělá `zapisAkce`. Jinak by
 * každé klepnutí na šipku bylo zápisem do databáze a rozjížďka by se
 * ukládala patnáctkrát, než pořadí sedne.
 *
 * Samotné prohození je čistá funkce `prohodVRade` i s testy — tady
 * zbývá jen formulář, adresa a přesměrování.
 *
 * <b>Směr a loď chodí svázané, ne z tlačítka.</b> `name`/`value` na
 * `submit` s `formAction` míří na serverovou akci, a tam se submitter do
 * `FormData` nedostane — změřeno 16. 11. 2026: v akci dorazilo
 * `presun = null`, zatímco ostatní pole formuláře přišla celá. Tam, kde
 * `action` formuláře je ta samá akce, to funguje a projekt toho jinde
 * využívá (zakládání rozjížďky v kalendáři tak volí mezi cílovou
 * obrazovkou a formulářem).
 */
export async function presunAkce(smer: "nahoru" | "dolu", id: number, formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);
  // Náhled R34 (větev navrh/rozhodci-trat-cil) se nese přes posun.
  const nahled = String(formular.get("nahled") ?? "") || undefined;

  const radky = radkyZFormulare(formular);
  const posun = prohodVRade(radky, id, smer);

  // Mimo řadu, na kraji, nebo nesmyslný vstup: vrátí se, co přišlo.
  // Chybová hláška by tu byla k ničemu — obrazovka tu šipku nenabídla.
  if (!posun) redirect(kam(serie, zavod, cislo, { navrh: zakoduj(radky), nahled }));

  redirect(
    kam(serie, zavod, cislo, {
      navrh: zakoduj(posun.radky),
      prohozeno: posun.prohozeno.join("-"),
      nahled,
    }),
  );
}

export async function zapisAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);
  const nahled = String(formular.get("nahled") ?? "") || undefined;

  const radky = radkyZFormulare(formular);

  // Prohlížeč číslo v poli hlídá sám, ale formulář jde odeslat i jinak —
  // a NaN by API dostalo jako null, tedy tiše jako „bez výsledku".
  if (radky.some((r) => r.poradiVCili != null && !Number.isInteger(r.poradiVCili)))
    redirect(
      kam(serie, zavod, cislo, {
        chyba: "Pořadí v cíli musí být celé číslo.",
        navrh: zakoduj(radky.map((r) => (Number.isInteger(r.poradiVCili) ? r : { ...r, poradiVCili: null }))),
      }),
    );

  // Revize z formuláře: obrazovka ji dostala s načteným zápisem. Bez ní
  // by sada ze starší podoby mohla smazat opravu, o které nevěděla.
  const revize = Number(formular.get("revize") ?? 0);

  const chyba = await ulozZapis(serie, zavod, cislo, radky, revize);

  redirect(
    kam(serie, zavod, cislo, chyba ? { chyba, navrh: zakoduj(radky), nahled } : { stav: "ulozeno", nahled }),
  );
}

/**
 * Přijme zápis přečtený z fotky papíru a uloží ho jako snímek.
 *
 * <b>Rozpoznává člověk s modelem, ne server</b> (oponentura rozhodčího;
 * Filip 27. 10. 2026: *„prostě to někdo načmárá na papír, a vyfotí na
 * mobil. Pak ti to nasype až se probereš."*). Sem tedy přijde text, ne
 * fotka — a aplikace ho jen přečte proti lodím téhle rozjížďky.
 *
 * <b>Lodě se berou ze zápisu, ne z formuláře.</b> Poslat jejich jména
 * skrytým polem by znamenalo věřit tomu, co se vrátilo z prohlížeče,
 * u věci, která rozhoduje o párování řádků.
 *
 * <b>Výsledky to nemění.</b> Po uložení se jde na porovnání, kde se
 * řádky potvrzují jednotlivě proti fotce — rozpoznaný zápis odklepnutý
 * najednou by z chyby stroje udělal výsledek.
 */
export async function zPapiruAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);
  const text = String(formular.get("text") ?? "").trim();

  if (text === "")
    redirect(kam(serie, zavod, cislo, { chyba: "Vlož přečtený zápis, pole je prázdné." }));

  const { data: zapisData } = await nactiZapis(serie, zavod, cislo);
  if (!zapisData)
    redirect(kam(serie, zavod, cislo, { chyba: "Zápis se teď nedaří načíst, zkus to znovu." }));

  const { radky, neprecteno } = prectiPapir(text, zapisData.lode);

  if (radky.length === 0)
    redirect(
      kam(serie, zavod, cislo, {
        chyba:
          "Z vloženého textu se nepodařilo přečíst jedinou loď. Čeká se řádek " +
          "„jméno lodi a za ním pořadí nebo kód“, třeba „LUNA 1“.",
      }),
    );

  const chyba = await ulozZPapiru(serie, zavod, cislo, radky, neprecteno);
  if (chyba) redirect(kam(serie, zavod, cislo, { chyba }));

  redirect(
    `/sprava/${encodeURIComponent(serie)}/vysledky/${encodeURIComponent(zavod)}/${cislo}` +
      `/porovnani?zpapiru=${radky.length}` +
      (neprecteno.length > 0 ? `&nepreceteno=${neprecteno.length}` : ""),
  );
}

/**
 * Fotka papírového zápisu. Autor ani souhlas se neposílají — je to doklad
 * k číslům, ne fotka na web; API je doplní z přihlášeného.
 */
export async function papirAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);
  const soubor = formular.get("soubor");

  if (!(soubor instanceof File) || soubor.size === 0)
    redirect(kam(serie, zavod, cislo, { chyba: "Vyber fotku papírového zápisu." }));
  if (soubor.size > NEJVIC_MB * 1024 * 1024)
    redirect(kam(serie, zavod, cislo, { chyba: `Fotka může mít nejvýš ${NEJVIC_MB} MB.` }));

  const chyba = await nahrajPapir(serie, zavod, cislo, soubor);
  redirect(kam(serie, zavod, cislo, chyba ? { chyba } : { stav: "papir" }));
}

export async function odeberPapirAkce(formular: FormData) {
  const serie = String(formular.get("serie") ?? "");
  const zavod = String(formular.get("zavod") ?? "");
  const cislo = Number(formular.get("cislo") ?? 0);

  const chyba = await odeberPapir(serie, zavod, cislo);
  redirect(kam(serie, zavod, cislo, chyba ? { chyba } : { stav: "papir-odebran" }));
}
