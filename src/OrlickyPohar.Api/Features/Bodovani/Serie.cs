using System.Globalization;

namespace OrlickyPohar.Api.Features.Bodovani;

/// <summary>
/// Co si loď odnesla z jedné zastávky. <c>Misto</c> je pořadí v kategorii;
/// loď bez umístění (neúčast, diskvalifikace v závodě) ho nemá a nemá ani
/// co počítat v rozstřelu. <c>Kod</c> je <c>DNC</c> nebo <c>DSQ</c>, jinak prázdný.
/// </summary>
public record BodyZeZastavky(int Body, int? Misto = null, string? Kod = null);

/// <summary>Body lodi ze zastávky i s tím, odkud se vzaly.</summary>
public record BodyDoSerieLodi(string Lod, string Kategorie, int Body, int? Misto, string? Kod)
{
    public BodyZeZastavky DoSerie => new(Body, Misto, Kod);
}

/// <summary>Loď v seriálu a co jí přišlo z každé odjeté zastávky, v pořadí zastávek.</summary>
public record LodVSerii(string Lod, IReadOnlyList<BodyZeZastavky> Zastavky);

/// <summary>
/// Průběžné pořadí jedné lodi. Dvě čísla schválně: součet všeho a součet
/// po škrtech. Rozhodčí vede v sešitu obojí a rozdíl mezi nimi rozhoduje
/// o pořadí, takže zahodit jedno by znamenalo zahodit informaci.
/// <para>
/// <c>Skrtnuto</c> je součet škrtnutých bodů, <c>Skrtnute</c> indexy
/// škrtnutých zastávek.
/// </para>
/// </summary>
public record PoradiVSerii(
    string Lod,
    int Body,
    int Poradi,
    int BodyPoSkrtu,
    int PoradiPoSkrtu,
    int? Skrtnuto,
    IReadOnlyList<int> Skrtnute,
    // Proč je před následující lodí se stejnými body po škrtu; jinak prázdné.
    ShodaBodu? Shoda = null);

/// <summary>
/// Pravidla seriálu podle podkladů rozhodčího Miloše Zvonaře
/// (<i>Pravidla pro výpočet pořadí po kategoriích v Orlické sérii</i>,
/// doručeno 22. 9. 2026). Jednotlivé regaty se bodují podle svých pravidel;
/// tady je jen to, co z nich jde do seriálu.
/// </summary>
public static class SerieBodovani
{
    /// <summary>
    /// Diskvalifikace v regatě. Pevné číslo, nezávislé na počtu lodí.
    /// <para>
    /// Zůstává jako zkratka k verzi 1; výpočet si hodnotu bere
    /// z <see cref="PravidlaBodovani"/> ročníku, aby změna pravidla
    /// nepřepsala uzavřený ročník.
    /// </para>
    /// </summary>
    public const int BodyZaDiskvalifikaci = 20;

    /// <summary>
    /// Co si lodě ze zastávky odnesou do seriálu.
    /// <list type="bullet">
    /// <item>Loď s umístěním: <b>pořadí v kategorii mínus jedna</b>, vítěz má
    /// nulu. <paramref name="posun"/> přičte bonus zastávky — u 24hodinovky
    /// −1, takže vítěz má −1, druhý 0.</item>
    /// <item>Diskvalifikace v regatě: 20 bodů.</item>
    /// <item>Loď z <paramref name="lodeRocniku"/>, která na zastávce nebyla:
    /// <b>tolik bodů, kolik lodí její kategorie bylo přihlášených do
    /// závodu</b> — místo o jedno horší než poslední, jako v A5.2. Bez
    /// bonusu i bez koeficientu — sešit to tak u 24hodinovky dělá.</item>
    /// </list>
    /// <para>
    /// Jsou to dvě různé stupnice, ne jedna posunutá: v závodě má vítěz jeden
    /// bod, v seriálu nula. Pořadí je vždy uvnitř <b>kategorie</b>, i když se
    /// závod vyhodnocoval jako celé pole.
    /// </para>
    /// </summary>
    /// <param name="koeficient">
    /// Váha závodu v seriálu, běžně 1. Žádná zastávka ročníku 2026 ji nemá
    /// jinou, takže zaokrouhlení je zatím nedoložené.
    /// </param>
    public static IReadOnlyList<BodyDoSerieLodi> BodyDoSerie(
        IEnumerable<VysledekZavodu> vysledkyZavodu,
        IEnumerable<(string Lod, string Kategorie)>? lodeRocniku = null,
        decimal koeficient = 1.0m,
        int posun = 0,
        IReadOnlyDictionary<string, int>? prihlasenoDoZavodu = null,
        PravidlaBodovani? pravidla = null)
    {
        pravidla ??= PravidlaBodovani.Posledni;
        var vysledky = vysledkyZavodu.ToList();

        var body = vysledky.Select(v => v.Diskvalifikovana
            ? new BodyDoSerieLodi(v.Lod, v.Kategorie, pravidla.BodyZaDiskvalifikaci, null, "DSQ")
            : new BodyDoSerieLodi(v.Lod, v.Kategorie,
                (int)Math.Round((v.Poradi - 1) * koeficient, MidpointRounding.AwayFromZero) + posun,
                v.Poradi, null))
            .ToList();

        var byly = vysledky.Select(v => v.Lod).ToHashSet();
        // Přihlášené do závodu; loď s výsledkem mezi nimi je vždycky.
        var pocetVKategorii = vysledky.GroupBy(v => v.Kategorie).ToDictionary(g => g.Key, g => g.Count());
        foreach (var (kategorie, pocet) in prihlasenoDoZavodu ?? new Dictionary<string, int>())
            pocetVKategorii[kategorie] = Math.Max(pocet, pocetVKategorii.GetValueOrDefault(kategorie));

        foreach (var (lod, kategorie) in lodeRocniku ?? [])
            if (!byly.Contains(lod))
                body.Add(new BodyDoSerieLodi(lod, kategorie,
                    pocetVKategorii.GetValueOrDefault(kategorie), null, "DNC"));

        return body;
    }

    /// <summary>
    /// Průběžné pořadí v jedné kategorii.
    /// <para>
    /// Škrtá se <paramref name="pocetSkrtu"/> nejhorších zastávek; kolik to
    /// je, určuje série. Škrtnout se dá i dvacítka za diskvalifikaci i −1 ze
    /// 24hodinovky, jen poslední výsledek se neškrtá nikdy.
    /// </para>
    /// <para>
    /// Shodu bodů rozhoduje <see cref="Rozstrel"/>.
    /// </para>
    /// </summary>
    public static IReadOnlyList<PoradiVSerii> Poradi(
        IEnumerable<LodVSerii> lode, int pocetSkrtu = 1)
    {
        var radky = lode.Select(l =>
        {
            var skrtnout = Math.Min(pocetSkrtu, Math.Max(l.Zastavky.Count - 1, 0));

            // Při stejných bodech se škrtá dřívější zastávka — ZPJ A2.1,
            // potvrdil rozhodčí 22. 9. 2026.
            var skrtnute = l.Zastavky
                .Select((z, i) => (z, i))
                .OrderByDescending(x => x.z.Body)
                .ThenBy(x => x.i)
                .Take(skrtnout)
                .Select(x => x.i)
                .Order()
                .ToList();

            return new Radek(l, skrtnute);
        }).ToList();

        var podleBodu = Serad(radky, skrty: false);
        var podleSkrtu = Serad(radky, skrty: true);

        // Sousedé v pořadí po škrtu: kdo má s dalším shodu, nese i důvod.
        var vPoradi = radky.OrderBy(r => podleSkrtu[r.Lod.Lod]).ToList();
        var shody = vPoradi.Zip(vPoradi.Skip(1))
            .Where(d => d.First.Body(skrty: true) == d.Second.Body(skrty: true))
            .ToDictionary(d => d.First.Lod.Lod, d => Rozhodni(d.First, d.Second, skrty: true).Proc);

        return radky
            .Select(r =>
            {
                var body = r.Lod.Zastavky.Sum(z => z.Body);
                var skrtnuto = r.Skrtnute.Sum(i => r.Lod.Zastavky[i].Body);
                return new PoradiVSerii(
                    r.Lod.Lod, body, podleBodu[r.Lod.Lod],
                    body - skrtnuto, podleSkrtu[r.Lod.Lod],
                    r.Skrtnute.Count > 0 ? skrtnuto : null,
                    r.Skrtnute,
                    shody.GetValueOrDefault(r.Lod.Lod));
            })
            .OrderBy(p => p.PoradiPoSkrtu)
            .ToList();
    }

    /// <summary>
    /// <b>Pořadí po škrtu, jaké bylo před poslední zastávkou</b> — z něj se
    /// čte posun v poháru (tabule F2 a F6, web; dohodnuto 5. 12. 2026).
    /// <para>
    /// Žádné nové pravidlo: řady se zkrátí o poslední zastávku a spočítají
    /// znovu přes <see cref="Poradi"/>. Strop na škrty se tím bere z kratší
    /// řady každé lodi zvlášť, takže posun na zastávce, kde naskočí další
    /// škrt, obsahuje i ten škrt — je to <b>posun v pořadí</b>, ne „posun za
    /// dnešní jízdu". Druhý vzorec na škrty by se při první opravě rozešel.
    /// </para>
    /// <para>
    /// <paramref name="rady"/> jsou body po zastávkách v pořadí zastávek,
    /// prázdné místo tam, kde loď nemá z čeho počítat. Loď, která před
    /// poslední zastávkou nic neměla, ve výsledku chybí; u první zastávky
    /// chybí všechny.
    /// </para>
    /// </summary>
    public static IReadOnlyDictionary<string, int> PoradiPredPosledni(
        IEnumerable<(string Lod, IReadOnlyList<BodyZeZastavky?> Rada)> rady, int pocetSkrtu)
    {
        var seznam = rady.ToList();
        var zastavek = seznam.Count == 0 ? 0 : seznam.Max(r => r.Rada.Count);
        if (zastavek < 2) return new Dictionary<string, int>();

        var pred = seznam
            .Select(r => new LodVSerii(r.Lod,
                [.. r.Rada.Take(zastavek - 1).Where(b => b is not null).Select(b => b!)]))
            .Where(l => l.Zastavky.Count > 0);

        return Poradi(pred, pocetSkrtu).ToDictionary(p => p.Lod, p => p.PoradiPoSkrtu);
    }

    private sealed record Radek(LodVSerii Lod, IReadOnlyList<int> Skrtnute)
    {
        public int Body(bool skrty) =>
            Lod.Zastavky.Where((_, i) => !skrty || !Skrtnute.Contains(i)).Sum(z => z.Body);

        /// <summary>Umístění, která se počítají, vzestupně.</summary>
        public List<int> Mista(bool skrty) =>
        [
            .. Lod.Zastavky
                .Where((z, i) => z.Misto is not null && (!skrty || !Skrtnute.Contains(i)))
                .Select(z => z.Misto!.Value)
                .Order(),
        ];
    }

    private static Dictionary<string, int> Serad(List<Radek> radky, bool skrty) =>
        radky
            .OrderBy(r => r.Body(skrty))
            .ThenBy(r => r, new Rozstrel(skrty))
            .ThenBy(r => r.Lod.Lod, Jmena.Cesky)
            .Select((r, i) => (r.Lod.Lod, Poradi: i + 1))
            .ToDictionary(x => x.Lod, x => x.Poradi);

    /// <summary>
    /// Rozstřel shody bodů podle pravidel seriálu:
    /// <list type="number">
    /// <item><b>Počet 1. míst, pak 2. míst…</b> — lepší dojezdy berou lepší
    /// místo. Počítají se umístění, ne body: −1 ze 24hodinovky je první
    /// místo stejně jako nula jinde. Škrtnuté výsledky se nepočítají.</item>
    /// <item><b>Poslední regata sezóny, kterou obě lodě dokončily</b> na
    /// bodovaném místě a ani jedné z nich se neškrtá.</item>
    /// </list>
    /// Ověřeno na shodách v sešitu rozhodčího po Poháru Slunce; jediná, která
    /// nesedí (JOY a Charlotte III), je otázka na rozhodčího.
    /// </summary>
    private sealed class Rozstrel(bool skrty) : IComparer<Radek>
    {
        public int Compare(Radek? a, Radek? b) =>
            a is null || b is null ? 0 : Rozhodni(a, b, skrty).Kdo;
    }

    /// <summary>
    /// Jediné místo, kde se shoda rozhoduje: vrací, kdo je napřed (záporné =
    /// <paramref name="a"/>), i <b>co o tom rozhodlo</b>. Věta pod tabulkou
    /// se skládá z téhož, takže se s pořadím nemůže rozejít (VY9-3).
    /// </summary>
    private static (int Kdo, ShodaBodu Proc) Rozhodni(Radek a, Radek b, bool skrty)
    {
        // Seřazená umístění prvek po prvku. Kdo má na stejné pozici lepší
        // místo, má ho víc; když jednomu umístění dojdou, má jich druhý
        // víc a je napřed.
        var ma = a.Mista(skrty);
        var mb = b.Mista(skrty);
        var spolecne = Math.Min(ma.Count, mb.Count);
        for (var i = 0; i < spolecne; i++)
            if (ma[i] != mb[i]) return PodleMista(ma[i].CompareTo(mb[i]), Math.Min(ma[i], mb[i]));
        if (ma.Count != mb.Count)
            return PodleMista(mb.Count.CompareTo(ma.Count), (ma.Count > mb.Count ? ma : mb)[spolecne]);

        for (var i = Math.Min(a.Lod.Zastavky.Count, b.Lod.Zastavky.Count) - 1; i >= 0; i--)
        {
            if (skrty && (a.Skrtnute.Contains(i) || b.Skrtnute.Contains(i))) continue;
            var (x, y) = (a.Lod.Zastavky[i].Misto, b.Lod.Zastavky[i].Misto);
            if (x is null || y is null) continue;
            if (x != y)
                return (x.Value.CompareTo(y.Value),
                    new ShodaBodu(b.Lod.Lod, DuvodShody.PosledniRegata, x, Proti: y, Zastavka: i));
        }

        return (0, new ShodaBodu(b.Lod.Lod, DuvodShody.Abeceda));

        (int, ShodaBodu) PodleMista(int kdo, int misto) =>
            (kdo, new ShodaBodu(b.Lod.Lod, DuvodShody.PocetMist, misto,
                ma.Count(m => m == misto), mb.Count(m => m == misto)));
    }
}

/// <summary>Co rozhodlo shodu bodů v seriálu (viz <see cref="SerieBodovani"/>).</summary>
public enum DuvodShody
{
    /// <summary>Víc lepších umístění.</summary>
    PocetMist,

    /// <summary>Poslední regata, kterou dokončily obě lodě.</summary>
    PosledniRegata,

    /// <summary>Nerozhodlo nic z pravidel, lodě stojí podle abecedy.</summary>
    Abeceda,
}

/// <summary>Proč loď stojí před další lodí se stejnými body po škrtu.</summary>
/// <param name="Pred">Loď hned za ní, se kterou má shodu.</param>
/// <param name="Misto">
/// U <see cref="DuvodShody.PocetMist"/> umístění, kterého má víc; u
/// <see cref="DuvodShody.PosledniRegata"/> její místo v té regatě.
/// </param>
/// <param name="Pocet">Kolikrát to umístění má.</param>
/// <param name="Proti">Kolikrát ho má druhá loď, nebo její místo v té regatě.</param>
/// <param name="Zastavka">Index rozhodující zastávky v řadě lodi.</param>
public record ShodaBodu(
    string Pred, DuvodShody Duvod, int? Misto = null, int? Pocet = null, int? Proti = null, int? Zastavka = null);

/// <summary>
/// Porovnání jmen lodí. <b>Česky, ne podle prostředí.</b>
/// <para>
/// Bylo tu <c>StringComparer.CurrentCulture</c> a to je past: v kontejneru
/// bez ICU spadne na ordinální porovnání, kde je <c>Č</c> až za <c>Z</c>.
/// Na vývojovém stroji i v CI ICU je, takže testy řadily jinak než produkce —
/// a rozdíl je vidět jen u lodí, které mají všechno ostatní stejné, tedy
/// přesně tam, kde se poslední záchrana používá.
/// </para>
/// </summary>
internal static class Jmena
{
    public static readonly StringComparer Cesky = Vyrob();

    private static StringComparer Vyrob()
    {
        // Když ICU přece jen chybí, je ordinální řazení pořád lepší než pád
        // při startu — jen není české. Program.cs to při startu ohlásí.
        try
        {
            return StringComparer.Create(CultureInfo.GetCultureInfo("cs-CZ"), ignoreCase: false);
        }
        catch (CultureNotFoundException)
        {
            return StringComparer.Ordinal;
        }
    }
}
