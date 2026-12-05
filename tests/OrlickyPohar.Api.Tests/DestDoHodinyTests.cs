using System.Buffers.Binary;
using System.IO.Compression;
using System.Text;
using OrlickyPohar.Api.Features.Pocasi;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Push „déšť do hodiny": čtení radaru ČHMÚ a rozhodnutí, kdy poslat.
/// <para>
/// <b>Bez stahování.</b> PNG s paletou a TAR předpovědi si test sestaví
/// sám, ve tvaru, jaký ČHMÚ vydává (680 × 460, typ barvy 3), takže zkouší
/// dekódování i výřez okruhu kolem Orlíku, a na cizí server nesahá.
/// </para>
/// </summary>
public class DestDoHodinyTests
{
    private const int W = 680, H = 460;

    /// <summary>PNG s paletou: všude pozadí, v kruhu kolem bodu daný index.</summary>
    private static byte[] Png(byte index = 0, double polomerPx = 0, (double X, double Y)? kde = null)
    {
        var (sx, sy) = kde ?? RadarChmi.Pixel(RadarChmi.Stred.Lat, RadarChmi.Stred.Lon);
        var surova = new byte[H * (W + 1)];
        for (var y = 0; y < H; y++)
        {
            // Filtr 1 (Sub) na lichých řádcích, ať se zkouší i odfiltrování.
            var filtr = (byte)(y % 2);
            surova[y * (W + 1)] = filtr;
            byte predchozi = 0;
            for (var x = 0; x < W; x++)
            {
                var hodnota = (x - sx) * (x - sx) + (y - sy) * (y - sy) <= polomerPx * polomerPx ? index : (byte)255;
                surova[y * (W + 1) + 1 + x] = filtr == 1 ? (byte)(hodnota - predchozi) : hodnota;
                predchozi = hodnota;
            }
        }
        using var komprimovana = new MemoryStream();
        using (var z = new ZLibStream(komprimovana, CompressionLevel.Fastest, leaveOpen: true)) z.Write(surova);

        using var png = new MemoryStream();
        png.Write([137, 80, 78, 71, 13, 10, 26, 10]);
        var ihdr = new byte[13];
        BinaryPrimitives.WriteUInt32BigEndian(ihdr, W);
        BinaryPrimitives.WriteUInt32BigEndian(ihdr.AsSpan(4), H);
        ihdr[8] = 8; ihdr[9] = 3;
        Kus(png, "IHDR", ihdr);
        Kus(png, "IDAT", komprimovana.ToArray());
        Kus(png, "IEND", []);
        return png.ToArray();
    }

    private static void Kus(Stream s, string typ, byte[] obsah)
    {
        var delka = new byte[4];
        BinaryPrimitives.WriteUInt32BigEndian(delka, (uint)obsah.Length);
        s.Write(delka);
        s.Write(Encoding.Latin1.GetBytes(typ));
        s.Write(obsah);
        s.Write(new byte[4]); // CRC se nečte
    }

    private static byte[] Tar(params (string Jmeno, byte[] Obsah)[] soubory)
    {
        using var tar = new MemoryStream();
        foreach (var (jmeno, obsah) in soubory)
        {
            var hlavicka = new byte[512];
            Encoding.Latin1.GetBytes(jmeno).CopyTo(hlavicka, 0);
            Encoding.Latin1.GetBytes(Convert.ToString(obsah.Length, 8).PadLeft(11, '0')).CopyTo(hlavicka, 124);
            hlavicka[156] = 0x30;
            tar.Write(hlavicka);
            tar.Write(obsah);
            tar.Write(new byte[(512 - obsah.Length % 512) % 512]);
        }
        tar.Write(new byte[1024]);
        return tar.ToArray();
    }

    private static string Krok(int minut) => $"pacz2gmaps3.fct_z_max.20261205.1200.{minut}.png";

    [Fact]
    public void Dest_v_okruhu_se_precte_jako_dbz()
    {
        // Index 190 = 4 + 5 × 4 = 24 dBZ, přesně práh.
        Assert.Equal(24, RadarChmi.NejvicVOkruhu(Png(190, 3)));
        Assert.Null(RadarChmi.NejvicVOkruhu(Png()));
    }

    [Fact]
    public void Dest_mimo_okruh_se_nepocita()
    {
        // 8 km je u Orlíku ~13 px; srážka 40 px stranou leží za okruhem.
        var (sx, sy) = RadarChmi.Pixel(RadarChmi.Stred.Lat, RadarChmi.Stred.Lon);
        Assert.Null(RadarChmi.NejvicVOkruhu(Png(181, 4, (sx + 40, sy))));
    }

    [Fact]
    public void Predpoved_ma_sest_kroku_a_radi_se_podle_minut()
    {
        var soubory = new[] { 60, 10, 20, 30, 40, 50 }
            .Select(m => (Krok(m), m == 30 ? Png(186, 3) : Png())).ToArray();
        var kroky = RadarChmi.Kroky(Png(), Tar(soubory));

        Assert.Equal([0, 10, 20, 30, 40, 50, 60], kroky.Select(k => k.Minut));
        Assert.Equal(40, kroky.Single(k => k.Minut == 30).Dbz);
    }

    [Fact]
    public void Neuplna_predpoved_je_chyba_ne_sucho()
    {
        var soubory = new[] { 10, 20, 30 }.Select(m => (Krok(m), Png())).ToArray();
        Assert.Throws<InvalidDataException>(() => RadarChmi.Kroky(Png(), Tar(soubory)));
    }

    private static readonly DateTimeOffset T = new(2026, 6, 20, 10, 0, 0, TimeSpan.Zero);

    private static List<KrokRadaru> Radar(params (int Minut, int? Dbz)[] mokro)
    {
        var kroky = Enumerable.Range(0, 7).Select(i => new KrokRadaru(i * 10, null)).ToList();
        foreach (var (m, d) in mokro) kroky[m / 10] = new KrokRadaru(m, d);
        return kroky;
    }

    [Fact]
    public void Dest_v_predpovedi_posle_push_jednou()
    {
        var stav = new HlidaniDeste();

        var prvni = DestDoHodiny.Rozhodni(Radar((30, 28)), stav, T);
        Assert.True(prvni.Poslat);
        Assert.Equal("Do 30 minut začne u Orlíku pršet. Podle radaru ČHMÚ.", prvni.Text);

        // Za pět minut prší dál — nic dalšího.
        Assert.False(DestDoHodiny.Rozhodni(Radar((20, 32), (0, 24)), stav, T.AddMinutes(5)).Poslat);
    }

    [Fact]
    public void Pod_prahem_se_neposila()
    {
        Assert.False(DestDoHodiny.Rozhodni(Radar((10, 20)), new HlidaniDeste(), T).Poslat);
    }

    [Fact]
    public void Dalsi_dest_az_po_hodine_sucha()
    {
        var stav = new HlidaniDeste();
        DestDoHodiny.Rozhodni(Radar((10, 30)), stav, T);

        // Přeháňka odejde a za půl hodiny přijde další: pořád tentýž déšť.
        DestDoHodiny.Rozhodni(Radar(), stav, T.AddMinutes(30));
        Assert.False(DestDoHodiny.Rozhodni(Radar((10, 30)), stav, T.AddMinutes(60)).Poslat);

        // Hodina sucha bez přerušení hlídání nabije.
        DestDoHodiny.Rozhodni(Radar(), stav, T.AddMinutes(65));
        DestDoHodiny.Rozhodni(Radar(), stav, T.AddMinutes(125));
        Assert.True(DestDoHodiny.Rozhodni(Radar((20, 30)), stav, T.AddMinutes(130)).Poslat);
    }

    [Theory]
    [InlineData(0, 24, "U Orlíku začíná pršet. Podle radaru ČHMÚ.")]
    [InlineData(20, 44, "Do 20 minut začne u Orlíku pršet, silně. Podle radaru ČHMÚ.")]
    [InlineData(10, 56, "Do 10 minut začne u Orlíku pršet, přívalově, nejspíš bouřka. Podle radaru ČHMÚ.")]
    public void Text_rika_kdy_a_jak_silne(int minut, int dbz, string text) =>
        Assert.Equal(text, DestDoHodiny.Text(minut, dbz));
}
