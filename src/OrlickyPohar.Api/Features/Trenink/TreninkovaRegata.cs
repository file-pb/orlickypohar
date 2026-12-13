using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Features.Trenink;

/// <summary>
/// Výchozí stav trénovacího ročníku — ročník, na kterém se dá nanečisto
/// projít celý den regaty a každou noc se vrátí, jak byl.
/// <para>
/// Filip, 12. 12. 2026: *„bylo by dobré udělat trénovací regatu a každou
/// noc ji vynulovat, aby se na ni dalo trénovat ovládání. Díky tomu bychom
/// mohli uvést ročník 2027 do výchozího stavu a připravit jej na sezónu,
/// a zároveň bychom mohli stále aplikačně trénovat usecases."*
/// </para>
/// <para>
/// <b>Vlastní ročník, ne regata v ostrém.</b> Nulování maže a znovu zakládá
/// všechno, co k ročníku patří; kdyby bydlelo v roce 2027, dělila by ostrá
/// data od noční smyčky jediná podmínka v dotazu. Takhle je dělí celý
/// ročník a příznak <c>Trenink</c>, bez kterého nulování odmítne běžet.
/// </para>
/// <para>
/// <b>Regata je vždycky dnes.</b> Trénuje se ovládání dne regaty — prezence,
/// start, cíl, uznání —, a to se správě otevírá podle data. Ročník vzniklý
/// jednou s pevným datem by den po nulování trénovat nešel.
/// </para>
/// <para>
/// <b>Jména jsou vymyšlená.</b> Skutečná jména lodí má ročník nanečisto,
/// a ten má k nim pruh o simulovaných datech. Trénink je ale místo, kde se
/// zapisují nesmysly a pak se mažou — a ta věta se nemá vázat k žádné
/// skutečné posádce.
/// </para>
/// </summary>
public static class TreninkovaRegata
{
    /// <summary>Adresa trénovacího ročníku. Je i v rozhodnutí, co nulovat.</summary>
    public const string Slug = "trenink";

    /// <summary>Adresa jediné regaty v něm.</summary>
    public const string SlugRegaty = "trenovaci-regata";

    private static readonly (string Nazev, string Plachta, string Kategorie, string Jmeno, string Prijmeni)[] Flotila =
    [
        ("Vlaštovka", "CZE 101", "Nad7m", "Tomáš", "Trénovací"),
        ("Pampeliška", "CZE 102", "Nad7m", "Jana", "Trénovací"),
        ("Bouřňák", "CZE 103", "Nad7m", "Petr", "Trénovací"),
        ("Kapka", "CZE 201", "Pod7m", "Eva", "Trénovací"),
        ("Oblázek", "CZE 202", "Pod7m", "Martin", "Trénovací"),
        ("Pěna", "CZE 203", "Pod7m", "Lucie", "Trénovací"),
        ("Střela", "CZE 301", "Race", "Ondřej", "Trénovací"),
        ("Jiskra", "CZE 302", "Race", "Klára", "Trénovací"),
    ];

    /// <summary>
    /// Ročník, jak má po nulování vypadat: flotila přihlášená, regata
    /// vypsaná na dnešek, žádná rozjížďka a žádný výsledek.
    /// <para>
    /// <b>Stav regaty je <c>Vypsany</c>, ne <c>Probihajici</c>.</b> Trénink
    /// má začínat tam, kde začíná den — u prezence a rozpravy. Kdo chce
    /// trénovat cíl, dojde k němu stejnou cestou jako u vody, a to je na
    /// tréninku to cenné.
    /// </para>
    /// </summary>
    public static SerieVstup Vstup(DateOnly dnes) =>
        new(
            Slug: Slug,
            Nazev: $"Trénovací pohár {dnes.Year}",
            Rok: dnes.Year,
            Kategorie:
            [
                new KategorieVstup("Race", 1),
                new KategorieVstup("Nad7m", 2),
                new KategorieVstup("Pod7m", 3),
            ],
            Osoby: [.. Flotila.Select(l => new OsobaVstup(Klic(l.Nazev), l.Jmeno, l.Prijmeni))],
            Lode:
            [
                .. Flotila.Select(l =>
                    new LodVstup(Klic(l.Nazev), l.Nazev, l.Plachta, null, Klic(l.Nazev))),
            ],
            Prihlasky: [.. Flotila.Select(l => new PrihlaskaVstup(Klic(l.Nazev), l.Kategorie))],
            Zavody:
            [
                new ZavodVstup(
                    Slug: SlugRegaty,
                    Nazev: "Trénovací regata",
                    Datum: dnes,
                    Poradi: 1,
                    Ucasti: [],
                    Rozjizdky: [],
                    Stav: StavZavodu.Vypsany),
            ],
            // Trénink se nepublikuje do seznamu ročníků (`/serie`), ale
            // publikovaný být musí: nepublikovaný ročník čtenář nevidí ani
            // přes přímou adresu, a tabule trénovací regaty by nešla pustit.
            Publikovano: true,
            Trenink: true);

    /// <summary>Klíč uvnitř souboru. Jméno lodi je v trénovací flotile unikátní.</summary>
    private static string Klic(string nazev) => nazev.ToLowerInvariant();
}
