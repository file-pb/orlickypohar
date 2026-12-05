using System.Buffers.Binary;
using System.Globalization;
using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;

namespace OrlickyPohar.Api.Features.Pocasi;

/// <summary>Jeden krok radaru: 0 = měření, jinak minuty předpovědi.</summary>
public record KrokRadaru(int Minut, int? Dbz);

/// <summary>
/// Radar ČHMÚ nad Orlíkem: teď a na hodinu dopředu.
///
/// <para>
/// <b>Převzato z webu</b> (<c>web/lib/radar.ts</c>, Filip 18. 9. 2026),
/// kde to ukazuje patička a výstrahy. Tady to čte server, protože push
/// „déšť do hodiny" se musí rozhodnout bez otevřeného prohlížeče
/// (Filip, 5. 12. 2026: zdroj radar ČHMÚ, práh 24 dBZ). Mění-li se tvar
/// souborů ČHMÚ, mění se obě kopie.
/// </para>
/// <para>
/// <b>Zdroj jsou PNG kompozity</b> na opendata.chmi.cz po 5 minutách (UTC):
/// měření <c>maxz/png/pacz2gmaps3.z_max3d.&lt;YYYYMMDD&gt;.&lt;hhmm&gt;.0.png</c>
/// a předpověď <c>fct_maxz/png/…fct_z_max.&lt;…&gt;.ft60s10.tar</c> se šesti
/// PNG na +10 až +60 minut. Předpověď (COTREC) jen posouvá, co na radaru
/// už je — bouřku, která teprve vznikne, nepředpoví.
/// </para>
/// <para>
/// <b>Obrázek</b> je 680 × 460 px v Mercatorově projekci, 11,267–20,770° v. d.
/// a 48,047–52,167° s. š. Barvy jsou indexy palety: 195 = 4 dBZ, každý index
/// níž o 4 dBZ víc, 181 = 60 dBZ; ostatní jsou pozadí, hranice a popisky.
/// </para>
/// </summary>
public static partial class RadarChmi
{
    public const string Adresar = "https://opendata.chmi.cz/meteorology/weather/radar/composite/";

    /// <summary>Déšť: podle stupnice ČHMÚ ~1 mm/h. Práh pushe (Filip, 5. 12. 2026).</summary>
    public const int DestDbz = 24;
    /// <summary>Silný déšť: ~10 mm/h a víc.</summary>
    public const int SilnyDbz = 40;
    /// <summary>Přívalový déšť, zpravidla bouřka: ~50 mm/h a víc.</summary>
    public const int BourkaDbz = 52;

    /// <summary>Střed jako u počasí na webu: mezi Radavou a Velkým vírem.</summary>
    public static readonly (double Lat, double Lon) Stred = (49.516, 14.165);
    /// <summary>Jak daleko od středu se hledá srážka.</summary>
    public const double PolomerKm = 8;

    private const int Sirka = 680, Vyska = 460;
    private const double Zapad = 11.267, Vychod = 20.77, Jih = 48.047, Sever = 52.167;

    private static double Merc(double lat) => Math.Log(Math.Tan(Math.PI / 4 + lat * Math.PI / 360));

    /// <summary>Pixel obrázku pro zeměpisný bod.</summary>
    public static (double X, double Y) Pixel(double lat, double lon) =>
        ((lon - Zapad) / (Vychod - Zapad) * Sirka,
         (Merc(Sever) - Merc(lat)) / (Merc(Sever) - Merc(Jih)) * Vyska);

    /// <summary>Index palety → dBZ, nebo null pro pozadí, hranice a popisky.</summary>
    public static int? DbzZIndexu(byte i) => i is < 181 or > 195 ? null : 4 + (195 - i) * 4;

    /// <summary>
    /// Indexy palety z PNG s paletou (typ barvy 3, 8 bitů, bez prokládání) —
    /// jiné ČHMÚ neposílá; na cokoliv jiného hodí výjimku, ať se to pozná.
    /// </summary>
    public static (int W, int H, byte[] Data) PixelyPng(ReadOnlySpan<byte> png)
    {
        var i = 8;
        int w = 0, h = 0;
        using var idat = new MemoryStream();
        while (i + 8 <= png.Length)
        {
            var delka = (int)BinaryPrimitives.ReadUInt32BigEndian(png[i..]);
            var typ = Encoding.Latin1.GetString(png.Slice(i + 4, 4));
            var obsah = png.Slice(i + 8, delka);
            if (typ == "IHDR")
            {
                w = (int)BinaryPrimitives.ReadUInt32BigEndian(obsah);
                h = (int)BinaryPrimitives.ReadUInt32BigEndian(obsah[4..]);
                if (obsah[8] != 8 || obsah[9] != 3 || obsah[12] != 0)
                    throw new InvalidDataException("radar: neznámý formát PNG");
            }
            else if (typ == "IDAT") idat.Write(obsah);
            else if (typ == "IEND") break;
            i += 12 + delka;
        }

        idat.Position = 0;
        using var z = new ZLibStream(idat, CompressionMode.Decompress);
        var surova = new byte[h * (w + 1)];
        z.ReadExactly(surova);

        var data = new byte[w * h];
        var predchozi = new byte[w];
        var ven = new byte[w];
        for (var y = 0; y < h; y++)
        {
            var filtr = surova[y * (w + 1)];
            var radek = y * (w + 1) + 1;
            for (var x = 0; x < w; x++)
            {
                int a = x > 0 ? ven[x - 1] : 0, b = predchozi[x], c = x > 0 ? predchozi[x - 1] : 0;
                var p = filtr switch
                {
                    1 => a,
                    2 => b,
                    3 => (a + b) >> 1,
                    4 => Paeth(a, b, c),
                    _ => 0,
                };
                ven[x] = (byte)((surova[radek + x] + p) & 255);
            }
            ven.CopyTo(data, y * w);
            (predchozi, ven) = (ven, predchozi);
        }
        return (w, h, data);
    }

    private static int Paeth(int a, int b, int c)
    {
        var q = a + b - c;
        int pa = Math.Abs(q - a), pb = Math.Abs(q - b), pc = Math.Abs(q - c);
        return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
    }

    /// <summary>Nejsilnější odrazivost v okruhu kolem středu.</summary>
    public static int? NejvicVOkruhu(ReadOnlySpan<byte> png)
    {
        var (w, h, data) = PixelyPng(png);
        if (w != Sirka || h != Vyska)
            throw new InvalidDataException($"radar: čekal jsem {Sirka} × {Vyska}, přišlo {w} × {h}");
        var (sx, sy) = Pixel(Stred.Lat, Stred.Lon);
        var kmNaPx = (Vychod - Zapad) / Sirka * 111.32 * Math.Cos(Stred.Lat * Math.PI / 180);
        var r = PolomerKm / kmNaPx;
        int? nejvic = null;
        for (var y = (int)Math.Floor(sy - r); y <= (int)Math.Ceiling(sy + r); y++)
        for (var x = (int)Math.Floor(sx - r); x <= (int)Math.Ceiling(sx + r); x++)
        {
            if ((x - sx) * (x - sx) + (y - sy) * (y - sy) > r * r) continue;
            if (DbzZIndexu(data[y * w + x]) is { } dbz && (nejvic is null || dbz > nejvic)) nejvic = dbz;
        }
        return nejvic;
    }

    /// <summary>Soubory z TARu (jen běžné soubory, bez rozšíření hlaviček).</summary>
    public static List<(string Jmeno, byte[] Obsah)> SouboryTaru(ReadOnlySpan<byte> tar)
    {
        var ven = new List<(string, byte[])>();
        var i = 0;
        while (i + 512 <= tar.Length)
        {
            var jmeno = Encoding.Latin1.GetString(tar.Slice(i, 100)).Split('\0')[0];
            if (jmeno.Length == 0) break;
            var pole = Encoding.Latin1.GetString(tar.Slice(i + 124, 12)).Split('\0')[0].Trim();
            var velikost = pole.Length == 0 ? 0 : Convert.ToInt32(pole, 8);
            var typ = tar[i + 156];
            // "0" nebo NUL je běžný soubor.
            if (typ is 0x30 or 0) ven.Add((jmeno, tar.Slice(i + 512, velikost).ToArray()));
            i += 512 + (velikost + 511) / 512 * 512;
        }
        return ven;
    }

    /// <summary>Termín v názvu souboru: <c>YYYYMMDD.hhmm</c> v UTC.</summary>
    public static string Termin(DateTimeOffset t) =>
        t.UtcDateTime.ToString("yyyyMMdd.HHmm", CultureInfo.InvariantCulture);

    public static string AdresaPredpovedi(DateTimeOffset t) =>
        $"{Adresar}fct_maxz/png/pacz2gmaps3.fct_z_max.{Termin(t)}.ft60s10.tar";

    public static string AdresaMereni(DateTimeOffset t) =>
        $"{Adresar}maxz/png/pacz2gmaps3.z_max3d.{Termin(t)}.0.png";

    [GeneratedRegex(@"fct_z_max\.\d{8}\.\d{4}\.(\d+)\.png$")]
    private static partial Regex KrokPredpovedi();

    /// <summary>
    /// Kroky z měření a TARu předpovědi, seřazené podle minut. Výjimka, když
    /// předpověď nemá šest kroků — poloviční data by tiše tvrdila „sucho".
    /// </summary>
    public static List<KrokRadaru> Kroky(byte[] mereni, byte[] predpoved)
    {
        var kroky = new List<KrokRadaru> { new(0, NejvicVOkruhu(mereni)) };
        foreach (var (jmeno, obsah) in SouboryTaru(predpoved))
            if (KrokPredpovedi().Match(jmeno) is { Success: true } m)
                kroky.Add(new(int.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture), NejvicVOkruhu(obsah)));
        if (kroky.Count < 7)
            throw new InvalidDataException($"ČHMÚ: v předpovědi je {kroky.Count - 1} kroků místo 6");
        return kroky.OrderBy(k => k.Minut).ToList();
    }
}
