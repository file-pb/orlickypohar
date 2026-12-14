using OrlickyPohar.Api.Features.Boje;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Pravidla stavu trati. Čisté funkce, bez databáze — role a „odjelo se podle
/// ní" patří <see cref="TratSprava"/>.
/// </summary>
public class TratTests
{
    [Theory]
    [InlineData(StavTrati.Rozestaveno)]
    [InlineData(StavTrati.Prestavba)]
    public void Hotovo_jde_z_rozestavene_i_z_prestavby(StavTrati stav)
    {
        Assert.Null(Stavba.ProcNejdeHotovo(stav));
    }

    [Fact]
    public void Hotovo_nejde_z_prijate_trati()
    {
        // Tohle je ten zámek: dokud rozhodčí nepustí, nic se nemění.
        Assert.NotNull(Stavba.ProcNejdeHotovo(StavTrati.Prijato));
    }

    [Fact]
    public void Prijmout_jde_jen_to_co_ceka()
    {
        Assert.Null(Stavba.ProcNejdePrijmout(StavTrati.Hotovo));
        Assert.NotNull(Stavba.ProcNejdePrijmout(StavTrati.Rozestaveno));
        Assert.NotNull(Stavba.ProcNejdePrijmout(StavTrati.Prestavba));
        Assert.NotNull(Stavba.ProcNejdePrijmout(StavTrati.Prijato));
    }

    /// <summary>
    /// TR7: po vyzývacím znamení (start mínus délka procedury) se trať
    /// rozjížďky nepřijímá. Start 12:30 pražského času, procedura 5 min.
    /// </summary>
    private static readonly DateTimeOffset Start = new(2026, 6, 13, 10, 30, 0, TimeSpan.Zero);

    [Fact]
    public void Prijmout_jde_do_vyzyvaciho_znameni()
    {
        Assert.Null(Stavba.ProcNejdePrijmoutPoZnameni(
            2, Start, StavRozjizdky.Planovana, 5, Start.AddMinutes(-5).AddSeconds(-1)));
    }

    [Fact]
    public void Po_vyzyvacim_znameni_prijmout_nejde_a_veta_rekne_cas()
    {
        var veta = Stavba.ProcNejdePrijmoutPoZnameni(
            2, Start, StavRozjizdky.Planovana, 5, Start.AddMinutes(-5));
        Assert.Equal("Po vyzývacím znamení (12:25) se trať pro 2. rozjížďku měnit nesmí.", veta);

        // I za jízdy a po ní — trať, podle které se jelo, se nemění.
        Assert.NotNull(Stavba.ProcNejdePrijmoutPoZnameni(
            2, Start, StavRozjizdky.Probiha, 5, Start.AddMinutes(10)));
        Assert.NotNull(Stavba.ProcNejdePrijmoutPoZnameni(
            2, Start, StavRozjizdky.Dokoncena, 5, Start.AddHours(1)));
    }

    [Fact]
    public void Bez_startu_bez_rozjizdky_nebo_po_zruseni_trat_nezamyka()
    {
        var ted = Start.AddMinutes(1);
        Assert.Null(Stavba.ProcNejdePrijmoutPoZnameni(2, null, StavRozjizdky.Planovana, 5, ted));
        Assert.Null(Stavba.ProcNejdePrijmoutPoZnameni(null, Start, StavRozjizdky.Planovana, 5, ted));
        Assert.Null(Stavba.ProcNejdePrijmoutPoZnameni(2, Start, StavRozjizdky.Zrusena, 5, ted));
    }

    [Fact]
    public void Zamek_v_seznamu_plati_od_znameni_do_konce_rozjizdky()
    {
        Assert.Null(Stavba.ZamcenoJizdou(3, Start, StavRozjizdky.Planovana, 5, Start.AddMinutes(-6)));
        Assert.Equal(3, Stavba.ZamcenoJizdou(3, Start, StavRozjizdky.Planovana, 5, Start.AddMinutes(-4)));
        Assert.Equal(3, Stavba.ZamcenoJizdou(3, Start, StavRozjizdky.Probiha, 5, Start.AddMinutes(20)));
        Assert.Null(Stavba.ZamcenoJizdou(3, Start, StavRozjizdky.Dokoncena, 5, Start.AddHours(1)));
    }

    [Fact]
    public void Vratit_bez_duvodu_nejde()
    {
        // Vrácení bez důvodu je jen „ne" a stavitelé nevědí, co dodělat —
        // tatáž úvaha jako u revize výsledků a u stažení směrnice.
        Assert.NotNull(Stavba.ProcNejdeVratit(StavTrati.Hotovo, null));
        Assert.NotNull(Stavba.ProcNejdeVratit(StavTrati.Hotovo, "   "));
        Assert.Null(Stavba.ProcNejdeVratit(StavTrati.Hotovo, " chybí cílová bóje "));
    }

    [Fact]
    public void Vratit_jde_jen_z_hotova()
    {
        Assert.NotNull(Stavba.ProcNejdeVratit(StavTrati.Rozestaveno, "proč"));
        Assert.NotNull(Stavba.ProcNejdeVratit(StavTrati.Prijato, "proč"));
    }

    [Fact]
    public void Dlouhy_duvod_neprojde()
    {
        var dlouhy = new string('a', Stavba.DuvodNejvic + 1);
        Assert.NotNull(Stavba.ProcNejdeVratit(StavTrati.Hotovo, dlouhy));
        Assert.Null(Stavba.ProcNejdeVratit(StavTrati.Hotovo, dlouhy[..Stavba.DuvodNejvic]));
    }

    [Fact]
    public void Prestavet_jde_jen_prijatou()
    {
        Assert.Null(Stavba.ProcNejdePrestavba(StavTrati.Prijato));
        Assert.NotNull(Stavba.ProcNejdePrestavba(StavTrati.Rozestaveno));
        Assert.NotNull(Stavba.ProcNejdePrestavba(StavTrati.Hotovo));
        Assert.NotNull(Stavba.ProcNejdePrestavba(StavTrati.Prestavba));
    }

    [Fact]
    public void Verejne_je_jen_prijata_a_prestavba()
    {
        // Pojistka na to, co se smí ukázat divákům. Rozestavěná trať veřejně
        // neexistuje; přestavba ano, protože „počkej" je taky informace —
        // tiché zmizení vypadá jako chyba a starý obrázek lže.
        Assert.True(Stavba.JeVerejna(StavTrati.Prijato));
        Assert.True(Stavba.JeVerejna(StavTrati.Prestavba));
        Assert.False(Stavba.JeVerejna(StavTrati.Rozestaveno));
        Assert.False(Stavba.JeVerejna(StavTrati.Hotovo));
    }

    /// <summary>
    /// <b>Hotovo nejde nahlásit, dokud prvek stojí na sebrané značce.</b>
    ///
    /// <para>
    /// Objeveno 15. 10. 2026 při průchodu scénáři Izolepy: po sebrání bóje
    /// prvek zůstal, hotovo prošlo, rozhodčí trať přijal — a závodník na
    /// veřejné trati pořád viděl značku, ke které měl plout, ačkoliv byla
    /// z vody venku.
    /// </para>
    /// </summary>
    [Fact]
    public void Hotovo_nejde_s_prvkem_na_sebrane_znacce()
    {
        Assert.Null(Stavba.ProcNejdeHotovoKvuliZnackam([]));

        var jeden = Stavba.ProcNejdeHotovoKvuliZnackam([(2, "otočná 2")]);
        Assert.NotNull(jeden);
        Assert.Contains("2. (otočná 2)", jeden);
        Assert.Contains("sebraná z vody", jeden);

        // Víc prvků se vypíše v jedné hlášce — stavitel má jít k vodě jednou.
        var vic = Stavba.ProcNejdeHotovoKvuliZnackam([(2, "otočná 2"), (4, "brána 4 vlevo")]);
        Assert.NotNull(vic);
        Assert.Contains("2. (otočná 2)", vic);
        Assert.Contains("4. (brána 4 vlevo)", vic);
    }
}
