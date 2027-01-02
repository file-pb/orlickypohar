namespace OrlickyPohar.Api.Features.Vodocet;

/// <summary>
/// Kolik vody za posledních 24 h přiteklo a odteklo. Čisté funkce nad
/// uloženými měřeními, bez databáze.
/// <para>
/// <b>Obojí se počítá z řady, nikdy okamžitá hodnota krát den</b> (Filip,
/// 16. 9. 2026). Každé číslo ale z jiné řady, protože se jinak chovají:
/// </para>
/// <list type="bullet">
/// <item><b>Odtok</b> je nárazový — elektrárna pouští stovky m³/s pár hodin
/// denně. Sčítá se hodinová řada Povodí, kde je každá hodina zastoupená;
/// vzorek po deseti minutách by špičku mohl minout i zdvojit.</item>
/// <item><b>Přítok</b> se dopočítává: změna objemu nádrže + odtok. Údaj
/// Povodí o přítoku se s nádrží rozcházel — 28. 12. 2026 z něj za týden
/// vyšlo o 0,6 mil. m³ víc odtoku než přítoku, a hladina přitom stoupla
/// o 20 cm a objem o 3,16 mil. m³. Povodí ho navíc nemění průběžně:
/// v 18:50 i v 0:30 ukazoval 75,18 m³/s.</item>
/// </list>
/// </summary>
public static class Bilance
{
    public static readonly TimeSpan Okno = TimeSpan.FromHours(24);

    /// <summary>Delší díra ve sběru znamená, že číslo by bylo vymyšlené.</summary>
    public static readonly TimeSpan NejdelsiMezera = TimeSpan.FromHours(1);

    /// <summary>Hodin v hodinové řadě, pod které se odtok nepočítá.</summary>
    public const int NejmeneHodin = 20;

    /// <summary>
    /// Kolik vody přiteklo, v m³: o kolik nádrž přibrala, plus co z ní
    /// odteklo. Bez jednoho z obou čísel se nepočítá. Objem má krok kolem
    /// 0,15 mil. m³, takže v suchu může vyjít kousek pod nulou; záporný
    /// přítok neexistuje, vrací se nula.
    /// </summary>
    public static double? PritokZBilance(double? zmenaObjemu, double? odtok) =>
        zmenaObjemu is { } zmena && odtok is { } o ? Math.Max(0, zmena + o) : null;

    /// <summary>
    /// Odtok za 24 h před <paramref name="konec"/>, v m³, z hodinové řady.
    /// Bere se jen měření v celou hodinu, každé za celou hodinu; chybějící
    /// hodiny se doplní průměrem ostatních. Pod 20 hodin je řada děravá
    /// a vrací se <c>null</c>.
    /// </summary>
    public static double? OdtokZaDen(IEnumerable<MereniNadrze> mereni, DateTimeOffset konec)
    {
        var hodiny = mereni
            .Where(m => m.Odtok is not null && m.Cas.Minute == 0
                        && m.Cas > konec - Okno && m.Cas <= konec)
            .Select(m => (double)m.Odtok!.Value)
            .ToList();

        if (hodiny.Count < NejmeneHodin) return null;
        return hodiny.Average() * Okno.TotalSeconds;
    }

    /// <summary>
    /// Jak se za 24 h změnil objem nádrže, v m³ — přímo z údaje Povodí, ne
    /// z průtoků. Stojí na ní přítok i věta widgetu. Hledá měření nejblíž
    /// začátku okna, nejvýš hodinu od něj.
    /// </summary>
    public static double? ZmenaObjemu(IEnumerable<MereniNadrze> mereni, DateTimeOffset konec)
    {
        var s = mereni.Where(m => m.Objem is not null && m.Cas <= konec).ToList();
        if (s.Count == 0) return null;

        var posledni = s.MaxBy(m => m.Cas)!;
        if (posledni.Cas < konec - NejdelsiMezera) return null;

        var zacatek = posledni.Cas - Okno;
        var prvni = s.MinBy(m => (m.Cas - zacatek).Duration())!;
        if ((prvni.Cas - zacatek).Duration() > NejdelsiMezera) return null;

        // Objem je v milionech m³.
        return (double)(posledni.Objem!.Value - prvni.Objem!.Value) * 1_000_000;
    }

    /// <summary>
    /// Nejdelší díra, kterou okno <paramref name="okno"/> snese.
    /// <para>
    /// <b>Hodina platí jen pro den.</b> Historie se s věkem prořeďuje
    /// (<see cref="Prorideni"/>), takže u delších oken jsou vzorky po
    /// hodinách až dnech — s pevnou hodinou by bilance za dva týdny vyšla
    /// vždycky jako „nespočítáno", i když data v pořádku jsou.
    /// </para>
    /// <para>
    /// Padesátina okna je zvolená tak, aby ji nejhrubší pásmo prořeďování
    /// s rezervou podlezlo: u dvou týdnů vyjde 6,7 h proti kroku 2 h, u roku
    /// 7,3 dne proti kroku 1 den. Zároveň je to pořád dost přísné na to,
    /// aby výpadek sběru přes půl okna číslo zahodil.
    /// </para>
    /// </summary>
    public static TimeSpan Tolerance(TimeSpan okno) =>
        okno <= Okno ? NejdelsiMezera : TimeSpan.FromTicks(Math.Max(okno.Ticks / 50, NejdelsiMezera.Ticks));

    /// <summary>
    /// Objem, který proteče za <paramref name="okno"/> před
    /// <paramref name="konec"/>, v m³ — lichoběžníky mezi sousedními
    /// měřeními. <c>null</c>, když sběr okno nepokrývá nebo v něm má díru
    /// delší, než <see cref="Tolerance"/> dovolí.
    /// <para>
    /// <b>Proč nejde použít `OdtokZaDen` i pro delší okna:</b> ten bere
    /// jen měření v celou hodinu a každé počítá za celou hodinu, což sedí
    /// na hodinovou řadu Povodí za poslední den. Ve starší historii jsou
    /// vzorky po dvou hodinách i po dnech, takže by se většina zahodila
    /// a zbytek počítal za špatně dlouhé úseky.
    /// </para>
    /// </summary>
    public static double? ProtekloZa(
        IEnumerable<MereniNadrze> mereni, DateTimeOffset konec, TimeSpan okno,
        Func<MereniNadrze, decimal?> hodnota)
    {
        var tolerance = Tolerance(okno);
        var zacatek = konec - okno;
        var body = mereni
            .Where(m => hodnota(m) is not null && m.Cas <= konec)
            .OrderBy(m => m.Cas)
            .Select(m => (m.Cas, Q: (double)hodnota(m)!.Value))
            .ToList();

        var predOknem = body.FindLastIndex(b => b.Cas <= zacatek);
        if (predOknem < 0) return null;

        body = body[predOknem..];
        if (body[^1].Cas < konec - tolerance) return null;

        double objem = 0;
        for (var i = 1; i < body.Count; i++)
        {
            var (t0, q0) = body[i - 1];
            var (t1, q1) = body[i];
            if (t1 - t0 > tolerance) return null;

            if (t0 < zacatek)
            {
                var podil = (zacatek - t0) / (t1 - t0);
                q0 += (q1 - q0) * podil;
                t0 = zacatek;
            }

            objem += (q0 + q1) / 2 * (t1 - t0).TotalSeconds;
        }

        return objem;
    }

    /// <summary>Okno, ve kterém jsou měření ještě aspoň po hodině (<see cref="Prorideni"/>).</summary>
    public static readonly TimeSpan NejdelsiHuste = TimeSpan.FromDays(14);

    /// <summary>
    /// Nejdelší mezera v měřeních prořídlých na dvě hodiny: z každého kroku
    /// zbývá jeden vzorek, takže dva sousední dělí nejvýš skoro čtyři.
    /// Vzorky po šesti hodinách už neprojdou, a to je účel.
    /// </summary>
    public static readonly TimeSpan MezeraRidkych = TimeSpan.FromHours(4);

    /// <summary>
    /// Odtok mezi dvěma okamžiky, v m³, lichoběžníky s dopočtem na obou
    /// hranách. <c>null</c>, když měření úsek nepokrývají nebo je v nich
    /// díra delší než <paramref name="tolerance"/>.
    /// </summary>
    public static double? OdtokMezi(
        IEnumerable<MereniNadrze> mereni, DateTimeOffset od, DateTimeOffset konec, TimeSpan tolerance)
    {
        var body = mereni
            .Where(m => m.Odtok is not null)
            .OrderBy(m => m.Cas)
            .Select(m => (m.Cas, Q: (double)m.Odtok!.Value))
            .ToList();

        var prvni = body.FindLastIndex(b => b.Cas <= od);
        if (prvni < 0) return null;

        double objem = 0;
        for (var i = prvni + 1; i < body.Count && body[i - 1].Cas < konec; i++)
        {
            var (t0, q0) = body[i - 1];
            var (t1, q1) = body[i];
            if (t1 - t0 > tolerance) return null;

            double Prutok(DateTimeOffset t) => q0 + (q1 - q0) * ((t - t0) / (t1 - t0));
            var a = t0 < od ? od : t0;
            var b = t1 > konec ? konec : t1;
            objem += (Prutok(a) + Prutok(b)) / 2 * (b - a).TotalSeconds;
        }

        // Poslední měření těsně před koncem: hodnota se podrží.
        var (tk, qk) = body[^1];
        if (tk < konec)
        {
            if (konec - tk > tolerance) return null;
            objem += qk * (konec - (tk < od ? od : tk)).TotalSeconds;
        }

        return objem;
    }

    /// <summary>
    /// Odtok za okno, v m³. Do dvou týdnů z měření, dál z uložených denních
    /// součtů (<see cref="DenniOdtok"/>).
    /// <para>
    /// <b>Proč ne z měření i dál:</b> elektrárna pouští vodu pár hodin denně
    /// a historie se prořeďuje na vzorek po šesti hodinách a pak po dni.
    /// Na řadě ze 14.–27. 12. 2026 vyšel z šestihodinových vzorků průměr
    /// 17 m³/s místo 40 a z denních nula.
    /// </para>
    /// <para>
    /// Chybějící dny se doplní průměrem ostatních, ale nejvýš padesátina
    /// okna, stejně jako <see cref="Tolerance"/>. Víc chybějících dnů
    /// znamená <c>null</c>.
    /// </para>
    /// </summary>
    public static double? OdtokZa(
        IReadOnlyList<MereniNadrze> mereni, IReadOnlyDictionary<DateOnly, double> dny,
        DateTimeOffset konec, TimeSpan okno)
    {
        if (okno <= NejdelsiHuste) return ProtekloZa(mereni, konec, okno, m => m.Odtok);

        var zacatek = konec - okno;
        double objem = 0;
        var chybi = TimeSpan.Zero;

        for (var den = DateOnly.FromDateTime(zacatek.UtcDateTime); DenniOdtok.Zacatek(den) < konec; den = den.AddDays(1))
        {
            var denOd = DenniOdtok.Zacatek(den);
            var denDo = denOd.AddDays(1);
            var a = denOd < zacatek ? zacatek : denOd;
            var b = denDo > konec ? konec : denDo;

            // Z krajního dne se bere poměrná část; u okna přes měsíc je to
            // nejvýš zlomek jednoho dne ze třiceti.
            if (dny.TryGetValue(den, out var zaDen)) objem += zaDen * ((b - a) / (denDo - denOd));
            else if (OdtokMezi(mereni, a, b, MezeraRidkych) is { } zMereni) objem += zMereni;
            else chybi += b - a;
        }

        if (chybi > okno / 50) return null;
        return objem * (okno / (okno - chybi));
    }

    /// <summary>
    /// Jak se za okno změnil objem nádrže, v m³. Z měřených objemů.
    /// <para>
    /// <b>Objem je u Povodí spočítaný z hladiny</b> a roste s ní o 0,15 mil.
    /// m³ na centimetr, tedy plocha kolem 15 km² (ověřeno 28. 12. 2026 na
    /// 188 hodinách s hladinou 334,69–335,24 m n. m.). Aktuální hodnota se
    /// ale za hladinou o pár desítek minut opožďuje, takže z krátkého okna
    /// plocha vychází pokaždé jinak.
    /// </para>
    /// </summary>
    public static double? ZmenaObjemuZa(
        IEnumerable<MereniNadrze> mereni, DateTimeOffset konec, TimeSpan okno)
    {
        var tolerance = Tolerance(okno);
        var s = mereni.Where(m => m.Objem is not null && m.Cas <= konec).ToList();
        if (s.Count == 0) return null;

        var posledni = s.MaxBy(m => m.Cas)!;
        if (posledni.Cas < konec - tolerance) return null;

        var zacatek = posledni.Cas - okno;
        var prvni = s.MinBy(m => (m.Cas - zacatek).Duration())!;
        if ((prvni.Cas - zacatek).Duration() > tolerance) return null;

        return (double)(posledni.Objem!.Value - prvni.Objem!.Value) * 1_000_000;
    }

    /// <summary>
    /// O kolik centimetrů se za okno změnila hladina. Hladinu má každý
    /// řádek, takže tohle vyjde i tam, kde se průtoky spočítat nedají.
    /// <para>
    /// <b>Měří se od hrany okna, ne od prvního měření v něm</b> — stejně
    /// jako změna objemu. Napsané naopak to dávalo dvě čísla z různě
    /// dlouhých úseků: hladina začínala až u prvního bodu uvnitř okna,
    /// kdežto objem u bodu nejbližšího jeho hraně — a v řídké historii je
    /// mezi nimi klidně půl dne.
    /// </para>
    /// </summary>
    public static int? ZmenaHladinyCm(
        IEnumerable<MereniNadrze> mereni, DateTimeOffset konec, TimeSpan okno)
    {
        var tolerance = Tolerance(okno);
        var s = mereni.Where(m => m.Cas <= konec).ToList();
        if (s.Count < 2) return null;

        var posledni = s.MaxBy(m => m.Cas)!;
        if (posledni.Cas < konec - tolerance) return null;

        var zacatek = posledni.Cas - okno;
        var prvni = s.MinBy(m => (m.Cas - zacatek).Duration())!;
        if ((prvni.Cas - zacatek).Duration() > tolerance) return null;
        if (prvni.Cas == posledni.Cas) return null;

        return (int)Math.Round((posledni.Hladina - prvni.Hladina) * 100);
    }
}
