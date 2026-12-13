namespace OrlickyPohar.Api.Features.Polohy;

/// <summary>Jeden bod, kterým telefon hlasuje o poloze lodi.</summary>
public record BodHlasu(DateTimeOffset CasGps, double Sirka, double Delka);

/// <summary>
/// Telefon jedné lodi s posledními body. <paramref name="Prednost"/> je
/// role na regatě: 2 kormidelník, 1 kapitán nebo majitel, 0 posádka.
/// Body jsou od nejnovějšího, nejnovější je ten, který se ukáže.
/// </summary>
public record HlasTelefonu(int KlicId, int Prednost, IReadOnlyList<BodHlasu> Body);

/// <summary>Jak výběr dopadl.</summary>
public enum VerdiktPolohy
{
    /// <summary>Hlásí se jeden telefon, nebo se všechny shodnou.</summary>
    Shoda = 0,

    /// <summary>Telefony se rozcházejí a rozhodla přednost role (kapitán).</summary>
    Kapitan = 1,

    /// <summary>Tři a víc telefonů, většina ukazuje totéž místo.</summary>
    Vetsina = 2,

    /// <summary>
    /// Kapitán ukazuje jinde než shodná většina. Ukáže se dál kapitán —
    /// přepnutí schvaluje rozhodčí, ne automatika.
    /// </summary>
    KapitanVybocuje = 3,

    /// <summary>Spor, který pravidlo nerozhodne. Loď se ukáže jako nedostupná.</summary>
    Nerozhodnuto = 4,
}

/// <summary>Výsledek výběru: který telefon se ukáže a které se vyřadily z mapy.</summary>
public record VyberTelefonu(
    int? UkazanyKlicId,
    VerdiktPolohy Verdikt,
    IReadOnlyList<int> Vyrazene)
{
    public bool Spor => Verdikt != VerdiktPolohy.Shoda;
}

/// <summary>
/// Který z telefonů jedné lodi má pravdu o její poloze.
/// <para>
/// <b>Pravidlo rozhodl Filip 9. 12. 2026</b> (závěr konzilia
/// <c>posadka-na-regatu</c>, krok 2b): dva telefony — pravdu má kapitán;
/// tři a víc — pravdu mají ty, které ukazují totéž místo, a jediný
/// vybočující se vyřadí, pokud to není kapitán. Vybočuje-li kapitán,
/// nic se samo nepřepne: jde upozornění a přepnutí schválí rozhodčí.
/// </para>
/// <para>
/// <b>Vybírá se jen, co se ukáže.</b> Trasy se ukládají všechny a nikdy
/// se nesloučí (bod 6): vyřazený telefon nepřijde o záznam a podklad
/// k protestu zůstane.
/// </para>
/// <para>
/// <b>Rozcházet se znamená rozcházet se opakovaně.</b> Telefony se
/// porovnávají ve stejných okamžicích (body do <see cref="Soubeh"/> od
/// sebe), nejvýš ve třech po sobě (<see cref="Porovnani"/> v rozestupu
/// <see cref="Krok"/>), a spor je teprve tehdy, když jsou dál než mez ve
/// všech, které se daly porovnat. Jeden úlet GPS tak spor nevyhlásí.
/// Poslední body dvou telefonů se mezi sebou neporovnávají: telefony
/// posílají po minutě a loď za minutu ujede víc, než je mez.
/// </para>
/// <para>
/// <b>Telefon, který se odmlčel, nehlasuje.</b> Kdo má poslední bod
/// starší než <see cref="Odmlka"/> proti nejčerstvějšímu telefonu lodi,
/// nemá s kým srovnávat; ukáže se, jen když se nikdo jiný nehlásí.
/// </para>
/// </summary>
public static class VyberPolohy
{
    /// <summary>Výchozí mez sporu (bod 7 závěru). Na regatě se dá změnit.</summary>
    public const int VychoziMezM = 200;

    /// <summary>Rozumný rozsah meze, kterou smí pořadatel nastavit.</summary>
    public const int NejmensiMezM = 50, NejvetsiMezM = 2000;

    /// <summary>Jak daleko od sebe smějí být dva body, aby šly porovnat.</summary>
    public static readonly TimeSpan Soubeh = TimeSpan.FromSeconds(15);

    /// <summary>Rozestup porovnání.</summary>
    public static readonly TimeSpan Krok = TimeSpan.FromSeconds(30);

    /// <summary>Kolik porovnání nejvýš (bod 7: „tři páry“).</summary>
    public const int Porovnani = 3;

    /// <summary>Kdy telefon přestává hlasovat.</summary>
    public static readonly TimeSpan Odmlka = TimeSpan.FromMinutes(2);

    /// <summary>Jak daleko dozadu potřebuje výběr body.</summary>
    public static TimeSpan Okno => Odmlka + Krok * Porovnani + Soubeh;

    public static VyberTelefonu Vyber(IReadOnlyList<HlasTelefonu> telefony, double mezM)
    {
        var sBody = telefony.Where(t => t.Body.Count > 0).ToList();
        if (sBody.Count == 0) return new(null, VerdiktPolohy.Shoda, []);

        var nejcerstvejsi = sBody.Max(t => t.Body[0].CasGps);
        var hlasuji = sBody
            .Where(t => nejcerstvejsi - t.Body[0].CasGps <= Odmlka)
            .OrderByDescending(t => t.Body[0].CasGps)
            .ToList();

        if (hlasuji.Count == 1) return new(hlasuji[0].KlicId, VerdiktPolohy.Shoda, []);

        // Kdo s kým souhlasí. Dvojice, kterou nejde porovnat, se bere jako
        // shoda: spor se nevyhlašuje z ničeho.
        var n = hlasuji.Count;
        var shoda = new bool[n, n];
        for (var i = 0; i < n; i++)
        for (var j = 0; j < n; j++)
            shoda[i, j] = i == j || !Rozchazeji(hlasuji[i], hlasuji[j], mezM);

        bool Shodni(int i) => Enumerable.Range(0, n).All(j => shoda[i, j]);
        if (Enumerable.Range(0, n).All(Shodni))
            return new(hlasuji[0].KlicId, VerdiktPolohy.Shoda, []);

        int Souhlasi(int i) => Enumerable.Range(0, n).Count(j => shoda[i, j]);
        List<int> Proti(int i) =>
            [.. Enumerable.Range(0, n).Where(j => !shoda[i, j]).Select(j => hlasuji[j].KlicId)];

        // Kapitán: jediný telefon s nejvyšší předností, a ta je nenulová.
        var nejvyssi = hlasuji.Max(t => t.Prednost);
        var kapitani = Enumerable.Range(0, n).Where(i => hlasuji[i].Prednost == nejvyssi).ToList();
        int? kapitan = nejvyssi > 0 && kapitani.Count == 1 ? kapitani[0] : null;

        // Většina: telefon, se kterým souhlasí víc než polovina.
        var vetsina = Enumerable.Range(0, n)
            .Where(i => Souhlasi(i) * 2 > n)
            .OrderByDescending(Souhlasi)
            .ThenBy(i => i)
            .Cast<int?>()
            .FirstOrDefault();

        if (kapitan is { } k)
        {
            // Kapitán je v menšině jen tehdy, když existuje většina a on
            // s ní nesouhlasí. Pak se nepřepíná, jen se to hlásí.
            var vybocuje = vetsina is { } v && !shoda[k, v] && n >= 3;
            return new(
                hlasuji[k].KlicId,
                vybocuje ? VerdiktPolohy.KapitanVybocuje : VerdiktPolohy.Kapitan,
                vybocuje ? [] : Proti(k));
        }

        if (n >= 3 && vetsina is { } w)
            return new(hlasuji[w].KlicId, VerdiktPolohy.Vetsina, Proti(w));

        return new(null, VerdiktPolohy.Nerozhodnuto, []);
    }

    /// <summary>
    /// Rozcházejí se dva telefony? Jen když se daly porovnat aspoň jednou
    /// a ve všech porovnáních byly dál než mez.
    /// </summary>
    public static bool Rozchazeji(HlasTelefonu a, HlasTelefonu b, double mezM)
    {
        var start = a.Body[0].CasGps < b.Body[0].CasGps ? a.Body[0].CasGps : b.Body[0].CasGps;
        var porovnano = 0;
        for (var i = 0; i < Porovnani; i++)
        {
            var t = start - Krok * i;
            if (Nejblizsi(a, t) is not { } pa || Nejblizsi(b, t) is not { } pb) continue;
            porovnano++;
            if (VzdalenostM(pa, pb) <= mezM) return false;
        }
        return porovnano > 0;
    }

    private static BodHlasu? Nejblizsi(HlasTelefonu t, DateTimeOffset kdy)
    {
        BodHlasu? nej = null;
        var nejOdchylka = Soubeh;
        foreach (var b in t.Body)
        {
            var odchylka = (b.CasGps - kdy).Duration();
            if (odchylka <= nejOdchylka)
            {
                nej = b;
                nejOdchylka = odchylka;
            }
        }
        return nej;
    }

    /// <summary>Vzdálenost dvou bodů po povrchu Země, v metrech.</summary>
    public static double VzdalenostM(BodHlasu a, BodHlasu b)
    {
        const double R = 6_371_000;
        static double Rad(double s) => s * Math.PI / 180;
        var dSirka = Rad(b.Sirka - a.Sirka);
        var dDelka = Rad(b.Delka - a.Delka);
        var h = Math.Sin(dSirka / 2) * Math.Sin(dSirka / 2)
                + Math.Cos(Rad(a.Sirka)) * Math.Cos(Rad(b.Sirka))
                * Math.Sin(dDelka / 2) * Math.Sin(dDelka / 2);
        return 2 * R * Math.Asin(Math.Min(1, Math.Sqrt(h)));
    }
}
