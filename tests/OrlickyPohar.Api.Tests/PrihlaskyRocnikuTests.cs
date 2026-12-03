using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;
using Kdo = OrlickyPohar.Api.Features.Serial.PrihlaskyRocniku.Kdo;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Pravidla stavu lodi v ročníku bez databáze. Co s nimi dělá databáze, je
/// v <see cref="PrihlaskyRocnikuSpravaTests"/>.
/// </summary>
public class PrihlaskyRocnikuTests
{
    [Theory]
    [InlineData(StavPrihlasky.Ceka, StavPrihlasky.Schvalena)]
    [InlineData(StavPrihlasky.Ceka, StavPrihlasky.KDoplneni)]
    [InlineData(StavPrihlasky.Ceka, StavPrihlasky.Odmitnuta)]
    [InlineData(StavPrihlasky.KDoplneni, StavPrihlasky.Schvalena)]
    [InlineData(StavPrihlasky.Odmitnuta, StavPrihlasky.Schvalena)]
    [InlineData(StavPrihlasky.Schvalena, StavPrihlasky.Deaktivovana)]
    [InlineData(StavPrihlasky.Deaktivovana, StavPrihlasky.Schvalena)]
    public void Povolene_prechody_projdou_obema_rolim(StavPrihlasky z, StavPrihlasky na)
    {
        Assert.Null(PrihlaskyRocniku.ProcNejdePrepnout(z, na, Kdo.Rozhodci, rozhodlRozhodci: false));
        Assert.Null(PrihlaskyRocniku.ProcNejdePrepnout(z, na, Kdo.Poradatel, rozhodlRozhodci: false));
    }

    /// <summary>
    /// Schválená loď se nevrací do fronty a deaktivovaná se neodmítá: obojí
    /// by z jezdící lodi udělalo žádost, o které už bylo rozhodnuto.
    /// </summary>
    [Theory]
    [InlineData(StavPrihlasky.Schvalena, StavPrihlasky.Ceka)]
    [InlineData(StavPrihlasky.Schvalena, StavPrihlasky.Odmitnuta)]
    [InlineData(StavPrihlasky.Deaktivovana, StavPrihlasky.Odmitnuta)]
    [InlineData(StavPrihlasky.Ceka, StavPrihlasky.Deaktivovana)]
    [InlineData(StavPrihlasky.Odmitnuta, StavPrihlasky.Deaktivovana)]
    public void Nesmyslne_prechody_neprojdou(StavPrihlasky z, StavPrihlasky na) =>
        Assert.Equal(PrihlaskyRocniku.NeniPrechod,
            PrihlaskyRocniku.ProcNejdePrepnout(z, na, Kdo.Rozhodci, rozhodlRozhodci: false));

    [Fact]
    public void Prepnuti_do_tehoz_stavu_projde_i_pres_rozhodnuti_rozhodciho() =>
        Assert.Null(PrihlaskyRocniku.ProcNejdePrepnout(
            StavPrihlasky.Deaktivovana, StavPrihlasky.Deaktivovana, Kdo.Poradatel, rozhodlRozhodci: true));

    [Fact]
    public void Poradatel_neprepise_rozhodnuti_rozhodciho_rozhodci_ano()
    {
        Assert.Equal(Prihlasky.RozhodlRozhodci, PrihlaskyRocniku.ProcNejdePrepnout(
            StavPrihlasky.Deaktivovana, StavPrihlasky.Schvalena, Kdo.Poradatel, rozhodlRozhodci: true));
        Assert.Null(PrihlaskyRocniku.ProcNejdePrepnout(
            StavPrihlasky.Deaktivovana, StavPrihlasky.Schvalena, Kdo.Rozhodci, rozhodlRozhodci: true));

        Assert.Empty(PrihlaskyRocniku.Nabidka(StavPrihlasky.Deaktivovana, Kdo.Poradatel, rozhodlRozhodci: true));
        Assert.Equal([StavPrihlasky.Schvalena],
            PrihlaskyRocniku.Nabidka(StavPrihlasky.Deaktivovana, Kdo.Rozhodci, rozhodlRozhodci: true));
    }

    [Theory]
    [InlineData(StavPrihlasky.KDoplneni)]
    [InlineData(StavPrihlasky.Odmitnuta)]
    public void Vratit_a_odmitnout_jde_jen_s_duvodem(StavPrihlasky na)
    {
        Assert.NotNull(PrihlaskyRocniku.ProcNejdeDuvod(na, null));
        Assert.NotNull(PrihlaskyRocniku.ProcNejdeDuvod(na, "   "));
        Assert.Null(PrihlaskyRocniku.ProcNejdeDuvod(na, "Chybí číslo plachty."));
    }

    [Fact]
    public void Schvaleni_ani_deaktivace_duvod_nepotrebuji()
    {
        Assert.Null(PrihlaskyRocniku.ProcNejdeDuvod(StavPrihlasky.Schvalena, null));
        Assert.Null(PrihlaskyRocniku.ProcNejdeDuvod(StavPrihlasky.Deaktivovana, null));
        Assert.NotNull(PrihlaskyRocniku.ProcNejdeDuvod(
            StavPrihlasky.Deaktivovana, new string('x', Prihlasky.DuvodNejvic + 1)));
    }

    [Fact]
    public void Vyndat_jde_jen_lod_bez_vysledku()
    {
        Assert.Null(PrihlaskyRocniku.ProcNejdeVyndat(maVysledky: false));
        Assert.Equal(PrihlaskyRocniku.MaVysledky, PrihlaskyRocniku.ProcNejdeVyndat(maVysledky: true));
    }

    /// <summary>
    /// Zapsáním na regatu se neschválená loď schválí (Filip, 2. 12. 2026),
    /// deaktivovaná ale ne a pořadatel tím neobejde rozhodčího.
    /// </summary>
    [Fact]
    public void Prihlaseni_na_regatu_schvali_jen_co_smi()
    {
        Assert.Null(PrihlaskyRocniku.ProcNejdeSchvalitPrihlasenim(StavPrihlasky.Ceka, Kdo.Poradatel, false));
        Assert.Null(PrihlaskyRocniku.ProcNejdeSchvalitPrihlasenim(StavPrihlasky.Schvalena, Kdo.Poradatel, true));
        Assert.Equal(Prihlasky.RozhodlRozhodci,
            PrihlaskyRocniku.ProcNejdeSchvalitPrihlasenim(StavPrihlasky.Odmitnuta, Kdo.Poradatel, true));
        Assert.Null(PrihlaskyRocniku.ProcNejdeSchvalitPrihlasenim(StavPrihlasky.Odmitnuta, Kdo.Rozhodci, true));
        Assert.Equal(PrihlaskyRocniku.Deaktivovana,
            PrihlaskyRocniku.ProcNejdeSchvalitPrihlasenim(StavPrihlasky.Deaktivovana, Kdo.Rozhodci, false));
    }

    [Fact]
    public void Zmena_se_zapise_do_historie()
    {
        var prihlaska = new Prihlaska { Stav = StavPrihlasky.Ceka };
        var kdy = new DateTimeOffset(2026, 12, 3, 10, 0, 0, TimeSpan.Zero);

        PrihlaskyRocniku.Zmen(prihlaska, StavPrihlasky.KDoplneni, kdy, null, rozhodci: true, "  Chybí plachta. ");

        Assert.Equal(StavPrihlasky.KDoplneni, prihlaska.Stav);
        var zmena = Assert.Single(prihlaska.Zmeny);
        Assert.Equal((StavPrihlasky.Ceka, StavPrihlasky.KDoplneni, true, "Chybí plachta."),
            (zmena.Ze!.Value, zmena.Na, zmena.Rozhodci, zmena.Duvod));
    }

    [Fact]
    public void Do_poradi_se_pocita_jen_schvalena() =>
        Assert.Equal([StavPrihlasky.Schvalena], PrihlaskyRocniku.Pocitane);
}
